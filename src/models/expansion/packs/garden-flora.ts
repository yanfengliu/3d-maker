import type { DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import {
  buildCedarRaisedGardenBed,
  buildClimbingRoseObelisk,
  buildSpiralBoxwoodTopiary,
  buildTerracottaTieredPlanter,
  buildWroughtIronFlowerCart,
} from '../../kits/garden-flora-a';
import {
  buildCitrusOrangeryTub,
  buildHangingFernShepherdStand,
  buildHydrangeaPlanterTrough,
  buildMediterraneanOliveUrn,
  buildSunflowerLatticePlanter,
} from '../../kits/garden-flora-b';
import {
  buildJapaneseMaplePlanter,
  buildLavenderBarrelPlanter,
  buildSucculentRockeryDish,
  buildVerticalHerbWallRack,
  buildWisteriaPatioPlanter,
} from '../../kits/garden-flora-c';
import {
  buildBambooPrivacyPlanter,
  buildOrnamentalGrassPlanter,
  buildPumpkinPatchMound,
  buildStrawberryClayTower,
  buildTulipWindowboxStand,
} from '../../kits/garden-flora-d';
import { gDet, gRig } from '../../kits/garden-grammar';
import { gardenFloraMeta } from '../meta/garden-flora';

const metaById = new Map(gardenFloraMeta.map(item => [item.id, item]));

function def(
  id: string,
  physicsBody: 'static' | 'dynamic',
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly DetachablePartSpec[],
  build: ProceduralAssetDef['build'],
): ProceduralAssetDef {
  const m = metaById.get(id);
  if (!m) throw new Error(`Missing garden-flora metadata for "${id}".`);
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

export const gardenFloraPack: readonly ProceduralAssetDef[] = [
  def(
    'terracotta-tiered-planter',
    'static',
    [gRig('HerbTurret', 'Upper herb turret', 'rotate', 'y', [0, 360], 'Rotates the upper terracotta herb crown bowl on its central spindle')],
    [gDet('ClaySaucer', 'Terracotta drip saucer', 'Removable scalloped terracotta base catch saucer')],
    buildTerracottaTieredPlanter,
  ),
  def(
    'cedar-raised-garden-bed',
    'static',
    [
      gRig('ColdGuardRim', 'Cold-guard rim', 'rotate', 'x', [-58, 0], 'Lifts the rear-hinged cedar perimeter cold-guard frame upward'),
      gRig('VegetableTops', 'Leafy vegetable tops', 'rotate', 'z', [-7, 7], 'Sways the leafy kale, lettuce, and carrot rows in a garden breeze'),
    ],
    [gDet('PlantMarkers', 'Wooden plant markers', 'Row of angled cedar-and-slate vegetable row labels')],
    buildCedarRaisedGardenBed,
  ),
  def(
    'spiral-boxwood-topiary',
    'static',
    [gRig('TopiarySpiral', 'Spiral boxwood topiary', 'rotate', 'z', [-7, 7], 'Gently sways the helically sheared evergreen boxwood topiary')],
    [gDet('TerracottaCollar', 'Terracotta soil collar', 'Removable decorative clay collar nestled around the urn mouth')],
    buildSpiralBoxwoodTopiary,
  ),
  def(
    'wrought-iron-flower-cart',
    'dynamic',
    [
      gRig('LeftWheel', 'Left spoked wheel', 'rotate', 'z', [0, 360], 'Spins the left wrought-iron spoked flower cart wheel'),
      gRig('RightWheel', 'Right spoked wheel', 'rotate', 'z', [0, 360], 'Spins the right wrought-iron spoked flower cart wheel'),
    ],
    [gDet('ChalkboardSign', 'Chalkboard price sign', 'Removable wooden chalkboard sign mounted on the front cart rail')],
    buildWroughtIronFlowerCart,
  ),
  def(
    'climbing-rose-obelisk',
    'static',
    [gRig('RoseCrown', 'Climbing rose crown', 'rotate', 'z', [-7, 7], 'Sways the flowering climbing rose crown atop the obelisk')],
    [gDet('FinialSphere', 'Turned finial sphere', 'Removable brass-and-cedar finial sphere capping the obelisk peak')],
    buildClimbingRoseObelisk,
  ),
  def(
    'hanging-fern-shepherd-stand',
    'static',
    [
      gRig('LeftFernBasket', 'Left fern basket', 'rotate', 'z', [-11, 11], 'Swings the left suspended coir fern basket beneath the crook'),
      gRig('RightFernBasket', 'Right fern basket', 'rotate', 'z', [-11, 11], 'Swings the right suspended coir fern basket beneath the crook'),
    ],
    [gDet('WateringTag', 'Brass watering tag', 'Removable engraved brass botanical care tag hanging on the iron post')],
    buildHangingFernShepherdStand,
  ),
  def(
    'mediterranean-olive-urn',
    'static',
    [gRig('OliveCanopy', 'Olive tree canopy', 'rotate', 'z', [-6, 6], 'Gently sways the silvery-green Mediterranean olive foliage crown')],
    [gDet('DripDish', 'Clay drip dish', 'Removable round terracotta catch dish cradling the amphora base')],
    buildMediterraneanOliveUrn,
  ),
  def(
    'hydrangea-planter-trough',
    'static',
    [gRig('HydrangeaBlooms', 'Hydrangea bloom cluster', 'rotate', 'x', [-7, 7], 'Sways the lush hydrangea flower heads and broad foliage')],
    [gDet('BronzePlaques', 'Corner bronze plaques', 'Four antique bronze relief corner medallions on the limestone trough')],
    buildHydrangeaPlanterTrough,
  ),
  def(
    'sunflower-lattice-planter',
    'static',
    [gRig('SunflowerStalks', 'Sunflower stalks', 'rotate', 'x', [-6, 8], 'Nods the tall golden sunflower stalks in front of the diamond lattice')],
    [gDet('SeedBox', 'Side seed-packet box', 'Removable lidded cedar seed box mounted on the right planter cheek')],
    buildSunflowerLatticePlanter,
  ),
  def(
    'citrus-orangery-tub',
    'static',
    [
      gRig('RootCheckPanel', 'Hinged root-check panel', 'rotate', 'x', [0, 52], 'Swings open the slatted front Versailles orangery inspection panel'),
      gRig('CitrusCrown', 'Lemon tree crown', 'rotate', 'z', [-6, 6], 'Sways the evergreen lemon tree canopy and hanging fruit'),
    ],
    [gDet('CornerPlates', 'Brass corner plates', 'Set of satin-brass L-strap corner reinforcement plates on the posts')],
    buildCitrusOrangeryTub,
  ),
  def(
    'succulent-rockery-dish',
    'dynamic',
    [gRig('DishPedestal', 'Rotating dish pedestal', 'rotate', 'y', [0, 360], 'Rotates the carved alpine succulent stone bowl on its plinth')],
    [gDet('FrogCharm', 'Bronze frog charm', 'Miniature sculpted bronze garden frog nestled on a flat pebble')],
    buildSucculentRockeryDish,
  ),
  def(
    'lavender-barrel-planter',
    'static',
    [gRig('LavenderSpikes', 'Lavender flower spikes', 'rotate', 'z', [-8, 8], 'Sways the overflowing purple lavender spikes in the breeze')],
    [gDet('StakeSign', 'Wooden stake sign', 'Removable rustic wooden botanical marker stake in the soil')],
    buildLavenderBarrelPlanter,
  ),
  def(
    'vertical-herb-wall-rack',
    'dynamic',
    [
      gRig('RearLeg', 'Hinged rear support leg', 'rotate', 'x', [-14, 10], 'Adjusts the stance angle of the hinged cedar A-frame rear leg'),
      gRig('TopTrough', 'Top herb trough', 'rotate', 'x', [-14, 18], 'Tilts the upper galvanized-steel herb trough toward sunlight'),
      gRig('MidTrough', 'Middle herb trough', 'rotate', 'x', [-14, 18], 'Tilts the middle galvanized-steel herb trough toward sunlight'),
      gRig('LowTrough', 'Lower herb trough', 'rotate', 'x', [-14, 18], 'Tilts the lower galvanized-steel herb trough toward sunlight'),
    ],
    [gDet('CopperLabels', 'Copper herb labels', 'Three hammered-copper herb plaques mounted along the right cedar post')],
    buildVerticalHerbWallRack,
  ),
  def(
    'wisteria-patio-planter',
    'static',
    [gRig('WisteriaRacemes', 'Wisteria blossom canopy', 'rotate', 'x', [-8, 8], 'Sways the draped purple wisteria racemes under the pergola')],
    [gDet('DripTray', 'Ceramic drip tray', 'Removable glazed ceramic base drip tray beneath the planter feet')],
    buildWisteriaPatioPlanter,
  ),
  def(
    'japanese-maple-planter',
    'static',
    [gRig('MapleCanopy', 'Crimson maple canopy', 'rotate', 'z', [-6, 6], 'Gently sways the layered crimson Japanese maple foliage clouds')],
    [gDet('MossRocks', 'Moss-stone rocks', 'Trio of mossy zen granite boulders resting on the planter soil')],
    buildJapaneseMaplePlanter,
  ),
  def(
    'strawberry-clay-tower',
    'dynamic',
    [gRig('JarPlinth', 'Rotating strawberry jar', 'rotate', 'y', [0, 360], 'Rotates the multi-pocket terracotta strawberry jar on its plinth')],
    [gDet('ClayCrownLid', 'Terracotta crown lid', 'Removable domed clay frost-guard crown cap atop the jar mouth')],
    buildStrawberryClayTower,
  ),
  def(
    'bamboo-privacy-planter',
    'static',
    [gRig('BambooCulms', 'Bamboo culm screen', 'rotate', 'z', [-6, 6], 'Sways the tall segmented bamboo stalks and feathery leaves')],
    [gDet('BrassStrip', 'Front brass inlay strip', 'Removable brushed-brass horizontal accent bar across the planter fascia')],
    buildBambooPrivacyPlanter,
  ),
  def(
    'pumpkin-patch-mound',
    'static',
    [gRig('SquashLeaves', 'Broad squash leaves', 'rotate', 'z', [-7, 7], 'Sways the broad autumn pumpkin leaves above the mulched mound')],
    [gDet('HarvestCrate', 'Wooden harvest crate', 'Removable slatted cedar harvest crate filled with mini gourds')],
    buildPumpkinPatchMound,
  ),
  def(
    'ornamental-grass-planter',
    'static',
    [gRig('GrassPlumes', 'Fountain grass plumes', 'rotate', 'z', [-9, 9], 'Waves the arched fountain grass blades and tall feathery seed plumes')],
    [gDet('RiverStoneBorder', 'River-stone border', 'Removable ring of smooth river pebbles bordering the corten planter soil')],
    buildOrnamentalGrassPlanter,
  ),
  def(
    'tulip-windowbox-stand',
    'static',
    [gRig('TulipBlooms', 'Spring tulip blooms', 'rotate', 'x', [-8, 8], 'Sways the cupped spring tulip flowers and strap leaves')],
    [gDet('WateringBulb', 'Glass watering bulb', 'Removable hand-blown glass watering globe tucked into the soil')],
    buildTulipWindowboxStand,
  ),
];
