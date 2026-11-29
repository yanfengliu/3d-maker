import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, mesh, type Finish, type Point } from '../parts';
import { gardenPatioMeta } from '../expansion/meta/garden-patio';
import {
  addCurvedTube,
  addPotShell,
  addSpokedWheel,
  addStonePlinth,
  finalizeGardenModel,
  gBox,
  gCone,
  gCyl,
  gSphere,
  gStrut,
  gTorus,
  gardenMaterials,
  makeGardenClip,
} from './garden-grammar';

function resolvePatio(id: string, p: Finish, raw?: ModelParamValues, cwDef = 'mediterranean-terracotta', accentMetal = false) {
  const meta = gardenPatioMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, raw);
  const cw = String(resolved.colorway ?? cwDef);
  const tone = Number(resolved.tone ?? 0.34);
  const m = gardenMaterials(p, cw, meta?.primary ?? '#94673f', meta?.accent ?? '#dfd4be', accentMetal, cwDef);
  return { resolved, tone, m, hd: p.hd };
}

function addUmbrellaShell(parent: T.Object3D, r: number, h: number, y: number, mat: T.Material): void {
  const t = 0.028;
  const pts = [
    new T.Vector2(0, h - t), new T.Vector2(0.07, h - t), new T.Vector2(r * 0.56, h * 0.54 - t),
    new T.Vector2(r - 0.02, -t * 0.6), new T.Vector2(r, 0), new T.Vector2(r * 0.56, h * 0.54),
    new T.Vector2(0.07, h), new T.Vector2(0, h),
  ];
  const geo = new T.LatheGeometry(pts, 8);
  geo.computeVertexNormals();
  mesh(parent, geo, mat, [0, y, 0]);
}

/** GP-06: Curved Larch Hammock Stand */
export function buildCurvedArcHammockStand(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('curved-arc-hammock-stand', p, rawParams, 'mediterranean-terracotta', false);
  const spreaderBars = resolved.spreaderBars !== false;

  // Grounded dark-wood end foot pads (y = 0..0.036) supporting raised transverse larch beams (y = 0.018..0.098, zero y=0 Z-fight!)
  for (const sx of [-1, 1]) {
    gBox(root, [sx * 0.72, 0.058, 0], [0.11, 0.08, 1.02], m.primary, hd, 0.012);
    gBox(root, [sx * 0.72, 0.11, 0], [0.14, 0.055, 0.14], m.iron, hd, 0.008);
    for (const sz of [-0.45, 0.45]) gBox(root, [sx * 0.72, 0.018, sz], [0.125, 0.036, 0.1], m.woodDark, hd, 0.006);
  }
  const arcPts: Point[] = [[-1.42, 1.14, 0], [-1.12, 0.56, 0], [-0.72, 0.15, 0], [0, 0.11, 0], [0.72, 0.15, 0], [1.12, 0.56, 0], [1.42, 1.14, 0]];
  addCurvedTube(root, { points: arcPts, radius: 0.048, mat: m.primary, hd, tubularSegsHd: 30, tubularSegsStd: 11 });
  for (const sz of [-0.085, 0.085]) gBox(root, [0, 0.105, sz], [1.46, 0.045, 0.036], m.woodDark, hd, 0.006);
  for (const sx of [-1, 1]) gCyl(root, [sx * 1.41, 1.14, 0], 0.054, 0.054, 0.08, m.iron, hd, 12, 6).rotation.z = sx * 0.6;

  const sling = createHingeOnFrame(root, 'HammockSling', localFrame({ x: 0, y: 1.12, z: 0 }), { axis: 'x', range: [-14, 14] }).group;
  for (const sx of [-1, 1]) {
    gStrut(sling, [sx * 1.4, 0.01, 0], [sx * 1.06, -0.3, 0], 0.012, m.iron, hd);
    gSphere(sling, [sx * 1.4, 0.01, 0], 0.036, m.iron, hd, 10, 5);
    const barZ = spreaderBars ? 0.34 : 0.14;
    if (spreaderBars) gBox(sling, [sx * 0.9, -0.35, 0], [0.048, 0.032, 0.8], m.cedar, hd, 0.006);
    for (const sz of [-barZ, 0, barZ]) gStrut(sling, [sx * 1.06, -0.3, 0], [sx * 0.88, -0.35, sz], 0.009, m.fabric, hd);
  }

  const segs = hd ? 12 : 6;
  for (let i = 0; i < segs; i++) {
    const t0 = -1 + (2 * i) / segs, t1 = -1 + (2 * (i + 1)) / segs, tm = (t0 + t1) * 0.5;
    const x0 = t0 * 0.88, x1 = t1 * 0.88, y0 = -0.35 - (1 - t0 * t0) * 0.28, y1 = -0.35 - (1 - t1 * t1) * 0.28;
    const w = Math.hypot(x1 - x0, y1 - y0) + 0.024, ang = Math.atan2(y1 - y0, x1 - x0);
    const bedW = spreaderBars ? 0.78 : 0.52 + (1 - tm * tm) * 0.26;
    gBox(sling, [(x0 + x1) * 0.5, (y0 + y1) * 0.5, 0], [w, 0.042, bedW], m.accent, hd, 0.01).rotation.z = ang;
    if (detail) {
      // Side piping proud of bed by 8 mm on top, bottom & outboard edges (zero coplanar Z-fight!)
      for (const sz of [-1, 1]) {
        gBox(sling, [(x0 + x1) * 0.5, (y0 + y1) * 0.5, sz * (bedW * 0.5 + 0.008)], [w, 0.056, 0.026], m.primary, false).rotation.z = ang;
      }
    }
  }

  const pillow = group(sling, 'BolsterPillow', [0.54, -0.49, 0]);
  gCyl(pillow, [0, 0, 0], 0.075, 0.075, 0.48, m.fabric, hd, 16, 8).rotation.x = Math.PI / 2;
  if (detail) for (const sz of [-0.24, 0.24]) gSphere(pillow, [0, 0, sz], [0.05, 0.05, 0.03], m.primary, hd, 8, 5);
  mergeStaticParts(pillow, { tone: 0.22, seed: 603 });
  mergeStaticParts(sling, { preserveNames: new Set(['BolsterPillow']), tone: 0.24, seed: 602 });

  finalizeGardenModel(root, ['HammockSling', 'BolsterPillow'], tone, 601);
  root.animations = [makeGardenClip(root, 'Hammock Sway', 3.4, [{ node: 'HammockSling', prop: 'rotation', axis: 'x', values: [0, 12, -12, 0] }])];
}

