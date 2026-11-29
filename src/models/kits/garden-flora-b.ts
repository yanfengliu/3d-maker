import type * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { upwardBlendShader } from '../kit-materials';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish } from '../parts';
import { gardenFloraMeta } from '../expansion/meta/garden-flora';
import { addBlossomCluster, addFoliageCluster, addGnarledTrunk, addLeafFrond, addSoilMound } from './garden-botanical';
import {
  addCurvedTube, addPotShell, addSlattedPanel, addTrellisLattice, finalizeGardenModel,
  gardenMaterials, gBox, gCyl, gSphere, gStrut, gTorus, makeGardenClip, type GardenMaterials,
} from './garden-grammar';

function resolveFlora(id: string, p: Finish, rawParams?: ModelParamValues, defaultCw = 'english-cottage', accentMetallic = false) {
  const meta = gardenFloraMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.34);
  const m = gardenMaterials(p, cw, meta?.primary ?? '#8a5a38', meta?.accent ?? '#4d7545', accentMetallic, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

function addFernBasketContents(pivot: T.Group, m: GardenMaterials, hd: boolean, detail: boolean, seed: number): void {
  gTorus(pivot, [0, -0.012, 0], 0.022, 0.007, m.iron, hd, 7, 14, 4, 7).rotation.y = Math.PI / 2;
  const rimY = -0.34, basketR = 0.165;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    gStrut(pivot, [0, -0.02, 0], [Math.cos(a) * basketR, rimY, Math.sin(a) * basketR], 0.006, m.iron, hd, 6, 4);
  }
  addPotShell(pivot, {
    pos: [0, rimY - 0.19, 0], profile: [[0.04, 0], [0.11, 0.05], [0.155, 0.12], [0.175, 0.19]],
    wallThickness: 0.02, floorThickness: 0.024, mat: m.cedar, hd, segsHd: 18, segsStd: 8,
  });
  gTorus(pivot, [0, rimY, 0], basketR + 0.008, 0.009, m.primary, hd, 7, 18, 4, 8).rotation.x = Math.PI / 2;
  addSoilMound(pivot, { pos: [0, rimY - 0.03, 0], radius: basketR - 0.012, height: 0.055, mat: m.soil, hd, seed });

  const fronds = detail ? 8 : 5;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + (seed % 3) * 0.25;
    const upper = i % 2 === 0;
    addLeafFrond(pivot, {
      pos: [Math.cos(a) * 0.045, rimY + 0.015, Math.sin(a) * 0.045],
      length: upper ? 0.30 : 0.34, width: upper ? 0.072 : 0.064, arch: upper ? 0.11 : 0.08,
      yaw: a, pitch: upper ? -0.45 : 0.18, mat: upper ? m.accent : m.foliageDark, hd,
    });
  }
  addFoliageCluster(pivot, { pos: [0, rimY + 0.06, 0], radius: 0.095, scale: [1.1, 0.72, 1.1], count: 4, mat: m.accent, darkMat: m.foliageDark, hd, seed: seed + 9 });
}

