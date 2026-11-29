import * as T from 'three';
import { buildAssetLodBundle, type AssetLodBundle, type AssetLodOptions } from './asset-lod';
import {
  computeWorldSphere,
  DynamicBatchBucket,
  type BatchInstanceInfo,
  type BatchInstanceOptions,
  type RegisteredBatchAsset,
  type RegisteredBatchTier,
  type SceneBatchManagerOptions,
  type SceneBatchStats,
} from './batch-bucket';
import { bakeObjectToUnifiedGeometry } from './geometry-normalize';

export type {
  BatchInstanceInfo,
  BatchInstanceOptions,
  RegisteredBatchAsset,
  RegisteredBatchTier,
  SceneBatchManagerOptions,
  SceneBatchStats,
} from './batch-bucket';

interface InternalInstance {
  handle: number;
  asset: RegisteredBatchAsset;
  opaqueId: number;
  emissiveId: number;
  transparentId: number;
  shadowId: number;
  matrix: T.Matrix4;
  worldCenter: T.Vector3;
  worldRadius: number;
  currentLod: number;
  visible: boolean;
  shadowAllowed: boolean;
  shadowDesired: boolean;
  shadowCasting: boolean;
}

function isLodBundle(value: AssetLodBundle | T.Object3D): value is AssetLodBundle {
  return !(value instanceof T.Object3D) && 'tiers' in value && Array.isArray(value.tiers);
}

/**
 * Work around Three.js `BatchedMesh.setGeometryIdAt` not setting `_visibilityChanged` when both
 * `perObjectFrustumCulled` and `sortObjects` are false: force cache rebuild via a public visibility toggle.
 */
function swapGeometryDirtySafe(mesh: T.BatchedMesh, id: number, geoId: number, visible: boolean): void {
  mesh.setGeometryIdAt(id, geoId);
  if (visible && !mesh.perObjectFrustumCulled && !mesh.sortObjects) {
    mesh.setVisibleAt(id, false);
    mesh.setVisibleAt(id, true);
  } else {
    mesh.setVisibleAt(id, visible);
  }
}

/**
 * Multi-asset, multi-LOD `THREE.BatchedMesh` scene packer.
 * Collapses dozens or hundreds of distinct catalog assets and all their LOD tiers into 1-4 draw calls,
 * supporting O(1) per-instance LOD swapping (`setGeometryIdAt`), tinting, culling, and coarse shadow proxies.
 */
export class SceneBatchManager {
  readonly group = new T.Group();
  readonly useShadowProxy: boolean;
  private readonly opts: Required<Pick<SceneBatchManagerOptions, 'initialInstanceCapacity' | 'initialVertexCapacity' | 'initialIndexCapacity' | 'perObjectFrustumCulled' | 'sortObjects'>>;
  private readonly customEmissiveMat: T.Material | undefined;
  private readonly customTransparentMat: T.Material | undefined;
  private readonly opaqueBucket: DynamicBatchBucket;
  private emissiveBucket: DynamicBatchBucket | null = null;
  private transparentBucket: DynamicBatchBucket | null = null;
  private shadowBucket: DynamicBatchBucket | null = null;
  private readonly assets = new Map<string, RegisteredBatchAsset>();
  private readonly instances = new Map<number, InternalInstance>();
  private readonly white = new T.Color(0xffffff);
  private readonly tempColor = new T.Color();
  private nextHandle = 1;

