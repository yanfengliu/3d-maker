import {
  HOTEL_TONE_PARAM,
  hotelCw,
  hotelParams,
  hotelTog,
  makeHotelMeta,
} from '../hotel-meta-helpers.ts';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

export const packTaxonomy: PackTaxonomyHint = {
  themeId: 'hotel',
  themeLabel: 'Hotel & Hospitality',
  collectionId: 'hotel-bath-spa',
  collectionLabel: 'Bath, Spa & Poolside',
  tags: ['hotel', 'hospitality', 'bathroom', 'spa', 'pool', 'wellness', 'resort'],
};

export const hotelBathSpaMeta: readonly ExpansionMetaItem[] = makeHotelMeta(
  'hotel-bath-spa',
  ['bathroom', 'spa', 'wellness', 'resort'],
  [
    {
      id: 'freestanding-soaking-tub',
      code: 'HB-01',
      name: 'Freestanding Sculpted Soaking Tub',
      primary: '#dcd1bd',
      accent: '#a68952',
      description:
        'Flared matte limestone oval soaking tub on a recessed satin-brass plinth and honed stone hearth with calm aqua water, swiveling floor-mount brass gooseneck filler, handheld wand, and detachable slatted teak bath caddy.',
      tags: ['home', 'residential', 'bathtub', 'tub', 'limestone', 'brass', 'teak', 'water', 'interior'],
      params: [
        hotelCw('coastal-resort'),
        hotelTog('bathWater', 'Calm bath water', true, 'Fill the hollow stone soaking basin with calm translucent aqua water'),
        hotelTog('handheldWand', 'Handheld shower wand', true, 'Include the cradled brass handheld shower wand and looped flex hose'),
        HOTEL_TONE_PARAM,
      ],
    },
    {
      id: 'double-marble-vanity',
      code: 'HB-02',
      name: 'Double Marble Bath Vanity',
      primary: '#4e3525',
      accent: '#a88a50',
      description:
        'Wide fluted walnut bath vanity console topped with honed travertine, twin porcelain vessel basins, curved brass gooseneck faucets, backlit arched dual mirrors, sliding drawers, and detachable countertop soap amenities.',
      tags: ['home', 'residential', 'vanity', 'sink', 'mirror', 'marble', 'walnut', 'brass', 'furniture'],
      params: hotelParams('grand-heritage', 'backlitMirrors', 'Backlit arched mirrors', 'Illuminate the twin arched vanity mirrors with warm halo backlights'),
    },
    {
      id: 'walk-in-rain-shower',
      code: 'HB-03',
      name: 'Walk-In Glass Rain Shower',
      primary: '#3c454e',
      accent: '#ab966e',
      description:
        'Architectural corner marble walk-in rain shower with linear brass floor drain, clear framed glass enclosure, outward-swinging glass door, overhead rain rose, built-in corner stone bench, and detachable caddy.',
      tags: ['home', 'residential', 'shower', 'glass', 'marble', 'brass', 'fixture', 'interior'],
      params: hotelParams('boutique-slate', 'showerBench', 'Built-in marble bench', 'Include an integrated cantilevered stone seating ledge inside the corner shower'),
    },
    {
      id: 'modern-bidet-toilet',
      code: 'HB-04',
      name: 'Modern Ceramic Bidet Toilet',
      primary: '#dcd1bd',
      accent: '#a68952',
      description:
        'Monolithic matte ceramic bidet toilet paired with a concealed-tank architectural rear column, brass dual-flush actuator plate, hinged soft-close lid, and detachable side tissue roll stand.',
      tags: ['home', 'residential', 'toilet', 'bidet', 'ceramic', 'brass', 'fixture', 'interior'],
      params: hotelParams('coastal-resort', 'bidetPanel', 'Side bidet console', 'Add a slim brass-and-ceramic bidet control panel beside the sculpted rim'),
    },
    {
      id: 'heated-towel-warmer',
      code: 'HB-05',
      name: 'Freestanding Brass Towel Warmer',
      primary: '#c2b49b',
      accent: '#a88a50',
      description:
        'Weighted travertine-and-brass floor plinth supporting a heated satin-brass vertical towel warming ladder with a swiveling upper drying arm and detachable draped cream bath towels.',
      tags: ['home', 'residential', 'towel', 'warmer', 'rack', 'brass', 'marble', 'interior'],
      params: hotelParams('grand-heritage', 'extraRails', 'Upper warming rails', 'Add an extra pair of heated satin-brass cross rails along the upper frame'),
    },
    {
      id: 'teak-towel-valet-cabinet',
      code: 'HB-06',
      name: 'Poolside Teak Towel Valet',
      primary: '#8f6742',
      accent: '#a68952',
      description:
        'Slatted warm teakwood poolside towel station featuring upper open cubbies stacked with neatly rolled aqua and ivory pool towels and a hinged lower drop-in laundry return chute.',
      tags: ['pool', 'outdoor', 'cabinet', 'towel', 'teak', 'wood', 'brass', 'furniture'],
      params: hotelParams('coastal-resort', 'slattedSides', 'Slatted teak cheeks', 'Add horizontal resort-style teak louver slats along both cabinet sides'),
    },
    {
      id: 'teak-sun-lounger',
      code: 'HB-07',
      name: 'Teak Poolside Sun Lounger',
      primary: '#8f6742',
      accent: '#a68952',
      description:
        'Slatted teak outdoor chaise lounge on rolling rear teak-and-brass wheels with a plush oatmeal cushion, reclining slatted backrest, sliding side drink tray, and detachable headrest bolster.',
      tags: ['pool', 'outdoor', 'patio', 'home', 'lounger', 'chair', 'teak', 'furniture'],
      params: hotelParams('coastal-resort', 'armrests', 'Sculpted teak armrests', 'Add curved slatted teak armrests flanking the sun lounger seat'),
    },
    {
      id: 'cedar-pergola-daybed',
      code: 'HB-08',
      name: 'Resort Pergola Cabana Daybed',
      primary: '#8f6742',
      accent: '#a68952',
      description:
        'Four-post architectural cedar-and-teak poolside cabana pavilion with tilting overhead pergola shade louvers, sliding sheer linen side curtain, wide outdoor mattress, and detachable throw pillows.',
      tags: ['pool', 'outdoor', 'patio', 'cabana', 'pergola', 'daybed', 'cedar', 'furniture'],
      params: hotelParams('coastal-resort', 'sheerDrapes', 'Corner sheer curtains', 'Hang gathered linen corner drapes along the cabana posts'),
    },
    {
      id: 'cantilever-patio-umbrella',
      code: 'HB-09',
      name: 'Cantilever Resort Patio Umbrella',
      primary: '#4c757c',
      accent: '#a68952',
      description:
        'Weighted octagonal stone ballast base supporting a swiveling arched satin-brass cantilever mast and tilting wide octagonal matte canvas canopy with wind-relief vent cap and detachable base weights.',
      tags: ['pool', 'outdoor', 'patio', 'garden', 'umbrella', 'canopy', 'brass', 'fabric'],
      params: hotelParams('coastal-resort', 'windVent', 'Double-tier wind vent', 'Crown the octagonal resort canopy with an elevated wind-relief vent cap'),
    },
    {
      id: 'cedar-outdoor-hot-tub',
      code: 'HB-10',
      name: 'Cedar-Clad Spa Hot Tub',
      primary: '#8f6742',
      accent: '#a68952',
      description:
        'Octagonal slatted cedarwood outdoor hydro-spa tub with satin-brass barrel bands, integrated two-tier teak entry steps, molded inner bench ring, swirling aqua jet water, and detachable drink tray.',
      tags: ['pool', 'outdoor', 'home', 'residential', 'hottub', 'jacuzzi', 'cedar', 'water'],
      params: hotelParams('coastal-resort', 'spaWater', 'Heated spa water', 'Fill the contoured cedar hot tub interior with shimmering aqua water'),
    },
    {
      id: 'spa-massage-table',
      code: 'HB-11',
      name: 'Upholstered Spa Massage Table',
      primary: '#4e3525',
      accent: '#a88a50',
      description:
        'Architectural walnut H-frame wellness treatment table with slatted lower linen shelf, plush rounded leather-and-linen cushion deck, lifting backrest, tilting face cradle, and detachable towel stack.',
      tags: ['clinic', 'salon', 'massage', 'table', 'walnut', 'leather', 'furniture', 'interior'],
      params: hotelParams('grand-heritage', 'lowerShelf', 'Lower linen shelf', 'Include a slatted walnut lower towel and stone storage shelf between the legs'),
    },
    {
      id: 'cedar-sauna-cabin',
      code: 'HB-12',
      name: 'Nordic Cedar Sauna Cabin',
      primary: '#8f6742',
      accent: '#a68952',
      description:
        'Compact architectural Nordic cedarwood dry-sauna booth with framed clear glass front window, outward-swinging glazed cedar door, two-tier slatted benches, basalt stone stove, and detachable bucket and ladle.',
      tags: ['home', 'residential', 'gym', 'sauna', 'cabin', 'cedar', 'glass', 'interior'],
      params: hotelParams('coastal-resort', 'warmGlow', 'Under-bench ambient glow', 'Illuminate the cedar benches and basalt stove embers with warm amber light'),
    },
    {
      id: 'spa-aroma-trolley',
      code: 'HB-13',
      name: 'Rolling Spa Treatment Trolley',
      primary: '#4e3525',
      accent: '#a88a50',
      description:
        'Three-tier brushed-brass and walnut salon treatment cart on four rolling swivel casters with curved push handles, sliding utility drawer, gallery rails, and detachable diffuser and essential oil bottles.',
      tags: ['salon', 'clinic', 'trolley', 'cart', 'walnut', 'brass', 'wheeled', 'furniture'],
      params: hotelParams('grand-heritage', 'guardRails', 'Brass gallery rails', 'Add slim satin-brass perimeter guard rails around the upper and middle shelves'),
    },
    {
      id: 'pool-lifeguard-chair',
      code: 'HB-14',
      name: 'Elevated Pool Lifeguard Chair',
      primary: '#e5dfd3',
      accent: '#a68952',
      description:
        'Elevated poolside architectural observation stand with angled teak ladder treads, slatted contoured seat with wide armrests, tilting fabric sun canopy, and detachable side-mounted rescue buoy.',
      tags: ['pool', 'outdoor', 'beach', 'lifeguard', 'chair', 'stand', 'teak', 'brass'],
      params: hotelParams('coastal-resort', 'footrest', 'Teak footrest bar', 'Add an extended slatted teak footrest platform below the elevated chair seat'),
    },
    {
      id: 'poolside-rinse-shower',
      code: 'HB-15',
      name: 'Teak & Brass Poolside Shower',
      primary: '#8f6742',
      accent: '#a68952',
      description:
        'Slatted square teakwood duckboard floor deck paired with a tall arched brushed-brass outdoor rinse shower column, tilting rain rose, rotating mixing valve, foot-wash tap, and detachable soap tray.',
      tags: ['pool', 'outdoor', 'patio', 'garden', 'shower', 'teak', 'brass', 'fixture'],
      params: hotelParams('coastal-resort', 'footWash', 'Lower foot-wash tap', 'Include a brushed-brass ankle-height sand-rinse spigot near the base of the column'),
    },
    {
      id: 'dumbbell-rack-weight-bench',
      code: 'HB-16',
      name: 'Gym Weight Bench & Dumbbell Rack',
      primary: '#3c454e',
      accent: '#ab966e',
      description:
        'Matte-rubber gym floor mat uniting an adjustable leather-and-steel incline workout bench and a compact two-tier steel rack stocked with a detachable set of hexagonal brass-grip dumbbells.',
      tags: ['gym', 'fitness', 'home', 'residential', 'bench', 'dumbbell', 'weights', 'steel'],
      params: hotelParams('boutique-slate', 'legRoller', 'Padded ankle rollers', 'Add twin upholstered ankle lock rollers at the front end of the weight bench'),
    },
  ],
);
