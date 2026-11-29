import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { group, mesh, type Finish } from '../parts';
import { gardenPatioMeta } from '../expansion/meta/garden-patio';
import {
  addCurvedTube,
  addSlattedPanel,
  addTrellisLattice,
  finalizeGardenModel,
  gBox,
  gCyl,
  gSphere,
  gStrut,
  gardenMaterials,
  makeGardenClip,
  type GardenMaterials,
} from './garden-grammar';

function resolvePatio(id: string, p: Finish, raw?: ModelParamValues, cwDef = 'english-cottage', accentMetal = false) {
  const meta = gardenPatioMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, raw);
  const cw = String(resolved.colorway ?? cwDef);
  const tone = Number(resolved.tone ?? 0.34);
  const m = gardenMaterials(p, cw, meta?.primary ?? '#8c5d38', meta?.accent ?? '#547359', accentMetal, cwDef);
  return { resolved, tone, m, hd: p.hd };
}

/** Closed concave thick-walled umbrella canopy shell (watertight FrontSide top + underside). */
function addConcaveCanopy(parent: T.Object3D, r: number, h: number, y: number, mat: T.Material, hd: boolean): void {
  const t = 0.028;
  const pts = [
    new T.Vector2(0, h - t),
    new T.Vector2(0.08, h - t),
    new T.Vector2(r * 0.54, h * 0.58 - t),
    new T.Vector2(r - 0.02, -t * 0.6),
    new T.Vector2(r, 0),
    new T.Vector2(r * 0.54, h * 0.58),
    new T.Vector2(0.08, h),
    new T.Vector2(0, h),
  ];
  const geo = new T.LatheGeometry(pts, 8);
  geo.computeVertexNormals();
  mesh(parent, geo, mat, [0, y, 0]);
  if (hd) gCyl(parent, [0, y + h - 0.005, 0], 0.09, 0.11, 0.024, mat, true, 16, 8);
}

function addSwingAFrames(root: T.Group, m: GardenMaterials, hd: boolean, detail: boolean, sideTrays: boolean): void {
  const frameX = 0.96, footZ = 0.56, ridgeY = 1.84;
  const legLen = Math.hypot(footZ, ridgeY - 0.03), legTilt = Math.atan2(footZ, ridgeY - 0.03);
  gBox(root, [0, 0.025, -footZ], [frameX * 2 - 0.04, 0.04, 0.048], m.iron, hd, 0.008);

  for (const sx of [-1, 1]) {
    const x = sx * frameX;
    gBox(root, [x, 0.02, 0], [0.064, 0.04, footZ * 2 + 0.04], m.iron, hd, 0.008);
    for (const sz of [-1, 1]) {
      gBox(root, [x, 0.025, sz * footZ], [0.115, 0.05, 0.14], m.iron, hd, 0.01);
      gBox(root, [x, 0.03 + (ridgeY - 0.03) * 0.5, sz * footZ * 0.5], [0.074, legLen, 0.074], m.primary, hd, 0.01).rotation.x = -sz * legTilt;
    }
    gBox(root, [x, 0.72, 0], [0.068, 0.075, 0.76], m.primary, hd, 0.009);
    gBox(root, [x, ridgeY, 0], [0.108, 0.15, 0.18], m.iron, hd, 0.01);
    if (detail) {
      for (const sz of [-0.045, 0.045]) {
        gCyl(root, [x, ridgeY - 0.02, sz], 0.012, 0.012, 0.128, m.brass, hd, 10, 6).rotation.z = Math.PI / 2;
      }
    }
    gBox(root, [sx * (frameX - 0.155), ridgeY - 0.145, 0], [0.056, 0.35, 0.06], m.woodDark, hd, 0.008).rotation.z = sx * 0.76;
    if (sideTrays) {
      const tx = sx * (frameX + 0.13);
      gBox(root, [tx, 0.765, 0], [0.22, 0.026, 0.44], m.cedar, hd, 0.006);
      if (detail) {
        gCyl(root, [tx + sx * 0.02, 0.782, 0.1], 0.045, 0.045, 0.012, m.woodDark, hd, 14, 7);
        gCyl(root, [tx + sx * 0.02, 0.782, -0.1], 0.045, 0.045, 0.012, m.woodDark, hd, 14, 7);
      }
      for (const sz of [-0.14, 0.14]) gStrut(root, [x + sx * 0.02, 0.7, sz], [tx + sx * 0.05, 0.755, sz], 0.014, m.woodDark, hd);
    }
  }
  gBox(root, [0, ridgeY, 0], [2.16, 0.092, 0.096], m.primary, hd, 0.012);
}

