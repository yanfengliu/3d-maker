import type * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish } from '../parts';
import { gardenPatioMeta } from '../expansion/meta/garden-patio';
import {
  addCurvedTube,
  addPotShell,
  addSlattedPanel,
  addSpokedWheel,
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

function resolvePatio(id: string, p: Finish, raw?: ModelParamValues, cwDef = 'botanical-conservatory', accentMetal = true) {
  const meta = gardenPatioMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, raw);
  const cw = String(resolved.colorway ?? cwDef);
  const tone = Number(resolved.tone ?? 0.34);
  const m = gardenMaterials(p, cw, meta?.primary ?? '#956a41', meta?.accent ?? '#b4744c', accentMetal, cwDef);
  return { resolved, tone, m, hd: p.hd };
}

/** GP-16: Teak Garden Beverage Trolley */
export function buildOutdoorServingBarTrolley(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('outdoor-serving-bar-trolley', p, rawParams, 'botanical-conservatory', true);
  for (const sz of [-1, 1]) {
    const z = sz * 0.25;
    // Front legs sit cleanly atop grounded copper floor glides (y = 0..0.032, zero coplanar y=0 overlap)
    gBox(root, [0.36, 0.016, z], [0.056, 0.032, 0.056], m.accent, hd, 0.004);
    gBox(root, [0.36, 0.386, z], [0.048, 0.71, 0.048], m.primary, hd, 0.007);
    gBox(root, [-0.34, 0.45, z], [0.048, 0.62, 0.048], m.primary, hd, 0.007);
    gBox(root, [0.01, 0.27, z], [0.74, 0.042, 0.042], m.primary, hd, 0.006);
    gBox(root, [0.01, 0.72, z], [0.74, 0.046, 0.044], m.primary, hd, 0.006);
    gCyl(root, [0.01, 0.79, z], 0.01, 0.01, 0.72, m.accent, hd, 10, 5).rotation.z = Math.PI / 2;
    gCyl(root, [0.36, 0.76, z], 0.014, 0.014, 0.075, m.accent, hd, 10, 5);
    gCyl(root, [-0.34, 0.76, z], 0.014, 0.014, 0.075, m.accent, hd, 10, 5);
  }
  // Solid front & rear teak cross-rails tying left/right legs at lower & upper decks (supports DropLeaf hinges cleanly!)
  for (const cx of [-0.34, 0.36]) {
    gBox(root, [cx, 0.27, 0], [0.044, 0.038, 0.48], m.primary, hd, 0.006);
    gBox(root, [cx, 0.72, 0], [0.046, 0.042, 0.48], m.primary, hd, 0.006);
  }
  addCurvedTube(root, { points: [[-0.34, 0.78, -0.25], [-0.46, 0.82, -0.23], [-0.46, 0.82, 0.23], [-0.34, 0.78, 0.25]], radius: 0.016, mat: m.woodDark, hd });

  for (let i = 0; i < 6; i++) {
    const x = -0.3 + i * 0.122;
    gBox(root, [x, 0.275, 0], [0.095, 0.022, 0.48], m.primary, hd, 0.004);
    gBox(root, [x, 0.725, 0], [0.095, 0.024, 0.48], m.primary, hd, 0.004);
  }
  if (resolved.bottleRack !== false) {
    // Wood bottle cradle with seated copper collar rings + twin copper rail bars anchored into the cradle
    gBox(root, [-0.18, 0.34, 0], [0.22, 0.11, 0.44], m.woodDark, hd, 0.006);
    for (const dx of [-0.052, 0.052]) {
      gBox(root, [-0.18 + dx, 0.4, 0], [0.016, 0.018, 0.4], m.accent, hd, 0.004);
    }
    for (const bz of [-0.13, 0, 0.13]) {
      gTorus(root, [-0.18, 0.398, bz], 0.052, 0.012, m.accent, hd).rotation.x = Math.PI / 2;
      if (detail) {
        gCyl(root, [-0.18, 0.46, bz], 0.036, 0.038, 0.17, m.foliageDark, hd, 12, 6);
        gCyl(root, [-0.18, 0.58, bz], 0.014, 0.024, 0.08, m.foliageDark, hd, 10, 5);
      }
    }
  }

  gCyl(root, [-0.34, 0.14, 0], 0.016, 0.016, 0.62, m.iron, hd, 10, 5).rotation.x = Math.PI / 2;
  for (const [name, sz, seed] of [['LeftWheel', -1, 1603], ['RightWheel', 1, 1604]] as const) {
    const wh = createHingeOnFrame(root, name, localFrame({ x: -0.34, y: 0.14, z: sz * 0.29 }), { axis: 'z', range: [0, 360] }).group;
    addSpokedWheel(wh, { radius: 0.14, rimThickness: 0.038, spokes: 8, rimMat: m.primary, tireMat: m.iron, hubMat: m.accent, axis: 'z', hd });
    mergeStaticParts(wh, { tone: 0.2, seed });
  }

  // DropLeaf hinge barrels seat flush into front upper cross-rail (x=0.384 outer face) with continuous load path!
  const leaf = createHingeOnFrame(root, 'DropLeaf', localFrame({ x: 0.388, y: 0.725, z: 0 }), { axis: 'z', range: [-82, 0] }).group;
  for (const sz of [-0.18, 0.18]) {
    gCyl(leaf, [0, 0, sz], 0.015, 0.015, 0.07, m.accent, hd, 10, 5).rotation.x = Math.PI / 2;
    gBox(leaf, [0.115, -0.014, sz], [0.23, 0.024, 0.036], m.woodDark, hd, 0.005);
  }
  for (let i = 0; i < 3; i++) gBox(leaf, [0.04 + i * 0.078, 0.008, 0], [0.068, 0.022, 0.48], m.primary, hd, 0.004);
  mergeStaticParts(leaf, { tone: 0.22, seed: 1602 });

  const bucket = group(root, 'IceBucket', [-0.08, 0.738, 0.02]);
  addPotShell(bucket, { pos: [0, 0, 0], profile: [[0.082, 0], [0.108, 0.2], [0.114, 0.22]], wallThickness: 0.016, floorThickness: 0.02, mat: m.accent, hd, segsHd: 20, segsStd: 9, solidFillY: 0.15 });
  for (const sx of [-0.106, 0.106]) gTorus(bucket, [sx, 0.145, 0], 0.024, 0.007, m.brass, hd).rotation.y = Math.PI / 2;
  gSphere(bucket, [0, 0.18, 0], [0.16, 0.065, 0.16], m.glass, hd, 10, 5);
  if (detail) gCyl(bucket, [0.015, 0.25, 0], 0.02, 0.036, 0.18, m.foliageDark, hd, 12, 6).rotation.z = -0.22;
  mergeStaticParts(bucket, { tone: 0.2, seed: 1605 });

  finalizeGardenModel(root, ['DropLeaf', 'LeftWheel', 'RightWheel', 'IceBucket'], tone, 1601);
  root.animations = [
    makeGardenClip(root, 'Roll & Fold Leaf', 3.4, [
      { node: 'LeftWheel', prop: 'rotation', axis: 'z', values: [0, 180, 360] },
      { node: 'RightWheel', prop: 'rotation', axis: 'z', values: [0, 180, 360] },
      { node: 'DropLeaf', prop: 'rotation', axis: 'z', values: [0, -72, -72, 0] },
    ]),
  ];
}

