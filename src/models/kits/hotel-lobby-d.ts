import type * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish, type Point } from '../parts';
import { hotelLobbyMeta } from '../expansion/meta/hotel-lobby';
import {
  addDrawerUnit,
  addFramedDoor,
  addTableLamp,
  addTaperedFoot,
  finalizeHotelModel,
  hArcSlab,
  hBox,
  hCyl,
  hSphere,
  hStrut,
  hTubePath,
  hotelMaterials,
  makeClip,
} from './hotel-grammar';

function resolveLobby(id: string, p: Finish, rawParams?: ModelParamValues, defaultCw = 'grand-heritage', accentMetal = true) {
  const meta = hotelLobbyMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = hotelMaterials(p, cw, meta?.primary ?? '#4e3525', meta?.accent ?? '#a88a50', accentMetal, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** HL-14: Fluted Indoor Palm Planter */
export function buildFlutedPalmPlanter(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('fluted-palm-planter', p, rawParams, 'coastal-resort');
  const fluted = resolved.flutedPot !== false;

  // Grounded recessed brass plinth ring + tapered ceramic architectural pot + dark potting soil
  hCyl(root, [0, 0.032, 0], 0.25, 0.26, 0.064, m.accent, hd, 24, 10);
  hCyl(root, [0, 0.39, 0], 0.34, 0.25, 0.66, m.primary, hd, 24, 10);
  hCyl(root, [0, 0.70, 0], 0.30, 0.30, 0.06, m.woodDark, hd, 18, 8);
  if (fluted && detail) {
    const ribs = hd ? 18 : 8;
    for (let i = 0; i < ribs; i++) {
      const a = (i * Math.PI * 2) / ribs;
      hStrut(root, [Math.cos(a) * 0.252, 0.09, Math.sin(a) * 0.252], [Math.cos(a) * 0.338, 0.68, Math.sin(a) * 0.338], 0.015, m.marble, hd);
    }
  }

  // Rigged swaying Kentia indoor palm canopy rising from 3 woody canes
  const crown = createHingeOnFrame(root, 'PalmCrown', localFrame({ x: 0, y: 0.70, z: 0 }), {
    axis: 'z',
    range: [-8, 8],
  }).group;
  const canes: [number, number, number][] = [[-0.07, 0.05, 0.46], [0.08, 0.04, 0.54], [0.0, -0.07, 0.42]];
  for (const [cx, cz, ch] of canes) {
    hStrut(crown, [cx * 0.4, -0.02, cz * 0.4], [cx, ch, cz], 0.024, m.woodLight, hd);
  }

  const frondCount = detail ? 9 : 6;
  for (let i = 0; i < frondCount; i++) {
    const a = (i * Math.PI * 2) / frondCount + (i % 2) * 0.14;
    const rise = i % 3 === 0 ? 1.12 : i % 3 === 1 ? 0.94 : 0.78;
    const reach = i % 2 === 0 ? 0.58 : 0.48;
    const base = canes[i % canes.length] ?? [0, 0, 0.44];
    const pts: Point[] = [
      [base[0], base[2], base[1]],
      [base[0] + Math.cos(a) * reach * 0.42, rise, base[1] + Math.sin(a) * reach * 0.42],
      [base[0] + Math.cos(a) * reach * 0.85, rise * 0.92, base[1] + Math.sin(a) * reach * 0.85],
      [base[0] + Math.cos(a) * reach, rise * 0.74, base[1] + Math.sin(a) * reach],
    ];
    hTubePath(crown, pts, 0.011, m.foliage, hd);
    const leafPairs = detail ? 5 : 2;
    for (let k = 1; k <= leafPairs; k++) {
      const t = k / (leafPairs + 1);
      const lx = base[0] + Math.cos(a) * reach * (0.28 + t * 0.72);
      const lz = base[1] + Math.sin(a) * reach * (0.28 + t * 0.72);
      const ly = rise * (1.0 - Math.abs(t - 0.35) * 0.36);
      const perpX = -Math.sin(a);
      const perpZ = Math.cos(a);
      for (const side of [-1, 1]) {
        const blade = box(crown, [lx + perpX * side * 0.075, ly - 0.02, lz + perpZ * side * 0.075], [0.16, 0.014, 0.048], m.foliage);
        blade.rotation.y = -a + side * 0.55;
        blade.rotation.z = side * 0.25;
      }
    }
  }
  mergeStaticParts(crown, { tone: 0.26, seed: 1402 });

  // Detachable hollow stepped satin-brass planter lip ring revealing dark soil around palm canes
  const collar = group(root, 'BrassCollar', [0, 0, 0]);
  hArcSlab(collar, { yBottom: 0.68, height: 0.058, innerR: 0.305, outerR: 0.358, startAngle: 0, endAngle: Math.PI * 2, mat: m.accent, hd, segs: hd ? 24 : 10 });
  mergeStaticParts(collar, { tone: 0.16, seed: 1403 });

  finalizeHotelModel(root, ['PalmCrown', 'BrassCollar'], tone, 1401);
  root.animations = [
    makeClip(root, 'Breeze Sway', 3.6, [
      { node: 'PalmCrown', prop: 'rotation', axis: 'z', values: [0, 6, -6, 0] },
    ]),
  ];
}

/** HL-15: Vintage Brass Platform Scale */
export function buildVintageLuggageScale(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('vintage-luggage-scale', p, rawParams, 'grand-heritage');
  const guard = resolved.brassGuard !== false;

  // Grounded cast-iron weigh platform chassis & brass corner feet (0.68 x 1.54 x 0.84 m)
  for (const [fx, fz] of [[-0.27, -0.34], [0.27, -0.34], [-0.27, 0.34], [0.27, 0.34]] as const) {
    hCyl(root, [fx, 0.018, fz], 0.036, 0.042, 0.036, m.accent, hd, 12, 6);
  }
  hBox(root, [0, 0.085, 0], [0.64, 0.11, 0.78], m.primary, hd, 0.014);
  hBox(root, [0, 0.15, 0.06], [0.54, 0.034, 0.60], m.woodDark, hd, 0.008);
  hBox(root, [0, 0.15, 0.06], [0.58, 0.022, 0.64], m.accent, hd, 0.006);
  if (detail) {
    for (let i = -2; i <= 2; i++) {
      box(root, [0, 0.171, 0.06 + i * 0.10], [0.48, 0.006, 0.024], m.accent);
    }
  }

  // Optional rear tubular brass luggage bumper guard rail
  if (guard) {
    hTubePath(root, [[-0.24, 0.16, -0.22], [-0.24, 0.64, -0.22], [0.24, 0.64, -0.22], [0.24, 0.16, -0.22]], 0.016, m.accent, hd);
  }

  // Fluted rear cast-iron pedestal column + brass clock-face weight dial housing
  hCyl(root, [0, 0.68, -0.31], 0.072, 0.098, 1.12, m.primary, hd, 16, 8);
  hCyl(root, [0, 0.18, -0.31], 0.11, 0.125, 0.07, m.accent, hd, 16, 8);
  hCyl(root, [0, 1.22, -0.31], 0.088, 0.082, 0.06, m.accent, hd, 16, 8);
  const dialRing = hCyl(root, [0, 1.38, -0.31], 0.18, 0.18, 0.09, m.accent, hd, 24, 10);
  dialRing.rotation.x = Math.PI / 2;
  const dialFace = hCyl(root, [0, 1.38, -0.262], 0.15, 0.15, 0.012, m.linen, hd, 22, 8);
  dialFace.rotation.x = Math.PI / 2;
  if (detail) {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      box(root, [Math.cos(a) * 0.12, 1.38 + Math.sin(a) * 0.12, -0.252], [0.012, 0.024, 0.006], m.metalDark);
    }
  }

  // Rigged sweeping dial pointer needle
  const needle = createHingeOnFrame(root, 'DialNeedle', localFrame({ x: 0, y: 1.38, z: -0.246 }), {
    axis: 'z',
    range: [-130, 130],
  }).group;
  hBox(needle, [0, 0.055, 0], [0.014, 0.125, 0.008], m.fabric, hd, 0.003);
  hCyl(needle, [0, 0, 0], 0.02, 0.02, 0.016, m.accent, hd, 10, 6).rotation.x = Math.PI / 2;
  mergeStaticParts(needle, { tone: 0.15, seed: 1502 });

  // Rigged horizontal brass counterpoise balance beam
  const beam = createHingeOnFrame(root, 'CounterpoiseBeam', localFrame({ x: 0, y: 1.06, z: -0.24 }), {
    axis: 'z',
    range: [-8, 8],
  }).group;
  hBox(beam, [0.06, 0, 0], [0.46, 0.028, 0.018], m.accent, hd, 0.005);
  hBox(beam, [0.16, 0, 0], [0.06, 0.052, 0.042], m.metalDark, hd, 0.006);
  mergeStaticParts(beam, { tone: 0.18, seed: 1503 });

  // Detachable nested brass calibration weights on left platform tray
  const weights = group(root, 'CalibrationWeights', [-0.21, 0.14, -0.31]);
  hBox(weights, [0, 0, 0], [0.16, 0.02, 0.12], m.accent, hd, 0.004);
  hCyl(weights, [-0.04, 0.045, 0], 0.028, 0.03, 0.07, m.accent, hd, 12, 6);
  hCyl(weights, [0.035, 0.035, 0], 0.022, 0.024, 0.05, m.accent, hd, 12, 6);
  mergeStaticParts(weights, { tone: 0.18, seed: 1504 });

  finalizeHotelModel(root, ['DialNeedle', 'CounterpoiseBeam', 'CalibrationWeights'], tone, 1501);
  root.animations = [
    makeClip(root, 'Weigh Reading', 3.0, [
      { node: 'DialNeedle', prop: 'rotation', axis: 'z', values: [0, -112, -98, 0] },
      { node: 'CounterpoiseBeam', prop: 'rotation', axis: 'z', values: [0, -6, 5, 0] },
    ]),
  ];
}

/** HL-16: Tiered Magazine & Guide Rack */
export function buildTieredMagazineRack(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('tiered-magazine-rack', p, rawParams, 'coastal-resort');
  const rails = resolved.brassRails !== false;

  // Grounded brass toe-kick plinth + lower storage cabinet + solid rear back wall (depth 0.56 m > 0.50)
  hBox(root, [0, 0.04, 0], [1.08, 0.08, 0.50], m.accent, hd, 0.008);
  hBox(root, [0, 0.31, -0.02], [1.12, 0.46, 0.50], m.primary, hd, 0.01);
  hBox(root, [0, 0.56, 0.01], [1.16, 0.044, 0.56], m.woodLight, hd, 0.01);
  // Upper sloped gallery back wall & stepped side cheeks
  hBox(root, [0, 0.96, -0.22], [1.12, 0.78, 0.08], m.primary, hd, 0.008);
  for (const s of [-1, 1]) {
    hBox(root, [s * 0.535, 0.94, -0.04], [0.05, 0.76, 0.42], m.primary, hd, 0.008);
  }
  // 3 stepped angled display shelves
  const tiers: [number, number][] = [[0.68, 0.16], [0.94, 0.04], [1.20, -0.08]];
  for (const [ty, tz] of tiers) {
    const back = hBox(root, [0, ty + 0.06, tz - 0.05], [1.02, 0.22, 0.024], m.woodDark, hd, 0.005);
    back.rotation.x = -0.24;
    hBox(root, [0, ty - 0.03, tz + 0.03], [1.02, 0.024, 0.13], m.woodLight, hd, 0.005);
    if (rails) {
      const rod = hCyl(root, [0, ty + 0.03, tz + 0.08], 0.009, 0.009, 1.04, m.accent, hd, 10, 6);
      rod.rotation.z = Math.PI / 2;
    }
  }

  // Twin outward-swinging framed lower cabinet doors
  const leftDoor = createHingeOnFrame(root, 'LeftCabinetDoor', localFrame({ x: -0.52, y: 0.31, z: 0.244 }), {
    axis: 'y',
    range: [-92, 0],
  }).group;
  addFramedDoor(leftDoor, { width: 0.50, height: 0.41, thickness: 0.026, side: 1, frameMat: m.woodDark, panelMat: m.woodLight, pullMat: m.accent, hd, detail });
  mergeStaticParts(leftDoor, { tone: 0.18, seed: 1602 });

  const rightDoor = createHingeOnFrame(root, 'RightCabinetDoor', localFrame({ x: 0.52, y: 0.31, z: 0.244 }), {
    axis: 'y',
    range: [0, 92],
  }).group;
  addFramedDoor(rightDoor, { width: 0.50, height: 0.41, thickness: 0.026, side: -1, frameMat: m.woodDark, panelMat: m.woodLight, pullMat: m.accent, hd, detail });
  mergeStaticParts(rightDoor, { tone: 0.18, seed: 1603 });

  // Detachable printed magazines, newspapers, and guides across the 3 tiers
  const guides = group(root, 'PrintedGuides', [0, 0, 0]);
  const coverMats = [m.linen, m.fabric, m.foliage, m.marble];
  for (let tIdx = 0; tIdx < tiers.length; tIdx++) {
    const tier = tiers[tIdx];
    if (!tier) continue;
    const [ty, tz] = tier;
    for (let c = 0; c < 4; c++) {
      if (!detail && c % 2 === 1) continue;
      const mat = coverMats[(tIdx + c) % coverMats.length] ?? m.linen;
      const mag = hBox(guides, [-0.36 + c * 0.24, ty + 0.075, tz + 0.005], [0.19, 0.22, 0.022], mat, hd, 0.004);
      mag.rotation.x = -0.24;
    }
  }
  mergeStaticParts(guides, { tone: 0.25, seed: 1604 });

  finalizeHotelModel(root, ['LeftCabinetDoor', 'RightCabinetDoor', 'PrintedGuides'], tone, 1601);
  root.animations = [
    makeClip(root, 'Storage Access', 2.8, [
      { node: 'LeftCabinetDoor', prop: 'rotation', axis: 'y', values: [0, -76, -76, 0] },
      { node: 'RightCabinetDoor', prop: 'rotation', axis: 'y', values: [0, 76, 76, 0] },
    ]),
  ];
}

/** HL-17: Curbside Porter Sentry Booth */
export function buildCurbsideDoormanBooth(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('curbside-doorman-booth', p, rawParams, 'art-deco-emerald');
  const pagoda = resolved.steppedRoof !== false;

  // Grounded granite curb plinth & proud brass kickplate
  hBox(root, [0, 0.045, 0], [1.34, 0.09, 1.28], m.marble, hd, 0.012);
  hBox(root, [0, 0.11, 0], [1.28, 0.045, 1.22], m.accent, hd, 0.008);

  // 4 corner timber/lacquer pilasters + lower wainscot dado walls (back, left, front)
  for (const [cx, cz] of [[-0.58, -0.55], [0.58, -0.55], [-0.58, 0.55], [0.58, 0.55]] as const) {
    hBox(root, [cx, 1.13, cz], [0.11, 2.02, 0.11], m.primary, hd, 0.01);
  }
  hBox(root, [0, 1.13, -0.55], [1.14, 2.02, 0.08], m.primary, hd, 0.008);
  hBox(root, [-0.58, 0.56, 0], [0.08, 0.88, 1.06], m.primary, hd, 0.008);
  hBox(root, [0, 0.56, 0.55], [1.12, 0.88, 0.08], m.primary, hd, 0.008);
  // Pass-through marble counter ledge + brass waist molding
  hBox(root, [0, 1.01, 0.59], [1.24, 0.055, 0.22], m.marble, hd, 0.01);
  hBox(root, [-0.61, 1.01, 0], [0.08, 0.055, 1.14], m.accent, hd, 0.006);

  // Upper glazed windows with brass muntin grids (left, front, upper right)
  box(root, [-0.58, 1.54, 0], [0.022, 0.96, 0.98], m.glass);
  box(root, [0, 1.44, 0.55], [1.02, 0.76, 0.022], m.glass);
  box(root, [0.58, 1.54, 0], [0.022, 0.96, 0.98], m.glass);
  if (detail) {
    hBox(root, [0, 1.44, 0.566], [0.022, 0.76, 0.02], m.accent, hd, 0.003);
    hBox(root, [-0.594, 1.54, 0], [0.02, 0.96, 0.024], m.accent, hd, 0.003);
    hBox(root, [0, 0.56, 0.598], [0.90, 0.64, 0.016], m.woodLight, hd, 0.006);
  }

  // Stepped standing-seam architectural pagoda cap roof
  hBox(root, [0, 2.17, 0], [1.40, 0.08, 1.34], m.accent, hd, 0.012);
  if (pagoda) {
    hBox(root, [0, 2.27, 0], [1.24, 0.14, 1.18], m.primary, hd, 0.014);
    hBox(root, [0, 2.38, 0], [0.92, 0.11, 0.86], m.primary, hd, 0.012);
    hCyl(root, [0, 2.48, 0], 0.03, 0.08, 0.11, m.accent, hd, 12, 6);
  } else {
    hBox(root, [0, 2.24, 0], [1.28, 0.09, 1.22], m.primary, hd, 0.01);
  }

  // Rigged Dutch lower entry door on right side cheek swinging cleanly outward
  const dutch = createHingeOnFrame(root, 'DutchDoor', localFrame({ x: 0.60, y: 0.56, z: -0.46 }), {
    axis: 'y',
    range: [0, 95],
  }).group;
  hBox(dutch, [0, 0, 0.45], [0.044, 0.86, 0.90], m.woodDark, hd, 0.008);
  hBox(dutch, [0.026, 0, 0.45], [0.014, 0.68, 0.72], m.woodLight, hd, 0.006);
  hCyl(dutch, [0.042, 0.12, 0.82], 0.012, 0.012, 0.14, m.accent, hd, 8, 5);
  mergeStaticParts(dutch, { tone: 0.18, seed: 1702 });

  // Rigged upper front glazed transom vent tilting cleanly outward
  const vent = createHingeOnFrame(root, 'TransomVent', localFrame({ x: 0, y: 2.08, z: 0.575 }), {
    axis: 'x',
    range: [-38, 0],
  }).group;
  hBox(vent, [0, -0.11, 0], [1.04, 0.22, 0.032], m.accent, hd, 0.006);
  box(vent, [0, -0.11, 0], [0.94, 0.15, 0.014], m.glass);
  mergeStaticParts(vent, { tone: 0.15, seed: 1703 });

  // Detachable traditional brass wall-bracket coach lantern on front-left corner pilaster
  const lantern = group(root, 'BoothLantern', [-0.58, 1.88, 0.64]);
  hBox(lantern, [0, 0, -0.02], [0.06, 0.12, 0.05], m.accent, hd, 0.005);
  hCyl(lantern, [0, -0.02, 0.055], 0.058, 0.046, 0.14, m.glow, hd, 8, 6);
  hCyl(lantern, [0, 0.07, 0.055], 0.02, 0.072, 0.055, m.accent, hd, 8, 6);
  mergeStaticParts(lantern, { tone: 0.15, seed: 1704 });

  finalizeHotelModel(root, ['DutchDoor', 'TransomVent', 'BoothLantern'], tone, 1701);
  root.animations = [
    makeClip(root, 'Booth Greeting', 3.2, [
      { node: 'DutchDoor', prop: 'rotation', axis: 'y', values: [0, 78, 78, 0] },
      { node: 'TransomVent', prop: 'rotation', axis: 'x', values: [0, -30, -30, 0] },
    ]),
  ];
}

/** HL-18: Demi-Lune Marble Console */
export function buildDemiLuneConsoleTable(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('demi-lune-console-table', p, rawParams, 'grand-heritage');
  const stretcher = resolved.lowerStretcher !== false;

  // 4 grounded tapered walnut legs tucked cleanly beneath the half-round console arc
  const legPos: [number, number][] = [[-0.47, -0.21], [0.47, -0.21], [-0.34, 0.16], [0.34, 0.16]];
  for (const [lx, lz] of legPos) {
    addTaperedFoot(root, lx, lz, 0.72, 0.032, m.primary, m.accent, hd);
  }

  // Optional matching demi-lune lower wood stretcher shelf connecting all 4 legs seamlessly
  if (stretcher) {
    hArcSlab(root, { cx: 0, cz: -0.24, yBottom: 0.18, height: 0.03, innerR: 0.02, outerR: 0.52, startAngle: -Math.PI, endAngle: 0, mat: m.woodDark, hd, segs: hd ? 20 : 8 });
    hBox(root, [0, 0.195, -0.22], [1.02, 0.03, 0.05], m.woodDark, hd, 0.006);
  }

  // Curved demi-lune walnut apron + flush rear chord + half-round honed-travertine marble top (zero side ears!)
  hArcSlab(root, { cx: 0, cz: -0.25, yBottom: 0.69, height: 0.125, innerR: 0.04, outerR: 0.54, startAngle: -Math.PI, endAngle: 0, mat: m.primary, hd, segs: hd ? 24 : 10 });
  hBox(root, [0, 0.752, -0.225], [1.06, 0.125, 0.06], m.primary, hd, 0.008);
  hArcSlab(root, { cx: 0, cz: -0.25, yBottom: 0.815, height: 0.045, innerR: 0.02, outerR: 0.58, startAngle: -Math.PI, endAngle: 0, mat: m.marble, hd, segs: hd ? 28 : 10 });
  hBox(root, [0, 0.838, -0.228], [1.14, 0.045, 0.06], m.marble, hd, 0.01);
  if (detail) {
    hArcSlab(root, { cx: 0, cz: -0.25, yBottom: 0.674, height: 0.018, innerR: 0.51, outerR: 0.55, startAngle: -Math.PI, endAngle: 0, mat: m.accent, hd, bevel: 0.004, segs: hd ? 24 : 10 });
  }

  // Rigged sliding center apron drawer (+Z slide)
  const drawer = group(root, 'CenterDrawer', [0, 0.752, 0.285]);
  addDrawerUnit(drawer, { width: 0.44, height: 0.10, depth: 0.36, frontDir: 1, bodyMat: m.woodDark, frontMat: m.woodLight, pullMat: m.accent, hd, detail });
  mergeStaticParts(drawer, { tone: 0.18, seed: 1802 });

  // Detachable console table lamp & fluted ceramic urn
  const decor = group(root, 'ConsoleDecor', [0, 0.86, 0]);
  addTableLamp(decor, [-0.34, 0, -0.06], 0.44, 0.13, m, hd);
  hCyl(decor, [0.34, 0.02, -0.06], 0.06, 0.055, 0.04, m.accent, hd, 14, 7);
  hSphere(decor, [0.34, 0.12, -0.06], [0.16, 0.18, 0.16], m.linen, hd);
  hCyl(decor, [0.34, 0.22, -0.06], 0.045, 0.055, 0.05, m.accent, hd, 12, 6);
  mergeStaticParts(decor, { tone: 0.22, seed: 1803 });

  finalizeHotelModel(root, ['CenterDrawer', 'ConsoleDecor'], tone, 1801);
  root.animations = [
    makeClip(root, 'Drawer Slide', 2.8, [
      { node: 'CenterDrawer', prop: 'position', axis: 'z', values: [0, 0.20, 0.20, 0] },
    ]),
  ];
}
