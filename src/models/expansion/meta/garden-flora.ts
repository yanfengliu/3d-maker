import type { ModelParamSpec } from '../../../capabilities/schema';
import type { BrowseCategory } from '../../../data/browse';
import type { ExpansionMetaItem, ModelScaleClass, PackTaxonomyHint } from '../types.ts';

const CW = [
  { value: 'english-cottage', label: 'English Cottage (Cedar & Sage)' },
  { value: 'mediterranean-terracotta', label: 'Mediterranean (Terracotta & Olive)' },
  { value: 'zen-stone', label: 'Zen Stone (Granite & Bamboo)' },
  { value: 'botanical-conservatory', label: 'Botanical Conservatory (Iron & Verdigris)' },
] as const;

const cw = (def = 'english-cottage'): ModelParamSpec => ({
  name: 'colorway', label: 'Colorway', type: 'choice', options: [...CW], default: def, describe: 'Curated matte garden preset',
});
const tog = (name: string, label: string, describe: string): ModelParamSpec => ({
  name, label, type: 'toggle', default: true, describe,
});
const tone: ModelParamSpec = {
  name: 'tone', label: 'Surface tone', type: 'range', min: 0, max: 1, step: 0.05, default: 0.34, describe: 'Per-element matte tonal variation',
};

export const packTaxonomy: PackTaxonomyHint = {
  themeId: 'garden',
  themeLabel: 'Garden & Botanical',
  collectionId: 'garden-flora',
  collectionLabel: 'Flora, Planters & Botanicals',
  tags: ['garden', 'botanical', 'flora', 'exterior'],
};

const PACK = 'garden-flora';
const BASE_TAGS = ['garden', 'botanical', 'flora', 'exterior'] as const;

const item = (
  id: string,
  code: string,
  name: string,
  primary: string,
  accent: string,
  extraTags: readonly string[],
  description: string,
  params: readonly ModelParamSpec[],
  opts?: { browseCategory?: BrowseCategory; scaleClass?: ModelScaleClass },
): ExpansionMetaItem => ({
  id,
  code,
  category: 'Object',
  browseCategory: opts?.browseCategory ?? 'prop',
  name,
  primary,
  accent,
  description,
  pack: PACK,
  theme: 'garden',
  collection: PACK,
  tags: [...BASE_TAGS, ...extraTags],
  params,
  ...(opts?.scaleClass ? { scaleClass: opts.scaleClass } : {}),
});

