import type { ExpansionMetaItem } from './types.ts';

type ObjectRow = readonly [
  id: string,
  number: number,
  primary: string,
  accent: string,
  tags: string | null,
  description: string,
  displayName?: string,
];

export function makeObjectPackMeta(
  pack: string,
  prefix: string,
  browseCategory: ExpansionMetaItem['browseCategory'],
  rows: readonly ObjectRow[],
): readonly ExpansionMetaItem[] {
  return rows.map(([id, number, primary, accent, tags, description, displayName]) => ({
    id,
    code: `${prefix}-${String(number).padStart(2, '0')}`,
    category: 'Object',
    browseCategory,
    name: displayName ?? id.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '),
    primary,
    accent,
    description,
    pack,
    ...(tags === null ? {} : { tags: tags === '' ? [] : tags.split(' ') }),
  }));
}

export interface CompactPackDefaults {
  readonly pack: string;
  readonly prefix: string;
  readonly category: ExpansionMetaItem['category'];
  readonly browseCategory: ExpansionMetaItem['browseCategory'];
  readonly theme?: string;
  readonly collection?: string;
  readonly baseTags?: readonly string[];
}

export type CompactRow = readonly [
  id: string,
  number: number,
  primary: string,
  accent: string,
  tags: string | null,
  description: string,
  displayName?: string | null,
  browseCategory?: ExpansionMetaItem['browseCategory'] | null,
  collection?: string | null,
];

export function makeCompactPackMeta(
  defaults: CompactPackDefaults,
  rows: readonly CompactRow[],
): readonly ExpansionMetaItem[] {
  const { pack, prefix, category, browseCategory, theme, collection, baseTags } = defaults;
  return rows.map(([id, number, primary, accent, tags, description, displayName, rowBrowse, rowCol]) => {
    const extraTags = tags === null ? [] : tags === '' ? [] : tags.split(' ');
    const mergedTags = baseTags ? [...baseTags, ...extraTags] : tags === null ? undefined : extraTags;
    const col = rowCol ?? collection;
    return {
      id,
      code: `${prefix}-${String(number).padStart(2, '0')}`,
      category,
      browseCategory: rowBrowse ?? browseCategory,
      name: displayName ?? id.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '),
      primary,
      accent,
      description,
      pack,
      ...(theme ? { theme } : {}),
      ...(col ? { collection: col } : {}),
      ...(mergedTags ? { tags: mergedTags } : {}),
    };
  });
}
