import type * as T from 'three';
import { AnimationClip } from 'three';
import {
  amberBeacon, box, caster, collar, cyl, dome, fastener, group, HPI, kbox, khose,
  kstrut, lampMat, matteMat, orb, pushHandle, rotationTrack, shell, spinTrack,
  sprayBottle, torus, wedgePrism, wheel,
} from './airport-janitor-ops-kit';
import type { Finish } from './airport-janitor-ops-kit';

export function janitorHousekeepingCart(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'CartChassis');
  for (const sx of [-1, 1]) {
    wheel(b, [sx * 0.42, 0.12, -0.26], 0.12, 0.065, p);
    caster(b, sx * 0.3, 0.78, 0.065, 0.16, p);
  }
  cyl(b, [0, 0.12, -0.26], 0.022, 0.022, 0.82, p.dark, p.hd, 'x', 8);
  shell(b, [0, 0.2, 0.14], [0.78, 0.08, 1.56], p.primary, 0.16);
  // Front mop-bucket platform rim (+Z)
  kbox(b, [0, 0.27, 0.89], [0.74, 0.075, 0.055], p.dark, p.hd);
  for (const sx of [-0.36, 0.36]) kbox(b, [sx, 0.27, 0.64], [0.055, 0.075, 0.54], p.dark, p.hd);
  // Three-shelf cabinet uprights & shelves
  for (const sx of [-0.33, 0.33]) {
    for (const sz of [-0.3, 0.32]) kbox(b, [sx, 0.71, sz], [0.065, 0.94, 0.065], p.dark, p.hd);
    kbox(b, [sx, 0.72, 0.01], [0.036, 0.84, 0.58], p.primary, p.hd);
  }
  kbox(b, [0, 0.72, -0.31], [0.64, 0.88, 0.04], p.primary, p.hd);
  kbox(b, [0, 0.68, 0.01], [0.64, 0.055, 0.6], p.primary, p.hd);
  shell(b, [0, 1.16, 0.01], [0.76, 0.07, 0.72], p.primary, 0.14);
  for (const sx of [-0.36, 0.36]) kbox(b, [sx, 1.21, 0.01], [0.04, 0.06, 0.68], p.dark, p.hd);
  kbox(b, [0, 1.21, 0.34], [0.72, 0.06, 0.04], p.dark, p.hd);
  kbox(b, [0, 1.21, -0.32], [0.72, 0.06, 0.04], p.dark, p.hd);
  // Rear vinyl refuse bag seated flush on rear support tray and wrapped cleanly onto hanger rails
  kbox(b, [0, 0.26, -0.59], [0.62, 0.055, 0.5], p.dark, p.hd);
  for (const sx of [-0.29, 0.29]) kstrut(b, [sx, 1.12, -0.32], [sx, 1.12, -0.84], 0.022, p.dark, p.hd);
  pushHandle(b, [0, 1.12, -0.84], 0.58, -0.1, 0.02, p.alloy, p.tire, p.hd);
  shell(b, [0, 0.7, -0.59], [0.56, 0.84, 0.45], p.accent, 0.18);
  kbox(b, [0, 1.11, -0.59], [0.6, 0.055, 0.5], p.dark, p.hd);
  kbox(b, [0, 0.7, -0.822], [0.045, 0.68, 0.022], p.dark, p.hd);
  // Side broom clips embedded solidly in right side wall + raised broom clearing blue base deck
  for (const y of [0.58, 1.04]) kbox(b, [0.37, y, 0.08], [0.09, 0.045, 0.065], p.dark, p.hd);
  cyl(b, [0.425, 0.89, 0.08], 0.018, 0.018, 1.12, p.alloy, p.hd, 'y', 8);
  kbox(b, [0.43, 0.315, 0.08], [0.08, 0.13, 0.28], p.tire, p.hd);
  // Left-side mounted inspection checklist clipboard embedded cleanly into left side wall
  kbox(b, [-0.352, 0.92, 0.02], [0.06, 0.052, 0.085], p.dark, p.hd);
  kbox(b, [-0.365, 0.74, 0.02], [0.044, 0.34, 0.24], p.edge, p.hd);
  box(b, [-0.39, 0.73, 0.02], [0.012, 0.26, 0.18], p.stencil);
  // Hinged BagLid (pivots at front edge of bag frame, opens cleanly upward +X)
  const lid = group(root, 'BagLid', [0, 1.13, -0.36]);
  cyl(lid, [0, 0, 0], 0.026, 0.026, 0.54, p.dark, p.hd, 'x', 8);
  shell(lid, [0, 0.032, -0.24], [0.6, 0.055, 0.5], p.primary, 0.18);
  kbox(lid, [0, 0.066, -0.44], [0.22, 0.028, 0.045], p.accent, p.hd);
  // Detachable supply bottles & cleaning caddy atop top shelf
  const sup = group(root, 'SupplyBottles', [0, 1.195, 0.02]);
  kbox(sup, [0, 0.035, 0], [0.56, 0.07, 0.44], p.edge, p.hd);
  sprayBottle(sup, -0.16, 0.065, 0.08, matteMat('#2a86b5', 0.65), p);
  sprayBottle(sup, 0, 0.065, 0.08, matteMat('#3ca36e', 0.65), p);
  sprayBottle(sup, 0.16, 0.065, 0.08, p.accent, p);
  kbox(sup, [-0.1, 0.1, -0.11], [0.24, 0.07, 0.16], p.stencil, p.hd);
  kbox(sup, [0.14, 0.115, -0.11], [0.16, 0.1, 0.16], matteMat('#d96846', 0.74), p.hd);
  if (detail) {
    for (const sx of [-0.38, 0.38]) for (const sz of [-0.6, 0.88]) cyl(b, [sx, 0.2, sz], 0.05, 0.05, 0.05, p.tire, p.hd, 'y', 8);
    for (const z of [0.48, 0.62, 0.76]) box(b, [0, 0.248, z], [0.56, 0.016, 0.04], p.dark);
    kbox(b, [0, 0.94, -0.84], [0.055, 0.07, 0.025], p.alloy, p.hd);
    if (p.hd) for (const sx of [-0.28, 0.28]) fastener(b, [sx, 1.245, 0.34], p, 0.02);
  }
  root.animations = [new AnimationClip('Lift refuse bag lid', 2.8, [
    rotationTrack('BagLid', 'x', [0, 0.75, 1.9, 2.8], [0, 1.25, 1.25, 0]),
  ])];
}

