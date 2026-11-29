import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { gardenToolsMeta } from '../expansion/meta/garden-tools';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, mesh, type Finish } from '../parts';
import { addSoilMound, addWaterDisc } from './garden-botanical';
import {
  addCurvedTube,
  addPotShell,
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
  const m = gardenMaterials(p, cw, meta?.primary ?? '#6f4c31', meta?.accent ?? '#b48a46', accentMetal, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** GT-06: Oak Rainwater Harvesting Barrel */
export function buildOakRainwaterBarrel(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('oak-rainwater-barrel', p, rawParams, 'english-cottage', true);
  const ironHoops = resolved.ironHoops !== false;

  // Elevated mortised timber barrel stand (minY = 0, height = 0.34m for watering can clearance)
  for (const sx of [-0.25, 0.25]) {
    for (const sz of [-0.25, 0.25]) {
      gBox(root, [sx, 0.17, sz], [0.088, 0.34, 0.088], m.woodDark, hd, 0.008);
    }
    gBox(root, [sx, 0.32, 0], [0.074, 0.068, 0.60], m.cedar, hd, 0.006);
    gBox(root, [sx, 0.11, 0], [0.052, 0.052, 0.50], m.woodDark, hd, 0.005);
  }
  for (const sz of [-0.25, 0.25]) {
    gBox(root, [0, 0.32, sz], [0.60, 0.068, 0.074], m.cedar, hd, 0.006);
    gBox(root, [0, 0.11, sz], [0.50, 0.052, 0.052], m.woodDark, hd, 0.005);
  }
  // Solid cradle deck under barrel bottom
  gCyl(root, [0, 0.355, 0], 0.31, 0.31, 0.03, m.woodDark, hd, 20, 8);

  // Bulging coopered oak stave barrel (y = 0.36..1.18, thick closed shell + recessed water surface)
  const barrelProf: readonly (readonly [number, number])[] = [
    [0.295, 0.36],
    [0.348, 0.62],
    [0.356, 0.77],
    [0.348, 0.92],
    [0.30, 1.18],
  ];
  addPotShell(root, {
    profile: barrelProf,
    wallThickness: 0.032,
    solidFillY: 1.09,
    mat: m.primary,
    hd,
    segsHd: 26,
    segsStd: 10,
  });
  addWaterDisc(root, { pos: [0, 1.11, 0], radius: 0.262, thickness: 0.02, mat: m.water, hd, ripples: detail ? 2 : 0 });

  // Curved coopered stave relief seams hugging the exact barrel belly contour + forged iron barrel hoops
  if (detail) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      addCurvedTube(root, {
        points: [[ca * 0.298, 0.40, sa * 0.298], [ca * 0.346, 0.62, sa * 0.346], [ca * 0.354, 0.77, sa * 0.354], [ca * 0.346, 0.92, sa * 0.346], [ca * 0.303, 1.14, sa * 0.303]],
        radius: 0.008, mat: m.woodDark, hd: false, endCaps: false, tubularSegsStd: 8, radialSegsStd: 4,
      });
    }
  }
  const hoopRows: [number, number][] = ironHoops
    ? [[0.42, 0.318], [0.58, 0.352], [0.96, 0.352], [1.13, 0.314]]
    : [[0.42, 0.318], [1.13, 0.314]];
  for (const [hy, hr] of hoopRows) {
    gTorus(root, [0, hy, 0], hr, 0.012, m.iron, hd, 7, 26, 4, 10).rotation.x = Math.PI / 2;
  }

  // Front brass bung plate & rigged turning BrassSpigot tap
  gCyl(root, [0, 0.49, 0.325], 0.044, 0.044, 0.026, m.accent, hd, 14, 7).rotation.x = Math.PI / 2;
  gCyl(root, [0, 0.49, 0.365], 0.018, 0.018, 0.08, m.accent, hd, 12, 6).rotation.x = Math.PI / 2;
  gCyl(root, [0, 0.465, 0.395], 0.014, 0.012, 0.048, m.brass, hd, 10, 6);
  const spigot = createHingeOnFrame(root, 'BrassSpigot', localFrame({ x: 0, y: 0.515, z: 0.375 }), {
    axis: 'y',
    range: [0, 90],
  }).group;
  gCyl(spigot, [0, 0.012, 0], 0.01, 0.012, 0.028, m.accent, hd, 10, 6);
  gBox(spigot, [0, 0.028, 0], [0.088, 0.014, 0.022], m.brass, hd, 0.004);
  mergeStaticParts(spigot, { tone: 0.16, seed: 352 });

  // Rigged hinged LeafScreenLid pivoted along rear top rim
  const lid = createHingeOnFrame(root, 'LeafScreenLid', localFrame({ x: 0, y: 1.185, z: -0.28 }), {
    axis: 'x',
    range: [-72, 0],
  }).group;
  gCyl(lid, [0, 0.018, 0.28], 0.315, 0.315, 0.032, m.woodDark, hd, 22, 9);
  gCyl(lid, [0, 0.036, 0.28], 0.24, 0.24, 0.012, m.iron, hd, 18, 8);
  if (detail) {
    for (let i = -2; i <= 2; i++) {
      box(lid, [i * 0.068, 0.044, 0.28], [0.012, 0.008, 0.36], m.accent);
      box(lid, [0, 0.045, 0.28 + i * 0.068], [0.36, 0.008, 0.012], m.accent);
    }
    gBox(lid, [0, 0.042, 0.54], [0.10, 0.022, 0.028], m.accent, hd, 0.004);
  }
  mergeStaticParts(lid, { tone: 0.2, seed: 353 });

  // Detachable copper overflow diverter pipe clamped to right upper shoulder
  const pipe = group(root, 'OverflowPipe', [0.32, 1.02, 0]);
  gCyl(pipe, [-0.01, 0, 0], 0.034, 0.034, 0.04, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;
  addCurvedTube(pipe, {
    points: [[0, 0, 0], [0.075, -0.01, 0], [0.088, -0.10, 0], [0.082, -0.52, 0], [0.11, -0.58, 0]],
    radius: 0.022,
    mat: m.copper,
    hd,
  });
  gBox(pipe, [0.048, -0.26, 0], [0.075, 0.026, 0.048], m.iron, hd, 0.004);
  mergeStaticParts(pipe, { tone: 0.2, seed: 354 });

  finalizeGardenModel(root, ['LeafScreenLid', 'BrassSpigot', 'OverflowPipe'], tone, 350);
  root.animations = [
    makeGardenClip(root, 'Inspect & Tap', 3.4, [
      { node: 'LeafScreenLid', prop: 'rotation', axis: 'x', values: [0, -58, -58, 0] },
      { node: 'BrassSpigot', prop: 'rotation', axis: 'y', values: [0, 0, 82, 0] },
    ]),
  ];
}

/** GT-07: Dual-Chamber Compost Tumbler */
export function buildTumblingCompostDrum(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('tumbling-compost-drum', p, rawParams, 'zen-stone', false);
  const ventCaps = resolved.ventCaps !== false;

  // Twin tubular steel A-frame trestles grounded cleanly at y = 0 + central horizontal axle
  for (const sx of [-0.50, 0.50]) {
    for (const sz of [-1, 1]) {
      gStrut(root, [sx, 0.016, sz * 0.35], [sx, 0.72, sz * 0.035], 0.022, m.iron, hd, 10, 5);
      gBox(root, [sx, 0.012, sz * 0.35], [0.076, 0.024, 0.088], m.woodDark, hd, 0.005);
    }
    gStrut(root, [sx, 0.22, -0.26], [sx, 0.22, 0.26], 0.018, m.iron, hd, 10, 5);
    gBox(root, [sx, 0.72, 0], [0.068, 0.082, 0.11], m.accent, hd, 0.008);
  }
  for (const sz of [-0.30, 0.30]) {
    gStrut(root, [-0.50, 0.075, sz], [0.50, 0.075, sz], 0.018, m.iron, hd, 10, 5);
  }
  const axle = gCyl(root, [0, 0.72, 0], 0.024, 0.024, 1.08, m.iron, hd, 14, 6);
  axle.rotation.z = Math.PI / 2;

  // Rigged rotating octagonal dual-chamber CompostDrum + nested sliding LoadingHatch
  const drum = createHingeOnFrame(root, 'CompostDrum', localFrame({ x: 0, y: 0.72, z: 0 }), {
    axis: 'x',
    range: [0, 360],
  }).group;
  const barrel = gCyl(drum, [0, 0, 0], 0.32, 0.32, 0.84, m.primary, hd, 8, 8);
  barrel.rotation.z = Math.PI / 2;
  // Center dual-chamber divider collar band
  const band = gCyl(drum, [0, 0, 0], 0.334, 0.334, 0.075, m.accent, hd, 8, 8);
  band.rotation.z = Math.PI / 2;
  // External molded grip fins along drum facets
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const ry = Math.cos(a) * 0.31;
    const rz = Math.sin(a) * 0.31;
    const rib = gBox(drum, [0, ry, rz], [0.78, 0.024, 0.036], m.iron, hd && i % 2 === 0, 0.005);
    rib.rotation.x = -a;
  }
  if (ventCaps && detail) {
    for (const sx of [-0.425, 0.425]) {
      for (const ang of [0, Math.PI * 0.67, Math.PI * 1.33]) {
        const cap = gCyl(drum, [sx, Math.cos(ang) * 0.16, Math.sin(ang) * 0.16], 0.044, 0.044, 0.024, m.accent, hd, 12, 6);
        cap.rotation.z = Math.PI / 2;
      }
    }
  }
  // Sliding LoadingHatch seated flush on angled upper-front octagonal facet tracks
  const hatchFrame = group(drum, '', [0, 0.215, 0.215]);
  hatchFrame.rotation.x = -Math.PI / 4;
  for (const sy of [-0.088, 0.088]) gBox(hatchFrame, [0, sy, 0.01], [0.72, 0.018, 0.022], m.iron, false);
  const hatch = group(hatchFrame, 'LoadingHatch', [0.15, 0, 0.018]);
  gBox(hatch, [0, 0, 0], [0.34, 0.16, 0.026], m.accent, hd, 0.006);
  if (detail) gBox(hatch, [0, 0, 0.022], [0.14, 0.024, 0.02], m.woodDark, hd, 0.004);
  mergeStaticParts(hatch, { tone: 0.18, seed: 362 });
  mergeStaticParts(drum, { preserveNames: new Set(['LoadingHatch']), tone: 0.22, seed: 361 });

  // Detachable bottom harvest tray resting cleanly at y = 0 beneath drum (0.21m clearance!)
  const tray = group(root, 'HarvestTray', [0, 0, 0]);
  gBox(tray, [0, 0.018, 0], [0.60, 0.036, 0.42], m.woodDark, hd, 0.006);
  for (const sx of [-0.31, 0.31]) gBox(tray, [sx, 0.102, 0], [0.024, 0.145, 0.46], m.accent, hd, 0.005);
  for (const sz of [-0.22, 0.22]) gBox(tray, [0, 0.102, sz], [0.64, 0.145, 0.024], m.accent, hd, 0.005);
  addSoilMound(tray, { pos: [0, 0.036, 0], shape: 'rect', width: 0.56, depth: 0.38, height: 0.075, mat: m.soil, hd, seed: 364 });
  mergeStaticParts(tray, { tone: 0.22, seed: 363 });

  finalizeGardenModel(root, ['CompostDrum', 'LoadingHatch', 'HarvestTray'], tone, 360);
  root.animations = [
    makeGardenClip(root, 'Tumble Compost', 3.4, [
      { node: 'CompostDrum', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
    ]),
    makeGardenClip(root, 'Slide Hatch', 2.4, [
      { node: 'LoadingHatch', prop: 'position', axis: 'x', values: [0, -0.24, -0.24, 0] },
    ]),
  ];
}

/** GT-08: Timber Garden Tool Organizer */
export function buildGardenToolRackStand(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('garden-tool-rack-stand', p, rawParams, 'english-cottage', true);
  const lowerTray = resolved.lowerTray !== false;

  // Freestanding slotted cedar organizer frame grounded on sled feet (minY = 0, D = 0.54)
  for (const sx of [-0.43, 0.43]) {
    gBox(root, [sx, 0.028, 0], [0.068, 0.056, 0.54], m.woodDark, hd, 0.006);
    gBox(root, [sx, 0.42, -0.15], [0.056, 0.80, 0.056], m.primary, hd, 0.006);
    gBox(root, [sx, 0.42, 0.15], [0.056, 0.80, 0.056], m.primary, hd, 0.006);
    gBox(root, [sx, 0.78, 0], [0.052, 0.058, 0.42], m.primary, hd, 0.005);
    gBox(root, [sx, 0.38, 0], [0.044, 0.048, 0.36], m.woodDark, hd, 0.005);
  }
  // Upper slotted tool-holder grid & rear tie rails
  gBox(root, [0, 0.78, -0.16], [0.90, 0.056, 0.068], m.primary, hd, 0.006);
  gBox(root, [0, 0.78, 0.16], [0.90, 0.056, 0.068], m.primary, hd, 0.006);
  for (const dx of [-0.20, 0, 0.20]) {
    gBox(root, [dx, 0.78, 0], [0.036, 0.048, 0.30], m.cedar, hd, 0.004);
  }
  gBox(root, [0, 0.38, -0.15], [0.84, 0.052, 0.042], m.woodDark, hd, 0.005);
  gBox(root, [0, 0.05, 0], [0.88, 0.036, 0.42], m.woodDark, hd, 0.005);
  if (lowerTray) {
    for (let i = 0; i < 4; i++) {
      gBox(root, [0, 0.076, -0.135 + i * 0.09], [0.80, 0.018, 0.058], m.cedar, hd && i % 2 === 0, 0.004);
    }
  }

  // Four upright garden tools resting squarely inside the slots on the base tray
  // 1. Border Spade (x = -0.30)
  gBox(root, [-0.30, 0.21, 0], [0.16, 0.26, 0.018], m.accent, hd, 0.005);
  gBox(root, [-0.30, 0.34, 0], [0.165, 0.022, 0.034], m.iron, hd, 0.004);
  gCyl(root, [-0.30, 0.78, 0], 0.019, 0.021, 0.90, m.cedar, hd, 10, 5);
  gBox(root, [-0.30, 1.28, 0], [0.12, 0.024, 0.028], m.woodDark, hd, 0.005);
  for (const s of [-0.05, 0.05]) gStrut(root, [-0.30, 1.20, 0], [-0.30 + s, 1.28, 0], 0.011, m.iron, hd, 6, 4);

  // 2. Digging Fork (x = -0.10)
  gBox(root, [-0.10, 0.32, 0], [0.15, 0.026, 0.026], m.accent, hd, 0.004);
  for (const tx of [-0.16, -0.12, -0.08, -0.04]) {
    gBox(root, [tx, 0.19, 0], [0.014, 0.25, 0.014], m.accent, false);
  }
  gCyl(root, [-0.10, 0.79, 0], 0.019, 0.02, 0.94, m.cedar, hd, 10, 5);
  gCyl(root, [-0.10, 1.27, 0], 0.016, 0.016, 0.11, m.woodDark, hd, 10, 5).rotation.z = Math.PI / 2;

  // 3. Bow Rake (x = +0.10)
  gBox(root, [0.10, 0.13, 0], [0.17, 0.026, 0.024], m.accent, hd, 0.004);
  const tineCount = detail ? 7 : 5;
  for (let i = 0; i < tineCount; i++) {
    gBox(root, [0.025 + (i * 0.15) / (tineCount - 1), 0.105, 0.028], [0.01, 0.012, 0.055], m.iron, false);
  }
  gStrut(root, [0.03, 0.14, 0], [0.10, 0.28, 0], 0.01, m.accent, hd, 6, 4);
  gStrut(root, [0.17, 0.14, 0], [0.10, 0.28, 0], 0.01, m.accent, hd, 6, 4);
  gCyl(root, [0.10, 0.80, 0], 0.018, 0.018, 1.04, m.cedar, hd, 10, 5);

  // 4. Draw Hoe (x = +0.30)
  gBox(root, [0.30, 0.14, 0.025], [0.14, 0.11, 0.014], m.accent, hd, 0.004);
  gStrut(root, [0.30, 0.18, 0.02], [0.30, 0.29, 0], 0.012, m.iron, hd, 8, 5);
  gCyl(root, [0.30, 0.80, 0], 0.018, 0.018, 1.04, m.cedar, hd, 10, 5);

  // Rigged hinged side HoseHook mounted on right front upright
  const hook = createHingeOnFrame(root, 'HoseHook', localFrame({ x: 0.455, y: 0.66, z: 0.15 }), {
    axis: 'y',
    range: [-75, 0],
  }).group;
  gBox(hook, [0.014, 0, 0], [0.028, 0.095, 0.034], m.iron, hd, 0.004);
  addCurvedTube(hook, {
    points: [[0.02, 0.02, 0], [0.09, 0.02, 0], [0.11, -0.04, 0], [0.08, -0.08, 0]],
    radius: 0.011,
    mat: m.accent,
    hd,
  });
  mergeStaticParts(hook, { tone: 0.18, seed: 371 });

  // Detachable foam kneeling pad leaning flush against left-front rail & grounded at y = 0
  const pad = group(root, 'KneelingPad', [-0.24, 0.17, 0.235]);
  pad.rotation.x = -0.18;
  gBox(pad, [0, 0, 0], [0.42, 0.34, 0.044], m.foliage, hd, 0.012);
  if (detail) gBox(pad, [0, 0.12, 0.024], [0.12, 0.028, 0.01], m.woodDark, hd, 0.003);
  mergeStaticParts(pad, { tone: 0.22, seed: 372 });

  finalizeGardenModel(root, ['HoseHook', 'KneelingPad'], tone, 370);
  root.animations = [
    makeGardenClip(root, 'Swing Hose Hook', 2.4, [
      { node: 'HoseHook', prop: 'rotation', axis: 'y', values: [0, -68, -68, 0] },
    ]),
  ];
}

/** GT-09 (real-prop ultra): Forged Garden Hand Tool Caddy */
export function buildGardenHandTrowelSet(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('garden-hand-trowel-set', p, rawParams, 'english-cottage', true);
  const brassFerrules = resolved.brassFerrules !== false;

  // Divided wooden potting tool caddy grounded at y = 0 (W = 0.42, H = 0.30, D = 0.23)
  gBox(root, [0, 0.014, 0], [0.42, 0.028, 0.23], m.woodDark, hd, 0.005);
  for (const sz of [-0.095, 0.095]) {
    gBox(root, [0, 0.088, sz], [0.396, 0.12, 0.02], m.primary, hd, 0.005);
  }
  for (const sx of [-0.19, 0.19]) {
    gBox(root, [sx, 0.132, 0], [0.022, 0.212, 0.208], m.primary, hd, 0.006);
  }
  for (const dx of [-0.055, 0.075]) {
    gBox(root, [dx, 0.078, 0], [0.016, 0.11, 0.175], m.cedar, false);
  }

  // Tool 1: Forged planting trowel (left compartment, leaning clear of carry handle)
  const trowel = group(root, '', [-0.125, 0.03, -0.032]);
  trowel.rotation.set(-0.18, 0, 0.12);
  gBox(trowel, [0, 0.058, 0], [0.062, 0.11, 0.014], m.iron, hd, 0.005);
  if (brassFerrules) gCyl(trowel, [0, 0.128, 0], 0.013, 0.015, 0.028, m.accent, hd, 12, 6);
  gCyl(trowel, [0, 0.188, 0], 0.017, 0.014, 0.098, m.cedar, hd, 12, 6);
  gSphere(trowel, [0, 0.238, 0], 0.034, m.woodDark, hd, 10, 5);

  // Tool 2: Three-prong forged cultivator (center-rear compartment, clear of handle bar)
  const cult = group(root, '', [0.008, 0.03, -0.036]);
  cult.rotation.set(-0.16, 0, -0.06);
  gBox(cult, [0, 0.082, 0], [0.066, 0.018, 0.018], m.iron, hd, 0.004);
  for (const px of [-0.025, 0, 0.025]) {
    gStrut(cult, [px, 0.082, 0], [px, 0.015, 0.03], 0.006, m.iron, hd, 6, 4);
  }
  if (brassFerrules) gCyl(cult, [0, 0.114, 0], 0.012, 0.014, 0.028, m.accent, hd, 12, 6);
  gCyl(cult, [0, 0.174, 0], 0.016, 0.013, 0.098, m.cedar, hd, 12, 6);

  // Tool 3: Turned oak & brass-tipped bulb dibber (center-front)
  const dibber = group(root, '', [0.025, 0.03, 0.048]);
  gCone(dibber, [0, 0.045, 0], 0.018, 0.09, m.accent, hd, 12, 6).rotation.x = Math.PI;
  gCyl(dibber, [0, 0.135, 0], 0.017, 0.018, 0.10, m.woodDark, hd, 12, 6);
  gCyl(dibber, [0, 0.185, 0], 0.014, 0.014, 0.095, m.primary, hd, 10, 5).rotation.z = Math.PI / 2;

  // Vertical twine spindle pin in right compartment
  gCyl(root, [0.132, 0.075, 0], 0.01, 0.01, 0.11, m.accent, hd, 10, 5);

  // Rigged pivoting CarryHandle pinned on brass cheek rivets at y = 0.21
  const handle = createHingeOnFrame(root, 'CarryHandle', localFrame({ x: 0, y: 0.21, z: 0 }), {
    axis: 'x',
    range: [-38, 38],
  }).group;
  for (const sx of [-0.205, 0.205]) {
    gCyl(handle, [sx, 0, 0], 0.016, 0.016, 0.018, m.accent, hd, 10, 5).rotation.z = Math.PI / 2;
    gBox(handle, [sx, 0.045, 0], [0.016, 0.10, 0.026], m.woodDark, hd, 0.004);
  }
  const bar = gCyl(handle, [0, 0.088, 0], 0.013, 0.013, 0.43, m.cedar, hd, 14, 6);
  bar.rotation.z = Math.PI / 2;
  if (detail) gCyl(handle, [0, 0.088, 0], 0.022, 0.022, 0.18, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;
  mergeStaticParts(handle, { tone: 0.18, seed: 381 });

  // Detachable jute twine spool seated on the right spindle pin
  const spool = group(root, 'TwineSpool', [0.132, 0.032, 0]);
  gCyl(spool, [0, 0.042, 0], 0.044, 0.044, 0.078, m.fabric, hd, 16, 7);
  if (detail) {
    for (const ty of [0.018, 0.042, 0.066]) {
      gTorus(spool, [0, ty, 0], 0.043, 0.008, m.woodDark, hd, 6, 16, 4, 7).rotation.x = Math.PI / 2;
    }
  }
  mergeStaticParts(spool, { tone: 0.24, seed: 382 });

  finalizeGardenModel(root, ['CarryHandle', 'TwineSpool'], tone, 380);
  root.animations = [
    makeGardenClip(root, 'Tilt Carry Handle', 2.4, [
      { node: 'CarryHandle', prop: 'rotation', axis: 'x', values: [0, 34, -34, 0] },
    ]),
  ];
}

/** GT-10 (real-prop ultra): Forged Garden Bypass Secateurs on Workbench Cradle */
export function buildBypassPruningShears(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('bypass-pruning-shears', p, rawParams, 'mediterranean-terracotta', true);
  const lockLatch = resolved.lockLatch !== false;

  // Compact oiled-cedar workbench display cradle so all axes >= 0.16m cleanly (0.37 W x 0.20 H x 0.21 D, minY = 0)
  gBox(root, [0, 0.018, 0], [0.37, 0.036, 0.21], m.woodDark, hd, 0.008);
  gBox(root, [0, 0.039, 0], [0.34, 0.014, 0.18], m.cedar, hd, 0.005);
  // Twin notched display easel pedestals holding secateurs cleanly at y = 0.095..0.195
  for (const sx of [-0.08, 0.07]) {
    gBox(root, [sx, 0.072, 0.025], [0.026, 0.068, 0.074], m.woodDark, hd, 0.005);
  }
  // Fixed lower counter-blade jaw & curved terracotta lower ergonomic handle
  const shearPivotX = 0.045;
  const shearPivotY = 0.112;
  const shearZ = 0.025;
  // Curved forged anvil hook counter-jaw (+X side)
  addCurvedTube(root, {
    points: [
      [shearPivotX - 0.01, shearPivotY, shearZ - 0.006],
      [shearPivotX + 0.045, shearPivotY + 0.02, shearZ - 0.006],
      [shearPivotX + 0.095, shearPivotY + 0.005, shearZ - 0.006],
      [shearPivotX + 0.115, shearPivotY - 0.025, shearZ - 0.006],
    ],
    radius: 0.011,
    mat: m.iron,
    hd,
  });
  // Lower curved terracotta-dipped handle (-X side)
  addCurvedTube(root, {
    points: [
      [shearPivotX, shearPivotY, shearZ - 0.006],
      [-0.02, shearPivotY - 0.016, shearZ - 0.006],
      [-0.09, shearPivotY - 0.024, shearZ - 0.006],
      [-0.155, shearPivotY - 0.018, shearZ - 0.006],
    ],
    radius: 0.014,
    mat: m.primary,
    hd,
  });
  // Brass fulcrum pivot bolt & coiled volute spring nestled cleanly between handles
  gCyl(root, [shearPivotX, shearPivotY, shearZ + 0.002], 0.016, 0.016, 0.038, m.brass, hd, 14, 6).rotation.x = Math.PI / 2;
  if (detail) {
    gCyl(root, [-0.045, shearPivotY + 0.014, shearZ], 0.01, 0.012, 0.044, m.iron, hd, 10, 5);
  }
  if (lockLatch) {
    gBox(root, [-0.005, shearPivotY + 0.008, shearZ + 0.014], [0.026, 0.014, 0.01], m.brass, hd, 0.003);
  }

  // Rigged articulated CuttingJaw pivoting smoothly around brass fulcrum bolt
  const jaw = createHingeOnFrame(root, 'CuttingJaw', localFrame({ x: shearPivotX, y: shearPivotY, z: shearZ + 0.009 }), {
    axis: 'z',
    range: [0, 24],
  }).group;
  // Curved forged carbon-steel bypass cutting blade (+X)
  const bladeShape = new T.Shape()
    .moveTo(-0.012, -0.012)
    .lineTo(0.055, -0.016)
    .quadraticCurveTo(0.102, -0.004, 0.118, 0.032)
    .quadraticCurveTo(0.068, 0.036, 0.004, 0.018)
    .closePath();
  const bladeGeo = new T.ExtrudeGeometry(bladeShape, {
    depth: 0.009,
    bevelEnabled: hd,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 1,
  });
  mesh(jaw, bladeGeo, m.accent, [0, 0, -0.004]);
  // Upper curved terracotta ergonomic handle (-X)
  addCurvedTube(jaw, {
    points: [[0, 0, 0], [-0.06, 0.036, 0], [-0.13, 0.058, 0], [-0.19, 0.052, 0]],
    radius: 0.014,
    mat: m.primary,
    hd,
  });
  if (detail) {
    gCyl(jaw, [-0.185, 0.05, 0], 0.008, 0.008, 0.032, m.brass, hd, 10, 5).rotation.x = Math.PI / 2;
  }
  mergeStaticParts(jaw, { tone: 0.18, seed: 391 });

  // Detachable stitched leather belt holster resting cleanly on rear cradle ledge
  const holster = group(root, 'BeltHolster', [-0.02, 0.068, -0.052]);
  holster.rotation.y = 0.08;
  gBox(holster, [0, 0, 0], [0.22, 0.044, 0.068], m.woodDark, hd, 0.01);
  gBox(holster, [0.06, 0.006, 0], [0.08, 0.038, 0.052], m.cedar, hd, 0.008);
  if (detail) {
    for (const rx of [-0.08, 0, 0.08]) {
      gCyl(holster, [rx, 0.024, 0.022], 0.006, 0.006, 0.008, m.brass, hd, 8, 5);
    }
  }
  mergeStaticParts(holster, { tone: 0.22, seed: 392 });

  finalizeGardenModel(root, ['CuttingJaw', 'BeltHolster'], tone, 390);
  root.animations = [
    makeGardenClip(root, 'Snip Pruners', 2.0, [
      { node: 'CuttingJaw', prop: 'rotation', axis: 'z', values: [0, 22, 4, 22, 0] },
    ]),
  ];
}
