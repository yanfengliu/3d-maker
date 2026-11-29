import * as T from 'three';
import {
  addBackStand, addDockBase, addPlinth, band, box, collar, cone, cyl, group, hose, HPI, orb,
  ring, rotationTrack, shell, solidLathe, strut, torus, tube, type Finish,
} from './airport-gear-handheld-kit';

export function buildFlightCrewClipboard(root: T.Group, p: Finish, detail: boolean) {
  const st = group(root, 'ClipboardStand');
  addPlinth(st, p, detail, 0.84, 0.74, 0.1, 0);
  for (const sx of [-0.22, 0.22]) {
    strut(st, [sx, 0.09, -0.24], [sx, 0.78, -0.16], 0.026, p.edge, 10);
    strut(st, [sx, 0.09, 0.18], [sx, 0.24, 0.18], 0.026, p.edge, 10);
  }
  strut(st, [-0.24, 0.22, 0.18], [0.24, 0.22, 0.18], 0.028, p.tire, 10);
  const cb = group(root, 'ClipboardBody', [0, 0.62, 0.01]);
  cb.rotation.x = -0.44;
  shell(cb, [0, 0, 0], [0.64, 0.88, 0.1], p.primary, 0.14);
  for (const sy of [-0.26, 0.26]) cyl(cb, [-0.33, sy, 0], 0.022, 0.022, 0.1, p.alloy, 'y', 10);
  box(cb, [0.335, -0.02, 0], [0.036, 0.16, 0.06], p.accent);
  box(cb, [0, -0.44, 0.04], [0.58, 0.04, 0.07], p.dark);
  box(cb, [0, -0.02, 0.06], [0.54, 0.74, 0.024], p.stencil);
  box(cb, [0, 0.27, 0.078], [0.46, 0.072, 0.016], p.accent);
  const clip = group(cb, 'PaperClip', [0, 0.39, 0.078]);
  cyl(clip, [0, 0, 0], 0.024, 0.024, 0.28, p.alloy, 'x', 12);
  shell(clip, [0, -0.068, 0.024], [0.3, 0.13, 0.028], p.alloy, 0.22);
  box(clip, [0, -0.105, 0.044], [0.24, 0.034, 0.02], p.accent);
  for (const sy of [0.1, 0.24]) ring(cb, [0.35, sy, 0.02], 0.036, 0.012, 0.024, p.alloy);
  const pen = group(cb, 'CrewPen', [0.35, 0.16, 0.02]);
  tube(pen, [0, 0.02, 0], 0.022, 0.022, 0.42, p.accent, 12);
  cone(pen, [0, -0.23, 0], 0.022, 0.09, p.alloy, p.hd, 10).rotation.x = Math.PI;
  box(pen, [0.026, 0.14, 0], [0.014, 0.12, 0.016], p.alloy);
  if (detail) {
    for (let i = 0; i < 6; i++) box(cb, [0, 0.16 - i * 0.085, 0.078], [0.42, 0.018, 0.014], p.edge);
    box(cb, [0, -0.02, -0.062], [0.36, 0.16, 0.02], p.dark);
  }
  root.animations = [new T.AnimationClip('Lift manifest clip', 2.6, [
    rotationTrack('PaperClip', 'x', [0, 0.65, 1.85, 2.6], [0, -0.82, -0.82, 0]),
  ])];
}

