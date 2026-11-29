import type { DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import {
  buildCheckedTrunkSuitcase,
  buildSoftsideRollingSuitcase,
} from '../../kits/airport-luggage-core-a';
import {
  buildTravelBackpack,
  buildWheeledTravelDuffel,
} from '../../kits/airport-luggage-core-b';
import {
  buildHardEquipmentCase,
  buildPilotFlightCase,
} from '../../kits/airport-luggage-core-c';
import {
  buildAirlinePetCarrier,
  buildFoldingGarmentBag,
  buildHardshellHatboxCase,
  buildVintageLeatherValise,
} from '../../kits/airport-luggage-extra-a';
import {
  buildGolfTravelCoverBag,
  buildKidsRideOnSuitcase,
  buildRollingLaptopTote,
  buildSkiSnowboardBag,
} from '../../kits/airport-luggage-extra-b';
import { lugDet, lugRig } from '../../kits/airport-luggage-grammar';
import { airportLuggageMeta } from '../meta/airport-luggage';

const metaById = new Map(airportLuggageMeta.map(item => [item.id, item]));

function def(
  id: string,
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly DetachablePartSpec[],
  build: ProceduralAssetDef['build'],
): ProceduralAssetDef {
  const m = metaById.get(id);
  if (!m) throw new Error(`Missing airport-luggage metadata for "${id}".`);
  return {
    id: m.id,
    code: m.code,
    category: m.category,
    browseCategory: m.browseCategory,
    name: m.name,
    primary: m.primary,
    accent: m.accent,
    description: m.description,
    ...(m.kit !== undefined ? { kit: m.kit } : {}),
    ...(m.params !== undefined ? { params: m.params } : {}),
    physicsBody: 'dynamic',
    riggedParts,
    detachableParts,
    build,
  };
}

export const airportLuggagePack: readonly ProceduralAssetDef[] = [
  def(
    'softside-rolling-suitcase',
    [
      lugRig('TelescopingHandle', 'Telescoping handle', 'slide', 'y', [0, 0.19], 'Extends and retracts the twin-tube aluminum trolley handle'),
      lugRig('FrontPocketFlap', 'Front pocket flap', 'rotate', 'x', [0, 36], 'Tilts the upper front quick-access pocket flap outward'),
    ],
    [lugDet('LuggageTag', 'Luggage tag', 'Looped airline identification tag on the right side strap')],
    buildSoftsideRollingSuitcase,
  ),
  def(
    'checked-trunk-suitcase',
    [
      lugRig('TelescopingHandle', 'Telescoping handle', 'slide', 'y', [0, 0.21], 'Extends and retracts the twin-tube aluminum trolley handle'),
      lugRig('TopCarryHandle', 'Top carry handle', 'rotate', 'x', [-42, 42], 'Pivots the padded top trunk carry handle upright or flat'),
    ],
    [lugDet('LuggageTag', 'Luggage tag', 'Airline barcode tag looped on the right side carry handle')],
    buildCheckedTrunkSuitcase,
  ),
  def(
    'wheeled-travel-duffel',
    [
      lugRig('TopFlap', 'Top U-zip flap', 'rotate', 'x', [-50, 0], 'Lifts the arched top duffel lid flap open along its rear seam'),
      lugRig('EndPullHandle', 'End pull handle', 'slide', 'x', [0, 0.22], 'Extends the twin-tube rolling pull handle out of the right duffel end'),
    ],
    [lugDet('ShoulderStrap', 'Shoulder strap', 'Clip-on padded webbing shoulder strap draped across the front')],
    buildWheeledTravelDuffel,
  ),
  def(
    'travel-backpack',
    [
      lugRig('FrontPocketFlap', 'Front stash flap', 'rotate', 'x', [0, 38], 'Tilts the upper quick-access front passport pocket outward'),
      lugRig('TopHaulHandle', 'Top haul handle', 'rotate', 'x', [-30, 30], 'Pivots the padded top cabin backpack haul loop'),
    ],
    [lugDet('LuggageTag', 'Luggage tag', 'Looped cabin travel ID tag on the upper right seam')],
    buildTravelBackpack,
  ),
  def(
    'pilot-flight-case',
    [
      lugRig('TopLid', 'Fold-over catalog lid', 'rotate', 'x', [-72, 0], 'Swings the fold-over flight-crew chart case lid open cleanly from the rear hinge'),
      lugRig('TelescopingHandle', 'Telescoping handle', 'slide', 'y', [0, 0.24], 'Extends and retracts the rear twin-tube flight case handle'),
    ],
    [lugDet('CrewTag', 'Crew ID tag', 'Airline flight-crew tag clipped to the left brass D-ring')],
    buildPilotFlightCase,
  ),
  def(
    'hard-equipment-case',
    [
      lugRig('CarryHandle', 'Folding carry handle', 'rotate', 'x', [-52, 52], 'Folds the heavy rubber-grip transit case carry handle forward or back'),
      lugRig('TopLatchLeft', 'Left top toggle latch', 'rotate', 'x', [-64, 0], 'Flips the left top double-throw safety latch open'),
      lugRig('TopLatchRight', 'Right top toggle latch', 'rotate', 'x', [-64, 0], 'Flips the right top double-throw safety latch open'),
    ],
    [lugDet('PriorityTag', 'Priority tag', 'Signal-orange priority handling tag looped onto the handle lug')],
    buildHardEquipmentCase,
  ),
  def(
    'airline-pet-carrier',
    [lugRig('CarrierDoor', 'Front grille door', 'rotate', 'y', [-102, 0], 'Swings the barred steel airline kennel front door open')],
    [lugDet('PetTag', 'Pet ID tag', 'Airline live-animal identification tag clipped to the side flange')],
    buildAirlinePetCarrier,
  ),
  def(
    'folding-garment-bag',
    [
      lugRig('FrontZipFlap', 'Front garment pocket flap', 'rotate', 'x', [0, 38], 'Tilts the upper wide garment document pocket outward'),
      lugRig('HangerHook', 'Swivel hanger hook', 'rotate', 'y', [-90, 90], 'Rotates the brushed-steel folding garment hanger hook'),
    ],
    [lugDet('ShoulderStrap', 'Shoulder strap', 'Padded clip-on shoulder strap linked to brass side D-rings')],
    buildFoldingGarmentBag,
  ),
  def(
    'vintage-leather-valise',
    [lugRig('TopHandle', 'Stitched leather handle', 'rotate', 'x', [-48, 48], 'Pivots the classic stitched leather suitcase handle upright or flat')],
    [lugDet('LuggageTag', 'Luggage tag', 'Vintage hotel and airline luggage tag tied to the top handle')],
    buildVintageLeatherValise,
  ),
  def(
    'hardshell-hatbox-case',
    [lugRig('HatboxLid', 'Hatbox front lid', 'rotate', 'x', [0, 58], 'Tilts the circular vanity hatbox front shell open on its lower hinge')],
    [lugDet('ShoulderStrap', 'Shoulder strap', 'Arched shoulder carry strap clipped to side brass rings')],
    buildHardshellHatboxCase,
  ),
  def(
    'golf-travel-cover-bag',
    [lugRig('ClubHood', 'Padded club hood flap', 'rotate', 'x', [0, 46], 'Tilts the padded upper golf club access flap forward')],
    [lugDet('ClubTag', 'Club luggage tag', 'Oversized sports-baggage ID tag looped on the side strap')],
    buildGolfTravelCoverBag,
  ),
  def(
    'ski-snowboard-bag',
    [lugRig('AccessFlap', 'Ski access flap', 'rotate', 'x', [-48, 0], 'Lifts the central padded top ski & boot loading hatch open')],
    [lugDet('GearTag', 'Gear ID tag', 'Oversized winter-gear baggage tag looped on the pull end handle')],
    buildSkiSnowboardBag,
  ),
  def(
    'kids-ride-on-suitcase',
    [lugRig('SeatHatch', 'Saddle seat hatch', 'rotate', 'x', [-50, 0], 'Lifts the central contoured ride-on luggage saddle lid open')],
    [lugDet('TowStrap', 'Front tow strap', 'Loop tow strap clipped to the front nose eyelet')],
    buildKidsRideOnSuitcase,
  ),
  def(
    'rolling-laptop-tote',
    [
      lugRig('TelescopingHandle', 'Telescoping handle', 'slide', 'y', [0, 0.2], 'Extends and retracts the tall rear twin-tube laptop tote handle'),
      lugRig('FrontAccordion', 'Front accordion organizer', 'rotate', 'x', [0, 32], 'Tilts the front laptop business organizer pocket open'),
    ],
    [lugDet('LuggageTag', 'Luggage tag', 'Business luggage identification tag clipped to the right side')],
    buildRollingLaptopTote,
  ),
];
