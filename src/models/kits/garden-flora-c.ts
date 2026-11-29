import type * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish } from '../parts';
import { gardenFloraMeta } from '../expansion/meta/garden-flora';
import { addFoliageCluster, addGnarledTrunk, addGrassTuft, addSoilMound } from './garden-botanical';
import {
  addPotShell, addStonePlinth, finalizeGardenModel, gardenMaterials,
  gBox, gCyl, gSphere, gStrut, gTorus, makeGardenClip, type GardenMaterials,
} from './garden-grammar';

function resolveFlora(id: string, p: Finish, rawParams?: ModelParamValues, defaultCw = 'english-cottage', accentMetallic = false) {
  const meta = gardenFloraMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.34);
  const m = gardenMaterials(p, cw, meta?.primary ?? '#8a5a38', meta?.accent ?? '#4d7545', accentMetallic, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

function addSucculentRosette(
  parent: T.Object3D, pos: [number, number, number], radius: number,
  mat: T.Material, innerMat: T.Material, hd: boolean, detail: boolean,
): void {
  const g = group(parent, '', pos);
  gSphere(g, [0, radius * 0.25, 0], [radius * 0.52, radius * 0.42, radius * 0.52], innerMat, hd, 10, 5);
  const rings: [number, number, number, number][] = detail
    ? [[7, radius * 0.62, 0.36, 0.56], [5, radius * 0.36, 0.72, 0.44]]
    : [[5, radius * 0.56, 0.42, 0.56]];
  for (let rIdx = 0; rIdx < rings.length; rIdx++) {
    const [count, dist, tilt, pScale] = rings[rIdx] ?? [5, radius * 0.5, 0.4, 0.5];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rIdx * 0.45;
      gSphere(
        g, [Math.cos(a) * dist, radius * (0.18 + rIdx * 0.14), Math.sin(a) * dist],
        [radius * pScale * 1.15, radius * pScale * 0.48, radius * pScale * 0.85], rIdx === 0 ? mat : innerMat, hd, 10, 5,
      ).rotation.set(0, -a, tilt, 'YXZ');
    }
  }
}

/** GF-11: Alpine Succulent Stone Bowl (real-prop) */
export function buildSucculentRockeryDish(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('succulent-rockery-dish', p, rawParams, 'zen-stone');
  const pebbles = resolved.pebbleRing !== false;

  gCyl(root, [0, 0.028, 0], 0.16, 0.175, 0.056, m.stone, hd, 22, 9);
  gCyl(root, [0, 0.068, 0], 0.055, 0.065, 0.044, m.stoneLight, hd, 14, 7);

  const pedestal = createHingeOnFrame(root, 'DishPedestal', localFrame({ x: 0, y: 0.058, z: 0 }), { axis: 'y', range: [0, 360] }).group;
  const bowl = addPotShell(pedestal, {
    pos: [0, 0, 0], profile: [[0.14, 0], [0.21, 0.045], [0.255, 0.125], [0.26, 0.155]],
    wallThickness: 0.024, floorThickness: 0.026, mat: m.primary, hd, segsHd: 26, segsStd: 10,
  });
  addSoilMound(pedestal, { pos: [0, 0.095, 0], radius: bowl.innerTopR + 0.004, height: 0.082, mat: m.soil, ...(pebbles ? { pebbleMat: m.stoneLight } : {}), hd, seed: 1101 });

  const rosettes: [number, number, number, number, boolean][] = [
    [0, 0.172, -0.02, 0.088, true], [-0.115, 0.155, 0.055, 0.068, false],
    [0.11, 0.152, -0.065, 0.066, true], [-0.07, 0.148, -0.105, 0.058, false], [0.04, 0.15, 0.105, 0.062, true],
  ];
  for (let i = 0; i < rosettes.length; i++) {
    const [rx, ry, rz, rr, useAcc] = rosettes[i] ?? [0, 0.16, 0, 0.07, true];
    addSucculentRosette(pedestal, [rx, ry, rz], rr, useAcc ? m.accent : m.foliage, m.foliageDark, hd, detail);
  }
  if (detail) {
    for (let i = 0; i < 6; i++) {
      const a = 0.6 + i * 0.42;
      gSphere(pedestal, [Math.cos(a) * 0.185, 0.155 - i * 0.004, Math.sin(a) * 0.185], [0.032, 0.026, 0.032], i % 2 === 0 ? m.accent : m.foliage, hd, 8, 5);
    }
  }
  gSphere(pedestal, [0.125, 0.158, 0.078], [0.086, 0.034, 0.072], m.stoneLight, hd, 12, 6);

  const frog = group(pedestal, 'FrogCharm', [0.125, 0.174, 0.078]);
  gSphere(frog, [0, 0.018, 0], [0.044, 0.032, 0.054], m.brass, hd, 12, 6);
  gSphere(frog, [0, 0.032, 0.02], [0.034, 0.024, 0.032], m.brass, hd, 10, 5);
  for (const sx of [-0.011, 0.011]) {
    gSphere(frog, [sx, 0.044, 0.026], [0.012, 0.012, 0.012], m.copper, hd, 8, 5);
    gSphere(frog, [sx * 2.1, 0.012, -0.012], [0.018, 0.018, 0.028], m.copper, hd, 8, 5);
  }
  mergeStaticParts(frog, { tone: 0.16, seed: 1103 });
  mergeStaticParts(pedestal, { preserveNames: new Set(['FrogCharm']), tone: 0.24, seed: 1102 });

  finalizeGardenModel(root, ['DishPedestal', 'FrogCharm'], tone, 1101);
  root.animations = [makeGardenClip(root, 'Rockery Showcase Turn', 5.0, [{ node: 'DishPedestal', prop: 'rotation', axis: 'y', values: [0, 120, 240, 360] }])];
}

