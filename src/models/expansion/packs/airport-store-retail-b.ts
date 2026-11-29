import * as T from 'three';
import { fastener } from '../../hd-detail';
import { box, group, rotationTrack, spinTrack, strut, tube } from '../../parts';
import type { Finish } from '../../parts';
import {
  carryOnCase,
  cyl,
  glow,
  headerBox,
  hingeKnuckles,
  HPI,
  matte,
  metal,
  orb,
  plushBear,
  plushPlane,
  rbox,
  retailGlass,
  torus,
} from './airport-store-retail-kit';

export function airportElectronicsKiosk(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'ElectronicsKiosk');
  const techGlow = glow('#cceeff', '#48b8f0', 0.62, 'Tech screen glow');
  const packMat = matte('#e6e8ec', 0.82, 'Tech packaging');
  const darkSoft = matte('#252a30', 0.86, 'Headphone cushion');

  rbox(g, [0, 0.05, 0], [1.46, 0.1, 0.8], p.dark, p.hd);
  rbox(g, [0, 0.46, 0], [1.52, 0.72, 0.86], p.primary, p.hd);
  rbox(g, [0, 0.76, 0], [1.55, 0.036, 0.89], p.accent, p.hd);
  rbox(g, [0, 0.848, 0.01], [1.58, 0.056, 0.92], p.stencil, p.hd);
  rbox(g, [0, 1.38, -0.34], [1.48, 1.08, 0.14], p.primary, p.hd);
  headerBox(g, [0, 1.92, -0.34], 1.54, 0.2, 0.2, p, techGlow, detail);

  for (let row = 0; row < 2; row++) {
    const py = 1.2 + row * 0.34;
    for (let i = 0; i < 4; i++) {
      const px = -0.48 + i * 0.32;
      cyl(g, [px, py + 0.06, -0.22], 0.01, 0.01, 0.1, p.alloy, 'z', 6, p.hd);
      rbox(g, [px, py - 0.04, -0.21], [0.16, 0.2, 0.05], (row + i) % 2 === 0 ? packMat : p.accent, p.hd);
    }
  }

  for (const bx of [-0.14, 0.02, 0.16]) {
    rbox(g, [bx, 0.9, 0.08], [0.11, 0.055, 0.18], bx === 0.02 ? p.accent : p.dark, p.hd);
  }
  cyl(g, [-0.48, 0.88, 0.14], 0.085, 0.095, 0.028, p.dark, 'y', 12, p.hd);
  cyl(g, [-0.48, 1.04, 0.14], 0.016, 0.018, 0.3, p.alloy, 'y', 8, p.hd);
  rbox(g, [-0.48, 1.18, 0.14], [0.12, 0.024, 0.05], p.dark, p.hd);

  const phones = group(root, 'DemoHeadphones', [-0.48, 1.06, 0.14]);
  for (const sx of [-0.08, 0.08]) {
    cyl(phones, [sx, -0.02, 0], 0.054, 0.054, 0.042, p.accent, 'x', 10, p.hd);
    cyl(phones, [sx * 0.72, -0.02, 0], 0.046, 0.046, 0.022, darkSoft, 'x', 10, p.hd);
    strut(phones, [sx, 0.01, 0], [sx * 0.76, 0.13, 0], 0.014, p.dark, 8);
  }
  rbox(phones, [0, 0.135, 0], [0.15, 0.028, 0.036], p.dark, p.hd);

  cyl(g, [0.46, 0.95, 0.18], 0.032, 0.042, 0.18, p.alloy, 'y', 10, p.hd);
  const tablet = group(root, 'DemoTablet', [0.46, 1.04, 0.18]);
  cyl(tablet, [0, 0, 0], 0.024, 0.024, 0.08, p.dark, 'x', 8, p.hd);
  const tilt = group(tablet, '', [0, 0.02, 0]);
  tilt.rotation.x = -0.34;
  rbox(tilt, [0, 0.12, 0], [0.34, 0.24, 0.028], p.dark, p.hd);
  box(tilt, [0, 0.12, 0.018], [0.29, 0.19, 0.014], techGlow);

  if (detail) {
    for (const sx of [-0.44, 0.44]) box(g, [sx, 0.42, 0.442], [0.44, 0.48, 0.022], p.dark);
    box(g, [0, 1.38, -0.422], [1.26, 0.92, 0.022], p.dark);
    if (p.hd) for (const sx of [-0.62, 0.62]) fastener(g, [sx, 0.84, 0.47], p, 0.02).rotation.x = HPI;
  }

  root.animations = [
    new T.AnimationClip('Tilt demo tablet', 2.8, [
      rotationTrack('DemoTablet', 'x', [0, 0.7, 1.4, 2.1, 2.8], [0, 0.4, 0, -0.38, 0]),
    ]),
  ];
}

