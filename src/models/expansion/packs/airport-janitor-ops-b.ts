import type * as T from 'three';
import { AnimationClip } from 'three';
import {
  box, caster, collar, cyl, fastener, group, HPI, kbox, khose, kstrut, lampMat,
  matteMat, orb, pushHandle, rotationTrack, safetyCone, shell, slideTrack, torus, wheel,
} from './airport-janitor-ops-kit';
import type { Finish } from './airport-janitor-ops-kit';

export function restroomSupplyTrolley(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'SupplyTrolley');
  for (const sx of [-0.28, 0.28]) for (const sz of [-0.46, 0.46]) caster(b, sx, sz, 0.065, 0.16, p);
  shell(b, [0, 0.2, 0], [0.74, 0.08, 1.18], p.primary, 0.16);
  // Corner frame posts, side rails & middle/top shelves
  for (const sx of [-0.32, 0.32]) {
    for (const sz of [-0.5, 0.5]) kbox(b, [sx, 0.62, sz], [0.055, 0.84, 0.055], p.dark, p.hd);
    for (const y of [0.42, 0.78]) kstrut(b, [sx, y, -0.5], [sx, y, 0.5], 0.018, p.alloy, p.hd);
  }
  kbox(b, [0, 0.6, 0], [0.64, 0.05, 1.02], p.primary, p.hd);
  shell(b, [0, 0.98, 0], [0.74, 0.06, 1.08], p.primary, 0.14);
  pushHandle(b, [0, 1.05, -0.52], 0.62, -0.12, 0.022, p.alloy, p.tire, p.hd);
  // Lower shelf soap jugs & boxed tissue cartons
  const jugMat = matteMat('#dbe6eb', 0.72);
  for (const sz of [-0.3, 0, 0.3]) {
    shell(b, [-0.15, 0.38, sz], [0.2, 0.26, 0.18], jugMat, 0.22);
    cyl(b, [-0.15, 0.53, sz], 0.032, 0.036, 0.055, p.accent, p.hd, 'y', 8);
    kbox(b, [-0.15, 0.38, sz + 0.098], [0.12, 0.12, 0.016], p.accent, p.hd);
  }
  for (let i = 0; i < 3; i++) {
    kbox(b, [0.16, 0.29 + i * 0.095, -0.16], [0.22, 0.088, 0.32], i % 2 === 0 ? p.stencil : p.accent, p.hd);
    kbox(b, [0.16, 0.29 + i * 0.095, 0.22], [0.22, 0.088, 0.32], i % 2 === 0 ? p.accent : p.stencil, p.hd);
  }
  // Upper open-top chemical lockbox cavity
  kbox(b, [0, 1.03, 0], [0.58, 0.035, 0.72], p.inset, p.hd);
  for (const sx of [-0.31, 0.31]) kbox(b, [sx, 1.12, 0], [0.055, 0.22, 0.78], p.accent, p.hd);
  for (const sz of [-0.37, 0.37]) kbox(b, [0, 1.12, sz], [0.64, 0.22, 0.055], p.accent, p.hd);
  // Rigged hinged TopLid on rear lockbox rim (opens cleanly upward -X)
  const lid = group(root, 'TopLid', [0, 1.23, -0.37]);
  cyl(lid, [0, 0, 0], 0.024, 0.024, 0.56, p.dark, p.hd, 'x', 8);
  shell(lid, [0, 0.03, 0.37], [0.68, 0.055, 0.8], p.primary, 0.18);
  kbox(lid, [0, 0.03, 0.78], [0.16, 0.055, 0.04], p.alloy, p.hd);
  kbox(lid, [0, 0.068, 0.68], [0.32, 0.025, 0.04], p.accent, p.hd);
  // Detachable stacked jumbo paper-towel rolls on middle shelf
  const rolls = group(root, 'PaperRollStack', [0, 0.625, 0]);
  for (const sx of [-0.15, 0.15]) {
    for (const sz of [-0.32, 0, 0.32]) {
      cyl(rolls, [sx, 0.145, sz], 0.125, 0.125, 0.28, p.stencil, p.hd, 'y', 12);
      cyl(rolls, [sx, 0.145, sz], 0.042, 0.042, 0.296, p.dark, p.hd, 'y', 8);
    }
  }
  if (detail) {
    for (const sx of [-0.36, 0.36]) for (const sz of [-0.56, 0.56]) cyl(b, [sx, 0.2, sz], 0.05, 0.05, 0.055, p.tire, p.hd, 'y', 8);
    kbox(b, [0.35, 1.12, 0], [0.025, 0.1, 0.28], p.stencil, p.hd);
    if (p.hd) for (const sx of [-0.26, 0.26]) fastener(b, [sx, 1.12, 0.405], p, 0.02).rotation.x = HPI;
  }
  root.animations = [new AnimationClip('Lift lockbox lid', 2.8, [
    rotationTrack('TopLid', 'x', [0, 0.75, 1.9, 2.8], [0, -1.35, -1.35, 0]),
  ])];
}

