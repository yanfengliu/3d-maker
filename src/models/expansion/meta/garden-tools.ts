import type { ModelParamSpec } from '../../../capabilities/schema.ts';
import type { BrowseCategory } from '../../../data/browse.ts';
import type { ExpansionMetaItem, ModelScaleClass, PackTaxonomyHint } from '../types.ts';

const CW = [
  { value: 'english-cottage', label: 'English Cottage (Cedar & Sage)' },
  { value: 'mediterranean-terracotta', label: 'Mediterranean (Terracotta & Olive)' },
  { value: 'zen-stone', label: 'Zen Stone (Granite & Bamboo)' },
  { value: 'botanical-conservatory', label: 'Botanical Conservatory (Iron & Verdigris)' },
] as const;

const cw = (d = 'english-cottage'): ModelParamSpec => ({
  name: 'colorway', label: 'Colorway', type: 'choice', options: [...CW], default: d, describe: 'Garden finish preset',
});
const tg = (name: string, label: string, describe: string): ModelParamSpec => ({
  name, label, type: 'toggle', default: true, describe,
});
const tone: ModelParamSpec = {
  name: 'tone', label: 'Surface tone', type: 'range', min: 0, max: 1, step: 0.05, default: 0.32, describe: 'Matte tonal variation',
};

export const packTaxonomy: PackTaxonomyHint = {
  themeId: 'garden',
  themeLabel: 'Garden & Botanical',
  collectionId: 'garden-tools',
  collectionLabel: 'Gardening Tools, Potting & Care',
  tags: ['garden', 'tool', 'equipment', 'exterior'],
};

const PACK = 'garden-tools';
const BASE_TAGS = ['garden', 'tool', 'equipment', 'exterior'] as const;

function row(
  code: string, id: string, name: string, browseCategory: BrowseCategory,
  primary: string, accent: string, extraTags: string, description: string,
  params: readonly ModelParamSpec[], scaleClass?: ModelScaleClass,
): ExpansionMetaItem {
  return {
    id, code, name, category: 'Object', browseCategory, pack: PACK, theme: 'garden', collection: PACK,
    tags: [...BASE_TAGS, ...extraTags.split(' ')], primary, accent, description, params,
    ...(scaleClass ? { scaleClass } : {}),
  };
}

