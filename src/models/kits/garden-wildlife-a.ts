import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { upwardBlendShader } from '../kit-materials';
import { mergeStaticParts } from '../merge-static';
import { box, group, mesh, type Finish, type Point } from '../parts';
import { gardenWildlifeWaterMeta } from '../expansion/meta/garden-wildlife-water';
import { addFoliageCluster, addLeafFrond, addSoilMound, addWaterDisc } from './garden-botanical';
import {
  addCurvedTube, addPitchedShingleRoof, addPotShell, addSlattedPanel, addStonePlinth,
  finalizeGardenModel, gBox, gCone, gCyl, gSphere, gStrut, gTorus,
  gardenMaterials, makeGardenClip, type GardenMaterials,
} from './garden-grammar';

function resolveWildlife(id: string, p: Finish, rawParams: ModelParamValues | undefined, defaultCw: string, accentMetallic = false) {
  const meta = gardenWildlifeWaterMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.34);
  const m = gardenMaterials(p, cw, meta?.primary ?? '#cfc7b4', meta?.accent ?? '#7f6b47', accentMetallic, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

function closedLathe(parent: T.Object3D, profile: readonly (readonly [number, number])[], mat: T.Material, hd: boolean): T.Mesh {
  const first = profile[0] ?? [0.1, 0];
  const last = profile[profile.length - 1] ?? [0.1, 0.5];
  const pts: T.Vector2[] = [new T.Vector2(0, first[1])];
  for (const [r, y] of profile) pts.push(new T.Vector2(Math.max(0.002, r), y));
  pts.push(new T.Vector2(0, last[1]));
  const geo = new T.LatheGeometry(pts, hd ? 24 : 9);
  geo.computeVertexNormals();
  return mesh(parent, geo, mat, [0, 0, 0]);
}

function addPerchedSongbird(pivot: T.Group, m: GardenMaterials, hd: boolean, detail: boolean): void {
  for (const sx of [-0.02, 0.02]) {
    gCyl(pivot, [sx, 0.02, 0.004], 0.005, 0.007, 0.048, m.iron, hd, 8, 5);
    gBox(pivot, [sx, 0.004, 0.012], [0.015, 0.008, 0.026], m.iron, false);
  }
  const body = gSphere(pivot, [0, 0.072, 0.006], [0.078, 0.074, 0.132], m.accent, hd, 14, 6);
  body.rotation.x = 0.18;
  for (const sx of [-1, 1]) {
    const wing = gSphere(pivot, [sx * 0.036, 0.076, -0.006], [0.026, 0.052, 0.105], m.accent, hd, 10, 5);
    wing.rotation.set(0.24, sx * 0.14, sx * -0.18);
  }
  gSphere(pivot, [0, 0.122, 0.058], [0.056, 0.054, 0.06], m.accent, hd, 12, 6);
  gCone(pivot, [0, 0.118, 0.098], 0.011, 0.036, m.brass, hd, 10, 5).rotation.x = Math.PI * 0.56;
  const tail = gCone(pivot, [0, 0.094, -0.084], 0.028, 0.108, m.accent, hd, 8, 5);
  tail.scale.set(1.25, 1.0, 0.36);
  tail.rotation.x = -Math.PI * 0.35;
  if (detail) {
    for (const sx of [-1, 1]) gSphere(pivot, [sx * 0.023, 0.128, 0.074], 0.01, m.iron, hd, 8, 4);
    gSphere(pivot, [0, 0.082, 0.048], [0.052, 0.046, 0.046], m.brass, hd, 10, 5);
  }
}

/** GW-01 (HERO): Carved Stone Pedestal Birdbath */
export function buildCarvedStoneBirdbath(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('carved-stone-birdbath', p, rawParams, 'english-cottage', true);
  const scallopedRim = resolved.scallopedRim !== false;
  const flutedColumn = resolved.flutedColumn !== false;

  // 1. Stepped octagonal limestone plinth grounded flush at y = 0
  addStonePlinth(root, { width: 0.86, height: 0.14, shape: 'octagonal', steps: 2, stoneMat: m.primary, capMat: m.stone, hd });
  gTorus(root, [0, 0.155, 0], 0.215, 0.032, m.primary, hd, 10, 22, 5, 9).rotation.x = Math.PI / 2;

  // 2. Classical waisted vase-baluster limestone column (y = 0.14..0.84)
  closedLathe(root, [
    [0.22, 0.135], [0.20, 0.18], [0.155, 0.22], [0.185, 0.34], [0.17, 0.46],
    [0.12, 0.58], [0.105, 0.68], [0.135, 0.76], [0.21, 0.81], [0.23, 0.84],
  ], m.primary, hd);
  gTorus(root, [0, 0.77, 0], 0.145, 0.022, m.stone, hd, 8, 20, 5, 8).rotation.x = Math.PI / 2;

  if (flutedColumn && detail) {
    const flutes = hd ? 12 : 8;
    for (let i = 0; i < flutes; i++) {
      const a = (i / flutes) * Math.PI * 2;
      const pts: Point[] = [
        [Math.cos(a) * 0.185, 0.17, Math.sin(a) * 0.185], [Math.cos(a) * 0.165, 0.24, Math.sin(a) * 0.165],
        [Math.cos(a) * 0.184, 0.36, Math.sin(a) * 0.184], [Math.cos(a) * 0.138, 0.54, Math.sin(a) * 0.138],
        [Math.cos(a) * 0.110, 0.68, Math.sin(a) * 0.110], [Math.cos(a) * 0.146, 0.775, Math.sin(a) * 0.146],
      ];
      addCurvedTube(root, { points: pts, radius: 0.015, mat: m.stone, hd, tubularSegsHd: 12, radialSegsHd: 5, tubularSegsStd: 5, radialSegsStd: 4, endCaps: false });
    }
  }

  // 3. Thick-walled scalloped limestone basin bowl (y = 0.80..1.045)
  addPotShell(root, {
    profile: [[0.18, 0.80], [0.26, 0.835], [0.355, 0.895], [0.415, 0.975], [0.43, 1.025], [0.415, 1.045]],
    wallThickness: 0.048, solidFillY: 0.91, mat: m.primary, hd, segsHd: 24, segsStd: 9,
  });
  gTorus(root, [0, 1.03, 0], 0.405, 0.028, m.primary, hd, 8, 24, 5, 10).rotation.x = Math.PI / 2;

  if (scallopedRim && detail) {
    const ribs = hd ? 16 : 8;
    for (let i = 0; i < ribs; i++) {
      const a = (i / ribs) * Math.PI * 2;
      const gPts: Point[] = [
        [Math.cos(a) * 0.215, 0.818, Math.sin(a) * 0.215],
        [Math.cos(a) * 0.328, 0.87, Math.sin(a) * 0.328],
        [Math.cos(a) * 0.408, 0.948, Math.sin(a) * 0.408],
        [Math.cos(a) * 0.428, 1.012, Math.sin(a) * 0.428],
      ];
      addCurvedTube(root, { points: gPts, radius: 0.014, mat: m.stone, hd, tubularSegsHd: 8, radialSegsHd: 5, tubularSegsStd: 4, radialSegsStd: 4, endCaps: false });
    }
  }

  addWaterDisc(root, { pos: [0, 0.968, 0], radius: 0.345, thickness: 0.022, mat: m.water, hd, ripples: 0 });

  // 4. Rigged rotating concentric water ripples
  const ripples = createHingeOnFrame(root, 'WaterRipples', localFrame({ x: 0, y: 0.985, z: 0 }), { axis: 'y', range: [0, 360] }).group;
  for (const [r, ox, oz] of [[0.10, 0.03, 0.02], [0.19, 0.02, 0.015], [0.27, 0.0, 0.0]] as const) {
    gTorus(ripples, [ox, 0, oz], r, 0.006, m.water, hd, 8, 22, 4, 8).rotation.x = Math.PI / 2;
  }
  mergeStaticParts(ripples, { tone: 0.1, seed: 102 });

  // 5. Rigged pivoting perched bronze songbird on right rim facing inward across the water in graceful 3/4 profile
  const birdPivot = createHingeOnFrame(root, 'PerchedBird', localFrame({ x: 0.375, y: 1.035, z: 0.145, ry: -98 }), { axis: 'y', range: [-36, 36] }).group;
  addPerchedSongbird(birdPivot, m, hd, detail);
  mergeStaticParts(birdPivot, { tone: 0.18, seed: 103 });

  // 6. Detachable cushion moss & ivy cluster tucked cleanly on rear-left stone lip
  const moss = group(root, 'MossCluster', [-0.285, 1.032, -0.285]);
  addFoliageCluster(moss, { pos: [0, 0.018, 0], radius: 0.075, scale: [1.35, 0.58, 1.1], count: 5, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 109 });
  if (detail) {
    addLeafFrond(moss, { pos: [-0.04, 0.005, -0.04], length: 0.11, width: 0.048, arch: 0.02, yaw: -2.35, pitch: 0.65, mat: m.foliageDark, hd });
    gSphere(moss, [0.055, 0.014, 0.02], [0.032, 0.022, 0.026], m.stone, hd, 8, 5);
  }
  mergeStaticParts(moss, { tone: 0.25, seed: 104 });

  finalizeGardenModel(root, ['WaterRipples', 'PerchedBird', 'MossCluster'], tone, 101, upwardBlendShader(m.foliage.color, 0.72, 0.22, 0.24));
  root.animations = [
    makeGardenClip(root, 'Birdbath Oasis', 4.2, [
      { node: 'WaterRipples', prop: 'rotation', axis: 'y', values: [0, 180, 360] },
      { node: 'PerchedBird', prop: 'rotation', axis: 'y', values: [0, 26, -24, 14, 0] },
    ]),
  ];
}

/** GW-02: Stacked Cedar Garden Beehive */
export function buildLangstrothGardenBeehive(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('langstroth-garden-beehive', p, rawParams, 'english-cottage', true);
  const doubleSuper = resolved.doubleSuper !== false;

  // Grounded timber hive stand (y = 0..0.34)
  for (const sx of [-0.24, 0.24]) {
    for (const sz of [-0.26, 0.26]) gBox(root, [sx, 0.17, sz], [0.064, 0.34, 0.064], m.woodDark, hd, 0.008);
    gBox(root, [sx, 0.14, 0], [0.048, 0.06, 0.50], m.woodDark, hd, 0.006);
  }
  for (const sz of [-0.26, 0.26]) gBox(root, [0, 0.14, sz], [0.46, 0.06, 0.048], m.woodDark, hd, 0.006);
  gBox(root, [0, 0.365, 0.02], [0.58, 0.055, 0.68], m.cedar, hd, 0.008);
  gBox(root, [0, 0.355, 0.39], [0.50, 0.03, 0.12], m.primary, hd, 0.006).rotation.x = 0.22;
  box(root, [0, 0.402, 0.305], [0.34, 0.024, 0.02], m.iron);

  // Stacked cedar brood & honey super boxes with hand cleats & corner finger joints
  const boxes: [number, number][] = doubleSuper ? [[0.39, 0.28], [0.67, 0.20], [0.87, 0.20]] : [[0.39, 0.30], [0.69, 0.22]];
  let topY = 0.39;
  for (let i = 0; i < boxes.length; i++) {
    const [y0, h] = boxes[i] ?? [0.39, 0.26];
    const yc = y0 + h * 0.5;
    gBox(root, [0, yc, 0], [0.52, h, 0.58], i % 2 === 0 ? m.primary : m.cedar, hd, 0.008);
    gBox(root, [0, y0 + h - 0.012, 0], [0.542, 0.018, 0.602], m.woodDark, hd, 0.004);
    for (const sx of [-0.275, 0.275]) gBox(root, [sx, yc + h * 0.14, 0], [0.028, 0.036, 0.24], m.woodDark, hd, 0.005);
    if (detail) {
      for (const sx of [-0.262, 0.262]) {
        for (const sz of [-0.292, 0.292]) {
          for (let f = 0; f < 3; f++) box(root, [sx, y0 + (f + 0.5) * (h / 3), sz], [0.014, h * 0.14, 0.014], m.woodDark);
        }
      }
    }
    topY = y0 + h;
  }

  // Rigged hinged copper-clad gabled roof lid (hinged at rear edge z = -0.31)
  const lid = createHingeOnFrame(root, 'RoofLid', localFrame({ x: 0, y: topY, z: -0.31 }), { axis: 'x', range: [-58, 0] }).group;
  gBox(lid, [0, 0.036, 0.31], [0.58, 0.072, 0.64], m.woodDark, hd, 0.008);
  addPitchedShingleRoof(lid, {
    pos: [0, 0.07, 0.31], width: 0.58, depth: 0.64, pitchDeg: 24, overhangX: 0.04, overhangZ: 0.04,
    roofMat: m.accent, ridgeMat: m.copper, gableMat: m.primary, trimMat: m.woodDark, hd, shingles: detail,
  });
  mergeStaticParts(lid, { tone: 0.2, seed: 202 });

  // Detachable wooden Langstroth honey comb frame resting upright against right stand rails
  const frame = group(root, 'HoneyFrame', [0.325, 0, 0]);
  gBox(frame, [0, 0.365, 0], [0.032, 0.024, 0.54], m.cedar, hd, 0.005);
  gBox(frame, [0, 0.022, 0], [0.028, 0.024, 0.46], m.cedar, hd, 0.005);
  for (const sz of [-0.22, 0.22]) gBox(frame, [0, 0.195, sz], [0.028, 0.34, 0.026], m.cedar, hd, 0.005);
  gBox(frame, [0, 0.195, 0], [0.016, 0.31, 0.41], m.brass, hd, 0.004);
  if (detail) {
    for (let r = -2; r <= 2; r++) box(frame, [0.011, 0.195 + r * 0.055, 0], [0.006, 0.01, 0.37], m.woodDark);
  }
  mergeStaticParts(frame, { tone: 0.24, seed: 203 });

  finalizeGardenModel(root, ['RoofLid', 'HoneyFrame'], tone, 201);
  root.animations = [makeGardenClip(root, 'Hive Inspection', 3.4, [{ node: 'RoofLid', prop: 'rotation', axis: 'x', values: [0, -48, -48, 0] }])];
}

/** GW-03: Cedar Post-Mounted Birdhouse */
export function buildCottagePostBirdhouse(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('cottage-post-birdhouse', p, rawParams, 'english-cottage', false);
  const sideDormers = resolved.sideDormers !== false;

  addStonePlinth(root, { width: 0.62, height: 0.15, shape: 'octagonal', steps: 2, stoneMat: m.stone, capMat: m.stoneLight, hd });
  gCyl(root, [0, 0.69, 0], 0.058, 0.068, 1.12, m.cedar, hd, 16, 7);
  for (const cy of [0.22, 0.72, 1.18]) gTorus(root, [0, cy, 0], 0.068, 0.015, m.woodDark, hd, 8, 16, 5, 8).rotation.x = Math.PI / 2;
  for (const a of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
    gStrut(root, [Math.cos(a) * 0.055, 1.06, Math.sin(a) * 0.055], [Math.cos(a) * 0.21, 1.24, Math.sin(a) * 0.21], 0.018, m.woodDark, hd);
  }
  gBox(root, [0, 1.255, 0], [0.58, 0.044, 0.58], m.woodDark, hd, 0.008);
  gBox(root, [0, 1.46, 0], [0.44, 0.38, 0.42], m.primary, hd, 0.008);
  for (const sx of [-0.215, 0.215]) {
    for (const sz of [-0.205, 0.205]) gBox(root, [sx, 1.46, sz], [0.036, 0.39, 0.036], m.woodDark, hd, 0.005);
  }
  gTorus(root, [0, 1.51, 0.215], 0.056, 0.015, m.accent, hd, 8, 16, 5, 8);
  gCyl(root, [0, 1.51, 0.211], 0.046, 0.046, 0.012, m.iron, hd, 14, 7).rotation.x = Math.PI / 2;
  gCyl(root, [0, 1.41, 0.268], 0.012, 0.014, 0.125, m.cedar, hd, 10, 6).rotation.x = Math.PI / 2;
  if (detail) {
    gBox(root, [0, 1.32, 0.232], [0.28, 0.036, 0.048], m.accent, hd, 0.005);
    addSlattedPanel(root, { pos: [0, 1.46, -0.216], width: 0.36, height: 0.32, thickness: 0.02, slatCount: 5, slatMat: m.cedar, frameMat: m.woodDark, hd });
  }

  const { ridgeY } = addPitchedShingleRoof(root, {
    pos: [0, 1.65, 0], width: 0.50, depth: 0.48, pitchDeg: 38, overhangX: 0.07, overhangZ: 0.08,
    roofMat: m.accent, ridgeMat: m.woodDark, gableMat: m.cedar, trimMat: m.woodDark, hd, shingles: detail,
  });
  if (sideDormers) {
    for (const sx of [-1, 1]) {
      const dormer = group(root, '', [sx * 0.17, 1.66, 0]);
      dormer.rotation.y = sx * Math.PI * 0.5;
      gBox(dormer, [0, 0.05, 0.05], [0.16, 0.10, 0.14], m.cedar, hd, 0.005);
      addPitchedShingleRoof(dormer, {
        pos: [0, 0.10, 0.05], width: 0.18, depth: 0.16, pitchDeg: 36, overhangX: 0.025, overhangZ: 0.025,
        roofMat: m.accent, ridgeMat: m.woodDark, gableMat: m.cedar, trimMat: m.woodDark, hd, shingles: false,
      });
    }
  }
  gCyl(root, [0, ridgeY + 0.035, 0], 0.012, 0.028, 0.08, m.copper, hd, 12, 6);
  gSphere(root, [0, ridgeY + 0.082, 0], 0.042, m.copper, hd, 10, 6);

  // Rigged hinged side cleanout door on right wall (+X)
  const door = createHingeOnFrame(root, 'CleanoutDoor', localFrame({ x: 0.228, y: 1.46, z: -0.145 }), { axis: 'y', range: [0, 95] }).group;
  gBox(door, [0.012, 0, 0.14], [0.024, 0.28, 0.28], m.accent, hd, 0.005);
  if (detail) gBox(door, [0.026, 0, 0.24], [0.018, 0.046, 0.028], m.brass, hd, 0.004);
  mergeStaticParts(door, { tone: 0.2, seed: 302 });

  // Detachable conical copper predator guard collar wrapping post
  const guard = group(root, 'PredatorGuard', [0, 0.86, 0]);
  gCone(guard, [0, 0, 0], 0.22, 0.18, m.copper, hd, 18, 8);
  gCyl(guard, [0, 0.095, 0], 0.072, 0.078, 0.04, m.iron, hd, 14, 7);
  mergeStaticParts(guard, { tone: 0.18, seed: 303 });

  finalizeGardenModel(root, ['CleanoutDoor', 'PredatorGuard'], tone, 301);
  root.animations = [makeGardenClip(root, 'Cleanout Open', 3.0, [{ node: 'CleanoutDoor', prop: 'rotation', axis: 'y', values: [0, 82, 82, 0] }])];
}

/** GW-04: Bamboo Deer-Scarer Water Basin */
export function buildBambooShishiOdoshiBasin(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('bamboo-shishi-odoshi-basin', p, rawParams, 'zen-stone', false);
  const pebbleBed = resolved.pebbleBed !== false;

  addStonePlinth(root, { width: 1.06, depth: 0.94, height: 0.09, shape: 'rect', steps: 1, stoneMat: m.stone, capMat: m.stoneLight, hd });
  if (pebbleBed) {
    addSoilMound(root, { pos: [0, 0.085, 0], shape: 'rect', width: 0.96, depth: 0.84, height: 0.045, mat: m.soil, pebbleMat: m.stoneLight, hd, seed: 405 });
    if (detail) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.3;
        gSphere(root, [Math.cos(a) * 0.39, 0.125, Math.sin(a) * 0.34], [0.09, 0.05, 0.075], i % 2 === 0 ? m.stone : m.stoneLight, hd, 10, 5);
      }
    }
  }

  addPotShell(root, {
    pos: [0, 0.072, 0.155], profile: [[0.21, 0], [0.265, 0.10], [0.285, 0.25], [0.268, 0.37], [0.235, 0.42]],
    wallThickness: 0.052, solidFillY: 0.25, mat: m.primary, hd, segsHd: 22, segsStd: 9,
  });
  addWaterDisc(root, { pos: [0, 0.44, 0.155], radius: 0.185, thickness: 0.02, mat: m.water, hd, ripples: detail ? 2 : 0 });
  addFoliageCluster(root, { pos: [-0.21, 0.495, 0.08], radius: 0.056, scale: [1.2, 0.55, 1.0], count: 4, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 411 });

  // Offset vertical bamboo feed standpipe (x = -0.14, z = -0.35) + angled pouring spout clear of clapper!
  gCyl(root, [-0.14, 0.44, -0.35], 0.04, 0.044, 0.72, m.accent, hd, 14, 7);
  for (const ny of [0.24, 0.46, 0.68]) gTorus(root, [-0.14, ny, -0.35], 0.043, 0.008, m.woodDark, hd, 6, 14, 4, 7).rotation.x = Math.PI / 2;
  gStrut(root, [-0.14, 0.74, -0.35], [0, 0.70, -0.05], 0.025, m.accent, hd, 12, 6);
  addCurvedTube(root, { points: [[0, 0.69, -0.04], [0, 0.61, -0.02], [0, 0.54, -0.01]], radius: 0.01, mat: m.water, hd, tubularSegsHd: 10, radialSegsHd: 6, tubularSegsStd: 4, radialSegsStd: 4 });
  for (const sx of [-0.088, 0.088]) gCyl(root, [sx, 0.35, -0.20], 0.024, 0.028, 0.54, m.accent, hd, 12, 6);
  gCyl(root, [0, 0.54, -0.20], 0.012, 0.012, 0.22, m.woodDark, hd, 10, 5).rotation.z = Math.PI / 2;
  gBox(root, [0, 0.17, -0.34], [0.15, 0.14, 0.14], m.stone, hd, 0.015);

  // Rigged seesawing bamboo shishi-odoshi clapper tube (clear of standpipe & basin!)
  const clapper = createHingeOnFrame(root, 'BambooClapper', localFrame({ x: 0, y: 0.54, z: -0.20 }), { axis: 'x', range: [-24, 22] }).group;
  gCyl(clapper, [0, 0.01, 0.03], 0.034, 0.036, 0.42, m.accent, hd, 16, 7).rotation.x = Math.PI * 0.45;
  if (detail) {
    for (const dz of [-0.12, 0.0, 0.12]) gTorus(clapper, [0, 0.01 + dz * 0.158, 0.03 + dz], 0.036, 0.007, m.woodDark, hd, 6, 12, 4, 6).rotation.x = -0.157;
  }
  mergeStaticParts(clapper, { tone: 0.2, seed: 402 });

  // Detachable wooden hishaku water ladle resting cleanly across front basin rim
  const ladle = group(root, 'WaterLadle', [0, 0.495, 0.28]);
  gCyl(ladle, [0.095, 0.014, 0], 0.011, 0.012, 0.39, m.cedar, hd, 10, 6).rotation.z = Math.PI / 2;
  addPotShell(ladle, { pos: [-0.14, -0.024, 0], profile: [[0.044, 0], [0.052, 0.084]], wallThickness: 0.01, mat: m.cedar, hd, segsHd: 16, segsStd: 7 });
  mergeStaticParts(ladle, { tone: 0.22, seed: 403 });

  finalizeGardenModel(root, ['BambooClapper', 'WaterLadle'], tone, 401);
  root.animations = [makeGardenClip(root, 'Shishi-Odoshi Tip', 3.6, [{ node: 'BambooClapper', prop: 'rotation', axis: 'x', values: [0, 18, 20, -20, -14, 0] }])];
}

