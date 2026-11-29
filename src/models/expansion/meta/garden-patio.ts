import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

const CW_OPTS = [
  { value: 'english-cottage', label: 'English Cottage (Cedar & Sage)' },
  { value: 'mediterranean-terracotta', label: 'Mediterranean (Terracotta & Olive)' },
  { value: 'zen-stone', label: 'Zen Stone (Granite & Bamboo)' },
  { value: 'botanical-conservatory', label: 'Botanical Conservatory (Iron & Verdigris)' },
] as const;

const cw = (d = 'english-cottage') => ({
  name: 'colorway', label: 'Colorway', type: 'choice' as const, options: [...CW_OPTS], default: d, describe: 'Outdoor garden finish preset',
});
const tog = (name: string, label: string, describe: string) => ({
  name, label, type: 'toggle' as const, default: true, describe,
});
const tone = {
  name: 'tone', label: 'Surface tone', type: 'range' as const, min: 0, max: 1, step: 0.05, default: 0.34, describe: 'Matte tonal variation',
};

export const packTaxonomy: PackTaxonomyHint = {
  themeId: 'garden',
  themeLabel: 'Garden & Botanical',
  collectionId: 'garden-patio',
  collectionLabel: 'Patio, Seating & Outdoor Living',
  tags: ['garden', 'patio', 'furniture', 'exterior'],
};

const PACK = 'garden-patio';
const BASE_TAGS = ['garden', 'patio', 'exterior'];

const item = (
  id: string,
  code: string,
  name: string,
  primary: string,
  accent: string,
  extraTags: string,
  description: string,
  defaultCw: string,
  toggles: [string, string, string][],
  realProp = false,
): ExpansionMetaItem => ({
  id,
  code,
  name,
  category: 'Object',
  browseCategory: 'prop',
  pack: PACK,
  theme: 'garden',
  collection: PACK,
  tags: [...BASE_TAGS, ...extraTags.split(' ')],
  primary,
  accent,
  description,
  ...(realProp ? { scaleClass: 'real-prop' as const } : {}),
  params: [cw(defaultCw), ...toggles.map(([n, l, d]) => tog(n, l, d)), tone],
});

