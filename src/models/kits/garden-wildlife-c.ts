import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, mesh, type Finish } from '../parts';
import { gardenWildlifeWaterMeta } from '../expansion/meta/garden-wildlife-water';
import {
  addBlossomCluster,
  addLeafFrond,
  addSoilMound,
  addVineSpiral,
  addWaterDisc,
} from './garden-botanical';
import {
  addPotShell,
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
  const m = gardenMaterials(p, cw, meta?.primary ?? '#685140', meta?.accent ?? '#b89b7a', accentMetallic, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** GW-11 (animal, real-prop): Garden Hedgehog */
export function buildGardenHedgehogForager(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('garden-hedgehog-forager', p, rawParams, 'english-cottage', false);
  const turfMushrooms = resolved.turfMushrooms !== false;

  // Grounded mossy woodland turf disc (diam 0.42 m, real-prop [0.16, 2.2], max >= 0.34)
  gCyl(root, [0, 0.018, 0], 0.21, 0.22, 0.036, m.foliageDark, hd, 20, 8);
  addSoilMound(root, { pos: [0, 0.032, 0], radius: 0.195, height: 0.024, mat: m.foliage, hd, seed: 1104 });

  // Four grounded stubby paws embedded into mossy turf disc
  for (const [px, pz] of [[-0.068, 0.065], [0.068, 0.065], [-0.072, -0.072], [0.072, -0.072]] as const) {
    gSphere(root, [px, 0.056, pz], [0.044, 0.036, 0.058], m.accent, hd, 10, 5);
  }
  // Soft warm-tan underbelly & arched matte-brown spiny dome carapace
  gSphere(root, [0, 0.105, -0.01], [0.175, 0.115, 0.235], m.accent, hd, 14, 6);
  gSphere(root, [0, 0.132, -0.025], [0.198, 0.138, 0.245], m.primary, hd, 16, 7);

  // Layered back-swept quill ridges wrapping shoulders, full flanks, crown, and rear rump
  const rx = 0.099;
  const ry = 0.069;
  const rz = 0.1225;
  const up = new T.Vector3(0, 1, 0);
  const dir = new T.Vector3();
  const rows: readonly [number, number, number][] = detail
    ? [[0.56, 7, 1.24], [0.24, 9, 1.32], [-0.08, 9, 1.34], [-0.40, 9, 1.32], [-0.70, 7, 1.22]]
    : [[0.42, 5, 1.2], [-0.08, 7, 1.28], [-0.58, 5, 1.18]];
  for (let r = 0; r < rows.length; r++) {
    const [tz, count, maxPhi] = rows[r] ?? [0, 5, 1.2];
    const radialScale = Math.sqrt(Math.max(0.08, 1 - tz * tz));
    const zPos = -0.025 + tz * rz;
    const stag = (r % 2) * 0.07;
    for (let i = 0; i < count; i++) {
      const frac = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      const phi = frac * maxPhi + stag * (frac >= 0 ? -1 : 1);
      const nx = Math.sin(phi) * radialScale;
      const ny = Math.cos(phi) * radialScale;
      // Embed cone base ~1.4 cm inside carapace dome so spines emerge organically
      const qx = nx * rx * 0.96;
      const qy = 0.132 + ny * ry * 0.96;
      dir.set(nx * 0.62, ny * 0.48 + 0.12, -1.05).normalize();
      const quill = gCone(root, [qx, qy, zPos], 0.021, 0.066, (r + i) % 2 === 0 ? m.primary : m.woodDark, hd, 6, 4);
      quill.quaternion.setFromUnitVectors(up, dir);
    }
  }
  // Rear rump rosette covering the back of the carapace so back.png is densely spined
  const rumpCount = detail ? 7 : 4;
  for (let i = 0; i < rumpCount; i++) {
    const a = (i / rumpCount) * Math.PI * 1.4 - Math.PI * 0.7;
    const qx = Math.sin(a) * 0.046;
    const qy = 0.126 + Math.cos(a) * 0.032;
    dir.set(Math.sin(a) * 0.45, Math.cos(a) * 0.35, -1.0).normalize();
    const quill = gCone(root, [qx, qy, -0.136], 0.02, 0.062, i % 2 === 0 ? m.woodDark : m.primary, hd, 6, 4);
    quill.quaternion.setFromUnitVectors(up, dir);
  }
  if (turfMushrooms && detail) {
    for (const [mx, mz, s] of [[-0.145, -0.09, 1], [-0.125, -0.125, 0.78]] as const) {
      gCyl(root, [mx, 0.056, mz], 0.008 * s, 0.011 * s, 0.038 * s, m.stoneLight, hd, 8, 5);
      gSphere(root, [mx, 0.078 * s + 0.016, mz], [0.04 * s, 0.024 * s, 0.04 * s], m.terracotta, hd, 10, 5);
    }
  }

  // Rigged snuffing hinged hedgehog head & snout emerging cleanly from front collar
  const head = createHingeOnFrame(root, 'HedgehogHead', localFrame({ x: 0, y: 0.112, z: 0.095 }), {
    axis: 'x',
    range: [-14, 16],
  }).group;
  const snout = gCone(head, [0, -0.006, 0.052], 0.056, 0.125, m.accent, hd, 14, 7);
  snout.rotation.x = Math.PI * 0.54;
  gSphere(head, [0, 0.004, 0.01], [0.108, 0.088, 0.095], m.accent, hd, 12, 6);
  // Button black nose tip, rounded ears, and dark eyes
  gSphere(head, [0, -0.012, 0.112], 0.022, m.iron, hd, 10, 5);
  for (const sx of [-1, 1]) {
    const ear = gSphere(head, [sx * 0.046, 0.036, 0.008], [0.028, 0.032, 0.014], m.woodDark, hd, 8, 5);
    ear.rotation.y = sx * 0.35;
    if (detail) gSphere(head, [sx * 0.036, 0.014, 0.052], 0.015, m.iron, hd, 8, 4);
  }
  mergeStaticParts(head, { tone: 0.18, seed: 1102 });

  // Detachable fallen woodland oak leaves resting fully inside the mossy turf disc (r <= 0.185 m)
  const leaves = group(root, 'OakLeaves', [0.128, 0.044, 0.052]);
  for (const [yaw, len, mat] of [[-0.25, 0.062, m.terracotta], [0.22, 0.056, m.cedar], [2.95, 0.06, m.terracotta]] as const) {
    addLeafFrond(leaves, { pos: [0, 0.004, 0], length: len, width: 0.036, thickness: 0.009, arch: 0.009, yaw, pitch: -0.06, mat, hd });
  }
  mergeStaticParts(leaves, { tone: 0.25, seed: 1103 });

  finalizeGardenModel(root, ['HedgehogHead', 'OakLeaves'], tone, 1101);
  root.animations = [
    makeGardenClip(root, 'Hedgehog Forage', 2.8, [
      { node: 'HedgehogHead', prop: 'rotation', axis: 'x', values: [0, 14, -10, 12, 0] },
    ]),
  ];
}

/** GW-12 (animal, real-prop): Ornate Garden Tortoise */
export function buildGardenBoxTortoise(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('garden-box-tortoise', p, rawParams, 'mediterranean-terracotta', false);
  const pebbleRim = resolved.pebbleRim !== false;

  // Grounded mossy river-pebble garden plinth (diam 0.44 m -> real-prop [0.16, 2.2], max >= 0.34)
  gCyl(root, [0, 0.018, 0], 0.215, 0.225, 0.036, m.stone, hd, 20, 8);
  addSoilMound(root, { pos: [0, 0.032, 0], radius: 0.20, height: 0.022, mat: m.foliage, hd, seed: 1204 });
  if (pebbleRim && detail) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.15;
      gSphere(root, [Math.cos(a) * 0.195, 0.038, Math.sin(a) * 0.195], [0.052, 0.028, 0.042], i % 2 === 0 ? m.stoneLight : m.stone, hd, 8, 5);
    }
  }

  // Four sturdy columnar tortoise legs planted solidly on plinth
  for (const [lx, lz] of [[-0.085, 0.078], [0.085, 0.078], [-0.082, -0.078], [0.082, -0.078]] as const) {
    gCyl(root, [lx, 0.072, lz], 0.028, 0.034, 0.076, m.foliageDark, hd, 10, 5);
    gSphere(root, [lx, 0.048, lz + 0.012], [0.062, 0.032, 0.068], m.foliageDark, hd, 8, 5);
  }
  // Flat sealed lower plastron belly & stub tail at rear (-Z)
  gSphere(root, [0, 0.095, 0], [0.22, 0.058, 0.26], m.stoneLight, hd, 14, 6);
  const tail = gCone(root, [0, 0.095, -0.148], 0.016, 0.046, m.foliageDark, hd, 8, 5);
  tail.rotation.x = -Math.PI * 0.52;

  // High domed oval carapace shell (`m.primary`) with rolled rim & raised amber scute inlays (`m.accent`)
  const shellPts = [
    new T.Vector2(0, 0.09), new T.Vector2(0.125, 0.092), new T.Vector2(0.14, 0.115),
    new T.Vector2(0.126, 0.165), new T.Vector2(0.088, 0.212), new T.Vector2(0.04, 0.232), new T.Vector2(0, 0.238),
  ];
  const shellGeo = new T.LatheGeometry(shellPts, hd ? 20 : 8);
  shellGeo.scale(1.0, 1.0, 1.2);
  shellGeo.computeVertexNormals();
  mesh(root, shellGeo, m.primary, [0, 0, 0]);

  // Sculpted raised dorsal & costal amber scute medallions (`m.accent`)
  for (const [sz, sy] of [[-0.085, 0.205], [0, 0.234], [0.085, 0.205]] as const) {
    gSphere(root, [0, sy, sz], [0.072, 0.026, 0.068], m.accent, hd, 10, 5);
  }
  if (detail) {
    for (const sx of [-1, 1]) {
      for (const [sz, sy] of [[-0.06, 0.175], [0.05, 0.175]] as const) {
        const scute = gSphere(root, [sx * 0.098, sy, sz], [0.054, 0.032, 0.066], m.accent, hd, 8, 5);
        scute.rotation.z = sx * -0.58;
      }
    }
  }

  // Rigged articulated nodding tortoise neck & sculpted head emerging from front shell opening
  const head = createHingeOnFrame(root, 'TortoiseHead', localFrame({ x: 0, y: 0.115, z: 0.135 }), {
    axis: 'x',
    range: [-12, 14],
  }).group;
  const neck = gCyl(head, [0, 0.015, 0.032], 0.024, 0.028, 0.082, m.foliageDark, hd, 10, 5);
  neck.rotation.x = Math.PI * 0.4;
  gSphere(head, [0, 0.034, 0.074], [0.062, 0.054, 0.074], m.foliageDark, hd, 12, 6);
  if (detail) {
    for (const sx of [-1, 1]) gSphere(head, [sx * 0.025, 0.044, 0.096], 0.012, m.iron, hd, 8, 4);
  }
  mergeStaticParts(head, { tone: 0.2, seed: 1202 });

  // Detachable three-leaf garden clover sprig rooted on front-left of mossy plinth
  const clover = group(root, 'CloverSprig', [-0.145, 0.042, 0.115]);
  gCyl(clover, [0, 0.038, 0], 0.006, 0.008, 0.082, m.foliageDark, hd, 8, 4);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    gSphere(clover, [Math.cos(a) * 0.024, 0.078, Math.sin(a) * 0.024], [0.042, 0.014, 0.042], m.foliage, hd, 10, 5);
  }
  mergeStaticParts(clover, { tone: 0.22, seed: 1203 });

  finalizeGardenModel(root, ['TortoiseHead', 'CloverSprig'], tone, 1201);
  root.animations = [
    makeGardenClip(root, 'Tortoise Nod', 3.2, [
      { node: 'TortoiseHead', prop: 'rotation', axis: 'x', values: [0, -10, 12, 0] },
    ]),
  ];
}