export function spillResponseCaddy(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'SpillCart');
  // Rugged rear wheels & grounded front skid feet
  for (const sx of [-0.38, 0.38]) {
    wheel(b, [sx, 0.16, -0.26], 0.16, 0.09, p, p.accent);
    kbox(b, [sx * 0.68, 0.04, 0.36], [0.1, 0.08, 0.14], p.tire, p.hd);
  }
  cyl(b, [0, 0.16, -0.26], 0.024, 0.024, 0.78, p.dark, p.hd, 'x', 8);
  shell(b, [0, 0.14, 0.06], [0.72, 0.09, 0.88], p.dark, 0.16);
  // Rear tubular hand-truck uprights (set back at z = -0.42 clear of lid hinge)
  for (const sx of [-0.24, 0.24]) {
    kstrut(b, [sx, 0.16, -0.34], [sx, 1.28, -0.42], 0.024, p.dark, p.hd);
    kstrut(b, [sx, 0.64, -0.38], [sx, 0.64, -0.28], 0.02, p.dark, p.hd);
  }
  cyl(b, [0, 1.28, -0.42], 0.026, 0.026, 0.5, p.dark, p.hd, 'x', 8);
  cyl(b, [0, 1.28, -0.42], 0.036, 0.036, 0.34, p.tire, p.hd, 'x', 8);
  kbox(b, [0, 0.64, -0.38], [0.5, 0.055, 0.045], p.dark, p.hd);
  // Ribbed hazard yellow salvage overpack drum
  cyl(b, [0, 0.58, -0.04], 0.29, 0.26, 0.82, p.primary, p.hd, 'y', 14);
  for (const y of [0.36, 0.76]) collar(b, [0, y, -0.04], 0.305, 0.028, 0.06, p.accent, p.hd);
  cyl(b, [0, 0.99, -0.04], 0.25, 0.25, 0.03, p.inset, p.hd, 'y', 12);
  // Front hazard diamond placard (proud >= 10 mm)
  const plaque = kbox(b, [0, 0.58, 0.265], [0.22, 0.22, 0.03], p.accent, p.hd);
  plaque.rotation.z = Math.PI / 4;
  const innerPlaque = kbox(b, [0, 0.58, 0.282], [0.13, 0.13, 0.016], p.stencil, p.hd);
  innerPlaque.rotation.z = Math.PI / 4;
  // Right-side clipped scoop shovel
  for (const y of [0.5, 0.84]) kbox(b, [0.33, y, -0.08], [0.1, 0.045, 0.06], p.dark, p.hd);
  cyl(b, [0.37, 0.78, -0.08], 0.018, 0.018, 0.84, p.alloy, p.hd, 'y', 8);
  kbox(b, [0.37, 0.29, -0.08], [0.055, 0.24, 0.2], p.accent, p.hd);
  kbox(b, [0.37, 1.22, -0.08], [0.045, 0.08, 0.13], p.dark, p.hd);
  // Left-side absorbent pad pouch
  kbox(b, [-0.33, 0.62, -0.06], [0.1, 0.38, 0.3], p.dark, p.hd);
  kbox(b, [-0.35, 0.66, -0.06], [0.075, 0.34, 0.24], p.stencil, p.hd);
  // Rigged DrumLid hinged at rear drum rim (swings cleanly upward -X)
  const lid = group(root, 'DrumLid', [0, 1.0, -0.34]);
  kbox(lid, [0, 0, -0.01], [0.18, 0.055, 0.075], p.dark, p.hd);
  cyl(lid, [0, 0.04, 0.3], 0.31, 0.315, 0.075, p.accent, p.hd, 'y', 14);
  cyl(lid, [0, 0.084, 0.3], 0.22, 0.23, 0.025, p.primary, p.hd, 'y', 12);
  kbox(lid, [0, 0.04, 0.625], [0.12, 0.07, 0.04], p.alloy, p.hd);
  // Detachable pair of front warning cones on front shelf
  const cones = group(root, 'MiniWarningCones', [0, 0.185, 0.36]);
  for (const sx of [-0.16, 0.16]) safetyCone(cones, sx, 0, 0, 0.34, 0.11, p, p.accent);
  if (detail) {
    for (const sz of [-0.36, 0.48]) kbox(b, [0, 0.14, sz], [0.64, 0.04, 0.032], p.accent, p.hd);
    kbox(b, [0, 0.96, -0.37], [0.46, 0.04, 0.035], p.edge, p.hd);
    if (p.hd) for (const sx of [-0.24, 0.24]) fastener(b, [sx, 0.64, -0.405], p, 0.02).rotation.x = -HPI;
  }
  root.animations = [new AnimationClip('Open spill drum lid', 2.8, [
    rotationTrack('DrumLid', 'x', [0, 0.75, 1.9, 2.8], [0, -1.28, -1.28, 0]),
  ])];
}