export function sunglassesDisplayTower(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'SunglassesTower');
  const crownGlow = glow('#fff3d4', '#ffd078', 0.5, 'Eyewear topper glow');
  const bronze = metal('#c89a56', 0.38, 0.5, 'Eyewear bronze');
  const lensDark = matte('#1e242c', 0.24, 'Sunglass dark lens');
  const lensAmber = matte('#8c5628', 0.24, 'Sunglass amber lens');

  rbox(g, [0, 0.06, 0], [0.84, 0.12, 0.84], p.dark, p.hd);
  rbox(g, [0, 0.27, 0], [0.68, 0.3, 0.68], p.primary, p.hd);
  rbox(g, [0, 0.43, 0], [0.72, 0.036, 0.72], p.accent, p.hd);
  cyl(g, [0, 0.46, 0], 0.18, 0.2, 0.044, p.alloy, 'y', 14, p.hd);

  const stand = group(root, 'EyewearStand', [0, 0.48, 0]);
  cyl(stand, [0, -0.02, 0], 0.044, 0.044, 0.06, p.dark, 'y', 10, p.hd);
  cyl(stand, [0, 0.04, 0], 0.12, 0.14, 0.08, bronze, 'y', 12, p.hd);
  rbox(stand, [0, 0.75, 0], [0.36, 1.34, 0.36], p.primary, p.hd);

  for (const sx of [-1, 1]) {
    box(stand, [sx * 0.194, 0.75, 0], [0.024, 1.18, 0.26], bronze);
    box(stand, [sx * 0.208, 0.75, 0], [0.014, 1.1, 0.2], p.optic);
  }
  for (const sz of [-1, 1]) {
    for (let r = 0; r < 5; r++) {
      const gy = 0.24 + r * 0.24;
      cyl(stand, [0, gy, sz * 0.21], 0.01, 0.01, 0.08, p.alloy, 'z', 6, p.hd);
      box(stand, [0, gy + 0.015, sz * 0.24], [0.22, 0.016, 0.016], r % 2 === 0 ? bronze : p.dark);
      for (const lx of [-0.062, 0.062]) {
        box(stand, [lx, gy, sz * 0.245], [0.082, 0.054, 0.018], r % 2 === 0 ? lensDark : lensAmber);
      }
    }
  }

  rbox(stand, [0, 1.48, 0], [0.46, 0.16, 0.46], p.accent, p.hd);
  for (const sz of [-1, 1]) box(stand, [0, 1.48, sz * 0.242], [0.34, 0.09, 0.016], crownGlow);
  for (const sx of [-1, 1]) box(stand, [sx * 0.242, 1.48, 0], [0.016, 0.09, 0.34], crownGlow);

  const tray = group(root, 'MirrorTray', [0, 0.45, 0.28]);
  rbox(tray, [0, 0.014, 0], [0.28, 0.024, 0.14], bronze, p.hd);
  rbox(tray, [-0.05, 0.044, 0], [0.14, 0.044, 0.075], p.dark, p.hd);
  box(tray, [0.08, 0.032, 0], [0.075, 0.016, 0.075], p.stencil);

  if (detail) {
    for (const sx of [-0.188, 0.188]) {
      for (const sz of [-0.188, 0.188]) box(stand, [sx, 0.75, sz], [0.022, 1.32, 0.022], bronze);
    }
    if (p.hd) cyl(stand, [0, 1.58, 0], 0.08, 0.1, 0.04, bronze, 'y', 12, true);
  }

  root.animations = [
    new T.AnimationClip('Spin eyewear tower', 4.2, [spinTrack('EyewearStand', 'y', 4.2, 1)]),
  ];
}

