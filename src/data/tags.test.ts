import { describe, expect, it } from 'vitest';
import { catalog, listTags, searchCatalog } from './recipe';
import {
  deriveCatalogTags,
  normalizeTag,
  parseSearchQuery,
  stripTagOperatorsForRemote,
} from './tags';

describe('versatile catalog tagging and tag search', () => {
  it('normalizes user and author tag tokens consistently', () => {
    expect(normalizeTag('  #Art_Deco  ')).toBe('art-deco');
    expect(normalizeTag('tag:Hotel Lobby')).toBe('hotel-lobby');
    expect(normalizeTag('###Brass!!')).toBe('brass');
    expect(normalizeTag('')).toBe('');
  });

  it('derives multi-facet theme, category, object, and material tags without false-positive substrings', () => {
    const tags = deriveCatalogTags({
      id: 'brass-bellman-cart',
      code: 'HL-03',
      name: 'Brass Bellman Luggage Cart',
      description: 'Tubular brass luggage trolley with rolling casters and velvet carpet.',
      browseCategory: 'prop',
      pack: 'hotel-lobby',
      theme: 'hotel',
      explicitTags: ['hospitality', 'lobby'],
    });
    expect(tags).toEqual(expect.arrayContaining([
      'hotel', 'hospitality', 'lobby', 'prop', 'brass', 'bellhop', 'luggage', 'cart', 'wheeled', 'velvet',
    ]));
    expect(tags).not.toContain('car');

    const barrelTags = deriveCatalogTags({
      id: 'oak-wine-barrel-rack',
      code: 'CM-05',
      name: 'Oak Wine Barrel Rack',
      description: 'Cellar timber tasting rack cradling oak casks.',
      browseCategory: 'prop',
      pack: 'culinary-market',
      explicitTags: ['culinary', 'dining'],
    });
    expect(barrelTags).toEqual(expect.arrayContaining(['wood', 'wine', 'rack', 'culinary', 'dining']));
    expect(barrelTags).not.toContain('bar');

    const hatbox = catalog.find(entry => entry.id === 'hardshell-hatbox-case');
    const cradle = catalog.find(entry => entry.id === 'rocking-cradle');
    expect(hatbox?.tags).not.toContain('bed');
    expect(cradle?.tags).toContain('bed');
  });

  it('indexes narrow materials and objects without expanding exact queries to every broader match', () => {
    for (const [query, expected, unrelated] of [
      ['#walnut', 'upholstered-king-bed', 'cedar-raised-garden-bed'],
      ['#bronze', 'bronze-war-chariot', 'brass-spyglass'],
      ['#brass', 'brass-spyglass', 'bronze-war-chariot'],
      ['#gold', 'royal-guard', 'brass-spyglass'],
      ['#helicopter', 'rescue-helicopter', 'vintage-biplane'],
      ['#interior', 'retro-refrigerator', 'offset-barrel-smoker'],
      ['#exterior', 'charcoal-kettle-grill', 'retro-refrigerator'],
    ] as const) {
      const hits = searchCatalog(query).items.map(entry => entry.id);
      expect(hits, query).toContain(expected);
      expect(hits, query).not.toContain(unrelated);
    }
    expect(searchCatalog('#wood #walnut').items.some(row => row.id === 'upholstered-king-bed')).toBe(true);
  });

  it('tags every single entry in the catalog and returns sorted tag facets', () => {
    for (const entry of catalog) {
      expect(entry.tags.length, `Missing tags on ${entry.id}`).toBeGreaterThanOrEqual(2);
      expect(entry.tags.every(tag => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tag)), `Bad tag on ${entry.id}`).toBe(true);
    }
    const allTags = listTags();
    expect(allTags.length).toBeGreaterThan(40);
    for (let i = 1; i < allTags.length; i++) {
      const prev = allTags[i - 1];
      const curr = allTags[i];
      if (!prev || !curr) throw new Error('Expected tag facet entry');
      expect(prev.count >= curr.count).toBe(true);
    }
  });

  it('supports inline #tag, tag:, -tag, cat:, pack:, and multi-tag AND/ANY queries', () => {
    const airportAll = searchCatalog('#airport');
    expect(airportAll.total).toBeGreaterThanOrEqual(14);
    expect(airportAll.items.every(item => item.tags.includes('airport'))).toBe(true);

    const suitcases = searchCatalog({ tags: ['airport', 'suitcase'] });
    expect(suitcases.total).toBeGreaterThanOrEqual(3);
    expect(suitcases.items.every(item => item.tags.includes('airport') && item.tags.includes('suitcase'))).toBe(true);

    const anyMode = searchCatalog({ tags: ['piano', 'lighthouse'], tagMode: 'any' });
    expect(anyMode.items.some(item => item.id === 'concert-grand-piano')).toBe(true);
    expect(anyMode.items.some(item => item.id === 'stone-lighthouse')).toBe(true);

    const excluded = searchCatalog('#airport -tag:suitcase');
    expect(excluded.total).toBeGreaterThan(0);
    expect(excluded.items.every(item => item.tags.includes('airport') && !item.tags.includes('suitcase'))).toBe(true);

    const byPack = searchCatalog('pack:home-furniture #bed');
    expect(byPack.total).toBeGreaterThanOrEqual(1);
    expect(byPack.items.every(item => item.pack === 'home-furniture' && item.tags.includes('bed'))).toBe(true);

    const byCategory = searchCatalog('cat:building wood');
    expect(byCategory.total).toBeGreaterThan(0);
    expect(byCategory.items.every(item => item.browseCategory === 'building')).toBe(true);

    const paginated = searchCatalog({ tags: ['furniture'], offset: 2, limit: 5 });
    expect(paginated.items).toHaveLength(5);
    expect(paginated.total).toBeGreaterThan(5);
    expect(paginated.facets.tags.some(t => t.tag === 'furniture' && t.count === paginated.total)).toBe(true);
  });

  it('parses structured and inline filters cleanly and strips operators for remote search', () => {
    const parsed = parseSearchQuery({ text: '#hotel -character cat:prop brass', tags: ['lobby'] });
    expect(parsed.requiredTags).toEqual(expect.arrayContaining(['lobby', 'hotel']));
    expect(parsed.excludeTerms).toEqual(['character']);
    expect(parsed.categories).toEqual(['prop']);
    expect(parsed.terms).toEqual(['brass']);
    expect(stripTagOperatorsForRemote('#hotel -character cat:prop brass', ['lobby'])).toBe('lobby hotel brass');
  });

  it('discovers all 100 hotel models via #hotel/#hospitality and resolves synonym and domain #tag queries', () => {
    const hotelPacks = new Set([
      'hotel-lobby', 'hotel-rooms', 'hotel-bath-spa', 'hotel-dining-events', 'hotel-people', 'hotel-architecture-ops',
    ]);
    const hotelEntries = catalog.filter(entry => hotelPacks.has(entry.pack));
    expect(hotelEntries).toHaveLength(100);

    const byHotel = new Set(searchCatalog('#hotel').items.map(item => item.id));
    const byHospitality = new Set(searchCatalog('#hospitality').items.map(item => item.id));
    for (const entry of hotelEntries) {
      expect(byHotel.has(entry.id), `Missing #hotel on ${entry.id}`).toBe(true);
      expect(byHospitality.has(entry.id), `Missing #hospitality on ${entry.id}`).toBe(true);
    }

    const expectedHits: readonly [string, string][] = [
      ['#trolley', 'room-service-trolley'],
      ['#cocktail', 'fluted-cocktail-bar-counter'],
      ['#bistro', 'curved-bistro-dining-booth'],
      ['#boardroom', 'executive-boardroom-table'],
      ['#ballroom', 'ballroom-speaker-lectern'],
      ['#lectern', 'ballroom-speaker-lectern'],
      ['#porter', 'hotel-bellhop-porter'],
      ['#receptionist', 'front-desk-receptionist'],
      ['#front-desk', 'front-desk-receptionist'],
      ['#tailcoat', 'chief-concierge'],
      ['#attendant', 'housekeeping-attendant'],
      ['#apron', 'housekeeping-attendant'],
      ['#greeter', 'grand-doorman-greeter'],
      ['#greatcoat', 'grand-doorman-greeter'],
      ['#waistcoat', 'valet-parking-attendant'],
      ['#mansard', 'grand-boutique-hotel'],
      ['#veranda', 'overwater-resort-bungalow'],
      ['#timber', 'overwater-resort-bungalow'],
      ['#travertine', 'cantilevered-arrival-canopy'],
      ['#walnut', 'upholstered-king-bed'],
      ['#jacuzzi', 'cedar-outdoor-hot-tub'],
      ['#bathrobe', 'terry-bathrobe-lounger'],
      ['#rollaway', 'folding-rollaway-bed'],
      ['#sun-hat', 'resort-woven-sun-hat'],
      ['#washer', 'commercial-front-load-washer'],
    ];
    for (const [query, expectedId] of expectedHits) {
      const hit = searchCatalog(query);
      expect(hit.items.some(item => item.id === expectedId), `Query "${query}" should match ${expectedId}`).toBe(true);
    }
  });
});
