import * as T from 'three';
import {
  addDockBase, addPlinth, band, box, coil, collar, cyl, group, hose, mesh, orb, ring,
  rotationTrack, shell, slideTrack, solidLathe, spinTrack, strut, torus, tube,
  type Finish,
} from './airport-gear-handheld-kit';

export function buildSecurityMetalWand(root: T.Group, p: Finish, detail: boolean) {
  const dock = group(root, 'WandDock');
  addDockBase(dock, p, detail, 0.58, 0.54, 0.11);
  shell(dock, [0, 0.275, -0.02], [0.24, 0.14, 0.22], p.dark, 0.24);
  const wand = group(root, 'MetalWand', [0, 0.26, 0]);
  shell(wand, [0, 0.2, 0], [0.16, 0.42, 0.14], p.primary, 0.34);
  for (const y of [0.135, 0.215, 0.295]) shell(wand, [0, y, 0], [0.182, 0.04, 0.162], p.tire, 0.32);
  shell(wand, [0, 0.5, 0], [0.24, 0.24, 0.16], p.primary, 0.28);
  shell(wand, [0, 0.555, 0.084], [0.165, 0.064, 0.03], p.accent, 0.24);
  box(wand, [0, 0.555, 0.102], [0.115, 0.03, 0.016], p.optic);
  box(wand, [0, 0.44, 0.08], [0.078, 0.082, 0.02], p.dark);
  const sw = group(wand, 'PowerSwitch', [0, 0.44, 0.084]);
  cyl(sw, [0, 0, 0.006], 0.02, 0.02, 0.022, p.alloy, 'z', 12);
  shell(sw, [0, 0, 0.02], [0.048, 0.064, 0.026], p.accent, 0.28);
  shell(wand, [0, 0.87, 0], [0.236, 0.56, 0.078], p.primary, 0.22);
  box(wand, [0, 1.15, 0], [0.24, 0.024, 0.082], p.alloy);
  // Closed watertight semicircular upper sensor dome (strictly y >= 1.15, zero lower bleed)
  const tipShape = new T.Shape();
  tipShape.moveTo(-0.118, 0);
  tipShape.absarc(0, 0, 0.118, Math.PI, 0, true);
  tipShape.lineTo(-0.118, 0);
  const tipGeo = new T.ExtrudeGeometry(tipShape, {
    depth: 0.072, bevelEnabled: false, curveSegments: p.hd ? 24 : 10,
  });
  tipGeo.translate(0, 0, -0.036);
  mesh(wand, tipGeo, p.accent, [0, 1.158, 0]);
  for (const sz of [-0.042, 0.042]) box(wand, [0, 0.87, sz], [0.086, 0.44, 0.02], p.edge);
  const loop = group(wand, 'WristLoop', [0.09, 0.22, 0]);
  torus(loop, [0.015, 0, 0], 0.028, 0.009, p.alloy, p.hd);
  hose(loop, [[0.03, 0, 0], [0.13, 0.03, 0.04], [0.18, -0.06, 0.02], [0.12, -0.11, -0.03], [0.03, -0.015, 0]], 0.014, p.tire, p.hd);
  if (detail) {
    for (let i = 0; i < 4; i++) box(wand, [0, 0.44 + i * 0.034, -0.086], [0.13, 0.016, 0.018], p.inset);
    for (const sx of [-0.096, 0.096]) box(wand, [sx, 0.87, 0], [0.022, 0.42, 0.092], p.accent);
  }
  root.animations = [new T.AnimationClip('Toggle wand power', 2.4, [
    rotationTrack('PowerSwitch', 'x', [0, 0.6, 1.2, 1.8, 2.4], [0, 0.42, 0, -0.42, 0]),
  ])];
}