/** GF-06: Hanging Fern Shepherd Stand */
export function buildHangingFernShepherdStand(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('hanging-fern-shepherd-stand', p, rawParams, 'botanical-conservatory');
  const scrolls = resolved.baseScrolls !== false;

  gCyl(root, [0, 0.028, 0], 0.27, 0.30, 0.056, m.primary, hd, 22, 9);
  gCyl(root, [0, 0.072, 0], 0.11, 0.15, 0.048, m.iron, hd, 14, 7);
  gCyl(root, [0, 0.90, 0], 0.022, 0.028, 1.66, m.primary, hd, 12, 6);
  gSphere(root, [0, 1.74, 0], [0.068, 0.082, 0.068], m.brass, hd, 10, 5);

  if (scrolls) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const ca = Math.cos(a), sa = Math.sin(a);
      addCurvedTube(root, {
        points: [[ca * 0.25, 0.042, sa * 0.25], [ca * 0.19, 0.16, sa * 0.19], [ca * 0.09, 0.24, sa * 0.09], [ca * 0.02, 0.34, sa * 0.02]],
        radius: 0.012, mat: m.primary, hd, tubularSegsHd: 12, radialSegsHd: 6,
      });
    }
  }
  for (const sx of [-1, 1]) {
    addCurvedTube(root, {
      points: [[0, 1.46, 0], [sx * 0.14, 1.72, 0], [sx * 0.29, 1.87, 0], [sx * 0.41, 1.82, 0], [sx * 0.42, 1.64, 0]],
      radius: 0.014, mat: m.primary, hd, tubularSegsHd: 18, radialSegsHd: 8, tubularSegsStd: 9,
    });
    if (detail) addCurvedTube(root, { points: [[0, 1.24, 0], [sx * 0.11, 1.36, 0], [sx * 0.18, 1.56, 0], [sx * 0.14, 1.69, 0]], radius: 0.009, mat: m.iron, hd, tubularSegsHd: 10, radialSegsHd: 6 });
  }

  for (const [name, xPos, seed] of [['LeftFernBasket', -0.42, 610], ['RightFernBasket', 0.42, 620]] as const) {
    const basket = createHingeOnFrame(root, name, localFrame({ x: xPos, y: 1.64, z: 0 }), { axis: 'z', range: [-11, 11] }).group;
    addFernBasketContents(basket, m, hd, detail, seed);
    mergeStaticParts(basket, { tone: 0.26, seed });
  }

  gStrut(root, [0, 1.06, 0.02], [0, 1.06, 0.065], 0.007, m.iron, hd, 6, 4);
  const tag = group(root, 'WateringTag', [0, 1.06, 0.058]);
  gCyl(tag, [0, -0.055, 0], 0.044, 0.044, 0.012, m.brass, hd, 12, 6).rotation.x = Math.PI / 2;
  gStrut(tag, [0, 0, 0], [0, -0.022, 0], 0.005, m.brass, hd, 6, 4);
  mergeStaticParts(tag, { tone: 0.16, seed: 604 });

  finalizeGardenModel(root, ['LeftFernBasket', 'RightFernBasket', 'WateringTag'], tone, 601);
  root.animations = [
    makeGardenClip(root, 'Hanging Basket Sway', 3.8, [
      { node: 'LeftFernBasket', prop: 'rotation', axis: 'z', values: [0, 8, -8, 0] },
      { node: 'RightFernBasket', prop: 'rotation', axis: 'z', values: [0, -7, 7, 0] },
    ]),
  ];
}

