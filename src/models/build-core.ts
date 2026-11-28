import * as T from 'three';
import { resolveModelParams } from '../capabilities/param-schema';
import { getModelParamSpecs, type Recipe } from '../data/recipe';
import { attachOriginalCapabilities } from './capabilities';
import { character } from './character';
import { drone } from './drone';
import { cargo, rover, tower } from './equipment';
import { getExpansionAsset } from './expansion/registry';
import { finishes } from './parts';
import { findVariationMeta, getVariationModifier } from './variations-meta';

/**
 * Pure synchronous builder for the 6 core procedural starters plus any currently registered
 * expansion packs and variation modifiers. Never statically imports lazy packs or motions.
 */
export function buildCoreModel(
  recipe: Recipe,
  isMissingPack?: (template: string, variation?: string) => boolean,
): T.Group {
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
          if (isMissingPack?.(recipe.template, recipe.variation)) {
            throw new Error('Expansion pack not loaded for template: ' + recipe.template);
          }
          throw new Error('Unknown or unloaded template: ' + recipe.template + ' (register its pack first via registerPack)');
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
