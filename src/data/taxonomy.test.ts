import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ImportEntry } from '../imports/library';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../models/expansion/types';
import {
  createTaxonomyLookup,
  resolveNextBrowseFilter,
  themesMarkup,
  type ActiveBrowseFilter,
} from '../studio/shelf-taxonomy';
import {
  browseAssets,
  localBrowseItems,
  localBrowseTaxonomy,
  type BrowseLocals,
  type BrowseQuery,
} from './browse';
import { buildCatalogEntries } from './catalog-core';
import { loadNodeCatalog } from './publish';
import { catalog, listTaxonomy, searchCatalog } from './recipe';
import {
  buildCatalogTaxonomy,
  canonicalThemeId,
  resolveItemTaxonomy,
} from './taxonomy';

const emptyLocals: BrowseLocals = { recipes: [], imports: [] };
const baseQuery: BrowseQuery = { source: 'all', category: 'all', theme: 'all', collection: 'all', query: '', page: 1 };
const date = '2026-11-28T00:00:00Z';

function savedImport(id: string, name: string): ImportEntry {
  return {
    id,
    name,
    edits: { name, tint: '#ffffff', scale: 1, proportion: 1 },
    source: { kind: 'local', filename: `${id}.glb` },
    updatedAt: date,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('catalog two-level Theme and Sub-collection taxonomy', () => {
  it('classifies every original template with zero orphans and keeps theme/collection counts strictly aligned with search', () => {
    expect(catalog.length).toBeGreaterThanOrEqual(700);
    for (const entry of catalog) {
      expect(entry.theme.length, `${entry.id} missing theme`).toBeGreaterThan(0);
      expect(entry.themeLabel.length, `${entry.id} missing themeLabel`).toBeGreaterThan(0);
      expect(entry.collection.length, `${entry.id} missing collection`).toBeGreaterThan(0);
      expect(entry.collectionLabel.length, `${entry.id} missing collectionLabel`).toBeGreaterThan(0);
    }

    const themes = listTaxonomy();
    expect(themes.length).toBeGreaterThanOrEqual(10);
    expect(themes.reduce((sum, t) => sum + t.count, 0)).toBe(catalog.length);
    expect(
      themes.reduce((sum, t) => sum + t.collections.reduce((cSum, c) => cSum + c.count, 0), 0),
    ).toBe(catalog.length);

    // Every theme and collection count MUST match canonical searchCatalog results exactly (F1).
    for (const theme of themes) {
      expect(searchCatalog({ theme: theme.id }).total, `Theme count mismatch for ${theme.id}`).toBe(theme.count);
      for (const col of theme.collections) {
        expect(
          searchCatalog({ theme: theme.id, collection: col.id }).total,
          `Collection count mismatch for ${theme.id}/${col.id}`,
        ).toBe(col.count);
      }
    }
  });

  it('organizes the 5 shipped airport packs across 8 sub-collections without freezing future airport packs', () => {
    const shippedPacks: Readonly<Record<string, number>> = {
      'airport-luggage': 14,
      'airport-people': 20,
      'airport-store-retail': 20,
      'airport-janitor-ops': 20,
      'airport-gear-handheld': 20,
    };
    for (const [pack, expected] of Object.entries(shippedPacks)) {
      expect(searchCatalog({ pack }).total, `Expected ${String(expected)} in ${pack}`).toBe(expected);
    }

    const airport = listTaxonomy().find(t => t.id === 'airport');
    expect(airport?.label).toBe('Airport & Travel');
    expect(airport?.count).toBeGreaterThanOrEqual(94);
    expect(airport?.collections.length).toBeGreaterThanOrEqual(8);

    const colCounts = new Map(airport?.collections.map(c => [c.id, c.count]) ?? []);
    expect(colCounts.get('airport-luggage')).toBeGreaterThanOrEqual(14);
    expect(colCounts.get('airport-janitor')).toBeGreaterThanOrEqual(10);
    expect(colCounts.get('airport-staff')).toBeGreaterThanOrEqual(10);
    expect(colCounts.get('airport-travelers')).toBeGreaterThanOrEqual(10);

    const janitorItems = searchCatalog({ theme: 'airport', collection: 'airport-janitor' });
    expect(janitorItems.total).toBe(colCounts.get('airport-janitor'));
    expect(janitorItems.items.some(item => item.id === 'mop-wringer-bucket')).toBe(true);
  });

  it('keeps canonical Theme membership distinct from tag search and avoids legacy tag pollution (F1 & F2)', () => {
    // commercial-ice-dispenser mentions "hotel" in its description (theme: home-living) -> never matches theme:hotel.
    expect(searchCatalog({ theme: 'hotel' }).items.some(item => item.id === 'commercial-ice-dispenser')).toBe(false);

    // Saved import named "Airport souvenir" has #airport tag but no theme -> appears in #airport, not Theme: Airport.
    const locals: BrowseLocals = { recipes: [], imports: [savedImport('airport-souvenir', 'Airport souvenir')] };
    expect(localBrowseItems({ ...baseQuery, tags: ['airport'] }, locals).some(i => i.title === 'Airport souvenir')).toBe(true);
    expect(localBrowseItems({ ...baseQuery, theme: 'airport' }, locals).some(i => i.title === 'Airport souvenir')).toBe(false);

    // Pre-existing legacy models must NOT receive synthetic fallback theme/collection tags (F2).
    const sportsItem = catalog.find(e => e.pack === 'sports-play');
    const furnitureItem = catalog.find(e => e.pack === 'home-furniture');
    const bakeryItem = catalog.find(e => e.id === 'bakery-shopfront');
    expect(sportsItem?.tags).not.toContain('music-leisure');
    expect(furnitureItem?.tags).not.toContain('home-living');
    expect(bakeryItem?.tags).not.toContain('city-architecture');
    expect(bakeryItem?.tags).not.toContain('classic-landmarks');

    // Free-text "music" must not pull in sports-play via compound theme label, and "X -X" (even with underscores) must be empty.
    expect(searchCatalog('music').items.some(item => item.pack === 'sports-play')).toBe(false);
    expect(searchCatalog('culinary -culinary').total).toBe(0);
    expect(searchCatalog('custodial -custodial').total).toBe(0);
    expect(searchCatalog('carry_on -carry_on').total).toBe(0);
  });

  it('aggregates listTaxonomy over all matching entries prior to limit/offset pagination (F3)', () => {
    const full = listTaxonomy({ theme: 'airport' });
    const paginated = listTaxonomy({ theme: 'airport', limit: 1, offset: 2 });
    expect(paginated).toEqual(full);
    expect(paginated[0]?.count).toBe(searchCatalog({ theme: 'airport' }).total);
  });

  it('never calls PolyFork when sidebar or inline theme/collection/pack operators (even bare) are active (F0)', async () => {
    const fetcher = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetcher);

    const bySidebar = await browseAssets({ ...baseQuery, theme: 'airport', collection: 'airport-luggage' }, emptyLocals);
    expect(bySidebar.total).toBe(searchCatalog({ collection: 'airport-luggage' }).total);
    expect(bySidebar.items.every(item => item.source === 'original' && item.collection === 'airport-luggage')).toBe(true);

    const byInlineCollection = await browseAssets({ ...baseQuery, query: 'collection:airport-luggage' }, emptyLocals);
    expect(byInlineCollection.total).toBe(searchCatalog({ collection: 'airport-luggage' }).total);
    expect(byInlineCollection.items.every(item => item.source === 'original' && item.collection === 'airport-luggage')).toBe(true);

    const byInlineShort = await browseAssets({ ...baseQuery, query: 'col:airport-janitor' }, emptyLocals);
    expect(byInlineShort.total).toBe(searchCatalog({ collection: 'airport-janitor' }).total);

    const byBareOperator = await browseAssets({ ...baseQuery, query: 'col:' }, emptyLocals);
    expect(byBareOperator.total).toBe(0);

    const byInlineTheme = await browseAssets({ ...baseQuery, query: 'theme:airport' }, emptyLocals);
    expect(byInlineTheme.total).toBe(searchCatalog({ theme: 'airport' }).total);

    const byInlinePack = await browseAssets({ ...baseQuery, query: 'pack:home-furniture' }, emptyLocals);
    expect(byInlinePack.total).toBe(20);

    expect(fetcher).not.toHaveBeenCalled();
  });

  it('intersects structured filters with inline search operators instead of overriding or widening them (F5)', () => {
    expect(searchCatalog({ theme: 'airport', text: 'theme:home-living' }).total).toBe(0);
    expect(searchCatalog({ collection: 'airport-luggage', text: 'col:airport-janitor' }).total).toBe(0);
    expect(searchCatalog({ category: 'character', text: 'cat:prop' }).total).toBe(0);

    const narrowedCat = searchCatalog({ category: ['character', 'prop'], text: 'cat:prop' });
    expect(narrowedCat.total).toBeGreaterThan(0);
    expect(narrowedCat.items.every(item => item.browseCategory === 'prop')).toBe(true);

    expect(localBrowseItems({ ...baseQuery, theme: 'airport', query: 'theme:home-living' }, emptyLocals)).toHaveLength(0);
    expect(
      localBrowseItems({ ...baseQuery, theme: 'airport', collection: 'airport-luggage', query: 'col:airport-janitor' }, emptyLocals),
    ).toHaveLength(0);
  });

  it('normalizes IDs/aliases, resists Object.prototype keys, scopes base prefixes to collections-base, and resolves shared labels deterministically (F6 & F8)', () => {
    expect(canonicalThemeId('Hotel')).toBe('hotel');
    expect(canonicalThemeId('hospitality')).toBe('hotel');
    expect(canonicalThemeId('constructor')).toBe('constructor');
    expect(
      resolveItemTaxonomy({ id: 'site-crane', code: 'CT-01', pack: 'constructor', browseCategory: 'prop', theme: 'constructor' }),
    ).toEqual({
      theme: 'constructor',
      themeLabel: 'Constructor',
      collection: 'constructor',
      collectionLabel: 'Constructor',
    });

    // A future pack using PR-101 with only theme:'hotel' must default collection to its pack, NOT classic-landmarks.
    expect(
      resolveItemTaxonomy({ id: 'lobby-column', code: 'PR-101', pack: 'hotel-lobby', browseCategory: 'prop', theme: 'Hotel' }),
    ).toEqual({
      theme: 'hotel',
      themeLabel: 'Hotel & Hospitality',
      collection: 'hotel-lobby',
      collectionLabel: 'Hotel Lobby',
    });

    // Optional collectionLabel in packTaxonomy still auto-discovers cleanly.
    const hints = new Map<string, PackTaxonomyHint>([
      ['z-pack', { themeId: 'Medical Clinic', collectionId: 'exam-rooms', collectionLabel: 'Exam & Diagnostics' }],
      ['a-pack', { themeId: 'hospitality', collectionId: 'hotel-lobby' }],
    ]);
    const sampleItems: ExpansionMetaItem[] = [
      {
        id: 'item-a', code: 'MC-01', category: 'Object', browseCategory: 'prop', name: 'Exam Stool',
        primary: '#ffffff', accent: '#000000', description: 'Clinic stool.', pack: 'a-clinic',
        theme: 'medical-clinic', collection: 'exam-rooms',
      },
      {
        id: 'item-b', code: 'MC-02', category: 'Object', browseCategory: 'prop', name: 'Exam Table',
        primary: '#ffffff', accent: '#000000', description: 'Clinic table.', pack: 'z-pack',
      },
      {
        id: 'item-c', code: 'HL-01', category: 'Object', browseCategory: 'prop', name: 'Concierge Desk',
        primary: '#ffffff', accent: '#000000', description: 'Hotel desk.', pack: 'a-pack',
      },
    ];
    const entries = buildCatalogEntries([], sampleItems, hints);
    const aEntry = entries.find(e => e.id === 'item-a');
    const bEntry = entries.find(e => e.id === 'item-b');
    const cEntry = entries.find(e => e.id === 'item-c');
    expect(aEntry?.collectionLabel).toBe('Exam & Diagnostics');
    expect(bEntry?.collectionLabel).toBe('Exam & Diagnostics');
    expect(cEntry?.theme).toBe('hotel');
    expect(cEntry?.collectionLabel).toBe('Hotel Lobby');
  });

  it('validates setBrowseFilter transitions atomically and isolates shared collection IDs across themes (F4, F6 & F7)', () => {
    const dualTaxonomy = buildCatalogTaxonomy([
      { theme: 'airport', themeLabel: 'Airport & Travel', collection: 'staff', collectionLabel: 'Airport Staff' },
      { theme: 'airport', themeLabel: 'Airport & Travel', collection: 'airport-luggage', collectionLabel: 'Luggage & Bags' },
      { theme: 'hotel', themeLabel: 'Hotel & Hospitality', collection: 'staff', collectionLabel: 'Hotel Staff' },
      { theme: 'home-living', themeLabel: 'Home & Culinary', collection: 'home-furniture', collectionLabel: 'Home Furniture' },
    ]);
    const lookup = createTaxonomyLookup(dualTaxonomy);
    const start: ActiveBrowseFilter = {
      source: 'all', theme: 'airport', collection: 'airport-luggage', category: 'all', query: '', tags: [],
    };

    // Valid theme + unknown collection, or runtime non-string query, must throw without modifying `start` (F7).
    expect(() => resolveNextBrowseFilter(start, { theme: 'home-living', collection: 'does-not-exist' }, lookup)).toThrow();
    expect(() => resolveNextBrowseFilter(start, { source: 'saved', query: 42 as unknown as string }, lookup)).toThrow();
    expect(start).toEqual({
      source: 'all', theme: 'airport', collection: 'airport-luggage', category: 'all', query: '', tags: [],
    });

    // Explicit mismatched (theme, collection) pair throws instead of silently flipping theme.
    expect(() => resolveNextBrowseFilter(start, { theme: 'home-living', collection: 'airport-luggage' }, lookup)).toThrow();

    // Two themes sharing collection ID "staff" keep their exact theme without cross-theme redirection (F6),
    // and selecting an ambiguous collection from All themes throws instead of matching both themes.
    const airportStaff = resolveNextBrowseFilter(start, { theme: 'airport', collection: 'staff' }, lookup);
    expect(airportStaff.theme).toBe('airport');
    expect(airportStaff.collection).toBe('staff');
    const hotelStaff = resolveNextBrowseFilter(start, { theme: 'Hospitality', collection: 'staff' }, lookup);
    expect(hotelStaff.theme).toBe('hotel');
    expect(hotelStaff.collection).toBe('staff');
    expect(() => resolveNextBrowseFilter({ ...start, theme: 'all', collection: 'all' }, { collection: 'staff' }, lookup)).toThrow();

    // PolyFork harmonization: switching to PolyFork (even with collection:'all') clears theme/collection; picking a theme exits PolyFork (F4).
    const poly = resolveNextBrowseFilter(start, { source: 'polyfork', collection: 'all' }, lookup);
    expect(poly.source).toBe('polyfork');
    expect(poly.theme).toBe('all');
    expect(poly.collection).toBe('all');
    const backToAirport = resolveNextBrowseFilter(poly, { theme: 'airport' }, lookup);
    expect(backToAirport.source).toBe('all');
    expect(backToAirport.theme).toBe('airport');
  });

  it('matches saved recipe counts between localBrowseTaxonomy and localBrowseItems, escapes hostile labels, and matches loadNodeCatalog', async () => {
    const luggage = catalog.find(e => e.collection === 'airport-luggage');
    if (!luggage) throw new Error('Expected luggage template');
    const locals: BrowseLocals = {
      recipes: [{ id: 'saved-bag', recipe: { ...luggage.recipe, name: 'Custom Carry-On' }, updatedAt: date }],
      imports: [],
    };
    const allGrid = localBrowseItems({ ...baseQuery, theme: 'airport' }, locals);
    const allTax = localBrowseTaxonomy({ ...baseQuery }, locals).find(t => t.id === 'airport');
    expect(allTax?.count).toBe(allGrid.length);

    // Hostile label HTML escaping check.
    const html = themesMarkup([
      { id: 'x', label: '<img src=x onerror=alert(1)>', count: 1, collections: [] },
    ]);
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');

    // Real Node pack discovery parity with runtime Vite catalog.
    const nodeCatalog = await loadNodeCatalog();
    expect(nodeCatalog.length).toBe(catalog.length);
    expect(buildCatalogTaxonomy(nodeCatalog)).toEqual(listTaxonomy());
  });
});
