import type * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish } from '../parts';
import { hotelLobbyMeta } from '../expansion/meta/hotel-lobby';
import { addFlutedTier, addSmoothUBand } from './hotel-curved-geometry';
import {
  addSwivelCaster,
  addTaperedFoot,
  finalizeHotelModel,
  hBox,
  hCyl,
  hSphere,
  hStrut,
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

/** HL-08: Curved Velvet Lounge Sofa */
export function buildCurvedVelvetSofa(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('curved-velvet-sofa', p, rawParams, 'art-deco-emerald');
  const tufted = resolved.channelTufting !== false;
  const cSegs = hd ? 14 : 5;

  // Grounded satin-brass curved plinth & continuous deep rounded-back lounge sofa deck (zero boxy cutout!)
  const shell = group(root, '', [0, 0, 0]);
  shell.rotation.y = Math.PI;

  addSmoothUBand(shell, { halfW: 1.18, frontZ: 0.54, rearZ: -0.44, cornerR: 0.50, wallT: 0.94, yBottom: 0, height: 0.09, mat: m.accent, cornerSegs: cSegs });
  hBox(root, [0, 0.045, 0.06], [1.14, 0.088, 0.72], m.accent, hd, 0.008);
  addSmoothUBand(shell, { halfW: 1.22, frontZ: 0.56, rearZ: -0.46, cornerR: 0.52, wallT: 0.98, yBottom: 0.09, height: 0.07, mat: m.woodDark, cornerSegs: cSegs });
  hBox(root, [0, 0.125, 0.06], [1.18, 0.068, 0.76], m.woodDark, hd, 0.008);
  // Deep continuous plush curved velvet seat deck (y = 0.16..0.44)
  addSmoothUBand(shell, { halfW: 1.23, frontZ: 0.56, rearZ: -0.46, cornerR: 0.52, wallT: 0.98, yBottom: 0.16, height: 0.28, mat: m.primary, cornerSegs: cSegs });
  hBox(root, [0, 0.30, 0.06], [1.20, 0.278, 0.78], m.primary, hd, 0.022);
  // Curved sculptural backrest & wraparound arms (y = 0.44..0.86)
  addSmoothUBand(shell, { halfW: 1.23, frontZ: 0.56, rearZ: -0.34, cornerR: 0.52, wallT: 0.24, yBottom: 0.44, height: 0.42, mat: m.primary, cornerSegs: cSegs });

  // Optional vertical velvet channel-tufting flutes across the outer back curve
  if (tufted && detail) {
    addFlutedTier(shell, {
      halfW: 1.228,
      frontZ: 0.558,
      rearZ: -0.32,
      cornerR: 0.518,
      yBottom: 0.455,
      height: 0.39,
      reeds: hd ? 30 : 12,
      amplitude: 0.018,
      mat: m.primary,
    });
  }

  // Rigged swiveling satin-brass cocktail tablet arm mounted at front-right cheek
  hCyl(root, [1.14, 0.36, 0.38], 0.022, 0.026, 0.38, m.accent, hd, 12, 6);
  const tablet = createHingeOnFrame(root, 'TabletArm', localFrame({ x: 1.14, y: 0.58, z: 0.38 }), {
    axis: 'y',
    range: [-42, 32],
  }).group;
  hCyl(tablet, [0, 0, 0], 0.024, 0.024, 0.07, m.accent, hd, 10, 6);
  hBox(tablet, [-0.14, 0.02, 0.08], [0.30, 0.024, 0.04], m.accent, hd, 0.006);
  hCyl(tablet, [-0.26, 0.045, 0.10], 0.165, 0.165, 0.026, m.accent, hd, 20, 8);
  hCyl(tablet, [-0.26, 0.056, 0.10], 0.15, 0.15, 0.014, m.marble, hd, 20, 8);
  mergeStaticParts(tablet, { tone: 0.16, seed: 802 });

  // Detachable warm champagne-tone bolster throw pillows resting solidly on seat cushion
  const pillows = group(root, 'BolsterPillows', [0, 0.515, 0]);
  for (const s of [-1, 1]) {
    const bol = hCyl(pillows, [s * 0.72, 0, -0.14], 0.082, 0.082, 0.42, m.marble, hd, 16, 8);
    bol.rotation.z = Math.PI / 2;
    bol.rotation.y = s * 0.34;
    if (detail) {
      const btn = hCyl(pillows, [s * 0.72, 0, -0.14], 0.024, 0.024, 0.436, m.accent, hd, 10, 6);
      btn.rotation.z = Math.PI / 2;
      btn.rotation.y = s * 0.34;
    }
  }
  mergeStaticParts(pillows, { tone: 0.22, seed: 803 });

  finalizeHotelModel(root, ['TabletArm', 'BolsterPillows'], tone, 801);
  root.animations = [
    makeClip(root, 'Tablet Swivel', 2.8, [
      { node: 'TabletArm', prop: 'rotation', axis: 'y', values: [0, -34, 24, 0] },
    ]),
  ];
}

/** HL-09: Travertine Coffee Table */
export function buildTravertineCoffeeTable(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('travertine-coffee-table', p, rawParams, 'coastal-resort');
  const shelf = resolved.lowerShelf !== false;

  // Twin fluted travertine & brass cylindrical pedestals grounded at y = 0
  for (const s of [-1, 1]) {
    const px = s * 0.48;
    hCyl(root, [px, 0.025, 0], 0.20, 0.21, 0.05, m.accent, hd, 20, 8);
    hCyl(root, [px, 0.24, 0], 0.185, 0.185, 0.38, m.primary, hd, 20, 8);
    hCyl(root, [px, 0.432, 0], 0.195, 0.195, 0.024, m.accent, hd, 20, 8);
    if (detail) {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI * 2) / 10;
        hCyl(root, [px + Math.cos(a) * 0.182, 0.24, Math.sin(a) * 0.182], 0.018, 0.018, 0.35, m.marble, hd, 6, 4);
      }
    }
  }

  // Optional slatted satin-brass lower display gallery between pedestals
  if (shelf) {
    hBox(root, [0, 0.14, 0], [0.96, 0.026, 0.46], m.accent, hd, 0.008);
    if (detail) {
      for (let i = -2; i <= 2; i++) {
        hBox(root, [0, 0.16, i * 0.08], [0.76, 0.012, 0.036], m.woodDark, hd, 0.003);
      }
    }
  }

  // Sculptural oval-stadium travertine tabletop (y = 0.46..0.53 > 0.50 studio min) + center apron drawer housing
  hBox(root, [0, 0.412, 0], [0.74, 0.072, 0.54], m.woodDark, hd, 0.008);
  hBox(root, [0, 0.495, 0], [1.14, 0.068, 0.88], m.primary, hd, 0.018);
  for (const s of [-1, 1]) {
    hCyl(root, [s * 0.56, 0.495, 0], 0.44, 0.44, 0.068, m.primary, hd, 24, 10);
  }
  hBox(root, [0, 0.456, 0], [1.08, 0.018, 0.80], m.accent, hd, 0.006);

  // Rigged concealed sliding coaster drawer (+Z slide)
  const drawer = group(root, 'CoasterDrawer', [0, 0.415, 0.275]);
  hBox(drawer, [0, 0, -0.18], [0.48, 0.06, 0.34], m.woodDark, false);
  hBox(drawer, [0, 0, 0], [0.52, 0.068, 0.022], m.accent, hd, 0.006);
  if (detail) {
    const pull = hCyl(drawer, [0, 0, 0.024], 0.007, 0.007, 0.14, m.accent, hd, 8, 5);
    pull.rotation.z = Math.PI / 2;
  }
  mergeStaticParts(drawer, { tone: 0.16, seed: 902 });

  // Detachable ceramic floral centerpiece vessel & botanical stems
  const vase = group(root, 'CenterpieceVase', [0, 0.53, 0]);
  hCyl(vase, [0, 0.03, 0], 0.09, 0.07, 0.06, m.accent, hd, 14, 7);
  hSphere(vase, [0, 0.13, 0], [0.22, 0.21, 0.22], m.linen, hd);
  hCyl(vase, [0, 0.24, 0], 0.058, 0.072, 0.07, m.linen, hd, 14, 7);
  for (const [dx, dz, h] of [[-0.08, 0.04, 0.38], [0.09, -0.05, 0.41], [0.02, 0.07, 0.35]] as const) {
    hStrut(vase, [0, 0.24, 0], [dx, h, dz], 0.009, m.foliage, hd);
    hSphere(vase, [dx, h, dz], [0.09, 0.055, 0.09], m.foliage, hd);
  }
  mergeStaticParts(vase, { tone: 0.24, seed: 903 });

  finalizeHotelModel(root, ['CoasterDrawer', 'CenterpieceVase'], tone, 901);
  root.animations = [
    makeClip(root, 'Drawer Pull', 2.8, [
      { node: 'CoasterDrawer', prop: 'position', axis: 'z', values: [0, 0.22, 0.22, 0] },
    ]),
  ];
}

