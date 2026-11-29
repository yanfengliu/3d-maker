import * as T from 'three';
import type { BatchInstanceOptions, SceneBatchManager } from './batch-manager';
import type { HlodCluster } from './hlod';
import {
  buildScaledTiers,
  type ManagedLodObjectDescriptor,
  type ManagedLodState,
  type RegisterHlodOptions,
  type SceneLodControllerOptions,
  type SceneLodFrameStats,
} from './lod-types';
import { SpatialHashGrid } from './spatial-grid';
import {
  computeProjectedErrorPx,
  computeProjectedPixels,
  computeProjectionScale,
  selectLodLevel,
  shouldCastShadow,
  type LodSelectionTier,
} from './sse';

export type {
  ManagedLodObjectDescriptor,
  ManagedLodState,
  RegisterHlodOptions,
  SceneLodControllerOptions,
  SceneLodFrameStats,
} from './lod-types';

interface ManagedItem {
  handle: number;
  batchHandle: number;
  cx: number;
  cy: number;
  cz: number;
  radius: number;
  worldScale: number;
  tiers: readonly (LodSelectionTier & { triangles?: number })[];
  scaledTiers: readonly LodSelectionTier[];
  zone: string | undefined;
  shadowAllowed: boolean;
  visible: boolean;
  lodLevel: number;
  castShadow: boolean;
  projectedPx: number;
  updateStride: number;
  onStateChange?: (state: ManagedLodState) => void;
}

interface ManagedHlodCluster {
  id: number;
  cluster: HlodCluster;
  members: number[];
  zone: string | undefined;
  maxErrorPx: number;
  active: boolean;
}

/**
 * Unified per-frame Nanite-inspired SSE LOD, spatial tile culling, zone occlusion,
 * HLOD cluster collapse, shadow tiering, and dynamic update-rate throttling controller.
 */
export class SceneLodController {
  readonly grid: SpatialHashGrid;
  readonly batchManager: SceneBatchManager | null;
  readonly hlodGroup = new T.Group();
  maxErrorPx: number;
  cullBelowPx: number;
  hysteresis: number;
  shadowMinPx: number;
  hlodMaxErrorPx: number;
  midUpdatePx: number;
  farUpdatePx: number;

  private readonly items = new Map<number, ManagedItem>();
  private readonly clusters = new Map<number, ManagedHlodCluster>();
  private readonly zoneCounts = new Map<string, number>();
  private readonly hiddenZones = new Set<string>();
  private readonly collapsedStamp = new Map<number, number>();
  private readonly seenStamp = new Map<number, number>();
  private readonly candidateIds: number[] = [];
  private prevVisibleIds: number[] = [];
  private currVisibleIds: number[] = [];
  private readonly pendingInitIds: number[] = [];
  private readonly frustum = new T.Frustum();
  private readonly projScreen = new T.Matrix4();
  private readonly camPos = new T.Vector3();
  private readonly tempSphere = new T.Sphere();
  private totalFullDetailTriangles = 0;
  private nextHandle = 1;
  private nextClusterId = 1;
  private frameStamp = 0;