export function buildBaggageScaleHandheld(root: T.Group, p: Finish, detail: boolean) {
  const st = group(root, 'ScaleStand');
  addBackStand(st, p, detail, 0.8, 0.68, 1.24, -0.22);
  tube(st, [0, 1.2, 0.02], 0.044, 0.044, 0.12, p.alloy, 12);
  const sc = group(root, 'ScaleBody', [0, 1.06, 0.02]);
  shell(sc, [0, 0.06, 0], [0.68, 0.16, 0.18], p.primary, 0.36);
  for (const sx of [-0.34, 0.34]) shell(sc, [sx, 0.06, 0], [0.055, 0.145, 0.165], p.accent, 0.36);
  for (const sx of [-0.2, 0.2]) shell(sc, [sx, -0.022, 0], [0.18, 0.036, 0.15], p.tire, 0.3);
  shell(sc, [0, 0.04, 0.065], [0.28, 0.21, 0.14], p.dark, 0.24);
  box(sc, [0, 0.075, 0.144], [0.2, 0.092, 0.022], p.optic);
  for (const sx of [-0.065, 0.065]) cyl(sc, [sx, -0.018, 0.144], 0.024, 0.026, 0.026, p.accent, 'z', 12);
  tube(sc, [0, -0.08, 0], 0.045, 0.04, 0.1, p.alloy, 12);
  torus(sc, [0, -0.14, 0], 0.044, 0.015, p.alloy, p.hd);
  const hook = group(root, 'BagHook', [0, 0.9, 0.02]);
  cyl(hook, [0, 0, 0], 0.028, 0.028, 0.05, p.alloy, 'z', 12);
  for (const sx of [-0.032, 0.032]) strut(hook, [sx, 0, 0], [sx, -0.34, 0], 0.016, p.tire, 8);
  shell(hook, [0, -0.18, 0], [0.125, 0.125, 0.06], p.accent, 0.24);
  box(hook, [0, -0.18, 0.036], [0.068, 0.048, 0.018], p.dark);
  tube(hook, [0, -0.36, 0], 0.036, 0.032, 0.075, p.alloy, 12);
  const jHook = torus(hook, [0.042, -0.46, 0], 0.09, 0.02, p.alloy, p.hd, Math.PI * 1.35);
  jHook.rotation.z = Math.PI * 0.72;
  orb(hook, [0.12, -0.43, 0], 0.026, p.accent, p.hd);
  if (detail) {
    box(sc, [0, 0.155, 0], [0.22, 0.026, 0.09], p.stencil);
    box(sc, [0, 0.04, -0.1], [0.2, 0.12, 0.022], p.edge);
  }
  root.animations = [new T.AnimationClip('Sway luggage hook', 2.8, [
    rotationTrack('BagHook', 'z', [0, 0.7, 1.4, 2.1, 2.8], [0, 0.52, 0, -0.52, 0]),
  ])];
}

export function buildCustomsPassportReader(root: T.Group, p: Finish, detail: boolean) {
  const rd = group(root, 'PassportReaderBase');
  shell(rd, [0, 0.07, 0], [0.88, 0.14, 0.76], p.dark, 0.18);
  shell(rd, [0, 0.26, -0.02], [0.82, 0.28, 0.66], p.primary, 0.18);
  box(rd, [0, 0.22, 0.32], [0.64, 0.07, 0.032], p.dark);
  box(rd, [-0.14, 0.22, 0.344], [0.24, 0.032, 0.018], p.optic);
  box(rd, [0.18, 0.22, 0.344], [0.16, 0.032, 0.018], p.accent);
  // Glass optical MRZ reading platen (left side)
  box(rd, [-0.08, 0.41, 0.01], [0.46, 0.034, 0.44], p.inset);
  box(rd, [-0.08, 0.426, 0.01], [0.4, 0.02, 0.38], p.optic);
  box(rd, [-0.32, 0.43, 0.01], [0.032, 0.055, 0.44], p.alloy);
  // Contactless RFID pad (right side) + rear hinge tower
  shell(rd, [0.28, 0.416, 0.01], [0.18, 0.038, 0.4], p.accent, 0.2);
  shell(rd, [-0.08, 0.46, -0.25], [0.5, 0.17, 0.12], p.dark, 0.16);
  const cover = group(root, 'ScanCover', [-0.08, 0.51, -0.2]);
  cyl(cover, [0, 0, 0], 0.022, 0.022, 0.44, p.alloy, 'x', 12);
  shell(cover, [0, 0.06, 0.22], [0.48, 0.1, 0.46], p.primary, 0.26);
  box(cover, [0, 0.118, 0.22], [0.26, 0.024, 0.2], p.accent);
  box(cover, [0, 0.03, 0.456], [0.22, 0.038, 0.032], p.alloy);
  const pass = group(root, 'PassportBook', [0.28, 0.46, 0.02]);
  shell(pass, [0, 0, 0], [0.16, 0.044, 0.24], p.accent, 0.14);
  box(pass, [0.074, 0, 0], [0.022, 0.026, 0.21], p.stencil);
  cyl(pass, [0, 0.028, 0], 0.042, 0.042, 0.016, p.stencil, 'y', 14);
  if (detail) {
    box(rd, [0, 0.26, -0.36], [0.24, 0.1, 0.032], p.edge);
    for (const sx of [-0.08, 0.08]) cyl(rd, [sx, 0.26, -0.382], 0.024, 0.024, 0.024, p.alloy, 'z', 10);
    box(cover, [0, 0.136, 0.22], [0.14, 0.016, 0.08], p.stencil);
  }
  root.animations = [new T.AnimationClip('Open passport hood', 2.8, [
    rotationTrack('ScanCover', 'x', [0, 0.7, 1.9, 2.8], [0, -1.12, -1.12, 0]),
  ])];
}

