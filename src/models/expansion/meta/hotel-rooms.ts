import { BS, CR, GH, makeHotelMeta, type CompactHotelRow } from '../hotel-meta-helpers.ts';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

export const packTaxonomy: PackTaxonomyHint = {
  themeId: 'hotel',
  themeLabel: 'Hotel & Hospitality',
  collectionId: 'hotel-rooms',
  collectionLabel: 'Guest Rooms & Suites',
  tags: ['hotel', 'hospitality', 'suite', 'residential'],
};

const rows: readonly CompactHotelRow[] = [
  ['upholstered-king-bed', 'Upholstered Wingback King Bed', '', '', 'home furniture king-bed bedroom interior', 'Walnut wingback king bed with tufted linen headboard, brass inlay, drawer, and pillows.', GH, [['tuftedHeadboard', 'Channel-tufted headboard']]],
  ['modern-canopy-bed', 'Modern Four-Poster Canopy Bed', '#392519', '#a88a50', 'home furniture canopy-bed curtain bedroom interior', 'Walnut and brass four-poster canopy bed with valance rails and sliding linen drapes.', GH, [['canopyValance', 'Top canopy trim']]],
  ['panel-twin-bed', 'Paneled Wood Twin Bed', '', '', 'home furniture twin-bed single-bed bedroom interior', 'Wood and brass paneled twin bed with fluted stiles, trundle drawer, and linen.', CR, [['spindleInlay', 'Brass spindle inlay']]],
  ['fluted-nightstand-lamp', 'Fluted Bedside Nightstand', '', '', 'home furniture nightstand bedside bedroom interior', 'Fluted walnut bedside table with travertine top, book cubby, drawer, and brass lamp.', GH, [['flutedSides', 'Fluted cabinet ribs']], undefined, 1],
  ['folding-luggage-rack', 'Folding Wood Luggage Rack', '', '', 'home travel furniture bedroom interior', 'X-frame walnut and brass folding suitcase stand with wall guard and leather straps.', GH, [['wallGuard', 'Rear wall guard']]],
  ['compact-minibar-fridge', 'Glass-Door Minibar Cooler', '', '', 'home office appliance cooler beverage interior fridge', 'Slate and walnut glass-door beverage cooler with glowing shelves, brass trim, and bottles.', BS, [['interiorLight', 'Warm shelf glow']]],
  ['modern-writing-desk', 'Architectural Writing Desk', '', '', 'home office study furniture table interior modern', 'Walnut and travertine desk on brass legs with leather blotter, drawer, and lamp.', GH, [['deskBlotter', 'Leather desk blotter']]],
  ['dresser-media-tv-console', 'Credenza & Flatscreen TV Console', '', '', 'home living-room office furniture media interior', 'Fluted walnut credenza with brass pulls, storage drawer, and swiveling flatscreen television.', GH, [['flutedDoors', 'Fluted drawer faces']]],
  ['electronic-keypad-safe', 'Electronic Keypad Room Safe', '', '', 'home office security electronic interior', 'Matte-slate steel security safe with brass keypad, LED strip, swinging door, and shelf.', BS, [['statusLed', 'Illuminated keypad bar']], undefined, 1],
  ['open-wardrobe-closet', 'Boutique Wardrobe Armoire', '', '', 'home furniture cabinet bedroom interior closet', 'Walnut and brass wardrobe armoire with cornice, lower drawers, twin doors, and garments.', GH, [['louveredPanels', 'Louvered door slats']]],
  ['modern-sleeper-sofa', 'Tailored Lounge Sleeper Sofa', '', '', 'home living-room lounge office furniture fabric interior modern', 'Channel-arm lounge sleeper sofa on brass feet with pull-out deck and throw pillows.', BS, [['channelArms', 'Vertical arm channels']]],
  ['tufted-foot-bench', 'Tufted Leather End-of-Bed Bench', '', '', 'home entryway furniture ottoman storage bedroom interior', 'Tufted leather and brass bed bench with walnut stretcher, lift-top seat, and blanket.', GH, [['lowerRack', 'Lower slatted shelf']]],
  ['boucle-chair-and-ottoman', 'Swivel Lounge Chair & Ottoman', '', '', 'home living-room lounge office furniture interior upholstered', 'Curved armchair on brass swivel pedestal with matching ottoman, rug, and pillow.', CR, [['brassPiping', 'Brass base collar']]],
  ['arched-floor-mirror', 'Arched Brass Cheval Floor Mirror', '', '', 'home dressing furniture cheval glass arched bedroom interior', 'Arched brass cheval mirror on weighted side posts with tilt pivot and marble tray.', BS, [['crownFinials', 'Brass post finials']]],
  ['draped-french-window', 'Draped French Balcony Window', '', '', 'home architecture curtain interior', 'Walnut balcony window with marble sill, glazed French casements, brass rod, and drapes.', GH, [['muntinBars', 'French muntin grid']]],
  ['folding-ironing-board', 'Folding Steam Ironing Station', '', '', 'home laundry housekeeping utility ironing-board interior', 'Padded linen ironing board on steel-and-brass scissor legs with cordless steam iron.', BS, [['cordGuide', 'Swivel cord mast']]],
  ['countertop-coffee-kettle-tray', 'Espresso & Kettle Amenity Tray', '', '', 'home kitchen office cafe tray interior', 'Walnut tray with espresso brewer, brass gooseneck kettle, and ceramic mugs.', BS, [['podCaddy', 'Capsule & sugar caddy']], undefined, 1],
  ['brass-arc-floor-lamp', 'Sculptural Brass Arc Floor Lamp', '', '', 'home living-room lounge office lighting floor-lamp interior', 'Arc floor lamp with travertine plinth, curved brass stem, and tilting dome shade.', CR, [['brassDiffuser', 'Inner shade trim ring']]],
  ['paneled-entry-door-unit', 'Paneled Suite Entry Door Unit', '', '', 'home architecture corridor office entryway interior', 'Walnut and brass entry doorframe with marble threshold, swing door, and hanging tag.', GH, [['transomPanel', 'Crown casing molding']]],
  ['rattan-bistro-table-set', 'Balcony Bistro Table & Chairs', '', '', 'home patio furniture exterior rattan', 'Balcony dining set with marble-and-brass cafe table, twin cane chairs, and coffee set.', CR, [['caneWeave', 'Woven cane backrests']]],
];

export const hotelRoomsMeta: readonly ExpansionMetaItem[] = makeHotelMeta('hotel-rooms', 'HR', ['suite', 'residential'], rows);
