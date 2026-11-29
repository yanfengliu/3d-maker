import * as T from 'three';
import type { BatchInstanceOptions, SceneBatchManager } from './batch-manager';
import type { HlodCluster } from './hlod';
import { HlodClusterTracker } from './hlod-tracker';
import {
  assertFiniteBounds,
  buildScaledTiers,
  computeViewDepth,
  extractCameraFrustum,
  matrixMaxScale,
  type ManagedItem,
  type ManagedLodObjectDescriptor,
  type ManagedLodState,
  type RegisterHlodOptions,
  type SceneLodControllerOptions,
  type SceneLodFrameStats,
} from './lod-types';
import { SpatialHashGrid } from './spatial-grid';
import {
  computeProjectedPixels,
  computeProjectionScale,
  selectLodLevel,
  shouldCastShadow,
} from './sse';

export type {
  ManagedLodObjectDescriptor,
  ManagedLodState,
  RegisterHlodOptions,
  SceneLodControllerOptions,
  SceneLodFrameStats,
} from './lod-types';

/**
 * Unified per-frame Nanite-inspired SSE LOD, spatial tile culling, zone occlusion,
 * HLOD cluster collapse, shadow tiering, and dynamic update-rate throttling controller.
 */
export class SceneLodController {
  readonly grid: SpatialHashGrid;
  readonly batchManager: SceneBatchManager | null;
  readonly hlodGroup: T.Group;
  maxErrorPx: number;
  cullBelowPx: number;
  hysteresis: number;
  shadowMinPx: number;
  hlodMaxErrorPx: number;
  midUpdatePx: number;
  farUpdatePx: number;

  private readonly hlodTracker = new HlodClusterTracker();
  private readonly items = new Map<number, ManagedItem>();
  private readonly zoneCounts = new Map<string, number>();
  private readonly hiddenZones = new Set<string>();
  private readonly seenStamp = new Map<number, number>();
  private readonly candidateIds: number[] = [];
  private prevVisibleIds: number[] = [];
  private currVisibleIds: number[] = [];
  private readonly pendingInitIds: number[] = [];
  private readonly frustum = new T.Frustum();
  private readonly projScreen = new T.Matrix4();
  private readonly camPos = new T.Vector3();
  private readonly camForward = new T.Vector3();
  private readonly tempVec = new T.Vector3();
  private readonly lastBatchWorld = new T.Matrix4();
  private hasBatchWorld = false;
  private totalFullDetailTriangles = 0;
  private nextHandle = 1;
  private frameStamp = 0;

  constructor(options: SceneLodControllerOptions = {}) {
    this.hlodGroup = this.hlodTracker.group;
    this.grid = new SpatialHashGrid({ cellSize: options.cellSize ?? 64 });
    this.batchManager = options.batchManager ?? null;
    this.maxErrorPx = options.maxErrorPx ?? 1.5;
    this.cullBelowPx = options.cullBelowPx ?? 2.5;
    this.hysteresis = options.hysteresis ?? 0.15;
    this.shadowMinPx = options.shadowMinPx ?? 16;
    this.hlodMaxErrorPx = options.hlodMaxErrorPx ?? 2.0;
    this.midUpdatePx = options.midUpdatePx ?? 60;
    this.farUpdatePx = options.farUpdatePx ?? 20;
  }

  /** Toggle an entire semantic occlusion zone (for example closed building interiors) in O(1). */
  setZoneVisible(zone: string, visible: boolean): void {
    if (visible) this.hiddenZones.delete(zone);
    else this.hiddenZones.add(zone);
    this.grid.setZoneVisible(zone, visible);
  }

  private syncBatchWorld(item: ManagedItem): void {
    if (!this.batchManager || item.batchHandle < 0) return;
    const bm = this.batchManager.group.matrixWorld;
    this.tempVec.set(item.localCx, item.localCy, item.localCz).applyMatrix4(bm);
    item.cx = this.tempVec.x;
    item.cy = this.tempVec.y;
    item.cz = this.tempVec.z;
    item.radius = item.localRadius * matrixMaxScale(bm);
  }