export function buildPortableLabelPrinter(root: T.Group, p: Finish, detail: boolean) {
  const dock = group(root, 'PrinterDock');
  addDockBase(dock, p, detail, 0.78, 0.7, 0.11);
  const pr = group(root, 'LabelPrinterBody', [0, 0.22, 0]);
  shell(pr, [0, 0.28, 0], [0.46, 0.52, 0.34], p.primary, 0.2);
  for (const sx of [-0.22, 0.22]) for (const sz of [-0.16, 0.16]) box(pr, [sx, 0.28, sz], [0.056, 0.44, 0.056], p.accent);
  shell(pr, [0, 0.22, 0.178], [0.34, 0.26, 0.036], p.dark, 0.16);
  box(pr, [0, 0.28, 0.204], [0.24, 0.095, 0.02], p.optic);
  for (const sx of [-0.08, 0, 0.08]) cyl(pr, [sx, 0.16, 0.204], 0.026, 0.026, 0.024, sx === 0 ? p.accent : p.stencil, 'z', 12);
  shell(pr, [0, 0.28, -0.195], [0.16, 0.36, 0.06], p.alloy, 0.2);
  // Media bay cheeks + visible thermal label roll inside
  for (const sx of [-0.2, 0.2]) shell(pr, [sx, 0.56, -0.01], [0.055, 0.12, 0.3], p.dark, 0.18);
  cyl(pr, [0, 0.53, -0.02], 0.085, 0.085, 0.33, p.stencil, 'x', 16);
  cyl(pr, [0, 0.53, -0.02], 0.032, 0.032, 0.36, p.dark, 'x', 12);
  // Front feed slot + emerging printed baggage barcode ticket strip
  box(pr, [0, 0.45, 0.186], [0.34, 0.048, 0.034], p.dark);
  const ticket = box(pr, [0, 0.42, 0.26], [0.24, 0.022, 0.16], p.stencil);
  ticket.rotation.x = 0.48;
  const lid = group(pr, 'PaperLid', [0, 0.63, -0.15]);
  cyl(lid, [0, 0, 0], 0.02, 0.02, 0.38, p.alloy, 'x', 10);
  shell(lid, [0, 0.06, 0.15], [0.44, 0.1, 0.33], p.primary, 0.24);
  box(lid, [0, 0.025, 0.326], [0.18, 0.042, 0.032], p.accent);
  box(lid, [0, 0.008, 0.312], [0.36, 0.018, 0.022], p.alloy);
  if (detail) {
    for (let i = 0; i < 5; i++) box(ticket, [-0.08 + i * 0.04, 0.016, 0.01], [0.016, 0.01, 0.09], p.dark);
    box(lid, [0, 0.118, 0.15], [0.24, 0.02, 0.12], p.accent);
  }
  root.animations = [new T.AnimationClip('Open paper roll bay', 2.8, [
    rotationTrack('PaperLid', 'x', [0, 0.7, 1.9, 2.8], [0, -1.22, -1.22, 0]),
  ])];
}

