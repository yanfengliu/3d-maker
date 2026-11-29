import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, mesh, type Finish, type Point } from '../parts';
import { gardenStructuresMeta } from '../expansion/meta/garden-structures';
import { addBlossomCluster, addFoliageCluster, addGrassTuft, addSoilMound, addVineSpiral } from './garden-botanical';
import {
  addCurvedTube, addPitchedShingleRoof, addStonePlinth, addTrellisLattice, finalizeGardenModel,
  gBox, gCone, gCyl, gSphere, gStrut, gardenMaterials, makeGardenClip,
} from './garden-grammar';

function resolveStruct(id: string, p: Finish, rawParams: ModelParamValues | undefined, defaultCw: string, accentMetallic = false) {
  const meta = gardenStructuresMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = gardenMaterials(p, cw, meta?.primary ?? '#8e5c3b', meta?.accent ?? '#5b8b7a', accentMetallic, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

function octPoint(r: number, i: number): [number, number] {
  const a = ((i + 0.5) * Math.PI) / 4;
  return [Math.cos(a) * r, -Math.sin(a) * r];
}

function addOctDrum(parent: T.Object3D, y: number, rTop: number, rBot: number, h: number, mat: T.Material): T.Mesh {
  const c = mesh(parent, new T.CylinderGeometry(rTop, rBot, h, 8, 1, false), mat, [0, y, 0]);
  c.rotation.y = Math.PI / 8;
  return c;
}

/** GS-01: Octagonal Cedar Garden Gazebo (HERO) */
export function buildOctagonalGardenGazebo(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('octagonal-garden-gazebo', p, rawParams, 'english-cottage', true);
  const railings = resolved.railings !== false;
  const cupola = resolved.cupola !== false;

  // 1. Stepped octagonal ashlar plinth, cedar floor deck, and front stone entry step
  addStonePlinth(root, { width: 3.28, height: 0.28, stoneMat: m.stone, capMat: m.stoneLight, hd, shape: 'octagonal', steps: 2 });
  addOctDrum(root, 0.296, 1.24, 1.25, 0.034, m.cedar);
  gBox(root, [0, 0.062, 1.61], [1.06, 0.124, 0.32], m.stone, hd, 0.01);
  gBox(root, [0, 0.136, 1.63], [1.10, 0.032, 0.36], m.stoneLight, hd, 0.008);
  if (detail) {
    for (let k = -3; k <= 3; k++) box(root, [0, 0.315, k * 0.26], [2.00 - Math.abs(k) * 0.25, 0.006, 0.014], m.woodDark);
  }

  // 2. Eight chamfered cedar corner posts on stone shoes, enclosed balustrades & lattice spandrels
  const postR = 1.24;
  for (let i = 0; i < 8; i++) {
    const [px, pz] = octPoint(postR, i);
    const yaw = Math.atan2(px, pz);
    gBox(root, [px, 0.365, pz], [0.155, 0.165, 0.155], m.stoneLight, hd, 0.01).rotation.y = yaw;
    if (detail) box(root, [px, 0.445, pz], [0.132, 0.022, 0.132], m.iron).rotation.y = yaw;
    gBox(root, [px, 1.26, pz], [0.112, 1.66, 0.112], m.primary, hd, 0.014).rotation.y = yaw;
    box(root, [px, 2.13, pz], [0.16, 0.075, 0.16], m.woodDark).rotation.y = yaw;

    const [nx, nz] = octPoint(postR, (i + 1) % 8);
    const mx = (px + nx) * 0.5;
    const mz = (pz + nz) * 0.5;
    const bayRotY = Math.atan2(-(nz - pz), nx - px);
    const bayLen = Math.hypot(nx - px, nz - pz);

    gBox(root, [mx, 2.12, mz], [bayLen + 0.04, 0.11, 0.105], m.woodDark, hd, 0.01).rotation.y = bayRotY;
    addTrellisLattice(root, { pos: [mx, 1.94, mz], width: bayLen - 0.08, height: 0.24, thickness: 0.045, cellsX: 3, pattern: 'diamond', frameMat: m.woodDark, lathMat: m.cedar, hd: false, rotY: bayRotY });
    if (detail) {
      const ux = (nx - px) / bayLen;
      const uz = (nz - pz) / bayLen;
      gStrut(root, [px + ux * 0.05, 1.66, pz + uz * 0.05], [px + ux * 0.25, 2.08, pz + uz * 0.25], 0.028, m.woodDark, hd, 8, 5);
      gStrut(root, [nx - ux * 0.05, 1.66, nz - uz * 0.05], [nx - ux * 0.25, 2.08, nz - uz * 0.25], 0.028, m.woodDark, hd, 8, 5);
    }

    if (i !== 5) {
      gBox(root, [mx, 0.48, mz], [bayLen - 0.07, 0.34, 0.068], m.cedar, hd, 0.008).rotation.y = bayRotY;
      box(root, [mx, 0.655, mz], [bayLen - 0.05, 0.044, 0.095], m.woodDark).rotation.y = bayRotY;
      if (railings) {
        gBox(root, [mx, 1.03, mz], [bayLen - 0.05, 0.056, 0.092], m.primary, hd, 0.01).rotation.y = bayRotY;
        const bCount = detail ? 5 : 3;
        for (let b = 0; b < bCount; b++) {
          const t = (b + 1) / (bCount + 1);
          box(root, [px + (nx - px) * t, 0.84, pz + (nz - pz) * t], [0.032, 0.36, 0.032], m.cedar).rotation.y = bayRotY;
        }
      }
    }
  }

  // 3. Sealed ceiling deck, underside radial rafters, tiered shingle roof, copper hip strips & cupola
  addOctDrum(root, 2.21, 1.66, 1.68, 0.095, m.woodDark);
  addOctDrum(root, 2.155, 1.26, 1.26, 0.03, m.cedar);
  gCyl(root, [0, 2.135, 0], 0.14, 0.16, 0.04, m.iron, hd, 14, 6);
  for (let i = 0; i < 8; i++) {
    const [cx, cz] = octPoint(1.56, i);
    gStrut(root, [0, 2.14, 0], [cx, 2.14, cz], 0.026, m.woodDark, hd, 8, 4);
  }

  // Stepped overlapping cedar shingle roof tiers (distinct outward shingle lip per course -> zero coplanar overlap)
  const tiers = hd ? 6 : 4;
  const tierH = 0.78 / tiers;
  for (let t = 0; t < tiers; t++) {
    const f0 = t / tiers;
    const f1 = (t + 1) / tiers;
    const rBot = 1.66 - f0 * 1.24 + 0.032;
    const rTop = 1.66 - f1 * 1.24 - 0.008;
    addOctDrum(root, 2.255 + (t + 0.5) * tierH, rTop, rBot, tierH + 0.004, t % 2 === 0 ? m.primary : m.cedar);
  }
  for (let i = 0; i < 8; i++) {
    const [hx0, hz0] = octPoint(1.66, i);
    const [hx1, hz1] = octPoint(0.38, i);
    gStrut(root, [hx0, 2.27, hz0], [hx1, 3.04, hz1], 0.028, m.accent, hd, 10, 5);
  }

  let vaneBaseY = 3.11;
  if (cupola) {
    addOctDrum(root, 3.09, 0.40, 0.42, 0.24, m.primary);
    if (detail) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        box(root, [Math.cos(a) * 0.38, 3.11, Math.sin(a) * 0.38], [0.02, 0.12, 0.17], m.woodDark).rotation.y = -a;
      }
    }
    addOctDrum(root, 3.24, 0.48, 0.50, 0.045, m.woodDark);
    addOctDrum(root, 3.33, 0.07, 0.49, 0.17, m.cedar);
    gCone(root, [0, 3.43, 0], 0.11, 0.08, m.accent, hd, 8, 8);
    vaneBaseY = 3.45;
  } else {
    addOctDrum(root, 3.06, 0.12, 0.44, 0.12, m.accent);
  }

  // 4. Rigged rotating copper Weathervane & Detachable HangingLantern
  const vane = createHingeOnFrame(root, 'Weathervane', localFrame({ x: 0, y: vaneBaseY, z: 0 }), { axis: 'y', range: [-180, 180] }).group;
  gCyl(vane, [0, 0.14, 0], 0.015, 0.022, 0.32, m.accent, hd, 12, 6);
  gSphere(vane, [0, 0.23, 0], 0.065, m.accent, hd, 12, 6);
  gCyl(vane, [0, 0.12, 0], 0.008, 0.008, 0.30, m.iron, hd, 8, 5).rotation.z = Math.PI / 2;
  gCyl(vane, [0, 0.12, 0], 0.008, 0.008, 0.30, m.iron, hd, 8, 5).rotation.x = Math.PI / 2;
  gCyl(vane, [0, 0.24, 0], 0.011, 0.011, 0.52, m.accent, hd, 10, 5).rotation.z = Math.PI / 2;
  gCone(vane, [0.27, 0.24, 0], 0.036, 0.11, m.accent, hd, 8, 5).rotation.z = -Math.PI / 2;
  gBox(vane, [-0.23, 0.24, 0], [0.11, 0.085, 0.016], m.accent, hd, 0.004);
  mergeStaticParts(vane, { tone: 0.2, seed: 102 });

  const lantern = group(root, 'HangingLantern', [0, 2.13, 0]);
  gCyl(lantern, [0, -0.14, 0], 0.012, 0.012, 0.29, m.iron, hd, 10, 5);
  gCone(lantern, [0, -0.29, 0], 0.15, 0.11, m.accent, hd, 6, 6);
  gCyl(lantern, [0, -0.43, 0], 0.092, 0.082, 0.18, m.glow, hd, 6, 6);
  gCyl(lantern, [0, -0.53, 0], 0.105, 0.065, 0.045, m.iron, hd, 6, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    gStrut(lantern, [Math.cos(a) * 0.11, -0.33, Math.sin(a) * 0.11], [Math.cos(a) * 0.095, -0.52, Math.sin(a) * 0.095], 0.009, m.iron, hd, 6, 4);
  }
  mergeStaticParts(lantern, { tone: 0.18, seed: 103 });

  finalizeGardenModel(root, ['Weathervane', 'HangingLantern'], tone, 101);
  root.animations = [makeGardenClip(root, 'Breeze Weathervane', 4.0, [{ node: 'Weathervane', prop: 'rotation', axis: 'y', values: [0, 55, -40, 25, 0] }])];
}

