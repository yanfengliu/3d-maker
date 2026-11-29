import type { DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import { gDet, gRig } from '../../kits/garden-grammar';
import {
  buildCanopyGardenSwingBench,
  buildCantileverPatioParasol,
  buildCedarAdirondackChair,
  buildSlattedTeakGardenBench,
  buildWroughtIronBistroTable,
} from '../../kits/garden-patio-a';
import {
  buildCurvedArcHammockStand,
  buildPicnicTableUmbrellaSet,
  buildStoneGardenFirePit,
  buildTeakPoolsideChaiseLounger,
  buildTerracottaGardenChiminea,
} from '../../kits/garden-patio-b';
import {
  buildCurvedStoneGardenBench,
  buildFoldingTeakBistroChair,
  buildPatioStringLightPole,
  buildSolarGardenPathLantern,
  buildWickerEggHangingChair,
} from '../../kits/garden-patio-c';
import {
  buildCastIronGardenSideTable,
  buildCedarOutdoorStorageDeckBox,
  buildOutdoorCushionedDaybed,
  buildOutdoorServingBarTrolley,
  buildPatioRadiantHeaterLamp,
} from '../../kits/garden-patio-d';
import { gardenPatioMeta } from '../meta/garden-patio';

const metaById = new Map(gardenPatioMeta.map(item => [item.id, item]));

function def(
  id: string,
  physicsBody: 'static' | 'dynamic',
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly DetachablePartSpec[],
  build: ProceduralAssetDef['build'],
): ProceduralAssetDef {
  const m = metaById.get(id);
  if (!m) throw new Error(`Missing garden-patio metadata for "${id}".`);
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

export const gardenPatioPack: readonly ProceduralAssetDef[] = [
  def(
    'canopy-garden-swing-bench',
    'static',
    [
      gRig('SwingBench', 'Swinging bench seat', 'rotate', 'x', [-14, 14], 'Swings the suspended slatted cedar bench forward and back'),
      gRig('CanopyTilt', 'Tilting sun canopy', 'rotate', 'x', [-22, 22], 'Tilts the overhead pitched fabric sun canopy'),
    ],
    [gDet('ThrowCushions', 'Accent throw cushions', 'Pair of matte woven linen throw pillows resting on the swing bench')],
    buildCanopyGardenSwingBench,
  ),
  def(
    'cedar-adirondack-chair',
    'dynamic',
    [gRig('CupTray', 'Fold-out cup tray', 'rotate', 'y', [0, 95], 'Swings the concealed cedar beverage holder out from under the right armrest')],
    [gDet('HeadrestPillow', 'Linen headrest pillow', 'Tied outdoor fabric neck bolster resting along the fanned backrest')],
    buildCedarAdirondackChair,
  ),
  def(
    'wrought-iron-bistro-table',
    'static',
    [gRig('ParasolHub', 'Parasol tilt hub', 'rotate', 'x', [-24, 24], 'Tilts the center tabletop umbrella gimbal hub')],
    [gDet('CeramicTeaSet', 'Ceramic tea set', 'Glazed garden teapot and matching teacup saucers on the bistro table')],
    buildWroughtIronBistroTable,
  ),
  def(
    'slatted-teak-garden-bench',
    'static',
    [gRig('CushionBoxLid', 'Under-seat storage door', 'rotate', 'x', [0, 75], 'Drops open the front slatted under-seat cushion storage compartment')],
    [gDet('LinenSeatPad', 'Tufted linen seat pad', 'Tailored outdoor fabric seat cushion resting atop the slatted teak bench')],
    buildSlattedTeakGardenBench,
  ),
  def(
    'cantilever-patio-parasol',
    'static',
    [
      gRig('TiltArm', 'Cantilever tilt boom', 'rotate', 'x', [-16, 12], 'Tilts the cantilevered steel umbrella boom arm'),
      gRig('ParasolCanopy', 'Octagon sun canopy', 'rotate', 'y', [0, 360], 'Rotates the suspended eight-sided fabric umbrella canopy'),
    ],
    [gDet('BallastWeights', 'Sandbag ballast weights', 'Pair of canvas weighted ballast saddles draped over the slate cross base')],
    buildCantileverPatioParasol,
  ),
  def(
    'curved-arc-hammock-stand',
    'static',
    [gRig('HammockSling', 'Woven hammock sling', 'rotate', 'x', [-14, 14], 'Gently rocks the suspended woven cotton hammock cradle')],
    [gDet('BolsterPillow', 'Cotton bolster pillow', 'Cylindrical woven outdoor pillow resting inside the hammock bed')],
    buildCurvedArcHammockStand,
  ),
  def(
    'teak-poolside-chaise-lounger',
    'dynamic',
    [
      gRig('ReclineBack', 'Reclining backrest', 'rotate', 'x', [-24, 22], 'Adjusts the slatted teak lounger backrest recline angle'),
      gRig('DrinkTray', 'Sliding drink tray', 'slide', 'x', [0, 0.24], 'Slides the concealed hardwood cocktail tray out from under the deck'),
      gRig('RearLeftWheel', 'Rear-left wheel', 'rotate', 'x', [0, 360], 'Spins the left spoked hardwood transport wheel'),
      gRig('RearRightWheel', 'Rear-right wheel', 'rotate', 'x', [0, 360], 'Spins the right spoked hardwood transport wheel'),
    ],
    [gDet('RolledTowel', 'Rolled spa towel', 'Striped rolled cotton towel resting at the foot of the chaise lounger')],
    buildTeakPoolsideChaiseLounger,
  ),
  def(
    'terracotta-garden-chiminea',
    'static',
    [gRig('SparkDoor', 'Hinged spark door', 'rotate', 'y', [-88, 0], 'Swings open the wrought-iron barred hearth spark-guard door')],
    [gDet('ClayRainLid', 'Terracotta rain lid', 'Removable domed clay flue cover crowning the chimney neck')],
    buildTerracottaGardenChiminea,
  ),
  def(
    'stone-garden-fire-pit',
    'static',
    [gRig('GrillGrateArm', 'Swinging grill grate', 'rotate', 'y', [-70, 70], 'Pivots the cast-iron cooking grill grate across and clear of the fire bowl')],
    [gDet('SparkScreenDome', 'Spark-screen dome', 'Removable iron-and-copper mesh dome resting over the fire bowl')],
    buildStoneGardenFirePit,
  ),
  def(
    'picnic-table-umbrella-set',
    'static',
    [gRig('UmbrellaCanopy', 'Center sun umbrella', 'rotate', 'y', [0, 360], 'Spins the octagonal market sun umbrella above the plank tabletop')],
    [gDet('PicnicBasket', 'Woven picnic basket', 'Removable cloth-lined wicker picnic basket on the tabletop')],
    buildPicnicTableUmbrellaSet,
  ),
  def(
    'curved-stone-garden-bench',
    'static',
    [gRig('SundialMedallion', 'Bronze sundial inlay', 'rotate', 'y', [0, 360], 'Rotates the inlaid bronze compass and gnomon medallion on the bench crown')],
    [gDet('WoolThrowBlanket', 'Folded wool throw', 'Draped woven wool garden blanket resting on the left stone wing')],
    buildCurvedStoneGardenBench,
  ),
  def(
    'wicker-egg-hanging-chair',
    'static',
    [gRig('EggBasket', 'Hanging egg basket', 'rotate', 'x', [-14, 14], 'Gently swings the suspended teardrop rattan basket chair')],
    [gDet('TuftedCushions', 'Tufted cushion set', 'Plush seat, backrest, and headrest cushions nestled inside the egg shell')],
    buildWickerEggHangingChair,
  ),
  def(
    'solar-garden-path-lantern',
    'dynamic',
    [gRig('SolarCap', 'Hinged solar cap', 'rotate', 'x', [-68, 0], 'Tilts open the top patinated-copper solar cap for bulb maintenance')],
    [gDet('GroundCollar', 'Bronze ground collar', 'Removable decorative bolted lawn flange encircling the bollard base')],
    buildSolarGardenPathLantern,
  ),
  def(
    'patio-string-light-pole',
    'static',
    [gRig('BulbPendants', 'Festoon bulb pendants', 'rotate', 'z', [-14, 14], 'Sways the suspended Edison-style glass string-light bulbs in a breeze')],
    [gDet('BasePebbles', 'Decorative river pebbles', 'Smooth rounded garden pebbles arranged over the cedar planter soil')],
    buildPatioStringLightPole,
  ),
  def(
    'folding-teak-bistro-chair',
    'dynamic',
    [gRig('FoldingBack', 'Folding backrest', 'rotate', 'x', [-22, 18], 'Articulates the slatted teak folding backrest on its brass hinge pins')],
    [gDet('SeatCushion', 'Tied seat cushion', 'Tailored linen seat pad tied to the slatted teak bistro seat')],
    buildFoldingTeakBistroChair,
  ),
  def(
    'outdoor-serving-bar-trolley',
    'dynamic',
    [
      gRig('DropLeaf', 'Hinged drop-leaf', 'rotate', 'z', [-82, 0], 'Folds the slatted teak serving leaf down flush against the cart end'),
      gRig('LeftWheel', 'Left spoked wheel', 'rotate', 'z', [0, 360], 'Spins the left spoked hardwood serving trolley wheel'),
      gRig('RightWheel', 'Right spoked wheel', 'rotate', 'z', [0, 360], 'Spins the right spoked hardwood serving trolley wheel'),
    ],
    [gDet('IceBucket', 'Copper ice bucket', 'Hammered copper chilled beverage bucket resting on the upper slatted tray')],
    buildOutdoorServingBarTrolley,
  ),
  def(
    'outdoor-cushioned-daybed',
    'static',
    [
      gRig('BackrestBolster', 'Adjustable backrest bolster', 'rotate', 'x', [-26, 22], 'Tilts the wide padded daybed backrest bolster'),
      gRig('LeftDrape', 'Left corner drape', 'rotate', 'z', [-10, 10], 'Flutters the front-left pergola corner linen curtain'),
      gRig('RightDrape', 'Right corner drape', 'rotate', 'z', [-10, 10], 'Flutters the front-right pergola corner linen curtain'),
    ],
    [gDet('AccentPillows', 'Accent throw pillows', 'Trio of matte outdoor throw pillows resting on the daybed mattress')],
    buildOutdoorCushionedDaybed,
  ),
  def(
    'patio-radiant-heater-lamp',
    'static',
    [gRig('ServiceDoor', 'Cylinder service door', 'rotate', 'y', [0, 85], 'Swings open the lower propane cylinder access panel')],
    [gDet('WheelKit', 'Rear transport wheel kit', 'Removable bolted twin-wheel dolly axle at the rear base drum')],
    buildPatioRadiantHeaterLamp,
  ),
  def(
    'cast-iron-garden-side-table',
    'dynamic',
    [gRig('LazySusanTray', 'Lazy-susan tray', 'rotate', 'y', [0, 360], 'Rotates the hammered copper inset tabletop serving tray')],
    [gDet('CeramicPitcher', 'Glazed ceramic pitcher', 'Matte garden beverage pitcher resting on the rotating center tray')],
    buildCastIronGardenSideTable,
  ),
  def(
    'cedar-outdoor-storage-deck-box',
    'static',
    [gRig('DeckLid', 'Hinged plank lid', 'rotate', 'x', [-74, 0], 'Lifts the overhanging slatted cedar deck box lid open on stay struts')],
    [gDet('PadlockClasp', 'Brass padlock clasp', 'Removable wrought-iron front hasp and brushed-brass security padlock')],
    buildCedarOutdoorStorageDeckBox,
  ),
];
