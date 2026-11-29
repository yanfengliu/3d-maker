import type { BrowseQuery } from '../data/browse';

export interface ActiveFilterChip {
  kind: 'source' | 'theme' | 'collection' | 'category' | 'tag' | 'query';
  label: string;
  value?: string;
}

/** Format a sidebar count badge, showing `matching/total` whenever another filter narrows it. */
export function formatSourceBadge(matching: number, total: number, narrowed: boolean): string {
  if (narrowed && total > 0) return `${String(matching)}/${String(total)}`;
  return String(total);
}

/** Combine active source, theme, collection, and category filter labels into the grid heading. */
export function formatListingTitle(
  filters: Pick<BrowseQuery, 'source' | 'category' | 'theme' | 'collection'>,
  sourceLabel: string,
  categoryLabel: string,
  themeLabel?: string,
  collectionLabel?: string,
): string {
  const parts: string[] = [];
  if (filters.source !== 'all') parts.push(sourceLabel);
  if (filters.theme && filters.theme !== 'all' && themeLabel) parts.push(themeLabel);
  if (filters.collection && filters.collection !== 'all' && collectionLabel) parts.push(collectionLabel);
  if (filters.category !== 'all') parts.push(categoryLabel);
  return parts.length ? parts.join(' · ') : 'All assets';
}

/** Return removable filter chips for every non-default active inventory filter. */
export function buildActiveFilterChips(
  filters: Pick<BrowseQuery, 'source' | 'category' | 'theme' | 'collection' | 'query' | 'tags'>,
  sourceLabel: string,
  categoryLabel: string,
  themeLabel?: string,
  collectionLabel?: string,
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];
  if (filters.source !== 'all') chips.push({ kind: 'source', label: `Source: ${sourceLabel}` });
  if (filters.theme && filters.theme !== 'all' && themeLabel) {
    chips.push({ kind: 'theme', value: filters.theme, label: `Theme: ${themeLabel}` });
  }
  if (filters.collection && filters.collection !== 'all' && collectionLabel) {
    chips.push({ kind: 'collection', value: filters.collection, label: `Collection: ${collectionLabel}` });
  }
  if (filters.category !== 'all') chips.push({ kind: 'category', label: `Category: ${categoryLabel}` });
  for (const tag of filters.tags ?? []) {
    chips.push({ kind: 'tag', value: tag, label: `#${tag}` });
  }
  const trimmed = filters.query.trim();
  if (trimmed) chips.push({ kind: 'query', label: `Search: “${trimmed}”` });
  return chips;
}
