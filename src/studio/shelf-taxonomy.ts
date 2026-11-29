import {
  localBrowseTags,
  localBrowseTaxonomy,
  type BrowseLocals,
  type BrowseQuery,
} from '../data/browse';
import { listTaxonomy, type CatalogCollectionSummary, type CatalogThemeSummary } from '../data/recipe';
import { normalizeTag } from '../data/tags';
import { escapeHtml } from '../ui/dom';
import { icon, type Icon } from '../ui/icons';
import { formatSourceBadge } from './filter-state';

const HIDDEN_DEFAULT_TAGS = new Set<string>([
  'prop', 'object', 'character', 'person', 'vehicle', 'building', 'animal', 'terrain', 'ultra', 'attachment', 'item',
]);

const THEME_ICONS: Readonly<Record<string, Icon>> = {
  airport: 'globe',
  hotel: 'building',
  hospitality: 'building',
  'home-living': 'studio',
  'city-architecture': 'building',
  'vehicles-transit': 'vehicle',
  'characters-gear': 'person',
  'workshop-tools': 'tool',
  'science-scifi': 'bolt',
  'fantasy-myth': 'spark',
  'nature-wildlife': 'animal',
  'music-leisure': 'film',
};

export const allThemes: readonly CatalogThemeSummary[] = listTaxonomy();

export const themeById: ReadonlyMap<string, CatalogThemeSummary> = new Map(
  allThemes.map(theme => [theme.id, theme]),
);

export const collectionById: ReadonlyMap<string, CatalogCollectionSummary> = new Map(
  allThemes.flatMap(theme => theme.collections.map(col => [col.id, col] as const)),
);

export function themeIcon(id: string): Icon {
  return THEME_ICONS[id] ?? 'tag';
}

export function themeLabelOf(id?: string): string {
  if (!id || id === 'all') return 'All themes';
  return themeById.get(id)?.label ?? id;
}

export function collectionLabelOf(id?: string): string {
  if (!id || id === 'all') return 'All collections';
  return collectionById.get(id)?.label ?? id;
}

/** Build static sidebar THEME FILTER buttons (`All themes` + every discovered theme). */
export function themesMarkup(): string {
  const allBtn = `<button type="button" data-theme-filter="all"><span class="filter-switch" aria-hidden="true"></span>${icon('layers', 14)}<span class="filter-label">All themes</span></button>`;
  const rows = allThemes.map(theme => {
    const safeId = escapeHtml(theme.id);
    const safeLabel = escapeHtml(theme.label);
    return `<button type="button" data-theme-filter="${safeId}" title="${safeLabel}"><span class="filter-switch" aria-hidden="true"></span>${icon(themeIcon(theme.id), 14)}<span class="filter-label">${safeLabel}</span><small>${String(theme.count)}</small></button>`;
  });
  return allBtn + rows.join('');
}

/** Update live matching/total counts on every sidebar theme button. */
export function updateThemeCounts(
  container: HTMLElement,
  filters: BrowseQuery,
  locals: BrowseLocals,
): void {
  const narrowed =
    filters.source === 'saved'
    || filters.category !== 'all'
    || filters.query.trim() !== ''
    || (filters.tags?.length ?? 0) > 0;
  const scope: BrowseQuery = {
    ...filters,
    source: filters.source === 'polyfork' ? 'original' : filters.source,
    theme: 'all',
    collection: 'all',
    page: 1,
  };
  const live = narrowed ? localBrowseTaxonomy(scope, locals) : allThemes;
  const liveCounts = new Map(live.map(row => [row.id, row.count]));
  for (const button of container.querySelectorAll<HTMLButtonElement>('button[data-theme-filter]')) {
    const id = button.dataset.themeFilter ?? 'all';
    button.setAttribute('aria-pressed', String(id === (filters.theme ?? 'all')));
    if (id === 'all') continue;
    const total = themeById.get(id)?.count ?? 0;
    const match = liveCounts.get(id) ?? 0;
    const badge = button.querySelector('small');
    if (badge) badge.textContent = formatSourceBadge(match, total, narrowed);
  }
}

