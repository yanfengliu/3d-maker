import type * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish, type Point } from '../parts';
import { gardenFloraMeta } from '../expansion/meta/garden-flora';
import { addBlossomCluster, addFoliageCluster, addLeafFrond, addSoilMound, addVineSpiral } from './garden-botanical';
import {
  addCurvedTube, addPotShell, addSlattedPanel, addSpokedWheel, addStonePlinth, finalizeGardenModel,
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

function addTieredClayBowl(
  parent: T.Object3D, y0: number, rBot: number, rTop: number, h: number,
  m: GardenMaterials, hd: boolean, fluted: boolean, detail: boolean,
): { topY: number; innerTopR: number } {
  const lipR = rTop + 0.022;
  const shell = addPotShell(parent, {
    pos: [0, y0, 0],
    profile: [[rBot, 0], [rBot + (rTop - rBot) * 0.45, h * 0.42], [rTop, h * 0.84], [lipR, h * 0.9], [lipR, h]],
    wallThickness: 0.028, floorThickness: 0.036, mat: m.primary, hd, segsHd: 22, segsStd: 9,
  });
  if (fluted) {
    gTorus(parent, [0, y0 + h * 0.84, 0], rTop + 0.008, 0.011, m.primary, hd, 7, 18, 4, 8).rotation.x = Math.PI / 2;
    if (detail) {
      const ribs = hd ? 12 : 7;
      for (let i = 0; i < ribs; i++) {
        const a = (i / ribs) * Math.PI * 2;
        gStrut(parent, [Math.cos(a) * (rBot + 0.004), y0 + h * 0.14, Math.sin(a) * (rBot + 0.004)], [Math.cos(a) * (rBot + (rTop - rBot) * 0.82), y0 + h * 0.74, Math.sin(a) * (rBot + (rTop - rBot) * 0.82)], 0.009, m.primary, hd, 6, 4);
      }
    }
  }
  return { topY: shell.topY, innerTopR: shell.innerTopR };
}

function addSpillingHerbs(
  parent: T.Object3D, yRim: number, rRim: number, count: number,
  m: GardenMaterials, hd: boolean, spill: boolean, detail: boolean, seed: number,
): void {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (seed % 5) * 0.18;
    const hr = rRim * 0.64;
    const cx = Math.cos(a) * hr, cz = Math.sin(a) * hr;
    const r = Math.min(0.11, rRim * 0.35);
    const mat = i % 2 === 0 ? m.accent : m.foliage;
    // Layered culinary herb cushion with crisp outward foliage tufts
    gSphere(parent, [cx, yRim + 0.025, cz], [r * 1.85, r * 1.05, r * 1.8], mat, hd, 8, 4);
    gSphere(parent, [cx + Math.cos(a + 1.1) * r * 0.42, yRim + 0.042, cz + Math.sin(a + 1.1) * r * 0.42], [r * 1.25, r * 0.88, r * 1.2], m.foliageDark, hd, 8, 4);
    if (detail) {
      addLeafFrond(parent, { pos: [cx, yRim + 0.035, cz], length: r * 1.5, width: r * 0.56, arch: r * 0.42, yaw: a + 0.2, pitch: -0.62, mat, hd });
    }
    if (spill && (i % 2 === 0 || (detail && i === 1))) {
      const sa = a + 0.30;
      const sx = Math.cos(sa), sz = Math.sin(sa);
      // Natural overflowing trailing thyme cushion & curving frond draping cleanly OVER the rolled clay lip
      gSphere(parent, [sx * (rRim + 0.015), yRim + 0.018, sz * (rRim + 0.015)], [0.095, 0.062, 0.095], mat, hd, 8, 4);
      addLeafFrond(parent, { pos: [sx * (rRim + 0.01), yRim + 0.025, sz * (rRim + 0.01)], length: 0.175, width: 0.062, arch: 0.058, yaw: Math.atan2(sx, sz), pitch: 0.80, mat: m.foliageDark, hd });
    }
  }
}