function addSwingBenchNode(root: T.Group, m: GardenMaterials, hd: boolean, detail: boolean): void {
  const bench = createHingeOnFrame(root, 'SwingBench', localFrame({ x: 0, y: 1.8, z: 0 }), { axis: 'x', range: [-14, 14] }).group;
  for (const sx of [-1, 1]) {
    const hx = sx * 0.72;
    gBox(bench, [hx, 0.04, 0], [0.065, 0.12, 0.125], m.iron, hd, 0.008);
    gCyl(bench, [hx, -0.02, 0], 0.016, 0.016, 0.08, m.iron, hd, 10, 6).rotation.z = Math.PI / 2;
    for (const sz of [-1, 1]) {
      gStrut(bench, [hx, -0.02, 0], [hx, -1.07, sz * 0.24], 0.012, m.iron, hd);
      gSphere(bench, [hx, -1.07, sz * 0.24], 0.036, m.iron, hd, 10, 5);
    }
    gBox(bench, [hx, -1.09, 0.01], [0.082, 0.038, 0.58], m.primary, hd, 0.009);
    gBox(bench, [hx, -1.21, 0.23], [0.056, 0.24, 0.056], m.primary, hd, 0.007);
    gBox(bench, [hx, -1.21, -0.23], [0.056, 0.24, 0.056], m.primary, hd, 0.007);
  }
  gBox(bench, [0, -1.32, 0.245], [1.48, 0.068, 0.048], m.woodDark, hd, 0.007);
  gBox(bench, [0, -1.32, -0.245], [1.48, 0.068, 0.048], m.woodDark, hd, 0.007);
  for (const jx of [-0.46, 0, 0.46]) gBox(bench, [jx, -1.325, 0], [0.052, 0.056, 0.48], m.woodDark, hd, 0.006);
  for (let i = 0; i < 6; i++) gBox(bench, [0, -1.28, -0.21 + i * 0.084], [1.4, 0.024, 0.066], m.primary, hd, 0.005);

  const backG = group(bench, '', [0, -1.26, -0.24]);
  backG.rotation.x = -0.17;
  for (const bx of [-0.67, 0, 0.67]) gBox(backG, [bx, 0.29, -0.015], [0.058, 0.58, 0.042], m.woodDark, hd, 0.007);
  gBox(backG, [0, 0.565, 0], [1.42, 0.058, 0.048], m.primary, hd, 0.009);
  for (let i = 0; i < 5; i++) gBox(backG, [0, 0.09 + i * 0.098, 0.008], [1.32, 0.072, 0.022], m.primary, hd, 0.005);
  if (detail) gBox(backG, [0, 0.29, -0.04], [1.34, 0.04, 0.022], m.woodDark, hd, 0.004);

  gBox(bench, [0, -1.225, 0.015], [1.34, 0.082, 0.49], m.accent, hd, 0.024);
  if (detail) for (const bx of [-0.42, 0, 0.42]) gCyl(bench, [bx, -1.18, 0.08], 0.016, 0.016, 0.012, m.fabric, hd, 10, 6);

  const cushions = group(bench, 'ThrowCushions', [0, -1.07, -0.155]);
  for (const sx of [-1, 1]) {
    const pil = gBox(cushions, [sx * 0.44, 0, 0], [0.34, 0.3, 0.125], m.fabric, hd, 0.032);
    pil.rotation.set(-0.22, -sx * 0.2, sx * 0.08);
    if (detail) gSphere(cushions, [sx * 0.44, 0, 0.06], [0.028, 0.028, 0.016], m.accent, hd, 8, 5).rotation.y = -sx * 0.2;
  }
  mergeStaticParts(cushions, { tone: 0.24, seed: 103 });
  mergeStaticParts(bench, { preserveNames: new Set(['ThrowCushions']), tone: 0.26, seed: 102 });
}

