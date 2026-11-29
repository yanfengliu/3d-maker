import * as T from 'three';
import {
  addBackStand, addPlinth, band, box, coil, collar, cyl, group, hose, HPI, orb,
  rotationTrack, shell, solidLathe, strut, torus, tube, type Finish,
} from './airport-gear-handheld-kit';

export function buildHiVisRampSafetyVest(root: T.Group, p: Finish, detail: boolean) {
  const st = group(root, 'VestStand');
  addPlinth(st, p, detail, 0.88, 0.72, 0.11, 0.44);
  shell(st, [0, 0.92, 0], [0.58, 0.7, 0.28], p.dark, 0.34);
  tube(st, [0, 1.33, 0], 0.11, 0.13, 0.16, p.dark, 14);
  // High-visibility safety vest shell + shoulders
  shell(st, [0, 0.89, 0], [0.66, 0.64, 0.35], p.primary, 0.3);
  for (const sx of [-0.21, 0.21]) shell(st, [sx, 1.24, 0], [0.18, 0.11, 0.36], p.primary, 0.28);
  shell(st, [0, 0.565, 0], [0.68, 0.055, 0.37], p.accent, 0.28);
  // Twin silver reflective waist & chest stripes + vertical shoulder stripes
  for (const y of [0.71, 0.91]) shell(st, [0, y, 0], [0.695, 0.075, 0.382], p.alloy, 0.28);
  for (const sx of [-0.21, 0.21]) {
    box(st, [sx, 1.07, 0.188], [0.072, 0.34, 0.024], p.alloy);
    box(st, [sx, 1.07, -0.188], [0.072, 0.34, 0.024], p.alloy);
    box(st, [sx, 1.3, 0], [0.072, 0.024, 0.34], p.alloy);
    shell(st, [sx, 0.64, 0.194], [0.16, 0.13, 0.044], p.primary, 0.22);
    box(st, [sx, 0.71, 0.198], [0.165, 0.028, 0.046], p.accent);
  }
  box(st, [-0.19, 1.04, 0.204], [0.14, 0.11, 0.024], p.optic);
  const flap = group(root, 'FrontZipFlap', [0.072, 0.89, 0.194]);
  cyl(flap, [0, 0, 0], 0.016, 0.016, 0.54, p.accent, 'y', 10);
  shell(flap, [-0.072, 0, 0.022], [0.144, 0.54, 0.036], p.accent, 0.22);
  box(flap, [-0.105, 0.12, 0.046], [0.032, 0.075, 0.022], p.alloy);
  const clip = group(root, 'RadioClip', [0.22, 1.13, 0.205]);
  shell(clip, [0, 0, 0.015], [0.11, 0.14, 0.055], p.dark, 0.24);
  box(clip, [0, 0.02, 0.048], [0.072, 0.055, 0.02], p.accent);
  if (detail) {
    box(st, [0, 1.06, -0.202], [0.36, 0.085, 0.02], p.stencil);
    for (const sx of [-0.34, 0.34]) box(st, [sx, 1.06, 0], [0.026, 0.28, 0.18], p.accent);
  }
  root.animations = [new T.AnimationClip('Open vest zip flap', 2.8, [
    rotationTrack('FrontZipFlap', 'y', [0, 0.7, 1.9, 2.8], [0, 1.18, 1.18, 0]),
  ])];
}

