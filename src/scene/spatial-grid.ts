import * as T from 'three';

export interface SpatialGridOptions {
  /** Horizontal (XZ) cell size in meters. Default `64`. */
  cellSize?: number;
}

interface SpatialEntry {
  id: number;
  cx: number;
  cy: number;
  cz: number;
  radius: number;
  zone: string | undefined;
  cellKeys: string[];
}

interface SpatialCell {
  key: string;
  box: T.Box3;
  boxDirty: boolean;
  items: number[];
}

export interface SpatialFrustumStats {
  totalCells: number;
  testedCells: number;
  visibleCells: number;
  candidateCount: number;
}

/**
 * Zero-allocation 2D XZ spatial hash grid with tight per-cell 3D AABBs and O(1) semantic zone toggles.
 * Frustum-culls entire tiles first so zoomed-in cameras skip off-screen world regions before touching instances.
 */
export class SpatialHashGrid {
  readonly cellSize: number;
  private readonly invCellSize: number;
  private readonly cells = new Map<string, SpatialCell>();
  private readonly entries = new Map<number, SpatialEntry>();
  private readonly hiddenZones = new Set<string>();
  private readonly querySeen = new Map<number, number>();
  private readonly tempSphere = new T.Sphere();
  private queryStamp = 0;

  constructor(options: SpatialGridOptions = {}) {
    const raw = options.cellSize;
    this.cellSize = Math.max(1, typeof raw === 'number' && Number.isFinite(raw) ? raw : 64);
    this.invCellSize = 1 / this.cellSize;
  }

  get size(): number {
    return this.entries.size;
  }

  get cellCount(): number {
    return this.cells.size;
  }

  /** Hide or show an entire semantic zone (e.g. closed terminal interiors when roofs are on) in O(1). */
  setZoneVisible(zone: string, visible: boolean): void {
    if (visible) this.hiddenZones.delete(zone);
    else this.hiddenZones.add(zone);
  }

  isZoneVisible(zone: string | undefined): boolean {
    return !zone || !this.hiddenZones.has(zone);
  }

  private cellRange(cx: number, cz: number, radius: number): [number, number, number, number] {
    const r = Math.max(0, radius);
    const minX = Math.floor((cx - r) * this.invCellSize);
    const maxX = Math.floor((cx + r) * this.invCellSize);
    const minZ = Math.floor((cz - r) * this.invCellSize);
    const maxZ = Math.floor((cz + r) * this.invCellSize);
    return [minX, maxX, minZ, maxZ];
  }

  private addToCell(key: string, entry: SpatialEntry): void {
    let cell = this.cells.get(key);
    if (!cell) {
      cell = {
        key,
        box: new T.Box3(
          new T.Vector3(entry.cx - entry.radius, entry.cy - entry.radius, entry.cz - entry.radius),
          new T.Vector3(entry.cx + entry.radius, entry.cy + entry.radius, entry.cz + entry.radius),
        ),
        boxDirty: false,
        items: [],
      };
      this.cells.set(key, cell);
    } else {
      cell.box.min.x = Math.min(cell.box.min.x, entry.cx - entry.radius);
      cell.box.min.y = Math.min(cell.box.min.y, entry.cy - entry.radius);
      cell.box.min.z = Math.min(cell.box.min.z, entry.cz - entry.radius);
      cell.box.max.x = Math.max(cell.box.max.x, entry.cx + entry.radius);
      cell.box.max.y = Math.max(cell.box.max.y, entry.cy + entry.radius);
      cell.box.max.z = Math.max(cell.box.max.z, entry.cz + entry.radius);
    }
    cell.items.push(entry.id);
    entry.cellKeys.push(key);
  }

  private removeFromCells(entry: SpatialEntry): void {
    for (const key of entry.cellKeys) {
      const cell = this.cells.get(key);
      if (!cell) continue;
      const idx = cell.items.indexOf(entry.id);
      if (idx >= 0) {
        const last = cell.items.pop();
        if (last !== undefined && idx < cell.items.length) cell.items[idx] = last;
      }
      if (cell.items.length === 0) {
        this.cells.delete(key);
      } else {
        cell.boxDirty = true;
      }
    }
    entry.cellKeys.length = 0;
  }

  private rebuildCellBox(cell: SpatialCell): void {
    cell.box.makeEmpty();
    for (let i = 0; i < cell.items.length; i++) {
      const id = cell.items[i];
      if (id === undefined) continue;
      const e = this.entries.get(id);
      if (!e) continue;
      cell.box.min.x = Math.min(cell.box.min.x, e.cx - e.radius);
      cell.box.min.y = Math.min(cell.box.min.y, e.cy - e.radius);
      cell.box.min.z = Math.min(cell.box.min.z, e.cz - e.radius);
      cell.box.max.x = Math.max(cell.box.max.x, e.cx + e.radius);
      cell.box.max.y = Math.max(cell.box.max.y, e.cy + e.radius);
      cell.box.max.z = Math.max(cell.box.max.z, e.cz + e.radius);
    }
    cell.boxDirty = false;
  }

