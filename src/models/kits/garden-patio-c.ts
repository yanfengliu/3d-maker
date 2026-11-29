import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { group, mesh, type Finish, type Point } from '../parts';
import { gardenPatioMeta } from '../expansion/meta/garden-patio';
import { addSoilMound } from './garden-botanical';
import {
  addCurvedTube,
  addSlattedPanel,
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

function resolvePatio(id: string, p: Finish, raw?: ModelParamValues, cwDef = 'zen-stone', accentMetal = true) {
  const meta = gardenPatioMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, raw);
  const cw = String(resolved.colorway ?? cwDef);
  const tone = Number(resolved.tone ?? 0.34);
  const m = gardenMaterials(p, cw, meta?.primary ?? '#c8c1b2', meta?.accent ?? '#9c7f4d', accentMetal, cwDef);
  return { resolved, tone, m, hd: p.hd };
}

function addArcBenchSlab(
  parent: T.Object3D,
  o: { cz: number; yBottom: number; height: number; innerR: number; outerR: number; startA: number; endA: number; mat: T.Material; hd: boolean },
): T.Mesh {
  const segs = o.hd ? 24 : 9, shape = new T.Shape();
  for (let i = 0; i <= segs; i++) {
    const a = o.startA + ((o.endA - o.startA) * i) / segs;
    if (i === 0) shape.moveTo(Math.cos(a) * o.outerR, Math.sin(a) * o.outerR);
    else shape.lineTo(Math.cos(a) * o.outerR, Math.sin(a) * o.outerR);
  }
  for (let i = segs; i >= 0; i--) {
    const a = o.startA + ((o.endA - o.startA) * i) / segs;
    shape.lineTo(Math.cos(a) * o.innerR, Math.sin(a) * o.innerR);
  }
  shape.closePath();
  const b = o.hd ? 0.012 : 0;
  const geo = new T.ExtrudeGeometry(shape, { depth: Math.max(0.01, o.height - b * 2), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: o.hd ? 2 : 1 });
  geo.rotateX(-Math.PI / 2);
  return mesh(parent, geo, o.mat, [0, o.yBottom + b, o.cz]);
}

/** GP-11: Carved Curved Stone Bench */
export function buildCurvedStoneGardenBench(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('curved-stone-garden-bench', p, rawParams, 'zen-stone', true);
  const cz = 0.84, startA = Math.PI * 0.21, endA = Math.PI * 0.79;
  addArcBenchSlab(root, { cz, yBottom: 0.4, height: 0.04, innerR: 0.72, outerR: 1.12, startA: startA + 0.03, endA: endA - 0.03, mat: m.stone, hd });
  addArcBenchSlab(root, { cz, yBottom: 0.44, height: 0.08, innerR: 0.68, outerR: 1.16, startA, endA, mat: m.primary, hd });

  for (const ang of [Math.PI * 0.3, Math.PI * 0.7]) {
    const ped = group(root, '', [Math.cos(ang) * 0.92, 0, cz - Math.sin(ang) * 0.92]);
    ped.rotation.y = ang - Math.PI * 0.5;
    gBox(ped, [0, 0.035, 0], [0.26, 0.07, 0.48], m.stone, hd, 0.01);
    gBox(ped, [0, 0.22, 0], [0.2, 0.34, 0.36], m.primary, hd, 0.012);
    gBox(ped, [0, 0.4, 0], [0.24, 0.065, 0.44], m.stoneLight, hd, 0.01);
    for (const sz of [-1, 1]) {
      gCyl(ped, [0, 0.14, sz * 0.2], 0.065, 0.065, 0.21, m.primary, hd, 14, 7).rotation.z = Math.PI / 2;
      gCyl(ped, [0, 0.34, sz * 0.19], 0.052, 0.052, 0.22, m.primary, hd, 14, 7).rotation.z = Math.PI / 2;
    }
    if (resolved.flutedPedestals !== false) {
      for (const sx of [-0.105, 0.105]) for (const dz of [-0.08, 0, 0.08]) gCyl(ped, [sx, 0.23, dz], 0.016, 0.016, 0.26, m.stoneLight, hd, 8, 5);
      if (detail) for (const sx of [-0.115, 0.115]) gCyl(ped, [sx, 0.23, 0], 0.036, 0.036, 0.014, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;
    }
  }

  const dial = createHingeOnFrame(root, 'SundialMedallion', localFrame({ x: 0, y: 0.522, z: cz - 0.92 }), { axis: 'y', range: [0, 360] }).group;
  gCyl(dial, [0, 0.008, 0], 0.145, 0.155, 0.016, m.accent, hd, 20, 9);
  gCyl(dial, [0, 0.019, 0], 0.11, 0.11, 0.01, m.iron, hd, 16, 8);
  gBox(dial, [0, 0.058, -0.01], [0.014, 0.075, 0.088], m.accent, hd, 0.003).rotation.x = 0.42;
  if (detail) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      gBox(dial, [Math.cos(a) * 0.125, 0.02, Math.sin(a) * 0.125], [0.016, 0.008, 0.016], m.brass, false);
    }
  }
  mergeStaticParts(dial, { tone: 0.16, seed: 1102 });

  const blanket = group(root, 'WoolThrowBlanket', [-0.56, 0.525, cz - 0.73]);
  blanket.rotation.y = 0.56;
  gBox(blanket, [0, 0.022, 0], [0.34, 0.044, 0.48], m.foliage, hd, 0.016);
  gBox(blanket, [0, -0.06, 0.245], [0.33, 0.14, 0.028], m.foliage, hd, 0.01);
  if (detail) for (let i = -3; i <= 3; i++) gCyl(blanket, [i * 0.045, -0.145, 0.245], 0.008, 0.006, 0.045, m.fabric, hd, 6, 4);
  mergeStaticParts(blanket, { tone: 0.26, seed: 1103 });

  finalizeGardenModel(root, ['SundialMedallion', 'WoolThrowBlanket'], tone, 1101);
  root.animations = [makeGardenClip(root, 'Sundial Turn', 3.8, [{ node: 'SundialMedallion', prop: 'rotation', axis: 'y', values: [0, 180, 360] }])];
}

