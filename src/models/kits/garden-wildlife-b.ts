import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { upwardBlendShader } from '../kit-materials';
import { mergeStaticParts } from '../merge-static';
import { box, group, mesh, type Finish } from '../parts';
import { gardenWildlifeWaterMeta } from '../expansion/meta/garden-wildlife-water';
import { addFoliageCluster, addSoilMound } from './garden-botanical';
import {
  addCurvedTube,
  addPitchedShingleRoof,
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

function resolveWildlife(
  id: string,
  p: Finish,
  rawParams: ModelParamValues | undefined,
  defaultCw: string,
  accentMetallic = false,
) {
  const meta = gardenWildlifeWaterMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.34);
  const m = gardenMaterials(p, cw, meta?.primary ?? '#c8bfa9', meta?.accent ?? '#a58446', accentMetallic, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** GW-06: Brass Armillary Sphere Sundial */
export function buildBrassArmillarySundial(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('brass-armillary-sundial', p, rawParams, 'english-cottage', true);
  const zodiacBand = resolved.zodiacBand !== false;

  // Stepped octagonal limestone plinth (width 0.68 m > 0.50 studio min) & fluted shaft
  addStonePlinth(root, { width: 0.68, height: 0.16, shape: 'octagonal', steps: 2, stoneMat: m.primary, capMat: m.stoneLight, hd });
  gCyl(root, [0, 0.50, 0], 0.135, 0.165, 0.70, m.primary, hd, 18, 8);
  const baseRing = gTorus(root, [0, 0.17, 0], 0.175, 0.025, m.stoneLight, hd, 8, 18, 5, 8);
  baseRing.rotation.x = Math.PI / 2;
  if (detail) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      gCyl(root, [Math.cos(a) * 0.15, 0.50, Math.sin(a) * 0.15], 0.015, 0.018, 0.56, m.stoneLight, hd, 8, 5);
    }
  }
  // Stepped classical capital cap & bronze cradle pedestal
  addStonePlinth(root, { pos: [0, 0.84, 0], width: 0.46, height: 0.09, shape: 'octagonal', steps: 2, stoneMat: m.stoneLight, capMat: m.primary, hd });
  gCyl(root, [0, 0.96, 0], 0.075, 0.125, 0.08, m.accent, hd, 16, 7);
  // Fixed bronze meridian cradle ring & horizontal horizon ring
  const sphereY = 1.29;
  const rOuter = 0.28;
  gCyl(root, [0, 1.005, 0], 0.032, 0.044, 0.06, m.accent, hd, 12, 6);
  gTorus(root, [0, sphereY, 0], rOuter, 0.016, m.accent, hd, 10, 26, 5, 10);
  const horizon = gTorus(root, [0, sphereY, 0], rOuter - 0.012, 0.015, m.brass, hd, 10, 26, 5, 10);
  horizon.rotation.x = Math.PI / 2;
  if (zodiacBand) {
    const bandRing = gTorus(root, [0, sphereY, 0], rOuter - 0.022, 0.022, m.brass, hd, 8, 24, 4, 10);
    bandRing.rotation.set(Math.PI * 0.36, 0.35, 0);
  }
  // Turned bronze apex finial atop meridian ring
  gSphere(root, [0, sphereY + rOuter + 0.028, 0], 0.046, m.accent, hd, 10, 6);

  // Rigged rotating equatorial ring & diagonal arrow gnomon centered inside the celestial sphere
  const eq = createHingeOnFrame(root, 'EquatorialRing', localFrame({ x: 0, y: sphereY, z: 0 }), {
    axis: 'y',
    range: [0, 360],
  }).group;
  const colure = gTorus(eq, [0, 0, 0], rOuter - 0.055, 0.012, m.accent, hd, 8, 22, 4, 9);
  colure.rotation.y = Math.PI / 2;
  const innerRing = gTorus(eq, [0, 0, 0], rOuter - 0.08, 0.011, m.brass, hd, 8, 20, 4, 8);
  innerRing.rotation.x = Math.PI * 0.28;
  // Central brass sun-earth orb & tilted polar arrow gnomon shaft
  gSphere(eq, [0, 0, 0], 0.068, m.accent, hd, 12, 6);
  const arrowLen = rOuter * 2.38;
  const shaft = gCyl(eq, [0, 0, 0], 0.01, 0.01, arrowLen, m.accent, hd, 10, 5);
  shaft.rotation.z = -0.68;
  const tipX = Math.sin(0.68) * (arrowLen * 0.52);
  const tipY = Math.cos(0.68) * (arrowLen * 0.52);
  const head = gCone(eq, [tipX, tipY, 0], 0.028, 0.072, m.accent, hd, 10, 5);
  head.rotation.z = -0.68;
  if (detail) {
    const fletch = gBox(eq, [-tipX * 0.92, -tipY * 0.92, 0], [0.075, 0.012, 0.036], m.brass, hd, 0.003);
    fletch.rotation.z = -0.68 + Math.PI * 0.5;
  }
  mergeStaticParts(eq, { tone: 0.16, seed: 602 });

  // Detachable engraved bronze dedication plaque on front lower plinth face
  const plaque = group(root, 'PlinthPlaque', [0, 0.115, 0.288]);
  gBox(plaque, [0, 0, 0], [0.22, 0.092, 0.022], m.accent, hd, 0.005);
  if (detail) {
    box(plaque, [0, 0.015, 0.014], [0.15, 0.012, 0.005], m.iron);
    box(plaque, [0, -0.016, 0.014], [0.11, 0.010, 0.005], m.iron);
  }
  mergeStaticParts(plaque, { tone: 0.18, seed: 603 });

  finalizeGardenModel(root, ['EquatorialRing', 'PlinthPlaque'], tone, 601);
  root.animations = [
    makeGardenClip(root, 'Celestial Sweep', 4.6, [
      { node: 'EquatorialRing', prop: 'rotation', axis: 'y', values: [0, 180, 360] },
    ]),
  ];
}