export function buildBoardingPassScanner(root: T.Group, p: Finish, detail: boolean) {
  const dock = group(root, 'ScannerDock');
  addDockBase(dock, p, detail, 0.76, 0.72, 0.11);
  for (const sx of [-0.14, 0.14]) strut(dock, [sx, 0.22, -0.08], [sx * 0.85, 0.5, -0.04], 0.028, p.alloy, 10);
  const sc = group(root, 'ScannerBody', [0, 0.26, 0]);
  const grip = shell(sc, [0, 0.26, -0.03], [0.16, 0.52, 0.15], p.dark, 0.34);
  grip.rotation.x = 0.16;
  shell(sc, [0, 0.03, -0.06], [0.18, 0.09, 0.18], p.alloy, 0.24);
  for (const y of [0.16, 0.26, 0.36]) shell(sc, [0, y, -0.095], [0.13, 0.042, 0.048], p.tire, 0.28);
  shell(sc, [0, 0.62, 0.04], [0.28, 0.26, 0.52], p.primary, 0.32);
  shell(sc, [0, 0.61, 0.32], [0.34, 0.3, 0.14], p.accent, 0.3);
  box(sc, [0, 0.61, 0.382], [0.24, 0.19, 0.042], p.inset);
  box(sc, [0, 0.61, 0.402], [0.18, 0.12, 0.022], p.optic);
  shell(sc, [0, 0.63, -0.225], [0.22, 0.18, 0.05], p.dark, 0.26);
  box(sc, [0, 0.65, -0.252], [0.14, 0.075, 0.02], p.optic);
  const trig = group(sc, 'ScanTrigger', [0, 0.49, 0.12]);
  cyl(trig, [0, 0, 0], 0.02, 0.02, 0.09, p.alloy, 'x', 10);
  shell(trig, [0, -0.072, 0.022], [0.068, 0.135, 0.048], p.accent, 0.26);
  if (detail) {
    box(sc, [0, 0.76, 0.06], [0.12, 0.032, 0.28], p.accent);
    for (const sx of [-0.148, 0.148]) box(sc, [sx, 0.62, 0.06], [0.022, 0.08, 0.24], p.tire);
    cyl(sc, [0, 0.55, -0.252], 0.024, 0.024, 0.024, p.accent, 'z', 12);
  }
  root.animations = [new T.AnimationClip('Squeeze scan trigger', 2.4, [
    rotationTrack('ScanTrigger', 'x', [0, 0.55, 1.15, 1.75, 2.4], [0, 0.38, 0, 0.38, 0]),
  ])];
}

function buildWandMesh(parent: T.Object3D, p: Finish, detail: boolean) {
  tube(parent, [0, 0.18, 0], 0.06, 0.064, 0.38, p.accent, 12);
  for (const y of [0.08, 0.18, 0.28]) collar(parent, [0, y, 0], 0.072, 0.014, 0.026, p.tire, p.hd);
  box(parent, [0, 0.3, 0.064], [0.036, 0.068, 0.028], p.primary);
  tube(parent, [0, 0.4, 0], 0.076, 0.066, 0.075, p.alloy, 12);
  solidLathe(parent, [0, 0.43, 0], [[0.074, 0], [0.068, 0.22], [0.058, 0.46], [0.044, 0.68]], p.primary, p.hd, 12);
  orb(parent, [0, 1.11, 0], 0.044, p.optic, p.hd);
  if (detail) {
    for (const y of [0.58, 0.74, 0.9]) collar(parent, [0, y, 0], 0.076 - (y - 0.58) * 0.04, 0.012, 0.022, p.optic, p.hd);
  }
}

export function buildMarshallingSignalWands(root: T.Group, p: Finish, detail: boolean) {
  const base = group(root, 'HolsterBase');
  addPlinth(base, p, detail, 0.86, 0.68, 0.11, 0);
  shell(base, [0, 0.2, 0], [0.64, 0.19, 0.28], p.accent, 0.2);
  box(base, [0, 0.21, 0.148], [0.22, 0.09, 0.024], p.primary);
  for (const sx of [-0.2, 0.2]) {
    collar(base, [sx, 0.3, 0], 0.088, 0.022, 0.048, p.alloy, p.hd);
    hose(base, [[sx, 0.24, -0.12], [sx * 1.45, 0.18, -0.18], [sx * 1.35, 0.14, 0.06], [sx, 0.2, 0.12]], 0.016, p.tire, p.hd);
  }
  const left = group(root, 'LeftWand', [-0.2, 0.28, 0]);
  buildWandMesh(left, p, detail);
  const right = group(root, 'RightWand', [0.2, 0.28, 0]);
  buildWandMesh(right, p, detail);
  root.animations = [new T.AnimationClip('Signal tarmac turn', 2.8, [
    rotationTrack('LeftWand', 'z', [0, 0.7, 1.4, 2.1, 2.8], [0, 0.58, 0.1, 0.58, 0]),
  ])];
}

