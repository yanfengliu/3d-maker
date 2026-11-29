import type { DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import {
  buildCantileveredArrivalCanopy,
  buildGrandBoutiqueHotel,
  buildOverwaterResortBungalow,
  buildRetroRoadsideMotel,
} from '../../kits/hotel-arch-ops-a';
import {
  buildCanopyElectricGolfCart,
  buildCommercialFrontLoadWasher,
  buildExecutiveShuttleMinibus,
  buildFoldingRollawayBed,
  buildHotelLinenTrolley,
  buildRollingLaundryHamper,
} from '../../kits/hotel-arch-ops-b';
import {
  buildBellhopPillboxCap,
  buildBrassReceptionCallBell,
  buildHotelKeycardEncoder,
  buildResortWovenSunHat,
  buildSilverRoomServiceCloche,
} from '../../kits/hotel-arch-ops-c';
import { hDet, hRig } from '../../kits/hotel-grammar';
import { hotelArchitectureOpsMeta } from '../meta/hotel-architecture-ops';

const metaById = new Map(hotelArchitectureOpsMeta.map(item => [item.id, item]));

function def(
  id: string,
  physicsBody: 'static' | 'dynamic',
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly DetachablePartSpec[],
  build: ProceduralAssetDef['build'],
): ProceduralAssetDef {
  const m = metaById.get(id);
  if (!m) throw new Error(`Missing hotel-architecture-ops metadata for "${id}".`);
  return {
    id: m.id,
    code: m.code,
    category: m.category,
    browseCategory: m.browseCategory,
    name: m.name,
    primary: m.primary,
    accent: m.accent,
    description: m.description,
    ...(m.scaleClass !== undefined ? { scaleClass: m.scaleClass } : {}),
    ...(m.kit !== undefined ? { kit: m.kit } : {}),
    ...(m.params !== undefined ? { params: m.params } : {}),
    physicsBody,
    riggedParts,
    detachableParts,
    build,
  };
}

export const hotelArchitectureOpsPack: readonly ProceduralAssetDef[] = [
  def(
    'grand-boutique-hotel',
    'static',
    [
      hRig('LobbyDoorL', 'Left lobby door', 'rotate', 'y', [-88, 0], 'Swings the left bronze-and-glass entrance door outward'),
      hRig('LobbyDoorR', 'Right lobby door', 'rotate', 'y', [0, 88], 'Swings the right bronze-and-glass entrance door outward'),
      hRig('EntranceCanopy', 'Entrance awning', 'rotate', 'x', [-18, 0], 'Tilts the emerald cloth-and-brass entrance canopy upward'),
    ],
    [hDet('CoachLanterns', 'Entrance coach lanterns', 'Wall-mounted brass-and-glow coach lanterns flanking the front portal and rear door')],
    buildGrandBoutiqueHotel,
  ),
  def(
    'retro-roadside-motel',
    'static',
    [
      hRig('RoomDoorL', 'Left room door', 'rotate', 'y', [-88, 0], 'Swings the left ground-floor guestroom entry door outward'),
      hRig('RoomDoorR', 'Right room door', 'rotate', 'y', [0, 88], 'Swings the right ground-floor guestroom entry door outward'),
      hRig('NeonSignBeacon', 'Rooftop beacon', 'rotate', 'y', [0, 360], 'Spins the geometric mid-century rooftop architectural beacon'),
    ],
    [hDet('BalconyPlanters', 'Balcony planters', 'Row of mid-century architectural planters along the cantilevered upper walkway')],
    buildRetroRoadsideMotel,
  ),
  def(
    'overwater-resort-bungalow',
    'static',
    [
      hRig('PatioDoorL', 'Left patio door', 'slide', 'x', [-0.36, 0], 'Slides the left glazed veranda patio door outward along its track'),
      hRig('PatioDoorR', 'Right patio door', 'slide', 'x', [0, 0.36], 'Slides the right glazed veranda patio door outward along its track'),
      hRig('CeilingFan', 'Porch ceiling fan', 'rotate', 'y', [0, 360], 'Spins the timber ceiling fan suspended under the veranda eaves'),
    ],
    [hDet('VerandaLanterns', 'Veranda post lanterns', 'Warm glowing brass-and-wood lanterns atop the front deck posts')],
    buildOverwaterResortBungalow,
  ),
  def(
    'cantilevered-arrival-canopy',
    'static',
    [
      hRig('BarrierArm', 'Entry barrier arm', 'rotate', 'z', [0, 76], 'Lifts the drive-lane arrival gate arm cleanly upward'),
    ],
    [hDet('CurbBollards', 'Granite curb bollards', 'Four illuminated bronze-and-iron architectural bollards along the curb islands')],
    buildCantileveredArrivalCanopy,
  ),
  def(
    'canopy-electric-golf-cart',
    'dynamic',
    [
      hRig('SteeringWheel', 'Steering wheel', 'rotate', 'z', [-120, 120], 'Turns the spoked leather-and-brass shuttle steering wheel'),
      hRig('FrontWheelL', 'Front-left wheel', 'rotate', 'x', [0, 360], 'Spins the front-left electric shuttle wheel'),
      hRig('FrontWheelR', 'Front-right wheel', 'rotate', 'x', [0, 360], 'Spins the front-right electric shuttle wheel'),
      hRig('RearWheelL', 'Rear-left wheel', 'rotate', 'x', [0, 360], 'Spins the rear-left electric shuttle wheel'),
      hRig('RearWheelR', 'Rear-right wheel', 'rotate', 'x', [0, 360], 'Spins the rear-right electric shuttle wheel'),
    ],
    [hDet('RoofCanopy', 'Extended sun canopy', 'Removable tubular brass canopy roof and rear roof stanchions')],
    buildCanopyElectricGolfCart,
  ),
  def(
    'executive-shuttle-minibus',
    'dynamic',
    [
      hRig('SidePassengerDoor', 'Sliding side door', 'slide', 'z', [-0.84, 0], 'Slides the right-side passenger boarding door rearward along the rail'),
      hRig('FrontWheelL', 'Front-left wheel', 'rotate', 'x', [0, 360], 'Spins the front-left shuttle van wheel'),
      hRig('FrontWheelR', 'Front-right wheel', 'rotate', 'x', [0, 360], 'Spins the front-right shuttle van wheel'),
      hRig('RearWheelL', 'Rear-left wheel', 'rotate', 'x', [0, 360], 'Spins the rear-left shuttle van wheel'),
      hRig('RearWheelR', 'Rear-right wheel', 'rotate', 'x', [0, 360], 'Spins the rear-right shuttle van wheel'),
    ],
    [hDet('RoofLuggageRack', 'Roof luggage rack', 'Removable low-profile champagne-brass roof cargo rack and crossbars')],
    buildExecutiveShuttleMinibus,
  ),
  def(
    'hotel-linen-trolley',
    'dynamic',
    [
      hRig('FrontLeftWheel', 'Front-left caster', 'rotate', 'x', [0, 360], 'Spins the front-left housekeeping cart swivel caster'),
      hRig('FrontRightWheel', 'Front-right caster', 'rotate', 'x', [0, 360], 'Spins the front-right housekeeping cart swivel caster'),
      hRig('TopCaddyLid', 'Top caddy lid', 'rotate', 'x', [-78, 0], 'Lifts the hinged upper amenity organizer cover'),
    ],
    [hDet('LaundryBags', 'Twin laundry bags', 'Removable tubular brass side frames with heavy canvas laundry bags')],
    buildHotelLinenTrolley,
  ),
  def(
    'rolling-laundry-hamper',
    'dynamic',
    [
      hRig('FrontLeftWheel', 'Front-left caster', 'rotate', 'x', [0, 360], 'Spins the front-left laundry hamper caster wheel'),
      hRig('FrontRightWheel', 'Front-right caster', 'rotate', 'x', [0, 360], 'Spins the front-right laundry hamper caster wheel'),
      hRig('HingedFlap', 'Front loading flap', 'rotate', 'x', [0, 82], 'Drops open the front canvas unloading flap'),
    ],
    [hDet('LinenBundle', 'Folded linen bundle', 'Removable mound of folded resort towels and sheets resting inside the hamper')],
    buildRollingLaundryHamper,
  ),
  def(
    'commercial-front-load-washer',
    'static',
    [
      hRig('WasherDoor', 'Porthole door', 'rotate', 'y', [-108, 0], 'Swings open the circular glazed commercial washer door'),
      hRig('InnerDrum', 'Stainless inner drum', 'rotate', 'z', [0, 360], 'Spins the perforated stainless steel laundry drum inside its hollow cavity'),
    ],
    [hDet('DetergentCaddy', 'Top detergent caddy', 'Removable brass-rimmed top tray holding commercial detergent bottles and scoop')],
    buildCommercialFrontLoadWasher,
  ),
  def(
    'folding-rollaway-bed',
    'dynamic',
    [
      hRig('FoldFootSection', 'Folding foot section', 'rotate', 'x', [-82, 0], 'Folds the hinged foot half of the rollaway cot bed cleanly upward'),
      hRig('CasterL', 'Left rolling caster', 'rotate', 'x', [0, 360], 'Spins the left center carriage swivel caster'),
      hRig('CasterR', 'Right rolling caster', 'rotate', 'x', [0, 360], 'Spins the right center carriage swivel caster'),
    ],
    [hDet('CotPillow', 'Guest pillow & throw', 'Removable crisp linen pillow and folded throw resting on the head mattress')],
    buildFoldingRollawayBed,
  ),
  def(
    'brass-reception-call-bell',
    'dynamic',
    [
      hRig('BellPlunger', 'Strike plunger', 'slide', 'y', [-0.025, 0], 'Depresses the turned brass top bell plunger downward'),
    ],
    [hDet('CoasterTray', 'Scalloped coaster tray', 'Removable satin-brass presentation coaster ring framing the walnut base')],
    buildBrassReceptionCallBell,
  ),
  def(
    'silver-room-service-cloche',
    'dynamic',
    [
      hRig('ClocheDome', 'Domed silver cover', 'slide', 'y', [0, 0.16], 'Lifts the hollow hemispherical silver service dome upward to reveal the dish'),
    ],
    [hDet('GarnishPlate', 'Garnish ramekin & trim', 'Removable brass platter accent ring and side sauce ramekin')],
    buildSilverRoomServiceCloche,
  ),
  def(
    'hotel-keycard-encoder',
    'dynamic',
    [
      hRig('KeycardSlide', 'Programmed keycard', 'slide', 'z', [0, 0.08], 'Ejects the encoded brass-stripe guest keycard out of the front slot'),
    ],
    [hDet('KeycardStack', 'Blank keycard stack', 'Removable brass card dispenser caddy loaded with blank room keycards')],
    buildHotelKeycardEncoder,
  ),
  def(
    'bellhop-pillbox-cap',
    'dynamic',
    [
      hRig('ChinStrap', 'Braided chin strap', 'rotate', 'x', [-24, 24], 'Sways the braided satin-brass chin strap below the pillbox rim'),
    ],
    [hDet('CrestPin', 'Front brass crest pin', 'Removable oval satin-brass and enamel front hat badge')],
    buildBellhopPillboxCap,
  ),
  def(
    'resort-woven-sun-hat',
    'dynamic',
    [
      hRig('RibbonTails', 'Trailing ribbon tails', 'rotate', 'x', [0, 22], 'Flutters the trailing satin ribbon tails softly over the wide rear brim'),
    ],
    [hDet('HatRibbonBow', 'Pleated ribbon bow', 'Removable sculpted twin-loop pleated ribbon bow along the crown band')],
    buildResortWovenSunHat,
  ),
];
