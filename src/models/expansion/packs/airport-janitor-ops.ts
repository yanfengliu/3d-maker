import type { DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import { airportJanitorOpsMeta } from '../meta/airport-janitor-ops';
import {
  commercialBackpackVacDock, janitorHousekeepingCart, mopWringerBucket,
  rideOnFloorScrubber, terminalTrashRecyclingBin, walkBehindFloorBuffer,
  wetFloorAFrameSign,
} from './airport-janitor-ops-a';
import {
  airportWheelchairAssist, baggageSizerFrame, gateBoardingPodium,
  restroomSupplyTrolley, retractableStanchionPair, spillResponseCaddy,
  windowCleaningLiftCart,
} from './airport-janitor-ops-b';
import {
  airportCourtesyCart, baggageScaleConveyor, groundCrewChockConeRack,
  lostAndFoundLockerBank, securityBinReturnRack, terminalAedWallKiosk,
} from './airport-janitor-ops-c';
import { det, rig } from './airport-janitor-ops-kit';

interface BuilderSpec {
  readonly physicsBody: 'static' | 'dynamic';
  readonly riggedParts: readonly RiggedPartSpec[];
  readonly detachableParts: readonly DetachablePartSpec[];
  readonly build: ProceduralAssetDef['build'];
}

const specsById: Record<string, BuilderSpec> = {
  'janitor-housekeeping-cart': {
    physicsBody: 'dynamic',
    riggedParts: [rig('BagLid', 'Refuse bag lid', 'x', [0, 78], 'Lifts the hinged refuse bag cover lid upward')],
    detachableParts: [det('SupplyBottles', 'Supply bottles caddy', 'Top-shelf spray bottles, rags, and cleaning caddy')],
    build: janitorHousekeepingCart,
  },
  'mop-wringer-bucket': {
    physicsBody: 'dynamic',
    riggedParts: [rig('WringerLever', 'Wringer press lever', 'x', [0, 56], 'Pivots the side-press mop wringer handle forward')],
    detachableParts: [det('CottonMop', 'Cotton wet mop', 'Removable cotton yarn mop and handle resting in the bucket')],
    build: mopWringerBucket,
  },
  'wet-floor-a-frame-sign': {
    physicsBody: 'dynamic',
    riggedParts: [rig('BackLeg', 'A-frame back leg', 'x', [0, 24], 'Opens the hinged rear caution sign panel outward')],
    detachableParts: [det('ClipOnFlasher', 'Clip-on flasher', 'Detachable amber caution strobe clipped to the sign spine')],
    build: wetFloorAFrameSign,
  },
  'ride-on-floor-scrubber': {
    physicsBody: 'dynamic',
    riggedParts: [
      rig('ScrubBrush', 'Primary scrub brush', 'y', [0, 360], 'Spins the left rotary concourse floor scrub brush'),
      rig('ScrubBrushAux', 'Secondary scrub brush', 'y', [0, -360], 'Counter-rotates the right rotary deck scrub brush'),
    ],
    detachableParts: [det('SqueegeeTail', 'Rear squeegee tail', 'Curved rear vacuum squeegee bar and suction hose')],
    build: rideOnFloorScrubber,
  },
  'walk-behind-floor-buffer': {
    physicsBody: 'dynamic',
    riggedParts: [rig('BuffPad', 'Rotary buffing pad', 'y', [0, 360], 'Spins the wide circular terrazzo floor polishing pad')],
    detachableParts: [det('PowerCordReel', 'Coiled power cord', 'Wrapped heavy-duty power cable on the rear handle hooks')],
    build: walkBehindFloorBuffer,
  },
  'commercial-backpack-vac-dock': {
    physicsBody: 'static',
    riggedParts: [rig('VacWand', 'Vacuum floor wand', 'z', [0, -32], 'Pivots the docked floor suction wand outward from its holster')],
    detachableParts: [det('ToolCaddy', 'Nozzle tool caddy', 'Clip-on side rack holding crevice and brush attachments')],
    build: commercialBackpackVacDock,
  },
  'terminal-trash-recycling-bin': {
    physicsBody: 'static',
    riggedParts: [rig('ServiceDoor', 'Bin service door', 'y', [0, -88], 'Swings the right-bay custodial liner service door open')],
    detachableParts: [det('StreamSignHeader', 'Stream sign header', 'Raised three-stream waste and recycling icon header rail')],
    build: terminalTrashRecyclingBin,
  },
  'restroom-supply-trolley': {
    physicsBody: 'dynamic',
    riggedParts: [rig('TopLid', 'Lockbox top lid', 'x', [0, -86], 'Lifts the hinged upper supply lockbox lid open')],
    detachableParts: [det('PaperRollStack', 'Paper towel stack', 'Six jumbo paper-towel rolls stocked on the middle shelf')],
    build: restroomSupplyTrolley,
  },
  'spill-response-caddy': {
    physicsBody: 'dynamic',
    riggedParts: [rig('DrumLid', 'Salvage drum lid', 'x', [0, -82], 'Swings the circular overpack spill drum lid upward')],
    detachableParts: [det('MiniWarningCones', 'Warning cones pair', 'Pair of hazard safety cones stowed on the front shelf')],
    build: spillResponseCaddy,
  },
  'window-cleaning-lift-cart': {
    physicsBody: 'dynamic',
    riggedParts: [rig('WaterPole', 'Water-fed pole', 'y', [0, 0.48], 'Extends the telescopic glass-washing water-fed pole upward', 'slide')],
    detachableParts: [det('SqueegeeTray', 'Squeegee tool tray', 'Removable side aluminum tray with window squeegees')],
    build: windowCleaningLiftCart,
  },
  'baggage-sizer-frame': {
    physicsBody: 'static',
    riggedParts: [rig('SizerFlap', 'Sizer gauge flap', 'x', [0, -76], 'Lifts the hinged top carry-on height gauge bar upward')],
    detachableParts: [det('AirlinePlacard', 'Airline size placard', 'Upper printed carry-on dimension sign board')],
    build: baggageSizerFrame,
  },
  'retractable-stanchion-pair': {
    physicsBody: 'dynamic',
    riggedParts: [rig('BeltReel', 'Belt cassette reel', 'y', [-48, 48], 'Swivels the top retractable belt cassette head')],
    detachableParts: [det('QueueSignFrame', 'Queue sign frame', 'Post-top brushed-metal boarding lane sign holder')],
    build: retractableStanchionPair,
  },
  'gate-boarding-podium': {
    physicsBody: 'static',
    riggedParts: [rig('DeskDrawer', 'Agent desk drawer', 'x', [0, -52], 'Tilts the agent-side hinged boarding supply drawer open')],
    detachableParts: [det('PaHandset', 'Gate PA handset', 'Side-cradled public-address microphone handset and cord')],
    build: gateBoardingPodium,
  },
  'airport-wheelchair-assist': {
    physicsBody: 'dynamic',
    riggedParts: [rig('FootPlate', 'Folding foot plate', 'x', [0, -82], 'Flips the front passenger footrest deck upward')],
    detachableParts: [det('LuggageBasket', 'Rear luggage basket', 'Carry-on storage basket hung behind the backrest')],
    build: airportWheelchairAssist,
  },
  'security-bin-return-rack': {
    physicsBody: 'dynamic',
    riggedParts: [rig('TopTray', 'Top screening tray', 'z', [0, 0.28], 'Slides the top TSA screening tray forward off the stack', 'slide')],
    detachableParts: [det('BinSignMast', 'Bin return sign', 'Upright checkpoint return-bins header sign pole')],
    build: securityBinReturnRack,
  },
  'baggage-scale-conveyor': {
    physicsBody: 'static',
    riggedParts: [rig('ConveyorRoller', 'Discharge roller', 'z', [0, 360], 'Spins the ribbed stainless check-in conveyor drive roller')],
    detachableParts: [det('WeightPillar', 'Weight display pillar', 'Tall corner stanchion with dual digital weight screens')],
    build: baggageScaleConveyor,
  },
  'lost-and-found-locker-bank': {
    physicsBody: 'static',
    riggedParts: [rig('LockerDoor', 'Baggage locker door', 'y', [0, -88], 'Swings the large right-bay luggage locker door open')],
    detachableParts: [det('StatusHeader', 'Locker bank header', 'Illuminated overhead baggage-storage signage valance')],
    build: lostAndFoundLockerBank,
  },
  'terminal-aed-wall-kiosk': {
    physicsBody: 'static',
    riggedParts: [rig('CabinetDoor', 'AED cabinet door', 'y', [0, -90], 'Swings the glazed emergency defibrillator cabinet door open')],
    detachableParts: [det('AlarmStrobe', 'Emergency alarm strobe', 'Top-mounted red strobe light and alarm housing')],
    build: terminalAedWallKiosk,
  },
  'airport-courtesy-cart': {
    physicsBody: 'dynamic',
    riggedParts: [rig('SteeringWheel', 'Cart steering wheel', 'y', [-56, 56], 'Turns the concourse shuttle steering wheel left and right')],
    detachableParts: [det('RoofBeacon', 'Roof warning beacon', 'Amber rooftop shuttle lightbar mounted on the canopy')],
    build: airportCourtesyCart,
  },
  'ground-crew-chock-cone-rack': {
    physicsBody: 'dynamic',
    riggedParts: [rig('RackLatch', 'Chock rack latch', 'x', [0, -82], 'Lifts the front wheel-chock retaining security bar upward')],
    detachableParts: [det('SafetyCones', 'Tarmac safety cones', 'Stack of orange reflective safety cones on the side deck')],
    build: groundCrewChockConeRack,
  },
};

export const airportJanitorOpsPack: readonly ProceduralAssetDef[] = airportJanitorOpsMeta.map(meta => {
  const spec = specsById[meta.id];
  if (!spec) throw new Error(`Missing airport-janitor-ops builder for ${meta.id}`);
  return {
    id: meta.id,
    code: meta.code,
    category: meta.category,
    browseCategory: meta.browseCategory,
    name: meta.name,
    primary: meta.primary,
    accent: meta.accent,
    description: meta.description,
    physicsBody: spec.physicsBody,
    riggedParts: spec.riggedParts,
    detachableParts: spec.detachableParts,
    build: spec.build,
  };
});
