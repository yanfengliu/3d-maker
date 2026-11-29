import type * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish } from '../parts';
import { hotelRoomsMeta } from '../expansion/meta/hotel-rooms';
import {
  finalizeHotelModel,
  hArcSlab,
  hBox,
  hCyl,
  hSphere,
  hStrut,
  hotelMaterials,
  makeClip,
} from './hotel-grammar';

function resolveRoom(id: string, p: Finish, rawParams?: ModelParamValues, defaultCw = 'grand-heritage', accentMetal = true) {
  const meta = hotelRoomsMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = hotelMaterials(p, cw, meta?.primary ?? '#4e3525', meta?.accent ?? '#a88a50', accentMetal, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** HR-11: Tailored Lounge Sleeper Sofa */
export function buildModernSleeperSofa(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('modern-sleeper-sofa', p, rawParams, 'boutique-slate');
  const channels = resolved.channelArms !== false;

  // Grounded satin-brass architectural sled feet & lower wood chassis frame (2.14 x 0.88 x 0.94 m)
  for (const s of [-1, 1]) {
    hBox(root, [s * 0.96, 0.045, 0], [0.08, 0.09, 0.84], m.accent, hd, 0.008);
    hBox(root, [s * 0.96, 0.42, 0], [0.22, 0.56, 0.90], m.primary, hd, 0.024);
    if (channels && detail) {
      for (let i = -2; i <= 2; i++) {
        hCyl(root, [s * 1.072, 0.42, i * 0.155], 0.016, 0.016, 0.46, m.woodLight, hd, 8, 5);
      }
    }
  }
  hBox(root, [0, 0.075, -0.34], [1.96, 0.05, 0.06], m.accent, hd, 0.006);
  box(root, [0, 0.125, -0.02], [1.84, 0.07, 0.84], m.woodDark);
  // Deep upholstered solid sofa backrest wall & three plush tailored back cushions
  hBox(root, [0, 0.49, -0.35], [2.12, 0.68, 0.22], m.primary, hd, 0.024);
  for (const cx of [-0.56, 0, 0.56]) {
    const backCush = hBox(root, [cx, 0.61, -0.18], [0.54, 0.40, 0.16], m.primary, hd, 0.036);
    backCush.rotation.x = -0.14;
  }

  // Rigged pull-out sleeper seat deck sliding smoothly forward (+Z slide)
  const seat = group(root, 'PullOutSeat', [0, 0.29, 0.08]);
  box(seat, [0, -0.09, -0.02], [1.66, 0.13, 0.72], m.woodDark);
  hBox(seat, [0, -0.09, 0.35], [1.68, 0.135, 0.032], m.primary, hd, 0.008);
  for (const cx of [-0.55, 0, 0.55]) {
    hBox(seat, [cx, 0.065, 0.01], [0.54, 0.16, 0.70], m.primary, hd, 0.032);
  }
  // Satin-brass center pull-out handle bar on front trundle fascia
  const pull = hCyl(seat, [0, -0.09, 0.382], 0.009, 0.009, 0.22, m.accent, hd, 10, 6);
  pull.rotation.z = Math.PI / 2;
  mergeStaticParts(seat, { tone: 0.2, seed: 3102 });

  // Detachable corner throw cushions resting cleanly against stationary sofa arms & backrest
  const cushions = group(root, 'ThrowCushions', [0, 0.53, 0]);
  for (const s of [-1, 1]) {
    const pil = hBox(cushions, [s * 0.75, 0, -0.06], [0.16, 0.30, 0.32], m.linen, hd, 0.036);
    pil.rotation.z = -s * 0.26;
    pil.rotation.y = s * 0.35;
  }
  if (detail) {
    const bol = hCyl(cushions, [0, -0.04, -0.11], 0.075, 0.075, 0.46, m.fabric, hd, 14, 7);
    bol.rotation.z = Math.PI / 2;
  }
  mergeStaticParts(cushions, { tone: 0.24, seed: 3103 });

  finalizeHotelModel(root, ['PullOutSeat', 'ThrowCushions'], tone, 3101);
  root.animations = [
    makeClip(root, 'Sleeper Extend', 3.0, [
      { node: 'PullOutSeat', prop: 'position', axis: 'z', values: [0, 0.44, 0.44, 0] },
    ]),
  ];
}

/** HR-12: Tufted Leather End-of-Bed Bench */
export function buildTuftedFootBench(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('tufted-foot-bench', p, rawParams, 'grand-heritage');
  const lowerRack = resolved.lowerRack !== false;

  // Grounded satin-brass architectural corner leg frame & lower stretchers (1.42 x 0.56 x 0.56 m)
  for (const [lx, lz] of [[-0.67, -0.24], [0.67, -0.24], [-0.67, 0.24], [0.67, 0.24]] as const) {
    hBox(root, [lx, 0.132, lz], [0.038, 0.264, 0.038], m.accent, hd, 0.006);
  }
  for (const sz of [-0.24, 0.24]) {
    hBox(root, [0, 0.135, sz], [1.34, 0.026, 0.028], m.accent, hd, 0.005);
  }
  for (const sx of [-0.67, 0.67]) {
    hBox(root, [sx, 0.135, 0], [0.028, 0.026, 0.48], m.accent, hd, 0.005);
  }
  box(root, [-0.32, 0.135, 0], [0.028, 0.024, 0.46], m.accent);
  if (lowerRack) {
    for (let i = -2; i <= 2; i++) {
      hBox(root, [0, 0.152, i * 0.088], [1.30, 0.018, 0.052], m.woodLight, hd, 0.004);
    }
  }

  // Hollow walnut storage chest trough beneath hinged tufted bench lid (y = 0.25..0.40)
  box(root, [0, 0.264, 0], [1.34, 0.028, 0.48], m.woodDark);
  for (const sz of [-0.236, 0.236]) {
    hBox(root, [0, 0.33, sz], [1.38, 0.145, 0.032], m.primary, hd, 0.007);
  }
  for (const sx of [-0.674, 0.674]) {
    hBox(root, [sx, 0.33, 0], [0.032, 0.145, 0.50], m.primary, hd, 0.007);
  }

  // Rigged hinged lift-top button-tufted leather seat lid (lifts upward with negative X angle)
  const lid = createHingeOnFrame(root, 'StorageLid', localFrame({ x: 0, y: 0.406, z: -0.256 }), {
    axis: 'x',
    range: [-64, 0],
  }).group;
  hBox(lid, [0, 0.014, 0.256], [1.39, 0.028, 0.52], m.woodDark, hd, 0.006);
  hBox(lid, [0, 0.09, 0.256], [1.42, 0.124, 0.55], m.primary, hd, 0.036);
  hBox(lid, [0, 0.016, 0.532], [0.18, 0.016, 0.024], m.accent, hd, 0.004);
  if (detail) {
    for (let c = -2; c <= 2; c++) {
      for (const rz of [0.14, 0.37]) {
        hCyl(lid, [c * 0.25, 0.153, rz], 0.016, 0.016, 0.012, m.leather, hd, 10, 6);
      }
    }
  }
  mergeStaticParts(lid, { tone: 0.2, seed: 3202 });

  // Detachable neatly folded woven throw blanket resting cleanly on lower stationary bench rack
  const blanket = group(root, 'FoldedBlanket', [-0.32, 0.162, 0]);
  hBox(blanket, [0, 0.032, 0], [0.44, 0.062, 0.34], m.linen, hd, 0.016);
  hBox(blanket, [0, 0.078, 0], [0.42, 0.032, 0.32], m.fabric, hd, 0.012);
  if (detail) {
    box(blanket, [0, 0.056, 0.175], [0.40, 0.012, 0.01], m.accent);
  }
  mergeStaticParts(blanket, { tone: 0.24, seed: 3203 });

  finalizeHotelModel(root, ['StorageLid', 'FoldedBlanket'], tone, 3201);
  root.animations = [
    makeClip(root, 'Storage Lid Lift', 2.8, [
      { node: 'StorageLid', prop: 'rotation', axis: 'x', values: [0, -56, -56, 0] },
    ]),
  ];
}

/** HR-13: Swivel Lounge Chair & Ottoman */
export function buildBoucleChairAndOttoman(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('boucle-chair-and-ottoman', p, rawParams, 'coastal-resort');
  const piping = resolved.brassPiping !== false;

  // Grounded woven architectural rug pad unifying swivel chair & ottoman into 1 connected component
  hBox(root, [0, 0.012, 0], [1.58, 0.024, 1.04], m.marble, hd, 0.008);
  if (detail) {
    box(root, [0, 0.026, -0.49], [1.54, 0.006, 0.032], m.woodDark);
    box(root, [0, 0.026, 0.49], [1.54, 0.006, 0.032], m.woodDark);
  }

  // Stationary brushed-brass swivel pedestal base for barrel chair at [-0.32, 0.024, 0]
  hCyl(root, [-0.32, 0.044, 0], 0.24, 0.26, 0.044, m.accent, hd, 22, 10);
  hCyl(root, [-0.32, 0.125, 0], 0.046, 0.058, 0.14, m.accent, hd, 14, 7);

  // Rigged swiveling curved barrel lounge armchair facing +X toward matching ottoman (clear gap!)
  const chair = createHingeOnFrame(root, 'ChairSwivel', localFrame({ x: -0.32, y: 0.19, z: 0 }), {
    axis: 'y',
    range: [-34, 34],
  }).group;
  if (piping) {
    hCyl(chair, [0, 0.016, 0], 0.34, 0.34, 0.032, m.accent, hd, 24, 10);
  }
  hCyl(chair, [0, 0.11, 0], 0.37, 0.35, 0.17, m.primary, hd, 24, 10);
  hCyl(chair, [0, 0.23, 0], 0.34, 0.35, 0.10, m.linen, hd, 24, 10);
  // Sculpted 210-degree wraparound barrel backrest opening cleanly toward +X
  hArcSlab(chair, {
    yBottom: 0.17,
    height: 0.48,
    innerR: 0.24,
    outerR: 0.38,
    startAngle: Math.PI * 0.42,
    endAngle: Math.PI * 1.58,
    mat: m.primary,
    hd,
    segs: hd ? 22 : 9,
  });
  if (detail) {
    hArcSlab(chair, {
      yBottom: 0.635,
      height: 0.048,
      innerR: 0.25,
      outerR: 0.37,
      startAngle: Math.PI * 0.44,
      endAngle: Math.PI * 1.56,
      mat: m.linen,
      hd,
      segs: hd ? 20 : 8,
    });
  }
  mergeStaticParts(chair, { tone: 0.2, seed: 3302 });

  // Matching stationary footrest ottoman grounded on the rug pad at [+0.45, 0.024, 0]
  hCyl(root, [0.45, 0.044, 0], 0.19, 0.21, 0.044, m.accent, hd, 20, 8);
  hCyl(root, [0.45, 0.135, 0], 0.04, 0.05, 0.15, m.accent, hd, 14, 7);
  if (piping) {
    hCyl(root, [0.45, 0.215, 0], 0.24, 0.24, 0.028, m.accent, hd, 20, 8);
  }
  hCyl(root, [0.45, 0.305, 0], 0.26, 0.25, 0.16, m.primary, hd, 22, 10);
  hCyl(root, [0.45, 0.40, 0], 0.24, 0.255, 0.068, m.linen, hd, 22, 10);

  // Detachable woven lumbar accent pillow resting cleanly on stationary ottoman top
  const pillow = group(root, 'AccentPillow', [0.45, 0.46, 0]);
  const pMesh = hBox(pillow, [0, 0.03, 0], [0.16, 0.12, 0.32], m.fabric, hd, 0.032);
  pMesh.rotation.z = 0.16;
  if (detail) {
    hSphere(pillow, [0.06, 0.04, -0.14], 0.024, m.accent, hd);
    hSphere(pillow, [0.06, 0.04, 0.14], 0.024, m.accent, hd);
  }
  mergeStaticParts(pillow, { tone: 0.24, seed: 3303 });

  finalizeHotelModel(root, ['ChairSwivel', 'AccentPillow'], tone, 3301);
  root.animations = [
    makeClip(root, 'Lounge Swivel', 3.0, [
      { node: 'ChairSwivel', prop: 'rotation', axis: 'y', values: [0, 28, -28, 0] },
    ]),
  ];
}

/** HR-14: Arched Brass Cheval Floor Mirror */
export function buildArchedFloorMirror(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('arched-floor-mirror', p, rawParams, 'boutique-slate');
  const finials = resolved.crownFinials !== false;

  // Grounded weighted cheval sled feet & twin vertical brass easel posts (0.78 x 1.88 x 0.58 m)
  for (const s of [-1, 1]) {
    const px = s * 0.365;
    hBox(root, [px, 0.022, 0], [0.046, 0.044, 0.58], m.primary, hd, 0.01);
    for (const sz of [-0.285, 0.285]) {
      hCyl(root, [px, 0.03, sz], 0.026, 0.028, 0.038, m.accent, hd, 12, 6);
    }
    hCyl(root, [px, 0.72, 0], 0.018, 0.021, 1.40, m.accent, hd, 14, 7);
    hStrut(root, [px, 0.04, -0.22], [px, 0.36, 0], 0.014, m.primary, hd);
    hStrut(root, [px, 0.04, 0.22], [px, 0.36, 0], 0.014, m.primary, hd);
    const knob = hCyl(root, [px - s * 0.018, 1.04, 0], 0.022, 0.022, 0.056, m.accent, hd, 12, 6);
    knob.rotation.z = Math.PI / 2;
    if (finials) {
      hSphere(root, [px, 1.45, 0], 0.054, m.accent, hd);
    }
  }
  const crossbar = hCyl(root, [0, 0.21, 0], 0.015, 0.015, 0.74, m.primary, hd, 12, 6);
  crossbar.rotation.z = Math.PI / 2;

  // Rigged arched satin-brass dressing mirror tilting cleanly between cheval side posts
  const mirror = createHingeOnFrame(root, 'MirrorTilt', localFrame({ x: 0, y: 1.04, z: 0 }), {
    axis: 'x',
    range: [-16, 16],
  }).group;
  // Side pivot trunnions engaging stationary posts cleanly at local y = 0
  for (const s of [-1, 1]) {
    const pin = hCyl(mirror, [s * 0.33, 0, 0], 0.012, 0.012, 0.046, m.accent, hd, 10, 6);
    pin.rotation.z = Math.PI / 2;
  }
  // Rectangular lower frame + semicircular arch crown + matte back + reflective chrome glass face
  hBox(mirror, [0, -0.14, 0], [0.62, 1.18, 0.042], m.accent, hd, 0.008);
  const archFrame = hCyl(mirror, [0, 0.45, 0], 0.31, 0.31, 0.042, m.accent, hd, 24, 10);
  archFrame.rotation.x = Math.PI / 2;
  hBox(mirror, [0, -0.14, -0.02], [0.56, 1.12, 0.018], m.primary, hd, 0.005);
  const archBack = hCyl(mirror, [0, 0.45, -0.02], 0.28, 0.28, 0.018, m.primary, hd, 20, 8);
  archBack.rotation.x = Math.PI / 2;
  box(mirror, [0, -0.14, 0.024], [0.54, 1.10, 0.01], m.chrome);
  const archGlass = hCyl(mirror, [0, 0.45, 0.024], 0.27, 0.27, 0.01, m.chrome, hd, 20, 8);
  archGlass.rotation.x = Math.PI / 2;
  if (detail) {
    hSphere(mirror, [0, 0.785, 0], 0.052, m.accent, hd);
  }
  mergeStaticParts(mirror, { tone: 0.16, seed: 3402 });

  // Detachable honed-marble & brass jewelry catchall tray mounted on lower crossbar
  const tray = group(root, 'JewelryTray', [0, 0.232, 0]);
  hBox(tray, [0, 0, 0], [0.46, 0.026, 0.17], m.marble, hd, 0.006);
  for (const sz of [-0.078, 0.078]) {
    box(tray, [0, 0.02, sz], [0.46, 0.016, 0.012], m.accent);
  }
  if (detail) {
    hCyl(tray, [-0.11, 0.042, 0], 0.01, 0.026, 0.06, m.fabric, hd, 10, 6);
    hCyl(tray, [0.11, 0.036, 0], 0.028, 0.03, 0.045, m.accent, hd, 12, 6);
  }
  mergeStaticParts(tray, { tone: 0.2, seed: 3403 });

  finalizeHotelModel(root, ['MirrorTilt', 'JewelryTray'], tone, 3401);
  root.animations = [
    makeClip(root, 'Mirror Tilt', 3.0, [
      { node: 'MirrorTilt', prop: 'rotation', axis: 'x', values: [0, -14, 14, 0] },
    ]),
  ];
}

/** HR-15: Draped French Balcony Window */
export function buildDrapedFrenchWindow(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('draped-french-window', p, rawParams, 'grand-heritage');
  const muntins = resolved.muntinBars !== false;

  // Grounded deep marble threshold & wainscot apron wall + overhanging marble window sill (depth 0.58 m)
  hBox(root, [0, 0.045, 0], [1.66, 0.09, 0.58], m.marble, hd, 0.01);
  hBox(root, [0, 0.305, 0], [1.60, 0.43, 0.48], m.primary, hd, 0.01);
  if (detail) {
    hBox(root, [0, 0.305, 0.248], [1.34, 0.29, 0.018], m.woodLight, hd, 0.006);
    hBox(root, [0, 0.305, -0.248], [1.34, 0.29, 0.018], m.woodLight, hd, 0.006);
  }
  hBox(root, [0, 0.548, 0.01], [1.68, 0.056, 0.58], m.marble, hd, 0.012);

  // Tall architectural side jamb piers, crown lintel cornice, and recessed rear transom glazing
  for (const s of [-1, 1]) {
    hBox(root, [s * 0.72, 1.38, 0], [0.16, 1.62, 0.48], m.primary, hd, 0.01);
  }
  hBox(root, [0, 2.21, 0.01], [1.72, 0.14, 0.56], m.primary, hd, 0.012);
  box(root, [0, 2.288, 0.015], [1.74, 0.022, 0.58], m.accent);
  // Rear exterior weather casing frame & clear glazed rear pane for architectural depth
  box(root, [0, 1.36, -0.21], [1.30, 1.56, 0.018], m.glass);
  box(root, [0, 1.36, -0.21], [0.044, 1.56, 0.044], m.woodDark);

  // Full-width satin-brass curtain rod & wall brackets mounted above lintel
  const rod = hCyl(root, [0, 2.18, 0.31], 0.014, 0.014, 1.94, m.accent, hd, 12, 6);
  rod.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    hCyl(root, [s * 0.76, 2.18, 0.29], 0.012, 0.012, 0.08, m.accent, hd, 8, 5).rotation.x = Math.PI / 2;
    hSphere(root, [s * 0.98, 2.18, 0.31], 0.054, m.accent, hd);
  }

  // Twin outward-swinging glazed French casement window sashes
  const addSash = (name: string, hx: number, side: 1 | -1, range: [number, number], seed: number) => {
    const piv = createHingeOnFrame(root, name, localFrame({ x: hx, y: 1.35, z: 0.246 }), {
      axis: 'y',
      range,
    }).group;
    const cx = side * 0.31;
    hBox(piv, [cx, 0.745, 0], [0.62, 0.06, 0.036], m.woodDark, hd, 0.006);
    hBox(piv, [cx, -0.745, 0], [0.62, 0.06, 0.036], m.woodDark, hd, 0.006);
    hBox(piv, [side * 0.03, 0, 0], [0.06, 1.44, 0.036], m.woodDark, hd, 0.006);
    hBox(piv, [side * 0.59, 0, 0], [0.06, 1.44, 0.036], m.woodDark, hd, 0.006);
    box(piv, [cx, 0, 0], [0.51, 1.43, 0.012], m.glass);
    if (muntins && detail) {
      box(piv, [cx, 0, 0], [0.024, 1.43, 0.03], m.woodLight);
      for (const my of [-0.36, 0.36]) {
        box(piv, [cx, my, 0], [0.51, 0.024, 0.03], m.woodLight);
      }
    }
    hCyl(piv, [side * 0.58, -0.08, 0.038], 0.009, 0.009, 0.14, m.accent, hd, 10, 6);
    mergeStaticParts(piv, { tone: 0.18, seed });
  };
  addSash('WindowSashL', -0.635, 1, [-86, 0], 3502);
  addSash('WindowSashR', 0.635, -1, [0, 86], 3503);

  // Detachable floor-length pleated linen drapes hung clear of the swinging casement sashes
  const drapes = group(root, 'CurtainDrapes', [0, 0, 0]);
  for (const s of [-1, 1]) {
    const dx = s * 0.84;
    hBox(drapes, [dx, 1.10, 0.31], [0.22, 2.16, 0.075], m.linen, hd, 0.02);
    box(drapes, [dx, 0.86, 0.325], [0.24, 0.048, 0.115], m.accent);
    if (detail) {
      for (const ox of [-0.06, 0, 0.06]) {
        hCyl(drapes, [dx + ox, 1.10, 0.342], 0.024, 0.03, 2.12, m.linen, hd, 10, 5);
      }
    }
  }
  mergeStaticParts(drapes, { tone: 0.22, seed: 3504 });

  finalizeHotelModel(root, ['WindowSashL', 'WindowSashR', 'CurtainDrapes'], tone, 3501);
  root.animations = [
    makeClip(root, 'French Window Open', 3.4, [
      { node: 'WindowSashL', prop: 'rotation', axis: 'y', values: [0, -76, -76, 0] },
      { node: 'WindowSashR', prop: 'rotation', axis: 'y', values: [0, 76, 76, 0] },
    ]),
  ];
}