/** GF-07: Potted Mediterranean Olive Tree */
export function buildMediterraneanOliveUrn(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('mediterranean-olive-urn', p, rawParams, 'mediterranean-terracotta');
  const handles = resolved.amphoraHandles !== false;

  // Amphora foot sits cleanly at y = 0.022..0.088 atop the DripDish floor (zero coplanar y = 0 face!)
  gCyl(root, [0, 0.055, 0], 0.22, 0.23, 0.066, m.primary, hd, 20, 9);
  const urn = addPotShell(root, {
    pos: [0, 0.072, 0],
    profile: [[0.20, 0], [0.27, 0.16], [0.34, 0.36], [0.31, 0.54], [0.24, 0.65], [0.27, 0.70], [0.28, 0.73]],
    wallThickness: 0.03, floorThickness: 0.04, mat: m.primary, hd, segsHd: 22, segsStd: 9,
  });
  if (detail) {
    const ribs = hd ? 14 : 7;
    for (let i = 0; i < ribs; i++) {
      const a = (i / ribs) * Math.PI * 2;
      gStrut(root, [Math.cos(a) * 0.26, 0.24, Math.sin(a) * 0.26], [Math.cos(a) * 0.33, 0.46, Math.sin(a) * 0.33], 0.012, m.terracotta, hd, 6, 4);
    }
  }
  if (handles) {
    for (const sx of [-1, 1]) {
      addCurvedTube(root, { points: [[sx * 0.24, 0.71, 0], [sx * 0.36, 0.70, 0], [sx * 0.39, 0.57, 0], [sx * 0.32, 0.45, 0]], radius: 0.022, mat: m.primary, hd, tubularSegsHd: 14, radialSegsHd: 7 });
    }
  }
  addSoilMound(root, { pos: [0, urn.topY - 0.08, 0], radius: urn.innerTopR + 0.008, height: 0.095, mat: m.soil, ...(detail ? { pebbleMat: m.stoneLight } : {}), hd, seed: 701 });

  addGnarledTrunk(root, {
    points: [[0, 0.75, 0], [0.04, 0.96, 0.02], [-0.03, 1.14, -0.02], [0.02, 1.30, 0.01]],
    baseRadius: 0.068, topRadius: 0.042, mat: m.woodDark, hd, rootFlare: true,
  });

  const canopy = createHingeOnFrame(root, 'OliveCanopy', localFrame({ x: 0.02, y: 1.26, z: 0.01 }), { axis: 'z', range: [-6, 6] }).group;
  const boughs: [number, number, number, number][] = [
    [-0.25, 0.30, 0.12, 0.22], [0.26, 0.35, -0.10, 0.21], [0.02, 0.44, 0.21, 0.20], [-0.05, 0.47, -0.17, 0.22],
  ];
  for (let i = 0; i < boughs.length; i++) {
    const [bx, by, bz, br] = boughs[i] ?? [0, 0.3, 0, 0.2];
    addGnarledTrunk(canopy, { points: [[0, -0.02, 0], [bx * 0.55, by * 0.55, bz * 0.55], [bx * 0.85, by * 0.85, bz * 0.85]], baseRadius: 0.03, topRadius: 0.015, mat: m.woodDark, hd, rootFlare: false, segsHd: 10 });
    addFoliageCluster(canopy, { pos: [bx, by, bz], radius: br, scale: [1.24, 0.78, 1.18], count: detail ? 5 : 4, mat: m.accent, darkMat: m.foliageDark, hd, seed: 713 + i * 29 });
    if (detail) gSphere(canopy, [bx * 1.12, by - 0.07, bz * 1.12], [0.028, 0.036, 0.028], m.foliageDark, hd, 8, 4);
  }
  mergeStaticParts(canopy, { tone: 0.26, seed: 702 });

  const dish = group(root, 'DripDish', [0, 0, 0]);
  addPotShell(dish, { pos: [0, 0, 0], profile: [[0.29, 0], [0.33, 0.025], [0.355, 0.075]], wallThickness: 0.022, floorThickness: 0.02, mat: m.terracotta, hd, segsHd: 22, segsStd: 9 });
  mergeStaticParts(dish, { tone: 0.22, seed: 703 });

  finalizeGardenModel(root, ['OliveCanopy', 'DripDish'], tone, 701);
  root.animations = [makeGardenClip(root, 'Olive Breeze', 4.0, [{ node: 'OliveCanopy', prop: 'rotation', axis: 'z', values: [0, 5, -5, 0] }])];
}

