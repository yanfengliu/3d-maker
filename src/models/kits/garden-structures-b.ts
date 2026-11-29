import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, mesh, type Finish, type Point } from '../parts';
import { gardenStructuresMeta } from '../expansion/meta/garden-structures';
import { addFoliageCluster, addLeafFrond, addSoilMound } from './garden-botanical';
import {
  addCurvedTube,
  addPotShell,
  addSlattedPanel,
  addStonePlinth,
  addTrellisLattice,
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

function resolveStruct(
  id: string,
  p: Finish,
  rawParams: ModelParamValues | undefined,
  defaultCw: string,
  accentMetallic = false,
) {
  const meta = gardenStructuresMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = gardenMaterials(p, cw, meta?.primary ?? '#dedad0', meta?.accent ?? '#a66a46', accentMetallic, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** GS-06: Picket Fence & Arched Gate */
export function buildWhitePicketGardenGate(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('white-picket-garden-gate', p, rawParams, 'english-cottage', true);
  const archHeader = resolved.archHeader !== false;

  // Continuous low garden stone curb sill giving clean depth (> 0.50 m) and grounding
  addStonePlinth(root, { width: 2.78, depth: 0.66, height: 0.09, stoneMat: m.stone, capMat: m.stoneLight, hd, steps: 1 });

  // Four cottage fence/gate posts (outer short, inner taller for gate arbor)
  const postSpecs: [number, number][] = [[-1.26, 1.18], [-0.52, 1.66], [0.52, 1.66], [1.26, 1.18]];
  for (const [px, ph] of postSpecs) {
    gBox(root, [px, 0.09 + ph * 0.5, 0], [0.115, ph, 0.115], m.primary, hd, 0.012);
    gBox(root, [px, 0.13, 0], [0.155, 0.08, 0.155], m.primary, hd, 0.008);
    gBox(root, [px, 0.09 + ph + 0.02, 0], [0.145, 0.04, 0.145], m.primary, hd, 0.008);
  }

  // Flanking picket fence panels (left & right bays)
  for (const [x0, x1] of [[-1.20, -0.58], [0.58, 1.20]] as const) {
    const mid = (x0 + x1) * 0.5;
    const span = x1 - x0 + 0.04;
    for (const ry of [0.34, 0.90]) gBox(root, [mid, ry, -0.025], [span, 0.06, 0.036], m.primary, hd, 0.006);
    const pickets = detail ? 5 : 4;
    for (let i = 0; i < pickets; i++) {
      const px = x0 + ((i + 0.5) * (x1 - x0)) / pickets;
      gBox(root, [px, 0.65, 0.012], [0.072, 0.92, 0.022], m.primary, hd, 0.005);
      const tip = gCone(root, [px, 1.155, 0.012], 0.044, 0.09, m.primary, hd, 4, 4);
      tip.rotation.y = Math.PI / 4;
    }
  }

  // Optional curved laminated gate arbor header
  if (archHeader) {
    const pts = (z: number): Point[] =>
      Array.from({ length: 11 }, (_, i) => {
        const a = Math.PI - (i / 10) * Math.PI;
        return [Math.cos(a) * 0.52, 1.72 + Math.sin(a) * 0.50, z] as Point;
      });
    addCurvedTube(root, { points: pts(-0.08), radius: 0.038, mat: m.primary, hd });
    addCurvedTube(root, { points: pts(0.08), radius: 0.038, mat: m.primary, hd });
    for (let i = 1; i < 10; i++) {
      if (!detail && i % 2 === 0) continue;
      const a = Math.PI - (i / 10) * Math.PI;
      const bar = gBox(root, [Math.cos(a) * 0.54, 1.72 + Math.sin(a) * 0.52, 0], [0.034, 0.034, 0.26], m.primary, hd, 0.004);
      bar.rotation.z = a - Math.PI / 2;
    }
  }

  // Rigged swinging latched GardenGate hinged at right inner gate post (+Z swing)
  const gate = createHingeOnFrame(root, 'GardenGate', localFrame({ x: 0.46, y: 0.66, z: 0.068 }), {
    axis: 'y',
    range: [0, 92],
  }).group;
  for (const ry of [-0.30, 0.26]) gBox(gate, [-0.46, ry, -0.018], [0.89, 0.065, 0.034], m.primary, hd, 0.006);
  gStrut(gate, [-0.05, -0.30, -0.026], [-0.87, 0.26, -0.026], 0.024, m.primary, hd, 8, 4);
  for (let i = 0; i < 7; i++) {
    const px = -0.08 - i * 0.125;
    const hump = Math.sin((i / 6) * Math.PI) * 0.11;
    const h = 0.88 + hump;
    gBox(gate, [px, -0.01 + hump * 0.5, 0.012], [0.072, h, 0.022], m.primary, hd, 0.005);
    const tip = gCone(gate, [px, -0.01 + hump + 0.48, 0.012], 0.044, 0.085, m.primary, hd, 4, 4);
    tip.rotation.y = Math.PI / 4;
  }
  // Wrought-iron strap hinges & thumb latch
  for (const hy of [-0.30, 0.26]) gBox(gate, [-0.11, hy, 0.028], [0.22, 0.032, 0.012], m.iron, hd, 0.003);
  gBox(gate, [-0.84, 0.26, 0.032], [0.08, 0.09, 0.02], m.iron, hd, 0.003);
  mergeStaticParts(gate, { tone: 0.18, seed: 602 });

  // Detachable hammered CopperPostCaps atop all 4 posts
  const caps = group(root, 'CopperPostCaps', [0, 0, 0]);
  for (const [px, ph] of postSpecs) {
    const capY = 0.09 + ph + 0.045;
    gBox(caps, [px, capY, 0], [0.155, 0.024, 0.155], m.accent, hd, 0.005);
    const pyr = gCone(caps, [px, capY + 0.052, 0], 0.108, 0.084, m.accent, hd, 4, 4);
    pyr.rotation.y = Math.PI / 4;
    if (detail) gSphere(caps, [px, capY + 0.105, 0], 0.038, m.accent, hd, 10, 5);
  }
  mergeStaticParts(caps, { tone: 0.2, seed: 603 });

  finalizeGardenModel(root, ['GardenGate', 'CopperPostCaps'], tone, 600);
  root.animations = [
    makeGardenClip(root, 'Swing Garden Gate', 3.0, [
      { node: 'GardenGate', prop: 'rotation', axis: 'y', values: [0, 78, 78, 0] },
    ]),
  ];
}

/** GS-07: Stucco Garden Moon Gate */
export function buildCircularMoonGateWall(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('circular-moon-gate-wall', p, rawParams, 'zen-stone', false);
  const tileCoping = resolved.tileCoping !== false;

  // Dressed granite foundation base plinth & portal threshold paving
  addStonePlinth(root, { width: 3.24, depth: 0.78, height: 0.22, stoneMat: m.stone, capMat: m.stoneLight, hd, steps: 2 });

  // Solid lime-stucco garden wall pierced by a circular moon-gate portal (R = 0.84)
  const wallShape = new T.Shape();
  wallShape.moveTo(-1.54, 0.22).lineTo(1.54, 0.22).lineTo(1.54, 2.38).lineTo(-1.54, 2.38).closePath();
  const hole = new T.Path();
  const segs = hd ? 36 : 14;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const hx = Math.cos(a) * 0.84;
    const hy = 1.18 + Math.sin(a) * 0.84;
    if (i === 0) hole.moveTo(hx, hy);
    else hole.lineTo(hx, hy);
  }
  wallShape.holes.push(hole);
  const wallDepth = 0.36;
  const wallGeo = new T.ExtrudeGeometry(wallShape, {
    depth: wallDepth,
    bevelEnabled: hd,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: segs,
  });
  wallGeo.translate(0, 0, -wallDepth * 0.5);
  mesh(root, wallGeo, m.primary, [0, 0, 0]);

  // Sculpted stone circular portal trim rings on front & back + end pilasters (height 2.22 tucks above wall top 2.39)
  for (const sz of [-0.19, 0.19]) {
    gTorus(root, [0, 1.18, sz], 0.86, 0.052, m.stoneLight, hd, 10, 28, 5, 12);
  }
  for (const sx of [-1.52, 1.52]) {
    gBox(root, [sx, 1.28, 0], [0.16, 2.28, 0.48], m.stone, hd, 0.014);
  }

  // Optional pitched slate roof tile coping along the wall crest
  if (tileCoping) {
    gBox(root, [0, 2.42, 0], [3.34, 0.08, 0.58], m.woodDark, hd, 0.01);
    const roofShape = new T.Shape().moveTo(-0.34, 0).lineTo(0.34, 0).lineTo(0, 0.22).closePath();
    const rGeo = new T.ExtrudeGeometry(roofShape, { depth: 3.38, bevelEnabled: hd, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 });
    rGeo.rotateY(-Math.PI / 2).translate(1.69, 0, 0);
    mesh(root, rGeo, m.accent, [0, 2.45, 0]);
    gBox(root, [0, 2.68, 0], [3.42, 0.065, 0.11], m.iron, hd, 0.01);
    if (detail) {
      for (let i = -7; i <= 7; i++) {
        for (const sz of [-0.28, 0.28]) {
          gCyl(root, [i * 0.22, 2.49, sz], 0.026, 0.026, 0.08, m.accent, hd, 8, 5).rotation.x = Math.PI / 2;
        }
      }
    }
  } else {
    gBox(root, [0, 2.42, 0], [3.26, 0.08, 0.46], m.accent, hd, 0.01);
  }

  // Left-front stone planter pocket seated solidly down onto lower granite plinth (zero cantilever) + Rigged BambooAccent
  gBox(root, [-1.22, 0.23, 0.28], [0.38, 0.22, 0.20], m.stoneLight, hd, 0.01);
  addSoilMound(root, { pos: [-1.22, 0.33, 0.28], shape: 'rect', width: 0.32, depth: 0.15, height: 0.04, mat: m.soil, hd, seed: 701 });
  const bamboo = createHingeOnFrame(root, 'BambooAccent', localFrame({ x: -1.22, y: 0.35, z: 0.28 }), {
    axis: 'z',
    range: [-7, 7],
  }).group;
  const culms: [number, number, number][] = [[-0.08, 0, 1.52], [0.02, 0.03, 1.76], [0.09, -0.02, 1.32]];
  for (const [cx, cz, ch] of culms) {
    gCyl(bamboo, [cx, ch * 0.5, cz], 0.020, 0.026, ch, m.foliageDark, hd, 10, 5);
    if (detail) {
      for (let ny = 0.28; ny < ch - 0.15; ny += 0.32) {
        gCyl(bamboo, [cx, ny, cz], 0.027, 0.027, 0.016, m.cedar, hd, 10, 5);
      }
    }
    for (let k = 0; k < (detail ? 4 : 2); k++) {
      addLeafFrond(bamboo, { pos: [cx, ch - 0.12 - k * 0.20, cz], length: 0.28, width: 0.058, arch: 0.08, yaw: k * 1.6 + cx * 5, pitch: 0.25, mat: m.foliage, hd });
    }
  }
  mergeStaticParts(bamboo, { tone: 0.28, seed: 702 });

  // Detachable WallLantern mounted on the right front stucco pier
  const lantern = group(root, 'WallLantern', [1.22, 1.56, 0.19]);
  gBox(lantern, [0, 0, 0.012], [0.09, 0.22, 0.026], m.iron, hd, 0.005);
  gBox(lantern, [0, 0.06, 0.11], [0.032, 0.032, 0.20], m.iron, hd, 0.004);
  gStrut(lantern, [0, -0.07, 0.02], [0, 0.06, 0.16], 0.012, m.iron, hd, 8, 4);
  gCone(lantern, [0, -0.02, 0.19], 0.14, 0.09, m.accent, hd, 4, 4).rotation.y = Math.PI / 4;
  gBox(lantern, [0, -0.14, 0.19], [0.13, 0.17, 0.13], m.glow, hd, 0.006);
  gBox(lantern, [0, -0.24, 0.19], [0.15, 0.032, 0.15], m.iron, hd, 0.005);
  mergeStaticParts(lantern, { tone: 0.18, seed: 703 });

  finalizeGardenModel(root, ['BambooAccent', 'WallLantern'], tone, 700);
  root.animations = [
    makeGardenClip(root, 'Bamboo Wind Sway', 3.6, [
      { node: 'BambooAccent', prop: 'rotation', axis: 'z', values: [0, 6, -5, 0] },
    ]),
  ];
}

/** GS-08: Curved Cedar Garden Footbridge */
export function buildArchedGardenFootbridge(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('arched-garden-footbridge', p, rawParams, 'zen-stone', true);
  const lowerBalusters = resolved.lowerBalusters !== false;

  const archY = (x: number): number => 0.24 + 0.36 * Math.cos((x / 1.56) * (Math.PI * 0.5));
  const archSlope = (x: number): number => -(0.36 * (Math.PI * 0.5) / 1.56) * Math.sin((x / 1.56) * (Math.PI * 0.5));

  // Grounded dressed-stone abutments at both bridge ends
  for (const sx of [-1.42, 1.42]) {
    addStonePlinth(root, { pos: [sx, 0, 0], width: 0.46, depth: 1.38, height: 0.28, stoneMat: m.stone, capMat: m.stoneLight, hd, steps: 1 });
  }

  // Twin curved laminated cedar deck stringers + central spine beam
  const stringerPts = (z: number): Point[] =>
    Array.from({ length: 13 }, (_, i) => {
      const x = -1.46 + (i / 12) * 2.92;
      return [x, archY(x) - 0.055, z] as Point;
    });
  for (const sz of [-0.56, 0, 0.56]) {
    addCurvedTube(root, { points: stringerPts(sz), radius: sz === 0 ? 0.058 : 0.068, mat: m.woodDark, hd, tubularSegsHd: 22, radialSegsHd: 8 });
  }

  // Arched deck planks following the bridge camber
  const plankCount = detail ? 17 : 13;
  for (let i = 0; i < plankCount; i++) {
    const x = -1.42 + (i / (plankCount - 1)) * 2.84;
    const plank = box(root, [x, archY(x) + 0.022, 0], [0.155, 0.044, 1.28], i % 2 === 0 ? m.primary : m.cedar);
    plank.rotation.z = Math.atan(archSlope(x));
  }

  // Eight mortised handrail posts + curved upper & lower handrails + optional balusters
  const postXs = [-1.24, -0.44, 0.44, 1.24];
  for (const sz of [-0.58, 0.58]) {
    for (const px of postXs) {
      const baseY = archY(px);
      gBox(root, [px, baseY + 0.36, sz], [0.095, 0.78, 0.095], m.primary, hd, 0.01);
      box(root, [px, baseY + 0.76, sz], [0.12, 0.036, 0.12], m.woodDark);
    }
    const railPts = (dy: number): Point[] =>
      Array.from({ length: 11 }, (_, i) => {
        const x = -1.26 + (i / 10) * 2.52;
        return [x, archY(x) + dy, sz] as Point;
      });
    addCurvedTube(root, { points: railPts(0.68), radius: 0.036, mat: m.primary, hd, tubularSegsHd: 20, radialSegsHd: 8 });
    addCurvedTube(root, { points: railPts(0.24), radius: 0.026, mat: m.woodDark, hd, tubularSegsHd: 20, radialSegsHd: 7 });
    if (lowerBalusters) {
      const bXs = [-0.96, -0.72, -0.16, 0.16, 0.72, 0.96];
      for (const bx of bXs) {
        box(root, [bx, archY(bx) + 0.46, sz], [0.032, 0.44, 0.032], m.cedar);
      }
    }
  }

  // Center lantern brackets + Rigged swaying FrontLantern & RearLantern
  const addHangingLantern = (name: string, zSign: 1 | -1, seed: number) => {
    const px = 0.44;
    const baseY = archY(px) + 0.64;
    gBox(root, [px, baseY, zSign * 0.69], [0.036, 0.036, 0.22], m.iron, hd, 0.004);
    const piv = createHingeOnFrame(root, name, localFrame({ x: px, y: baseY - 0.01, z: zSign * 0.77 }), {
      axis: 'x',
      range: [-14, 14],
    }).group;
    gCyl(piv, [0, -0.06, 0], 0.008, 0.008, 0.12, m.iron, hd, 8, 4);
    gCone(piv, [0, -0.14, 0], 0.11, 0.075, m.accent, hd, 6, 6);
    gCyl(piv, [0, -0.24, 0], 0.068, 0.062, 0.14, m.glow, hd, 6, 6);
    gCyl(piv, [0, -0.32, 0], 0.078, 0.048, 0.036, m.iron, hd, 6, 6);
    mergeStaticParts(piv, { tone: 0.18, seed });
  };
  addHangingLantern('FrontLantern', 1, 802);
  addHangingLantern('RearLantern', -1, 803);

  // Detachable turned bronze PostFinials atop all 8 posts
  const finials = group(root, 'PostFinials', [0, 0, 0]);
  for (const sz of [-0.58, 0.58]) {
    for (const px of postXs) {
      const topY = archY(px) + 0.78;
      gCyl(finials, [px, topY + 0.025, sz], 0.042, 0.052, 0.048, m.accent, hd, 12, 6);
      gSphere(finials, [px, topY + 0.082, sz], [0.088, 0.105, 0.088], m.accent, hd, 12, 6);
      if (detail) gCone(finials, [px, topY + 0.145, sz], 0.024, 0.045, m.accent, hd, 8, 5);
    }
  }
  mergeStaticParts(finials, { tone: 0.2, seed: 804 });

  finalizeGardenModel(root, ['FrontLantern', 'RearLantern', 'PostFinials'], tone, 800);
  root.animations = [
    makeGardenClip(root, 'Lantern Breeze', 3.2, [
      { node: 'FrontLantern', prop: 'rotation', axis: 'x', values: [0, 12, -12, 0] },
      { node: 'RearLantern', prop: 'rotation', axis: 'x', values: [0, -10, 10, 0] },
    ]),
  ];
}

/** GS-09: Scrolled Wrought-Iron Garden Gate */
export function buildWroughtIronGardenGate(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('wrought-iron-garden-gate', p, rawParams, 'botanical-conservatory', false);
  const scrollCrest = resolved.scrollCrest !== false;

  // Continuous dressed-stone threshold curb + twin carved limestone entry piers
  addStonePlinth(root, { width: 2.74, depth: 0.68, height: 0.09, stoneMat: m.stone, capMat: m.stoneLight, hd, steps: 1 });
  for (const sx of [-1.10, 1.10]) {
    addStonePlinth(root, { pos: [sx, 0.085, 0], width: 0.50, depth: 0.56, height: 0.22, stoneMat: m.stone, capMat: m.accent, hd, steps: 2 });
    gBox(root, [sx, 0.96, 0], [0.40, 1.32, 0.44], m.accent, hd, 0.012);
    if (detail) {
      for (const sz of [-0.225, 0.225]) box(root, [sx, 0.96, sz], [0.24, 0.96, 0.018], m.stone);
    }
    gBox(root, [sx, 1.66, 0], [0.48, 0.09, 0.52], m.stoneLight, hd, 0.012);
    gBox(root, [sx, 1.74, 0], [0.54, 0.075, 0.58], m.accent, hd, 0.012);
  }

  // Twin outward-swinging scrolled wrought-iron gate leaves
  const buildLeaf = (name: string, side: 1 | -1, seed: number) => {
    const hingeX = -side * 0.89;
    const range: [number, number] = side === 1 ? [-90, 0] : [0, 90];
    const leaf = createHingeOnFrame(root, name, localFrame({ x: hingeX, y: 0.92, z: 0.06 }), {
      axis: 'y',
      range,
    }).group;
    const leafW = 0.86;
    // Outer & inner stiles + bottom/mid/top horizontal rails
    box(leaf, [side * 0.025, 0, 0], [0.042, 1.48, 0.042], m.primary);
    box(leaf, [side * (leafW - 0.02), 0.10, 0], [0.038, 1.68, 0.038], m.primary);
    for (const ry of [-0.66, -0.14, 0.58]) box(leaf, [side * leafW * 0.5, ry, 0], [leafW, 0.038, 0.036], m.primary);
    // Vertical forged pickets with spear tips rising cleanly above the lower kick plate
    for (let i = 1; i <= 5; i++) {
      const t = i / 6;
      const px = side * t * leafW;
      const topH = 0.72 + t * 0.24;
      gCyl(leaf, [px, (topH - 0.14) * 0.5, 0], 0.012, 0.012, topH + 0.16, m.primary, hd, 8, 5);
      gCone(leaf, [px, topH + 0.05, 0], 0.024, 0.11, m.brass, hd, 6, 4);
    }
    // Lower solid forged kick plate (thickness 0.028 > picket dia -> zero coplanar face with m.primary) & central lock box
    box(leaf, [side * leafW * 0.5, -0.40, 0], [leafW - 0.07, 0.46, 0.028], m.iron);
    gBox(leaf, [side * (leafW - 0.075), 0.02, 0], [0.11, 0.16, 0.052], m.iron, hd, 0.006);
    gSphere(leaf, [side * (leafW - 0.075), 0.02, 0.042], 0.042, m.brass, hd, 10, 5);
    if (scrollCrest) {
      const archPts: Point[] = Array.from({ length: 7 }, (_, i) => {
        const t = i / 6;
        return [side * (0.04 + t * (leafW - 0.06)), 0.62 + Math.sin(t * Math.PI * 0.5) * 0.36, 0] as Point;
      });
      addCurvedTube(leaf, { points: archPts, radius: 0.022, mat: m.primary, hd, tubularSegsHd: 16, radialSegsHd: 7 });
      if (detail) {
        gTorus(leaf, [side * leafW * 0.34, 0.22, 0], 0.11, 0.014, m.primary, hd, 6, 12, 4, 7);
        gTorus(leaf, [side * leafW * 0.68, 0.34, 0], 0.11, 0.014, m.primary, hd, 6, 12, 4, 7);
      }
    }
    mergeStaticParts(leaf, { tone: 0.18, seed });
  };
  buildLeaf('LeftGateLeaf', 1, 902);
  buildLeaf('RightGateLeaf', -1, 903);

  // Detachable carved PierStoneUrns atop both limestone piers
  const urns = group(root, 'PierStoneUrns', [0, 1.775, 0]);
  const urnProfile: [number, number][] = [
    [0.14, 0], [0.14, 0.04], [0.07, 0.09], [0.065, 0.15],
    [0.16, 0.24], [0.19, 0.33], [0.16, 0.38], [0.20, 0.42],
  ];
  for (const sx of [-1.10, 1.10]) {
    addPotShell(urns, { pos: [sx, 0, 0], profile: urnProfile, wallThickness: 0.026, mat: m.stoneLight, hd, solidFillY: 0.30 });
    addFoliageCluster(urns, { pos: [sx, 0.44, 0], radius: 0.13, scale: [1.1, 0.9, 1.1], count: detail ? 6 : 4, mat: m.foliage, darkMat: m.foliageDark, hd, seed: 910 });
  }
  mergeStaticParts(urns, { tone: 0.22, seed: 904 });

  finalizeGardenModel(root, ['LeftGateLeaf', 'RightGateLeaf', 'PierStoneUrns'], tone, 900);
  root.animations = [
    makeGardenClip(root, 'Open Estate Gate', 3.4, [
      { node: 'LeftGateLeaf', prop: 'rotation', axis: 'y', values: [0, -76, -76, 0] },
      { node: 'RightGateLeaf', prop: 'rotation', axis: 'y', values: [0, 76, 76, 0] },
    ]),
  ];
}

/** GS-10: Hinged Cedar Trellis Screen */
export function buildLatticePrivacyScreen(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveStruct('lattice-privacy-screen', p, rawParams, 'english-cottage', false);
  const planterBoxes = resolved.planterBoxes !== false;

  // Grounded center weighted planter box (or splayed trestle feet when toggled off)
  if (planterBoxes) {
    gBox(root, [0, 0.025, 0], [0.86, 0.05, 0.62], m.woodDark, hd, 0.008);
    gBox(root, [0, 0.20, 0], [0.84, 0.32, 0.54], m.cedar, hd, 0.01);
    gBox(root, [0, 0.37, 0], [0.88, 0.045, 0.58], m.woodDark, hd, 0.008);
    addSoilMound(root, { pos: [0, 0.36, 0], shape: 'rect', width: 0.76, depth: 0.46, height: 0.045, mat: m.soil, hd, seed: 1001 });
    for (const sx of [-0.24, 0.24]) {
      addFoliageCluster(root, { pos: [sx, 0.46, 0.14], radius: 0.095, mat: m.accent, darkMat: m.foliageDark, hd, seed: 1002 });
    }
  } else {
    for (const sx of [-0.34, 0.34]) {
      gBox(root, [sx, 0.045, 0], [0.09, 0.09, 0.62], m.woodDark, hd, 0.008);
    }
    gBox(root, [0, 0.08, 0], [0.82, 0.06, 0.14], m.cedar, hd, 0.008);
  }

  // Center framed cedar trellis panel
  const addScreenPanel = (host: T.Object3D, cx: number, w: number) => {
    for (const sx of [-1, 1]) gBox(host, [cx + sx * (w * 0.5 - 0.03), 1.00, 0], [0.06, 1.76, 0.065], m.primary, hd, 0.008);
    gBox(host, [cx, 1.87, 0], [w + 0.02, 0.065, 0.08], m.woodDark, hd, 0.008);
    addSlattedPanel(host, { pos: [cx, 0.42, 0], width: w - 0.08, height: 0.56, thickness: 0.044, slatCount: 5, slatMat: m.cedar, frameMat: m.woodDark, hd: false });
    addTrellisLattice(host, { pos: [cx, 1.28, 0], width: w - 0.08, height: 1.12, thickness: 0.044, cellsX: detail ? 5 : 3, pattern: 'diamond', frameMat: m.primary, lathMat: m.cedar, hd: false });
  };
  addScreenPanel(root, 0, 0.78);

  // Articulated folding LeftWingPanel & RightWingPanel angled slightly forward at rest
  const addWing = (name: string, side: 1 | -1, seed: number) => {
    const hingeX = side * 0.40;
    const range: [number, number] = side === -1 ? [-48, 22] : [-22, 48];
    const wing = createHingeOnFrame(root, name, localFrame({ x: hingeX, y: 0, z: 0 }), {
      axis: 'y',
      range,
    }).group;
    wing.rotation.y = side * 0.36;
    // Brass barrel hinges joining center post & wing
    for (const hy of [0.46, 1.48]) gCyl(wing, [0, hy, 0.036], 0.014, 0.014, 0.09, m.brass, hd, 10, 5);
    addScreenPanel(wing, side * 0.36, 0.68);
    // Grounded wing foot shoe
    gBox(wing, [side * 0.36, 0.065, 0], [0.68, 0.13, 0.22], m.woodDark, hd, 0.008);
    mergeStaticParts(wing, { tone: 0.22, seed });
  };
  addWing('LeftWingPanel', -1, 1010);
  addWing('RightWingPanel', 1, 1011);

  // Detachable trailing IvyGarlands draped across center top rail
  const ivy = group(root, 'IvyGarlands', [0, 1.89, 0]);
  addCurvedTube(ivy, {
    points: [[-0.36, 0.02, 0.04], [-0.18, -0.05, 0.08], [0, -0.08, 0.09], [0.18, -0.05, 0.08], [0.36, 0.02, 0.04]],
    radius: 0.016,
    mat: m.foliageDark,
    hd,
  });
  for (const [ix, iy, iz] of [[-0.28, -0.02, 0.07], [-0.10, -0.08, 0.10], [0.10, -0.08, 0.10], [0.28, -0.02, 0.07]] as const) {
    addFoliageCluster(ivy, { pos: [ix, iy, iz], radius: 0.085, scale: [1.1, 0.85, 0.8], count: detail ? 5 : 4, mat: m.accent, darkMat: m.foliageDark, hd, seed: 1020 });
  }
  mergeStaticParts(ivy, { tone: 0.26, seed: 1012 });

  finalizeGardenModel(root, ['LeftWingPanel', 'RightWingPanel', 'IvyGarlands'], tone, 1000);
  root.animations = [
    makeGardenClip(root, 'Fold Trellis Wings', 3.4, [
      { node: 'LeftWingPanel', prop: 'rotation', axis: 'y', values: [0, -32, 16, 0] },
      { node: 'RightWingPanel', prop: 'rotation', axis: 'y', values: [0, 32, -16, 0] },
    ]),
  ];
}
