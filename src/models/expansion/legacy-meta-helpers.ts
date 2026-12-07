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