export function windowCleaningLiftCart(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'GlassCart');
  for (const sx of [-0.38, 0.38]) wheel(b, [sx, 0.14, -0.34], 0.14, 0.08, p);
  for (const sx of [-0.28, 0.28]) caster(b, sx, 0.44, 0.065, 0.16, p);
  cyl(b, [0, 0.14, -0.34], 0.022, 0.022, 0.74, p.dark, p.hd, 'x', 8);
  shell(b, [0, 0.2, 0.04], [0.78, 0.08, 1.12], p.dark, 0.16);
  // Rear tubular uprights & push handle
  for (const sx of [-0.32, 0.32]) kbox(b, [sx, 0.64, -0.42], [0.05, 0.86, 0.05], p.dark, p.hd);
  kbox(b, [0, 0.98, -0.42], [0.68, 0.055, 0.055], p.dark, p.hd);
  pushHandle(b, [0, 1.04, -0.42], 0.62, -0.14, 0.022, p.alloy, p.tire, p.hd);
  // Pure-water DI tank & twin resin filter canisters
  shell(b, [0, 0.62, -0.08], [0.58, 0.74, 0.6], p.primary, 0.22);
  cyl(b, [0, 1.01, -0.08], 0.085, 0.09, 0.065, p.dark, p.hd, 'y', 10);
  kbox(b, [0, 0.62, 0.23], [0.09, 0.46, 0.026], p.optic, p.hd);
  for (const sx of [-0.18, 0.04]) {
    cyl(b, [sx, 0.56, 0.38], 0.085, 0.085, 0.58, p.alloy, p.hd, 'y', 10);
    cyl(b, [sx, 0.86, 0.38], 0.092, 0.092, 0.055, p.dark, p.hd, 'y', 10);
  }
  shell(b, [-0.14, 0.32, 0.42], [0.34, 0.18, 0.24], p.dark, 0.16);
  // Left-side coiled hose reel
  cyl(b, [-0.36, 0.64, -0.08], 0.045, 0.045, 0.16, p.dark, p.hd, 'x', 8);
  for (const ox of [-0.42, -0.32]) cyl(b, [ox, 0.64, -0.08], 0.2, 0.2, 0.024, p.accent, p.hd, 'x', 12);
  cyl(b, [-0.37, 0.64, -0.08], 0.165, 0.165, 0.09, p.tire, p.hd, 'x', 12);
  // Front-right outer telescopic pole sleeve braced solidly to frame
  cyl(b, [0.3, 0.92, 0.38], 0.044, 0.048, 1.38, p.dark, p.hd, 'y', 10);
  collar(b, [0.3, 1.56, 0.38], 0.058, 0.022, 0.07, p.accent, p.hd);
  for (const y of [0.34, 0.78]) kstrut(b, [0.22, y, 0.18], [0.3, y, 0.38], 0.024, p.edge, p.hd);
  // Rigged sliding telescopic WaterPole (stays deeply seated inside sleeve at +0.48)
  const poleRest: [number, number, number] = [0.3, 1.15, 0.38];
  const pole = group(root, 'WaterPole', poleRest);
  cyl(pole, [0, 0.02, 0], 0.028, 0.03, 1.66, p.alloy, p.hd, 'y', 10);
  collar(pole, [0, 0.68, 0], 0.042, 0.016, 0.06, p.accent, p.hd);
  kstrut(pole, [0, 0.84, 0], [0, 0.94, 0.09], 0.02, p.dark, p.hd);
  kbox(pole, [0, 0.96, 0.13], [0.34, 0.065, 0.085], p.accent, p.hd);
  kbox(pole, [0, 0.96, 0.18], [0.32, 0.055, 0.04], p.tire, p.hd);
  // Detachable side squeegee utility tray
  const tray = group(root, 'SqueegeeTray', [0.38, 0.82, -0.1]);
  kbox(tray, [-0.05, 0, 0], [0.1, 0.06, 0.32], p.dark, p.hd);
  shell(tray, [0.02, 0, 0], [0.16, 0.12, 0.44], p.alloy, 0.16);
  for (const sz of [-0.1, 0.1]) {
    cyl(tray, [0.03, 0.14, sz], 0.016, 0.016, 0.22, p.dark, p.hd, 'y', 8);
    kbox(tray, [0.03, 0.24, sz], [0.045, 0.045, 0.22], p.accent, p.hd);
  }
  if (detail) {
    cyl(b, [-0.14, 0.42, 0.48], 0.042, 0.042, 0.03, p.stencil, p.hd, 'y', 10);
    for (const y of [0.46, 0.78]) kbox(b, [0, y, -0.39], [0.56, 0.04, 0.028], p.accent, p.hd);
    if (p.hd) for (const sx of [-0.32, 0.32]) fastener(b, [sx, 0.245, 0.52], p, 0.02);
  }
  root.animations = [new AnimationClip('Extend water-fed pole', 3.0, [
    slideTrack('WaterPole', poleRest, 1, [0, 0.9, 2.0, 3.0], [0, 0.46, 0.46, 0]),
  ])];
}