/** GF-01: Tiered Terracotta Herb Planter (HERO) */
export function buildTerracottaTieredPlanter(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('terracotta-tiered-planter', p, rawParams, 'mediterranean-terracotta');
  const fluted = resolved.flutedBowls !== false;
  const spill = resolved.herbSpill !== false;

  // 3 sculpted radial pot feet resting cleanly on saucer floor (y = 0.024..0.078 -> minY = 0.024 if saucer detached!)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    gBox(root, [Math.cos(a) * 0.285, 0.051, Math.sin(a) * 0.285], [0.11, 0.054, 0.085], m.terracotta, hd, 0.01).rotation.y = -a;
  }
  gCyl(root, [0, 0.065, 0], 0.285, 0.30, 0.052, m.primary, hd, 20, 8);

  // Tier 1 wide lower clay bowl + Tier 2 middle bowl + pedestal column
  const tier1 = addTieredClayBowl(root, 0.072, 0.30, 0.42, 0.38, m, hd, fluted, detail);
  addSoilMound(root, { pos: [0, 0.365, 0], radius: tier1.innerTopR + 0.006, height: 0.082, mat: m.soil, hd, seed: 101 });
  addSpillingHerbs(root, tier1.topY, 0.42, 6, m, hd, spill, detail, 110);

  gCyl(root, [0, 0.47, 0], 0.135, 0.155, 0.22, m.terracotta, hd, 16, 7);
  const tier2 = addTieredClayBowl(root, 0.52, 0.20, 0.31, 0.27, m, hd, fluted, detail);
  addSoilMound(root, { pos: [0, 0.71, 0], radius: tier2.innerTopR + 0.006, height: 0.072, mat: m.soil, hd, seed: 102 });
  addSpillingHerbs(root, tier2.topY, 0.31, 5, m, hd, spill, detail, 120);

  if (detail) {
    for (const [tx, ty, tz, ry] of [[0.24, 0.45, 0.14, 0.4], [-0.17, 0.78, -0.11, -2.3]] as const) {
      gCyl(root, [tx, ty + 0.04, tz], 0.005, 0.005, 0.11, m.copper, hd, 6, 4);
      box(root, [tx, ty + 0.095, tz], [0.075, 0.036, 0.008], m.copper).rotation.y = ry;
    }
  }
  // Upper spindle ending at y = 0.862 (safely embedded inside turret base 0.848..0.884 with zero coplanar face!)
  gCyl(root, [0, 0.80, 0], 0.082, 0.098, 0.124, m.terracotta, hd, 16, 7);

  // Rigged rotating upper herb turret (y = 0.858..1.26)
  const turret = createHingeOnFrame(root, 'HerbTurret', localFrame({ x: 0, y: 0.858, z: 0 }), { axis: 'y', range: [0, 360] }).group;
  const tier3 = addTieredClayBowl(turret, -0.01, 0.12, 0.20, 0.21, m, hd, fluted, detail);
  addSoilMound(turret, { pos: [0, 0.13, 0], radius: tier3.innerTopR + 0.005, height: 0.068, mat: m.soil, hd, seed: 103 });
  addFoliageCluster(turret, { pos: [0, 0.24, 0], radius: 0.115, scale: [1.15, 0.86, 1.15], count: detail ? 5 : 4, mat: m.accent, darkMat: m.foliageDark, hd, seed: 131 });
  // Natural radiating culinary rosemary & basil sprays with nestled herb flower buds
  const sprayCount = detail ? 6 : 4;
  for (let i = 0; i < sprayCount; i++) {
    const a = (i / sprayCount) * Math.PI * 2 + 0.3;
    const isTall = i % 2 === 0;
    addLeafFrond(turret, {
      pos: [Math.cos(a) * 0.032, 0.24, Math.sin(a) * 0.032],
      length: isTall ? 0.22 : 0.17, width: isTall ? 0.062 : 0.056, arch: 0.052,
      yaw: a, pitch: isTall ? -1.12 : -0.68, mat: isTall ? m.accent : m.foliageDark, hd,
    });
    if (detail && isTall) {
      gSphere(turret, [Math.cos(a) * 0.065, 0.31, Math.sin(a) * 0.065], [0.028, 0.032, 0.028], m.blossom, hd, 8, 4);
    }
  }
  mergeStaticParts(turret, { tone: 0.26, seed: 105 });

  // Detachable scalloped terracotta catch saucer grounded cleanly at y = 0..0.022 floor
  const saucer = group(root, 'ClaySaucer', [0, 0, 0]);
  addPotShell(saucer, {
    pos: [0, 0, 0], profile: [[0.41, 0], [0.47, 0.032], [0.51, 0.088], [0.52, 0.104]],
    wallThickness: 0.026, floorThickness: 0.022, mat: m.primary, hd, segsHd: 24, segsStd: 9,
  });
  gTorus(saucer, [0, 0.102, 0], 0.506, 0.012, m.terracotta, hd, 7, 22, 4, 9).rotation.x = Math.PI / 2;
  mergeStaticParts(saucer, { tone: 0.22, seed: 106 });

  finalizeGardenModel(root, ['HerbTurret', 'ClaySaucer'], tone, 101);
  root.animations = [makeGardenClip(root, 'Sun Turntable', 4.8, [{ node: 'HerbTurret', prop: 'rotation', axis: 'y', values: [0, 120, 240, 360] }])];
}

