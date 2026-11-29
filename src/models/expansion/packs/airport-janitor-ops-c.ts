import type * as T from 'three';
import { AnimationClip } from 'three';
import {
  amberBeacon, box, caster, cyl, fastener, glassMat, group, HPI, kbox, kstrut,
  lampMat, matteMat, pane, pushHandle, rotationTrack, safetyCone, shell, slideTrack,
  spinTrack, torus, wedgePrism, wheel,
} from './airport-janitor-ops-kit';
import type { Finish } from './airport-janitor-ops-kit';

export function securityBinReturnRack(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'BinDolly');
  const trayMat = matteMat('#636e76', 0.74);
  for (const sx of [-0.34, 0.34]) for (const sz of [-0.42, 0.42]) caster(b, sx, sz, 0.065, 0.16, p);
  shell(b, [0, 0.2, 0], [0.84, 0.075, 1.02], p.primary, 0.14);
  // Corner stainless guide rails & side crossbars
  for (const sx of [-0.39, 0.39]) {
    for (const sz of [-0.46, 0.46]) cyl(b, [sx, 0.64, sz], 0.024, 0.026, 0.88, p.primary, p.hd, 'y', 8);
    for (const y of [0.54, 0.88]) kstrut(b, [sx, y, -0.46], [sx, y, 0.46], 0.018, p.primary, p.hd);
  }
  kstrut(b, [-0.39, 0.88, -0.46], [0.39, 0.88, -0.46], 0.02, p.primary, p.hd);
  pushHandle(b, [0, 1.04, -0.46], 0.78, -0.11, 0.022, p.alloy, p.tire, p.hd);
  // Gravity return-roller bed under tray stack
  for (let i = 0; i < 6; i++) {
    cyl(b, [0, 0.255, -0.35 + i * 0.14], 0.032, 0.032, 0.76, p.alloy, p.hd, 'x', 10);
  }
  // Stacked molded grey TSA screening bins
  for (let i = 0; i < 6; i++) {
    const ty = 0.335 + i * 0.105;
    kbox(b, [0, ty, 0], [0.66, 0.088, 0.78], trayMat, p.hd);
    kbox(b, [0, ty + 0.044, 0], [0.72, 0.036, 0.84], i % 2 === 0 ? p.accent : trayMat, p.hd);
  }
  // Rigged sliding TopTray seated atop stack (overlaps static stack by >= 0.56 m at +0.28)
  const trayRest: [number, number, number] = [0, 0.99, 0];
  const top = group(root, 'TopTray', trayRest);
  kbox(top, [0, -0.02, 0], [0.66, 0.04, 0.78], trayMat, p.hd);
  kbox(top, [0, 0.008, 0], [0.56, 0.016, 0.68], p.inset, p.hd);
  for (const sx of [-0.31, 0.31]) kbox(top, [sx, 0.045, 0], [0.05, 0.12, 0.78], trayMat, p.hd);
  for (const sz of [-0.37, 0.37]) kbox(top, [0, 0.045, sz], [0.66, 0.12, 0.05], trayMat, p.hd);
  for (const sx of [-0.34, 0.34]) kbox(top, [sx, 0.105, 0], [0.06, 0.035, 0.86], p.accent, p.hd);
  for (const sz of [-0.4, 0.4]) kbox(top, [0, 0.105, sz], [0.74, 0.035, 0.06], p.accent, p.hd);
  // Detachable upright return-bins checkpoint sign mast
  const mast = group(root, 'BinSignMast', [0, 0.92, -0.46]);
  for (const sx of [-0.2, 0.2]) cyl(mast, [sx, 0.16, 0], 0.02, 0.02, 0.36, p.alloy, p.hd, 'y', 8);
  kbox(mast, [0, 0.38, 0], [0.66, 0.28, 0.046], p.accent, p.hd);
  for (const sz of [-0.032, 0.032]) {
    kbox(mast, [0, 0.38, sz], [0.56, 0.2, 0.016], p.stencil, p.hd);
    kbox(mast, [0, 0.38, sz + Math.sign(sz) * 0.012], [0.36, 0.055, 0.014], p.primary, p.hd);
  }
  if (detail) {
    for (const sx of [-0.41, 0.41]) for (const sz of [-0.49, 0.49]) cyl(b, [sx, 0.2, sz], 0.052, 0.052, 0.055, p.tire, p.hd, 'y', 8);
    for (const sz of [-0.435, 0.435]) kbox(top, [0, 0.055, sz], [0.22, 0.04, 0.025], p.stencil, p.hd);
    if (p.hd) for (const sx of [-0.3, 0.3]) fastener(b, [sx, 0.245, 0.48], p, 0.02);
  }
  root.animations = [new AnimationClip('Slide top screening tray', 2.8, [
    slideTrack('TopTray', trayRest, 2, [0, 0.8, 1.9, 2.8], [0, 0.25, 0.25, 0]),
  ])];
}