/** GF-12: Half-Barrel Lavender Planter */
export function buildLavenderBarrelPlanter(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('lavender-barrel-planter', p, rawParams, 'mediterranean-terracotta');
  const hoops = resolved.ironHoops !== false;

  const barrel = addPotShell(root, {
    pos: [0, 0, 0], profile: [[0.33, 0], [0.375, 0.16], [0.40, 0.34], [0.39, 0.50], [0.38, 0.56]],
    wallThickness: 0.034, floorThickness: 0.04, mat: m.primary, hd, segsHd: 24, segsStd: 9,
  });
  if (detail) {
    const staves = hd ? 16 : 9;
    for (let i = 0; i < staves; i++) {
      const a = (i / staves) * Math.PI * 2;
      gStrut(root, [Math.cos(a) * 0.335, 0.02, Math.sin(a) * 0.335], [Math.cos(a) * 0.382, 0.54, Math.sin(a) * 0.382], 0.01, m.woodDark, hd, 6, 4);
    }
  }
  if (hoops) {
    for (const [by, br] of [[0.09, 0.362], [0.31, 0.402], [0.49, 0.394]] as const) {
      gTorus(root, [0, by, 0], br, 0.014, m.iron, hd, 7, 22, 4, 9).rotation.x = Math.PI / 2;
    }
  }
  addSoilMound(root, { pos: [0, 0.46, 0], radius: barrel.innerTopR + 0.008, height: 0.11, mat: m.soil, hd, seed: 1201 });

  // Rigged swaying lavender bush overflowing with crisp graduated purple flower spikes
  const lavender = createHingeOnFrame(root, 'LavenderSpikes', localFrame({ x: 0, y: 0.55, z: 0 }), { axis: 'z', range: [-8, 8] }).group;
  addFoliageCluster(lavender, { pos: [0, 0.10, 0], radius: 0.24, scale: [1.35, 0.72, 1.35], count: detail ? 5 : 4, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 1210 });
  addGrassTuft(lavender, { pos: [0, 0.02, 0], radius: 0.28, height: 0.28, bladeCount: detail ? 10 : 6, spread: 0.78, mat: m.foliageDark, tipMat: m.foliage, hd, seed: 1211 });
  const spikeCount = detail ? 14 : 8;
  for (let i = 0; i < spikeCount; i++) {
    const ring = i < 4 ? 0.11 : 0.24;
    const a = (i / spikeCount) * Math.PI * 2 + (i % 2) * 0.22;
    const sp = group(lavender, '', [Math.cos(a) * ring, 0.12 + (i % 3) * 0.025, Math.sin(a) * ring]);
    sp.rotation.z = -Math.cos(a) * 0.26;
    sp.rotation.x = Math.sin(a) * 0.26;
    const h = 0.26 + (i % 3) * 0.05;
    gCyl(sp, [0, h * 0.42, 0], 0.006, 0.008, h * 0.9, m.foliage, hd, 6, 4);
    const bMat = i % 3 === 0 ? m.blossom : m.accent;
    for (let k = 0; k < 3; k++) {
      const s = 0.052 - k * 0.01;
      gSphere(sp, [0, h * 0.62 + k * 0.048, 0], [s, s * 1.35, s], bMat, hd, 8, 4);
    }
  }
  mergeStaticParts(lavender, { tone: 0.26, seed: 1202 });

  const stake = group(root, 'StakeSign', [0.16, 0.54, 0.26]);
  gBox(stake, [0, 0.08, 0], [0.022, 0.22, 0.016], m.woodDark, hd, 0.003);
  gBox(stake, [0, 0.19, 0.012], [0.18, 0.088, 0.018], m.cedar, hd, 0.004).rotation.x = -0.18;
  if (detail) box(stake, [0, 0.19, 0.023], [0.14, 0.054, 0.005], m.stoneLight).rotation.x = -0.18;
  mergeStaticParts(stake, { tone: 0.2, seed: 1203 });

  finalizeGardenModel(root, ['LavenderSpikes', 'StakeSign'], tone, 1201);
  root.animations = [makeGardenClip(root, 'Lavender Breeze', 3.4, [{ node: 'LavenderSpikes', prop: 'rotation', axis: 'z', values: [0, 7, -7, 0] }])];
}

