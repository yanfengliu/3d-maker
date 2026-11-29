import * as T from 'three';
import { fastener } from '../../hd-detail';
import { box, group, rotationTrack, spinTrack, strut } from '../../parts';
import type { Finish } from '../../parts';
import {
  cyl,
  flowerBucket,
  glow,
  hingeKnuckles,
  HPI,
  matte,
  metal,
  orb,
  rbox,
  retailGlass,
  slideTrack,
  torus,
} from './airport-store-retail-kit';

export function pharmacyTravelAisleRack(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'PharmacyRack');
  const signGlow = glow('#e8fbff', '#8ee0f4', 0.45, 'Pharmacy header glow');
  const bottleBlue = matte('#4c88b2', 0.65, 'Sanitizer bottle');
  const bottleGold = matte('#d9a844', 0.65, 'Sunscreen bottle');
  const mintBox = matte('#62a88c', 0.84, 'Travel medicine box');

  rbox(g, [0, 0.05, 0], [1.44, 0.1, 0.76], p.dark, p.hd);
  rbox(g, [0, 0.18, 0], [1.5, 0.16, 0.82], p.primary, p.hd);
  rbox(g, [0, 1.12, -0.34], [1.46, 1.72, 0.1], p.primary, p.hd);
  box(g, [0, 1.12, -0.278], [1.34, 1.56, 0.02], p.stencil);
  for (const sx of [-0.72, 0.72]) {
    rbox(g, [sx, 1.12, -0.02], [0.07, 1.72, 0.74], p.primary, p.hd);
  }
  rbox(g, [0, 1.98, -0.02], [1.54, 0.24, 0.78], p.primary, p.hd);
  rbox(g, [0, 2.115, -0.02], [1.58, 0.036, 0.82], p.accent, p.hd);
  for (const sz of [-1, 1]) {
    const zBase = -0.02 + sz * 0.402;
    box(g, [0, 1.98, zBase], [0.92, 0.16, 0.018], signGlow);
    box(g, [-0.34, 1.98, zBase + sz * 0.014], [0.04, 0.12, 0.014], p.accent);
    box(g, [-0.34, 1.98, zBase + sz * 0.014], [0.12, 0.04, 0.014], p.accent);
  }

  for (const sy of [0.62, 1.0, 1.38]) {
    box(g, [0, sy, -0.02], [1.36, 0.036, 0.58], p.stencil);
    box(g, [0, sy, 0.28], [1.36, 0.036, 0.018], p.primary);
  }
  box(g, [-0.02, 1.38, 0.02], [0.04, 0.74, 0.62], p.alloy);
  box(g, [-0.34, 1.74, 0.02], [0.68, 0.036, 0.62], p.alloy);

  for (let i = 0; i < 6; i++) {
    const bx = -0.5 + i * 0.2;
    cyl(g, [bx, 0.36, 0.04], 0.042, 0.044, 0.2, i % 2 === 0 ? bottleBlue : bottleGold, 'y', 9, p.hd);
    cyl(g, [bx, 0.47, 0.04], 0.022, 0.022, 0.036, p.stencil, 'y', 8, p.hd);
  }
  for (let i = 0; i < 3; i++) {
    rbox(g, [-0.52 + i * 0.18, 0.72, 0.04], [0.12, 0.16, 0.09], i === 1 ? p.accent : mintBox, p.hd);
    rbox(g, [0.18 + i * 0.18, 1.1, 0.04], [0.12, 0.16, 0.09], i % 2 === 0 ? bottleBlue : mintBox, p.hd);
    cyl(g, [-0.52 + i * 0.16, 1.1, 0.02], 0.038, 0.04, 0.16, i === 1 ? p.accent : bottleGold, 'y', 8, p.hd);
    rbox(g, [-0.52 + i * 0.16, 1.48, 0.02], [0.11, 0.16, 0.09], i % 2 === 0 ? p.stencil : mintBox, p.hd);
    cyl(g, [0.18 + i * 0.18, 1.48, 0.04], 0.04, 0.042, 0.18, i === 0 ? bottleGold : bottleBlue, 'y', 9, p.hd);
  }

  const aid = group(root, 'FirstAidBoxes', [0.34, 0.64, 0.04]);
  rbox(aid, [0, 0.012, 0], [0.56, 0.024, 0.34], p.dark, p.hd);
  for (const fx of [-0.16, 0.02, 0.19]) {
    rbox(aid, [fx, 0.1, 0], [0.14, 0.16, 0.11], p.stencil, p.hd);
    box(aid, [fx, 0.1, 0.06], [0.024, 0.072, 0.012], p.accent);
    box(aid, [fx, 0.1, 0.06], [0.072, 0.024, 0.012], p.accent);
  }

  const lock = group(root, 'LockBox', [-0.68, 1.38, 0.33]);
  hingeKnuckles(lock, [-0.24, 0.24], 0, 0, 0.016, p.alloy, p.hd);
  box(lock, [0.022, 0, 0], [0.044, 0.72, 0.032], p.alloy);
  box(lock, [0.658, 0, 0], [0.044, 0.72, 0.032], p.alloy);
  box(lock, [0.34, 0.34, 0], [0.6, 0.04, 0.032], p.alloy);
  box(lock, [0.34, -0.34, 0], [0.6, 0.04, 0.032], p.alloy);
  retailGlass(lock, [0.34, 0, 0], [0.58, 0.62, 0.016]);
  cyl(lock, [0.6, 0, 0.026], 0.022, 0.022, 0.03, p.accent, 'z', 8, p.hd);

  if (detail) {
    for (const sx of [-0.46, 0, 0.46]) box(g, [sx, 1.12, -0.402], [0.06, 1.54, 0.022], p.dark);
    for (const sx of [-0.58, 0.58]) box(g, [sx, 1.98, 0.382], [0.18, 0.04, 0.016], p.dark);
    if (p.hd) for (const sx of [-0.66, 0.66]) fastener(g, [sx, 1.98, 0.39], p, 0.02).rotation.x = HPI;
  }

  root.animations = [
    new T.AnimationClip('Open pharmacy lockbox', 3, [
      rotationTrack('LockBox', 'y', [0, 0.9, 2.1, 3], [0, -1.45, -1.45, 0]),
    ]),
  ];
}