export function buildAirportCafeCoffeeTray(root: T.Group, p: Finish, detail: boolean) {
  const tr = group(root, 'CoffeeTray');
  shell(tr, [0, 0.048, 0], [0.88, 0.096, 0.84], p.primary, 0.22);
  for (const sz of [-0.39, 0.39]) shell(tr, [0, 0.16, sz], [0.84, 0.17, 0.06], p.primary, 0.16);
  for (const sx of [-0.41, 0.41]) shell(tr, [sx, 0.16, 0], [0.06, 0.17, 0.8], p.primary, 0.16);
  shell(tr, [0, 0.18, 0], [0.24, 0.22, 0.24], p.primary, 0.32);
  const cupSpots: readonly [number, number, boolean][] = [
    [-0.22, -0.2, false], [0.22, -0.2, false], [-0.22, 0.2, false], [0.22, 0.2, true],
  ];
  for (const [cx, cz, isHero] of cupSpots) {
    tube(tr, [cx, 0.32, cz], 0.132, 0.094, 0.48, p.stencil, 12);
    tube(tr, [cx, 0.3, cz], 0.132, 0.116, 0.2, p.accent, 12);
    collar(tr, [cx, 0.562, cz], 0.142, 0.018, 0.032, p.stencil, p.hd);
    tube(tr, [cx, 0.542, cz], 0.118, 0.118, 0.022, p.dark, 12);
    if (!isHero) {
      solidLathe(tr, [cx, 0.57, cz], [[0.144, 0], [0.14, 0.04], [0.12, 0.078], [0.11, 0.082]], p.dark, p.hd, 12);
      strut(tr, [cx + 0.03, 0.62, cz + 0.02], [cx + 0.09, 0.74, cz + 0.06], 0.012, p.primary, 8);
    }
  }
  const lid = group(root, 'CupLid', [0.22, 0.578, 0.062]);
  cyl(lid, [0, 0, 0], 0.018, 0.018, 0.08, p.accent, 'x', 10);
  solidLathe(lid, [0, 0, 0.138], [[0.144, 0], [0.14, 0.04], [0.12, 0.078], [0.11, 0.082]], p.accent, p.hd, 12);
  box(lid, [0, 0.084, 0.22], [0.055, 0.026, 0.04], p.dark);
  const bag = group(root, 'PastryBag', [0, 0.35, -0.02]);
  shell(bag, [0, 0.06, 0], [0.14, 0.28, 0.18], p.stencil, 0.2);
  shell(bag, [0, 0.21, 0], [0.15, 0.055, 0.19], p.accent, 0.18);
  if (detail) {
    for (const [cx, cz] of cupSpots) cyl(tr, [cx, 0.3, cz + 0.134], 0.044, 0.044, 0.018, p.stencil, 'z', 10);
    box(tr, [0, 0.16, 0.428], [0.26, 0.075, 0.022], p.accent);
  }
  root.animations = [new T.AnimationClip('Flip coffee cup lid', 2.6, [
    rotationTrack('CupLid', 'x', [0, 0.65, 1.85, 2.6], [0, -1.18, -1.18, 0]),
  ])];
}

export function buildDutyFreeShoppingBag(root: T.Group, p: Finish, detail: boolean) {
  const b = group(root, 'DutyFreeTote');
  addPlinth(b, p, detail, 0.9, 0.66, 0.08, 0);
  shell(b, [0, 0.49, 0], [0.72, 0.84, 0.42], p.primary, 0.08);
  for (const sx of [-0.365, 0.365]) box(b, [sx, 0.49, 0], [0.024, 0.74, 0.05], p.dark);
  shell(b, [0, 0.86, 0], [0.74, 0.1, 0.44], p.primary, 0.08);
  box(b, [0, 0.56, 0.222], [0.68, 0.1, 0.022], p.accent);
  box(b, [0, 0.56, 0.238], [0.34, 0.068, 0.016], p.stencil);
  for (const sx of [-0.16, 0.16]) {
    band(b, [sx, 0.86, 0.224], 0.032, 0.01, 0.022, p.accent, 'z');
    band(b, [sx, 0.86, -0.224], 0.032, 0.01, 0.022, p.accent, 'z');
  }
  hose(b, [[-0.16, 0.86, -0.21], [-0.14, 1.12, -0.21], [0, 1.2, -0.21], [0.14, 1.12, -0.21], [0.16, 0.86, -0.21]], 0.022, p.accent, p.hd);
  const handle = group(root, 'BagHandle', [0, 0.86, 0.22]);
  for (const sx of [-0.16, 0.16]) cyl(handle, [sx, 0, 0], 0.024, 0.024, 0.036, p.alloy, 'z', 10);
  hose(handle, [[-0.16, 0, 0], [-0.14, 0.26, 0], [0, 0.34, 0], [0.14, 0.26, 0], [0.16, 0, 0]], 0.022, p.accent, p.hd);
  const gift = group(root, 'GiftBox', [0, 0.94, 0]);
  shell(gift, [0, 0.06, 0], [0.4, 0.24, 0.26], p.stencil, 0.12);
  box(gift, [0, 0.06, 0], [0.062, 0.256, 0.278], p.accent);
  box(gift, [0, 0.06, 0], [0.418, 0.256, 0.062], p.accent);
  for (const sx of [-0.055, 0.055]) torus(gift, [sx, 0.21, 0], 0.045, 0.014, p.accent, p.hd);
  if (detail) {
    for (let i = 0; i < 6; i++) box(b, [-0.12 + i * 0.048, 0.56, 0.252], [0.018, 0.048, 0.01], p.dark);
    box(b, [0, 0.56, -0.222], [0.68, 0.1, 0.022], p.accent);
  }
  root.animations = [new T.AnimationClip('Swing tote handle', 2.6, [
    rotationTrack('BagHandle', 'x', [0, 0.65, 1.85, 2.6], [0, 0.78, 0.78, 0]),
  ])];
}