/** GW-13 (animal, real-prop): Garden Pond Frog on Lily Pad */
export function buildGardenPondFrogLilypad(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('garden-pond-frog-lilypad', p, rawParams, 'zen-stone', false);
  const rippleRing = resolved.rippleRing !== false;

  // Grounded flat pond-stone base & optional translucent water ripple collar (diam 0.48 m)
  gCyl(root, [0, 0.015, 0], 0.215, 0.225, 0.03, m.stone, hd, 20, 8);
  if (rippleRing) {
    addWaterDisc(root, { pos: [0, 0.026, 0], radius: 0.245, thickness: 0.02, mat: m.water, hd, ripples: detail ? 1 : 0 });
  }

  // Thick closed notched water-lily pad extruded cleanly at y = 0.030..0.062
  const padShape = new T.Shape();
  const padSegs = hd ? 26 : 12;
  const rPad = 0.215;
  padShape.moveTo(0, 0);
  for (let i = 0; i <= padSegs; i++) {
    const a = 0.22 + (i / padSegs) * (Math.PI * 2 - 0.44);
    padShape.lineTo(Math.cos(a) * rPad, Math.sin(a) * rPad);
  }
  padShape.closePath();
  const padGeo = new T.ExtrudeGeometry(padShape, {
    depth: 0.022,
    bevelEnabled: hd,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: hd ? 2 : 1,
  });
  padGeo.rotateX(-Math.PI / 2);
  mesh(root, padGeo, m.foliageDark, [0, 0.034, 0]);
  if (detail) {
    for (let i = 0; i < 6; i++) {
      const a = 0.65 + i * 0.92;
      gStrut(root, [0, 0.058, 0], [Math.cos(a) * 0.175, 0.058, Math.sin(a) * 0.175], 0.0035, m.foliage, hd, 6, 4);
    }
  }

  // Sculpted sitting pond frog (`m.primary` green torso, pale cream belly, muscular folded hind legs & propped forelegs)
  const torso = gSphere(root, [0, 0.128, 0.008], [0.125, 0.105, 0.165], m.primary, hd, 14, 6);
  torso.rotation.x = -0.34;
  const belly = gSphere(root, [0, 0.105, 0.028], [0.095, 0.072, 0.115], m.stoneLight, hd, 12, 6);
  belly.rotation.x = -0.34;
  for (const sx of [-1, 1]) {
    // Muscular folded hind thigh & bent calf grounded on lily pad
    const thigh = gSphere(root, [sx * 0.068, 0.105, -0.022], [0.056, 0.068, 0.108], m.primary, hd, 10, 5);
    thigh.rotation.set(0.35, sx * 0.28, sx * -0.2);
    gSphere(root, [sx * 0.082, 0.068, -0.015], [0.048, 0.024, 0.088], m.primary, hd, 8, 5);
    // Smooth shoulder cap + propped front foreleg & splay forefoot
    gSphere(root, [sx * 0.045, 0.132, 0.056], 0.034, m.primary, hd, 8, 5);
    gStrut(root, [sx * 0.046, 0.132, 0.056], [sx * 0.058, 0.068, 0.092], 0.015, m.primary, hd, 8, 5);
    gSphere(root, [sx * 0.06, 0.064, 0.10], [0.04, 0.018, 0.046], m.primary, hd, 8, 4);
  }

  // Rigged bobbing frog head with prominent eye turrets & vocal throat pouch
  const head = createHingeOnFrame(root, 'FrogHead', localFrame({ x: 0, y: 0.172, z: 0.055 }), {
    axis: 'x',
    range: [-16, 14],
  }).group;
  gSphere(head, [0, 0.01, 0.028], [0.108, 0.072, 0.108], m.primary, hd, 14, 6);
  gSphere(head, [0, -0.012, 0.036], [0.084, 0.044, 0.078], m.stoneLight, hd, 10, 5);
  for (const sx of [-1, 1]) {
    gSphere(head, [sx * 0.034, 0.044, 0.034], [0.038, 0.038, 0.038], m.primary, hd, 10, 5);
    if (detail) {
      gSphere(head, [sx * 0.038, 0.046, 0.048], 0.022, m.brass, hd, 8, 4);
      gSphere(head, [sx * 0.04, 0.046, 0.056], 0.012, m.iron, hd, 8, 4);
    }
  }
  mergeStaticParts(head, { tone: 0.18, seed: 1302 });

  // Detachable blooming pink lotus flower seated flush on rear-left lily pad with green calyx base
  const lotus = group(root, 'LotusFlower', [-0.105, 0.056, -0.105]);
  gCyl(lotus, [0, 0.008, 0], 0.042, 0.048, 0.016, m.foliage, hd, 12, 6);
  addBlossomCluster(lotus, { pos: [0, 0.02, 0], radius: 0.068, count: 7, blossomMat: m.accent, centerMat: m.brass, hd, style: 'rosette', seed: 1309 });
  if (detail) {
    addBlossomCluster(lotus, { pos: [0, 0.036, 0], radius: 0.044, count: 6, blossomMat: m.accent, centerMat: m.brass, hd, style: 'rosette', seed: 1310 });
  }
  mergeStaticParts(lotus, { tone: 0.2, seed: 1303 });

  finalizeGardenModel(root, ['FrogHead', 'LotusFlower'], tone, 1301);
  root.animations = [
    makeGardenClip(root, 'Pond Croak', 2.8, [
      { node: 'FrogHead', prop: 'rotation', axis: 'x', values: [0, -14, 10, -8, 0] },
    ]),
  ];
}