export function airportPastryVitrine(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'PastryVitrine');
  const crust = matte('#d49442', 0.85, 'Croissant pastry');
  const muffin = matte('#7a482c', 0.86, 'Chocolate muffin');
  const berry = matte('#c44454', 0.76, 'Berry tart glaze');
  const warmLed = glow('#fff1cc', '#ffd076', 0.48, 'Vitrine case LED');

  rbox(g, [0, 0.05, 0], [1.5, 0.1, 0.84], p.dark, p.hd);
  rbox(g, [0, 0.43, 0], [1.56, 0.66, 0.9], p.primary, p.hd);
  rbox(g, [0, 0.79, 0.02], [1.62, 0.064, 0.96], p.dark, p.hd);

  for (const sx of [-0.72, 0.72]) {
    box(g, [sx, 1.18, -0.38], [0.05, 0.72, 0.05], p.dark);
    strut(g, [sx, 0.82, 0.42], [sx, 1.52, 0.22], 0.024, p.dark, 8);
    box(g, [sx, 1.52, -0.08], [0.05, 0.048, 0.64], p.dark);
    retailGlass(g, [sx, 1.17, 0], [0.02, 0.66, 0.64]);
  }
  rbox(g, [0, 1.53, -0.08], [1.5, 0.044, 0.64], p.dark, p.hd);
  box(g, [0, 1.5, 0.06], [1.34, 0.018, 0.06], warmLed);
  const frontGlass = retailGlass(g, [0, 1.17, 0.32], [1.4, 0.72, 0.02]);
  frontGlass.rotation.x = -0.28;

  box(g, [0.35, 1.17, -0.38], [0.68, 0.68, 0.036], p.dark);
  retailGlass(g, [0.35, 1.17, -0.38], [0.58, 0.58, 0.018]);

  for (const sy of [1.02, 1.26]) {
    box(g, [0, sy, -0.02], [1.36, 0.028, 0.54], p.alloy);
    box(g, [0, sy, 0.262], [1.36, 0.022, 0.016], p.accent);
  }
  for (let i = 0; i < 4; i++) {
    const mx = -0.48 + i * 0.32;
    cyl(g, [mx, 1.32, 0.02], 0.068, 0.052, 0.07, p.stencil, 'y', 9, p.hd);
    orb(g, [mx, 1.37, 0.02], 0.072, i % 2 === 0 ? muffin : crust, p.hd, [1, 0.75, 1]);
  }
  for (let i = 0; i < 3; i++) {
    const tx = -0.44 + i * 0.44;
    cyl(g, [tx, 0.85, 0.06], 0.095, 0.088, 0.044, crust, 'y', 10, p.hd);
    orb(g, [tx, 0.88, 0.06], 0.076, berry, p.hd, [1, 0.42, 1]);
  }

  const platters = group(root, 'PastryPlatters', [0, 1.04, 0.02]);
  for (const px of [-0.34, 0.34]) {
    rbox(platters, [px, 0.012, 0], [0.54, 0.022, 0.38], p.dark, p.hd);
    for (const cx of [-0.14, 0.14]) {
      orb(platters, [px + cx, 0.062, 0], 0.075, crust, p.hd, [1.4, 0.62, 0.85]);
      orb(platters, [px + cx - 0.06, 0.054, 0.03], 0.045, p.accent, p.hd);
      orb(platters, [px + cx + 0.06, 0.054, 0.03], 0.045, p.accent, p.hd);
    }
  }

  const door = group(root, 'ServiceDoor', [-0.7, 1.17, -0.39]);
  hingeKnuckles(door, [-0.24, 0.24], 0, 0, 0.016, p.accent, p.hd);
  box(door, [0.022, 0, 0], [0.044, 0.66, 0.032], p.alloy);
  box(door, [0.678, 0, 0], [0.044, 0.66, 0.032], p.alloy);
  box(door, [0.35, 0.31, 0], [0.62, 0.04, 0.032], p.alloy);
  box(door, [0.35, -0.31, 0], [0.62, 0.04, 0.032], p.alloy);
  retailGlass(door, [0.35, 0, 0], [0.6, 0.56, 0.016]);
  rbox(door, [0.64, 0, -0.034], [0.03, 0.18, 0.032], p.accent, p.hd);

  if (detail) {
    for (let i = 0; i < 7; i++) box(g, [-0.6 + i * 0.2, 0.43, 0.462], [0.07, 0.52, 0.022], p.dark);
    for (const sx of [-0.46, 0, 0.46]) box(g, [sx, 0.86, 0.26], [0.1, 0.055, 0.014], p.dark);
    if (p.hd) for (const sx of [-0.66, 0.66]) fastener(g, [sx, 0.79, 0.51], p, 0.02).rotation.x = HPI;
  }

  root.animations = [
    new T.AnimationClip('Open service door', 3.2, [
      rotationTrack('ServiceDoor', 'y', [0, 0.9, 2.2, 3.2], [0, 1.44, 1.44, 0]),
    ]),
  ];
}