export const gardenToolsMeta: readonly ExpansionMetaItem[] = [
  row('GT-01', 'vintage-garden-wheelbarrow', 'Vintage Wooden Garden Wheelbarrow', 'prop', '#7c5335', '#3e4246',
    'farm yard wheelbarrow cart wood iron wheeled vintage',
    'Slatted ash wheelbarrow with splayed sideboards, spinning spoked wheel, carved handles, and detachable soil sack.',
    [cw(), tg('sideBoards', 'Splayed sideboards', 'Add upper slatted tray sideboards'), tg('cornerStraps', 'Iron corner straps', 'Bind corners with iron brackets'), tone]),
  row('GT-02', 'cedar-potting-bench', 'Cedar Garden Potting Bench', 'prop', '#8a5d3b', '#7a8389',
    'greenhouse patio workshop bench table potting wood terracotta',
    'Waist-high slatted cedar potting bench with galvanized soil sink, sliding cover, pot shelf, and terracotta stack.',
    [cw(), tg('upperShelf', 'Upper pot gallery', 'Add rear backboard and upper shelf'), tg('sideHooks', 'Side tool hooks', 'Add iron cheek tool hooks'), tone]),
  row('GT-03', 'push-reel-lawn-mower', 'Vintage Push Reel Lawn Mower', 'prop', '#466348', '#b88c4a',
    'lawn yard mower wheeled iron wood vintage',
    'Manual cylinder mower with cast-iron spoked wheels, spinning 5-blade reel, ash T-handle, and canvas catcher.',
    [cw(), tg('rollerBar', 'Rear wood roller', 'Add trailing wooden turf roller'), tone]),
  row('GT-04', 'wheeled-garden-hose-reel', 'Wheeled Brass Garden Hose Cart', 'prop', '#3f5d47', '#b48a46',
    'irrigation water hose cart wheeled brass',
    'Tubular garden hose cart on twin wheels with cranked rotating drum, coiled hose, and detachable brass nozzle.',
    [cw('botanical-conservatory'), tg('guideBar', 'Hose guide roller', 'Add front brass hose guide roller'), tone]),
  row('GT-05', 'copper-watering-can', 'Long-Spout Copper Watering Can', 'ultra', '#a65d3f', '#b9934c',
    'greenhouse handheld watering can copper brass',
    'Rolled-copper greenhouse watering can with twin loop handles, swiveling collar, and detachable brass rose.',
    [cw('botanical-conservatory'), tg('spoutBrace', 'Spout cross-brace', 'Add reinforcing brass spout strut'), tone], 'real-prop'),
  row('GT-06', 'oak-rainwater-barrel', 'Oak Rainwater Harvesting Barrel', 'prop', '#6f4c31', '#b48a46',
    'rainwater irrigation barrel water wood iron brass',
    'Iron-banded oak rainwater barrel on timber stand with hinged leaf-screen lid, brass tap, and overflow pipe.',
    [cw(), tg('ironHoops', 'Extra iron hoops', 'Add double-banded belly hoops'), tone]),
  row('GT-07', 'tumbling-compost-drum', 'Dual-Chamber Compost Tumbler', 'prop', '#444b48', '#7d8a68',
    'compost soil organic yard bin drum',
    'A-frame stand cradling a ribbed octagonal rotating compost drum with sliding hatch and harvest tray below.',
    [cw('zen-stone'), tg('ventCaps', 'Aeration vent caps', 'Add end-cap airflow dampers'), tone]),
  row('GT-08', 'garden-tool-rack-stand', 'Timber Garden Tool Organizer', 'prop', '#7e5638', '#4e595e',
    'shed workshop storage rack spade rake wood',
    'Slotted cedar tool organizer holding upright spade, fork, bow rake, and hoe with swinging hose hook and pad.',
    [cw(), tg('lowerTray', 'Bottom boot tray', 'Add slatted drip grate at base'), tone]),
  row('GT-09', 'garden-hand-trowel-set', 'Forged Garden Hand Tool Caddy', 'ultra', '#865b3a', '#9c7d48',
    'potting handheld trowel cultivator caddy wood',
    'Divided wooden carrier holding forged trowel, 3-prong cultivator, and dibber with pivoting handle and twine.',
    [cw(), tg('brassFerrules', 'Brass ferrules', 'Add brass handle bolster collars'), tone], 'real-prop'),
  row('GT-10', 'bypass-pruning-shears', 'Forged Garden Bypass Secateurs', 'ultra', '#9e4d3a', '#8a9196',
    'pruning handheld shears secateurs steel leather',
    'Forged bypass secateurs with articulated cutting jaw seated on a timber bench cradle with leather holster.',
    [cw('mediterranean-terracotta'), tg('lockLatch', 'Safety latch', 'Show brass thumb safety latch'), tone], 'real-prop'),
  row('GT-11', 'long-handle-hedge-shears', 'Ash-Handle Hedge Shears', 'ultra', '#8f6942', '#767f85',
    'pruning hedge handheld shears wood steel',
    'Wavy-blade forged hedge shears with ash handles and scissor pivot standing in a timber block with oilstone.',
    [cw(), tg('shockBumpers', 'Shock bumpers', 'Add rubber stop pads between tangs'), tone], 'real-prop'),
  row('GT-12', 'oscillating-lawn-sprinkler', 'Brass Oscillating Lawn Sprinkler', 'prop', '#43604b', '#b88f48',
    'lawn irrigation sprinkler water brass',
    'Sled-runner lawn sprinkler with oscillating perforated brass spray bar, coupling collar, and cleaning pin.',
    [cw('botanical-conservatory'), tg('rangeDial', 'Arc control dial', 'Add sweep-range selector collar'), tone], 'real-prop'),
  row('GT-13', 'rolling-garden-work-seat', 'Rolling Garden Scoot Seat', 'prop', '#4b6b4e', '#b48a46',
    'yard seat stool cart wheeled metal',
    'Four-wheel pneumatic garden trolley with swiveling tractor seat, under-seat tool basket, and drink pouch.',
    [cw(), tg('toolBasket', 'Under-seat basket', 'Mount wire tool tray beneath chassis'), tone]),
  row('GT-14', 'harvest-wicker-garden-trug', 'Sussex Garden Harvest Trug', 'ultra', '#a38052', '#b5563b',
    'harvest kitchen handheld basket trug wicker wood',
    'Curved slatted willow Sussex harvest trug with tilting bentwood handle and detachable vegetables and herbs.',
    [cw('mediterranean-terracotta'), tg('feetRibs', 'Base runners', 'Add bentwood stabilizer rockers'), tone], 'real-prop'),
  row('GT-15', 'brass-pressure-sprayer', 'Copper Pump Garden Sprayer', 'prop', '#a35b3d', '#b9934c',
    'greenhouse sprayer pump copper brass',
    'Pressurized copper sprayer tank with reciprocating brass T-pump, coiled hose, wand, and leather strap.',
    [cw('botanical-conservatory'), tg('pressureGauge', 'Dial gauge', 'Add brass pressure dial on shoulder'), tone], 'real-prop'),
  row('GT-16', 'garden-seed-packet-chest', 'Compartmentalized Seed Chest', 'prop', '#7b5336', '#b48a46',
    'greenhouse potting seed chest box storage wood brass',
    'Dovetailed oak seed chest with brass corners, hinged lid over divided seed packets, and dibber and pencil.',
    [cw(), tg('brassCorners', 'Brass corners', 'Add flush brass corner brackets'), tone], 'real-prop'),
  row('GT-17', 'rotary-lawn-spreader', 'Push Broadcast Seed Spreader', 'prop', '#4b6b4e', '#9c7f49',
    'lawn yard seed spreader wheeled metal',
    'Hopper-bin lawn spreader on spoked wheels with spinning impeller disc, hinged rain cover, and flow gauge.',
    [cw(), tg('baffleGuard', 'Edge baffle', 'Add side deflector skirt'), tone]),
  row('GT-18', 'wooden-soil-sifter-bench', 'Rocker Soil Sifter Frame', 'prop', '#835a3a', '#6f787d',
    'compost potting soil sifter bench wood',
    'Cedar trestle sifter frame with sliding wire-mesh screen box over galvanized catch tub and hand scoop.',
    [cw(), tg('fineMesh', 'Cross-wire mesh', 'Add woven cross-wire screen'), tone]),
  row('GT-19', 'folding-garden-kneeler-stool', 'Folding Garden Kneeler Bench', 'prop', '#43604a', '#b28f5c',
    'patio yard kneeler stool bench folding',
    'Tubular garden kneeler bench with thick foam pad, folding side assist legs, and detachable tool pockets.',
    [cw('botanical-conservatory'), tg('foamRibs', 'Ribbed pad', 'Add transverse comfort ribs'), tone]),
  row('GT-20', 'orchard-tripod-ladder', 'Wooden Orchard Tripod Ladder', 'prop', '#8e623d', '#a9553b',
    'orchard farm harvest ladder wood tripod',
    'Three-legged flared ash orchard ladder with flat rungs, pivoting rear tripod pole, and hanging fruit bucket.',
    [cw('mediterranean-terracotta'), tg('stepGrooves', 'Rung cleats', 'Add anti-slip cleats and tie-rods'), tone]),
];