export function baggageScaleConveyor(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'ScaleConveyor');
  for (const sx of [-0.56, 0.56]) for (const sz of [-0.38, 0.38]) cyl(b, [sx, 0.02, sz], 0.055, 0.06, 0.04, p.tire, p.hd, 'y', 8);
  shell(b, [0, 0.085, 0], [1.34, 0.1, 0.92], p.dark, 0.14);
  shell(b, [0, 0.25, 0], [1.28, 0.25, 0.86], p.primary, 0.14);
  // Textured short baggage conveyor belt slab (ends at x = 0.46, clear of discharge roller)
  kbox(b, [-0.07, 0.4, 0], [1.06, 0.07, 0.72], p.tire, p.hd);
  // Front & rear brushed stainless guide curbs & airline trim
  for (const sz of [-0.4, 0.4]) {
    kbox(b, [0.02, 0.43, sz], [1.26, 0.095, 0.068], p.primary, p.hd);
    kbox(b, [0.02, 0.43, sz + Math.sign(sz) * 0.044], [1.14, 0.048, 0.02], p.accent, p.hd);
  }
  // Left baggage stop lip, tag tray & rear E-stop button
  kbox(b, [-0.61, 0.44, 0], [0.065, 0.11, 0.78], p.accent, p.hd);
  shell(b, [0, 0.28, 0.46], [0.46, 0.09, 0.12], p.dark, 0.16);
  kbox(b, [-0.48, 0.46, -0.45], [0.11, 0.1, 0.08], matteMat('#e8b420', 0.68), p.hd);
  cyl(b, [-0.48, 0.525, -0.45], 0.036, 0.026, 0.04, lampMat('#ef4444'), p.hd, 'y', 10);
  // Rigged rotating discharge ConveyorRoller at x = 0.54 (clean gap from belt end x = 0.46)
  const roller = group(root, 'ConveyorRoller', [0.54, 0.4, 0]);
  cyl(roller, [0, 0, 0], 0.026, 0.026, 0.84, p.dark, p.hd, 'z', 8);
  cyl(roller, [0, 0, 0], 0.056, 0.056, 0.7, p.alloy, p.hd, 'z', 14);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const rib = kbox(roller, [Math.cos(a) * 0.056, Math.sin(a) * 0.056, 0], [0.014, 0.018, 0.66], p.tire, p.hd);
    rib.rotation.z = a;
  }
  // Detachable digital weight display pillar on rear-left corner
  const pillar = group(root, 'WeightPillar', [-0.56, 0.37, -0.38]);
  cyl(pillar, [0, 0.04, 0], 0.058, 0.068, 0.08, p.dark, p.hd, 'y', 10);
  cyl(pillar, [0, 0.44, 0], 0.032, 0.036, 0.8, p.alloy, p.hd, 'y', 10);
  shell(pillar, [0, 0.84, 0.02], [0.42, 0.24, 0.14], p.accent, 0.16);
  for (const sz of [-0.06, 0.1]) {
    kbox(pillar, [0, 0.84, sz], [0.34, 0.14, 0.024], p.dark, p.hd);
    kbox(pillar, [0, 0.84, sz + (sz > 0 ? 0.016 : -0.016)], [0.28, 0.095, 0.012], p.optic, p.hd);
  }
  if (detail) {
    for (let i = 0; i < 7; i++) box(b, [-0.52 + i * 0.15, 0.442, 0], [0.026, 0.014, 0.64], p.dark);
    for (const y of [0.19, 0.25, 0.31]) kbox(b, [-0.65, y, 0], [0.024, 0.032, 0.48], p.dark, p.hd);
    if (p.hd) for (const sx of [-0.5, 0.5]) fastener(b, [sx, 0.25, 0.44], p, 0.022).rotation.x = HPI;
  }
  root.animations = [new AnimationClip('Spin conveyor roller', 1.8, [spinTrack('ConveyorRoller', 'z', 1.8, 1)])];
}