/** GW-07: Stone Yukimi Garden Lantern */
export function buildJapaneseYukimiLantern(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('japanese-yukimi-lantern', p, rawParams, 'zen-stone', false);
  const lattice = resolved.latticeWindow !== false;

  // Three curved arched granite legs grounded cleanly on flat stone pads at y = 0
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    // Flat foot pad grounded at y = 0..0.05
    gCyl(root, [ca * 0.34, 0.026, sa * 0.34], 0.072, 0.084, 0.052, m.primary, hd, 12, 6);
    addCurvedTube(root, {
      points: [
        [ca * 0.34, 0.04, sa * 0.34],
        [ca * 0.32, 0.22, sa * 0.32],
        [ca * 0.21, 0.38, sa * 0.21],
        [ca * 0.09, 0.44, sa * 0.09],
      ],
      radius: 0.052,
      mat: m.primary,
      hd,
      tubularSegsHd: 14,
      radialSegsHd: 10,
      tubularSegsStd: 6,
      radialSegsStd: 5,
    });
  }

  // Hexagonal chudai stone platform (y = 0.41..0.52)
  gCyl(root, [0, 0.465, 0], 0.33, 0.22, 0.11, m.primary, hd, 6, 6);
  gCyl(root, [0, 0.535, 0], 0.35, 0.34, 0.04, m.stoneLight, hd, 6, 6);

  // Glowing warm hexagonal firebox chamber & carved granite corner mullions (y = 0.55..0.81)
  gCyl(root, [0, 0.68, 0], 0.19, 0.19, 0.24, m.glow, hd, 6, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    gCyl(root, [Math.cos(a) * 0.21, 0.68, Math.sin(a) * 0.21], 0.030, 0.032, 0.27, m.primary, hd, 10, 6);
    if (lattice && detail) {
      const midA = a + Math.PI / 6;
      const bar = box(root, [Math.cos(midA) * 0.192, 0.68, Math.sin(midA) * 0.192], [0.16, 0.018, 0.016], m.woodDark);
      bar.rotation.y = -midA + Math.PI / 2;
    }
  }
  gCyl(root, [0, 0.815, 0], 0.24, 0.22, 0.04, m.primary, hd, 6, 6);

  // Rigged gently tilting wide hexagonal snow-viewing kasa roof cap & lotus hoju jewel finial
  const cap = createHingeOnFrame(root, 'LanternCap', localFrame({ x: 0, y: 0.835, z: 0 }), {
    axis: 'z',
    range: [-14, 14],
  }).group;
  gCyl(cap, [0, 0.05, 0], 0.48, 0.56, 0.075, m.primary, hd, 6, 6);
  gCyl(cap, [0, 0.15, 0], 0.16, 0.48, 0.145, m.primary, hd, 6, 6);
  // Upward-curving hexagonal ridge ribs & lotus finial jewel
  if (detail) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      gStrut(cap, [Math.cos(a) * 0.14, 0.22, Math.sin(a) * 0.14], [Math.cos(a) * 0.54, 0.08, Math.sin(a) * 0.54], 0.022, m.stoneLight, hd, 8, 4);
    }
  }
  gCyl(cap, [0, 0.245, 0], 0.11, 0.14, 0.05, m.stoneLight, hd, 12, 6);
  gSphere(cap, [0, 0.305, 0], [0.11, 0.12, 0.11], m.primary, hd, 12, 6);
  gCone(cap, [0, 0.375, 0], 0.036, 0.068, m.stoneLight, hd, 10, 5);
  mergeStaticParts(cap, { tone: 0.22, seed: 702 });

  // Detachable velvet moss cushions resting cleanly on the static chudai rim (stays put when cap tilts!)
  const moss = group(root, 'MossCap', [0, 0.555, 0]);
  addFoliageCluster(moss, { pos: [-0.21, 0.018, 0.15], radius: 0.072, scale: [1.3, 0.55, 1.0], count: 5, mat: m.accent, darkMat: m.foliageDark, hd, seed: 707 });
  addFoliageCluster(moss, { pos: [0.22, 0.015, -0.14], radius: 0.064, scale: [1.2, 0.5, 1.0], count: 4, mat: m.accent, darkMat: m.foliageDark, hd, seed: 708 });
  mergeStaticParts(moss, { tone: 0.24, seed: 703 });

  finalizeGardenModel(root, ['LanternCap', 'MossCap'], tone, 701, upwardBlendShader(m.foliage.color, 0.7, 0.22, 0.25));
  root.animations = [
    makeGardenClip(root, 'Lantern Cap Tilt', 3.4, [
      { node: 'LanternCap', prop: 'rotation', axis: 'z', values: [0, 12, -12, 0] },
    ]),
  ];
}

