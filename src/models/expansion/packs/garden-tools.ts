import type { DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import { gDet, gRig } from '../../kits/garden-grammar';
import {
  buildCedarPottingBench,
  buildCopperWateringCan,
  buildPushReelLawnMower,
  buildVintageGardenWheelbarrow,
  buildWheeledGardenHoseReel,
} from '../../kits/garden-tools-a';
import {
  buildBypassPruningShears,
  buildGardenHandTrowelSet,
  buildGardenToolRackStand,
  buildOakRainwaterBarrel,
  buildTumblingCompostDrum,
} from '../../kits/garden-tools-b';
import {
  buildBrassPressureSprayer,
  buildHarvestWickerGardenTrug,
  buildLongHandleHedgeShears,
  buildOscillatingLawnSprinkler,
  buildRollingGardenWorkSeat,
} from '../../kits/garden-tools-c';
import {
  buildFoldingGardenKneelerStool,
  buildGardenSeedPacketChest,
  buildOrchardTripodLadder,
  buildRotaryLawnSpreader,
  buildWoodenSoilSifterBench,
} from '../../kits/garden-tools-d';
import { gardenToolsMeta } from '../meta/garden-tools';

const metaById = new Map(gardenToolsMeta.map(item => [item.id, item]));

function def(
  id: string,
  physicsBody: 'static' | 'dynamic',
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly DetachablePartSpec[],
  build: ProceduralAssetDef['build'],
): ProceduralAssetDef {
  const m = metaById.get(id);
  if (!m) throw new Error(`Missing garden-tools metadata for "${id}".`);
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

export const gardenToolsPack: readonly ProceduralAssetDef[] = [
  def(
    'vintage-garden-wheelbarrow',
    'dynamic',
    [
      gRig('FrontWheel', 'Spoked iron-rimmed wheel', 'rotate', 'x', [0, 360], 'Spins the spoked wooden-and-iron front wheelbarrow wheel on its axle'),
    ],
    [gDet('SoilSack', 'Burlap soil sack & trowel', 'Cinched burlap compost sack with dark loam peak and tucked forged hand trowel')],
    buildVintageGardenWheelbarrow,
  ),
  def(
    'cedar-potting-bench',
    'static',
    [
      gRig('SoilBinCover', 'Sliding soil-bin cover', 'slide', 'x', [-0.36, 0], 'Slides the slatted cedar worktop cover leftward to open the galvanized soil sink'),
    ],
    [gDet('PotStack', 'Terracotta pot stack', 'Nested stack of matte terracotta nursery pots and seedling planter on the bench')],
    buildCedarPottingBench,
  ),
  def(
    'push-reel-lawn-mower',
    'dynamic',
    [
      gRig('CuttingReel', 'Helical cutting reel', 'rotate', 'x', [0, 360], 'Spins the five-blade helical forged-steel mower cylinder'),
      gRig('LeftWheel', 'Left cast-iron wheel', 'rotate', 'x', [0, 360], 'Spins the left spoked cast-iron drive wheel'),
      gRig('RightWheel', 'Right cast-iron wheel', 'rotate', 'x', [0, 360], 'Spins the right spoked cast-iron drive wheel'),
    ],
    [gDet('GrassCatcher', 'Canvas grass catcher', 'Removable wire-framed canvas clipping hopper hooked behind the mower')],
    buildPushReelLawnMower,
  ),
  def(
    'wheeled-garden-hose-reel',
    'dynamic',
    [
      gRig('HoseDrum', 'Cranked hose drum', 'rotate', 'x', [0, 360], 'Rotates the brass hose reel drum and coiled garden hose with its hand crank'),
    ],
    [gDet('SprayNozzle', 'Brass spray nozzle', 'Detachable solid-brass twist spray nozzle holstered on the upper handle rail')],
    buildWheeledGardenHoseReel,
  ),
  def(
    'copper-watering-can',
    'dynamic',
    [
      gRig('SpoutHead', 'Swiveling rose collar', 'rotate', 'z', [-35, 35], 'Rotates the brass spout collar and sprinkler head for angled pouring'),
    ],
    [gDet('WateringRose', 'Brass sprinkler rose', 'Detachable flared perforated brass watering rose head at the spout tip')],
    buildCopperWateringCan,
  ),
  def(
    'oak-rainwater-barrel',
    'static',
    [
      gRig('LeafScreenLid', 'Hinged leaf-screen lid', 'rotate', 'x', [-72, 0], 'Lifts the hinged wooden lid and recessed mesh leaf screen'),
      gRig('BrassSpigot', 'Brass spigot tap', 'rotate', 'y', [0, 90], 'Turns the lower satin-brass rainwater bibcock handle'),
    ],
    [gDet('OverflowPipe', 'Overflow diverter pipe', 'Detachable copper overflow elbow and downspout diverter pipe on the barrel shoulder')],
    buildOakRainwaterBarrel,
  ),
  def(
    'tumbling-compost-drum',
    'static',
    [
      gRig('CompostDrum', 'Rotating compost drum', 'rotate', 'x', [0, 360], 'Tumbles the ribbed octagonal dual-chamber compost barrel on its axle'),
      gRig('LoadingHatch', 'Sliding loading hatch', 'slide', 'x', [-0.26, 0], 'Slides the ribbed chamber access door across the upper drum facet'),
    ],
    [gDet('HarvestTray', 'Compost harvest tray', 'Removable low garden catch tub resting beneath the drum to collect finished compost')],
    buildTumblingCompostDrum,
  ),
  def(
    'garden-tool-rack-stand',
    'static',
    [
      gRig('HoseHook', 'Hinged side hose hook', 'rotate', 'y', [-75, 0], 'Swings the forged iron side hose and cord hanger bracket outward'),
    ],
    [gDet('KneelingPad', 'Foam kneeling pad', 'Detachable cushioned garden kneeling mat leaned against the tool rack base')],
    buildGardenToolRackStand,
  ),
  def(
    'garden-hand-trowel-set',
    'dynamic',
    [
      gRig('CarryHandle', 'Pivoting oak handle', 'rotate', 'x', [-38, 38], 'Tilts the central turned-oak caddy carrying handle forward and back'),
    ],
    [gDet('TwineSpool', 'Jute twine spool', 'Detachable natural garden jute twine bobbin seated on the caddy spindle')],
    buildGardenHandTrowelSet,
  ),
  def(
    'bypass-pruning-shears',
    'dynamic',
    [
      gRig('CuttingJaw', 'Articulated bypass jaw', 'rotate', 'z', [0, 24], 'Opens and closes the curved forged-steel bypass pruning blade jaw'),
    ],
    [gDet('BeltHolster', 'Leather belt holster', 'Detachable stitched saddle-leather secateur belt sheath resting on the cradle')],
    buildBypassPruningShears,
  ),
  def(
    'long-handle-hedge-shears',
    'dynamic',
    [
      gRig('ShearBlade', 'Pivoting shear blade', 'rotate', 'z', [-16, 0], 'Opens the articulated wavy-edge right hedge shear blade and ash handle'),
    ],
    [gDet('SharpeningStone', 'Honing whetstone', 'Detachable dual-grit oilstone seated in the front tray of the timber stand')],
    buildLongHandleHedgeShears,
  ),
  def(
    'oscillating-lawn-sprinkler',
    'dynamic',
    [
      gRig('SprayBar', 'Oscillating spray bar', 'rotate', 'x', [-46, 46], 'Sweeps the perforated arched brass spray tube back and forth'),
    ],
    [gDet('CleaningPin', 'Nozzle cleaning pin', 'Detachable knurled brass end-cap thumbscrew and jet clearing needle')],
    buildOscillatingLawnSprinkler,
  ),
  def(
    'rolling-garden-work-seat',
    'dynamic',
    [
      gRig('TractorSeat', 'Swiveling tractor seat', 'rotate', 'y', [-180, 180], 'Swivels the contoured steel tractor seat atop the central spindle'),
      gRig('FrontLeftWheel', 'Front-left tire', 'rotate', 'x', [0, 360], 'Spins the front-left pneumatic garden trolley wheel'),
      gRig('FrontRightWheel', 'Front-right tire', 'rotate', 'x', [0, 360], 'Spins the front-right pneumatic garden trolley wheel'),
    ],
    [gDet('DrinkPouch', 'Canvas drink pouch', 'Detachable waxed-canvas side beverage and tool pouch clipped to the frame')],
    buildRollingGardenWorkSeat,
  ),
  def(
    'harvest-wicker-garden-trug',
    'dynamic',
    [
      gRig('TrugHandle', 'Bentwood carry handle', 'rotate', 'z', [-12, 12], 'Gently tilts the steam-bent sweet-chestnut center carrying handle'),
    ],
    [gDet('HarvestBundle', 'Vegetables & herbs bundle', 'Detachable fresh garden tomatoes, carrots, and tied herb sprigs nested in the trug')],
    buildHarvestWickerGardenTrug,
  ),
  def(
    'brass-pressure-sprayer',
    'dynamic',
    [
      gRig('PumpPlunger', 'Top T-pump plunger', 'slide', 'y', [0, 0.095], 'Reciprocates the brass pressure-pump shaft and T-handle up and down'),
    ],
    [gDet('ShoulderStrap', 'Leather shoulder strap', 'Detachable webbed leather carry strap and brass buckle clipped to the tank rings')],
    buildBrassPressureSprayer,
  ),
  def(
    'garden-seed-packet-chest',
    'static',
    [
      gRig('ChestLid', 'Hinged chest lid', 'rotate', 'x', [-88, 0], 'Lifts the hinged oak lid to reveal the divided seed-packet catalog lanes'),
    ],
    [gDet('SeedTools', 'Dibber & marker pencil', 'Detachable turned wooden planting dibber and hexagonal garden label pencil')],
    buildGardenSeedPacketChest,
  ),
  def(
    'rotary-lawn-spreader',
    'dynamic',
    [
      gRig('SpinnerDisc', 'Broadcast spinner disc', 'rotate', 'y', [0, 360], 'Spins the finned broadcast seed impeller disc beneath the hopper'),
      gRig('RainCover', 'Hinged rain cover', 'rotate', 'x', [-76, 0], 'Lifts the hinged hopper weather cover upward for refilling'),
    ],
    [gDet('FlowGauge', 'Flow-rate gauge plate', 'Detachable etched brass spreader calibration plate mounted on the handle crossbar')],
    buildRotaryLawnSpreader,
  ),
  def(
    'wooden-soil-sifter-bench',
    'static',
    [
      gRig('SifterTray', 'Sliding mesh sifter tray', 'slide', 'x', [-0.14, 0.14], 'Slides the framed wire-mesh riddle screen back and forth along the trestle rails'),
    ],
    [gDet('SoilScoop', 'Galvanized hand scoop', 'Detachable metal compost hand scoop resting on the lower trestle ledge')],
    buildWoodenSoilSifterBench,
  ),
  def(
    'folding-garden-kneeler-stool',
    'dynamic',
    [
      gRig('LeftLeg', 'Left folding side rail', 'rotate', 'z', [-56, 0], 'Folds the left tubular assist-handle leg inward over the padded seat'),
      gRig('RightLeg', 'Right folding side rail', 'rotate', 'z', [0, 56], 'Folds the right tubular assist-handle leg inward over the padded seat'),
    ],
    [gDet('ToolPockets', 'Canvas side tool pockets', 'Detachable waxed-canvas multi-pocket tool apron hung from the side rail')],
    buildFoldingGardenKneelerStool,
  ),
  def(
    'orchard-tripod-ladder',
    'static',
    [
      gRig('RearPole', 'Pivoting rear tripod pole', 'rotate', 'x', [-14, 12], 'Adjusts the pitch angle of the hinged rear ash support leg'),
    ],
    [gDet('FruitBucket', 'Hanging fruit bucket', 'Detachable orchard harvest pail filled with apples hanging from a rung hook')],
    buildOrchardTripodLadder,
  ),
];