export function lostAndFoundLockerBank(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'LockerBank');
  shell(b, [0, 0.06, 0], [2.1, 0.12, 0.76], p.dark, 0.12);
  // Left & center solid cabinet columns
  kbox(b, [-0.34, 1.02, -0.01], [1.34, 1.8, 0.7], p.primary, p.hd);
  // Right column: upper closed compartment + lower open luggage locker cavity behind LockerDoor
  kbox(b, [0.68, 1.66, -0.01], [0.66, 0.52, 0.7], p.primary, p.hd);
  kbox(b, [0.68, 0.76, -0.3], [0.66, 1.28, 0.12], p.primary, p.hd);
  kbox(b, [0.98, 0.76, -0.01], [0.07, 1.28, 0.7], p.primary, p.hd);
  kbox(b, [0.68, 0.16, -0.01], [0.66, 0.08, 0.7], p.primary, p.hd);
  kbox(b, [0.68, 0.76, -0.23], [0.56, 1.14, 0.032], p.inset, p.hd);
  kbox(b, [0.68, 0.74, -0.03], [0.54, 0.038, 0.44], p.edge, p.hd);
  // Vertical column frame pilasters (proud on both front and back faces)
  for (const sx of [-1.01, -0.34, 0.34, 1.01]) kbox(b, [sx, 1.02, 0], [0.065, 1.82, 0.76], p.dark, p.hd);
  // Left column 3 numbered closed doors + upper right closed door (proud >= 10 mm)
  for (const [dx, dy, dh] of [[-0.68, 0.44, 0.54], [-0.68, 1.04, 0.54], [-0.68, 1.62, 0.5], [0.68, 1.66, 0.46], [0, 0.48, 0.62], [0, 1.68, 0.38]] as const) {
    kbox(b, [dx, dy, 0.365], [0.58, dh, 0.04], p.primary, p.hd);
    kbox(b, [dx, dy + dh * 0.3, 0.395], [0.16, 0.065, 0.018], p.accent, p.hd);
    kbox(b, [dx + 0.22, dy, 0.398], [0.032, 0.14, 0.026], p.alloy, p.hd);
  }
  // Center touchscreen payment kiosk bay
  shell(b, [0, 1.16, 0.37], [0.56, 0.58, 0.055], p.dark, 0.14);
  kbox(b, [-0.04, 1.24, 0.408], [0.34, 0.26, 0.022], p.optic, p.hd);
  kbox(b, [0.18, 1.24, 0.408], [0.08, 0.16, 0.024], p.accent, p.hd);
  kbox(b, [-0.08, 0.99, 0.408], [0.22, 0.13, 0.024], p.edge, p.hd);
  kbox(b, [0.15, 0.99, 0.408], [0.12, 0.06, 0.026], p.stencil, p.hd);
  // Rigged hinged LockerDoor on right lower luggage bay (hinged left, swings outward -Y)
  const door = group(root, 'LockerDoor', [0.36, 0.76, 0.35]);
  for (const sy of [-0.42, 0.42]) cyl(door, [0, sy, -0.01], 0.024, 0.024, 0.09, p.alloy, p.hd, 'y', 8);
  kbox(door, [0.31, 0, 0.015], [0.58, 1.16, 0.048], p.primary, p.hd);
  kbox(door, [0.31, 0.42, 0.048], [0.18, 0.075, 0.02], p.accent, p.hd);
  kbox(door, [0.53, 0.04, 0.052], [0.036, 0.2, 0.034], p.alloy, p.hd);
  // Detachable illuminated overhead locker signage valance
  const hdr = group(root, 'StatusHeader', [0, 1.92, 0.02]);
  shell(hdr, [0, 0.06, 0], [2.08, 0.14, 0.68], p.dark, 0.14);
  kbox(hdr, [0, 0.06, 0.355], [1.74, 0.08, 0.026], p.accent, p.hd);
  kbox(hdr, [0, 0.06, 0.376], [0.96, 0.036, 0.016], p.stencil, p.hd);
  if (detail) {
    for (const dy of [0.28, 0.88, 1.48]) kbox(b, [-0.68, dy, 0.395], [0.34, 0.032, 0.016], p.dark, p.hd);
    for (const sy of [-0.42, -0.34]) kbox(door, [0.31, sy, 0.048], [0.34, 0.028, 0.018], p.dark, p.hd);
    for (const sx of [-0.68, 0, 0.68]) kbox(b, [sx, 0.56, -0.375], [0.42, 0.055, 0.024], p.dark, p.hd);
    if (p.hd) for (const sx of [-0.94, 0.94]) fastener(b, [sx, 1.88, 0.39], p, 0.022).rotation.x = HPI;
  }
  root.animations = [new AnimationClip('Open baggage locker door', 2.8, [
    rotationTrack('LockerDoor', 'y', [0, 0.8, 1.9, 2.8], [0, -1.35, -1.35, 0]),
  ])];
}