export function mopWringerBucket(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'BucketBody');
  for (const sx of [-0.25, 0.25]) for (const sz of [-0.29, 0.29]) caster(b, sx, sz, 0.065, 0.16, p);
  shell(b, [0, 0.22, 0], [0.66, 0.14, 0.76], p.primary, 0.2);
  // Open-top molded yellow bucket walls + interior wash water
  kbox(b, [0, 0.5, 0.34], [0.64, 0.46, 0.065], p.primary, p.hd);
  kbox(b, [0, 0.54, -0.34], [0.64, 0.54, 0.065], p.primary, p.hd);
  for (const sx of [-0.3, 0.3]) kbox(b, [sx, 0.52, 0], [0.065, 0.5, 0.74], p.primary, p.hd);
  for (const sz of [-0.35, 0.35]) kbox(b, [0, 0.75, sz], [0.7, 0.055, 0.085], p.primary, p.hd);
  for (const sx of [-0.32, 0.32]) kbox(b, [sx, 0.75, 0], [0.085, 0.055, 0.74], p.primary, p.hd);
  kbox(b, [0, 0.48, 0.02], [0.52, 0.05, 0.58], p.optic, p.hd);
  // Rear side-press wringer housing
  shell(b, [0, 0.88, -0.2], [0.54, 0.32, 0.34], p.accent, 0.16);
  kbox(b, [0, 1.06, -0.2], [0.48, 0.06, 0.3], p.accent, p.hd);
  kbox(b, [0, 1.08, -0.2], [0.36, 0.04, 0.2], p.inset, p.hd);
  for (const sx of [-0.29, 0.29]) cyl(b, [sx, 0.88, -0.2], 0.065, 0.065, 0.06, p.dark, p.hd, 'x', 10);
  // Front pouring handle bail
  kstrut(b, [-0.18, 0.26, 0.39], [0.18, 0.26, 0.39], 0.018, p.alloy, p.hd);
  for (const sx of [-0.18, 0.18]) kstrut(b, [sx, 0.26, 0.35], [sx, 0.26, 0.39], 0.018, p.alloy, p.hd);
  // Rigged WringerLever on right exterior axle (coaxial rod + grip + knob)
  const lever = group(root, 'WringerLever', [0.32, 0.88, -0.2]);
  cyl(lever, [-0.015, 0, 0], 0.048, 0.048, 0.06, p.alloy, p.hd, 'x', 10);
  const leverRod = group(lever, 'LeverShaft', [0, 0, 0]);
  leverRod.rotation.z = -0.078;
  cyl(leverRod, [0, 0.23, 0], 0.02, 0.02, 0.46, p.alloy, p.hd, 'y', 10);
  cyl(leverRod, [0, 0.5, 0], 0.036, 0.036, 0.19, p.dark, p.hd, 'y', 10);
  orb(leverRod, [0, 0.6, 0], 0.038, p.accent, p.hd);
  // Detachable industrial cotton mop resting in front-left clip (coaxial shaft + dark grip)
  const mop = group(root, 'CottonMop', [-0.12, 0.42, 0.12]);
  for (const [ox, oz] of [[-0.06, 0.04], [0.06, 0.04], [0, -0.05], [-0.04, -0.03], [0.05, -0.02]] as const) {
    cyl(mop, [ox, 0.06, oz], 0.042, 0.052, 0.18, p.stencil, p.hd, 'y', 8);
  }
  kbox(mop, [0, 0.17, 0], [0.15, 0.07, 0.08], p.accent, p.hd);
  const mopShaft = group(mop, 'MopShaft', [0, 0.18, 0]);
  mopShaft.rotation.set(0.125, 0, 0.084);
  cyl(mopShaft, [0, 0.48, 0], 0.022, 0.022, 0.96, matteMat('#b68652', 0.78), p.hd, 'y', 10);
  cyl(mopShaft, [0, 0.96, 0], 0.028, 0.028, 0.13, p.dark, p.hd, 'y', 10);
  if (detail) {
    const warnRed = matteMat('#c9332b', 0.82);
    for (const sx of [-0.345, 0.345]) {
      kbox(b, [sx, 0.5, 0.04], [0.024, 0.24, 0.28], p.accent, p.hd);
      kbox(b, [sx + Math.sign(sx) * 0.015, 0.5, 0.04], [0.014, 0.16, 0.18], p.stencil, p.hd);
      const tri = wedgePrism(b, [sx + Math.sign(sx) * 0.025, 0.46, 0.04], 0.01, 0.11, 0.12, warnRed, p.hd);
      if (sx < 0) tri.rotation.y = Math.PI;
    }
    for (const sx of [-0.31, 0.31]) for (const sz of [-0.36, 0.36]) cyl(b, [sx, 0.2, sz], 0.055, 0.055, 0.06, p.tire, p.hd, 'y', 8);
    if (p.hd) for (const sx of [-0.2, 0.2]) fastener(b, [sx, 0.9, -0.375], p, 0.02).rotation.x = -HPI;
  }
  root.animations = [new AnimationClip('Press wringer lever', 2.4, [
    rotationTrack('WringerLever', 'x', [0, 0.65, 1.6, 2.4], [0, 0.85, 0.85, 0]),
  ])];
}

