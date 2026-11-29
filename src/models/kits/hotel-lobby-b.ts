import type * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish, type Point } from '../parts';
import { hotelLobbyMeta } from '../expansion/meta/hotel-lobby';
import {
  addFramedDoor,
  addSwivelCaster,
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

/** HL-02: Pigeonhole Key & Mail Cabinet */
export function buildConciergeKeyCabinet(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('concierge-key-cabinet', p, rawParams, 'grand-heritage');
  const crown = resolved.crownMolding !== false;

  // Recessed satin-brass toe-kick plinth & lower supply cabinet carcass
  hBox(root, [0, 0.045, 0], [1.28, 0.09, 0.50], m.accent, hd, 0.008);
  hBox(root, [0, 0.485, -0.02], [1.34, 0.79, 0.50], m.primary, hd, 0.01);
  // Recessed interior shelf & center divider behind hinged doors
  box(root, [0, 0.485, -0.02], [0.04, 0.75, 0.46], m.woodDark);
  // Stepped honed-marble waist counter ledge (0.56 m depth > 0.50 studio min)
  hBox(root, [0, 0.905, 0.01], [1.40, 0.055, 0.56], m.marble, hd, 0.012);

  // Upper pigeonhole cabinet case with deep rear back panel & side cheeks
  hBox(root, [0, 1.48, -0.19], [1.34, 1.12, 0.06], m.primary, hd, 0.008);
  for (const s of [-1, 1]) {
    hBox(root, [s * 0.64, 1.48, -0.01], [0.06, 1.12, 0.42], m.primary, hd, 0.008);
    if (detail) {
      hBox(root, [s * 0.675, 1.48, 0.18], [0.02, 1.06, 0.024], m.accent, hd, 0.005);
    }
  }
  hBox(root, [0, 2.02, -0.01], [1.38, 0.05, 0.46], m.woodDark, hd, 0.008);

  // 5 columns x 4 rows pigeonhole grid
  for (let c = 1; c < 5; c++) {
    const x = -0.60 + (c * 1.20) / 5;
    box(root, [x, 1.47, -0.01], [0.022, 1.06, 0.36], m.woodDark);
  }
  for (let r = 1; r < 4; r++) {
    const y = 0.94 + (r * 1.06) / 4;
    box(root, [0, y, -0.01], [1.22, 0.022, 0.36], m.woodDark);
    if (detail) {
      hBox(root, [0, y, 0.178], [1.20, 0.014, 0.012], m.accent, hd, 0.004);
    }
  }
  if (crown) {
    hBox(root, [0, 2.085, 0.01], [1.44, 0.08, 0.52], m.woodDark, hd, 0.012);
    hBox(root, [0, 2.138, 0.015], [1.48, 0.03, 0.55], m.accent, hd, 0.008);
  }

  // Twin outward-swinging framed lower doors positioned cleanly ahead of front face
  const leftDoor = createHingeOnFrame(root, 'LeftDoor', localFrame({ x: -0.61, y: 0.485, z: 0.252 }), {
    axis: 'y',
    range: [-95, 0],
  }).group;
  addFramedDoor(leftDoor, {
    width: 0.59,
    height: 0.72,
    thickness: 0.028,
    side: 1,
    frameMat: m.woodDark,
    panelMat: m.woodLight,
    pullMat: m.accent,
    hd,
    detail,
  });
  mergeStaticParts(leftDoor, { tone: 0.2, seed: 202 });

  const rightDoor = createHingeOnFrame(root, 'RightDoor', localFrame({ x: 0.61, y: 0.485, z: 0.252 }), {
    axis: 'y',
    range: [0, 95],
  }).group;
  addFramedDoor(rightDoor, {
    width: 0.59,
    height: 0.72,
    thickness: 0.028,
    side: -1,
    frameMat: m.woodDark,
    panelMat: m.woodLight,
    pullMat: m.accent,
    hd,
    detail,
  });
  mergeStaticParts(rightDoor, { tone: 0.2, seed: 203 });

  // Detachable hanging brass key fobs & mail envelopes inside pigeonholes
  const fobs = group(root, 'KeyFobs', [0, 0, 0]);
  for (let r = 0; r < 4; r++) {
    const sy = 0.952 + (r * 1.06) / 4;
    for (let c = 0; c < 5; c++) {
      if ((r + c) % 2 === 1 && !detail) continue;
      const sx = -0.48 + c * 0.24;
      hCyl(fobs, [sx, sy + 0.018, 0.05], 0.018, 0.024, 0.036, m.accent, hd, 10, 6);
      if (detail && (r + c) % 3 === 0) {
        hBox(fobs, [sx + 0.03, sy + 0.025, 0.02], [0.09, 0.02, 0.14], m.linen, hd, 0.004);
      }
    }
  }
  mergeStaticParts(fobs, { tone: 0.25, seed: 204 });

  finalizeHotelModel(root, ['LeftDoor', 'RightDoor', 'KeyFobs'], tone, 201);
  root.animations = [
    makeClip(root, 'Cabinet Open', 3.0, [
      { node: 'LeftDoor', prop: 'rotation', axis: 'y', values: [0, -78, -78, 0] },
      { node: 'RightDoor', prop: 'rotation', axis: 'y', values: [0, 78, 78, 0] },
    ]),
  ];
}

/** HL-03: Brass Birdcage Luggage Cart */
export function buildBrassBellmanCart(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('brass-bellman-cart', p, rawParams, 'grand-heritage');
  const hooks = resolved.garmentHooks !== false;

  // Grounded casters (y = 0, wheelR = 0.075, deck bottom y = 0.18)
  addSwivelCaster(root, -0.46, 0.22, 0.19, 0.075, m, hd, 'FrontLeftWheel');
  addSwivelCaster(root, 0.46, 0.22, 0.19, 0.075, m, hd, 'FrontRightWheel');
  addSwivelCaster(root, -0.46, -0.22, 0.19, 0.075, m, hd);
  addSwivelCaster(root, 0.46, -0.22, 0.19, 0.075, m, hd);

  // Heavy deck chassis, dark rubber wrap bumper, brass trim band, and burgundy carpet pad
  hBox(root, [0, 0.205, 0], [1.26, 0.05, 0.72], m.metalDark, hd, 0.018);
  hBox(root, [0, 0.238, 0], [1.20, 0.036, 0.66], m.accent, hd, 0.012);
  hBox(root, [0, 0.27, 0], [1.14, 0.044, 0.60], m.primary, hd, 0.014);

  // Four birdcage brass arches meeting at the crown finial
  const corners: [number, number][] = [[-0.53, -0.26], [0.53, -0.26], [-0.53, 0.26], [0.53, 0.26]];
  for (const [cx, cz] of corners) {
    hCyl(root, [cx, 0.295, cz], 0.032, 0.038, 0.045, m.accent, hd, 12, 6);
    const pts: Point[] = [
      [cx, 0.29, cz],
      [cx, 0.95, cz],
      [cx * 0.94, 1.48, cz * 0.92],
      [cx * 0.54, 1.76, cz * 0.52],
      [0, 1.84, 0],
    ];
    hTubePath(root, pts, 0.02, m.accent, hd);
  }

  // Side push rails & upper horizontal brass stabilizer oval frame
  for (const sx of [-0.53, 0.53]) {
    hStrut(root, [sx, 0.92, -0.26], [sx, 0.92, 0.26], 0.016, m.accent, hd);
    hStrut(root, [sx * 0.95, 1.46, -0.24], [sx * 0.95, 1.46, 0.24], 0.015, m.accent, hd);
  }
  for (const sz of [-0.24, 0.24]) {
    hStrut(root, [-0.50, 1.46, sz], [0.50, 1.46, sz], 0.015, m.accent, hd);
  }

  // Sculpted turned brass crown finial atop the birdcage dome
  hCyl(root, [0, 1.84, 0], 0.068, 0.075, 0.045, m.accent, hd, 16, 8);
  hSphere(root, [0, 1.91, 0], [0.095, 0.095, 0.095], m.accent, hd);
  hCyl(root, [0, 1.965, 0], 0.012, 0.025, 0.04, m.accent, hd, 10, 6);

  // Rigged hanging garment cross-bar suspended cleanly from the upper brass cage bar
  hStrut(root, [-0.48, 1.56, 0], [0.48, 1.56, 0], 0.015, m.accent, hd);
  const barPivot = createHingeOnFrame(root, 'GarmentBar', localFrame({ x: 0, y: 1.56, z: 0 }), {
    axis: 'x',
    range: [-14, 14],
  }).group;
  hCyl(barPivot, [-0.28, -0.06, 0], 0.012, 0.012, 0.12, m.accent, hd, 8, 5);
  hCyl(barPivot, [0.28, -0.06, 0], 0.012, 0.012, 0.12, m.accent, hd, 8, 5);
  const rail = hCyl(barPivot, [0, -0.12, 0], 0.014, 0.014, 0.64, m.accent, hd, 12, 6);
  rail.rotation.z = Math.PI / 2;
  if (hooks && detail) {
    for (const hx of [-0.20, -0.07, 0.07, 0.20]) {
      hCyl(barPivot, [hx, -0.155, 0], 0.008, 0.01, 0.06, m.woodDark, hd, 8, 5);
      hBox(barPivot, [hx, -0.185, 0], [0.018, 0.016, 0.06], m.woodDark, hd, 0.004);
    }
  }
  mergeStaticParts(barPivot, { tone: 0.18, seed: 302 });

  // Detachable luggage retention straps & front push-bar brass emblem plate
  const straps = group(root, 'BumperStraps', [0, 0, 0]);
  hBox(straps, [-0.53, 0.92, 0], [0.042, 0.11, 0.34], m.leather, hd, 0.008);
  hBox(straps, [0.53, 0.92, 0], [0.042, 0.11, 0.34], m.leather, hd, 0.008);
  if (detail) {
    hBox(straps, [0, 0.295, 0.28], [0.38, 0.02, 0.045], m.leather, hd, 0.005);
    hBox(straps, [0, 0.295, -0.28], [0.38, 0.02, 0.045], m.leather, hd, 0.005);
  }
  mergeStaticParts(straps, { tone: 0.22, seed: 303 });

  finalizeHotelModel(root, ['FrontLeftWheel', 'FrontRightWheel', 'GarmentBar', 'BumperStraps'], tone, 301);
  root.animations = [
    makeClip(root, 'Cart Roll', 2.8, [
      { node: 'FrontLeftWheel', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'FrontRightWheel', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'GarmentBar', prop: 'rotation', axis: 'x', values: [0, 10, -10, 0] },
    ]),
  ];
}

/** HL-04: Brass Revolving Entry Door */
export function buildBrassRevolvingDoor(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('brass-revolving-door', p, rawParams, 'boutique-slate');
  const finials = resolved.canopyFinials !== false;

  // Grounded marble & brass circular threshold plinth
  hCyl(root, [0, 0.022, 0], 1.22, 1.24, 0.044, m.accent, hd, 32, 12);
  hCyl(root, [0, 0.028, 0], 1.15, 1.15, 0.044, m.marble, hd, 32, 12);

  // Two opposing curved drum walls (left & right 96-deg arcs leaving wide front/back entryways)
  const sideArcs: [number, number][] = [
    [-Math.PI * 0.26, Math.PI * 0.26],
    [Math.PI * 0.74, Math.PI * 1.26],
  ];
  for (const [a0, a1] of sideArcs) {
    // Lower solid dado wall + upper transom rail + curved clear glass panel
    hArcSlab(root, { yBottom: 0.044, height: 0.34, innerR: 1.12, outerR: 1.21, startAngle: a0, endAngle: a1, mat: m.primary, hd, segs: hd ? 16 : 6 });
    hArcSlab(root, { yBottom: 0.384, height: 0.04, innerR: 1.11, outerR: 1.22, startAngle: a0, endAngle: a1, mat: m.accent, hd, segs: hd ? 16 : 6 });
    hArcSlab(root, { yBottom: 0.424, height: 1.66, innerR: 1.15, outerR: 1.18, startAngle: a0 + 0.05, endAngle: a1 - 0.05, mat: m.glass, hd, bevel: 0, segs: hd ? 16 : 6 });
    // Vertical corner pilasters at arc endpoints
    for (const a of [a0, a1]) {
      const px = Math.cos(a) * 1.165;
      const pz = -Math.sin(a) * 1.165;
      hCyl(root, [px, 1.10, pz], 0.048, 0.052, 2.12, m.primary, hd, 12, 6);
      if (detail) {
        hCyl(root, [px, 1.10, pz], 0.056, 0.056, 0.06, m.accent, hd, 12, 6);
      }
    }
  }

  // Full cylindrical upper transom drum cornice (connects left & right walls solidly)
  hCyl(root, [0, 2.26, 0], 1.23, 1.22, 0.32, m.primary, hd, 32, 12);
  hCyl(root, [0, 2.10, 0], 1.25, 1.25, 0.05, m.accent, hd, 32, 12);
  hCyl(root, [0, 2.43, 0], 1.26, 1.24, 0.055, m.accent, hd, 32, 12);
  if (finials && detail) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      hCyl(root, [Math.cos(a) * 1.18, 2.49, Math.sin(a) * 1.18], 0.014, 0.032, 0.09, m.accent, hd, 8, 5);
    }
  }

  // Rigged 4-wing revolving brass-and-glass cruciform door assembly (10 cm clear of drum walls!)
  const wings = createHingeOnFrame(root, 'RevolvingWings', localFrame({ x: 0, y: 0.05, z: 0 }), {
    axis: 'y',
    range: [0, 360],
  }).group;
  hCyl(wings, [0, 1.02, 0], 0.085, 0.085, 2.04, m.accent, hd, 16, 8);
  for (let i = 0; i < 4; i++) {
    const leaf = group(wings, '', [0, 0, 0]);
    leaf.rotation.y = (i * Math.PI) / 2;
    // Lower brass kickplate, top rail, outer stile, glazed center pane, twin push bars
    hBox(leaf, [0.54, 0.14, 0], [0.92, 0.24, 0.044], m.accent, hd, 0.006);
    hBox(leaf, [0.54, 1.98, 0], [0.92, 0.09, 0.044], m.accent, hd, 0.006);
    hBox(leaf, [0.98, 1.02, 0], [0.055, 2.00, 0.048], m.accent, hd, 0.006);
    box(leaf, [0.54, 1.09, 0], [0.84, 1.66, 0.016], m.glass);
    if (detail) {
      for (const sz of [-0.045, 0.045]) {
        const bar = hCyl(leaf, [0.56, 1.02, sz], 0.01, 0.01, 0.72, m.accent, hd, 10, 6);
        bar.rotation.z = Math.PI / 2;
      }
    }
  }
  mergeStaticParts(wings, { tone: 0.16, seed: 402 });

  // Detachable front ribbed architectural threshold mat seated cleanly outside circular plinth
  const matG = group(root, 'EntryMat', [0, 0, 0]);
  hBox(matG, [0, 0.018, 1.42], [0.96, 0.022, 0.42], m.metalDark, hd, 0.007);
  if (detail) {
    for (let i = -3; i <= 3; i++) {
      box(matG, [0, 0.031, 1.42 + i * 0.05], [0.88, 0.006, 0.022], m.woodDark);
    }
  }
  mergeStaticParts(matG, { tone: 0.2, seed: 403 });

  finalizeHotelModel(root, ['RevolvingWings', 'EntryMat'], tone, 401);
  root.animations = [
    makeClip(root, 'Door Revolve', 4.4, [
      { node: 'RevolvingWings', prop: 'rotation', axis: 'y', values: [0, 180, 360] },
    ]),
  ];
}

