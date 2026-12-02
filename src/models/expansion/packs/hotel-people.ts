import { buildHospitalityPerson } from '../../kits/hospitality-person';
import { hospitalityParams } from '../../kits/hospitality-params';
import type { ProceduralAssetDef } from '../../collection-types';
import { hotelPeopleMeta } from '../meta/hotel-people';
import type { ExpansionMetaItem } from '../types';
import { charAsset, det, rig } from './airport-people-kit';
import {
  buildChiefConcierge, buildFormalDiningWaiter, buildFrontDeskReceptionist,
  buildGrandDoormanGreeter, buildHotelBellhopPorter, buildHousekeepingAttendant,
  buildLoungeMixologistBartender, buildValetParkingAttendant,
} from './hotel-people-a';
import {
  buildExecutiveSuitManager, buildFacilityMaintenanceTech, buildFormalEveningGalaGuest,
  buildPoolsideLifeguardAttendant, buildSummerResortVacationer, buildTerryBathrobeLounger,
  buildWellnessSpaTherapist,
} from './hotel-people-b';

function metaAt(id: string): ExpansionMetaItem {
  const found = hotelPeopleMeta.find(item => item.id === id);
  if (!found) throw new Error('Missing hotel-people meta: ' + id);
  return found;
}

export const hotelPeoplePack: readonly ProceduralAssetDef[] = [
  charAsset(metaAt('hotel-bellhop-porter'),
    [rig('LuggageTag', 'Luggage check tag', 'z', [-25, 25], 'Sways the brass-and-leather luggage check tag held in the left hand')],
    [det('BellhopCap', 'Bellhop pillbox cap', 'Tilted burgundy-and-gold bellhop pillbox service cap with brass chin strap')],
    buildHotelBellhopPorter),
  charAsset(metaAt('front-desk-receptionist'),
    [rig('DeskHeadset', 'Reception headset boom', 'y', [-42, 30], 'Swivels the single-ear front desk headset microphone boom')],
    [det('RoomKeyFolio', 'Room keycard folio', 'Folded hotel room keycard welcome folio held in the right hand')],
    buildFrontDeskReceptionist),
  charAsset(metaAt('chief-concierge'),
    [rig('PocketWatch', 'Waistcoat pocket watch', 'z', [-25, 25], 'Sways the brass concierge pocket watch fob at the waist')],
    [det('ConciergeLedger', 'Concierge guest ledger', 'Leather-bound hotel concierge reservation ledger held in the right hand')],
    buildChiefConcierge),
  charAsset(metaAt('housekeeping-attendant'),
    [rig('SprayBottle', 'Cleaning spray bottle', 'x', [-35, 35], 'Tilts the handheld housekeeping trigger spray bottle')],
    [det('HairBand', 'Service headband', 'Pleated linen hotel housekeeping service headband')],
    buildHousekeepingAttendant),
  charAsset(metaAt('grand-doorman-greeter'),
    [rig('DoorUmbrella', 'Entry doorman umbrella', 'x', [-25, 30], 'Tilts the furled grand hotel entry umbrella')],
    [det('DoormanCap', 'Peaked service cap', 'Stately emerald-and-brass grand doorman peaked service cap')],
    buildGrandDoormanGreeter),
  charAsset(metaAt('valet-parking-attendant'),
    [rig('CarKeyFob', 'Valet car key fob', 'z', [-32, 32], 'Sways the numbered valet parking car key fob')],
    [det('ValetCap', 'Valet flat cap', 'Tailored burgundy-and-gold valet attendant flat cap')],
    buildValetParkingAttendant),
  charAsset(metaAt('formal-dining-waiter'),
    [rig('WineTowel', 'Waiter service towel', 'x', [-22, 22], 'Sways the folded linen waiter towel draped over the left forearm')],
    [det('ServingTray', 'Balanced serving tray', 'Polished silver dining service tray with covered cloche dome')],
    buildFormalDiningWaiter),
  charAsset(metaAt('lounge-mixologist-bartender'),
    [rig('CocktailShaker', 'Cocktail shaker', 'x', [-40, 40], 'Tilts the stainless cobbler cocktail shaker in the right hand')],
    [det('BarStrainer', 'Hip cocktail strainer', 'Leather hip holster carrying a polished Hawthorne cocktail strainer')],
    buildLoungeMixologistBartender),
  charAsset(metaAt('wellness-spa-therapist'),
    [rig('AromaBottle', 'Aromatherapy oil bottle', 'x', [-32, 32], 'Tilts the frosted essential oil aromatherapy dropper bottle')],
    [det('SpaTowelRoll', 'Rolled spa towel', 'Ribbon-bound plush spa towel roll strapped cleanly at the left hip')],
    buildWellnessSpaTherapist),
  charAsset(metaAt('poolside-lifeguard-attendant'),
    [rig('RescueFloat', 'Rescue float tube', 'z', [-25, 25], 'Swings the buoyant poolside lifeguard rescue float tube')],
    [det('SunVisor', 'Athletic sun visor', 'Open-crown poolside lifeguard sun visor cap')],
    buildPoolsideLifeguardAttendant),
  charAsset(metaAt('executive-suit-manager'),
    [rig('TabletBinder', 'Operations tablet binder', 'x', [-35, 30], 'Tilts the leather-bound hotel operations tablet binder')],
    [det('BriefcaseFolio', 'Executive briefcase', 'Structured leather executive hotel manager briefcase held in the left hand')],
    buildExecutiveSuitManager),
  charAsset(metaAt('facility-maintenance-tech'),
    [rig('UtilityWrench', 'Adjustable utility wrench', 'x', [-40, 40], 'Tilts the heavy-duty steel adjustable facility wrench')],
    [det('TechCap', 'Technician cap', 'Navy facility engineering baseball cap with contrast trim')],
    buildFacilityMaintenanceTech),
  charAsset(metaAt('terry-bathrobe-lounger'),
    [rig('HerbalTeaCup', 'Herbal spa teacup', 'x', [-25, 28], 'Tilts the ceramic spa herbal teacup and saucer')],
    [det('HeadTowel', 'Wrapped head towel', 'Plush twisted terrycloth spa towel wrap on the head')],
    buildTerryBathrobeLounger),
  charAsset(metaAt('summer-resort-vacationer'),
    [rig('ColdDrinkCup', 'Chilled resort drink', 'x', [-28, 28], 'Tilts the iced resort beverage tumbler with sipping straw')],
    [det('ResortSunHat', 'Wide straw sun hat', 'Broad woven straw resort sun hat with coastal ribbon band')],
    buildSummerResortVacationer),
  charAsset(metaAt('formal-evening-gala-guest'),
    [rig('ChampagneFlute', 'Champagne flute', 'x', [-28, 28], 'Tilts the stemmed crystal gala champagne flute')],
    [det('EveningStole', 'Draped evening stole', 'Plush draped formal evening shawl stole across the shoulders')],
    buildFormalEveningGalaGuest),
  { ...charAsset(metaAt('hospitality-person'),
    [rig('PocketClip', 'Pocket clip', 'z', [-10, 10], 'Tilts the clip on the breast pocket')],
    [det('ChestPin', 'Lapel pin', 'Small removable brass or enamel pin on the upper lapel')], buildHospitalityPerson),
    params: hospitalityParams, build: buildHospitalityPerson },
];