/** GW-14 (animal, real-prop): Garden Robin on Fence Post */
export function buildGardenRobinPostPerch(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('garden-robin-post-perch', p, rawParams, 'english-cottage', false);
  const postCap = resolved.postCap !== false;

  // Grounded mossy turf & stone collar (diam 0.28 m) + weathered chamfered timber fence post (y = 0..0.41)
  gCyl(root, [0, 0.02, 0], 0.14, 0.15, 0.04, m.foliageDark, hd, 18, 8);
  addSoilMound(root, { pos: [0, 0.036, 0], radius: 0.13, height: 0.028, mat: m.soil, ...(detail ? { pebbleMat: m.stoneLight } : {}), hd, seed: 1405 });
  gBox(root, [0, 0.205, 0], [0.118, 0.36, 0.118], m.cedar, hd, 0.012);
  let topY = 0.385;
  if (postCap) {
    gBox(root, [0, 0.398, 0], [0.144, 0.028, 0.144], m.woodDark, hd, 0.008);
    topY = 0.412;
  }

  // Plump red-breasted European garden robin perched cleanly on post top
  for (const sx of [-0.02, 0.02]) {
    gCyl(root, [sx, topY + 0.024, 0.004], 0.005, 0.006, 0.052, m.iron, hd, 8, 4);
    gBox(root, [sx, topY + 0.005, 0.012], [0.014, 0.008, 0.026], m.iron, false);
  }
  const body = gSphere(root, [0, topY + 0.082, 0.004], [0.095, 0.092, 0.135], m.primary, hd, 14, 6);
  body.rotation.x = -0.18;
  // Iconic warm orange-red robin breast (`m.accent`)
  const breast = gSphere(root, [0, topY + 0.084, 0.036], [0.082, 0.082, 0.095], m.accent, hd, 12, 6);
  breast.rotation.x = -0.15;
  for (const sx of [-1, 1]) {
    const wing = gSphere(root, [sx * 0.045, topY + 0.086, -0.008], [0.028, 0.062, 0.108], m.woodDark, hd, 10, 5);
    wing.rotation.set(-0.22, sx * 0.14, sx * -0.16);
  }

  // Rigged cocking robin head with red facial bib, eyes & pointed beak
  const head = createHingeOnFrame(root, 'RobinHead', localFrame({ x: 0, y: topY + 0.128, z: 0.036 }), {
    axis: 'y',
    range: [-28, 28],
  }).group;
  gSphere(head, [0, 0.024, 0.004], [0.072, 0.068, 0.076], m.primary, hd, 12, 6);
  gSphere(head, [0, 0.016, 0.024], [0.056, 0.048, 0.052], m.accent, hd, 10, 5);
  const beak = gCone(head, [0, 0.022, 0.058], 0.011, 0.036, m.iron, hd, 8, 5);
  beak.rotation.x = Math.PI * 0.52;
  if (detail) {
    for (const sx of [-1, 1]) gSphere(head, [sx * 0.029, 0.032, 0.026], 0.012, m.iron, hd, 8, 4);
  }
  mergeStaticParts(head, { tone: 0.18, seed: 1402 });

  // Rigged bobbing tail feather fan at rear of robin
  const tail = createHingeOnFrame(root, 'RobinTail', localFrame({ x: 0, y: topY + 0.076, z: -0.058 }), {
    axis: 'x',
    range: [-16, 18],
  }).group;
  const fan = gBox(tail, [0, 0.016, -0.046], [0.048, 0.012, 0.095], m.woodDark, hd, 0.004);
  fan.rotation.x = 0.28;
  mergeStaticParts(tail, { tone: 0.2, seed: 1403 });

  // Detachable climbing ivy vine wrapping the timber fence post
  const vine = group(root, 'IvyVine', [0, 0.04, 0]);
  addVineSpiral(vine, {
    pos: [0, 0, 0],
    height: 0.31,
    bottomRadius: 0.074,
    topRadius: 0.072,
    turns: 1.8,
    stemRadius: 0.01,
    stemMat: m.foliageDark,
    leafMat: m.foliage,
    hd,
    leafCount: detail ? 12 : 6,
    seed: 1409,
  });
  mergeStaticParts(vine, { tone: 0.24, seed: 1404 });

  finalizeGardenModel(root, ['RobinHead', 'RobinTail', 'IvyVine'], tone, 1401);
  root.animations = [
    makeGardenClip(root, 'Robin Alert', 3.0, [
      { node: 'RobinHead', prop: 'rotation', axis: 'y', values: [0, 24, -22, 16, 0] },
      { node: 'RobinTail', prop: 'rotation', axis: 'x', values: [0, 14, -12, 10, 0] },
    ]),
  ];
}