export function buildJanitorSprayCaddy(root: T.Group, p: Finish, detail: boolean) {
  const c = group(root, 'CleaningCaddy');
  shell(c, [0, 0.05, 0], [0.92, 0.1, 0.66], p.primary, 0.18);
  for (const sz of [-0.305, 0.305]) shell(c, [0, 0.23, sz], [0.9, 0.3, 0.055], p.primary, 0.14);
  for (const sx of [-0.435, 0.435]) shell(c, [sx, 0.23, 0], [0.055, 0.3, 0.62], p.primary, 0.14);
  box(c, [0, 0.39, 0.32], [0.84, 0.04, 0.036], p.accent);
  box(c, [0, 0.39, -0.32], [0.84, 0.04, 0.036], p.accent);
  shell(c, [0, 0.26, 0], [0.86, 0.34, 0.06], p.primary, 0.14);
  shell(c, [0.04, 0.22, 0.16], [0.05, 0.26, 0.28], p.edge, 0.14);
  hose(c, [[-0.24, 0.42, 0], [-0.24, 0.68, 0], [0.24, 0.68, 0], [0.24, 0.42, 0]], 0.032, p.primary, p.hd);
  cyl(c, [0, 0.68, 0], 0.044, 0.044, 0.32, p.tire, 'x', 14);
  // Hero trigger spray bottle in front-left bay
  const bx = -0.22, bz = 0.16;
  solidLathe(c, [bx, 0.09, bz], [[0.11, 0], [0.115, 0.3], [0.095, 0.42], [0.044, 0.5]], p.stencil, p.hd, 12);
  collar(c, [bx, 0.32, bz], 0.122, 0.014, 0.12, p.accent, p.hd);
  tube(c, [bx, 0.61, bz], 0.052, 0.052, 0.06, p.alloy, 12);
  shell(c, [bx, 0.7, bz + 0.04], [0.11, 0.11, 0.24], p.accent, 0.28);
  cyl(c, [bx, 0.71, bz + 0.175], 0.026, 0.032, 0.055, p.dark, 'z', 12);
  const trig = group(root, 'SprayTrigger', [bx, 0.65, bz + 0.12]);
  cyl(trig, [0, 0, 0], 0.018, 0.018, 0.06, p.alloy, 'x', 10);
  shell(trig, [0, -0.072, 0.018], [0.04, 0.135, 0.036], p.primary, 0.24);
  // Secondary bottle & rolled microfiber cloths in front-right bay
  solidLathe(c, [0.2, 0.09, 0.17], [[0.088, 0], [0.09, 0.34], [0.04, 0.44]], p.optic, p.hd, 12);
  tube(c, [0.2, 0.55, 0.17], 0.044, 0.044, 0.07, p.dark, 12);
  tube(c, [0.35, 0.3, 0.16], 0.062, 0.062, 0.4, p.stencil, 12);
  collar(c, [0.35, 0.32, 0.16], 0.07, 0.012, 0.05, p.accent, p.hd);
  // Rear bay sponge + detachable scrub brush
  shell(c, [0.24, 0.18, -0.16], [0.26, 0.14, 0.18], p.accent, 0.22);
  box(c, [0.24, 0.26, -0.16], [0.25, 0.032, 0.17], p.dark);
  const brush = group(root, 'ScrubBrush', [-0.16, 0.19, -0.16]);
  shell(brush, [0, 0.06, 0], [0.34, 0.08, 0.14], p.accent, 0.28);
  shell(brush, [0, -0.04, 0], [0.31, 0.12, 0.12], p.tire, 0.16);
  hose(brush, [[-0.1, 0.1, 0], [-0.08, 0.2, 0], [0.08, 0.2, 0], [0.1, 0.1, 0]], 0.022, p.dark, p.hd);
  if (detail) {
    box(c, [0, 0.22, 0.342], [0.28, 0.11, 0.022], p.stencil);
    tube(c, [0.04, 0.28, -0.16], 0.054, 0.054, 0.36, p.optic, 12);
  }
  root.animations = [new T.AnimationClip('Squeeze spray bottle', 2.4, [
    rotationTrack('SprayTrigger', 'x', [0, 0.5, 1.1, 1.7, 2.4], [0, 0.36, 0, 0.36, 0]),
  ])];
}