/** GP-07: Teak Garden Chaise Lounger */
export function buildTeakPoolsideChaiseLounger(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('teak-poolside-chaise-lounger', p, rawParams, 'mediterranean-terracotta', false);
  const padded = resolved.paddedMattress !== false;

  for (const sx of [-1, 1]) {
    gBox(root, [sx * 0.34, 0.32, 0], [0.052, 0.078, 1.9], m.primary, hd, 0.008);
    // Front legs rest atop grounded brass floor glides (y = 0..0.032) with zero coplanar y=0 overlap
    gBox(root, [sx * 0.34, 0.016, 0.78], [0.064, 0.032, 0.066], m.brass, hd, 0.004);
    gBox(root, [sx * 0.34, 0.175, 0.78], [0.056, 0.29, 0.058], m.primary, hd, 0.008);
    gBox(root, [sx * 0.34, 0.21, -0.74], [0.052, 0.24, 0.06], m.primary, hd, 0.007);
  }
  for (const cz of [-0.88, -0.06, 0.88]) gBox(root, [0, 0.32, cz], [0.68, 0.065, 0.048], m.woodDark, hd, 0.007);
  for (let i = 0; i < 10; i++) gBox(root, [0, 0.352, -0.02 + i * 0.095], [0.64, 0.022, 0.072], m.primary, hd, 0.004);
  gCyl(root, [0, 0.11, -0.74], 0.016, 0.016, 0.82, m.brass, hd, 10, 6).rotation.z = Math.PI / 2;

  for (const [name, sx, seed] of [['RearLeftWheel', -1, 704], ['RearRightWheel', 1, 705]] as const) {
    const wh = createHingeOnFrame(root, name, localFrame({ x: sx * 0.39, y: 0.11, z: -0.74 }), { axis: 'x', range: [0, 360] }).group;
    addSpokedWheel(wh, { radius: 0.11, rimThickness: 0.038, spokes: 6, rimMat: m.primary, tireMat: m.iron, hubMat: m.brass, axis: 'x', hd });
    mergeStaticParts(wh, { tone: 0.2, seed });
  }
  if (padded) gBox(root, [0, 0.398, 0.44], [0.64, 0.074, 0.94], m.accent, hd, 0.022);

  // Positive rx = +32 tilts the -Z backrest cleanly UPWARD into +Y!
  const back = createHingeOnFrame(root, 'ReclineBack', localFrame({ x: 0, y: 0.37, z: -0.07, rx: 32 }), { axis: 'x', range: [-24, 22] }).group;
  for (const sx of [-1, 1]) {
    gBox(back, [sx * 0.29, 0.02, -0.4], [0.046, 0.044, 0.82], m.primary, hd, 0.007);
    gCyl(back, [sx * 0.31, 0, 0], 0.016, 0.016, 0.06, m.brass, hd, 10, 5).rotation.z = Math.PI / 2;
  }
  gBox(back, [0, 0.02, -0.79], [0.54, 0.038, 0.048], m.woodDark, hd, 0.007);
  for (let i = 0; i < 7; i++) gBox(back, [0, 0.032, -0.1 - i * 0.1], [0.56, 0.02, 0.074], m.primary, hd, 0.004);
  if (padded) {
    gBox(back, [0, 0.076, -0.42], [0.62, 0.07, 0.78], m.accent, hd, 0.022);
    if (detail) gBox(back, [0, 0.118, -0.66], [0.46, 0.048, 0.14], m.fabric, hd, 0.018);
  }
  mergeStaticParts(back, { tone: 0.24, seed: 702 });

  const tray = group(root, 'DrinkTray', [0.16, 0.285, 0.14]);
  gBox(tray, [0, 0, 0], [0.4, 0.024, 0.3], m.cedar, hd, 0.006);
  if (detail) {
    gBox(tray, [0.185, 0.018, 0], [0.022, 0.018, 0.28], m.woodDark, hd, 0.004);
    gCyl(tray, [0.12, 0.018, 0.06], 0.042, 0.042, 0.014, m.brass, hd, 12, 6);
  }
  mergeStaticParts(tray, { tone: 0.22, seed: 703 });

  const towel = group(root, 'RolledTowel', [0, padded ? 0.495 : 0.425, 0.74]);
  gCyl(towel, [0, 0, 0], 0.068, 0.068, 0.44, m.accent, hd, 16, 8).rotation.z = Math.PI / 2;
  if (detail) {
    for (const sx of [-0.12, 0.12]) gCyl(towel, [sx, 0, 0], 0.075, 0.075, 0.042, m.terracotta, hd, 16, 8).rotation.z = Math.PI / 2;
  }
  mergeStaticParts(towel, { tone: 0.24, seed: 706 });

  finalizeGardenModel(root, ['ReclineBack', 'DrinkTray', 'RearLeftWheel', 'RearRightWheel', 'RolledTowel'], tone, 701);
  root.animations = [
    makeGardenClip(root, 'Lounger Adjust', 3.4, [
      { node: 'ReclineBack', prop: 'rotation', axis: 'x', values: [0, -18, 16, 0] },
      { node: 'DrinkTray', prop: 'position', axis: 'x', values: [0, 0.22, 0.22, 0] },
      { node: 'RearLeftWheel', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'RearRightWheel', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
    ]),
  ];
}

/** GP-08: Clay Garden Chiminea Fireplace */
export function buildTerracottaGardenChiminea(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('terracotta-garden-chiminea', p, rawParams, 'mediterranean-terracotta', true);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + Math.PI / 6, ca = Math.cos(a), sa = Math.sin(a);
    addCurvedTube(root, { points: [[ca * 0.34, 0.02, sa * 0.34], [ca * 0.29, 0.18, sa * 0.29], [ca * 0.24, 0.38, sa * 0.24]], radius: 0.02, mat: m.accent, hd });
    gSphere(root, [ca * 0.34, 0.02, sa * 0.34], 0.044, m.accent, hd, 10, 5);
  }
  gTorus(root, [0, 0.14, 0], 0.295, 0.016, m.accent, hd).rotation.x = Math.PI / 2;
  gTorus(root, [0, 0.34, 0], 0.255, 0.018, m.accent, hd).rotation.x = Math.PI / 2;

  addPotShell(root, {
    pos: [0, 0.22, 0],
    profile: [[0.14, 0], [0.24, 0.08], [0.29, 0.24], [0.27, 0.42], [0.17, 0.58], [0.135, 0.78], [0.115, 0.98], [0.132, 1.03]],
    wallThickness: 0.032, floorThickness: 0.04, mat: m.primary, hd, segsHd: 24, segsStd: 9, solidFillY: 0.38,
  });

  gBox(root, [0, 0.5, 0.245], [0.27, 0.25, 0.1], m.primary, hd, 0.014);
  gBox(root, [0, 0.5, 0.27], [0.21, 0.19, 0.068], m.woodDark, hd, 0.006);
  gSphere(root, [0, 0.46, 0.285], [0.15, 0.075, 0.08], m.glow, hd);
  for (const ang of [-0.45, 0.45]) {
    const log = gCyl(root, [0, 0.47, 0.29], 0.022, 0.024, 0.14, m.woodDark, hd, 8, 5);
    log.rotation.set(0, ang, Math.PI / 2 + ang * 0.4);
  }
  if (resolved.embossedBands !== false) {
    for (const [ry, rr] of [[0.46, 0.292], [0.78, 0.175], [1.18, 0.125]] as const) {
      gTorus(root, [0, ry, 0], rr, 0.015, m.terracotta, hd).rotation.x = Math.PI / 2;
    }
  }
  if (detail) {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      gSphere(root, [Math.cos(a) * 0.292, 0.46, Math.sin(a) * 0.292], 0.028, m.terracotta, hd, 8, 5);
    }
  }

  const door = createHingeOnFrame(root, 'SparkDoor', localFrame({ x: -0.11, y: 0.5, z: 0.315 }), { axis: 'y', range: [-88, 0] }).group;
  gBox(door, [0.11, 0.095, 0], [0.22, 0.022, 0.02], m.accent, hd, 0.004);
  gBox(door, [0.11, -0.095, 0], [0.22, 0.022, 0.02], m.accent, hd, 0.004);
  gBox(door, [0.01, 0, 0], [0.024, 0.21, 0.022], m.accent, hd, 0.004);
  gBox(door, [0.21, 0, 0], [0.024, 0.21, 0.022], m.accent, hd, 0.004);
  for (let i = 1; i <= 4; i++) gCyl(door, [i * 0.044, 0, 0], 0.005, 0.005, 0.18, m.accent, hd, 8, 5);
  gSphere(door, [0.21, 0, 0.024], 0.026, m.brass, hd, 8, 5);
  mergeStaticParts(door, { tone: 0.18, seed: 802 });

  const lid = group(root, 'ClayRainLid', [0, 1.245, 0]);
  gCyl(lid, [0, 0.016, 0], 0.145, 0.15, 0.032, m.primary, hd, 20, 8);
  gCone(lid, [0, 0.068, 0], 0.142, 0.075, m.primary, hd, 20, 8);
  gSphere(lid, [0, 0.115, 0], 0.045, m.terracotta, hd, 10, 6);
  mergeStaticParts(lid, { tone: 0.24, seed: 803 });

  finalizeGardenModel(root, ['SparkDoor', 'ClayRainLid'], tone, 801);
  root.animations = [makeGardenClip(root, 'Open Hearth Door', 2.6, [{ node: 'SparkDoor', prop: 'rotation', axis: 'y', values: [0, -76, -76, 0] }])];
}