export function currencyExchangeBooth(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'CurrencyBooth');
  const ledAmber = glow('#ffe4a0', '#f4a836', 0.68, 'Forex LED amber');
  const ledGreen = glow('#c8ffd8', '#44dc84', 0.68, 'Forex LED green');
  const steel = metal('#b6c0c8', 0.36, 0.52, 'Forex steel');

  rbox(g, [0, 0.06, 0], [1.76, 0.12, 1.06], p.dark, p.hd);
  rbox(g, [0, 0.51, -0.49], [1.82, 0.78, 0.1], p.primary, p.hd);
  rbox(g, [0, 0.51, 0.45], [1.82, 0.78, 0.16], p.primary, p.hd);
  for (const sx of [-0.85, 0.85]) {
    rbox(g, [sx, 0.51, -0.02], [0.12, 0.78, 0.96], p.primary, p.hd);
  }
  box(g, [0, 0.14, -0.02], [1.58, 0.06, 0.86], p.dark);
  rbox(g, [0, 0.84, -0.02], [1.58, 0.08, 0.82], p.stencil, p.hd);

  for (const sx of [-0.58, 0.58]) {
    rbox(g, [sx, 0.94, 0.46], [0.68, 0.08, 0.34], p.stencil, p.hd);
  }
  box(g, [0, 0.89, 0.44], [0.54, 0.04, 0.36], p.dark);

  for (const sx of [-0.85, 0.85]) {
    for (const sz of [-0.48, 0.42]) rbox(g, [sx, 1.4, sz], [0.1, 0.86, 0.1], p.primary, p.hd);
    retailGlass(g, [sx, 1.4, -0.03], [0.022, 0.78, 0.8]);
  }
  rbox(g, [0, 1.4, -0.49], [1.74, 0.86, 0.1], p.primary, p.hd);
  retailGlass(g, [0, 1.42, 0.38], [1.6, 0.76, 0.024]);
  cyl(g, [0, 1.44, 0.39], 0.1, 0.1, 0.036, steel, 'z', 14, p.hd);
  cyl(g, [0, 1.44, 0.41], 0.055, 0.055, 0.014, p.dark, 'z', 12, p.hd);

  rbox(g, [-0.46, 1.04, -0.14], [0.34, 0.24, 0.06], p.dark, p.hd);
  box(g, [-0.46, 0.92, -0.14], [0.08, 0.1, 0.08], p.alloy);
  rbox(g, [0.46, 0.96, -0.1], [0.24, 0.18, 0.22], p.dark, p.hd);

  rbox(g, [0, 2.04, 0], [1.9, 0.44, 1.18], p.primary, p.hd);
  rbox(g, [0, 2.275, 0], [1.94, 0.04, 1.22], p.accent, p.hd);
  for (const sz of [-1, 1]) {
    const zFace = sz * 0.602;
    box(g, [0, 2.04, zFace], [1.62, 0.32, 0.02], p.dark);
    for (let r = 0; r < 3; r++) {
      box(g, [-0.36, 2.13 - r * 0.09, zFace + sz * 0.014], [0.56, 0.044, 0.012], ledAmber);
      box(g, [0.38, 2.13 - r * 0.09, zFace + sz * 0.014], [0.5, 0.044, 0.012], ledGreen);
    }
  }

  const tray = group(root, 'PassTray', [0, 0.935, 0.32]);
  rbox(tray, [0, -0.012, 0], [0.46, 0.028, 0.48], steel, p.hd);
  for (const sx of [-0.21, 0.21]) box(tray, [sx, 0.012, 0], [0.036, 0.032, 0.48], steel);
  box(tray, [0, 0.012, -0.22], [0.4, 0.032, 0.036], steel);
  rbox(tray, [0, 0.012, 0.235], [0.46, 0.036, 0.036], p.accent, p.hd);

  const easel = group(root, 'RateEasel', [0.64, 0.98, 0.48]);
  rbox(easel, [0, 0.016, 0], [0.22, 0.032, 0.14], p.accent, p.hd);
  const card = rbox(easel, [0, 0.15, -0.01], [0.2, 0.24, 0.024], p.dark, p.hd);
  card.rotation.x = -0.18;
  const face = box(easel, [0, 0.15, 0.008], [0.16, 0.18, 0.012], p.stencil);
  face.rotation.x = -0.18;

  if (detail) {
    box(g, [0, 0.52, 0.542], [1.62, 0.06, 0.02], p.accent);
    box(g, [0, 0.52, -0.552], [1.62, 0.06, 0.02], p.accent);
    box(g, [0, 1.32, -0.552], [0.76, 0.68, 0.022], p.dark);
    if (p.hd) for (const sx of [-0.82, 0.82]) fastener(g, [sx, 2.04, 0.6], p, 0.022).rotation.x = HPI;
  }

  root.animations = [
    new T.AnimationClip('Slide deal tray', 2.8, [
      slideTrack('PassTray', [0, 0.935, 0.32], 2, [0, 0.8, 2.0, 2.8], [0, 0.22, 0.22, 0]),
    ]),
  ];
}

