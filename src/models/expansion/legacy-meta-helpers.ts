import type { ExpansionMetaItem } from './types.ts';

type ObjectRow = readonly [
  id: string,
  primary: string,
  accent: string,
  tags: string,
  description: string,
  displayName?: string,
];

export function makeObjectPackMeta(
  pack: string,
  prefix: string,
  browseCategory: ExpansionMetaItem['browseCategory'],
  rows: readonly ObjectRow[],
): readonly ExpansionMetaItem[] {
  // Row order defines the published numeric codes, as in the hotel and garden packs. Append new rows.
  return rows.map(([id, primary, accent, tags, description, displayName], index) => ({
    id,
    code: `${prefix}-${String(index + 1).padStart(2, '0')}`,
    category: 'Object',
    browseCategory,
    name: displayName ?? id.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '),
    primary,
    accent,
    description,
    pack,
    tags: tags.split(' '),
  }));
}