  private onMemberDetached = (h: number): void => {
    const m = this.items.get(h);
    if (m) this.grid.upsert(h, m.cx, m.cy, m.cz, m.radius, m.zone);
  };

  /** Spawn a batched asset instance and automatically register it for spatial + SSE LOD management. */
  addBatchedInstance(
    assetId: string,
    matrix: T.Matrix4,
    options: BatchInstanceOptions & { zone?: string } = {},
  ): number {
    if (!this.batchManager) {
      throw new Error('SceneLodController: cannot call addBatchedInstance without a batchManager.');
    }
    this.batchManager.group.updateWorldMatrix(true, false);
    const batchHandle = this.batchManager.addInstance(assetId, matrix, options);
    const info = this.batchManager.getInstanceInfo(batchHandle);
    const reg = this.batchManager.getRegisteredAsset(assetId);
    if (!info || !reg) {
      throw new Error(`SceneLodController: failed to index registered asset "${assetId}".`);
    }
    const baseR = Math.max(1e-6, reg.boundingSphere.radius);
    const groupScale = matrixMaxScale(this.batchManager.group.matrixWorld);
    const worldScale = (info.worldRadius * groupScale) / baseR;
    const handle = this.nextHandle++;
    const item: ManagedItem = {
      handle,
      batchHandle,
      localCx: info.worldCenter.x,
      localCy: info.worldCenter.y,
      localCz: info.worldCenter.z,
      localRadius: info.worldRadius,
      cx: info.worldCenter.x,
      cy: info.worldCenter.y,
      cz: info.worldCenter.z,
      radius: info.worldRadius,
      worldScale,
      tiers: info.tiers,
      scaledTiers: buildScaledTiers(info.tiers, worldScale),
      zone: options.zone,
      shadowAllowed: options.castShadow ?? true,
      visible: info.visible,
      lodLevel: info.currentLod,
      castShadow: info.shadowCasting,
      projectedPx: 0,
      updateStride: 1,
    };
    this.syncBatchWorld(item);
    this.items.set(handle, item);
    this.totalFullDetailTriangles += item.tiers[0]?.triangles ?? 0;
    if (item.zone) this.zoneCounts.set(item.zone, (this.zoneCounts.get(item.zone) ?? 0) + 1);
    this.grid.upsert(handle, item.cx, item.cy, item.cz, item.radius, item.zone);
    this.pendingInitIds.push(handle);
    return handle;
  }

  /** Register any external scene object (`THREE.LOD`, `Group`, `InstancedMesh` bucket, etc.) for SSE + spatial control. */
  registerObject(desc: ManagedLodObjectDescriptor): number {
    assertFiniteBounds(desc.center, desc.radius, 'SceneLodController.registerObject');
    const handle = this.nextHandle++;
    const worldScale = Math.max(1e-4, desc.worldScale ?? 1);
    const item: ManagedItem = {
      handle,
      batchHandle: -1,
      localCx: desc.center.x,
      localCy: desc.center.y,
      localCz: desc.center.z,
      localRadius: Math.max(0, desc.radius),
      cx: desc.center.x,
      cy: desc.center.y,
      cz: desc.center.z,
      radius: Math.max(0, desc.radius),
      worldScale,
      tiers: desc.tiers,
      scaledTiers: buildScaledTiers(desc.tiers, worldScale),
      zone: desc.zone,
      shadowAllowed: desc.castShadow ?? true,
      visible: true,
      lodLevel: 0,
      castShadow: desc.castShadow ?? true,
      projectedPx: 0,
      updateStride: 1,
      onStateChange: desc.onStateChange,
    };
    this.items.set(handle, item);
    this.totalFullDetailTriangles += item.tiers[0]?.triangles ?? 0;
    if (item.zone) this.zoneCounts.set(item.zone, (this.zoneCounts.get(item.zone) ?? 0) + 1);
    this.grid.upsert(handle, item.cx, item.cy, item.cz, item.radius, item.zone);
    this.pendingInitIds.push(handle);
    return handle;
  }