/** GF-08: Stone Hydrangea Planter Trough */
export function buildHydrangeaPlanterTrough(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('hydrangea-planter-trough', p, rawParams, 'english-cottage');
  const reliefs = resolved.carvedPanels !== false;

  for (const sx of [-0.44, 0.44]) gBox(root, [sx, 0.055, 0], [0.24, 0.11, 0.60], m.stone, hd, 0.012);
  gBox(root, [0, 0.34, 0], [1.26, 0.48, 0.64], m.primary, hd, 0.014);
  gBox(root, [0, 0.60, 0], [1.36, 0.072, 0.74], m.stoneLight, hd, 0.014);
  gBox(root, [0, 0.12, 0], [1.30, 0.048, 0.68], m.stone, hd, 0.01);

  if (reliefs) {
    for (const sz of [-1, 1]) {
      for (const px of [-0.30, 0.30]) {
        gBox(root, [px, 0.35, sz * 0.328], [0.46, 0.28, 0.018], m.stoneLight, hd, 0.005);
        if (detail) gBox(root, [px, 0.35, sz * 0.338], [0.36, 0.18, 0.012], m.stone, hd, 0.004);
      }
    }
    for (const sx of [-1, 1]) gBox(root, [sx * 0.638, 0.35, 0], [0.018, 0.28, 0.42], m.stoneLight, hd, 0.005);
  }
  addSoilMound(root, { pos: [0, 0.56, 0], shape: 'rect', width: 1.18, depth: 0.56, height: 0.095, mat: m.soil, hd, seed: 801 });

  const blooms = createHingeOnFrame(root, 'HydrangeaBlooms', localFrame({ x: 0, y: 0.63, z: 0 }), { axis: 'x', range: [-7, 7] }).group;
  const heads: [number, number, number, number][] = [
    [-0.44, 0.24, 0.06, 0.125], [-0.22, 0.32, -0.08, 0.135], [0.0, 0.34, 0.08, 0.14],
    [0.24, 0.31, -0.07, 0.13], [0.45, 0.24, 0.05, 0.12], [-0.14, 0.26, 0.14, 0.115], [0.18, 0.25, 0.14, 0.115],
  ];
  for (let i = 0; i < heads.length; i++) {
    const [hx, hy, hz, hr] = heads[i] ?? [0, 0.25, 0, 0.12];
    gStrut(blooms, [hx * 0.85, -0.02, hz * 0.8], [hx, hy - 0.04, hz], 0.011, m.woodDark, hd, 8, 4);
    addBlossomCluster(blooms, { pos: [hx, hy, hz], radius: hr, count: detail ? 7 : 5, blossomMat: i % 3 === 0 ? m.blossom : m.accent, centerMat: m.accent, style: 'cluster', hd, seed: 810 + i * 7 });
  }
  const leafCount = detail ? 10 : 6;
  for (let i = 0; i < leafCount; i++) {
    const a = (i / leafCount) * Math.PI * 2;
    addLeafFrond(blooms, { pos: [Math.cos(a) * 0.44, 0.04, Math.sin(a) * 0.18], length: 0.24, width: 0.13, arch: 0.07, yaw: a, pitch: -0.25, mat: i % 2 === 0 ? m.foliage : m.foliageDark, hd });
  }
  mergeStaticParts(blooms, { tone: 0.26, seed: 802 });

  const plaques = group(root, 'BronzePlaques', [0, 0.35, 0]);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    gBox(plaques, [sx * 0.56, 0, sz * 0.332], [0.095, 0.13, 0.016], m.brass, hd, 0.004);
    if (detail) gSphere(plaques, [sx * 0.56, 0, sz * 0.344], [0.042, 0.042, 0.018], m.copper, hd, 10, 5);
  }
  mergeStaticParts(plaques, { tone: 0.16, seed: 803 });

  finalizeGardenModel(root, ['HydrangeaBlooms', 'BronzePlaques'], tone, 801, upwardBlendShader('#536b43', 0.65, 0.25, 0.32));
  root.animations = [makeGardenClip(root, 'Hydrangea Sway', 3.6, [{ node: 'HydrangeaBlooms', prop: 'rotation', axis: 'x', values: [0, 6, -6, 0] }])];
}