function addSwingCanopyNode(root: T.Group, m: GardenMaterials, hd: boolean, detail: boolean, valance: boolean): void {
  const canopy = createHingeOnFrame(root, 'CanopyTilt', localFrame({ x: 0, y: 1.92, z: 0 }), { axis: 'x', range: [-22, 22] }).group;
  for (const sx of [-1, 1]) {
    gBox(canopy, [sx * 0.96, -0.04, 0], [0.06, 0.11, 0.11], m.iron, hd, 0.008);
    if (detail) gCyl(canopy, [sx * 1.03, -0.02, 0], 0.036, 0.036, 0.036, m.iron, hd, 12, 6).rotation.z = Math.PI / 2;
  }
  const slopeA = 0.22, slopeLen = 0.72, halfZ = Math.cos(slopeA) * slopeLen * 0.5, midY = 0.14 - Math.sin(slopeA) * slopeLen * 0.5;
  for (const sz of [-1, 1]) {
    gBox(canopy, [0, midY, sz * halfZ], [2.2, 0.036, slopeLen], m.accent, hd, 0.008).rotation.x = sz * slopeA;
    if (detail) {
      for (const sx of [-0.62, 0, 0.62]) {
        gBox(canopy, [sx, midY + 0.016, sz * halfZ], [0.024, 0.014, slopeLen - 0.04], m.accent, false).rotation.x = sz * slopeA;
      }
    }
    if (valance) {
      const ez = sz * (Math.cos(slopeA) * slopeLen - 0.01), ey = 0.14 - Math.sin(slopeA) * slopeLen - 0.045;
      gBox(canopy, [0, ey, ez], [2.2, 0.075, 0.022], m.accent, hd, 0.005);
      if (detail) {
        const lobes = hd ? 11 : 7;
        for (let i = 0; i < lobes; i++) {
          gCyl(canopy, [-1 + (i / (lobes - 1)) * 2, ey - 0.038, ez], 0.068, 0.068, 0.02, m.accent, hd, 12, 6).rotation.x = Math.PI / 2;
        }
      }
    }
  }
  gBox(canopy, [0, 0.152, 0], [2.22, 0.042, 0.072], m.accent, hd, 0.008);
  const eZ = Math.cos(slopeA) * slopeLen, eY = 0.14 - Math.sin(slopeA) * slopeLen;
  const tri = new T.Shape().moveTo(-eZ, eY).lineTo(eZ, eY).lineTo(0, 0.145).closePath();
  const gableGeo = new T.ExtrudeGeometry(tri, { depth: 0.03, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(0.015, 0, 0);
  for (const sx of [-1, 1]) {
    mesh(canopy, gableGeo.clone(), m.accent, [sx * 1.07, 0, 0]);
    if (valance) gBox(canopy, [sx * 1.09, eY - 0.045, 0], [0.022, 0.075, eZ * 2], m.accent, hd, 0.005);
  }
  gableGeo.dispose();
  for (const pz of [-0.52, -0.26, 0, 0.26, 0.52]) gBox(canopy, [0, 0.115 - Math.abs(pz) * Math.tan(slopeA), pz], [2.12, 0.03, 0.036], m.cedar, hd, 0.004);
  mergeStaticParts(canopy, { tone: 0.22, seed: 104 });
}

/** GP-01 (HERO): Canopy Garden Swing Bench */
export function buildCanopyGardenSwingBench(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('canopy-garden-swing-bench', p, rawParams, 'english-cottage', false);
  addSwingAFrames(root, m, hd, detail, resolved.sideTrays !== false);
  addSwingBenchNode(root, m, hd, detail);
  addSwingCanopyNode(root, m, hd, detail, resolved.canopyValance !== false);
  finalizeGardenModel(root, ['SwingBench', 'CanopyTilt', 'ThrowCushions'], tone, 101);
  root.animations = [
    makeGardenClip(root, 'Gentle Swing', 3.6, [
      { node: 'SwingBench', prop: 'rotation', axis: 'x', values: [0, 11, -11, 0] },
      { node: 'CanopyTilt', prop: 'rotation', axis: 'x', values: [0, -7, 6, 0] },
    ]),
    makeGardenClip(root, 'Canopy Tilt', 2.6, [{ node: 'CanopyTilt', prop: 'rotation', axis: 'x', values: [0, -18, 18, 0] }]),
  ];
}

/** GP-02: Cedar Adirondack Lounge Chair */
export function buildCedarAdirondackChair(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('cedar-adirondack-chair', p, rawParams, 'english-cottage', false);
  for (const sx of [-1, 1]) {
    gBox(root, [sx * 0.29, 0.28, 0.34], [0.056, 0.56, 0.068], m.primary, hd, 0.008);
    // Negative rotation.x slopes front (+Z, y=0.33) smoothly DOWN to rear ground heel (-Z=-0.42, y=0.04)!
    gBox(root, [sx * 0.27, 0.185, -0.04], [0.046, 0.088, Math.hypot(0.76, 0.29)], m.woodDark, hd, 0.008).rotation.x = -Math.atan2(0.29, 0.76);
    gBox(root, [sx * 0.27, 0.025, -0.4], [0.054, 0.05, 0.09], m.woodDark, hd, 0.006);
    gBox(root, [sx * 0.3, 0.37, -0.22], [0.048, 0.42, 0.058], m.primary, hd, 0.007);
    gBox(root, [sx * 0.32, 0.575, 0.06], [0.14, 0.032, 0.68], m.primary, hd, 0.008);
    if (detail) gBox(root, [sx * 0.32, 0.54, 0.29], [0.06, 0.045, 0.09], m.woodDark, hd, 0.005);
  }
  gBox(root, [0, 0.32, 0.34], [0.58, 0.075, 0.042], m.woodDark, hd, 0.007);
  gBox(root, [0, 0.1, -0.32], [0.56, 0.06, 0.042], m.woodDark, hd, 0.006);
  if (resolved.footrestLedge !== false) gBox(root, [0, 0.11, 0.34], [0.6, 0.048, 0.052], m.primary, hd, 0.006);
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    gBox(root, [0, 0.365 - t * 0.135, 0.32 - t * 0.46], [0.54, 0.024, 0.06], m.primary, hd, 0.005).rotation.x = -0.28;
  }
  const fanG = group(root, '', [0, 0.25, -0.18]);
  fanG.rotation.x = -0.34;
  for (let i = 0; i < 7; i++) {
    const f = i - 3, len = 0.72 - Math.abs(f) * 0.032;
    gBox(fanG, [f * 0.068, len * 0.5, 0], [0.062, len, 0.022], m.primary, hd, 0.005).rotation.z = -f * 0.085;
  }
  gBox(fanG, [0, 0.22, -0.025], [0.54, 0.046, 0.032], m.woodDark, hd, 0.006);
  gBox(fanG, [0, 0.52, -0.025], [0.58, 0.046, 0.032], m.woodDark, hd, 0.006);
  gBox(root, [0, 0.345, 0.12], [0.5, 0.036, 0.36], m.accent, hd, 0.012).rotation.x = -0.28;

  const cupTray = createHingeOnFrame(root, 'CupTray', localFrame({ x: 0.35, y: 0.535, z: 0.2 }), { axis: 'y', range: [0, 95] }).group;
  gCyl(cupTray, [0, 0.015, 0], 0.016, 0.016, 0.045, m.brass, hd, 10, 6);
  gBox(cupTray, [0.075, -0.005, 0], [0.17, 0.022, 0.14], m.cedar, hd, 0.006);
  gCyl(cupTray, [0.11, 0.014, 0], 0.048, 0.052, 0.018, m.woodDark, hd, 14, 7);
  if (detail) gCyl(cupTray, [0.11, 0.02, 0], 0.036, 0.036, 0.014, m.brass, hd, 12, 6);
  mergeStaticParts(cupTray, { tone: 0.22, seed: 202 });

  const pillow = group(root, 'HeadrestPillow', [0, 0.8, -0.34]);
  gCyl(pillow, [0, 0, 0], 0.068, 0.068, 0.34, m.accent, hd, 16, 8).rotation.z = Math.PI / 2;
  gBox(pillow, [0, 0, -0.05], [0.32, 0.022, 0.04], m.fabric, hd, 0.004);
  if (detail) for (const sx of [-0.17, 0.17]) gCyl(pillow, [sx, 0, 0], 0.02, 0.02, 0.024, m.fabric, hd, 10, 6).rotation.z = Math.PI / 2;
  mergeStaticParts(pillow, { tone: 0.24, seed: 203 });

  finalizeGardenModel(root, ['CupTray', 'HeadrestPillow'], tone, 201);
  root.animations = [makeGardenClip(root, 'Swing Cup Tray', 2.6, [{ node: 'CupTray', prop: 'rotation', axis: 'y', values: [0, 82, 82, 0] }])];
}

/** GP-03: Cast-Iron Garden Bistro Set */
export function buildWroughtIronBistroTable(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('wrought-iron-bistro-table', p, rawParams, 'english-cottage', false);
  const scrollApron = resolved.scrollApron !== false;
  gCyl(root, [0, 0.024, 0], 0.14, 0.16, 0.048, m.primary, hd, 16, 8);
  gCyl(root, [0, 0.38, 0], 0.036, 0.048, 0.68, m.primary, hd, 14, 7);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4, cx = Math.cos(a), cz = Math.sin(a);
    addCurvedTube(root, { points: [[cx * 0.03, 0.22, cz * 0.03], [cx * 0.18, 0.14, cz * 0.18], [cx * 0.29, 0.02, cz * 0.29]], radius: 0.018, mat: m.primary, hd });
    gSphere(root, [cx * 0.29, 0.02, cz * 0.29], 0.04, m.primary, hd, 10, 5);
    if (scrollApron) addCurvedTube(root, { points: [[cx * 0.03, 0.56, cz * 0.03], [cx * 0.18, 0.64, cz * 0.18], [cx * 0.3, 0.71, cz * 0.3]], radius: 0.013, mat: m.primary, hd });
  }
  gCyl(root, [0, 0.725, 0], 0.38, 0.38, 0.036, m.primary, hd, 24, 10);
  gCyl(root, [0, 0.746, 0], 0.34, 0.34, 0.012, m.iron, hd, 24, 10);
  if (detail) for (let i = 0; i < 6; i++) gBox(root, [0, 0.752, 0], [0.66, 0.008, 0.016], m.primary, false).rotation.y = (i * Math.PI) / 6;

  for (const sx of [-1, 1]) {
    const ch = group(root, '', [sx * 0.56, 0, 0]);
    ch.rotation.y = -sx * Math.PI * 0.5;
    for (const lx of [-0.135, 0.135]) {
      for (const lz of [-0.135, 0.135]) gCyl(ch, [lx, 0.215, lz], 0.014, 0.016, 0.43, m.primary, hd, 10, 5);
      gStrut(ch, [lx, 0.16, -0.135], [lx, 0.16, 0.135], 0.01, m.primary, hd);
    }
    gStrut(ch, [-0.135, 0.16, -0.135], [0.135, 0.16, -0.135], 0.01, m.primary, hd);
    gCyl(ch, [0, 0.44, 0], 0.21, 0.21, 0.028, m.primary, hd, 18, 8);
    gCyl(ch, [0, 0.468, 0], 0.185, 0.185, 0.032, m.accent, hd, 18, 8);
    addCurvedTube(ch, { points: [[-0.145, 0.44, -0.14], [-0.18, 0.68, -0.19], [0, 0.87, -0.21], [0.18, 0.68, -0.19], [0.145, 0.44, -0.14]], radius: 0.014, mat: m.primary, hd });
    gStrut(ch, [-0.16, 0.64, -0.185], [0.16, 0.64, -0.185], 0.01, m.primary, hd);
    if (detail) addCurvedTube(ch, { points: [[0, 0.45, -0.155], [-0.075, 0.64, -0.19], [0, 0.8, -0.2], [0.075, 0.64, -0.19], [0, 0.45, -0.155]], radius: 0.009, mat: m.primary, hd });
  }

  // Low-profile architectural bronze parasol gimbal collar & wing-nut thumbscrews
  const hub = createHingeOnFrame(root, 'ParasolHub', localFrame({ x: 0, y: 0.752, z: 0 }), { axis: 'x', range: [-24, 24] }).group;
  gCyl(hub, [0, 0.012, 0], 0.056, 0.064, 0.024, m.brass, hd, 16, 8);
  gCyl(hub, [0, 0.044, 0], 0.036, 0.04, 0.046, m.iron, hd, 14, 7);
  gCyl(hub, [0, 0.07, 0], 0.042, 0.042, 0.014, m.brass, hd, 14, 7);
  gCyl(hub, [0, 0.044, 0], 0.008, 0.008, 0.12, m.brass, hd, 8, 5).rotation.z = Math.PI / 2;
  for (const sx of [-0.06, 0.06]) gBox(hub, [sx, 0.044, 0], [0.014, 0.034, 0.012], m.brass, hd, 0.003);
  mergeStaticParts(hub, { tone: 0.18, seed: 302 });

  const tea = group(root, 'CeramicTeaSet', [0.17, 0.752, 0.12]);
  gSphere(tea, [0, 0.06, 0], [0.13, 0.11, 0.13], m.accent, hd);
  gCyl(tea, [0, 0.12, 0], 0.035, 0.042, 0.025, m.accent, hd, 12, 6);
  gSphere(tea, [0, 0.138, 0], 0.026, m.fabric, hd, 10, 5);
  addCurvedTube(tea, { points: [[-0.055, 0.04, 0], [-0.095, 0.075, 0], [-0.105, 0.11, 0]], radius: 0.011, mat: m.accent, hd });
  addCurvedTube(tea, { points: [[0.055, 0.09, 0], [0.092, 0.065, 0], [0.055, 0.03, 0]], radius: 0.009, mat: m.accent, hd });
  if (detail) {
    for (const [cx, cz] of [[-0.14, -0.22], [0.04, -0.24]] as const) {
      gCyl(tea, [cx, 0.008, cz], 0.048, 0.038, 0.014, m.fabric, hd, 12, 6);
      gCyl(tea, [cx, 0.034, cz], 0.032, 0.024, 0.042, m.accent, hd, 12, 6);
    }
  }
  mergeStaticParts(tea, { tone: 0.2, seed: 303 });

  finalizeGardenModel(root, ['ParasolHub', 'CeramicTeaSet'], tone, 301);
  root.animations = [makeGardenClip(root, 'Parasol Hub Tilt', 2.6, [{ node: 'ParasolHub', prop: 'rotation', axis: 'x', values: [0, -20, 20, 0] }])];
}