export function selfCheckoutRetailKiosk(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'SelfCheckout');
  const uiGlow = glow('#d4f5ff', '#52c8e8', 0.58, 'Checkout UI glow');
  const openGlow = glow('#c8ffe8', '#44dc96', 0.68, 'Open lane beacon');

  rbox(g, [-0.22, 0.05, 0], [0.64, 0.1, 0.72], p.dark, p.hd);
  rbox(g, [-0.22, 0.48, 0], [0.68, 0.76, 0.76], p.primary, p.hd);
  rbox(g, [-0.22, 0.88, 0], [0.72, 0.052, 0.8], p.stencil, p.hd);
  box(g, [-0.22, 0.912, 0.08], [0.32, 0.016, 0.28], p.optic);

  rbox(g, [0.38, 0.66, 0], [0.54, 0.06, 0.68], p.alloy, p.hd);
  rbox(g, [0.6, 0.34, 0], [0.09, 0.68, 0.56], p.dark, p.hd);
  box(g, [0.34, 0.56, 0], [0.46, 0.048, 0.12], p.dark);

  strut(g, [0.1, 0.88, 0.22], [0.18, 0.98, 0.24], 0.018, p.alloy, 8);
  const pad = rbox(g, [0.18, 1.0, 0.24], [0.14, 0.045, 0.18], p.dark, p.hd);
  pad.rotation.x = 0.4;

  rbox(g, [-0.22, 1.12, -0.22], [0.22, 0.44, 0.14], p.dark, p.hd);
  const screenHead = group(g, '', [-0.22, 1.38, -0.1]);
  screenHead.rotation.x = -0.22;
  rbox(screenHead, [0, 0, 0], [0.54, 0.42, 0.08], p.dark, p.hd);
  box(screenHead, [0, 0.01, 0.046], [0.46, 0.33, 0.014], uiGlow);
  box(screenHead, [0, -0.18, 0.046], [0.46, 0.028, 0.014], p.accent);

  cyl(g, [-0.46, 1.36, -0.28], 0.024, 0.028, 0.96, p.alloy, 'y', 10, p.hd);
  cyl(g, [-0.46, 1.82, -0.28], 0.064, 0.064, 0.14, openGlow, 'y', 12, p.hd);
  cyl(g, [-0.46, 1.9, -0.28], 0.068, 0.068, 0.03, p.accent, 'y', 12, p.hd);

  box(g, [-0.22, 0.72, 0.388], [0.1, 0.12, 0.012], p.stencil);
  const flap = group(root, 'ReceiptFlap', [-0.22, 0.78, 0.4]);
  cyl(flap, [0, 0, -0.014], 0.016, 0.016, 0.26, p.dark, 'x', 8, p.hd);
  rbox(flap, [0, -0.07, 0.008], [0.24, 0.14, 0.024], p.alloy, p.hd);
  box(flap, [0, -0.135, 0.02], [0.24, 0.026, 0.022], p.accent);

  const basket = group(root, 'ShoppingBasket', [0.38, 0.69, 0]);
  rbox(basket, [0, 0.11, 0], [0.36, 0.22, 0.26], p.accent, p.hd);
  rbox(basket, [0, 0.225, 0], [0.39, 0.03, 0.29], p.dark, p.hd);
  strut(basket, [-0.14, 0.23, 0], [0.14, 0.23, 0], 0.014, p.alloy, 8);

  if (detail) {
    box(g, [-0.22, 0.34, 0.392], [0.46, 0.42, 0.02], p.dark);
    for (const sz of [-0.14, 0.14]) strut(g, [0.1, 0.82, sz], [0.36, 0.82, sz], 0.012, p.alloy, 6);
    if (p.hd) for (const sx of [-0.48, 0.04]) fastener(g, [sx, 0.88, 0.41], p, 0.02).rotation.x = HPI;
  }

  root.animations = [
    new T.AnimationClip('Print receipt', 2.8, [
      rotationTrack('ReceiptFlap', 'x', [0, 0.8, 2.0, 2.8], [0, -0.96, -0.96, 0]),
    ]),
  ];
}