export function baggageSizerFrame(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'SizerFrame');
  // Grounded steel weight-base plinth + recessed carry-on weigh pad
  shell(b, [0, 0.055, 0], [0.96, 0.11, 0.72], p.dark, 0.16);
  shell(b, [0.15, 0.12, 0.03], [0.54, 0.04, 0.46], p.edge, 0.14);
  kbox(b, [0.15, 0.12, 0.31], [0.24, 0.04, 0.09], p.dark, p.hd);
  kbox(b, [0.15, 0.145, 0.31], [0.16, 0.016, 0.05], p.optic, p.hd);
  // Solid rear backing plate & corner tubular carry-on + personal-item cages
  kbox(b, [0, 0.54, -0.24], [0.9, 0.86, 0.048], p.primary, p.hd);
  kbox(b, [0, 0.68, -0.205], [0.76, 0.12, 0.024], p.accent, p.hd);
  const posts: [number, number, number][] = [
    [-0.43, 0.68, -0.22], [-0.43, 0.68, 0.22], [-0.14, 0.92, -0.22], [-0.14, 0.92, 0.24],
    [0.44, 0.92, -0.22], [0.44, 0.92, 0.24],
  ];
  for (const [px, topY, pz] of posts) {
    cyl(b, [px, (0.11 + topY) * 0.5, pz], 0.024, 0.026, topY - 0.11, p.primary, p.hd, 'y', 8);
    orb(b, [px, topY, pz], 0.03, p.accent, p.hd);
  }
  // Horizontal cage perimeter rails
  for (const y of [0.36, 0.68]) {
    kstrut(b, [-0.43, y, 0.22], [-0.14, y, 0.24], 0.018, p.primary, p.hd);
    kstrut(b, [-0.43, y, -0.22], [-0.43, y, 0.22], 0.018, p.primary, p.hd);
  }
  for (const y of [0.48, 0.92]) {
    kstrut(b, [-0.14, y, 0.24], [0.44, y, 0.24], 0.02, p.primary, p.hd);
    for (const sx of [-0.14, 0.44]) kstrut(b, [sx, y, -0.22], [sx, y, 0.24], 0.02, p.primary, p.hd);
  }
  kstrut(b, [-0.14, 0.92, -0.22], [0.44, 0.92, -0.22], 0.022, p.primary, p.hd);
  // Rigged top carry-on height gauge SizerFlap (hinged rear, flips upward -X)
  const flap = group(root, 'SizerFlap', [0.15, 0.92, -0.22]);
  for (const sx of [-0.2, 0.2]) {
    cyl(flap, [sx, 0, 0], 0.032, 0.032, 0.075, p.alloy, p.hd, 'x', 8);
    kstrut(flap, [sx, 0.025, 0], [sx, 0.025, 0.46], 0.018, p.alloy, p.hd);
  }
  kbox(flap, [0, 0.032, 0.46], [0.56, 0.055, 0.06], p.accent, p.hd);
  kbox(flap, [0, 0.032, 0.498], [0.38, 0.024, 0.018], p.stencil, p.hd);
  // Detachable upper airline dimension placard
  const sign = group(root, 'AirlinePlacard', [0, 0.95, -0.24]);
  for (const sx of [-0.32, 0.32]) cyl(sign, [sx, 0.16, 0], 0.024, 0.024, 0.36, p.alloy, p.hd, 'y', 8);
  kbox(sign, [0, 0.44, 0], [0.86, 0.48, 0.048], p.primary, p.hd);
  kbox(sign, [0, 0.59, 0.034], [0.76, 0.1, 0.02], p.accent, p.hd);
  kbox(sign, [0.14, 0.37, 0.034], [0.22, 0.24, 0.02], p.stencil, p.hd);
  kbox(sign, [-0.22, 0.34, 0.034], [0.18, 0.18, 0.02], p.stencil, p.hd);
  if (detail) {
    for (const sz of [-0.12, 0.04, 0.2]) box(b, [0.15, 0.145, sz], [0.42, 0.012, 0.035], p.tire);
    for (const y of [0.3, 0.46, 0.62, 0.78]) kbox(b, [0.46, y, 0.24], [0.03, 0.022, 0.032], p.stencil, p.hd);
    if (p.hd) for (const sx of [-0.38, 0.38]) fastener(b, [sx, 0.115, 0.28], p, 0.022);
  }
  root.animations = [new AnimationClip('Lift sizer gauge flap', 2.8, [
    rotationTrack('SizerFlap', 'x', [0, 0.75, 1.9, 2.8], [0, -1.2, -1.2, 0]),
  ])];
}

