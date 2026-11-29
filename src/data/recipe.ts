import {
  parseRecipeParams,
  type ModelParamSpec,
} from '../capabilities/param-schema.ts';
import { extraAssetsMeta } from '../models/collections/meta.ts';
import { discoveredPackTaxonomy, expansionMeta } from '../models/expansion/meta.ts';
import {
  DEFAULT_VARIATION_ID,
  findVariationMeta as findVariation,
  variationKey,
  variationsMetaForTemplate as variationsForTemplate,
  type VariationSummary,
} from '../models/variations-meta.ts';
import { currentVariation } from './model-replacements.ts';
import { buildCatalogEntries, type CatalogEntry, type Recipe, type TemplateId } from './catalog-core.ts';
import {
  matchCatalogEntries,
  searchCatalogEntries,
  type CatalogSearchQuery,
  type CatalogSearchResult,
  type TagCount,
} from './tags.ts';
import {
  buildCatalogTaxonomy,
  type CatalogCollectionSummary,
  type CatalogThemeSummary,
} from './taxonomy.ts';

export type {
  CatalogCollectionSummary,
  CatalogEntry,
  CatalogSearchQuery,
  CatalogSearchResult,
  CatalogThemeSummary,
  Recipe,
  TagCount,
  TemplateId,
  VariationSummary,
};

export interface ModelVariationEntry extends VariationSummary {
  key: string;
  template: TemplateId;
  category: CatalogEntry['category'];
  recipe: Recipe;
}

export const catalog: readonly CatalogEntry[] = buildCatalogEntries(
  extraAssetsMeta,
  expansionMeta,
  discoveredPackTaxonomy,
);

const catalogById = new Map<string, CatalogEntry>(catalog.map(entry => [entry.id, entry]));

interface SearchableCatalogRecord extends CatalogEntry {
  readonly name: string;
}

const searchableCatalog: readonly SearchableCatalogRecord[] = catalog.map(entry => ({
  ...entry,
  name: entry.recipe.name,
}));

/** Search starter catalog entries by tags, theme, category, pack, or free text (supporting `#tag`, `tag:`, `-tag`). */
export function searchCatalog(query?: string | CatalogSearchQuery): CatalogSearchResult<CatalogEntry> {
  const result = searchCatalogEntries(searchableCatalog, query);
  return {
    items: result.items.map(item => catalogById.get(item.id) ?? item),
    total: result.total,
    facets: result.facets,
  };
}

/** Return sorted tag counts across the full catalog or narrowed to a search/filter query. */
export function listTags(query?: string | CatalogSearchQuery): readonly TagCount[] {
  return searchCatalogEntries(searchableCatalog, query).facets.tags;
}

/** Return the ordered two-level Theme + Sub-collection taxonomy across the full catalog or a narrowed query. */
export function listTaxonomy(query?: string | CatalogSearchQuery): readonly CatalogThemeSummary[] {
  const entries = query ? matchCatalogEntries(searchableCatalog, query) : catalog;
  return buildCatalogTaxonomy(entries);
}

const templateIds = new Set<string>(catalog.map(entry => entry.id));

function isTemplate(value: unknown): value is TemplateId {
  return typeof value === 'string' && templateIds.has(value);
}

function color(value: unknown, field: string): string {
  if (typeof value !== 'string' || !/^#[\da-f]{6}$/i.test(value)) {
    throw new Error(`${field} must be a six-digit hex color such as #e8aa36.`);
  }
  return value.toLowerCase();
}

function dimension(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0.65 || value > 1.5) {
    throw new Error(`${field} must be a number from 0.65 to 1.5.`);
  }
  return value;
}

const extraParamsById = new Map<string, readonly ModelParamSpec[] | undefined>([
  ...extraAssetsMeta.map(asset => [asset.id, asset.params] as const),
  ...expansionMeta.map(asset => [asset.id, asset.params] as const),
]);