export function airportCoffeeCondimentBar(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'CondimentBar');
  const steel = metal('#b8c0c4', 0.38, 0.48, 'Cafe stainless');

  rbox(g, [0, 0.05, 0], [1.64, 0.1, 0.78], p.dark, p.hd);
  rbox(g, [0, 0.49, -0.2], [1.7, 0.78, 0.42], p.primary, p.hd);
  rbox(g, [0.32, 0.49, 0.18], [1.06, 0.78, 0.46], p.primary, p.hd);
  rbox(g, [-0.79, 0.49, 0.18], [0.12, 0.78, 0.46], p.primary, p.hd);
  box(g, [-0.47, 0.14, 0.18], [0.56, 0.08, 0.44], p.dark);
  box(g, [-0.47, 0.3, 0.39], [0.54, 0.32, 0.04], p.primary);
  box(g, [-0.47, 0.83, 0.39], [0.54, 0.1, 0.04], p.primary);
  rbox(g, [0, 0.91, 0.02], [1.76, 0.068, 0.88], p.stencil, p.hd);

  rbox(g, [0, 1.18, -0.24], [1.66, 0.48, 0.32], p.primary, p.hd);
  rbox(g, [0, 1.43, -0.24], [1.7, 0.04, 0.36], p.accent, p.hd);
  for (const cx of [-0.56, -0.34, -0.12]) {
    cyl(g, [cx, 1.24, -0.02], 0.072, 0.074, 0.56, steel, 'y', 12, p.hd);
    cyl(g, [cx, 1.53, -0.02], 0.064, 0.064, 0.04, p.stencil, 'y', 10, p.hd);
  }
  rbox(g, [0.28, 1.06, 0.06], [0.22, 0.22, 0.16], steel, p.hd);
  box(g, [0.28, 1.07, 0.148], [0.14, 0.14, 0.014], p.stencil);
  rbox(g, [0.64, 1.01, 0.06], [0.28, 0.12, 0.22], p.dark, p.hd);
  for (const sx of [0.56, 0.72]) box(g, [sx, 1.09, 0.06], [0.09, 0.07, 0.14], p.accent);

  const flap = group(root, 'ChuteFlap', [-0.47, 0.77, 0.4]);
  cyl(flap, [0, 0, -0.012], 0.018, 0.018, 0.52, p.dark, 'x', 8, p.hd);
  rbox(flap, [0, -0.14, 0.008], [0.46, 0.27, 0.026], steel, p.hd);
  box(flap, [0, -0.15, 0.026], [0.28, 0.07, 0.014], p.accent);

  const carafes = group(root, 'CreamerCarafes', [-0.14, 0.945, 0.22]);
  rbox(carafes, [0, 0.012, 0], [0.42, 0.024, 0.22], p.dark, p.hd);
  for (const [cx, capMat] of [[-0.1, p.accent], [0.1, p.primary]] as const) {
    cyl(carafes, [cx, 0.15, 0], 0.064, 0.072, 0.26, steel, 'y', 12, p.hd);
    cyl(carafes, [cx, 0.295, 0], 0.056, 0.064, 0.044, capMat, 'y', 10, p.hd);
    box(carafes, [cx + 0.074, 0.18, 0], [0.026, 0.14, 0.026], p.dark);
  }

  if (detail) {
    for (const sx of [0.06, 0.46]) box(g, [sx, 0.49, 0.422], [0.32, 0.54, 0.02], p.dark);
    for (const sx of [-0.52, 0, 0.52]) box(g, [sx, 0.49, -0.422], [0.38, 0.54, 0.02], p.dark);
    if (p.hd) for (const sx of [-0.74, 0.74]) fastener(g, [sx, 0.91, 0.47], p, 0.02).rotation.x = HPI;
  }

  root.animations = [
    new T.AnimationClip('Swing waste chute', 2.8, [
      rotationTrack('ChuteFlap', 'x', [0, 0.8, 2.0, 2.8], [0, -0.88, -0.88, 0]),
    ]),
  ];
}