/** GP-12: Woven Wicker Egg Swing Chair */
export function buildWickerEggHangingChair(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('wicker-egg-hanging-chair', p, rawParams, 'botanical-conservatory', false);
  gTorus(root, [0, 0.028, 0], 0.5, 0.028, m.iron, hd).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    gStrut(root, [0, 0.028, -0.44], [Math.cos(a) * 0.5, 0.028, Math.sin(a) * 0.5], 0.022, m.iron, hd);
  }
  gCyl(root, [0, 0.05, -0.46], 0.068, 0.082, 0.09, m.iron, hd, 14, 7);
  const cArmPts: Point[] = [[0, 0.06, -0.46], [0, 0.52, -0.56], [0, 1.18, -0.58], [0, 1.72, -0.42], [0, 1.94, -0.14], [0, 1.94, 0.06]];
  addCurvedTube(root, { points: cArmPts, radius: 0.032, mat: m.iron, hd, tubularSegsHd: 24, radialSegsHd: 8, tubularSegsStd: 10 });
  gCyl(root, [0, 1.91, 0.06], 0.038, 0.038, 0.06, m.brass, hd, 12, 6);

  const egg = createHingeOnFrame(root, 'EggBasket', localFrame({ x: 0, y: 1.9, z: 0.06 }), { axis: 'x', range: [-14, 14] }).group;
  gCyl(egg, [0, -0.12, 0], 0.015, 0.015, 0.26, m.iron, hd, 10, 6);
  gCyl(egg, [0, -0.25, 0], 0.036, 0.036, 0.04, m.brass, hd, 12, 6);

  // Perimeter oval front hoop + curved horizontal & vertical rattan weave ribs (tuned cleanly <= 10k HD tris!)
  const hoopPts: Point[] = [];
  const hoopSteps = hd ? 16 : 8;
  for (let i = 0; i < hoopSteps; i++) {
    const a = (i / hoopSteps) * Math.PI * 2;
    hoopPts.push([Math.cos(a) * 0.44, -0.84 + Math.sin(a) * 0.56, 0.16]);
  }
  addCurvedTube(egg, { points: hoopPts, radius: 0.032, mat: m.primary, hd, closed: true, tubularSegsHd: 26, radialSegsHd: 7, tubularSegsStd: 10 });

  const backSegs = hd ? 8 : 5;
  for (let i = 0; i < backSegs; i++) {
    const v = -1 + (2 * (i + 0.5)) / backSegs;
    const ry = -0.84 + v * 0.52, rx = Math.sqrt(Math.max(0.04, 1 - v * v * 0.92)) * 0.44, rz = Math.sqrt(Math.max(0.08, 1 - v * v * 0.86)) * 0.48;
    const ringPts: Point[] = [];
    for (let k = 0; k <= 5; k++) {
      const ang = (k / 5) * Math.PI;
      ringPts.push([Math.cos(ang) * rx, ry, 0.16 - Math.sin(ang) * rz]);
    }
    addCurvedTube(egg, { points: ringPts, radius: 0.032, mat: m.primary, hd, tubularSegsHd: 10, radialSegsHd: 7, tubularSegsStd: 5, endCaps: false });
  }
  gSphere(egg, [0, -1.32, -0.02], [0.76, 0.24, 0.68], m.primary, hd);
  gSphere(egg, [0, -0.34, -0.03], [0.58, 0.2, 0.56], m.primary, hd);

  if (resolved.wovenRibs !== false) {
    const ribCount = hd ? 6 : 4;
    for (let i = 0; i < ribCount; i++) {
      const ang = Math.PI * 0.12 + (i / (ribCount - 1)) * Math.PI * 0.76;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      addCurvedTube(egg, {
        points: [[ca * 0.22, -0.3, 0.06 - sa * 0.22], [ca * 0.42, -0.58, 0.15 - sa * 0.44], [ca * 0.46, -0.86, 0.15 - sa * 0.5], [ca * 0.38, -1.16, 0.1 - sa * 0.4], [ca * 0.16, -1.36, 0.02 - sa * 0.18]],
        radius: 0.015, mat: m.cedar, hd, tubularSegsHd: 10, radialSegsHd: 6, tubularSegsStd: 5,
      });
    }
  }
  if (detail) gCyl(egg, [0, -0.27, 0], 0.045, 0.045, 0.03, m.accent, hd, 12, 6);

  // Cushions tucked cleanly inside the deepened rattan teardrop shell (zero rear bulge!)
  const cush = group(egg, 'TuftedCushions', [0, -1.1, -0.01]);
  gSphere(cush, [0, -0.08, 0.04], [0.7, 0.2, 0.54], m.accent, hd);
  gSphere(cush, [0, 0.24, -0.07], [0.62, 0.48, 0.16], m.accent, hd);
  gCyl(cush, [0, 0.48, -0.06], 0.068, 0.068, 0.32, m.fabric, hd, 14, 7).rotation.z = Math.PI / 2;
  if (detail) for (const [bx, by] of [[-0.14, 0.22], [0.14, 0.22], [0, 0.32]] as const) gSphere(cush, [bx, by, 0.012], 0.024, m.woodDark, hd, 8, 5);
  mergeStaticParts(cush, { tone: 0.22, seed: 1203 });
  mergeStaticParts(egg, { preserveNames: new Set(['TuftedCushions']), tone: 0.24, seed: 1202 });

  finalizeGardenModel(root, ['EggBasket', 'TuftedCushions'], tone, 1201);
  root.animations = [makeGardenClip(root, 'Egg Chair Swing', 3.4, [{ node: 'EggBasket', prop: 'rotation', axis: 'x', values: [0, 12, -12, 0] }])];
}

