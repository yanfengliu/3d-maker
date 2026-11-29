import type { DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import {
  buildFlutedNightstandLamp,
  buildFoldingLuggageRack,
  buildModernCanopyBed,
  buildPanelTwinBed,
  buildUpholsteredKingBed,
} from '../../kits/hotel-rooms-a';
import {
  buildCompactMinibarFridge,
  buildDresserMediaTvConsole,
  buildElectronicKeypadSafe,
  buildModernWritingDesk,
  buildOpenWardrobeCloset,
} from '../../kits/hotel-rooms-b';
import {
  buildArchedFloorMirror,
  buildBoucleChairAndOttoman,
  buildDrapedFrenchWindow,
  buildModernSleeperSofa,
  buildTuftedFootBench,
} from '../../kits/hotel-rooms-c';
import {
  buildBrassArcFloorLamp,
  buildCountertopCoffeeKettleTray,
  buildFoldingIroningBoard,
  buildPaneledEntryDoorUnit,
  buildRattanBistroTableSet,
} from '../../kits/hotel-rooms-d';
import { hDet, hRig } from '../../kits/hotel-grammar';
import { hotelRoomsMeta } from '../meta/hotel-rooms';

const metaById = new Map(hotelRoomsMeta.map(item => [item.id, item]));

function def(
  id: string,
  physicsBody: 'static' | 'dynamic',
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly DetachablePartSpec[],
  build: ProceduralAssetDef['build'],
): ProceduralAssetDef {
  const m = metaById.get(id);
  if (!m) throw new Error(`Missing hotel-rooms metadata for "${id}".`);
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

export const hotelRoomsPack: readonly ProceduralAssetDef[] = [
  def(
    'upholstered-king-bed',
    'static',
    [
      hRig('UnderbedDrawer', 'Underbed drawer', 'slide', 'x', [0, 0.42], 'Slides the concealed walnut storage drawer out from the right bed rail'),
      hRig('ReadingLampL', 'Left reading sconce', 'rotate', 'y', [-35, 35], 'Swings the left articulated brass bedside reading lamp arm'),
      hRig('ReadingLampR', 'Right reading sconce', 'rotate', 'y', [-35, 35], 'Swings the right articulated brass bedside reading lamp arm'),
    ],
    [hDet('BedPillows', 'Layered bed pillows', 'Five-piece stack of white and oatmeal sleeping pillows with central slate lumbar cushion')],
    buildUpholsteredKingBed,
  ),
  def(
    'modern-canopy-bed',
    'static',
    [
      hRig('CanopyCurtainL', 'Left canopy drape', 'slide', 'x', [0, 0.36], 'Draws the left sheer canopy curtain inward along the front rod'),
      hRig('CanopyCurtainR', 'Right canopy drape', 'slide', 'x', [-0.36, 0], 'Draws the right sheer canopy curtain inward along the front rod'),
    ],
    [hDet('BedLinens', 'Draped bed linens', 'Tailored duvet cover, woven foot runner, and twin sleeping pillows')],
    buildModernCanopyBed,
  ),
  def(
    'panel-twin-bed',
    'static',
    [hRig('TrundleDrawer', 'Underbed trundle drawer', 'slide', 'x', [0, 0.44], 'Slides the full-length rolling underbed trundle storage box outward')],
    [hDet('TwinBedding', 'Twin bed linens', 'Folded coastal duvet cover, foot throw, and stacked twin pillows')],
    buildPanelTwinBed,
  ),
  def(
    'fluted-nightstand-lamp',
    'static',
    [hRig('NightstandDrawer', 'Bedside drawer', 'slide', 'z', [0, 0.22], 'Slides the fluted bedside storage drawer forward')],
    [hDet('BedsideLamp', 'Bedside table lamp', 'Brass-and-linen architectural bedside table lamp and leather book')],
    buildFlutedNightstandLamp,
  ),
  def(
    'folding-luggage-rack',
    'dynamic',
    [hRig('RackFrame', 'Scissor folding frame', 'rotate', 'x', [-14, 14], 'Pivots the inner X-frame walnut luggage rack legs around the brass axle')],
    [hDet('TopStraps', 'Woven leather straps', 'Four riveted saddle-leather suitcase support straps across the top rails')],
    buildFoldingLuggageRack,
  ),
  def(
    'compact-minibar-fridge',
    'static',
    [hRig('CoolerDoor', 'Glass cooler door', 'rotate', 'y', [0, 96], 'Swings open the framed glazed minibar refrigerator door')],
    [hDet('BeverageBottles', 'Chilled beverages', 'Assorted chilled glass beverage bottles and cans across the interior shelves')],
    buildCompactMinibarFridge,
  ),
  def(
    'modern-writing-desk',
    'static',
    [
      hRig('DeskDrawer', 'Writing desk drawer', 'slide', 'z', [0, 0.24], 'Slides the center walnut stationery and pencil drawer forward'),
      hRig('DeskLampArm', 'Articulated desk lamp', 'rotate', 'x', [-24, 22], 'Tilts the brass architectural desk lamp arm up and down'),
    ],
    [hDet('DeskStationery', 'Laptop stand & stationery', 'Brushed-brass laptop riser, leather folio notebook, and desk pen caddy')],
    buildModernWritingDesk,
  ),
  def(
    'dresser-media-tv-console',
    'static',
    [
      hRig('MediaDrawer', 'Center media drawer', 'slide', 'z', [0, 0.24], 'Slides the lower center credenza storage drawer forward'),
      hRig('ScreenSwivel', 'Flatscreen TV swivel', 'rotate', 'y', [-28, 28], 'Swivels the wide matte-bezel smart television on its brass pedestal'),
    ],
    [hDet('MediaAccessories', 'Console styling props', 'Stacked hardcover art books, remote dock, and ceramic reed diffuser')],
    buildDresserMediaTvConsole,
  ),
  def(
    'electronic-keypad-safe',
    'static',
    [hRig('SafeDoor', 'Vault locking door', 'rotate', 'y', [0, 98], 'Swings open the heavy steel electronic keypad room safe door')],
    [hDet('InteriorShelf', 'Removable vault shelf', 'Felt-lined interior divider shelf with brass edge lip and travel folio')],
    buildElectronicKeypadSafe,
  ),
  def(
    'open-wardrobe-closet',
    'static',
    [
      hRig('WardrobeDoorL', 'Left wardrobe door', 'rotate', 'y', [-96, 0], 'Swings open the left framed walnut armoire door'),
      hRig('WardrobeDoorR', 'Right wardrobe door', 'rotate', 'y', [0, 96], 'Swings open the right framed walnut armoire door'),
    ],
    [hDet('HangingGarments', 'Hanging garments', 'Tailored coats, bathrobe, and wooden hangers suspended from the brass rod')],
    buildOpenWardrobeCloset,
  ),
  def(
    'modern-sleeper-sofa',
    'static',
    [hRig('PullOutSeat', 'Pull-out sleeper deck', 'slide', 'z', [0, 0.46], 'Slides the lower sleeper seat cushion deck smoothly forward')],
    [hDet('ThrowCushions', 'Sofa throw pillows', 'Pair of angled linen corner cushions and central velvet bolster')],
    buildModernSleeperSofa,
  ),
  def(
    'tufted-foot-bench',
    'static',
    [hRig('StorageLid', 'Hinged tufted seat lid', 'rotate', 'x', [-64, 0], 'Lifts the button-tufted leather seat lid to open the storage trough')],
    [hDet('FoldedBlanket', 'Folded throw blanket', 'Neatly folded layered linen and fabric throw resting on the lower rack')],
    buildTuftedFootBench,
  ),
  def(
    'boucle-chair-and-ottoman',
    'static',
    [hRig('ChairSwivel', 'Barrel chair swivel', 'rotate', 'y', [-34, 34], 'Swivels the curved lounge barrel armchair on its brass pedestal')],
    [hDet('AccentPillow', 'Ottoman accent pillow', 'Woven lumbar accent pillow with brass corner toggles resting on the ottoman')],
    buildBoucleChairAndOttoman,
  ),
  def(
    'arched-floor-mirror',
    'dynamic',
    [hRig('MirrorTilt', 'Arched cheval mirror', 'rotate', 'x', [-16, 16], 'Tilts the arched brass dressing mirror smoothly between the cheval posts')],
    [hDet('JewelryTray', 'Marble jewelry tray', 'Honed travertine catchall dish with brass gallery rim and ring cones')],
    buildArchedFloorMirror,
  ),
  def(
    'draped-french-window',
    'static',
    [
      hRig('WindowSashL', 'Left French casement', 'rotate', 'y', [-86, 0], 'Swings the left glazed French balcony casement sash outward'),
      hRig('WindowSashR', 'Right French casement', 'rotate', 'y', [0, 86], 'Swings the right glazed French balcony casement sash outward'),
    ],
    [hDet('CurtainDrapes', 'Pleated linen drapes', 'Pair of floor-length pleated linen side drapes with brass tiebacks')],
    buildDrapedFrenchWindow,
  ),
  def(
    'folding-ironing-board',
    'dynamic',
    [hRig('IronRestArm', 'Sleeve press arm', 'rotate', 'y', [-48, 0], 'Swings out the brass-mounted padded sleeve ironing extension arm')],
    [hDet('SteamIron', 'Cordless steam iron', 'Chrome-soleplate steam iron with water tank and brass arch handle')],
    buildFoldingIroningBoard,
  ),
  def(
    'countertop-coffee-kettle-tray',
    'dynamic',
    [
      hRig('BrewLever', 'Espresso brew lever', 'rotate', 'x', [-48, 0], 'Lifts the satin-brass espresso capsule locking lever'),
      hRig('KettleLid', 'Gooseneck kettle lid', 'rotate', 'x', [-62, 0], 'Lifts the hinged brass lid atop the electric gooseneck kettle'),
    ],
    [hDet('CeramicMugs', 'Stoneware espresso mugs', 'Pair of matte stoneware mugs with brass handles and matching coaster')],
    buildCountertopCoffeeKettleTray,
  ),
  def(
    'brass-arc-floor-lamp',
    'static',
    [hRig('LampShade', 'Tilting dome shade', 'rotate', 'x', [-22, 22], 'Tilts the wide matte cantilevered lamp shade on its brass swivel knuckle')],
    [hDet('MarbleCollar', 'Marble plinth collar', 'Removable stepped travertine and brass crown ring atop the base cylinder')],
    buildBrassArcFloorLamp,
  ),
  def(
    'paneled-entry-door-unit',
    'static',
    [
      hRig('EntryDoor', 'Suite entry door', 'rotate', 'y', [-92, 0], 'Swings open the solid paneled walnut suite entry door outward'),
      hRig('DoorLatch', 'Brass lever handle', 'rotate', 'z', [-34, 0], 'Depresses the satin-brass door latch lever on the front escutcheon'),
    ],
    [hDet('DoorSignTag', 'Hanging door tag', 'Removable leather-and-brass privacy tag hung from the handle collar')],
    buildPaneledEntryDoorUnit,
  ),
  def(
    'rattan-bistro-table-set',
    'static',
    [
      hRig('LeftChairSwivel', 'Left bistro chair', 'rotate', 'y', [-26, 26], 'Swivels the left woven-cane balcony bistro chair'),
      hRig('RightChairSwivel', 'Right bistro chair', 'rotate', 'y', [-26, 26], 'Swivels the right woven-cane balcony bistro chair'),
    ],
    [hDet('CoffeeService', 'Porcelain coffee service', 'Brass serving tray with porcelain coffee pot and twin cups on saucers')],
    buildRattanBistroTableSet,
  ),
];