/** GS-02: Arched Cedar Rose Arbor */
export function buildArchedRoseArbor(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('arched-rose-arbor', p, rawParams, 'english-cottage', false);
  const benches = resolved.benches !== false;

  for (const sx of [-1, 1]) {
    addStonePlinth(root, { pos: [sx * 0.90, 0, 0], width: 0.28, depth: 1.06, height: 0.10, stoneMat: m.stone, capMat: m.stoneLight, hd, steps: 1 });
    for (const sz of [-1, 1]) gBox(root, [sx * 0.90, 1.04, sz * 0.42], [0.105, 1.90, 0.105], m.primary, hd, 0.012);
    addTrellisLattice(root, { pos: [sx * 0.90, 1.08, 0], width: 0.78, height: 1.72, thickness: 0.055, cellsX: 4, pattern: 'diamond', frameMat: m.woodDark, lathMat: m.cedar, hd: false, rotY: Math.PI / 2 });
    if (benches) {
      gBox(root, [sx * 0.74, 0.44, 0], [0.36, 0.05, 0.86], m.cedar, hd, 0.008);
      for (const sz of [-0.36, 0.36]) {
        box(root, [sx * 0.62, 0.22, sz], [0.075, 0.44, 0.075], m.woodDark);
        box(root, [sx * 0.76, 0.38, sz], [0.30, 0.05, 0.055], m.woodDark);
      }
      if (detail) box(root, [sx * 0.84, 0.76, 0], [0.036, 0.18, 0.78], m.primary);
    }
  }

  const archPts = (z: number): Point[] =>
    Array.from({ length: 11 }, (_, i) => {
      const a = Math.PI - (i / 10) * Math.PI;
      return [Math.cos(a) * 0.90, 1.88 + Math.sin(a) * 0.64, z] as Point;
    });
  for (const az of [-0.42, 0, 0.42]) addCurvedTube(root, { points: archPts(az), radius: az === 0 ? 0.044 : 0.052, mat: m.primary, hd, tubularSegsHd: 20, radialSegsHd: 7, endCaps: true });
  const purlinAngles = [0.22, 0.42, 0.64, 0.86, 1.08, 1.32, 1.57, 1.82, 2.06, 2.28, 2.50, 2.72, 2.92];
  for (let i = 0; i < purlinAngles.length; i++) {
    if (!detail && i % 2 === 1) continue;
    const a = purlinAngles[i] ?? 1.57;
    box(root, [Math.cos(a) * 0.93, 1.88 + Math.sin(a) * 0.67, 0], [0.042, 0.048, 1.12], m.woodDark).rotation.z = a - Math.PI / 2;
  }

  addVineSpiral(root, { pos: [-0.90, 0.12, 0.42], height: 1.72, bottomRadius: 0.078, topRadius: 0.072, turns: 1.5, stemMat: m.woodDark, leafMat: m.foliage, blossomMat: m.accent, hd, leafCount: detail ? 6 : 4, seed: 21 });
  addVineSpiral(root, { pos: [0.90, 0.12, -0.42], height: 1.72, bottomRadius: 0.078, topRadius: 0.072, turns: 1.5, stemMat: m.woodDark, leafMat: m.foliage, blossomMat: m.accent, hd, leafCount: detail ? 6 : 4, seed: 29 });

  const vineCrown = createHingeOnFrame(root, 'RoseVineCanopy', localFrame({ x: 0, y: 2.50, z: 0 }), { axis: 'x', range: [-8, 8] }).group;
  addFoliageCluster(vineCrown, { pos: [-0.46, -0.08, 0.16], radius: 0.20, scale: [1.3, 0.75, 1.0], count: 4, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 201 });
  addFoliageCluster(vineCrown, { pos: [0.46, -0.08, -0.14], radius: 0.20, scale: [1.3, 0.75, 1.0], count: 4, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 202 });
  addFoliageCluster(vineCrown, { pos: [0, 0.05, 0], radius: 0.22, scale: [1.5, 0.72, 1.1], count: 5, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 203 });
  if (detail) {
    for (const [bx, by, bz] of [[-0.44, -0.02, 0.28], [0.22, 0.10, -0.12], [0.48, -0.04, 0.06]] as const) {
      addBlossomCluster(vineCrown, { pos: [bx, by, bz], radius: 0.055, count: 5, blossomMat: m.accent, centerMat: m.brass, style: 'rosette', hd, seed: 210 });
    }
  }
  mergeStaticParts(vineCrown, { tone: 0.26, seed: 204 });

  const plaque = group(root, 'WelcomePlaque', [0, 2.48, 0.42]);
  for (const sx of [-0.18, 0.18]) gCyl(plaque, [sx, -0.09, 0], 0.008, 0.008, 0.18, m.iron, hd, 8, 5);
  gBox(plaque, [0, -0.22, 0], [0.56, 0.16, 0.032], m.woodDark, hd, 0.008);
  gBox(plaque, [0, -0.22, 0.022], [0.46, 0.10, 0.012], m.fabric, hd, 0.004);
  mergeStaticParts(plaque, { tone: 0.2, seed: 205 });

  finalizeGardenModel(root, ['RoseVineCanopy', 'WelcomePlaque'], tone, 200);
  root.animations = [makeGardenClip(root, 'Rose Breeze Sway', 3.4, [{ node: 'RoseVineCanopy', prop: 'rotation', axis: 'x', values: [0, 7, -7, 0] }])];
}

