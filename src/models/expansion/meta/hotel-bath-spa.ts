import { BS, CR, GH, makeHotelMeta, type CompactHotelRow } from '../hotel-meta-helpers.ts';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

export const packTaxonomy: PackTaxonomyHint = {
  themeId: 'hotel',
  themeLabel: 'Hotel & Hospitality',
  collectionId: 'hotel-bath-spa',
  collectionLabel: 'Bath, Spa & Poolside',
  tags: ['hotel', 'hospitality'],
};

const rows: readonly CompactHotelRow[] = [
  ['freestanding-soaking-tub', 'Freestanding Sculpted Soaking Tub', '#dcd1bd', '#a68952', 'home residential limestone water interior bathroom', 'Limestone oval soaking tub on brass plinth and stone hearth with filler and teak caddy.', CR, [['bathWater', 'Calm bath water'], ['handheldWand', 'Handheld shower wand']]],
  ['double-marble-vanity', 'Double Marble Bath Vanity', '', '', 'home residential sink furniture bathroom', 'Fluted walnut vanity with travertine top, twin basins, brass faucets, and backlit mirrors.', GH, [['backlitMirrors', 'Backlit arched mirrors']]],
  ['walk-in-rain-shower', 'Walk-In Glass Rain Shower', '', '', 'home residential fixture interior bathroom', 'Corner marble walk-in rain shower with brass drain, glass door, rain rose, and bench.', BS, [['showerBench', 'Built-in marble bench']]],
  ['modern-bidet-toilet', 'Modern Ceramic Bidet Toilet', '#dcd1bd', '#a68952', 'home residential fixture interior bathroom', 'Ceramic bidet toilet with concealed column, brass flush plate, lid, and tissue stand.', CR, [['bidetPanel', 'Side bidet console']]],
  ['heated-towel-warmer', 'Freestanding Brass Towel Warmer', '#c2b49b', '#a88a50', 'home residential warmer rack interior bathroom', 'Travertine-and-brass plinth holding a heated brass towel ladder with draped bath towels.', GH, [['extraRails', 'Upper warming rails']]],
  ['teak-towel-valet-cabinet', 'Poolside Teak Towel Valet', '', '', 'outdoor furniture brass resort pool cabinet', 'Slatted teak poolside towel station with rolled pool towels and lower laundry chute.', CR, [['slattedSides', 'Slatted teak cheeks']]],
  ['teak-sun-lounger', 'Teak Poolside Sun Lounger', '', '', 'outdoor patio home chair furniture resort pool', 'Slatted teak chaise on rolling wheels with cushion, reclining backrest, and drink tray.', CR, [['armrests', 'Sculpted teak armrests']]],
  ['cedar-pergola-daybed', 'Resort Pergola Cabana Daybed', '', '', 'outdoor patio pergola furniture resort pool', 'Four-post cedar cabana with tilting pergola louvers, sheer linen curtain, and mattress.', CR, [['sheerDrapes', 'Corner sheer curtains']]],
  ['cantilever-patio-umbrella', 'Cantilever Resort Patio Umbrella', '#4c757c', '#a68952', 'pool outdoor garden fabric resort', 'Stone base with swiveling brass cantilever mast, tilting octagonal canopy, and wind vent.', CR, [['windVent', 'Double-tier wind vent']]],
  ['cedar-outdoor-hot-tub', 'Cedar-Clad Spa Hot Tub', '', '', 'pool outdoor home residential water resort spa wellness', 'Octagonal slatted cedar hot tub with brass bands, teak entry steps, and swirling water.', CR, [['spaWater', 'Heated spa water']]],
  ['spa-massage-table', 'Upholstered Spa Massage Table', '', '', 'clinic salon furniture interior resort spa wellness', 'Walnut treatment table with linen shelf, leather cushion, lifting backrest, and face cradle.', GH, [['lowerShelf', 'Lower linen shelf']]],
  ['cedar-sauna-cabin', 'Nordic Cedar Sauna Cabin', '', '', 'home residential gym interior resort spa wellness', 'Cedar sauna booth with glass window, glazed door, two-tier benches, and stone stove.', CR, [['warmGlow', 'Under-bench ambient glow']]],
  ['spa-aroma-trolley', 'Rolling Spa Treatment Trolley', '', '', 'salon clinic furniture resort spa wellness', 'Three-tier brass and walnut cart on swivel casters with drawer, rails, and diffuser.', GH, [['guardRails', 'Brass gallery rails']]],
  ['pool-lifeguard-chair', 'Elevated Pool Lifeguard Chair', '#e5dfd3', '#a68952', 'outdoor beach brass resort pool', 'Elevated poolside stand with teak ladder treads, slatted seat, tilting canopy, and buoy.', CR, [['footrest', 'Teak footrest bar']]],
  ['poolside-rinse-shower', 'Teak & Brass Poolside Shower', '', '', 'outdoor patio garden fixture resort pool', 'Slatted teak deck with arched brass outdoor shower column, rain rose, and foot tap.', CR, [['footWash', 'Lower foot-wash tap']]],
  ['dumbbell-rack-weight-bench', 'Gym Weight Bench & Dumbbell Rack', '', '', 'gym home residential weights wellness', 'Rubber gym mat with adjustable leather-and-steel bench and rack of hexagonal dumbbells.', BS, [['legRoller', 'Padded ankle rollers']]],
];

export const hotelBathSpaMeta: readonly ExpansionMetaItem[] = makeHotelMeta('hotel-bath-spa', 'HB', [], rows);
