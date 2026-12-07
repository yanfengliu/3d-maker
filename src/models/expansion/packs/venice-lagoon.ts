import type { DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import { vDet, vRig } from '../../kits/venice-grammar';
import { buildVenetianGondolier } from '../../kits/venice-gondolier';
import {
  buildVenetianBricola,
  buildVenetianHandcartPorter,
  buildVenetianStreetLantern,
  buildVenetianWellhead,
} from '../../kits/venice-street';
import {
  buildVenetianRefuseBarge,
  buildVenetianVaporetto,
  buildVenetianWaterTaxi,
} from '../../kits/venice-vessels';
import { veniceLagoonMeta } from '../meta/venice-lagoon';

const metaById = new Map(veniceLagoonMeta.map(item => [item.id, item]));

function def(
  id: string,
  physicsBody: 'static' | 'dynamic',
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly DetachablePartSpec[],
  build: ProceduralAssetDef['build'],
): ProceduralAssetDef {
  const m = metaById.get(id);
  if (!m) throw new Error(`Missing venice-lagoon metadata for "${id}".`);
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

export const veniceLagoonPack: readonly ProceduralAssetDef[] = [
  def(
    'venetian-vaporetto',
    'dynamic',
    [
      vRig('RadarScanner', 'Roof radar bar', 'rotate', 'y', [0, 360], 'Spins the navigation radar bar atop the forward wheelhouse'),
      vRig('SternRudder', 'Stern rudder', 'rotate', 'y', [-28, 28], 'Steers the steel transom rudder blade'),
    ],
    [vDet('LifebuoySet', 'Side lifebuoys', 'Pair of Venetian marine ring lifebuoys mounted on the aft salon bulkheads')],
    buildVenetianVaporetto,
  ),
  def(
    'venetian-water-taxi',
    'dynamic',
    [
      vRig('SlidingSunroof', 'Cabin sunroof', 'slide', 'z', [0, -0.34], 'Slides the mahogany cabin sun hatch aft along bronze tracks'),
      vRig('SteeringWheel', 'Helm wheel', 'rotate', 'z', [-45, 45], 'Turns the brass-rimmed water taxi steering wheel'),
    ],
    [vDet('AftBaggageDeck', 'Travel suitcase', 'Strapped leather passenger suitcase resting on the stern deck seat')],
    buildVenetianWaterTaxi,
  ),
  def(
    'venetian-refuse-barge',
    'dynamic',
    [
      vRig('DeckCrane', 'Hydraulic crane turret', 'rotate', 'y', [-35, 35], 'Swivels the midships municipal waste crane'),
      vRig('CraneJib', 'Hydraulic crane jib', 'rotate', 'x', [-16, 16], 'Pitches the articulated skip-hoisting jib arm'),
    ],
    [vDet('TwinWasteSkips', 'Municipal skips', 'Twin lidded lagoon waste skips seated in the steel cargo well')],
    buildVenetianRefuseBarge,
  ),
  def(
    'venetian-handcart-porter',
    'dynamic',
    [vRig('WheelAxle', 'Pneumatic wheel axle', 'rotate', 'x', [0, 360], 'Rolls the twin spoked stair-climbing handcart wheels')],
    [vDet('CargoCrateStack', 'Produce crates', 'Strapped Venetian produce crates and linen bundle on the toe-plate')],
    buildVenetianHandcartPorter,
  ),
  def(
    'venetian-street-lantern',
    'static',
    [vRig('AccessDoor', 'Column service door', 'rotate', 'y', [0, 75], 'Swings open the lower cast-iron electrical access door')],
    [vDet('LanternCrown', 'Copper cupola spire', 'Stepped hexagonal Venetian cupola roof and brass spire finial')],
    buildVenetianStreetLantern,
  ),
  def(
    'venetian-gondolier',
    'dynamic',
    [vRig('OarBadge', 'Guild chest badge', 'rotate', 'z', [-10, 10], 'Tilts the brass Venetian gondolier guild crest on the chest')],
    [vDet('PagliettaHat', 'Straw paglietta boater', 'Classic flat-crowned Venetian straw boater hat with crimson ribbon')],
    buildVenetianGondolier,
  ),
  def(
    'venetian-wellhead',
    'static',
    [vRig('DomeLid', 'Hinged iron well lid', 'rotate', 'x', [0, -55], 'Lifts the riveted wrought-iron dome cover on its rear hinges')],
    [vDet('WaterBucket', 'Oak well bucket', 'Iron-banded Venetian oak water bucket resting on the stone step')],
    buildVenetianWellhead,
  ),
  def(
    'venetian-bricola',
    'static',
    [vRig('ChannelVane', 'Lagoon tide vane', 'rotate', 'y', [-40, 40], 'Rotates the galvanized navigation wind and tide indicator vane')],
    [vDet('DaymarkBoard', 'Channel daymark', 'Painted red-and-white diamond Venetian lagoon channel sign')],
    buildVenetianBricola,
  ),
];