/** GW-08: Pavilion Copper Bird Feeder */
export function buildHangingCopperBirdFeeder(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('hanging-copper-bird-feeder', p, rawParams, 'botanical-conservatory', true);
  const scrollBracket = resolved.scrollBracket !== false;

  // Grounded cruciform wrought-iron stake base seated in stone collar (width/depth 0.66 m > 0.50 studio min)
  addStonePlinth(root, { pos: [0, 0, -0.18], width: 0.52, height: 0.10, shape: 'octagonal', steps: 1, stoneMat: m.stone, capMat: m.stoneLight, hd });
  for (const [bx, bz] of [[-0.28, -0.18], [0.28, -0.18], [0, -0.44], [0, 0.18]] as const) {
    gStrut(root, [0, 0.24, -0.18], [bx, 0.025, bz], 0.018, m.iron, hd);
    gCyl(root, [bx, 0.018, bz], 0.036, 0.042, 0.036, m.iron, hd, 10, 5);
  }
  // Curved forged iron shepherd's crook post sweeping forward over z = +0.16
  addCurvedTube(root, {
    points: [
      [0, 0.08, -0.18],
      [0, 1.15, -0.18],
      [0, 1.72, -0.16],
      [0, 1.94, 0.00],
      [0, 1.88, 0.16],
      [0, 1.78, 0.16],
    ],
    radius: 0.022,
    mat: m.iron,
    hd,
    tubularSegsHd: 24,
    radialSegsHd: 10,
    tubularSegsStd: 10,
    radialSegsStd: 5,
  });
  if (scrollBracket && detail) {
    addCurvedTube(root, {
      points: [[0, 1.54, -0.17], [0, 1.66, -0.05], [0, 1.78, 0.05], [0, 1.72, -0.02]],
      radius: 0.011,
      mat: m.iron,
      hd,
      tubularSegsHd: 14,
      radialSegsHd: 6,
      tubularSegsStd: 6,
      radialSegsStd: 4,
    });
  }
  const hookRing = gTorus(root, [0, 1.755, 0.16], 0.028, 0.009, m.iron, hd, 8, 16, 4, 7);
  hookRing.rotation.y = Math.PI / 2;

  // Rigged gently swinging hexagonal cedar-and-copper gazebo bird feeder
  const feeder = createHingeOnFrame(root, 'FeederBody', localFrame({ x: 0, y: 1.74, z: 0.16 }), {
    axis: 'z',
    range: [-12, 12],
  }).group;
  // Hanging chain link rod down to hexagonal copper pavilion roof
  gCyl(feeder, [0, -0.09, 0], 0.009, 0.009, 0.18, m.iron, hd, 8, 5);
  // Hexagonal copper gazebo eaves collar & glazed hopper chamber with cedar corner posts
  gCyl(feeder, [0, -0.27, 0], 0.17, 0.17, 0.04, m.accent, hd, 6, 6);
  gCyl(feeder, [0, -0.44, 0], 0.135, 0.135, 0.30, m.glass, hd, 6, 6);
  // Interior golden birdseed column visible through glass
  gCyl(feeder, [0, -0.47, 0], 0.105, 0.105, 0.22, m.brass, hd, 10, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    gCyl(feeder, [Math.cos(a) * 0.155, -0.44, Math.sin(a) * 0.155], 0.015, 0.015, 0.32, m.primary, hd, 8, 5);
  }
  // Solid cedar feeder floor & lower turned finial
  gCyl(feeder, [0, -0.605, 0], 0.18, 0.15, 0.045, m.primary, hd, 6, 6);
  gCone(feeder, [0, -0.66, 0], 0.055, 0.08, m.accent, hd, 10, 6).rotation.x = Math.PI;

  // Nested rigged hinged copper refill cap tilting up from rear eave edge
  const cap = createHingeOnFrame(feeder, 'RefillCap', localFrame({ x: 0, y: -0.25, z: -0.17 }), {
    axis: 'x',
    range: [-42, 0],
  }).group;
  gCone(cap, [0, 0.078, 0.17], 0.245, 0.165, m.accent, hd, 6, 6);
  gSphere(cap, [0, 0.168, 0.17], 0.042, m.copper, hd, 10, 5);
  if (detail) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      gStrut(cap, [0, 0.155, 0.17], [Math.cos(a) * 0.235, 0.005, 0.17 + Math.sin(a) * 0.235], 0.009, m.copper, hd, 6, 4);
    }
  }
  mergeStaticParts(cap, { tone: 0.18, seed: 803 });

  // Detachable wide hexagonal perimeter seed tray & perch rail encircling feeder bottom
  const tray = group(feeder, 'SeedTray', [0, -0.60, 0]);
  const rail = gTorus(tray, [0, 0.018, 0], 0.245, 0.014, m.primary, hd, 8, 6, 5, 6);
  rail.rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    gStrut(tray, [Math.cos(a) * 0.15, 0.0, Math.sin(a) * 0.15], [Math.cos(a) * 0.24, 0.018, Math.sin(a) * 0.24], 0.011, m.accent, hd, 8, 4);
  }
  mergeStaticParts(tray, { tone: 0.2, seed: 804 });
  mergeStaticParts(feeder, { preserveNames: new Set(['RefillCap', 'SeedTray']), tone: 0.2, seed: 802 });

  finalizeGardenModel(root, ['FeederBody', 'RefillCap', 'SeedTray'], tone, 801);
  root.animations = [
    makeGardenClip(root, 'Feeder Breeze & Refill', 3.8, [
      { node: 'FeederBody', prop: 'rotation', axis: 'z', values: [0, 10, -10, 6, 0] },
      { node: 'RefillCap', prop: 'rotation', axis: 'x', values: [0, -34, -34, 0] },
    ]),
  ];
}