export function buildLobbyBroomDustpan(root: T.Group, p: Finish, detail: boolean) {
  const st = group(root, 'LobbySweeperSet');
  shell(st, [0, 0.03, 0], [0.84, 0.06, 0.68], p.dark, 0.18);
  // Dustpan pole & twin side yoke
  tube(st, [-0.16, 0.94, -0.14], 0.026, 0.026, 1.16, p.alloy, 12);
  tube(st, [-0.16, 1.54, -0.14], 0.038, 0.036, 0.26, p.accent, 14);
  torus(st, [-0.16, 1.69, -0.14], 0.042, 0.014, p.dark, p.hd);
  for (const sx of [-0.38, 0.06]) {
    strut(st, [-0.16, 0.4, -0.14], [sx, 0.34, -0.02], 0.022, p.edge, 10);
    strut(st, [sx, 0.34, -0.02], [sx, 0.24, 0.04], 0.022, p.edge, 10);
    cyl(st, [sx, 0.24, 0.04], 0.032, 0.032, 0.042, p.dark, 'x', 12);
  }
  const pan = group(root, 'PanBucket', [-0.16, 0.24, 0.04]);
  for (const sx of [-0.2, 0.2]) cyl(pan, [sx, 0, 0], 0.02, 0.02, 0.06, p.alloy, 'x', 10);
  shell(pan, [0, -0.14, 0.06], [0.38, 0.046, 0.28], p.primary, 0.14);
  box(pan, [0, -0.145, 0.205], [0.35, 0.026, 0.036], p.tire);
  for (const sx of [-0.175, 0.175]) shell(pan, [sx, -0.04, 0.04], [0.036, 0.21, 0.26], p.primary, 0.14);
  shell(pan, [0, -0.035, -0.07], [0.37, 0.22, 0.042], p.primary, 0.14);
  shell(pan, [0, 0.078, -0.015], [0.388, 0.048, 0.178], p.accent, 0.16);
  // Clipped upright lobby sweeper broom
  shell(st, [0.24, 0.16, 0.0], [0.3, 0.22, 0.13], p.accent, 0.14);
  shell(st, [0.24, 0.14, 0.0], [0.26, 0.18, 0.15], p.tire, 0.14);
  shell(st, [0.24, 0.31, 0.0], [0.26, 0.1, 0.12], p.primary, 0.22);
  tube(st, [0.24, 0.96, 0.0], 0.026, 0.026, 1.24, p.alloy, 12);
  tube(st, [0.24, 1.58, 0.0], 0.038, 0.036, 0.24, p.primary, 14);
  // Molded clip bracket joining both poles cleanly
  strut(st, [-0.16, 0.98, -0.14], [0.24, 0.98, 0.0], 0.022, p.dark, 10);
  ring(st, [-0.16, 0.98, -0.14], 0.044, 0.016, 0.05, p.accent);
  ring(st, [0.24, 0.98, 0.0], 0.044, 0.016, 0.05, p.accent);
  if (detail) {
    for (let i = 0; i < 6; i++) box(pan, [-0.125 + i * 0.05, 0.095, 0.04], [0.018, 0.032, 0.024], p.dark);
    for (let i = 0; i < 4; i++) box(st, [0.15 + i * 0.06, 0.16, 0.08], [0.016, 0.16, 0.016], p.primary);
  }
  root.animations = [new T.AnimationClip('Flip lobby dustpan', 2.8, [
    rotationTrack('PanBucket', 'x', [0, 0.7, 1.9, 2.8], [0, -0.88, -0.88, 0]),
  ])];
}

export function buildExtendableWindowSqueegee(root: T.Group, p: Finish, detail: boolean) {
  const st = group(root, 'SqueegeeStand');
  addPlinth(st, p, detail, 0.76, 0.64, 0.11, 0);
  tube(st, [0, 0.26, 0], 0.085, 0.115, 0.34, p.dark, 14);
  for (const sx of [-0.24, 0.24]) strut(st, [sx, 0.1, 0], [sx * 0.35, 0.34, 0], 0.024, p.edge, 10);
  tube(st, [0, 0.5, 0], 0.054, 0.054, 0.44, p.primary, 14);
  for (const y of [0.38, 0.5, 0.62]) ring(st, [0, y, 0], 0.062, 0.012, 0.026, p.tire);
  tube(st, [0, 0.84, 0], 0.04, 0.044, 0.38, p.alloy, 14);
  tube(st, [0, 1.03, 0], 0.056, 0.052, 0.1, p.accent, 14);
  const slide = group(root, 'PoleSlide', [0, 1.04, 0]);
  tube(slide, [0, -0.02, 0], 0.028, 0.028, 0.92, p.alloy, 14);
  shell(slide, [0, 0.45, 0], [0.16, 0.11, 0.18], p.primary, 0.26);
  cyl(slide, [0.095, 0.45, 0], 0.032, 0.032, 0.05, p.accent, 'x', 12);
  // Front twin-lip rubber squeegee blade channel
  box(slide, [0, 0.46, 0.095], [0.74, 0.054, 0.048], p.alloy);
  box(slide, [0, 0.505, 0.112], [0.78, 0.052, 0.024], p.tire);
  for (const sx of [-0.365, 0.365]) shell(slide, [sx, 0.47, 0.095], [0.048, 0.072, 0.064], p.accent, 0.24);
  // Rear microfiber scrubber bar
  cyl(slide, [0, 0.46, -0.1], 0.068, 0.068, 0.68, p.stencil, 'x', 16);
  for (const sx of [-0.35, 0.35]) cyl(slide, [sx, 0.46, -0.1], 0.072, 0.072, 0.045, p.accent, 'x', 14);
  if (detail) {
    for (const sx of [-0.22, 0, 0.22]) band(slide, [sx, 0.46, -0.1], 0.072, 0.012, 0.036, p.primary, 'x');
    for (const sx of [-0.18, 0.18]) box(slide, [sx, 0.46, 0.125], [0.055, 0.038, 0.018], p.dark);
  }
  root.animations = [new T.AnimationClip('Extend squeegee pole', 2.8, [
    slideTrack('PoleSlide', [0, 1.04, 0], 1, [0, 0.75, 1.9, 2.8], [0, 0.32, 0.32, 0]),
  ])];
}

