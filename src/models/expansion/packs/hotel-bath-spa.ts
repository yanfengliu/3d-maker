import type { DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import {
  buildDoubleMarbleVanity,
  buildFreestandingSoakingTub,
  buildHeatedTowelWarmer,
  buildModernBidetToilet,
  buildWalkInRainShower,
} from '../../kits/hotel-bath-spa-a';
import {
  buildCantileverPatioUmbrella,
  buildCedarOutdoorHotTub,
  buildCedarPergolaDaybed,
  buildSpaMassageTable,
  buildTeakSunLounger,
  buildTeakTowelValetCabinet,
} from '../../kits/hotel-bath-spa-b';
import {
  buildCedarSaunaCabin,
  buildDumbbellRackWeightBench,
  buildPoolLifeguardChair,
  buildPoolsideRinseShower,
  buildSpaAromaTrolley,
} from '../../kits/hotel-bath-spa-c';
import { hDet, hRig } from '../../kits/hotel-grammar';
import { hotelBathSpaMeta } from '../meta/hotel-bath-spa';

const metaById = new Map(hotelBathSpaMeta.map(item => [item.id, item]));

function def(
  id: string,
  physicsBody: 'static' | 'dynamic',
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly DetachablePartSpec[],
  build: ProceduralAssetDef['build'],
): ProceduralAssetDef {
  const m = metaById.get(id);
  if (!m) throw new Error(`Missing hotel-bath-spa metadata for "${id}".`);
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

export const hotelBathSpaPack: readonly ProceduralAssetDef[] = [
  def(
    'freestanding-soaking-tub',
    'static',
    [
      hRig('FaucetSpout', 'Gooseneck filler spout', 'rotate', 'y', [-28, 28], 'Swivels the tall floor-mount brass gooseneck filler spout over the soaking basin'),
      hRig('MixerLever', 'Temperature mixer lever', 'rotate', 'z', [-35, 0], 'Tilts the satin-brass single-lever bath flow control handle'),
    ],
    [hDet('BathCaddy', 'Slatted teak bath caddy', 'Removable slatted teakwood bridge tray with rolled terry towel, bath-salt jar, and candle cup')],
    buildFreestandingSoakingTub,
  ),
  def(
    'double-marble-vanity',
    'static',
    [
      hRig('VanityDrawerL', 'Left vanity drawer', 'slide', 'z', [0, 0.22], 'Slides the left fluted walnut vanity storage drawer forward'),
      hRig('VanityDrawerR', 'Right vanity drawer', 'slide', 'z', [0, 0.22], 'Slides the right fluted walnut vanity storage drawer forward'),
    ],
    [hDet('VanityAmenities', 'Countertop bath amenities', 'Marble amenity tray with twin brass-pump soap dispensers and folded hand towel')],
    buildDoubleMarbleVanity,
  ),
  def(
    'walk-in-rain-shower',
    'static',
    [
      hRig('ShowerDoor', 'Framed glass shower door', 'rotate', 'y', [-92, 0], 'Swings the framed clear glass walk-in shower enclosure door outward'),
    ],
    [hDet('ShowerCaddy', 'Corner shower caddy', 'Mounted brass shower niche bottles and hanging glass squeegee')],
    buildWalkInRainShower,
  ),
  def(
    'modern-bidet-toilet',
    'static',
    [
      hRig('ToiletLid', 'Soft-close toilet lid', 'rotate', 'x', [-88, 0], 'Lifts the sculpted ceramic soft-close toilet lid cleanly upward'),
      hRig('FlushButton', 'Dual-flush actuator', 'slide', 'z', [-0.018, 0], 'Depresses the satin-brass wall-mounted dual-flush button plate'),
    ],
    [hDet('ToiletRollStand', 'Brass tissue roll stand', 'Side-mounted satin-brass tissue holder arm and spare roll post')],
    buildModernBidetToilet,
  ),
  def(
    'heated-towel-warmer',
    'static',
    [
      hRig('SwingRail', 'Swivel drying rail', 'rotate', 'y', [-65, 65], 'Swivels the upper heated satin-brass drying arm clear of the ladder'),
    ],
    [hDet('BathTowels', 'Draped bath towels', 'Folded cream terry bath towels draped neatly across the heated brass rails')],
    buildHeatedTowelWarmer,
  ),
  def(
    'teak-towel-valet-cabinet',
    'static',
    [
      hRig('ReturnFlap', 'Laundry return chute flap', 'rotate', 'x', [-58, 0], 'Swings the hinged slatted teak laundry drop-in flap outward'),
    ],
    [hDet('RolledTowels', 'Rolled pool towels', 'Stacked rolls of aqua and ivory poolside terry towels inside the upper cubbies')],
    buildTeakTowelValetCabinet,
  ),
  def(
    'teak-sun-lounger',
    'dynamic',
    [
      hRig('BackrestRecline', 'Reclining backrest', 'rotate', 'x', [0, 44], 'Raises the slatted teak chaise lounge backrest across upright recline angles'),
      hRig('SlideTray', 'Side drink pullout tray', 'slide', 'x', [0, 0.26], 'Slides the concealed slatted teak poolside drink tray outward'),
    ],
    [hDet('HeadrestBolster', 'Headrest bolster cushion', 'Rolled outdoor fabric neck bolster resting along the upper backrest')],
    buildTeakSunLounger,
  ),
  def(
    'cedar-pergola-daybed',
    'static',
    [
      hRig('RoofLouvers', 'Pergola shade louvers', 'rotate', 'x', [-32, 32], 'Tilts the overhead slatted cedar shade louver bay to adjust sun filtering'),
      hRig('CabanaCurtain', 'Sliding cabana curtain', 'slide', 'z', [-0.56, 0], 'Draws the sheer linen side drape smoothly rearward along the brass curtain rod'),
    ],
    [hDet('DaybedPillows', 'Resort throw pillows', 'Cluster of plush outdoor bolster and square cushions lined along the rear backrest')],
    buildCedarPergolaDaybed,
  ),
  def(
    'cantilever-patio-umbrella',
    'static',
    [
      hRig('CanopyTilt', 'Umbrella canopy tilt', 'rotate', 'x', [-14, 24], 'Tilts the wide octagonal matte canvas sun canopy to track afternoon shade'),
      hRig('MastSwivel', 'Cantilever mast swivel', 'rotate', 'y', [-45, 45], 'Swivels the anodized-brass cantilever mast around its octagonal stone base'),
    ],
    [hDet('BaseWeights', 'Stone ballast weights', 'Four interlocking slate quadrant ballast plates seated around the umbrella base')],
    buildCantileverPatioUmbrella,
  ),
  def(
    'cedar-outdoor-hot-tub',
    'static',
    [
      hRig('JetRipples', 'Swirling spa jet ripples', 'rotate', 'y', [0, 360], 'Rotates the shimmering concentric hydro-jet water swirls inside the spa basin'),
    ],
    [hDet('SpaStepTray', 'Side drink & towel tray', 'Removable teak-and-brass spa rim drink caddy with frosted tumblers and cloth')],
    buildCedarOutdoorHotTub,
  ),
  def(
    'spa-massage-table',
    'static',
    [
      hRig('BackLift', 'Inclining torso deck', 'rotate', 'x', [0, 42], 'Elevates the upholstered upper massage table backrest deck smoothly'),
      hRig('FaceCradle', 'Adjustable face cradle', 'rotate', 'x', [-24, 24], 'Tilts the contoured cushioned headrest cradle on its twin brass extension rods'),
    ],
    [hDet('SpaTowelStack', 'Towel stack & aroma stones', 'Folded spa linens and smooth basalt hot-massage stones resting on the lower shelf')],
    buildSpaMassageTable,
  ),
  def(
    'cedar-sauna-cabin',
    'static',
    [
      hRig('SaunaDoor', 'Glazed cedar sauna door', 'rotate', 'y', [0, 95], 'Swings the framed clear-glass Nordic cedar sauna cabin door outward'),
    ],
    [hDet('SaunaBucketLadle', 'Sauna bucket & ladle', 'Coopered brass-hooped cedar water pail and wooden pouring ladle on the lower bench')],
    buildCedarSaunaCabin,
  ),
  def(
    'spa-aroma-trolley',
    'dynamic',
    [
      hRig('FrontCasterL', 'Front-left swivel wheel', 'rotate', 'x', [0, 360], 'Spins the front-left brass-hubbed rolling treatment cart caster'),
      hRig('FrontCasterR', 'Front-right swivel wheel', 'rotate', 'x', [0, 360], 'Spins the front-right brass-hubbed rolling treatment cart caster'),
      hRig('UtilityDrawer', 'Upper utility drawer', 'slide', 'z', [0, 0.20], 'Slides the walnut under-counter spa supply drawer forward'),
    ],
    [hDet('AromaJars', 'Diffuser & aroma oils', 'Ceramic reed diffuser, essential oil bottles, and rolled facial towels on the top tier')],
    buildSpaAromaTrolley,
  ),
  def(
    'pool-lifeguard-chair',
    'static',
    [
      hRig('SunCanopy', 'Tilting shade canopy', 'rotate', 'x', [-24, 20], 'Tilts the elevated poolside shade awning forward and back over the observer seat'),
    ],
    [hDet('RescueBuoy', 'Side rescue buoy', 'Contoured poolside rescue torpedo buoy hung cleanly from the brass side bracket')],
    buildPoolLifeguardChair,
  ),
  def(
    'poolside-rinse-shower',
    'static',
    [
      hRig('ShowerValve', 'Brass mixer valve handle', 'rotate', 'z', [-65, 65], 'Rotates the brushed-brass outdoor rinse shower temperature control lever'),
      hRig('ShowerHead', 'Tilting rain shower rose', 'rotate', 'x', [-24, 24], 'Tilts the wide brushed-brass overhead rain shower rose on its swivel ball joint'),
    ],
    [hDet('SoapDishTray', 'Clamp-on soap caddy', 'Slotted teak-and-brass shower column soap dish with bar soap and rinse bottle')],
    buildPoolsideRinseShower,
  ),
  def(
    'dumbbell-rack-weight-bench',
    'static',
    [
      hRig('BenchBackrest', 'Incline bench backrest', 'rotate', 'x', [0, 58], 'Raises the upholstered workout bench backrest smoothly from flat to steep incline'),
    ],
    [hDet('DumbbellSet', 'Hexagonal dumbbell set', 'Six graded hexagonal iron dumbbells with machined satin-brass grips resting on the rack tiers')],
    buildDumbbellRackWeightBench,
  ),
];