function addHerbTroughContents(pivot: T.Group, m: GardenMaterials, hd: boolean, detail: boolean, handles: boolean, seed: number): void {
  gBox(pivot, [0, 0, 0], [0.82, 0.155, 0.21], m.accent, hd, 0.008);
  gBox(pivot, [0, 0.082, 0], [0.85, 0.02, 0.235], m.iron, hd, 0.005);
  for (const sx of [-0.435, 0.435]) {
    gCyl(pivot, [sx, 0, 0], 0.012, 0.012, 0.055, m.iron, hd, 8, 4).rotation.z = Math.PI / 2;
    if (handles) gTorus(pivot, [sx * 0.99, 0.02, 0], 0.032, 0.006, m.iron, hd, 6, 12, 4, 7).rotation.y = Math.PI / 2;
  }
  addSoilMound(pivot, { pos: [0, 0.055, 0], shape: 'rect', width: 0.78, depth: 0.175, height: 0.048, mat: m.soil, hd, seed });
  for (let i = 0; i < 2; i++) {
    const hx = i === 0 ? -0.21 : 0.21;
    addFoliageCluster(pivot, { pos: [hx, 0.135, 0], radius: 0.095, scale: [1.45, 0.85, 0.92], count: 4, mat: i === 0 ? m.foliage : m.foliageDark, darkMat: m.foliageDark, hd, seed: seed + i * 13 });
  }
  // Lush central herb cushion seamlessly bridging left & right mounds (zero floating blooms!)
  gSphere(pivot, [0, 0.132, 0], [0.24, 0.115, 0.16], m.foliage, hd, 9, 4);
  if (detail) {
    for (const [bx, bz] of [[-0.22, 0.015], [0, -0.005], [0.22, 0.015]] as const) {
      gSphere(pivot, [bx, 0.178, bz], [0.058, 0.044, 0.052], bx === 0 ? m.blossom : m.foliage, hd, 8, 4);
    }
  }
}