export function buildAviationHeadsetRig(root: T.Group, p: Finish, detail: boolean) {
  const st = group(root, 'HeadsetStand');
  addBackStand(st, p, detail, 0.82, 0.74, 1.32, -0.22);
  shell(st, [0, 1.3, 0], [0.28, 0.06, 0.16], p.tire, 0.3);
  shell(st, [-0.24, 0.135, 0.14], [0.16, 0.06, 0.14], p.edge, 0.22);
  // Headband arch + padded crown cushion + Y-stirrups
  hose(st, [[-0.31, 0.84, -0.02], [-0.3, 1.14, -0.02], [-0.14, 1.29, -0.02], [0.14, 1.29, -0.02], [0.3, 1.14, -0.02], [0.31, 0.84, -0.02]], 0.018, p.alloy, p.hd);
  hose(st, [[-0.31, 0.84, 0.02], [-0.3, 1.14, 0.02], [-0.14, 1.29, 0.02], [0.14, 1.29, 0.02], [0.3, 1.14, 0.02], [0.31, 0.84, 0.02]], 0.018, p.alloy, p.hd);
  shell(st, [0, 1.27, 0], [0.36, 0.075, 0.13], p.tire, 0.36);
  box(st, [0, 1.315, 0], [0.18, 0.02, 0.075], p.accent);
  // Left and right domed noise-canceling earcups
  for (const s of [-1, 1]) {
    shell(st, [s * 0.32, 0.88, 0], [0.068, 0.14, 0.095], p.accent, 0.26);
    for (const sz of [-0.07, 0.07]) strut(st, [s * 0.32, 0.84, 0], [s * 0.31, 0.68, sz], 0.018, p.alloy, 10);
    orb(st, [s * 0.31, 0.68, 0], 0.155, p.primary, p.hd, [0.64, 1.14, 0.94]);
    const pad = torus(st, [s * 0.225, 0.68, 0], 0.125, 0.044, p.tire, p.hd);
    pad.rotation.y = HPI;
    pad.scale.set(1, 1.14, 1);
    cyl(st, [s * 0.245, 0.68, 0], 0.115, 0.115, 0.04, p.inset, 'x', 16);
  }
  cyl(st, [0.415, 0.64, 0.04], 0.036, 0.036, 0.045, p.accent, 'x', 14);
  const boom = group(root, 'MicBoom', [-0.34, 0.62, 0.05]);
  cyl(boom, [0, 0, 0], 0.036, 0.036, 0.055, p.accent, 'x', 12);
  hose(boom, [[-0.015, 0, 0], [-0.015, -0.04, 0.16], [0.06, -0.05, 0.32], [0.21, -0.03, 0.37]], 0.016, p.dark, p.hd);
  orb(boom, [0.23, -0.03, 0.37], 0.048, p.tire, p.hd, [1.22, 0.86, 0.86]);
  cyl(boom, [0.165, -0.035, 0.36], 0.026, 0.026, 0.036, p.accent, 'x', 12);
  const cable = group(root, 'CoiledCable', [-0.28, 0.51, 0]);
  tube(cable, [0, 0, 0], 0.026, 0.022, 0.08, p.dark, 10);
  coil(cable, [0, -0.03, 0], [0.04, -0.34, 0.12], 5, 0.032, 0.012, p.tire, p.hd);
  for (const sx of [-0.025, 0.025]) tube(cable, [0.04 + sx, -0.35, 0.14], 0.014, 0.014, 0.08, p.accent, 10);
  if (detail) {
    cyl(st, [0.405, 0.74, -0.04], 0.022, 0.022, 0.026, p.optic, 'x', 10);
    for (const s of [-1, 1]) collar(st, [s * 0.35, 0.68, 0], 0.095, 0.014, 0.024, p.accent, p.hd, 'x');
  }
  root.animations = [new T.AnimationClip('Swing aviation mic boom', 2.8, [
    rotationTrack('MicBoom', 'x', [0, 0.7, 1.4, 2.1, 2.8], [0, -0.86, 0.24, -0.52, 0]),
  ])];
}

