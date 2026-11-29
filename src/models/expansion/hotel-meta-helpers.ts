import type { ModelParamSpec } from '../../capabilities/schema.ts';
import type { ExpansionMetaItem } from './types.ts';

export const HOTEL_COLORWAY_OPTIONS = [
  { value: 'grand-heritage', label: 'Grand Heritage (Walnut & Brass)' },
  { value: 'coastal-resort', label: 'Coastal Resort (Teak & Sand)' },
  { value: 'boutique-slate', label: 'Boutique Slate & Champagne' },
  { value: 'art-deco-emerald', label: 'Art Deco Emerald & Gilt' },
] as const;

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

export function hotelCw(defaultId = 'grand-heritage'): ModelParamSpec {
  return {
    name: 'colorway',
    label: 'Colorway',
    type: 'choice',
    options: [...HOTEL_COLORWAY_OPTIONS],
    default: defaultId,
    describe: 'Curated matte architectural and hospitality finish preset',
  };
}

export function hotelTog(name: string, label: string, def: boolean, describe: string): ModelParamSpec {
  return { name, label, type: 'toggle', default: def, describe };
}

export function hotelParams(
  defaultCw: string,
  toggleName: string,
  toggleLabel: string,
  toggleDesc: string,
): readonly ModelParamSpec[] {
  return [hotelCw(defaultCw), hotelTog(toggleName, toggleLabel, true, toggleDesc), HOTEL_TONE_PARAM];
}

export interface CompactHotelItem {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly primary: string;
  readonly accent: string;
  readonly description: string;
  readonly tags: readonly string[];
  readonly params?: readonly ModelParamSpec[];
  readonly category?: ExpansionMetaItem['category'];
  readonly browseCategory?: ExpansionMetaItem['browseCategory'];
  readonly scaleClass?: ExpansionMetaItem['scaleClass'];
  readonly kit?: ExpansionMetaItem['kit'];
}

export function makeHotelMeta(
  pack: string,
  baseTags: readonly string[],
  items: readonly CompactHotelItem[],
): readonly ExpansionMetaItem[] {
  return items.map(item => ({
    id: item.id,
    code: item.code,
    name: item.name,
    category: item.category ?? 'Object',
    browseCategory: item.browseCategory ?? 'prop',
    pack,
    theme: 'hotel',
    collection: pack,
    tags: [...new Set(['hotel', 'hospitality', ...baseTags, ...item.tags])],
    primary: item.primary,
    accent: item.accent,
    description: item.description,
    ...(item.scaleClass !== undefined ? { scaleClass: item.scaleClass } : {}),
    ...(item.kit !== undefined ? { kit: item.kit } : {}),
    ...(item.params !== undefined ? { params: item.params } : {}),
  }));
}