/** GP-09: Circular Stone Fire Bowl */
export function buildStoneGardenFirePit(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('stone-garden-fire-pit', p, rawParams, 'zen-stone', true);
  addStonePlinth(root, { width: 1.32, height: 0.1, stoneMat: m.primary, capMat: m.stoneLight, hd, shape: 'round', steps: 1 });
  gCyl(root, [0, 0.27, 0], 0.56, 0.58, 0.34, m.primary, hd, 22, 10);
  const blocks = hd ? 14 : 10;
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < blocks; i++) {
      const a = ((i + row * 0.5) / blocks) * Math.PI * 2;
      gBox(root, [Math.cos(a) * 0.565, 0.18 + row * 0.17, Math.sin(a) * 0.565], [0.22, 0.14, 0.12], m.primary, hd, 0.01).rotation.y = -a + Math.PI / 2;
    }
  }
  if (resolved.copingLedge !== false) {
    const segs = hd ? 12 : 8;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      gBox(root, [Math.cos(a) * 0.54, 0.47, Math.sin(a) * 0.54], [0.29, 0.062, 0.24], m.stoneLight, hd, 0.01).rotation.y = -a + Math.PI / 2;
    }
  }
  addPotShell(root, {
    pos: [0, 0.34, 0], profile: [[0.32, 0], [0.42, 0.06], [0.46, 0.14], [0.49, 0.165]],
    wallThickness: 0.025, floorThickness: 0.03, mat: m.accent, hd, segsHd: 24, segsStd: 10, solidFillY: 0.06,
  });
  gCyl(root, [0, 0.415, 0], 0.36, 0.38, 0.036, m.woodDark, hd, 16, 8);
  gSphere(root, [0, 0.445, 0], [0.34, 0.085, 0.34], m.glow, hd);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.35;
    gCyl(root, [Math.cos(a) * 0.09, 0.48, Math.sin(a) * 0.09], 0.034, 0.038, 0.32, m.woodDark, hd, 8, 5).rotation.set(0, a, Math.PI / 2 - 0.35);
  }
  gCyl(root, [0.56, 0.5, 0], 0.032, 0.038, 0.24, m.iron, hd, 12, 6);

  const grill = createHingeOnFrame(root, 'GrillGrateArm', localFrame({ x: 0.56, y: 0.62, z: 0 }), { axis: 'y', range: [-70, 70] }).group;
  gCyl(grill, [0, 0.07, 0], 0.018, 0.018, 0.22, m.iron, hd, 10, 5);
  gStrut(grill, [0, 0.14, 0], [-0.34, 0.14, 0], 0.014, m.iron, hd);
  gTorus(grill, [-0.52, 0.14, 0], 0.19, 0.012, m.iron, hd).rotation.x = Math.PI / 2;
  for (let i = -3; i <= 3; i++) {
    const dz = i * 0.048, halfW = Math.sqrt(Math.max(0.01, 0.185 * 0.185 - dz * dz));
    gBox(grill, [-0.52, 0.14, dz], [halfW * 2, 0.01, 0.01], m.iron, false);
  }
  if (detail) gCyl(grill, [0.07, 0.14, 0], 0.016, 0.016, 0.11, m.cedar, hd, 10, 5).rotation.z = Math.PI / 2;
  mergeStaticParts(grill, { tone: 0.18, seed: 902 });

  const dome = group(root, 'SparkScreenDome', [0, 0.505, 0]);
  gTorus(dome, [0, 0.01, 0], 0.44, 0.016, m.accent, hd).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4, ca = Math.cos(a), sa = Math.sin(a);
    addCurvedTube(dome, {
      points: [[-ca * 0.44, 0.01, -sa * 0.44], [-ca * 0.26, 0.125, -sa * 0.26], [0, 0.155, 0], [ca * 0.26, 0.125, sa * 0.26], [ca * 0.44, 0.01, sa * 0.44]],
      radius: 0.01, mat: m.iron, hd,
    });
  }
  if (detail) gTorus(dome, [0, 0.095, 0], 0.3, 0.009, m.iron, hd).rotation.x = Math.PI / 2;
  gTorus(dome, [0, 0.185, 0], 0.032, 0.009, m.brass, hd).rotation.y = Math.PI / 2;
  mergeStaticParts(dome, { tone: 0.18, seed: 903 });

  finalizeGardenModel(root, ['GrillGrateArm', 'SparkScreenDome'], tone, 901);
  root.animations = [makeGardenClip(root, 'Swing Grill Grate', 3.0, [{ node: 'GrillGrateArm', prop: 'rotation', axis: 'y', values: [0, 62, -56, 0] }])];
}