export function wetFloorAFrameSign(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'SignFront');
  const redWarn = matteMat('#c9332b', 0.84);
  const addSlippingIcon = (parent: T.Object3D, signZ: 1 | -1) => {
    const zTri = signZ * 0.036;
    const zIn = signZ * 0.049;
    const zFig = signZ * 0.064;
    const tri = wedgePrism(parent, [0, -0.82, zTri], 0.022, 0.36, 0.42, redWarn, p.hd);
    tri.rotation.y = signZ * HPI;
    const innerTri = wedgePrism(parent, [0, -0.79, zIn], 0.016, 0.26, 0.3, p.primary, p.hd);
    innerTri.rotation.y = signZ * HPI;
    orb(parent, [signZ * 0.04, -0.63, zFig], 0.026, p.accent, p.hd);
    kstrut(parent, [signZ * 0.02, -0.66, zFig], [signZ * -0.03, -0.74, zFig], 0.013, p.accent, p.hd);
    kstrut(parent, [signZ * 0.0, -0.69, zFig], [signZ * 0.075, -0.695, zFig], 0.01, p.accent, p.hd);
    kstrut(parent, [signZ * 0.0, -0.69, zFig], [signZ * -0.06, -0.66, zFig], 0.01, p.accent, p.hd);
    kstrut(parent, [signZ * -0.03, -0.74, zFig], [signZ * 0.06, -0.785, zFig], 0.011, p.accent, p.hd);
    kstrut(parent, [signZ * -0.03, -0.74, zFig], [signZ * -0.09, -0.795, zFig], 0.011, p.accent, p.hd);
  };
  // Top hinge spine bar connecting front & back panels
  cyl(b, [0, 1.24, 0], 0.036, 0.036, 0.72, p.accent, p.hd, 'x', 10);
  // Tilted front board with level floor-seated rubber feet (minY = 0)
  const front = group(b, 'FrontPanel', [0, 1.24, 0.024]);
  front.rotation.x = -0.27;
  kbox(front, [0, -0.06, 0], [0.74, 0.12, 0.05], p.primary, p.hd);
  for (const sx of [-0.28, 0.28]) kbox(front, [sx, -0.18, 0], [0.18, 0.14, 0.05], p.primary, p.hd);
  kbox(front, [0, -0.73, 0], [0.74, 0.98, 0.048], p.primary, p.hd);
  for (const sx of [-0.28, 0.28]) {
    const foot = kbox(front, [sx, -1.2555, 0], [0.14, 0.06, 0.08], p.tire, p.hd);
    foot.rotation.x = 0.27;
  }
  kbox(front, [0, -0.35, 0.034], [0.6, 0.11, 0.022], p.accent, p.hd);
  kbox(front, [0, -0.35, 0.049], [0.46, 0.042, 0.014], p.primary, p.hd);
  addSlippingIcon(front, 1);
  kbox(front, [0, -0.94, 0.034], [0.56, 0.09, 0.022], p.accent, p.hd);
  kbox(front, [0, -1.07, 0.034], [0.46, 0.06, 0.022], p.accent, p.hd);
  // Rigged BackLeg (identity rest rotation on rigged node; tilt on child group, mirrored caution icon)
  const back = group(root, 'BackLeg', [0, 1.24, -0.024]);
  cyl(back, [0, 0, 0.02], 0.032, 0.032, 0.62, p.dark, p.hd, 'x', 8);
  const bt = group(back, 'BackBoardTilt', [0, 0, 0]);
  bt.rotation.x = 0.27;
  kbox(bt, [0, -0.06, 0], [0.74, 0.12, 0.05], p.primary, p.hd);
  for (const sx of [-0.28, 0.28]) kbox(bt, [sx, -0.18, 0], [0.18, 0.14, 0.05], p.primary, p.hd);
  kbox(bt, [0, -0.73, 0], [0.74, 0.98, 0.048], p.primary, p.hd);
  for (const sx of [-0.28, 0.28]) {
    const foot = kbox(bt, [sx, -1.2555, 0], [0.14, 0.06, 0.08], p.tire, p.hd);
    foot.rotation.x = -0.27;
  }
  kbox(bt, [0, -0.35, -0.034], [0.6, 0.11, 0.022], p.accent, p.hd);
  kbox(bt, [0, -0.35, -0.049], [0.46, 0.042, 0.014], p.primary, p.hd);
  addSlippingIcon(bt, -1);
  kbox(bt, [0, -0.94, -0.034], [0.56, 0.09, 0.022], p.accent, p.hd);
  kbox(bt, [0, -1.07, -0.034], [0.46, 0.06, 0.022], p.accent, p.hd);
  // Detachable clip-on warning flasher atop spine
  const flasher = group(root, 'ClipOnFlasher', [0, 1.24, 0]);
  kbox(flasher, [0, 0.02, 0], [0.16, 0.075, 0.11], p.dark, p.hd);
  amberBeacon(flasher, [0, 0.055, 0], 0.065, p);
  if (detail) {
    for (const sx of [-0.37, 0.37]) {
      kbox(front, [sx, -0.68, 0], [0.018, 0.075, 0.056], p.dark, p.hd);
      kbox(bt, [sx, -0.68, 0], [0.018, 0.075, 0.056], p.dark, p.hd);
    }
    for (const sx of [-0.3, 0.3]) cyl(front, [sx, -0.06, 0.028], 0.02, 0.02, 0.024, p.alloy, p.hd, 'z', 8);
    if (p.hd) for (const sx of [-0.24, 0.24]) fastener(b, [sx, 1.275, 0], p, 0.02);
  }
  root.animations = [new AnimationClip('Spread A-frame leg', 2.8, [
    rotationTrack('BackLeg', 'x', [0, 0.75, 1.9, 2.8], [0, 0.34, 0.34, 0]),
  ])];
}