/** GS-03: Timber Garden Potting Shed */
export function buildGardenPottingShed(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('garden-potting-shed', p, rawParams, 'english-cottage', false);
  const flowerBox = resolved.flowerBox !== false;

  addStonePlinth(root, { width: 2.24, depth: 1.94, height: 0.18, stoneMat: m.stone, capMat: m.stoneLight, hd, steps: 1 });
  gBox(root, [0, 0.21, 0], [2.20, 0.06, 1.90], m.woodDark, hd, 0.008);
  gBox(root, [0, 1.06, 0], [2.12, 1.66, 1.82], m.primary, hd, 0.012);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) gBox(root, [sx * 1.055, 1.06, sz * 0.905], [0.07, 1.68, 0.07], m.woodDark, hd, 0.008);
  }
  if (detail) {
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.22;
      box(root, [x, 1.06, -0.922], [0.026, 1.62, 0.018], m.cedar);
      if (Math.abs(x) > 0.42) box(root, [x, 1.06, 0.922], [0.026, 1.62, 0.018], m.cedar);
    }
    for (let j = -3; j <= 3; j++) {
      const z = j * 0.24;
      box(root, [-1.072, 1.06, z], [0.018, 1.62, 0.026], m.cedar);
      if (Math.abs(z) > 0.34) box(root, [1.072, 1.06, z], [0.018, 1.62, 0.026], m.cedar);
    }
  }

  // Front doorway frame (+Z) + threshold step & right casement frame (+X)
  box(root, [0, 1.00, 0.918], [0.74, 1.48, 0.014], m.woodDark);
  for (const sx of [-0.39, 0.39]) gBox(root, [sx, 1.00, 0.935], [0.06, 1.54, 0.05], m.woodDark, hd, 0.006);
  gBox(root, [0, 1.76, 0.938], [0.88, 0.07, 0.062], m.woodDark, hd, 0.008);
  gBox(root, [0, 0.08, 1.04], [0.88, 0.16, 0.26], m.stoneLight, hd, 0.01);

  box(root, [1.068, 1.24, 0], [0.014, 0.56, 0.62], m.woodDark);
  for (const sz of [-0.33, 0.33]) gBox(root, [1.08, 1.24, sz], [0.045, 0.62, 0.05], m.woodDark, hd, 0.006);
  gBox(root, [1.08, 1.55, 0], [0.055, 0.055, 0.74], m.woodDark, hd, 0.006);
  gBox(root, [1.09, 0.93, 0], [0.075, 0.05, 0.76], m.woodDark, hd, 0.006);
  if (flowerBox) {
    gBox(root, [1.16, 0.80, 0], [0.22, 0.18, 0.72], m.accent, hd, 0.008);
    for (const sz of [-0.24, 0.24]) gBox(root, [1.12, 0.66, sz], [0.14, 0.12, 0.05], m.woodDark, hd, 0.005);
    addSoilMound(root, { pos: [1.16, 0.88, 0], shape: 'rect', width: 0.17, depth: 0.64, height: 0.04, mat: m.soil, hd, seed: 301 });
    addFoliageCluster(root, { pos: [1.16, 0.96, -0.18], radius: 0.085, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 302 });
    addFoliageCluster(root, { pos: [1.16, 0.96, 0.18], radius: 0.085, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 303 });
  }

  addPitchedShingleRoof(root, { pos: [0, 1.88, 0], width: 2.18, depth: 1.88, pitchDeg: 34, overhangX: 0.16, overhangZ: 0.20, courses: 5, roofMat: m.cedar, ridgeMat: m.woodDark, gableMat: m.primary, trimMat: m.accent, hd });

  // Rigged Dutch half-doors & tilting casement window
  const topDoor = createHingeOnFrame(root, 'DutchDoorTop', localFrame({ x: 0.36, y: 1.38, z: 0.952 }), { axis: 'y', range: [0, 88] }).group;
  gBox(topDoor, [-0.36, 0, 0], [0.71, 0.68, 0.036], m.accent, hd, 0.008);
  gBox(topDoor, [-0.36, 0.04, 0.022], [0.46, 0.36, 0.012], m.glass, false);
  box(topDoor, [-0.36, 0.04, 0.032], [0.024, 0.38, 0.012], m.woodDark);
  box(topDoor, [-0.36, 0.04, 0.032], [0.48, 0.024, 0.012], m.woodDark);
  gSphere(topDoor, [-0.63, -0.22, 0.038], 0.042, m.brass, hd, 10, 5);
  mergeStaticParts(topDoor, { tone: 0.2, seed: 304 });

  const botDoor = createHingeOnFrame(root, 'DutchDoorBottom', localFrame({ x: 0.36, y: 0.65, z: 0.952 }), { axis: 'y', range: [0, 82] }).group;
  gBox(botDoor, [-0.36, 0, 0], [0.71, 0.72, 0.036], m.accent, hd, 0.008);
  if (detail) for (const bx of [-0.56, -0.36, -0.16]) box(botDoor, [bx, 0, 0.022], [0.02, 0.66, 0.01], m.woodDark);
  mergeStaticParts(botDoor, { tone: 0.2, seed: 305 });

  const win = createHingeOnFrame(root, 'CasementWindow', localFrame({ x: 1.095, y: 1.52, z: 0 }), { axis: 'z', range: [0, 48] }).group;
  gBox(win, [0, -0.27, 0], [0.036, 0.54, 0.60], m.accent, hd, 0.006);
  gBox(win, [0.02, -0.27, 0], [0.012, 0.42, 0.48], m.glass, false);
  box(win, [0.028, -0.27, 0], [0.014, 0.44, 0.024], m.woodDark);
  box(win, [0.028, -0.27, 0], [0.014, 0.024, 0.50], m.woodDark);
  mergeStaticParts(win, { tone: 0.18, seed: 306 });

  const rack = group(root, 'WallToolRack', [-1.09, 1.24, 0]);
  gBox(rack, [0, 0, 0], [0.04, 0.12, 0.86], m.woodDark, hd, 0.006);
  for (const pz of [-0.30, 0, 0.30]) gCyl(rack, [-0.04, 0, pz], 0.012, 0.014, 0.07, m.iron, hd, 8, 5).rotation.z = Math.PI / 2;
  gCyl(rack, [-0.055, -0.26, -0.30], 0.014, 0.014, 0.54, m.cedar, hd, 8, 5);
  gBox(rack, [-0.055, -0.56, -0.30], [0.02, 0.16, 0.11], m.iron, hd, 0.004);
  gCyl(rack, [-0.055, -0.22, 0], 0.013, 0.013, 0.46, m.cedar, hd, 8, 5);
  gBox(rack, [-0.055, -0.47, 0], [0.024, 0.04, 0.24], m.iron, hd, 0.004);
  gCyl(rack, [-0.055, -0.10, 0.30], 0.075, 0.075, 0.045, m.fabric, hd, 12, 6).rotation.z = Math.PI / 2;
  mergeStaticParts(rack, { tone: 0.22, seed: 307 });

  finalizeGardenModel(root, ['DutchDoorTop', 'DutchDoorBottom', 'CasementWindow', 'WallToolRack'], tone, 300);
  root.animations = [
    makeGardenClip(root, 'Air Out Shed', 3.4, [
      { node: 'DutchDoorTop', prop: 'rotation', axis: 'y', values: [0, 74, 74, 0] },
      { node: 'CasementWindow', prop: 'rotation', axis: 'z', values: [0, 42, 42, 0] },
    ]),
    makeGardenClip(root, 'Open Full Door', 3.0, [
      { node: 'DutchDoorTop', prop: 'rotation', axis: 'y', values: [0, 72, 0] },
      { node: 'DutchDoorBottom', prop: 'rotation', axis: 'y', values: [0, 72, 0] },
    ]),
  ];
}

