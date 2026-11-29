import type { DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import { gDet, gRig } from '../../kits/garden-grammar';
import {
  buildArchedRoseArbor,
  buildColdFramePropagator,
  buildGardenPergolaArchway,
  buildGardenPottingShed,
  buildOctagonalGardenGazebo,
} from '../../kits/garden-structures-a';
import {
  buildArchedGardenFootbridge,
  buildCircularMoonGateWall,
  buildLatticePrivacyScreen,
  buildWhitePicketGardenGate,
  buildWroughtIronGardenGate,
} from '../../kits/garden-structures-b';
import {
  buildBambooGardenFence,
  buildDryStoneGardenWall,
  buildGardenFlagstoneSteps,
  buildGlassClocheBellJar,
  buildMiniLeanToGreenhouse,
} from '../../kits/garden-structures-c';
import {
  buildGardenCompostBayEnclosure,
  buildGardenLathShadeHouse,
  buildIronGazeboBirdcageArch,
  buildRaisedDeckPlanterCorner,
  buildStoneGardenPillarLamp,
} from '../../kits/garden-structures-d';
import { gardenStructuresMeta } from '../meta/garden-structures';

const metaById = new Map(gardenStructuresMeta.map(item => [item.id, item]));

function def(
  id: string,
  physicsBody: 'static' | 'dynamic',
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly DetachablePartSpec[],
  build: ProceduralAssetDef['build'],
): ProceduralAssetDef {
  const m = metaById.get(id);
  if (!m) throw new Error(`Missing garden-structures metadata for "${id}".`);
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

export const gardenStructuresPack: readonly ProceduralAssetDef[] = [
  def(
    'octagonal-garden-gazebo',
    'static',
    [gRig('Weathervane', 'Copper weathervane', 'rotate', 'y', [-180, 180], 'Spins the rooftop copper arrow weathervane into the breeze')],
    [gDet('HangingLantern', 'Hanging ceiling lantern', 'Suspended bronze-and-copper hexagonal lantern hanging beneath the gazebo ceiling')],
    buildOctagonalGardenGazebo,
  ),
  def(
    'arched-rose-arbor',
    'static',
    [gRig('RoseVineCanopy', 'Climbing rose canopy', 'rotate', 'x', [-8, 8], 'Gently sways the flowering rose vine canopy along the arbor arch')],
    [gDet('WelcomePlaque', 'Carved welcome plaque', 'Suspended timber garden nameplate hung beneath the front arch keystone')],
    buildArchedRoseArbor,
  ),
  def(
    'garden-potting-shed',
    'static',
    [
      gRig('DutchDoorTop', 'Upper Dutch door', 'rotate', 'y', [0, 88], 'Swings open the glazed upper half of the Dutch shed door'),
      gRig('DutchDoorBottom', 'Lower Dutch door', 'rotate', 'y', [0, 82], 'Swings open the lower batten half of the Dutch shed door'),
      gRig('CasementWindow', 'Side casement window', 'rotate', 'z', [0, 48], 'Tilts open the top-hinged side shed casement window'),
    ],
    [gDet('WallToolRack', 'Exterior wall tool rack', 'Mounted side timber rack holding a garden trowel, cultivator rake, and twine coil')],
    buildGardenPottingShed,
  ),
  def(
    'cold-frame-propagator',
    'static',
    [
      gRig('LeftSashLid', 'Left glazed sash lid', 'rotate', 'x', [-56, 0], 'Lifts the left sloped cedar-and-glass propagation lid'),
      gRig('RightSashLid', 'Right glazed sash lid', 'rotate', 'x', [-56, 0], 'Lifts the right sloped cedar-and-glass propagation lid'),
    ],
    [gDet('ThermometerStrip', 'Brass thermometer strip', 'Removable side-mounted brass-and-enamel soil climate thermometer')],
    buildColdFramePropagator,
  ),
  def(
    'garden-pergola-archway',
    'static',
    [gRig('SunshadeLouvers', 'Louvered sunshade slats', 'rotate', 'x', [-38, 38], 'Tilts the overhead cedar louver array to regulate sunlight')],
    [gDet('PlanterHooks', 'Hanging planter hooks', 'Four forged wrought-iron curved basket hooks bolted to the inner pergola posts')],
    buildGardenPergolaArchway,
  ),
  def(
    'white-picket-garden-gate',
    'static',
    [gRig('GardenGate', 'Swinging picket gate', 'rotate', 'y', [0, 92], 'Swings open the arched cottage picket walkway gate')],
    [gDet('CopperPostCaps', 'Copper post caps', 'Four hammered pyramidal copper cap finials crowning the fence and gate posts')],
    buildWhitePicketGardenGate,
  ),
  def(
    'circular-moon-gate-wall',
    'static',
    [gRig('BambooAccent', 'Swaying bamboo cluster', 'rotate', 'z', [-7, 7], 'Gently sways the courtyard bamboo stalks beside the moon portal')],
    [gDet('WallLantern', 'Courtyard wall lantern', 'Mounted iron-and-bronze pagoda garden lantern on the right stucco pier')],
    buildCircularMoonGateWall,
  ),
  def(
    'arched-garden-footbridge',
    'static',
    [
      gRig('FrontLantern', 'Front side lantern', 'rotate', 'x', [-14, 14], 'Sways the hanging bronze lantern suspended from the front bridge post'),
      gRig('RearLantern', 'Rear side lantern', 'rotate', 'x', [-14, 14], 'Sways the hanging bronze lantern suspended from the rear bridge post'),
    ],
    [gDet('PostFinials', 'Bronze post finials', 'Eight turned satin-bronze acorn cap finials crowning the bridge handrail posts')],
    buildArchedGardenFootbridge,
  ),
  def(
    'wrought-iron-garden-gate',
    'static',
    [
      gRig('LeftGateLeaf', 'Left iron gate leaf', 'rotate', 'y', [-90, 0], 'Swings open the left scrolled wrought-iron garden gate leaf'),
      gRig('RightGateLeaf', 'Right iron gate leaf', 'rotate', 'y', [0, 90], 'Swings open the right scrolled wrought-iron garden gate leaf'),
    ],
    [gDet('PierStoneUrns', 'Carved stone pier urns', 'Pair of fluted limestone garden urns with greenery atop the gate piers')],
    buildWroughtIronGardenGate,
  ),
  def(
    'lattice-privacy-screen',
    'dynamic',
    [
      gRig('LeftWingPanel', 'Left trellis wing', 'rotate', 'y', [-48, 22], 'Folds the left hinged diamond-lattice cedar wing panel'),
      gRig('RightWingPanel', 'Right trellis wing', 'rotate', 'y', [-22, 48], 'Folds the right hinged diamond-lattice cedar wing panel'),
    ],
    [gDet('IvyGarlands', 'Trailing ivy garlands', 'Removable botanical ivy vine swag draped along the center screen crest')],
    buildLatticePrivacyScreen,
  ),
  def(
    'dry-stone-garden-wall',
    'static',
    [gRig('WallLanternBracket', 'Pivoting wall lantern', 'rotate', 'y', [-48, 48], 'Pivots the wrought-iron wall lantern bracket across the fieldstone face')],
    [gDet('TerracottaPots', 'Terracotta pot pair', 'Pair of planted terracotta herb and flower pots seated atop the wall coping')],
    buildDryStoneGardenWall,
  ),
  def(
    'glass-cloche-bell-jar',
    'dynamic',
    [gRig('TopVentDome', 'Hinged top vent dome', 'rotate', 'x', [-52, 0], 'Tilts open the hexagonal cast-iron top ventilation cap')],
    [gDet('BrassLiftRing', 'Brass lift ring', 'Removable turned satin-brass circular carry ring atop the vent dome')],
    buildGlassClocheBellJar,
  ),
  def(
    'mini-lean-to-greenhouse',
    'static',
    [
      gRig('LeftGlassDoor', 'Left glazed door', 'rotate', 'y', [-90, 0], 'Swings open the left cedar-and-glass greenhouse door'),
      gRig('RightGlassDoor', 'Right glazed door', 'rotate', 'y', [0, 90], 'Swings open the right cedar-and-glass greenhouse door'),
      gRig('RoofVentSash', 'Tilting roof vent sash', 'rotate', 'x', [-42, 0], 'Lifts the sloped glazed lean-to roof vent sash'),
    ],
    [gDet('HerbTray', 'Potted herb tray', 'Removable cedar propagation tray holding three terracotta herb pots')],
    buildMiniLeanToGreenhouse,
  ),
  def(
    'garden-flagstone-steps',
    'static',
    [gRig('LanternHood', 'Step lantern hood', 'rotate', 'x', [-38, 16], 'Tilts the curved bronze glare hood atop the embedded step path lantern')],
    [gDet('BorderThyme', 'Border thyme tufts', 'Creeping culinary thyme cushions and blossoms tucked along the stone curbs')],
    buildGardenFlagstoneSteps,
  ),
  def(
    'bamboo-garden-fence',
    'static',
    [gRig('WicketDoor', 'Bamboo wicket door', 'rotate', 'y', [0, 90], 'Swings open the lashed bamboo garden wicket gate')],
    [gDet('HempTies', 'Black hemp ties', 'Traditional shuro-nawa black palm-fiber tie knots wrapping the bamboo rails')],
    buildBambooGardenFence,
  ),
  def(
    'garden-lath-shade-house',
    'static',
    [gRig('BattenDoor', 'Swinging batten door', 'rotate', 'y', [0, 92], 'Swings open the slatted cedar shade-house entry door')],
    [gDet('PlantFlats', 'Nursery fern flats', 'Four cedar propagation flats overflowing with young shade-house ferns')],
    buildGardenLathShadeHouse,
  ),
  def(
    'iron-gazebo-birdcage-arch',
    'static',
    [gRig('LeafFinial', 'Rotating iron leaf finial', 'rotate', 'y', [-180, 180], 'Spins the sculpted wrought-iron botanical leaf finial atop the dome')],
    [gDet('VineWreaths', 'Hanging vine wreaths', 'Pair of circular ivy-and-blossom botanical wreaths hung on the front bays')],
    buildIronGazeboBirdcageArch,
  ),
  def(
    'stone-garden-pillar-lamp',
    'static',
    [gRig('LanternDoor', 'Hinged lantern glass door', 'rotate', 'y', [0, 95], 'Swings open the front glazed bronze carriage lantern door')],
    [gDet('NumberPlaque', 'Bronze number plaque', 'Removable cast-bronze estate house-number plate mounted on the pier shaft')],
    buildStoneGardenPillarLamp,
  ),
  def(
    'raised-deck-planter-corner',
    'static',
    [gRig('StorageSeatLid', 'Hinged storage seat lid', 'rotate', 'x', [-62, 0], 'Lifts the slatted rear cedar bench seat lid to access deck storage')],
    [gDet('FloorCushions', 'Outdoor bench cushions', 'Weather-resistant upholstered seat pad and throw pillows on the side bench')],
    buildRaisedDeckPlanterCorner,
  ),
  def(
    'garden-compost-bay-enclosure',
    'static',
    [
      gRig('FrontDropSlat', 'Sliding front drop-slat', 'slide', 'y', [0, 0.30], 'Slides the upper center cedar compost drop-slat vertically out of its channel'),
      gRig('RainLid', 'Hinged top rain lid', 'rotate', 'x', [-62, 0], 'Lifts the sloped cedar weather lid covering the finishing compost bay'),
    ],
    [gDet('TemperatureProbe', 'Compost temperature dial', 'Removable stainless-and-brass compost core thermometer mounted on the center post')],
    buildGardenCompostBayEnclosure,
  ),
];