export function rideOnFloorScrubber(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'ScrubberBody');
  // Drive wheels & front steerable wheel
  for (const sx of [-0.46, 0.46]) wheel(b, [sx, 0.2, -0.46], 0.2, 0.14, p, p.accent);
  wheel(b, [0, 0.16, 0.72], 0.16, 0.12, p);
  // Lower steel chassis & raised scrub-deck apron (strictly y >= 0.19 above brushes)
  kbox(b, [0, 0.3, 0.08], [0.88, 0.16, 1.62], p.dark, p.hd);
  shell(b, [0, 0.23, 0.2], [1.14, 0.09, 0.62], p.dark, 0.24);
  for (const sx of [-0.57, 0.57]) cyl(b, [sx, 0.23, 0.2], 0.055, 0.055, 0.118, p.accent, p.hd, 'y', 10);
  // Main blue solution/recovery tank body & top access cap
  shell(b, [0, 0.68, -0.26], [0.94, 0.64, 1.04], p.primary, 0.22);
  kbox(b, [0, 1.02, -0.44], [0.76, 0.075, 0.56], p.dark, p.hd);
  // Front operator nose, bumper & headlights
  shell(b, [0, 0.66, 0.72], [0.82, 0.6, 0.42], p.primary, 0.22);
  kbox(b, [0, 0.34, 0.94], [0.86, 0.12, 0.14], p.accent, p.hd);
  const headLamp = lampMat('#fff6cc', '#ffe588', 0.62);
  for (const sx of [-0.26, 0.26]) {
    cyl(b, [sx, 0.76, 0.935], 0.062, 0.068, 0.04, p.dark, p.hd, 'z', 10);
    orb(b, [sx, 0.76, 0.955], 0.046, headLamp, p.hd, [1, 1, 0.45]);
  }
  // Operator seat & armrests
  kbox(b, [0, 1.04, -0.02], [0.54, 0.1, 0.48], p.dark, p.hd);
  kbox(b, [0, 1.28, -0.22], [0.52, 0.42, 0.11], p.dark, p.hd);
  for (const sx of [-0.28, 0.28]) kbox(b, [sx, 1.18, -0.06], [0.065, 0.055, 0.34], p.tire, p.hd);
  // Tilted steering column & wheel
  kstrut(b, [0, 0.88, 0.64], [0, 1.14, 0.48], 0.036, p.dark, p.hd);
  const sw = group(b, 'WheelRim', [0, 1.16, 0.47]);
  sw.rotation.x = 0.65;
  torus(sw, [0, 0, 0], 0.16, 0.022, p.tire, p.hd);
  cyl(sw, [0, 0, 0], 0.048, 0.048, 0.045, p.accent, p.hd, 'z', 8);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    kstrut(sw, [0, 0, 0], [Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0], 0.015, p.alloy, p.hd);
  }
  // Rear warning beacon pole
  cyl(b, [-0.36, 1.2, -0.68], 0.024, 0.028, 0.44, p.alloy, p.hd, 'y', 8);
  amberBeacon(b, [-0.36, 1.4, -0.68], 0.072, p);
  // Twin rotary scrub deck brushes (both cleanly below apron y <= 0.14)
  const buildBrush = (name: string, bx: number) => {
    const br = group(root, name, [bx, 0.14, 0.2]);
    cyl(br, [0, 0.06, 0], 0.042, 0.042, 0.14, p.alloy, p.hd, 'y', 8);
    cyl(br, [0, -0.02, 0], 0.23, 0.23, 0.045, p.dark, p.hd, 'y', 12);
    cyl(br, [0, -0.085, 0], 0.24, 0.24, 0.095, p.accent, p.hd, 'y', 12);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      kbox(br, [Math.cos(a) * 0.18, -0.085, Math.sin(a) * 0.18], [0.06, 0.09, 0.06], p.tire, p.hd);
    }
  };
  buildBrush('ScrubBrush', -0.28);
  buildBrush('ScrubBrushAux', 0.28);
  // Detachable curved rear vacuum squeegee tail
  const sq = group(root, 'SqueegeeTail', [0, 0.16, -0.82]);
  for (const sx of [-0.22, 0.22]) kstrut(sq, [sx, 0.14, 0.08], [sx, -0.04, -0.12], 0.022, p.alloy, p.hd);
  shell(sq, [0, -0.06, -0.14], [1.08, 0.09, 0.12], p.alloy, 0.18);
  kbox(sq, [0, -0.125, -0.15], [1.04, 0.06, 0.04], p.tire, p.hd);
  khose(sq, [[0, -0.02, -0.14], [0, 0.24, -0.2], [0.16, 0.56, -0.06], [0.14, 0.72, 0.12]], 0.034, p.tire, p.hd);
  if (detail) {
    for (const sx of [-0.485, 0.485]) kbox(b, [sx, 0.7, -0.24], [0.022, 0.12, 0.74], p.accent, p.hd);
    kbox(b, [0, 0.96, 0.62], [0.36, 0.08, 0.14], p.dark, p.hd);
    kbox(b, [0.12, 0.39, 0.4], [0.12, 0.04, 0.18], p.tire, p.hd);
    if (p.hd) for (const sx of [-0.34, 0.34]) fastener(b, [sx, 1.06, -0.44], p, 0.022);
  }
  root.animations = [new AnimationClip('Spin scrub brushes', 2.0, [
    spinTrack('ScrubBrush', 'y', 2.0, 1),
    spinTrack('ScrubBrushAux', 'y', 2.0, -1),
  ])];
}