/** GP-13 (`real-prop`): Copper Garden Path Lantern */
export function buildSolarGardenPathLantern(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('solar-garden-path-lantern', p, rawParams, 'botanical-conservatory', true);
  gCyl(root, [0, 0.016, 0], 0.105, 0.11, 0.032, m.primary, hd, 20, 8);
  gCyl(root, [0, 0.24, 0], 0.048, 0.054, 0.44, m.primary, hd, 18, 8);
  gCyl(root, [0, 0.465, 0], 0.092, 0.072, 0.04, m.accent, hd, 20, 8);
  gCyl(root, [0, 0.655, 0], 0.095, 0.092, 0.028, m.accent, hd, 20, 8);
  gCyl(root, [0, 0.56, 0], 0.048, 0.048, 0.16, m.glow, hd, 16, 8);
  gCyl(root, [0, 0.56, 0], 0.076, 0.076, 0.175, m.glass, hd, 20, 8);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    gCyl(root, [Math.cos(a) * 0.084, 0.56, Math.sin(a) * 0.084], 0.008, 0.008, 0.19, m.accent, hd, 8, 5);
  }
  if (resolved.louverRings !== false) for (const ly of [0.515, 0.56, 0.605]) gTorus(root, [0, ly, 0], 0.094, 0.011, m.primary, hd).rotation.x = Math.PI / 2;
  if (detail) for (const by of [0.16, 0.34]) gCyl(root, [0, by, 0], 0.058, 0.058, 0.016, m.accent, hd, 16, 7);

  const cap = createHingeOnFrame(root, 'SolarCap', localFrame({ x: 0, y: 0.67, z: -0.095 }), { axis: 'x', range: [-68, 0] }).group;
  gCyl(cap, [0, 0.015, 0.095], 0.118, 0.122, 0.026, m.accent, hd, 20, 8);
  gCone(cap, [0, 0.056, 0.095], 0.116, 0.06, m.primary, hd, 20, 8);
  gCyl(cap, [0, 0.082, 0.095], 0.056, 0.062, 0.012, m.iron, hd, 16, 8);
  mergeStaticParts(cap, { tone: 0.18, seed: 1302 });

  const collar = group(root, 'GroundCollar', [0, 0.036, 0]);
  gTorus(collar, [0, 0.008, 0], 0.088, 0.018, m.accent, hd).rotation.x = Math.PI / 2;
  if (detail) {
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      gCyl(collar, [Math.cos(a) * 0.088, 0.024, Math.sin(a) * 0.088], 0.01, 0.01, 0.014, m.brass, hd, 6, 6);
    }
  }
  mergeStaticParts(collar, { tone: 0.18, seed: 1303 });

  finalizeGardenModel(root, ['SolarCap', 'GroundCollar'], tone, 1301);
  root.animations = [makeGardenClip(root, 'Inspect Solar Cap', 2.6, [{ node: 'SolarCap', prop: 'rotation', axis: 'x', values: [0, -56, -56, 0] }])];
}