/** GP-04: Lutyens Teak Garden Bench */
export function buildSlattedTeakGardenBench(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('slatted-teak-garden-bench', p, rawParams, 'english-cottage', false);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      gBox(root, [sx * 0.72, 0.02, sz * 0.24], [0.074, 0.04, 0.074], m.iron, hd, 0.006);
      gBox(root, [sx * 0.72, 0.34, sz * 0.24], [0.068, 0.62, 0.068], m.primary, hd, 0.008);
    }
    gBox(root, [sx * 0.72, 0.28, 0], [0.044, 0.28, 0.44], m.primary, hd, 0.006);
    gBox(root, [sx * 0.74, 0.65, 0], [0.1, 0.048, 0.56], m.primary, hd, 0.012);
    gCyl(root, [sx * 0.75, 0.65, 0.28], 0.044, 0.044, 0.098, m.woodDark, hd, 14, 7).rotation.z = Math.PI / 2;
    if (detail) gBox(root, [sx * 0.72, 0.52, 0], [0.036, 0.22, 0.042], m.woodDark, hd, 0.005);
  }
  gBox(root, [0, 0.135, 0], [1.44, 0.038, 0.48], m.woodDark, hd, 0.006);
  gBox(root, [0, 0.28, -0.23], [1.44, 0.28, 0.04], m.primary, hd, 0.006);
  gBox(root, [0, 0.425, 0], [1.48, 0.044, 0.52], m.primary, hd, 0.008);
  for (let i = 0; i < 5; i++) gBox(root, [0, 0.452, -0.18 + i * 0.09], [1.38, 0.018, 0.07], m.cedar, hd, 0.004);

  addTrellisLattice(root, {
    pos: [0, 0.67, -0.24], width: 1.38, height: 0.44, thickness: 0.044, cellsX: hd ? 6 : 4, pattern: 'diamond', frameMat: m.primary, lathMat: m.woodDark, hd,
  });
  if (resolved.lutyensCrest !== false) {
    addCurvedTube(root, { points: [[-0.72, 0.87, -0.24], [-0.42, 0.9, -0.24], [0, 1.04, -0.24], [0.42, 0.9, -0.24], [0.72, 0.87, -0.24]], radius: 0.032, mat: m.primary, hd });
    // Recessed crest infill (thickness 0.022 -> front face -0.229, 11 mm clear of trellis front -0.218)
    gBox(root, [0, 0.945, -0.24], [0.54, 0.095, 0.022], m.woodDark, hd, 0.005);
  } else {
    gBox(root, [0, 0.91, -0.24], [1.48, 0.055, 0.058], m.primary, hd, 0.009);
  }

  const boxLid = createHingeOnFrame(root, 'CushionBoxLid', localFrame({ x: 0, y: 0.145, z: 0.25 }), { axis: 'x', range: [0, 75] }).group;
  addSlattedPanel(boxLid, { pos: [0, 0.13, 0.015], width: 1.36, height: 0.24, thickness: 0.032, slatCount: 3, orientation: 'horizontal', slatMat: m.cedar, frameMat: m.primary, hd });
  gCyl(boxLid, [0, 0.21, 0.042], 0.008, 0.008, 0.16, m.brass, hd, 10, 5).rotation.z = Math.PI / 2;
  mergeStaticParts(boxLid, { tone: 0.22, seed: 402 });

  const pad = group(root, 'LinenSeatPad', [0, 0.495, 0.01]);
  gBox(pad, [0, 0, 0], [1.34, 0.072, 0.47], m.accent, hd, 0.022);
  if (detail) for (const bx of [-0.42, 0, 0.42]) gCyl(pad, [bx, 0.038, 0], 0.016, 0.016, 0.012, m.woodDark, hd, 10, 6);
  mergeStaticParts(pad, { tone: 0.24, seed: 403 });

  finalizeGardenModel(root, ['CushionBoxLid', 'LinenSeatPad'], tone, 401);
  root.animations = [makeGardenClip(root, 'Open Cushion Box', 2.8, [{ node: 'CushionBoxLid', prop: 'rotation', axis: 'x', values: [0, 64, 64, 0] }])];
}

