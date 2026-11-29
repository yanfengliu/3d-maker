import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, mesh, type Finish, type Point } from '../parts';
import { gardenStructuresMeta } from '../expansion/meta/garden-structures';
import { addBlossomCluster, addFoliageCluster, addLeafFrond, addSoilMound } from './garden-botanical';
import {
  addCurvedTube,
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
  const m = gardenMaterials(p, cw, meta?.primary ?? '#875b3d', meta?.accent ?? '#4d6f4b', accentMetallic, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** GS-16: Slatted Lath Shade Pavilion */
export function buildGardenLathShadeHouse(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('garden-lath-shade-house', p, rawParams, 'english-cottage', false);
  const sideBenches = resolved.sideBenches !== false;

  // Grounded stone corner piers + solid cedar floor deck & gravel curb
  addStonePlinth(root, { width: 2.54, depth: 2.12, height: 0.10, stoneMat: m.stone, capMat: m.stoneLight, hd, steps: 1 });
  gBox(root, [0, 0.125, 0], [2.46, 0.05, 2.04], m.woodDark, hd, 0.008);

  // Corner & doorway timber posts + perimeter eaves wall plates
  const posts: [number, number][] = [
    [-1.18, -0.96], [0, -0.96], [1.18, -0.96],
    [-1.18, 0], [1.18, 0],
    [-1.18, 0.96], [-0.46, 0.96], [0.46, 0.96], [1.18, 0.96],
  ];
  for (const [px, pz] of posts) {
    gBox(root, [px, 1.00, pz], [0.095, 1.78, 0.095], m.primary, hd, 0.01);
  }
  for (const sz of [-0.96, 0.96]) gBox(root, [0, 1.88, sz], [2.48, 0.09, 0.11], m.woodDark, hd, 0.008);
  for (const sx of [-1.18, 1.18]) gBox(root, [sx, 1.88, 0], [0.11, 0.09, 2.04], m.woodDark, hd, 0.008);

  // Airy spaced lath shade walls (rear, left, right, and flanking front bays)
  addSlattedPanel(root, { pos: [0, 1.00, -0.96], width: 2.28, height: 1.66, thickness: 0.05, slatCount: detail ? 12 : 8, gapRatio: 0.34, slatMat: m.cedar, frameMat: m.woodDark, hd: false });
  for (const sx of [-1.18, 1.18]) {
    addSlattedPanel(root, { pos: [sx, 1.00, 0], width: 1.84, height: 1.66, thickness: 0.05, slatCount: detail ? 12 : 8, gapRatio: 0.34, slatMat: m.cedar, frameMat: m.woodDark, hd: false, rotY: Math.PI / 2 });
  }
  for (const fx of [-0.82, 0.82]) {
    addSlattedPanel(root, { pos: [fx, 1.00, 0.96], width: 0.66, height: 1.66, thickness: 0.05, slatCount: detail ? 12 : 8, gapRatio: 0.34, slatMat: m.cedar, frameMat: m.woodDark, hd: false });
  }

  // Pitched slatted cedar lath gable roof + closed gable triangles & rafters
  const pitch = T.MathUtils.degToRad(26);
  const rise = 1.06 * Math.tan(pitch);
  const gableShape = new T.Shape().moveTo(-1.02, 0).lineTo(1.02, 0).lineTo(0, rise).closePath();
  const gGeo = new T.ExtrudeGeometry(gableShape, { depth: 0.06, bevelEnabled: false });
  gGeo.rotateY(-Math.PI / 2).translate(0.03, 0, 0);
  for (const sx of [-1.18, 1.18]) mesh(root, gGeo.clone(), m.primary, [sx, 1.91, 0]);
  gGeo.dispose();

  const halfZ = 1.18;
  const slopeLen = halfZ / Math.cos(pitch);
  for (const rx of [-1.22, -0.61, 0, 0.61, 1.22]) {
    for (const sz of [-1, 1]) {
      const raf = box(root, [rx, 1.91 + rise - halfZ * 0.5 * Math.tan(pitch), sz * halfZ * 0.5], [0.052, 0.072, slopeLen], m.woodDark);
      raf.rotation.x = sz * pitch;
    }
  }
  gBox(root, [0, 1.94 + rise, 0], [2.68, 0.07, 0.12], m.woodDark, hd, 0.008);
  const roofSlats = detail ? 9 : 6;
  for (const sz of [-1, 1]) {
    for (let i = 0; i < roofSlats; i++) {
      const dist = 0.09 + (i / (roofSlats - 1)) * (slopeLen - 0.14);
      const ry = 1.94 + rise - dist * Math.sin(pitch) + 0.038 * Math.cos(pitch);
      const rz = sz * (dist * Math.cos(pitch) + 0.038 * Math.sin(pitch));
      const slat = box(root, [0, ry, rz], [2.66, 0.022, 0.088], i % 2 === 0 ? m.primary : m.cedar);
      slat.rotation.x = sz * pitch;
    }
  }

  // Optional slatted interior potting benches along left & right walls
  if (sideBenches) {
    for (const sx of [-0.88, 0.88]) {
      gBox(root, [sx, 0.78, -0.06], [0.48, 0.044, 1.66], m.cedar, hd, 0.008);
      for (const lz of [-0.78, 0, 0.68]) gBox(root, [sx, 0.45, lz], [0.42, 0.64, 0.06], m.woodDark, hd, 0.006);
    }
  }

  // Rigged swinging slatted BattenDoor at front right doorway jamb (+Z outward swing)
  const door = createHingeOnFrame(root, 'BattenDoor', localFrame({ x: 0.43, y: 1.00, z: 1.00 }), {
    axis: 'y',
    range: [0, 92],
  }).group;
  addSlattedPanel(door, { pos: [-0.43, 0, 0], width: 0.84, height: 1.66, thickness: 0.042, slatCount: 8, orientation: 'vertical', gapRatio: 0.24, slatMat: m.primary, frameMat: m.woodDark, hd });
  gStrut(door, [-0.08, -0.74, -0.024], [-0.78, 0.74, -0.024], 0.022, m.woodDark, hd, 8, 4);
  gBox(door, [-0.78, 0, 0.032], [0.09, 0.045, 0.025], m.iron, hd, 0.004);
  mergeStaticParts(door, { tone: 0.22, seed: 1602 });

  // Detachable fern PlantFlats resting on side benches (or neatly on floor if benches off)
  const flatY = sideBenches ? 0.805 : 0.152;
  const flats = group(root, 'PlantFlats', [0, flatY, 0]);
  for (const [fx, fz] of [[-0.88, -0.44], [-0.88, 0.26], [0.88, -0.44], [0.88, 0.26]] as const) {
    gBox(flats, [fx, 0.035, fz], [0.38, 0.07, 0.52], m.woodDark, hd, 0.006);
    addSoilMound(flats, { pos: [fx, 0.06, fz], shape: 'rect', width: 0.32, depth: 0.46, height: 0.03, mat: m.soil, hd, seed: 1610 });
    for (let k = 0; k < (detail ? 5 : 3); k++) {
      const yaw = (k / 5) * Math.PI * 2 + fx;
      addLeafFrond(flats, { pos: [fx, 0.09, fz], length: 0.22, width: 0.075, arch: 0.06, yaw, pitch: -0.35, mat: k % 2 === 0 ? m.accent : m.foliage, hd });
    }
  }
  mergeStaticParts(flats, { tone: 0.26, seed: 1603 });

  finalizeGardenModel(root, ['BattenDoor', 'PlantFlats'], tone, 1600);
  root.animations = [
    makeGardenClip(root, 'Open Shade House Door', 3.0, [
      { node: 'BattenDoor', prop: 'rotation', axis: 'y', values: [0, 82, 82, 0] },
    ]),
  ];
}

/** GS-17: Wrought-Iron Dome Pavilion */
export function buildIronGazeboBirdcageArch(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('iron-gazebo-birdcage-arch', p, rawParams, 'botanical-conservatory', true);
  const ringFrieze = resolved.ringFrieze !== false;

  // Stepped octagonal stone plinth & slate center medallion
  addStonePlinth(root, { width: 2.74, height: 0.28, stoneMat: m.stone, capMat: m.stoneLight, hd, shape: 'octagonal', steps: 2 });
  const floorDisc = mesh(root, new T.CylinderGeometry(1.10, 1.12, 0.028, 8, 1, false), m.stone, [0, 0.294, 0]);
  floorDisc.rotation.y = Math.PI / 8;

  const rPost = 1.06;
  const octPt = (r: number, i: number): [number, number] => {
    const a = ((i + 0.5) * Math.PI) / 4;
    return [Math.cos(a) * r, -Math.sin(a) * r];
  };

  // Eight paired wrought-iron column clusters + lower scroll bays + upper eaves rings
  for (let i = 0; i < 8; i++) {
    const [px, pz] = octPt(rPost, i);
    gCyl(root, [px, 0.33, pz], 0.075, 0.088, 0.09, m.primary, hd, 10, 5);
    gCyl(root, [px, 1.24, pz], 0.032, 0.036, 1.78, m.primary, hd, 8, 5);
    if (detail) {
      const a = Math.atan2(pz, px);
      gCyl(root, [px - Math.cos(a) * 0.065, 1.24, pz - Math.sin(a) * 0.065], 0.018, 0.018, 1.74, m.primary, hd, 6, 4);
      gStrut(root, [px, 0.55, pz], [px - Math.cos(a) * 0.065, 0.55, pz - Math.sin(a) * 0.065], 0.014, m.primary, hd, 6, 4);
      gStrut(root, [px, 1.82, pz], [px - Math.cos(a) * 0.065, 1.82, pz - Math.sin(a) * 0.065], 0.014, m.primary, hd, 6, 4);
    }

    // Upper eaves frieze bars + optional circular scrollwork medallions
    const [nx, nz] = octPt(rPost, (i + 1) % 8);
    const bayRotY = Math.atan2(-(nz - pz), nx - px);
    gStrut(root, [px, 2.12, pz], [nx, 2.12, nz], 0.026, m.primary, hd, 6, 4);
    gStrut(root, [px, 1.90, pz], [nx, 1.90, nz], 0.018, m.primary, hd, 6, 4);
    if (ringFrieze) {
      const rx = (px + nx) * 0.5;
      const rz = (pz + nz) * 0.5;
      const med = gTorus(root, [rx, 2.01, rz], 0.088, 0.014, m.accent, hd, 5, 12, 4, 6);
      med.rotation.y = bayRotY;
    }
    // Lower iron balustrade on 6 side bays (keeping front bay 5 and rear bay 1 open!)
    if (i !== 5 && i !== 1) {
      gStrut(root, [px, 0.86, pz], [nx, 0.86, nz], 0.020, m.primary, hd, 6, 4);
      gStrut(root, [px, 0.36, pz], [nx, 0.36, nz], 0.018, m.primary, hd, 6, 4);
      for (const frac of [0.25, 0.5, 0.75]) {
        gCyl(root, [px + (nx - px) * frac, 0.61, pz + (nz - pz) * frac], 0.011, 0.011, 0.50, m.primary, hd, 6, 4);
      }
    }

    // Sweeping birdcage dome ogee rib from corner post up to crown compression ring
    const ribPts: Point[] = Array.from({ length: 7 }, (_, k) => {
      const t = k / 6;
      const rad = rPost * Math.cos(t * Math.PI * 0.44) + 0.06 * Math.sin(t * Math.PI);
      const y = 2.12 + Math.sin(t * Math.PI * 0.52) * 0.88;
      const [rx, rz] = octPt(rad, i);
      return [rx, y, rz] as Point;
    });
    addCurvedTube(root, { points: ribPts, radius: 0.022, mat: m.primary, hd, tubularSegsHd: 12, radialSegsHd: 6, tubularSegsStd: 6, radialSegsStd: 4, endCaps: false });
  }

  // Concentric horizontal birdcage dome rings & crown compression cupola cap
  for (const [ry, rr] of [[2.38, 1.00], [2.66, 0.82], [2.88, 0.54], [3.00, 0.24]] as const) {
    gTorus(root, [0, ry, 0], rr, 0.018, m.primary, hd, 5, 16, 4, 8).rotation.x = Math.PI / 2;
  }
  gCyl(root, [0, 3.01, 0], 0.22, 0.25, 0.06, m.accent, hd, 14, 7);

  // Rigged rotating iron botanical LeafFinial crowning the birdcage dome
  const finial = createHingeOnFrame(root, 'LeafFinial', localFrame({ x: 0, y: 3.03, z: 0 }), {
    axis: 'y',
    range: [-180, 180],
  }).group;
  gCyl(finial, [0, 0.16, 0], 0.014, 0.022, 0.34, m.accent, hd, 10, 5);
  gSphere(finial, [0, 0.34, 0], [0.085, 0.11, 0.085], m.accent, hd, 12, 6);
  for (let i = 0; i < 4; i++) {
    const yaw = (i / 4) * Math.PI * 2;
    addLeafFrond(finial, { pos: [0, 0.12, 0], length: 0.20, width: 0.075, arch: 0.08, yaw, pitch: -0.45, mat: m.accent, hd });
  }
  mergeStaticParts(finial, { tone: 0.2, seed: 1702 });

  // Detachable twin circular botanical VineWreaths hung from front left & right upper arch bays
  const wreaths = group(root, 'VineWreaths', [0, 0, 0]);
  for (const bayIdx of [4, 6]) {
    const [ax, az] = octPt(rPost, bayIdx);
    const [bx, bz] = octPt(rPost, (bayIdx + 1) % 8);
    const wx = (ax + bx) * 0.5;
    const wz = (az + bz) * 0.5;
    const rotY = Math.atan2(-(bz - az), bx - ax);
    const wg = group(wreaths, '', [wx, 1.72, wz]);
    wg.rotation.y = rotY;
    gCyl(wg, [0, 0.16, 0], 0.008, 0.008, 0.08, m.iron, hd, 6, 4);
    gTorus(wg, [0, 0, 0], 0.16, 0.036, m.foliage, hd, 6, 14, 4, 8);
    if (detail) {
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + 0.4;
        const fl = addBlossomCluster(wg, { pos: [Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0.032], radius: 0.038, count: 5, blossomMat: m.blossom, style: 'rosette', hd, seed: 1710 + k });
        fl.rotation.x = Math.PI / 2;
      }
    }
  }
  mergeStaticParts(wreaths, { tone: 0.28, seed: 1703 });

  finalizeGardenModel(root, ['LeafFinial', 'VineWreaths'], tone, 1700);
  root.animations = [
    makeGardenClip(root, 'Spin Leaf Finial', 4.0, [
      { node: 'LeafFinial', prop: 'rotation', axis: 'y', values: [0, 120, 240, 360] },
    ]),
  ];
}

/** GS-18: Carved Stone Gate Pillar */
export function buildStoneGardenPillarLamp(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('stone-garden-pillar-lamp', p, rawParams, 'mediterranean-terracotta', true);
  const capScrolls = resolved.capScrolls !== false;

  // Grounded stepped chamfered limestone plinth & rusticated ashlar pillar shaft
  addStonePlinth(root, { width: 0.72, depth: 0.72, height: 0.28, stoneMat: m.stone, capMat: m.primary, hd, steps: 2 });
  gBox(root, [0, 0.86, 0], [0.50, 1.16, 0.50], m.primary, hd, 0.016);

  // Carved stone recessed panel frames on all 4 elevations
  for (const [rx, rz, rot] of [[0, 0.256, 0], [0, -0.256, 0], [0.256, 0, Math.PI / 2], [-0.256, 0, Math.PI / 2]] as const) {
    const frame = gBox(root, [rx, 0.84, rz], [0.34, 0.84, 0.022], m.stoneLight, hd, 0.008);
    frame.rotation.y = rot;
    if (detail) {
      const inner = box(root, [rx * 1.045, 0.84, rz * 1.045], [0.24, 0.70, 0.012], m.stone);
      inner.rotation.y = rot;
    }
  }

  // Overhanging stepped cornice cap & optional corner limestone scroll corbels
  gBox(root, [0, 1.48, 0], [0.60, 0.09, 0.60], m.stoneLight, hd, 0.012);
  gBox(root, [0, 1.57, 0], [0.68, 0.09, 0.68], m.primary, hd, 0.014);
  gBox(root, [0, 1.645, 0], [0.40, 0.065, 0.40], m.stoneLight, hd, 0.01);
  if (capScrolls) {
    for (const sx of [-0.24, 0.24]) {
      for (const sz of [-0.24, 0.24]) {
        gSphere(root, [sx, 1.65, sz], [0.09, 0.11, 0.09], m.stoneLight, hd, 10, 5);
      }
    }
  }

  // Recessed bronze carriage lantern crowning the limestone pillar
  gBox(root, [0, 1.70, 0], [0.26, 0.048, 0.26], m.accent, hd, 0.008);
  for (const sx of [-0.115, 0.115]) {
    for (const sz of [-0.115, 0.115]) {
      gCyl(root, [sx, 1.88, sz], 0.012, 0.012, 0.34, m.accent, hd, 8, 5);
    }
  }
  // Static glass back & side panes + warm glowing candle bulb core
  box(root, [0, 1.88, -0.108], [0.20, 0.29, 0.010], m.glass);
  for (const sx of [-0.108, 0.108]) box(root, [sx, 1.88, 0], [0.010, 0.29, 0.20], m.glass);
  gCyl(root, [0, 1.85, 0], 0.055, 0.050, 0.17, m.glow, hd, 12, 6);
  // Stepped bronze pagoda hood & spire finial
  gBox(root, [0, 2.04, 0], [0.30, 0.036, 0.30], m.accent, hd, 0.008);
  const roof = gCone(root, [0, 2.12, 0], 0.22, 0.13, m.accent, hd, 4, 4);
  roof.rotation.y = Math.PI / 4;
  gSphere(root, [0, 2.20, 0], 0.055, m.accent, hd, 12, 6);

  // Rigged front glazed bronze LanternDoor swinging cleanly outward (+Z)
  const door = createHingeOnFrame(root, 'LanternDoor', localFrame({ x: 0.115, y: 1.88, z: 0.125 }), {
    axis: 'y',
    range: [0, 95],
  }).group;
  for (const sx of [-0.012, -0.218]) gBox(door, [sx, 0, 0], [0.022, 0.30, 0.022], m.accent, hd, 0.004);
  for (const sy of [-0.14, 0.14]) gBox(door, [-0.115, sy, 0], [0.22, 0.022, 0.022], m.accent, hd, 0.004);
  box(door, [-0.115, 0, 0], [0.18, 0.25, 0.010], m.glass);
  gSphere(door, [-0.215, 0, 0.022], 0.024, m.brass, hd, 8, 5);
  mergeStaticParts(door, { tone: 0.18, seed: 1802 });

  // Detachable cast-bronze NumberPlaque on the front pier face
  const plaque = group(root, 'NumberPlaque', [0, 1.06, 0.276]);
  gBox(plaque, [0, 0, 0], [0.24, 0.16, 0.022], m.accent, hd, 0.006);
  box(plaque, [0, 0, 0.014], [0.19, 0.11, 0.008], m.iron);
  if (detail) {
    box(plaque, [-0.036, 0, 0.022], [0.022, 0.068, 0.008], m.brass);
    box(plaque, [0.032, 0, 0.022], [0.048, 0.068, 0.008], m.brass);
  }
  mergeStaticParts(plaque, { tone: 0.16, seed: 1803 });

  finalizeGardenModel(root, ['LanternDoor', 'NumberPlaque'], tone, 1800);
  root.animations = [
    makeGardenClip(root, 'Open Lantern Door', 2.8, [
      { node: 'LanternDoor', prop: 'rotation', axis: 'y', values: [0, 82, 82, 0] },
    ]),
  ];
}

/** GS-19: Timber Garden Deck Corner */
export function buildRaisedDeckPlanterCorner(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('raised-deck-planter-corner', p, rawParams, 'mediterranean-terracotta', false);
  const planterShrubs = resolved.planterShrubs !== false;

  // Grounded stone deck piers + solid dark joist rim & sealed sub-deck floor (minY = 0)
  for (const sx of [-1.26, 0, 1.26]) {
    for (const sz of [-1.14, 0, 1.14]) {
      gBox(root, [sx, 0.045, sz], [0.20, 0.09, 0.20], m.stone, hd, 0.008);
    }
  }
  gBox(root, [0, 0.14, 0], [2.76, 0.12, 2.52], m.woodDark, hd, 0.01);

  // Spaced cedar deck planks running along X across the platform
  const planks = detail ? 14 : 10;
  const stepZ = 2.56 / planks;
  for (let i = 0; i < planks; i++) {
    const pz = -1.28 + (i + 0.5) * stepZ;
    gBox(root, [0, 0.222, pz], [2.82, 0.042, stepZ - 0.016], i % 2 === 0 ? m.primary : m.cedar, hd, 0.006);
  }
  // Front right timber step riser along +Z
  gBox(root, [0.46, 0.06, 1.38], [1.46, 0.12, 0.26], m.cedar, hd, 0.01);

  // Integrated corner cedar planter box (-X, -Z corner)
  const px = -1.00;
  const pz = -0.90;
  gBox(root, [px, 0.54, pz], [0.74, 0.62, 0.72], m.primary, hd, 0.012);
  gBox(root, [px, 0.87, pz], [0.80, 0.055, 0.78], m.woodDark, hd, 0.01);
  gBox(root, [px, 0.54, pz], [0.76, 0.04, 0.74], m.accent, hd, 0.006);
  addSoilMound(root, { pos: [px, 0.88, pz], shape: 'rect', width: 0.64, depth: 0.62, height: 0.05, mat: m.soil, hd, seed: 1901 });
  if (planterShrubs) {
    addFoliageCluster(root, { pos: [px - 0.12, 1.06, pz - 0.06], radius: 0.20, scale: [1.1, 1.15, 1.1], count: detail ? 7 : 5, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 1902 });
    addFoliageCluster(root, { pos: [px + 0.16, 1.00, pz + 0.12], radius: 0.16, scale: [1.0, 0.95, 1.0], count: detail ? 6 : 4, mat: m.foliageDark, darkMat: m.foliage, hd, seed: 1903 });
  }

  // Left static cedar bench wing (base inset 3 cm inside seat overhang -> zero coplanar face at x = -1.33)
  gBox(root, [-1.04, 0.44, 0.32], [0.50, 0.40, 1.50], m.cedar, hd, 0.01);
  gBox(root, [-1.04, 0.66, 0.32], [0.58, 0.048, 1.58], m.primary, hd, 0.008);
  addSlattedPanel(root, { pos: [-1.30, 0.88, 0.32], width: 1.52, height: 0.42, thickness: 0.048, slatCount: 4, slatMat: m.primary, frameMat: m.woodDark, hd, rotY: Math.PI / 2 });

  // Rear bench hollow storage box (x in [-0.56, +1.26], z = -0.96) + backrest
  gBox(root, [0.35, 0.43, -1.21], [1.82, 0.38, 0.055], m.cedar, hd, 0.008);
  gBox(root, [0.35, 0.43, -0.70], [1.82, 0.38, 0.055], m.cedar, hd, 0.008);
  for (const bx of [-0.54, 1.24]) gBox(root, [bx, 0.43, -0.955], [0.055, 0.38, 0.50], m.cedar, hd, 0.008);
  addSlattedPanel(root, { pos: [0.35, 0.88, -1.22], width: 1.82, height: 0.42, thickness: 0.048, slatCount: 4, slatMat: m.primary, frameMat: m.woodDark, hd });

  // Rigged hinged StorageSeatLid over the rear bench compartment (lifts UP cleanly via negative X rotation)
  const lid = createHingeOnFrame(root, 'StorageSeatLid', localFrame({ x: 0.35, y: 0.64, z: -1.16 }), {
    axis: 'x',
    range: [-62, 0],
  }).group;
  for (let i = 0; i < 4; i++) {
    gBox(lid, [0, 0.024, 0.08 + i * 0.132], [1.84, 0.042, 0.118], i % 2 === 0 ? m.primary : m.cedar, hd, 0.006);
  }
  for (const sx of [-0.72, 0.72]) gBox(lid, [sx, 0.004, 0.27], [0.06, 0.022, 0.44], m.woodDark, hd, 0.004);
  mergeStaticParts(lid, { tone: 0.22, seed: 1904 });

  // Detachable outdoor FloorCushions resting on the static left bench wing
  const cushions = group(root, 'FloorCushions', [-1.02, 0.685, 0.32]);
  gBox(cushions, [0, 0.045, 0], [0.48, 0.09, 1.38], m.accent, hd, 0.024);
  for (const pz of [-0.34, 0.34]) {
    const pil = gBox(cushions, [-0.15, 0.21, pz], [0.13, 0.28, 0.36], m.fabric, hd, 0.032);
    pil.rotation.z = -0.22;
  }
  mergeStaticParts(cushions, { tone: 0.2, seed: 1905 });

  finalizeGardenModel(root, ['StorageSeatLid', 'FloorCushions'], tone, 1900);
  root.animations = [
    makeGardenClip(root, 'Open Bench Storage', 3.0, [
      { node: 'StorageSeatLid', prop: 'rotation', axis: 'x', values: [0, -54, -54, 0] },
    ]),
  ];
}

/** GS-20: Three-Bay Slatted Compost Bin */
export function buildGardenCompostBayEnclosure(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('garden-compost-bay-enclosure', p, rawParams, 'english-cottage', false);
  const compostMounds = resolved.compostMounds !== false;

  // Grounded pressure-treated perimeter curb base & solid floor deck (minY = 0)
  gBox(root, [0, 0.032, 0], [2.62, 0.064, 0.98], m.accent, hd, 0.008);

  // Eight sturdy corner & bay-divider posts dividing 3 bays (x = -1.26, -0.42, +0.42, +1.26)
  const postXs = [-1.26, -0.42, 0.42, 1.26];
  for (const px of postXs) {
    gBox(root, [px, 0.54, -0.44], [0.088, 1.02, 0.088], m.accent, hd, 0.008);
    gBox(root, [px, 0.50, 0.44], [0.088, 0.94, 0.088], m.accent, hd, 0.008);
    // Front drop-slat vertical guide cleats
    if (detail) {
      gBox(root, [px, 0.48, 0.39], [0.115, 0.86, 0.024], m.woodDark, hd, 0.004);
    }
  }

  // Aerated slatted rear wall, outer sides, and 2 interior bay dividers
  addSlattedPanel(root, { pos: [0, 0.54, -0.44], width: 2.50, height: 0.92, thickness: 0.044, slatCount: 6, gapRatio: 0.22, slatMat: m.primary, frameMat: m.woodDark, hd });
  for (const px of postXs) {
    addSlattedPanel(root, { pos: [px, 0.52, 0], width: 0.82, height: 0.88, thickness: 0.042, slatCount: 6, gapRatio: 0.22, slatMat: m.cedar, frameMat: m.woodDark, hd, rotY: Math.PI / 2 });
  }

  // Left & right bay stacked removable front drop-slats + lower fixed center bay slats
  for (const [bx, rows] of [[-0.84, 5], [0, 3], [0.84, 5]] as const) {
    for (let r = 0; r < rows; r++) {
      gBox(root, [bx, 0.14 + r * 0.155, 0.44], [0.76, 0.125, 0.032], r % 2 === 0 ? m.primary : m.cedar, hd, 0.005);
    }
  }

  // Optional 3 staged active organic compost heaps across the 3 bays
  if (compostMounds) {
    addSoilMound(root, { pos: [-0.84, 0.06, -0.02], shape: 'rect', width: 0.72, depth: 0.76, height: 0.62, mat: m.soil, hd, seed: 2001 });
    addFoliageCluster(root, { pos: [-0.84, 0.68, -0.04], radius: 0.18, scale: [1.4, 0.45, 1.3], count: 5, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 2002 });
    addSoilMound(root, { pos: [0, 0.06, -0.02], shape: 'rect', width: 0.72, depth: 0.76, height: 0.48, mat: m.soil, ...(detail ? { pebbleMat: m.woodDark } : {}), hd, seed: 2003 });
    addSoilMound(root, { pos: [0.84, 0.06, -0.02], shape: 'rect', width: 0.72, depth: 0.76, height: 0.34, mat: m.soil, hd, seed: 2004 });
  }

  // Rigged sliding FrontDropSlat in center bay (slides vertically up in side guide channels)
  const dropSlat = createHingeOnFrame(root, 'FrontDropSlat', localFrame({ x: 0, y: 0.605, z: 0.44 }), {
    type: 'slide',
    axis: 'y',
    range: [0, 0.30],
  }).group;
  gBox(dropSlat, [0, 0, 0], [0.78, 0.128, 0.034], m.primary, hd, 0.006);
  gBox(dropSlat, [0, 0, 0.024], [0.16, 0.028, 0.022], m.iron, hd, 0.004);
  mergeStaticParts(dropSlat, { tone: 0.22, seed: 2005 });

  // Rigged hinged sloped RainLid over the right finishing bay (lifts UP via negative X rotation)
  const lid = createHingeOnFrame(root, 'RainLid', localFrame({ x: 0.84, y: 1.04, z: -0.45 }), {
    axis: 'x',
    range: [-62, 0],
  }).group;
  const lidSlope = Math.atan2(0.08, 0.96);
  const lidPanel = group(lid, '', [0, 0, 0]);
  lidPanel.rotation.x = lidSlope;
  gBox(lidPanel, [0, 0.022, 0.49], [0.92, 0.044, 0.98], m.primary, hd, 0.008);
  for (const sx of [-0.34, 0.34]) {
    gBox(lidPanel, [sx, 0.048, 0.16], [0.045, 0.012, 0.24], m.iron, hd, 0.003);
  }
  gBox(lidPanel, [0, 0.056, 0.90], [0.16, 0.024, 0.026], m.iron, hd, 0.004);
  mergeStaticParts(lid, { tone: 0.22, seed: 2006 });

  // Detachable stainless & brass TemperatureProbe dial anchored solidly on center-left divider post
  const probe = group(root, 'TemperatureProbe', [-0.42, 0.97, 0.44]);
  gCyl(probe, [0, 0.08, 0], 0.009, 0.009, 0.18, m.iron, hd, 8, 5);
  const dial = gCyl(probe, [0, 0.18, 0], 0.068, 0.068, 0.028, m.brass, hd, 14, 7);
  dial.rotation.x = Math.PI / 2;
  const face = gCyl(probe, [0, 0.18, 0.014], 0.056, 0.056, 0.008, m.fabric, hd, 12, 6);
  face.rotation.x = Math.PI / 2;
  gBox(probe, [0.014, 0.19, 0.021], [0.045, 0.008, 0.006], m.terracotta, false).rotation.z = 0.55;
  mergeStaticParts(probe, { tone: 0.18, seed: 2007 });

  finalizeGardenModel(root, ['FrontDropSlat', 'RainLid', 'TemperatureProbe'], tone, 2000);
  root.animations = [
    makeGardenClip(root, 'Turn & Check Compost', 3.4, [
      { node: 'FrontDropSlat', prop: 'position', axis: 'y', values: [0, 0.28, 0.28, 0] },
      { node: 'RainLid', prop: 'rotation', axis: 'x', values: [0, -55, -55, 0] },
    ]),
  ];
}
