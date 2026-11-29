import type { ProceduralAssetDef } from '../../collection-types';
import { airportGearHandheldMeta } from '../meta/airport-gear-handheld';
import type { ExpansionMetaItem } from '../types';
import { airportGearAsset, det, rig } from './airport-gear-handheld-kit';
import {
  buildBoardingPassScanner, buildExtendableWindowSqueegee, buildJanitorSprayCaddy,
  buildLobbyBroomDustpan, buildMarshallingSignalWands, buildRampTwoWayRadio,
  buildSecurityMetalWand,
} from './airport-gear-handheld-a';
import {
  buildAirportCafeCoffeeTray, buildBaggageScaleHandheld, buildCustomsPassportReader,
  buildDutyFreeShoppingBag, buildFlightCrewClipboard, buildPortableLabelPrinter,
  buildTravelNeckPillowKit,
} from './airport-gear-handheld-b';
import {
  buildAirlineCaptainCap, buildAviationHeadsetRig, buildHiVisRampSafetyVest,
  buildJanitorUtilityBelt, buildSecurityBadgeLanyardRig, buildTravelSlingCrossbody,
} from './airport-gear-handheld-c';

function metaAt(id: string): ExpansionMetaItem {
  const found = airportGearHandheldMeta.find(item => item.id === id);
  if (!found) throw new Error('Missing airport-gear-handheld meta: ' + id);
  return found;
}