/** Return declared model-specific structural parameter specs for a template/variation pair. */
export function getModelParamSpecs(template: TemplateId, variation?: string): readonly ModelParamSpec[] | undefined {
  const current = currentVariation(template, variation);
  const varDef = findVariation(current.template, current.variation);
  return varDef?.paramSpecs ?? extraParamsById.get(current.template);
}

/** Validate inputs at the point of import. Recipes carry data only. */
export function parseRecipe(input: unknown): Recipe {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('A recipe must be a JSON object.');
  const value = input as Record<string, unknown>;
  const allowed = ['version', 'template', 'variation', 'name', 'primary', 'accent', 'scale', 'proportion', 'detail', 'quality', 'params'];
  if (Object.keys(value).some(key => !allowed.includes(key))) throw new Error('The recipe contains an unknown field.');
  if (value.version !== 1) throw new Error('The recipe must use version 1.');
  if (typeof value.template !== 'string') throw new Error('Choose a template from the studio catalog.');
  if (value.variation !== undefined && (typeof value.variation !== 'string' || !value.variation.trim())) {
    throw new Error('variation must be a registered variation id.');
  }
  const current = currentVariation(value.template, value.variation?.trim());
  if (!isTemplate(current.template)) throw new Error('Choose a template from the studio catalog.');
  const variation = current.variation === DEFAULT_VARIATION_ID ? undefined : current.variation;
  if (variation && !findVariation(current.template, variation)) {
    throw new Error(`Unknown variation "${variation}" for template "${current.template}".`);
  }
  if (typeof value.name !== 'string' || !value.name.trim() || Array.from(value.name).length > 80) {
    throw new Error('Give the recipe a name between 1 and 80 characters.');
  }
  if (typeof value.detail !== 'boolean') throw new Error('detail must be true or false.');
  if (value.quality !== undefined && value.quality !== 'standard' && value.quality !== 'hd') {
    throw new Error('quality must be standard or hd.');
  }
  const paramSpecs = getModelParamSpecs(current.template, variation);
  const params = parseRecipeParams(value.params, paramSpecs);
  return {
    version: 1, template: current.template, ...(variation ? { variation } : {}), name: value.name.trim(), detail: value.detail,
    ...(value.quality === undefined ? {} : { quality: value.quality }),
    ...(params ? { params } : {}),
    primary: color(value.primary, 'primary'), accent: color(value.accent, 'accent'),
    scale: dimension(value.scale, 'scale'), proportion: dimension(value.proportion, 'proportion'),
  };
}

/** Resolve the full recipe for a given template and variation id (defaults to the base model). */
export function resolveVariationRecipe(template: TemplateId, variation?: string): Recipe {
  ({ template, variation } = currentVariation(template, variation));
  const entry = catalog.find(row => row.id === template);
  if (!entry) throw new Error('Choose a template from the studio catalog.');
  if (!variation || variation === DEFAULT_VARIATION_ID) return { ...entry.recipe };
  const def = findVariation(template, variation);
  if (!def) throw new Error(`Unknown variation "${variation}" for template "${template}".`);
  return parseRecipe({
    ...entry.recipe,
    ...(def.recipe ?? {}),
    template,
    variation: def.id,
  });
}

/** Enumerate all stored variations (including 'default') across the whole dataset or for one template. */
export function listVariations(template?: TemplateId): ModelVariationEntry[] {
  const entries = template ? catalog.filter(row => row.id === template) : catalog;
  const rows: ModelVariationEntry[] = [];
  for (const entry of entries) {
    rows.push({
      key: variationKey(entry.id, DEFAULT_VARIATION_ID),
      template: entry.id,
      id: DEFAULT_VARIATION_ID,
      label: 'Default',
      situation: entry.description,
      category: entry.category,
      recipe: { ...entry.recipe },
    });
    for (const def of variationsForTemplate(entry.id)) {
      rows.push({
        key: variationKey(entry.id, def.id),
        template: entry.id,
        id: def.id,
        label: def.label,
        situation: def.situation,
        category: entry.category,
        recipe: resolveVariationRecipe(entry.id, def.id),
      });
    }
  }
  return rows;
}
