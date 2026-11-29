import * as T from 'three';
import type { AssetLodTierSpec } from '../capabilities/lod-schema';
import { ensureIndexedNormalizedGeometry } from './geometry-normalize';

export interface SceneBatchManagerOptions {
  /** Initial instance capacity per `BatchedMesh` bucket (auto-grows transparently). Default `512`. */
  initialInstanceCapacity?: number;
  /** Initial vertex capacity per `BatchedMesh` bucket (auto-grows transparently). Default `65536`. */
  initialVertexCapacity?: number;
  /** Initial index capacity per `BatchedMesh` bucket (auto-grows transparently). Default `196608`. */
  initialIndexCapacity?: number;
  /** Enable Three.js built-in per-instance frustum culling on each `BatchedMesh`. Default `true`. */
  perObjectFrustumCulled?: boolean;
  /** Enable front-to-back opaque sorting for hardware Early-Z overdraw reduction. Default `true`. */
  sortObjects?: boolean;
  /** Cast shadows from a separate ultra-coarse shadow-proxy `BatchedMesh` instead of full LOD0 geometry. Default `true`. */
  useShadowProxy?: boolean;
  /** Custom opaque material override (must have `vertexColors: true`). */
  opaqueMaterial?: T.Material;
  /** Custom emissive material override (must have `vertexColors: true`). */
  emissiveMaterial?: T.Material;
  /** Custom transparent material override (must have `vertexColors: true`). */
  transparentMaterial?: T.Material;
}

export interface BatchInstanceOptions {
  /** Optional per-instance RGB color multiplier applied over baked vertex colors. */
  color?: T.ColorRepresentation;
  /** Initial LOD tier index (`0` = full detail). Default `0`. */
  initialLod?: number;
  /** Initial visibility. Default `true`. */
  visible?: boolean;
  /** Whether this instance is allowed to cast shadows (via shadow proxy or opaque bucket). Default `true`. */
  castShadow?: boolean;
}

export interface RegisteredBatchTier {
  level: number;
  opaqueGeoId: number;
  emissiveGeoId: number;
  transparentGeoId: number;
  triangles: number;
  errorMeters: number;
  minScreenPx?: number;
}

export interface RegisteredBatchAsset {
  assetId: string;
  tiers: RegisteredBatchTier[];
  shadowGeoId: number;
  shadowTriangles: number;
  boundingBox: T.Box3;
  boundingSphere: T.Sphere;
  specs: AssetLodTierSpec[];
}

export interface BatchInstanceInfo {
  handle: number;
  assetId: string;
  worldCenter: T.Vector3;
  worldRadius: number;
  currentLod: number;
  visible: boolean;
  shadowCasting: boolean;
  tiers: readonly RegisteredBatchTier[];
  fullDetailTriangles: number;
}

export interface SceneBatchStats {
  registeredAssets: number;
  totalInstances: number;
  visibleInstances: number;
  culledInstances: number;
  drawCalls: number;
  activeTriangles: number;
  fullDetailTriangles: number;
  triangleReduction: number;
  lodCounts: number[];
  shadowCasters: number;
}

/** Auto-growing wrapper around `THREE.BatchedMesh` with normalized indexed geometry uploads. */
export class DynamicBatchBucket {
  readonly mesh: T.BatchedMesh;
  readonly material: T.Material;
  private maxInstances: number;
  private maxVertices: number;
  private maxIndices: number;
  private usedVertices = 0;
  private usedIndices = 0;
  private activeInstances = 0;

  constructor(
    name: string,
    material: T.Material,
    maxInstances: number,
    maxVertices: number,
    maxIndices: number,
    perObjectFrustumCulled: boolean,
    sortObjects: boolean,
  ) {
    this.material = material;
    this.maxInstances = Math.max(16, maxInstances);
    this.maxVertices = Math.max(256, maxVertices);
    this.maxIndices = Math.max(512, maxIndices);
    this.mesh = new T.BatchedMesh(this.maxInstances, this.maxVertices, this.maxIndices, material);
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.perObjectFrustumCulled = perObjectFrustumCulled;
    this.mesh.sortObjects = sortObjects;
  }

  get instanceCount(): number {
    return this.activeInstances;
  }

  addGeometry(rawGeo: T.BufferGeometry): number {
    const geo = ensureIndexedNormalizedGeometry(rawGeo);
    const vCount = geo.getAttribute('position').count;
    const iCount = geo.getIndex()?.count ?? 0;
    if (this.usedVertices + vCount > this.maxVertices || this.usedIndices + iCount > this.maxIndices) {
      let nextV = this.maxVertices;
      let nextI = this.maxIndices;
      while (nextV < this.usedVertices + vCount) nextV *= 2;
      while (nextI < this.usedIndices + iCount) nextI *= 2;
      this.mesh.setGeometrySize(nextV, nextI);
      this.maxVertices = nextV;
      this.maxIndices = nextI;
    }
    const id = this.mesh.addGeometry(geo, vCount, iCount);
    this.usedVertices += vCount;
    this.usedIndices += iCount;
    geo.dispose();
    return id;
  }

  addInstance(geoId: number): number {
    if (this.mesh.instanceCount >= this.maxInstances) {
      this.maxInstances *= 2;
      this.mesh.setInstanceCount(this.maxInstances);
    }
    const id = this.mesh.addInstance(geoId);
    this.activeInstances++;
    return id;
  }

  deleteInstance(id: number): void {
    this.mesh.deleteInstance(id);
    this.activeInstances = Math.max(0, this.activeInstances - 1);
  }

  dispose(): void {
    this.mesh.dispose();
    this.material.dispose();
  }
}

export function computeWorldSphere(localSphere: T.Sphere, matrix: T.Matrix4, outCenter: T.Vector3): number {
  outCenter.copy(localSphere.center).applyMatrix4(matrix);
  const e = matrix.elements;
  const sx = Math.hypot(e[0], e[1], e[2]);
  const sy = Math.hypot(e[4], e[5], e[6]);
  const sz = Math.hypot(e[8], e[9], e[10]);
  return localSphere.radius * Math.max(sx, sy, sz, 1e-6);
}
