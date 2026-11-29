import * as T from 'three';
import type { HlodCluster } from './hlod';
import { computeProjectedErrorPx, computeProjectedPixels } from './sse';

interface TrackedHlodCluster {
  id: number;
  cluster: HlodCluster;
  members: Set<number>;
  memberZoneCounts: Map<string, number>;
  zone: string | undefined;
  maxErrorPx: number;
  active: boolean;
}

export interface HlodEvaluationContext {
  frustum: T.Frustum;
  camPos: T.Vector3;
  camForward: T.Vector3;
  nearDist: number;
  projScale: number;
  isOrtho: boolean;
  hysteresis: number;
  cullBelowPx: number;
  hasHiddenZones: boolean;
  isZoneVisible: (zone: string | undefined) => boolean;
  onMemberCollapsed: (handle: number) => void;
  onMemberExpanded: (handle: number) => void;
}

/**
 * Manages HLOD cluster membership, stale-member detachment on transform/removal, zone consistency,
 * and O(transition) collapse state tracking for `SceneLodController`.
 */
export class HlodClusterTracker {
  readonly group = new T.Group();
  private readonly clusters = new Map<number, TrackedHlodCluster>();
  private readonly memberClusters = new Map<number, Set<number>>();
  private readonly activeCollapseCount = new Map<number, number>();
  private readonly tempSphere = new T.Sphere();
  private nextId = 1;

  constructor() {
    this.group.name = 'SceneHlodClusters';
  }

  isMemberCollapsed(handle: number): boolean {
    return this.activeCollapseCount.has(handle);
  }

  get collapsedMemberCount(): number {
    return this.activeCollapseCount.size;
  }

  register(
    cluster: HlodCluster,
    validMembers: readonly { handle: number; zone: string | undefined }[],
    zone: string | undefined,
    maxErrorPx: number,
  ): number {
    const id = this.nextId++;
    cluster.mesh.visible = false;
    if (!validMembers.length) return id;
    const members = new Set<number>();
    const memberZoneCounts = new Map<string, number>();
    for (const m of validMembers) {
      if (members.has(m.handle)) continue;
      members.add(m.handle);
      if (m.zone) memberZoneCounts.set(m.zone, (memberZoneCounts.get(m.zone) ?? 0) + 1);
    }
    this.group.add(cluster.mesh);
    this.clusters.set(id, { id, cluster, members, memberZoneCounts, zone, maxErrorPx, active: false });
    for (const h of members) {
      let set = this.memberClusters.get(h);
      if (!set) {
        set = new Set<number>();
        this.memberClusters.set(h, set);
      }
      set.add(id);
    }
    return id;
  }

  private detachFromCluster(
    handle: number,
    memberZone: string | undefined,
    entry: TrackedHlodCluster,
    onExpanded?: (handle: number) => void,
  ): void {
    if (!entry.members.delete(handle)) return;
    if (memberZone) {
      const next = (entry.memberZoneCounts.get(memberZone) ?? 1) - 1;
      if (next <= 0) entry.memberZoneCounts.delete(memberZone);
      else entry.memberZoneCounts.set(memberZone, next);
    }
    this.memberClusters.get(handle)?.delete(entry.id);
    if (entry.active) {
      const prev = this.activeCollapseCount.get(handle) ?? 0;
      if (prev <= 1) {
        this.activeCollapseCount.delete(handle);
        onExpanded?.(handle);
      } else {
        this.activeCollapseCount.set(handle, prev - 1);
      }
    }
    if (entry.members.size === 0) {
      entry.active = false;
      entry.cluster.mesh.visible = false;
      this.group.remove(entry.cluster.mesh);
      this.clusters.delete(entry.id);
    }
  }

