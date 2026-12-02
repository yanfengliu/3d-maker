import { describe, expect, it } from 'vitest';
import { searchCatalog } from './recipe';

describe('subject and setting tags in mixed-use original model packs', () => {
  it.each([
    ['airport-store-retail', 'duty-free', 'duty-free-perfume-display', 'currency-exchange-booth'],
    ['garden-patio', 'furniture', 'cedar-adirondack-chair', 'solar-garden-path-lantern'],
    ['garden-structures', 'architecture', 'octagonal-garden-gazebo', 'glass-cloche-bell-jar'],
    ['garden-tools', 'tool', 'bypass-pruning-shears', 'garden-seed-packet-chest'],
    ['hotel-rooms', 'bedroom', 'panel-twin-bed', 'rattan-bistro-table-set'],
    ['hotel-lobby', 'interior', 'curved-reception-desk', 'curbside-doorman-booth'],
    ['hotel-bath-spa', 'bathroom', 'modern-bidet-toilet', 'pool-lifeguard-chair'],
    ['hotel-bath-spa', 'pool', 'pool-lifeguard-chair', 'modern-bidet-toilet'],
    ['hotel-bath-spa', 'spa', 'spa-massage-table', 'dumbbell-rack-weight-bench'],
    ['hotel-dining-events', 'conference', 'executive-boardroom-table', 'chafing-buffet-counter'],
    ['hotel-dining-events', 'restaurant', 'curved-bistro-dining-booth', 'rolling-av-projector-cart'],
    ['hotel-architecture-ops', 'architecture', 'grand-boutique-hotel', 'commercial-front-load-washer'],
  ])('%s #%s includes %s and excludes %s', (pack, tag, matching, unrelated) => {
    const models = searchCatalog({ pack, tags: [tag] }).items.map(model => model.id);
    expect(models).toContain(matching);
    expect(models).not.toContain(unrelated);
  });

  it.each([
    ['room-service-trolley', 'room-service'],
    ['retro-roadside-motel', 'motel'],
    ['overwater-resort-bungalow', 'bungalow'],
    ['executive-shuttle-minibus', 'minibus'],
    ['teak-towel-valet-cabinet', 'cabinet'],
    ['demi-lune-console-table', 'table'],
    ['vintage-luggage-scale', 'luggage'],
    ['compact-minibar-fridge', 'fridge'],
    ['boucle-chair-and-ottoman', 'upholstered'],
    ['rattan-bistro-table-set', 'rattan'],
    ['garden-tool-rack-stand', 'stand'],
  ])('preserves the authored facet on %s when its display name omits #%s', (id, tag) => {
    expect(searchCatalog({ tags: [tag] }).items.map(item => item.id)).toContain(id);
  });

  it('distinguishes passenger shuttles from hand-pushed service carts', () => {
    const models = searchCatalog({ theme: 'airport', category: 'vehicle' }).items.map(model => model.id);
    expect(models).toContain('airport-courtesy-cart');
    expect(models).not.toContain('janitor-housekeeping-cart');
  });
});