/** HL-10: Rolling Valet Key Podium */
export function buildValetPodiumStand(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('valet-podium-stand', p, rawParams, 'grand-heritage');
  const caddy = resolved.umbrellaHolder !== false;

  // Grounded front tapered feet + twin rear rolling swivel casters
  addTaperedFoot(root, -0.26, 0.20, 0.11, 0.03, m.woodDark, m.accent, hd);
  addTaperedFoot(root, 0.26, 0.20, 0.11, 0.03, m.woodDark, m.accent, hd);
  addSwivelCaster(root, -0.26, -0.20, 0.11, 0.045, m, hd, 'RearLeftWheel');
  addSwivelCaster(root, 0.26, -0.20, 0.11, 0.045, m, hd, 'RearRightWheel');

  // Main walnut lectern cabinet (0.68 x 0.96 x 0.56 m) with framed front panel & brass kick rail
  hBox(root, [0, 0.125, 0], [0.68, 0.04, 0.56], m.accent, hd, 0.008);
  hBox(root, [0, 0.58, 0], [0.64, 0.88, 0.52], m.primary, hd, 0.012);
  // Sloped upper collar frame around writing well
  hBox(root, [0, 1.04, 0.24], [0.68, 0.08, 0.06], m.woodDark, hd, 0.008);
  hBox(root, [0, 1.09, -0.24], [0.68, 0.16, 0.06], m.woodDark, hd, 0.008);
  for (const s of [-1, 1]) {
    hBox(root, [s * 0.31, 1.06, 0], [0.05, 0.12, 0.52], m.woodDark, hd, 0.006);
  }
  if (detail) {
    hBox(root, [0, 0.58, 0.266], [0.50, 0.68, 0.016], m.woodLight, hd, 0.006);
    hBox(root, [0, 0.58, 0.278], [0.54, 0.022, 0.012], m.accent, hd, 0.003);
    hBox(root, [0, 0.92, 0.278], [0.54, 0.022, 0.012], m.accent, hd, 0.003);
  }
  if (caddy) {
    hCyl(root, [0.38, 0.44, 0], 0.062, 0.056, 0.56, m.accent, hd, 14, 7);
    hBox(root, [0.34, 0.62, 0], [0.06, 0.03, 0.08], m.accent, hd, 0.004);
    hBox(root, [0.34, 0.24, 0], [0.06, 0.03, 0.08], m.accent, hd, 0.004);
  }

  // Rigged hinged writing desk lid tilting cleanly upward around rear hinge
  const lid = createHingeOnFrame(root, 'WritingLid', localFrame({ x: 0, y: 1.16, z: -0.21 }), {
    axis: 'x',
    range: [-48, 0],
  }).group;
  const deck = hBox(lid, [0, -0.02, 0.26], [0.70, 0.032, 0.56], m.woodLight, hd, 0.008);
  deck.rotation.x = 0.14;
  hBox(lid, [0, -0.05, 0.52], [0.66, 0.032, 0.024], m.accent, hd, 0.005);
  mergeStaticParts(lid, { tone: 0.18, seed: 1002 });

  // Detachable curbside valet header placard seated on rear lip
  const sign = group(root, 'CurbsideSign', [0, 1.17, -0.25]);
  for (const sx of [-0.20, 0.20]) {
    hCyl(sign, [sx, 0.05, 0], 0.012, 0.014, 0.10, m.accent, hd, 8, 5);
  }
  hBox(sign, [0, 0.16, 0], [0.56, 0.16, 0.026], m.accent, hd, 0.006);
  hBox(sign, [0, 0.16, 0], [0.50, 0.11, 0.032], m.metalDark, hd, 0.004);
  mergeStaticParts(sign, { tone: 0.18, seed: 1003 });

  finalizeHotelModel(root, ['RearLeftWheel', 'RearRightWheel', 'WritingLid', 'CurbsideSign'], tone, 1001);
  root.animations = [
    makeClip(root, 'Valet Open', 3.0, [
      { node: 'WritingLid', prop: 'rotation', axis: 'x', values: [0, -40, -40, 0] },
      { node: 'RearLeftWheel', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'RearRightWheel', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
    ]),
  ];
}

/** HL-11: Touchscreen Self-Service Kiosk */
export function buildTouchscreenCheckInKiosk(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('touchscreen-check-in-kiosk', p, rawParams, 'boutique-slate');
  const reader = resolved.cardReader !== false;

  // Weighted chamfered architectural floor base (0.68 x 0.07 x 0.58 m) & tapered kiosk monolith
  hBox(root, [0, 0.032, 0], [0.68, 0.064, 0.58], m.primary, hd, 0.014);
  hBox(root, [0, 0.072, 0], [0.60, 0.024, 0.50], m.accent, hd, 0.008);
  hBox(root, [0, 0.67, -0.02], [0.46, 1.18, 0.34], m.primary, hd, 0.016);
  for (const s of [-1, 1]) {
    hBox(root, [s * 0.236, 0.67, -0.02], [0.024, 1.14, 0.06], m.accent, hd, 0.006);
  }
  // Angled waist shelf & contactless card tap reader (proud of 0.46 m monolith to avoid coplanar sides)
  hBox(root, [0, 0.96, 0.18], [0.50, 0.045, 0.18], m.accent, hd, 0.008);
  if (reader && detail) {
    const pad = hBox(root, [-0.10, 1.00, 0.21], [0.14, 0.024, 0.11], m.metalDark, hd, 0.006);
    pad.rotation.x = 0.22;
    hBox(root, [0.10, 0.995, 0.21], [0.12, 0.018, 0.08], m.chrome, hd, 0.004);
  }

  // Rigged tilting touchscreen display head atop brass stanchion neck
  hCyl(root, [0, 1.31, -0.02], 0.044, 0.056, 0.14, m.accent, hd, 14, 7);
  const screen = createHingeOnFrame(root, 'TouchScreen', localFrame({ x: 0, y: 1.42, z: 0.01 }), {
    axis: 'x',
    range: [-16, 16],
  }).group;
  hBox(screen, [0, 0.04, 0], [0.56, 0.42, 0.046], m.metalDark, hd, 0.012);
  hBox(screen, [0, 0.04, 0.022], [0.51, 0.37, 0.01], m.chrome, hd, 0.004);
  if (detail) {
    hBox(screen, [0, 0.16, 0.03], [0.36, 0.055, 0.006], m.accent, hd, 0.002);
    hBox(screen, [-0.11, -0.04, 0.03], [0.18, 0.12, 0.006], m.glow, hd, 0.002);
    hBox(screen, [0.11, -0.04, 0.03], [0.18, 0.12, 0.006], m.linen, hd, 0.002);
  }
  mergeStaticParts(screen, { tone: 0.15, seed: 1102 });

  // Rigged lower receipt-printer service access hatch swinging cleanly forward
  const hatch = createHingeOnFrame(root, 'ReceiptHatch', localFrame({ x: 0, y: 0.42, z: 0.156 }), {
    axis: 'x',
    range: [0, 68],
  }).group;
  hBox(hatch, [0, 0.16, 0.012], [0.34, 0.30, 0.022], m.woodLight, hd, 0.006);
  if (detail) {
    hBox(hatch, [0, 0.27, 0.028], [0.12, 0.018, 0.012], m.accent, hd, 0.003);
  }
  mergeStaticParts(hatch, { tone: 0.18, seed: 1103 });

  // Detachable side brass-and-acrylic brochure pocket
  const pocket = group(root, 'BrochurePocket', [0.26, 0.72, 0.01]);
  hBox(pocket, [0, 0, 0], [0.06, 0.28, 0.18], m.accent, hd, 0.006);
  hBox(pocket, [0.028, 0.02, 0], [0.016, 0.22, 0.15], m.glass, hd, 0.004);
  if (detail) {
    hBox(pocket, [0.004, 0.06, 0], [0.024, 0.24, 0.12], m.linen, hd, 0.003);
  }
  mergeStaticParts(pocket, { tone: 0.2, seed: 1104 });

  finalizeHotelModel(root, ['TouchScreen', 'ReceiptHatch', 'BrochurePocket'], tone, 1101);
  root.animations = [
    makeClip(root, 'Kiosk Service', 3.2, [
      { node: 'TouchScreen', prop: 'rotation', axis: 'x', values: [0, -14, 12, 0] },
      { node: 'ReceiptHatch', prop: 'rotation', axis: 'x', values: [0, 56, 56, 0] },
    ]),
  ];
}

/** HL-12: Fluted Brass Umbrella Stand (scaleClass: 'real-prop') */
export function buildBrassUmbrellaStand(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('brass-umbrella-stand', p, rawParams, 'grand-heritage');
  const rings = resolved.ringHandles !== false;

  // Grounded turned walnut & brass plinth base + fluted cylindrical depository barrel (~0.34 x 0.72 x 0.34 m)
  hCyl(root, [0, 0.028, 0], 0.16, 0.17, 0.056, m.primary, hd, 22, 10);
  hCyl(root, [0, 0.068, 0], 0.155, 0.16, 0.028, m.accent, hd, 22, 10);
  hCyl(root, [0, 0.31, 0], 0.145, 0.142, 0.46, m.primary, hd, 22, 10);
  hCyl(root, [0, 0.548, 0], 0.158, 0.152, 0.034, m.accent, hd, 22, 10);
  hCyl(root, [0, 0.556, 0], 0.126, 0.126, 0.024, m.metalDark, hd, 18, 8);
  if (detail) {
    const ribs = hd ? 18 : 10;
    for (let i = 0; i < ribs; i++) {
      const a = (i * Math.PI * 2) / ribs;
      hCyl(root, [Math.cos(a) * 0.144, 0.31, Math.sin(a) * 0.144], 0.011, 0.011, 0.43, m.accent, hd, 8, 4);
    }
    if (rings) {
      for (const s of [-1, 1]) {
        hSphere(root, [s * 0.16, 0.44, 0], 0.036, m.accent, hd);
        hCyl(root, [s * 0.17, 0.39, 0], 0.032, 0.032, 0.012, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;
      }
    }
  }

  // Rigged lower brass drip-pan cleanout hatch hinged cleanly on front edge
  const hatch = createHingeOnFrame(root, 'DripHatch', localFrame({ x: 0.08, y: 0.13, z: 0.14 }), {
    axis: 'y',
    range: [0, 82],
  }).group;
  hBox(hatch, [-0.08, 0, 0.012], [0.16, 0.08, 0.018], m.accent, hd, 0.005);
  hSphere(hatch, [-0.13, 0, 0.026], 0.018, m.woodDark, hd);
  mergeStaticParts(hatch, { tone: 0.15, seed: 1202 });

  // Detachable folded umbrella bundle seated cleanly inside barrel well
  const bundle = group(root, 'UmbrellaBundle', [0, 0, 0]);
  const addUmbrella = (ox: number, oz: number, tiltX: number, tiltZ: number, clothMat: T.Material) => {
    const u = group(bundle, '', [ox, 0.34, oz]);
    u.rotation.set(tiltX, 0, tiltZ);
    hCyl(u, [0, 0.08, 0], 0.028, 0.018, 0.42, clothMat, hd, 12, 6);
    hCyl(u, [0, 0.33, 0], 0.009, 0.009, 0.14, m.woodDark, hd, 8, 5);
    hBox(u, [0.022, 0.40, 0], [0.056, 0.018, 0.018], m.woodDark, hd, 0.006);
    hCyl(u, [0.044, 0.38, 0], 0.009, 0.009, 0.042, m.woodDark, hd, 8, 5);
  };
  addUmbrella(-0.04, 0.02, 0.06, 0.10, m.fabric);
  addUmbrella(0.04, -0.03, -0.07, -0.09, m.metalDark);
  mergeStaticParts(bundle, { tone: 0.22, seed: 1203 });

  finalizeHotelModel(root, ['DripHatch', 'UmbrellaBundle'], tone, 1201);
  root.animations = [
    makeClip(root, 'Drip Hatch Open', 2.6, [
      { node: 'DripHatch', prop: 'rotation', axis: 'y', values: [0, 74, 74, 0] },
    ]),
  ];
}

/** HL-13: Brass Display Directory Easel */
export function buildBrassDirectoryEasel(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('brass-directory-easel', p, rawParams, 'grand-heritage');
  const shelf = resolved.brassShelf !== false;

  // Twin tapered front brass tripod legs grounded at y = 0 with turned brass feet
  for (const s of [-1, 1]) {
    hCyl(root, [s * 0.34, 0.022, 0.24], 0.028, 0.034, 0.044, m.accent, hd, 12, 6);
    hStrut(root, [s * 0.34, 0.03, 0.24], [s * 0.16, 1.54, -0.04], 0.019, m.accent, hd);
  }
  hStrut(root, [-0.29, 0.46, 0.16], [0.29, 0.46, 0.16], 0.014, m.accent, hd);
  hStrut(root, [-0.18, 1.46, -0.03], [0.18, 1.46, -0.03], 0.016, m.accent, hd);

  // Angled framed directory display board resting solidly on front legs
  const board = group(root, '', [0, 1.10, 0.07]);
  board.rotation.x = -0.18;
  hBox(board, [0, 0, -0.01], [0.74, 0.90, 0.056], m.primary, hd, 0.012);
  hBox(board, [-0.37, 0, -0.01], [0.045, 0.90, 0.068], m.accent, hd, 0.008);
  hBox(board, [0.37, 0, -0.01], [0.045, 0.90, 0.068], m.accent, hd, 0.008);
  hBox(board, [0, 0.44, -0.01], [0.78, 0.045, 0.068], m.accent, hd, 0.008);
  hBox(board, [0, -0.44, -0.01], [0.78, 0.045, 0.068], m.accent, hd, 0.008);
  if (shelf) {
    hBox(board, [0, -0.46, 0.055], [0.76, 0.032, 0.09], m.accent, hd, 0.006);
  }
  if (detail) {
    for (let i = -3; i <= 3; i++) {
      box(board, [0, i * 0.095, 0.022], [0.52, 0.016, 0.008], m.linen);
    }
  }

  // Rigged hinged glazed showcase cover door on left edge of directory board
  const door = createHingeOnFrame(root, 'DisplayDoor', localFrame({ x: -0.37, y: 1.10, z: 0.12 }), {
    axis: 'y',
    range: [-88, 0],
  }).group;
  const doorPanel = group(door, '', [0, 0, 0]);
  doorPanel.rotation.x = -0.18;
  hBox(doorPanel, [0.37, 0.43, 0], [0.74, 0.032, 0.026], m.accent, hd, 0.006);
  hBox(doorPanel, [0.37, -0.43, 0], [0.74, 0.032, 0.026], m.accent, hd, 0.006);
  hBox(doorPanel, [0.02, 0, 0], [0.032, 0.88, 0.026], m.accent, hd, 0.006);
  hBox(doorPanel, [0.72, 0, 0], [0.032, 0.88, 0.026], m.accent, hd, 0.006);
  box(doorPanel, [0.37, 0, 0], [0.66, 0.80, 0.01], m.glass);
  mergeStaticParts(door, { tone: 0.14, seed: 1302 });

  // Rigged rear tripod brass brace leg hinged at crown apex
  const rearLeg = createHingeOnFrame(root, 'RearLegBrace', localFrame({ x: 0, y: 1.48, z: -0.05 }), {
    axis: 'x',
    range: [-12, 10],
  }).group;
  hStrut(rearLeg, [0, 0, 0], [0, -1.45, -0.34], 0.019, m.accent, hd);
  hCyl(rearLeg, [0, -1.458, -0.34], 0.028, 0.034, 0.044, m.accent, hd, 12, 6);
  mergeStaticParts(rearLeg, { tone: 0.16, seed: 1303 });

  // Detachable stepped Art Deco brass pediment crest atop directory easel
  const crest = group(root, 'CrestFinial', [0, 1.54, -0.02]);
  hBox(crest, [0, 0.04, 0], [0.36, 0.06, 0.05], m.accent, hd, 0.008);
  hBox(crest, [0, 0.095, 0], [0.22, 0.055, 0.044], m.accent, hd, 0.008);
  hSphere(crest, [0, 0.155, 0], 0.062, m.accent, hd);
  mergeStaticParts(crest, { tone: 0.18, seed: 1304 });

  finalizeHotelModel(root, ['DisplayDoor', 'RearLegBrace', 'CrestFinial'], tone, 1301);
  root.animations = [
    makeClip(root, 'Directory Inspect', 3.0, [
      { node: 'DisplayDoor', prop: 'rotation', axis: 'y', values: [0, -76, -76, 0] },
      { node: 'RearLegBrace', prop: 'rotation', axis: 'x', values: [0, -6, 4, 0] },
    ]),
  ];
}
