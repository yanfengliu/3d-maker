import type { DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import { buildCurvedReceptionDesk } from '../../kits/hotel-lobby-a';
import {
  buildArtDecoElevatorPortal,
  buildBrassBellmanCart,
  buildBrassRevolvingDoor,
  buildConciergeKeyCabinet,
  buildTieredMarbleFountain,
  buildVelvetRopeStanchion,
} from '../../kits/hotel-lobby-b';
import {
  buildBrassDirectoryEasel,
  buildBrassUmbrellaStand,
  buildCurvedVelvetSofa,
  buildTouchscreenCheckInKiosk,
  buildTravertineCoffeeTable,
  buildValetPodiumStand,
} from '../../kits/hotel-lobby-c';
import {
  buildCurbsideDoormanBooth,
  buildDemiLuneConsoleTable,
  buildFlutedPalmPlanter,
  buildTieredMagazineRack,
  buildVintageLuggageScale,
} from '../../kits/hotel-lobby-d';
import { hDet, hRig } from '../../kits/hotel-grammar';
import { hotelLobbyMeta } from '../meta/hotel-lobby';

const metaById = new Map(hotelLobbyMeta.map(item => [item.id, item]));

function def(
  id: string,
  physicsBody: 'static' | 'dynamic',
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly DetachablePartSpec[],
  build: ProceduralAssetDef['build'],
): ProceduralAssetDef {
  const m = metaById.get(id);
  if (!m) throw new Error(`Missing hotel-lobby metadata for "${id}".`);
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

export const hotelLobbyPack: readonly ProceduralAssetDef[] = [
  def(
    'curved-reception-desk',
    'static',
    [
      hRig('KeyDrawer', 'Staff key drawer', 'slide', 'z', [-0.24, 0], 'Slides the left staff-side key and stationery drawer rearward'),
      hRig('CheckInScreen', 'Check-in monitor', 'rotate', 'x', [-22, 22], 'Tilts the reception workstation display screen up and down'),
    ],
    [hDet('DeskAccessories', 'Guest desk accessories', 'Brass reception service bell, leather registration folio, and pen stand')],
    buildCurvedReceptionDesk,
  ),
  def(
    'concierge-key-cabinet',
    'static',
    [
      hRig('LeftDoor', 'Left cabinet door', 'rotate', 'y', [-95, 0], 'Swings the left lower supply cabinet door outward'),
      hRig('RightDoor', 'Right cabinet door', 'rotate', 'y', [0, 95], 'Swings the right lower supply cabinet door outward'),
    ],
    [hDet('KeyFobs', 'Key fobs & mail', 'Brass room key tags and envelopes resting inside the pigeonhole cubbies')],
    buildConciergeKeyCabinet,
  ),
  def(
    'brass-bellman-cart',
    'dynamic',
    [
      hRig('FrontLeftWheel', 'Front-left caster wheel', 'rotate', 'x', [0, 360], 'Spins the front-left luggage cart caster wheel'),
      hRig('FrontRightWheel', 'Front-right caster wheel', 'rotate', 'x', [0, 360], 'Spins the front-right luggage cart caster wheel'),
      hRig('GarmentBar', 'Hanging garment rail', 'rotate', 'x', [-14, 14], 'Sways the suspended brass coat rail inside the arched crown'),
    ],
    [hDet('BumperStraps', 'Luggage bumper straps', 'Leather push-rail grip sleeves and deck tie-down straps')],
    buildBrassBellmanCart,
  ),
  def(
    'brass-revolving-door',
    'static',
    [hRig('RevolvingWings', 'Revolving door wings', 'rotate', 'y', [0, 360], 'Spins the four-wing brass-and-glass revolving door assembly')],
    [hDet('EntryMat', 'Threshold entry mat', 'Ribbed architectural entrance mat resting in front of the threshold')],
    buildBrassRevolvingDoor,
  ),
  def(
    'art-deco-elevator-portal',
    'static',
    [
      hRig('FloorDialNeedle', 'Floor dial pointer', 'rotate', 'z', [-65, 65], 'Sweeps the Art Deco semicircle floor indicator needle'),
      hRig('LeftElevatorDoor', 'Left elevator door', 'slide', 'x', [-0.46, 0], 'Slides the left elevator door leaf into the left pocket'),
      hRig('RightElevatorDoor', 'Right elevator door', 'slide', 'x', [0, 0.46], 'Slides the right elevator door leaf into the right pocket'),
    ],
    [hDet('HallCallPlate', 'Hall call-button plate', 'Brushed-brass elevator call button escutcheon on the right jamb')],
    buildArtDecoElevatorPortal,
  ),
  def(
    'velvet-rope-stanchion',
    'dynamic',
    [
      hRig('LeftRope', 'Left velvet rope', 'rotate', 'x', [-12, 12], 'Sways the left draped velvet barrier rope'),
      hRig('RightRope', 'Right velvet rope', 'rotate', 'x', [-12, 12], 'Sways the right draped velvet barrier rope'),
    ],
    [hDet('CenterPlacard', 'Center placard sign', 'Removable brass queue notice frame atop the center stanchion')],
    buildVelvetRopeStanchion,
  ),
  def(
    'tiered-marble-fountain',
    'static',
    [hRig('WaterRipples', 'Cascading water streams', 'rotate', 'y', [0, 360], 'Rotates the shimmering cascading water arcs around the fountain basin')],
    [hDet('FinialSpout', 'Brass fountain finial', 'Sculpted lotus-bud satin-brass nozzle crowning the top tier')],
    buildTieredMarbleFountain,
  ),
  def(
    'curved-velvet-sofa',
    'static',
    [hRig('TabletArm', 'Swivel drink tablet', 'rotate', 'y', [-42, 32], 'Swivels the cantilevered marble-and-brass cocktail tablet arm')],
    [hDet('BolsterPillows', 'Velvet bolster pillows', 'Pair of rolled linen-and-brass bolster cushions resting on the curved seat')],
    buildCurvedVelvetSofa,
  ),
  def(
    'travertine-coffee-table',
    'static',
    [hRig('CoasterDrawer', 'Concealed coaster drawer', 'slide', 'z', [0, 0.24], 'Slides the concealed brass-fronted coaster drawer forward')],
    [hDet('CenterpieceVase', 'Ceramic floral vase', 'Sculpted matte ceramic vessel and botanical stems on the tabletop')],
    buildTravertineCoffeeTable,
  ),
  def(
    'valet-podium-stand',
    'dynamic',
    [
      hRig('WritingLid', 'Hinged writing lid', 'rotate', 'x', [-48, 0], 'Lifts the slanted walnut writing lid to reveal the key compartment'),
      hRig('RearLeftWheel', 'Rear-left caster', 'rotate', 'x', [0, 360], 'Spins the rear-left tilt-and-roll podium caster'),
      hRig('RearRightWheel', 'Rear-right caster', 'rotate', 'x', [0, 360], 'Spins the rear-right tilt-and-roll podium caster'),
    ],
    [hDet('CurbsideSign', 'Curbside valet sign', 'Removable brass header placard mounted along the rear lip')],
    buildValetPodiumStand,
  ),
  def(
    'touchscreen-check-in-kiosk',
    'static',
    [
      hRig('TouchScreen', 'Tilting touchscreen', 'rotate', 'x', [-16, 16], 'Tilts the express check-in display bezel for guest comfort'),
      hRig('ReceiptHatch', 'Receipt service hatch', 'rotate', 'x', [0, 68], 'Swings open the lower paper-roll maintenance access door'),
    ],
    [hDet('BrochurePocket', 'Side brochure rack', 'Removable brass-and-acrylic literature pocket mounted on the kiosk cheek')],
    buildTouchscreenCheckInKiosk,
  ),
  def(
    'brass-umbrella-stand',
    'dynamic',
    [hRig('DripHatch', 'Lower drip-pan hatch', 'rotate', 'y', [0, 82], 'Swings open the curved lower brass drip-tray cleanout door')],
    [hDet('UmbrellaBundle', 'Folded umbrellas', 'Pair of classic J-handle folded rain umbrellas standing inside the barrel')],
    buildBrassUmbrellaStand,
  ),
  def(
    'brass-directory-easel',
    'dynamic',
    [
      hRig('DisplayDoor', 'Glazed showcase door', 'rotate', 'y', [-88, 0], 'Swings open the hinged brass-and-glass directory case cover'),
      hRig('RearLegBrace', 'Rear tripod brace leg', 'rotate', 'x', [-12, 10], 'Adjusts the angle of the hinged rear brass support leg'),
    ],
    [hDet('CrestFinial', 'Art Deco pediment crest', 'Removable stepped brass ornamental crown atop the easel frame')],
    buildBrassDirectoryEasel,
  ),
  def(
    'fluted-palm-planter',
    'static',
    [hRig('PalmCrown', 'Indoor palm canopy', 'rotate', 'z', [-8, 8], 'Gently sways the arched Kentia palm fronds in a draft')],
    [hDet('BrassCollar', 'Brass planter lip collar', 'Removable stepped satin-brass decorative band around the ceramic rim')],
    buildFlutedPalmPlanter,
  ),
  def(
    'vintage-luggage-scale',
    'static',
    [
      hRig('DialNeedle', 'Weight dial pointer', 'rotate', 'z', [-130, 130], 'Sweeps the enamel clock-face weight indicator needle'),
      hRig('CounterpoiseBeam', 'Counterpoise beam', 'rotate', 'z', [-8, 8], 'Tips the horizontal brass counterpoise balance bar'),
    ],
    [hDet('CalibrationWeights', 'Brass calibration weights', 'Removable side tray with nested cylindrical brass poise weights')],
    buildVintageLuggageScale,
  ),
  def(
    'tiered-magazine-rack',
    'static',
    [
      hRig('LeftCabinetDoor', 'Left storage door', 'rotate', 'y', [-92, 0], 'Swings the left lower cabinet door open'),
      hRig('RightCabinetDoor', 'Right storage door', 'rotate', 'y', [0, 92], 'Swings the right lower cabinet door open'),
    ],
    [hDet('PrintedGuides', 'Magazines & guides', 'Folded morning newspapers, brochures, and magazines across the three display shelves')],
    buildTieredMagazineRack,
  ),
  def(
    'curbside-doorman-booth',
    'static',
    [
      hRig('DutchDoor', 'Lower Dutch entry door', 'rotate', 'y', [0, 95], 'Swings open the side lower Dutch door into the curbside lane'),
      hRig('TransomVent', 'Upper transom vent', 'rotate', 'x', [-38, 0], 'Tilts the glazed upper front ventilation sash outward'),
    ],
    [hDet('BoothLantern', 'Brass coach lantern', 'Removable architectural brass wall-bracket lantern on the front pilaster')],
    buildCurbsideDoormanBooth,
  ),
  def(
    'demi-lune-console-table',
    'static',
    [hRig('CenterDrawer', 'Center apron drawer', 'slide', 'z', [0, 0.22], 'Slides the curved front apron drawer forward')],
    [hDet('ConsoleDecor', 'Table lamp & ceramic urn', 'Removable brass-and-linen table lamp and decorative fluted ceramic urn')],
    buildDemiLuneConsoleTable,
  ),
];