export function retractableStanchionPair(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'StanchionPair');
  for (const sx of [-0.78, 0.78]) {
    cyl(b, [sx, 0.02, 0], 0.31, 0.31, 0.04, p.tire, p.hd, 'y', 14);
    cyl(b, [sx, 0.068, 0], 0.24, 0.295, 0.064, p.primary, p.hd, 'y', 14);
    cyl(b, [sx, 0.12, 0], 0.082, 0.105, 0.055, p.dark, p.hd, 'y', 10);
    cyl(b, [sx, 0.56, 0], 0.044, 0.046, 0.88, p.primary, p.hd, 'y', 12);
    collar(b, [sx, 0.91, 0], 0.064, 0.02, 0.09, p.dark, p.hd);
  }
  // Taut retractable webbing belt barrier linking left & right posts
  kbox(b, [0, 0.91, 0], [1.48, 0.086, 0.022], p.accent, p.hd);
  kbox(b, [0, 0.91, 0], [1.44, 0.026, 0.036], p.stencil, p.hd);
  kbox(b, [0.71, 0.91, 0], [0.06, 0.105, 0.052], p.alloy, p.hd);
  kbox(b, [-0.71, 0.91, 0], [0.06, 0.105, 0.052], p.dark, p.hd);
  // Rigged swiveling BeltReel cassette head atop left post
  const reel = group(root, 'BeltReel', [-0.78, 0.99, 0]);
  cyl(reel, [0, 0.01, 0], 0.048, 0.048, 0.06, p.alloy, p.hd, 'y', 10);
  cyl(reel, [0, 0.065, 0], 0.064, 0.064, 0.095, p.dark, p.hd, 'y', 12);
  collar(reel, [0, 0.115, 0], 0.066, 0.02, 0.028, p.accent, p.hd);
  kbox(reel, [0.064, 0.065, 0], [0.055, 0.065, 0.045], p.accent, p.hd);
  cyl(reel, [0, 0.132, 0], 0.038, 0.042, 0.025, p.alloy, p.hd, 'y', 10);
  // Detachable queue direction sign frame atop right post
  const qsign = group(root, 'QueueSignFrame', [0.78, 0.99, 0]);
  cyl(qsign, [0, 0.045, 0], 0.054, 0.058, 0.1, p.dark, p.hd, 'y', 10);
  kbox(qsign, [0, 0.25, 0], [0.42, 0.31, 0.042], p.primary, p.hd);
  for (const sz of [-0.028, 0.028]) {
    kbox(qsign, [0, 0.25, sz], [0.35, 0.24, 0.014], p.stencil, p.hd);
    kbox(qsign, [0, 0.32, sz + Math.sign(sz) * 0.01], [0.31, 0.055, 0.012], p.accent, p.hd);
  }
  if (detail) {
    for (const sx of [-0.78, 0.78]) {
      collar(b, [sx, 0.34, 0], 0.056, 0.016, 0.036, p.accent, p.hd);
      for (const sz of [-0.065, 0.065]) kbox(b, [sx, 0.91, sz], [0.036, 0.065, 0.024], p.alloy, p.hd);
    }
    if (p.hd) for (const sx of [-0.78, 0.78]) fastener(b, [sx, 0.105, 0.16], p, 0.022);
  }
  root.animations = [new AnimationClip('Swivel belt cassette', 2.8, [
    rotationTrack('BeltReel', 'y', [0, 0.7, 1.4, 2.1, 2.8], [0, 0.75, 0, -0.75, 0]),
  ])];
}