/** GP-17: Pergola Garden Daybed */
export function buildOutdoorCushionedDaybed(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('outdoor-cushioned-daybed', p, rawParams, 'mediterranean-terracotta', false);
  // Platform plinth inset cleanly clear of the four corner iron post shoes (zero y=0 coplanar Z-fight!)
  gBox(root, [0, 0.05, 0], [1.56, 0.1, 1.56], m.woodDark, hd, 0.01);
  gBox(root, [0, 0.21, 0], [1.86, 0.22, 1.86], m.primary, hd, 0.014);
  gBox(root, [0, 0.4, 0], [1.66, 0.17, 1.66], m.accent, hd, 0.032);
  if (detail) {
    for (const sx of [-0.48, 0, 0.48]) for (const sz of [-0.48, 0.48]) gCyl(root, [sx, 0.488, sz], 0.018, 0.018, 0.012, m.cedar, hd, 10, 5);
  }

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * 0.87, pz = sz * 0.87;
      // Corner iron post shoes sit on floor y = 0..0.048; timber posts start cleanly inside shoes at y = 0.03
      gBox(root, [px, 0.024, pz], [0.125, 0.048, 0.125], m.iron, hd, 0.008);
      gBox(root, [px, 1.055, pz], [0.105, 2.05, 0.105], m.primary, hd, 0.012);
      gStrut(root, [px, 1.78, pz], [px - sx * 0.24, 2, pz], 0.026, m.woodDark, hd);
      gStrut(root, [px, 1.78, pz], [px, 2, pz - sz * 0.24], 0.026, m.woodDark, hd);
    }
    gBox(root, [sx * 0.87, 2.04, 0], [0.09, 0.11, 1.94], m.primary, hd, 0.01);
  }
  for (const sz of [-0.87, 0.87]) gBox(root, [0, 2.04, sz], [1.94, 0.11, 0.09], m.primary, hd, 0.01);
  if (resolved.pergolaLouvers !== false) {
    for (let i = 0; i < 7; i++) gBox(root, [0, 2.085, -0.72 + i * 0.24], [1.8, 0.036, 0.095], m.cedar, hd, 0.006);
  }
  addSlattedPanel(root, { pos: [0, 0.68, -0.87], width: 1.66, height: 0.72, thickness: 0.05, slatCount: 5, slatMat: m.cedar, frameMat: m.primary, hd });

  const bolster = createHingeOnFrame(root, 'BackrestBolster', localFrame({ x: 0, y: 0.49, z: -0.5, rx: -20 }), { axis: 'x', range: [-26, 22] }).group;
  gBox(bolster, [0, 0.22, -0.055], [1.46, 0.44, 0.044], m.woodDark, hd, 0.008);
  gBox(bolster, [0, 0.24, 0.035], [1.42, 0.42, 0.14], m.accent, hd, 0.032);
  gCyl(bolster, [0, 0.45, 0.04], 0.068, 0.068, 1.38, m.fabric, hd, 14, 7).rotation.z = Math.PI / 2;
  mergeStaticParts(bolster, { tone: 0.22, seed: 1702 });

  for (const [name, sx, seed] of [['LeftDrape', -1, 1703], ['RightDrape', 1, 1704]] as const) {
    const dr = createHingeOnFrame(root, name, localFrame({ x: sx * 0.66, y: 1.98, z: 0.87 }), { axis: 'z', range: [-10, 10] }).group;
    gCyl(dr, [0, 0.01, 0], 0.025, 0.025, 0.24, m.brass, hd, 10, 5).rotation.z = Math.PI / 2;
    gBox(dr, [0, -0.78, 0], [0.22, 1.54, 0.045], m.fabric, hd, 0.016);
    if (detail) gBox(dr, [0, -0.76, 0], [0.24, 0.05, 0.056], m.terracotta, hd, 0.008);
    mergeStaticParts(dr, { tone: 0.24, seed });
  }

  const pillows = group(root, 'AccentPillows', [0, 0.56, 0.24]);
  for (const [px, pz, ry, mat] of [[-0.5, 0.18, 0.42, m.terracotta], [0.5, 0.18, -0.42, m.foliage], [0, 0.36, 0.08, m.fabric]] as const) {
    gBox(pillows, [px, 0, pz], [0.36, 0.15, 0.34], mat, hd, 0.042).rotation.y = ry;
  }
  mergeStaticParts(pillows, { tone: 0.24, seed: 1705 });

  finalizeGardenModel(root, ['BackrestBolster', 'LeftDrape', 'RightDrape', 'AccentPillows'], tone, 1701);
  root.animations = [
    makeGardenClip(root, 'Breeze & Lounge', 3.6, [
      { node: 'BackrestBolster', prop: 'rotation', axis: 'x', values: [0, -20, 16, 0] },
      { node: 'LeftDrape', prop: 'rotation', axis: 'z', values: [0, 8, -8, 0] },
      { node: 'RightDrape', prop: 'rotation', axis: 'z', values: [0, -8, 8, 0] },
    ]),
  ];
}