/** HL-05: Art Deco Elevator Portal */
export function buildArtDecoElevatorPortal(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('art-deco-elevator-portal', p, rawParams, 'art-deco-emerald');
  const chevron = resolved.chevronTrim !== false;

  // Grounded marble threshold sill & solid deep portal surround (depth 0.62 m > 0.50)
  hBox(root, [0, 0.028, 0], [2.28, 0.056, 0.62], m.marble, hd, 0.01);
  // Solid rear shaft alcove panel so backToFrontRatio is balanced
  hBox(root, [0, 1.38, -0.24], [2.20, 2.66, 0.12], m.primary, hd, 0.01);
  // Stepped left & right architectural jamb piers (leaving hollow internal pockets behind front face)
  for (const s of [-1, 1]) {
    hBox(root, [s * 0.86, 1.24, 0.06], [0.52, 2.38, 0.48], m.primary, hd, 0.012);
    hBox(root, [s * 0.62, 1.12, 0.26], [0.09, 2.08, 0.10], m.marble, hd, 0.008);
    if (detail) {
      hBox(root, [s * 0.92, 1.24, 0.305], [0.055, 2.26, 0.02], m.accent, hd, 0.004);
    }
  }
  // Stepped Art Deco cornice lintel & semicircular brass dial housing
  hBox(root, [0, 2.40, 0.06], [2.24, 0.44, 0.52], m.primary, hd, 0.012);
  hBox(root, [0, 2.65, 0.07], [2.32, 0.09, 0.58], m.accent, hd, 0.012);
  hBox(root, [0, 2.20, 0.26], [1.34, 0.08, 0.14], m.accent, hd, 0.008);

  // Semicircular floor dial housing mounted cleanly at [0, 2.39, 0.32]
  const dialFace = hCyl(root, [0, 2.39, 0.32], 0.19, 0.19, 0.036, m.accent, hd, 20, 10);
  dialFace.rotation.x = Math.PI / 2;
  const dialInner = hCyl(root, [0, 2.39, 0.342], 0.155, 0.155, 0.012, m.linen, hd, 18, 8);
  dialInner.rotation.x = Math.PI / 2;

  // Rigged floor dial indicator needle
  const needle = createHingeOnFrame(root, 'FloorDialNeedle', localFrame({ x: 0, y: 2.39, z: 0.358 }), {
    axis: 'z',
    range: [-65, 65],
  }).group;
  hBox(needle, [0, 0.06, 0], [0.018, 0.13, 0.012], m.metalDark, hd, 0.003);
  hCyl(needle, [0, 0, 0], 0.024, 0.024, 0.018, m.accent, hd, 10, 6).rotation.x = Math.PI / 2;
  mergeStaticParts(needle, { tone: 0.15, seed: 502 });

  // Twin sliding elevator doors recessed in front of alcove wall
  const buildDoorLeaf = (name: string, cx: number, seed: number) => {
    const g = group(root, name, [cx, 1.11, 0.09]);
    hBox(g, [0, 0, 0], [0.56, 2.10, 0.044], m.accent, hd, 0.008);
    hBox(g, [0, 0, 0.024], [0.46, 1.94, 0.012], m.metalDark, hd, 0.005);
    if (chevron && detail) {
      for (const dy of [-0.52, 0, 0.52]) {
        const barA = hBox(g, [-0.08, dy, 0.034], [0.22, 0.028, 0.01], m.accent, hd, 0.003);
        barA.rotation.z = 0.42;
        const barB = hBox(g, [0.08, dy, 0.034], [0.22, 0.028, 0.01], m.accent, hd, 0.003);
        barB.rotation.z = -0.42;
      }
    }
    mergeStaticParts(g, { tone: 0.18, seed });
  };
  buildDoorLeaf('LeftElevatorDoor', -0.285, 503);
  buildDoorLeaf('RightElevatorDoor', 0.285, 504);

  // Detachable hall call button plate on right jamb
  const plate = group(root, 'HallCallPlate', [0.80, 1.15, 0.308]);
  hBox(plate, [0, 0, 0], [0.14, 0.24, 0.022], m.accent, hd, 0.006);
  if (detail) {
    hCyl(plate, [0, 0.045, 0.016], 0.022, 0.022, 0.012, m.glow, hd, 10, 6).rotation.x = Math.PI / 2;
    hCyl(plate, [0, -0.045, 0.016], 0.022, 0.022, 0.012, m.chrome, hd, 10, 6).rotation.x = Math.PI / 2;
  }
  mergeStaticParts(plate, { tone: 0.16, seed: 505 });

  finalizeHotelModel(root, ['FloorDialNeedle', 'LeftElevatorDoor', 'RightElevatorDoor', 'HallCallPlate'], tone, 501);
  root.animations = [
    makeClip(root, 'Elevator Arrival', 3.6, [
      { node: 'FloorDialNeedle', prop: 'rotation', axis: 'z', values: [-55, 0, 48, 48, 0] },
      { node: 'LeftElevatorDoor', prop: 'position', axis: 'x', values: [0, 0, -0.44, -0.44, 0] },
      { node: 'RightElevatorDoor', prop: 'position', axis: 'x', values: [0, 0, 0.44, 0.44, 0] },
    ]),
  ];
}