/** GF-09: Sunflower Box & Trellis */
export function buildSunflowerLatticePlanter(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('sunflower-lattice-planter', p, rawParams, 'english-cottage');
  const crownArch = resolved.crownArch !== false;

  for (const [fx, fz] of [[-0.50, -0.24], [0.50, -0.24], [-0.50, 0.24], [0.50, 0.24]] as const) {
    gBox(root, [fx, 0.035, fz], [0.085, 0.07, 0.085], m.woodDark, hd, 0.006);
  }
  box(root, [0, 0.09, 0], [1.08, 0.055, 0.54], m.woodDark);
  for (const sz of [-1, 1]) addSlattedPanel(root, { pos: [0, 0.30, sz * 0.27], width: 1.10, height: 0.42, thickness: 0.04, slatCount: 4, slatMat: m.primary, frameMat: m.woodDark, hd });
  for (const sx of [-1, 1]) addSlattedPanel(root, { pos: [sx * 0.54, 0.30, 0], width: 0.52, height: 0.42, thickness: 0.04, slatCount: 4, slatMat: m.primary, frameMat: m.woodDark, hd, rotY: Math.PI / 2 });
  // Open 4-rail perimeter cedar rim exposing dark planting soil cleanly inside the planter box
  for (const sz of [-0.27, 0.27]) gBox(root, [0, 0.53, sz], [1.16, 0.044, 0.07], m.primary, hd, 0.008);
  for (const sx of [-0.545, 0.545]) gBox(root, [sx, 0.53, 0], [0.07, 0.044, 0.47], m.primary, hd, 0.008);
  addSoilMound(root, { pos: [0, 0.44, 0], shape: 'rect', width: 1.02, depth: 0.47, height: 0.092, mat: m.soil, hd, seed: 901 });

  for (const sx of [-0.54, 0.54]) gBox(root, [sx, 1.18, -0.26], [0.058, 1.38, 0.058], m.woodDark, hd, 0.006);
  addTrellisLattice(root, { pos: [0, 1.20, -0.26], width: 1.08, height: 1.32, thickness: 0.04, cellsX: detail ? 4 : 3, pattern: 'diamond', frameMat: m.primary, lathMat: m.cedar, hd });
  if (crownArch) {
    gBox(root, [0, 1.90, -0.26], [1.18, 0.055, 0.11], m.woodDark, hd, 0.008);
    gBox(root, [0, 1.935, -0.26], [1.02, 0.036, 0.082], m.primary, hd, 0.006);
  }

  const stalks = createHingeOnFrame(root, 'SunflowerStalks', localFrame({ x: 0, y: 0.50, z: 0.04 }), { axis: 'x', range: [-6, 8] }).group;
  const specs: [number, number, number, number][] = [
    [-0.36, 0.88, 0.02, 0.125], [-0.16, 1.16, -0.02, 0.14], [0.05, 1.28, 0.04, 0.145], [0.26, 1.04, -0.02, 0.135], [0.40, 0.78, 0.05, 0.12],
  ];
  for (let i = 0; i < specs.length; i++) {
    const [sx, sh, sz, sr] = specs[i] ?? [0, 1.0, 0, 0.13];
    gCyl(stalks, [sx, sh * 0.5 - 0.02, sz], 0.015, 0.022, sh + 0.04, m.foliage, hd, 8, 5);
    for (let lf = 0; lf < (detail ? 3 : 2); lf++) {
      addLeafFrond(stalks, { pos: [sx, sh * (0.28 + lf * 0.24), sz], length: 0.21, width: 0.11, arch: 0.06, yaw: (lf % 2 === 0 ? 1 : -1) * 1.1 + i * 0.2, pitch: -0.2, mat: m.foliageDark, hd });
    }
    addBlossomCluster(stalks, { pos: [sx, sh, sz + 0.025], radius: sr, count: detail ? 7 : 5, blossomMat: m.accent, centerMat: m.woodDark, style: 'rosette', hd, seed: 910 + i }).rotation.x = Math.PI / 2 - 0.18;
  }
  mergeStaticParts(stalks, { tone: 0.24, seed: 902 });

  const seedBox = group(root, 'SeedBox', [0.60, 0.32, 0.02]);
  gBox(seedBox, [0, 0, 0], [0.11, 0.18, 0.24], m.cedar, hd, 0.006);
  gBox(seedBox, [0.005, 0.098, 0], [0.125, 0.024, 0.26], m.woodDark, hd, 0.004);
  if (detail) box(seedBox, [0.06, 0.05, 0], [0.014, 0.042, 0.036], m.brass);
  mergeStaticParts(seedBox, { tone: 0.2, seed: 903 });

  finalizeGardenModel(root, ['SunflowerStalks', 'SeedBox'], tone, 901);
  root.animations = [makeGardenClip(root, 'Sunflower Nod', 3.8, [{ node: 'SunflowerStalks', prop: 'rotation', axis: 'x', values: [0, 6, -4, 0] }])];
}