export function terminalAedWallKiosk(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'AedPedestal');
  const aedCaseMat = matteMat('#e8b620', 0.66);
  // Grounded weighted emergency pedestal base & tall red column
  shell(b, [0, 0.055, 0], [0.76, 0.11, 0.64], p.dark, 0.18);
  shell(b, [0, 0.14, 0], [0.58, 0.09, 0.46], p.primary, 0.16);
  kbox(b, [0, 0.89, -0.07], [0.56, 1.44, 0.24], p.primary, p.hd);
  // Bold white emergency medical cross placard on lower column front & rear
  kbox(b, [0, 0.48, 0.062], [0.38, 0.36, 0.024], p.accent, p.hd);
  kbox(b, [0, 0.48, 0.082], [0.075, 0.22, 0.016], p.primary, p.hd);
  kbox(b, [0, 0.48, 0.082], [0.22, 0.075, 0.016], p.primary, p.hd);
  kbox(b, [0, 1.04, -0.202], [0.38, 0.46, 0.022], p.accent, p.hd);
  // Open-front emergency AED cabinet enclosure mounted on upper pedestal
  kbox(b, [0, 1.15, 0.07], [0.5, 0.6, 0.05], p.accent, p.hd);
  kbox(b, [0, 1.15, 0.105], [0.42, 0.5, 0.02], p.inset, p.hd);
  for (const sx of [-0.23, 0.23]) kbox(b, [sx, 1.15, 0.16], [0.05, 0.6, 0.21], p.accent, p.hd);
  for (const sy of [0.87, 1.43]) kbox(b, [0, sy, 0.16], [0.51, 0.05, 0.21], p.accent, p.hd);
  // Interior defibrillator unit & rescue pad pouch
  shell(b, [-0.03, 1.05, 0.17], [0.26, 0.26, 0.1], aedCaseMat, 0.2);
  kbox(b, [-0.03, 1.2, 0.17], [0.14, 0.032, 0.04], p.dark, p.hd);
  cyl(b, [0.04, 1.12, 0.226], 0.022, 0.022, 0.018, lampMat('#22c55e'), p.hd, 'z', 8);
  kbox(b, [0.15, 1.02, 0.16], [0.065, 0.2, 0.08], p.primary, p.hd);
  // Rigged glazed CabinetDoor (hinged left, swings cleanly outward -Y)
  const door = group(root, 'CabinetDoor', [-0.24, 1.15, 0.27]);
  for (const sy of [-0.2, 0.2]) cyl(door, [0, sy, -0.01], 0.02, 0.02, 0.075, p.alloy, p.hd, 'y', 8);
  for (const sx of [0.03, 0.45]) kbox(door, [sx, 0, 0.015], [0.06, 0.58, 0.045], p.accent, p.hd);
  for (const sy of [-0.26, 0.26]) kbox(door, [0.24, sy, 0.015], [0.48, 0.06, 0.045], p.accent, p.hd);
  pane(door, [0.24, 0, 0.015], [0.36, 0.46, 0.016], glassMat('#cdebf0', 0.24));
  kbox(door, [0.45, 0, 0.052], [0.032, 0.18, 0.034], p.primary, p.hd);
  kbox(door, [0.24, 0.26, 0.046], [0.26, 0.035, 0.018], p.primary, p.hd);
  // Detachable emergency alarm strobe & siren cap atop pedestal
  const strobe = group(root, 'AlarmStrobe', [0, 1.61, -0.05]);
  shell(strobe, [0, 0.035, 0], [0.44, 0.07, 0.26], p.primary, 0.18);
  amberBeacon(strobe, [0, 0.065, 0], 0.08, p, '#ef4444');
  if (detail) {
    for (const sx of [-0.292, 0.292]) kbox(b, [sx, 1.15, -0.07], [0.022, 0.44, 0.14], p.accent, p.hd);
    kbox(b, [0, 1.54, 0.062], [0.4, 0.06, 0.022], p.accent, p.hd);
    if (p.hd) for (const sx of [-0.28, 0.28]) fastener(b, [sx, 0.115, 0.24], p, 0.022);
  }
  root.animations = [new AnimationClip('Open AED cabinet door', 2.8, [
    rotationTrack('CabinetDoor', 'y', [0, 0.8, 1.9, 2.8], [0, -1.4, -1.4, 0]),
  ])];
}

