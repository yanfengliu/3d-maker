import type { BrowseCategory } from '../../../data/browse.ts';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

const CW = [
  { value: 'english-cottage', label: 'English Cottage' },
  { value: 'mediterranean-terracotta', label: 'Mediterranean Terracotta' },
  { value: 'zen-stone', label: 'Zen Stone' },
  { value: 'botanical-conservatory', label: 'Botanical Conservatory' },
] as const;

const tone = {
  name: 'tone',
  label: 'Surface tone',
  type: 'range' as const,
  min: 0,
  max: 1,
  step: 0.05,
  default: 0.34,
  describe: 'Per-part tonal variation',
};

const cwParam = (def: string) => ({
  name: 'colorway',
  label: 'Colorway',
  type: 'choice' as const,
  options: [...CW],
  default: def,
  describe: 'Garden finish preset',
});

const tog = (name: string, label: string, describe: string) => ({
  name,
  label,
  type: 'toggle' as const,
  default: true,
  describe,
});

export const packTaxonomy: PackTaxonomyHint = {
  themeId: 'garden',
  themeLabel: 'Garden & Botanical',
  collectionId: 'garden-wildlife-water',
  collectionLabel: 'Garden Water Features, Wildlife & Ornaments',
  tags: ['garden', 'wildlife', 'water', 'nature', 'exterior'],
};

const PACK = 'garden-wildlife-water';
const EC = 'english-cottage';
const MT = 'mediterranean-terracotta';
const ZS = 'zen-stone';
const BC = 'botanical-conservatory';

type Row = readonly [
  id: string,
  browse: BrowseCategory,
  name: string,
  primary: string,
  accent: string,
  cw: string,
  toggles: readonly (readonly [string, string, string])[],
  tags: readonly string[],
  desc: string,
  realProp?: 1,
];

