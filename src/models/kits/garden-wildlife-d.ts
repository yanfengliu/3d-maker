import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { upwardBlendShader } from '../kit-materials';
import { mergeStaticParts } from '../merge-static';
import { group, mesh, type Finish, type Point } from '../parts';
import { gardenWildlifeWaterMeta } from '../expansion/meta/garden-wildlife-water';
import {
  addFoliageCluster,
  addGnarledTrunk,
  addGrassTuft,
  addSoilMound,
  addWaterDisc,
} from './garden-botanical';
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
  const m = gardenMaterials(p, cw, meta?.primary ?? '#8f6544', meta?.accent ?? '#a56845', accentMetallic, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** GW-16: Tuned Bamboo & Copper Wind Chime */
export function buildCopperGardenWindChime(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('copper-garden-wind-chime', p, rawParams, 'botanical-conservatory', true);
  const bambooTubes = resolved.bambooTubes !== false;

  // Grounded weighted wrought-iron tripod/cruciform base & stone anchor (span 0.64 m > 0.50 studio min)
  addStonePlinth(root, { pos: [0, 0, -0.18], width: 0.46, height: 0.085, shape: 'round', steps: 1, stoneMat: m.stone, capMat: m.stoneLight, hd });
  for (const [bx, bz] of [[-0.31, -0.18], [0.31, -0.18], [0, -0.46], [0, 0.20]] as const) {
    gStrut(root, [0, 0.24, -0.18], [bx, 0.022, bz], 0.017, m.primary, hd);
    gCyl(root, [bx, 0.018, bz], 0.036, 0.042, 0.036, m.primary, hd, 10, 5);
  }
  // Tall curved iron shepherd's stand sweeping forward to hang chimes at z = +0.16
  addCurvedTube(root, {
    points: [
      [0, 0.08, -0.18],
      [0, 1.24, -0.18],
      [0, 1.78, -0.15],
      [0, 1.98, 0.01],
      [0, 1.92, 0.16],
      [0, 1.82, 0.16],
    ],
    radius: 0.021,
    mat: m.primary,
    hd,
    tubularSegsHd: 24,
    radialSegsHd: 10,
    tubularSegsStd: 10,
    radialSegsStd: 5,
  });
  const ring = gTorus(root, [0, 1.795, 0.16], 0.026, 0.008, m.primary, hd, 8, 16, 4, 7);
  ring.rotation.y = Math.PI / 2;

  // Rigged swaying wind chime cluster (crown, striker disc, 6 tuned tubes & wind catcher sail)
  const chimes = createHingeOnFrame(root, 'ChimeCluster', localFrame({ x: 0, y: 1.78, z: 0.16 }), {
    axis: 'z',
    range: [-14, 14],
  }).group;
  // Upper suspension cords & turned hardwood crown disc
  gCyl(chimes, [0, -0.06, 0], 0.008, 0.008, 0.12, m.iron, hd, 8, 4);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    gStrut(chimes, [0, -0.10, 0], [Math.cos(a) * 0.105, -0.20, Math.sin(a) * 0.105], 0.005, m.iron, hd, 6, 4);
  }
  gCyl(chimes, [0, -0.215, 0], 0.132, 0.136, 0.032, m.woodDark, hd, 18, 8);
  // Central striker cord, circular striker clapper, and hanging wind catcher sail
  gCyl(chimes, [0, -0.58, 0], 0.006, 0.006, 0.72, m.iron, hd, 6, 4);
  gCyl(chimes, [0, -0.56, 0], 0.052, 0.052, 0.024, m.cedar, hd, 14, 7);
  gBox(chimes, [0, -0.96, 0], [0.095, 0.17, 0.018], m.accent, hd, 0.005);
  if (detail) {
    gBox(chimes, [0, -0.96, 0], [0.055, 0.11, 0.022], m.woodDark, hd, 0.003);
  }
  // Six graduated tuned copper & bamboo chime tubes suspended around crown perimeter
  const lengths = [0.46, 0.52, 0.58, 0.64, 0.56, 0.50];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const len = lengths[i] ?? 0.54;
    const cx = Math.cos(a) * 0.098;
    const cz = Math.sin(a) * 0.098;
    gCyl(chimes, [cx, -0.255, cz], 0.004, 0.004, 0.065, m.iron, hd, 6, 4);
    const tubeMat = bambooTubes && i % 2 === 1 ? m.cedar : m.accent;
    gCyl(chimes, [cx, -0.285 - len * 0.5, cz], 0.017, 0.017, len, tubeMat, hd, 12, 6);
    if (detail) {
      const cap = gTorus(chimes, [cx, -0.295, cz], 0.018, 0.004, m.brass, hd, 6, 10, 4, 6);
      cap.rotation.x = Math.PI / 2;
    }
  }
  mergeStaticParts(chimes, { tone: 0.18, seed: 1602 });

  // Detachable forged scroll finial crowning apex of shepherd stand
  const finial = group(root, 'FinialHook', [0, 1.985, 0.01]);
  gCyl(finial, [0, 0.04, 0], 0.014, 0.024, 0.08, m.accent, hd, 10, 5);
  gSphere(finial, [0, 0.095, 0], [0.056, 0.068, 0.056], m.accent, hd, 12, 6);
  gCone(finial, [0, 0.15, 0], 0.016, 0.055, m.brass, hd, 8, 5);
  mergeStaticParts(finial, { tone: 0.16, seed: 1603 });

  finalizeGardenModel(root, ['ChimeCluster', 'FinialHook'], tone, 1601);
  root.animations = [
    makeGardenClip(root, 'Chime Breeze', 3.4, [
      { node: 'ChimeCluster', prop: 'rotation', axis: 'z', values: [0, 12, -12, 8, -6, 0] },
    ]),
  ];
}