export function airportVendingPharmacy(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'VendingMachine');
  const screenGlow = glow('#d4f2ff', '#4cb8f0', 0.62, 'Vending screen glow');
  const nfcGlow = glow('#c8ffdc', '#42d882', 0.6, 'Vending NFC glow');
  const boxColors = [
    matte('#e6e2d4', 0.84, 'Travel pack ivory'),
    matte('#4c88b2', 0.84, 'Tech pack blue'),
    matte('#c95848', 0.84, 'Health pack red'),
    matte('#e0b048', 0.84, 'Snack pack gold'),
  ];

  for (const sx of [-0.54, 0.54]) {
    for (const sz of [-0.34, 0.34]) {
      cyl(g, [sx, 0.04, sz], 0.052, 0.056, 0.08, p.tire, 'y', 10, p.hd);
    }
  }
  rbox(g, [0, 0.18, 0], [1.3, 0.22, 0.82], p.dark, p.hd);
  rbox(g, [0, 1.14, -0.14], [1.36, 1.72, 0.6], p.primary, p.hd);
  rbox(g, [0.46, 1.14, 0.28], [0.44, 1.72, 0.32], p.primary, p.hd);
  rbox(g, [-0.62, 1.14, 0.28], [0.12, 1.72, 0.32], p.primary, p.hd);
  rbox(g, [-0.16, 0.6, 0.28], [0.84, 0.08, 0.3], p.dark, p.hd);
  rbox(g, [-0.16, 1.92, 0.28], [0.84, 0.18, 0.32], p.primary, p.hd);

  box(g, [-0.16, 1.24, 0.172], [0.76, 1.16, 0.02], p.stencil);
  for (let r = 0; r < 4; r++) {
    const sy = 0.82 + r * 0.26;
    box(g, [-0.16, sy, 0.28], [0.78, 0.028, 0.24], p.alloy);
    for (let c = 0; c < 4; c++) {
      const mat = boxColors[(r + c) % boxColors.length] ?? p.accent;
      rbox(g, [-0.43 + c * 0.18, sy + 0.1, 0.28], [0.12, 0.16, 0.12], mat, p.hd);
    }
  }
  retailGlass(g, [-0.16, 1.24, 0.43], [0.78, 1.16, 0.02]);

  rbox(g, [0.46, 1.46, 0.448], [0.28, 0.24, 0.024], p.dark, p.hd);
  box(g, [0.46, 1.46, 0.464], [0.22, 0.18, 0.012], screenGlow);
  rbox(g, [0.46, 1.14, 0.448], [0.24, 0.26, 0.024], p.dark, p.hd);
  for (let kr = 0; kr < 3; kr++) {
    for (let kc = 0; kc < 3; kc++) {
      box(g, [0.39 + kc * 0.07, 1.2 - kr * 0.06, 0.464], [0.044, 0.04, 0.012], p.alloy);
    }
  }
  rbox(g, [0.46, 0.9, 0.448], [0.2, 0.1, 0.024], p.dark, p.hd);
  box(g, [0.46, 0.9, 0.464], [0.12, 0.052, 0.012], nfcGlow);
  box(g, [0.64, 1.14, 0.448], [0.044, 1.56, 0.022], p.accent);

  const flap = group(root, 'PickupFlap', [-0.16, 0.55, 0.44]);
  cyl(flap, [0, 0, -0.014], 0.018, 0.018, 0.8, p.dark, 'x', 8, p.hd);
  rbox(flap, [0, -0.12, 0.008], [0.74, 0.23, 0.026], p.alloy, p.hd);
  box(flap, [0, -0.22, 0.024], [0.74, 0.036, 0.022], p.accent);

  const topper = group(root, 'PromoTopper', [0, 2.01, 0]);
  rbox(topper, [0, 0.09, 0], [1.24, 0.18, 0.2], p.accent, p.hd);
  for (const sz of [-1, 1]) box(topper, [0, 0.09, sz * 0.11], [1.06, 0.1, 0.016], screenGlow);

  if (detail) {
    for (let i = 0; i < 4; i++) box(g, [0, 0.56 + i * 0.12, -0.452], [0.96, 0.04, 0.02], p.dark);
    for (const sx of [-0.692, 0.692]) box(g, [sx, 1.24, 0], [0.02, 1.18, 0.52], p.dark);
    if (p.hd) for (const sx of [-0.52, 0.52]) fastener(g, [sx, 1.92, 0.45], p, 0.02).rotation.x = HPI;
  }

  root.animations = [
    new T.AnimationClip('Open pickup flap', 2.8, [
      rotationTrack('PickupFlap', 'x', [0, 0.8, 2.0, 2.8], [0, -0.96, -0.96, 0]),
    ]),
  ];
}

