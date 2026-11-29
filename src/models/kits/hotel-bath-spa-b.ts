import type * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { hotelBathSpaMeta } from '../expansion/meta/hotel-bath-spa';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish, type Point } from '../parts';
import {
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

function resolveBathB(id: string, p: Finish, rawParams?: ModelParamValues, defaultCw = 'coastal-resort', accentMetal = true) {
  const meta = hotelBathSpaMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = hotelMaterials(p, cw, meta?.primary ?? '#8f6742', meta?.accent ?? '#a68952', accentMetal, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** HB-06: Poolside Teak Towel Valet */
export function buildTeakTowelValetCabinet(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveBathB('teak-towel-valet-cabinet', p, rawParams, 'coastal-resort');
  const slatted = resolved.slattedSides !== false;

  // Grounded satin-brass plinth & slatted teak poolside towel cabinet carcass
  hBox(root, [0, 0.04, 0], [0.88, 0.08, 0.56], m.accent, hd, 0.008);
  hBox(root, [0, 0.78, -0.25], [0.92, 1.40, 0.06], m.primary, hd, 0.008);
  for (const sx of [-0.43, 0.43]) {
    hBox(root, [sx, 0.78, 0], [0.06, 1.40, 0.58], m.primary, hd, 0.008);
    if (slatted && detail) {
      for (let i = 0; i < 9; i++) {
        box(root, [sx + (sx > 0 ? 0.036 : -0.036), 0.22 + i * 0.14, 0], [0.012, 0.06, 0.46], m.woodLight);
      }
    }
  }
  // Lower drop-in laundry bin base, front lower panel & upper cubby shelves
  hBox(root, [0, 0.11, 0.02], [0.84, 0.06, 0.50], m.woodDark, hd, 0.006);
  hBox(root, [0, 0.24, 0.25], [0.84, 0.22, 0.045], m.primary, hd, 0.006);
  hBox(root, [0, 0.68, 0.02], [0.86, 0.048, 0.52], m.woodLight, hd, 0.008);
  hBox(root, [0, 1.07, 0.02], [0.84, 0.036, 0.48], m.woodLight, hd, 0.006);
  hBox(root, [0, 1.49, 0.01], [0.96, 0.064, 0.64], m.primary, hd, 0.012);
  hBox(root, [0, 1.535, 0.01], [0.90, 0.026, 0.58], m.accent, hd, 0.006);
  // Center vertical cubby divider in upper tier
  hBox(root, [0, 1.27, -0.02], [0.036, 0.38, 0.48], m.woodDark, hd, 0.005);

  // Rigged hinged lower laundry return chute flap swinging outward (-X -> +Z)
  const flap = createHingeOnFrame(root, 'ReturnFlap', localFrame({ x: 0, y: 0.62, z: 0.285 }), {
    axis: 'x',
    range: [-58, 0],
  }).group;
  hBox(flap, [0, -0.135, 0.012], [0.76, 0.25, 0.028], m.woodLight, hd, 0.008);
  hCyl(flap, [0, -0.20, 0.044], 0.009, 0.009, 0.22, m.accent, hd, 10, 6).rotation.z = Math.PI / 2;
  for (const sx of [-0.09, 0.09]) {
    hCyl(flap, [sx, -0.20, 0.032], 0.007, 0.007, 0.026, m.accent, hd, 8, 5).rotation.x = Math.PI / 2;
  }
  mergeStaticParts(flap, { tone: 0.18, seed: 602 });

  // Detachable neatly stacked rolled aqua & ivory poolside towels in upper cubbies
  const towels = group(root, 'RolledTowels', [0, 0, 0]);
  const addRoll = (x: number, y: number, z: number, mat: T.Material) => {
    hCyl(towels, [x, y, z], 0.068, 0.068, 0.42, mat, hd, 14, 7).rotation.x = Math.PI / 2;
    if (detail) {
      hCyl(towels, [x, y, z], 0.032, 0.032, 0.432, m.marble, hd, 10, 6).rotation.x = Math.PI / 2;
    }
  };
  for (let i = 0; i < 4; i++) {
    addRoll(-0.27 + i * 0.18, 0.775, 0.03, i % 2 === 0 ? m.fabric : m.linen);
  }
  for (let i = 0; i < 3; i++) {
    addRoll(-0.18 + i * 0.18, 0.895, 0.03, i % 2 === 1 ? m.fabric : m.linen);
  }
  for (const [cx, mat] of [[-0.22, m.linen], [0.22, m.fabric]] as const) {
    addRoll(cx - 0.075, 1.16, 0.03, mat);
    addRoll(cx + 0.075, 1.16, 0.03, mat);
    addRoll(cx, 1.28, 0.03, mat === m.linen ? m.fabric : m.linen);
  }
  mergeStaticParts(towels, { tone: 0.25, seed: 603 });

  finalizeHotelModel(root, ['ReturnFlap', 'RolledTowels'], tone, 601);
  root.animations = [
    makeClip(root, 'Return Chute', 2.8, [
      { node: 'ReturnFlap', prop: 'rotation', axis: 'x', values: [0, -48, -48, 0] },
    ]),
  ];
}

/** HB-07: Teak Poolside Sun Lounger */
export function buildTeakSunLounger(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveBathB('teak-sun-lounger', p, rawParams, 'coastal-resort');
  const armrests = resolved.armrests !== false;

  // Front tapered teak legs with brass ferrules & rear rolling teak-and-brass wheels grounded at y = 0
  for (const sx of [-0.33, 0.33]) {
    addTaperedFoot(root, sx, 0.82, 0.28, 0.034, m.primary, m.accent, hd);
    hBox(root, [sx, 0.19, -0.80], [0.062, 0.20, 0.07], m.primary, hd, 0.008);
    hCyl(root, [sx + (sx > 0 ? 0.056 : -0.056), 0.13, -0.80], 0.13, 0.13, 0.044, m.primary, hd, 20, 10).rotation.z = Math.PI / 2;
    hCyl(root, [sx + (sx > 0 ? 0.056 : -0.056), 0.13, -0.80], 0.046, 0.046, 0.058, m.accent, hd, 14, 7).rotation.z = Math.PI / 2;
  }
  hCyl(root, [0, 0.13, -0.80], 0.018, 0.018, 0.78, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;

  // Main rectangular slatted teak chaise frame & plush oatmeal outdoor seat cushion
  for (const sx of [-0.35, 0.35]) {
    hBox(root, [sx, 0.30, 0], [0.064, 0.078, 1.98], m.primary, hd, 0.01);
  }
  for (const sz of [-0.96, 0.96]) {
    hBox(root, [0, 0.30, sz], [0.76, 0.078, 0.064], m.primary, hd, 0.01);
  }
  for (let i = 0; i < 6; i++) {
    hBox(root, [0, 0.305, -0.14 + i * 0.20], [0.64, 0.028, 0.11], m.woodLight, hd, 0.004);
  }
  hBox(root, [0, 0.388, 0.37], [0.68, 0.105, 1.18], m.linen, hd, 0.024);
  if (detail) {
    hBox(root, [0, 0.388, 0.37], [0.692, 0.016, 1.192], m.fabric, hd, 0.004);
    hBox(root, [0, 0.30, -0.58], [0.64, 0.032, 0.05], m.accent, hd, 0.005);
  }
  if (armrests) {
    for (const sx of [-0.37, 0.37]) {
      hBox(root, [sx, 0.42, 0.12], [0.044, 0.19, 0.056], m.primary, hd, 0.006);
      hBox(root, [sx, 0.42, -0.26], [0.044, 0.19, 0.056], m.primary, hd, 0.006);
      hBox(root, [sx, 0.52, -0.07], [0.068, 0.038, 0.52], m.woodLight, hd, 0.01);
    }
  }

  // Rigged reclining slatted teak backrest with nested detachable HeadrestBolster
  const back = createHingeOnFrame(root, 'BackrestRecline', localFrame({ x: 0, y: 0.36, z: -0.24 }), {
    axis: 'x',
    range: [0, 44],
  }).group;
  const tilted = group(back, '', [0, 0, 0]);
  tilted.rotation.x = 0.34;
  for (const sx of [-0.30, 0.30]) {
    hBox(tilted, [sx, 0.01, -0.37], [0.048, 0.048, 0.72], m.primary, hd, 0.008);
  }
  hBox(tilted, [0, 0.01, -0.71], [0.65, 0.048, 0.048], m.primary, hd, 0.008);
  for (let i = 0; i < 4; i++) {
    hBox(tilted, [0, 0.012, -0.14 - i * 0.16], [0.56, 0.022, 0.08], m.woodLight, hd, 0.004);
  }
  hBox(tilted, [0, 0.078, -0.37], [0.64, 0.095, 0.68], m.linen, hd, 0.022);
  // Detachable rolled headrest bolster nested cleanly on upper backrest
  const bolster = group(tilted, 'HeadrestBolster', [0, 0.155, -0.58]);
  hCyl(bolster, [0, 0, 0], 0.068, 0.068, 0.50, m.fabric, hd, 16, 8).rotation.z = Math.PI / 2;
  if (detail) {
    hCyl(bolster, [0, 0, 0], 0.028, 0.028, 0.514, m.accent, hd, 10, 6).rotation.z = Math.PI / 2;
  }
  mergeStaticParts(bolster, { tone: 0.22, seed: 704 });
  mergeStaticParts(back, { preserveNames: new Set(['HeadrestBolster']), tone: 0.2, seed: 702 });

  // Rigged sliding right-side poolside drink pullout tray (+X)
  const tray = group(root, 'SlideTray', [0.22, 0.245, 0.16]);
  hBox(tray, [0, 0, 0], [0.36, 0.028, 0.26], m.woodLight, hd, 0.006);
  hBox(tray, [0.175, 0, 0], [0.022, 0.034, 0.27], m.accent, hd, 0.005);
  mergeStaticParts(tray, { tone: 0.18, seed: 703 });

  finalizeHotelModel(root, ['BackrestRecline', 'HeadrestBolster', 'SlideTray'], tone, 701);
  root.animations = [
    makeClip(root, 'Lounger Recline', 3.2, [
      { node: 'BackrestRecline', prop: 'rotation', axis: 'x', values: [0, 38, 38, 0] },
      { node: 'SlideTray', prop: 'position', axis: 'x', values: [0, 0.24, 0.24, 0] },
    ]),
  ];
}

/** HB-08: Resort Pergola Cabana Daybed */
export function buildCedarPergolaDaybed(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveBathB('cedar-pergola-daybed', p, rawParams, 'coastal-resort');
  const drapes = resolved.sheerDrapes !== false;

  // Grounded cedar cabana deck platform resting cleanly on brass corner shoes & 4 square architectural timber posts
  hBox(root, [0, 0.14, 0], [2.08, 0.22, 1.88], m.primary, hd, 0.014);
  for (const [cx, cz] of [[-0.98, -0.88], [0.98, -0.88], [-0.98, 0.88], [0.98, 0.88]] as const) {
    hBox(root, [cx, 0.04, cz], [0.16, 0.08, 0.16], m.accent, hd, 0.008);
    hBox(root, [cx, 1.18, cz], [0.11, 2.20, 0.11], m.primary, hd, 0.01);
    hBox(root, [cx, 2.26, cz], [0.14, 0.06, 0.14], m.accent, hd, 0.008);
  }
  // Overhead perimeter fascia beams, static front/rear pergola slats & rear slatted backrest screen
  for (const sz of [-0.88, 0.88]) {
    hBox(root, [0, 2.24, sz], [2.14, 0.12, 0.11], m.primary, hd, 0.01);
  }
  for (const sx of [-0.98, 0.98]) {
    hBox(root, [sx, 2.24, 0], [0.11, 0.12, 1.94], m.primary, hd, 0.01);
  }
  for (const sz of [-0.70, -0.58, 0.58, 0.70]) {
    hBox(root, [0, 2.26, sz], [1.84, 0.045, 0.055], m.woodLight, false);
  }
  for (let i = 0; i < 6; i++) {
    hBox(root, [0, 0.42 + i * 0.14, -0.88], [1.86, 0.07, 0.036], m.woodLight, false);
  }
  // Wide outdoor daybed mattress & right-side brass curtain rod
  hBox(root, [0, 0.36, 0.04], [1.84, 0.22, 1.66], m.linen, hd, 0.036);
  hCyl(root, [0.91, 2.12, 0], 0.014, 0.014, 1.74, m.accent, hd, 10, 6).rotation.x = Math.PI / 2;
  if (drapes && detail) {
    for (const [dx, dz] of [[-0.90, -0.80], [0.90, -0.80], [-0.90, 0.80]] as const) {
      hCyl(root, [dx, 1.20, dz], 0.08, 0.11, 1.84, m.linen, hd, 12, 6);
      hCyl(root, [dx, 0.96, dz], 0.095, 0.095, 0.04, m.accent, hd, 12, 6);
    }
  }

  // Rigged tilting overhead cedar pergola shade louver bay (anchored on brass side trunnions)
  const louvers = createHingeOnFrame(root, 'RoofLouvers', localFrame({ x: 0, y: 2.24, z: 0 }), {
    axis: 'x',
    range: [-32, 32],
  }).group;
  for (const sx of [-0.91, 0.91]) {
    hCyl(louvers, [sx, 0, 0], 0.018, 0.018, 0.12, m.accent, hd, 10, 6).rotation.z = Math.PI / 2;
  }
  for (const sx of [-0.84, 0.84]) {
    hBox(louvers, [sx, 0, 0], [0.04, 0.05, 0.88], m.accent, false);
  }
  for (let i = -2; i <= 2; i++) {
    hBox(louvers, [0, 0, i * 0.19], [1.66, 0.028, 0.11], m.woodLight, false);
  }
  mergeStaticParts(louvers, { tone: 0.2, seed: 802 });

  // Rigged sliding sheer linen side curtain along right brass rod (-Z slide)
  const curtain = group(root, 'CabanaCurtain', [0.91, 1.20, 0.56]);
  hBox(curtain, [0, 0.92, 0], [0.056, 0.056, 0.42], m.accent, false);
  for (let i = -1; i <= 1; i++) {
    hCyl(curtain, [0, 0.02, i * 0.12], 0.052, 0.068, 1.80, m.linen, hd, 12, 6);
  }
  mergeStaticParts(curtain, { tone: 0.2, seed: 803 });

  // Detachable cluster of resort throw pillows resting solidly on mattress against rear backrest
  const pillows = group(root, 'DaybedPillows', [0, 0.47, -0.58]);
  for (const [px, pz, ry, mat] of [
    [-0.56, 0, 0.18, m.fabric],
    [-0.18, 0.03, -0.08, m.marble],
    [0.18, 0.03, 0.08, m.fabric],
    [0.56, 0, -0.18, m.marble],
  ] as const) {
    const pil = hBox(pillows, [px, 0.16, pz], [0.38, 0.32, 0.14], mat, hd, 0.045);
    pil.rotation.set(-0.22, ry, 0);
  }
  mergeStaticParts(pillows, { tone: 0.24, seed: 804 });

  finalizeHotelModel(root, ['RoofLouvers', 'CabanaCurtain', 'DaybedPillows'], tone, 801);
  root.animations = [
    makeClip(root, 'Cabana Shade', 3.4, [
      { node: 'RoofLouvers', prop: 'rotation', axis: 'x', values: [0, -26, 26, 0] },
      { node: 'CabanaCurtain', prop: 'position', axis: 'z', values: [0, -0.52, -0.52, 0] },
    ]),
  ];
}

/** HB-09: Cantilever Resort Patio Umbrella */
export function buildCantileverPatioUmbrella(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveBathB('cantilever-patio-umbrella', p, rawParams, 'coastal-resort');
  const windVent = resolved.windVent !== false;
  const bz = -0.76;

  // Heavy grounded octagonal granite/slate ballast plinth & brass turntable collar
  hCyl(root, [0, 0.06, bz], 0.46, 0.50, 0.12, m.metalDark, hd, 8, 8);
  hCyl(root, [0, 0.145, bz], 0.24, 0.28, 0.055, m.marble, hd, 8, 8);
  hCyl(root, [0, 0.195, bz], 0.11, 0.125, 0.06, m.accent, hd, 16, 8);

  // Rigged swiveling anodized-brass cantilever mast assembly (with nested tilting octagonal canopy)
  const mast = createHingeOnFrame(root, 'MastSwivel', localFrame({ x: 0, y: 0.20, z: bz }), {
    axis: 'y',
    range: [-45, 45],
  }).group;
  hCyl(mast, [0, 0.78, 0], 0.036, 0.042, 1.56, m.accent, hd, 16, 8);
  hBox(mast, [0, 0.96, 0.06], [0.08, 0.18, 0.08], m.metalDark, hd, 0.01);
  if (detail) {
    hCyl(mast, [0.06, 0.96, 0.06], 0.012, 0.012, 0.08, m.accent, hd, 8, 5).rotation.z = Math.PI / 2;
  }
  const boomPts: Point[] = [
    [0, 1.50, 0],
    [0, 1.72, 0.26],
    [0, 1.94, 0.68],
    [0, 2.14, 1.14],
  ];
  hTubePath(mast, boomPts, 0.026, m.accent, hd);
  hStrut(mast, [0, 1.05, 0.02], [0, 1.88, 0.58], 0.017, m.accent, hd);

  // Rigged tilting wide octagonal matte canvas canopy nested cleanly atop cantilever boom apex
  const canopy = createHingeOnFrame(mast, 'CanopyTilt', localFrame({ x: 0, y: 2.14, z: 1.14 }), {
    axis: 'x',
    range: [-14, 24],
  }).group;
  hCyl(canopy, [0, 0, 0], 0.07, 0.06, 0.09, m.accent, hd, 14, 7);
  hCyl(canopy, [0, 0.11, 0], 0.16, 1.08, 0.24, m.primary, hd, 8, 8);
  hArcSlab(canopy, { yBottom: -0.04, height: 0.06, innerR: 1.02, outerR: 1.08, startAngle: 0, endAngle: Math.PI * 2, mat: m.primary, hd, segs: 8 });
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    hStrut(canopy, [0, 0.01, 0], [Math.cos(a) * 0.98, 0.01, Math.sin(a) * 0.98], 0.011, m.accent, hd);
  }
  if (windVent) {
    hCyl(canopy, [0, 0.25, 0], 0.08, 0.36, 0.10, m.primary, hd, 8, 8);
  }
  hCyl(canopy, [0, 0.32, 0], 0.022, 0.036, 0.07, m.accent, hd, 12, 6);
  mergeStaticParts(canopy, { tone: 0.22, seed: 903 });
  mergeStaticParts(mast, { preserveNames: new Set(['CanopyTilt']), tone: 0.16, seed: 902 });

  // Detachable 4 interlocking granite quadrant ballast weights seated around the base plinth
  const weights = group(root, 'BaseWeights', [0, 0, bz]);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const wx = Math.cos(a) * 0.32;
    const wz = Math.sin(a) * 0.32;
    const plate = hBox(weights, [wx, 0.135, wz], [0.28, 0.058, 0.28], m.metalDark, hd, 0.01);
    plate.rotation.y = a;
    if (detail) {
      const handle = hBox(weights, [Math.cos(a) * 0.40, 0.172, Math.sin(a) * 0.40], [0.09, 0.016, 0.022], m.accent, hd, 0.003);
      handle.rotation.y = -a + Math.PI / 2;
    }
  }
  mergeStaticParts(weights, { tone: 0.2, seed: 904 });

  finalizeHotelModel(root, ['MastSwivel', 'CanopyTilt', 'BaseWeights'], tone, 901);
  root.animations = [
    makeClip(root, 'Shade Adjust', 3.4, [
      { node: 'MastSwivel', prop: 'rotation', axis: 'y', values: [0, -34, 34, 0] },
      { node: 'CanopyTilt', prop: 'rotation', axis: 'x', values: [0, 18, -10, 0] },
    ]),
  ];
}

/** HB-10: Cedar-Clad Spa Hot Tub */
export function buildCedarOutdoorHotTub(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveBathB('cedar-outdoor-hot-tub', p, rawParams, 'coastal-resort');
  const hasWater = resolved.spaWater !== false;

  // Grounded octagonal cedar floor base, thick cedar tub shell, molded inner stone bench & brass barrel bands
  hCyl(root, [0, 0.09, 0], 0.96, 0.98, 0.18, m.woodDark, hd, 8, 8);
  hArcSlab(root, { yBottom: 0.16, height: 0.72, innerR: 0.77, outerR: 0.97, startAngle: 0, endAngle: Math.PI * 2, mat: m.primary, hd, segs: 8 });
  const benchRing = hArcSlab(root, { yBottom: 0.18, height: 0.26, innerR: 0.45, outerR: 0.785, startAngle: 0, endAngle: Math.PI * 2, mat: m.marble, hd, segs: 8 });
  benchRing.rotation.y = Math.PI / 4;
  hArcSlab(root, { yBottom: 0.87, height: 0.048, innerR: 0.75, outerR: 1.00, startAngle: 0, endAngle: Math.PI * 2, mat: m.woodLight, hd, segs: 8 });
  for (const by of [0.28, 0.68]) {
    hArcSlab(root, { yBottom: by, height: 0.036, innerR: 0.955, outerR: 0.992, startAngle: 0, endAngle: Math.PI * 2, mat: m.accent, hd, bevel: 0.004, segs: 8 });
  }
  if (detail) {
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      hBox(root, [Math.cos(a) * 0.935, 0.52, Math.sin(a) * 0.935], [0.025, 0.68, 0.055], m.woodLight, false).rotation.y = -a;
    }
  }
  // Shimmering aqua water volume & angled brass spa control bezel
  if (hasWater) {
    hCyl(root, [0, 0.72, 0], 0.785, 0.785, 0.05, m.water, hd, 16, 8);
  }
  hBox(root, [0.42, 0.93, 0.78], [0.20, 0.032, 0.11], m.accent, hd, 0.006).rotation.y = -0.45;
  hBox(root, [0.42, 0.948, 0.78], [0.13, 0.01, 0.055], m.glow, false).rotation.y = -0.45;

  // Integrated two-tier slatted teak entry steps attached cleanly to front face (+Z)
  for (const sx of [-0.42, 0.42]) {
    hBox(root, [sx, 0.22, 1.05], [0.06, 0.44, 0.36], m.primary, hd, 0.008);
    hBox(root, [sx, 0.11, 1.28], [0.06, 0.22, 0.24], m.primary, hd, 0.008);
  }
  hBox(root, [0, 0.445, 1.05], [0.94, 0.044, 0.30], m.woodLight, hd, 0.008);
  hBox(root, [0, 0.225, 1.28], [0.94, 0.044, 0.28], m.woodLight, hd, 0.008);

  // Rigged swirling spa jet ripples anchored via submerged central brass hydro-jet diffuser
  const ripples = createHingeOnFrame(root, 'JetRipples', localFrame({ x: 0, y: 0.74, z: 0 }), {
    axis: 'y',
    range: [0, 360],
  }).group;
  hCyl(ripples, [0, -0.28, 0], 0.048, 0.068, 0.58, m.accent, hd, 12, 6);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const pts: Point[] = [
      [Math.cos(a) * 0.12, 0.01, Math.sin(a) * 0.12],
      [Math.cos(a + 0.42) * 0.34, 0.025, Math.sin(a + 0.42) * 0.34],
      [Math.cos(a + 0.85) * 0.56, 0.012, Math.sin(a + 0.85) * 0.56],
    ];
    hTubePath(ripples, pts, 0.022, m.water, hd);
    if (detail) hSphere(ripples, pts[2] ?? [0.4, 0.01, 0], 0.056, m.linen, hd);
  }
  mergeStaticParts(ripples, { tone: 0.14, seed: 1002 });

  // Detachable teak-and-brass spa rim drink & towel caddy clipped onto right coping
  const tray = group(root, 'SpaStepTray', [0.88, 0.918, 0.22]);
  hBox(tray, [0, 0, 0], [0.34, 0.032, 0.46], m.woodLight, hd, 0.008);
  hBox(tray, [-0.14, -0.05, 0], [0.03, 0.11, 0.36], m.accent, hd, 0.005);
  hCyl(tray, [0.04, 0.07, -0.10], 0.036, 0.03, 0.11, m.glass, hd, 12, 6);
  hCyl(tray, [0.04, 0.07, 0.02], 0.036, 0.03, 0.11, m.glass, hd, 12, 6);
  hBox(tray, [0.02, 0.036, 0.14], [0.20, 0.04, 0.12], m.linen, hd, 0.01);
  mergeStaticParts(tray, { tone: 0.2, seed: 1003 });

  finalizeHotelModel(root, ['JetRipples', 'SpaStepTray'], tone, 1001);
  root.animations = [
    makeClip(root, 'Spa Jets', 3.6, [
      { node: 'JetRipples', prop: 'rotation', axis: 'y', values: [0, 180, 360] },
    ]),
  ];
}

