import type { DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import { gDet, gRig } from '../../kits/garden-grammar';
import {
  buildBambooShishiOdoshiBasin,
  buildCarvedStoneBirdbath,
  buildCottagePostBirdhouse,
  buildLangstrothGardenBeehive,
  buildTieredRockGardenCascade,
} from '../../kits/garden-wildlife-a';
import {
  buildBrassArmillarySundial,
  buildClassicGardenGnomeStatue,
  buildGardenInsectBeeHotel,
  buildHangingCopperBirdFeeder,
  buildJapaneseYukimiLantern,
} from '../../kits/garden-wildlife-b';
import {
  buildGardenBoxTortoise,
  buildGardenHedgehogForager,
  buildGardenPondFrogLilypad,
  buildGardenRobinPostPerch,
  buildMonarchButterflyFeeder,
} from '../../kits/garden-wildlife-c';
import {
  buildCopperGardenWeathervane,
  buildCopperGardenWindChime,
  buildGazingGlobePedestal,
  buildWallLionWaterSpitter,
  buildWoodenGardenDuckDecoy,
} from '../../kits/garden-wildlife-d';
import { gardenWildlifeWaterMeta } from '../meta/garden-wildlife-water';

const metaById = new Map(gardenWildlifeWaterMeta.map(item => [item.id, item]));

function def(
  id: string,
  physicsBody: 'static' | 'dynamic',
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly DetachablePartSpec[],
  build: ProceduralAssetDef['build'],
): ProceduralAssetDef {
  const m = metaById.get(id);
  if (!m) throw new Error(`Missing garden-wildlife-water metadata for "${id}".`);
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

export const gardenWildlifeWaterPack: readonly ProceduralAssetDef[] = [
  def(
    'carved-stone-birdbath',
    'static',
    [
      gRig('WaterRipples', 'Rippling water surface', 'rotate', 'y', [0, 360], 'Rotates concentric water shimmer ripples inside the carved limestone basin'),
      gRig('PerchedBird', 'Perched bronze songbird', 'rotate', 'y', [-36, 36], 'Pivots the perched bronze songbird along the scalloped basin rim'),
    ],
    [gDet('MossCluster', 'Mossy rim cluster', 'Velvet cushion moss and trailing ivy sprig resting on the rear limestone rim')],
    buildCarvedStoneBirdbath,
  ),
  def(
    'langstroth-garden-beehive',
    'static',
    [gRig('RoofLid', 'Hinged copper roof lid', 'rotate', 'x', [-58, 0], 'Lifts the copper-clad gabled telescoping roof lid for hive inspection')],
    [gDet('HoneyFrame', 'Removable honey frame', 'Cedar Langstroth comb frame resting beside the slatted beehive stand')],
    buildLangstrothGardenBeehive,
  ),
  def(
    'cottage-post-birdhouse',
    'static',
    [gRig('CleanoutDoor', 'Side cleanout door', 'rotate', 'y', [0, 95], 'Swings open the hinged cedar side cleanout door for seasonal nesting care')],
    [gDet('PredatorGuard', 'Predator guard collar', 'Conical copper predator baffle collar mounted cleanly around the cedar post')],
    buildCottagePostBirdhouse,
  ),
  def(
    'bamboo-shishi-odoshi-basin',
    'static',
    [gRig('BambooClapper', 'Seesawing bamboo clapper', 'rotate', 'x', [-24, 22], 'Tips the water-filled shishi-odoshi bamboo tube forward and knocks back')],
    [gDet('WaterLadle', 'Wooden water ladle', 'Traditional cedar hishaku ladle resting across the granite tsukubai rim')],
    buildBambooShishiOdoshiBasin,
  ),
  def(
    'tiered-rock-garden-cascade',
    'static',
    [gRig('WaterRipples', 'Catch-pool water ripples', 'rotate', 'y', [0, 360], 'Rotates animated concentric splash ripples across the lower pebble catch pool')],
    [gDet('FernCluster', 'Woodland fern tuft', 'Rooted arching garden fern fronds nestled on the mossy cascade boulder shoulder')],
    buildTieredRockGardenCascade,
  ),
  def(
    'brass-armillary-sundial',
    'static',
    [gRig('EquatorialRing', 'Equatorial ring & gnomon', 'rotate', 'y', [0, 360], 'Rotates the graduated inner celestial equatorial ring and polar arrow gnomon')],
    [gDet('PlinthPlaque', 'Bronze plinth plaque', 'Engraved dedication plaque mounted on the front face of the octagonal plinth')],
    buildBrassArmillarySundial,
  ),
  def(
    'japanese-yukimi-lantern',
    'static',
    [gRig('LanternCap', 'Snow-viewing roof cap', 'rotate', 'z', [-14, 14], 'Gently tilts the wide hexagonal granite yukimi snow-viewing umbrella cap')],
    [gDet('MossCap', 'Velvet moss cushions', 'Damp velvet garden moss clusters resting along the hexagonal granite ledge')],
    buildJapaneseYukimiLantern,
  ),
  def(
    'hanging-copper-bird-feeder',
    'static',
    [
      gRig('FeederBody', 'Swinging gazebo feeder', 'rotate', 'z', [-12, 12], 'Sways the suspended hexagonal cedar-and-copper gazebo feeder in the breeze'),
      gRig('RefillCap', 'Hinged copper refill cap', 'rotate', 'x', [-42, 0], 'Tilts the conical copper pavilion roof open to refill the seed hopper'),
    ],
    [gDet('SeedTray', 'Perimeter seed tray', 'Removable hexagonal wooden perch rail and seed tray encircling the feeder base')],
    buildHangingCopperBirdFeeder,
  ),
  def(
    'garden-insect-bee-hotel',
    'static',
    [gRig('InspectionShutter', 'Side inspection shutter', 'rotate', 'y', [0, 92], 'Swings open the hinged cedar observation shutter on the right cheek')],
    [gDet('RoofCrown', 'Carved ridge crown', 'Decorative dark timber and spun-copper finial crest atop the gabled roof ridge')],
    buildGardenInsectBeeHotel,
  ),
  def(
    'classic-garden-gnome-statue',
    'dynamic',
    [gRig('LanternArm', 'Bobbing lantern arm', 'rotate', 'x', [-22, 18], 'Bobs the gnome right arm carrying a warm glowing miniature garden lantern')],
    [gDet('MushroomStool', 'Spotted mushroom stool', 'Painted ceramic spotted toadstool resting beside the gnome on the turf disc')],
    buildClassicGardenGnomeStatue,
  ),
  def(
    'garden-hedgehog-forager',
    'dynamic',
    [gRig('HedgehogHead', 'Snuffing head & snout', 'rotate', 'x', [-14, 16], 'Nods and snuffs the woodland hedgehog pointed snout up and down')],
    [gDet('OakLeaves', 'Fallen oak leaves', 'Cluster of autumn russet oak leaves nestled beside the hedgehog on mossy turf')],
    buildGardenHedgehogForager,
  ),
  def(
    'garden-box-tortoise',
    'dynamic',
    [gRig('TortoiseHead', 'Articulated tortoise head', 'rotate', 'x', [-12, 14], 'Extends and gently nods the ornate tortoise head beneath its domed shell')],
    [gDet('CloverSprig', 'Garden clover sprig', 'Three-leaf green clover tuft rooted on the mossy pebble plinth')],
    buildGardenBoxTortoise,
  ),
  def(
    'garden-pond-frog-lilypad',
    'dynamic',
    [gRig('FrogHead', 'Bobbing frog head', 'rotate', 'x', [-16, 14], 'Nods the sculpted green pond frog head and bulging eye turrets')],
    [gDet('LotusFlower', 'Blooming lotus flower', 'Multi-petal blush water-lotus blossom resting on the rear of the lily pad')],
    buildGardenPondFrogLilypad,
  ),
  def(
    'garden-robin-post-perch',
    'dynamic',
    [
      gRig('RobinHead', 'Cocking robin head', 'rotate', 'y', [-28, 28], 'Turns the perched red-breasted robin head curiously from side to side'),
      gRig('RobinTail', 'Bobbing tail fan', 'rotate', 'x', [-16, 18], 'Bobs the fanned tail feathers up and down while balanced on the fence post'),
    ],
    [gDet('IvyVine', 'Climbing ivy vine', 'Helical garden ivy vine with small 3D leaves wrapping the weathered timber post')],
    buildGardenRobinPostPerch,
  ),
  def(
    'monarch-butterfly-feeder',
    'static',
    [
      gRig('LeftWing', 'Monarch left wing', 'rotate', 'z', [0, 48], 'Flutters the perched monarch butterfly left forewing and hindwing upward'),
      gRig('RightWing', 'Monarch right wing', 'rotate', 'z', [-48, 0], 'Flutters the perched monarch butterfly right forewing and hindwing upward'),
    ],
    [gDet('FruitSpike', 'Citrus fruit skewer', 'Brass fruit skewer spike holding a sliced orange wheel on the dish rim')],
    buildMonarchButterflyFeeder,
  ),
  def(
    'copper-garden-wind-chime',
    'static',
    [gRig('ChimeCluster', 'Swaying wind chime cluster', 'rotate', 'z', [-14, 14], 'Sways the suspended crown, striker disc, six tuned tubes, and wind sail')],
    [gDet('FinialHook', 'Shepherd apex finial', 'Decorative spun-copper finial cap crowning the top arch of the iron stand')],
    buildCopperGardenWindChime,
  ),
  def(
    'gazing-globe-pedestal',
    'static',
    [gRig('GazingGlobe', 'Rotating cobalt gazing globe', 'rotate', 'y', [0, 360], 'Slowly revolves the faceted cobalt-patina gazing sphere in its cradle ring')],
    [gDet('ScrollCollar', 'Bronze scroll collar', 'Sculpted brass scroll-leaf ring embracing the upper capital neck')],
    buildGazingGlobePedestal,
  ),
  def(
    'wall-lion-water-spitter',
    'static',
    [gRig('SplashCrown', 'Basin splash crown', 'rotate', 'y', [0, 360], 'Rotates shimmering translucent splash droplets and ripples in the catch basin')],
    [gDet('FinialCoping', 'Bronze coping finial', 'Sculpted cast-bronze urn finial crowning the sandstone wall stele pediment')],
    buildWallLionWaterSpitter,
  ),
  def(
    'wooden-garden-duck-decoy',
    'dynamic',
    [
      gRig('DuckHead', 'Bobbing mallard head', 'rotate', 'x', [-16, 14], 'Gently bobs the sculpted emerald drake head and golden duck bill'),
      gRig('DuckTail', 'Fanning tail feathers', 'rotate', 'x', [-14, 16], 'Fans the upturned wooden mallard tail feathers gently up and down'),
    ],
    [gDet('CattailTuft', 'Waterside cattail tuft', 'Rooted marsh blades and dark brown cattail reeds beside the mossy shore stone')],
    buildWoodenGardenDuckDecoy,
  ),
  def(
    'copper-garden-weathervane',
    'static',
    [gRig('RoosterVane', 'Rotating rooster vane', 'rotate', 'y', [0, 360], 'Spins the sculpted copper rooster and arrow pointer into the wind')],
    [gDet('PlanterCollar', 'Base planter collar', 'Slatted cedar base collar with mossy herbs surrounding the post footing')],
    buildCopperGardenWeathervane,
  ),
];