export const gardenPatioMeta: readonly ExpansionMetaItem[] = [
  item('canopy-garden-swing-bench', 'GP-01', 'Canopy Garden Swing Bench', '#8c5d38', '#547359', 'furniture bench swing seating resort park wood canopy',
    'A-frame cedar and wrought-iron swing suspending a slatted 2-seat bench beneath a tilting fabric canopy with detachable cushions.',
    'english-cottage', [['canopyValance', 'Scalloped valance', 'Scalloped eave trim around canopy'], ['sideTrays', 'Side cup trays', 'Outboard cedar drink trays on A-frame']]),
  item('cedar-adirondack-chair', 'GP-02', 'Cedar Adirondack Lounge Chair', '#93623b', '#547359', 'furniture chair seating lounge resort home wood',
    'Fanned-back sloped cedar lawn chair with wide paddle armrests, pivoting fold-out cup tray, and detachable headrest pillow.',
    'english-cottage', [['footrestLedge', 'Front foot rail', 'Slatted cedar footrest rail between front legs']]),
  item('wrought-iron-bistro-table', 'GP-03', 'Cast-Iron Garden Bistro Set', '#353e3b', '#5b7d70', 'furniture table chair cafe courtyard iron metal',
    'Scrolled round wrought-iron garden cafe table with twin tucked chairs, pivoting parasol tilt hub, and detachable ceramic tea set.',
    'english-cottage', [['scrollApron', 'Scrolled apron', 'Decorative iron scroll brackets under tabletop']]),
  item('slatted-teak-garden-bench', 'GP-04', 'Lutyens Teak Garden Bench', '#966c42', '#dfd6c2', 'furniture bench seating park courtyard home wood',
    'Curved-crest English Lutyens teak bench with rolled armrests, hinged under-seat cushion box, and detachable linen seat pad.',
    'english-cottage', [['lutyensCrest', 'Scrolled crest', 'Stepped Lutyens arch crest over lattice back']]),
  item('cantilever-patio-parasol', 'GP-05', 'Cantilever Garden Sun Umbrella', '#b85c3b', '#3b4146', 'umbrella parasol shade resort cafe poolside',
    'Weighted slate-block cross base supporting an offset mast, pivoting tilt arm, rotating octagon canopy, and detachable sandbags.',
    'mediterranean-terracotta', [['ventCap', 'Vented wind cap', 'Raised breeze vent cap atop octagon canopy']]),
  item('curved-arc-hammock-stand', 'GP-06', 'Curved Larch Hammock Stand', '#94673f', '#dfd4be', 'furniture hammock lounge resort home wood fabric',
    'Sculpted laminated-larch sweeping arc stand supporting a suspended woven cotton hammock with rocking sway and detachable bolster.',
    'mediterranean-terracotta', [['spreaderBars', 'Spreader bars', 'Hardwood spreader bars at hammock ends']]),
  item('teak-poolside-chaise-lounger', 'GP-07', 'Teak Garden Chaise Lounger', '#9a6f45', '#dfd6c2', 'furniture lounger chaise poolside resort wood',
    'Rolling slatted teak sun lounger with rear hardwood wheels, hinged reclining backrest, sliding drink tray, and detachable towel.',
    'mediterranean-terracotta', [['paddedMattress', 'Tufted cushion', 'Segmented weatherproof linen sun cushion']]),
  item('terracotta-garden-chiminea', 'GP-08', 'Clay Garden Chiminea Fireplace', '#b96040', '#34383c', 'fireplace chiminea hearth courtyard terracotta clay',
    'Pot-bellied terracotta chiminea on a wrought-iron tripod with hinged spark-guard door, glowing ember hearth, and detachable rain lid.',
    'mediterranean-terracotta', [['embossedBands', 'Relief bands', 'Sculpted clay collar bands around body and flue']]),
  item('stone-garden-fire-pit', 'GP-09', 'Circular Stone Fire Bowl', '#8f8b80', '#a36442', 'firepit hearth courtyard park stone copper',
    'Stepped fieldstone surround housing a hammered copper fire bowl with glowing logs, pivoting grill grate arm, and detachable dome.',
    'zen-stone', [['copingLedge', 'Stone coping', 'Projecting flagstone coping rim around drum']]),
  item('picnic-table-umbrella-set', 'GP-10', 'Cedar Garden Picnic Table', '#91613a', '#55745a', 'furniture table picnic dining park camp wood',
    'A-frame plank cedar dining table with attached side benches, rotating center sun umbrella, and detachable wicker picnic basket.',
    'english-cottage', [['umbrellaTop', 'Vented canopy top', 'Tiered wind vent and valance on sun umbrella']]),
  item('curved-stone-garden-bench', 'GP-11', 'Carved Curved Stone Bench', '#c8c1b2', '#9c7f4d', 'furniture bench seating park courtyard stone civic',
    'Semicircular limestone bench on fluted scroll pedestals with rotating bronze sundial medallion inlay and detachable wool throw.',
    'zen-stone', [['flutedPedestals', 'Fluted legs', 'Classical scroll fluting on stone pedestals']]),
  item('wicker-egg-hanging-chair', 'GP-12', 'Woven Wicker Egg Swing Chair', '#a37b50', '#dfd6c2', 'furniture chair swing lounge resort home wicker',
    'Curved wrought-iron C-stand suspending a ribbed teardrop rattan basket chair with gentle swing motion and detachable cushions.',
    'botanical-conservatory', [['wovenRibs', 'Ribbed weave', 'Raised exterior rattan ribs on teardrop shell']]),
  item('solar-garden-path-lantern', 'GP-13', 'Copper Garden Path Lantern', '#5d7c70', '#b4744c', 'lighting lantern bollard pathway courtyard copper',
    'Staked patinated-copper bollard lantern with louvered glass head, hinged top solar cap, and detachable ground flange collar.',
    'botanical-conservatory', [['louverRings', 'Glare louvers', 'Tiered copper baffle rings around lantern head']], true),
  item('patio-string-light-pole', 'GP-14', 'Planter String-Light Post', '#8e5e39', '#343a3f', 'lighting planter festoon cafe event wood iron',
    'Weighted cedar planter holding a tall iron festoon pole with cantilevered cross-arm, swaying glass bulb pendants, and pebbles.',
    'english-cottage', [['planterTrim', 'Corner straps', 'Metal corner brackets on cedar planter box']]),
  item('folding-teak-bistro-chair', 'GP-15', 'Folding Teak Garden Chair', '#976c42', '#b08e50', 'furniture chair seating cafe balcony wood',
    'Slatted X-frame folding teak patio chair with brass hinge pins, articulated backrest, and detachable tied linen seat cushion.',
    'mediterranean-terracotta', [['brassHardware', 'Brass hinges', 'Brass pivot brackets and hinge pins on frame']], true),
  item('outdoor-serving-bar-trolley', 'GP-16', 'Teak Garden Beverage Trolley', '#956a41', '#b4744c', 'furniture trolley cart bar dining resort wood wheeled',
    'Two-tier slatted teak rolling serving cart with spoked hardwood wheels, hinged drop-leaf, bottle rack, and detachable ice bucket.',
    'botanical-conservatory', [['bottleRack', 'Bottle rack', 'Three-bay slatted bottle cradle on lower deck']]),
  item('outdoor-cushioned-daybed', 'GP-17', 'Pergola Garden Daybed', '#8f633d', '#e2dac7', 'furniture daybed lounge pergola resort poolside wood',
    'Low square timber platform daybed with corner pergola posts, hinged bolster backrest, fluttering drapes, and detachable pillows.',
    'mediterranean-terracotta', [['pergolaLouvers', 'Shade slats', 'Slatted cedar shade louvers across pergola top']]),
  item('patio-radiant-heater-lamp', 'GP-18', 'Copper Patio Flame Heater', '#3c4347', '#b8764b', 'heater lamp cafe restaurant resort copper metal',
    'Domed steel patio heater with tapering column, hinged service door, glazed flame chamber, copper reflector hood, and wheel kit.',
    'botanical-conservatory', [['tableCollar', 'Drink ledge', 'Circular bistro drink shelf around mid column']]),
  item('cast-iron-garden-side-table', 'GP-19', 'Botanical Cast-Iron Side Table', '#37423e', '#b4744c', 'furniture table side-table cafe balcony iron',
    'Tri-leg scrolled cast-iron garden drinks table with pierced motif rim, rotating lazy-susan center tray, and detachable pitcher.',
    'english-cottage', [['lowerRing', 'Lower ring', 'Scrolled filigree ring joining cabriole legs']], true),
  item('cedar-outdoor-storage-deck-box', 'GP-20', 'Slatted Cedar Cushion Deck Box', '#8e5e39', '#373c41', 'furniture storage chest box home poolside wood',
    'Weatherproof tongue-and-groove cedar cushion chest on corner feet with hinged plank lid on stay struts and detachable padlock.',
    'english-cottage', [['cornerBrackets', 'Corner straps', 'Bolted wrought-iron L-straps on box corners']]),
];