  constructor(options: SceneLodControllerOptions = {}) {
    this.hlodGroup.name = 'SceneHlodClusters';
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

  /** Spawn a batched asset instance and automatically register it for spatial + SSE LOD management. */
  addBatchedInstance(
    assetId: string,
    matrix: T.Matrix4,
    options: BatchInstanceOptions & { zone?: string } = {},
  ): number {
    if (!this.batchManager) {
      throw new Error('SceneLodController: cannot call addBatchedInstance without a batchManager.');
    }
    const batchHandle = this.batchManager.addInstance(assetId, matrix, options);
    const info = this.batchManager.getInstanceInfo(batchHandle);
    const reg = this.batchManager.getRegisteredAsset(assetId);
    if (!info || !reg) {
      throw new Error(`SceneLodController: failed to index registered asset "${assetId}".`);
    }
    const baseR = Math.max(1e-6, reg.boundingSphere.radius);
    const worldScale = info.worldRadius / baseR;
    const handle = this.nextHandle++;
    const item: ManagedItem = {
      handle,
      batchHandle,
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
    this.items.set(handle, item);
    this.totalFullDetailTriangles += item.tiers[0]?.triangles ?? 0;
    if (item.zone) this.zoneCounts.set(item.zone, (this.zoneCounts.get(item.zone) ?? 0) + 1);
    this.grid.upsert(handle, item.cx, item.cy, item.cz, item.radius, item.zone);
    this.pendingInitIds.push(handle);
    return handle;
  }

  /** Register any external scene object (`THREE.LOD`, `Group`, `InstancedMesh` bucket, etc.) for SSE + spatial control. */
  registerObject(desc: ManagedLodObjectDescriptor): number {
    const handle = this.nextHandle++;
    const worldScale = Math.max(1e-4, desc.worldScale ?? 1);
    const item: ManagedItem = {
      handle,
      batchHandle: -1,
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

  /** Register a pre-built HLOD proxy cluster that collapses `memberHandles` at far viewing distances. */
  registerHlodCluster(
    cluster: HlodCluster,
    memberHandles: readonly number[],
    options: RegisterHlodOptions = {},
  ): number {
    const id = this.nextClusterId++;
    cluster.mesh.visible = false;
    this.hlodGroup.add(cluster.mesh);
    this.clusters.set(id, {
      id,
      cluster,
      members: [...memberHandles],
      zone: options.zone,
      maxErrorPx: options.maxErrorPx ?? this.hlodMaxErrorPx,
      active: false,
    });
    return id;
  }

  /** Update a batched instance's transform and spatial index position. */
  updateBatchedTransform(handle: number, matrix: T.Matrix4): boolean {
    const item = this.items.get(handle);
    if (!item || item.batchHandle < 0 || !this.batchManager) return false;
    this.batchManager.setInstanceTransform(item.batchHandle, matrix);
    const info = this.batchManager.getInstanceInfo(item.batchHandle);
    const reg = info ? this.batchManager.getRegisteredAsset(info.assetId) : undefined;
    if (!info || !reg) return false;
    item.cx = info.worldCenter.x;
    item.cy = info.worldCenter.y;
    item.cz = info.worldCenter.z;
    item.radius = info.worldRadius;
    const nextScale = info.worldRadius / Math.max(1e-6, reg.boundingSphere.radius);
    if (Math.abs(nextScale - item.worldScale) > 1e-6) {
      item.worldScale = nextScale;
      item.scaledTiers = buildScaledTiers(item.tiers, nextScale);
    }
    this.grid.upsert(handle, item.cx, item.cy, item.cz, item.radius, item.zone);
    return true;
  }

  /** Update a custom registered object's world bounding sphere. */
  updateObjectBounds(handle: number, center: T.Vector3, radius: number): boolean {
    const item = this.items.get(handle);
    if (!item) return false;
    item.cx = center.x;
    item.cy = center.y;
    item.cz = center.z;
    item.radius = Math.max(0, radius);
    this.grid.upsert(handle, item.cx, item.cy, item.cz, item.radius, item.zone);
    return true;
  }

  remove(handle: number): boolean {
    const item = this.items.get(handle);
    if (!item) return false;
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
    this.collapsedStamp.delete(handle);
    this.seenStamp.delete(handle);
    return true;
  }

  /**
   * Distance-throttled update helper for dynamic entities (crowds, vehicles, mixers):
   * near items update every frame, mid every 2nd, far every 4th, off-screen/HLOD skipped.
   */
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

  /**
   * Run one visibility, SSE LOD, HLOD collapse, and shadow-eligibility pass for `camera`.
   * Executes in O(occupiedCells + visibleObjects) with zero heap allocations on steady frames.
   */
  update(camera: T.Camera, viewportHeightPx: number): SceneLodFrameStats {
    camera.updateMatrixWorld();
    this.projScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.projScreen);
    camera.getWorldPosition(this.camPos);

    const isOrtho = camera instanceof T.OrthographicCamera;
    const projScale = computeProjectionScale(camera, viewportHeightPx);
    const stamp = ++this.frameStamp;

    if (this.pendingInitIds.length) {
      for (const pid of this.pendingInitIds) this.prevVisibleIds.push(pid);
      this.pendingInitIds.length = 0;
    }

    // 1. Evaluate HLOD clusters first; active clusters collapse all member objects in O(1).
    let hlodActiveClusters = 0;
    let hlodCollapsedObjects = 0;
    let hlodTriangles = 0;

    for (const entry of this.clusters.values()) {
      const zoneOk = this.grid.isZoneVisible(entry.zone);
      const sphere = entry.cluster.boundingSphere;
      this.tempSphere.copy(sphere);
      const inFrustum = zoneOk && this.frustum.intersectsSphere(this.tempSphere);
      let shouldCollapse = false;

      if (inFrustum) {
        const dist = Math.max(0.01, this.camPos.distanceTo(sphere.center) - sphere.radius * 0.5);
        const errPx = computeProjectedErrorPx(entry.cluster.errorMeters, dist, projScale, isOrtho);
        const budget = entry.active
          ? entry.maxErrorPx * (1 + this.hysteresis)
          : entry.maxErrorPx * (1 - this.hysteresis);
        const screenPx = computeProjectedPixels(sphere.radius, dist, projScale, isOrtho);
        shouldCollapse = errPx <= budget && screenPx >= this.cullBelowPx;
      }

      entry.active = shouldCollapse;
      entry.cluster.mesh.visible = shouldCollapse;
      if (shouldCollapse) {
        hlodActiveClusters++;
        hlodTriangles += entry.cluster.outputTriangles;
        for (const mid of entry.members) {
          this.collapsedStamp.set(mid, stamp);
          const m = this.items.get(mid);
          if (m) {
            hlodCollapsedObjects++;
            this.applyItemState(m, false, m.lodLevel, false, 0, 0);
          }
        }
      }
    }

    // 2. Spatial grid tile-level frustum + zone query.
    const gridStats = this.grid.queryFrustum(this.frustum, this.candidateIds);
    this.currVisibleIds.length = 0;

    let visibleObjects = 0;
    let sizeCulled = 0;
    let shadowCasters = 0;
    let activeTriangles = hlodTriangles;
    const lodCounts: number[] = [];

    for (const id of this.candidateIds) {
      if (this.collapsedStamp.get(id) === stamp) continue;
      const item = this.items.get(id);
      if (!item) continue;

      const dx = item.cx - this.camPos.x;
      const dy = item.cy - this.camPos.y;
      const dz = item.cz - this.camPos.z;
      const dist = Math.max(0.01, Math.hypot(dx, dy, dz));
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

      const castShadow = item.shadowAllowed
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

    // 3. Hide only items that were visible on the previous frame (or newly added) and left visibility.
    for (const id of this.prevVisibleIds) {
      if (this.seenStamp.get(id) === stamp || this.collapsedStamp.get(id) === stamp) continue;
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
    const frustumCulled = Math.max(0, totalObjects - visibleObjects - sizeCulled - zoneCulled - hlodCollapsedObjects);

    return {
      totalObjects,
      visibleObjects,
      frustumCulled,
      sizeCulled,
      zoneCulled,
      hlodActiveClusters,
      hlodCollapsedObjects,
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
    for (const entry of this.clusters.values()) {
      this.hlodGroup.remove(entry.cluster.mesh);
      entry.cluster.dispose();
    }
    this.clusters.clear();
    this.grid.clear();
    this.items.clear();
    this.zoneCounts.clear();
    this.hiddenZones.clear();
    this.totalFullDetailTriangles = 0;
    this.collapsedStamp.clear();
    this.seenStamp.clear();
    this.prevVisibleIds.length = 0;
    this.currVisibleIds.length = 0;
    this.pendingInitIds.length = 0;
  }
}