export function plushToyGiftBin(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'PlushBin');
  const honey = matte('#c89252', 0.9, 'Plush honey bear');
  const cocoa = matte('#7a5034', 0.9, 'Plush cocoa bear');
  const sky = matte('#5892bc', 0.88, 'Plush sky plane');
  const cream = matte('#ede2c8', 0.9, 'Plush snout cream');

  cyl(g, [0, 0.06, 0], 0.54, 0.56, 0.12, p.dark, 'y', 16, p.hd);
  cyl(g, [0, 0.34, 0], 0.53, 0.55, 0.46, p.primary, 'y', 16, p.hd);
  cyl(g, [0, 0.55, 0], 0.56, 0.56, 0.05, p.accent, 'y', 16, p.hd);
  cyl(g, [0, 0.72, 0], 0.48, 0.49, 0.44, honey, 'y', 14, p.hd);

  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    cyl(g, [Math.cos(a) * 0.515, 0.76, Math.sin(a) * 0.515], 0.013, 0.013, 0.42, p.alloy, 'y', 6, p.hd);
  }
  const rim = torus(g, [0, 0.96, 0], 0.52, 0.044, p.primary, p.hd);
  rim.rotation.x = HPI;

  plushBear(g, [-0.26, 0.88, -0.18], 0.86, cocoa, cream, p.hd);
  plushBear(g, [0.24, 0.88, -0.16], 0.86, honey, cream, p.hd);
  plushPlane(g, [-0.22, 0.92, 0.2], 0.9, sky, p.stencil, p.hd);
  plushPlane(g, [0.24, 0.92, 0.18], 0.86, p.accent, cream, p.hd);

  const toppers = group(root, 'PlushToppers', [0, 0.94, 0]);
  plushBear(toppers, [-0.08, 0, -0.02], 1.05, honey, cream, p.hd);
  plushPlane(toppers, [0.16, 0.06, 0.08], 0.95, sky, p.accent, p.hd);

  for (const sx of [-0.52, 0.52]) {
    cyl(g, [sx, 1.32, -0.14], 0.022, 0.026, 0.76, p.dark, 'y', 10, p.hd);
    orb(g, [sx, 1.71, -0.14], 0.034, p.accent, p.hd);
  }

  const header = group(root, 'SignHeader', [0, 1.62, -0.14]);
  cyl(header, [0, 0, 0], 0.018, 0.018, 1.08, p.alloy, 'x', 8, p.hd);
  rbox(header, [0, 0.02, 0], [0.88, 0.28, 0.048], p.accent, p.hd);
  for (const sz of [-1, 1]) {
    box(header, [0, 0.02, sz * 0.03], [0.76, 0.18, 0.014], p.stencil);
    box(header, [0, 0.02, sz * 0.04], [0.46, 0.048, 0.01], p.primary);
  }

  if (detail) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const slat = box(g, [Math.cos(a) * 0.548, 0.34, Math.sin(a) * 0.548], [0.024, 0.36, 0.06], p.dark);
      slat.rotation.y = -a;
    }
    if (p.hd) for (const sx of [-0.52, 0.52]) tube(g, [sx, 1.0, -0.14], 0.042, 0.042, 0.04, p.alloy, 10);
  }

  root.animations = [
    new T.AnimationClip('Sway sign header', 3.2, [
      rotationTrack('SignHeader', 'x', [0, 0.8, 1.6, 2.4, 3.2], [0, 0.42, 0, -0.42, 0]),
    ]),
  ];
}

