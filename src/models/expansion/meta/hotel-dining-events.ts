import { AD, BS, CR, GH, makeHotelMeta, type CompactHotelRow } from '../hotel-meta-helpers.ts';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

export const packTaxonomy: PackTaxonomyHint = {
  themeId: 'hotel',
  themeLabel: 'Hotel & Hospitality',
  collectionId: 'hotel-dining-events',
  collectionLabel: 'Dining, Bar & Events',
  tags: ['hotel', 'hospitality'],
};

const rows: readonly CompactHotelRow[] = [
  ['room-service-trolley', 'Drop-Leaf Service Trolley', '', '', 'catering banquet dining restaurant room-service', 'Rolling brass-and-walnut dining trolley with pleated linen cloth, silver cloche, and carafe.', GH, [['pleatedCloth', 'Pleated linen cloth']]],
  ['chafing-buffet-counter', 'Marble Buffet & Chafing Counter', '', '', 'banquet catering dining restaurant event', 'Fluted walnut and travertine buffet credenza on brass plinth with chafing dishes and glass guard.', GH, [['sneezeGuard', 'Glass sneeze guard']]],
  ['brass-carving-gueridon', 'Brass Carving & Flambé Cart', '', '', 'catering fine-dining dining restaurant', 'Rolling mahogany-and-brass dining cart on casters with rails, hinged leaf, and carving dome.', GH, [['galleryRails', 'Brass gallery rails']]],
  ['fluted-cocktail-bar-counter', 'Fluted Cocktail Bar Counter', '', '', 'lounge dining restaurant', 'Curved walnut and travertine cocktail bar with brass footrail, ice well, and backlit riser.', GH, [['bottleRiser', 'Backlit bottle riser']]],
  ['velvet-brass-bar-stool', 'Velvet & Brass Swivel Bar Stool', '', '', 'lounge cafe home chair furniture dining restaurant', 'Swivel counter bar stool on flared brass base with footrest ring and velvet seat.', AD, [['footrestRing', 'Brass footrest ring']]],
  ['dressed-banquet-table', 'Dressed Round Banquet Table', '#722c36', '#a88a50', 'wedding catering furniture dining restaurant event', 'Pleated linen draped round banquet table with velvet overlay, brass chargers, and travertine riser.', GH, [['pleatedSkirt', 'Pleated linen skirt']]],
  ['curved-bistro-dining-booth', 'Curved Bistro Dining Booth', '', '', 'cafe lounge furniture dining restaurant', 'Channel-tufted velvet banquette and travertine bistro table on hardwood-and-brass deck plinth.', AD, [['channelTufted', 'Channel-tufted back']]],
  ['executive-boardroom-table', 'Executive Conference Table', '', '', 'office meeting furniture event conference', 'Walnut and travertine boardroom table on fluted pedestals with brass AV hatches and folios.', GH, [['travertineInlay', 'Marble center inlay']]],
  ['ballroom-speaker-lectern', 'Architectural Speaker Lectern', '', '', 'conference office civic event ballroom', 'Walnut-and-brass presentation podium with slatted front, gooseneck mic, notes shelf, and carafe.', GH, [['frontLightBar', 'Accent light bar']]],
  ['restaurant-maitre-d-stand', "Host & Maître d' Podium", '', '', 'cafe reception dining restaurant', 'Fluted-walnut host stand on brass plinth with travertine top, hinged ledger, door, and menus.', GH, [['flutedSides', 'Fluted front fascia']]],
  ['architectural-wine-cabinet', 'Illuminated Wine Display Cabinet', '', '', 'bar cellar furniture dining restaurant', 'Tall walnut and brass wine showcase cabinet with angled racks, backlit wall, and glazed doors.', GH, [['amberBacklight', 'Amber interior backlight']]],
  ['tiered-pastry-tea-table', 'Afternoon Tea & Pastry Table', '#dcd1bd', '#a68952', 'cafe lounge pastry furniture porcelain dining restaurant', 'Round travertine table on brass pedestal with rotating three-tier porcelain stand and tea set.', CR, [['scallopedRim', 'Brass gallery rim']]],
  ['modular-event-stage-riser', 'Modular Event Stage Riser', '#722c36', '#a88a50', 'conference banquet stage platform event', 'Hardwood event platform with pleated velvet skirt, side stairs, tilting footlights, and brass rails.', GH, [['pleatedSkirt', 'Pleated stage skirt']]],
  ['pyramid-patio-heater', 'Pyramid Outdoor Patio Heater', '', '', 'outdoor bar cafe heater metal dining restaurant', 'Tapered bronze-and-brass terrace heater with hinged cabinet door, glass flame tube, and hood.', BS, [['flameGlow', 'Active flame column']]],
  ['rolling-av-projector-cart', 'Rolling AV Conference Cart', '', '', 'office meeting av metal event conference', 'Two-tier slate and brass AV cart on casters with amplifier, laptop tray, and optical projector.', BS, [['cableTray', 'Rear cable basket']]],
  ['champagne-bucket-stand', 'Fluted Champagne Cooler Stand', '#c2b49b', '#a88a50', 'bar banquet lounge catering silver dining restaurant event', 'Travertine marble and fluted-brass cooler pedestal with brushed-silver ice bucket, tongs, and bottle.', GH, [['flutedColumn', 'Fluted brass column']]],
];

export const hotelDiningEventsMeta: readonly ExpansionMetaItem[] = makeHotelMeta('hotel-dining-events', 'HD', [], rows);