/** GP-10: Cedar Garden Picnic Table */
export function buildPicnicTableUmbrellaSet(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('picnic-table-umbrella-set', p, rawParams, 'english-cottage', false);
  for (const sx of [-1, 1]) {
    const lx = sx * 0.62, cleatX = lx - sx * 0.052;
    for (const sz of [-1, 1]) {
      gBox(root, [lx, 0.36, sz * 0.34], [0.068, 0.78, 0.088], m.primary, hd, 0.008).rotation.x = -sz * 0.36;
      gBox(root, [lx, 0.018, sz * 0.47], [0.078, 0.036, 0.11], m.woodDark, hd, 0.005);
    }
    // Cross-bearers bolted cleanly against the inner face of A-frame legs (zero coplanar X-face!)
    gBox(root, [cleatX, 0.41, 0], [0.048, 0.075, 1.44], m.woodDark, hd, 0.008);
    gBox(root, [cleatX, 0.7, 0], [0.048, 0.068, 0.76], m.woodDark, hd, 0.008);
    gStrut(root, [cleatX, 0.42, 0], [sx * 0.18, 0.71, 0], 0.022, m.woodDark, hd);
  }
  for (let i = 0; i < 5; i++) gBox(root, [0, 0.745, -0.32 + i * 0.16], [1.74, 0.038, 0.138], m.primary, hd, 0.007);
  for (const sz of [-1, 1]) for (const bz of [0.51, 0.65]) gBox(root, [0, 0.458, sz * bz], [1.74, 0.036, 0.122], m.primary, hd, 0.007);

  gBox(root, [0, 0.022, 0], [0.46, 0.044, 0.08], m.iron, hd, 0.006);
  gBox(root, [0, 0.022, 0], [0.08, 0.044, 0.46], m.iron, hd, 0.006);
  gCyl(root, [0, 0.768, 0], 0.056, 0.056, 0.02, m.brass, hd, 14, 7);
  gCyl(root, [0, 1.02, 0], 0.028, 0.032, 2.02, m.cedar, hd, 14, 7);

  const umb = createHingeOnFrame(root, 'UmbrellaCanopy', localFrame({ x: 0, y: 1.92, z: 0 }), { axis: 'y', range: [0, 360] }).group;
  gCyl(umb, [0, 0.06, 0], 0.042, 0.042, 0.24, m.brass, hd, 12, 6);
  addUmbrellaShell(umb, 0.92, 0.32, -0.1, m.accent);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    gStrut(umb, [0, -0.02, 0], [Math.cos(a) * 0.86, -0.085, Math.sin(a) * 0.86], 0.011, m.woodDark, hd);
  }
  if (resolved.umbrellaTop !== false) {
    gCyl(umb, [0, 0.25, 0], 0.04, 0.28, 0.09, m.accent, hd, 8, 8);
    if (detail) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        box(umb, [Math.cos(a) * 0.845, -0.125, Math.sin(a) * 0.845], [0.68, 0.055, 0.018], m.accent).rotation.y = -a + Math.PI / 2;
      }
    }
  }
  gSphere(umb, [0, 0.32, 0], 0.052, m.brass, hd, 10, 6);
  mergeStaticParts(umb, { tone: 0.22, seed: 1002 });

  const basket = group(root, 'PicnicBasket', [0.5, 0.764, 0.12]);
  gBox(basket, [0, 0.105, 0], [0.36, 0.21, 0.24], m.cedar, hd, 0.014);
  gBox(basket, [0, 0.215, 0], [0.38, 0.032, 0.26], m.woodDark, hd, 0.008);
  gBox(basket, [0, 0.195, 0.125], [0.32, 0.03, 0.014], m.fabric, hd, 0.004);
  addCurvedTube(basket, { points: [[-0.17, 0.21, 0], [-0.14, 0.36, 0], [0, 0.4, 0], [0.14, 0.36, 0], [0.17, 0.21, 0]], radius: 0.012, mat: m.woodDark, hd });
  if (detail) for (const sx of [-0.08, 0.08]) gBox(basket, [sx, 0.218, 0.132], [0.022, 0.055, 0.012], m.brass, hd, 0.003);
  mergeStaticParts(basket, { tone: 0.25, seed: 1003 });

  finalizeGardenModel(root, ['UmbrellaCanopy', 'PicnicBasket'], tone, 1001);
  root.animations = [makeGardenClip(root, 'Umbrella Spin', 4.0, [{ node: 'UmbrellaCanopy', prop: 'rotation', axis: 'y', values: [0, 180, 360] }])];
}