export function walkBehindFloorBuffer(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'BufferChassis');
  // Wide circular skirt shroud (strictly y >= 0.145) & rubber perimeter bumper
  cyl(b, [0, 0.21, 0.08], 0.36, 0.39, 0.11, p.primary, p.hd, 'y', 14);
  torus(b, [0, 0.19, 0.08], 0.395, 0.028, p.tire, p.hd).rotation.x = HPI;
  // Finned electric motor drum atop deck
  cyl(b, [0, 0.4, 0.08], 0.19, 0.2, 0.28, p.primary, p.hd, 'y', 12);
  dome(b, [0, 0.54, 0.08], 0.19, 0.075, 0.19, p.dark, p.hd);
  cyl(b, [0.2, 0.41, 0.08], 0.048, 0.048, 0.16, p.dark, p.hd, 'y', 8);
  // Twin rear transport wheels grounded at y = 0
  kbox(b, [0, 0.235, -0.26], [0.46, 0.11, 0.2], p.dark, p.hd);
  cyl(b, [0, 0.13, -0.34], 0.022, 0.022, 0.56, p.alloy, p.hd, 'x', 8);
  for (const sx of [-0.26, 0.26]) wheel(b, [sx, 0.13, -0.34], 0.13, 0.065, p);
  // Tilted T-handle pole & ergonomic switch head
  kstrut(b, [0, 0.26, -0.26], [0, 1.38, -0.74], 0.03, p.alloy, p.hd);
  shell(b, [0, 1.38, -0.74], [0.22, 0.14, 0.14], p.dark, 0.2);
  cyl(b, [0, 1.4, -0.74], 0.024, 0.024, 0.64, p.alloy, p.hd, 'x', 8);
  for (const sx of [-0.25, 0.25]) {
    cyl(b, [sx, 1.4, -0.74], 0.034, 0.034, 0.2, p.accent, p.hd, 'x', 8);
    kstrut(b, [Math.sign(sx) * 0.1, 1.36, -0.74], [sx, 1.33, -0.74], 0.012, p.alloy, p.hd);
    kstrut(b, [sx, 1.33, -0.74], [sx, 1.4, -0.74], 0.012, p.alloy, p.hd);
  }
  // Mid-shaft solution tank bottle
  shell(b, [0, 0.88, -0.44], [0.24, 0.34, 0.18], p.stencil, 0.22);
  cyl(b, [0, 1.07, -0.44], 0.034, 0.034, 0.05, p.accent, p.hd, 'y', 8);
  khose(b, [[0, 0.72, -0.44], [0, 0.5, -0.34], [0, 0.26, -0.14]], 0.016, p.tire, p.hd);
  // Rigged spinning BuffPad cleanly below shroud (world y = 0.005 .. 0.125)
  const pad = group(root, 'BuffPad', [0, 0.14, 0.08]);
  cyl(pad, [0, 0.06, 0], 0.048, 0.048, 0.14, p.alloy, p.hd, 'y', 8);
  cyl(pad, [0, -0.025, 0], 0.34, 0.34, 0.04, p.dark, p.hd, 'y', 14);
  cyl(pad, [0, -0.085, 0], 0.36, 0.36, 0.095, p.accent, p.hd, 'y', 14);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    kbox(pad, [Math.cos(a) * 0.3, -0.085, Math.sin(a) * 0.3], [0.07, 0.08, 0.05], p.primary, p.hd);
  }
  // Detachable coiled power cord on rear handle hooks
  const cord = group(root, 'PowerCordReel', [0, 0.96, -0.62]);
  for (const sy of [-0.14, 0.14]) kbox(cord, [0, sy, 0.04], [0.06, 0.032, 0.12], p.dark, p.hd);
  const loop = torus(cord, [0, 0, -0.02], 0.15, 0.024, p.tire, p.hd);
  loop.scale.set(0.62, 1.12, 1);
  kbox(cord, [0.09, -0.12, -0.02], [0.045, 0.075, 0.045], p.accent, p.hd);
  if (detail) {
    for (const y of [0.32, 0.4, 0.48]) collar(b, [0, y, 0.08], 0.215, 0.022, 0.026, p.edge, p.hd);
    kbox(b, [0, 0.88, -0.52], [0.28, 0.045, 0.05], p.dark, p.hd);
    if (p.hd) fastener(b, [0, 0.62, 0.08], p, 0.024);
  }
  root.animations = [new AnimationClip('Spin buffing pad', 1.8, [spinTrack('BuffPad', 'y', 1.8, 1)])];
}