/** GW-15: Butterfly Nectar Feeder Post */
export function buildMonarchButterflyFeeder(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveWildlife('monarch-butterfly-feeder', p, rawParams, 'mediterranean-terracotta', false);
  const petalScallop = resolved.petalScallop !== false;

  // Grounded octagonal stone base collar (width 0.58 m > 0.50 studio min) & sculpted garden stake
  addStonePlinth(root, { width: 0.58, height: 0.13, shape: 'octagonal', steps: 2, stoneMat: m.stone, capMat: m.stoneLight, hd });
  gCyl(root, [0, 0.58, 0], 0.036, 0.048, 0.92, m.cedar, hd, 14, 7);
  for (const cy of [0.22, 0.62, 0.96]) {
    const ring = gTorus(root, [0, cy, 0], 0.046, 0.011, m.copper, hd, 8, 14, 4, 7);
    ring.rotation.x = Math.PI / 2;
  }

  // Glazed ceramic nectar flower dish (`m.primary`, diam 0.56 m) seated cleanly on stake crown
  addPotShell(root, {
    pos: [0, 1.00, 0],
    profile: [[0.06, 0], [0.16, 0.045], [0.26, 0.105], [0.28, 0.14]],
    wallThickness: 0.032,
    solidFillY: 0.07,
    mat: m.primary,
    hd,
    segsHd: 24,
    segsStd: 9,
  });
  addWaterDisc(root, { pos: [0, 1.105, 0], radius: 0.225, thickness: 0.018, mat: m.water, hd, ripples: 0 });
  if (petalScallop && detail) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const petal = gSphere(root, [Math.cos(a) * 0.27, 1.132, Math.sin(a) * 0.27], [0.095, 0.032, 0.085], m.primary, hd, 10, 5);
      petal.rotation.y = -a;
    }
  }
  // Nectar sponge pebbles resting inside shallow basin for butterflies to sip
  for (const [px, pz] of [[-0.06, 0.04], [0.05, -0.05], [0.02, 0.07]] as const) {
    gSphere(root, [px, 1.11, pz], [0.055, 0.032, 0.048], m.stoneLight, hd, 8, 5);
  }

  // Perched monarch butterfly thorax, abdomen & antennae anchored on front-right dish rim
  const bfX = 0.19;
  const bfY = 1.152;
  const bfZ = 0.18;
  const bfGroup = group(root, '', [bfX, bfY, bfZ]);
  bfGroup.rotation.y = -Math.PI * 0.75;
  gCyl(bfGroup, [0, 0.004, 0], 0.011, 0.011, 0.022, m.iron, hd, 8, 4);
  const thorax = gSphere(bfGroup, [0, 0.022, 0], [0.028, 0.024, 0.095], m.iron, hd, 10, 5);
  thorax.rotation.x = 0.1;
  gSphere(bfGroup, [0, 0.028, 0.048], 0.024, m.iron, hd, 8, 5);
  for (const sx of [-1, 1]) {
    gStrut(bfGroup, [sx * 0.008, 0.034, 0.054], [sx * 0.026, 0.068, 0.088], 0.003, m.iron, hd, 6, 4);
  }

  // Twin rigged fluttering hinged monarch butterfly wings (`m.accent` vibrant monarch orange with dark borders)
  const buildWing = (name: string, side: 1 | -1, range: [number, number], seed: number) => {
    const pivot = createHingeOnFrame(bfGroup, name, localFrame({ x: side * 0.012, y: 0.028, z: 0.004 }), {
      axis: 'z',
      range,
    }).group;
    // Upper forewing & lower hindwing overlapping seamlessly with dark frame edge
    gBox(pivot, [side * 0.062, 0.008, 0.024], [0.12, 0.009, 0.072], m.iron, hd, 0.003);
    gBox(pivot, [side * 0.058, 0.012, 0.024], [0.098, 0.008, 0.054], m.accent, hd, 0.003);
    gBox(pivot, [side * 0.046, 0.006, -0.026], [0.088, 0.009, 0.056], m.iron, hd, 0.003);
    gBox(pivot, [side * 0.044, 0.010, -0.026], [0.068, 0.008, 0.040], m.accent, hd, 0.003);
    if (detail) {
      box(pivot, [side * 0.112, 0.014, 0.038], [0.012, 0.006, 0.012], m.fabric);
      box(pivot, [side * 0.105, 0.014, 0.012], [0.010, 0.006, 0.010], m.fabric);
    }
    mergeStaticParts(pivot, { tone: 0.14, seed });
  };
  buildWing('LeftWing', 1, [0, 48], 1502);
  buildWing('RightWing', -1, [-48, 0], 1503);

  // Detachable brass citrus fruit skewer spike clamped to rear-left rim
  const spike = group(root, 'FruitSpike', [-0.18, 1.135, -0.18]);
  gCyl(spike, [0, 0.075, 0], 0.007, 0.01, 0.16, m.brass, hd, 8, 5);
  const citrus = gCyl(spike, [0, 0.105, 0], 0.064, 0.064, 0.024, m.accent, hd, 14, 7);
  citrus.rotation.x = 0.28;
  const rind = gTorus(spike, [0, 0.105, 0], 0.064, 0.009, m.terracotta, hd, 8, 14, 4, 7);
  rind.rotation.x = Math.PI / 2 + 0.28;
  mergeStaticParts(spike, { tone: 0.18, seed: 1504 });

  finalizeGardenModel(root, ['LeftWing', 'RightWing', 'FruitSpike'], tone, 1501);
  root.animations = [
    makeGardenClip(root, 'Monarch Flutter', 2.2, [
      { node: 'LeftWing', prop: 'rotation', axis: 'z', values: [0, 44, 12, 42, 0] },
      { node: 'RightWing', prop: 'rotation', axis: 'z', values: [0, -44, -12, -42, 0] },
    ]),
  ];
}