/** GF-13: A-Frame Vertical Herb Rack */
export function buildVerticalHerbWallRack(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('vertical-herb-wall-rack', p, rawParams, 'english-cottage', true);
  const handles = resolved.sideHandles !== false;

  for (const sx of [-0.46, 0.46]) {
    gStrut(root, [sx, 0.01, 0.26], [sx, 1.50, 0.0], 0.028, m.primary, hd, 10, 5);
    gBox(root, [sx, 0.018, 0.26], [0.068, 0.036, 0.074], m.woodDark, hd, 0.005);
  }
  gBox(root, [0, 1.50, -0.01], [1.02, 0.058, 0.088], m.woodDark, hd, 0.008);
  box(root, [0, 0.20, 0.225], [0.92, 0.038, 0.038], m.primary);

  const rearLeg = createHingeOnFrame(root, 'RearLeg', localFrame({ x: 0, y: 1.47, z: -0.04 }), { axis: 'x', range: [-14, 10] }).group;
  for (const sx of [-0.44, 0.44]) {
    gStrut(rearLeg, [sx, 0, 0], [sx, -1.455, -0.32], 0.025, m.primary, hd, 10, 5);
    gBox(rearLeg, [sx, -1.452, -0.32], [0.064, 0.036, 0.072], m.woodDark, hd, 0.005);
  }
  box(rearLeg, [0, -0.82, -0.18], [0.88, 0.036, 0.034], m.primary);
  box(rearLeg, [0, -1.24, -0.27], [0.88, 0.036, 0.034], m.primary);
  mergeStaticParts(rearLeg, { tone: 0.22, seed: 1302 });

  const tiers: [string, number, number, number][] = [['TopTrough', 1.16, 0.06, 1310], ['MidTrough', 0.78, 0.125, 1320], ['LowTrough', 0.40, 0.19, 1330]];
  for (const [name, ty, tz, seed] of tiers) {
    const trough = createHingeOnFrame(root, name, localFrame({ x: 0, y: ty, z: tz }), { axis: 'x', range: [-14, 18] }).group;
    addHerbTroughContents(trough, m, hd, detail, handles, seed);
    mergeStaticParts(trough, { tone: 0.24, seed });
  }

  const labels = group(root, 'CopperLabels', [0, 0, 0]);
  for (const [, ty, tz] of tiers) {
    box(labels, [0.495, ty + 0.04, tz + 0.015], [0.016, 0.054, 0.095], m.copper);
    if (detail) gSphere(labels, [0.506, ty + 0.04, tz + 0.015], [0.012, 0.012, 0.012], m.brass, hd, 8, 4);
  }
  mergeStaticParts(labels, { tone: 0.16, seed: 1305 });

  finalizeGardenModel(root, ['RearLeg', 'TopTrough', 'MidTrough', 'LowTrough', 'CopperLabels'], tone, 1301);
  root.animations = [
    makeGardenClip(root, 'Sun-Tilt Herb Troughs', 3.8, [
      { node: 'TopTrough', prop: 'rotation', axis: 'x', values: [0, 14, -10, 0] },
      { node: 'MidTrough', prop: 'rotation', axis: 'x', values: [0, 14, -10, 0] },
      { node: 'LowTrough', prop: 'rotation', axis: 'x', values: [0, 14, -10, 0] },
      { node: 'RearLeg', prop: 'rotation', axis: 'x', values: [0, -8, -8, 0] },
    ]),
  ];
}