/** GP-05: Cantilever Garden Sun Umbrella */
export function buildCantileverPatioParasol(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolvePatio('cantilever-patio-parasol', p, rawParams, 'mediterranean-terracotta', true);
  const mastZ = -0.82;
  gBox(root, [0, 0.028, mastZ], [0.92, 0.056, 0.1], m.accent, hd, 0.008);
  gBox(root, [0, 0.028, mastZ], [0.1, 0.056, 0.92], m.accent, hd, 0.008);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) gBox(root, [sx * 0.25, 0.042, mastZ + sz * 0.25], [0.34, 0.076, 0.34], m.stone, hd, 0.01);

  gCyl(root, [0, 0.1, mastZ], 0.075, 0.095, 0.12, m.accent, hd, 16, 8);
  gBox(root, [0, 1.18, mastZ], [0.088, 2.18, 0.094], m.accent, hd, 0.012);
  gBox(root, [0, 1.14, mastZ + 0.068], [0.095, 0.16, 0.062], m.iron, hd, 0.008);
  gBox(root, [0, 2.04, mastZ + 0.08], [0.075, 0.1, 0.08], m.iron, hd, 0.008);
  if (detail) {
    gCyl(root, [0.065, 1.14, mastZ + 0.08], 0.01, 0.01, 0.09, m.brass, hd, 8, 5).rotation.z = Math.PI / 2;
    gBox(root, [0.11, 1.14, mastZ + 0.12], [0.022, 0.022, 0.08], m.woodDark, hd, 0.004);
  }

  // Boom extends 1.12 m forward so the r=0.94 m canopy hangs cleanly IN FRONT of the vertical mast (zero clipping!)
  const arm = createHingeOnFrame(root, 'TiltArm', localFrame({ x: 0, y: 2.04, z: mastZ + 0.11 }), { axis: 'x', range: [-16, 12] }).group;
  gCyl(arm, [0, 0, 0], 0.028, 0.028, 0.095, m.brass, hd, 10, 6).rotation.z = Math.PI / 2;
  gStrut(arm, [0, 0, 0], [0, 0.24, 1.12], 0.026, m.accent, hd);
  gStrut(arm, [0, -0.04, 0.08], [0, 0.14, 0.58], 0.015, m.iron, hd);
  gCyl(arm, [0, 0.22, 1.12], 0.048, 0.048, 0.085, m.accent, hd, 14, 7);

  const canopy = createHingeOnFrame(arm, 'ParasolCanopy', localFrame({ x: 0, y: 0.19, z: 1.12 }), { axis: 'y', range: [0, 360] }).group;
  gCyl(canopy, [0, 0.0, 0], 0.032, 0.032, 0.12, m.brass, hd, 12, 6);
  addConcaveCanopy(canopy, 0.94, 0.28, -0.2, m.primary, hd);
  gCyl(canopy, [0, -0.05, 0], 0.13, 0.15, 0.048, m.woodDark, hd, 8, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    gStrut(canopy, [0, -0.04, 0], [Math.cos(a) * 0.87, -0.19, Math.sin(a) * 0.87], 0.012, m.woodDark, hd);
    if (detail) gSphere(canopy, [Math.cos(a) * 0.935, -0.195, Math.sin(a) * 0.935], 0.03, m.brass, hd, 8, 5);
  }
  if (resolved.ventCap !== false) {
    gCyl(canopy, [0, 0.11, 0], 0.04, 0.24, 0.072, m.primary, hd, 8, 8);
    gSphere(canopy, [0, 0.16, 0], 0.052, m.brass, hd, 10, 6);
  }
  mergeStaticParts(canopy, { tone: 0.22, seed: 503 });
  mergeStaticParts(arm, { preserveNames: new Set(['ParasolCanopy']), tone: 0.18, seed: 502 });

  const weights = group(root, 'BallastWeights', [0, 0.085, mastZ]);
  for (const sx of [-0.26, 0.26]) {
    gBox(weights, [sx, 0.04, 0.26], [0.24, 0.085, 0.18], m.fabric, hd, 0.028);
    if (detail) gBox(weights, [sx, 0.086, 0.26], [0.06, 0.016, 0.16], m.woodDark, hd, 0.004);
  }
  mergeStaticParts(weights, { tone: 0.25, seed: 504 });

  finalizeGardenModel(root, ['TiltArm', 'ParasolCanopy', 'BallastWeights'], tone, 501);
  root.animations = [
    makeGardenClip(root, 'Parasol Shade Swing', 4.0, [
      { node: 'TiltArm', prop: 'rotation', axis: 'x', values: [0, -10, 8, 0] },
      { node: 'ParasolCanopy', prop: 'rotation', axis: 'y', values: [0, 120, 240, 360] },
    ]),
  ];
}