  /** Register a pre-built HLOD proxy cluster that collapses live `memberHandles` at far viewing distances. */
  registerHlodCluster(
    cluster: HlodCluster,
    memberHandles: readonly number[],
    options: RegisterHlodOptions = {},
  ): number {
    const valid: { handle: number; zone: string | undefined }[] = [];
    for (const h of memberHandles) {
      const m = this.items.get(h);
      if (m) valid.push({ handle: h, zone: m.zone });
    }
    return this.hlodTracker.register(cluster, valid, options.zone, options.maxErrorPx ?? this.hlodMaxErrorPx);
  }

  /** Update a batched instance's transform and spatial index position (detaching from stale static HLOD clusters if moved outside). */
  updateBatchedTransform(handle: number, matrix: T.Matrix4): boolean {
    const item = this.items.get(handle);
    if (!item || item.batchHandle < 0 || !this.batchManager) return false;
    this.batchManager.group.updateWorldMatrix(true, false);
    this.batchManager.setInstanceTransform(item.batchHandle, matrix);
    const info = this.batchManager.getInstanceInfo(item.batchHandle);
    const reg = info ? this.batchManager.getRegisteredAsset(info.assetId) : undefined;
    if (!info || !reg) return false;
    item.localCx = info.worldCenter.x;
    item.localCy = info.worldCenter.y;
    item.localCz = info.worldCenter.z;
    item.localRadius = info.worldRadius;
    this.syncBatchWorld(item);
    const nextScale = item.radius / Math.max(1e-6, reg.boundingSphere.radius);
    if (Math.abs(nextScale - item.worldScale) > 1e-6) {
      item.worldScale = nextScale;
      item.scaledTiers = buildScaledTiers(item.tiers, nextScale);
    }
    this.hlodTracker.detachIfOutside(handle, item.cx, item.cy, item.cz, item.radius, this.onMemberDetached);
    if (!this.hlodTracker.isMemberCollapsed(handle)) {
      this.grid.upsert(handle, item.cx, item.cy, item.cz, item.radius, item.zone);
    }
    return true;
  }

  /** Update a custom registered object's world bounding sphere and optional world scale for SSE tier errors. */
  updateObjectBounds(handle: number, center: T.Vector3, radius: number, worldScale?: number): boolean {
    assertFiniteBounds(center, radius, 'SceneLodController.updateObjectBounds');
    const item = this.items.get(handle);
    if (!item) return false;
    item.localCx = center.x;
    item.localCy = center.y;
    item.localCz = center.z;
    item.localRadius = Math.max(0, radius);
    item.cx = center.x;
    item.cy = center.y;
    item.cz = center.z;
    item.radius = item.localRadius;
    if (worldScale !== undefined && Number.isFinite(worldScale)) {
      const nextScale = Math.max(1e-4, worldScale);
      if (Math.abs(nextScale - item.worldScale) > 1e-6) {
        item.worldScale = nextScale;
        item.scaledTiers = buildScaledTiers(item.tiers, nextScale);
      }
    }
    this.hlodTracker.detachIfOutside(handle, item.cx, item.cy, item.cz, item.radius, this.onMemberDetached);
    if (!this.hlodTracker.isMemberCollapsed(handle)) {
      this.grid.upsert(handle, item.cx, item.cy, item.cz, item.radius, item.zone);
    }
    return true;
  }

  remove(handle: number): boolean {
    const item = this.items.get(handle);
    if (!item) return false;
    this.hlodTracker.removeMember(handle, this.onMemberDetached);
    if (item.batchHandle >= 0 && this.batchManager) {
      this.batchManager.removeInstance(item.batchHandle);
    }
    this.totalFullDetailTriangles = Math.max(0, this.totalFullDetailTriangles - (item.tiers[0]?.triangles ?? 0));
    if (item.zone) {
      const next = (this.zoneCounts.get(item.zone) ?? 1) - 1;
      if (next <= 0) this.zoneCounts.delete(item.zone);
      else this.zoneCounts.set(item.zone, next);
    }
    this.grid.remove(handle);
    this.items.delete(handle);
    this.seenStamp.delete(handle);
    return true;
  }

  shouldUpdateDynamic(handle: number, frameIndex: number): boolean {
    const item = this.items.get(handle);
    if (!item || !item.visible || item.updateStride <= 0) return false;
    return ((frameIndex + handle) % item.updateStride) === 0;
  }

