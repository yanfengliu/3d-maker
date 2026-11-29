import type { ProceduralAssetDef } from '../../collection-types';
import { airportStoreRetailMeta } from '../meta/airport-store-retail';
import type { ExpansionMetaItem } from '../types';
import {
  airportBookMagazineRack,
  chocolateConfectionGondola,
  dutyFreeLiquorCabinet,
  dutyFreePerfumeDisplay,
  grabAndGoCooler,
  souvenirGiftCarousel,
  travelPillowStand,
} from './airport-store-retail-a';
import {
  airportCoffeeCondimentBar,
  airportElectronicsKiosk,
  airportPastryVitrine,
  luggageShopDisplayRiser,
  plushToyGiftBin,
  selfCheckoutRetailKiosk,
  sunglassesDisplayTower,
} from './airport-store-retail-b';
import {
  airportFlowerKiosk,
  airportVendingPharmacy,
  currencyExchangeBooth,
  pharmacyTravelAisleRack,
  shoeShineStation,
  terminalChargingBar,
} from './airport-store-retail-c';
import { det, makeRetailDef, rig } from './airport-store-retail-kit';

function metaAt(index: number): ExpansionMetaItem {
  const entry = airportStoreRetailMeta[index];
  if (!entry) throw new Error(`Missing airport-store-retail meta at index ${String(index)}`);
  return entry;
}