export function airportCourtesyCart(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'CourtesyCart');
  for (const sx of [-0.58, 0.58]) {
    for (const sz of [-0.94, 0.94]) wheel(b, [sx, 0.24, sz], 0.24, 0.16, p, p.accent);
  }
  for (const sz of [-0.94, 0.94]) cyl(b, [0, 0.24, sz], 0.032, 0.032, 1.14, p.dark, p.hd, 'x', 8);
  // Chassis floor & wrap-around rubber bumpers
  kbox(b, [0, 0.31, 0], [1.24, 0.1, 2.74], p.dark, p.hd);
  for (const sz of [-1.41, 1.41]) kbox(b, [0, 0.33, sz], [1.28, 0.12, 0.1], p.tire, p.hd);
  // Sculpted front cowl nose, headlights & side body panels
  shell(b, [0, 0.62, 1.06], [1.28, 0.56, 0.68], p.primary, 0.22);
  kbox(b, [0, 0.64, 1.415], [1.14, 0.12, 0.03], p.accent, p.hd);
  const headGlow = lampMat('#fff6cc', '#ffe588', 0.62);
  for (const sx of [-0.42, 0.42]) {
    kbox(b, [sx, 0.74, 1.415], [0.2, 0.1, 0.03], headGlow, p.hd);
    kbox(b, [sx, 0.48, -1.38], [0.18, 0.08, 0.03], lampMat('#ef4444'), p.hd);
  }
  for (const sx of [-0.58, 0.58]) kbox(b, [sx, 0.46, -0.02], [0.12, 0.24, 1.66], p.primary, p.hd);
  // Two rows of forward-facing cushioned passenger bench seats
  for (const sz of [0.24, -0.44]) {
    kbox(b, [0, 0.5, sz], [1.08, 0.28, 0.44], p.primary, p.hd);
    shell(b, [0, 0.68, sz + 0.02], [1.14, 0.11, 0.48], p.accent, 0.2);
    kbox(b, [0, 0.98, sz - 0.18], [1.12, 0.34, 0.11], p.accent, p.hd);
    for (const sx of [-0.56, 0.56]) kstrut(b, [sx, 0.7, sz + 0.16], [sx, 0.94, sz - 0.14], 0.02, p.alloy, p.hd);
  }
  // Rear luggage deck & retaining rail
  kbox(b, [0, 0.46, -1.08], [1.18, 0.22, 0.56], p.primary, p.hd);
  for (const sx of [-0.54, 0.54]) kstrut(b, [sx, 0.56, -1.32], [sx, 0.76, -1.32], 0.02, p.alloy, p.hd);
  kstrut(b, [-0.54, 0.76, -1.32], [0.54, 0.76, -1.32], 0.02, p.alloy, p.hd);
  // Canopy posts, clear safety windshield & beveled roof
  for (const sx of [-0.56, 0.56]) {
    cyl(b, [sx, 1.36, 0.78], 0.028, 0.03, 1.0, p.dark, p.hd, 'y', 8);
    cyl(b, [sx, 1.36, -0.78], 0.028, 0.03, 1.0, p.dark, p.hd, 'y', 8);
  }
  pane(b, [0, 1.38, 0.78], [1.08, 0.78, 0.024], glassMat('#bfe2ea', 0.24));
  kbox(b, [0, 0.97, 0.78], [1.14, 0.055, 0.055], p.dark, p.hd);
  shell(b, [0, 1.87, -0.02], [1.34, 0.095, 2.02], p.primary, 0.18);
  for (const sx of [-0.675, 0.675]) kbox(b, [sx, 1.87, -0.02], [0.024, 0.05, 1.76], p.accent, p.hd);
  // Dashboard & tilted steering column carrying rigged SteeringWheel (local axis 'y')
  kbox(b, [0, 0.89, 0.74], [1.12, 0.16, 0.26], p.dark, p.hd);
  kbox(b, [-0.04, 0.94, 0.61], [0.28, 0.09, 0.024], p.optic, p.hd);
  const col = group(b, 'SteeringColumn', [-0.32, 0.84, 0.74]);
  col.rotation.x = -0.58;
  cyl(col, [0, 0.12, 0], 0.034, 0.042, 0.28, p.dark, p.hd, 'y', 10);
  const sw = group(col, 'SteeringWheel', [0, 0.26, 0]);
  cyl(sw, [0, 0, 0], 0.055, 0.055, 0.055, p.accent, p.hd, 'y', 10);
  torus(sw, [0, 0.01, 0], 0.175, 0.024, p.tire, p.hd).rotation.x = HPI;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    kstrut(sw, [0, 0.01, 0], [Math.cos(a) * 0.165, 0.01, Math.sin(a) * 0.165], 0.016, p.alloy, p.hd);
  }
  kbox(sw, [0, 0.01, 0.175], [0.048, 0.052, 0.052], p.accent, p.hd);
  // Detachable amber rooftop warning lightbar
  const beacon = group(root, 'RoofBeacon', [0, 1.915, 0.42]);
  kbox(beacon, [0, 0.028, 0], [0.54, 0.055, 0.16], p.dark, p.hd);
  for (const sx of [-0.16, 0.16]) amberBeacon(beacon, [sx, 0.045, 0], 0.055, p);
  if (detail) {
    for (const sx of [-0.66, 0.66]) {
      kbox(b, [sx, 0.46, -0.02], [0.022, 0.065, 1.42], p.accent, p.hd);
      kstrut(b, [Math.sign(sx) * 0.56, 1.24, 0.78], [sx, 1.24, 0.78], 0.014, p.dark, p.hd);
      kbox(b, [sx, 1.24, 0.78], [0.09, 0.14, 0.04], p.dark, p.hd);
    }
    kbox(b, [-0.26, 0.38, 0.62], [0.16, 0.035, 0.14], p.tire, p.hd);
    if (p.hd) for (const sx of [-0.46, 0.46]) fastener(b, [sx, 1.925, -0.78], p, 0.024);
  }
  root.animations = [new AnimationClip('Turn steering wheel', 2.8, [
    rotationTrack('SteeringWheel', 'y', [0, 0.7, 1.4, 2.1, 2.8], [0, 0.85, 0, -0.85, 0]),
  ])];
}