  /** Insert or update an item's bounding sphere and optional semantic zone. */
  upsert(id: number, cx: number, cy: number, cz: number, radius: number, zone?: string): void {
    const r = Math.max(0, Number.isFinite(radius) ? radius : 0);
    const existing = this.entries.get(id);
    if (existing) {
      const [oldMinX, oldMaxX, oldMinZ, oldMaxZ] = this.cellRange(existing.cx, existing.cz, existing.radius);
      const [newMinX, newMaxX, newMinZ, newMaxZ] = this.cellRange(cx, cz, r);
      const sameCells = oldMinX === newMinX && oldMaxX === newMaxX && oldMinZ === newMinZ && oldMaxZ === newMaxZ;
      existing.cx = cx;
      existing.cy = cy;
      existing.cz = cz;
      existing.radius = r;
      existing.zone = zone;
      if (sameCells) {
        for (const key of existing.cellKeys) {
          const cell = this.cells.get(key);
          if (cell) cell.boxDirty = true;
        }
        return;
      }
      this.removeFromCells(existing);
      for (let gx = newMinX; gx <= newMaxX; gx++) {
        for (let gz = newMinZ; gz <= newMaxZ; gz++) {
          this.addToCell(`${String(gx)},${String(gz)}`, existing);
        }
      }
      return;
    }

    const entry: SpatialEntry = { id, cx, cy, cz, radius: r, zone, cellKeys: [] };
    this.entries.set(id, entry);
    const [minX, maxX, minZ, maxZ] = this.cellRange(cx, cz, r);
    for (let gx = minX; gx <= maxX; gx++) {
      for (let gz = minZ; gz <= maxZ; gz++) {
        this.addToCell(`${String(gx)},${String(gz)}`, entry);
      }
    }
  }

  remove(id: number): boolean {
    const entry = this.entries.get(id);
    if (!entry) return false;
    this.removeFromCells(entry);
    this.entries.delete(id);
    this.querySeen.delete(id);
    return true;
  }

  clear(): void {
    this.cells.clear();
    this.entries.clear();
    this.querySeen.clear();
  }

  /**
   * Collect IDs whose cell AABB and sphere intersect `frustum` and whose semantic zone is visible.
   * Reuses caller-supplied `outIds` array (`outIds.length = 0`) to avoid per-frame allocations.
   */
  queryFrustum(frustum: T.Frustum, outIds: number[]): SpatialFrustumStats {
    outIds.length = 0;
    const stamp = ++this.queryStamp;
    const sphere = this.tempSphere;
    let testedCells = 0;
    let visibleCells = 0;

    for (const cell of this.cells.values()) {
      testedCells++;
      if (cell.boxDirty) this.rebuildCellBox(cell);
      if (!frustum.intersectsBox(cell.box)) continue;
      visibleCells++;
      const items = cell.items;
      for (let i = 0; i < items.length; i++) {
        const id = items[i];
        if (id === undefined || this.querySeen.get(id) === stamp) continue;
        this.querySeen.set(id, stamp);
        const entry = this.entries.get(id);
        if (!entry) continue;
        if (entry.zone && this.hiddenZones.has(entry.zone)) continue;
        sphere.center.set(entry.cx, entry.cy, entry.cz);
        sphere.radius = entry.radius;
        if (frustum.intersectsSphere(sphere)) outIds.push(id);
      }
    }

    return {
      totalCells: this.cells.size,
      testedCells,
      visibleCells,
      candidateCount: outIds.length,
    };
  }

  /** Collect IDs within horizontal radius `radius` of `(cx, cz)` whose semantic zone is visible. */
  queryRadius(cx: number, cz: number, radius: number, outIds: number[]): number {
    outIds.length = 0;
    const r = Math.max(0, radius);
    const stamp = ++this.queryStamp;
    const [minX, maxX, minZ, maxZ] = this.cellRange(cx, cz, r);

    for (let gx = minX; gx <= maxX; gx++) {
      for (let gz = minZ; gz <= maxZ; gz++) {
        const cell = this.cells.get(`${String(gx)},${String(gz)}`);
        if (!cell) continue;
        const items = cell.items;
        for (let i = 0; i < items.length; i++) {
          const id = items[i];
          if (id === undefined || this.querySeen.get(id) === stamp) continue;
          this.querySeen.set(id, stamp);
          const entry = this.entries.get(id);
          if (!entry) continue;
          if (entry.zone && this.hiddenZones.has(entry.zone)) continue;
          const dx = entry.cx - cx;
          const dz = entry.cz - cz;
          const limit = r + entry.radius;
          if (dx * dx + dz * dz <= limit * limit) outIds.push(id);
        }
      }
    }
    return outIds.length;
  }
}