/** GW-05 (terrain): Natural Stone Garden Waterfall */
export function buildTieredRockGardenCascade(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('tiered-rock-garden-cascade', p, rawParams, 'zen-stone', false);
  const upperSpillway = resolved.upperSpillway !== false;

  addStonePlinth(root, { width: 1.92, depth: 1.54, height: 0.14, shape: 'rect', steps: 1, stoneMat: m.primary, capMat: m.stone, hd });
  const rimRocks: [number, number, number, Point][] = [
    [-0.78, 0.16, 0.42, [0.38, 0.24, 0.34]], [-0.46, 0.15, 0.58, [0.40, 0.22, 0.30]], [0.0, 0.14, 0.62, [0.52, 0.20, 0.28]],
    [0.46, 0.15, 0.58, [0.40, 0.22, 0.30]], [0.78, 0.16, 0.42, [0.38, 0.24, 0.34]], [-0.82, 0.24, 0.0, [0.42, 0.38, 0.50]],
    [0.82, 0.24, 0.0, [0.42, 0.38, 0.50]],
  ];
  for (let i = 0; i < rimRocks.length; i++) {
    const [rx, ry, rz, sc] = rimRocks[i] ?? [0, 0.15, 0, [0.3, 0.2, 0.3]];
    gSphere(root, [rx, ry, rz], sc, i % 2 === 0 ? m.primary : m.stoneLight, hd, 12, 6);
  }
  addWaterDisc(root, { pos: [0, 0.19, 0.24], radius: 0.58, thickness: 0.03, mat: m.water, hd, ripples: 0 });

  // Stepped mid-tier granite waterfall cliff & mossy spillway ledges (-Z)
  gBox(root, [0, 0.34, -0.34], [1.62, 0.48, 0.72], m.primary, hd, 0.045);
  gSphere(root, [-0.52, 0.54, -0.26], [0.68, 0.44, 0.56], m.primary, hd, 12, 6);
  gSphere(root, [0.50, 0.52, -0.28], [0.64, 0.42, 0.54], m.stone, hd, 12, 6);
  gBox(root, [0, 0.56, -0.10], [0.62, 0.10, 0.34], m.stoneLight, hd, 0.025);
  gBox(root, [0, 0.39, 0.08], [0.36, 0.38, 0.055], m.water, hd, 0.015);
  addWaterDisc(root, { pos: [0, 0.62, -0.14], radius: 0.24, thickness: 0.02, mat: m.water, hd, ripples: 0 });

  if (upperSpillway) {
    gSphere(root, [0, 0.86, -0.42], [1.14, 0.64, 0.58], m.primary, hd, 14, 6);
    gSphere(root, [-0.36, 0.92, -0.36], [0.56, 0.46, 0.44], m.stoneLight, hd, 12, 6);
    gSphere(root, [0.38, 0.88, -0.38], [0.54, 0.42, 0.42], m.stone, hd, 12, 6);
    gBox(root, [0, 0.76, -0.16], [0.28, 0.28, 0.05], m.water, hd, 0.012);
    addFoliageCluster(root, { pos: [-0.34, 1.12, -0.36], radius: 0.14, scale: [1.3, 0.55, 1.1], count: 5, mat: m.accent, darkMat: m.foliageDark, hd, seed: 506 });
  }
  addFoliageCluster(root, { pos: [0.52, 0.70, -0.20], radius: 0.15, scale: [1.3, 0.55, 1.1], count: 5, mat: m.accent, darkMat: m.foliageDark, hd, seed: 507 });
  if (detail) {
    addFoliageCluster(root, { pos: [-0.62, 0.70, -0.16], radius: 0.13, scale: [1.2, 0.5, 1.1], count: 5, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 508 });
    for (let i = 0; i < 6; i++) gSphere(root, [-0.32 + i * 0.13, 0.16, 0.44 + (i % 2) * 0.06], [0.09, 0.055, 0.08], m.stoneLight, hd, 8, 5);
  }

  // Rigged rotating animated catch-pool splash rings
  const ripples = createHingeOnFrame(root, 'WaterRipples', localFrame({ x: 0, y: 0.212, z: 0.22 }), { axis: 'y', range: [0, 360] }).group;
  for (const [r, ox, oz] of [[0.14, 0.02, -0.04], [0.28, 0.0, 0.02], [0.42, -0.02, 0.04]] as const) {
    gTorus(ripples, [ox, 0, oz], r, 0.011, m.water, hd, 8, 22, 4, 8).rotation.x = Math.PI / 2;
  }
  mergeStaticParts(ripples, { tone: 0.12, seed: 502 });

  // Detachable woodland fern tuft rooted on left mossy boulder shoulder
  const fern = group(root, 'FernCluster', [-0.66, 0.42, 0.16]);
  gCyl(fern, [0, 0.015, 0], 0.08, 0.10, 0.04, m.soil, hd, 10, 6);
  const frondCount = detail ? 7 : 4;
  for (let i = 0; i < frondCount; i++) {
    addLeafFrond(fern, {
      pos: [0, 0.028, 0], length: 0.34, width: 0.095, arch: 0.11, yaw: (i / frondCount) * Math.PI * 2 + 0.2,
      pitch: -0.45, mat: i % 2 === 0 ? m.accent : m.foliageDark, hd, stemLength: 0.05, stemMat: m.foliageDark,
    });
  }
  mergeStaticParts(fern, { tone: 0.25, seed: 503 });

  finalizeGardenModel(root, ['WaterRipples', 'FernCluster'], tone, 501, upwardBlendShader(m.foliage.color, 0.65, 0.25, 0.35));
  root.animations = [makeGardenClip(root, 'Cascade Flow', 3.8, [{ node: 'WaterRipples', prop: 'rotation', axis: 'y', values: [0, 180, 360] }])];
}