export const airportGearHandheldPack: readonly ProceduralAssetDef[] = [
  airportGearAsset(metaAt('security-metal-wand'), [
    rig('PowerSwitch', 'Power switch', 'x', [-30, 30], 'Toggles the checkpoint metal-detector sensitivity power switch'),
  ], [
    det('WristLoop', 'Wrist loop', 'Detachable braided wrist security lanyard on the wand grip'),
  ], buildSecurityMetalWand),
  airportGearAsset(metaAt('boarding-pass-scanner'), [
    rig('ScanTrigger', 'Scan trigger', 'x', [0, 24], 'Squeezes the ergonomic barcode scanner index trigger'),
  ], [], buildBoardingPassScanner),
  airportGearAsset(metaAt('marshalling-signal-wands'), [
    rig('LeftWand', 'Left signal wand', 'z', [0, 36], 'Pivots the left glowing marshalling cone outward from the holster'),
  ], [
    det('RightWand', 'Right signal wand', 'Detachable matched right tarmac aircraft marshalling wand'),
  ], buildMarshallingSignalWands),
  airportGearAsset(metaAt('janitor-spray-caddy'), [
    rig('SprayTrigger', 'Spray trigger', 'x', [0, 24], 'Squeezes the glass-cleaner bottle trigger nozzle'),
  ], [
    det('ScrubBrush', 'Scrub brush', 'Removable rear-bay custodial bristle scrub brush'),
  ], buildJanitorSprayCaddy),
  airportGearAsset(metaAt('lobby-broom-dustpan'), [
    rig('PanBucket', 'Dustpan bucket', 'x', [0, -54], 'Pivots the self-standing flip-lid dustpan scoop upward'),
  ], [], buildLobbyBroomDustpan),
  airportGearAsset(metaAt('extendable-window-squeegee'), [
    rig('PoleSlide', 'Telescoping pole', 'y', [0, 0.34], 'Extends the telescoping aluminum window squeegee shaft', 'slide'),
  ], [], buildExtendableWindowSqueegee),
  airportGearAsset(metaAt('ramp-two-way-radio'), [
    rig('WhipAntenna', 'Whip antenna', 'y', [0, 0.34], 'Extends the telescoping ramp transceiver whip antenna', 'slide'),
    rig('ChannelKnob', 'Channel knob', 'y', [0, 360], 'Spins the rotary airport ground-ops channel selector dial'),
  ], [
    det('SpeakerMic', 'Speaker mic', 'Detachable coiled-cord lapel speaker microphone'),
  ], buildRampTwoWayRadio),
  airportGearAsset(metaAt('flight-crew-clipboard'), [
    rig('PaperClip', 'Manifest clip', 'x', [0, -48], 'Lifts the spring-loaded flight manifest retaining clip'),
  ], [
    det('CrewPen', 'Crew pen', 'Removable flight-ops pen clipped to the side loop'),
  ], buildFlightCrewClipboard),
  airportGearAsset(metaAt('baggage-scale-handheld'), [
    rig('BagHook', 'Luggage hook', 'z', [-34, 34], 'Sways the nylon strap buckle and forged alloy weigh hook'),
  ], [], buildBaggageScaleHandheld),
  airportGearAsset(metaAt('customs-passport-reader'), [
    rig('ScanCover', 'Scan cover', 'x', [0, -68], 'Lifts the hinged biometric passport glare-shield hood'),
  ], [
    det('PassportBook', 'Passport booklet', 'Detachable e-passport booklet staged on the RFID tap pad'),
  ], buildCustomsPassportReader),
  airportGearAsset(metaAt('portable-label-printer'), [
    rig('PaperLid', 'Paper bay lid', 'x', [0, -72], 'Opens the clamshell thermal baggage-tag roll bay cover'),
  ], [], buildPortableLabelPrinter),
  airportGearAsset(metaAt('airport-cafe-coffee-tray'), [
    rig('CupLid', 'Coffee cup lid', 'x', [0, -70], 'Flips open the hinged sipping lid on the hero travel cup'),
  ], [
    det('PastryBag', 'Pastry bag', 'Detachable folded cafe pastry bag tucked in the center divider'),
  ], buildAirportCafeCoffeeTray),
  airportGearAsset(metaAt('duty-free-shopping-bag'), [
    rig('BagHandle', 'Front bag handle', 'x', [0, 48], 'Swings the front braided cord carry handle outward'),
  ], [
    det('GiftBox', 'Gift box', 'Detachable ribbon-wrapped duty-free luxury gift box'),
  ], buildDutyFreeShoppingBag),
  airportGearAsset(metaAt('travel-neck-pillow-kit'), [
    rig('SnapClasp', 'Snap clasp', 'y', [0, -58], 'Swings open the front neck-pillow snap-closure strap'),
  ], [
    det('SleepMask', 'Sleep mask', 'Detachable contoured flight eye sleep mask on the collar crown'),
  ], buildTravelNeckPillowKit),
  airportGearAsset(metaAt('hi-vis-ramp-safety-vest'), [
    rig('FrontZipFlap', 'Front zip flap', 'y', [0, 70], 'Opens the hinged front tarmac safety vest storm placket'),
  ], [
    det('RadioClip', 'Radio clip', 'Detachable right-shoulder radio microphone clip pod'),
  ], buildHiVisRampSafetyVest),
  airportGearAsset(metaAt('aviation-headset-rig'), [
    rig('MicBoom', 'Mic boom', 'x', [-52, 20], 'Pivots the flexible aviation microphone boom arm'),
  ], [
    det('CoiledCable', 'Coiled cable', 'Detachable dual-plug coiled aviation communications cable'),
  ], buildAviationHeadsetRig),
  airportGearAsset(metaAt('airline-captain-cap'), [
    rig('CapBadge', 'Winged crest', 'z', [-20, 20], 'Rocks the raised winged airline captain cap crest badge'),
  ], [], buildAirlineCaptainCap),
  airportGearAsset(metaAt('janitor-utility-belt'), [
    rig('CenterPouch', 'Center pouch', 'x', [0, -76], 'Flips open the hinged front custodial supply pouch flap'),
  ], [
    det('KeyReel', 'Key reel', 'Detachable retractable custodial belt key reel and keys'),
  ], buildJanitorUtilityBelt),
  airportGearAsset(metaAt('travel-sling-crossbody'), [
    rig('FrontFlap', 'Front passport flap', 'x', [0, -76], 'Opens the magnetic RFID passport sling front storm flap'),
  ], [
    det('LuggageTag', 'Contact tag', 'Detachable side-clipped silicone airport baggage ID tag'),
  ], buildTravelSlingCrossbody),
  airportGearAsset(metaAt('security-badge-lanyard-rig'), [
    rig('BadgeReel', 'Retractable badge reel', 'z', [-34, 34], 'Sways the retractable reel and airport SIDA credential sleeve'),
  ], [
    det('AccessCard', 'RFID access card', 'Detachable secondary proximity RFID security keycard'),
  ], buildSecurityBadgeLanyardRig),
];
