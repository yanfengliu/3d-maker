import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { gardenToolsMeta } from '../expansion/meta/garden-tools';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { matteMaterial } from '../kit-materials';
import { mergeStaticParts } from '../merge-static';
import { box, group, mesh, type Finish, type Point } from '../parts';
import { addSoilMound } from './garden-botanical';
import {
  addCurvedTube, addPotShell, addSlattedPanel, addSpokedWheel, finalizeGardenModel,
  gardenMaterials, gBox, gCyl, gSphere, gStrut, gTorus, makeGardenClip, type GardenMaterials,
} from './garden-grammar';

function resolveTool(id: string, p: Finish, rawParams?: ModelParamValues, defaultCw = 'english-cottage', accentMetal = true) {
  const meta = gardenToolsMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = gardenMaterials(p, cw, meta?.primary ?? '#7c5335', meta?.accent ?? '#3e4246', accentMetal, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

function addWheelbarrowChassis(root: T.Group, m: GardenMaterials, hd: boolean, detail: boolean): void {
  // Twin splayed ash shafts from front axle fork (z=+0.60, y=0.23) to rear carved handles (z=-0.80, y=0.58)
  for (const s of [-1, 1]) {
    gStrut(root, [s * 0.085, 0.23, 0.60], [s * 0.21, 0.37, -0.18], 0.024, m.woodDark, hd, 10, 5);
    gStrut(root, [s * 0.21, 0.37, -0.18], [s * 0.285, 0.525, -0.64], 0.022, m.primary, hd, 10, 5);
    gStrut(root, [s * 0.282, 0.52, -0.62], [s * 0.312, 0.582, -0.80], 0.027, m.cedar, hd, 12, 6);
    gSphere(root, [s * 0.312, 0.582, -0.80], 0.054, m.woodDark, hd, 10, 5);
    gBox(root, [s * 0.085, 0.23, 0.58], [0.028, 0.068, 0.092], m.accent, hd, 0.005);
    // Splayed rear support legs grounded cleanly at y = 0 with iron skid shoes & knee braces
    gStrut(root, [s * 0.21, 0.37, -0.18], [s * 0.24, 0.022, -0.22], 0.023, m.woodDark, hd, 10, 5);
    gBox(root, [s * 0.24, 0.011, -0.22], [0.062, 0.022, 0.078], m.accent, hd, 0.004);
    gStrut(root, [s * 0.23, 0.14, -0.21], [s * 0.25, 0.44, -0.40], 0.016, m.woodDark, hd, 8, 5);
    gStrut(root, [s * 0.23, 0.14, -0.21], [s * 0.18, 0.34, 0.06], 0.016, m.woodDark, hd, 8, 5);
  }
  gBox(root, [0, 0.14, -0.21], [0.46, 0.036, 0.042], m.woodDark, hd, 0.005);
  for (const [z, y, w] of [[-0.26, 0.36, 0.46], [0.02, 0.315, 0.42], [0.24, 0.285, 0.38]] as const) {
    gBox(root, [0, y, z], [w, 0.038, 0.052], m.woodDark, hd, 0.005);
  }
  gCyl(root, [0, 0.23, 0.58], 0.016, 0.016, 0.22, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;
  if (detail) {
    addCurvedTube(root, {
      points: [[-0.085, 0.23, 0.60], [-0.08, 0.34, 0.78], [0, 0.43, 0.84], [0.08, 0.34, 0.78], [0.085, 0.23, 0.60]],
      radius: 0.011, mat: m.accent, hd, endCaps: false,
    });
  }
}

function addWheelbarrowTray(
  root: T.Group, m: GardenMaterials, hd: boolean, detail: boolean, sideBoards: boolean, cornerStraps: boolean,
): void {
  const tray = group(root, '', [0, 0.35, -0.02]);
  tray.rotation.x = 0.15;
  for (let i = 0; i < 5; i++) {
    gBox(tray, [-0.192 + i * 0.096, 0.018, -0.02], [0.088, 0.024, 0.64], m.primary, hd, 0.004);
  }
  box(tray, [0, -0.002, -0.02], [0.46, 0.018, 0.58], m.woodDark);

  const frontWall = group(tray, '', [0, 0.02, 0.28]);
  frontWall.rotation.x = 0.40;
  addSlattedPanel(frontWall, {
    pos: [0, 0.16, 0], width: 0.56, height: 0.31, thickness: 0.032, slatCount: 3, slatMat: m.primary, frameMat: m.woodDark, hd,
  });
  const rearWall = group(tray, '', [0, 0.02, -0.32]);
  rearWall.rotation.x = -0.24;
  addSlattedPanel(rearWall, {
    pos: [0, 0.135, 0], width: 0.54, height: 0.26, thickness: 0.032, slatCount: 3, slatMat: m.primary, frameMat: m.woodDark, hd,
  });

  for (const s of [-1, 1]) {
    gBox(tray, [s * 0.245, 0.052, -0.02], [0.028, 0.08, 0.64], m.woodDark, hd, 0.004);
    if (sideBoards) {
      const side = group(tray, '', [s * 0.255, 0.04, -0.02]);
      side.rotation.z = -s * 0.26;
      addSlattedPanel(side, {
        pos: [0, 0.135, 0], width: 0.68, height: 0.26, thickness: 0.028, slatCount: 3,
        slatMat: m.primary, frameMat: m.woodDark, hd, rotY: Math.PI / 2,
      });
      if (detail) {
        for (const sz of [-0.22, 0.20]) gBox(side, [s * 0.018, 0.13, sz], [0.016, 0.24, 0.026], m.accent, hd, 0.003);
      }
    }
    if (cornerStraps && detail) {
      gBox(frontWall, [s * 0.275, 0.16, 0.012], [0.026, 0.27, 0.028], m.accent, hd, 0.003);
      gBox(rearWall, [s * 0.265, 0.135, -0.012], [0.026, 0.23, 0.028], m.accent, hd, 0.003);
      gCyl(frontWall, [s * 0.275, 0.24, 0.026], 0.008, 0.008, 0.01, m.brass, hd, 8, 5).rotation.x = Math.PI / 2;
    }
  }
}

/** GT-01 (HERO): Vintage Wooden Garden Wheelbarrow */
export function buildVintageGardenWheelbarrow(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('vintage-garden-wheelbarrow', p, rawParams, 'english-cottage', true);
  const sideBoards = resolved.sideBoards !== false;
  const cornerStraps = resolved.cornerStraps !== false;

  addWheelbarrowChassis(root, m, hd, detail);
  addWheelbarrowTray(root, m, hd, detail, sideBoards, cornerStraps);

  const wheelPivot = createHingeOnFrame(root, 'FrontWheel', localFrame({ x: 0, y: 0.23, z: 0.58 }), {
    axis: 'x', range: [0, 360],
  }).group;
  addSpokedWheel(wheelPivot, {
    radius: 0.23, rimWidth: 0.056, rimThickness: 0.036, spokes: 8,
    rimMat: m.primary, tireMat: m.accent, hubMat: m.woodDark, spokeMat: m.cedar, axis: 'x', hd,
  });
  mergeStaticParts(wheelPivot, { tone: 0.2, seed: 302 });

  const burlap = matteMaterial('#a98d61', 0.93, 'Garden burlap sack');
  const sack = group(root, 'SoilSack', [0, 0.37, -0.02]);
  sack.rotation.x = 0.15;
  gSphere(sack, [0, 0.12, -0.02], [0.37, 0.23, 0.43], burlap, hd, 14, 7);
  gSphere(sack, [0, 0.195, -0.015], [0.24, 0.12, 0.27], burlap, hd, 12, 6);
  gCyl(sack, [0, 0.24, -0.01], 0.105, 0.088, 0.048, burlap, hd, 14, 7);
  gTorus(sack, [0, 0.225, -0.01], 0.095, 0.013, m.woodDark, hd, 8, 16, 5, 8).rotation.x = Math.PI / 2;
  addSoilMound(sack, { pos: [0, 0.248, -0.01], radius: 0.092, height: 0.048, mat: m.soil, hd, seed: 305 });
  if (detail) {
    const trowel = group(sack, '', [0.06, 0.26, 0.04]);
    trowel.rotation.set(-0.35, 0.3, -0.45);
    gBox(trowel, [0, -0.02, 0], [0.058, 0.09, 0.012], m.accent, hd, 0.004);
    gCyl(trowel, [0, 0.045, 0], 0.011, 0.013, 0.042, m.brass, hd, 10, 5);
    gCyl(trowel, [0, 0.115, 0], 0.016, 0.013, 0.11, m.cedar, hd, 10, 5);
  }
  mergeStaticParts(sack, { tone: 0.24, seed: 303 });

  finalizeGardenModel(root, ['FrontWheel', 'SoilSack'], tone, 301);
  root.animations = [
    makeGardenClip(root, 'Wheel Roll', 2.4, [{ node: 'FrontWheel', prop: 'rotation', axis: 'x', values: [0, 180, 360] }]),
  ];
}

/** GT-02: Cedar Garden Potting Bench */
export function buildCedarPottingBench(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('cedar-potting-bench', p, rawParams, 'english-cottage', true);
  const upperShelf = resolved.upperShelf !== false;
  const sideHooks = resolved.sideHooks !== false;
  const rearH = upperShelf ? 1.44 : 0.94;

  for (const sx of [-0.62, 0.62]) {
    gBox(root, [sx, 0.02, 0.27], [0.088, 0.04, 0.088], m.woodDark, hd, 0.005);
    gBox(root, [sx, 0.45, 0.27], [0.074, 0.86, 0.074], m.primary, hd, 0.008);
    gBox(root, [sx, 0.02, -0.27], [0.088, 0.04, 0.088], m.woodDark, hd, 0.005);
    gBox(root, [sx, rearH * 0.5 + 0.01, -0.27], [0.074, rearH, 0.074], m.primary, hd, 0.008);
    gBox(root, [sx, 0.21, 0], [0.045, 0.06, 0.52], m.woodDark, hd, 0.005);
    gBox(root, [sx, 0.82, 0], [0.052, 0.085, 0.54], m.woodDark, hd, 0.006);
  }
  for (const sz of [-0.27, 0.27]) {
    gBox(root, [0, 0.21, sz], [1.22, 0.06, 0.045], m.woodDark, hd, 0.005);
    gBox(root, [0, 0.82, sz], [1.22, 0.085, 0.052], m.woodDark, hd, 0.006);
  }
  for (let i = 0; i < 6; i++) {
    gBox(root, [0, 0.242, -0.22 + i * 0.088], [1.24, 0.024, 0.072], m.cedar, hd && i % 2 === 0, 0.004);
    gBox(root, [-0.29, 0.875, -0.25 + i * 0.10], [0.76, 0.032, 0.086], m.primary, hd, 0.005);
  }

  // Right tabletop rim framing recessed galvanized dry-soil sink tub
  for (const sz of [-0.26, 0.26]) gBox(root, [0.36, 0.875, sz], [0.62, 0.032, 0.10], m.primary, hd, 0.005);
  gBox(root, [0.62, 0.875, 0], [0.10, 0.032, 0.44], m.primary, hd, 0.005);
  gBox(root, [0.34, 0.70, 0], [0.46, 0.026, 0.42], m.accent, hd, 0.004);
  for (const sx of [0.115, 0.565]) gBox(root, [sx, 0.79, 0], [0.022, 0.19, 0.42], m.accent, false);
  for (const sz of [-0.20, 0.20]) gBox(root, [0.34, 0.79, sz], [0.46, 0.19, 0.022], m.accent, false);
  addSoilMound(root, { pos: [0.34, 0.715, 0], shape: 'rect', width: 0.40, depth: 0.35, height: 0.09, mat: m.soil, hd, seed: 311 });

  // Raised guide rails + rigged sliding SoilBinCover
  for (const sz of [-0.26, 0.26]) gBox(root, [0.06, 0.902, sz], [1.14, 0.022, 0.026], m.woodDark, hd, 0.004);
  const cover = group(root, 'SoilBinCover', [0.34, 0.922, 0]);
  for (let i = 0; i < 4; i++) gBox(cover, [0, 0, -0.17 + i * 0.114], [0.46, 0.022, 0.098], m.cedar, hd, 0.004);
  for (const sx of [-0.20, 0.20]) gBox(cover, [sx, 0.012, 0], [0.036, 0.024, 0.46], m.woodDark, hd, 0.004);
  if (detail) gBox(cover, [0.16, 0.03, 0], [0.026, 0.02, 0.16], m.accent, hd, 0.004);
  mergeStaticParts(cover, { tone: 0.22, seed: 312 });

  if (upperShelf) {
    addSlattedPanel(root, {
      pos: [0, 1.16, -0.285], width: 1.24, height: 0.54, thickness: 0.032, slatCount: 4, slatMat: m.primary, frameMat: m.woodDark, hd,
    });
    gBox(root, [0, 1.28, -0.17], [1.34, 0.032, 0.24], m.primary, hd, 0.006);
    gBox(root, [0, 1.45, -0.25], [1.36, 0.036, 0.12], m.woodDark, hd, 0.006);
    for (const sx of [-0.56, 0.56]) gStrut(root, [sx, 1.12, -0.26], [sx, 1.27, -0.09], 0.016, m.woodDark, hd, 8, 5);
  }
  if (sideHooks && detail) {
    gBox(root, [0.675, 0.80, 0], [0.022, 0.055, 0.44], m.woodDark, hd, 0.004);
    for (const hz of [-0.14, 0, 0.14]) {
      gCyl(root, [0.70, 0.80, hz], 0.008, 0.008, 0.044, m.accent, hd, 8, 5).rotation.z = Math.PI / 2;
      gCyl(root, [0.715, 0.785, hz], 0.008, 0.008, 0.036, m.accent, hd, 8, 5);
    }
  }

  const pots = group(root, 'PotStack', [-0.46, 0.89, 0.02]);
  const prof: readonly (readonly [number, number])[] = [[0.068, 0], [0.095, 0.14], [0.104, 0.145], [0.104, 0.175]];
  addPotShell(pots, { pos: [0, 0, 0], profile: prof, wallThickness: 0.014, mat: m.terracotta, hd });
  addPotShell(pots, { pos: [0, 0.085, 0], profile: prof, wallThickness: 0.014, mat: m.terracotta, hd });
  if (detail) {
    addPotShell(pots, { pos: [0.19, 0, -0.08], profile: [[0.048, 0], [0.068, 0.10], [0.074, 0.125]], wallThickness: 0.011, mat: m.terracotta, hd });
    addSoilMound(pots, { pos: [0.19, 0.10, -0.08], radius: 0.058, height: 0.028, mat: m.soil, hd, seed: 315 });
  }
  mergeStaticParts(pots, { tone: 0.24, seed: 313 });

  finalizeGardenModel(root, ['SoilBinCover', 'PotStack'], tone, 310);
  root.animations = [
    makeGardenClip(root, 'Open Soil Bin', 3.2, [{ node: 'SoilBinCover', prop: 'position', axis: 'x', values: [0, -0.34, -0.34, 0] }]),
  ];
}

/** GT-03: Vintage Push Reel Lawn Mower */
export function buildPushReelLawnMower(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('push-reel-lawn-mower', p, rawParams, 'english-cottage', true);
  const rollerBar = resolved.rollerBar !== false;

  for (const s of [-1, 1]) {
    gCyl(root, [s * 0.235, 0.145, 0.18], 0.115, 0.115, 0.028, m.primary, hd, 18, 8).rotation.z = Math.PI / 2;
    gBox(root, [s * 0.235, 0.105, 0.08], [0.028, 0.056, 0.22], m.primary, hd, 0.005);
    gCyl(root, [s * 0.27, 0.145, 0.18], 0.018, 0.018, 0.075, m.iron, hd, 10, 6).rotation.z = Math.PI / 2;
    gStrut(root, [s * 0.235, 0.145, 0.16], [s * 0.12, 0.34, -0.04], 0.013, m.iron, hd, 8, 5);
    gStrut(root, [s * 0.12, 0.34, -0.04], [0, 0.48, -0.18], 0.014, m.iron, hd, 8, 5);
  }
  gCyl(root, [0, 0.245, 0.20], 0.015, 0.015, 0.49, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;
  gBox(root, [0, 0.036, 0.16], [0.45, 0.018, 0.068], m.iron, hd, 0.004);
  if (rollerBar) {
    gCyl(root, [0, 0.044, -0.02], 0.042, 0.042, 0.43, m.cedar, hd, 16, 7).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) gStrut(root, [s * 0.235, 0.11, 0.06], [s * 0.23, 0.044, -0.02], 0.012, m.iron, hd, 8, 5);
  }
  gCyl(root, [0, 0.48, -0.18], 0.026, 0.026, 0.075, m.accent, hd, 12, 6).rotation.x = -0.78;
  gStrut(root, [0, 0.48, -0.18], [0, 1.08, -0.78], 0.021, m.cedar, hd, 12, 6);
  gCyl(root, [0, 1.08, -0.78], 0.019, 0.019, 0.46, m.woodDark, hd, 14, 6).rotation.z = Math.PI / 2;
  if (detail) {
    for (const s of [-1, 1]) {
      gCyl(root, [s * 0.16, 1.08, -0.78], 0.029, 0.029, 0.13, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;
      gSphere(root, [s * 0.235, 1.08, -0.78], 0.056, m.woodDark, hd, 10, 5);
    }
  }

  // Rigged spinning 5-blade helical CuttingReel
  const reel = createHingeOnFrame(root, 'CuttingReel', localFrame({ x: 0, y: 0.145, z: 0.18 }), {
    axis: 'x', range: [0, 360],
  }).group;
  gCyl(reel, [0, 0, 0], 0.016, 0.016, 0.46, m.iron, hd, 12, 6).rotation.z = Math.PI / 2;
  for (const sx of [-0.17, 0, 0.17]) gCyl(reel, [sx, 0, 0], 0.036, 0.036, 0.016, m.primary, hd, 10, 6).rotation.z = Math.PI / 2;
  for (let i = 0; i < 5; i++) {
    const a0 = (i / 5) * Math.PI * 2;
    const a1 = a0 + 0.72;
    const pts: Point[] = [];
    for (let k = 0; k <= 4; k++) {
      const f = k / 4;
      const a = a0 + (a1 - a0) * f;
      pts.push([-0.20 + f * 0.40, Math.cos(a) * 0.088, Math.sin(a) * 0.088]);
    }
    addCurvedTube(reel, { points: pts, radius: 0.01, mat: m.accent, hd, endCaps: false });
    for (const [sx, ang] of [[-0.17, a0 + 0.08], [0, (a0 + a1) * 0.5], [0.17, a1 - 0.08]] as const) {
      gStrut(reel, [sx, 0, 0], [sx, Math.cos(ang) * 0.088, Math.sin(ang) * 0.088], 0.007, m.iron, hd, 6, 4);
    }
  }
  mergeStaticParts(reel, { tone: 0.18, seed: 321 });

  for (const [name, sx] of [['LeftWheel', -0.295], ['RightWheel', 0.295]] as const) {
    const wp = createHingeOnFrame(root, name, localFrame({ x: sx, y: 0.145, z: 0.18 }), { axis: 'x', range: [0, 360] }).group;
    addSpokedWheel(wp, {
      radius: 0.145, rimWidth: 0.044, rimThickness: 0.026, spokes: 6,
      rimMat: m.primary, tireMat: m.iron, hubMat: m.accent, spokeMat: m.primary, axis: 'x', hd,
    });
    mergeStaticParts(wp, { tone: 0.2, seed: sx < 0 ? 322 : 323 });
  }

  const catcher = group(root, 'GrassCatcher', [0, 0.14, -0.26]);
  gBox(catcher, [0, 0, 0], [0.44, 0.022, 0.34], m.woodDark, hd, 0.005);
  gBox(catcher, [0, 0.10, -0.16], [0.44, 0.22, 0.024], m.fabric, hd, 0.005);
  gStrut(catcher, [-0.215, 0.21, -0.16], [0.215, 0.21, -0.16], 0.008, m.iron, hd, 6, 4);
  for (const s of [-1, 1]) {
    gBox(catcher, [s * 0.21, 0.10, 0], [0.022, 0.21, 0.34], m.fabric, hd, 0.004);
    gStrut(catcher, [s * 0.21, 0.21, 0.16], [s * 0.21, 0.21, -0.16], 0.008, m.iron, hd, 6, 4);
    gStrut(catcher, [s * 0.21, 0.20, 0.16], [s * 0.22, 0.04, 0.34], 0.009, m.iron, hd, 8, 5);
    gStrut(catcher, [s * 0.21, 0.21, -0.16], [0, 0.34, 0.08], 0.008, m.iron, hd, 8, 5);
  }
  if (detail) addSoilMound(catcher, { pos: [0, 0.016, -0.02], shape: 'rect', width: 0.38, depth: 0.28, height: 0.06, mat: m.foliage, hd, seed: 325 });
  mergeStaticParts(catcher, { tone: 0.25, seed: 324 });

  finalizeGardenModel(root, ['CuttingReel', 'LeftWheel', 'RightWheel', 'GrassCatcher'], tone, 320);
  root.animations = [
    makeGardenClip(root, 'Mow Lawn', 2.0, [
      { node: 'CuttingReel', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'LeftWheel', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'RightWheel', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
    ]),
  ];
}

/** GT-04: Wheeled Brass Garden Hose Cart */
export function buildWheeledGardenHoseReel(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('wheeled-garden-hose-reel', p, rawParams, 'botanical-conservatory', true);
  const guideBar = resolved.guideBar !== false;

  for (const s of [-1, 1]) {
    addCurvedTube(root, {
      points: [[s * 0.22, 0.018, 0.26], [s * 0.22, 0.16, 0.24], [s * 0.22, 0.16, -0.14], [s * 0.22, 0.50, -0.16], [s * 0.22, 0.92, -0.24]],
      radius: 0.017, mat: m.iron, hd,
    });
    gStrut(root, [s * 0.22, 0.44, 0.02], [s * 0.22, 0.16, 0.22], 0.014, m.iron, hd, 8, 5);
    gStrut(root, [s * 0.22, 0.44, 0.02], [s * 0.22, 0.48, -0.16], 0.014, m.iron, hd, 8, 5);
    addSpokedWheel(root, {
      pos: [s * 0.285, 0.16, -0.14], radius: 0.16, rimWidth: 0.044, rimThickness: 0.026, spokes: 6,
      rimMat: m.accent, tireMat: m.iron, hubMat: m.brass, spokeMat: m.accent, axis: 'x', hd,
    });
  }
  gCyl(root, [0, 0.018, 0.26], 0.018, 0.018, 0.46, m.iron, hd, 12, 6).rotation.z = Math.PI / 2;
  gCyl(root, [0, 0.16, -0.14], 0.016, 0.016, 0.58, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;
  gCyl(root, [0, 0.92, -0.24], 0.017, 0.017, 0.46, m.woodDark, hd, 14, 6).rotation.z = Math.PI / 2;
  if (detail) gCyl(root, [0, 0.92, -0.24], 0.027, 0.027, 0.28, m.primary, hd, 12, 6).rotation.z = Math.PI / 2;
  if (guideBar) gCyl(root, [0, 0.34, 0.22], 0.016, 0.016, 0.46, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;

  const drum = createHingeOnFrame(root, 'HoseDrum', localFrame({ x: 0, y: 0.44, z: 0.02 }), { axis: 'x', range: [0, 360] }).group;
  gCyl(drum, [0, 0, 0], 0.095, 0.095, 0.36, m.iron, hd, 16, 7).rotation.z = Math.PI / 2;
  gCyl(drum, [0.02, 0, 0], 0.016, 0.016, 0.52, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;
  for (const sx of [-0.18, 0.18]) {
    addSpokedWheel(drum, {
      pos: [sx, 0, 0], radius: 0.20, rimWidth: 0.018, rimThickness: 0.022, spokes: 6,
      rimMat: m.accent, hubMat: m.brass, spokeMat: m.accent, axis: 'x', hd,
    });
  }
  const coils = detail ? 7 : 5;
  for (let i = 0; i < coils; i++) {
    const x = -0.14 + (i * 0.28) / (coils - 1);
    gTorus(drum, [x, 0, 0], 0.158, 0.022, m.primary, hd, 8, 20, 5, 8).rotation.y = Math.PI / 2;
    if (detail) gTorus(drum, [x, 0, 0], 0.122, 0.021, m.foliageDark, hd, 6, 16, 4, 7).rotation.y = Math.PI / 2;
  }
  gStrut(drum, [0.27, 0, 0], [0.27, 0.14, 0], 0.012, m.accent, hd, 8, 5);
  gCyl(drum, [0.32, 0.14, 0], 0.018, 0.018, 0.095, m.cedar, hd, 12, 6).rotation.z = Math.PI / 2;
  mergeStaticParts(drum, { tone: 0.2, seed: 331 });

  const nozzle = group(root, 'SprayNozzle', [-0.255, 0.72, -0.20]);
  gBox(nozzle, [0.022, 0, 0], [0.036, 0.045, 0.036], m.iron, hd, 0.005);
  gCyl(nozzle, [-0.01, -0.02, 0], 0.018, 0.022, 0.12, m.accent, hd, 12, 6);
  gCyl(nozzle, [-0.01, 0.055, 0], 0.012, 0.02, 0.05, m.brass, hd, 12, 6);
  if (detail) gBox(nozzle, [-0.01, -0.01, 0.032], [0.012, 0.075, 0.024], m.woodDark, hd, 0.004);
  mergeStaticParts(nozzle, { tone: 0.18, seed: 332 });

  finalizeGardenModel(root, ['HoseDrum', 'SprayNozzle'], tone, 330);
  root.animations = [makeGardenClip(root, 'Reel Hose', 2.4, [{ node: 'HoseDrum', prop: 'rotation', axis: 'x', values: [0, 180, 360] }])];
}

/** GT-05 (real-prop ultra): Long-Spout Copper Watering Can */
export function buildCopperWateringCan(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('copper-watering-can', p, rawParams, 'botanical-conservatory', true);
  const spoutBrace = resolved.spoutBrace !== false;

  gCyl(root, [0, 0.012, -0.05], 0.118, 0.122, 0.024, m.accent, hd, 22, 9);
  addPotShell(root, {
    pos: [0, 0, -0.05],
    profile: [[0.114, 0.018], [0.118, 0.12], [0.106, 0.235], [0.112, 0.252]],
    wallThickness: 0.014, solidFillY: 0.19, mat: m.primary, hd,
  });
  const shieldShape = new T.Shape().absarc(0, 0, 0.106, -Math.PI, 0, false).closePath();
  const shieldGeo = new T.ExtrudeGeometry(shieldShape, { depth: 0.012, bevelEnabled: hd, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1, curveSegments: hd ? 16 : 7 });
  shieldGeo.rotateX(-Math.PI / 2);
  mesh(root, shieldGeo, m.primary, [0, 0.244, -0.05]);
  gTorus(root, [0, 0.246, -0.05], 0.108, 0.008, m.accent, hd, 8, 22, 5, 9).rotation.x = Math.PI / 2;
  if (detail) gTorus(root, [0, 0.125, -0.05], 0.118, 0.006, m.accent, hd, 6, 20, 4, 8).rotation.x = Math.PI / 2;

  addCurvedTube(root, {
    points: [[0, 0.24, -0.14], [0, 0.25, -0.24], [0, 0.14, -0.26], [0, 0.04, -0.22], [0, 0.04, -0.15]],
    radius: 0.011, mat: m.primary, hd,
  });
  addCurvedTube(root, {
    points: [[0, 0.245, -0.16], [0, 0.345, -0.12], [0, 0.355, -0.02], [0, 0.255, 0.04]],
    radius: 0.011, mat: m.primary, hd,
  });

  const spoutAngle = Math.atan2(0.28, 0.24);
  const cosA = Math.cos(spoutAngle);
  const sinA = Math.sin(spoutAngle);
  const spout = gCyl(root, [0, 0.175, 0.17], 0.013, 0.028, Math.hypot(0.28, 0.24), m.primary, hd, 16, 8);
  spout.rotation.x = spoutAngle;
  gSphere(root, [0, 0.062, 0.055], [0.068, 0.064, 0.068], m.accent, hd, 12, 6);
  if (spoutBrace) gStrut(root, [0, 0.245, 0.03], [0, 0.235, 0.235], 0.007, m.accent, hd, 8, 5);

  // Coaxial swiveling SpoutHead collar + seated WateringRose aligned to exact spout axis (zero gap/kink)
  const spoutHead = createHingeOnFrame(root, 'SpoutHead', localFrame({ x: 0, y: 0.295, z: 0.31 }), {
    axis: 'z', range: [-35, 35],
  }).group;
  const collar = gCyl(spoutHead, [0, -0.004 * cosA, -0.004 * sinA], 0.018, 0.016, 0.04, m.accent, hd, 16, 7);
  collar.rotation.x = spoutAngle;
  const rose = group(spoutHead, 'WateringRose', [0, 0.006 * cosA, 0.006 * sinA]);
  rose.rotation.x = spoutAngle;
  gCyl(rose, [0, 0.006, 0], 0.016, 0.0155, 0.022, m.accent, hd, 14, 7);
  gCyl(rose, [0, 0.034, 0], 0.052, 0.016, 0.044, m.accent, hd, 18, 8);
  gCyl(rose, [0, 0.059, 0], 0.054, 0.053, 0.01, m.brass, hd, 18, 8);
  if (detail) {
    gSphere(rose, [0, 0.0645, 0], 0.006, m.iron, hd, 6, 4);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      gSphere(rose, [Math.cos(a) * 0.02, 0.0645, Math.sin(a) * 0.02], 0.006, m.iron, hd, 6, 4);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.15;
      gSphere(rose, [Math.cos(a) * 0.038, 0.0645, Math.sin(a) * 0.038], 0.0055, m.iron, hd, 6, 4);
    }
  }
  mergeStaticParts(rose, { tone: 0.16, seed: 342 });
  mergeStaticParts(spoutHead, { preserveNames: new Set(['WateringRose']), tone: 0.16, seed: 341 });

  finalizeGardenModel(root, ['SpoutHead', 'WateringRose'], tone, 340);
  root.animations = [makeGardenClip(root, 'Swivel Rose', 2.4, [{ node: 'SpoutHead', prop: 'rotation', axis: 'z', values: [0, 28, -28, 0] }])];
}