/** HL-06: Velvet Rope Brass Stanchion */
export function buildVelvetRopeStanchion(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('velvet-rope-stanchion', p, rawParams, 'grand-heritage');
  const centerSign = resolved.centerSign !== false;

  // Gently curved 3-post VIP queue layout (total Z depth = 0.56 m > 0.50 studio minimum!)
  const posts: [number, number][] = [[-0.90, -0.10], [0, 0.10], [0.90, -0.10]];
  for (const [px, pz] of posts) {
    hCyl(root, [px, 0.014, pz], 0.175, 0.18, 0.028, m.metalDark, hd, 20, 8);
    hCyl(root, [px, 0.05, pz], 0.14, 0.172, 0.048, m.accent, hd, 20, 8);
    hCyl(root, [px, 0.49, pz], 0.024, 0.028, 0.84, m.accent, hd, 14, 7);
    hCyl(root, [px, 0.88, pz], 0.042, 0.042, 0.032, m.accent, hd, 14, 7);
    hSphere(root, [px, 0.95, pz], 0.072, m.accent, hd);
  }

  // Two gently swaying catenary velvet ropes linking posts
  const addRope = (name: string, a: [number, number], b: [number, number], seed: number) => {
    const mx = (a[0] + b[0]) * 0.5;
    const mz = (a[1] + b[1]) * 0.5;
    const pivot = createHingeOnFrame(root, name, localFrame({ x: mx, y: 0.88, z: mz }), {
      axis: 'x',
      range: [-12, 12],
    }).group;
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const pts: Point[] = [];
    const steps = hd ? 10 : 5;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const sag = Math.sin(t * Math.PI) * 0.24;
      pts.push([(t - 0.5) * dx * 0.92, -sag, (t - 0.5) * dz * 0.92]);
    }
    hTubePath(pivot, pts, 0.024, m.primary, hd);
    for (const endPt of [pts[0], pts[pts.length - 1]]) {
      if (endPt) hCyl(pivot, endPt, 0.028, 0.028, 0.055, m.accent, hd, 10, 6);
    }
    mergeStaticParts(pivot, { tone: 0.2, seed });
  };
  addRope('LeftRope', [-0.90, -0.10], [0, 0.10], 602);
  addRope('RightRope', [0, 0.10], [0.90, -0.10], 603);

  // Detachable center placard sign frame seated cleanly on center stanchion crown
  const placard = group(root, 'CenterPlacard', [0, 0.97, 0.10]);
  hCyl(placard, [0, 0.03, 0], 0.018, 0.024, 0.06, m.accent, hd, 10, 6);
  if (centerSign) {
    hBox(placard, [0, 0.16, 0], [0.34, 0.22, 0.028], m.accent, hd, 0.008);
    hBox(placard, [0, 0.16, 0], [0.29, 0.17, 0.034], m.metalDark, hd, 0.004);
    if (detail) {
      box(placard, [0, 0.18, 0.02], [0.18, 0.018, 0.006], m.linen);
      box(placard, [0, 0.135, 0.02], [0.12, 0.012, 0.006], m.accent);
    }
  } else {
    hSphere(placard, [0, 0.08, 0], 0.06, m.accent, hd);
  }
  mergeStaticParts(placard, { tone: 0.18, seed: 604 });

  finalizeHotelModel(root, ['LeftRope', 'RightRope', 'CenterPlacard'], tone, 601);
  root.animations = [
    makeClip(root, 'Rope Sway', 3.0, [
      { node: 'LeftRope', prop: 'rotation', axis: 'x', values: [0, 9, -9, 0] },
      { node: 'RightRope', prop: 'rotation', axis: 'x', values: [0, -9, 9, 0] },
    ]),
  ];
}