export function groundCrewChockConeRack(root: T.Group, p: Finish, detail: boolean): void {
  const b = group(root, 'ChockRack');
  const coneMat = matteMat('#e85c1e', 0.66);
  for (const sx of [-0.5, 0.5]) for (const sz of [-0.34, 0.34]) wheel(b, [sx, 0.13, sz], 0.13, 0.08, p, p.accent);
  for (const sz of [-0.34, 0.34]) cyl(b, [0, 0.13, sz], 0.024, 0.024, 1.02, p.dark, p.hd, 'x', 8);
  shell(b, [0, 0.22, 0], [1.22, 0.09, 0.86], p.primary, 0.14);
  for (const sz of [-0.445, 0.445]) kbox(b, [0, 0.22, sz], [1.14, 0.048, 0.028], p.accent, p.hd);
  // Left two-tier aircraft wheel chock bay frame
  for (const sx of [-0.54, 0.14]) {
    for (const sz of [-0.34, 0.34]) kbox(b, [sx, 0.66, sz], [0.055, 0.84, 0.055], p.primary, p.hd);
    for (const y of [0.68, 1.05]) kstrut(b, [sx, y, -0.34], [sx, y, 0.34], 0.02, p.primary, p.hd);
  }
  kbox(b, [-0.2, 0.68, 0], [0.66, 0.05, 0.66], p.dark, p.hd);
  for (const y of [0.46, 0.88]) kstrut(b, [-0.54, y, -0.34], [0.14, y, -0.34], 0.02, p.dark, p.hd);
  // Four triangular yellow rubber aircraft wheel chocks with rope loops
  for (const sy of [0.265, 0.705]) {
    for (const sx of [-0.36, -0.04]) {
      wedgePrism(b, [sx, sy, 0.02], 0.22, 0.19, 0.28, p.accent, p.hd);
      torus(b, [sx, sy + 0.08, 0.2], 0.046, 0.012, p.stencil, p.hd).rotation.x = HPI;
    }
  }
  // Right-end push handle & side towbar mounted on rear hooks
  kbox(b, [0.56, 0.64, -0.32], [0.05, 0.82, 0.05], p.primary, p.hd);
  kbox(b, [0.56, 0.64, 0.32], [0.05, 0.82, 0.05], p.primary, p.hd);
  cyl(b, [0.58, 1.04, 0], 0.024, 0.024, 0.68, p.alloy, p.hd, 'z', 8);
  cyl(b, [0.58, 1.04, 0], 0.034, 0.034, 0.44, p.tire, p.hd, 'z', 8);
  for (const sx of [-0.4, 0.2]) kbox(b, [sx, 0.56, -0.4], [0.055, 0.06, 0.12], p.dark, p.hd);
  cyl(b, [-0.04, 0.56, -0.45], 0.032, 0.032, 1.04, p.accent, p.hd, 'x', 10);
  torus(b, [-0.59, 0.56, -0.45], 0.06, 0.016, p.alloy, p.hd).rotation.x = HPI;
  kbox(b, [0.48, 0.56, -0.45], [0.12, 0.11, 0.12], p.dark, p.hd);
  // Rigged front upper chock-bay RackLatch (hinged at top posts, lifts outward/up -X)
  const latch = group(root, 'RackLatch', [-0.2, 0.98, 0.34]);
  for (const sx of [-0.34, 0.34]) {
    cyl(latch, [sx, 0, 0], 0.034, 0.034, 0.075, p.alloy, p.hd, 'x', 8);
    kstrut(latch, [sx, 0, 0], [sx, -0.18, 0.05], 0.018, p.alloy, p.hd);
  }
  kbox(latch, [0, -0.18, 0.055], [0.72, 0.055, 0.048], p.accent, p.hd);
  kbox(latch, [0, -0.18, 0.088], [0.14, 0.08, 0.024], p.alloy, p.hd);
  // Detachable trio of tarmac orange safety cones on right-hand deck
  const cones = group(root, 'SafetyCones', [0.36, 0.265, 0]);
  safetyCone(cones, 0, 0, -0.16, 0.54, 0.14, p, coneMat);
  safetyCone(cones, 0, 0, 0.18, 0.54, 0.14, p, coneMat);
  safetyCone(cones, 0, 0.16, -0.16, 0.54, 0.14, p, coneMat);
  if (detail) {
    for (const sx of [-0.36, -0.04]) kbox(b, [sx, 0.34, -0.14], [0.18, 0.03, 0.03], p.tire, p.hd);
    kbox(b, [-0.04, 0.56, -0.49], [0.38, 0.036, 0.02], p.dark, p.hd);
    if (p.hd) for (const sx of [-0.52, 0.52]) fastener(b, [sx, 0.27, 0.38], p, 0.022);
  }
  root.animations = [new AnimationClip('Lift chock rack latch', 2.6, [
    rotationTrack('RackLatch', 'x', [0, 0.7, 1.8, 2.6], [0, -1.28, -1.28, 0]),
  ])];
}