export function shoeShineStation(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'ShoeShineStation');
  const leather = matte('#6c2b26', 0.68, 'Club oxblood leather');
  const brass = metal('#d2a446', 0.36, 0.56, 'Throne brass');

  rbox(g, [0, 0.04, -0.06], [1.36, 0.08, 1.02], p.dark, p.hd);
  rbox(g, [0, 0.24, -0.06], [1.32, 0.36, 0.98], p.primary, p.hd);
  rbox(g, [0, 0.1, 0.5], [1.12, 0.2, 0.24], p.dark, p.hd);
  box(g, [0, 0.208, 0.614], [1.14, 0.024, 0.036], p.accent);

  for (const sx of [-0.6, 0.6]) {
    for (const sz of [-0.46, 0.32]) {
      cyl(g, [sx, 0.82, sz], 0.022, 0.026, 0.82, brass, 'y', 10, p.hd);
      orb(g, [sx, 1.24, sz], 0.034, p.accent, p.hd);
    }
    cyl(g, [sx, 1.18, -0.07], 0.02, 0.02, 0.8, brass, 'z', 8, p.hd);
    cyl(g, [sx, 0.82, -0.07], 0.016, 0.016, 0.8, brass, 'z', 8, p.hd);
  }

  rbox(g, [0, 0.58, -0.14], [0.76, 0.34, 0.68], p.primary, p.hd);
  rbox(g, [0, 0.81, -0.1], [0.72, 0.14, 0.64], leather, p.hd);
  rbox(g, [0, 1.28, -0.38], [0.72, 0.84, 0.16], leather, p.hd);
  cyl(g, [0, 1.72, -0.36], 0.095, 0.095, 0.66, leather, 'x', 12, p.hd);
  for (const sx of [-0.38, 0.38]) {
    rbox(g, [sx, 0.98, -0.14], [0.12, 0.3, 0.68], p.primary, p.hd);
    rbox(g, [sx, 1.15, -0.12], [0.14, 0.075, 0.66], leather, p.hd);
  }

  cyl(g, [-0.22, 0.54, 0.36], 0.026, 0.034, 0.24, brass, 'y', 10, p.hd);
  const leftRest = rbox(g, [-0.22, 0.67, 0.41], [0.13, 0.03, 0.26], p.accent, p.hd);
  leftRest.rotation.x = 0.26;

  cyl(g, [0.22, 0.5, 0.36], 0.026, 0.034, 0.18, brass, 'y', 10, p.hd);
  const arm = group(root, 'FootrestArm', [0.22, 0.59, 0.36]);
  cyl(arm, [0, 0, 0], 0.024, 0.024, 0.08, p.dark, 'x', 8, p.hd);
  rbox(arm, [0, 0.04, 0.05], [0.055, 0.036, 0.14], brass, p.hd);
  const rightRest = rbox(arm, [0, 0.08, 0.07], [0.13, 0.03, 0.26], p.accent, p.hd);
  rightRest.rotation.x = 0.26;

  const caddy = group(root, 'PolishCaddy', [0.46, 0.42, 0.12]);
  rbox(caddy, [0, 0.09, 0], [0.22, 0.18, 0.3], p.primary, p.hd);
  strut(caddy, [0, 0.18, -0.12], [0, 0.28, -0.12], 0.012, brass, 6);
  strut(caddy, [0, 0.18, 0.12], [0, 0.28, 0.12], 0.012, brass, 6);
  cyl(caddy, [0, 0.28, 0], 0.014, 0.014, 0.26, brass, 'z', 8, p.hd);
  cyl(caddy, [-0.04, 0.2, -0.05], 0.042, 0.042, 0.04, p.dark, 'y', 10, p.hd);
  cyl(caddy, [0.04, 0.2, 0.06], 0.042, 0.042, 0.04, p.accent, 'y', 10, p.hd);

  if (detail) {
    for (let i = 0; i < 3; i++) box(g, [0, 1.04 + i * 0.22, -0.292], [0.58, 0.03, 0.022], p.accent);
    box(g, [0, 1.28, -0.472], [0.62, 0.72, 0.024], p.primary);
    if (p.hd) for (const sx of [-0.52, 0.52]) fastener(g, [sx, 0.24, 0.44], p, 0.022).rotation.x = HPI;
  }

  root.animations = [
    new T.AnimationClip('Tilt footrest', 2.8, [
      rotationTrack('FootrestArm', 'x', [0, 0.7, 1.4, 2.1, 2.8], [0, 0.4, 0, -0.38, 0]),
    ]),
  ];
}

