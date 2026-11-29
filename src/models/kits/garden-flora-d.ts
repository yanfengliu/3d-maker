import type * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { grainShader } from '../kit-materials';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish } from '../parts';
import { gardenFloraMeta } from '../expansion/meta/garden-flora';
import { addBlossomCluster, addGrassTuft, addLeafFrond, addSoilMound } from './garden-botanical';
import {
  addCurvedTube, addPotShell, addSlattedPanel, finalizeGardenModel, gardenMaterials,
  gBox, gCone, gCyl, gSphere, gStrut, makeGardenClip,
} from './garden-grammar';

function resolveFlora(id: string, p: Finish, rawParams?: ModelParamValues, defaultCw = 'english-cottage', accentMetallic = false) {
  const meta = gardenFloraMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.34);
  const m = gardenMaterials(p, cw, meta?.primary ?? '#8a5a38', meta?.accent ?? '#4d7545', accentMetallic, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** GF-16: Terracotta Strawberry Jar (real-prop) */
export function buildStrawberryClayTower(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('strawberry-clay-tower', p, rawParams, 'mediterranean-terracotta');
  const lips = resolved.pocketLips !== false;

  gCyl(root, [0, 0.028, 0], 0.195, 0.21, 0.056, m.stone, hd, 22, 9);
  gCyl(root, [0, 0.068, 0], 0.058, 0.068, 0.044, m.stoneLight, hd, 14, 7);

  const plinth = createHingeOnFrame(root, 'JarPlinth', localFrame({ x: 0, y: 0.058, z: 0 }), { axis: 'y', range: [0, 360] }).group;
  const jar = addPotShell(plinth, {
    pos: [0, 0, 0],
    profile: [[0.135, 0], [0.18, 0.12], [0.20, 0.26], [0.185, 0.39], [0.145, 0.48], [0.16, 0.515], [0.158, 0.53]],
    wallThickness: 0.024, floorThickness: 0.03, mat: m.primary, hd, segsHd: 26, segsStd: 10,
  });
  addSoilMound(plinth, { pos: [0, 0.45, 0], radius: jar.innerTopR + 0.005, height: 0.072, mat: m.soil, hd, seed: 1601 });

  const rings: [number, number, number][] = [[0.18, 0.19, 0], [0.34, 0.185, Math.PI / 3]];
  for (let rIdx = 0; rIdx < rings.length; rIdx++) {
    const [py, pr, phase] = rings[rIdx] ?? [0.2, 0.19, 0];
    for (let i = 0; i < 3; i++) {
      const a = phase + (i / 3) * Math.PI * 2;
      const pg = group(plinth, '', [Math.cos(a) * pr, py, Math.sin(a) * pr]);
      pg.rotation.y = -a + Math.PI / 2;
      if (lips) gSphere(pg, [0, -0.015, 0.02], [0.092, 0.056, 0.076], m.primary, hd, 12, 5);
      gSphere(pg, [0, 0.005, 0.015], [0.068, 0.044, 0.054], m.soil, hd, 10, 5);
      for (const side of [-1, 0, 1]) {
        addLeafFrond(pg, { pos: [side * 0.018, 0.02, 0.025], length: 0.095, width: 0.044, arch: 0.028, yaw: side * 0.55, pitch: 0.25, mat: side === 0 ? m.foliage : m.foliageDark, hd });
      }
      gSphere(pg, [0.016, -0.024, 0.054], [0.032, 0.042, 0.032], m.accent, hd, 10, 5);
      if (detail) {
        gSphere(pg, [-0.022, -0.018, 0.052], [0.028, 0.036, 0.028], m.accent, hd, 10, 5);
        gSphere(pg, [0.0, 0.032, 0.052], [0.022, 0.022, 0.014], m.fabric, hd, 8, 5);
      }
    }
  }
  for (let i = 0; i < (detail ? 6 : 4); i++) {
    const a = (i / (detail ? 6 : 4)) * Math.PI * 2;
    addLeafFrond(plinth, { pos: [Math.cos(a) * 0.05, 0.52, Math.sin(a) * 0.05], length: 0.12, width: 0.052, arch: 0.04, yaw: a, pitch: -0.25, mat: m.foliage, hd });
    gSphere(plinth, [Math.cos(a) * 0.13, 0.51, Math.sin(a) * 0.13], [0.032, 0.04, 0.032], m.accent, hd, 10, 5);
  }

  const lid = group(plinth, 'ClayCrownLid', [0, 0.525, 0]);
  addPotShell(lid, { pos: [0, 0, 0], profile: [[0.145, 0], [0.155, 0.025], [0.11, 0.075], [0.042, 0.105]], wallThickness: 0.02, floorThickness: 0.02, mat: m.terracotta, hd, segsHd: 22, segsStd: 9 });
  gSphere(lid, [0, 0.125, 0], [0.058, 0.052, 0.058], m.primary, hd, 12, 6);
  mergeStaticParts(lid, { tone: 0.2, seed: 1603 });
  mergeStaticParts(plinth, { preserveNames: new Set(['ClayCrownLid']), tone: 0.24, seed: 1602 });

  finalizeGardenModel(root, ['JarPlinth', 'ClayCrownLid'], tone, 1601);
  root.animations = [makeGardenClip(root, 'Strawberry Jar Turn', 5.0, [{ node: 'JarPlinth', prop: 'rotation', axis: 'y', values: [0, 120, 240, 360] }])];
}

/** GF-17: Slatted Bamboo Privacy Planter */
export function buildBambooPrivacyPlanter(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('bamboo-privacy-planter', p, rawParams, 'zen-stone');
  const slateCorners = resolved.slateCorners !== false;

  gBox(root, [0, 0.04, 0], [1.36, 0.08, 0.48], m.stone, hd, 0.008);
  box(root, [0, 0.11, 0], [1.34, 0.05, 0.48], m.woodDark);
  for (const sz of [-1, 1]) addSlattedPanel(root, { pos: [0, 0.32, sz * 0.255], width: 1.38, height: 0.46, thickness: 0.044, slatCount: 5, slatMat: m.primary, frameMat: m.woodDark, hd });
  for (const sx of [-1, 1]) addSlattedPanel(root, { pos: [sx * 0.69, 0.32, 0], width: 0.50, height: 0.46, thickness: 0.044, slatCount: 5, slatMat: m.primary, frameMat: m.woodDark, hd, rotY: Math.PI / 2 });
  if (slateCorners) {
    for (const [cx, cz] of [[-0.69, -0.255], [0.69, -0.255], [-0.69, 0.255], [0.69, 0.255]] as const) {
      gBox(root, [cx, 0.32, cz], [0.088, 0.52, 0.088], m.stone, hd, 0.008);
    }
  }
  // Open 4-rail dark slate top coping exposing soil & river pebbles around bamboo culms
  for (const sz of [-0.245, 0.245]) gBox(root, [0, 0.57, sz], [1.44, 0.046, 0.07], m.stone, hd, 0.008);
  for (const sx of [-0.685, 0.685]) gBox(root, [sx, 0.57, 0], [0.07, 0.046, 0.42], m.stone, hd, 0.008);
  addSoilMound(root, { pos: [0, 0.46, 0], shape: 'rect', width: 1.30, depth: 0.42, height: 0.105, mat: m.soil, ...(detail ? { pebbleMat: m.stoneLight } : {}), hd, seed: 1701 });

  const strip = group(root, 'BrassStrip', [0, 0.505, 0.292]);
  gBox(strip, [0, 0, 0], [1.18, 0.028, 0.016], m.brass, hd, 0.003);
  if (detail) for (const sx of [-0.52, 0, 0.52]) gSphere(strip, [sx, 0, 0.01], [0.014, 0.014, 0.012], m.copper, hd, 8, 4);
  mergeStaticParts(strip, { tone: 0.16, seed: 1703 });

  const bamboo = createHingeOnFrame(root, 'BambooCulms', localFrame({ x: 0, y: 0.54, z: 0 }), { axis: 'z', range: [-6, 6] }).group;
  const culms: [number, number, number, number][] = [
    [-0.50, 1.38, -0.06, 0.029], [-0.34, 1.52, 0.06, 0.031], [-0.17, 1.30, -0.04, 0.027],
    [0.0, 1.54, 0.05, 0.031], [0.18, 1.40, -0.06, 0.029], [0.35, 1.50, 0.05, 0.03], [0.51, 1.26, -0.03, 0.027],
  ];
  for (let i = 0; i < culms.length; i++) {
    const [bx, bh, bz, br] = culms[i] ?? [0, 1.4, 0, 0.028];
    gCyl(bamboo, [bx, bh * 0.5 - 0.02, bz], br * 0.72, br, bh + 0.04, m.accent, hd, 12, 6).rotation.z = ((i % 3) - 1) * 0.035;
    if (detail) {
      for (let ny = 0.30; ny < bh - 0.15; ny += 0.34) {
        gCyl(bamboo, [bx, ny, bz], br * 1.12, br * 1.12, 0.014, m.foliageDark, hd, 10, 5);
      }
    }
    const frondRows = detail ? 3 : 2;
    for (let r = 0; r < frondRows; r++) {
      const fy = bh * (0.56 + r * 0.19);
      const yawBase = i * 1.15 + r * 2.1;
      for (let k = 0; k < 2; k++) {
        addLeafFrond(bamboo, { pos: [bx, fy, bz], length: 0.24, width: 0.048, arch: 0.055, yaw: yawBase + k * Math.PI, pitch: -0.18, mat: (i + k) % 2 === 0 ? m.foliage : m.foliageDark, hd });
      }
    }
  }
  mergeStaticParts(bamboo, { tone: 0.24, seed: 1702, colorFn: grainShader('#394f2b', 0.26, 0.14, 'y', 0.35) });

  finalizeGardenModel(root, ['BambooCulms', 'BrassStrip'], tone, 1701);
  root.animations = [makeGardenClip(root, 'Bamboo Wind Rustle', 3.6, [{ node: 'BambooCulms', prop: 'rotation', axis: 'z', values: [0, 5, -5, 0] }])];
}

function addRibbedPumpkin(
  parent: T.Object3D, pos: [number, number, number], radius: number, height: number,
  mat: T.Material, stemMat: T.Material, hd: boolean, detail: boolean,
): void {
  const g = group(parent, '', pos);
  const lobes = detail ? 6 : 5;
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * Math.PI * 2;
    gSphere(g, [Math.cos(a) * radius * 0.32, height * 0.48, Math.sin(a) * radius * 0.32], [radius * 1.25, height, radius * 1.15], mat, hd, 10, 5);
  }
  addCurvedTube(g, {
    points: [[0, height * 0.88, 0], [0.015, height * 1.08, 0.01], [0.045, height * 1.16, 0.025]],
    radius: Math.max(0.016, radius * 0.11), mat: stemMat, hd, tubularSegsHd: 8, radialSegsHd: 6, tubularSegsStd: 4,
  });
}