export function buildAirlineCaptainCap(root: T.Group, p: Finish, detail: boolean) {
  const st = group(root, 'CaptainCapStand');
  addPlinth(st, p, detail, 0.82, 0.8, 0.12, 0.38);
  orb(st, [0, 0.56, 0], 0.28, p.edge, p.hd, [1, 0.84, 1.04]);
  // Officer hatband + flared peaked dress-navy crown
  tube(st, [0, 0.66, 0], 0.305, 0.305, 0.18, p.dark, 16);
  solidLathe(st, [0, 0.72, 0], [[0.3, 0], [0.33, 0.12], [0.4, 0.26], [0.41, 0.34], [0.36, 0.39]], p.primary, p.hd, 14);
  orb(st, [0, 0.94, 0.16], 0.24, p.primary, p.hd, [1.28, 0.72, 1.04]);
  // Curved glossy-satin visor bill with gold laurel trim
  const visor = shell(st, [0, 0.57, 0.29], [0.54, 0.056, 0.31], p.dark, 0.44);
  visor.rotation.x = 0.22;
  for (const s of [-1, 1]) {
    hose(st, [[s * 0.22, 0.59, 0.25], [s * 0.18, 0.565, 0.36], [s * 0.06, 0.545, 0.42]], 0.015, p.accent, p.hd);
    cyl(st, [s * 0.315, 0.65, 0.07], 0.028, 0.028, 0.028, p.accent, 'x', 10);
  }
  hose(st, [[-0.31, 0.65, 0.07], [-0.22, 0.65, 0.26], [0, 0.65, 0.325], [0.22, 0.65, 0.26], [0.31, 0.65, 0.07]], 0.02, p.accent, p.hd);
  const badge = group(root, 'CapBadge', [0, 0.86, 0.365]);
  cyl(badge, [0, 0, -0.015], 0.036, 0.036, 0.05, p.accent, 'z', 10);
  cyl(badge, [0, 0, 0.015], 0.068, 0.068, 0.036, p.accent, 'z', 12);
  orb(badge, [0, 0, 0.036], 0.038, p.optic, p.hd);
  for (const s of [-1, 1]) {
    shell(badge, [s * 0.125, 0.022, 0.02], [0.16, 0.04, 0.024], p.accent, 0.28).rotation.z = s * 0.16;
    shell(badge, [s * 0.11, -0.018, 0.02], [0.13, 0.032, 0.022], p.accent, 0.28).rotation.z = s * 0.08;
  }
  if (detail) {
    collar(st, [0, 0.74, 0], 0.316, 0.014, 0.024, p.accent, p.hd);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      box(st, [s * (0.09 + k * 0.048), 0.57 + k * 0.01, 0.4 - k * 0.036], [0.024, 0.022, 0.024], p.accent);
    }
  }
  root.animations = [new T.AnimationClip('Salute cap crest', 2.8, [
    rotationTrack('CapBadge', 'z', [0, 0.7, 1.4, 2.1, 2.8], [0, 0.32, 0, -0.32, 0]),
  ])];
}

export function buildJanitorUtilityBelt(root: T.Group, p: Finish, detail: boolean) {
  const st = group(root, 'UtilityBeltStand');
  addPlinth(st, p, detail, 0.84, 0.78, 0.12, 0.32);
  tube(st, [0, 0.66, 0], 0.31, 0.29, 0.44, p.dark, 14);
  collar(st, [0, 0.66, 0], 0.355, 0.052, 0.16, p.primary, p.hd);
  for (const y of [0.585, 0.735]) collar(st, [0, y, 0], 0.362, 0.014, 0.022, p.accent, p.hd);
  // Right-hip spray bottle holster
  collar(st, [0.4, 0.64, 0.02], 0.086, 0.02, 0.045, p.dark, p.hd);
  solidLathe(st, [0.4, 0.5, 0.02], [[0.068, 0], [0.07, 0.22], [0.032, 0.29]], p.optic, p.hd, 12);
  shell(st, [0.4, 0.82, 0.04], [0.07, 0.075, 0.14], p.accent, 0.26);
  // Left-hip rubber glove clip & folded gloves
  shell(st, [-0.38, 0.66, -0.04], [0.07, 0.11, 0.09], p.alloy, 0.22);
  shell(st, [-0.4, 0.54, -0.04], [0.09, 0.2, 0.14], p.accent, 0.32);
  // Rear microfiber cloth loop & scraper holster
  torus(st, [0.14, 0.62, -0.37], 0.052, 0.014, p.alloy, p.hd);
  shell(st, [0.14, 0.52, -0.39], [0.16, 0.22, 0.075], p.stencil, 0.28);
  shell(st, [-0.14, 0.64, -0.37], [0.14, 0.2, 0.085], p.primary, 0.22);
  box(st, [-0.14, 0.78, -0.37], [0.1, 0.1, 0.036], p.alloy);
  // Front-center stationary supply pouch body + hinged top flap
  shell(st, [0, 0.64, 0.365], [0.22, 0.2, 0.085], p.primary, 0.22);
  box(st, [0, 0.67, 0.404], [0.14, 0.11, 0.024], p.stencil);
  const pouch = group(root, 'CenterPouch', [0, 0.75, 0.4]);
  cyl(pouch, [0, 0, 0], 0.018, 0.018, 0.22, p.alloy, 'x', 10);
  shell(pouch, [0, -0.09, 0.03], [0.24, 0.18, 0.05], p.accent, 0.24);
  box(pouch, [0, -0.13, 0.062], [0.085, 0.055, 0.022], p.dark);
  const reel = group(root, 'KeyReel', [-0.31, 0.64, 0.24]);
  cyl(reel, [0, 0, 0], 0.068, 0.068, 0.048, p.alloy, 'z', 14);
  cyl(reel, [0, 0, 0.024], 0.044, 0.044, 0.016, p.dark, 'z', 12);
  torus(reel, [0, -0.09, 0], 0.04, 0.011, p.alloy, p.hd);
  for (const a of [-0.3, 0, 0.3]) {
    box(reel, [Math.sin(a) * 0.04, -0.16, 0.008], [0.026, 0.1, 0.014], p.accent).rotation.z = a;
  }
  if (detail) {
    for (const s of [-1, 1]) box(st, [s * 0.15, 0.88, 0], [0.075, 0.065, 0.075], p.accent);
    box(st, [0.26, 0.66, 0.28], [0.11, 0.095, 0.05], p.dark).rotation.y = 0.72;
  }
  root.animations = [new T.AnimationClip('Open utility pouch', 2.6, [
    rotationTrack('CenterPouch', 'x', [0, 0.65, 1.85, 2.6], [0, -1.25, -1.25, 0]),
  ])];
}

