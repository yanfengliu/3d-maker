import { hospitalityParams } from '../../kits/hospitality-params.ts';
import { makeHotelMeta, type CompactHotelRow } from '../hotel-meta-helpers.ts';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

export const packTaxonomy: PackTaxonomyHint = {
  themeId: 'hotel',
  themeLabel: 'Hotel & Hospitality',
  collectionId: 'hotel-people',
  collectionLabel: 'Hospitality Staff & Guests',
  tags: ['hotel', 'hospitality', 'character'],
};

const rows: readonly CompactHotelRow[] = [
  ['hotel-bellhop-porter', 'Bellhop & Porter Attendant', '#7a2e38', '#c59d4f', 'human staff service lobby uniform', 'Bellhop porter in burgundy tunic with brass buttons, gloves, luggage tag, and pillbox cap.'],
  ['front-desk-receptionist', 'Front Desk Receptionist', '#23364f', '#c88c48', 'human staff service office lobby', 'Front desk receptionist in navy blazer with silk scarf, gold nametag, headset, and keycard folio.'],
  ['chief-concierge', 'Chief Concierge', '#232a34', '#cfa44c', 'human staff service formal lobby', 'Chief concierge in tailcoat with crossed gold key lapels, pocket watch, and leather ledger.'],
  ['housekeeping-attendant', 'Housekeeping Attendant', '#3f5e6e', '#e6dfd1', 'human staff service cleaning', 'Housekeeping attendant in tunic and linen apron with badge, spray bottle, and pleated headband.'],
  ['grand-doorman-greeter', 'Grand Doorman Greeter', '#1d4438', '#cca24c', 'human staff service formal', 'Grand doorman greeter in emerald greatcoat with brass buttons, gloves, umbrella, and peaked cap.'],
  ['valet-parking-attendant', 'Valet Parking Attendant', '#6e2430', '#d6ae52', 'human staff service parking entryway', 'Valet attendant in burgundy waistcoat with bow tie, hip pouch, car key fob, and flat cap.'],
  ['formal-dining-waiter', 'Formal Dining Waiter', '#ece8df', '#2c323b', 'human staff service restaurant formal', 'Dining waiter in ivory tuxedo jacket with bow tie, bistro apron, towel, and serving tray.'],
  ['lounge-mixologist-bartender', 'Lounge Mixologist Bartender', '#2c313a', '#9c5a34', 'human staff service restaurant lounge', 'Lounge mixologist in dark waistcoat with bow tie, leather bar apron, shaker, and strainer.'],
  ['wellness-spa-therapist', 'Wellness Spa Therapist', '#6d8272', '#d9cdb8', 'human staff service wellness resort', 'Wellness spa therapist in sage wrap tunic with sash belt, oil bottle, and rolled towel.'],
  ['poolside-lifeguard-attendant', 'Poolside Lifeguard Attendant', '#cc3b34', '#1e3a5f', 'human staff service resort swim', 'Poolside lifeguard in coral rashguard with sunglasses, whistle, rescue float tube, and sun visor.'],
  ['executive-suit-manager', 'Executive General Manager', '#2c333d', '#8c2f3b', 'human staff office formal suit', 'Executive manager in charcoal suit with tie, spectacles, lapel pin, tablet, and leather briefcase.'],
  ['facility-maintenance-tech', 'Facility Maintenance Technician', '#264263', '#d69732', 'human staff service maintenance engineer', 'Maintenance technician in navy work shirt with leather tool belt, gloves, steel wrench, and cap.'],
  ['terry-bathrobe-lounger', 'Spa Bathrobe Guest', '#efeae0', '#6f8f82', 'human guest wellness resort', 'Spa guest in belted ivory bathrobe with eucalyptus trim, ceramic teacup, and head towel.'],
  ['summer-resort-vacationer', 'Resort Summer Vacationer', '#2c8a92', '#e3b859', 'human guest vacation beach', 'Summer resort vacationer in teal shirt with sunglasses, woven tote, tumbler, and sun hat.'],
  ['formal-evening-gala-guest', 'Formal Evening Gala Guest', '#1b473e', '#d6ae52', 'human guest formal restaurant gala', 'Ballroom evening gala guest in emerald attire with gold clutch, champagne flute, and shawl.'],
];

export const hotelPeopleMeta: readonly ExpansionMetaItem[] = [...makeHotelMeta('hotel-people', 'HP', ['character', 'humanoid'], rows, 'Character', 'character'), {
  id: 'hospitality-person', code: 'HP-16', category: 'Character', browseCategory: 'character', name: 'Hospitality Professional',
  primary: '#263e50', accent: '#bda274', description: 'Natural-faced hotel receptionist with tailored clothing, a movable pocket clip and removable name pin. Change the outfit, complexion and hairstyle.',
  pack: 'hotel-people', theme: 'hotel', collection: 'hotel-people', scaleClass: 'real-prop',
  tags: ['hotel', 'hospitality', 'character', 'humanoid', 'human', 'staff', 'service', 'uniform'], params: hospitalityParams,
}];