/** HL-07: Tiered Marble Lobby Fountain */
export function buildTieredMarbleFountain(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveLobby('tiered-marble-fountain', p, rawParams, 'coastal-resort');
  const upperTier = resolved.upperTier !== false;

  // Grounded octagonal travertine lower basin with hollow coping rim revealing turquoise water pool
  hCyl(root, [0, 0.06, 0], 1.04, 1.08, 0.12, m.primary, hd, 8, 8);
  hCyl(root, [0, 0.23, 0], 0.96, 1.00, 0.24, m.primary, hd, 8, 8);
  hArcSlab(root, { yBottom: 0.35, height: 0.08, innerR: 0.82, outerR: 1.02, startAngle: 0, endAngle: Math.PI * 2, mat: m.marble, hd, segs: 8 });
  hCyl(root, [0, 0.375, 0], 0.85, 0.85, 0.04, m.water, hd, 20, 8);

  // Fluted central pedestal + middle catch bowl with visible water surface
  hCyl(root, [0, 0.72, 0], 0.22, 0.30, 0.72, m.primary, hd, 16, 8);
  hCyl(root, [0, 0.44, 0], 0.34, 0.36, 0.06, m.accent, hd, 16, 8);
  hCyl(root, [0, 1.07, 0], 0.62, 0.26, 0.20, m.primary, hd, 20, 8);
  hArcSlab(root, { yBottom: 1.17, height: 0.065, innerR: 0.50, outerR: 0.65, startAngle: 0, endAngle: Math.PI * 2, mat: m.marble, hd, segs: hd ? 20 : 10 });
  hCyl(root, [0, 1.195, 0], 0.53, 0.53, 0.036, m.water, hd, 18, 8);

  if (detail) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      hCyl(root, [Math.cos(a) * 0.26, 0.72, Math.sin(a) * 0.26], 0.022, 0.026, 0.56, m.marble, hd, 8, 5);
    }
  }

  let apexY = 1.23;
  if (upperTier) {
    hCyl(root, [0, 1.38, 0], 0.13, 0.18, 0.34, m.primary, hd, 14, 7);
    hCyl(root, [0, 1.55, 0], 0.36, 0.15, 0.13, m.primary, hd, 18, 8);
    hArcSlab(root, { yBottom: 1.615, height: 0.048, innerR: 0.27, outerR: 0.38, startAngle: 0, endAngle: Math.PI * 2, mat: m.marble, hd, segs: hd ? 18 : 8 });
    hCyl(root, [0, 1.635, 0], 0.295, 0.295, 0.028, m.water, hd, 16, 8);
    apexY = 1.66;
  }

  // Rigged shimmering water streams & concentric pool ripples
  const waterRig = createHingeOnFrame(root, 'WaterRipples', localFrame({ x: 0, y: 0.39, z: 0 }), {
    axis: 'y',
    range: [0, 360],
  }).group;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const pts: Point[] = [
      [Math.cos(a) * 0.55, 0.79, Math.sin(a) * 0.55],
      [Math.cos(a) * 0.72, 0.52, Math.sin(a) * 0.72],
      [Math.cos(a) * 0.76, 0.02, Math.sin(a) * 0.76],
    ];
    hTubePath(waterRig, pts, 0.018, m.water, hd);
  }
  mergeStaticParts(waterRig, { tone: 0.12, seed: 702 });

  // Detachable sculpted brass finial spout nozzle at apex
  const finial = group(root, 'FinialSpout', [0, apexY, 0]);
  hCyl(finial, [0, 0.05, 0], 0.07, 0.10, 0.10, m.accent, hd, 14, 7);
  hSphere(finial, [0, 0.14, 0], [0.10, 0.13, 0.10], m.accent, hd);
  hCyl(finial, [0, 0.22, 0], 0.02, 0.036, 0.06, m.accent, hd, 10, 6);
  mergeStaticParts(finial, { tone: 0.16, seed: 703 });

  finalizeHotelModel(root, ['WaterRipples', 'FinialSpout'], tone, 701);
  root.animations = [
    makeClip(root, 'Water Flow', 3.6, [
      { node: 'WaterRipples', prop: 'rotation', axis: 'y', values: [0, 180, 360] },
    ]),
  ];
}