export const airportStoreRetailPack: readonly ProceduralAssetDef[] = [
  makeRetailDef(
    metaAt(0),
    'static',
    [rig('TesterTurntable', 'Tester turntable', 'y', [0, 360], 'Spins the upper circular fragrance tester turntable')],
    [det('SampleFlacons', 'Sample flacon tray', 'Removable front tester tray with mini flacons and scent strips')],
    dutyFreePerfumeDisplay,
  ),
  makeRetailDef(
    metaAt(1),
    'static',
    [rig('FeatureDisplay', 'Feature display', 'x', [0, 42], 'Tilts the front bestseller showcase shelf outward')],
    [det('BestsellerStack', 'Bestseller stack', 'Removable pile of stacked hardcover bestsellers on the lower ledge')],
    airportBookMagazineRack,
  ),
  makeRetailDef(
    metaAt(2),
    'static',
    [rig('PillowCarousel', 'Pillow carousel', 'y', [0, 360], 'Rotates the freestanding travel pillow and eye-mask spinner')],
    [det('NeckPillowSet', 'Front neck pillows', 'Removable pair of memory-foam neck pillows on the front hook')],
    travelPillowStand,
  ),
  makeRetailDef(
    metaAt(3),
    'static',
    [rig('NightCurtain', 'Night curtain', 'x', [-68, 0], 'Lifts the upper insulated cooler night-curtain valance open')],
    [det('SandwichTrays', 'Sandwich tray', 'Removable stainless deli tray stocked with triangular sandwiches')],
    grabAndGoCooler,
  ),
  makeRetailDef(
    metaAt(4),
    'static',
    [rig('CabinetDoor', 'Cabinet door', 'y', [-92, 0], 'Swings open the central brass-framed glass spirits door')],
    [det('ReserveBottles', 'Reserve decanters', 'Removable top-shelf collector spirits decanters on brass tray')],
    dutyFreeLiquorCabinet,
  ),
  makeRetailDef(
    metaAt(5),
    'static',
    [rig('CarouselTower', 'Carousel tower', 'y', [0, 360], 'Spins the four-sided airport souvenir merchandising tower')],
    [det('SnowglobeSet', 'Souvenir snowglobes', 'Removable pair of domed airport souvenir snowglobes')],
    souvenirGiftCarousel,
  ),
  makeRetailDef(
    metaAt(6),
    'static',
    [rig('PromoDrawer', 'Promo drawer', 'z', [0, 0.28], 'Slides out the front duty-free chocolate promotion drawer', 'slide')],
    [det('GiftTower', 'Truffle gift tower', 'Removable top-tier pyramid of ribboned chocolate gift boxes')],
    chocolateConfectionGondola,
  ),
  makeRetailDef(
    metaAt(7),
    'static',
    [rig('DemoTablet', 'Demo tablet', 'x', [-26, 26], 'Tilts the interactive travel-tech product finder tablet')],
    [det('DemoHeadphones', 'Demo headphones', 'Removable over-ear noise-cancelling headphones on counter stand')],
    airportElectronicsKiosk,
  ),
  makeRetailDef(
    metaAt(8),
    'static',
    [rig('EyewearStand', 'Eyewear stand', 'y', [0, 360], 'Spins the mirrored duty-free sunglasses display column')],
    [det('MirrorTray', 'Eyewear tray', 'Removable bronze organizer tray with hardshell eyeglass case')],
    sunglassesDisplayTower,
  ),
  makeRetailDef(
    metaAt(9),
    'static',
    [rig('ServiceDoor', 'Service door', 'y', [0, 92], 'Swings open the rear barista glass pastry service door')],
    [det('PastryPlatters', 'Pastry platters', 'Removable bakery trays loaded with golden croissants')],
    airportPastryVitrine,
  ),
  makeRetailDef(
    metaAt(10),
    'static',
    [rig('ReceiptFlap', 'Receipt flap', 'x', [-58, 0], 'Hinges open the thermal receipt dispenser cover flap')],
    [det('ShoppingBasket', 'Shopping basket', 'Removable hand shopping basket sitting on the bagging scale shelf')],
    selfCheckoutRetailKiosk,
  ),
  makeRetailDef(
    metaAt(11),
    'static',
    [rig('ChuteFlap', 'Waste chute flap', 'x', [-54, 0], 'Swings open the brushed-steel cafe waste chute door')],
    [det('CreamerCarafes', 'Creamer carafes', 'Removable twin insulated stainless milk and creamer carafes')],
    airportCoffeeCondimentBar,
  ),
  makeRetailDef(
    metaAt(12),
    'static',
    [rig('SignHeader', 'Sign header', 'x', [-28, 28], 'Rocks the overhead double-sided souvenir bin sign plaque')],
    [det('PlushToppers', 'Plush toppers', 'Removable hero plush teddy bear and jetliner atop the bin')],
    plushToyGiftBin,
  ),
  makeRetailDef(
    metaAt(13),
    'static',
    [rig('ShowcaseTurntable', 'Showcase turntable', 'y', [0, 360], 'Spins the top-tier hero carry-on suitcase turntable')],
    [det('SampleSuitcases', 'Sample suitcases', 'Removable flanking pair of hardshell carry-on suitcases')],
    luggageShopDisplayRiser,
  ),
  makeRetailDef(
    metaAt(14),
    'static',
    [rig('LockBox', 'Security lockbox', 'y', [-92, 0], 'Swings open the clear travel pharmacy security showcase door')],
    [det('FirstAidBoxes', 'First-aid tray', 'Removable stocked tray of travel first-aid kits')],
    pharmacyTravelAisleRack,
  ),
  makeRetailDef(
    metaAt(15),
    'static',
    [rig('PassTray', 'Currency pass tray', 'z', [0, 0.24], 'Slides the stainless security currency deal tray outward', 'slide')],
    [det('RateEasel', 'Rate card easel', 'Removable tabletop currency exchange rate card easel')],
    currencyExchangeBooth,
  ),
  makeRetailDef(
    metaAt(16),
    'static',
    [rig('PickupFlap', 'Pickup flap', 'x', [-58, 0], 'Hinges open the lower vending retrieval trough flap')],
    [det('PromoTopper', 'Promo sign topper', 'Removable illuminated promotional roof header sign')],
    airportVendingPharmacy,
  ),
  makeRetailDef(
    metaAt(17),
    'static',
    [rig('FootrestArm', 'Footrest arm', 'x', [-26, 26], 'Tilts the articulated cast-brass right shoe-shine footrest')],
    [det('PolishCaddy', 'Polish caddy', 'Removable wooden side shoe-shine polish box with tins')],
    shoeShineStation,
  ),
  makeRetailDef(
    metaAt(18),
    'static',
    [rig('AwningSign', 'Awning sign', 'x', [-24, 24], 'Tilts the striped arrivals concourse flower-kiosk awning')],
    [det('HeroBouquets', 'Hero bouquets', 'Removable center pair of galvanized buckets with wrapped blooms')],
    airportFlowerKiosk,
  ),
  makeRetailDef(
    metaAt(19),
    'static',
    [rig('BarStool', 'Swivel bar stool', 'y', [0, 360], 'Swivels the right-side high-top airport charging bar stool')],
    [det('LaptopSetup', 'Traveler laptop', 'Removable open laptop and takeaway coffee cup on the bar')],
    terminalChargingBar,
  ),
];
