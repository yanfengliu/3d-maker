import type { ProceduralAssetDef } from '../../collection-types';
import { peninsulaYardPlayMeta } from '../meta/peninsula-yard-play';
import type { ExpansionMetaItem } from '../types';
import {
  buildBackyardBbqStation,
  buildBackyardTrampoline,
  buildInflatableKiddiePool,
  buildPoolFloatRingSet,
  buildWoodenSwingSet,
} from './peninsula-yard-play-a';
import {
  buildBackyardDoghouse,
  buildBackyardSoccerGoal,
  buildKidsRideOnToyCar,
  buildKidsWoodenSandbox,
} from './peninsula-yard-play-b';
import { det, makeYardPlayDef, rig } from './peninsula-yard-play-kit';

function metaAt(index: number): ExpansionMetaItem {
  const entry = peninsulaYardPlayMeta[index];
  if (!entry) throw new Error(`Missing peninsula-yard-play meta at index ${String(index)}`);
  return entry;
}

export const peninsulaYardPlayPack: readonly ProceduralAssetDef[] = [
  makeYardPlayDef(
    metaAt(0),
    [rig('BounceBall', 'Bounce ball', 'z', [-16, 16], 'Rocks the play ball gently on the trampoline mat')],
    [det('AccessLadder', 'Access ladder', 'Removable galvanized two-rung trampoline entry ladder')],
    buildBackyardTrampoline,
  ),
  makeYardPlayDef(
    metaAt(1),
    [
      rig('LeftSwing', 'Left swing', 'x', [-20, 20], 'Swings the left belt seat forward and back'),
      rig('RightSwing', 'Right swing', 'x', [-20, 20], 'Swings the right belt seat in counter-phase'),
    ],
    [det('PlaySlide', 'Play slide', 'Detachable molded green wavy backyard fort slide')],
    buildWoodenSwingSet,
  ),
  makeYardPlayDef(
    metaAt(2),
    [rig('FloatingDuck', 'Floating duck', 'z', [-12, 12], 'Rocks the rubber duck gently across the splash basin')],
    [det('PoolToys', 'Beach ball', 'Removable striped inflatable beach ball floating in the wading pool')],
    buildInflatableKiddiePool,
  ),
  makeYardPlayDef(
    metaAt(3),
    [rig('FloatBeachBall', 'Beach ball', 'z', [-18, 18], 'Rocks the striped beach ball inside the float ring')],
    [det('FloatBeachBall', 'Beach ball', 'Removable striped beach ball resting inside the swim ring')],
    buildPoolFloatRingSet,
  ),
  makeYardPlayDef(
    metaAt(4),
    [rig('GrillHood', 'Grill hood', 'x', [-36, 0], 'Lifts the hinged stainless gas grill hood open')],
    [det('PatioCooler', 'Patio cooler', 'Detachable red-and-white lidded backyard beverage cooler')],
    buildBackyardBbqStation,
  ),
  makeYardPlayDef(
    metaAt(5),
    [rig('CastlePennant', 'Sandcastle flag', 'y', [-20, 20], 'Flutters the little sandcastle pennant flag')],
    [det('SandboxToys', 'Bucket & shovel', 'Removable toy pail and yellow shovel resting in the sand')],
    buildKidsWoodenSandbox,
  ),
  makeYardPlayDef(
    metaAt(6),
    [rig('BoneSign', 'Bone nameplate', 'z', [-10, 10], 'Gently sways the hanging bone nameplate above the arch')],
    [det('WaterBowl', 'Water bowl', 'Removable stainless pet water bowl on the front deck')],
    buildBackyardDoghouse,
  ),
  makeYardPlayDef(
    metaAt(7),
    [rig('SoccerBall', 'Soccer ball', 'x', [-30, 30], 'Rolls the paneled soccer ball beside the goal post')],
    [det('SoccerBall', 'Soccer ball', 'Removable paneled backyard soccer ball')],
    buildBackyardSoccerGoal,
  ),
  makeYardPlayDef(
    metaAt(8),
    [rig('SteeringWheel', 'Steering wheel', 'z', [-28, 28], 'Turns the toy steering wheel left and right')],
    [det('RoofHandle', 'Push handle', 'Removable parent push handle cap on the coupe roof')],
    buildKidsRideOnToyCar,
  ),
];
