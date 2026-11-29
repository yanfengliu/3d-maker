import type * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish, type Point } from '../parts';
import { gardenStructuresMeta } from '../expansion/meta/garden-structures';
import { addBlossomCluster, addFoliageCluster, addLeafFrond, addSoilMound } from './garden-botanical';
import {
  addCurvedTube,
  addPotShell,
  addSlattedPanel,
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

function resolveStruct(
  id: string,
  p: Finish,
  rawParams: ModelParamValues | undefined,
  defaultCw: string,
  accentMetallic = false,
) {
  const meta = gardenStructuresMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = gardenMaterials(p, cw, meta?.primary ?? '#979184', meta?.accent ?? '#b46444', accentMetallic, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** GS-11: Dry-Stone Garden Wall Corner */
export function buildDryStoneGardenWall(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('dry-stone-garden-wall', p, rawParams, 'mediterranean-terracotta', false);
  const mossAccents = resolved.mossAccents !== false;

  // Solid L-shaped dry-stone footing & inner core preventing any gaps or hollow underside
  box(root, [0, 0.04, -0.58], [2.28, 0.08, 0.56], m.stone);
  box(root, [0.84, 0.04, 0.24], [0.56, 0.08, 1.56], m.stone);
  box(root, [0, 0.49, -0.58], [2.14, 0.84, 0.38], m.stone);
  box(root, [0.84, 0.49, 0.24], [0.38, 0.84, 1.44], m.stone);

  // Four courses of staggered coursed fieldstone blocks along both L-arms
  const rows = 4;
  const rowH = 0.21;
  for (let r = 0; r < rows; r++) {
    const cy = 0.08 + (r + 0.5) * rowH;
    const stag = (r % 2) * 0.14;
    for (let i = 0; i < 6; i++) {
      const bx = -0.92 + i * 0.36 + (i === 0 ? 0 : stag * 0.3);
      const bw = 0.33 - (i === 5 && stag > 0 ? 0.06 : 0);
      const bd = 0.46 + ((i + r) % 3) * 0.025;
      gBox(root, [bx, cy, -0.58], [bw, rowH - 0.01, bd], (i + r) % 3 === 0 ? m.stoneLight : m.primary, hd && (i + r) % 4 === 0, 0.018);
    }
    for (let j = 0; j < 4; j++) {
      const bz = -0.14 + j * 0.33 + (j === 0 ? 0 : stag * 0.2);
      const bd = 0.30 - (j === 3 && stag > 0 ? 0.05 : 0);
      const bw = 0.46 + ((j + r) % 2) * 0.028;
      gBox(root, [0.84, cy, bz], [bw, rowH - 0.01, bd], (j + r) % 2 === 0 ? m.primary : m.stoneLight, hd && (j + r) % 4 === 1, 0.018);
    }
  }

  // Overhanging flat dressed-limestone coping slabs along both L-arms
  for (let i = 0; i < 5; i++) {
    gBox(root, [-0.88 + i * 0.44, 0.96, -0.58], [0.42, 0.09, 0.58], m.stoneLight, hd, 0.014);
  }
  for (let j = 0; j < 3; j++) {
    gBox(root, [0.84, 0.96, -0.02 + j * 0.46], [0.58, 0.09, 0.44], m.stoneLight, hd, 0.014);
  }

  // Optional nestled moss cushion pillows along crevices & wall coping
  if (mossAccents) {
    const spots: Point[] = [[-0.56, 1.01, -0.44], [0.22, 1.01, -0.72], [0.68, 1.01, 0.48]];
    for (let i = 0; i < spots.length; i++) {
      if (!detail && i >= 1) continue;
      const pt = spots[i];
      if (pt) addFoliageCluster(root, { pos: pt, radius: 0.075, scale: [1.4, 0.55, 1.2], count: 4, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 1110 + i });
    }
  }

  // Wall bracket plate + Rigged pivoting wrought-iron WallLanternBracket
  gBox(root, [-0.82, 0.68, -0.32], [0.09, 0.24, 0.032], m.iron, hd, 0.005);
  const bracket = createHingeOnFrame(root, 'WallLanternBracket', localFrame({ x: -0.82, y: 0.72, z: -0.295 }), {
    axis: 'y',
    range: [-48, 48],
  }).group;
  addCurvedTube(bracket, {
    points: [[0, 0.04, 0], [0, 0.08, 0.14], [0, 0.06, 0.28], [0, 0.01, 0.30]],
    radius: 0.012,
    mat: m.iron,
    hd,
  });
  gStrut(bracket, [0, -0.08, 0.01], [0, 0.06, 0.19], 0.01, m.iron, hd, 8, 4);
  gCone(bracket, [0, -0.04, 0.30], 0.12, 0.08, m.iron, hd, 6, 6);
  gCyl(bracket, [0, -0.15, 0.30], 0.072, 0.062, 0.15, m.glow, hd, 6, 6);
  gCyl(bracket, [0, -0.24, 0.30], 0.084, 0.05, 0.036, m.iron, hd, 6, 6);
  mergeStaticParts(bracket, { tone: 0.18, seed: 1102 });

  // Detachable TerracottaPots pair resting flush atop the outer stone coping corner
  const pots = group(root, 'TerracottaPots', [0.84, 1.005, -0.56]);
  const potProfile: [number, number][] = [[0.085, 0], [0.10, 0.11], [0.13, 0.20], [0.145, 0.23], [0.14, 0.26]];
  const p1 = addPotShell(pots, { pos: [-0.14, 0, 0.04], profile: potProfile, wallThickness: 0.02, mat: m.accent, hd, segsHd: 16, solidFillY: 0.20 });
  addSoilMound(pots, { pos: [-0.14, p1.floorY, 0.04], radius: p1.innerTopR, height: 0.04, mat: m.soil, hd, seed: 1120 });
  addFoliageCluster(pots, { pos: [-0.14, p1.topY + 0.06, 0.04], radius: 0.11, count: 4, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 1121 });

  const smProfile: [number, number][] = [[0.065, 0], [0.08, 0.09], [0.105, 0.17], [0.112, 0.20]];
  const p2 = addPotShell(pots, { pos: [0.15, 0, -0.04], profile: smProfile, wallThickness: 0.018, mat: m.accent, hd, segsHd: 16, solidFillY: 0.15 });
  addSoilMound(pots, { pos: [0.15, p2.floorY, -0.04], radius: p2.innerTopR, height: 0.035, mat: m.soil, hd, seed: 1122 });
  addBlossomCluster(pots, { pos: [0.15, p2.topY + 0.05, -0.04], radius: 0.06, blossomMat: m.blossom, stemMat: m.foliageDark, style: 'spike', hd, seed: 1123 });
  mergeStaticParts(pots, { tone: 0.24, seed: 1103 });

  finalizeGardenModel(root, ['WallLanternBracket', 'TerracottaPots'], tone, 1100);
  root.animations = [
    makeGardenClip(root, 'Swing Wall Lantern', 3.2, [
      { node: 'WallLanternBracket', prop: 'rotation', axis: 'y', values: [0, 40, -35, 0] },
    ]),
  ];
}

/** GS-12: Cast-Iron & Glass Plant Cloche (real-prop scale) */
export function buildGlassClocheBellJar(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('glass-cloche-bell-jar', p, rawParams, 'botanical-conservatory', true);
  const seedling = resolved.seedling !== false;

  // Grounded circular cast-iron base tray & flanged collar (minY = 0, D ≈ 0.44)
  gCyl(root, [0, 0.014, 0], 0.215, 0.22, 0.028, m.primary, hd, 24, 10);
  gTorus(root, [0, 0.032, 0], 0.205, 0.014, m.primary, hd, 8, 24, 5, 10).rotation.x = Math.PI / 2;
  gCyl(root, [0, 0.026, 0], 0.195, 0.195, 0.016, m.woodDark, hd, 18, 8);

  // Central rich soil mound + optional tender leafy botanical shoot
  addSoilMound(root, { pos: [0, 0.028, 0], radius: 0.18, height: 0.075, mat: m.soil, ...(detail ? { pebbleMat: m.stoneLight } : {}), hd, seed: 1201 });
  if (seedling) {
    gCyl(root, [0, 0.135, 0], 0.010, 0.014, 0.095, m.foliageDark, hd, 8, 5);
    const frondCount = detail ? 5 : 3;
    for (let i = 0; i < frondCount; i++) {
      const yaw = (i / frondCount) * Math.PI * 2 + 0.3;
      addLeafFrond(root, { pos: [0, 0.155 + (i % 2) * 0.02, 0], length: 0.11, width: 0.052, arch: 0.035, yaw, pitch: -0.35, mat: m.foliage, hd });
    }
    if (detail) {
      addBlossomCluster(root, { pos: [0, 0.195, 0], radius: 0.026, blossomMat: m.blossom, centerMat: m.brass, style: 'rosette', hd, seed: 1205 });
    }
  }

  // Hexagonal Victorian cast-iron ribbed frame + recessed solid glass panes
  const rBase = 0.198;
  const rTop = 0.088;
  const eaveY = 0.295;
  const topY = 0.435;
  const hexPt = (r: number, i: number): [number, number] => {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  for (let i = 0; i < 6; i++) {
    const [x0, z0] = hexPt(rBase, i);
    const [x1, z1] = hexPt(rBase, (i + 1) % 6);
    const [tx0, tz0] = hexPt(rTop, i);
    const [tx1, tz1] = hexPt(rTop, (i + 1) % 6);
    // Vertical & pitched corner iron ribs
    gStrut(root, [x0, 0.028, z0], [x0, eaveY, z0], 0.011, m.primary, hd, 10, 5);
    gStrut(root, [x0, eaveY, z0], [tx0, topY, tz0], 0.011, m.primary, hd, 10, 5);
    // Horizontal eaves & crown collar rails
    gStrut(root, [x0, eaveY, z0], [x1, eaveY, z1], 0.010, m.primary, hd, 8, 4);
    gStrut(root, [tx0, topY, tz0], [tx1, topY, tz1], 0.010, m.accent, hd, 8, 4);
    // Solid recessed glazed side panel (FrontSide closed thin box)
    const mx = (x0 + x1) * 0.46;
    const mz = (z0 + z1) * 0.46;
    const panelW = Math.hypot(x1 - x0, z1 - z0) - 0.024;
    const pane = box(root, [mx, 0.162, mz], [panelW, 0.245, 0.008], m.glass);
    pane.rotation.y = Math.atan2(-(z1 - z0), x1 - x0);
  }
  // Solid glazed hexagonal roof lantern shell (recessed cleanly inside roof ribs)
  const roofGlass = gCyl(root, [0, (eaveY + topY) * 0.5, 0], rTop * 0.88, rBase * 0.88, topY - eaveY - 0.01, m.glass, false, 6, 6);
  roofGlass.rotation.y = Math.PI / 6;
  // Brass hinge knuckles at rear top edge
  gCyl(root, [0, topY + 0.006, -rTop * 0.86], 0.010, 0.010, 0.055, m.accent, hd, 8, 5).rotation.z = Math.PI / 2;

  // Rigged hinged hexagonal TopVentDome + nested detachable BrassLiftRing
  const vent = createHingeOnFrame(root, 'TopVentDome', localFrame({ x: 0, y: topY + 0.006, z: -rTop * 0.86 }), {
    axis: 'x',
    range: [-52, 0],
  }).group;
  const dz = rTop * 0.86;
  const ventCap = gCyl(vent, [0, 0.012, dz], rTop * 0.94, rTop * 1.02, 0.022, m.primary, hd, 6, 6);
  ventCap.rotation.y = Math.PI / 6;
  const ventDome = gCone(vent, [0, 0.044, dz], rTop * 0.92, 0.052, m.primary, hd, 6, 6);
  ventDome.rotation.y = Math.PI / 6;
  gCyl(vent, [0, 0.072, dz], 0.018, 0.024, 0.02, m.accent, hd, 10, 5);

  const ring = group(vent, 'BrassLiftRing', [0, 0.082, dz]);
  gCyl(ring, [0, 0.010, 0], 0.010, 0.012, 0.022, m.accent, hd, 10, 5);
  gTorus(ring, [0, 0.042, 0], 0.028, 0.007, m.accent, hd, 8, 16, 4, 8);
  mergeStaticParts(ring, { tone: 0.16, seed: 1208 });
  mergeStaticParts(vent, { preserveNames: new Set(['BrassLiftRing']), tone: 0.2, seed: 1207 });

  finalizeGardenModel(root, ['TopVentDome', 'BrassLiftRing'], tone, 1200);
  root.animations = [
    makeGardenClip(root, 'Vent Cloche Dome', 3.0, [
      { node: 'TopVentDome', prop: 'rotation', axis: 'x', values: [0, -45, -45, 0] },
    ]),
  ];
}

/** GS-13: Wall-Side Mini Greenhouse */
export function buildMiniLeanToGreenhouse(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('mini-lean-to-greenhouse', p, rawParams, 'botanical-conservatory', true);
  const shelves = resolved.shelves !== false;

  // Grounded cedar legs, solid base plinth, and finished back wall
  for (const sx of [-0.62, 0.62]) {
    for (const sz of [-0.30, 0.30]) {
      gBox(root, [sx, 0.05, sz], [0.08, 0.10, 0.08], m.woodDark, hd, 0.008);
    }
  }
  gBox(root, [0, 0.125, 0], [1.34, 0.06, 0.70], m.woodDark, hd, 0.01);
  // Corner upright framing posts embedded cleanly into the base plinth (bottom at y = 0.135)
  for (const sx of [-0.63, 0.63]) {
    gBox(root, [sx, 0.935, -0.31], [0.065, 1.60, 0.065], m.primary, hd, 0.008);
    gBox(root, [sx, 0.815, 0.31], [0.065, 1.36, 0.065], m.primary, hd, 0.008);
  }
  // Closed tongue-and-groove rear wall + horizontal back battens (360° craft)
  gBox(root, [0, 0.94, -0.32], [1.26, 1.56, 0.036], m.primary, hd, 0.008);
  if (detail) {
    for (let i = -4; i <= 4; i++) box(root, [i * 0.13, 0.94, -0.345], [0.018, 1.52, 0.012], m.cedar);
  }

  // Side walls: lower cedar wainscot resting cleanly atop base sill (bottom y = 0.155) + glazed panels
  const roofSlope = Math.atan2(0.24, 0.64);
  for (const sx of [-0.63, 0.63]) {
    gBox(root, [sx, 0.325, 0], [0.044, 0.34, 0.56], m.cedar, hd, 0.006);
    gBox(root, [sx, 0.50, 0], [0.058, 0.042, 0.64], m.woodDark, hd, 0.006);
    box(root, [sx, 1.00, 0], [0.014, 0.94, 0.54], m.glass);
    gBox(root, [sx, 1.00, 0], [0.026, 0.96, 0.028], m.primary, hd, 0.004);
    const sideTop = gBox(root, [sx, 1.61, 0], [0.062, 0.055, 0.68], m.primary, hd, 0.006);
    sideTop.rotation.x = roofSlope;
  }
  // Front header & rear header rails (rear header stands cleanly proud of 0.065 posts -> zero coplanar face)
  gBox(root, [0, 1.48, 0.31], [1.32, 0.06, 0.065], m.primary, hd, 0.008);
  gBox(root, [0, 1.72, -0.31], [1.36, 0.065, 0.095], m.woodDark, hd, 0.008);

  // Optional slatted interior nursery shelves
  if (shelves) {
    for (const sy of [0.58, 1.02]) {
      const shelf = addSlattedPanel(root, { pos: [0, sy, 0], width: 1.20, height: 0.54, thickness: 0.032, slatCount: 5, orientation: 'horizontal', slatMat: m.cedar, frameMat: m.woodDark, hd });
      shelf.rotation.x = Math.PI / 2;
    }
  }

  // Twin swinging glazed doors hinged at front outer posts (+Z outward swing)
  const buildDoor = (name: string, side: 1 | -1, seed: number) => {
    const hingeX = -side * 0.61;
    const range: [number, number] = side === 1 ? [-90, 0] : [0, 90];
    const door = createHingeOnFrame(root, name, localFrame({ x: hingeX, y: 0.80, z: 0.335 }), {
      axis: 'y',
      range,
    }).group;
    const dw = 0.59;
    gBox(door, [side * 0.025, 0, 0], [0.05, 1.28, 0.034], m.primary, hd, 0.006);
    gBox(door, [side * (dw - 0.025), 0, 0], [0.05, 1.28, 0.034], m.primary, hd, 0.006);
    for (const ry of [-0.615, -0.24, 0.615]) gBox(door, [side * dw * 0.5, ry, 0], [dw - 0.04, 0.05, 0.034], m.primary, hd, 0.006);
    gBox(door, [side * dw * 0.5, -0.43, 0], [dw - 0.09, 0.33, 0.022], m.cedar, hd, 0.004);
    box(door, [side * dw * 0.5, 0.19, 0], [dw - 0.10, 0.80, 0.012], m.glass);
    box(door, [side * dw * 0.5, 0.19, 0.012], [0.022, 0.80, 0.012], m.woodDark);
    box(door, [side * dw * 0.5, 0.19, 0.012], [dw - 0.09, 0.022, 0.012], m.woodDark);
    gSphere(door, [side * (dw - 0.07), -0.02, 0.032], 0.036, m.accent, hd, 10, 5);
    mergeStaticParts(door, { tone: 0.2, seed });
  };
  buildDoor('LeftGlassDoor', 1, 1302);
  buildDoor('RightGlassDoor', -1, 1303);

  // Rigged tilting RoofVentSash hinged along tall rear header (y = 1.74, z = -0.33)
  const vent = createHingeOnFrame(root, 'RoofVentSash', localFrame({ x: 0, y: 1.75, z: -0.33 }), {
    axis: 'x',
    range: [-42, 0],
  }).group;
  const sash = group(vent, '', [0, 0, 0]);
  sash.rotation.x = roofSlope;
  for (const sx of [-0.64, 0, 0.64]) gBox(sash, [sx, 0.022, 0.36], [0.052, 0.04, 0.74], m.primary, hd, 0.006);
  for (const lz of [0.03, 0.71]) gBox(sash, [0, 0.022, lz], [1.32, 0.04, 0.052], m.primary, hd, 0.006);
  box(sash, [0, 0.022, 0.36], [1.20, 0.012, 0.64], m.glass);
  gBox(sash, [0, 0.052, 0.68], [0.16, 0.02, 0.024], m.accent, hd, 0.004);
  mergeStaticParts(vent, { tone: 0.2, seed: 1304 });

  // Detachable HerbTray resting cleanly on top shelf (or base floor if shelves toggled off)
  const trayY = shelves ? 1.038 : 0.156;
  const tray = group(root, 'HerbTray', [0, trayY, -0.02]);
  gBox(tray, [0, 0.025, 0], [0.68, 0.05, 0.32], m.woodDark, hd, 0.006);
  for (const px of [-0.21, 0, 0.21]) {
    gCyl(tray, [px, 0.09, 0], 0.072, 0.054, 0.11, m.terracotta, hd, 12, 6);
    addFoliageCluster(tray, { pos: [px, 0.175, 0], radius: 0.075, count: detail ? 5 : 4, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 1310 + Math.round(px * 10) });
  }
  mergeStaticParts(tray, { tone: 0.24, seed: 1305 });

  finalizeGardenModel(root, ['LeftGlassDoor', 'RightGlassDoor', 'RoofVentSash', 'HerbTray'], tone, 1300);
  root.animations = [
    makeGardenClip(root, 'Tend Mini Greenhouse', 3.4, [
      { node: 'LeftGlassDoor', prop: 'rotation', axis: 'y', values: [0, -76, -76, 0] },
      { node: 'RightGlassDoor', prop: 'rotation', axis: 'y', values: [0, 76, 76, 0] },
      { node: 'RoofVentSash', prop: 'rotation', axis: 'x', values: [0, -34, -34, 0] },
    ]),
  ];
}

/** GS-14: Mossy Flagstone Garden Steps */
export function buildGardenFlagstoneSteps(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('garden-flagstone-steps', p, rawParams, 'zen-stone', true);
  const curbBoulders = resolved.curbBoulders !== false;

  // Solid grounded stepped earthen & stone terrace core (minY = 0)
  const stepCount = 4;
  for (let i = 0; i < stepCount; i++) {
    const h = 0.18 * (i + 1);
    const zCenter = 0.72 - i * 0.44;
    const depth = 0.46;
    // Solid riser masonry foundation down to y = 0
    box(root, [0, h * 0.5, zCenter], [1.46, h, depth], m.stone);
    // Multi-slab dry-laid flagstone treads overhanging front riser by 2.5 cm
    const slabs: [number, number, number][] = i % 2 === 0
      ? [[-0.44, 0.58, 0.46], [0.06, 0.40, 0.44], [0.50, 0.48, 0.47]]
      : [[-0.48, 0.48, 0.47], [-0.02, 0.46, 0.45], [0.46, 0.54, 0.46]];
    for (let s = 0; s < slabs.length; s++) {
      const [sx, sw, sd] = slabs[s] ?? [0, 0.4, 0.45];
      gBox(root, [sx, h + 0.028, zCenter + 0.015], [sw - 0.032, 0.056, sd], (i + s) % 2 === 0 ? m.primary : m.stoneLight, hd, 0.014);
    }
    if (detail) {
      box(root, [-0.22 + i * 0.12, h - 0.018, zCenter + 0.236], [0.18, 0.024, 0.028], m.foliageDark);
    }
  }

  // Solid stepped flanking stone cheek walls + optional sculptural curb boulders
  for (const sx of [-0.88, 0.88]) {
    box(root, [sx, 0.14, 0.58], [0.34, 0.28, 0.68], m.stone);
    box(root, [sx, 0.26, 0.06], [0.34, 0.52, 0.60], m.stone);
    box(root, [sx, 0.39, -0.54], [0.36, 0.78, 0.68], m.stone);
    gBox(root, [sx, 0.80, -0.54], [0.40, 0.06, 0.72], m.stoneLight, hd, 0.012);
    if (curbBoulders) {
      gSphere(root, [sx * 1.04, 0.25, 0.62], [0.38, 0.22, 0.42], m.primary, hd, 10, 5);
      gSphere(root, [sx * 0.94, 0.29, 0.72], [0.22, 0.15, 0.24], m.stone, hd, 8, 5);
      gSphere(root, [sx * 1.03, 0.48, 0.08], [0.40, 0.26, 0.44], m.primary, hd, 10, 5);
      if (detail) gSphere(root, [sx * 0.98, 0.66, -0.30], [0.30, 0.20, 0.32], m.stone, hd, 8, 5);
    }
  }

  // Embedded bronze step path lantern on left upper pier + Rigged pivoting LanternHood
  const lx = -0.88;
  const ly = 0.83;
  const lz = -0.44;
  gCyl(root, [lx, ly + 0.025, lz], 0.085, 0.095, 0.05, m.accent, hd, 14, 7);
  gCyl(root, [lx, ly + 0.12, lz], 0.058, 0.058, 0.14, m.glow, hd, 12, 6);
  for (const a of [-0.8, 0.8, 2.35, -2.35]) {
    gCyl(root, [lx + Math.cos(a) * 0.072, ly + 0.12, lz + Math.sin(a) * 0.072], 0.008, 0.008, 0.16, m.accent, hd, 6, 4);
  }
  const hood = createHingeOnFrame(root, 'LanternHood', localFrame({ x: lx, y: ly + 0.20, z: lz - 0.068 }), {
    axis: 'x',
    range: [-38, 16],
  }).group;
  gCone(hood, [0, 0.036, 0.068], 0.135, 0.082, m.accent, hd, 14, 7);
  gSphere(hood, [0, 0.084, 0.068], 0.032, m.accent, hd, 10, 5);
  mergeStaticParts(hood, { tone: 0.18, seed: 1402 });

  // Detachable BorderThyme creeping tufts resting on both stone cheek walls
  const thyme = group(root, 'BorderThyme', [0, 0, 0]);
  const thymePts: Point[] = [[0.88, 0.84, -0.58], [0.88, 0.84, -0.34], [-0.88, 0.84, -0.72], [0.88, 0.54, 0.22]];
  for (let i = 0; i < thymePts.length; i++) {
    const pt = thymePts[i];
    if (!pt) continue;
    addFoliageCluster(thyme, { pos: pt, radius: 0.10, scale: [1.3, 0.55, 1.2], count: detail ? 5 : 4, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 1410 + i });
    if (detail) {
      addBlossomCluster(thyme, { pos: [pt[0], pt[1] + 0.05, pt[2]], radius: 0.04, blossomMat: m.blossom, style: 'cluster', hd, seed: 1420 + i });
    }
  }
  mergeStaticParts(thyme, { tone: 0.28, seed: 1403 });

  finalizeGardenModel(root, ['LanternHood', 'BorderThyme'], tone, 1400);
  root.animations = [
    makeGardenClip(root, 'Tilt Lantern Hood', 2.8, [
      { node: 'LanternHood', prop: 'rotation', axis: 'x', values: [0, -34, 12, 0] },
    ]),
  ];
}

/** GS-15: Tied Bamboo Kenninji Fence */
export function buildBambooGardenFence(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('bamboo-garden-fence', p, rawParams, 'zen-stone', false);
  const topCapping = resolved.topCapping !== false;

  // Dressed granite stone curb sill + 4 stone post footers (depth 0.62 > 0.50 m)
  addStonePlinth(root, { width: 2.62, depth: 0.62, height: 0.10, stoneMat: m.stone, capMat: m.stoneLight, hd, steps: 1 });

  // Four round timber posts anchored into stone footer shoes
  const postXs = [-1.22, -0.24, 0.36, 1.22];
  for (const px of postXs) {
    gBox(root, [px, 0.15, 0], [0.16, 0.12, 0.16], m.stoneLight, hd, 0.01);
    gCyl(root, [px, 0.94, 0], 0.048, 0.052, 1.56, m.woodDark, hd, 14, 7);
  }

  // Static left & center packed vertical bamboo Kenninji panels + horizontal cross-poles
  const buildBambooBay = (x0: number, x1: number, count: number) => {
    const mid = (x0 + x1) * 0.5;
    const span = x1 - x0;
    for (let i = 0; i < count; i++) {
      const bx = x0 + ((i + 0.5) * span) / count;
      const r = (span / count) * 0.46;
      gCyl(root, [bx, 0.94, 0], r, r * 1.03, 1.52, i % 3 === 0 ? m.cedar : m.primary, hd, 10, 5);
    }
    for (const ry of [0.36, 0.94, 1.52]) {
      for (const sz of [-0.048, 0.048]) {
        const rail = gCyl(root, [mid, ry, sz], 0.022, 0.022, span + 0.08, m.primary, hd, 10, 5);
        rail.rotation.z = Math.PI / 2;
      }
    }
  };
  buildBambooBay(-1.17, -0.29, detail ? 14 : 10);
  buildBambooBay(-0.19, 0.31, detail ? 8 : 6);

  // Optional split-bamboo top ridge rain cap along static bays
  if (topCapping) {
    const cap = gCyl(root, [-0.43, 1.72, 0], 0.042, 0.042, 1.72, m.primary, hd, 12, 6);
    cap.rotation.z = Math.PI / 2;
    gCyl(root, [1.22, 1.73, 0], 0.055, 0.055, 0.04, m.woodDark, hd, 12, 6);
  }

  // Rigged swinging bamboo WicketDoor in right bay (x in [0.42, 1.18]), hinged at right post (+Z swing)
  const wicket = createHingeOnFrame(root, 'WicketDoor', localFrame({ x: 1.17, y: 0.90, z: 0.066 }), {
    axis: 'y',
    range: [0, 90],
  }).group;
  const gw = 0.76;
  for (const sx of [-0.028, -(gw - 0.028)]) gCyl(wicket, [sx, 0, 0], 0.028, 0.028, 1.44, m.woodDark, hd, 10, 5);
  for (const ry of [-0.56, 0, 0.56]) {
    for (const rz of [-0.030, 0.030]) {
      gCyl(wicket, [-gw * 0.5, ry, rz], 0.018, 0.018, gw, m.primary, hd, 10, 5).rotation.z = Math.PI / 2;
    }
  }
  gStrut(wicket, [-0.04, -0.54, -0.046], [-(gw - 0.04), 0.54, -0.046], 0.016, m.woodDark, hd, 8, 4);
  for (let i = 0; i < 6; i++) {
    const bx = -0.10 - i * 0.112;
    gCyl(wicket, [bx, 0, 0], 0.024, 0.024, 1.36, i % 2 === 0 ? m.primary : m.cedar, hd, 8, 5);
  }
  // Dark wrought/hemp gate latch & strap hinges
  for (const hy of [-0.50, 0.50]) gBox(wicket, [-0.06, hy, 0.052], [0.12, 0.032, 0.014], m.accent, hd, 0.004);
  gBox(wicket, [-(gw - 0.06), 0.06, 0.052], [0.09, 0.05, 0.024], m.accent, hd, 0.004);
  mergeStaticParts(wicket, { tone: 0.22, seed: 1502 });

  // Detachable black palm-fiber HempTies wrapping proudly around front/rear cross-pole joints (zero pole-facet graze)
  const ties = group(root, 'HempTies', [0, 0, 0]);
  const tieXs = [-1.00, -0.73, -0.45, -0.05, 0.17];
  for (const tx of tieXs) {
    for (const ry of [0.36, 0.94, 1.52]) {
      gBox(ties, [tx, ry, 0], [0.062, 0.058, 0.160], m.accent, hd, 0.006);
      if (detail) {
        gCyl(ties, [tx, ry - 0.06, 0.078], 0.010, 0.014, 0.085, m.accent, hd, 6, 4);
      }
    }
  }
  mergeStaticParts(ties, { tone: 0.15, seed: 1503 });

  finalizeGardenModel(root, ['WicketDoor', 'HempTies'], tone, 1500);
  root.animations = [
    makeGardenClip(root, 'Open Bamboo Wicket', 3.0, [
      { node: 'WicketDoor', prop: 'rotation', axis: 'y', values: [0, 78, 78, 0] },
    ]),
  ];
}
