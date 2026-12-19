import type { ModelParamSpec } from '../../../capabilities/schema';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

const COLORWAY_OPTIONS = [
  { value: 'navy-copper', label: 'Navy & Saddle Leather' },
  { value: 'burgundy-sand', label: 'Burgundy & Sand' },
  { value: 'olive-ochre', label: 'Olive & Ochre' },
  { value: 'slate-terracotta', label: 'Slate & Terracotta' },
  { value: 'charcoal-cognac', label: 'Charcoal & Cognac' },
  { value: 'field-orange', label: 'Drab & Signal Orange' },
  { value: 'saddle-brass', label: 'Saddle Leather & Brass' },
  { value: 'cream-rose', label: 'Ivory & Terracotta Rose' },
  { value: 'sky-yellow', label: 'Sky Blue & Taxi Yellow' },
] as const;

const colorway = (defaultId: string): ModelParamSpec => ({
  name: 'colorway', label: 'Colorway', type: 'choice', options: [...COLORWAY_OPTIONS], default: defaultId,
  describe: 'Curated matte airport luggage colorway preset',
});

const toggle = (name: string, label: string, def: boolean, describe: string): ModelParamSpec => ({
  name, label, type: 'toggle', default: def, describe,
});

const tone: ModelParamSpec = {
  name: 'tone', label: 'Surface tone', type: 'range', min: 0, max: 1, step: 0.05, default: 0.35,
  describe: 'Subtle per-panel matte vertex-color tonal variation',
};

export const packTaxonomy: PackTaxonomyHint = {
  themeId: 'airport', themeLabel: 'Airport & Travel',
  collectionId: 'airport-luggage', collectionLabel: 'Luggage & Bags',
};

type TglTuple = readonly [string, string, boolean, string];
type Row = readonly [string, number, string, string, string, string, string, readonly (TglTuple | ModelParamSpec)[], string?];