/** GF-02: Cedar Raised Vegetable Bed */
export function buildCedarRaisedGardenBed(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('cedar-raised-garden-bed', p, rawParams, 'english-cottage');
  const brackets = resolved.cornerBrackets !== false;

  for (const [cx, cz] of [[-0.72, -0.42], [0.72, -0.42], [-0.72, 0.42], [0.72, 0.42]] as const) {
    gBox(root, [cx, 0.28, cz], [0.095, 0.56, 0.095], m.woodDark, hd, 0.008);
    if (brackets) {
      box(root, [cx + Math.sign(cx) * 0.008, 0.44, cz + Math.sign(cz) * 0.008], [0.098, 0.075, 0.098], m.iron);
      if (detail) box(root, [cx + Math.sign(cx) * 0.008, 0.14, cz + Math.sign(cz) * 0.008], [0.098, 0.075, 0.098], m.iron);
    }
  }
  box(root, [0, 0.09, 0], [1.46, 0.06, 0.86], m.woodDark);
  for (const sz of [-1, 1]) {
    addSlattedPanel(root, { pos: [0, 0.31, sz * 0.435], width: 1.42, height: 0.46, thickness: 0.044, slatCount: 4, slatMat: m.primary, frameMat: m.woodDark, hd, gapRatio: 0.08 });
    gBox(root, [0, 0.565, sz * 0.44], [1.56, 0.042, 0.095], m.primary, hd, 0.008);
  }
  for (const sx of [-1, 1]) {
    addSlattedPanel(root, { pos: [sx * 0.735, 0.31, 0], width: 0.82, height: 0.46, thickness: 0.044, slatCount: 4, slatMat: m.primary, frameMat: m.woodDark, hd, gapRatio: 0.08, rotY: Math.PI / 2 });
    gBox(root, [sx * 0.74, 0.565, 0], [0.095, 0.042, 0.82], m.primary, hd, 0.008);
  }
  addSoilMound(root, { pos: [0, 0.43, 0], shape: 'rect', width: 1.38, depth: 0.78, height: 0.125, mat: m.soil, hd, seed: 201 });
  for (const rz of [-0.22, 0, 0.22]) box(root, [0, 0.545, rz], [1.26, 0.045, 0.13], m.soil);

  // Rigged hinged perimeter cold-guard rim lifting cleanly upward/rearward around X
  const rim = createHingeOnFrame(root, 'ColdGuardRim', localFrame({ x: 0, y: 0.588, z: -0.44 }), { axis: 'x', range: [-58, 0] }).group;
  gBox(rim, [0, 0.028, 0.02], [1.50, 0.048, 0.048], m.cedar, hd, 0.006);
  gBox(rim, [0, 0.028, 0.86], [1.50, 0.048, 0.048], m.cedar, hd, 0.006);
  for (const sx of [-0.725, 0.725]) gBox(rim, [sx, 0.028, 0.44], [0.048, 0.048, 0.84], m.cedar, hd, 0.006);
  if (detail) box(rim, [0, 0.032, 0.896], [0.16, 0.018, 0.026], m.iron);
  mergeStaticParts(rim, { tone: 0.22, seed: 202 });

  // Rigged swaying leafy vegetable tops
  const veg = createHingeOnFrame(root, 'VegetableTops', localFrame({ x: 0, y: 0.54, z: 0 }), { axis: 'z', range: [-7, 7] }).group;
  const cols = [-0.44, 0.0, 0.44];
  for (let c = 0; c < cols.length; c++) {
    const vx = cols[c] ?? 0;
    addFoliageCluster(veg, { pos: [vx, 0.08, -0.22], radius: 0.12, scale: [1.18, 0.85, 1.05], count: detail ? 5 : 4, mat: m.accent, darkMat: m.foliageDark, hd, seed: 210 + c });
    for (let f = 0; f < (detail ? 4 : 3); f++) {
      addLeafFrond(veg, { pos: [vx, 0.02, 0], length: 0.23, width: 0.09, arch: 0.07, yaw: (f / (detail ? 4 : 3)) * Math.PI * 2 + c * 0.4, pitch: -0.68, mat: f % 2 === 0 ? m.accent : m.foliage, hd });
    }
    gCyl(veg, [vx, 0.03, 0.22], 0.028, 0.018, 0.06, m.terracotta, hd, 9, 5);
    for (let k = 0; k < 3; k++) addLeafFrond(veg, { pos: [vx, 0.05, 0.22], length: 0.20, width: 0.055, arch: 0.06, yaw: k * 2.1 + c, pitch: -0.92, mat: m.foliage, hd });
  }
  mergeStaticParts(veg, { tone: 0.28, seed: 203 });

  const markers = group(root, 'PlantMarkers', [0, 0.54, 0.32]);
  for (const mx of [-0.46, -0.15, 0.15, 0.46]) {
    box(markers, [mx, 0.06, 0], [0.016, 0.15, 0.012], m.cedar);
    box(markers, [mx, 0.135, 0.008], [0.086, 0.042, 0.012], m.stoneLight).rotation.x = -0.25;
  }
  mergeStaticParts(markers, { tone: 0.2, seed: 204 });

  finalizeGardenModel(root, ['ColdGuardRim', 'VegetableTops', 'PlantMarkers'], tone, 201);
  root.animations = [
    makeGardenClip(root, 'Garden Breeze & Guard', 4.2, [
      { node: 'ColdGuardRim', prop: 'rotation', axis: 'x', values: [0, -42, -42, 0] },
      { node: 'VegetableTops', prop: 'rotation', axis: 'z', values: [0, 5, -5, 0] },
    ]),
  ];
}