  detachIfOutside(
    handle: number,
    memberZone: string | undefined,
    cx: number,
    cy: number,
    cz: number,
    radius: number,
    onExpanded?: (handle: number) => void,
  ): void {
    const cids = this.memberClusters.get(handle);
    if (!cids) return;
    for (const cid of [...cids]) {
      const entry = this.clusters.get(cid);
      if (!entry) {
        cids.delete(cid);
        continue;
      }
      const s = entry.cluster.boundingSphere;
      const d = Math.hypot(cx - s.center.x, cy - s.center.y, cz - s.center.z);
      if (d > s.radius + radius * 0.5) this.detachFromCluster(handle, memberZone, entry, onExpanded);
    }
  }

  removeMember(handle: number, memberZone: string | undefined): void {
    const cids = this.memberClusters.get(handle);
    if (cids) {
      for (const cid of [...cids]) {
        const entry = this.clusters.get(cid);
        if (entry) this.detachFromCluster(handle, memberZone, entry);
      }
      this.memberClusters.delete(handle);
    }
    this.activeCollapseCount.delete(handle);
  }

  evaluate(ctx: HlodEvaluationContext): { activeClusters: number; collapsedObjects: number; triangles: number } {
    let activeClusters = 0;
    let triangles = 0;

    for (const entry of this.clusters.values()) {
      let zoneOk = entry.members.size > 0 && ctx.isZoneVisible(entry.zone);
      if (zoneOk && ctx.hasHiddenZones) {
        for (const z of entry.memberZoneCounts.keys()) {
          if (!ctx.isZoneVisible(z)) {
            zoneOk = false;
            break;
          }
        }
      }

      const sphere = entry.cluster.boundingSphere;
      this.tempSphere.copy(sphere);
      const inFrustum = zoneOk && ctx.frustum.intersectsSphere(this.tempSphere);
      let shouldCollapse = false;

      if (inFrustum) {
        const dx = sphere.center.x - ctx.camPos.x;
        const dy = sphere.center.y - ctx.camPos.y;
        const dz = sphere.center.z - ctx.camPos.z;
        const forwardDepth = dx * ctx.camForward.x + dy * ctx.camForward.y + dz * ctx.camForward.z;
        const dist = Math.max(ctx.nearDist, forwardDepth - sphere.radius * 0.5);
        const errPx = computeProjectedErrorPx(entry.cluster.errorMeters, dist, ctx.projScale, ctx.isOrtho);
        const budget = entry.active
          ? entry.maxErrorPx * (1 + ctx.hysteresis)
          : entry.maxErrorPx * (1 - ctx.hysteresis);
        const screenPx = computeProjectedPixels(sphere.radius, dist, ctx.projScale, ctx.isOrtho);
        shouldCollapse = errPx <= budget && screenPx >= ctx.cullBelowPx;
      }

      if (shouldCollapse !== entry.active) {
        entry.active = shouldCollapse;
        entry.cluster.mesh.visible = shouldCollapse;
        if (shouldCollapse) {
          for (const mid of entry.members) {
            const nextCount = (this.activeCollapseCount.get(mid) ?? 0) + 1;
            this.activeCollapseCount.set(mid, nextCount);
            if (nextCount === 1) ctx.onMemberCollapsed(mid);
          }
        } else {
          for (const mid of entry.members) {
            const prev = this.activeCollapseCount.get(mid) ?? 0;
            if (prev <= 1) {
              this.activeCollapseCount.delete(mid);
              ctx.onMemberExpanded(mid);
            } else {
              this.activeCollapseCount.set(mid, prev - 1);
            }
          }
        }
      }

      if (entry.active) {
        activeClusters++;
        triangles += entry.cluster.outputTriangles;
      }
    }

    return {
      activeClusters,
      collapsedObjects: this.activeCollapseCount.size,
      triangles,
    };
  }

  dispose(): void {
    for (const entry of this.clusters.values()) {
      this.group.remove(entry.cluster.mesh);
      entry.cluster.dispose();
    }
    this.clusters.clear();
    this.memberClusters.clear();
    this.activeCollapseCount.clear();
  }
}