export function buildTravelNeckPillowKit(root: T.Group, p: Finish, detail: boolean) {
  const st = group(root, 'PillowStand');
  addPlinth(st, p, detail, 0.84, 0.78, 0.11, 0);
  solidLathe(st, [0, 0.1, 0], [[0.2, 0], [0.18, 0.28], [0.15, 0.56], [0.14, 0.74], [0.06, 0.82]], p.dark, p.hd, 18);
  // Contoured U-shaped memory-foam neck pillow wrapping around neck form (open front +Z)
  const arc = torus(st, [0, 0.48, 0], 0.27, 0.135, p.primary, p.hd, Math.PI * 1.48);
  arc.rotation.set(HPI, 0, Math.PI * 0.76);
  for (const sx of [-0.197, 0.197]) {
    orb(st, [sx, 0.48, 0.184], 0.135, p.primary, p.hd);
    cyl(st, [sx * 0.9, 0.48, 0.305], 0.036, 0.036, 0.032, p.accent, 'z', 12);
  }
  orb(st, [0, 0.56, -0.24], 0.14, p.primary, p.hd, [1.2, 0.9, 0.9]);
  // Earplug travel pod on right bolster carabiner
  torus(st, [0.37, 0.43, 0.06], 0.032, 0.01, p.alloy, p.hd);
  tube(st, [0.39, 0.33, 0.06], 0.048, 0.048, 0.14, p.accent, 14);
  tube(st, [0.39, 0.405, 0.06], 0.052, 0.052, 0.03, p.alloy, 14);
  const clasp = group(root, 'SnapClasp', [-0.175, 0.48, 0.315]);
  cyl(clasp, [0, 0, 0], 0.024, 0.024, 0.036, p.alloy, 'z', 12);
  shell(clasp, [0.16, 0, 0.016], [0.32, 0.068, 0.028], p.accent, 0.24);
  cyl(clasp, [0.29, 0, 0.034], 0.024, 0.024, 0.022, p.alloy, 'z', 12);
  const mask = group(root, 'SleepMask', [0, 0.76, 0]);
  torus(mask, [0, 0, 0], 0.165, 0.02, p.tire, p.hd).rotation.x = HPI;
  for (const sx of [-0.075, 0.075]) orb(mask, [sx, 0, 0.165], 0.078, p.accent, p.hd, [1.1, 0.72, 0.36]);
  box(mask, [0, 0.01, 0.168], [0.09, 0.055, 0.036], p.accent);
  if (detail) {
    const welt = torus(st, [0, 0.61, 0], 0.27, 0.018, p.accent, p.hd, Math.PI * 1.38);
    welt.rotation.set(HPI, 0, Math.PI * 0.81);
    box(st, [0, 0.44, -0.402], [0.16, 0.045, 0.024], p.alloy);
  }
  root.animations = [new T.AnimationClip('Unsnap pillow clasp', 2.6, [
    rotationTrack('SnapClasp', 'y', [0, 0.65, 1.85, 2.6], [0, -0.96, -0.96, 0]),
  ])];
}
