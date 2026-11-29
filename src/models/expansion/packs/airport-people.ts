import type { ProceduralAssetDef } from '../../collection-types';
import { airportPeopleMeta } from '../meta/airport-people';
import type { ExpansionMetaItem } from '../types';
import {
  buildAircraftMarshaller, buildAirportJanitor, buildAirportParamedic,
  buildAirTrafficController, buildCustomsBorderOfficer, buildDutyFreeClerk,
  buildFlightAttendant, buildGateCheckInAgent, buildRampBaggageHandler,
  buildTsaSecurityOfficer,
} from './airport-people-a';
import {
  buildAthleteTeamTraveller, buildBackpackerTraveller, buildBusinessFlyer,
  buildCommuterStudent, buildFamilyParentTraveller, buildLuxuryFirstClassGuest,
  buildPhotographerTraveller, buildSeniorTraveller, buildVacationTourist,
  buildWinterSkiTraveller,
} from './airport-people-b';
import { charAsset, det, rig } from './airport-people-kit';

function metaAt(id: string): ExpansionMetaItem {
  const found = airportPeopleMeta.find(item => item.id === id);
  if (!found) throw new Error('Missing airport-people meta: ' + id);
  return found;
}

export const airportPeoplePack: readonly ProceduralAssetDef[] = [
  charAsset(metaAt('airport-janitor'),
    [rig('CustodialMop', 'Custodial mop', 'x', [-32, 32], 'Sweeps the long-handled custodial floor mop')],
    [det('JanitorCap', 'Work cap', 'Visored teal terminal custodian work cap')], buildAirportJanitor),
  charAsset(metaAt('flight-attendant'),
    [rig('CabinScarf', 'Cabin neck scarf', 'z', [-22, 22], 'Flutters the knotted airline cabin neck scarf tail')],
    [det('CabinCap', 'Cabin service cap', 'Tilted airline pillbox service cap with emblem')], buildFlightAttendant),
  charAsset(metaAt('tsa-security-officer'),
    [rig('ShoulderMic', 'Shoulder radio mic', 'x', [-35, 30], 'Tilts the shoulder-clipped security speaker microphone')],
    [det('DutyRadio', 'Duty hip radio', 'Belt-mounted checkpoint security two-way radio')], buildTsaSecurityOfficer),
  charAsset(metaAt('gate-check-in-agent'),
    [rig('GateHeadset', 'Headset mic boom', 'y', [-42, 30], 'Swivels the gate desk single-ear headset microphone boom')],
    [det('GateLanyard', 'Gate ID lanyard', 'Airline gate agent lanyard and clearance badge')], buildGateCheckInAgent),
  charAsset(metaAt('ramp-baggage-handler'),
    [rig('BaggageScanner', 'Baggage scanner', 'x', [-35, 35], 'Tilts the handheld baggage tag barcode scanner')],
    [det('EarDefenders', 'Ear-defender muffs', 'Padded aviation ramp hearing-protection ear muffs')], buildRampBaggageHandler),
  charAsset(metaAt('aircraft-marshaller'),
    [rig('SignalBatonRight', 'Signal baton', 'z', [-45, 45], 'Waves the illuminated tarmac aircraft marshalling wand')],
    [det('TarmacHeadset', 'Aviation headset', 'Protective tarmac ground-crew comms headset')], buildAircraftMarshaller),
  charAsset(metaAt('customs-border-officer'),
    [rig('BorderRadio', 'Holstered radio', 'x', [-28, 32], 'Tilts the side-holstered customs radio upward')],
    [det('CustomsCap', 'Peaked service cap', 'Dark navy customs officer peaked cap with gold band')], buildCustomsBorderOfficer),
  charAsset(metaAt('air-traffic-controller'),
    [rig('TowerComms', 'Boom comms mic', 'y', [-45, 35], 'Swivels the control-tower headset microphone boom')],
    [det('TowerLanyard', 'Tower badge lanyard', 'Control tower security clearance badge on neck lanyard')], buildAirTrafficController),
  charAsset(metaAt('airport-paramedic'),
    [rig('StethoscopeBell', 'Stethoscope chestpiece', 'z', [-25, 25], 'Sways the draped paramedic stethoscope chestpiece')],
    [det('TraumaPouch', 'Trauma belt pouch', 'Hip-mounted terminal EMT medical trauma kit pouch')], buildAirportParamedic),
  charAsset(metaAt('duty-free-clerk'),
    [rig('BoutiqueBag', 'Boutique gift bag', 'z', [-28, 28], 'Swings the ribboned duty-free boutique shopping bag')],
    [det('BoutiqueSash', 'Boutique sash', 'Diagonal champagne-gold terminal boutique sash')], buildDutyFreeClerk),
  charAsset(metaAt('business-flyer'),
    [rig('BoardingFolder', 'Boarding folder', 'x', [-38, 28], 'Tilts the leather executive boarding document folio')],
    [det('BoardingLanyard', 'Executive lanyard', 'Frequent-flyer badge and lounge pass lanyard')], buildBusinessFlyer),
  charAsset(metaAt('backpacker-traveller'),
    [rig('TrailBottle', 'Travel canteen', 'x', [-35, 35], 'Tilts the insulated stainless adventure travel bottle')],
    [det('ExpeditionPack', 'Expedition daypack', 'Back-mounted adventure daypack with top bedroll')], buildBackpackerTraveller),
  charAsset(metaAt('vacation-tourist'),
    [rig('TouristCamera', 'Chest-slung camera', 'x', [-38, 15], 'Raises the chest-slung resort camera lens upward')],
    [det('SunHat', 'Wide sun hat', 'Broad woven resort straw sun hat with ribbon band')], buildVacationTourist),
  charAsset(metaAt('winter-ski-traveller'),
    [rig('SkiGoggles', 'Forehead ski goggles', 'x', [0, 32], 'Lowers the forehead-mounted alpine ski goggles')],
    [det('SkiToque', 'Pom knit toque', 'Cuffed winter knit ski toque topped with pom-pom')], buildWinterSkiTraveller),
  charAsset(metaAt('commuter-student'),
    [rig('CampusHeadphones', 'Over-ear headphones', 'y', [-28, 28], 'Swivels the wireless commuter over-ear headphones')],
    [det('CampusSling', 'Campus sling pack', 'Angled diagonal commuter sling backpack')], buildCommuterStudent),
  charAsset(metaAt('senior-traveller'),
    [rig('NeckPillow', 'Neck travel pillow', 'y', [-20, 20], 'Adjusts the plush U-shaped travel neck pillow')],
    [det('TweedFlatCap', 'Tweed flat cap', 'Classic sloped camel-tweed travel flat cap')], buildSeniorTraveller),
  charAsset(metaAt('family-parent-traveller'),
    [rig('OrganizerFlap', 'Organizer bag flap', 'x', [0, -62], 'Lifts the hinged flap on the crossbody family organizer sling')],
    [det('FamilyNeckPillow', 'Travel neck pillow', 'Cushioned wraparound travel neck pillow')], buildFamilyParentTraveller),
  charAsset(metaAt('luxury-first-class-guest'),
    [rig('LoungeClutch', 'Travel clutch', 'x', [-35, 35], 'Tilts the monogrammed leather first-class travel clutch')],
    [det('LoungeFedora', 'Designer fedora', 'Chic tilted lounge fedora with champagne ribbon band')], buildLuxuryFirstClassGuest),
  charAsset(metaAt('athlete-team-traveller'),
    [rig('SportsBottle', 'Team sports bottle', 'x', [-38, 30], 'Tilts the team squeeze hydration sports bottle')],
    [det('TeamCap', 'Athletic visor cap', 'Varsity team baseball cap with sweatband trim')], buildAthleteTeamTraveller),
  charAsset(metaAt('photographer-traveller'),
    [rig('PressCamera', 'Dual-lens DSLR', 'x', [-42, 18], 'Raises the chest-strapped dual-lens press DSLR camera')],
    [det('PressCap', 'Peaked press cap', 'Field khaki photojournalist peaked baseball cap')], buildPhotographerTraveller),
];