/** GF-10: Versailles Citrus Tree Tub */
export function buildCitrusOrangeryTub(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('citrus-orangery-tub', p, rawParams, 'botanical-conservatory');
  const finials = resolved.ballFinials !== false;

  for (const [cx, cz] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]] as const) {
    gBox(root, [cx, 0.41, cz], [0.095, 0.82, 0.095], m.primary, hd, 0.008);
    if (finials) {
      gCyl(root, [cx, 0.835, cz], 0.028, 0.042, 0.038, m.woodDark, hd, 10, 5);
      gSphere(root, [cx, 0.895, cz], [0.088, 0.092, 0.088], m.primary, hd, 10, 5);
    }
  }
  // Raised bottom floor (y = 0.11..0.165) cleanly above lower rail underside (y = 0.092) -> zero Z-fighting!
  box(root, [0, 0.138, 0], [0.74, 0.054, 0.72], m.woodDark);
  box(root, [0, 0.43, 0.31], [0.68, 0.56, 0.036], m.woodDark);
  addSlattedPanel(root, { pos: [0, 0.44, -0.38], width: 0.72, height: 0.58, thickness: 0.044, slatCount: 5, orientation: 'vertical', slatMat: m.primary, frameMat: m.woodDark, hd });
  for (const sx of [-1, 1]) addSlattedPanel(root, { pos: [sx * 0.38, 0.44, 0], width: 0.72, height: 0.58, thickness: 0.044, slatCount: 5, orientation: 'vertical', slatMat: m.primary, frameMat: m.woodDark, hd, rotY: Math.PI / 2 });
  gBox(root, [0, 0.75, 0.38], [0.74, 0.056, 0.064], m.primary, hd, 0.006);
  gBox(root, [0, 0.12, 0.38], [0.74, 0.056, 0.064], m.primary, hd, 0.006);
  addSoilMound(root, { pos: [0, 0.65, -0.02], shape: 'rect', width: 0.68, depth: 0.62, height: 0.10, mat: m.soil, hd, seed: 1001 });

  const panel = createHingeOnFrame(root, 'RootCheckPanel', localFrame({ x: 0, y: 0.15, z: 0.39 }), { axis: 'x', range: [0, 52] }).group;
  addSlattedPanel(panel, { pos: [0, 0.285, 0], width: 0.66, height: 0.55, thickness: 0.036, slatCount: 5, orientation: 'vertical', slatMat: m.primary, frameMat: m.woodDark, hd });
  gTorus(panel, [0, 0.44, 0.03], 0.026, 0.007, m.brass, hd, 7, 14, 4, 7).rotation.x = 0.2;
  mergeStaticParts(panel, { tone: 0.22, seed: 1002 });

  const crown = createHingeOnFrame(root, 'CitrusCrown', localFrame({ x: 0, y: 0.73, z: -0.02 }), { axis: 'z', range: [-6, 6] }).group;
  addGnarledTrunk(crown, { points: [[0, -0.02, 0], [0.02, 0.28, 0.01], [-0.01, 0.62, -0.01]], baseRadius: 0.055, topRadius: 0.036, mat: m.woodDark, hd, rootFlare: true });
  const pads: [number, number, number, number][] = [[0, 0.88, 0, 0.27], [-0.24, 0.71, 0.14, 0.22], [0.24, 0.73, -0.11, 0.22], [0.02, 0.75, -0.22, 0.20]];
  for (let i = 0; i < pads.length; i++) {
    const [px, py, pz, pr] = pads[i] ?? [0, 0.8, 0, 0.22];
    gStrut(crown, [0, 0.48, 0], [px * 0.85, py - 0.02, pz * 0.85], 0.024, m.woodDark, hd, 8, 5);
    addFoliageCluster(crown, { pos: [px, py, pz], radius: pr, count: detail ? 5 : 4, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 1010 + i * 9 });
  }
  const lemons: [number, number, number][] = [[-0.31, 0.67, 0.20], [0.30, 0.74, 0.14], [0.05, 0.88, 0.28], [-0.14, 0.94, -0.22], [0.24, 0.68, -0.22], [-0.28, 0.82, -0.08]];
  for (let i = 0; i < (detail ? lemons.length : 4); i++) {
    const [lx, ly, lz] = lemons[i] ?? [0, 0.8, 0.25];
    gSphere(crown, [lx, ly, lz], [0.062, 0.086, 0.062], m.accent, hd, 10, 5);
  }
  mergeStaticParts(crown, { tone: 0.24, seed: 1003 });

  const plates = group(root, 'CornerPlates', [0, 0, 0]);
  for (const [cx, cz] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]] as const) {
    for (const py of [0.14, 0.74]) box(plates, [cx + Math.sign(cx) * 0.01, py, cz + Math.sign(cz) * 0.01], [0.095, 0.062, 0.095], m.brass);
  }
  mergeStaticParts(plates, { tone: 0.16, seed: 1004 });

  finalizeGardenModel(root, ['RootCheckPanel', 'CitrusCrown', 'CornerPlates'], tone, 1001);
  root.animations = [
    makeGardenClip(root, 'Orangery Check & Sway', 4.2, [
      { node: 'RootCheckPanel', prop: 'rotation', axis: 'x', values: [0, 38, 38, 0] },
      { node: 'CitrusCrown', prop: 'rotation', axis: 'z', values: [0, 5, -5, 0] },
    ]),
  ];
}
