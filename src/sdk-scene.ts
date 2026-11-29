/**
 * Standalone, catalog-free Three.js scene-scaling toolkit (`dist/sdk/scene.js`).
 * Import this entrypoint in any Three.js game (with zero dependency on Form Foundry's model catalog or motions)
 * for QEM mesh simplification, multi-LOD generation, screen-space error (SSE) selection, spatial tile culling,
 * unified multi-LOD `BatchedMesh` packing, Hierarchical LOD (HLOD) merging, and shadow/update-rate tiering.
 */
export { parseLodTiers } from './capabilities/lod-schema';
export type { AssetLodTierSpec } from './capabilities/lod-schema';
export {
  buildAssetLodBundle,
  createAssetLodFromObject as createAssetLod,
} from './scene/asset-lod';
export type {
  AssetLodBundle,
  AssetLodOptions,
  AssetLodTier,
  LodRecipeSource,
  ThreeLodOptions,
} from './scene/asset-lod';
export { SceneBatchManager } from './scene/batch-manager';
export type {
  BatchInstanceInfo,
  BatchInstanceOptions,
  RegisteredBatchAsset,
  RegisteredBatchTier,
  SceneBatchManagerOptions,
  SceneBatchStats,
} from './scene/batch-manager';
export {
  bakeObjectToUnifiedGeometry,
  ensureIndexedNormalizedGeometry,
  measureObjectGeometryStats,
} from './scene/geometry-normalize';
export type {
  BakeUnifiedOptions,
  ObjectGeometryStats,
  UnifiedGeometryBuckets,
} from './scene/geometry-normalize';
export { buildHlodCluster } from './scene/hlod';
export type { HlodBuildOptions, HlodCluster, HlodClusterItem } from './scene/hlod';
export { SceneLodController } from './scene/lod-controller';
export type {
  ManagedLodObjectDescriptor,
  ManagedLodState,
  RegisterHlodOptions,
  SceneLodControllerOptions,
  SceneLodFrameStats,
} from './scene/lod-controller';
export { simplifyGeometry } from './scene/simplify';
export type { SimplifyOptions, SimplifyResult } from './scene/simplify';
export { SpatialHashGrid } from './scene/spatial-grid';
export type { SpatialFrustumStats, SpatialGridOptions } from './scene/spatial-grid';
export {
  computeProjectedErrorPx,
  computeProjectedPixels,
  computeProjectionScale,
  distanceForProjectedError,
  distanceForProjectedPixels,
  selectLodLevel,
  shouldCastShadow,
} from './scene/sse';
export type { LodSelectionTier, SelectLodOptions } from './scene/sse';