export function buildRampTwoWayRadio(root: T.Group, p: Finish, detail: boolean) {
  const dock = group(root, 'RampChargerDock');
  addDockBase(dock, p, detail, 0.84, 0.7, 0.11);
  shell(dock, [-0.06, 0.22, 0], [0.48, 0.22, 0.36], p.dark, 0.2);
  strut(dock, [0.22, 0.14, 0], [0.3, 0.48, 0], 0.024, p.edge, 10);
  shell(dock, [0.3, 0.48, 0], [0.09, 0.08, 0.12], p.dark, 0.22);
  const r = group(root, 'RampRadioBody', [-0.06, 0.64, 0]);
  shell(r, [0, 0, 0], [0.4, 0.72, 0.24], p.primary, 0.22);
  for (const sx of [-0.205, 0.205]) shell(r, [sx, -0.02, 0], [0.044, 0.56, 0.2], p.accent, 0.28);
  shell(r, [0, 0.2, 0.128], [0.3, 0.2, 0.032], p.dark, 0.16);
  shell(r, [0, -0.01, 0.128], [0.28, 0.14, 0.026], p.inset, 0.14);
  box(r, [0, -0.01, 0.146], [0.22, 0.09, 0.018], p.optic);
  shell(r, [-0.23, 0.08, 0.02], [0.052, 0.22, 0.11], p.tire, 0.26);
  shell(r, [0, 0.02, -0.145], [0.16, 0.42, 0.065], p.edge, 0.22);
  tube(r, [0.13, 0.39, 0], 0.034, 0.038, 0.085, p.dark, 12);
  tube(r, [-0.12, 0.39, 0], 0.04, 0.046, 0.09, p.alloy, 12);
  const knob = group(r, 'ChannelKnob', [0.02, 0.39, 0]);
  tube(knob, [0, 0.04, 0], 0.054, 0.06, 0.09, p.dark, 14);
  tube(knob, [0, 0.092, 0], 0.048, 0.048, 0.024, p.accent, 14);
  box(knob, [0, 0.055, 0.054], [0.024, 0.065, 0.032], p.accent);
  const whip = group(r, 'WhipAntenna', [-0.12, 0.39, 0]);
  tube(whip, [0, -0.14, 0], 0.024, 0.024, 0.62, p.edge, 12);
  tube(whip, [0, 0.24, 0], 0.02, 0.026, 0.34, p.alloy, 12);
  tube(whip, [0, 0.52, 0], 0.014, 0.02, 0.32, p.alloy, 12);
  orb(whip, [0, 0.69, 0], 0.03, p.accent, p.hd);
  const mic = group(root, 'SpeakerMic', [0.32, 0.58, 0.02]);
  shell(mic, [0, 0, 0], [0.14, 0.24, 0.11], p.dark, 0.28);
  box(mic, [0, 0.02, 0.064], [0.09, 0.12, 0.02], p.edge);
  box(mic, [-0.075, 0.02, 0.01], [0.028, 0.09, 0.048], p.accent);
  coil(mic, [-0.02, -0.12, -0.02], [-0.18, -0.18, -0.02], 4, 0.028, 0.012, p.tire, p.hd);
  if (detail) {
    for (let i = 0; i < 4; i++) box(r, [0, 0.13 + i * 0.042, 0.15], [0.22, 0.016, 0.014], p.inset);
    for (let row = 0; row < 2; row++) {
      for (let col = -1; col <= 1; col++) box(r, [col * 0.08, -0.15 - row * 0.072, 0.138], [0.05, 0.038, 0.024], p.stencil);
    }
  }
  root.animations = [new T.AnimationClip('Extend ramp antenna', 2.8, [
    slideTrack('WhipAntenna', [-0.12, 0.39, 0], 1, [0, 0.75, 1.9, 2.8], [0, 0.32, 0.32, 0]),
    spinTrack('ChannelKnob', 'y', 2.8, 2),
  ])];
}
