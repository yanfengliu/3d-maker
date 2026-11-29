import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { gardenToolsMeta } from '../expansion/meta/garden-tools';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { group, mesh, type Finish } from '../parts';
import { addFoliageCluster } from './garden-botanical';
import {
  addCurvedTube,
  addPotShell,
  addSpokedWheel,
  finalizeGardenModel,
  gardenMaterials,
  gBox,
  gCone,
  gCyl,
  gSphere,
  gStrut,
  gTorus,
  makeGardenClip,
} from './garden-grammar';

function resolveTool(
  id: string,
  p: Finish,
  rawParams?: ModelParamValues,
  defaultCw = 'english-cottage',
  accentMetal = true,
) {
  const meta = gardenToolsMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = gardenMaterials(p, cw, meta?.primary ?? '#8f6942', meta?.accent ?? '#767f85', accentMetal, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

function buildWavyShearBlade(hd: boolean, mirrorX: 1 | -1): T.BufferGeometry {
  const s = new T.Shape();
  s.moveTo(0, -0.025);
  s.lineTo(mirrorX * 0.036, -0.015);
  s.quadraticCurveTo(mirrorX * 0.044, 0.06, mirrorX * 0.034, 0.13);
  s.quadraticCurveTo(mirrorX * 0.038, 0.21, mirrorX * 0.008, 0.285);
  s.lineTo(0, 0.285);
  s.lineTo(0, -0.025);
  s.closePath();
  return new T.ExtrudeGeometry(s, {
    depth: 0.009,
    bevelEnabled: hd,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 1,
  });
}

/** GT-11 (real-prop ultra): Ash-Handle Hedge Shears on Timber Display Block */
export function buildLongHandleHedgeShears(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('long-handle-hedge-shears', p, rawParams, 'english-cottage', true);
  const shockBumpers = resolved.shockBumpers !== false;

  // Solid mortised timber gardener's display block grounded at y = 0 (0.28 W x 0.68 H x 0.21 D)
  gBox(root, [0, 0.045, 0], [0.27, 0.09, 0.21], m.woodDark, hd, 0.008);
  gBox(root, [-0.055, 0.105, -0.015], [0.11, 0.042, 0.10], m.cedar, hd, 0.005);
  gBox(root, [-0.055, 0.135, -0.015], [0.072, 0.034, 0.064], m.iron, hd, 0.004);

  // Fixed left ash handle seated cleanly in the timber stand socket -> swan-neck tang -> fixed left shear blade
  const pivotY = 0.395;
  const pivotZ = -0.015;
  gCyl(root, [-0.055, 0.215, pivotZ], 0.017, 0.021, 0.22, m.primary, hd, 14, 6);
  gCyl(root, [-0.055, 0.33, pivotZ], 0.019, 0.019, 0.028, m.brass, hd, 12, 6);
  gStrut(root, [-0.055, 0.34, pivotZ], [-0.004, pivotY, pivotZ - 0.005], 0.012, m.iron, hd, 10, 5);
  mesh(root, buildWavyShearBlade(hd, -1), m.accent, [0, pivotY, pivotZ - 0.011]);
  // Central brass pivot bolt & nut
  gCyl(root, [0, pivotY, pivotZ], 0.017, 0.017, 0.036, m.brass, hd, 14, 6).rotation.x = Math.PI / 2;
  if (shockBumpers) {
    gCyl(root, [-0.03, pivotY - 0.045, pivotZ], 0.012, 0.012, 0.022, m.iron, hd, 10, 5).rotation.z = Math.PI / 2;
  }

  // Rigged articulated right ShearBlade + handle pivoting smoothly clear of the stand block
  const shear = createHingeOnFrame(root, 'ShearBlade', localFrame({ x: 0, y: pivotY, z: pivotZ + 0.008 }), {
    axis: 'z',
    range: [-16, 0],
  }).group;
  mesh(shear, buildWavyShearBlade(hd, 1), m.accent, [0, 0, -0.004]);
  gStrut(shear, [0.004, 0, 0], [0.058, -0.055, 0], 0.012, m.iron, hd, 10, 5);
  gCyl(shear, [0.058, -0.068, 0], 0.019, 0.019, 0.028, m.brass, hd, 12, 6);
  gCyl(shear, [0.058, -0.175, 0], 0.017, 0.021, 0.195, m.primary, hd, 14, 6);
  if (detail) {
    gSphere(shear, [0.058, -0.272, 0], [0.044, 0.024, 0.044], m.woodDark, hd, 10, 5);
    if (shockBumpers) {
      gCyl(shear, [0.03, -0.045, -0.006], 0.012, 0.012, 0.022, m.iron, hd, 10, 5).rotation.z = Math.PI / 2;
    }
  }
  mergeStaticParts(shear, { tone: 0.18, seed: 401 });

  // Detachable dual-grit carborundum sharpening stone on the front tray apron of the stand block
  const stone = group(root, 'SharpeningStone', [0.03, 0.106, 0.058]);
  gBox(stone, [0, 0, 0], [0.16, 0.022, 0.056], m.stone, hd, 0.004);
  gBox(stone, [0, 0.016, 0], [0.158, 0.012, 0.054], m.stoneLight, hd, 0.003);
  if (detail) gBox(stone, [-0.078, 0.005, 0], [0.016, 0.034, 0.06], m.brass, hd, 0.003);
  mergeStaticParts(stone, { tone: 0.22, seed: 402 });

  finalizeGardenModel(root, ['ShearBlade', 'SharpeningStone'], tone, 400);
  root.animations = [
    makeGardenClip(root, 'Trim Hedge', 2.2, [
      { node: 'ShearBlade', prop: 'rotation', axis: 'z', values: [0, -15, -2, -15, 0] },
    ]),
  ];
}

/** GT-12 (real-prop): Brass Oscillating Lawn Sprinkler */
export function buildOscillatingLawnSprinkler(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('oscillating-lawn-sprinkler', p, rawParams, 'botanical-conservatory', true);
  const rangeDial = resolved.rangeDial !== false;

  // Twin curved tubular sled runners grounded at y = 0 (0.48 W x 0.19 H x 0.22 D)
  for (const sz of [-0.095, 0.095]) {
    addCurvedTube(root, {
      points: [
        [-0.22, 0.055, sz],
        [-0.17, 0.012, sz],
        [0, 0.012, sz],
        [0.17, 0.012, sz],
        [0.22, 0.055, sz],
      ],
      radius: 0.012,
      mat: m.iron,
      hd,
    });
  }
  // Twin cross yokes & enameled forest-green turbine gearbox housing on left end
  for (const sx of [-0.165, 0.165]) {
    gBox(root, [sx, 0.024, 0], [0.038, 0.022, 0.205], m.primary, hd, 0.005);
  }
  gBox(root, [-0.165, 0.088, 0], [0.096, 0.105, 0.11], m.primary, hd, 0.012);
  gCyl(root, [-0.165, 0.132, 0], 0.036, 0.036, 0.06, m.primary, hd, 14, 7).rotation.z = Math.PI / 2;
  // Threaded satin-brass hose coupling intake collar on outer left cheek
  gCyl(root, [-0.228, 0.082, 0], 0.024, 0.024, 0.044, m.accent, hd, 16, 7).rotation.z = Math.PI / 2;
  if (detail) {
    gTorus(root, [-0.228, 0.082, 0], 0.026, 0.006, m.brass, hd, 6, 16, 4, 8).rotation.y = Math.PI / 2;
  }
  if (rangeDial) {
    gCyl(root, [-0.118, 0.132, 0], 0.034, 0.034, 0.024, m.accent, hd, 16, 7).rotation.z = Math.PI / 2;
  }
  // Right cast bearing tower cradling the far journal of the spray bar
  gBox(root, [0.165, 0.085, 0], [0.044, 0.11, 0.068], m.primary, hd, 0.008);
  gCyl(root, [0.165, 0.132, 0], 0.022, 0.022, 0.056, m.accent, hd, 14, 7).rotation.z = Math.PI / 2;

  // Rigged oscillating perforated arched brass SprayBar (sweeps +/-46 deg on X)
  const bar = createHingeOnFrame(root, 'SprayBar', localFrame({ x: 0, y: 0.132, z: 0 }), {
    axis: 'x',
    range: [-46, 46],
  }).group;
  addCurvedTube(bar, {
    points: [
      [-0.14, 0, 0],
      [-0.07, 0.036, 0],
      [0, 0.048, 0],
      [0.07, 0.036, 0],
      [0.15, 0, 0],
    ],
    radius: 0.012,
    mat: m.accent,
    hd,
  });
  const jets = detail ? 9 : 5;
  for (let i = 0; i < jets; i++) {
    const f = (i / (jets - 1)) * 2 - 1;
    const jx = f * 0.115;
    const jy = (1 - f * f) * 0.048 + 0.014;
    gCyl(bar, [jx, jy, 0], 0.005, 0.006, 0.014, m.brass, hd, 8, 5);
  }
  mergeStaticParts(bar, { tone: 0.16, seed: 411 });

  // Detachable knurled brass end-plug nozzle cleaning pin threaded into right bearing boss
  const pin = group(root, 'CleaningPin', [0.195, 0.132, 0]);
  gCyl(pin, [0.012, 0, 0], 0.016, 0.016, 0.026, m.brass, hd, 14, 7).rotation.z = Math.PI / 2;
  gBox(pin, [0.03, 0, 0], [0.012, 0.038, 0.012], m.accent, hd, 0.003);
  if (detail) gCyl(pin, [-0.012, 0, 0], 0.004, 0.004, 0.026, m.iron, hd, 6, 4).rotation.z = Math.PI / 2;
  mergeStaticParts(pin, { tone: 0.16, seed: 412 });

  finalizeGardenModel(root, ['SprayBar', 'CleaningPin'], tone, 410);
  root.animations = [
    makeGardenClip(root, 'Oscillate Spray', 3.2, [
      { node: 'SprayBar', prop: 'rotation', axis: 'x', values: [0, 44, -44, 0] },
    ]),
  ];
}

/** GT-13: Rolling Garden Scoot Seat */
export function buildRollingGardenWorkSeat(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('rolling-garden-work-seat', p, rawParams, 'english-cottage', true);
  const toolBasket = resolved.toolBasket !== false;

  // Tubular enameled steel chassis rails, front & rear axles, and angled front pull loop
  for (const sx of [-0.19, 0.19]) {
    gBox(root, [sx, 0.215, 0], [0.032, 0.036, 0.68], m.primary, hd, 0.006);
  }
  for (const sz of [-0.32, 0.32]) {
    gBox(root, [0, 0.215, sz], [0.42, 0.036, 0.032], m.primary, hd, 0.006);
  }
  // Front & rear steel axles (y = 0.14) + mounting gussets
  for (const sz of [-0.24, 0.24]) {
    const axle = gCyl(root, [0, 0.14, sz], 0.018, 0.018, 0.56, m.iron, hd, 12, 6);
    axle.rotation.z = Math.PI / 2;
    for (const sx of [-0.19, 0.19]) gBox(root, [sx, 0.175, sz], [0.034, 0.07, 0.044], m.iron, hd, 0.004);
  }
  // Angled front pull loop handle
  addCurvedTube(root, {
    points: [[-0.12, 0.215, 0.33], [-0.11, 0.28, 0.44], [0, 0.30, 0.46], [0.11, 0.28, 0.44], [0.12, 0.215, 0.33]],
    radius: 0.012,
    mat: m.iron,
    hd,
  });

  // Two rear static pneumatic wheels (R = 0.14, grounded at y = 0)
  for (const sx of [-0.27, 0.27]) {
    addSpokedWheel(root, {
      pos: [sx, 0.14, -0.24],
      radius: 0.14,
      rimWidth: 0.068,
      rimThickness: 0.042,
      spokes: 5,
      rimMat: m.accent,
      tireMat: m.iron,
      hubMat: m.brass,
      spokeMat: m.accent,
      axis: 'x',
      hd,
    });
  }
  // Two rigged front rolling pneumatic wheels
  for (const [name, sx] of [['FrontLeftWheel', -0.27], ['FrontRightWheel', 0.27]] as const) {
    const wp = createHingeOnFrame(root, name, localFrame({ x: sx, y: 0.14, z: 0.24 }), {
      axis: 'x',
      range: [0, 360],
    }).group;
    addSpokedWheel(wp, {
      radius: 0.14,
      rimWidth: 0.068,
      rimThickness: 0.042,
      spokes: 5,
      rimMat: m.accent,
      tireMat: m.iron,
      hubMat: m.brass,
      spokeMat: m.accent,
      axis: 'x',
      hd,
    });
    mergeStaticParts(wp, { tone: 0.2, seed: sx < 0 ? 421 : 422 });
  }

  // Under-seat slatted metal tool basket
  if (toolBasket) {
    gBox(root, [0, 0.115, 0], [0.34, 0.018, 0.36], m.iron, hd, 0.004);
    for (const sx of [-0.165, 0.165]) gBox(root, [sx, 0.165, 0], [0.016, 0.10, 0.36], m.accent, false);
    for (const sz of [-0.175, 0.175]) gBox(root, [0, 0.165, sz], [0.34, 0.10, 0.016], m.accent, false);
  }

  // Central seat bolster & threaded steel spindle column
  gBox(root, [0, 0.235, -0.02], [0.40, 0.036, 0.14], m.primary, hd, 0.006);
  gCyl(root, [0, 0.35, -0.02], 0.026, 0.032, 0.24, m.iron, hd, 14, 7);
  gCyl(root, [0, 0.265, -0.02], 0.046, 0.048, 0.036, m.accent, hd, 14, 7);

  // Rigged 360-degree swiveling contoured steel TractorSeat
  const seat = createHingeOnFrame(root, 'TractorSeat', localFrame({ x: 0, y: 0.46, z: -0.02 }), {
    axis: 'y',
    range: [-180, 180],
  }).group;
  gCyl(seat, [0, 0.015, 0], 0.044, 0.034, 0.036, m.iron, hd, 12, 6);
  // Contoured dished saddle pan + raised curved lumbar back lip
  gSphere(seat, [0, 0.048, 0.02], [0.43, 0.064, 0.34], m.primary, hd, 16, 8);
  gBox(seat, [0, 0.095, -0.14], [0.34, 0.11, 0.042], m.primary, hd, 0.014);
  for (const s of [-1, 1]) {
    const cheek = gBox(seat, [s * 0.185, 0.08, -0.06], [0.056, 0.072, 0.18], m.primary, hd, 0.012);
    cheek.rotation.z = -s * 0.32;
  }
  if (detail) {
    for (const sx of [-0.07, 0.07]) gSphere(seat, [sx, 0.078, 0.02], [0.05, 0.018, 0.09], m.woodDark, hd, 10, 5);
  }
  mergeStaticParts(seat, { tone: 0.2, seed: 423 });

  // Detachable waxed-canvas side drink & pruner pouch strapped to rear frame rail
  const pouch = group(root, 'DrinkPouch', [0, 0.26, -0.35]);
  gBox(pouch, [0, 0, 0], [0.24, 0.15, 0.078], m.fabric, hd, 0.012);
  gBox(pouch, [0, 0.055, 0.032], [0.22, 0.038, 0.024], m.woodDark, hd, 0.004);
  if (detail) {
    gCyl(pouch, [-0.06, 0.095, -0.005], 0.032, 0.03, 0.09, m.copper, hd, 12, 6);
    gBox(pouch, [0.06, 0.02, -0.042], [0.075, 0.085, 0.012], m.accent, hd, 0.004);
  }
  mergeStaticParts(pouch, { tone: 0.24, seed: 424 });

  finalizeGardenModel(root, ['TractorSeat', 'FrontLeftWheel', 'FrontRightWheel', 'DrinkPouch'], tone, 420);
  root.animations = [
    makeGardenClip(root, 'Scoot & Swivel', 3.0, [
      { node: 'TractorSeat', prop: 'rotation', axis: 'y', values: [0, 55, -55, 0] },
      { node: 'FrontLeftWheel', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'FrontRightWheel', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
    ]),
  ];
}

/** GT-14 (real-prop ultra): Sussex Garden Harvest Trug */
export function buildHarvestWickerGardenTrug(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('harvest-wicker-garden-trug', p, rawParams, 'mediterranean-terracotta', false);
  const feetRibs = resolved.feetRibs !== false;

  // Grounded central keel cleat + optional twin steamed sweet-chestnut base rocker runners (minY = 0)
  gBox(root, [0, 0.014, 0], [0.22, 0.028, 0.08], m.woodDark, hd, 0.005);
  if (feetRibs) {
    for (const sx of [-0.115, 0.115]) {
      addCurvedTube(root, {
        points: [[sx, 0.056, -0.092], [sx, 0.012, -0.046], [sx, 0.012, 0.046], [sx, 0.056, 0.092]],
        radius: 0.012,
        mat: m.woodDark,
        hd,
      });
    }
  }

  // Continuous closed elliptical Sussex willow boat hull (zero gaps, zero protruding corners!)
  const hull = addPotShell(root, {
    profile: [[0.07, 0.022], [0.145, 0.04], [0.205, 0.082], [0.246, 0.136]],
    wallThickness: 0.015,
    floorThickness: 0.018,
    mat: m.primary,
    hd,
    segsHd: 28,
    segsStd: 12,
  });
  hull.mesh.geometry.scale(1, 1, 0.56);
  hull.mesh.geometry.computeVertexNormals();

  // Tactile curved willow lapstrake seam ribs hugging the underside & sides of the oval boat hull
  for (const s of [-0.72, -0.38, 0, 0.38, 0.72]) {
    const z = s * 0.125;
    const xMax = 0.236 * Math.sqrt(Math.max(0.2, 1 - s * s * 0.85));
    const yMid = 0.024 + s * s * 0.055;
    const yEnd = 0.128;
    addCurvedTube(root, {
      points: [[-xMax, yEnd, z], [-xMax * 0.52, yMid + 0.014, z], [0, yMid, z], [xMax * 0.52, yMid + 0.014, z], [xMax, yEnd, z]],
      radius: 0.007,
      mat: m.cedar,
      hd: false,
      endCaps: false,
      tubularSegsStd: 8,
      radialSegsStd: 4,
    });
  }

  // Continuous steam-bent chestnut outer rim hoop seated flush around oval hull lip (rx=0.246, rz=0.138)
  const rimPts: [number, number, number][] = [];
  const rimSegs = 20;
  for (let i = 0; i < rimSegs; i++) {
    const a = (i / rimSegs) * Math.PI * 2;
    rimPts.push([Math.cos(a) * 0.246, 0.138, Math.sin(a) * 0.138]);
  }
  addCurvedTube(root, { points: rimPts, radius: 0.013, mat: m.woodDark, hd, closed: true });
  if (detail) {
    for (const sz of [-0.138, 0.138]) {
      for (const sx of [-0.09, 0, 0.09]) {
        gSphere(root, [sx, 0.142, sz], 0.012, m.copper, hd, 8, 5);
      }
    }
  }

  // Rigged gently tilting steam-bent center carry handle with flat apex seated cleanly inside grip sleeve
  const handle = createHingeOnFrame(root, 'TrugHandle', localFrame({ x: 0, y: 0.138, z: 0 }), {
    axis: 'z',
    range: [-12, 12],
  }).group;
  addCurvedTube(handle, {
    points: [
      [0, -0.004, -0.138],
      [0, 0.105, -0.125],
      [0, 0.155, -0.048],
      [0, 0.155, 0.048],
      [0, 0.105, 0.125],
      [0, -0.004, 0.138],
    ],
    radius: 0.013,
    mat: m.woodDark,
    hd,
  });
  if (detail) {
    gCyl(handle, [0, 0.155, 0], 0.021, 0.021, 0.088, m.accent, hd, 12, 6).rotation.x = Math.PI / 2;
  }
  mergeStaticParts(handle, { tone: 0.2, seed: 431 });

  // Detachable harvest bundle seated strictly above inner trug floor (y >= 0.048, zero underside bleed!)
  const produce = group(root, 'HarvestBundle', [0, 0.056, 0]);
  for (const [tx, ty, tz, s] of [[-0.095, 0.034, 0.024, 0.074], [-0.032, 0.032, -0.028, 0.07], [-0.105, 0.032, -0.034, 0.066]] as const) {
    gSphere(produce, [tx, ty, tz], [s, s * 0.82, s], m.accent, hd, 12, 6);
    gCyl(produce, [tx, ty + s * 0.42, tz], 0.006, 0.013, 0.012, m.foliageDark, hd, 8, 5);
  }
  for (const [cz, yaw] of [[-0.022, 0.16], [0.034, -0.14]] as const) {
    const carrot = group(produce, '', [0.075, 0.038, cz]);
    carrot.rotation.set(0, yaw, -Math.PI / 2 + 0.1);
    gCone(carrot, [0, 0, 0], 0.022, 0.145, m.terracotta, hd, 12, 6);
    addFoliageCluster(carrot, { pos: [0, -0.075, 0], radius: 0.024, count: detail ? 4 : 3, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 435 });
  }
  addFoliageCluster(produce, { pos: [0.015, 0.052, 0.02], radius: 0.034, count: detail ? 5 : 3, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 436 });
  mergeStaticParts(produce, { tone: 0.24, seed: 432 });

  finalizeGardenModel(root, ['TrugHandle', 'HarvestBundle'], tone, 430);
  root.animations = [
    makeGardenClip(root, 'Sway Handle', 2.4, [
      { node: 'TrugHandle', prop: 'rotation', axis: 'z', values: [0, 10, -10, 0] },
    ]),
  ];
}

/** GT-15 (real-prop): Copper Pump Garden Sprayer */
export function buildBrassPressureSprayer(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('brass-pressure-sprayer', p, rawParams, 'botanical-conservatory', true);
  const pressureGauge = resolved.pressureGauge !== false;

  // Pressurized rolled-copper cylindrical tank with brass foot chime (minY = 0, 0.30 W x 0.64 H x 0.28 D)
  gCyl(root, [0, 0.022, 0], 0.118, 0.122, 0.044, m.accent, hd, 22, 9);
  gCyl(root, [0, 0.23, 0], 0.114, 0.114, 0.38, m.primary, hd, 22, 9);
  gSphere(root, [0, 0.42, 0], [0.226, 0.105, 0.226], m.primary, hd, 18, 8);
  // Funnel top fill collar & brass pump gland nut
  gCyl(root, [0, 0.485, 0], 0.064, 0.046, 0.056, m.accent, hd, 18, 8);
  gCyl(root, [0, 0.505, 0], 0.036, 0.036, 0.032, m.brass, hd, 14, 7);
  if (detail) {
    for (const ty of [0.12, 0.34]) {
      gTorus(root, [0, ty, 0], 0.115, 0.005, m.accent, hd, 6, 20, 4, 8).rotation.x = Math.PI / 2;
    }
  }
  if (pressureGauge) {
    gStrut(root, [0.055, 0.43, 0.06], [0.088, 0.47, 0.088], 0.009, m.brass, hd, 8, 5);
    const dial = gCyl(root, [0.095, 0.48, 0.095], 0.026, 0.026, 0.018, m.accent, hd, 14, 7);
    dial.rotation.set(Math.PI / 3, 0, -Math.PI / 4);
    const face = gCyl(root, [0.099, 0.484, 0.099], 0.02, 0.02, 0.014, m.fabric, hd, 12, 6);
    face.rotation.set(Math.PI / 3, 0, -Math.PI / 4);
  }

  // Coiled matte rubber delivery hose + holstered brass trigger valve & misting wand on right flank
  gCyl(root, [0.115, 0.10, 0.04], 0.016, 0.016, 0.032, m.accent, hd, 10, 5).rotation.z = Math.PI / 2;
  addCurvedTube(root, {
    points: [
      [0.125, 0.10, 0.04],
      [0.145, 0.14, 0.09],
      [0.06, 0.22, 0.135],
      [-0.08, 0.30, 0.11],
      [0.08, 0.36, 0.125],
      [0.14, 0.26, 0.02],
    ],
    radius: 0.009,
    mat: m.iron,
    hd,
  });
  // Holster clips + brass trigger handle + tall slender misting wand
  for (const hy of [0.22, 0.38]) gBox(root, [0.125, hy, 0], [0.038, 0.022, 0.028], m.iron, hd, 0.004);
  gCyl(root, [0.14, 0.27, 0], 0.015, 0.015, 0.12, m.woodDark, hd, 12, 6);
  gCyl(root, [0.14, 0.44, 0], 0.007, 0.008, 0.28, m.accent, hd, 10, 5);
  const tip = gCyl(root, [0.148, 0.585, 0.014], 0.011, 0.007, 0.032, m.brass, hd, 10, 5);
  tip.rotation.x = 0.55;

  // Rigged reciprocating top brass T-pump plunger (embeds 0.14m inside collar so +0.095m slide never detaches!)
  const pump = group(root, 'PumpPlunger', [0, 0.51, 0]);
  gCyl(pump, [0, 0.01, 0], 0.011, 0.011, 0.22, m.brass, hd, 12, 6);
  const tGrip = gCyl(pump, [0, 0.12, 0], 0.016, 0.016, 0.16, m.woodDark, hd, 14, 6);
  tGrip.rotation.z = Math.PI / 2;
  gCyl(pump, [0, 0.12, 0], 0.02, 0.02, 0.038, m.accent, hd, 12, 6);
  mergeStaticParts(pump, { tone: 0.18, seed: 441 });

  // Detachable webbed leather shoulder carry strap clipped to left tank D-rings
  for (const ry of [0.09, 0.40]) gTorus(root, [-0.12, ry, 0], 0.014, 0.004, m.accent, hd, 6, 12, 4, 6);
  const strap = group(root, 'ShoulderStrap', [-0.12, 0, 0]);
  addCurvedTube(strap, {
    points: [[0, 0.09, 0], [-0.045, 0.16, -0.02], [-0.055, 0.26, 0], [-0.04, 0.35, 0.02], [0, 0.40, 0]],
    radius: 0.011,
    mat: m.woodDark,
    hd,
  });
  if (detail) gBox(strap, [-0.054, 0.26, 0], [0.018, 0.034, 0.03], m.accent, hd, 0.004);
  mergeStaticParts(strap, { tone: 0.22, seed: 442 });

  finalizeGardenModel(root, ['PumpPlunger', 'ShoulderStrap'], tone, 440);
  root.animations = [
    makeGardenClip(root, 'Pump Pressure', 2.0, [
      { node: 'PumpPlunger', prop: 'position', axis: 'y', values: [0, 0.09, 0.01, 0.09, 0] },
    ]),
  ];
}