/** GP-14: Planter String-Light Post */
export function buildPatioStringLightPole(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('patio-string-light-pole', p, rawParams, 'english-cottage', true);
  for (const sx of [-0.24, 0.24]) for (const sz of [-0.24, 0.24]) gBox(root, [sx, 0.025, sz], [0.085, 0.05, 0.085], m.woodDark, hd, 0.008);
  gBox(root, [0, 0.07, 0], [0.54, 0.055, 0.54], m.woodDark, hd, 0.008);
  gBox(root, [0, 0.29, 0], [0.49, 0.4, 0.49], m.woodDark, false);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    addSlattedPanel(root, { pos: [Math.sin(a) * 0.265, 0.29, Math.cos(a) * 0.265], width: 0.54, height: 0.4, thickness: 0.036, slatCount: 4, slatMat: m.primary, frameMat: m.woodDark, hd, rotY: a });
  }
  for (const sz of [-0.265, 0.265]) gBox(root, [0, 0.515, sz], [0.6, 0.048, 0.07], m.primary, hd, 0.008);
  for (const sx of [-0.265, 0.265]) gBox(root, [sx, 0.515, 0], [0.07, 0.048, 0.48], m.primary, hd, 0.008);
  if (resolved.planterTrim !== false) {
    for (const sx of [-0.285, 0.285]) for (const sz of [-0.285, 0.285]) gBox(root, [sx, 0.29, sz], [0.036, 0.44, 0.036], m.accent, hd, 0.005);
  }
  addSoilMound(root, { pos: [0, 0.47, 0], shape: 'rect', width: 0.48, depth: 0.48, height: 0.06, mat: m.soil, hd, seed: 1405 });
  gCyl(root, [0, 0.52, 0], 0.078, 0.095, 0.08, m.accent, hd, 14, 7);
  gCyl(root, [0, 1.48, 0], 0.028, 0.036, 1.98, m.accent, hd, 16, 7);
  gSphere(root, [0, 2.5, 0], 0.068, m.brass, hd, 12, 6);
  gCyl(root, [0, 2.34, 0], 0.02, 0.02, 1.12, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;
  for (const sx of [-1, 1]) {
    gSphere(root, [sx * 0.56, 2.34, 0], 0.052, m.brass, hd, 10, 5);
    addCurvedTube(root, { points: [[0, 2.04, 0], [sx * 0.14, 2.2, 0], [sx * 0.34, 2.34, 0]], radius: 0.013, mat: m.accent, hd });
  }

  const pendants = createHingeOnFrame(root, 'BulbPendants', localFrame({ x: 0, y: 2.34, z: 0 }), { axis: 'z', range: [-14, 14] }).group;
  const cordPts: Point[] = Array.from({ length: 9 }, (_, i) => [-0.52 + (i / 8) * 1.04, -Math.sin((i / 8) * Math.PI) * 0.16, 0]);
  addCurvedTube(pendants, { points: cordPts, radius: 0.008, mat: m.iron, hd });
  for (const [bx, drop] of [[-0.44, 0.16], [-0.19, 0.12], [0.19, 0.12], [0.44, 0.16]] as const) {
    const t = (bx + 0.52) / 1.04;
    const topY = -Math.sin(t * Math.PI) * 0.15;
    gStrut(pendants, [bx, topY, 0], [bx, topY - drop, 0], 0.006, m.iron, hd);
    gCyl(pendants, [bx, topY - drop - 0.018, 0], 0.015, 0.018, 0.036, m.brass, hd, 10, 5);
    gSphere(pendants, [bx, topY - drop - 0.068, 0], [0.068, 0.088, 0.068], m.glow, hd, 12, 6);
    if (detail) gSphere(pendants, [bx, topY - drop - 0.068, 0], [0.084, 0.104, 0.084], m.glass, hd, 12, 6);
  }
  mergeStaticParts(pendants, { tone: 0.18, seed: 1402 });

  const pebbles = group(root, 'BasePebbles', [0, 0.505, 0]);
  const stonePos: Point[] = [[-0.14, 0.015, 0.12], [0.15, 0.015, 0.13], [-0.15, 0.015, -0.14], [0.14, 0.015, -0.13], [0, 0.015, 0.16], [0.02, 0.015, -0.16]];
  stonePos.forEach((pt, i) => gSphere(pebbles, pt, [0.075, 0.042, 0.062], i % 2 === 0 ? m.stoneLight : m.stone, hd, 10, 5));
  mergeStaticParts(pebbles, { tone: 0.3, seed: 1403 });

  finalizeGardenModel(root, ['BulbPendants', 'BasePebbles'], tone, 1401);
  root.animations = [makeGardenClip(root, 'Evening Breeze Sway', 3.2, [{ node: 'BulbPendants', prop: 'rotation', axis: 'z', values: [0, 11, -11, 0] }])];
}