export function buildTravelSlingCrossbody(root: T.Group, p: Finish, detail: boolean) {
  const st = group(root, 'SlingStand');
  addPlinth(st, p, detail, 0.84, 0.74, 0.12, 0);
  for (const sx of [-0.22, 0.22]) {
    strut(st, [sx, 0.1, -0.22], [sx * 0.85, 1.22, -0.14], 0.028, p.edge, 10);
    strut(st, [sx, 0.1, 0.16], [sx * 0.85, 0.54, -0.16], 0.022, p.edge, 10);
  }
  strut(st, [-0.2, 1.22, -0.14], [0.2, 1.22, -0.14], 0.032, p.alloy, 10);
  // Teardrop anti-theft RFID crossbody sling bag
  shell(st, [0, 0.68, 0.05], [0.46, 0.66, 0.24], p.primary, 0.34);
  shell(st, [0, 1.04, 0.02], [0.26, 0.22, 0.18], p.primary, 0.36);
  shell(st, [0, 0.68, -0.085], [0.42, 0.58, 0.06], p.tire, 0.3);
  // Crossbody strap + quick-release buckle
  hose(st, [[0, 1.14, 0.02], [0.06, 1.25, -0.12], [0.24, 1.1, -0.14], [0.28, 0.72, -0.04], [0.22, 0.44, 0.06]], 0.032, p.dark, p.hd);
  shell(st, [0.27, 0.84, -0.06], [0.1, 0.16, 0.075], p.dark, 0.22);
  box(st, [0.27, 0.84, -0.015], [0.12, 0.055, 0.032], p.accent);
  // Side pocket + recessed front RFID passport pocket
  shell(st, [-0.25, 0.56, 0.04], [0.09, 0.34, 0.18], p.edge, 0.28);
  box(st, [0, 0.66, 0.175], [0.34, 0.32, 0.026], p.dark);
  box(st, [-0.04, 0.72, 0.188], [0.14, 0.16, 0.016], p.stencil);
  const flap = group(root, 'FrontFlap', [0, 0.86, 0.198]);
  cyl(flap, [0, 0, 0], 0.018, 0.018, 0.34, p.edge, 'x', 10);
  shell(flap, [0, -0.16, 0.028], [0.38, 0.32, 0.044], p.primary, 0.26);
  box(flap, [0, -0.24, 0.058], [0.26, 0.044, 0.02], p.accent);
  box(flap, [0, -0.08, 0.058], [0.1, 0.08, 0.02], p.alloy);
  const tag = group(root, 'LuggageTag', [-0.28, 0.78, 0.06]);
  torus(tag, [0.02, 0.06, 0], 0.036, 0.01, p.alloy, p.hd);
  shell(tag, [-0.02, -0.05, 0], [0.042, 0.16, 0.11], p.accent, 0.24);
  box(tag, [-0.046, -0.05, 0], [0.014, 0.1, 0.068], p.stencil);
  if (detail) {
    box(flap, [0, -0.08, 0.072], [0.045, 0.045, 0.012], p.optic);
    for (let i = 0; i < 4; i++) box(st, [0, 0.52 + i * 0.1, -0.12], [0.3, 0.022, 0.014], p.edge);
  }
  root.animations = [new T.AnimationClip('Lift sling passport flap', 2.6, [
    rotationTrack('FrontFlap', 'x', [0, 0.65, 1.85, 2.6], [0, -1.28, -1.28, 0]),
  ])];
}

