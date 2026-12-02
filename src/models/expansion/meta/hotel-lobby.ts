import { AD, BS, CR, GH, makeHotelMeta, type CompactHotelRow } from '../hotel-meta-helpers.ts';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

export const packTaxonomy: PackTaxonomyHint = {
  themeId: 'hotel',
  themeLabel: 'Hotel & Hospitality',
  collectionId: 'hotel-lobby',
  collectionLabel: 'Lobby, Entry & Reception',
  tags: ['hotel', 'hospitality'],
};

const rows: readonly CompactHotelRow[] = [
  ['curved-reception-desk', 'Curved Reception Desk', '', '', 'reception office civic commercial counter wood marble lobby interior', 'Curved walnut reception desk with fluted front, brass plinth, travertine riser, and drawers.', GH, [['flutedFront', 'Fluted wood front'], ['transactionRiser', 'Marble transaction riser']]],
  ['concierge-key-cabinet', 'Pigeonhole Key & Mail Cabinet', '', '', 'concierge office mailroom wood lobby interior', 'Mahogany and brass pigeonhole cabinet with cubby grid, doors, and hanging key fobs.', GH, [['crownMolding', 'Stepped crown']]],
  ['brass-bellman-cart', 'Brass Birdcage Luggage Cart', '#7a2e38', '#c59d4f', 'bellhop travel velvet wheeled lobby interior', 'Tubular brass birdcage luggage trolley with carpeted deck, casters, and garment rail.', GH, [['garmentHooks', 'Garment hanger hooks']]],
  ['brass-revolving-door', 'Brass Revolving Entry Door', '#3f4852', '#c59d4f', 'office bank commercial entryway art-deco lobby interior', 'Bronze-and-glass revolving portal with four glazed wings, drum, and entry mat.', BS, [['canopyFinials', 'Art Deco finials']]],
  ['art-deco-elevator-portal', 'Art Deco Elevator Portal', '#3f4852', '#cfab52', 'office residential commercial art-deco lobby interior', 'Stepped marble and brass elevator surround with parting doors and floor dial.', AD, [['chevronTrim', 'Chevron brass inlay']]],
  ['velvet-rope-stanchion', 'Velvet Rope Brass Stanchion', '#7a2e38', '#c59d4f', 'theater museum event barrier lobby interior', 'Three brass stanchions linked by swaying velvet ropes with center placard frame.', GH, [['centerSign', 'Center placard']]],
  ['tiered-marble-fountain', 'Tiered Marble Lobby Fountain', '#ddd6c7', '#c59d4f', 'courtyard plaza garden commercial lobby interior', 'Octagonal travertine fountain with stepped basin, rotating water rings, and brass finial.', CR, [['upperTier', 'Upper fountain tier']]],
  ['curved-velvet-sofa', 'Curved Velvet Lounge Sofa', '#26534a', '#cfab52', 'residential home office furniture lobby interior', 'Channel-tufted curved velvet sofa on brass legs with swiveling tablet arm and pillows.', AD, [['channelTufting', 'Channel-tufted back']]],
  ['travertine-coffee-table', 'Travertine Coffee Table', '#ddd6c7', '#c59d4f', 'lounge residential home office furniture lobby interior', 'Travertine marble and brass oval coffee table with coaster drawer and ceramic vase.', CR, [['lowerShelf', 'Lower brass gallery']]],
  ['valet-podium-stand', 'Rolling Valet Key Podium', '', '', 'curbside restaurant event wood wheeled exterior stand', 'Walnut-and-brass valet podium on casters with hinged lid, key board, and sign.', GH, [['umbrellaHolder', 'Side umbrella tube']]],
  ['touchscreen-check-in-kiosk', 'Touchscreen Self-Service Kiosk', '#3f4852', '#c4ab7c', 'airport office clinic commercial modern brass lobby interior', 'Self-service check-in kiosk with tilting touchscreen, printer hatch, and brochure pocket.', BS, [['cardReader', 'Tap card scanner']]],
  ['brass-umbrella-stand', 'Fluted Brass Umbrella Stand', '', '', 'entryway office restaurant home lobby interior', 'Fluted brass and walnut umbrella stand with drip-pan hatch and folded umbrellas.', GH, [['ringHandles', 'Brass ring handles']], undefined, 1],
  ['brass-directory-easel', 'Brass Display Directory Easel', '#3f4852', '#c59d4f', 'gallery conference restaurant event sign stand lobby interior', 'Brass tripod directory easel with glazed menu door, rear brace, and crest.', GH, [['brassShelf', 'Bottom ledge tray']]],
  ['fluted-palm-planter', 'Fluted Indoor Palm Planter', '#ddd6c7', '#c59d4f', 'office home commercial plant lobby interior', 'Fluted ceramic planter on brass ring holding a swaying indoor Kentia palm.', CR, [['flutedPot', 'Fluted planter ribs']]],
  ['vintage-luggage-scale', 'Vintage Brass Platform Scale', '#3f4852', '#c59d4f', 'airport travel metal lobby interior luggage', 'Cast-iron and brass platform baggage scale with counterpoise beam, dial, and weights.', GH, [['brassGuard', 'Rear luggage bumper']]],
  ['tiered-magazine-rack', 'Tiered Magazine & Guide Rack', '#4e3525', '#a88a50', 'cafe library office commercial wood lobby interior', 'Three-tier walnut and brass console with angled shelves, lower doors, and newspapers.', CR, [['brassRails', 'Brass retainer bars']]],
  ['curbside-doorman-booth', 'Curbside Porter Sentry Booth', '#26534a', '#cfab52', 'exterior civic wood glass doorman', 'Bronze-and-timber sidewalk porter sentry kiosk with glazed mullions, Dutch door, and lantern.', AD, [['steppedRoof', 'Copper pagoda cap']]],
  ['demi-lune-console-table', 'Demi-Lune Marble Console', '', '', 'corridor entryway home residential office wood lobby interior table', 'Half-round travertine and walnut hallway console with drawer, lamp, and ceramic urn.', GH, [['lowerStretcher', 'Lower stretcher shelf']]],
];

export const hotelLobbyMeta: readonly ExpansionMetaItem[] = makeHotelMeta('hotel-lobby', 'HL', [], rows);