/** GP-18: Copper Patio Flame Heater */
export function buildPatioRadiantHeaterLamp(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('patio-radiant-heater-lamp', p, rawParams, 'botanical-conservatory', true);
  gCyl(root, [0, 0.035, 0], 0.32, 0.33, 0.07, m.primary, hd, 24, 10);
  gCyl(root, [0, 0.105, 0], 0.23, 0.31, 0.075, m.primary, hd, 24, 10);
  gCyl(root, [0, 0.51, 0], 0.19, 0.225, 0.74, m.primary, hd, 22, 10);
  gCyl(root, [0, 0.89, 0], 0.2, 0.195, 0.036, m.accent, hd, 22, 10);
  if (resolved.tableCollar !== false) {
    gCyl(root, [0, 0.94, 0], 0.28, 0.26, 0.032, m.accent, hd, 24, 10);
    gCyl(root, [0, 0.96, 0], 0.25, 0.25, 0.01, m.primary, hd, 24, 10);
  }
  gCyl(root, [0, 1.18, 0], 0.056, 0.078, 0.58, m.primary, hd, 18, 8);
  gCyl(root, [0, 1.48, 0], 0.145, 0.12, 0.055, m.accent, hd, 20, 9);
  gCyl(root, [0, 1.72, 0], 0.048, 0.068, 0.44, m.glow, hd, 16, 8);
  gCyl(root, [0, 1.73, 0], 0.105, 0.105, 0.48, m.glass, hd, 20, 8);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    gCyl(root, [Math.cos(a) * 0.132, 1.74, Math.sin(a) * 0.132], 0.011, 0.011, 0.52, m.accent, hd, 10, 5);
  }
  gCyl(root, [0, 1.99, 0], 0.16, 0.145, 0.045, m.accent, hd, 20, 9);
  gCyl(root, [0, 2.04, 0], 0.43, 0.39, 0.04, m.accent, hd, 24, 10);
  gCone(root, [0, 2.14, 0], 0.43, 0.16, m.accent, hd, 24, 10);
  gSphere(root, [0, 2.23, 0], 0.065, m.brass, hd, 12, 6);
  if (detail) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      gSphere(root, [Math.cos(a) * 0.415, 2.035, Math.sin(a) * 0.415], [0.095, 0.032, 0.095], m.accent, hd, 10, 5);
    }
  }

  const door = createHingeOnFrame(root, 'ServiceDoor', localFrame({ x: 0.12, y: 0.5, z: 0.195 }), { axis: 'y', range: [0, 85] }).group;
  gBox(door, [-0.12, 0, 0.018], [0.24, 0.52, 0.026], m.primary, hd, 0.008);
  gBox(door, [-0.12, 0, 0.034], [0.18, 0.44, 0.01], m.iron, hd, 0.004);
  gBox(door, [-0.21, 0.04, 0.042], [0.02, 0.09, 0.02], m.brass, hd, 0.004);
  mergeStaticParts(door, { tone: 0.18, seed: 1802 });

  const wheelKit = group(root, 'WheelKit', [0, 0.065, -0.33]);
  gBox(wheelKit, [0, 0.01, 0.03], [0.26, 0.036, 0.075], m.iron, hd, 0.006);
  gCyl(wheelKit, [0, 0, -0.01], 0.012, 0.012, 0.34, m.brass, hd, 10, 5).rotation.z = Math.PI / 2;
  for (const sx of [-0.15, 0.15]) {
    gCyl(wheelKit, [sx, 0, -0.01], 0.062, 0.062, 0.032, m.iron, hd, 14, 7).rotation.z = Math.PI / 2;
    gCyl(wheelKit, [sx, 0, -0.01], 0.028, 0.028, 0.038, m.accent, hd, 10, 5).rotation.z = Math.PI / 2;
  }
  mergeStaticParts(wheelKit, { tone: 0.18, seed: 1803 });

  finalizeGardenModel(root, ['ServiceDoor', 'WheelKit'], tone, 1801);
  root.animations = [makeGardenClip(root, 'Open Service Door', 2.6, [{ node: 'ServiceDoor', prop: 'rotation', axis: 'y', values: [0, 76, 76, 0] }])];
}