export function airportFlowerKiosk(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'FlowerKiosk');
  const zinc = metal('#9ea8ac', 0.44, 0.42, 'Galvanized bucket');
  const kraft = matte('#c8a272', 0.88, 'Bouquet kraft wrap');
  const leaf = matte('#427848', 0.86, 'Bouquet foliage');
  const rose = matte('#de6476', 0.82, 'Rose blooms');
  const sunny = matte('#e8bc3e', 0.82, 'Sunflower blooms');
  const lilac = matte('#8e6cb4', 0.82, 'Lavender blooms');

  rbox(g, [0, 0.05, 0], [1.6, 0.1, 0.96], p.dark, p.hd);
  rbox(g, [0, 0.22, 0.02], [1.66, 0.24, 1.0], p.primary, p.hd);
  rbox(g, [0, 0.49, -0.14], [1.62, 0.3, 0.68], p.primary, p.hd);
  rbox(g, [0, 0.79, -0.3], [1.58, 0.3, 0.36], p.primary, p.hd);

  for (const sx of [-0.78, 0.78]) {
    rbox(g, [sx, 1.38, -0.44], [0.075, 1.24, 0.075], p.dark, p.hd);
    rbox(g, [sx, 1.12, 0.44], [0.075, 1.72, 0.075], p.dark, p.hd);
    rbox(g, [sx, 1.98, 0], [0.075, 0.09, 0.96], p.dark, p.hd);
  }
  rbox(g, [0, 2.02, -0.44], [1.68, 0.14, 0.12], p.primary, p.hd);
  rbox(g, [0, 2.02, 0.44], [1.68, 0.14, 0.12], p.primary, p.hd);
  for (const sz of [-0.24, 0.24]) {
    const slope = rbox(g, [0, 2.1, sz], [1.72, 0.06, 0.56], p.primary, p.hd);
    slope.rotation.x = sz > 0 ? 0.2 : -0.2;
  }
  rbox(g, [0, 2.17, 0], [1.76, 0.07, 0.12], p.accent, p.hd);

  const blooms = [p.accent, sunny, lilac, rose];
  for (let i = 0; i < 4; i++) {
    const bx = -0.54 + i * 0.36;
    flowerBucket(g, [bx, 0.64, 0.02], 0.11, 0.24, zinc, kraft, blooms[i % blooms.length] ?? rose, leaf, p.hd);
    flowerBucket(g, [bx, 0.94, -0.3], 0.11, 0.24, zinc, kraft, blooms[(i + 2) % blooms.length] ?? sunny, leaf, p.hd);
  }
  for (const bx of [-0.56, 0.56]) {
    flowerBucket(g, [bx, 0.34, 0.35], 0.11, 0.24, zinc, kraft, bx < 0 ? lilac : sunny, leaf, p.hd);
  }

  const hero = group(root, 'HeroBouquets', [0, 0.34, 0.35]);
  flowerBucket(hero, [-0.18, 0, 0], 0.115, 0.24, zinc, kraft, p.accent, leaf, p.hd);
  flowerBucket(hero, [0.18, 0, 0], 0.115, 0.24, zinc, kraft, sunny, leaf, p.hd);

  const awning = group(root, 'AwningSign', [0, 1.94, 0.46]);
  cyl(awning, [0, 0, -0.01], 0.02, 0.02, 1.62, p.accent, 'x', 8, p.hd);
  for (let i = 0; i < 6; i++) {
    const strip = box(awning, [-0.625 + i * 0.25, -0.02, 0.17], [0.25, 0.044, 0.34], i % 2 === 0 ? p.accent : p.stencil);
    strip.rotation.x = 0.28;
  }
  rbox(awning, [0, -0.1, 0.34], [1.52, 0.12, 0.036], p.primary, p.hd);
  box(awning, [0, -0.1, 0.364], [1.14, 0.056, 0.014], p.stencil);

  if (detail) {
    for (let i = 0; i < 7; i++) box(g, [-0.66 + i * 0.22, 0.22, 0.532], [0.08, 0.18, 0.02], p.dark);
    for (const sx of [-0.48, 0, 0.48]) box(g, [sx, 0.54, -0.492], [0.36, 0.72, 0.02], p.dark);
    if (p.hd) for (const sx of [-0.78, 0.78]) fastener(g, [sx, 2.02, 0.51], p, 0.022).rotation.x = HPI;
  }

  root.animations = [
    new T.AnimationClip('Tilt awning sign', 3.2, [
      rotationTrack('AwningSign', 'x', [0, 0.8, 1.6, 2.4, 3.2], [0, 0.38, 0, -0.36, 0]),
    ]),
  ];
}