/** HB-11: Upholstered Spa Massage Table */
export function buildSpaMassageTable(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveBathB('spa-massage-table', p, rawParams, 'grand-heritage');
  const shelf = resolved.lowerShelf !== false;

  // Architectural walnut H-frame base grounded on satin-brass ferrules
  for (const [lx, lz] of [[-0.34, -0.66], [0.34, -0.66], [-0.34, 0.66], [0.34, 0.66]] as const) {
    hBox(root, [lx, 0.036, lz], [0.088, 0.072, 0.088], m.accent, hd, 0.008);
    hBox(root, [lx, 0.39, lz], [0.068, 0.64, 0.068], m.primary, hd, 0.01);
  }
  for (const sz of [-0.66, 0.66]) {
    hBox(root, [0, 0.22, sz], [0.68, 0.056, 0.056], m.primary, hd, 0.008);
  }
  hBox(root, [0, 0.22, 0], [0.16, 0.052, 1.32], m.primary, hd, 0.008);
  if (shelf) {
    for (let i = -2; i <= 2; i++) {
      hBox(root, [i * 0.13, 0.242, 0], [0.095, 0.024, 1.28], m.woodLight, hd, 0.005);
    }
  }
  // Upper walnut apron frame & thick plush lower leather/linen cushion deck
  hBox(root, [0, 0.685, 0], [0.76, 0.09, 1.74], m.primary, hd, 0.012);
  hBox(root, [0, 0.785, 0.32], [0.82, 0.125, 1.14], m.linen, hd, 0.032);
  if (detail) {
    hBox(root, [0, 0.735, 0.32], [0.832, 0.018, 1.152], m.accent, hd, 0.004);
  }

  // Rigged inclining upper torso BackLift deck (+X raises -Z head section) with nested FaceCradle
  const lift = createHingeOnFrame(root, 'BackLift', localFrame({ x: 0, y: 0.73, z: -0.27 }), {
    axis: 'x',
    range: [0, 42],
  }).group;
  hCyl(lift, [0, 0, 0], 0.016, 0.016, 0.72, m.accent, hd, 10, 6).rotation.z = Math.PI / 2;
  hBox(lift, [0, 0.016, -0.32], [0.70, 0.032, 0.58], m.woodDark, hd, 0.008);
  hBox(lift, [0, 0.072, -0.32], [0.82, 0.115, 0.60], m.linen, hd, 0.03);
  for (const sx of [-0.11, 0.11]) {
    hCyl(lift, [sx, 0.016, -0.64], 0.014, 0.014, 0.10, m.accent, hd, 10, 6).rotation.x = Math.PI / 2;
  }

  // Rigged tilting contoured face-cradle bolster mounted on twin brass rods
  const cradle = createHingeOnFrame(lift, 'FaceCradle', localFrame({ x: 0, y: 0.02, z: -0.68 }), {
    axis: 'x',
    range: [-24, 24],
  }).group;
  for (const sx of [-0.11, 0.11]) {
    hCyl(cradle, [sx, 0, -0.05], 0.011, 0.011, 0.14, m.accent, hd, 10, 6).rotation.x = Math.PI / 2;
  }
  hBox(cradle, [0, 0.012, -0.14], [0.26, 0.022, 0.18], m.woodDark, hd, 0.006);
  hArcSlab(cradle, { cx: 0, cz: -0.14, yBottom: 0.022, height: 0.068, innerR: 0.075, outerR: 0.15, startAngle: -0.35, endAngle: Math.PI + 0.35, mat: m.linen, hd, segs: hd ? 16 : 8 });
  mergeStaticParts(cradle, { tone: 0.18, seed: 1103 });
  mergeStaticParts(lift, { preserveNames: new Set(['FaceCradle']), tone: 0.2, seed: 1102 });

  // Detachable folded spa towels & dark basalt hot-massage stones resting on lower center shelf
  const stack = group(root, 'SpaTowelStack', [0, 0.254, 0.04]);
  for (let i = 0; i < 3; i++) {
    hBox(stack, [-0.12, 0.026 + i * 0.048, 0], [0.28, 0.044, 0.36], i === 1 ? m.fabric : m.linen, hd, 0.014);
  }
  hBox(stack, [0.16, 0.016, 0], [0.22, 0.026, 0.30], m.woodDark, hd, 0.006);
  for (const [sx, sz, sc] of [[0.14, -0.06, 0.07], [0.19, 0.04, 0.062], [0.12, 0.06, 0.056]] as const) {
    hSphere(stack, [sx, 0.046, sz], [sc, sc * 0.56, sc * 1.15], m.metalDark, hd);
  }
  mergeStaticParts(stack, { tone: 0.24, seed: 1104 });

  finalizeHotelModel(root, ['BackLift', 'FaceCradle', 'SpaTowelStack'], tone, 1101);
  root.animations = [
    makeClip(root, 'Table Adjust', 3.2, [
      { node: 'BackLift', prop: 'rotation', axis: 'x', values: [0, 36, 36, 0] },
      { node: 'FaceCradle', prop: 'rotation', axis: 'x', values: [0, -18, 16, 0] },
    ]),
  ];
}