/** GF-18: Harvest Pumpkin Vine Mound (terrain) */
export function buildPumpkinPatchMound(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('pumpkin-patch-mound', p, rawParams, 'english-cottage');
  const border = resolved.mulchBorder !== false;

  // Grounded dark soil pad (y = 0..0.064) carrying mulched earth mound cleanly starting at y = 0.03 (zero y=0 Z-fighting!)
  gCyl(root, [0, 0.032, 0], 0.88, 0.90, 0.064, m.soil, hd, 22, 9);
  addSoilMound(root, { pos: [0, 0.03, 0], radius: 0.85, height: 0.255, mat: m.primary, ...(detail ? { pebbleMat: m.stone } : {}), hd, seed: 1801 });

  if (border) {
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2, a1 = ((i + 1) / 8) * Math.PI * 2;
      gStrut(root, [Math.cos(a0) * 0.87, 0.05, Math.sin(a0) * 0.87], [Math.cos(a1) * 0.87, 0.05, Math.sin(a1) * 0.87], 0.05, m.cedar, hd, 9, 5);
    }
  }

  addRibbedPumpkin(root, [-0.14, 0.19, 0.10], 0.23, 0.30, m.accent, m.woodDark, hd, detail);
  addRibbedPumpkin(root, [0.30, 0.16, -0.16], 0.19, 0.25, m.terracotta, m.woodDark, hd, detail);
  addRibbedPumpkin(root, [-0.36, 0.13, -0.26], 0.15, 0.21, m.accent, m.woodDark, hd, detail);
  addRibbedPumpkin(root, [0.06, 0.14, 0.40], 0.14, 0.19, m.terracotta, m.woodDark, hd, detail);

  addCurvedTube(root, { points: [[-0.45, 0.14, -0.25], [-0.15, 0.27, -0.05], [0.22, 0.24, -0.14], [0.46, 0.14, 0.06]], radius: 0.018, mat: m.foliageDark, hd, tubularSegsHd: 14, radialSegsHd: 6 });
  addCurvedTube(root, { points: [[-0.22, 0.24, 0.12], [-0.04, 0.22, 0.34], [0.24, 0.14, 0.48]], radius: 0.016, mat: m.foliageDark, hd, tubularSegsHd: 12, radialSegsHd: 6 });

  const leaves = createHingeOnFrame(root, 'SquashLeaves', localFrame({ x: -0.05, y: 0.24, z: -0.04 }), { axis: 'z', range: [-7, 7] }).group;
  const stems: [number, number, number, number, number][] = [
    [-0.18, 0.44, -0.14, 0.32, 0.6], [0.14, 0.48, -0.12, 0.34, 2.2], [-0.24, 0.38, 0.18, 0.28, -0.9], [0.24, 0.40, 0.14, 0.30, -2.4], [0.0, 0.52, 0.0, 0.32, 1.3],
  ];
  for (let i = 0; i < stems.length; i++) {
    const [sx, sh, sz, lw, yaw] = stems[i] ?? [0, 0.42, 0, 0.3, 0];
    gStrut(leaves, [sx * 0.45, -0.02, sz * 0.45], [sx, sh, sz], 0.015, m.foliageDark, hd, 6, 4);
    addLeafFrond(leaves, { pos: [sx, sh, sz], length: lw, width: lw * 0.78, arch: 0.09, yaw, pitch: -0.15, mat: i % 2 === 0 ? m.foliage : m.foliageDark, hd });
  }
  if (detail) addBlossomCluster(leaves, { pos: [0.06, 0.32, 0.12], radius: 0.055, count: 5, blossomMat: m.blossom, centerMat: m.brass, style: 'rosette', hd, seed: 1812 });
  mergeStaticParts(leaves, { tone: 0.26, seed: 1802 });

  // Detachable rustic slatted wooden harvest crate grounded cleanly outside the cedar edging logs
  const crate = group(root, 'HarvestCrate', [0.80, 0, 0.66]);
  crate.rotation.y = -0.45;
  box(crate, [0, 0.02, 0], [0.42, 0.036, 0.30], m.woodDark);
  for (const sz of [-0.14, 0.14]) addSlattedPanel(crate, { pos: [0, 0.155, sz], width: 0.44, height: 0.26, thickness: 0.024, slatCount: 3, slatMat: m.cedar, frameMat: m.woodDark, hd });
  for (const sx of [-0.21, 0.21]) addSlattedPanel(crate, { pos: [sx, 0.155, 0], width: 0.28, height: 0.26, thickness: 0.024, slatCount: 3, slatMat: m.cedar, frameMat: m.woodDark, hd, rotY: Math.PI / 2 });
  gSphere(crate, [-0.08, 0.11, 0], [0.16, 0.14, 0.16], m.accent, hd, 9, 5);
  gSphere(crate, [0.09, 0.10, 0.02], [0.14, 0.12, 0.14], m.terracotta, hd, 9, 5);
  mergeStaticParts(crate, { tone: 0.22, seed: 1803 });

  finalizeGardenModel(root, ['SquashLeaves', 'HarvestCrate'], tone, 1801);
  root.animations = [makeGardenClip(root, 'Autumn Patch Breeze', 3.8, [{ node: 'SquashLeaves', prop: 'rotation', axis: 'z', values: [0, 6, -6, 0] }])];
}

