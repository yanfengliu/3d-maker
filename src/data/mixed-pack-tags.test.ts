import { describe, expect, it } from 'vitest';
import { catalog } from './recipe';

const byId = new Map(catalog.map(entry => [entry.id, entry]));

function expectTags(id: string, present: string[], absent: string[]) {
  const entry = byId.get(id);
  if (!entry) throw new Error(`Missing original ${id}`);
  for (const tag of present) expect(entry.tags, `${id} should have #${tag}`).toContain(tag);
  for (const tag of absent) expect(entry.tags, `${id} should omit #${tag}`).not.toContain(tag);
}

describe('tags in mixed original packs', () => {
  it('distinguishes rail vehicles, watercraft and aircraft, including a floatplane', () => {
    for (const id of ['commuter-bullet-train', 'alpine-funicular-car', 'vintage-caboose-car']) {
      expectTags(id, ['vehicle', 'rail'], ['maritime', 'aviation', 'aircraft']);
    }
    expectTags('north-sea-trawler', ['maritime'], ['aviation', 'rail']);
    expectTags('amphibious-hovercraft', ['maritime', 'amphibious'], ['aviation', 'aircraft']);
    expectTags('crop-duster-monoplane', ['aviation', 'aircraft'], ['maritime', 'rail']);
    expectTags('twin-pontoon-seaplane', ['aviation', 'aircraft', 'maritime'], ['rail']);
  });

  it('distinguishes the genre or historical style of fantasy and science-fiction pack members', () => {
    expectTags('elven-canopy-pavilion', ['fantasy'], ['sci-fi']);
    expectTags('lunar-mining-refinery', ['sci-fi'], ['fantasy']);
    expectTags('mossy-stone-keep', ['medieval'], ['sci-fi']);
    expectTags('elven-recurve-bow-stand', ['fantasy'], ['sci-fi']);
    expectTags('starfleet-tricorder', ['sci-fi'], ['fantasy']);
    expectTags('lacquered-katana-stand', ['historical'], ['fantasy', 'sci-fi']);
    expectTags('floating-sky-galleon', ['fantasy'], ['sci-fi']);
    expectTags('delta-wing-starfighter', ['sci-fi'], ['fantasy']);
    expectTags('bronze-war-chariot', ['historical'], ['sci-fi']);
  });

  it('uses the individual setting and function for mixed collections of buildings, props and vehicles', () => {
    expectTags('municipal-courthouse', ['civic', 'urban'], ['rural']);
    expectTags('red-barn-hayloft', ['rural', 'agricultural'], ['civic', 'urban']);
    expectTags('equatorial-telescope', ['astronomy', 'science'], ['medical']);
    expectTags('adjustable-hospital-bed', ['medical'], ['laboratory']);
    expectTags('classic-pinball-machine', ['arcade', 'recreation'], ['fitness', 'sports']);
    expectTags('power-squat-rack', ['fitness'], ['arcade']);
    expectTags('tiered-flower-stall', ['market', 'floral'], ['culinary', 'food', 'dining']);
    expectTags('sushi-conveyor-counter', ['culinary', 'food', 'dining'], ['floral']);
    expectTags('quarry-dump-truck', ['off-road', 'industrial'], ['urban', 'road']);
    expectTags('articulated-city-bus', ['road', 'urban'], ['off-road']);
    expectTags('concert-violin-bow', ['music', 'instrument'], ['tool']);
    expectTags('cordless-circular-saw', ['tool'], ['music']);
  });
});
