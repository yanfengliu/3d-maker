import type * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { gardenToolsMeta } from '../expansion/meta/garden-tools';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish } from '../parts';
import { addSoilMound } from './garden-botanical';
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
  const m = gardenMaterials(p, cw, meta?.primary ?? '#7b5336', meta?.accent ?? '#b48a46', accentMetal, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** GT-16 (real-prop): Compartmentalized Seed Chest */
export function buildGardenSeedPacketChest(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('garden-seed-packet-chest', p, rawParams, 'english-cottage', true);
  const brassCorners = resolved.brassCorners !== false;

  // Dovetailed oak box resting on recessed plinth + integrated front tool-rest ledge (minY = 0, 0.44 W x 0.24 H x 0.28 D)
  gBox(root, [0, 0.012, -0.01], [0.40, 0.024, 0.22], m.woodDark, hd, 0.005);
  // Built-in front oak pen/dibber tray cleat grounded at y = 0
  gBox(root, [0, 0.012, 0.125], [0.34, 0.024, 0.056], m.woodDark, hd, 0.005);
  // Four framed oak walls + recessed solid floor + two interior lane dividers
  gBox(root, [0, 0.032, -0.01], [0.38, 0.02, 0.19], m.cedar, false);
  for (const sz of [-0.115, 0.095]) gBox(root, [0, 0.108, sz], [0.42, 0.152, 0.022], m.primary, hd, 0.005);
  for (const sx of [-0.20, 0.20]) {
    gBox(root, [sx, 0.108, -0.01], [0.022, 0.152, 0.232], m.primary, hd, 0.005);
    gBox(root, [sx + Math.sign(sx) * 0.014, 0.115, -0.01], [0.014, 0.028, 0.088], m.accent, hd, 0.004);
  }
  for (const dx of [-0.068, 0.068]) gBox(root, [dx, 0.096, -0.01], [0.014, 0.124, 0.19], m.cedar, false);

  // Brass corner protector brackets (offset proud 4mm to prevent coplanar Z-fighting)
  if (brassCorners) {
    for (const sx of [-0.205, 0.205]) {
      for (const sz of [-0.118, 0.098]) {
        for (const sy of [0.044, 0.17]) {
          gBox(root, [sx, sy, sz], [0.028, 0.028, 0.028], m.accent, hd, 0.003);
        }
      }
    }
  }
  // Front brass toggle clasp base
  gBox(root, [0, 0.158, 0.112], [0.052, 0.038, 0.014], m.accent, hd, 0.003);

  // Rows of colorful matte botanical seed packets neatly filed inside the three chest lanes
  const packetMats = [m.terracotta, m.foliage, m.fabric, m.blossom];
  const packetCount = detail ? 5 : 3;
  for (let lane = -1; lane <= 1; lane++) {
    const lx = lane * 0.132;
    for (let i = 0; i < packetCount; i++) {
      const lz = -0.075 + (i * 0.13) / Math.max(1, packetCount - 1);
      const pm = packetMats[(i + lane + 4) % packetMats.length] ?? m.fabric;
      gBox(root, [lx, 0.102, lz], [0.104, 0.112, 0.01], pm, false);
    }
  }

  // Rigged hinged overhanging oak ChestLid pivoted along rear brass hinges
  const lid = createHingeOnFrame(root, 'ChestLid', localFrame({ x: 0, y: 0.186, z: -0.122 }), {
    axis: 'x',
    range: [-88, 0],
  }).group;
  gBox(lid, [0, 0.018, 0.114], [0.436, 0.036, 0.25], m.primary, hd, 0.007);
  gBox(lid, [0, 0.042, 0.114], [0.39, 0.016, 0.205], m.cedar, hd, 0.005);
  if (detail) {
    gBox(lid, [0, 0.053, 0.114], [0.11, 0.006, 0.046], m.accent, hd, 0.002);
    gBox(lid, [0, 0.008, 0.238], [0.034, 0.024, 0.014], m.brass, hd, 0.003);
  }
  mergeStaticParts(lid, { tone: 0.2, seed: 451 });

  // Detachable planting dibber & hexagonal marker pencil resting cleanly on front oak ledge
  const tools = group(root, 'SeedTools', [0, 0.024, 0.126]);
  // Miniature turned oak dibber
  gCone(tools, [-0.115, 0.016, 0], 0.014, 0.068, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;
  gCyl(tools, [-0.045, 0.016, 0], 0.014, 0.014, 0.075, m.cedar, hd, 12, 6).rotation.z = Math.PI / 2;
  // Hexagonal garden label pencil
  gCyl(tools, [0.07, 0.012, 0.006], 0.008, 0.008, 0.14, m.terracotta, hd, 6, 6).rotation.z = Math.PI / 2;
  gCone(tools, [0.152, 0.012, 0.006], 0.008, 0.026, m.woodDark, hd, 6, 6).rotation.z = -Math.PI / 2;
  mergeStaticParts(tools, { tone: 0.2, seed: 452 });

  finalizeGardenModel(root, ['ChestLid', 'SeedTools'], tone, 450);
  root.animations = [
    makeGardenClip(root, 'Open Seed Chest', 3.0, [
      { node: 'ChestLid', prop: 'rotation', axis: 'x', values: [0, -78, -78, 0] },
    ]),
  ];
}

/** GT-17: Push Broadcast Seed Spreader */
export function buildRotaryLawnSpreader(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('rotary-lawn-spreader', p, rawParams, 'english-cottage', true);
  const baffleGuard = resolved.baffleGuard !== false;

  // Lower tubular steel frame, rear wheel axle, grounded kickstand foot, and swept twin push handle
  const axle = gCyl(root, [0, 0.17, 0.08], 0.018, 0.018, 0.56, m.iron, hd, 12, 6);
  axle.rotation.z = Math.PI / 2;
  for (const sx of [-0.275, 0.275]) {
    addSpokedWheel(root, {
      pos: [sx, 0.17, 0.08],
      radius: 0.17,
      rimWidth: 0.052,
      rimThickness: 0.032,
      spokes: 6,
      rimMat: m.primary,
      tireMat: m.iron,
      hubMat: m.accent,
      spokeMat: m.iron,
      axis: 'x',
      hd,
    });
  }
  for (const sx of [-0.18, 0.18]) {
    // Grounded rear kickstand loop (minY = 0)
    addCurvedTube(root, {
      points: [[sx, 0.34, 0.06], [sx, 0.18, -0.18], [sx, 0.016, -0.22]],
      radius: 0.014,
      mat: m.iron,
      hd,
    });
    // Swept push handle uprights rising to y = 0.95
    addCurvedTube(root, {
      points: [[sx, 0.17, 0.08], [sx, 0.36, 0.04], [sx, 0.64, -0.24], [sx, 0.94, -0.46]],
      radius: 0.016,
      mat: m.iron,
      hd,
    });
  }
  const footBar = gCyl(root, [0, 0.016, -0.22], 0.016, 0.016, 0.38, m.iron, hd, 12, 6);
  footBar.rotation.z = Math.PI / 2;
  const gripBar = gCyl(root, [0, 0.94, -0.46], 0.02, 0.02, 0.40, m.woodDark, hd, 14, 6);
  gripBar.rotation.z = Math.PI / 2;
  if (detail) {
    gCyl(root, [0.10, 0.94, -0.46], 0.024, 0.024, 0.12, m.accent, hd, 10, 5).rotation.z = Math.PI / 2;
    gStrut(root, [0.12, 0.88, -0.42], [0.06, 0.34, 0.08], 0.007, m.accent, hd, 6, 4);
  }

  // Tapered trapezoidal heritage-green seed hopper bin with recessed seed bed inside
  const hopperProf: readonly (readonly [number, number])[] = [
    [0.105, 0.33],
    [0.215, 0.56],
    [0.245, 0.68],
  ];
  addPotShell(root, {
    pos: [0, 0, 0.08],
    profile: hopperProf,
    wallThickness: 0.022,
    solidFillY: 0.54,
    mat: m.primary,
    hd,
    segsHd: 20,
    segsStd: 8,
  });
  addSoilMound(root, { pos: [0, 0.545, 0.08], radius: 0.18, height: 0.05, mat: m.fabric, hd, seed: 465 });
  // Vertical drive gearbox shaft linking axle to broadcast impeller
  gCyl(root, [0, 0.25, 0.08], 0.018, 0.022, 0.18, m.iron, hd, 12, 6);
  if (baffleGuard) {
    gBox(root, [0.155, 0.24, 0.08], [0.016, 0.095, 0.18], m.accent, hd, 0.004);
    gStrut(root, [0.15, 0.29, 0.08], [0.12, 0.35, 0.08], 0.008, m.iron, hd, 6, 4);
  }

  // Rigged spinning finned broadcast SpinnerDisc below hopper throat
  const spinner = createHingeOnFrame(root, 'SpinnerDisc', localFrame({ x: 0, y: 0.225, z: 0.08 }), {
    axis: 'y',
    range: [0, 360],
  }).group;
  gCyl(spinner, [0, 0, 0], 0.105, 0.105, 0.014, m.accent, hd, 18, 8);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const fin = gBox(spinner, [Math.cos(a) * 0.052, 0.016, Math.sin(a) * 0.052], [0.085, 0.018, 0.012], m.iron, false);
    fin.rotation.y = -a;
  }
  mergeStaticParts(spinner, { tone: 0.16, seed: 461 });

  // Rigged hinged hopper RainCover pivoted along rear hopper lip
  const cover = createHingeOnFrame(root, 'RainCover', localFrame({ x: 0, y: 0.685, z: -0.15 }), {
    axis: 'x',
    range: [-76, 0],
  }).group;
  gCyl(cover, [0, 0.018, 0.23], 0.252, 0.256, 0.028, m.woodDark, hd, 20, 8);
  gCyl(cover, [0, 0.04, 0.23], 0.17, 0.24, 0.024, m.primary, hd, 18, 8);
  if (detail) gBox(cover, [0, 0.044, 0.42], [0.10, 0.018, 0.028], m.accent, hd, 0.004);
  mergeStaticParts(cover, { tone: 0.2, seed: 462 });

  // Detachable etched brass FlowGauge calibration plate mounted on upper handle crossbar
  const gauge = group(root, 'FlowGauge', [0, 0.84, -0.39]);
  gauge.rotation.x = -0.65;
  gBox(gauge, [0, 0, 0], [0.24, 0.09, 0.018], m.accent, hd, 0.004);
  gBox(gauge, [0, 0.006, 0.012], [0.18, 0.044, 0.008], m.fabric, false);
  if (detail) gBox(gauge, [0.04, 0.006, 0.02], [0.022, 0.056, 0.012], m.iron, hd, 0.003);
  mergeStaticParts(gauge, { tone: 0.18, seed: 463 });

  finalizeGardenModel(root, ['SpinnerDisc', 'RainCover', 'FlowGauge'], tone, 460);
  root.animations = [
    makeGardenClip(root, 'Broadcast Seed', 2.4, [
      { node: 'SpinnerDisc', prop: 'rotation', axis: 'y', values: [0, 180, 360] },
    ]),
    makeGardenClip(root, 'Open Hopper Lid', 2.8, [
      { node: 'RainCover', prop: 'rotation', axis: 'x', values: [0, -68, -68, 0] },
    ]),
  ];
}

/** GT-18: Rocker Soil Sifter Frame */
export function buildWoodenSoilSifterBench(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('wooden-soil-sifter-bench', p, rawParams, 'english-cottage', true);
  const fineMesh = resolved.fineMesh !== false;

  // Mortised cedar trestle frame grounded at y = 0 (0.96 W x 0.88 H x 0.64 D)
  for (const sx of [-0.42, 0.42]) {
    for (const sz of [-0.27, 0.27]) {
      gStrut(root, [sx * 1.06, 0.016, sz * 1.06], [sx, 0.74, sz * 0.92], 0.032, m.primary, hd, 10, 5);
      gBox(root, [sx * 1.06, 0.014, sz * 1.06], [0.072, 0.028, 0.072], m.woodDark, hd, 0.005);
    }
    gBox(root, [sx, 0.20, 0], [0.046, 0.058, 0.56], m.woodDark, hd, 0.005);
    gBox(root, [sx, 0.72, 0], [0.052, 0.068, 0.54], m.primary, hd, 0.006);
  }
  // Lower deck stretchers & slats supporting the galvanized compost catch tub
  for (const sz of [-0.24, 0.24]) {
    gBox(root, [0, 0.20, sz], [0.88, 0.056, 0.046], m.woodDark, hd, 0.005);
    // Twin oiled wooden top glide rails & end bump stops
    gBox(root, [0, 0.74, sz], [0.94, 0.046, 0.054], m.cedar, hd, 0.006);
    for (const ex of [-0.455, 0.455]) {
      gBox(root, [ex, 0.78, sz], [0.032, 0.05, 0.056], m.woodDark, hd, 0.004);
    }
  }
  for (let i = 0; i < 4; i++) {
    gBox(root, [0, 0.228, -0.15 + i * 0.10], [0.84, 0.022, 0.076], m.cedar, hd && i % 2 === 0, 0.004);
  }

  // Galvanized compost catch tub seated on the lower stretcher deck + sifted loam mound
  const tubX = -0.06;
  gBox(root, [tubX, 0.254, 0], [0.56, 0.024, 0.42], m.accent, hd, 0.004);
  for (const sx of [tubX - 0.27, tubX + 0.27]) gBox(root, [sx, 0.37, 0], [0.02, 0.24, 0.42], m.accent, false);
  for (const sz of [-0.20, 0.20]) gBox(root, [tubX, 0.37, sz], [0.56, 0.24, 0.02], m.accent, false);
  addSoilMound(root, { pos: [tubX, 0.268, 0], shape: 'rect', width: 0.48, depth: 0.34, height: 0.11, mat: m.soil, hd, seed: 474 });

  // Rigged sliding wire-mesh SifterTray riding squarely atop the twin glide rails (-0.14..+0.14 on X)
  const sifter = group(root, 'SifterTray', [0, 0.765, 0]);
  for (const sz of [-0.24, 0.24]) gBox(sifter, [0, 0.055, sz], [0.52, 0.11, 0.032], m.primary, hd, 0.006);
  for (const sx of [-0.25, 0.25]) {
    gBox(sifter, [sx, 0.055, 0], [0.032, 0.11, 0.51], m.primary, hd, 0.006);
    gCyl(sifter, [sx + Math.sign(sx) * 0.036, 0.075, 0], 0.014, 0.014, 0.22, m.woodDark, hd, 10, 5).rotation.x = Math.PI / 2;
  }
  // Woven wire-mesh screen bottom
  const wireCount = detail ? 7 : 5;
  for (let i = 0; i < wireCount; i++) {
    const off = -0.20 + (i * 0.40) / (wireCount - 1);
    box(sifter, [off, 0.02, 0], [0.008, 0.008, 0.46], m.accent);
    if (fineMesh) box(sifter, [0, 0.028, off], [0.48, 0.008, 0.008], m.iron);
  }
  if (detail) addSoilMound(sifter, { pos: [0, 0.034, 0], radius: 0.13, height: 0.044, mat: m.soil, hd, seed: 475 });
  mergeStaticParts(sifter, { tone: 0.22, seed: 471 });

  // Detachable galvanized hand soil scoop resting cleanly on right lower deck beside catch tub
  const scoop = group(root, 'SoilScoop', [0.32, 0.24, 0.02]);
  scoop.rotation.y = -0.35;
  gBox(scoop, [0, 0.024, 0.02], [0.09, 0.042, 0.14], m.accent, hd, 0.008);
  gCyl(scoop, [0, 0.028, -0.09], 0.014, 0.016, 0.10, m.cedar, hd, 10, 5).rotation.x = Math.PI / 2;
  mergeStaticParts(scoop, { tone: 0.2, seed: 472 });

  finalizeGardenModel(root, ['SifterTray', 'SoilScoop'], tone, 470);
  root.animations = [
    makeGardenClip(root, 'Riddle Soil', 2.4, [
      { node: 'SifterTray', prop: 'position', axis: 'x', values: [0, 0.13, -0.13, 0.13, 0] },
    ]),
  ];
}

/** GT-19: Folding Garden Kneeler Bench */
export function buildFoldingGardenKneelerStool(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('folding-garden-kneeler-stool', p, rawParams, 'botanical-conservatory', false);
  const foamRibs = resolved.foamRibs !== false;

  // Fixed grounded wide anti-tip tubular feet & low seat chassis (0.68 W x 0.56 H x 0.57 D, minY = 0)
  for (const sx of [-0.27, 0.27]) {
    addCurvedTube(root, {
      points: [
        [sx, 0.016, -0.275],
        [sx, 0.016, 0.275],
      ],
      radius: 0.016,
      mat: m.iron,
      hd,
    });
    for (const sz of [-0.275, 0.275]) gSphere(root, [sx, 0.018, sz], 0.036, m.woodDark, hd, 8, 5);
    for (const sz of [-0.15, 0.15]) {
      gStrut(root, [sx, 0.016, sz * 1.55], [sx, 0.28, sz], 0.016, m.primary, hd, 10, 5);
    }
    gBox(root, [sx, 0.285, 0], [0.036, 0.042, 0.34], m.iron, hd, 0.006);
  }
  for (const sz of [-0.15, 0.15]) {
    gBox(root, [0, 0.275, sz], [0.54, 0.032, 0.032], m.primary, hd, 0.005);
  }
  // Thick cushioned EVA kneeler/seat foam pad (top & underside closed)
  gBox(root, [0, 0.305, 0], [0.50, 0.054, 0.32], m.primary, hd, 0.014);
  if (foamRibs && detail) {
    for (let i = -3; i <= 3; i++) {
      gBox(root, [i * 0.064, 0.336, 0], [0.036, 0.012, 0.28], m.foliageDark, hd && i % 2 === 0, 0.004);
    }
  }

  // Twin rigged arched tubular assist-handle legs folding cleanly inward over the seat pad
  const buildSideArch = (name: string, sx: number, range: [number, number], seed: number) => {
    const leg = createHingeOnFrame(root, name, localFrame({ x: sx, y: 0.30, z: 0 }), {
      axis: 'z',
      range,
    }).group;
    const sign = Math.sign(sx);
    gCyl(leg, [0, 0, 0], 0.022, 0.022, 0.34, m.brass, hd, 12, 6).rotation.x = Math.PI / 2;
    addCurvedTube(leg, {
      points: [
        [sign * 0.018, 0, -0.15],
        [sign * 0.032, 0.18, -0.15],
        [sign * 0.032, 0.255, -0.09],
        [sign * 0.032, 0.26, 0.09],
        [sign * 0.032, 0.18, 0.15],
        [sign * 0.018, 0, 0.15],
      ],
      radius: 0.016,
      mat: m.primary,
      hd,
    });
    if (detail) {
      gCyl(leg, [sign * 0.032, 0.26, 0], 0.02, 0.02, 0.14, m.woodDark, hd, 12, 6).rotation.x = Math.PI / 2;
    }
    mergeStaticParts(leg, { tone: 0.18, seed });
  };
  buildSideArch('LeftLeg', -0.27, [-56, 0], 481);
  buildSideArch('RightLeg', 0.27, [0, 56], 482);

  // Detachable waxed-canvas side tool pockets suspended cleanly below right bench rail (clear of folding leg!)
  const pockets = group(root, 'ToolPockets', [0.305, 0.16, 0]);
  gBox(pockets, [0, 0.02, 0], [0.044, 0.22, 0.30], m.accent, hd, 0.01);
  for (const pz of [-0.08, 0.08]) {
    gBox(pockets, [0.024, -0.015, pz], [0.026, 0.125, 0.115], m.fabric, hd, 0.006);
    if (detail) gSphere(pockets, [0.038, 0.028, pz], 0.012, m.brass, hd, 8, 5);
  }
  mergeStaticParts(pockets, { tone: 0.22, seed: 483 });

  finalizeGardenModel(root, ['LeftLeg', 'RightLeg', 'ToolPockets'], tone, 480);
  root.animations = [
    makeGardenClip(root, 'Fold Kneeler', 3.0, [
      { node: 'LeftLeg', prop: 'rotation', axis: 'z', values: [0, -52, -52, 0] },
      { node: 'RightLeg', prop: 'rotation', axis: 'z', values: [0, 52, 52, 0] },
    ]),
  ];
}

/** GT-20: Wooden Orchard Tripod Ladder */
export function buildOrchardTripodLadder(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveTool('orchard-tripod-ladder', p, rawParams, 'mediterranean-terracotta', false);
  const stepGrooves = resolved.stepGrooves !== false;

  // Twin splayed oiled-ash front stiles rising from wide grounded feet (y = 0) to forged iron tripod head (y = 2.15)
  for (const s of [-1, 1]) {
    gStrut(root, [s * 0.46, 0.014, 0.42], [s * 0.13, 2.14, 0.04], 0.03, m.primary, hd, 10, 5);
    gBox(root, [s * 0.46, 0.014, 0.42], [0.082, 0.028, 0.095], m.iron, hd, 0.005);
  }
  // Six flat tapered horizontal ash rungs + optional anti-slip cleats and steel under-rung tie rods
  for (let i = 0; i < 6; i++) {
    const t = (i + 1) / 7;
    const ry = 0.02 + t * 2.10;
    const rz = 0.42 + t * (0.04 - 0.42);
    const halfW = 0.46 + t * (0.13 - 0.46);
    gBox(root, [0, ry, rz], [halfW * 2 + 0.03, 0.032, 0.105], m.cedar, hd, 0.005);
    if (stepGrooves && detail) {
      gBox(root, [0, ry + 0.02, rz], [halfW * 1.85, 0.008, 0.024], m.woodDark, false);
      const rod = gCyl(root, [0, ry - 0.024, rz], 0.006, 0.006, halfW * 2 + 0.06, m.iron, hd, 8, 4);
      rod.rotation.z = Math.PI / 2;
    }
  }
  // Top standing platform cap & wrought-iron tripod head hinge collar
  gBox(root, [0, 2.14, 0.03], [0.34, 0.044, 0.14], m.accent, hd, 0.008);
  gBox(root, [0, 2.11, -0.04], [0.14, 0.075, 0.09], m.iron, hd, 0.006);
  const pin = gCyl(root, [0, 2.10, -0.04], 0.016, 0.016, 0.18, m.brass, hd, 12, 6);
  pin.rotation.z = Math.PI / 2;

  // Rigged pivoting rear ash tripod support pole grounded at z = -0.92, y = 0
  const pole = createHingeOnFrame(root, 'RearPole', localFrame({ x: 0, y: 2.10, z: -0.04 }), {
    axis: 'x',
    range: [-14, 12],
  }).group;
  gStrut(pole, [0, 0, 0], [0, -2.085, -0.88], 0.028, m.primary, hd, 12, 6);
  gBox(pole, [0, -2.085, -0.88], [0.088, 0.03, 0.095], m.iron, hd, 0.005);
  gCyl(pole, [0, -0.02, -0.01], 0.034, 0.034, 0.08, m.iron, hd, 12, 6);
  mergeStaticParts(pole, { tone: 0.2, seed: 491 });

  // Detachable orchard harvest pail hanging cleanly outboard of the right stile on 4th rung
  const rungT = 4 / 7;
  const hookY = 0.02 + rungT * 2.10;
  const hookZ = 0.42 + rungT * (0.04 - 0.42);
  const stileX = 0.46 + rungT * (0.13 - 0.46);
  const bucket = group(root, 'FruitBucket', [stileX, hookY, hookZ]);
  addCurvedTube(bucket, {
    points: [[-0.01, 0.02, 0], [0.06, 0.035, 0], [0.135, -0.015, 0], [0.135, -0.10, 0]],
    radius: 0.009,
    mat: m.iron,
    hd,
  });
  addCurvedTube(bucket, {
    points: [[0.135, -0.22, -0.10], [0.135, -0.11, -0.05], [0.135, -0.10, 0], [0.135, -0.11, 0.05], [0.135, -0.22, 0.10]],
    radius: 0.007,
    mat: m.iron,
    hd,
  });
  const pailProf: readonly (readonly [number, number])[] = [[0.085, -0.44], [0.112, -0.22], [0.118, -0.205]];
  addPotShell(bucket, { pos: [0.135, 0, 0], profile: pailProf, wallThickness: 0.012, solidFillY: -0.27, mat: m.accent, hd });
  if (detail) {
    const apples: [number, number, number, T.Material][] = [
      [0.10, -0.235, -0.025, m.blossom],
      [0.165, -0.232, 0.025, m.foliage],
      [0.135, -0.222, -0.04, m.blossom],
      [0.145, -0.212, 0.02, m.terracotta],
    ];
    for (const [ax, ay, az, amat] of apples) gSphere(bucket, [ax, ay, az], 0.058, amat, hd, 10, 5);
  }
  mergeStaticParts(bucket, { tone: 0.24, seed: 492 });

  finalizeGardenModel(root, ['RearPole', 'FruitBucket'], tone, 490);
  root.animations = [
    makeGardenClip(root, 'Adjust Tripod Leg', 2.8, [
      { node: 'RearPole', prop: 'rotation', axis: 'x', values: [0, -12, 10, 0] },
    ]),
  ];
}