/** GF-19: Corten Ornamental Grass Box */
export function buildOrnamentalGrassPlanter(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('ornamental-grass-planter', p, rawParams, 'mediterranean-terracotta');
  const timberSleeve = resolved.timberSleeve !== false;

  gBox(root, [0, 0.028, 0], [1.22, 0.056, 0.48], m.iron, hd, 0.006);
  // Open-top hollow corten steel trough (bottom floor + 4 outer walls + 4-rail open folded lip)
  box(root, [0, 0.08, 0], [1.30, 0.05, 0.54], m.primary);
  for (const sz of [-0.26, 0.26]) {
    gBox(root, [0, 0.29, sz], [1.32, 0.44, 0.04], m.primary, hd, 0.008);
    gBox(root, [0, 0.515, sz * 1.04], [1.36, 0.044, 0.06], m.primary, hd, 0.008);
  }
  for (const sx of [-0.64, 0.64]) {
    gBox(root, [sx, 0.29, 0], [0.04, 0.44, 0.48], m.primary, hd, 0.008);
    gBox(root, [sx * 1.015, 0.515, 0], [0.06, 0.044, 0.48], m.primary, hd, 0.008);
  }

  if (timberSleeve) {
    for (const sz of [-1, 1]) {
      for (const ry of [0.16, 0.28, 0.40]) gBox(root, [0, ry, sz * 0.288], [1.14, 0.068, 0.018], m.cedar, hd, 0.004);
    }
    if (detail) for (const sx of [-1, 1]) gBox(root, [sx * 0.668, 0.28, 0], [0.018, 0.32, 0.40], m.cedar, hd, 0.004);
  }
  addSoilMound(root, { pos: [0, 0.435, 0], shape: 'rect', width: 1.22, depth: 0.46, height: 0.09, mat: m.soil, hd, seed: 1901 });

  const stones = group(root, 'RiverStoneBorder', [0, 0.525, 0]);
  const stoneCount = detail ? 14 : 9;
  for (let i = 0; i < stoneCount; i++) {
    const a = (i / stoneCount) * Math.PI * 2;
    gSphere(stones, [Math.cos(a) * 0.54, 0.018, Math.sin(a) * 0.19], [0.095, 0.048, 0.078], i % 2 === 0 ? m.stoneLight : m.stone, hd, 8, 4);
  }
  mergeStaticParts(stones, { tone: 0.24, seed: 1903 });

  const plumes = createHingeOnFrame(root, 'GrassPlumes', localFrame({ x: 0, y: 0.51, z: 0 }), { axis: 'z', range: [-9, 9] }).group;
  for (let c = 0; c < 3; c++) {
    const cx = -0.38 + c * 0.38;
    addGrassTuft(plumes, { pos: [cx, 0.0, 0], radius: 0.18, height: 0.58, bladeCount: detail ? 10 : 6, spread: 0.72, mat: m.foliage, tipMat: m.foliageDark, hd, seed: 1910 + c * 17 });
    const stemOffsets: [number, number, number][] = [[-0.08, 0.80, 0.06], [0.02, 0.86, -0.05], [0.09, 0.74, 0.04]];
    for (let s = 0; s < (detail ? 3 : 2); s++) {
      const [ox, sh, oz] = stemOffsets[s] ?? [0, 0.78, 0];
      const leanX = ox * 2.2, leanZ = oz * 2.2;
      addCurvedTube(plumes, { points: [[cx + ox * 0.3, -0.01, oz * 0.3], [cx + ox, sh * 0.58, oz], [cx + leanX, sh, leanZ]], radius: 0.008, mat: m.foliage, hd, tubularSegsHd: 8, radialSegsHd: 6, tubularSegsStd: 4 });
      const head = group(plumes, '', [cx + leanX, sh - 0.01, leanZ]);
      head.rotation.set(leanZ * 1.4, 0, -leanX * 1.4);
      const pMat = s % 2 === 0 ? m.accent : m.fabric;
      gSphere(head, [0, 0.03, 0], [0.064, 0.11, 0.064], pMat, hd, 9, 4);
      gCone(head, [0, 0.11, 0], 0.028, 0.12, pMat, hd, 9, 4);
    }
  }
  mergeStaticParts(plumes, { tone: 0.26, seed: 1902 });

  finalizeGardenModel(root, ['GrassPlumes', 'RiverStoneBorder'], tone, 1901);
  root.animations = [makeGardenClip(root, 'Fountain Grass Wave', 3.4, [{ node: 'GrassPlumes', prop: 'rotation', axis: 'z', values: [0, 8, -8, 0] }])];
}