  constructor(options: SceneBatchManagerOptions = {}) {
    this.group.name = 'SceneBatchManager';
    this.useShadowProxy = options.useShadowProxy ?? true;
    this.opts = {
      initialInstanceCapacity: options.initialInstanceCapacity ?? 512,
      initialVertexCapacity: options.initialVertexCapacity ?? 65536,
      initialIndexCapacity: options.initialIndexCapacity ?? 196608,
      perObjectFrustumCulled: options.perObjectFrustumCulled ?? true,
      sortObjects: options.sortObjects ?? true,
    };
    this.customEmissiveMat = options.emissiveMaterial;
    this.customTransparentMat = options.transparentMaterial;

    const opaqueMat = options.opaqueMaterial ?? new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.08,
    });
    this.opaqueBucket = new DynamicBatchBucket(
      'Batch_Opaque',
      opaqueMat,
      this.opts.initialInstanceCapacity,
      this.opts.initialVertexCapacity,
      this.opts.initialIndexCapacity,
      this.opts.perObjectFrustumCulled,
      this.opts.sortObjects,
    );
    this.opaqueBucket.mesh.castShadow = !this.useShadowProxy;
    this.opaqueBucket.mesh.receiveShadow = true;
    this.group.add(this.opaqueBucket.mesh);
  }

  private ensureEmissiveBucket(): DynamicBatchBucket {
    if (!this.emissiveBucket) {
      // Unlit vertex-colored basic material preserves each baked emissive hue and honors per-instance RGB tints cleanly.
      const mat = this.customEmissiveMat ?? new T.MeshBasicMaterial({ vertexColors: true });
      this.emissiveBucket = new DynamicBatchBucket(
        'Batch_Emissive',
        mat,
        Math.max(64, this.opts.initialInstanceCapacity >> 1),
        Math.max(4096, this.opts.initialVertexCapacity >> 2),
        Math.max(12288, this.opts.initialIndexCapacity >> 2),
        this.opts.perObjectFrustumCulled,
        this.opts.sortObjects,
      );
      this.emissiveBucket.mesh.castShadow = false;
      this.emissiveBucket.mesh.receiveShadow = false;
      this.group.add(this.emissiveBucket.mesh);
    }
    return this.emissiveBucket;
  }

  private ensureTransparentBucket(): DynamicBatchBucket {
    if (!this.transparentBucket) {
      const mat = this.customTransparentMat ?? new T.MeshStandardMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.45,
        roughness: 0.18,
        metalness: 0.05,
        depthWrite: false,
      });
      this.transparentBucket = new DynamicBatchBucket(
        'Batch_Transparent',
        mat,
        Math.max(64, this.opts.initialInstanceCapacity >> 1),
        Math.max(4096, this.opts.initialVertexCapacity >> 2),
        Math.max(12288, this.opts.initialIndexCapacity >> 2),
        this.opts.perObjectFrustumCulled,
        this.opts.sortObjects,
      );
      this.transparentBucket.mesh.castShadow = false;
      this.transparentBucket.mesh.receiveShadow = true;
      this.group.add(this.transparentBucket.mesh);
    }
    return this.transparentBucket;
  }

  private ensureShadowBucket(): DynamicBatchBucket {
    if (!this.shadowBucket) {
      const mat = new T.MeshBasicMaterial({
        colorWrite: false,
        depthWrite: false,
        depthTest: true,
        depthFunc: T.NeverDepth,
      });
      this.shadowBucket = new DynamicBatchBucket(
        'Batch_ShadowProxy',
        mat,
        this.opts.initialInstanceCapacity,
        Math.max(8192, this.opts.initialVertexCapacity >> 2),
        Math.max(24576, this.opts.initialIndexCapacity >> 2),
        this.opts.perObjectFrustumCulled,
        false,
      );
      this.shadowBucket.mesh.castShadow = true;
      this.shadowBucket.mesh.receiveShadow = false;
      this.group.add(this.shadowBucket.mesh);
    }
    return this.shadowBucket;
  }

  /** Register an `AssetLodBundle` or arbitrary Three.js `Object3D` (auto-building LODs if needed without disposing caller resources). */
  registerAsset(
    assetId: string,
    source: AssetLodBundle | T.Object3D,
    lodOptions?: AssetLodOptions,
  ): RegisteredBatchAsset {
    const existing = this.assets.get(assetId);
    if (existing) return existing;

    const ownsBundle = !isLodBundle(source);
    const bundle = ownsBundle ? buildAssetLodBundle(source, lodOptions) : source;
    const tiers: RegisteredBatchTier[] = [];

    for (const tier of bundle.tiers) {
      // Ignore tier-root visibility so previously rendered THREE.LOD bundles still bake inactive tiers.
      const baked = bakeObjectToUnifiedGeometry(tier.object, { rootRelative: true, ignoreRootVisibility: true });
      const opaqueGeoId = baked.opaque ? this.opaqueBucket.addGeometry(baked.opaque) : -1;
      const emissiveGeoId = baked.emissive ? this.ensureEmissiveBucket().addGeometry(baked.emissive) : -1;
      const transparentGeoId = baked.transparent ? this.ensureTransparentBucket().addGeometry(baked.transparent) : -1;
      const tris =
        (baked.opaque ? Math.floor((baked.opaque.getIndex()?.count ?? 0) / 3) : 0)
        + (baked.emissive ? Math.floor((baked.emissive.getIndex()?.count ?? 0) / 3) : 0)
        + (baked.transparent ? Math.floor((baked.transparent.getIndex()?.count ?? 0) / 3) : 0);
      baked.opaque?.dispose();
      baked.emissive?.dispose();
      baked.transparent?.dispose();
      tiers.push({
        level: tier.level,
        opaqueGeoId,
        emissiveGeoId,
        transparentGeoId,
        triangles: tris,
        errorMeters: tier.spec.errorMeters,
        ...(tier.spec.minScreenPx !== undefined ? { minScreenPx: tier.spec.minScreenPx } : {}),
      });
    }

    let shadowGeoId = -1;
    let shadowTriangles = 0;
    if (this.useShadowProxy && bundle.shadowProxy) {
      shadowGeoId = this.ensureShadowBucket().addGeometry(bundle.shadowProxy);
      shadowTriangles = Math.floor((bundle.shadowProxy.getIndex()?.count ?? 0) / 3);
    }

    const record: RegisteredBatchAsset = {
      assetId,
      tiers,
      shadowGeoId,
      shadowTriangles,
      boundingBox: bundle.boundingBox.clone(),
      boundingSphere: bundle.boundingSphere.clone(),
      specs: bundle.specs.map(s => ({ ...s })),
    };
    this.assets.set(assetId, record);
    if (ownsBundle) bundle.dispose();
    return record;
  }

  getRegisteredAsset(assetId: string): RegisteredBatchAsset | undefined {
    return this.assets.get(assetId);
  }

  /** Spawn a placed instance of a registered asset into the shared `BatchedMesh` buckets. Rejects mirrored matrices. */
  addInstance(assetId: string, matrix: T.Matrix4, options: BatchInstanceOptions = {}): number {
    if (matrix.determinant() < 0) {
      throw new RangeError('SceneBatchManager: negatively scaled (mirrored) matrices are not supported by THREE.BatchedMesh; bake mirrored assets before registration.');
    }
    const asset = this.assets.get(assetId);
    if (!asset || !asset.tiers.length) throw new Error(`SceneBatchManager: asset "${assetId}" is not registered.`);

    const lodIdx = Math.max(0, Math.min(asset.tiers.length - 1, options.initialLod ?? 0));
    const visible = options.visible ?? true;
    const shadowAllowed = options.castShadow ?? true;
    const tier = asset.tiers[lodIdx];
    if (!tier) throw new Error(`SceneBatchManager: asset "${assetId}" has no LOD tier ${String(lodIdx)}.`);
    const color = options.color !== undefined ? this.tempColor.set(options.color) : this.white;

    const firstOpaque = asset.tiers.find(t => t.opaqueGeoId >= 0)?.opaqueGeoId ?? -1;
    const firstEmissive = asset.tiers.find(t => t.emissiveGeoId >= 0)?.emissiveGeoId ?? -1;
    const firstTrans = asset.tiers.find(t => t.transparentGeoId >= 0)?.transparentGeoId ?? -1;

    let opaqueId = -1;
    if (firstOpaque >= 0) {
      const geoId = tier.opaqueGeoId >= 0 ? tier.opaqueGeoId : firstOpaque;
      opaqueId = this.opaqueBucket.addInstance(geoId);
      this.opaqueBucket.mesh.setMatrixAt(opaqueId, matrix);
      this.opaqueBucket.mesh.setColorAt(opaqueId, color);
      this.opaqueBucket.mesh.setVisibleAt(opaqueId, visible && tier.opaqueGeoId >= 0);
    }

    let emissiveId = -1;
    if (firstEmissive >= 0 && this.emissiveBucket) {
      const geoId = tier.emissiveGeoId >= 0 ? tier.emissiveGeoId : firstEmissive;
      emissiveId = this.emissiveBucket.addInstance(geoId);
      this.emissiveBucket.mesh.setMatrixAt(emissiveId, matrix);
      this.emissiveBucket.mesh.setColorAt(emissiveId, color);
      this.emissiveBucket.mesh.setVisibleAt(emissiveId, visible && tier.emissiveGeoId >= 0);
    }

    let transparentId = -1;
    if (firstTrans >= 0 && this.transparentBucket) {
      const geoId = tier.transparentGeoId >= 0 ? tier.transparentGeoId : firstTrans;
      transparentId = this.transparentBucket.addInstance(geoId);
      this.transparentBucket.mesh.setMatrixAt(transparentId, matrix);
      this.transparentBucket.mesh.setColorAt(transparentId, color);
      this.transparentBucket.mesh.setVisibleAt(transparentId, visible && tier.transparentGeoId >= 0);
    }

    let shadowId = -1;
    const shadowCasting = this.useShadowProxy
      ? visible && shadowAllowed && asset.shadowGeoId >= 0
      : visible && opaqueId >= 0;
    if (asset.shadowGeoId >= 0 && this.shadowBucket) {
      shadowId = this.shadowBucket.addInstance(asset.shadowGeoId);
      this.shadowBucket.mesh.setMatrixAt(shadowId, matrix);
      this.shadowBucket.mesh.setVisibleAt(shadowId, shadowCasting);
    }

    const worldCenter = new T.Vector3();
    const worldRadius = computeWorldSphere(asset.boundingSphere, matrix, worldCenter);
    const handle = this.nextHandle++;
    this.instances.set(handle, {
      handle,
      asset,
      opaqueId,
      emissiveId,
      transparentId,
      shadowId,
      matrix: matrix.clone(),
      worldCenter,
      worldRadius,
      currentLod: lodIdx,
      visible,
      shadowAllowed,
      shadowDesired: shadowAllowed,
      shadowCasting,
    });
    return handle;
  }

  setInstanceTransform(handle: number, matrix: T.Matrix4): boolean {
    if (matrix.determinant() < 0) {
      throw new RangeError('SceneBatchManager: negatively scaled (mirrored) matrices are not supported by THREE.BatchedMesh.');
    }
    const inst = this.instances.get(handle);
    if (!inst) return false;
    inst.matrix.copy(matrix);
    inst.worldRadius = computeWorldSphere(inst.asset.boundingSphere, matrix, inst.worldCenter);
    if (inst.opaqueId >= 0) this.opaqueBucket.mesh.setMatrixAt(inst.opaqueId, matrix);
    if (inst.emissiveId >= 0 && this.emissiveBucket) this.emissiveBucket.mesh.setMatrixAt(inst.emissiveId, matrix);
    if (inst.transparentId >= 0 && this.transparentBucket) this.transparentBucket.mesh.setMatrixAt(inst.transparentId, matrix);
    if (inst.shadowId >= 0 && this.shadowBucket) this.shadowBucket.mesh.setMatrixAt(inst.shadowId, matrix);
    return true;
  }

  setInstanceColor(handle: number, color: T.ColorRepresentation): boolean {
    const inst = this.instances.get(handle);
    if (!inst) return false;
    this.tempColor.set(color);
    if (inst.opaqueId >= 0) this.opaqueBucket.mesh.setColorAt(inst.opaqueId, this.tempColor);
    if (inst.emissiveId >= 0 && this.emissiveBucket) this.emissiveBucket.mesh.setColorAt(inst.emissiveId, this.tempColor);
    if (inst.transparentId >= 0 && this.transparentBucket) this.transparentBucket.mesh.setColorAt(inst.transparentId, this.tempColor);
    return true;
  }

  /** Switch an instance's active LOD tier in O(1) via `BatchedMesh.setGeometryIdAt` (invalidating draw-range cache safely). */
  setInstanceLod(handle: number, tierIndex: number): boolean {
    const inst = this.instances.get(handle);
    if (!inst) return false;
    const clamped = Math.max(0, Math.min(inst.asset.tiers.length - 1, tierIndex));
    if (inst.currentLod === clamped) return true;
    const tier = inst.asset.tiers[clamped];
    if (!tier) return false;
    inst.currentLod = clamped;
    if (inst.opaqueId >= 0) {
      if (tier.opaqueGeoId >= 0) swapGeometryDirtySafe(this.opaqueBucket.mesh, inst.opaqueId, tier.opaqueGeoId, inst.visible);
      else this.opaqueBucket.mesh.setVisibleAt(inst.opaqueId, false);
    }
    if (inst.emissiveId >= 0 && this.emissiveBucket) {
      if (tier.emissiveGeoId >= 0) swapGeometryDirtySafe(this.emissiveBucket.mesh, inst.emissiveId, tier.emissiveGeoId, inst.visible);
      else this.emissiveBucket.mesh.setVisibleAt(inst.emissiveId, false);
    }
    if (inst.transparentId >= 0 && this.transparentBucket) {
      if (tier.transparentGeoId >= 0) swapGeometryDirtySafe(this.transparentBucket.mesh, inst.transparentId, tier.transparentGeoId, inst.visible);
      else this.transparentBucket.mesh.setVisibleAt(inst.transparentId, false);
    }
    return true;
  }

  setInstanceVisible(handle: number, visible: boolean): boolean {
    const inst = this.instances.get(handle);
    if (!inst) return false;
    if (inst.visible === visible) return true;
    const tier = inst.asset.tiers[inst.currentLod];
    if (!tier) return false;
    inst.visible = visible;
    if (inst.opaqueId >= 0) this.opaqueBucket.mesh.setVisibleAt(inst.opaqueId, visible && tier.opaqueGeoId >= 0);
    if (inst.emissiveId >= 0 && this.emissiveBucket) this.emissiveBucket.mesh.setVisibleAt(inst.emissiveId, visible && tier.emissiveGeoId >= 0);
    if (inst.transparentId >= 0 && this.transparentBucket) this.transparentBucket.mesh.setVisibleAt(inst.transparentId, visible && tier.transparentGeoId >= 0);
    const nextShadow = this.useShadowProxy
      ? visible && inst.shadowDesired && inst.shadowAllowed && inst.shadowId >= 0
      : visible && inst.opaqueId >= 0;
    if (inst.shadowCasting !== nextShadow) {
      inst.shadowCasting = nextShadow;
      if (inst.shadowId >= 0 && this.shadowBucket) {
        this.shadowBucket.mesh.setVisibleAt(inst.shadowId, nextShadow);
      }
    }
    return true;
  }

  setInstanceShadow(handle: number, castShadow: boolean): boolean {
    const inst = this.instances.get(handle);
    if (!inst) return false;
    inst.shadowDesired = castShadow;
    const next = this.useShadowProxy
      ? castShadow && inst.visible && inst.shadowAllowed && inst.shadowId >= 0
      : inst.visible && inst.opaqueId >= 0;
    if (inst.shadowCasting === next) return true;
    inst.shadowCasting = next;
    if (inst.shadowId >= 0 && this.shadowBucket) {
      this.shadowBucket.mesh.setVisibleAt(inst.shadowId, next);
    }
    return true;
  }

  removeInstance(handle: number): boolean {
    const inst = this.instances.get(handle);
    if (!inst) return false;
    if (inst.opaqueId >= 0) this.opaqueBucket.deleteInstance(inst.opaqueId);
    if (inst.emissiveId >= 0 && this.emissiveBucket) this.emissiveBucket.deleteInstance(inst.emissiveId);
    if (inst.transparentId >= 0 && this.transparentBucket) this.transparentBucket.deleteInstance(inst.transparentId);
    if (inst.shadowId >= 0 && this.shadowBucket) this.shadowBucket.deleteInstance(inst.shadowId);
    this.instances.delete(handle);
    return true;
  }

  getInstanceInfo(handle: number): BatchInstanceInfo | undefined {
    const inst = this.instances.get(handle);
    if (!inst) return undefined;
    return {
      handle: inst.handle,
      assetId: inst.asset.assetId,
      worldCenter: inst.worldCenter,
      worldRadius: inst.worldRadius,
      currentLod: inst.currentLod,
      visible: inst.visible,
      shadowCasting: inst.shadowCasting,
      tiers: inst.asset.tiers,
      fullDetailTriangles: inst.asset.tiers[0]?.triangles ?? 0,
    };
  }

  getStats(): SceneBatchStats {
    let visibleInstances = 0;
    let activeTriangles = 0;
    let fullDetailTriangles = 0;
    let shadowCasters = 0;
    let visibleOpaque = 0;
    let visibleEmissive = 0;
    let visibleTransparent = 0;
    const lodCounts: number[] = [];

    for (const inst of this.instances.values()) {
      const fullTris = inst.asset.tiers[0]?.triangles ?? 0;
      fullDetailTriangles += fullTris;
      if (inst.visible) {
        visibleInstances++;
        const tier = inst.asset.tiers[inst.currentLod];
        activeTriangles += tier?.triangles ?? 0;
        lodCounts[inst.currentLod] = (lodCounts[inst.currentLod] ?? 0) + 1;
        if (tier && tier.opaqueGeoId >= 0 && inst.opaqueId >= 0) visibleOpaque++;
        if (tier && tier.emissiveGeoId >= 0 && inst.emissiveId >= 0) visibleEmissive++;
        if (tier && tier.transparentGeoId >= 0 && inst.transparentId >= 0) visibleTransparent++;
      }
      if (inst.shadowCasting) shadowCasters++;
    }

    let drawCalls = 0;
    if (visibleOpaque > 0) drawCalls++;
    if (visibleEmissive > 0) drawCalls++;
    if (visibleTransparent > 0) drawCalls++;
    if (this.useShadowProxy && this.shadowBucket && shadowCasters > 0) drawCalls++;

    return {
      registeredAssets: this.assets.size,
      totalInstances: this.instances.size,
      visibleInstances,
      culledInstances: this.instances.size - visibleInstances,
      drawCalls,
      activeTriangles,
      fullDetailTriangles,
      triangleReduction: fullDetailTriangles > 0 ? 1 - activeTriangles / fullDetailTriangles : 0,
      lodCounts,
      shadowCasters,
    };
  }

  dispose(): void {
    this.group.clear();
    this.opaqueBucket.dispose();
    this.emissiveBucket?.dispose();
    this.transparentBucket?.dispose();
    this.shadowBucket?.dispose();
    this.emissiveBucket = null;
    this.transparentBucket = null;
    this.shadowBucket = null;
    this.assets.clear();
    this.instances.clear();
  }
}