/** GS-04: Glazed Cedar Cold Frame */
export function buildColdFramePropagator(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('cold-frame-propagator', p, rawParams, 'english-cottage', false);
  const seedlingFlats = resolved.seedlingFlats !== false;

  addStonePlinth(root, { width: 1.50, depth: 0.96, height: 0.08, stoneMat: m.stone, capMat: m.stoneLight, hd, steps: 1 });
  gBox(root, [0, 0.11, 0], [1.44, 0.06, 0.90], m.woodDark, hd, 0.008);
  gBox(root, [0, 0.30, 0.42], [1.44, 0.34, 0.055], m.primary, hd, 0.008);
  gBox(root, [0, 0.44, -0.42], [1.44, 0.62, 0.055], m.primary, hd, 0.008);
  const sideShape = new T.Shape().moveTo(-0.44, 0.14).lineTo(0.44, 0.14).lineTo(0.44, 0.47).lineTo(-0.44, 0.75).closePath();
  const sideGeo = new T.ExtrudeGeometry(sideShape, { depth: 0.055, bevelEnabled: hd, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1 });
  sideGeo.rotateY(-Math.PI / 2).translate(0.0275, 0, 0);
  for (const sx of [-0.695, 0.695]) mesh(root, sideGeo.clone(), m.primary, [sx, 0, 0]);
  sideGeo.dispose();

  for (const sx of [-0.695, 0.695]) {
    gBox(root, [sx, 0.31, 0.42], [0.082, 0.38, 0.082], m.woodDark, hd, 0.008);
    gBox(root, [sx, 0.45, -0.42], [0.082, 0.66, 0.082], m.woodDark, hd, 0.008);
  }
  const slopeAngle = Math.atan2(0.28, 0.88);
  gBox(root, [0, 0.60, 0], [0.056, 0.048, 0.92], m.woodDark, hd, 0.006).rotation.x = slopeAngle;

  addSoilMound(root, { pos: [0, 0.14, 0], shape: 'rect', width: 1.32, depth: 0.78, height: 0.12, mat: m.soil, ...(detail ? { pebbleMat: m.stone } : {}), hd, seed: 401 });
  if (seedlingFlats) {
    for (const tx of [-0.42, 0, 0.42]) {
      gBox(root, [tx, 0.275, 0.02], [0.32, 0.055, 0.44], m.cedar, hd, 0.006);
      addSoilMound(root, { pos: [tx, 0.295, 0.02], shape: 'rect', width: 0.27, depth: 0.38, height: 0.03, mat: m.soil, hd, seed: 405 });
      for (const sz of [-0.10, 0.10]) {
        gCyl(root, [tx, 0.33, sz + 0.02], 0.052, 0.038, 0.06, m.terracotta, hd, 12, 6);
        addGrassTuft(root, { pos: [tx, 0.355, sz + 0.02], radius: 0.045, height: 0.11, bladeCount: detail ? 7 : 5, mat: m.accent, tipMat: m.foliage, hd, seed: 410 });
      }
    }
  }

  const buildLid = (name: string, cx: number, seed: number) => {
    const lid = createHingeOnFrame(root, name, localFrame({ x: cx, y: 0.765, z: -0.435 }), { axis: 'x', range: [-56, 0] }).group;
    const panel = group(lid, '', [0, 0, 0]);
    panel.rotation.x = slopeAngle;
    const len = 0.94;
    const w = 0.68;
    for (const sx of [-1, 1]) gBox(panel, [sx * (w * 0.5 - 0.03), 0.022, len * 0.5], [0.06, 0.04, len], m.cedar, hd, 0.006);
    gBox(panel, [0, 0.022, 0.03], [w - 0.08, 0.04, 0.06], m.cedar, hd, 0.006);
    gBox(panel, [0, 0.022, len - 0.03], [w - 0.08, 0.04, 0.06], m.cedar, hd, 0.006);
    gBox(panel, [0, 0.022, len * 0.5], [0.028, 0.032, len - 0.08], m.woodDark, hd, 0.004);
    box(panel, [0, 0.022, len * 0.5], [w - 0.11, 0.012, len - 0.11], m.glass);
    gBox(panel, [0, 0.052, len - 0.05], [0.14, 0.022, 0.024], m.brass, hd, 0.005);
    if (detail) gStrut(panel, [w * 0.44, 0.0, len * 0.65], [w * 0.44, -0.04, len * 0.42], 0.008, m.brass, hd, 8, 4);
    mergeStaticParts(lid, { tone: 0.2, seed });
  };
  buildLid('LeftSashLid', -0.365, 420);
  buildLid('RightSashLid', 0.365, 421);

  const therm = group(root, 'ThermometerStrip', [0.732, 0.38, 0.05]);
  gBox(therm, [0, 0, 0], [0.022, 0.28, 0.075], m.brass, hd, 0.005);
  box(therm, [0.014, 0, 0], [0.008, 0.22, 0.042], m.fabric);
  gCyl(therm, [0.02, -0.02, 0], 0.008, 0.008, 0.15, m.terracotta, hd, 8, 5);
  gSphere(therm, [0.02, -0.09, 0], 0.024, m.terracotta, hd, 10, 5);
  mergeStaticParts(therm, { tone: 0.16, seed: 422 });

  finalizeGardenModel(root, ['LeftSashLid', 'RightSashLid', 'ThermometerStrip'], tone, 400);
  root.animations = [
    makeGardenClip(root, 'Vent Cold Frame', 3.2, [
      { node: 'LeftSashLid', prop: 'rotation', axis: 'x', values: [0, -48, -48, 0] },
      { node: 'RightSashLid', prop: 'rotation', axis: 'x', values: [0, -32, -32, 0] },
    ]),
  ];
}