  getItemState(handle: number): ManagedLodState | undefined {
    const item = this.items.get(handle);
    if (!item) return undefined;
    return {
      visible: item.visible,
      lodLevel: item.lodLevel,
      castShadow: item.castShadow,
      projectedPx: item.projectedPx,
      updateStride: item.updateStride,
    };
  }

  private applyItemState(
    item: ManagedItem,
    visible: boolean,
    lodLevel: number,
    castShadow: boolean,
    projectedPx: number,
    updateStride: number,
  ): void {
    const changed =
      item.visible !== visible
      || (visible && item.lodLevel !== lodLevel)
      || item.castShadow !== castShadow;
    item.projectedPx = projectedPx;
    item.updateStride = updateStride;
    if (!changed) return;

    item.visible = visible;
    if (visible) item.lodLevel = lodLevel;
    item.castShadow = visible && castShadow;

    if (item.batchHandle >= 0 && this.batchManager) {
      if (visible) this.batchManager.setInstanceLod(item.batchHandle, lodLevel);
      this.batchManager.setInstanceVisible(item.batchHandle, visible);
      this.batchManager.setInstanceShadow(item.batchHandle, item.castShadow);
    }
    if (item.onStateChange) {
      item.onStateChange({
        visible: item.visible,
        lodLevel: item.lodLevel,
        castShadow: item.castShadow,
        projectedPx,
        updateStride,
      });
    }
  }

  private syncBatchGroupTransformIfMoved(): void {
    if (!this.batchManager) return;
    this.batchManager.group.updateWorldMatrix(true, false);
    const mw = this.batchManager.group.matrixWorld;
    if (this.hasBatchWorld && mw.equals(this.lastBatchWorld)) return;
    this.lastBatchWorld.copy(mw);
    this.hasBatchWorld = true;
    const groupScale = matrixMaxScale(mw);
    for (const item of this.items.values()) {
      if (item.batchHandle < 0) continue;
      this.syncBatchWorld(item);
      const info = this.batchManager.getInstanceInfo(item.batchHandle);
      const reg = info ? this.batchManager.getRegisteredAsset(info.assetId) : undefined;
      if (reg) {
        const nextScale = (item.localRadius * groupScale) / Math.max(1e-6, reg.boundingSphere.radius);
        if (Math.abs(nextScale - item.worldScale) > 1e-6) {
          item.worldScale = nextScale;
          item.scaledTiers = buildScaledTiers(item.tiers, nextScale);
        }
      }
      if (!this.hlodTracker.isMemberCollapsed(item.handle)) {
        this.grid.upsert(item.handle, item.cx, item.cy, item.cz, item.radius, item.zone);
      }
    }
  }

