import {
  categories,
  localBrowseTags,
  localBrowseTaxonomy,
  type BrowseCategory,
  type BrowseLocals,
  type BrowseQuery,
  type BrowseSource,
} from '../data/browse';
import { listTaxonomy, type CatalogCollectionSummary, type CatalogThemeSummary } from '../data/recipe';
import { normalizeTag } from '../data/tags';
import { canonicalCollectionId, canonicalThemeId, collectionKey } from '../data/taxonomy';
import { escapeHtml } from '../ui/dom';
import { icon, type Icon } from '../ui/icons';
import { formatSourceBadge } from './filter-state';

const VALID_SOURCES = new Set<BrowseSource>(['all', 'original', 'polyfork', 'saved']);
const VALID_CATEGORIES = new Set<BrowseCategory>(categories.map(c => c.id));

const HIDDEN_DEFAULT_TAGS = new Set<string>([
  'prop', 'object', 'character', 'person', 'vehicle', 'building', 'animal', 'terrain', 'ultra', 'attachment', 'item',
]);

const THEME_ICONS: Readonly<Record<string, Icon>> = {
  airport: 'globe',
  hotel: 'building',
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

export interface BrowseFilterPatch {
  source?: BrowseSource;
  theme?: string;
  collection?: string;
  category?: BrowseCategory | 'all';
  query?: string;
  tags?: readonly string[];
}

export interface ActiveBrowseFilter {
  source: BrowseSource;
  theme: string;
  collection: string;
  category: BrowseCategory | 'all';
  query: string;
  tags: string[];
}

export interface TaxonomyLookup {
  readonly themes: readonly CatalogThemeSummary[];
  readonly themeById: ReadonlyMap<string, CatalogThemeSummary>;
  readonly collectionsById: ReadonlyMap<string, readonly CatalogCollectionSummary[]>;
  readonly collectionByCompositeKey: ReadonlyMap<string, CatalogCollectionSummary>;
}

/** Build theme and composite `(theme, collection)` lookup indices for validation and display. */
export function createTaxonomyLookup(themes: readonly CatalogThemeSummary[]): TaxonomyLookup {
  const themeById = new Map<string, CatalogThemeSummary>();
  const byColId = new Map<string, CatalogCollectionSummary[]>();
  const byComposite = new Map<string, CatalogCollectionSummary>();
  for (const theme of themes) {
    themeById.set(theme.id, theme);
    for (const col of theme.collections) {
      byComposite.set(collectionKey(theme.id, col.id), col);
      const list = byColId.get(col.id);
      if (list) list.push(col);
      else byColId.set(col.id, [col]);
    }
  }
  return {
    themes,
    themeById,
    collectionsById: byColId,
    collectionByCompositeKey: byComposite,
  };
}

export const allThemes: readonly CatalogThemeSummary[] = listTaxonomy();
export const defaultTaxonomyLookup: TaxonomyLookup = createTaxonomyLookup(allThemes);

export function resolveCollectionSummary(
  collectionId?: string,
  themeId?: string,
  lookup: TaxonomyLookup = defaultTaxonomyLookup,
): CatalogCollectionSummary | undefined {
  if (!collectionId || collectionId === 'all') return undefined;
  const col = canonicalCollectionId(collectionId);
  if (themeId && themeId !== 'all') {
    return lookup.collectionByCompositeKey.get(collectionKey(themeId, col));
  }
  return lookup.collectionsById.get(col)?.[0];
}

export function themeIcon(id: string): Icon {
  return THEME_ICONS[canonicalThemeId(id)] ?? 'tag';
}

export function themeLabelOf(id?: string, lookup: TaxonomyLookup = defaultTaxonomyLookup): string {
  if (!id || id === 'all') return 'All themes';
  return lookup.themeById.get(canonicalThemeId(id))?.label ?? id;
}

export function collectionLabelOf(
  id?: string,
  themeId?: string,
  lookup: TaxonomyLookup = defaultTaxonomyLookup,
): string {
  if (!id || id === 'all') return 'All collections';
  return resolveCollectionSummary(id, themeId, lookup)?.label ?? id;
}

/**
 * Validate and compute the next browse filter state atomically.
 * Throws before mutating anything if any field or `(theme, collection)` pairing is invalid.
 */
export function resolveNextBrowseFilter(
  current: ActiveBrowseFilter,
  patch: BrowseFilterPatch,
  lookup: TaxonomyLookup = defaultTaxonomyLookup,
): ActiveBrowseFilter {
  let nextSource: BrowseSource = current.source;
  if (patch.source !== undefined) {
    if (!VALID_SOURCES.has(patch.source)) throw new Error(`Unknown source filter "${patch.source}".`);
    nextSource = patch.source;
  }

  let nextTheme = current.theme;
  if (patch.theme !== undefined) {
    if (patch.theme === 'all') {
      nextTheme = 'all';
    } else {
      const normalized = canonicalThemeId(patch.theme);
      if (!normalized || !lookup.themeById.has(normalized)) {
        throw new Error(`Unknown theme filter "${patch.theme}".`);
      }
      nextTheme = normalized;
    }
  }

  let nextCollection = current.collection;
  if (patch.collection !== undefined) {
    if (patch.collection === 'all') {
      nextCollection = 'all';
    } else {
      const normalized = canonicalCollectionId(patch.collection);
      const matches = normalized ? lookup.collectionsById.get(normalized) : undefined;
      if (!matches?.length) {
        throw new Error(`Unknown collection filter "${patch.collection}".`);
      }
      if (nextTheme !== 'all') {
        if (!lookup.collectionByCompositeKey.has(collectionKey(nextTheme, normalized))) {
          if (patch.theme !== undefined) {
            throw new Error(`Collection "${patch.collection}" does not belong to theme "${nextTheme}".`);
          }
          if (matches.length === 1 && matches[0]) {
            nextTheme = matches[0].theme;
          } else {
            throw new Error(`Collection "${patch.collection}" belongs to multiple themes; specify a theme.`);
          }
        }
      } else if (matches.length > 1) {
        throw new Error(`Collection "${patch.collection}" belongs to multiple themes; specify a theme.`);
      }
      nextCollection = normalized;
    }
  } else if (patch.theme !== undefined && nextTheme !== current.theme) {
    nextCollection = 'all';
  }

  // Keep PolyFork source and local-only taxonomy filters harmonized unless explicitly paired.
  if (patch.source === 'polyfork') {
    if (patch.theme === undefined) nextTheme = 'all';
    if (patch.collection === undefined) nextCollection = 'all';
  } else if (
    patch.source === undefined
    && nextSource === 'polyfork'
    && ((patch.theme !== undefined && nextTheme !== 'all')
      || (patch.collection !== undefined && nextCollection !== 'all'))
  ) {
    nextSource = 'all';
  }

  let nextCategory: BrowseCategory | 'all' = current.category;
  if (patch.category !== undefined) {
    if (patch.category !== 'all' && !VALID_CATEGORIES.has(patch.category)) {
      throw new Error(`Unknown category filter "${patch.category}".`);
    }
    nextCategory = patch.category;
  }

  let nextQuery = current.query;
  if (patch.query !== undefined) {
    if (typeof patch.query !== 'string') throw new Error('query filter must be a string.');
    nextQuery = patch.query;
  }
  let nextTags = [...current.tags];
  if (patch.tags !== undefined) {
    if (!Array.isArray(patch.tags)) throw new Error('tags filter must be an array of strings.');
    const unique = new Set<string>();
    for (const raw of patch.tags) {
      if (typeof raw !== 'string') throw new Error('tags filter entries must be strings.');
      const clean = normalizeTag(raw);
      if (clean) unique.add(clean);
    }
    nextTags = [...unique];
  }

  return {
    source: nextSource,
    theme: nextTheme,
    collection: nextCollection,
    category: nextCategory,
    query: nextQuery,
    tags: nextTags,
  };
}

/** Build static sidebar THEME FILTER buttons (`All themes` + every discovered theme). */
export function themesMarkup(themes: readonly CatalogThemeSummary[] = allThemes): string {
  const allBtn = `<button type="button" data-theme-filter="all"><span class="filter-switch" aria-hidden="true"></span>${icon('layers', 14)}<span class="filter-label">All themes</span></button>`;
  const rows = themes.map(theme => {
    const safeId = escapeHtml(theme.id);
    const safeLabel = escapeHtml(theme.label);
    return `<button type="button" data-theme-filter="${safeId}" title="${safeLabel}"><span class="filter-switch" aria-hidden="true"></span>${icon(themeIcon(theme.id), 14)}<span class="filter-label">${safeLabel}</span><small>${String(theme.count)}</small></button>`;
  });
  return allBtn + rows.join('');
}

/** Update live matching/total counts on every sidebar theme button using the same eligible source population as the grid. */
export function updateThemeCounts(
  container: HTMLElement,
  filters: BrowseQuery,
  locals: BrowseLocals,
): void {
  const activeTheme = filters.theme ?? 'all';
  if (filters.source === 'polyfork') {
    for (const button of container.querySelectorAll<HTMLButtonElement>('button[data-theme-filter]')) {
      const id = button.dataset.themeFilter ?? 'all';
      button.setAttribute('aria-pressed', String(id === activeTheme));
      if (id === 'all') continue;
      const badge = button.querySelector('small');
      if (badge) badge.textContent = '0';
    }
    return;
  }

  const hasSavedRecipes = locals.recipes.length > 0;
  const totals =
    filters.source === 'original' || (filters.source === 'all' && !hasSavedRecipes)
      ? allThemes
      : localBrowseTaxonomy(
          { source: filters.source, theme: 'all', collection: 'all', category: 'all', query: '', tags: [], page: 1 },
          locals,
        );
  const narrowed =
    filters.category !== 'all'
    || filters.query.trim() !== ''
    || (filters.tags?.length ?? 0) > 0;
  const live = narrowed
    ? localBrowseTaxonomy({ ...filters, theme: 'all', collection: 'all', page: 1 }, locals)
    : totals;
  const totalCounts = new Map(totals.map(row => [row.id, row.count]));
  const liveCounts = new Map(live.map(row => [row.id, row.count]));

  for (const button of container.querySelectorAll<HTMLButtonElement>('button[data-theme-filter]')) {
    const id = button.dataset.themeFilter ?? 'all';
    button.setAttribute('aria-pressed', String(id === activeTheme));
    if (id === 'all') continue;
    const total = totalCounts.get(id) ?? 0;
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
  lookup: TaxonomyLookup = defaultTaxonomyLookup,
): void {
  if (filters.source === 'polyfork') {
    container.hidden = true;
    container.innerHTML = '';
    return;
  }

  const activeTheme = filters.theme ?? 'all';
  const activeCollection = filters.collection ?? 'all';
  const showByTheme = activeTheme !== 'all' || activeCollection !== 'all';
  const showByCategory = filters.category !== 'all';
  if (!showByTheme && !showByCategory) {
    container.hidden = true;
    container.innerHTML = '';
    return;
  }

  const scope: BrowseQuery = { ...filters, collection: 'all', page: 1 };
  const themes = localBrowseTaxonomy(scope, locals);
  const totalMatches = themes.reduce((sum, theme) => sum + theme.count, 0);
  let cols: CatalogCollectionSummary[] = themes.flatMap(theme => theme.collections);

  // When a collection is chosen without a theme, scope pills to its owning theme (if unique) or cap to 16.
  if (activeTheme === 'all' && activeCollection !== 'all') {
    const owning = lookup.collectionsById.get(canonicalCollectionId(activeCollection));
    if (owning?.length === 1 && owning[0]) {
      const owningTheme = owning[0].theme;
      cols = cols.filter(col => col.theme === owningTheme);
    } else if (cols.length > 16) {
      const activeCols = cols.filter(col => col.id === activeCollection);
      const rest = cols.filter(col => col.id !== activeCollection).slice(0, Math.max(0, 16 - activeCols.length));
      cols = [...activeCols, ...rest];
    }
  }

  if (!showByTheme && (cols.length < 2 || cols.length > 16)) {
    container.hidden = true;
    container.innerHTML = '';
    return;
  }

  // Keep an active collection visible with count 0 if another filter (e.g., category) narrowed it to zero.
  if (activeCollection !== 'all') {
    const alreadyShown = cols.some(
      col => col.id === activeCollection && (activeTheme === 'all' || col.theme === activeTheme),
    );
    if (!alreadyShown) {
      const fallback = resolveCollectionSummary(activeCollection, activeTheme, lookup);
      if (fallback) {
        const cap = activeTheme === 'all' ? 15 : cols.length;
        cols = [{ ...fallback, count: 0 }, ...cols.slice(0, cap)];
      }
    }
  }

  if (cols.length === 0) {
    container.hidden = true;
    container.innerHTML = '';
    return;
  }

  const allLabel = activeTheme !== 'all' ? `All ${themeLabelOf(activeTheme, lookup)}` : 'All collections';
  const allBtn = `<button type="button" class="collection-pill" data-collection-filter="all" aria-pressed="${String(activeCollection === 'all')}"><span>${escapeHtml(allLabel)}</span><small>${String(totalMatches)}</small></button>`;
  const colBtns = cols.map(col => {
    const safeId = escapeHtml(col.id);
    const safeTheme = escapeHtml(col.theme);
    const safeLabel = escapeHtml(col.label);
    const matchesCol =
      activeCollection === col.id
      && (activeTheme !== 'all'
        ? activeTheme === col.theme
        : (lookup.collectionsById.get(col.id)?.length ?? 0) <= 1);
    const pressed = String(matchesCol);
    return `<button type="button" class="collection-pill" data-collection-filter="${safeId}" data-collection-theme="${safeTheme}" aria-pressed="${pressed}"><span>${safeLabel}</span><small>${String(col.count)}</small></button>`;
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
