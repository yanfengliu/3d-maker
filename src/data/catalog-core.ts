import type { ModelParamValues } from '../capabilities/param-schema.ts';
import type { ExpansionMetaItem } from '../models/expansion/types.ts';
import {
  DEFAULT_VARIATION_ID,
  variationsMetaForTemplate,
  type VariationSummary,
} from '../models/variations-meta.ts';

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
  recipe: Recipe;
  description: string;
  variations: readonly VariationSummary[];
}

function starter(
  id: TemplateId,
  code: string,
  category: CatalogEntry['category'],
  name: string,
  primary: string,
  accent: string,
  description: string,
): CatalogEntry {
  const named = variationsMetaForTemplate(id).map(v => ({ id: v.id, label: v.label, situation: v.situation }));
  return {
    id,
    code,
    category,
    description,
    recipe: { version: 1, template: id, name, primary, accent, scale: 1, proportion: 1, detail: true, quality: 'hd' },
    variations: [{ id: DEFAULT_VARIATION_ID, label: 'Default', situation: description }, ...named],
  };
}

export const coreStarterCatalog: readonly CatalogEntry[] = [
  starter('relay-drone', 'RD-01', 'Object', 'Relay Drone', '#efb634', '#e8e4cf', 'A field quadcopter built around a compact sensor pod.'),
  starter('field-rover', 'FR-02', 'Object', 'Field Rover', '#d67c43', '#e9ddc6', 'An all-terrain rover for ground surveys.'),
  starter('survey-bot', 'SB-03', 'Character', 'Survey Bot', '#a6bfc2', '#e9d58b', 'An articulated field robot built for inspection work.'),
  starter('cargo-pod', 'CP-04', 'Object', 'Cargo Pod', '#91a68c', '#e7d9b7', 'A reinforced equipment pod for field transport.'),
  starter('signal-tower', 'ST-05', 'Object', 'Signal Tower', '#ddc5a0', '#d86b4d', 'A remote communications station with a directional antenna.'),
  starter('field-pilot', 'FP-06', 'Character', 'Field Pilot', '#cf8361', '#e7d7bb', 'A suited pilot equipped for field operations.'),
];

/** Assemble the full ordered catalog from base collection metadata and discovered expansion packs. */
export function buildCatalogEntries(
  extraMeta: readonly ExpansionMetaItem[],
  expansionMeta: readonly ExpansionMetaItem[],
): readonly CatalogEntry[] {
  return [
    ...coreStarterCatalog,
    ...extraMeta.map(asset =>
      starter(asset.id, asset.code, asset.category, asset.name, asset.primary, asset.accent, asset.description),
    ),
    ...expansionMeta.map(asset =>
      starter(asset.id, asset.code, asset.category, asset.name, asset.primary, asset.accent, asset.description),
    ),
  ];
}
