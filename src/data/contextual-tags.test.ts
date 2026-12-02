import { expect, it } from 'vitest';
import type { BrowseCategory } from './browse';
import { searchCatalog } from './recipe';
import { deriveCatalogTags } from './tags';

function tags(name: string, description: string, category: BrowseCategory = 'prop') {
  return deriveCatalogTags({ id: 'example', name, code: 'ZZ-99', description, browseCategory: category });
}

it.each([
  ['bed', 'an examination bed with a pillow', 'a truck with a tilting dump bed'],
  ['bar', 'a brass bar cart', 'a scanner with an LED status bar'],
  ['bell', 'a swinging school bell', 'a spacecraft with aft rocket bells'],
  ['suitcase', 'a steamer trunk', 'a baobab trunk'],
  ['elevator', 'a sliding exterior lift pod', 'a hinged tail elevator'],
  ['stove', 'a commercial wok range', 'a long-range radar dish'],
  ['plant', 'a pair of date palms', 'a palm core emitter'],
  ['hat', 'a pillbox cap', 'a hinged nozzle cap'],
  ['helmet', 'a plumed knight helm', 'a starship helm console'],
  ['counter', 'a shop kiosk counter', 'two counter-rotating gyroscopes'],
  ['counter', 'a work counter', 'a Geiger counter'],
  ['hotel', 'a hotel ice dispenser', 'a timber pollinator bee hotel'],
  ['dining', 'a silver service cloche', 'a plant cloche'],
  ['laundry', 'a front-load washer', 'a glass-washer pole'],
  ['bathtub', 'an oval soaking tub', 'a tree planted in an orangery tub'],
  ['glass', 'a cabinet with glazed doors', 'a glazed ceramic planter'],
  ['glass', 'a stand with glazed showcase doors', 'a tray of glazed tarts'],
  ['wheeled', 'a cart on rolling casters', 'a fixed kiosk with a rolling shutter'],
  ['fountain', 'a limestone drinking fountain', 'a planter filled with fountain grass'],
])('assigns #%s for %s and excludes %s', (tag, positive, negative) => {
  expect(tags('Example', positive)).toContain(tag);
  expect(tags('Example', negative)).not.toContain(tag);
});

it('distinguishes a staff member from a character carrying a staff', () => {
  expect(tags('Attendant', 'A hotel staff member in uniform.', 'character')).toContain('staff');
  const druid = tags('Druid', 'Carrying a carved totem staff.', 'character');
  expect(druid).toContain('magic-staff');
  expect(druid).not.toContain('staff');
});

it.each([
  ['apron', 'housekeeping-attendant', 'cantilevered-arrival-canopy'],
  ['tree', 'sakura-blossom-tree', 'turned-coat-tree'],
  ['hat', 'pointed-wizard-hat', 'crooked-witch-cottage'],
  ['guest', 'luxury-first-class-guest', 'folding-rollaway-bed'],
  ['bed', 'adjustable-hospital-bed', 'cedar-raised-garden-bed'],
  ['elevator', 'art-deco-elevator-portal', 'twin-pontoon-seaplane'],
  ['hotel', 'commercial-ice-dispenser', 'garden-insect-bee-hotel'],
  ['dining', 'silver-room-service-cloche', 'glass-cloche-bell-jar'],
  ['hat', 'photographer-traveller', 'cast-iron-fire-hydrant'],
])('keeps #%s focused on the matching catalog assets', (tag, positive, negative) => {
  const ids = searchCatalog({ tags: [tag] }).items.map(item => item.id);
  expect(ids).toContain(positive);
  expect(ids).not.toContain(negative);
});
