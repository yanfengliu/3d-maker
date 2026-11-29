import * as T from 'three';
import { addCharacterAnimations } from './animation/library';
import { composeAsset as composeAssetRaw, type ComposeAssetOptions } from './capabilities/compose';
import { parseRecipe } from './data/recipe';
import { buildModel } from './models';
import { optimizeForGame, type OptimizeForGameOptions } from './models/optimize-game';
import {
  buildAssetLodBundle,
  type AssetLodBundle,
  type AssetLodOptions,
  type ThreeLodOptions,
} from './scene/asset-lod';
export {
  catalog,
  getModelParamSpecs,
  listTags,
  listTaxonomy,
  listVariations,
  parseRecipe,
  resolveVariationRecipe,
  searchCatalog,
} from './data/recipe';
export type {
  CatalogCollectionSummary,
  CatalogEntry,
  CatalogSearchQuery,
  CatalogSearchResult,
  CatalogThemeSummary,
  ModelVariationEntry,
  Recipe,
  TagCount,
  TemplateId,
  VariationSummary,
} from './data/recipe';
export { createAssetController, inspectAsset, synthesizeRigClips } from './capabilities/runtime';
export type { AssetController } from './capabilities/runtime';
export { hasSand3dJoints, readSand3dCapabilities } from './capabilities/sand3d';
export { axisTuple } from './capabilities/rig-math';
export { computeCompositeBodies, validateComposite } from './capabilities/compose';
export type {
  ComposeAssetOptions,
  CompositePartInput,
  CompositeRigidBodySpec,
  CompositeSurfaceIssue,
  CompositeValidationResult,
} from './capabilities/compose';
export { createCompositeController } from './capabilities/compose-runtime';
export type { CompositeAssetController, PlayChildClipSpec } from './capabilities/compose-runtime';
export { obbContainedIn, obbOverlap, resolveAssetVolumes, validateScenePlacement } from './capabilities/obb';
export type {
  OrientedBox,
  PlacementOverlap,
  PlacementValidationOptions,
  PlacementValidationResult,
  ResolveVolumeOptions,
  ScenePlacementItem,
  Vec3Tuple,
} from './capabilities/obb';
export { checkRiggedSweep } from './capabilities/sweep';
export type { RiggedSweepIssue, RiggedSweepOptions, RiggedSweepReport } from './capabilities/sweep';
export { deriveSpatialMetadata } from './capabilities/spatial-derive';
export type { DerivedSpatialMetadata } from './capabilities/spatial-derive';
export { deriveIkMetadata } from './capabilities/ik-derive';
export { resolveModelParams } from './capabilities/param-schema';
export { applyVertexColorTone, mergeStaticParts } from './models/merge-static';
export type { MergeStaticOptions, MergeStaticReport, VertexColorShader } from './models/merge-static';
export { optimizeForGame } from './models/optimize-game';
export type { OptimizeForGameOptions, OptimizeForGameReport } from './models/optimize-game';
export {
  KitFrame,
  bboxFrame,
  createHingeOnFrame,
  gridFrames,
  jitterFrames,
  localFrame,
  placeOnFrame,
  ringFrames,
  varyValues,
} from './models/kit-frames';
export type { DirectionSpec, FrameHingeOptions, PlaceOnFrameOptions } from './models/kit-frames';
export { grainShader, heightBandShader, upwardBlendShader } from './models/kit-materials';
export type {
  AssetCapabilities,
  AssetDimensionsSpec,
  AssetIkSpec,
  AssetPhysicsSpec,
  AssetRuntimeState,
  Axis,
  AxisVector,
  ChoiceParamOption,
  ChoiceParamSpec,
  ClearanceZoneKind,
  ClearanceZoneSpec,
  ColliderLayer,
  ColliderShape,
  ColliderSpec,
  ColorZoneSpec,
  ColorwayPresetSpec,
  CompositeChildSpec,
  CompositeJointSpec,
  CompositeJointType,
  CompositeMountSpec,
  DecalSlotSpec,
  DetachablePartSpec,
  IkArmSegmentSpec,
  IkArmSpec,
  IkLegsSpec,
  IkLimbSpec,
  ModelParamSpec,
  ModelParamValue,
  ModelParamValues,
  NightZoneSpec,
  PhysicsCoupling,
  RangeParamSpec,
  RiggedMimicSpec,
  RiggedPartSpec,
  SpatialRestPose,
  SurfaceSpec,
  ToggleParamSpec,
} from './capabilities/schema';
export {
  bakeObjectToUnifiedGeometry,
  buildAssetLodBundle,
  buildHlodCluster,
  computeProjectedErrorPx,
  computeProjectedPixels,
  computeProjectionScale,
  distanceForProjectedError,
  distanceForProjectedPixels,
  ensureIndexedNormalizedGeometry,
  measureObjectGeometryStats,
  parseLodTiers,
  SceneBatchManager,
  SceneLodController,
  selectLodLevel,
  shouldCastShadow,
  simplifyGeometry,
  SpatialHashGrid,
} from './sdk-scene';
export type {
  AssetLodBundle,
  AssetLodOptions,
  AssetLodTier,
  AssetLodTierSpec,
  BakeUnifiedOptions,
  BatchInstanceInfo,
  BatchInstanceOptions,
  HlodBuildOptions,
  HlodCluster,
  HlodClusterItem,
  LodRecipeSource,
  LodSelectionTier,
  ManagedLodObjectDescriptor,
  ManagedLodState,
  ObjectGeometryStats,
  RegisteredBatchAsset,
  RegisteredBatchTier,
  RegisterHlodOptions,
  SceneBatchManagerOptions,
  SceneBatchStats,
  SceneLodControllerOptions,
  SceneLodFrameStats,
  SelectLodOptions,
  SimplifyOptions,
  SimplifyResult,
  SpatialFrustumStats,
  SpatialGridOptions,
  ThreeLodOptions,
  UnifiedGeometryBuckets,
} from './sdk-scene';
/** Build an independent animated Group from validated JSON for a three.js scene. */
export function createAsset(recipe: unknown, options?: { optimize?: boolean | OptimizeForGameOptions }) {
  const model = addCharacterAnimations(buildModel(parseRecipe(recipe)));
  if (options?.optimize) {
    optimizeForGame(model, typeof options.optimize === 'object' ? options.optimize : undefined);
  }
  return model;
}
/** Build a semantic 3-tier LOD bundle (`LOD0`, `LOD1`, `LOD2`) + shadow proxy from a recipe or arbitrary Three.js Object3D. */
export function buildAssetLod(recipeOrObject: unknown, options?: AssetLodOptions): AssetLodBundle {
  const mergedOpts: AssetLodOptions = {
    optimizeObject: g => { optimizeForGame(g); },
    ...options,
  };
  if (recipeOrObject instanceof T.Object3D) return buildAssetLodBundle(recipeOrObject, mergedOpts);
  const parsed = parseRecipe(recipeOrObject);
  return buildAssetLodBundle(
    {
      recipe: parsed as unknown as Record<string, unknown>,
      buildRecipe: r => createAsset(r),
    },
    mergedOpts,
  );
}
/** Build a ready-to-render `THREE.LOD` with SSE-derived distance thresholds alongside its `AssetLodBundle`. */
export function createAssetLod(
  recipeOrObject: unknown,
  options?: AssetLodOptions & ThreeLodOptions,
): { lod: T.LOD; bundle: AssetLodBundle } {
  const bundle = buildAssetLod(recipeOrObject, options);
  return { lod: bundle.toThreeLod(options), bundle };
}
/** Compose multiple assets or recipes into a scoped hierarchical Group with preserved knobs, animations, and physics coupling. */
export function composeAsset(options: ComposeAssetOptions) {
  return composeAssetRaw({
    ...options,
    buildRecipe: options.buildRecipe ?? (recipe => createAsset(recipe)),
  });
}
