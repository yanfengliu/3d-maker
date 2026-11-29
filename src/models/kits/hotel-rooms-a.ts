import type * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { matteMaterial } from '../kit-materials';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish } from '../parts';
import { hotelRoomsMeta } from '../expansion/meta/hotel-rooms';
import {
  addDrawerUnit,
  addTableLamp,
  addTaperedFoot,
  finalizeHotelModel,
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

/** HR-01: Upholstered Wingback King Bed (Hero #2 — matches concept turnaround closely) */
export function buildUpholsteredKingBed(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('upholstered-king-bed', p, rawParams, 'grand-heritage');
  const tufted = resolved.tuftedHeadboard !== false;
  const crispWhite = matteMaterial('#eeeae2', 0.90);
  const oatmeal = matteMaterial('#c9bba4', 0.90);
  const slateThrow = matteMaterial('#6d6863', 0.91);

  // 4 grounded tapered walnut legs with satin-brass ferrule boots (y = 0..0.16)
  for (const [lx, lz] of [[-0.98, -0.98], [0.98, -0.98], [-0.98, 0.98], [0.98, 0.98]] as const) {
    addTaperedFoot(root, lx, lz, 0.16, 0.036, m.primary, m.accent, hd);
  }

  // Solid beveled walnut platform frame (2.16 x 0.18 x 2.16) + full recessed walnut underside deck
  box(root, [0, 0.172, -0.02], [2.04, 0.044, 2.13], m.woodDark);
  box(root, [0, 0.25, 0.04], [1.92, 0.13, 1.94], m.woodDark);
  hBox(root, [-1.04, 0.23, 0.06], [0.08, 0.18, 2.12], m.primary, hd, 0.012);
  hBox(root, [0, 0.23, 1.08], [2.16, 0.18, 0.08], m.primary, hd, 0.012);
  // Right rail framed crisply around the concealed underbed drawer bay (z in [-0.34, +0.46])
  hBox(root, [1.04, 0.23, -0.68], [0.08, 0.18, 0.68], m.primary, hd, 0.012);
  hBox(root, [1.04, 0.23, 0.785], [0.08, 0.18, 0.62], m.primary, hd, 0.012);
  box(root, [1.04, 0.304, 0.06], [0.08, 0.032, 0.88], m.primary);

  // Tall wingback headboard (y = 0.14..1.36, z = -1.12..-0.80) with solid finished walnut back
  hBox(root, [0, 0.75, -1.095], [2.20, 1.22, 0.05], m.primary, hd, 0.014);
  hBox(root, [0, 1.335, -0.965], [2.24, 0.052, 0.30], m.primary, hd, 0.014);
  if (detail) {
    // Architectural walnut panel framing on rear face (12 mm proud, zero Z-fighting)
    box(root, [0, 1.30, -1.126], [2.12, 0.05, 0.012], m.woodDark);
    box(root, [0, 0.19, -1.126], [2.12, 0.05, 0.012], m.woodDark);
    for (const s of [-1, 1]) box(root, [s * 1.04, 0.745, -1.126], [0.05, 1.06, 0.012], m.woodDark);
  }

  // Flanking walnut-rimmed wingback cheeks with upholstered outer and inner oatmeal panels
  for (const s of [-1, 1]) {
    hBox(root, [s * 1.095, 0.74, -0.955], [0.05, 1.20, 0.31], m.primary, hd, 0.012);
    hBox(root, [s * 1.128, 0.74, -0.97], [0.024, 1.08, 0.22], oatmeal, hd, 0.008);
    box(root, [s * 1.052, 0.74, -0.93], [0.036, 1.12, 0.23], oatmeal);
    box(root, [s * 1.095, 0.74, -0.792], [0.034, 1.16, 0.026], m.woodDark);
  }

  // Main upholstered headboard inner panel, flush satin-brass inlay bar, and vertical channel tufting
  box(root, [0, 0.75, -1.038], [2.08, 1.12, 0.064], oatmeal);
  hBox(root, [0, 0.945, -0.992], [2.08, 0.03, 0.026], m.accent, hd, 0.005);
  if (tufted && detail) {
    const cols = 7;
    const span = 2.02;
    const colW = span / cols;
    for (let i = 0; i < cols; i++) {
      const cx = -span * 0.5 + (i + 0.5) * colW;
      // Sculpted rounded vertical channel pads (upper and lower rows split cleanly by the brass bar)
      const up = hCyl(root, [cx, 1.132, -1.00], colW * 0.46, colW * 0.46, 0.33, oatmeal, hd, 12, 6);
      up.scale.set(1, 1, 0.32);
      const lo = hCyl(root, [cx, 0.698, -1.00], colW * 0.46, colW * 0.46, 0.445, oatmeal, hd, 12, 6);
      lo.scale.set(1, 1, 0.32);
    }
  }

  // Layered crisp white mattress, draped oatmeal duvet, and folded muted-slate foot throw blanket
  hBox(root, [0, 0.43, 0.02], [1.98, 0.24, 1.98], crispWhite, hd, 0.038);
  hBox(root, [0, 0.46, 0.30], [2.02, 0.22, 1.44], oatmeal, hd, 0.044);
  hBox(root, [0, 0.558, -0.36], [2.00, 0.072, 0.16], oatmeal, hd, 0.026);
  // Draped slate-taupe throw across lower third with soft overhanging left & right side flaps
  hBox(root, [0, 0.585, 0.68], [2.08, 0.042, 0.52], slateThrow, hd, 0.018);
  for (const s of [-1, 1]) {
    hBox(root, [s * 1.032, 0.445, 0.68], [0.038, 0.28, 0.50], slateThrow, hd, 0.016);
  }

  // Rigged concealed sliding underbed storage drawer (+X slide out of right bed rail)
  const drawer = group(root, 'UnderbedDrawer', [1.05, 0.215, 0.06]);
  box(drawer, [-0.33, 0, 0], [0.64, 0.125, 0.74], m.woodDark);
  hBox(drawer, [0.008, 0, 0], [0.028, 0.142, 0.78], m.woodLight, hd, 0.007);
  if (detail) {
    const pull = hCyl(drawer, [0.042, 0, 0], 0.008, 0.008, 0.22, m.accent, hd, 10, 6);
    pull.rotation.x = Math.PI / 2;
    for (const sz of [-0.095, 0.095]) {
      hCyl(drawer, [0.026, 0, sz], 0.006, 0.006, 0.026, m.accent, hd, 8, 5).rotation.z = Math.PI / 2;
    }
  }
  mergeStaticParts(drawer, { tone: 0.18, seed: 2102 });

  // Rigged pair of articulated brass swing-arm reading sconces on upper inner headboard wings
  const buildSconce = (name: string, side: -1 | 1, seed: number) => {
    box(root, [side * 1.028, 1.08, -0.885], [0.024, 0.09, 0.072], m.accent);
    const piv = createHingeOnFrame(root, name, localFrame({ x: side * 1.005, y: 1.08, z: -0.885 }), {
      axis: 'y',
      range: [-35, 35],
    }).group;
    hCyl(piv, [0, 0, 0], 0.012, 0.012, 0.042, m.accent, hd, 10, 6);
    hStrut(piv, [0, 0, 0], [-side * 0.095, 0, 0.055], 0.008, m.accent, hd);
    hCyl(piv, [-side * 0.10, -0.018, 0.06], 0.024, 0.036, 0.088, m.accent, hd, 14, 7);
    hCyl(piv, [-side * 0.10, -0.064, 0.06], 0.03, 0.03, 0.012, m.glow, hd, 12, 6);
    mergeStaticParts(piv, { tone: 0.14, seed });
  };
  buildSconce('ReadingLampL', -1, 2103);
  buildSconce('ReadingLampR', 1, 2104);

  // Detachable 5-pillow layered arrangement (2 white rear + 2 oatmeal front + 1 slate lumbar)
  const pillows = group(root, 'BedPillows', [0, 0.54, 0]);
  for (const s of [-1, 1]) {
    const rear = hBox(pillows, [s * 0.45, 0.16, -0.82], [0.76, 0.35, 0.155], crispWhite, hd, 0.048);
    rear.rotation.x = -0.24;
    if (detail) {
      const front = hBox(pillows, [s * 0.43, 0.13, -0.64], [0.64, 0.29, 0.14], oatmeal, hd, 0.042);
      front.rotation.x = -0.28;
    }
  }
  const lumbar = hBox(pillows, [0, 0.10, -0.49], [0.56, 0.22, 0.12], slateThrow, hd, 0.036);
  lumbar.rotation.x = -0.22;
  mergeStaticParts(pillows, { tone: 0.22, seed: 2105 });

  finalizeHotelModel(root, ['UnderbedDrawer', 'ReadingLampL', 'ReadingLampR', 'BedPillows'], tone, 2101);
  root.animations = [
    makeClip(root, 'Bedside Turndown', 3.4, [
      { node: 'UnderbedDrawer', prop: 'position', axis: 'x', values: [0, 0.38, 0.38, 0] },
      { node: 'ReadingLampL', prop: 'rotation', axis: 'y', values: [0, 28, -22, 0] },
      { node: 'ReadingLampR', prop: 'rotation', axis: 'y', values: [0, -28, 22, 0] },
    ]),
  ];
}

/** HR-02: Modern Four-Poster Canopy Bed */
export function buildModernCanopyBed(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('modern-canopy-bed', p, rawParams, 'grand-heritage');
  const valance = resolved.canopyValance !== false;

  // Four full-height dark-walnut canopy corner posts with brass foot ferrules & crown collars
  for (const [px, pz] of [[-0.94, -1.06], [0.94, -1.06], [-0.94, 1.06], [0.94, 1.06]] as const) {
    hBox(root, [px, 0.055, pz], [0.084, 0.11, 0.084], m.accent, hd, 0.008);
    hBox(root, [px, 1.14, pz], [0.066, 2.06, 0.066], m.primary, hd, 0.01);
    box(root, [px, 2.13, pz], [0.086, 0.055, 0.086], m.accent);
  }
  // Overhead rectangular canopy crown frame & brass front curtain track rod
  hBox(root, [0, 2.14, -1.06], [1.94, 0.064, 0.068], m.primary, hd, 0.01);
  hBox(root, [0, 2.14, 1.06], [1.94, 0.064, 0.068], m.primary, hd, 0.01);
  for (const s of [-1, 1]) {
    hBox(root, [s * 0.94, 2.14, 0], [0.068, 0.064, 2.16], m.primary, hd, 0.01);
    if (valance) box(root, [s * 0.94, 2.075, 0], [0.036, 0.085, 2.04], m.linen);
  }
  if (valance) {
    box(root, [0, 2.075, -1.06], [1.84, 0.085, 0.036], m.linen);
    box(root, [0, 2.075, 1.06], [1.84, 0.085, 0.036], m.linen);
  }
  const frontRod = hCyl(root, [0, 2.09, 1.04], 0.012, 0.012, 1.84, m.accent, hd, 10, 6);
  frontRod.rotation.z = Math.PI / 2;

  // Platform bed frame, watertight slat underside, paneled headboard, and base mattress
  box(root, [0, 0.22, -0.05], [1.84, 0.04, 1.94], m.woodDark);
  hBox(root, [0, 0.30, -0.05], [1.90, 0.16, 1.98], m.primary, hd, 0.014);
  hBox(root, [0, 0.84, -1.04], [1.84, 0.94, 0.065], m.primary, hd, 0.012);
  hBox(root, [0, 0.84, -0.99], [1.68, 0.78, 0.032], m.woodLight, hd, 0.01);
  if (detail) {
    box(root, [0, 1.24, -0.97], [1.68, 0.028, 0.016], m.accent);
    box(root, [0, 0.44, -0.97], [1.68, 0.028, 0.016], m.accent);
  }
  hBox(root, [0, 0.48, -0.04], [1.74, 0.22, 1.88], m.linen, hd, 0.032);

  // Rigged sliding sheer canopy curtains along the front brass track rod (clear of platform!)
  const buildCurtain = (name: string, cx: number, seed: number) => {
    const g = group(root, name, [cx, 1.12, 1.04]);
    hBox(g, [0, 0, 0], [0.34, 1.88, 0.052], m.linen, hd, 0.016);
    hBox(g, [0, 0.955, 0], [0.32, 0.055, 0.044], m.accent, hd, 0.006);
    if (detail) {
      for (const dx of [-0.11, 0, 0.11]) {
        hCyl(g, [dx, 0, 0.018], 0.024, 0.028, 1.84, m.linen, hd, 10, 5);
      }
      box(g, [0, -0.14, 0.01], [0.36, 0.042, 0.09], m.accent);
    }
    mergeStaticParts(g, { tone: 0.2, seed });
  };
  buildCurtain('CanopyCurtainL', -0.71, 2202);
  buildCurtain('CanopyCurtainR', 0.71, 2203);

  // Detachable layered bed linens, duvet, foot runner, and pillows
  const linens = group(root, 'BedLinens', [0, 0.58, 0]);
  hBox(linens, [0, 0.03, 0.20], [1.78, 0.16, 1.38], m.fabric, hd, 0.036);
  hBox(linens, [0, 0.11, 0.58], [1.80, 0.036, 0.42], m.marble, hd, 0.012);
  for (const s of [-1, 1]) {
    const pil = hBox(linens, [s * 0.42, 0.14, -0.74], [0.68, 0.26, 0.15], m.linen, hd, 0.04);
    pil.rotation.x = -0.25;
  }
  mergeStaticParts(linens, { tone: 0.22, seed: 2204 });

  finalizeHotelModel(root, ['CanopyCurtainL', 'CanopyCurtainR', 'BedLinens'], tone, 2201);
  root.animations = [
    makeClip(root, 'Canopy Drapes', 3.2, [
      { node: 'CanopyCurtainL', prop: 'position', axis: 'x', values: [0, 0.34, 0.34, 0] },
      { node: 'CanopyCurtainR', prop: 'position', axis: 'x', values: [0, -0.34, -0.34, 0] },
    ]),
  ];
}

/** HR-03: Paneled Wood Twin Bed */
export function buildPanelTwinBed(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('panel-twin-bed', p, rawParams, 'coastal-resort');
  const spindles = resolved.spindleInlay !== false;

  // 4 corner posts (taller headboard posts + low footboard posts) with brass ferrules & finials
  for (const s of [-1, 1]) {
    hBox(root, [s * 0.55, 0.04, -0.99], [0.08, 0.08, 0.08], m.accent, hd, 0.008);
    hBox(root, [s * 0.55, 0.59, -0.99], [0.064, 1.02, 0.064], m.primary, hd, 0.01);
    hSphere(root, [s * 0.55, 1.12, -0.99], 0.062, m.accent, hd);
    hBox(root, [s * 0.55, 0.04, 0.99], [0.08, 0.08, 0.08], m.accent, hd, 0.008);
    hBox(root, [s * 0.55, 0.37, 0.99], [0.064, 0.58, 0.064], m.primary, hd, 0.01);
    hSphere(root, [s * 0.55, 0.68, 0.99], 0.056, m.accent, hd);
  }
  // Paneled headboard, footboard, side rails, and watertight underbed support deck
  hBox(root, [0, 0.72, -0.99], [1.06, 0.72, 0.052], m.primary, hd, 0.01);
  hBox(root, [0, 0.68, -0.955], [0.92, 0.44, 0.024], m.woodLight, hd, 0.006);
  if (spindles && detail) {
    for (let i = -3; i <= 3; i++) {
      hCyl(root, [i * 0.13, 0.98, -0.96], 0.009, 0.009, 0.15, m.accent, hd, 8, 5);
    }
  }
  hBox(root, [0, 0.46, 0.99], [1.06, 0.34, 0.052], m.primary, hd, 0.01);
  hBox(root, [-0.55, 0.34, 0], [0.055, 0.16, 1.96], m.primary, hd, 0.01);
  hBox(root, [0.55, 0.34, 0], [0.055, 0.16, 1.96], m.primary, hd, 0.01);
  box(root, [0, 0.29, 0], [1.06, 0.04, 1.94], m.woodDark);
  // Twin mattress core
  hBox(root, [0, 0.44, 0], [1.02, 0.22, 1.90], m.linen, hd, 0.032);

  // Rigged sliding underbed trundle storage drawer (+X slide)
  const trundle = group(root, 'TrundleDrawer', [0.54, 0.145, 0]);
  box(trundle, [-0.46, 0, 0], [0.90, 0.19, 1.72], m.woodDark);
  hBox(trundle, [0.01, 0, 0], [0.03, 0.22, 1.76], m.woodLight, hd, 0.008);
  if (detail) {
    for (const sz of [-0.48, 0.48]) {
      const pull = hCyl(trundle, [0.044, 0.02, sz], 0.008, 0.008, 0.18, m.accent, hd, 8, 5);
      pull.rotation.x = Math.PI / 2;
    }
  }
  mergeStaticParts(trundle, { tone: 0.18, seed: 2302 });

  // Detachable twin bedding set (duvet, folded throw, and twin pillows)
  const bedding = group(root, 'TwinBedding', [0, 0.54, 0]);
  hBox(bedding, [0, 0.02, 0.24], [1.06, 0.16, 1.40], m.fabric, hd, 0.032);
  hBox(bedding, [0, 0.105, 0.64], [1.08, 0.032, 0.38], m.marble, hd, 0.012);
  const pilA = hBox(bedding, [0, 0.14, -0.74], [0.74, 0.26, 0.15], m.linen, hd, 0.042);
  pilA.rotation.x = -0.24;
  if (detail) {
    const pilB = hBox(bedding, [0, 0.10, -0.58], [0.54, 0.20, 0.12], m.marble, hd, 0.032);
    pilB.rotation.x = -0.26;
  }
  mergeStaticParts(bedding, { tone: 0.22, seed: 2303 });

  finalizeHotelModel(root, ['TrundleDrawer', 'TwinBedding'], tone, 2301);
  root.animations = [
    makeClip(root, 'Trundle Pull', 2.8, [
      { node: 'TrundleDrawer', prop: 'position', axis: 'x', values: [0, 0.42, 0.42, 0] },
    ]),
  ];
}

/** HR-04: Fluted Bedside Nightstand (scaleClass: 'real-prop') */
export function buildFlutedNightstandLamp(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('fluted-nightstand-lamp', p, rawParams, 'grand-heritage');
  const fluted = resolved.flutedSides !== false;

  // 4 grounded tapered walnut legs with brass ferrule boots (y = 0..0.12)
  for (const [lx, lz] of [[-0.22, -0.17], [0.22, -0.17], [-0.22, 0.17], [0.22, 0.17]] as const) {
    addTaperedFoot(root, lx, lz, 0.12, 0.022, m.primary, m.accent, hd);
  }
  // Cabinet carcass with open lower book cubby + upper drawer bay + honed marble top
  hBox(root, [0, 0.14, 0], [0.54, 0.038, 0.42], m.primary, hd, 0.008);
  hBox(root, [0, 0.34, 0], [0.52, 0.03, 0.40], m.woodDark, hd, 0.006);
  hBox(root, [0, 0.335, -0.19], [0.54, 0.42, 0.036], m.primary, hd, 0.008);
  for (const s of [-1, 1]) {
    hBox(root, [s * 0.252, 0.335, 0], [0.036, 0.42, 0.42], m.primary, hd, 0.008);
    if (fluted && detail) {
      for (let i = -3; i <= 3; i++) {
        hCyl(root, [s * 0.273, 0.335, i * 0.052], 0.008, 0.008, 0.38, m.woodLight, hd, 8, 4);
      }
    }
  }
  box(root, [0, 0.535, 0], [0.53, 0.022, 0.41], m.accent);
  hBox(root, [0, 0.562, 0], [0.56, 0.036, 0.44], m.marble, hd, 0.01);

  // Rigged sliding bedside drawer (+Z slide)
  const drawer = group(root, 'NightstandDrawer', [0, 0.44, 0.205]);
  addDrawerUnit(drawer, {
    width: 0.46,
    height: 0.165,
    depth: 0.38,
    frontDir: 1,
    bodyMat: m.woodDark,
    frontMat: m.woodLight,
    pullMat: m.accent,
    hd,
    detail,
  });
  mergeStaticParts(drawer, { tone: 0.18, seed: 2402 });

  // Detachable architectural brass-and-linen bedside table lamp + lower cubby book
  const lamp = group(root, 'BedsideLamp', [0, 0.58, -0.02]);
  addTableLamp(lamp, [0, 0, 0], 0.36, 0.135, m, hd);
  if (detail) {
    hBox(lamp, [0.16, 0.014, 0.11], [0.11, 0.024, 0.14], m.leather, hd, 0.004);
  }
  mergeStaticParts(lamp, { tone: 0.18, seed: 2403 });

  finalizeHotelModel(root, ['NightstandDrawer', 'BedsideLamp'], tone, 2401);
  root.animations = [
    makeClip(root, 'Nightstand Drawer', 2.6, [
      { node: 'NightstandDrawer', prop: 'position', axis: 'z', values: [0, 0.20, 0.20, 0] },
    ]),
  ];
}

/** HR-05: Folding Wood Luggage Rack */
export function buildFoldingLuggageRack(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('folding-luggage-rack', p, rawParams, 'grand-heritage');
  const wallGuard = resolved.wallGuard !== false;

  // Stationary outer walnut X-frame leg pair (x = ±0.32) with rear wall-guard backrest
  for (const s of [-1, 1]) {
    hCyl(root, [s * 0.32, 0.018, 0.25], 0.024, 0.026, 0.036, m.accent, hd, 10, 6);
    hStrut(root, [s * 0.32, 0.02, 0.25], [s * 0.32, 0.54, -0.22], 0.022, m.primary, hd);
    // Brass central X-pivot hub connecting outer frame cleanly to inner RackFrame
    const pin = hCyl(root, [s * 0.292, 0.28, 0.015], 0.018, 0.018, 0.072, m.accent, hd, 12, 6);
    pin.rotation.z = Math.PI / 2;
    if (wallGuard) {
      hStrut(root, [s * 0.32, 0.54, -0.22], [s * 0.32, 0.78, -0.24], 0.021, m.primary, hd);
      hSphere(root, [s * 0.32, 0.79, -0.24], 0.044, m.accent, hd);
    }
  }
  hBox(root, [0, 0.54, -0.22], [0.68, 0.036, 0.044], m.primary, hd, 0.008);
  hStrut(root, [-0.32, 0.14, 0.14], [0.32, 0.14, 0.14], 0.014, m.woodDark, hd);
  if (wallGuard) {
    hBox(root, [0, 0.74, -0.236], [0.66, 0.034, 0.032], m.primary, hd, 0.007);
    if (detail) {
      const rail = hCyl(root, [0, 0.64, -0.23], 0.011, 0.011, 0.64, m.accent, hd, 10, 6);
      rail.rotation.z = Math.PI / 2;
    }
  }

  // Rigged inner pivoting scissor leg frame (inset cleanly at x = ±0.265 so zero leg collision)
  const frame = createHingeOnFrame(root, 'RackFrame', localFrame({ x: 0, y: 0.28, z: 0.015 }), {
    axis: 'x',
    range: [-14, 14],
  }).group;
  for (const s of [-1, 1]) {
    hCyl(frame, [s * 0.265, -0.262, -0.235], 0.024, 0.026, 0.036, m.accent, hd, 10, 6);
    hStrut(frame, [s * 0.265, -0.26, -0.235], [s * 0.265, 0.26, 0.235], 0.021, m.woodLight, hd);
  }
  hBox(frame, [0, 0.26, 0.235], [0.57, 0.034, 0.042], m.woodLight, hd, 0.008);
  hStrut(frame, [-0.265, -0.14, -0.13], [0.265, -0.14, -0.13], 0.014, m.woodDark, hd);
  mergeStaticParts(frame, { tone: 0.18, seed: 2502 });

  // Detachable woven saddle-leather top suitcase support straps with brass rivets
  const straps = group(root, 'TopStraps', [0, 0.562, 0.015]);
  for (const sx of [-0.21, -0.07, 0.07, 0.21]) {
    hBox(straps, [sx, 0, 0], [0.068, 0.012, 0.50], m.leather, hd, 0.004);
    if (detail) {
      for (const sz of [-0.23, 0.23]) {
        hCyl(straps, [sx, 0.008, sz], 0.009, 0.009, 0.008, m.accent, hd, 8, 5);
      }
    }
  }
  mergeStaticParts(straps, { tone: 0.22, seed: 2503 });

  finalizeHotelModel(root, ['RackFrame', 'TopStraps'], tone, 2501);
  root.animations = [
    makeClip(root, 'Rack Fold', 2.8, [
      { node: 'RackFrame', prop: 'rotation', axis: 'x', values: [0, -12, 10, 0] },
    ]),
  ];
}
