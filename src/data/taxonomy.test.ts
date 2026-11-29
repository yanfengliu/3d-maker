import { describe, expect, it } from 'vitest';
import type { PackTaxonomyHint } from '../models/expansion/types';
import { browseAssets, localBrowseItems, localBrowseTaxonomy, type BrowseLocals, type BrowseQuery } from './browse';
import { catalog, listTaxonomy, searchCatalog } from './recipe';
import { resolveItemTaxonomy } from './taxonomy';

const emptyLocals: BrowseLocals = { recipes: [], imports: [] };
const baseQuery: BrowseQuery = { source: 'all', category: 'all', theme: 'all', collection: 'all', query: '', page: 1 };

describe('catalog two-level Theme and Sub-collection taxonomy', () => {
  it('classifies every single original catalog template into a non-empty Theme and Sub-collection with zero orphans', () => {
    expect(catalog.length).toBeGreaterThanOrEqual(700);
    for (const entry of catalog) {
      expect(entry.theme.length, `${entry.id} missing theme`).toBeGreaterThan(0);
      expect(entry.themeLabel.length, `${entry.id} missing themeLabel`).toBeGreaterThan(0);
      expect(entry.collection.length, `${entry.id} missing collection`).toBeGreaterThan(0);
      expect(entry.collectionLabel.length, `${entry.id} missing collectionLabel`).toBeGreaterThan(0);
    }

    const themes = listTaxonomy();
    expect(themes.length).toBeGreaterThanOrEqual(10);
    const summedByTheme = themes.reduce((sum, t) => sum + t.count, 0);
    const summedByCollection = themes.reduce(
      (sum, t) => sum + t.collections.reduce((cSum, c) => cSum + c.count, 0),
      0,
    );
    expect(summedByTheme).toBe(catalog.length);
    expect(summedByCollection).toBe(catalog.length);
  });

  it('organizes all 94 Airport & Travel models across 8 fine-grained sub-collections', () => {
    const themes = listTaxonomy();
    const airport = themes.find(t => t.id === 'airport');
    expect(airport).toBeDefined();
    expect(airport?.label).toBe('Airport & Travel');
    expect(airport?.count).toBe(94);
    expect(airport?.collections.map(c => [c.id, c.count])).toEqual([
      ['airport-staff', 10],
      ['airport-travelers', 10],
      ['airport-wearables', 6],
      ['airport-store-retail', 20],
      ['airport-janitor', 10],
      ['airport-luggage', 14],
      ['airport-staff-gear', 14],
      ['airport-terminal-ops', 10],
    ]);

    const janitorItems = searchCatalog({ theme: 'airport', collection: 'airport-janitor' });
    expect(janitorItems.total).toBe(10);
    expect(janitorItems.items.some(item => item.id === 'mop-wringer-bucket')).toBe(true);

    const inlineCollection = searchCatalog('collection:airport-luggage');
    expect(inlineCollection.total).toBe(14);
    expect(inlineCollection.items.every(item => item.collection === 'airport-luggage')).toBe(true);
  });

  it('auto-discovers self-declared future concurrent packs (such as hotel packs) without editing taxonomy.ts', () => {
    const hints = new Map<string, PackTaxonomyHint>([
      [
        'hotel-lobby',
        {
          themeId: 'hotel',
          themeLabel: 'Hotel & Hospitality',
          collectionId: 'hotel-lobby',
          collectionLabel: 'Lobby & Reception',
        },
      ],
      [
        'future-clinic',
        {
          themeId: 'medical-clinic',
          collectionId: 'clinic-exam-rooms',
          collectionLabel: 'Exam Rooms',
        },
      ],
    ]);

    expect(
      resolveItemTaxonomy(
        { id: 'curved-reception-desk', code: 'HL-01', pack: 'hotel-lobby', browseCategory: 'prop' },
        hints,
      ),
    ).toEqual({
      theme: 'hotel',
      themeLabel: 'Hotel & Hospitality',
      collection: 'hotel-lobby',
      collectionLabel: 'Lobby & Reception',
    });

    expect(
      resolveItemTaxonomy(
        { id: 'exam-chair', code: 'MC-01', pack: 'future-clinic', browseCategory: 'prop' },
        hints,
      ),
    ).toEqual({
      theme: 'medical-clinic',
      themeLabel: 'Medical Clinic',
      collection: 'clinic-exam-rooms',
      collectionLabel: 'Exam Rooms',
    });
  });

  it('filters local and studio browse queries by Theme and Collection without hitting PolyFork', async () => {
    const page = await browseAssets({ ...baseQuery, theme: 'airport', collection: 'airport-luggage' }, emptyLocals);
    expect(page.total).toBe(14);
    expect(page.remoteError).toBeNull();
    expect(page.items.every(item => item.source === 'original' && item.collection === 'airport-luggage')).toBe(true);

    const scopedStaff = localBrowseItems({ ...baseQuery, theme: 'airport', category: 'character' }, emptyLocals);
    expect(scopedStaff).toHaveLength(20);

    const scopedTaxonomy = localBrowseTaxonomy({ ...baseQuery, category: 'character' }, emptyLocals);
    const airportChars = scopedTaxonomy.find(t => t.id === 'airport');
    expect(airportChars?.count).toBe(20);
    expect(airportChars?.collections.map(c => c.id).sort()).toEqual(['airport-staff', 'airport-travelers']);
  });
});
