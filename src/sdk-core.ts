import { composeAsset as composeAssetRaw, type ComposeAssetOptions } from './capabilities/compose';
import { parseRecipe } from './data/recipe';
import { buildCoreModel } from './models/build-core';
import type { ProceduralAssetDef } from './models/collection-types';
import { isExpansionPackLoaded, registerExpansionPack } from './models/expansion/registry';
import { optimizeForGame, type OptimizeForGameOptions } from './models/optimize-game';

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
export type { ProceduralAssetDef } from './models/collection-types';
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

/** Register a dynamically imported pack (`sdk/packs/<id>.js`) so `createAsset()` can build its templates synchronously. */
export function registerPack(packId: string, assets: readonly ProceduralAssetDef[]): void {
  registerExpansionPack(packId, assets);
}

/** Check whether a given pack ID has been registered into the modular SDK runtime. */
export function isPackLoaded(packId: string): boolean {
  return isExpansionPackLoaded(packId);
}

/**
 * Build a core starter or registered pack asset without bundling unused expansion packs or humanoid motions.
 * Load optional packs from `./packs/<id>.js`, scene-scaling LOD/batching from `./scene.js`, and humanoid motions from `./motions.js` on demand.
 */
export function createAsset(recipe: unknown, options?: { optimize?: boolean | OptimizeForGameOptions }) {
  const model = buildCoreModel(parseRecipe(recipe));
  if (options?.optimize) {
    optimizeForGame(model, typeof options.optimize === 'object' ? options.optimize : undefined);
  }
  return model;
}

/** Compose multiple assets or recipes into a scoped hierarchical Group using registered modular packs. */
export function composeAsset(options: ComposeAssetOptions) {
  return composeAssetRaw({
    ...options,
    buildRecipe: options.buildRecipe ?? (recipe => createAsset(recipe)),
  });
}
