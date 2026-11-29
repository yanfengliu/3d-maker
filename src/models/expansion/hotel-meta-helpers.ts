import type { ModelParamSpec } from '../../capabilities/schema.ts';
import type { BrowseCategory } from '../../data/browse.ts';
import type { ExpansionMetaItem } from './types.ts';

export const HOTEL_COLORWAY_OPTIONS = [
  { value: 'grand-heritage', label: 'Grand Heritage (Walnut & Brass)' },
  { value: 'coastal-resort', label: 'Coastal Resort (Teak & Sand)' },
  { value: 'boutique-slate', label: 'Boutique Slate & Champagne' },
  { value: 'art-deco-emerald', label: 'Art Deco Emerald & Gilt' },
] as const;

export const GH = 'grand-heritage';
export const CR = 'coastal-resort';
export const BS = 'boutique-slate';
export const AD = 'art-deco-emerald';

const CW_HEX: Readonly<Record<string, readonly [string, string]>> = {
  [GH]: ['#4e3525', '#a88a50'],
  [CR]: ['#8f6742', '#a68952'],
  [BS]: ['#3c454e', '#ab966e'],
  [AD]: ['#254e45', '#b09250'],
};

export const HOTEL_TONE_PARAM: ModelParamSpec = {
  name: 'tone',
  label: 'Surface tone',
  type: 'range',
  min: 0,
  max: 1,
  step: 0.05,
  default: 0.32,
  describe: 'Per-panel matte vertex-color tonal variation',
};

export function hotelCw(defaultId = GH): ModelParamSpec {
  return {
    name: 'colorway',
    label: 'Colorway',
    type: 'choice',
    options: [...HOTEL_COLORWAY_OPTIONS],
    default: defaultId,
    describe: 'Curated matte architectural and hospitality finish preset',
  };
}

export function hotelTog(name: string, label: string, describe?: string, def = true): ModelParamSpec {
  return { name, label, type: 'toggle', default: def, describe: describe ?? `Toggle ${label.toLowerCase()}` };
}

export type HotelToggleRow = readonly [name: string, label: string, describe?: string];

export type CompactHotelRow = readonly [
  id: string,
  name: string,
  primary: string,
  accent: string,
  extraTags: string,
  description: string,
  defaultCw?: string | undefined,
  toggles?: readonly HotelToggleRow[] | undefined,
  browseCategory?: BrowseCategory | undefined,
  realProp?: 1 | undefined,
];

export function makeHotelMeta(
  pack: string,
  prefix: string,
  baseTags: readonly string[],
  rows: readonly CompactHotelRow[],
  category: ExpansionMetaItem['category'] = 'Object',
  defaultBrowse: BrowseCategory = 'prop',
): readonly ExpansionMetaItem[] {
  return rows.map(([id, name, primary, accent, extraTags, description, defaultCw, toggles, browseCategory, realProp], idx) => {
    const fallback = defaultCw ? CW_HEX[defaultCw] : undefined;
    return {
      id,
      code: `${prefix}-${String(idx + 1).padStart(2, '0')}`,
      name,
      category,
      browseCategory: browseCategory ?? defaultBrowse,
      pack,
      theme: 'hotel',
      collection: pack,
      tags: [...new Set(['hotel', 'hospitality', ...baseTags, ...(extraTags ? extraTags.split(' ') : [])])],
      primary: primary || (fallback?.[0] ?? '#4e3525'),
      accent: accent || (fallback?.[1] ?? '#a88a50'),
      description,
      ...(realProp ? { scaleClass: 'real-prop' as const } : {}),
      ...(defaultCw !== undefined
        ? { params: [hotelCw(defaultCw), ...(toggles ?? []).map(([n, l, d]) => hotelTog(n, l, d)), HOTEL_TONE_PARAM] }
        : {}),
    };
  });
}