export function commercialBackpackVacDock(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'ChargingDock');
  // Grounded weighted charging base plinth & battery bay
  shell(b, [0, 0.06, 0], [0.84, 0.12, 0.74], p.dark, 0.18);
  shell(b, [0, 0.17, -0.14], [0.56, 0.14, 0.32], p.edge, 0.16);
  kbox(b, [0, 0.18, 0.03], [0.22, 0.045, 0.025], lampMat('#22c55e', '#16a34a', 0.65), p.hd);
  // Upright dock mast & cradle
  for (const sx of [-0.2, 0.2]) cyl(b, [sx, 0.76, -0.24], 0.026, 0.028, 1.28, p.alloy, p.hd, 'y', 8);
  kbox(b, [0, 1.36, -0.24], [0.48, 0.065, 0.07], p.dark, p.hd);
  kbox(b, [0, 0.52, -0.1], [0.46, 0.07, 0.32], p.dark, p.hd);
  kbox(b, [0, 0.94, -0.18], [0.44, 0.56, 0.06], p.tire, p.hd);
  // Backpack vacuum HEPA canister
  cyl(b, [0, 0.86, 0.04], 0.185, 0.175, 0.66, p.primary, p.hd, 'y', 12);
  collar(b, [0, 0.56, 0.04], 0.195, 0.03, 0.07, p.dark, p.hd);
  dome(b, [0, 1.2, 0.04], 0.19, 0.095, 0.19, p.accent, p.hd);
  for (const sx of [-0.19, 0.19]) kbox(b, [sx, 1.15, 0.04], [0.038, 0.1, 0.055], p.dark, p.hd);
  cyl(b, [0, 1.31, 0.04], 0.048, 0.052, 0.08, p.dark, p.hd, 'y', 8);
  // Padded shoulder harness straps
  for (const sx of [-0.12, 0.12]) {
    khose(b, [[sx, 1.16, -0.12], [sx * 1.2, 0.92, -0.22], [sx * 1.15, 0.62, -0.16]], 0.032, p.dark, p.hd);
  }
  // Coiled flexible suction hose arcing to right wand holster
  khose(b, [[0, 1.34, 0.04], [0.22, 1.36, 0.06], [0.34, 1.04, 0.08], [0.33, 0.52, 0.11]], 0.03, p.tire, p.hd);
  kbox(b, [0.31, 0.24, 0.11], [0.16, 0.08, 0.12], p.accent, p.hd);
  // Rigged VacWand pivoted at lower right holster socket (tilts cleanly outward +X)
  const wand = group(root, 'VacWand', [0.34, 0.24, 0.11]);
  cyl(wand, [0, 0, 0], 0.04, 0.04, 0.09, p.dark, p.hd, 'y', 8);
  cyl(wand, [0, 0.62, 0], 0.024, 0.026, 1.24, p.alloy, p.hd, 'y', 8);
  cyl(wand, [0, 1.18, 0], 0.034, 0.034, 0.16, p.accent, p.hd, 'y', 8);
  shell(wand, [0, -0.11, 0.03], [0.12, 0.07, 0.34], p.dark, 0.18);
  kbox(wand, [0, -0.14, 0.03], [0.1, 0.03, 0.3], p.accent, p.hd);
  // Detachable left-side nozzle tool caddy
  const caddy = group(root, 'ToolCaddy', [-0.31, 0.72, -0.08]);
  kbox(caddy, [0.06, 0, -0.12], [0.14, 0.07, 0.08], p.dark, p.hd);
  shell(caddy, [0, 0, 0], [0.14, 0.16, 0.28], p.accent, 0.18);
  cyl(caddy, [0, 0.18, -0.06], 0.02, 0.032, 0.28, p.dark, p.hd, 'y', 8);
  cyl(caddy, [0, 0.15, 0.07], 0.044, 0.034, 0.14, p.tire, p.hd, 'y', 8);
  if (detail) {
    for (const y of [0.72, 0.88, 1.04]) collar(b, [0, y, 0.04], 0.194, 0.018, 0.025, p.edge, p.hd);
    kbox(b, [0, 0.135, 0.28], [0.56, 0.035, 0.045], p.accent, p.hd);
    if (p.hd) for (const sx of [-0.32, 0.32]) fastener(b, [sx, 0.125, 0.28], p, 0.022);
  }
  root.animations = [new AnimationClip('Pivot vacuum wand', 2.6, [
    rotationTrack('VacWand', 'z', [0, 0.7, 1.8, 2.6], [0, -0.5, -0.5, 0]),
  ])];
}

