import { describe, expect, it } from 'vitest';
import { catalog, searchCatalog } from './recipe';

function ids(query: string): Set<string> {
  return new Set(searchCatalog(query).items.map(item => item.id));
}

describe('original model identity and role tags', () => {
  it('keeps a humanoid rig discoverable independently of the subject it represents', () => {
    const humans = ids('#human');
    const robots = ids('#robot');
    for (const query of ['human', '#person', '#people']) expect(ids(query)).toEqual(humans);
    expect(ids('#bot')).toEqual(robots);
    expect(ids('#human #robot').size).toBe(0);
    expect(ids('#human -#humanoid').size).toBe(0);
    for (const row of catalog.filter(item => item.browseCategory === 'character')) {
      expect(row.tags, row.id).toContain('humanoid');
      expect(humans.has(row.id) || robots.has(row.id), row.id).toBe(true);
    }
    for (const id of ['survey-bot', 'clockwork-automaton']) {
      expect(robots.has(id), id).toBe(true);
      expect(humans.has(id), id).toBe(false);
    }
    for (const id of ['field-pilot', 'mech-engineer', 'heavy-mecha-pilot', 'cybernetic-netrunner', 'airport-janitor', 'chief-concierge']) {
      expect(humans.has(id), id).toBe(true);
    }
  });

  it('recognizes robotic subjects across categories and preserves the animal-shaped robot in its browse group', () => {
    const robots = ids('#robot');
    for (const id of ['clockwork-crab', 'relay-drone', 'field-rover', 'automated-cargo-loader', 'pharmacy-dispensing-robot']) {
      expect(robots.has(id), id).toBe(true);
    }
    for (const id of ['droid-repair-bay', 'quad-drone-charging-dock', 'bipedal-cargo-mech', 'steampunk-inventor']) {
      expect(robots.has(id), id).toBe(false);
    }
    expect(ids('cat:animal #robot').has('clockwork-crab')).toBe(true);
    expect(ids('#wildlife').has('clockwork-crab')).toBe(false);
    expect(ids('#animal').has('clockwork-crab')).toBe(false);
    expect(ids('#creature').has('clockwork-crab')).toBe(false);
  });

  it('preserves the stone golem as a humanoid fantasy construct in the creature browse group', () => {
    const id = 'mossy-stone-golem';
    expect(ids('cat:animal #humanoid #construct #creature #mythical').has(id)).toBe(true);
    for (const query of ['#animal', '#human', '#robot', '#wildlife']) {
      expect(ids(query).has(id), query).toBe(false);
    }
  });

  it('distinguishes staff from guests throughout the hotel people pack', () => {
    const staff = ids('pack:hotel-people #staff');
    const guests = ids('pack:hotel-people #guest');
    expect(staff.has('hotel-bellhop-porter')).toBe(true);
    expect(guests.has('terry-bathrobe-lounger')).toBe(true);
    for (const row of catalog.filter(item => item.pack === 'hotel-people')) {
      expect(staff.has(row.id) !== guests.has(row.id), row.id).toBe(true);
    }
  });

  it('classifies base architecture and landscapes by their subjects within mixed code families', () => {
    const fantasy = ids('#fantasy');
    const scienceFiction = ids('#sci-fi');
    const industrial = ids('#industrial');
    for (const id of ['wizard-spire', 'castle-gatehouse', 'fortress-drawbridge']) {
      expect(fantasy.has(id), id).toBe(true);
      expect(scienceFiction.has(id), id).toBe(false);
      expect(industrial.has(id), id).toBe(false);
    }
    expect(industrial.has('cargo-gantry-crane')).toBe(true);
    expect(scienceFiction.has('cargo-gantry-crane')).toBe(false);
    expect(scienceFiction.has('orbital-airlock')).toBe(true);
    expect(ids('#town').has('fire-watchtower')).toBe(false);
    expect(ids('#heritage').has('torii-shrine')).toBe(true);
    expect(ids('#nature').has('alpine-pine-grove')).toBe(true);
    expect(ids('#nature').has('stone-arch-bridge')).toBe(false);
  });

  it('distinguishes marine wildlife, prehistoric and mythical creatures, domestic animals, and ornaments', () => {
    expect(ids('#ocean #wildlife').has('hammerhead-shark')).toBe(true);
    expect(ids('#prehistoric #dinosaur').has('tyrannosaurus-rex')).toBe(true);
    expect(ids('#dinosaur').has('crested-pterosaur')).toBe(false);
    for (const query of ['#ocean #prehistoric', '#ocean #mythical', '#wildlife #mythical']) {
      expect(ids('pack:animals-ocean-myth ' + query).size).toBe(0);
    }
    const mythical = ids('#creature #mythical');
    for (const id of ['winged-pegasus', 'mossy-stone-golem', 'pocket-dragon', 'toothed-mimic-chest']) {
      expect(mythical.has(id), id).toBe(true);
    }
    expect(ids('#domestic #wildlife').size).toBe(0);
    expect(ids('#domestic').has('pembroke-corgi-pup')).toBe(true);
    expect(ids('cat:prop #decoy').has('wooden-garden-duck-decoy')).toBe(true);
    const wildlife = ids('#wildlife');
    for (const id of ['wooden-garden-duck-decoy', 'brass-armillary-sundial', 'classic-garden-gnome-statue', 'copper-garden-weathervane']) {
      expect(wildlife.has(id), id).toBe(false);
    }
  });
});