/** GP-19 (`real-prop`): Botanical Cast-Iron Side Table */
export function buildCastIronGardenSideTable(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('cast-iron-garden-side-table', p, rawParams, 'english-cottage', true);
  gCyl(root, [0, 0.2, 0], 0.044, 0.044, 0.055, m.primary, hd, 14, 7);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + Math.PI / 6, ca = Math.cos(a), sa = Math.sin(a);
    addCurvedTube(root, { points: [[ca * 0.22, 0.018, sa * 0.22], [ca * 0.14, 0.16, sa * 0.14], [ca * 0.07, 0.34, sa * 0.07], [ca * 0.19, 0.51, sa * 0.19]], radius: 0.015, mat: m.primary, hd });
    gSphere(root, [ca * 0.22, 0.018, sa * 0.22], 0.036, m.primary, hd, 10, 5);
    gStrut(root, [0, 0.2, 0], [ca * 0.14, 0.2, sa * 0.14], 0.011, m.primary, hd);
  }
  if (resolved.lowerRing !== false) {
    gTorus(root, [0, 0.2, 0], 0.145, 0.012, m.primary, hd).rotation.x = Math.PI / 2;
    if (detail) for (let i = 0; i < 6; i++) gSphere(root, [Math.cos((i * Math.PI) / 3) * 0.145, 0.2, Math.sin((i * Math.PI) / 3) * 0.145], 0.024, m.accent, hd, 8, 5);
  }
  gCyl(root, [0, 0.525, 0], 0.245, 0.24, 0.032, m.primary, hd, 24, 10);
  gTorus(root, [0, 0.54, 0], 0.242, 0.013, m.primary, hd).rotation.x = Math.PI / 2;
  if (detail) {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      gSphere(root, [Math.cos(a) * 0.205, 0.546, Math.sin(a) * 0.205], [0.036, 0.014, 0.022], m.iron, hd, 8, 5);
    }
  }

  const tray = createHingeOnFrame(root, 'LazySusanTray', localFrame({ x: 0, y: 0.552, z: 0 }), { axis: 'y', range: [0, 360] }).group;
  gCyl(tray, [0, 0.008, 0], 0.162, 0.155, 0.018, m.accent, hd, 20, 9);
  gTorus(tray, [0, 0.018, 0], 0.158, 0.009, m.accent, hd).rotation.x = Math.PI / 2;

  const pitcher = group(tray, 'CeramicPitcher', [0.035, 0.018, -0.02]);
  addPotShell(pitcher, { pos: [0, 0, 0], profile: [[0.048, 0], [0.074, 0.07], [0.068, 0.14], [0.046, 0.19], [0.056, 0.22]], wallThickness: 0.012, floorThickness: 0.016, mat: m.fabric, hd, segsHd: 18, segsStd: 8, solidFillY: 0.12 });
  addCurvedTube(pitcher, { points: [[0.048, 0.185, 0], [0.095, 0.15, 0], [0.092, 0.08, 0], [0.066, 0.06, 0]], radius: 0.01, mat: m.fabric, hd });
  if (detail) gCyl(pitcher, [0, 0.11, 0], 0.072, 0.072, 0.018, m.foliage, hd, 18, 8);
  mergeStaticParts(pitcher, { tone: 0.22, seed: 1903 });
  mergeStaticParts(tray, { preserveNames: new Set(['CeramicPitcher']), tone: 0.18, seed: 1902 });

  finalizeGardenModel(root, ['LazySusanTray', 'CeramicPitcher'], tone, 1901);
  root.animations = [makeGardenClip(root, 'Spin Lazy Susan', 3.6, [{ node: 'LazySusanTray', prop: 'rotation', axis: 'y', values: [0, 180, 360] }])];
}