/** GS-05: Timber Sun Pergola */
export function buildGardenPergolaArchway(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('garden-pergola-archway', p, rawParams, 'mediterranean-terracotta', false);
  const kneeBraces = resolved.kneeBraces !== false;
  const px = 1.14;
  const pz = 0.84;

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addStonePlinth(root, { pos: [sx * px, 0, sz * pz], width: 0.44, depth: 0.44, height: 0.62, stoneMat: m.accent, capMat: m.stoneLight, hd, steps: 2 });
      gBox(root, [sx * px, 1.48, sz * pz], [0.165, 1.76, 0.165], m.primary, hd, 0.014);
      gBox(root, [sx * px, 0.65, sz * pz], [0.22, 0.06, 0.22], m.woodDark, hd, 0.008);
      if (kneeBraces) {
        gStrut(root, [sx * px, 1.84, sz * pz], [sx * (px - 0.36), 2.34, sz * pz], 0.048, m.cedar, hd, 8, 4);
        gStrut(root, [sx * px, 1.84, sz * pz], [sx * px, 2.34, sz * (pz - 0.34)], 0.048, m.cedar, hd, 8, 4);
      }
    }
  }

  for (const sz of [-1, 1]) {
    for (const off of [-0.11, 0.11]) gBox(root, [0, 2.36, sz * pz + off], [3.04, 0.16, 0.056], m.primary, hd, 0.01);
    if (detail) for (const bx of [-1.42, -0.76, 0, 0.76, 1.42]) box(root, [bx, 2.36, sz * pz], [0.05, 0.12, 0.16], m.woodDark);
  }
  for (const rx of [-1.32, -1.04, -0.78, 0.78, 1.04, 1.32]) {
    gBox(root, [rx, 2.50, 0], [0.062, 0.12, 2.40], m.woodDark, hd, 0.008);
    if (detail) for (const sz of [-1.18, 1.18]) box(root, [rx, 2.47, sz], [0.068, 0.07, 0.08], m.cedar);
  }
  for (const sz of [-0.94, 0.94]) box(root, [0, 2.52, sz], [1.62, 0.08, 0.062], m.woodDark);
  for (const sx of [-0.74, 0.74]) box(root, [sx, 2.52, 0], [0.04, 0.08, 1.92], m.cedar);

  const louverBar = createHingeOnFrame(root, 'SunshadeLouvers', localFrame({ x: 0, y: 2.56, z: 0 }), { axis: 'x', range: [-38, 38] }).group;
  gCyl(louverBar, [0, 0, 0], 0.016, 0.016, 1.54, m.iron, hd, 10, 5).rotation.z = Math.PI / 2;
  for (const lz of [-0.66, -0.44, -0.22, 0, 0.22, 0.44, 0.66]) box(louverBar, [0, 0.04, lz], [1.42, 0.022, 0.14], m.cedar);
  for (const sx of [-0.64, 0.64]) box(louverBar, [sx, 0.015, 0], [0.028, 0.028, 1.42], m.iron);
  mergeStaticParts(louverBar, { tone: 0.24, seed: 502 });

  const hooks = group(root, 'PlanterHooks', [0, 0, 0]);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const ix = sx * (px - 0.09);
      const iz = sz * pz;
      gBox(hooks, [ix, 1.72, iz], [0.022, 0.24, 0.055], m.iron, hd, 0.004);
      addCurvedTube(hooks, { points: [[ix, 1.78, iz], [ix - sx * 0.14, 1.82, iz], [ix - sx * 0.26, 1.76, iz], [ix - sx * 0.24, 1.68, iz]], radius: 0.011, mat: m.iron, hd });
      gStrut(hooks, [ix, 1.62, iz], [ix - sx * 0.18, 1.79, iz], 0.009, m.iron, hd, 8, 4);
    }
  }
  mergeStaticParts(hooks, { tone: 0.18, seed: 503 });

  finalizeGardenModel(root, ['SunshadeLouvers', 'PlanterHooks'], tone, 500);
  root.animations = [makeGardenClip(root, 'Adjust Sunshade', 3.4, [{ node: 'SunshadeLouvers', prop: 'rotation', axis: 'x', values: [0, 32, -32, 0] }])];
}
