import type { DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import {
  buildBrassCarvingGueridon,
  buildChafingBuffetCounter,
  buildFlutedCocktailBarCounter,
  buildRoomServiceTrolley,
  buildVelvetBrassBarStool,
} from '../../kits/hotel-dining-a';
import {
  buildArchitecturalWineCabinet,
  buildBallroomSpeakerLectern,
  buildCurvedBistroDiningBooth,
  buildDressedBanquetTable,
  buildExecutiveBoardroomTable,
  buildRestaurantMaitreDStand,
} from '../../kits/hotel-dining-b';
import {
  buildChampagneBucketStand,
  buildModularEventStageRiser,
  buildPyramidPatioHeater,
  buildRollingAvProjectorCart,
  buildTieredPastryTeaTable,
} from '../../kits/hotel-dining-c';
import { hDet, hRig } from '../../kits/hotel-grammar';
import { hotelDiningEventsMeta } from '../meta/hotel-dining-events';

const metaById = new Map(hotelDiningEventsMeta.map(item => [item.id, item]));

function def(
  id: string,
  physicsBody: 'static' | 'dynamic',
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly DetachablePartSpec[],
  build: ProceduralAssetDef['build'],
): ProceduralAssetDef {
  const m = metaById.get(id);
  if (!m) throw new Error(`Missing hotel-dining-events metadata for "${id}".`);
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

export const hotelDiningEventsPack: readonly ProceduralAssetDef[] = [
  def(
    'room-service-trolley',
    'dynamic',
    [
      hRig('FrontLeftCaster', 'Front-left caster wheel', 'rotate', 'x', [0, 360], 'Spins the front-left service trolley caster wheel'),
      hRig('FrontRightCaster', 'Front-right caster wheel', 'rotate', 'x', [0, 360], 'Spins the front-right service trolley caster wheel'),
      hRig('ServingCloche', 'Domed silver cloche', 'slide', 'y', [0, 0.16], 'Lifts the brushed-silver serving dome vertically off the porcelain dinner plate'),
    ],
    [hDet('TableSetting', 'Carafe & table setting', 'Fluted brass carafe, twin brass wine goblets, folded linen napkin, and bud vase with foliage sprig')],
    buildRoomServiceTrolley,
  ),
  def(
    'chafing-buffet-counter',
    'static',
    [
      hRig('ChafingLidL', 'Left chafing lid', 'rotate', 'x', [-78, 0], 'Swings open the left brushed-metal chafing dish cover'),
      hRig('ChafingLidR', 'Right chafing lid', 'rotate', 'x', [-78, 0], 'Swings open the right brushed-metal chafing dish cover'),
    ],
    [hDet('BuffetPlates', 'Porcelain plates & tongs', 'Stacked porcelain buffet plates, serving tray, and brass serving tongs')],
    buildChafingBuffetCounter,
  ),
  def(
    'brass-carving-gueridon',
    'dynamic',
    [
      hRig('DropLeaf', 'Hinged drop leaf', 'rotate', 'z', [-82, 0], 'Folds the mahogany extension side leaf downward alongside the cart'),
      hRig('CarvingDome', 'Roll-top carving dome', 'rotate', 'x', [-80, 0], 'Lifts the arched brushed-silver tableside carving dome cover'),
    ],
    [hDet('CarvingBoard', 'Carving board & burner', 'Recessed walnut carving block, carving utensils, and brass flambé spirit burner')],
    buildBrassCarvingGueridon,
  ),
  def(
    'fluted-cocktail-bar-counter',
    'static',
    [
      hRig('IceWellLid', 'Ice well cover', 'rotate', 'x', [-82, 0], 'Lifts the brushed-steel hinged bartender ice-well cover'),
      hRig('BarDrawer', 'Bartender utensil drawer', 'slide', 'z', [-0.22, 0], 'Slides the rear bartender garnish and bar-tool drawer rearward'),
    ],
    [hDet('BottleLineup', 'Bottles & cocktail shaker', 'Curated spirit bottle lineup, stainless cocktail shaker, and bar glassware')],
    buildFlutedCocktailBarCounter,
  ),
  def(
    'velvet-brass-bar-stool',
    'dynamic',
    [hRig('StoolSeat', 'Swivel velvet seat', 'rotate', 'y', [0, 360], 'Swivels the upholstered seat and wraparound backrest smoothly around the pedestal')],
    [hDet('BackPillow', 'Lumbar backrest cushion', 'Plush tailored velvet-and-linen lumbar pillow nestled inside the curved backrest')],
    buildVelvetBrassBarStool,
  ),
  def(
    'dressed-banquet-table',
    'static',
    [hRig('LazySusan', 'Centerpiece turntable', 'rotate', 'y', [0, 360], 'Rotates the elevated honed-travertine and brass banquet turntable riser')],
    [hDet('FloralCenterpiece', 'Floral centerpiece urn', 'Flared satin-brass pedestal urn arranged with botanical foliage and blooms')],
    buildDressedBanquetTable,
  ),
  def(
    'curved-bistro-dining-booth',
    'static',
    [hRig('BistroTableTop', 'Round bistro tabletop', 'rotate', 'y', [0, 360], 'Rotates the travertine marble bistro tabletop smoothly on its brass pedestal')],
    [hDet('TableVaseAndMenu', 'Table vase & bistro menu', 'Slender brass bud vase with greenery, standing leather menu folio, and espresso cups')],
    buildCurvedBistroDiningBooth,
  ),
  def(
    'executive-boardroom-table',
    'static',
    [
      hRig('PowerHatchL', 'Left AV power hatch', 'rotate', 'x', [-78, 0], 'Lifts the left recessed satin-brass conference power and data hatch'),
      hRig('PowerHatchR', 'Right AV power hatch', 'rotate', 'x', [-78, 0], 'Lifts the right recessed satin-brass conference power and data hatch'),
    ],
    [hDet('ConferencePhone', 'Conference phone & folios', 'Central star-form conference speakerphone and stitched leather meeting folios')],
    buildExecutiveBoardroomTable,
  ),
  def(
    'ballroom-speaker-lectern',
    'static',
    [
      hRig('GooseneckMic', 'Gooseneck microphone', 'rotate', 'x', [-26, 26], 'Tilts the brass gooseneck presentation microphone toward the speaker'),
      hRig('StorageShelf', 'Pull-out notes shelf', 'slide', 'z', [-0.22, 0], 'Slides the rear presenter notes and AV control shelf rearward'),
    ],
    [hDet('WaterCarafe', 'Presenter water carafe', 'Glass and brass speaker water carafe and drinking tumbler on the inner ledge')],
    buildBallroomSpeakerLectern,
  ),
  def(
    'restaurant-maitre-d-stand',
    'static',
    [
      hRig('HostDoor', 'Lower supply door', 'rotate', 'y', [-92, 0], 'Swings open the rear lower walnut supply cabinet door'),
      hRig('LedgerCover', 'Reservation ledger cover', 'rotate', 'x', [0, 75], 'Lifts the stitched leather reservation book cover on the slanted reading deck'),
    ],
    [hDet('MenuStack', 'Dining menu stack', 'Curated stack of leather-bound dining menus resting inside the upper host cubby')],
    buildRestaurantMaitreDStand,
  ),
  def(
    'architectural-wine-cabinet',
    'static',
    [
      hRig('WineDoorL', 'Left glazed wine door', 'rotate', 'y', [-95, 0], 'Swings open the left brass-framed glazed wine showcase door'),
      hRig('WineDoorR', 'Right glazed wine door', 'rotate', 'y', [0, 95], 'Swings open the right brass-framed glazed wine showcase door'),
    ],
    [hDet('WineBottles', 'Curated wine bottles', 'Angled presentation rows of cellar wine bottles resting across the display racks')],
    buildArchitecturalWineCabinet,
  ),
  def(
    'tiered-pastry-tea-table',
    'static',
    [hRig('PastryTierStand', 'Three-tier pastry stand', 'rotate', 'y', [0, 360], 'Spins the sculptural three-tier porcelain and brass afternoon pastry stand')],
    [hDet('TeaService', 'Porcelain tea service', 'Porcelain-and-brass teapot, twin teacups on saucers, and lidded sugar bowl')],
    buildTieredPastryTeaTable,
  ),
  def(
    'modular-event-stage-riser',
    'static',
    [
      hRig('StageSpotlightL', 'Left stage footlight', 'rotate', 'x', [-32, 24], 'Tilts the left front-edge brass architectural stage footlight fixture'),
      hRig('StageSpotlightR', 'Right stage footlight', 'rotate', 'x', [-32, 24], 'Tilts the right front-edge brass architectural stage footlight fixture'),
    ],
    [hDet('StepHandrail', 'Brass step handrails', 'Removable tubular satin-brass safety handrails flanking the two-step side stairs')],
    buildModularEventStageRiser,
  ),
  def(
    'pyramid-patio-heater',
    'static',
    [hRig('TankAccessDoor', 'Tank access door', 'rotate', 'y', [-92, 0], 'Swings open the lower weighted base cylinder access door')],
    [hDet('ReflectorHood', 'Pyramidal reflector hood', 'Removable wide square satin-brass pyramidal heat reflector canopy')],
    buildPyramidPatioHeater,
  ),
  def(
    'rolling-av-projector-cart',
    'dynamic',
    [
      hRig('LaptopShelf', 'Pull-out laptop tray', 'slide', 'z', [0, 0.22], 'Slides the upper presenter laptop shelf cleanly forward'),
      hRig('ProjectorLens', 'Projector lens tilt', 'rotate', 'x', [-16, 16], 'Tilts the optical conference projector lens barrel up and down'),
    ],
    [hDet('PresentationProjector', 'Conference projector unit', 'Removable top-deck architectural presentation projector and lens assembly')],
    buildRollingAvProjectorCart,
  ),
  def(
    'champagne-bucket-stand',
    'dynamic',
    [hRig('IceTongs', 'Brass ice tongs', 'rotate', 'z', [-26, 26], 'Rocks the sculpted satin-brass ice tongs resting across the bucket rim')],
    [hDet('ChampagneBottle', 'Champagne bottle & ice', 'Chilled dark-glass champagne bottle with gold foil collar nested in crushed ice')],
    buildChampagneBucketStand,
  ),
];