export function gateBoardingPodium(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'BoardingDesk');
  shell(b, [0, 0.06, 0], [1.38, 0.12, 0.88], p.dark, 0.12);
  // Solid front passenger fascia & side walls with recessed agent drawer bay on -Z
  kbox(b, [0, 0.59, 0.19], [1.32, 0.94, 0.48], p.primary, p.hd);
  for (const sx of [-0.58, 0.58]) kbox(b, [sx, 0.59, -0.18], [0.16, 0.94, 0.38], p.primary, p.hd);
  kbox(b, [0, 0.34, -0.18], [1.04, 0.44, 0.34], p.dark, p.hd);
  kbox(b, [0, 0.76, -0.055], [0.96, 0.38, 0.03], p.inset, p.hd);
  // Front passenger architectural accent stripe & gate sign panel
  kbox(b, [0, 0.88, 0.445], [1.18, 0.14, 0.032], p.accent, p.hd);
  kbox(b, [0, 0.88, 0.47], [0.46, 0.07, 0.02], p.stencil, p.hd);
  kbox(b, [0, 0.52, 0.445], [0.96, 0.24, 0.026], p.dark, p.hd);
  // Broad laminate worktop counter
  shell(b, [0, 1.08, 0.02], [1.44, 0.075, 0.92], p.edge, 0.12);
  // Upper privacy hood along front (+Z) & side wings
  kbox(b, [0, 1.28, 0.4], [1.4, 0.34, 0.07], p.primary, p.hd);
  kbox(b, [0, 1.46, 0.4], [1.42, 0.045, 0.085], p.accent, p.hd);
  for (const sx of [-0.67, 0.67]) kbox(b, [sx, 1.26, 0.16], [0.065, 0.3, 0.46], p.primary, p.hd);
  // Dual agent monitors facing -Z + keyboard + passenger boarding-pass scanner
  for (const sx of [-0.27, 0.21]) {
    cyl(b, [sx, 1.16, 0.18], 0.032, 0.04, 0.12, p.dark, p.hd, 'y', 8);
    kbox(b, [sx, 1.28, 0.16], [0.4, 0.25, 0.048], p.dark, p.hd);
    kbox(b, [sx, 1.28, 0.128], [0.34, 0.19, 0.018], p.optic, p.hd);
  }
  kbox(b, [-0.04, 1.13, -0.14], [0.46, 0.032, 0.16], p.dark, p.hd);
  shell(b, [0.48, 1.15, 0.22], [0.22, 0.12, 0.22], p.dark, 0.18);
  kbox(b, [0.48, 1.215, 0.22], [0.14, 0.02, 0.14], lampMat('#22c55e', '#16a34a', 0.6), p.hd);
  // Rigged agent-side hinged DeskDrawer (bottom-hinged at -Z, tilts outward -X)
  const drw = group(root, 'DeskDrawer', [0, 0.58, -0.35]);
  cyl(drw, [0, 0, 0.015], 0.022, 0.022, 0.84, p.alloy, p.hd, 'x', 8);
  kbox(drw, [0, 0.18, -0.015], [0.88, 0.34, 0.048], p.primary, p.hd);
  kbox(drw, [0, 0.28, -0.052], [0.44, 0.038, 0.034], p.alloy, p.hd);
  kbox(drw, [0, 0.11, -0.048], [0.68, 0.055, 0.02], p.accent, p.hd);
  for (const sx of [-0.4, 0.4]) kbox(drw, [sx, 0.15, 0.08], [0.032, 0.24, 0.16], p.dark, p.hd);
  // Detachable PA announcement microphone handset on left wing
  const pa = group(root, 'PaHandset', [-0.71, 1.16, -0.06]);
  kbox(pa, [0.03, 0, 0], [0.06, 0.14, 0.1], p.dark, p.hd);
  shell(pa, [-0.03, 0.03, 0], [0.075, 0.22, 0.08], p.dark, 0.24);
  kbox(pa, [-0.075, 0.04, 0], [0.024, 0.08, 0.04], p.accent, p.hd);
  khose(pa, [[-0.02, -0.08, 0], [-0.04, -0.24, -0.04], [0.05, -0.28, -0.04]], 0.018, p.tire, p.hd);
  if (detail) {
    kbox(b, [0, 0.16, 0.455], [1.26, 0.055, 0.03], p.alloy, p.hd);
    kbox(b, [0, 1.32, 0.445], [0.74, 0.08, 0.024], p.optic, p.hd);
    if (p.hd) for (const sx of [-0.56, 0.56]) fastener(b, [sx, 1.46, 0.45], p, 0.022).rotation.x = HPI;
  }
  root.animations = [new AnimationClip('Tilt desk drawer', 2.8, [
    rotationTrack('DeskDrawer', 'x', [0, 0.75, 1.9, 2.8], [0, -0.8, -0.8, 0]),
  ])];
}

