import type { ModelParamSpec } from '../../capabilities/schema.ts';
import type { BrowseCategory } from '../../data/browse.ts';
import type { ExpansionMetaItem } from './types.ts';

export const GARDEN_COLORWAY_OPTIONS = [
  { value: 'english-cottage', label: 'English Cottage (Cedar & Sage)' },
  { value: 'mediterranean-terracotta', label: 'Mediterranean (Terracotta & Olive)' },
  { value: 'zen-stone', label: 'Zen Stone (Granite & Bamboo)' },
  { value: 'botanical-conservatory', label: 'Botanical Conservatory (Iron & Verdigris)' },
] as const;

export function gardenCw(defaultId = 'english-cottage'): ModelParamSpec {
  return {
    name: 'colorway',
    label: 'Colorway',
    type: 'choice',
    options: [...GARDEN_COLORWAY_OPTIONS],
    default: defaultId,
    describe: 'Curated matte garden finish preset',
  };
}

export function gardenTog(name: string, label: string, describe?: string, def = true): ModelParamSpec {
  return { name, label, type: 'toggle', default: def, describe: describe ?? `Toggle ${label.toLowerCase()}` };
}

export function gardenTone(defaultValue = 0.34): ModelParamSpec {
  return {
    name: 'tone',
    label: 'Surface tone',
    type: 'range',
    min: 0,
    max: 1,
    step: 0.05,
    default: defaultValue,
    describe: 'Matte vertex-color tonal variation',
  };
}

export type GardenToggleRow = readonly [name: string, label: string, describe?: string];

export type CompactGardenRow = readonly [
  id: string,
  name: string,
  browseCategory: BrowseCategory,
  primary: string,
  accent: string,
  defaultCw: string,
  extraTags: string,
  description: string,
  toggles: readonly GardenToggleRow[],
  realProp?: 1,
];

export function makeGardenMeta(
  pack: string,
  prefix: string,
  baseTags: readonly string[],
  rows: readonly CompactGardenRow[],
  toneDefault = 0.34,
): readonly ExpansionMetaItem[] {
  const toneSpec = gardenTone(toneDefault);
  return rows.map(([id, name, browseCategory, primary, accent, defaultCw, extraTags, description, toggles, realProp], idx) => ({
    id,
    code: `${prefix}-${String(idx + 1).padStart(2, '0')}`,
    name,
    category: 'Object',
    browseCategory,
    pack,
    theme: 'garden',
    collection: pack,
    tags: [...baseTags, ...(extraTags ? extraTags.split(' ') : [])],
    primary,
    accent,
    description,
    ...(realProp ? { scaleClass: 'real-prop' as const } : {}),
    params: [gardenCw(defaultCw), ...toggles.map(([n, l, d]) => gardenTog(n, l, d)), toneSpec],
  }));
}
