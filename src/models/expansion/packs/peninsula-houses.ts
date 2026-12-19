import type { ProceduralAssetDef } from '../../collection-types';
import { peninsulaHousesMeta } from '../meta/peninsula-houses';
import type { ExpansionMetaItem } from '../types';
import {
  buildCaliforniaRanch,
  buildCraftsmanBungalow,
  buildSpanishMission,
} from './peninsula-houses-a';
import {
  buildMidCenturyEichler,
  buildTwoStoryPeninsulaBay,
} from './peninsula-houses-b';
import { makeHouseDef } from './peninsula-houses-kit';
import { det } from './peninsula-yard-play-kit';

function metaAt(index: number): ExpansionMetaItem {
  const entry = peninsulaHousesMeta[index];
  if (!entry) throw new Error(`Missing peninsula-houses meta at index ${String(index)}`);
  return entry;
}

export const peninsulaHousesPack: readonly ProceduralAssetDef[] = [
  makeHouseDef(
    metaAt(0),
    [det('BrickChimney', 'Brick chimney', 'Optional roof-mounted brick masonry fireplace chimney')],
    buildCaliforniaRanch,
  ),
  makeHouseDef(
    metaAt(1),
    [det('StoneChimney', 'Stone chimney', 'Optional side river-stone Craftsman fireplace chimney')],
    buildCraftsmanBungalow,
  ),
  makeHouseDef(
    metaAt(2),
    [det('MissionChimney', 'Stucco chimney', 'Optional terracotta-capped Spanish mission chimney')],
    buildSpanishMission,
  ),
  makeHouseDef(
    metaAt(3),
    [det('ModernFlue', 'Fireplace flue', 'Optional roof-mounted mid-century fireplace chimney flue')],
    buildMidCenturyEichler,
  ),
  makeHouseDef(
    metaAt(4),
    [det('SideBrickChimney', 'Side chimney', 'Optional full-height side masonry brick chimney')],
    buildTwoStoryPeninsulaBay,
  ),
];
