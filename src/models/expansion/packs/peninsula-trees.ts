import type { ProceduralAssetDef } from '../../collection-types';
import { peninsulaTreesMeta } from '../meta/peninsula-trees';
import type { ExpansionMetaItem } from '../types';
import {
  buildCaliforniaGardenShrub,
  buildCoastLiveOak,
  buildItalianCypress,
  buildOrnamentalFloweringTree,
  buildPeninsulaBroadleaf,
} from './peninsula-trees-a';
import { det, makeYardPlayDef, rig } from './peninsula-yard-play-kit';

function metaAt(index: number): ExpansionMetaItem {
  const entry = peninsulaTreesMeta[index];
  if (!entry) throw new Error(`Missing peninsula-trees meta at index ${String(index)}`);
  return entry;
}

export const peninsulaTreesPack: readonly ProceduralAssetDef[] = [
  makeYardPlayDef(
    metaAt(0),
    [rig('OakCanopy', 'Oak canopy', 'z', [-4, 4], 'Sways the broad live oak foliage crown gently in coastal wind')],
    [det('LowerBough', 'Lower side bough', 'Optional lower outer foliage cluster on the right main bough')],
    buildCoastLiveOak,
  ),
  makeYardPlayDef(
    metaAt(1),
    [rig('BroadleafCrown', 'Sycamore crown', 'z', [-4, 4], 'Sways the upper shade canopy in the Bay breeze')],
    [det('CrownPeak', 'Crown apex', 'Optional uppermost sunlit foliage peak cluster')],
    buildPeninsulaBroadleaf,
  ),
  makeYardPlayDef(
    metaAt(2),
    [rig('CypressFoliage', 'Cypress spire', 'z', [-5, 5], 'Sways the slender Mediterranean cypress whorls')],
    [det('SpireTuft', 'Spire tip', 'Optional slender top foliage tip tuft')],
    buildItalianCypress,
  ),
  makeYardPlayDef(
    metaAt(3),
    [rig('BlossomCrown', 'Blossom crown', 'z', [-5, 5], 'Sways the spring-flowering foliage and blossom canopy')],
    [det('BlossomTop', 'Crown blossom', 'Optional upper pink blossom accent cluster')],
    buildOrnamentalFloweringTree,
  ),
  makeYardPlayDef(
    metaAt(4),
    [rig('ShrubFoliage', 'Shrub foliage', 'z', [-5, 5], 'Gently rustles the layered coastal garden shrub')],
    [det('TopBlossom', 'Top blossom cluster', 'Optional upper warm coastal blossom bud cluster')],
    buildCaliforniaGardenShrub,
  ),
];