export function luggageShopDisplayRiser(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'LuggageRiser');
  const portalGlow = glow('#fff1d4', '#ffd078', 0.5, 'Boutique portal glow');
  const navyCase = matte('#2a3e54', 0.65, 'Carry-on navy');
  const sageCase = matte('#4b685c', 0.65, 'Carry-on sage');

  rbox(g, [0, 0.09, 0], [1.84, 0.18, 1.3], p.dark, p.hd);
  rbox(g, [0, 0.195, 0], [1.8, 0.032, 1.26], p.stencil, p.hd);
  rbox(g, [0, 0.32, -0.12], [1.36, 0.24, 0.94], p.primary, p.hd);
  rbox(g, [0, 0.445, -0.12], [1.39, 0.026, 0.97], p.accent, p.hd);
  rbox(g, [0, 0.565, -0.12], [0.88, 0.22, 0.72], p.primary, p.hd);
  rbox(g, [0, 0.685, -0.12], [0.9, 0.032, 0.74], p.accent, p.hd);

  for (const sx of [-0.78, 0.78]) {
    rbox(g, [sx, 1.02, -0.56], [0.12, 1.64, 0.14], p.dark, p.hd);
    box(g, [sx, 1.02, -0.482], [0.04, 1.44, 0.018], p.accent);
  }
  headerBox(g, [0, 1.8, -0.56], 1.72, 0.22, 0.18, p, portalGlow, detail);

  const turn = group(root, 'ShowcaseTurntable', [0, 0.705, -0.06]);
  cyl(turn, [0, -0.02, 0], 0.045, 0.045, 0.06, p.alloy, 'y', 10, p.hd);
  cyl(turn, [0, 0.024, 0], 0.3, 0.31, 0.048, p.dark, 'y', 16, p.hd);
  cyl(turn, [0, 0.056, 0], 0.28, 0.28, 0.018, p.stencil, 'y', 16, p.hd);
  carryOnCase(turn, [0, 0.064, 0], 0.34, 0.48, 0.22, p.accent, p.dark, p, p.hd);

  const samples = group(root, 'SampleSuitcases', [0, 0.21, 0.3]);
  carryOnCase(samples, [-0.66, 0, 0], 0.34, 0.48, 0.22, navyCase, p.alloy, p, p.hd);
  carryOnCase(samples, [0.66, 0, 0], 0.36, 0.54, 0.24, sageCase, p.accent, p, p.hd);

  if (detail) {
    for (const sx of [-0.52, 0.52]) {
      rbox(g, [sx, 0.51, -0.18], [0.16, 0.1, 0.1], p.dark, p.hd);
      box(g, [sx, 0.52, -0.122], [0.12, 0.055, 0.012], p.stencil);
    }
    if (p.hd) for (const sx of [-0.78, 0.78]) fastener(g, [sx, 1.8, -0.46], p, 0.022).rotation.x = HPI;
  }

  root.animations = [
    new T.AnimationClip('Rotate hero luggage', 4, [spinTrack('ShowcaseTurntable', 'y', 4, 1)]),
  ];
}