  /** Run one visibility, SSE LOD, HLOD collapse, and shadow-eligibility pass for `camera`. */
  update(camera: T.Camera, viewportHeightPx: number): SceneLodFrameStats {
    this.syncBatchGroupTransformIfMoved();
    const { isOrtho, nearDist } = extractCameraFrustum(camera, this.projScreen, this.frustum, this.camPos, this.camForward);
    const projScale = computeProjectionScale(camera, viewportHeightPx);
    const stamp = ++this.frameStamp;

    if (this.pendingInitIds.length) {
      for (const pid of this.pendingInitIds) this.prevVisibleIds.push(pid);
      this.pendingInitIds.length = 0;
    }

    const hlodRes = this.hlodTracker.evaluate({
      frustum: this.frustum,
      camPos: this.camPos,
      camForward: this.camForward,
      nearDist,
      projScale,
      isOrtho,
      hysteresis: this.hysteresis,
      cullBelowPx: this.cullBelowPx,
      hasHiddenZones: this.hiddenZones.size > 0,
      isZoneVisible: z => this.grid.isZoneVisible(z),
      onMemberCollapsed: h => {
        const m = this.items.get(h);
        if (m) {
          this.grid.remove(h);
          this.applyItemState(m, false, m.lodLevel, false, 0, 0);
        }
      },
      onMemberExpanded: this.onMemberDetached,
    });

    const gridStats = this.grid.queryFrustum(this.frustum, this.candidateIds);
    this.currVisibleIds.length = 0;

    let visibleObjects = 0;
    let sizeCulled = 0;
    let shadowCasters = 0;
    let activeTriangles = hlodRes.triangles;
    const lodCounts: number[] = [];

    for (const id of this.candidateIds) {
      const item = this.items.get(id);
      if (!item) continue;

      const dist = computeViewDepth(item, this.camPos, this.camForward, nearDist, isOrtho);
      const screenPx = computeProjectedPixels(item.radius, dist, projScale, isOrtho);

      const currentForSelect = item.visible ? item.lodLevel : -1;
      const nextLod = selectLodLevel(
        item.scaledTiers,
        item.radius,
        dist,
        projScale,
        currentForSelect,
        {
          maxErrorPx: this.maxErrorPx,
          cullBelowPx: this.cullBelowPx,
          hysteresis: this.hysteresis,
        },
        isOrtho,
      );

      if (nextLod < 0) {
        sizeCulled++;
        this.applyItemState(item, false, item.lodLevel, false, screenPx, 0);
        continue;
      }

      const castShadow =
        item.batchHandle >= 0 && this.batchManager && !this.batchManager.useShadowProxy
          ? (this.batchManager.getInstanceInfo(item.batchHandle)?.tiers[nextLod]?.opaqueGeoId ?? -1) >= 0
          : item.shadowAllowed
            && shouldCastShadow(item.radius, dist, projScale, this.shadowMinPx, item.castShadow, this.hysteresis, isOrtho);
      const stride = screenPx >= this.midUpdatePx ? 1 : screenPx >= this.farUpdatePx ? 2 : 4;

      this.applyItemState(item, true, nextLod, castShadow, screenPx, stride);
      this.seenStamp.set(id, stamp);
      this.currVisibleIds.push(id);
      visibleObjects++;
      if (castShadow) shadowCasters++;
      lodCounts[nextLod] = (lodCounts[nextLod] ?? 0) + 1;
      activeTriangles += item.tiers[nextLod]?.triangles ?? 0;
    }

    for (const id of this.prevVisibleIds) {
      if (this.seenStamp.get(id) === stamp || this.hlodTracker.isMemberCollapsed(id)) continue;
      const item = this.items.get(id);
      if (item && item.visible) {
        this.applyItemState(item, false, item.lodLevel, false, 0, 0);
      }
    }

    const swap = this.prevVisibleIds;
    this.prevVisibleIds = this.currVisibleIds;
    this.currVisibleIds = swap;

    const fullDetailTriangles = this.totalFullDetailTriangles;
    let zoneCulled = 0;
    for (const z of this.hiddenZones) zoneCulled += this.zoneCounts.get(z) ?? 0;

    const totalObjects = this.items.size;
    const frustumCulled = Math.max(0, totalObjects - visibleObjects - sizeCulled - zoneCulled - hlodRes.collapsedObjects);

    return {
      totalObjects,
      visibleObjects,
      frustumCulled,
      sizeCulled,
      zoneCulled,
      hlodActiveClusters: hlodRes.activeClusters,
      hlodCollapsedObjects: hlodRes.collapsedObjects,
      lodCounts,
      activeTriangles,
      fullDetailTriangles,
      triangleReduction: fullDetailTriangles > 0 ? 1 - activeTriangles / fullDetailTriangles : 0,
      shadowCasters,
      visibleCells: gridStats.visibleCells,
      totalCells: gridStats.totalCells,
    };
  }

  dispose(): void {
    if (this.batchManager) {
      for (const item of this.items.values()) {
        if (item.batchHandle >= 0) this.batchManager.removeInstance(item.batchHandle);
      }
    }
    this.hlodTracker.dispose();
    this.grid.clear();
    this.items.clear();
    this.zoneCounts.clear();
    this.hiddenZones.clear();
    this.seenStamp.clear();
    this.totalFullDetailTriangles = 0;
    this.prevVisibleIds.length = this.currVisibleIds.length = this.pendingInitIds.length = 0;
    this.hasBatchWorld = false;
  }
}