/** GP-15 (`real-prop`): Folding Teak Garden Chair */
export function buildFoldingTeakBistroChair(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('folding-teak-bistro-chair', p, rawParams, 'mediterranean-terracotta', true);
  const brassHardware = resolved.brassHardware !== false;
  for (const sx of [-1, 1]) {
    const x = sx * 0.2;
    gStrut(root, [x, 0.015, 0.22], [x, 0.45, -0.16], 0.018, m.primary, hd);
    gStrut(root, [x, 0.015, -0.22], [x, 0.44, 0.18], 0.018, m.primary, hd);
    gBox(root, [x, 0.012, 0.22], [0.036, 0.024, 0.048], m.woodDark, hd, 0.004);
    gBox(root, [x, 0.012, -0.22], [0.036, 0.024, 0.048], m.woodDark, hd, 0.004);
    gBox(root, [x, 0.445, 0.01], [0.032, 0.034, 0.4], m.primary, hd, 0.005);
    if (brassHardware) {
      gCyl(root, [x, 0.23, 0], 0.016, 0.016, 0.056, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;
      gCyl(root, [x, 0.455, -0.165], 0.016, 0.016, 0.052, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;
    }
  }
  gCyl(root, [0, 0.14, 0.12], 0.014, 0.014, 0.42, m.woodDark, hd, 10, 5).rotation.z = Math.PI / 2;
  gCyl(root, [0, 0.14, -0.12], 0.014, 0.014, 0.42, m.woodDark, hd, 10, 5).rotation.z = Math.PI / 2;
  for (let i = 0; i < 5; i++) gBox(root, [0, 0.462, -0.13 + i * 0.07], [0.39, 0.018, 0.052], m.primary, hd, 0.004);
  if (!brassHardware) gCyl(root, [0, 0.445, 0.17], 0.012, 0.012, 0.42, m.accent, hd, 10, 5).rotation.z = Math.PI / 2;

  const back = createHingeOnFrame(root, 'FoldingBack', localFrame({ x: 0, y: 0.46, z: -0.17, rx: -8 }), { axis: 'x', range: [-22, 18] }).group;
  for (const sx of [-0.195, 0.195]) {
    gBox(back, [sx, 0.21, 0], [0.032, 0.44, 0.03], m.primary, hd, 0.005);
    if (detail) gSphere(back, [sx, 0.435, 0], 0.034, m.accent, hd, 10, 5);
  }
  for (let i = 0; i < 4; i++) gBox(back, [0, 0.14 + i * 0.082, 0.005], [0.37, 0.052, 0.018], m.primary, hd, 0.004);
  mergeStaticParts(back, { tone: 0.22, seed: 1502 });

  const cushion = group(root, 'SeatCushion', [0, 0.495, 0.015]);
  gBox(cushion, [0, 0, 0], [0.38, 0.046, 0.34], m.fabric, hd, 0.015);
  if (detail) for (const sx of [-0.17, 0.17]) gBox(cushion, [sx, 0, -0.18], [0.022, 0.016, 0.05], m.terracotta, hd, 0.003);
  mergeStaticParts(cushion, { tone: 0.24, seed: 1503 });

  finalizeGardenModel(root, ['FoldingBack', 'SeatCushion'], tone, 1501);
  root.animations = [makeGardenClip(root, 'Fold Backrest', 2.8, [{ node: 'FoldingBack', prop: 'rotation', axis: 'x', values: [0, 14, -18, 0] }])];
}