/** GW-17: Reflective Garden Gazing Globe */
export function buildGazingGlobePedestal(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('gazing-globe-pedestal', p, rawParams, 'botanical-conservatory', true);
  const flutedShaft = resolved.flutedShaft !== false;

  // Grounded stepped octagonal carved limestone plinth (width 0.64 m > 0.50 studio min)
  addStonePlinth(root, { width: 0.64, height: 0.16, shape: 'octagonal', steps: 2, stoneMat: m.primary, capMat: m.stoneLight, hd });
  const baseRing = gTorus(root, [0, 0.175, 0], 0.175, 0.026, m.primary, hd, 8, 18, 5, 8);
  baseRing.rotation.x = Math.PI / 2;

  // Classical stone pedestal column (y = 0.15..0.94)
  gCyl(root, [0, 0.545, 0], 0.13, 0.16, 0.78, m.primary, hd, 18, 8);
  if (flutedShaft && detail) {
    for (let i = 0; i < (hd ? 12 : 8); i++) {
      const a = (i / (hd ? 12 : 8)) * Math.PI * 2;
      gCyl(root, [Math.cos(a) * 0.146, 0.545, Math.sin(a) * 0.146], 0.014, 0.016, 0.64, m.stoneLight, hd, 8, 5);
    }
  }
  // Capital shelf & dark cushioned velvet/stone globe cradle ring
  addStonePlinth(root, { pos: [0, 0.92, 0], width: 0.44, height: 0.085, shape: 'octagonal', steps: 2, stoneMat: m.stoneLight, capMat: m.primary, hd });
  const velvetRing = gTorus(root, [0, 1.015, 0], 0.135, 0.025, m.iron, hd, 10, 20, 5, 9);
  velvetRing.rotation.x = Math.PI / 2;

  // Rigged slowly rotating faceted cobalt-patina garden gazing sphere (`m.accent`)
  const globe = createHingeOnFrame(root, 'GazingGlobe', localFrame({ x: 0, y: 1.21, z: 0 }), {
    axis: 'y',
    range: [0, 360],
  }).group;
  const ico = new T.IcosahedronGeometry(0.225, hd ? 2 : 1);
  mesh(globe, ico, m.accent, [0, 0, 0]);
  if (detail) {
    // Decorative satin-brass meridian filigree bands encircling the cobalt sphere
    const eqBand = gTorus(globe, [0, 0, 0], 0.228, 0.008, m.brass, hd, 8, 24, 4, 10);
    eqBand.rotation.x = Math.PI / 2;
    gTorus(globe, [0, 0, 0], 0.228, 0.007, m.brass, hd, 8, 24, 4, 10);
  }

  // Detachable carved bronze scroll-leaf collar hugging the upper column capital neck
  const collar = group(root, 'ScrollCollar', [0, 0.875, 0]);
  const band = gTorus(collar, [0, 0, 0], 0.145, 0.018, m.brass, hd, 8, 18, 5, 8);
  band.rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    gSphere(collar, [Math.cos(a) * 0.162, 0.012, Math.sin(a) * 0.162], [0.056, 0.068, 0.056], m.brass, hd, 10, 5);
  }
  mergeStaticParts(collar, { tone: 0.18, seed: 1703 });

  finalizeGardenModel(root, ['GazingGlobe', 'ScrollCollar'], tone, 1701);
  root.animations = [
    makeGardenClip(root, 'Globe shimmer', 5.0, [
      { node: 'GazingGlobe', prop: 'rotation', axis: 'y', values: [0, 180, 360] },
    ]),
  ];
}

