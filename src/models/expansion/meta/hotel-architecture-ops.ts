import { BS, CR, GH, makeHotelMeta, type CompactHotelRow } from '../hotel-meta-helpers.ts';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

export const packTaxonomy: PackTaxonomyHint = {
  themeId: 'hotel',
  themeLabel: 'Hotel & Hospitality',
  collectionId: 'hotel-architecture-ops',
  collectionLabel: 'Architecture, Fleet & Ops',
  tags: ['hotel', 'hospitality'],
};

const rows: readonly CompactHotelRow[] = [
  ['grand-boutique-hotel', 'Grand Boutique Hotel', '#dcd0bc', '#26534a', 'townhouse historic limestone civic urban', 'Four-story limestone corner building with Juliet balconies, mansard roof, brass doors, and lanterns.', GH, [['balconies', 'Juliet balconies']], 'building'],
  ['retro-roadside-motel', 'Mid-Century Motor Lodge', '#ddd3bf', '#3e787e', 'lodge commercial motel retro', 'Two-story mid-century modern lodge with walkway, steel stairs, stone tower, doors, and beacon.', CR, [['roofFin', 'Retro roof fin']], 'building'],
  ['overwater-resort-bungalow', 'Coastal Stilted Resort Villa', '#9e7248', '#4a767d', 'coastal tropical resort bungalow', 'Timber tropical villa on stilts over lagoon slab with veranda, glass doors, fan, and lanterns.', CR, [['verandaLoungers', 'Porch sun loungers']], 'building'],
  ['cantilevered-arrival-canopy', 'Porte-Cochère Arrival Canopy', '#d4cab6', '#ab966e', 'portico civic entryway', 'Drive-through portico with travertine columns, cobblestone apron, bronze canopy, barrier, and bollards.', BS, [['cofferedSoffit', 'Coffered downlights']], 'building'],
  ['canopy-electric-golf-cart', 'Resort Electric Shuttle Cart', '#e4ded0', '#a68952', 'electric campus golf-cart operations resort', 'Six-seat electric shuttle buggy with benches, brass handles, rolling wheels, rack, and canopy.', CR, [['rearRack', 'Rear luggage rack']], 'vehicle'],
  ['executive-shuttle-minibus', 'Executive Shuttle Van', '', '', 'transit airport commercial operations minibus bus', 'Slate executive passenger shuttle van with tinted windows, rolling wheels, sliding door, and rack.', BS, [['privacyGlass', 'Panoramic side glazing']], 'vehicle'],
  ['hotel-linen-trolley', 'Housekeeping Service Cart', '', '', 'service laundry operations', 'Walnut-and-brass three-shelf housekeeping cart on casters with folded linen, caddy lid, and bags.', GH, [['amenityBottles', 'Amenity bottles']]],
  ['rolling-laundry-hamper', 'Canvas Rolling Linen Hamper', '#ddd4c2', '#a68952', 'housekeeping canvas operations', 'Brass and canvas laundry truck on swivel casters with wood deck, flap, and towel mound.', CR, [['brassRim', 'Reinforced brass rim']]],
  ['commercial-front-load-washer', 'Commercial Front-Load Washer', '', '', 'appliance industrial back-of-house operations', 'Steel and slate commercial washer with glazed porthole door, spinning drum, and detergent caddy.', BS, [['digitalPanel', 'Commercial dial fascia']]],
  ['folding-rollaway-bed', 'Folding Rollaway Cot Bed', '', '', 'furniture housekeeping guestroom linen operations', 'Mobile rollaway guest bed on rolling casters with mattress, walnut headboard, and hinged frame.', GH, [['headboard', 'Walnut headboard']]],
  ['brass-reception-call-bell', 'Brass Reception Service Bell', '', '', 'concierge office operations', 'Walnut and turned brass reception desk call bell with strike plunger and coaster tray.', GH, [['engravedBand', 'Fluted waist collar']], 'ultra', 1],
  ['silver-room-service-cloche', 'Silver Domed Service Cloche', '#9fa8af', '#ab966e', 'restaurant silver platter operations', 'Brushed-silver room-service charger platter with brass rim, lifting dome cover, and garnish plate.', BS, [['brassBeading', 'Gilded platter rim']], 'ultra', 1],
  ['hotel-keycard-encoder', 'Desktop Keycard Encoder', '', '', 'rfid office electronics modern operations', 'Reception desk RFID keycard encoder on pad with tap dome, ejecting keycard, and card stack.', BS, [['tapDome', 'RFID tap dome']], 'ultra', 1],
  ['bellhop-pillbox-cap', 'Braided Pillbox Service Cap', '#722c36', '#a88a50', 'uniform porter operations bellhop', 'Burgundy velvet pillbox cap on walnut block with gold braid, brass chinstrap, and crest pin.', GH, [['crownPiping', 'Gold soutache piping']], 'attachment', 1],
  ['resort-woven-sun-hat', 'Wide-Brim Resort Sun Hat', '#d6c198', '#4a767d', 'straw beach coastal vacation fabric resort', 'Woven-straw resort sun hat with wide brim, rounded crown, trailing ribbons, and bow.', CR, [['wovenRidges', 'Braided straw ridges']], 'attachment', 1],
];

export const hotelArchitectureOpsMeta: readonly ExpansionMetaItem[] = makeHotelMeta('hotel-architecture-ops', 'HO', [], rows);