const ROWS: readonly Row[] = [
  ["softside-rolling-suitcase",1,"#26384e","#8f5332","suitcase rollaboard carry-on softside wheeled baggage","upright ballistic-nylon 2-wheel airport rollaboard suitcase with stepped zip pockets, flush corner wraps, telescoping handle, and detachable luggage tag.","navy-copper",[["cinchStrap","Security cinch strap",false,"Add a horizontal buckled security luggage strap around the case"]]],
  ["checked-trunk-suitcase",2,"#732c37","#bba072","suitcase trunk checked-bag hardshell spinner baggage","deep-bodied international hardshell trunk on 4 dual spinner casters with aluminum center frame, 8 riveted corner guards, twin cinch straps, and TSA latches.","burgundy-sand",[["cinchStraps","Cinch straps",true,"Show twin wrap-around quick-release security straps"],["cornerGuards","Corner guards",true,"Show 8 riveted protective corner scuff bumpers"]]],
  ["wheeled-travel-duffel",3,"#415644","#b48740","duffel rolling-duffel bag cargo-bag baggage","horizontal rolling soft-cargo airport duffel on a molded skid chassis with inline skate wheels, U-zip top lid, wrap-around webbing handles, and detachable shoulder strap.","olive-ochre",[["endPockets","End pockets",true,"Include zipped shoe and laundry pockets on both ends"],["compressionStraps","End haul & badge",true,"Show molded end haul handle and woven front badge"]]],
  ["travel-backpack",4,"#475f76","#b05a39","backpack personal-item carry-on rucksack travel-pack","structured personal-item cabin travel backpack with flat rubberized boot, stepped front pockets, side water-bottle sleeve, ergonomic air-mesh back, and S-curved harness.","slate-terracotta",[["compressionStraps","Compression straps",true,"Show side buckle compression straps"],["waterBottle","Travel water bottle",true,"Place an alloy travel bottle inside the left mesh sleeve"]]],
  ["pilot-flight-case",5,"#343940","#8f5434","pilot flight-case crew-bag briefcase catalog-case","structured flight-crew catalog and chart case on front feet and rear inline rollers with fold-over lid, twin brass combination clasps, chart pouch, and rear trolley handle.","charcoal-cognac",[["frontPouch","Front chart pouch",true,"Include the exterior snap-tab flight chart document pouch"],["cornerCaps","Lower corner caps",true,"Show cognac lower scuff corner wraps"]]],
  ["hard-equipment-case",6,"#4a5442","#c96529","equipment-case pelican transit-case camera-case waterproof","rugged waterproof Pelican-style camera and instrument transit case with deep vertical stiffening ribs, perimeter gasket seal, pressure valve, folding grip, and safety-orange latches.","field-orange",[{"name":"ribDensity","label":"Rib pattern","type":"choice","options":[{"value":"standard","label":"Standard twin ribs"},{"value":"heavy","label":"Heavy 6-rib armor"}],"default":"standard","describe":"Structural vertical stiffening rib density across front and back shells"},["cornerBumpers","Corner bumpers",true,"Show heavy dark perimeter corner bumper wraps"]]],
  ["airline-pet-carrier",7,"#475f76","#b05a39","pet-carrier kennel crate live-animal travel","IATA-style hard two-piece molded airline pet kennel with bolted waist flange, side ventilation louvers, top carry handle, hinged steel-wire front door, and live-animal tag.","slate-terracotta",[["foodBowl","Clip-on water dish",true,"Attach a clip-on travel water dish inside the grille door"]]],
  ["folding-garment-bag",8,"#26384e","#8f5332","garment-bag suit-bag business-travel carry-on","tri-fold suit and dress garment carrier with saddle-leather edge piping, gusseted front pockets, swiveling steel closet hanger hook, and detachable shoulder strap.","navy-copper",[["shoulderStrap","Draped shoulder strap",true,"Show the draped cross-front shoulder strap"]]],
  ["vintage-leather-valise",9,"#6e3f27","#c0974c","suitcase vintage leather valise heritage","heritage belted saddle-leather Pullman suitcase with 8 brass corner guards, twin wrap-around buckle belts, dual brass clasp locks, and pivoting stitched handle.","saddle-brass",[["leatherBelts","Harness belts",true,"Wrap twin buckled heritage leather belts around the valise"]]],
  ["hardshell-hatbox-case",10,"#c6bfb2","#a65a52","hatbox vanity-case round-suitcase carry-on","cylindrical vintage-modern vanity hatbox travel case standing on cradle feet with contrast trim rings, brass clasp lock, hinged circular lid, and detachable shoulder strap.","cream-rose",[["shoulderStrap","Shoulder strap",true,"Show the arched carry strap across the top rim"]]],
  ["golf-travel-cover-bag",11,"#415644","#b48740","golf-bag oversized-baggage sports-luggage wheeled","tall padded wheeled airport golf travel cover with molded wheel base, twin stair skid rails, shoe pocket, dual compression straps, and hinged padded club hood.","olive-ochre",[["cinchStraps","Compression straps",true,"Show twin horizontal security cinch straps"]]],
  ["ski-snowboard-bag",12,"#475f76","#b05a39","ski-bag snowboard-bag oversized-baggage winter-sports wheeled","1.6-metre horizontal padded rolling ski and snowboard travel bag on inline wheels and skid rails with armored end bumpers, three cinch straps, and central gear hatch.","slate-terracotta",[["cinchStraps","Triple cinch straps",true,"Show three wrap-around buckled compression straps"]],"Ski & Snowboard Bag"],
  ["kids-ride-on-suitcase",13,"#3b6d94","#d49a2a","kids ride-on family-travel carry-on suitcase","contoured saddle-top kids ride-on hardshell airport roller on four chunky wheels with front grip horns, footrest pegs, hinged saddle hatch, and detachable tow strap.","sky-yellow",[["steeringHorns","Grip horns & pegs",true,"Show front ride-on steering horns and side footrest pegs"]],"Kids Ride-On Suitcase"],
  ["rolling-laptop-tote",14,"#26384e","#8f5332","laptop-bag rolling-tote under-seat business-travel carry-on","compact under-seat rolling business laptop tote on recessed skate wheels with hinged front accordion organizer, twin leather tote straps, and tall telescoping handle.","navy-copper",[["sidePocket","Side accessory pocket",true,"Include the left-side gusseted travel bottle pocket"]]],
];

const isToggleTuple = (m: TglTuple | ModelParamSpec): m is TglTuple => Array.isArray(m);

export const airportLuggageMeta: readonly ExpansionMetaItem[] = ROWS.map(([id, n, primary, accent, tags, desc, cw, mid, name]) => ({
  id,
  code: `AL-${String(n).padStart(2, '0')}`,
  name: name ?? id.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
  category: 'Object', browseCategory: 'prop', pack: 'airport-luggage', scaleClass: 'real-prop',
  theme: 'airport', collection: 'airport-luggage',
  tags: ['airport', 'luggage', ...tags.split(' ')],
  primary, accent,
  description: `Real-world scale ${desc}`,
  params: [colorway(cw), ...mid.map((m) => (isToggleTuple(m) ? toggle(m[0], m[1], m[2], m[3]) : m)), tone],
}));