export function terminalTrashRecyclingBin(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'RecyclingStation');
  const compostMat = matteMat('#2f7a4e', 0.72);
  const wasteMat = matteMat('#3c434a', 0.74);
  // Heavy grounded plinth
  shell(b, [0, 0.06, 0], [1.94, 0.12, 0.78], p.dark, 0.14);
  // Left & center solid stream cabinets
  kbox(b, [-0.31, 0.59, -0.01], [1.22, 0.94, 0.68], p.primary, p.hd);
  // Right stream cabinet shell with real open front cavity behind ServiceDoor
  kbox(b, [0.61, 0.59, -0.29], [0.62, 0.94, 0.12], p.primary, p.hd);
  kbox(b, [0.89, 0.59, -0.01], [0.065, 0.94, 0.68], p.primary, p.hd);
  kbox(b, [0.61, 1.03, -0.01], [0.62, 0.065, 0.68], p.primary, p.hd);
  kbox(b, [0.61, 0.16, -0.01], [0.62, 0.08, 0.68], p.primary, p.hd);
  kbox(b, [0.61, 0.59, -0.22], [0.52, 0.82, 0.035], p.inset, p.hd);
  // Vertical stream divider pilasters
  for (const sx of [-0.92, -0.31, 0.31, 0.92]) kbox(b, [sx, 0.59, 0], [0.065, 0.96, 0.72], p.dark, p.hd);
  // Three color-coded stream drop hoods atop cabinet
  const streams = [
    { x: -0.61, mat: wasteMat, round: false },
    { x: 0, mat: p.accent, round: true },
    { x: 0.61, mat: compostMat, round: false },
  ] as const;
  for (const s of streams) {
    shell(b, [s.x, 1.15, -0.01], [0.56, 0.18, 0.66], s.mat, 0.18);
    if (s.round) {
      for (const ox of [-0.11, 0.11]) cyl(b, [s.x + ox, 1.245, 0.06], 0.072, 0.072, 0.024, p.inset, p.hd, 'y', 10);
    } else {
      kbox(b, [s.x, 1.245, 0.06], [0.34, 0.024, 0.18], p.inset, p.hd);
    }
  }
  // Front color accent stripes on left & center bays (separated >= 10 mm)
  kbox(b, [-0.61, 0.88, 0.35], [0.46, 0.12, 0.028], wasteMat, p.hd);
  kbox(b, [0, 0.88, 0.35], [0.46, 0.12, 0.028], p.accent, p.hd);
  // Rigged hinged ServiceDoor on right bay (hinged left, swings outward -Y)
  const door = group(root, 'ServiceDoor', [0.33, 0.59, 0.34]);
  for (const sy of [-0.3, 0.3]) cyl(door, [0, sy, -0.01], 0.022, 0.022, 0.08, p.alloy, p.hd, 'y', 8);
  kbox(door, [0.28, 0, 0.01], [0.54, 0.86, 0.048], p.primary, p.hd);
  kbox(door, [0.28, 0.29, 0.044], [0.44, 0.12, 0.024], compostMat, p.hd);
  kbox(door, [0.49, 0.02, 0.048], [0.036, 0.18, 0.034], p.alloy, p.hd);
  // Detachable rear top three-stream icon header rail
  const hdr = group(root, 'StreamSignHeader', [0, 1.24, -0.26]);
  for (const sx of [-0.72, 0, 0.72]) cyl(hdr, [sx, 0.05, 0], 0.026, 0.026, 0.12, p.dark, p.hd, 'y', 8);
  kbox(hdr, [0, 0.14, 0], [1.84, 0.16, 0.05], p.dark, p.hd);
  for (const s of streams) {
    kbox(hdr, [s.x, 0.14, 0.034], [0.5, 0.11, 0.02], s.mat, p.hd);
    kbox(hdr, [s.x, 0.14, 0.048], [0.34, 0.04, 0.012], p.stencil, p.hd);
  }
  if (detail) {
    for (const sx of [-0.61, 0]) {
      kbox(b, [sx, 0.88, 0.37], [0.3, 0.04, 0.016], p.stencil, p.hd);
      kbox(b, [sx, 0.34, -0.36], [0.38, 0.045, 0.024], p.dark, p.hd);
    }
    for (const sx of [-0.96, 0.96]) kbox(b, [sx, 0.76, 0], [0.032, 0.05, 0.24], p.alloy, p.hd);
    if (p.hd) for (const sx of [-0.84, 0.84]) fastener(b, [sx, 0.16, 0.35], p, 0.022).rotation.x = HPI;
  }
  root.animations = [new AnimationClip('Open service door', 2.8, [
    rotationTrack('ServiceDoor', 'y', [0, 0.8, 1.9, 2.8], [0, -1.35, -1.35, 0]),
  ])];
}