/** GF-14: Wisteria Bonsai Pergola Pot */
export function buildWisteriaPatioPlanter(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('wisteria-patio-planter', p, rawParams, 'zen-stone');
  const pergola = resolved.pergolaBeam !== false;

  // 4 glazed ceramic feet resting cleanly at y = 0.032..0.096 atop the DripTray floor (zero coplanar y = 0!)
  for (const [fx, fz] of [[-0.42, -0.22], [0.42, -0.22], [-0.42, 0.22], [0.42, 0.22]] as const) {
    gBox(root, [fx, 0.064, fz], [0.11, 0.064, 0.10], m.primary, hd, 0.008);
  }
  gBox(root, [0, 0.255, 0], [1.02, 0.34, 0.58], m.primary, hd, 0.018);
  gBox(root, [0, 0.435, 0], [1.08, 0.048, 0.64], m.primary, hd, 0.012);
  if (detail) box(root, [0, 0.365, 0], [1.045, 0.022, 0.605], m.stoneLight);
  addSoilMound(root, { pos: [0, 0.395, 0], shape: 'rect', width: 0.94, depth: 0.50, height: 0.085, mat: m.soil, ...(detail ? { pebbleMat: m.stoneLight } : {}), hd, seed: 1401 });

  if (pergola) {
    for (const sx of [-0.40, 0.40]) {
      gBox(root, [sx, 0.99, 0], [0.062, 1.18, 0.062], m.cedar, hd, 0.006);
      gStrut(root, [sx, 1.33, 0], [sx - Math.sign(sx) * 0.16, 1.55, 0], 0.018, m.woodDark, hd, 6, 4);
    }
    gBox(root, [0, 1.57, 0], [1.08, 0.064, 0.084], m.woodDark, hd, 0.008);
    for (let i = -2; i <= 2; i++) box(root, [i * 0.22, 1.62, 0], [0.046, 0.044, 0.44], m.cedar);
  }

  addGnarledTrunk(root, {
    points: [[-0.26, 0.41, 0.04], [-0.30, 0.79, -0.03], [-0.22, 1.17, 0.04], [-0.04, 1.45, 0], [0.24, 1.47, -0.02]],
    baseRadius: 0.052, topRadius: 0.022, mat: m.woodDark, hd, rootFlare: true,
  });

  // Rigged swaying wisteria canopy & 8 cascading purple pendant racemes
  const racemes = createHingeOnFrame(root, 'WisteriaRacemes', localFrame({ x: 0, y: 1.47, z: 0 }), { axis: 'x', range: [-8, 8] }).group;
  for (const [cx, cz, cr] of [[-0.28, 0.02, 0.19], [0, -0.02, 0.22], [0.28, 0.02, 0.19]] as const) {
    addFoliageCluster(racemes, { pos: [cx, 0.07, cz], radius: cr, scale: [1.28, 0.56, 1.12], count: detail ? 5 : 4, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 1410 + Math.round(cx * 10) });
  }
  const hangPts: [number, number, number][] = [
    [-0.32, 0.02, 0.12], [-0.18, 0.04, -0.10], [-0.06, 0.03, 0.14], [0.08, 0.04, -0.12],
    [0.20, 0.02, 0.12], [0.32, 0.03, -0.08], [0.0, 0.04, 0.02], [-0.24, 0.03, 0.0],
  ];
  for (let i = 0; i < (detail ? hangPts.length : 5); i++) {
    const [hx, hy, hz] = hangPts[i] ?? [0, 0, 0];
    const bMat = i % 2 === 0 ? m.accent : m.blossom;
    gCyl(racemes, [hx, hy - 0.14, hz], 0.008, 0.005, 0.30, m.foliage, hd, 6, 4);
    for (let k = 0; k < 4; k++) {
      const s = 0.095 - k * 0.016;
      gSphere(racemes, [hx, hy - 0.04 - k * 0.072, hz], [s, s * 1.18, s], bMat, hd, 9, 4);
    }
  }
  mergeStaticParts(racemes, { tone: 0.26, seed: 1402 });

  const tray = group(root, 'DripTray', [0, 0, 0]);
  gBox(tray, [0, 0.015, 0], [1.12, 0.03, 0.70], m.stoneLight, hd, 0.008);
  for (const sz of [-0.335, 0.335]) gBox(tray, [0, 0.038, sz], [1.12, 0.036, 0.032], m.stoneLight, hd, 0.006);
  for (const sx of [-0.545, 0.545]) gBox(tray, [sx, 0.038, 0], [0.032, 0.036, 0.66], m.stoneLight, hd, 0.006);
  mergeStaticParts(tray, { tone: 0.18, seed: 1403 });

  finalizeGardenModel(root, ['WisteriaRacemes', 'DripTray'], tone, 1401);
  root.animations = [makeGardenClip(root, 'Wisteria Cascade Sway', 4.0, [{ node: 'WisteriaRacemes', prop: 'rotation', axis: 'x', values: [0, 7, -7, 0] }])];
}