export function buildSecurityBadgeLanyardRig(root: T.Group, p: Finish, detail: boolean) {
  const st = group(root, 'BadgeCollarStand');
  addPlinth(st, p, detail, 0.82, 0.72, 0.12, 0);
  tube(st, [0, 0.34, -0.02], 0.09, 0.12, 0.46, p.edge, 14);
  shell(st, [0, 0.72, 0], [0.64, 0.44, 0.3], p.dark, 0.36);
  solidLathe(st, [0, 0.9, 0], [[0.18, 0], [0.145, 0.14], [0.14, 0.28], [0.08, 0.34]], p.dark, p.hd, 18);
  // Woven airport authority SIDA neck lanyard draping smoothly around neck to chest clasp
  hose(st, [
    [0, 0.78, 0.21], [-0.14, 0.92, 0.17], [-0.17, 1.05, 0.0], [0, 1.07, -0.15],
    [0.17, 1.05, 0.0], [0.14, 0.92, 0.17], [0, 0.78, 0.21],
  ], 0.024, p.primary, p.hd);
  shell(st, [0, 1.07, -0.155], [0.1, 0.056, 0.048], p.accent, 0.24);
  shell(st, [0, 0.78, 0.215], [0.075, 0.068, 0.046], p.alloy, 0.22);
  torus(st, [0, 0.74, 0.235], 0.03, 0.01, p.alloy, p.hd);
  const reel = group(root, 'BadgeReel', [0, 0.74, 0.24]);
  cyl(reel, [0, -0.05, 0.022], 0.074, 0.074, 0.048, p.primary, 'z', 16);
  band(reel, [0, -0.05, 0.044], 0.068, 0.015, 0.022, p.accent, 'z');
  cyl(reel, [0, -0.05, 0.05], 0.03, 0.03, 0.018, p.alloy, 'z', 12);
  box(reel, [0, -0.15, 0.022], [0.05, 0.1, 0.022], p.tire);
  cyl(reel, [0, -0.15, 0.036], 0.018, 0.018, 0.018, p.alloy, 'z', 10);
  // Clear SIDA vertical credential sleeve + photo ID card
  shell(reel, [0, -0.37, 0.028], [0.27, 0.38, 0.036], p.optic, 0.14);
  box(reel, [0, -0.37, 0.046], [0.22, 0.32, 0.016], p.stencil);
  box(reel, [0, -0.25, 0.058], [0.21, 0.068, 0.014], p.accent);
  box(reel, [-0.045, -0.36, 0.058], [0.084, 0.1, 0.014], p.primary);
  const card = group(reel, 'AccessCard', [0.065, -0.35, -0.008]);
  shell(card, [0, 0, 0], [0.22, 0.33, 0.022], p.accent, 0.12);
  box(card, [0.07, 0.08, 0.014], [0.045, 0.045, 0.01], p.stencil);
  if (detail) {
    for (let i = 0; i < 4; i++) box(reel, [-0.06 + i * 0.04, -0.47, 0.058], [0.016, 0.052, 0.012], p.dark);
    for (const s of [-1, 1]) box(st, [s * 0.16, 0.94, 0.185], [0.036, 0.09, 0.016], p.stencil);
  }
  root.animations = [new T.AnimationClip('Swing SIDA badge reel', 2.8, [
    rotationTrack('BadgeReel', 'z', [0, 0.7, 1.4, 2.1, 2.8], [0, 0.54, 0, -0.54, 0]),
  ])];
}