/** GW-18: Wall-Mounted Stone Fountain */
export function buildWallLionWaterSpitter(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('wall-lion-water-spitter', p, rawParams, 'mediterranean-terracotta', true);
  const reliefPilasters = resolved.reliefPilasters !== false;

  // Grounded sandstone plinth footing (1.04 x 0.72 m footprint)
  addStonePlinth(root, { pos: [0, 0, 0.02], width: 1.04, depth: 0.72, height: 0.11, shape: 'rect', steps: 1, stoneMat: m.primary, capMat: m.stoneLight, hd });

  // Freestanding architectural garden wall stele (`y = 0.10..1.48`, solid back & chamfered top pediment)
  gBox(root, [0, 0.78, -0.20], [0.94, 1.36, 0.24], m.primary, hd, 0.014);
  gBox(root, [0, 1.48, -0.20], [1.02, 0.085, 0.30], m.stoneLight, hd, 0.012);
  gBox(root, [0, 1.545, -0.20], [0.76, 0.06, 0.26], m.primary, hd, 0.01);
  if (reliefPilasters) {
    for (const sx of [-0.41, 0.41]) {
      gBox(root, [sx, 0.78, -0.085], [0.11, 1.28, 0.07], m.stoneLight, hd, 0.008);
      if (detail) {
        gBox(root, [sx, 1.36, -0.068], [0.14, 0.06, 0.064], m.primary, hd, 0.006);
      }
    }
  }
  // Recessed center medallion panel & sculpted bronze lion-head water spitter (`m.accent`)
  gBox(root, [0, 1.04, -0.074], [0.56, 0.56, 0.024], m.stone, hd, 0.008);
  const med = gCyl(root, [0, 1.04, -0.05], 0.19, 0.20, 0.036, m.accent, hd, 18, 8);
  med.rotation.x = Math.PI / 2;
  // Sculpted lion mane ruff petals & brow/snout spout
  for (let i = 0; i < (detail ? 10 : 6); i++) {
    const a = (i / (detail ? 10 : 6)) * Math.PI * 2;
    gSphere(root, [Math.cos(a) * 0.135, 1.04 + Math.sin(a) * 0.135, -0.026], [0.068, 0.068, 0.048], m.accent, hd, 8, 5);
  }
  gSphere(root, [0, 1.055, -0.01], [0.135, 0.14, 0.095], m.accent, hd, 12, 6);
  const spout = gCyl(root, [0, 1.005, 0.068], 0.022, 0.026, 0.10, m.accent, hd, 12, 6);
  spout.rotation.x = Math.PI * 0.55;

  // Semicircular catch basin supported on a solid fluted sandstone corbel leg (`y = 0.10..0.58`)
  gCyl(root, [0, 0.28, 0.10], 0.22, 0.26, 0.34, m.primary, hd, 16, 8);
  // Hollow-rimmed semicircular catch basin built from closed extruded D-shell + coping
  const outerR = 0.42;
  const innerR = 0.34;
  const basinBase = new T.Shape();
  basinBase.moveTo(-outerR, 0);
  basinBase.absarc(0, 0, outerR, Math.PI, 0, true);
  basinBase.closePath();
  const baseGeo = new T.ExtrudeGeometry(basinBase, { depth: 0.11, bevelEnabled: hd, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1, curveSegments: hd ? 20 : 8 });
  baseGeo.rotateX(Math.PI / 2);
  mesh(root, baseGeo, m.primary, [0, 0.53, -0.115]);

  const wallShape = new T.Shape();
  wallShape.moveTo(-outerR, 0);
  wallShape.absarc(0, 0, outerR, Math.PI, 0, true);
  wallShape.lineTo(innerR, 0);
  wallShape.absarc(0, 0, innerR, 0, Math.PI, false);
  wallShape.closePath();
  const wallGeo = new T.ExtrudeGeometry(wallShape, { depth: 0.10, bevelEnabled: hd, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: hd ? 20 : 8 });
  wallGeo.rotateX(Math.PI / 2);
  mesh(root, wallGeo, m.stoneLight, [0, 0.62, -0.095]);
  // Basin water surface & arching translucent water stream pouring from lion mouth
  addWaterDisc(root, { pos: [0, 0.568, 0.075], radius: 0.21, thickness: 0.022, mat: m.water, hd, ripples: 0 });
  addCurvedTube(root, {
    points: [[0, 1.00, 0.10], [0, 0.90, 0.155], [0, 0.74, 0.175], [0, 0.57, 0.165]],
    radius: 0.016,
    mat: m.water,
    hd,
    tubularSegsHd: 14,
    radialSegsHd: 8,
    tubularSegsStd: 6,
    radialSegsStd: 4,
  });
  if (detail) {
    addFoliageCluster(root, { pos: [-0.36, 0.64, -0.04], radius: 0.068, scale: [1.2, 0.55, 1.0], count: 4, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 1806 });
  }

  // Rigged rotating shimmering splash crown where lion jet hits the basin pool
  const splash = createHingeOnFrame(root, 'SplashCrown', localFrame({ x: 0, y: 0.585, z: 0.145 }), {
    axis: 'y',
    range: [0, 360],
  }).group;
  for (const r of [0.065, 0.115]) {
    const ring = gTorus(splash, [0, 0, 0], r, 0.008, m.water, hd, 8, 18, 4, 8);
    ring.rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    gSphere(splash, [Math.cos(a) * 0.04, 0.024, Math.sin(a) * 0.04], 0.024, m.water, hd, 8, 4);
  }
  mergeStaticParts(splash, { tone: 0.12, seed: 1802 });

  // Detachable bronze finial urn coping crowning the top of the stele
  const finial = group(root, 'FinialCoping', [0, 1.575, -0.20]);
  gCyl(finial, [0, 0.032, 0], 0.055, 0.075, 0.064, m.accent, hd, 14, 7);
  gSphere(finial, [0, 0.115, 0], [0.115, 0.135, 0.115], m.accent, hd, 14, 6);
  gCone(finial, [0, 0.205, 0], 0.026, 0.062, m.accent, hd, 10, 5);
  mergeStaticParts(finial, { tone: 0.16, seed: 1803 });

  finalizeGardenModel(root, ['SplashCrown', 'FinialCoping'], tone, 1801, upwardBlendShader(m.foliage.color, 0.72, 0.22, 0.24));
  root.animations = [
    makeGardenClip(root, 'Fountain Splash', 3.4, [
      { node: 'SplashCrown', prop: 'rotation', axis: 'y', values: [0, 180, 360] },
    ]),
  ];
}