/** GW-09: Timber Pollinator Bee Hotel */
export function buildGardenInsectBeeHotel(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('garden-insect-bee-hotel', p, rawParams, 'english-cottage', false);
  const pineConeBay = resolved.pineConeBay !== false;

  // Twin grounded stone footers + cedar support posts & horizontal cross braces (depth 0.56 m > 0.50)
  for (const sx of [-0.30, 0.30]) {
    addStonePlinth(root, { pos: [sx, 0, 0], width: 0.24, depth: 0.56, height: 0.10, shape: 'rect', steps: 1, stoneMat: m.stone, capMat: m.stoneLight, hd });
    gBox(root, [sx, 0.45, 0], [0.082, 0.72, 0.082], m.woodDark, hd, 0.008);
    for (const sz of [-1, 1]) {
      gStrut(root, [sx, 0.10, sz * 0.22], [sx, 0.38, sz * 0.03], 0.022, m.woodDark, hd);
    }
  }
  gBox(root, [0, 0.38, 0], [0.64, 0.068, 0.068], m.cedar, hd, 0.006);

  // Main cedar sanctuary carcass (y = 0.80..1.44, solid sealed rear wall & shelf dividers)
  gBox(root, [0, 0.82, 0], [0.80, 0.05, 0.44], m.woodDark, hd, 0.008);
  gBox(root, [0, 1.13, -0.18], [0.76, 0.62, 0.055], m.primary, hd, 0.006);
  for (const sx of [-0.36, 0.36]) {
    gBox(root, [sx, 1.13, 0], [0.05, 0.62, 0.42], m.primary, hd, 0.006);
  }
  // Internal timber shelves & vertical bay partitions creating 5 pollinator habitats
  box(root, [0, 1.12, -0.01], [0.70, 0.032, 0.36], m.woodDark);
  box(root, [-0.12, 0.97, -0.01], [0.03, 0.28, 0.36], m.woodDark);
  box(root, [0.12, 0.97, -0.01], [0.03, 0.28, 0.36], m.woodDark);
  box(root, [0, 1.28, -0.01], [0.03, 0.30, 0.36], m.woodDark);

  // Upper-left bay: bundled hollow bamboo reed tubes
  const reeds = detail ? 12 : 6;
  for (let i = 0; i < reeds; i++) {
    const rx = -0.29 + (i % 4) * 0.075;
    const ry = 1.18 + Math.floor(i / 4) * 0.072;
    const reed = gCyl(root, [rx, ry, 0.02], 0.022, 0.024, 0.32, m.cedar, hd, 8, 5);
    reed.rotation.x = Math.PI / 2;
    if (detail) {
      const bore = gCyl(root, [rx, ry, 0.182], 0.012, 0.012, 0.01, m.iron, hd, 6, 4);
      bore.rotation.x = Math.PI / 2;
    }
  }
  // Upper-right bay: drilled hardwood nesting logs
  for (const [lx, ly] of [[0.14, 1.22], [0.26, 1.25], [0.18, 1.35]] as const) {
    const log = gCyl(root, [lx, ly, 0.01], 0.056, 0.06, 0.31, m.woodDark, hd, 12, 6);
    log.rotation.x = Math.PI / 2;
  }
  // Lower-left & lower-right bays: stacked bark slats & terracotta bee bricks
  gBox(root, [-0.24, 0.97, 0.02], [0.18, 0.22, 0.30], m.terracotta, hd, 0.006);
  gBox(root, [0.24, 0.97, 0.02], [0.18, 0.22, 0.30], m.cedar, hd, 0.006);
  // Lower-center bay: sculpted pine-cone cluster bay
  if (pineConeBay) {
    for (let i = 0; i < (detail ? 6 : 3); i++) {
      const px = -0.05 + (i % 2) * 0.10;
      const py = 0.89 + Math.floor(i / 2) * 0.075;
      gSphere(root, [px, py, 0.06], [0.072, 0.064, 0.11], m.woodDark, hd, 10, 5);
    }
  }

  // Pitched gabled shingle roof with deep garden eaves
  const { ridgeY } = addPitchedShingleRoof(root, {
    pos: [0, 1.44, 0],
    width: 0.80,
    depth: 0.44,
    pitchDeg: 34,
    overhangX: 0.08,
    overhangZ: 0.09,
    roofMat: m.accent,
    ridgeMat: m.woodDark,
    gableMat: m.cedar,
    trimMat: m.woodDark,
    hd,
    shingles: detail,
  });

  // Rigged hinged side inspection shutter on right cheek (+X)
  const shutter = createHingeOnFrame(root, 'InspectionShutter', localFrame({ x: 0.392, y: 1.13, z: -0.15 }), {
    axis: 'y',
    range: [0, 92],
  }).group;
  gBox(shutter, [0.014, 0, 0.15], [0.024, 0.48, 0.30], m.accent, hd, 0.005);
  if (detail) {
    gBox(shutter, [0.028, 0, 0.26], [0.016, 0.065, 0.028], m.brass, hd, 0.004);
  }
  mergeStaticParts(shutter, { tone: 0.2, seed: 902 });

  // Detachable carved timber & copper roof ridge crown crest
  const crown = group(root, 'RoofCrown', [0, ridgeY - 0.005, 0]);
  gBox(crown, [0, 0.028, 0], [0.58, 0.046, 0.052], m.woodDark, hd, 0.006);
  for (const fx of [-0.24, 0, 0.24]) {
    gCyl(crown, [fx, 0.075, 0], 0.012, 0.024, 0.065, m.copper, hd, 10, 5);
    gSphere(crown, [fx, 0.112, 0], 0.036, m.copper, hd, 8, 5);
  }
  mergeStaticParts(crown, { tone: 0.2, seed: 903 });

  finalizeGardenModel(root, ['InspectionShutter', 'RoofCrown'], tone, 901);
  root.animations = [
    makeGardenClip(root, 'Shutter Inspection', 3.2, [
      { node: 'InspectionShutter', prop: 'rotation', axis: 'y', values: [0, 80, 80, 0] },
    ]),
  ];
}