const ROWS: readonly Row[] = [
  ['carved-stone-birdbath', 'prop', 'Carved Stone Pedestal Birdbath', '#bfb69f', '#6e5838', EC,
    [['scallopedRim', 'Scalloped rim', 'Carved bowl flutes'], ['flutedColumn', 'Fluted baluster', 'Vertical shaft ribs']],
    ['water', 'wildlife', 'courtyard', 'stone'],
    'Scalloped limestone basin on fluted baluster and octagonal plinth with rippling water, perched bronze songbird, and mossy rim.'],
  ['langstroth-garden-beehive', 'prop', 'Stacked Cedar Garden Beehive', '#b07c4b', '#9c6343', EC,
    [['doubleSuper', 'Second super', 'Add upper honey box']],
    ['wildlife', 'farm', 'orchard', 'wood'],
    'Stacked cedar brood and honey super boxes on a slatted stand with hinged copper gable lid, landing board, and detachable comb frame.'],
  ['cottage-post-birdhouse', 'prop', 'Cedar Post-Mounted Birdhouse', '#9e6e48', '#566b56', EC,
    [['sideDormers', 'Side dormers', 'Twin pitched dormers']],
    ['wildlife', 'cottage', 'park', 'wood'],
    'Turned cedar post birdhouse on stone footing with shingled multi-gable roof, perch dowel, hinged cleanout door, and predator guard.'],
  ['bamboo-shishi-odoshi-basin', 'prop', 'Bamboo Deer-Scarer Water Basin', '#7d807b', '#8b9158', ZS,
    [['pebbleBed', 'Cobble bed', 'River drainage pebbles']],
    ['water', 'zen', 'japanese', 'stone'],
    'Carved mossy granite tsukubai basin with bamboo spout, seesawing shishi-odoshi clapper tube, and detachable wooden water ladle.'],
  ['tiered-rock-garden-cascade', 'terrain', 'Natural Stone Garden Waterfall', '#777a74', '#557b47', ZS,
    [['upperSpillway', 'Upper spillway', 'Add crest waterfall tier']],
    ['water', 'zen', 'park', 'stone'],
    'Stacked moss-capped granite ledges pouring into a pebble catch pool with rotating water ripples and detachable fern cluster.'],
  ['brass-armillary-sundial', 'prop', 'Brass Armillary Sphere Sundial', '#c8bfa9', '#a58446', EC,
    [['zodiacBand', 'Ecliptic band', 'Tilted zodiac ring']],
    ['courtyard', 'estate', 'park', 'brass'],
    'Fluted limestone garden pedestal crowned with interlocking bronze celestial rings, rotating equatorial gnomon, and plinth plaque.'],
  ['japanese-yukimi-lantern', 'prop', 'Stone Yukimi Garden Lantern', '#858780', '#5c7848', ZS,
    [['latticeWindow', 'Shoji mullions', 'Carved firebox bars']],
    ['water', 'zen', 'japanese', 'lighting'],
    'Hexagonal snow-viewing granite lantern on three arched legs with glowing firebox panes, tilting umbrella cap, and moss crown.'],
  ['hanging-copper-bird-feeder', 'prop', 'Pavilion Copper Bird Feeder', '#9e6c45', '#9d6243', BC,
    [['scrollBracket', 'Iron scrolls', 'Forged bracket scroll']],
    ['wildlife', 'cottage', 'park', 'copper'],
    'Wrought-iron shepherd post suspending a swinging hexagonal cedar-and-copper gazebo feeder with hinged refill cap and seed tray.'],
  ['garden-insect-bee-hotel', 'prop', 'Timber Pollinator Bee Hotel', '#9f7349', '#5b7454', EC,
    [['pineConeBay', 'Pine-cone bay', 'Lower nesting cones']],
    ['wildlife', 'botanical', 'farm', 'wood'],
    'Gabled cedar sanctuary on twin posts packed with bamboo reeds, pine-cone bays, drilled logs, hinged shutter, and roof crown.'],
  ['classic-garden-gnome-statue', 'prop', 'Painted Ceramic Garden Gnome', '#a93c32', '#3e5f7c', EC,
    [['gardenSpade', 'Garden spade', 'Held hand spade']],
    ['cottage', 'folklore', 'ornament', 'ceramic'],
    'Matte painted ceramic gnome with pointed cap, beard, spade, bobbing lantern arm, and detachable spotted mushroom stool.', 1],
  ['garden-hedgehog-forager', 'animal', 'Garden Hedgehog', '#685140', '#b89b7a', EC,
    [['turfMushrooms', 'Turf toadstools', 'Tiny woodland caps']],
    ['wildlife', 'woodland', 'nature'],
    'Matte brown woodland hedgehog with layered quill ridges, snuffing hinged snout, grounded paws on mossy turf, and oak leaves.', 1],
  ['garden-box-tortoise', 'animal', 'Ornate Garden Tortoise', '#5f4b34', '#b6924e', MT,
    [['pebbleRim', 'Pebble rim', 'River stone border']],
    ['wildlife', 'nature', 'stone'],
    'Ornate tortoise with domed amber-scute shell, articulated nodding head, and four sturdy legs on a mossy plinth with clover sprig.', 1],
  ['garden-pond-frog-lilypad', 'animal', 'Garden Pond Frog on Lily Pad', '#4f7e45', '#cf8c9a', ZS,
    [['rippleRing', 'Water collar', 'Pond ripple ring']],
    ['wildlife', 'water', 'pond'],
    'Sculpted green frog seated on a notched floating water-lily pad and stone base with bobbing head nod and blooming lotus flower.', 1],
  ['garden-robin-post-perch', 'animal', 'Garden Robin on Fence Post', '#7a6350', '#c45735', EC,
    [['postCap', 'Post cap', 'Beveled timber cap']],
    ['wildlife', 'cottage', 'wood'],
    'Plump red-breasted robin perched on a weathered timber stake with cocking head, bobbing tail, and detachable climbing ivy wrap.', 1],
  ['monarch-butterfly-feeder', 'prop', 'Butterfly Nectar Feeder Post', '#ba6744', '#d67e2c', MT,
    [['petalScallop', 'Flower petals', 'Scalloped dish rim']],
    ['wildlife', 'botanical', 'ceramic'],
    'Sculpted garden stake with glazed ceramic nectar dish, fluttering hinged-wing monarch butterfly, and detachable citrus skewer.',
  ],
  ['copper-garden-wind-chime', 'prop', 'Tuned Bamboo & Copper Wind Chime', '#3d4346', '#a86c48', BC,
    [['bambooTubes', 'Bamboo tubes', 'Alternating bamboo chimes']],
    ['patio', 'zen', 'music', 'copper'],
    'Curved iron shepherd stand suspending striker disc, six swaying copper-and-bamboo chimes, wind catcher sail, and finial hook.'],
  ['gazing-globe-pedestal', 'prop', 'Reflective Garden Gazing Globe', '#cbc3b1', '#2e5b88', BC,
    [['flutedShaft', 'Fluted shaft', 'Vertical column flutes']],
    ['courtyard', 'estate', 'ornament', 'stone'],
    'Fluted limestone column holding a slowly rotating faceted cobalt-patina gazing sphere on a velvet ring with detachable scroll collar.'],
  ['wall-lion-water-spitter', 'prop', 'Wall-Mounted Stone Fountain', '#c6baa4', '#877049', MT,
    [['reliefPilasters', 'Wall pilasters', 'Flanking stone reliefs']],
    ['water', 'courtyard', 'mediterranean', 'stone'],
    'Freestanding sandstone garden stele with bronze lion-medallion spout pouring into a scalloped basin with splash crown and coping finial.'],
  ['wooden-garden-duck-decoy', 'animal', 'Pond Mallard Duck', '#7b624d', '#2e664b', EC,
    [['shorePebbles', 'Shore pebbles', 'Waterside stones']],
    ['wildlife', 'water', 'pond', 'wood'],
    'Painted pond mallard resting on a mossy shore stone with emerald head, bobbing head, fanning tail, and detachable cattail reed tuft.', 1],
  ['copper-garden-weathervane', 'prop', 'Rooster Copper Weathervane Post', '#8f6544', '#a56845', EC,
    [['postBraces', 'Post braces', 'Corner knee braces']],
    ['wildlife', 'farm', 'cottage', 'copper'],
    'Chamfered cedar post with iron N/S/E/W cardinal crossbars, rotating sculpted copper rooster arrow vane, and base planter collar.'],
];

export const gardenWildlifeWaterMeta: readonly ExpansionMetaItem[] = ROWS.map(
  ([id, browseCategory, name, primary, accent, cw, toggles, extraTags, description, realProp], i) => ({
    id,
    code: `GW-${String(i + 1).padStart(2, '0')}`,
    category: 'Object',
    browseCategory,
    name,
    primary,
    accent,
    description,
    pack: PACK,
    theme: 'garden',
    collection: PACK,
    tags: ['garden', 'exterior', ...extraTags],
    ...(realProp ? { scaleClass: 'real-prop' as const } : {}),
    params: [cwParam(cw), ...toggles.map(([n, l, d]) => tog(n, l, d)), tone],
  }),
);