/** GF-03: Spiral Boxwood Topiary Urn */
export function buildSpiralBoxwoodTopiary(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('spiral-boxwood-topiary', p, rawParams, 'english-cottage');
  const fluted = resolved.flutedUrn !== false;

  const plinth = addStonePlinth(root, { width: 0.58, height: 0.15, stoneMat: m.primary, capMat: m.stoneLight, hd, shape: 'octagonal', steps: 2 });
  const urn = addPotShell(root, {
    pos: [0, plinth.topY - 0.01, 0],
    profile: [[0.21, 0], [0.14, 0.08], [0.11, 0.17], [0.16, 0.24], [0.27, 0.36], [0.32, 0.49], [0.35, 0.55], [0.36, 0.58]],
    wallThickness: 0.032, floorThickness: 0.04, mat: m.primary, hd, segsHd: 26, segsStd: 10,
  });
  if (fluted) {
    gTorus(root, [0, plinth.topY + 0.23, 0], 0.162, 0.015, m.stoneLight, hd, 8, 20, 4, 9).rotation.x = Math.PI / 2;
    if (detail) {
      const flutes = hd ? 14 : 8;
      for (let i = 0; i < flutes; i++) {
        const a = (i / flutes) * Math.PI * 2;
        gStrut(root, [Math.cos(a) * 0.17, plinth.topY + 0.25, Math.sin(a) * 0.17], [Math.cos(a) * 0.31, plinth.topY + 0.49, Math.sin(a) * 0.31], 0.013, m.stoneLight, hd, 8, 4);
      }
    }
  }
  addSoilMound(root, { pos: [0, urn.topY - 0.075, 0], radius: urn.innerTopR + 0.008, height: 0.085, mat: m.soil, hd, seed: 301 });

  const collar = group(root, 'TerracottaCollar', [0, urn.topY - 0.015, 0]);
  gTorus(collar, [0, 0.016, 0], 0.24, 0.032, m.terracotta, hd, 10, 22, 5, 9).rotation.x = Math.PI / 2;
  mergeStaticParts(collar, { tone: 0.22, seed: 302 });

  const topiary = createHingeOnFrame(root, 'TopiarySpiral', localFrame({ x: 0, y: urn.topY - 0.01, z: 0 }), { axis: 'z', range: [-7, 7] }).group;
  gCyl(topiary, [0, 0.45, 0], 0.024, 0.042, 0.94, m.woodDark, hd, 12, 6);
  const steps = detail ? 22 : 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * 2.5 * Math.PI * 2;
    const rHelix = 0.185 * (1 - t * 0.86);
    const lobeD = 0.24 * (1 - t * 0.56);
    const y = 0.10 + t * 0.84;
    gSphere(topiary, [Math.cos(a) * rHelix, y, Math.sin(a) * rHelix], [lobeD, lobeD * 0.82, lobeD], i % 3 === 0 ? m.foliageDark : m.accent, hd, 12, 5);
    if (i % 2 === 0 && t < 0.82) {
      gSphere(topiary, [Math.cos(a) * rHelix * 0.45, y - 0.02, Math.sin(a) * rHelix * 0.45], [lobeD * 0.88, lobeD * 0.78, lobeD * 0.88], m.foliageDark, hd, 10, 5);
    }
  }
  gSphere(topiary, [0, 0.98, 0], [0.11, 0.14, 0.11], m.accent, hd, 12, 5);
  mergeStaticParts(topiary, { tone: 0.25, seed: 303 });

  finalizeGardenModel(root, ['TerracottaCollar', 'TopiarySpiral'], tone, 301);
  root.animations = [makeGardenClip(root, 'Topiary Breeze', 3.6, [{ node: 'TopiarySpiral', prop: 'rotation', axis: 'z', values: [0, 6, -6, 0] }])];
}