/** GF-15: Dwarf Crimson Maple Planter */
export function buildJapaneseMaplePlanter(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('japanese-maple-planter', p, rawParams, 'zen-stone');
  const trim = resolved.graniteTrim !== false;

  const plinth = addStonePlinth(root, { width: 0.84, height: 0.11, stoneMat: m.stone, capMat: m.primary, hd, shape: 'octagonal', steps: 2 });
  const pot = addPotShell(root, {
    pos: [0, plinth.topY - 0.01, 0], profile: [[0.34, 0], [0.40, 0.20], [0.44, 0.42], [0.45, 0.46]],
    wallThickness: 0.042, floorThickness: 0.045, mat: m.primary, hd, segsHd: 16, segsStd: 8,
  });
  if (trim) addStonePlinth(root, { pos: [0, pot.topY - 0.048, 0], width: 0.94, height: 0.056, stoneMat: m.primary, capMat: m.stoneLight, hd, shape: 'octagonal', steps: 1 });
  addSoilMound(root, { pos: [0, pot.topY - 0.075, 0], radius: pot.innerTopR + 0.01, height: 0.095, mat: m.soil, hd, seed: 1501 });

  addGnarledTrunk(root, {
    points: [[-0.08, 0.48, 0.04], [-0.12, 0.72, 0.02], [-0.04, 0.96, -0.02], [0.06, 1.18, 0.01]],
    baseRadius: 0.064, topRadius: 0.036, mat: m.woodDark, hd, rootFlare: true,
  });

  const canopy = createHingeOnFrame(root, 'MapleCanopy', localFrame({ x: 0.05, y: 1.14, z: 0.01 }), { axis: 'z', range: [-6, 6] }).group;
  const clouds: [number, number, number, number][] = [
    [-0.34, 0.16, 0.16, 0.23], [0.30, 0.27, -0.11, 0.22], [-0.12, 0.37, -0.25, 0.20],
    [0.16, 0.33, 0.22, 0.20], [-0.02, 0.50, -0.02, 0.23],
  ];
  for (let i = 0; i < clouds.length; i++) {
    const [cx, cy, cz, cr] = clouds[i] ?? [0, 0.3, 0, 0.22];
    addGnarledTrunk(canopy, { points: [[0, -0.02, 0], [cx * 0.52, cy * 0.55, cz * 0.52], [cx * 0.85, cy * 0.88, cz * 0.85]], baseRadius: 0.028, topRadius: 0.014, mat: m.woodDark, hd, rootFlare: false, segsHd: 10 });
    addFoliageCluster(canopy, { pos: [cx, cy, cz], radius: cr, scale: [1.32, 0.54, 1.22], count: detail ? 5 : 4, mat: m.accent, darkMat: m.accent, hd, seed: 1517 + i * 23 });
  }
  mergeStaticParts(canopy, { tone: 0.34, seed: 1502 });

  const rocks = group(root, 'MossRocks', [0, pot.topY - 0.01, 0]);
  const rSpecs: [number, number, number, [number, number, number]][] = [
    [0.20, 0.04, 0.12, [0.16, 0.11, 0.13]], [-0.22, 0.035, -0.14, [0.14, 0.095, 0.12]], [0.14, 0.03, -0.18, [0.11, 0.08, 0.10]],
  ];
  for (const [rx, ry, rz, rs] of rSpecs) {
    gSphere(rocks, [rx, ry, rz], rs, m.stone, hd, 12, 6);
    if (detail) gSphere(rocks, [rx, ry + rs[1] * 0.36, rz], [rs[0] * 0.78, rs[1] * 0.34, rs[2] * 0.76], m.foliageDark, hd, 10, 5);
  }
  mergeStaticParts(rocks, { tone: 0.24, seed: 1503 });

  finalizeGardenModel(root, ['MapleCanopy', 'MossRocks'], tone, 1501);
  root.animations = [makeGardenClip(root, 'Maple Autumn Breeze', 4.2, [{ node: 'MapleCanopy', prop: 'rotation', axis: 'z', values: [0, 5, -5, 0] }])];
}