/** Render contextual Sub-collection pills when narrowed by Theme, Collection, or Category. */
export function renderCollectionBar(
  container: HTMLElement,
  filters: BrowseQuery,
  locals: BrowseLocals,
): void {
  const activeTheme = filters.theme ?? 'all';
  const activeCollection = filters.collection ?? 'all';
  const showByTheme = activeTheme !== 'all' || activeCollection !== 'all';
  const showByCategory = filters.category !== 'all';
  if (!showByTheme && !showByCategory) {
    container.hidden = true;
    container.innerHTML = '';
    return;
  }

  const scope: BrowseQuery = {
    ...filters,
    source: filters.source === 'polyfork' ? 'original' : filters.source,
    collection: 'all',
    page: 1,
  };
  const themes = localBrowseTaxonomy(scope, locals);
  const cols = themes.flatMap(theme => theme.collections);
  if (!showByTheme && (cols.length < 2 || cols.length > 16)) {
    container.hidden = true;
    container.innerHTML = '';
    return;
  }
  if (cols.length === 0) {
    container.hidden = true;
    container.innerHTML = '';
    return;
  }

  const totalMatches = cols.reduce((sum, col) => sum + col.count, 0);
  const allLabel = activeTheme !== 'all' ? `All ${themeLabelOf(activeTheme)}` : 'All collections';
  const allBtn = `<button type="button" class="collection-pill" data-collection-filter="all" aria-pressed="${String(activeCollection === 'all')}"><span>${escapeHtml(allLabel)}</span><small>${String(totalMatches)}</small></button>`;
  const colBtns = cols.map(col => {
    const safeId = escapeHtml(col.id);
    const safeLabel = escapeHtml(col.label);
    const pressed = String(activeCollection === col.id);
    return `<button type="button" class="collection-pill" data-collection-filter="${safeId}" aria-pressed="${pressed}"><span>${safeLabel}</span><small>${String(col.count)}</small></button>`;
  });
  container.hidden = false;
  container.innerHTML = allBtn + colBtns.join('');
}

/** Render contextual sidebar tag pills with live counts matching active source/theme/category/query filters. */
export function renderTagPills(
  container: HTMLElement,
  tagSearchValue: string,
  filters: BrowseQuery & { tags: readonly string[] },
  locals: BrowseLocals,
): void {
  const scope: BrowseQuery = {
    ...filters,
    source: filters.source === 'polyfork' ? 'original' : filters.source,
    page: 1,
  };
  const counts = localBrowseTags(scope, locals);
  const countMap = new Map(counts.map(row => [row.tag, row.count]));
  const needle = normalizeTag(tagSearchValue);
  const active = new Set(filters.tags);
  const pinned = filters.tags.map(tag => ({ tag, count: countMap.get(tag) ?? 0 }));
  const rest = counts.filter(row => {
    if (active.has(row.tag)) return false;
    if (needle) return row.tag.includes(needle);
    return !HIDDEN_DEFAULT_TAGS.has(row.tag);
  });
  const shown = [...pinned, ...rest.slice(0, needle ? 28 : 16)];
  if (!shown.length) {
    container.innerHTML = '<p class="tag-empty">No matching tags</p>';
    return;
  }
  container.innerHTML = shown.map(({ tag, count }) => {
    const safe = escapeHtml(tag);
    const pressed = active.has(tag) ? 'true' : 'false';
    return `<button type="button" data-tag="${safe}" aria-pressed="${pressed}"><span>#${safe}</span><small>${String(count)}</small></button>`;
  }).join('');
}

/** Render clickable model tag pills beneath the active editor model heading. */
export function renderModelTags(container: HTMLElement, tags: readonly string[]): void {
  const shown = tags.filter(tag => !HIDDEN_DEFAULT_TAGS.has(tag)).slice(0, 10);
  container.hidden = shown.length === 0;
  container.innerHTML = shown
    .map(tag => `<button type="button" class="asset-tag-pill" data-model-tag="${escapeHtml(tag)}" title="Filter inventory by #${escapeHtml(tag)}">#${escapeHtml(tag)}</button>`)
    .join('');
}