/** GF-04: Wrought-Iron Flower Cart */
export function buildWroughtIronFlowerCart(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('wrought-iron-flower-cart', p, rawParams, 'botanical-conservatory');
  const scrolls = resolved.scrollwork !== false;

  for (const sz of [-1, 1]) {
    const z = sz * 0.26;
    // Continuous rear iron legs extending solidly up to y = 0.59 to support the upper bloom box!
    gStrut(root, [-0.46, 0.015, z], [-0.42, 0.59, z], 0.017, m.primary, hd, 10, 5);
    gCyl(root, [-0.46, 0.012, z], 0.026, 0.028, 0.024, m.iron, hd, 10, 5);
    gStrut(root, [-0.44, 0.34, z], [0.44, 0.34, z], 0.016, m.primary, hd, 10, 5);
    gStrut(root, [-0.42, 0.58, z], [0.02, 0.58, z], 0.016, m.primary, hd, 10, 5);
    // Vertical mid-frame riser tying the lower chassis directly into the upper box front rail
    gStrut(root, [-0.01, 0.34, z], [-0.01, 0.59, z], 0.015, m.primary, hd, 8, 4);
    gStrut(root, [0.38, 0.26, z], [0.38, 0.35, z], 0.018, m.primary, hd, 10, 5);
    addCurvedTube(root, { points: [[-0.42, 0.58, z], [-0.58, 0.72, z], [-0.70, 0.88, z]], radius: 0.015, mat: m.primary, hd, tubularSegsHd: 12, radialSegsHd: 7 });
    if (scrolls) addCurvedTube(root, { points: [[-0.44, 0.16, z], [-0.26, 0.24, z], [-0.05, 0.34, z], [0.20, 0.28, z], [0.38, 0.26, z]], radius: 0.011, mat: m.iron, hd, tubularSegsHd: 12, radialSegsHd: 6 });
  }
  gCyl(root, [0.38, 0.26, 0], 0.018, 0.018, 0.72, m.iron, hd, 10, 5).rotation.x = Math.PI / 2;
  gCyl(root, [-0.70, 0.88, 0], 0.019, 0.019, 0.56, m.woodDark, hd, 10, 5).rotation.x = Math.PI / 2;
  gBox(root, [-0.44, 0.18, 0], [0.032, 0.032, 0.52], m.primary, hd, 0.005);
  gBox(root, [-0.42, 0.58, 0], [0.032, 0.032, 0.52], m.primary, hd, 0.005);

  for (const [name, sz] of [['LeftWheel', -1], ['RightWheel', 1]] as const) {
    const wheel = createHingeOnFrame(root, name, localFrame({ x: 0.38, y: 0.26, z: sz * 0.35 }), { axis: 'z', range: [0, 360] }).group;
    addSpokedWheel(wheel, { radius: 0.26, rimWidth: 0.044, spokes: 8, rimMat: m.primary, tireMat: m.iron, hubMat: m.brass, spokeMat: m.iron, axis: 'z', hd });
    mergeStaticParts(wheel, { tone: 0.2, seed: sz < 0 ? 402 : 403 });
  }

  const boxes: [number, number, number, number][] = [[0.20, 0.35, 0.46, 0.22], [-0.24, 0.58, 0.44, 0.22]];
  for (let b = 0; b < boxes.length; b++) {
    const [bx, by, bw, bh] = boxes[b] ?? [0, 0.35, 0.44, 0.22];
    gBox(root, [bx, by + bh * 0.5, 0], [bw, bh, 0.54], m.cedar, hd, 0.01);
    gBox(root, [bx, by + bh + 0.008, 0], [bw + 0.03, 0.024, 0.58], m.woodDark, hd, 0.005);
    addSoilMound(root, { pos: [bx, by + bh - 0.02, 0], shape: 'rect', width: bw - 0.04, depth: 0.48, height: 0.06, mat: m.soil, hd, seed: 410 + b });
    for (const fz of [-0.14, 0.14]) {
      addFoliageCluster(root, { pos: [bx, by + bh + 0.085, fz], radius: 0.135, scale: [1.14, 0.80, 1.04], count: 4, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 420 + b * 10 + Math.round(fz * 20) });
    }
    // Bridge central foliage cushion at fz = 0 so the center blossom sits solidly on lush greenery
    gSphere(root, [bx, by + bh + 0.088, 0], [0.24, 0.165, 0.25], m.foliageDark, hd, 9, 5);
    gSphere(root, [bx + 0.03, by + bh + 0.108, 0], [0.19, 0.135, 0.19], m.foliage, hd, 9, 5);
    // Lush layered florist bloom rosettes seated into the continuous foliage bed with stems to soil
    for (let k = 0; k < 3; k++) {
      const fz = -0.15 + k * 0.15;
      const fx = bx + (k === 1 ? 0.045 : -0.04);
      const fy = by + bh + 0.138 + (k === 1 ? 0.014 : 0);
      const bMat = (b + k) % 2 === 0 ? m.accent : m.blossom;
      gStrut(root, [fx, by + bh, fz], [fx, fy, fz], 0.014, m.foliageDark, hd, 6, 4);
      gSphere(root, [fx, fy + 0.018, fz], [0.044, 0.032, 0.044], m.brass, hd, 7, 4);
      const petals = detail ? 4 : 3;
      for (let pIdx = 0; pIdx < petals; pIdx++) {
        const pa = (pIdx / petals) * Math.PI * 2 + k;
        gSphere(root, [fx + Math.cos(pa) * 0.042, fy, fz + Math.sin(pa) * 0.042], [0.062, 0.04, 0.056], bMat, hd, 7, 4);
      }
    }
  }

  const sign = group(root, 'ChalkboardSign', [0.46, 0.58, 0.26]);
  gStrut(sign, [0, -0.24, 0], [0, 0.08, 0], 0.011, m.iron, hd, 8, 4);
  gBox(sign, [0.02, 0.16, 0], [0.026, 0.22, 0.28], m.woodDark, hd, 0.005).rotation.y = 0.24;
  box(sign, [0.035, 0.16, 0], [0.008, 0.17, 0.23], m.iron).rotation.y = 0.24;
  if (detail) box(sign, [0.041, 0.19, 0], [0.006, 0.018, 0.14], m.stoneLight).rotation.y = 0.24;
  mergeStaticParts(sign, { tone: 0.2, seed: 404 });

  finalizeGardenModel(root, ['LeftWheel', 'RightWheel', 'ChalkboardSign'], tone, 401);
  root.animations = [
    makeGardenClip(root, 'Cart Roll', 3.6, [
      { node: 'LeftWheel', prop: 'rotation', axis: 'z', values: [0, -120, -240, -360] },
      { node: 'RightWheel', prop: 'rotation', axis: 'z', values: [0, -120, -240, -360] },
    ]),
  ];
}

