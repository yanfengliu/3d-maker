import type { ModelParamValues } from '../capabilities/param-schema.ts';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../models/expansion/types.ts';
import {
  DEFAULT_VARIATION_ID,
  variationsMetaForTemplate,
  type VariationSummary,
} from '../models/variations-meta.ts';
import type { BrowseCategory } from './browse.ts';
import { deriveCatalogTags } from './tags.ts';
import {
  collectTaxonomyLabels,
  collectionDisplayLabel,
  resolveItemTaxonomy,
  themeDisplayLabel,
  type TaxonomyLabelLookup,
} from './taxonomy.ts';

export type TemplateId = string;

export interface Recipe {
  version: 1;
  template: TemplateId;
  variation?: string;
  name: string;
  primary: string;
  accent: string;
  scale: number;
  proportion: number;
  detail: boolean;
  quality?: 'standard' | 'hd';
  params?: ModelParamValues;
}

export interface CatalogEntry {
  id: TemplateId;
  code: string;
  category: 'Object' | 'Character';
  browseCategory: BrowseCategory;
  pack: string;
  theme: string;
  themeLabel: string;
  collection: string;
  collectionLabel: string;
  tags: readonly string[];
  recipe: Recipe;
  description: string;
  variations: readonly VariationSummary[];
}

interface EntryOptions {
  readonly browseCategory: BrowseCategory;
  readonly pack: string;
  readonly theme?: string;
  readonly collection?: string;
  readonly explicitTags?: readonly string[];
  readonly packTags?: readonly string[];
  readonly packTaxonomy?: ReadonlyMap<string, PackTaxonomyHint>;
  readonly taxonomyLabels?: TaxonomyLabelLookup;
}

function starter(
  id: TemplateId,
  code: string,
  category: CatalogEntry['category'],
  name: string,
  primary: string,
  accent: string,
  description: string,
  opts: EntryOptions,
): CatalogEntry {
  const named = variationsMetaForTemplate(id).map(v => ({ id: v.id, label: v.label, situation: v.situation }));
  const resolved = resolveItemTaxonomy(
    {
      id,
      code,
      pack: opts.pack,
      browseCategory: opts.browseCategory,
      ...(opts.theme ? { theme: opts.theme } : {}),
      ...(opts.collection ? { collection: opts.collection } : {}),
    },
    opts.packTaxonomy,
    opts.taxonomyLabels,
  );
  // Only feed explicitly declared theme/collection into tag derivation so pre-existing legacy
  // models keep their original tags without synthetic fallback theme tags polluting tag facets.
  const tags = deriveCatalogTags({
    id,
    code,
    name,
    description,
    browseCategory: opts.browseCategory,
    pack: opts.pack,
    ...(opts.theme ? { theme: resolved.theme } : {}),
    ...(opts.collection ? { collection: resolved.collection } : {}),
    ...(opts.explicitTags ? { explicitTags: opts.explicitTags } : {}),
    ...(opts.packTags ? { packTags: opts.packTags } : {}),
  });
  return {
    id,
    code,
    category,
    browseCategory: opts.browseCategory,
    pack: opts.pack,
    theme: resolved.theme,
    themeLabel: resolved.themeLabel,
    collection: resolved.collection,
    collectionLabel: resolved.collectionLabel,
    tags,
    description,
    recipe: { version: 1, template: id, name, primary, accent, scale: 1, proportion: 1, detail: true, quality: 'hd' },
    variations: [{ id: DEFAULT_VARIATION_ID, label: 'Default', situation: description }, ...named],
  };
}

export const coreStarterCatalog: readonly CatalogEntry[] = [
  starter('relay-drone', 'RD-01', 'Object', 'Relay Drone', '#efb634', '#e8e4cf', 'A field quadcopter built around a compact sensor pod.', { browseCategory: 'vehicle', pack: 'core', explicitTags: ['robot'] }),
  starter('field-rover', 'FR-02', 'Object', 'Field Rover', '#d67c43', '#e9ddc6', 'An all-terrain rover for ground surveys.', { browseCategory: 'vehicle', pack: 'core', explicitTags: ['robot'] }),
  starter('survey-bot', 'SB-03', 'Character', 'Survey Bot', '#a6bfc2', '#e9d58b', 'An articulated field robot built for inspection work.', { browseCategory: 'character', pack: 'core', explicitTags: ['humanoid', 'robot'] }),
  starter('cargo-pod', 'CP-04', 'Object', 'Cargo Pod', '#91a68c', '#e7d9b7', 'A reinforced equipment pod for field transport.', { browseCategory: 'prop', pack: 'core' }),
  starter('signal-tower', 'ST-05', 'Object', 'Signal Tower', '#ddc5a0', '#d86b4d', 'A remote communications station with a directional antenna.', { browseCategory: 'building', pack: 'core' }),
  starter('field-pilot', 'FP-06', 'Character', 'Field Pilot', '#cf8361', '#e7d7bb', 'A suited pilot equipped for field operations.', { browseCategory: 'character', pack: 'core', explicitTags: ['humanoid', 'human'] }),
];

function entryFromMeta(
  asset: ExpansionMetaItem,
  packTaxonomy?: ReadonlyMap<string, PackTaxonomyHint>,
  taxonomyLabels?: TaxonomyLabelLookup,
): CatalogEntry {
  const hint = packTaxonomy?.get(asset.pack);
  const theme = asset.theme ?? hint?.themeId;
  const collection = asset.collection ?? hint?.collectionId;
  return starter(asset.id, asset.code, asset.category, asset.name, asset.primary, asset.accent, asset.description, {
    browseCategory: asset.browseCategory,
    pack: asset.pack,
    ...(theme ? { theme } : {}),
    ...(collection ? { collection } : {}),
    ...(asset.tags ? { explicitTags: asset.tags } : {}),
    ...(hint?.tags ? { packTags: hint.tags } : {}),
    ...(packTaxonomy ? { packTaxonomy } : {}),
    ...(taxonomyLabels ? { taxonomyLabels } : {}),
  });
}

/** Assemble the full ordered catalog from base collection metadata and discovered expansion packs. */
export function buildCatalogEntries(
  extraMeta: readonly ExpansionMetaItem[],
  expansionMeta: readonly ExpansionMetaItem[],
  packTaxonomy?: ReadonlyMap<string, PackTaxonomyHint>,
): readonly CatalogEntry[] {
  const taxonomyLabels = collectTaxonomyLabels(packTaxonomy);
  const coreEntries = taxonomyLabels.themes.size > 0 || taxonomyLabels.collections.size > 0
    ? coreStarterCatalog.map(entry => ({
        ...entry,
        themeLabel: themeDisplayLabel(entry.theme, undefined, taxonomyLabels),
        collectionLabel: collectionDisplayLabel(entry.collection, undefined, entry.theme, taxonomyLabels),
      }))
    : coreStarterCatalog;
  return [
    ...coreEntries,
    ...extraMeta.map(asset => entryFromMeta(asset, packTaxonomy, taxonomyLabels)),
    ...expansionMeta.map(asset => entryFromMeta(asset, packTaxonomy, taxonomyLabels)),
  ];
}
