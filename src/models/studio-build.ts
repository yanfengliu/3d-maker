import * as T from 'three';
import { resolveModelParams } from '../capabilities/param-schema';
import { getModelParamSpecs, type Recipe } from '../data/recipe';
import { attachOriginalCapabilities } from './capabilities';
import { character } from './character';
import { COLLECTIONS_PACK_ID, extraMetaById } from './collections/meta';
import { drone } from './drone';
import { cargo, rover, tower } from './equipment';
import { ensureExpansionPackLoaded } from './expansion/lazy';
import { expansionPackOf } from './expansion/meta';
import { getExpansionAsset, isExpansionPackLoaded } from './expansion/registry';
import { finishes } from './parts';
import {
  areVariationModifiersLoaded,
  findVariationMeta,
  getVariationModifier,
} from './variations-meta';

function studioPackOf(templateId: string): string | undefined {
  return extraMetaById.has(templateId) ? COLLECTIONS_PACK_ID : expansionPackOf(templateId);
}

let pendingVariations: Promise<void> | null = null;
function ensureVariationModifiersLoaded(): Promise<void> {
  if (areVariationModifiersLoaded()) return Promise.resolve();
  pendingVariations ??= import('./variations')
    .then(() => undefined)
    .finally(() => { pendingVariations = null; });
  return pendingVariations;
}

/** Report whether `templateId` (or its variation modifier) belongs to a lazy chunk not yet loaded. */
export function needsExpansionLoad(templateId: string, variation?: string): boolean {
  const packId = studioPackOf(templateId);
  if (packId !== undefined && !isExpansionPackLoaded(packId)) return true;
  const varMeta = findVariationMeta(templateId, variation);
  return Boolean(varMeta?.hasModifier && !areVariationModifiersLoaded());
}

/** Dynamically load the pack and/or variation modifiers owning `templateId` if needed. */
export async function ensureStudioTemplateLoaded(templateId: string, variation?: string): Promise<void> {
  const tasks: Promise<void>[] = [];
  const packId = studioPackOf(templateId);
  if (packId !== undefined && !isExpansionPackLoaded(packId)) {
    tasks.push(ensureExpansionPackLoaded(templateId));
  }
  const varMeta = findVariationMeta(templateId, variation);
  if (varMeta?.hasModifier && !areVariationModifiersLoaded()) {
    tasks.push(ensureVariationModifiersLoaded());
  }
  if (tasks.length) await Promise.all(tasks);
}

/**
 * Browser-studio synchronous model builder for the 6 core starters and any already-loaded
 * collection, expansion pack, or variation modifiers. Never statically imports lazy packs.
 */
export function buildStudioModel(recipe: Recipe): T.Group {
  const root = new T.Group();
  root.name = 'Asset';
  const palette = finishes(recipe);
  const variation = findVariationMeta(recipe.template, recipe.variation);
  const paramSpecs = getModelParamSpecs(recipe.template, recipe.variation);
  const resolvedParams = paramSpecs ? resolveModelParams(paramSpecs, recipe.params) : undefined;
  if (!variation?.replaceBase) {
    switch (recipe.template) {
      case 'relay-drone': drone(root, palette, recipe.detail); break;
      case 'field-rover': rover(root, palette, recipe.detail); break;
      case 'cargo-pod': cargo(root, palette, recipe.detail); break;
      case 'signal-tower': tower(root, palette, recipe.detail); break;
      case 'survey-bot': character(root, palette, false, recipe.detail); break;
      case 'field-pilot': character(root, palette, true, recipe.detail); break;
      default: {
        const build = getExpansionAsset(recipe.template)?.build;
        if (!build) {
          if (needsExpansionLoad(recipe.template, recipe.variation)) {
            throw new Error('Expansion pack not loaded for template: ' + recipe.template);
          }
          throw new Error('Unknown template: ' + recipe.template);
        }
        build(root, palette, recipe.detail, resolvedParams);
        break;
      }
    }
  }
  if (variation?.hasModifier) {
    const modify = getVariationModifier(recipe.template, recipe.variation);
    if (!modify) {
      throw new Error('Variation modifiers not loaded for: ' + recipe.template + '@' + variation.id);
    }
    modify(root, palette, recipe.detail, resolvedParams);
  }
  root.userData.recipe = { ...recipe, ...(recipe.params ? { params: { ...recipe.params } } : {}) };
  root.scale.set(recipe.scale * recipe.proportion, recipe.scale, recipe.scale);
  attachOriginalCapabilities(root, recipe);
  return root;
}