export function airportWheelchairAssist(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'WheelchairFrame');
  // Large spoked rear wheels grounded at y = 0 + outer hand push rims
  for (const sx of [-1, 1]) {
    const wx = sx * 0.39;
    const tr = torus(b, [wx, 0.325, -0.22], 0.295, 0.03, p.tire, p.hd);
    tr.rotation.y = HPI;
    const rim = torus(b, [wx + sx * 0.042, 0.325, -0.22], 0.235, 0.014, p.alloy, p.hd);
    rim.rotation.y = HPI;
    cyl(b, [wx, 0.325, -0.22], 0.055, 0.055, 0.08, p.dark, p.hd, 'x', 10);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      kstrut(b, [wx, 0.325, -0.22], [wx, 0.325 + Math.cos(a) * 0.28, -0.22 + Math.sin(a) * 0.28], 0.011, p.alloy, p.hd);
    }
    caster(b, sx * 0.3, 0.34, 0.095, 0.26, p);
    // Side tubular frame rails, front down-tubes & rear push handles
    kstrut(b, [sx * 0.31, 0.28, -0.24], [sx * 0.31, 0.28, 0.34], 0.022, p.alloy, p.hd);
    kstrut(b, [sx * 0.31, 0.56, -0.24], [sx * 0.31, 0.56, 0.34], 0.022, p.alloy, p.hd);
    kstrut(b, [sx * 0.31, 0.24, 0.34], [sx * 0.31, 0.56, 0.34], 0.022, p.alloy, p.hd);
    kstrut(b, [sx * 0.31, 0.28, -0.24], [sx * 0.31, 1.14, -0.24], 0.024, p.alloy, p.hd);
    kstrut(b, [sx * 0.31, 1.14, -0.24], [sx * 0.31, 1.16, -0.44], 0.022, p.alloy, p.hd);
    cyl(b, [sx * 0.31, 1.16, -0.4], 0.032, 0.032, 0.14, p.dark, p.hd, 'z', 8);
    kstrut(b, [sx * 0.31, 1.11, -0.35], [sx * 0.31, 1.1, -0.44], 0.014, p.accent, p.hd);
    // Armrests & supports
    kstrut(b, [sx * 0.33, 0.56, 0.26], [sx * 0.33, 0.78, 0.26], 0.018, p.dark, p.hd);
    kstrut(b, [sx * 0.33, 0.56, -0.22], [sx * 0.33, 0.78, -0.22], 0.018, p.dark, p.hd);
    kbox(b, [sx * 0.33, 0.79, 0.02], [0.07, 0.05, 0.54], p.dark, p.hd);
    // Rear anti-tip bar & wheel
    kstrut(b, [sx * 0.31, 0.28, -0.24], [sx * 0.28, 0.09, -0.44], 0.016, p.dark, p.hd);
    cyl(b, [sx * 0.28, 0.075, -0.44], 0.048, 0.048, 0.035, p.tire, p.hd, 'x', 8);
  }
  // Under-seat X-brace & axle bar
  cyl(b, [0, 0.325, -0.22], 0.02, 0.02, 0.78, p.dark, p.hd, 'x', 8);
  kstrut(b, [-0.3, 0.28, 0.06], [0.3, 0.56, 0.06], 0.018, p.edge, p.hd);
  kstrut(b, [0.3, 0.28, 0.06], [-0.3, 0.56, 0.06], 0.018, p.edge, p.hd);
  // Padded navy seat & backrest with high-vis airport assist stripes
  shell(b, [0, 0.58, 0.04], [0.58, 0.085, 0.56], p.primary, 0.2);
  shell(b, [0, 0.88, -0.24], [0.58, 0.52, 0.075], p.primary, 0.18);
  for (const sz of [-0.286, -0.194]) kbox(b, [0, 0.94, sz], [0.44, 0.08, 0.018], p.accent, p.hd);
  // Front lower hinge crossbar & rigged folding FootPlate (flips upward -X)
  cyl(b, [0, 0.22, 0.36], 0.022, 0.022, 0.62, p.alloy, p.hd, 'x', 8);
  const fp = group(root, 'FootPlate', [0, 0.22, 0.36]);
  for (const sx of [-0.22, 0.22]) cyl(fp, [sx, 0, 0], 0.03, 0.03, 0.065, p.dark, p.hd, 'x', 8);
  kbox(fp, [0, 0, 0.14], [0.54, 0.044, 0.24], p.dark, p.hd);
  kbox(fp, [0, 0.008, 0.268], [0.52, 0.036, 0.024], p.accent, p.hd);
  // Detachable rear carry-on luggage basket
  const basket = group(root, 'LuggageBasket', [0, 0.66, -0.4]);
  for (const sx of [-0.24, 0.24]) kstrut(basket, [sx, 0.12, 0.14], [sx, 0.12, 0], 0.016, p.dark, p.hd);
  shell(basket, [0, 0, 0], [0.52, 0.26, 0.24], p.edge, 0.14);
  kbox(basket, [0, 0.06, -0.128], [0.42, 0.055, 0.02], p.accent, p.hd);
  if (detail) {
    kbox(b, [0, 0.38, 0.34], [0.62, 0.09, 0.024], p.dark, p.hd);
    for (const sx of [-0.34, 0.34]) kbox(b, [sx, 0.48, 0.08], [0.026, 0.14, 0.036], p.accent, p.hd);
    if (p.hd) for (const sx of [-0.18, 0.18]) fastener(fp, [sx, 0.025, 0.14], p, 0.018);
  }
  root.animations = [new AnimationClip('Fold footrest plate', 2.6, [
    rotationTrack('FootPlate', 'x', [0, 0.7, 1.8, 2.6], [0, -1.3, -1.3, 0]),
  ])];
}