export const gardenFloraMeta: readonly ExpansionMetaItem[] = [
  item(
    'terracotta-tiered-planter', 'GF-01', 'Tiered Terracotta Herb Planter', '#b8613f', '#4d7545',
    ['patio', 'courtyard', 'planter', 'terracotta', 'herbs'],
    'Three-tier terracotta clay bowl planter with spilling rosemary and thyme, rotating upper herb turret, and detachable saucer.',
    [cw('mediterranean-terracotta'), tog('flutedBowls', 'Molded bowl rims', 'Add clay rim collars and flutes'), tog('herbSpill', 'Spilling herbs', 'Drape trailing thyme over bowl lips'), tone],
  ),
  item(
    'cedar-raised-garden-bed', 'GF-02', 'Cedar Raised Vegetable Bed', '#8a5a38', '#4b7a3e',
    ['farm', 'backyard', 'planter', 'vegetable', 'cedar'],
    'Framed cedar timber raised vegetable bed with soil rows, swaying leafy tops, hinged cold-guard rim, and detachable markers.',
    [cw('english-cottage'), tog('cornerBrackets', 'Iron corner plates', 'Reinforce corners with wrought-iron plates'), tone],
  ),
  item(
    'spiral-boxwood-topiary', 'GF-03', 'Spiral Boxwood Topiary Urn', '#c9c2b2', '#3d6b3b',
    ['estate', 'courtyard', 'entryway', 'topiary', 'urn'],
    'Carved limestone pedestal urn holding a helically sheared evergreen boxwood topiary swaying gently above a detachable clay collar.',
    [cw('english-cottage'), tog('flutedUrn', 'Fluted stone urn', 'Carve vertical flutes around the urn'), tone],
  ),
  item(
    'wrought-iron-flower-cart', 'GF-04', 'Wrought-Iron Flower Cart', '#34393e', '#c95d63',
    ['market', 'street', 'patio', 'cart', 'flowers', 'wheeled'],
    'Ornate wrought-iron wheeled floral barrow with spinning spoked wheels, tiered cedar bloom boxes, and detachable chalkboard sign.',
    [cw('botanical-conservatory'), tog('scrollwork', 'Scrolled rails', 'Include curved wrought-iron side scrolls'), tone],
  ),
  item(
    'climbing-rose-obelisk', 'GF-05', 'Climbing Rose Garden Obelisk', '#7c563a', '#c2485c',
    ['cottage', 'courtyard', 'trellis', 'obelisk', 'rose'],
    'Pyramidal cedar-and-iron garden trellis wrapped in flowering rose vines with a swaying rose crown and detachable finial sphere.',
    [cw('english-cottage'), tog('ironRings', 'Iron vine rings', 'Add wrought-iron vine-tie rings'), tone],
  ),
  item(
    'hanging-fern-shepherd-stand', 'GF-06', 'Hanging Fern Shepherd Stand', '#353b40', '#467642',
    ['patio', 'porch', 'stand', 'fern', 'iron'],
    'Curved wrought-iron shepherd crook stand supporting twin swinging coir fern baskets and a detachable brass watering tag.',
    [cw('botanical-conservatory'), tog('baseScrolls', 'Scrolled base', 'Brace the central post with scroll feet'), tone],
  ),
  item(
    'mediterranean-olive-urn', 'GF-07', 'Potted Mediterranean Olive Tree', '#b8613f', '#6d8462',
    ['courtyard', 'patio', 'olive', 'tree', 'terracotta'],
    'Fluted terracotta amphora holding a gnarled olive trunk and swaying silvery-green canopy above a detachable clay drip dish.',
    [cw('mediterranean-terracotta'), tog('amphoraHandles', 'Amphora handles', 'Sculpt twin curved shoulder handles'), tone],
  ),
  item(
    'hydrangea-planter-trough', 'GF-08', 'Stone Hydrangea Planter Trough', '#b8b4a6', '#6c83b8',
    ['estate', 'courtyard', 'planter', 'hydrangea', 'stone'],
    'Carved mossy limestone trough filled with lush swaying hydrangea blooms and trimmed with detachable corner bronze plaques.',
    [cw('english-cottage'), tog('carvedPanels', 'Carved reliefs', 'Add recessed stone relief panels'), tone],
  ),
  item(
    'sunflower-lattice-planter', 'GF-09', 'Sunflower Box & Trellis', '#8a5a38', '#d9a632',
    ['farm', 'patio', 'planter', 'trellis', 'sunflower'],
    'Cedar planter box backed by a tall diamond lattice supporting swaying golden sunflowers with a detachable side seed box.',
    [cw('english-cottage'), tog('crownArch', 'Trellis cap', 'Crown the lattice with a stepped cornice'), tone],
  ),
  item(
    'citrus-orangery-tub', 'GF-10', 'Versailles Citrus Tree Tub', '#48604e', '#dfb83a',
    ['conservatory', 'courtyard', 'citrus', 'lemon', 'tree'],
    'Slatted square Versailles timber orangery tub with hinged root-check panel, swaying lemon tree crown, and detachable brass plates.',
    [cw('botanical-conservatory'), tog('ballFinials', 'Corner finials', 'Crown posts with turned ball finials'), tone],
  ),
  item(
    'succulent-rockery-dish', 'GF-11', 'Alpine Succulent Stone Bowl', '#9d998e', '#6b8f6e',
    ['patio', 'tabletop', 'home', 'succulent', 'zen'],
    'Shallow carved granite stone bowl on a rotating pedestal with alpine succulent rosettes, pebbles, and a detachable bronze frog charm.',
    [cw('zen-stone'), tog('pebbleRing', 'River pebbles', 'Scatter smooth river pebbles in the soil'), tone],
    { scaleClass: 'real-prop' },
  ),
  item(
    'lavender-barrel-planter', 'GF-12', 'Half-Barrel Lavender Planter', '#785236', '#7c63a6',
    ['rustic', 'patio', 'cottage', 'barrel', 'lavender'],
    'Iron-hooped oak half-barrel overflowing with swaying purple lavender spikes and paired with a detachable wooden stake sign.',
    [cw('mediterranean-terracotta'), tog('ironHoops', 'Iron hoops', 'Bind the oak staves with wrought-iron hoops'), tone],
  ),
  item(
    'vertical-herb-wall-rack', 'GF-13', 'A-Frame Vertical Herb Rack', '#8a5a38', '#7a868c',
    ['balcony', 'patio', 'kitchen', 'rack', 'herbs'],
    'Cedar A-frame vertical herb stand with a hinged rear leg, three tilting galvanized herb troughs, and detachable copper labels.',
    [cw('english-cottage'), tog('sideHandles', 'Trough grips', 'Add wire carry grips on each herb trough'), tone],
  ),
  item(
    'wisteria-patio-planter', 'GF-14', 'Wisteria Bonsai Pergola Pot', '#4b6472', '#8d6eb5',
    ['patio', 'zen', 'courtyard', 'wisteria', 'bonsai'],
    'Glazed ceramic bonsai planter with a miniature cedar pergola draped in swaying purple wisteria racemes above a detachable tray.',
    [cw('zen-stone'), tog('pergolaBeam', 'Pergola arch', 'Include the notched cedar bonsai pergola'), tone],
  ),
  item(
    'japanese-maple-planter', 'GF-15', 'Dwarf Crimson Maple Planter', '#585c5e', '#a83b36',
    ['zen', 'courtyard', 'patio', 'maple', 'tree'],
    'Octagonal dark granite planter holding a gnarled tiered crimson Japanese maple swaying above detachable moss-stone rocks.',
    [cw('zen-stone'), tog('graniteTrim', 'Granite rim', 'Add a beveled stone lip collar'), tone],
  ),
  item(
    'strawberry-clay-tower', 'GF-16', 'Terracotta Strawberry Jar', '#b8613f', '#c43e3b',
    ['patio', 'balcony', 'kitchen', 'terracotta', 'strawberry'],
    'Multi-pocket terracotta strawberry jar on a rotating stone plinth sprouting leaves and red berries beneath a detachable clay lid.',
    [cw('mediterranean-terracotta'), tog('pocketLips', 'Pocket cups', 'Add flared clay catch-lips on side pockets'), tone],
    { scaleClass: 'real-prop' },
  ),
  item(
    'bamboo-privacy-planter', 'GF-17', 'Slatted Bamboo Privacy Planter', '#8a5a38', '#648548',
    ['patio', 'modern', 'zen', 'bamboo', 'screen'],
    'Contemporary slatted cedar-and-slate privacy planter box with tall swaying bamboo culms and a detachable front brass strip.',
    [cw('zen-stone'), tog('slateCorners', 'Slate piers', 'Frame corners with architectural slate piers'), tone],
  ),
  item(
    'pumpkin-patch-mound', 'GF-18', 'Harvest Pumpkin Vine Mound', '#68503c', '#cf6f2b',
    ['farm', 'autumn', 'harvest', 'pumpkin', 'terrain'],
    'Mulched autumn garden mound woven with curling vines, ribbed harvest pumpkins, swaying leaves, and a detachable wooden crate.',
    [cw('english-cottage'), tog('mulchBorder', 'Log edging', 'Border the mound with split-cedar logs'), tone],
    { browseCategory: 'terrain' },
  ),
  item(
    'ornamental-grass-planter', 'GF-19', 'Corten Ornamental Grass Box', '#964e32', '#b8a472',
    ['modern', 'patio', 'plaza', 'planter', 'grass'],
    'Weathered corten-steel and cedar trough filled with arched swaying fountain grass plumes and a detachable river-stone border.',
    [cw('mediterranean-terracotta'), tog('timberSleeve', 'Cedar rails', 'Add horizontal cedar inset rails'), tone],
  ),
  item(
    'tulip-windowbox-stand', 'GF-20', 'Iron-Stand Tulip Window Box', '#3a4046', '#cf5666',
    ['cottage', 'patio', 'porch', 'windowbox', 'tulip'],
    'Scrolled wrought-iron waist-high stand holding a scalloped cedar window box with swaying tulips and a detachable glass watering bulb.',
    [cw('botanical-conservatory'), tog('ironScrolls', 'Leg scrolls', 'Add forged S-scroll braces beneath the box'), tone],
  ),
];