/** GW-10 (real-prop): Painted Ceramic Garden Gnome */
export function buildClassicGardenGnomeStatue(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('classic-garden-gnome-statue', p, rawParams, 'english-cottage', false);
  const gardenSpade = resolved.gardenSpade !== false;

  // Grounded mossy turf disc plinth (diam 0.39 m -> real-prop [0.16, 2.2], max >= 0.34)
  gCyl(root, [0, 0.02, 0], 0.195, 0.205, 0.04, m.foliageDark, hd, 18, 8);
  // Chunky dark ceramic boots seated firmly on turf disc
  for (const sx of [-0.048, 0.048]) {
    gSphere(root, [sx, 0.062, 0.018], [0.064, 0.056, 0.105], m.woodDark, hd, 10, 5);
    gCyl(root, [sx, 0.115, 0], 0.032, 0.036, 0.09, m.stone, hd, 10, 5);
  }
  // Plump painted cobalt-blue ceramic tunic, leather belt & brass buckle
  gSphere(root, [0, 0.235, 0], [0.19, 0.22, 0.17], m.accent, hd, 14, 6);
  const belt = gTorus(root, [0, 0.215, 0], 0.092, 0.015, m.woodDark, hd, 8, 18, 4, 8);
  belt.rotation.x = Math.PI / 2;
  gBox(root, [0, 0.215, 0.104], [0.036, 0.034, 0.016], m.brass, hd, 0.004);

  // Rosy ceramic face, bulbous nose, bushy matte-cream beard & tall pointed crimson cap
  const skinMat = m.fabric;
  gSphere(root, [0, 0.375, 0.008], [0.118, 0.112, 0.112], skinMat, hd, 12, 6);
  gSphere(root, [0, 0.368, 0.072], [0.036, 0.032, 0.034], m.terracotta, hd, 10, 5);
  // Layered sculpted beard cones & moustache
  gCone(root, [0, 0.295, 0.054], 0.068, 0.14, m.stoneLight, hd, 14, 7).rotation.x = Math.PI;
  for (const sx of [-1, 1]) {
    const stache = gSphere(root, [sx * 0.03, 0.352, 0.066], [0.048, 0.022, 0.024], m.stoneLight, hd, 8, 5);
    stache.rotation.z = sx * -0.22;
    if (detail) gSphere(root, [sx * 0.026, 0.388, 0.056], 0.012, m.iron, hd, 8, 4);
  }
  // Iconic tall pointed folklore gnome cap (`m.primary`) curving slightly back at tip
  const capRing = gTorus(root, [0, 0.415, 0.004], 0.064, 0.016, m.primary, hd, 8, 16, 4, 8);
  capRing.rotation.x = Math.PI / 2;
  const hat = gCone(root, [0, 0.545, -0.016], 0.074, 0.255, m.primary, hd, 16, 7);
  hat.rotation.x = -0.14;
  if (detail) gSphere(root, [0, 0.665, -0.034], 0.026, m.primary, hd, 8, 5);

  // Left arm holding optional miniature garden hand spade
  const leftArm = gCyl(root, [-0.105, 0.285, 0.02], 0.024, 0.028, 0.13, m.accent, hd, 10, 5);
  leftArm.rotation.z = 0.42;
  gSphere(root, [-0.132, 0.235, 0.036], 0.038, skinMat, hd, 8, 5);
  if (gardenSpade) {
    gCyl(root, [-0.142, 0.23, 0.042], 0.01, 0.01, 0.32, m.cedar, hd, 8, 5);
    gBox(root, [-0.142, 0.39, 0.042], [0.052, 0.016, 0.016], m.cedar, hd, 0.004);
    gBox(root, [-0.142, 0.075, 0.042], [0.064, 0.095, 0.014], m.iron, hd, 0.004);
  }

  // Rigged bobbing right lantern arm & hanging warm glow lantern
  const arm = createHingeOnFrame(root, 'LanternArm', localFrame({ x: 0.095, y: 0.31, z: 0.01 }), {
    axis: 'x',
    range: [-22, 18],
  }).group;
  const sleeve = gCyl(arm, [0.032, -0.03, 0.035], 0.024, 0.028, 0.12, m.accent, hd, 10, 5);
  sleeve.rotation.set(0.75, 0, -0.45);
  gSphere(arm, [0.058, -0.055, 0.072], 0.036, skinMat, hd, 8, 5);
  // Hanging wrought-iron & warm-glow miniature garden lantern
  gCyl(arm, [0.058, -0.09, 0.072], 0.006, 0.006, 0.048, m.iron, hd, 6, 4);
  gCone(arm, [0.058, -0.118, 0.072], 0.034, 0.026, m.iron, hd, 10, 5);
  gCyl(arm, [0.058, -0.156, 0.072], 0.026, 0.024, 0.056, m.glow, hd, 10, 5);
  gCyl(arm, [0.058, -0.19, 0.072], 0.032, 0.034, 0.016, m.iron, hd, 10, 5);
  mergeStaticParts(arm, { tone: 0.18, seed: 1002 });

  // Detachable spotted red-and-cream ceramic toadstool stool seated cleanly on turf disc
  const stool = group(root, 'MushroomStool', [-0.125, 0.032, -0.075]);
  gCyl(stool, [0, 0.055, 0], 0.024, 0.032, 0.115, m.stoneLight, hd, 12, 6);
  const capPts = [new T.Vector2(0, 0.098), new T.Vector2(0.072, 0.102), new T.Vector2(0.068, 0.132), new T.Vector2(0.042, 0.158), new T.Vector2(0, 0.168)];
  const capGeo = new T.LatheGeometry(capPts, hd ? 16 : 7);
  capGeo.computeVertexNormals();
  mesh(stool, capGeo, m.primary, [0, 0, 0]);
  if (detail) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      gSphere(stool, [Math.cos(a) * 0.046, 0.138, Math.sin(a) * 0.046], 0.018, m.stoneLight, hd, 8, 4);
    }
  }
  mergeStaticParts(stool, { tone: 0.2, seed: 1003 });

  // Small moss detail on turf rim
  if (detail) {
    addSoilMound(root, { pos: [0.09, 0.032, -0.09], radius: 0.05, height: 0.025, mat: m.foliage, hd, seed: 1011 });
  }

  finalizeGardenModel(root, ['LanternArm', 'MushroomStool'], tone, 1001);
  root.animations = [
    makeGardenClip(root, 'Lantern Bob', 2.8, [
      { node: 'LanternArm', prop: 'rotation', axis: 'x', values: [0, -18, 12, 0] },
    ]),
  ];
}