function addCuppedTulip(
  parent: T.Object3D, pos: [number, number, number], height: number,
  petalMat: T.Material, stemMat: T.Material, hd: boolean, detail: boolean,
): void {
  const [tx, ty, tz] = pos;
  gCyl(parent, [tx, ty + height * 0.5 - 0.02, tz], 0.009, 0.012, height + 0.04, stemMat, hd, 8, 5);
  const cupY = ty + height;
  gSphere(parent, [tx, cupY, tz], [0.056, 0.072, 0.056], petalMat, hd, 10, 5);
  const petals = detail ? 4 : 3;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    gSphere(parent, [tx + Math.cos(a) * 0.018, cupY + 0.012, tz + Math.sin(a) * 0.018], [0.042, 0.068, 0.036], petalMat, hd, 8, 5).rotation.y = -a;
  }
}

/** GF-20: Iron-Stand Tulip Window Box */
export function buildTulipWindowboxStand(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('tulip-windowbox-stand', p, rawParams, 'botanical-conservatory');
  const scrolls = resolved.ironScrolls !== false;

  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    gStrut(root, [sx * 0.54, 0.012, sz * 0.27], [sx * 0.48, 0.74, sz * 0.17], 0.017, m.primary, hd, 10, 5);
    gCyl(root, [sx * 0.54, 0.012, sz * 0.27], 0.028, 0.03, 0.024, m.iron, hd, 12, 6);
    if (scrolls) addCurvedTube(root, { points: [[sx * 0.50, 0.46, sz * 0.21], [sx * 0.42, 0.52, sz * 0.19], [sx * 0.34, 0.62, sz * 0.17]], radius: 0.01, mat: m.primary, hd });
  }
  gBox(root, [0, 0.22, 0], [1.02, 0.026, 0.46], m.primary, hd, 0.005);
  for (const sz of [-0.18, 0.18]) {
    gBox(root, [0, 0.62, sz], [1.02, 0.024, 0.024], m.primary, hd, 0.004);
    gBox(root, [0, 0.76, sz], [1.04, 0.024, 0.024], m.primary, hd, 0.004);
  }
  for (const sx of [-0.50, 0.50]) {
    gBox(root, [sx, 0.62, 0], [0.024, 0.024, 0.36], m.primary, hd, 0.004);
    gBox(root, [sx, 0.76, 0], [0.024, 0.024, 0.36], m.primary, hd, 0.004);
  }

  gBox(root, [0, 0.74, 0], [1.00, 0.24, 0.34], m.cedar, hd, 0.01);
  // Open 4-rail scalloped window-box rim exposing dark soil around tulip stems & watering bulb
  for (const sz of [-0.17, 0.17]) gBox(root, [0, 0.87, sz], [1.06, 0.036, 0.05], m.woodDark, hd, 0.007);
  for (const sx of [-0.505, 0.505]) gBox(root, [sx, 0.87, 0], [0.05, 0.036, 0.29], m.woodDark, hd, 0.007);
  if (detail) {
    for (let i = -3; i <= 3; i++) {
      gSphere(root, [i * 0.135, 0.625, 0.172], [0.088, 0.048, 0.024], m.woodDark, hd, 8, 5);
      gSphere(root, [i * 0.135, 0.625, -0.172], [0.088, 0.048, 0.024], m.woodDark, hd, 8, 5);
    }
  }
  addSoilMound(root, { pos: [0, 0.815, 0], shape: 'rect', width: 0.94, depth: 0.28, height: 0.072, mat: m.soil, hd, seed: 2001 });

  const tulips = createHingeOnFrame(root, 'TulipBlooms', localFrame({ x: 0, y: 0.86, z: 0 }), { axis: 'x', range: [-8, 8] }).group;
  const positions: [number, number, number][] = [
    [-0.38, 0.25, 0.05], [-0.26, 0.30, -0.06], [-0.14, 0.28, 0.07], [-0.02, 0.32, -0.04],
    [0.10, 0.29, 0.06], [0.22, 0.31, -0.05], [0.33, 0.24, 0.04], [-0.20, 0.24, 0.06], [0.16, 0.25, -0.06],
  ];
  for (let i = 0; i < (detail ? positions.length : 6); i++) {
    const [tx, th, tz] = positions[i] ?? [0, 0.28, 0];
    addCuppedTulip(tulips, [tx, 0, tz], th, i % 3 === 0 ? m.blossom : m.accent, m.foliage, hd, detail);
    addLeafFrond(tulips, { pos: [tx, 0.01, tz], length: 0.22, width: 0.052, arch: 0.065, yaw: i * 1.35, pitch: -0.78, mat: i % 2 === 0 ? m.foliage : m.foliageDark, hd });
  }
  mergeStaticParts(tulips, { tone: 0.26, seed: 2002 });

  const bulb = group(root, 'WateringBulb', [0.40, 0.86, 0.02]);
  bulb.rotation.z = -0.26;
  gCyl(bulb, [0, 0.065, 0], 0.011, 0.008, 0.16, m.glass, hd, 12, 6);
  gCyl(bulb, [0, 0.14, 0], 0.018, 0.015, 0.022, m.copper, hd, 10, 6);
  gSphere(bulb, [0, 0.21, 0], [0.11, 0.11, 0.11], m.glass, hd, 16, 7);
  mergeStaticParts(bulb, { tone: 0.14, seed: 2003 });

  finalizeGardenModel(root, ['TulipBlooms', 'WateringBulb'], tone, 2001);
  root.animations = [makeGardenClip(root, 'Spring Tulip Breeze', 3.4, [{ node: 'TulipBlooms', prop: 'rotation', axis: 'x', values: [0, 7, -7, 0] }])];
}