export function terminalChargingBar(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'ChargingBar');
  const lampGlow = glow('#fff1cc', '#ffd076', 0.68, 'Charging lamp diffuser');
  const usbGlow = glow('#c2ffd8', '#38dc7c', 0.62, 'USB power indicator');
  const screenGlow = glow('#d8f2ff', '#5cc2ee', 0.55, 'Laptop display glow');
  const woodTop = matte('#9c7450', 0.82, 'Charging counter oak');

  for (const sx of [-0.74, 0.74]) {
    rbox(g, [sx, 0.04, -0.04], [0.24, 0.08, 0.64], p.dark, p.hd);
    rbox(g, [sx, 0.54, -0.04], [0.14, 0.96, 0.54], p.primary, p.hd);
    cyl(g, [sx, 0.26, 0.22], 0.02, 0.02, 0.16, p.alloy, 'z', 8, p.hd);
  }
  rbox(g, [0, 0.68, -0.26], [1.46, 0.62, 0.06], p.primary, p.hd);
  cyl(g, [0, 0.26, 0.22], 0.022, 0.022, 1.54, p.alloy, 'x', 10, p.hd);

  rbox(g, [0, 1.0, -0.02], [1.86, 0.05, 0.6], p.dark, p.hd);
  rbox(g, [0, 1.055, -0.02], [1.94, 0.07, 0.66], woodTop, p.hd);

  for (const tx of [-0.52, 0, 0.52]) {
    rbox(g, [tx, 1.16, -0.14], [0.16, 0.16, 0.12], p.dark, p.hd);
    box(g, [tx, 1.18, -0.072], [0.11, 0.05, 0.014], p.alloy);
    box(g, [tx, 1.12, -0.072], [0.06, 0.018, 0.014], usbGlow);
  }

  for (const sx of [-0.86, 0.86]) {
    cyl(g, [sx, 1.45, -0.14], 0.024, 0.028, 0.76, p.alloy, 'y', 10, p.hd);
  }
  rbox(g, [0, 1.84, -0.14], [1.84, 0.09, 0.15], p.accent, p.hd);
  box(g, [0, 1.79, -0.14], [1.66, 0.024, 0.09], lampGlow);

  for (const sx of [-0.46, 0.46]) {
    cyl(g, [sx, 0.03, 0.56], 0.19, 0.2, 0.06, p.dark, 'y', 14, p.hd);
    cyl(g, [sx, 0.36, 0.56], 0.032, 0.038, 0.62, p.alloy, 'y', 10, p.hd);
    const footRing = torus(g, [sx, 0.26, 0.56], 0.15, 0.014, p.alloy, p.hd);
    footRing.rotation.x = HPI;
    for (const a of [0, HPI]) {
      cyl(g, [sx, 0.26, 0.56], 0.01, 0.01, 0.29, p.alloy, a === 0 ? 'x' : 'z', 6, p.hd);
    }
  }
  cyl(g, [-0.46, 0.72, 0.56], 0.17, 0.17, 0.065, p.accent, 'y', 14, p.hd);
  for (const bx of [-0.55, -0.37]) strut(g, [bx, 0.73, 0.68], [bx, 0.88, 0.71], 0.014, p.dark, 6);
  rbox(g, [-0.46, 0.9, 0.71], [0.24, 0.12, 0.055], p.primary, p.hd);

  const stool = group(root, 'BarStool', [0.46, 0.68, 0.56]);
  cyl(stool, [0, -0.02, 0], 0.026, 0.026, 0.06, p.dark, 'y', 8, p.hd);
  cyl(stool, [0, 0.016, 0], 0.12, 0.12, 0.032, p.dark, 'y', 12, p.hd);
  cyl(stool, [0, 0.056, 0], 0.17, 0.17, 0.065, p.accent, 'y', 14, p.hd);
  for (const bx of [-0.09, 0.09]) strut(stool, [bx, 0.06, 0.12], [bx, 0.2, 0.15], 0.014, p.dark, 6);
  rbox(stool, [0, 0.22, 0.15], [0.24, 0.12, 0.055], p.primary, p.hd);

  const laptop = group(root, 'LaptopSetup', [-0.36, 1.09, 0.1]);
  rbox(laptop, [0, 0.012, 0], [0.32, 0.022, 0.22], p.alloy, p.hd);
  const lid = group(laptop, '', [0, 0.02, -0.1]);
  lid.rotation.x = -0.22;
  rbox(lid, [0, 0.11, 0], [0.32, 0.22, 0.018], p.alloy, p.hd);
  box(lid, [0, 0.11, 0.012], [0.28, 0.18, 0.01], screenGlow);
  cyl(laptop, [0.24, 0.065, 0.04], 0.044, 0.032, 0.13, p.stencil, 'y', 10, p.hd);
  cyl(laptop, [0.24, 0.135, 0.04], 0.048, 0.046, 0.024, p.dark, 'y', 10, p.hd);

  if (detail) {
    for (const sx of [-0.46, 0, 0.46]) box(g, [sx, 0.68, -0.302], [0.34, 0.46, 0.02], p.dark);
    for (const tx of [-0.52, 0, 0.52]) box(g, [tx, 1.18, -0.208], [0.11, 0.05, 0.014], p.alloy);
    if (p.hd) for (const sx of [-0.86, 0.86]) fastener(g, [sx, 1.84, -0.05], p, 0.02).rotation.x = HPI;
  }

  root.animations = [
    new T.AnimationClip('Swivel bar stool', 3.6, [spinTrack('BarStool', 'y', 3.6, 1)]),
  ];
}