/** GP-20: Slatted Cedar Cushion Deck Box */
export function buildCedarOutdoorStorageDeckBox(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('cedar-outdoor-storage-deck-box', p, rawParams, 'english-cottage', true);
  for (const sx of [-0.59, 0.59]) for (const sz of [-0.26, 0.26]) gBox(root, [sx, 0.028, sz], [0.09, 0.056, 0.09], m.woodDark, hd, 0.008);
  gBox(root, [0, 0.078, 0], [1.28, 0.048, 0.6], m.woodDark, hd, 0.008);
  for (const [sz, ry] of [[0.285, 0], [-0.285, Math.PI]] as const) {
    addSlattedPanel(root, { pos: [0, 0.34, sz], width: 1.28, height: 0.5, thickness: 0.038, slatCount: 5, slatMat: m.primary, frameMat: m.woodDark, hd, rotY: ry });
  }
  for (const [sx, ry] of [[0.625, Math.PI / 2], [-0.625, -Math.PI / 2]] as const) {
    addSlattedPanel(root, { pos: [sx, 0.34, 0], width: 0.56, height: 0.5, thickness: 0.038, slatCount: 5, slatMat: m.primary, frameMat: m.woodDark, hd, rotY: ry });
    gBox(root, [sx + Math.sign(sx) * 0.028, 0.4, 0], [0.024, 0.04, 0.18], m.accent, hd, 0.005);
  }
  gBox(root, [-0.28, 0.22, 0], [0.54, 0.22, 0.44], m.fabric, hd, 0.024);
  gBox(root, [0.3, 0.22, 0], [0.5, 0.2, 0.44], m.foliage, hd, 0.024);
  if (resolved.cornerBrackets !== false) {
    for (const sx of [-0.635, 0.635]) {
      for (const sz of [-0.295, 0.295]) {
        gBox(root, [sx, 0.34, sz], [0.046, 0.52, 0.046], m.accent, hd, 0.006);
        if (detail) for (const sy of [0.16, 0.34, 0.52]) gSphere(root, [sx, sy, sz + Math.sign(sz) * 0.024], 0.018, m.brass, hd, 6, 4);
      }
    }
  }

  const lid = createHingeOnFrame(root, 'DeckLid', localFrame({ x: 0, y: 0.6, z: -0.305 }), { axis: 'x', range: [-74, 0] }).group;
  gBox(lid, [0, 0.028, 0.315], [1.35, 0.048, 0.67], m.woodDark, hd, 0.01);
  for (let i = 0; i < 6; i++) gBox(lid, [0, 0.056, 0.04 + i * 0.11], [1.31, 0.02, 0.092], m.primary, hd, 0.005);
  for (const sx of [-0.42, 0.42]) {
    gBox(lid, [sx, 0.068, 0.08], [0.048, 0.014, 0.16], m.accent, hd, 0.003);
    gCyl(lid, [sx, 0.005, 0], 0.014, 0.014, 0.07, m.accent, hd, 10, 5).rotation.z = Math.PI / 2;
    gStrut(lid, [sx * 1.32, 0.01, 0.16], [sx * 1.32, -0.09, 0.06], 0.009, m.iron, hd);
  }
  if (detail) box(lid, [0, 0.02, 0.652], [0.22, 0.024, 0.014], m.accent);
  mergeStaticParts(lid, { tone: 0.22, seed: 2002 });

  const clasp = group(root, 'PadlockClasp', [0, 0.535, 0.312]);
  gBox(clasp, [0, 0.02, 0], [0.068, 0.095, 0.016], m.accent, hd, 0.004);
  gBox(clasp, [0, -0.042, 0.018], [0.052, 0.062, 0.028], m.brass, hd, 0.007);
  gTorus(clasp, [0, -0.005, 0.018], 0.018, 0.006, m.iron, hd);
  mergeStaticParts(clasp, { tone: 0.18, seed: 2003 });

  finalizeGardenModel(root, ['DeckLid', 'PadlockClasp'], tone, 2001);
  root.animations = [makeGardenClip(root, 'Open Deck Box', 2.8, [{ node: 'DeckLid', prop: 'rotation', axis: 'x', values: [0, -64, -64, 0] }])];
}