/** GW-19 (animal, real-prop): Pond Mallard Duck */
export function buildWoodenGardenDuckDecoy(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('wooden-garden-duck-decoy', p, rawParams, 'english-cottage', false);
  const shorePebbles = resolved.shorePebbles !== false;

  // Grounded flat mossy shore stone (0.40 x 0.48 m -> real-prop [0.16, 2.2], max >= 0.34)
  gCyl(root, [0, 0.024, 0], 0.205, 0.22, 0.048, m.stone, hd, 20, 8);
  addSoilMound(root, { pos: [0, 0.044, -0.02], radius: 0.185, height: 0.024, mat: m.foliage, hd, seed: 1905 });
  if (shorePebbles && detail) {
    for (const [px, pz, s] of [[-0.165, 0.09, 1], [0.155, 0.11, 0.85], [-0.14, -0.12, 0.9]] as const) {
      gSphere(root, [px, 0.042, pz], [0.065 * s, 0.036 * s, 0.052 * s], m.stoneLight, hd, 8, 5);
    }
  }

  // Sculpted painted wooden mallard drake body seated solidly on mossy shore stone
  const body = gSphere(root, [0, 0.132, -0.015], [0.165, 0.135, 0.295], m.primary, hd, 16, 7);
  body.rotation.x = -0.06;
  // Warm chestnut breast swell & crisp white drake neck ring
  gSphere(root, [0, 0.148, 0.072], [0.132, 0.115, 0.132], m.terracotta, hd, 12, 6);
  const collar = gTorus(root, [0, 0.212, 0.105], 0.038, 0.011, m.fabric, hd, 8, 16, 4, 8);
  collar.rotation.x = Math.PI * 0.45;
  // Folded carved left/right wing pads with contoured flush speculum feather patch
  for (const sx of [-1, 1]) {
    const wing = gSphere(root, [sx * 0.076, 0.148, -0.025], [0.044, 0.088, 0.215], m.woodDark, hd, 12, 6);
    wing.rotation.set(0.08, sx * 0.12, sx * -0.14);
    if (detail) {
      const spec = gSphere(root, [sx * 0.089, 0.144, -0.04], [0.022, 0.03, 0.082], m.water, hd, 10, 5);
      spec.rotation.set(0.08, sx * 0.12, sx * -0.14);
    }
  }

  // Rigged bobbing sculpted emerald drake curved S-neck, head (`m.accent`) & golden-yellow duck bill
  const head = createHingeOnFrame(root, 'DuckHead', localFrame({ x: 0, y: 0.212, z: 0.105 }), {
    axis: 'x',
    range: [-16, 14],
  }).group;
  addGnarledTrunk(head, {
    points: [[0, -0.008, -0.006], [0, 0.026, -0.012], [0, 0.056, 0.004], [0, 0.076, 0.018]],
    baseRadius: 0.042,
    topRadius: 0.031,
    mat: m.accent,
    hd,
    rootFlare: false,
    segsHd: 10,
    segsStd: 4,
  });
  gSphere(head, [0, 0.078, 0.02], [0.078, 0.076, 0.096], m.accent, hd, 14, 6);
  // Broad sculpted mallard duck bill
  const bill = gSphere(head, [0, 0.068, 0.086], [0.048, 0.024, 0.076], m.brass, hd, 10, 5);
  bill.rotation.x = 0.14;
  if (detail) {
    for (const sx of [-1, 1]) gSphere(head, [sx * 0.035, 0.088, 0.04], 0.012, m.iron, hd, 8, 4);
  }
  mergeStaticParts(head, { tone: 0.16, seed: 1902 });

  // Rigged gently fanning upturned duck tail feathers & drake curl plume (embedded smoothly into rump)
  const tail = createHingeOnFrame(root, 'DuckTail', localFrame({ x: 0, y: 0.155, z: -0.132 }), {
    axis: 'x',
    range: [-14, 16],
  }).group;
  const tailPlume = gCone(tail, [0, 0.022, -0.04], 0.048, 0.11, m.woodDark, hd, 10, 5);
  tailPlume.rotation.x = -Math.PI * 0.36;
  if (detail) {
    gSphere(tail, [0, 0.048, -0.048], [0.026, 0.026, 0.034], m.iron, hd, 8, 4);
  }
  mergeStaticParts(tail, { tone: 0.2, seed: 1903 });

  // Detachable waterside cattail reed tuft seated strictly inside the shore stone top rim (r <= 0.176 <= 0.205)
  const reeds = group(root, 'CattailTuft', [0.105, 0.044, -0.085]);
  addGrassTuft(reeds, { pos: [0, 0, 0], radius: 0.052, height: 0.26, bladeCount: detail ? 9 : 5, spread: 0.36, mat: m.foliage, tipMat: m.foliageDark, hd, seed: 1908 });
  for (const [rx, rz, h] of [[0.012, -0.01, 0.34], [-0.018, 0.015, 0.29]] as const) {
    gCyl(reeds, [rx, h * 0.5, rz], 0.006, 0.008, h, m.foliageDark, hd, 8, 4);
    gCyl(reeds, [rx, h - 0.055, rz], 0.016, 0.016, 0.088, m.woodDark, hd, 10, 5);
  }
  mergeStaticParts(reeds, { tone: 0.22, seed: 1904 });

  finalizeGardenModel(root, ['DuckHead', 'DuckTail', 'CattailTuft'], tone, 1901);
  root.animations = [
    makeGardenClip(root, 'Mallard Rest', 3.2, [
      { node: 'DuckHead', prop: 'rotation', axis: 'x', values: [0, -14, 10, 0] },
      { node: 'DuckTail', prop: 'rotation', axis: 'x', values: [0, 14, -10, 0] },
    ]),
  ];
}

