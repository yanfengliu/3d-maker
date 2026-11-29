import type * as T from 'three';
import type { Recipe } from '../data/recipe';
import { buildCoreModel } from './build-core';
import { COLLECTIONS_PACK_ID, extraMetaById } from './collections/meta';
import { ensureExpansionPackLoaded } from './expansion/lazy';
import { expansionPackOf } from './expansion/meta';
import { isExpansionPackLoaded } from './expansion/registry';
import { areVariationModifiersLoaded, findVariationMeta } from './variations-meta';

function studioPackOf(templateId: string): string | undefined {
  return extraMetaById.has(templateId) ? COLLECTIONS_PACK_ID : expansionPackOf(templateId);
}

let pendingVariations: Promise<void> | null = null;
let loadedOptimize: ((root: T.Group) => unknown) | null = null;
let pendingOptimize: Promise<void> | null = null;

function ensureVariationModifiersLoaded(): Promise<void> {
  if (areVariationModifiersLoaded()) return Promise.resolve();
  pendingVariations ??= import('./variations')
    .then(() => undefined)
    .finally(() => { pendingVariations = null; });
  return pendingVariations;
}

/** Lazily load `optimizeForGame` outside the initial startup bundle. */
export function ensureStudioOptimizeLoaded(): Promise<void> {
  if (loadedOptimize) return Promise.resolve();
  pendingOptimize ??= import('./optimize-game')
    .then(mod => { loadedOptimize = mod.optimizeForGame; })
    .finally(() => { pendingOptimize = null; });
  return pendingOptimize;
}

/** Run `optimizeForGame` if its lazy chunk is loaded, otherwise trigger loading in the background. */
export function optimizeStudioModel(root: T.Group): void {
  if (loadedOptimize) loadedOptimize(root);
  else void ensureStudioOptimizeLoaded();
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
  if (!loadedOptimize) tasks.push(ensureStudioOptimizeLoaded());
  if (tasks.length) await Promise.all(tasks);
}

/**
 * Browser-studio synchronous model builder for the 6 core starters and any already-loaded
 * collection, expansion pack, or variation modifiers. Never statically imports lazy packs.
 */
export function buildStudioModel(recipe: Recipe): T.Group {
  return buildCoreModel(recipe, needsExpansionLoad);
}
