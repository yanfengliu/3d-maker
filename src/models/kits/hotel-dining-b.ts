import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, mesh, type Finish } from '../parts';
import { hotelDiningEventsMeta } from '../expansion/meta/hotel-dining-events';
import { addFlutedTier, addSmoothUBand } from './hotel-curved-geometry';
import {
  addFramedDoor,
  finalizeHotelModel,
  hBox,
  hCyl,
  hSphere,
  hStrut,
  hTubePath,
  hotelMaterials,
  makeClip,
} from './hotel-grammar';

function resolveDining(id: string, p: Finish, rawParams?: ModelParamValues, defaultCw = 'grand-heritage', accentMetal = true) {
  const meta = hotelDiningEventsMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = hotelMaterials(p, cw, meta?.primary ?? '#4e3525', meta?.accent ?? '#a88a50', accentMetal, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** Closed watertight floor-length pleated circular banquet tablecloth (solid bottom cap at y = 0). */
function addPleatedRoundCloth(parent: T.Object3D, rTop: number, rBot: number, height: number, pleated: boolean, mat: T.Material, hd: boolean): T.Mesh {
  const segs = hd ? 108 : 40;
  const amp = pleated ? 0.024 : 0.002;
  const rings: [number, number, number][] = [
    [height, rTop - 0.02, 0],
    [height - 0.018, rTop, 0.14],
    [height * 0.62, rTop + (rBot - rTop) * 0.38, 0.60],
    [height * 0.28, rTop + (rBot - rTop) * 0.72, 0.88],
    [0, rBot, 1.0],
  ];
  const pos: number[] = [];
  const idx: number[] = [];
  const starts: number[] = [];
  for (const [ry, rr, wave] of rings) {
    starts.push(pos.length / 3);
    for (let i = 0; i < segs; i++) {
      const a = (i * Math.PI * 2) / segs;
      const rad = rr + Math.sin(a * 24) * amp * wave;
      pos.push(Math.cos(a) * rad, ry, -Math.sin(a) * rad);
    }
  }
  const topC = pos.length / 3;
  pos.push(0, height, 0);
  const botC = pos.length / 3;
  pos.push(0, 0, 0);
  for (let rIdx = 0; rIdx + 1 < rings.length; rIdx++) {
    const a0 = starts[rIdx] ?? 0;
    const b0 = starts[rIdx + 1] ?? 0;
    for (let i = 0; i < segs; i++) {
      const ni = (i + 1) % segs;
      idx.push(a0 + i, b0 + i, a0 + ni, b0 + i, b0 + ni, a0 + ni);
    }
  }
  const first = starts[0] ?? 0;
  const last = starts[rings.length - 1] ?? 0;
  for (let i = 0; i < segs; i++) {
    const ni = (i + 1) % segs;
    idx.push(topC, first + i, first + ni, botC, last + ni, last + i);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  const nonIdx = geo.toNonIndexed();
  geo.dispose();
  nonIdx.computeVertexNormals();
  return mesh(parent, nonIdx, mat, [0, 0, 0]);
}

/** Closed chamfered boat-shaped conference tabletop extrusion resting flat at yBottom. */
function addBoatSlab(parent: T.Object3D, halfLen: number, midHalfW: number, endHalfW: number, yBottom: number, height: number, mat: T.Material, hd: boolean): T.Mesh {
  const segs = hd ? 16 : 6;
  const shape = new T.Shape();
  for (let i = 0; i <= segs; i++) {
    const t = -1 + (2 * i) / segs;
    const w = endHalfW + (midHalfW - endHalfW) * Math.cos(t * Math.PI * 0.5);
    if (i === 0) shape.moveTo(t * halfLen, w);
    else shape.lineTo(t * halfLen, w);
  }
  for (let i = segs; i >= 0; i--) {
    const t = -1 + (2 * i) / segs;
    const w = endHalfW + (midHalfW - endHalfW) * Math.cos(t * Math.PI * 0.5);
    shape.lineTo(t * halfLen, -w);
  }
  shape.closePath();
  const bevel = hd ? 0.012 : 0;
  const geo = new T.ExtrudeGeometry(shape, { depth: Math.max(0.01, height - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: hd ? 2 : 1 });
  geo.rotateX(-Math.PI / 2);
  return mesh(parent, geo, mat, [0, yBottom + bevel, 0]);
}

/** HD-06: Dressed Round Banquet Table */
export function buildDressedBanquetTable(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveDining('dressed-banquet-table', p, rawParams, 'grand-heritage');
  const pleated = resolved.pleatedSkirt !== false;

  addPleatedRoundCloth(root, 0.80, 0.84, 0.76, pleated, m.linen, hd);
  hBox(root, [0, 0.766, 0], [1.08, 0.016, 1.08], m.primary, hd, 0.008).rotation.y = Math.PI / 4;
  hCyl(root, [0, 0.778, 0], 0.18, 0.21, 0.026, m.accent, hd, 20, 8);

  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const px = Math.cos(a) * 0.59;
    const pz = Math.sin(a) * 0.59;
    hCyl(root, [px, 0.774, pz], 0.135, 0.125, 0.014, m.accent, hd, 18, 8);
    hCyl(root, [px, 0.785, pz], 0.105, 0.09, 0.012, m.linen, hd, 16, 8);
    if (detail) {
      hBox(root, [px, 0.798, pz], [0.09, 0.016, 0.13], m.primary, hd, 0.004).rotation.y = -a;
      const gx = Math.cos(a + 0.20) * 0.56;
      const gz = Math.sin(a + 0.20) * 0.56;
      hCyl(root, [gx, 0.822, gz], 0.006, 0.024, 0.095, m.glass, hd, 10, 6);
      hCyl(root, [gx, 0.888, gz], 0.032, 0.022, 0.065, m.glass, hd, 12, 6);
    }
  }

  const lazy = createHingeOnFrame(root, 'LazySusan', localFrame({ x: 0, y: 0.79, z: 0 }), { axis: 'y', range: [0, 360] }).group;
  hCyl(lazy, [0, 0.016, 0], 0.34, 0.32, 0.03, m.accent, hd, 24, 10);
  hCyl(lazy, [0, 0.036, 0], 0.315, 0.315, 0.018, m.marble, hd, 24, 10);
  if (detail) {
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      hCyl(lazy, [Math.cos(a) * 0.22, 0.056, Math.sin(a) * 0.22], 0.035, 0.038, 0.024, m.linen, hd, 12, 6);
    }
  }
  const floral = group(lazy, 'FloralCenterpiece', [0, 0.044, 0]);
  hCyl(floral, [0, 0.03, 0], 0.065, 0.088, 0.06, m.accent, hd, 16, 8);
  hCyl(floral, [0, 0.12, 0], 0.036, 0.048, 0.13, m.accent, hd, 14, 7);
  hCyl(floral, [0, 0.215, 0], 0.115, 0.048, 0.075, m.accent, hd, 18, 8);
  hSphere(floral, [0, 0.30, 0], [0.28, 0.20, 0.28], m.foliage, hd);
  const blooms = detail ? 7 : 3;
  for (let i = 0; i < blooms; i++) {
    const a = (i * Math.PI * 2) / blooms;
    hSphere(floral, [Math.cos(a) * 0.11, 0.33 + (i % 2) * 0.04, Math.sin(a) * 0.11], 0.065, i % 2 === 0 ? m.linen : m.primary, hd);
  }
  mergeStaticParts(floral, { tone: 0.24, seed: 2603 });
  mergeStaticParts(lazy, { preserveNames: new Set(['FloralCenterpiece']), tone: 0.18, seed: 2602 });

  finalizeHotelModel(root, ['LazySusan', 'FloralCenterpiece'], tone, 2601);
  root.animations = [makeClip(root, 'Turntable Spin', 3.8, [{ node: 'LazySusan', prop: 'rotation', axis: 'y', values: [0, 180, 360] }])];
}

/** HD-07: Curved Bistro Dining Booth */
export function buildCurvedBistroDiningBooth(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveDining('curved-bistro-dining-booth', p, rawParams, 'art-deco-emerald');
  const tufted = resolved.channelTufted !== false;
  const cSegs = hd ? 14 : 5;

  // Stacked brass floor shoe (y = 0..0.022) + hardwood deck slab (y = 0.022..0.052) unifying booth & table cleanly
  hBox(root, [0, 0.011, 0.02], [2.20, 0.022, 1.62], m.accent, hd, 0.008);
  hBox(root, [0, 0.037, 0.02], [2.14, 0.03, 1.56], m.woodDark, hd, 0.01);

  const shell = group(root, '', [0, 0, 0]);
  shell.rotation.y = Math.PI;
  addSmoothUBand(shell, { halfW: 1.04, frontZ: 0.74, rearZ: -0.46, cornerR: 0.72, wallT: 0.44, yBottom: 0.052, height: 0.072, mat: m.accent, cornerSegs: cSegs });
  addSmoothUBand(shell, { halfW: 1.06, frontZ: 0.76, rearZ: -0.48, cornerR: 0.74, wallT: 0.48, yBottom: 0.124, height: 0.33, mat: m.primary, cornerSegs: cSegs });
  addSmoothUBand(shell, { halfW: 1.06, frontZ: 0.76, rearZ: -0.44, cornerR: 0.74, wallT: 0.21, yBottom: 0.454, height: 0.56, mat: m.primary, cornerSegs: cSegs });
  if (tufted && detail) {
    addFlutedTier(shell, { halfW: 1.058, frontZ: 0.758, rearZ: -0.42, cornerR: 0.738, yBottom: 0.47, height: 0.52, reeds: hd ? 32 : 12, amplitude: 0.016, mat: m.primary });
  }

  const tz = 0.24;
  hCyl(root, [0, 0.076, tz], 0.22, 0.26, 0.05, m.accent, hd, 20, 8);
  hCyl(root, [0, 0.39, tz], 0.044, 0.058, 0.64, m.accent, hd, 16, 8);
  hCyl(root, [0, 0.70, tz], 0.14, 0.052, 0.045, m.accent, hd, 16, 8);

  const top = createHingeOnFrame(root, 'BistroTableTop', localFrame({ x: 0, y: 0.722, z: tz }), { axis: 'y', range: [0, 360] }).group;
  hCyl(top, [0, 0.014, 0], 0.445, 0.43, 0.026, m.accent, hd, 26, 12);
  hCyl(top, [0, 0.032, 0], 0.43, 0.43, 0.024, m.marble, hd, 26, 12);

  const decor = group(top, 'TableVaseAndMenu', [0, 0.044, 0]);
  hCyl(decor, [-0.08, 0.075, -0.04], 0.022, 0.034, 0.15, m.accent, hd, 14, 7);
  hStrut(decor, [-0.08, 0.14, -0.04], [-0.05, 0.25, -0.02], 0.006, m.foliage, hd);
  hSphere(decor, [-0.05, 0.25, -0.02], [0.07, 0.05, 0.07], m.foliage, hd);
  hBox(decor, [0.11, 0.095, -0.04], [0.14, 0.19, 0.022], m.woodDark, hd, 0.005).rotation.x = -0.18;
  if (detail) {
    for (const cx of [-0.20, 0.18]) {
      hCyl(decor, [cx, 0.01, 0.16], 0.055, 0.045, 0.012, m.linen, hd, 12, 6);
      hCyl(decor, [cx, 0.038, 0.16], 0.032, 0.026, 0.048, m.linen, hd, 12, 6);
    }
  }
  mergeStaticParts(decor, { tone: 0.22, seed: 2703 });
  mergeStaticParts(top, { preserveNames: new Set(['TableVaseAndMenu']), tone: 0.16, seed: 2702 });

  finalizeHotelModel(root, ['BistroTableTop', 'TableVaseAndMenu'], tone, 2701);
  root.animations = [makeClip(root, 'Bistro Spin', 3.8, [{ node: 'BistroTableTop', prop: 'rotation', axis: 'y', values: [0, 180, 360] }])];
}

/** HD-08: Executive Conference Table */
export function buildExecutiveBoardroomTable(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveDining('executive-boardroom-table', p, rawParams, 'grand-heritage');
  const inlay = resolved.travertineInlay !== false;

  for (const s of [-1, 1]) {
    const px = s * 0.88;
    hBox(root, [px, 0.032, 0], [0.46, 0.064, 0.72], m.accent, hd, 0.012);
    hBox(root, [px, 0.38, 0], [0.36, 0.64, 0.60], m.primary, hd, 0.016);
    hBox(root, [px, 0.695, 0], [0.42, 0.032, 0.66], m.accent, hd, 0.008);
    if (detail) {
      for (let i = -2; i <= 2; i++) hCyl(root, [px + s * 0.186, 0.38, i * 0.10], 0.016, 0.016, 0.56, m.woodLight, hd, 8, 5);
    }
  }
  hBox(root, [0, 0.24, 0], [1.46, 0.12, 0.22], m.woodDark, hd, 0.01);
  hBox(root, [0, 0.675, 0], [2.42, 0.07, 0.82], m.woodDark, hd, 0.01);
  addBoatSlab(root, 1.52, 0.64, 0.44, 0.71, 0.07, m.primary, hd);
  if (inlay) hBox(root, [0, 0.785, 0], [2.24, 0.018, 0.34], m.marble, hd, 0.006);
  hBox(root, [0, 0.79, 0], [0.92, 0.018, 0.22], m.accent, hd, 0.005);
  hBox(root, [0, 0.795, 0], [0.84, 0.014, 0.16], m.metalDark, hd, 0.003);

  const addPowerHatch = (name: string, hx: number, seed: number) => {
    const hatch = createHingeOnFrame(root, name, localFrame({ x: hx, y: 0.804, z: -0.075 }), { axis: 'x', range: [-78, 0] }).group;
    hBox(hatch, [0, 0.008, 0.075], [0.38, 0.016, 0.15], m.accent, hd, 0.004);
    if (detail) box(hatch, [0, 0.018, 0.125], [0.10, 0.008, 0.014], m.woodDark);
    mergeStaticParts(hatch, { tone: 0.15, seed });
  };
  addPowerHatch('PowerHatchL', -0.21, 2802);
  addPowerHatch('PowerHatchR', 0.21, 2803);

  const phone = group(root, 'ConferencePhone', [0, 0.785, 0]);
  hCyl(phone, [0, 0.022, 0.28], 0.085, 0.10, 0.04, m.metalDark, hd, 14, 7);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + Math.PI / 6;
    hBox(phone, [Math.cos(a) * 0.095, 0.016, 0.28 + Math.sin(a) * 0.095], [0.13, 0.024, 0.055], m.metalDark, hd, 0.006).rotation.y = -a;
  }
  hCyl(phone, [0, 0.044, 0.28], 0.048, 0.052, 0.012, m.accent, hd, 12, 6);
  if (detail) {
    for (const [fx, fz] of [[-0.95, 0.36], [0.95, 0.36], [-0.95, -0.36], [0.95, -0.36]] as const) {
      hBox(phone, [fx, 0.01, fz], [0.24, 0.018, 0.18], m.leather, hd, 0.004);
      box(phone, [fx + 0.02, 0.022, fz], [0.18, 0.008, 0.14], m.linen);
    }
  }
  mergeStaticParts(phone, { tone: 0.2, seed: 2804 });

  finalizeHotelModel(root, ['PowerHatchL', 'PowerHatchR', 'ConferencePhone'], tone, 2801);
  root.animations = [
    makeClip(root, 'Power Bay Open', 3.0, [
      { node: 'PowerHatchL', prop: 'rotation', axis: 'x', values: [0, -70, -70, 0] },
      { node: 'PowerHatchR', prop: 'rotation', axis: 'x', values: [0, -70, -70, 0] },
    ]),
  ];
}

/** HD-09: Architectural Speaker Lectern */
export function buildBallroomSpeakerLectern(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveDining('ballroom-speaker-lectern', p, rawParams, 'grand-heritage');
  const lightBar = resolved.frontLightBar !== false;

  hBox(root, [0, 0.032, 0], [0.74, 0.064, 0.60], m.accent, hd, 0.01);
  hBox(root, [0, 0.08, 0], [0.68, 0.036, 0.54], m.woodDark, hd, 0.008);
  hBox(root, [0, 0.59, 0.02], [0.58, 0.98, 0.42], m.primary, hd, 0.014);
  hBox(root, [0, 0.60, 0.242], [0.50, 0.86, 0.026], m.woodDark, hd, 0.008);
  if (detail) {
    for (let i = -4; i <= 4; i++) box(root, [i * 0.048, 0.56, 0.26], [0.022, 0.62, 0.016], m.woodLight);
  }
  if (lightBar) {
    hBox(root, [0, 0.94, 0.264], [0.46, 0.032, 0.018], m.accent, hd, 0.004);
    box(root, [0, 0.94, 0.276], [0.40, 0.014, 0.01], m.glow);
  }
  hBox(root, [0, 1.12, 0], [0.78, 0.052, 0.56], m.primary, hd, 0.012).rotation.x = -0.22;
  hBox(root, [0, 1.072, -0.26], [0.74, 0.038, 0.026], m.accent, hd, 0.005);
  hBox(root, [-0.26, 1.15, 0.08], [0.20, 0.024, 0.20], m.accent, hd, 0.006);

  const mic = createHingeOnFrame(root, 'GooseneckMic', localFrame({ x: 0.24, y: 1.175, z: 0.14 }), { axis: 'x', range: [-26, 26] }).group;
  hCyl(mic, [0, 0.014, 0], 0.026, 0.032, 0.028, m.accent, hd, 12, 6);
  hTubePath(mic, [[0, 0.02, 0], [0, 0.14, 0.02], [-0.03, 0.22, -0.08], [-0.05, 0.21, -0.15]], 0.008, m.accent, hd);
  hSphere(mic, [-0.055, 0.208, -0.165], [0.032, 0.032, 0.05], m.metalDark, hd);
  mergeStaticParts(mic, { tone: 0.16, seed: 2902 });

  const shelf = group(root, 'StorageShelf', [0, 0.72, -0.19]);
  hBox(shelf, [0, 0, 0.16], [0.46, 0.032, 0.34], m.woodLight, hd, 0.006);
  hBox(shelf, [0, 0, -0.012], [0.48, 0.044, 0.022], m.accent, hd, 0.005);
  mergeStaticParts(shelf, { tone: 0.18, seed: 2903 });

  const carafe = group(root, 'WaterCarafe', [-0.26, 1.162, 0.08]);
  hCyl(carafe, [-0.03, 0.08, -0.02], 0.026, 0.044, 0.16, m.glass, hd, 14, 7);
  hCyl(carafe, [-0.03, 0.168, -0.02], 0.028, 0.024, 0.022, m.accent, hd, 12, 6);
  hCyl(carafe, [0.055, 0.042, 0.03], 0.028, 0.022, 0.084, m.glass, hd, 12, 6);
  mergeStaticParts(carafe, { tone: 0.18, seed: 2904 });

  finalizeHotelModel(root, ['GooseneckMic', 'StorageShelf', 'WaterCarafe'], tone, 2901);
  root.animations = [
    makeClip(root, 'Keynote Adjust', 3.0, [
      { node: 'GooseneckMic', prop: 'rotation', axis: 'x', values: [0, -20, 18, 0] },
      { node: 'StorageShelf', prop: 'position', axis: 'z', values: [0, -0.20, -0.20, 0] },
    ]),
  ];
}

/** HD-10: Host & Maître d' Podium */
export function buildRestaurantMaitreDStand(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveDining('restaurant-maitre-d-stand', p, rawParams, 'grand-heritage');
  const fluted = resolved.flutedSides !== false;

  hBox(root, [0, 0.04, 0], [0.68, 0.08, 0.56], m.accent, hd, 0.008);
  hBox(root, [0, 0.39, 0], [0.64, 0.62, 0.50], m.primary, hd, 0.012);
  hBox(root, [0, 0.88, 0.18], [0.64, 0.36, 0.14], m.primary, hd, 0.008);
  for (const s of [-1, 1]) hBox(root, [s * 0.29, 0.88, 0], [0.06, 0.36, 0.50], m.primary, hd, 0.008);
  hBox(root, [0, 0.88, -0.02], [0.54, 0.024, 0.38], m.woodDark, hd, 0.004);
  if (fluted && detail) {
    for (let i = -4; i <= 4; i++) box(root, [i * 0.056, 0.56, 0.26], [0.024, 0.86, 0.018], m.woodLight);
  }
  hBox(root, [0, 1.09, 0], [0.72, 0.05, 0.58], m.marble, hd, 0.012).rotation.x = -0.14;
  hBox(root, [0, 1.138, 0.275], [0.70, 0.044, 0.024], m.accent, hd, 0.005);
  hBox(root, [0, 1.132, 0.01], [0.42, 0.024, 0.30], m.linen, hd, 0.004).rotation.x = -0.14;

  const hostDoor = createHingeOnFrame(root, 'HostDoor', localFrame({ x: 0.26, y: 0.39, z: -0.258 }), { axis: 'y', range: [-92, 0] }).group;
  addFramedDoor(hostDoor, { width: 0.52, height: 0.56, thickness: 0.026, side: -1, frameMat: m.woodDark, panelMat: m.woodLight, pullMat: m.accent, hd, detail, facingZ: -1 });
  mergeStaticParts(hostDoor, { tone: 0.18, seed: 3002 });

  const cover = createHingeOnFrame(root, 'LedgerCover', localFrame({ x: 0, y: 1.168, z: 0.15 }), { axis: 'x', range: [0, 75] }).group;
  hBox(cover, [0, -0.012, -0.145], [0.44, 0.016, 0.31], m.leather, hd, 0.004).rotation.x = -0.14;
  if (detail) box(cover, [0, -0.001, -0.145], [0.16, 0.006, 0.08], m.accent).rotation.x = -0.14;
  mergeStaticParts(cover, { tone: 0.16, seed: 3003 });

  const menus = group(root, 'MenuStack', [0, 0.70, -0.08]);
  for (let i = 0; i < (detail ? 5 : 2); i++) {
    hBox(menus, [0, 0.018 + i * 0.028, 0], [0.32, 0.022, 0.24], i % 2 === 0 ? m.fabric : m.leather, hd, 0.004);
  }
  mergeStaticParts(menus, { tone: 0.22, seed: 3004 });

  finalizeHotelModel(root, ['HostDoor', 'LedgerCover', 'MenuStack'], tone, 3001);
  root.animations = [
    makeClip(root, 'Host Greeting', 3.2, [
      { node: 'LedgerCover', prop: 'rotation', axis: 'x', values: [0, 64, 64, 0] },
      { node: 'HostDoor', prop: 'rotation', axis: 'y', values: [0, -78, -78, 0] },
    ]),
  ];
}

/** HD-11: Illuminated Wine Display Cabinet */
export function buildArchitecturalWineCabinet(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveDining('architectural-wine-cabinet', p, rawParams, 'grand-heritage');
  const backlight = resolved.amberBacklight !== false;

  hBox(root, [0, 0.05, 0], [1.30, 0.10, 0.56], m.accent, hd, 0.008);
  hBox(root, [0, 0.30, 0], [1.34, 0.40, 0.58], m.primary, hd, 0.01);
  hBox(root, [0, 1.29, -0.25], [1.34, 1.58, 0.08], m.primary, hd, 0.008);
  for (const s of [-1, 1]) hBox(root, [s * 0.635, 1.29, 0], [0.07, 1.58, 0.58], m.primary, hd, 0.008);
  hBox(root, [0, 2.09, 0], [1.38, 0.06, 0.60], m.woodDark, hd, 0.01);
  hBox(root, [0, 2.15, 0], [1.42, 0.055, 0.64], m.accent, hd, 0.01);
  if (backlight) box(root, [0, 1.29, -0.195], [1.14, 1.48, 0.016], m.glow);

  const shelfYs = [0.66, 0.94, 1.22, 1.50, 1.78];
  for (const sy of shelfYs) {
    hBox(root, [0, sy, 0.02], [1.18, 0.026, 0.38], m.woodLight, hd, 0.005).rotation.x = 0.24;
    hCyl(root, [0, sy - 0.02, 0.19], 0.009, 0.009, 1.18, m.accent, hd, 10, 6).rotation.z = Math.PI / 2;
  }

  const addWineDoor = (name: string, hx: number, side: 1 | -1, range: [number, number], seed: number) => {
    const door = createHingeOnFrame(root, name, localFrame({ x: hx, y: 1.29, z: 0.305 }), { axis: 'y', range }).group;
    const w = 0.60;
    const h = 1.54;
    const cx = side * w * 0.5;
    hBox(door, [side * 0.022, 0, 0], [0.044, h, 0.03], m.accent, hd, 0.006);
    hBox(door, [side * (w - 0.022), 0, 0], [0.044, h, 0.03], m.accent, hd, 0.006);
    hBox(door, [cx, h * 0.5 - 0.022, 0], [w - 0.088, 0.044, 0.03], m.accent, hd, 0.006);
    hBox(door, [cx, -h * 0.5 + 0.022, 0], [w - 0.088, 0.044, 0.03], m.accent, hd, 0.006);
    box(door, [cx, 0, 0], [w - 0.09, h - 0.09, 0.012], m.glass);
    if (detail) {
      const pullX = side * (w - 0.05);
      hCyl(door, [pullX, -0.08, 0.032], 0.01, 0.01, 0.28, m.accent, hd, 10, 6);
      for (const dy of [-0.12, 0.12]) {
        hCyl(door, [pullX, -0.08 + dy, 0.018], 0.007, 0.007, 0.024, m.accent, hd, 8, 5).rotation.x = Math.PI / 2;
      }
    }
    mergeStaticParts(door, { tone: 0.16, seed });
  };
  addWineDoor('WineDoorL', -0.615, 1, [-95, 0], 3102);
  addWineDoor('WineDoorR', 0.615, -1, [0, 95], 3103);

  const bottles = group(root, 'WineBottles', [0, 0, 0]);
  const cols = detail ? 6 : 3;
  for (let r = 0; r < shelfYs.length; r++) {
    const sy = shelfYs[r] ?? 0.66;
    for (let c = 0; c < cols; c++) {
      const b = group(bottles, '', [-0.44 + (c * 0.88) / Math.max(1, cols - 1), sy + 0.042, 0.02]);
      b.rotation.x = Math.PI / 2 + 0.24;
      hCyl(b, [0, -0.04, 0], 0.034, 0.036, 0.18, (r + c) % 2 === 0 ? m.foliage : m.fabric, hd, 10, 6);
      hCyl(b, [0, 0.085, 0], 0.013, 0.02, 0.08, m.accent, hd, 8, 5);
    }
  }
  mergeStaticParts(bottles, { tone: 0.24, seed: 3104 });

  finalizeHotelModel(root, ['WineDoorL', 'WineDoorR', 'WineBottles'], tone, 3101);
  root.animations = [
    makeClip(root, 'Cellar Showcase', 3.2, [
      { node: 'WineDoorL', prop: 'rotation', axis: 'y', values: [0, -82, -82, 0] },
      { node: 'WineDoorR', prop: 'rotation', axis: 'y', values: [0, 82, 82, 0] },
    ]),
  ];
}