/** GW-20: Rooster Copper Weathervane Post */
export function buildCopperGardenWeathervane(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('copper-garden-weathervane', p, rawParams, 'english-cottage', true);
  const postBraces = resolved.postBraces !== false;

  // Grounded octagonal stone footing plinth (width 0.62 m > 0.50 studio min) & chamfered cedar post
  addStonePlinth(root, { width: 0.62, height: 0.14, shape: 'octagonal', steps: 2, stoneMat: m.stone, capMat: m.stoneLight, hd });
  gBox(root, [0, 0.72, 0], [0.135, 1.18, 0.135], m.primary, hd, 0.014);
  if (postBraces) {
    for (const a of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
      gStrut(root, [Math.cos(a) * 0.22, 0.14, Math.sin(a) * 0.22], [Math.cos(a) * 0.06, 0.42, Math.sin(a) * 0.06], 0.022, m.woodDark, hd);
    }
  }
  // Stepped cedar post cap & vertical wrought-iron weathervane mast terminating cleanly at pivot y = 1.72
  gBox(root, [0, 1.325, 0], [0.195, 0.042, 0.195], m.woodDark, hd, 0.008);
  gCyl(root, [0, 1.53, 0], 0.018, 0.024, 0.40, m.iron, hd, 12, 6);
  gSphere(root, [0, 1.40, 0], 0.072, m.accent, hd, 12, 6);

  // Forged iron N / S / E / W cardinal crossbars (span 0.72 m) with oriented cardinal direction plates
  const barX = gCyl(root, [0, 1.52, 0], 0.011, 0.011, 0.70, m.iron, hd, 10, 5);
  barX.rotation.z = Math.PI / 2;
  const barZ = gCyl(root, [0, 1.52, 0], 0.011, 0.011, 0.70, m.iron, hd, 10, 5);
  barZ.rotation.x = Math.PI / 2;
  for (const [cx, cz, ry] of [[0.35, 0, Math.PI / 2], [-0.35, 0, Math.PI / 2], [0, 0.35, 0], [0, -0.35, 0]] as const) {
    const tag = gBox(root, [cx, 1.56, cz], [0.056, 0.068, 0.018], m.iron, hd, 0.004);
    tag.rotation.y = ry;
    if (detail) gSphere(root, [cx, 1.52, cz], 0.028, m.accent, hd, 8, 4);
  }

  // Rigged rotating sculpted copper rooster arrow vane mounted atop mast pivot at y = 1.72
  const vane = createHingeOnFrame(root, 'RoosterVane', localFrame({ x: 0, y: 1.72, z: 0 }), {
    axis: 'y',
    range: [0, 360],
  }).group;
  // Arrow horizontal shaft, sharp arrowhead (+Z) & split tail fletching (-Z)
  const arrow = gCyl(vane, [0, 0, 0], 0.012, 0.012, 0.68, m.accent, hd, 10, 5);
  arrow.rotation.x = Math.PI / 2;
  const tip = gCone(vane, [0, 0, 0.365], 0.036, 0.095, m.accent, hd, 10, 5);
  tip.rotation.x = Math.PI / 2;
  gBox(vane, [0, 0, -0.32], [0.016, 0.115, 0.125], m.accent, hd, 0.005);
  // Sculpted proud copper rooster perched atop the arrow shaft
  for (const sx of [-0.018, 0.018]) {
    gCyl(vane, [sx, 0.045, 0.01], 0.007, 0.008, 0.085, m.accent, hd, 8, 4);
  }
  gSphere(vane, [0, 0.135, 0.02], [0.072, 0.115, 0.185], m.accent, hd, 14, 6);
  const neck = gCyl(vane, [0, 0.215, 0.088], 0.024, 0.038, 0.115, m.accent, hd, 10, 5);
  neck.rotation.x = 0.25;
  gSphere(vane, [0, 0.275, 0.102], [0.056, 0.058, 0.068], m.accent, hd, 12, 6);
  const beak = gCone(vane, [0, 0.272, 0.148], 0.012, 0.038, m.brass, hd, 8, 5);
  beak.rotation.x = Math.PI / 2;
  // Scalloped rooster comb & wattle
  gBox(vane, [0, 0.312, 0.102], [0.016, 0.036, 0.055], m.terracotta, hd, 0.004);
  gSphere(vane, [0, 0.246, 0.126], [0.018, 0.026, 0.018], m.terracotta, hd, 8, 4);
  // Arching sweeping copper rooster tail plumes
  const tailPlumes: [number, Point[]][] = detail
    ? [
        [0.016, [[0, 0.16, -0.05], [0, 0.27, -0.14], [0, 0.29, -0.23], [0, 0.21, -0.27]]],
        [0.013, [[0, 0.14, -0.06], [0, 0.22, -0.15], [0, 0.22, -0.24], [0, 0.14, -0.28]]],
        [0.011, [[0, 0.12, -0.06], [0, 0.17, -0.15], [0, 0.15, -0.23]]],
      ]
    : [[0.018, [[0, 0.15, -0.05], [0, 0.26, -0.15], [0, 0.22, -0.26]]]];
  for (const [rad, pts] of tailPlumes) {
    addCurvedTube(vane, { points: pts, radius: rad, mat: m.accent, hd, tubularSegsHd: 12, radialSegsHd: 8, tubularSegsStd: 5, radialSegsStd: 4 });
  }
  mergeStaticParts(vane, { tone: 0.16, seed: 2002 });

  // Detachable slatted cedar base planter collar with planted dark soil & mossy herbs hugging post footing
  const collar = group(root, 'PlanterCollar', [0, 0.14, 0]);
  gBox(collar, [0, 0.072, 0], [0.42, 0.14, 0.42], m.soil, hd, 0.008);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    addSlattedPanel(collar, {
      pos: [Math.sin(a) * 0.23, 0.09, Math.cos(a) * 0.23],
      width: 0.44,
      height: 0.18,
      thickness: 0.028,
      slatCount: 3,
      slatMat: m.cedar,
      frameMat: m.woodDark,
      hd,
      rotY: a,
    });
  }
  addFoliageCluster(collar, { pos: [0.14, 0.18, 0.14], radius: 0.085, scale: [1.1, 0.7, 1.1], count: 4, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 2007 });
  addFoliageCluster(collar, { pos: [-0.14, 0.18, -0.14], radius: 0.085, scale: [1.1, 0.7, 1.1], count: 4, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 2008 });
  mergeStaticParts(collar, { tone: 0.24, seed: 2003 });

  finalizeGardenModel(root, ['RoosterVane', 'PlanterCollar'], tone, 2001);
  root.animations = [
    makeGardenClip(root, 'Weathervane Turn', 4.4, [
      { node: 'RoosterVane', prop: 'rotation', axis: 'y', values: [0, 180, 360] },
    ]),
  ];
}