/** GF-05: Climbing Rose Garden Obelisk */
export function buildClimbingRoseObelisk(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveFlora('climbing-rose-obelisk', p, rawParams, 'english-cottage');
  const ironRings = resolved.ironRings !== false;

  const plinth = addStonePlinth(root, { width: 0.76, height: 0.18, stoneMat: m.stone, capMat: m.stoneLight, hd, shape: 'octagonal', steps: 2 });
  addSoilMound(root, { pos: [0, plinth.topY - 0.01, 0], radius: 0.29, height: 0.075, mat: m.soil, hd, seed: 501 });

  const botOff = 0.205, topOff = 0.075, yBot = plinth.topY - 0.01, yTop = 1.66;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    gStrut(root, [sx * botOff, yBot, sz * botOff], [sx * topOff, yTop, sz * topOff], 0.024, m.primary, hd, 8, 4);
  }
  for (const t of [0.24, 0.54, 0.82]) {
    const ry = yBot + (yTop - yBot) * t;
    const span = (botOff + (topOff - botOff) * t) * 2;
    const half = span * 0.5;
    for (const s of [-1, 1]) {
      box(root, [0, ry, s * half], [span, 0.032, 0.028], m.primary);
      box(root, [s * half, ry, 0], [0.028, 0.032, span], m.primary);
    }
    if (ironRings) gTorus(root, [0, ry + 0.025, 0], half * 1.18, 0.009, m.iron, hd, 7, 18, 4, 8).rotation.x = Math.PI / 2;
  }
  gBox(root, [0, yTop + 0.016, 0], [0.21, 0.044, 0.21], m.woodDark, hd, 0.008);

  addVineSpiral(root, {
    pos: [0, yBot + 0.03, 0], height: 1.38, bottomRadius: 0.22, topRadius: 0.11, turns: 2.4,
    stemRadius: 0.014, stemMat: m.woodDark, leafMat: m.foliage, blossomMat: m.accent, hd, leafCount: detail ? 16 : 10, seed: 511,
  });

  const crown = createHingeOnFrame(root, 'RoseCrown', localFrame({ x: 0, y: 1.54, z: 0 }), { axis: 'z', range: [-7, 7] }).group;
  const crownPts: Point[] = [[0.14, 0.02, 0], [-0.14, 0.03, 0], [0, 0.02, 0.14], [0, 0.04, -0.14]];
  for (let i = 0; i < crownPts.length; i++) {
    const pt = crownPts[i] ?? [0, 0, 0];
    gSphere(crown, pt, [0.16, 0.13, 0.16], i % 2 === 0 ? m.foliage : m.foliageDark, hd, 10, 5);
    addBlossomCluster(crown, { pos: [pt[0] * 1.25, pt[1] + 0.06, pt[2] * 1.25], radius: 0.056, count: detail ? 5 : 4, blossomMat: i % 2 === 0 ? m.accent : m.blossom, centerMat: m.brass, style: 'rosette', hd, seed: 540 + i });
  }
  mergeStaticParts(crown, { tone: 0.26, seed: 502 });

  const finial = group(root, 'FinialSphere', [0, yTop + 0.038, 0]);
  gCyl(finial, [0, 0.035, 0], 0.042, 0.068, 0.07, m.primary, hd, 12, 6);
  gSphere(finial, [0, 0.135, 0], [0.14, 0.14, 0.14], m.brass, hd, 14, 6);
  gCyl(finial, [0, 0.215, 0], 0.008, 0.024, 0.045, m.brass, hd, 10, 5);
  mergeStaticParts(finial, { tone: 0.18, seed: 503 });

  finalizeGardenModel(root, ['RoseCrown', 'FinialSphere'], tone, 501);
  root.animations = [makeGardenClip(root, 'Rose Crown Sway', 3.8, [{ node: 'RoseCrown', prop: 'rotation', axis: 'z', values: [0, 6, -6, 0] }])];
}
