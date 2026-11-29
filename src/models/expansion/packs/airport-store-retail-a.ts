import * as T from 'three';
import { fastener } from '../../hd-detail';
import { box, group, rotationTrack, spinTrack, strut } from '../../parts';
import type { Finish } from '../../parts';
import {
  bookRow,
  cyl,
  glow,
  headerBox,
  hingeKnuckles,
  HPI,
  matte,
  metal,
  neckPillow,
  orb,
  perfumeBottle,
  prismBar,
  rbox,
  retailGlass,
  slideTrack,
  spiritBottle,
} from './airport-store-retail-kit';

export function dutyFreePerfumeDisplay(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'PerfumeDisplay');
  const warmGlow = glow('#fff1d0', '#ffd27a', 0.58, 'Boutique header glow');
  const amber = matte('#d89c46', 0.34, 'Amber flacon');
  const rose = matte('#d98496', 0.34, 'Rose flacon');
  const sage = matte('#74a89c', 0.34, 'Botanical flacon');
  const gold = metal('#d4ad58', 0.38, 0.52, 'Perfume brass');

  cyl(g, [0, 0.06, 0], 0.72, 0.74, 0.12, p.dark, 'y', 16, p.hd);
  cyl(g, [0, 0.42, 0], 0.65, 0.67, 0.62, p.primary, 'y', 16, p.hd);
  cyl(g, [0, 0.74, 0], 0.68, 0.68, 0.044, p.accent, 'y', 16, p.hd);
  cyl(g, [0, 0.89, 0], 0.49, 0.5, 0.28, p.stencil, 'y', 14, p.hd);
  cyl(g, [0, 1.04, 0], 0.52, 0.52, 0.036, p.accent, 'y', 14, p.hd);
  cyl(g, [0, 1.12, 0], 0.22, 0.24, 0.15, p.primary, 'y', 12, p.hd);

  for (const sx of [-0.57, 0.57]) {
    cyl(g, [sx, 1.36, 0], 0.034, 0.038, 1.24, gold, 'y', 10, p.hd);
    cyl(g, [sx, 0.78, 0], 0.06, 0.068, 0.06, p.dark, 'y', 10, p.hd);
  }
  headerBox(g, [0, 2.02, 0], 1.34, 0.24, 0.18, p, warmGlow, detail);

  const flaconMats = [amber, rose, sage, p.optic];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.2;
    const mat = flaconMats[i % flaconMats.length] ?? amber;
    perfumeBottle(g, [Math.cos(a) * 0.41, 1.055, Math.sin(a) * 0.41], 0.036, 0.16, mat, gold, p.hd, i % 2 === 0);
  }
  for (const a of [-0.7, -2.4, 2.4, 0.7]) {
    perfumeBottle(g, [Math.cos(a) * 0.57, 0.758, Math.sin(a) * 0.57], 0.04, 0.18, rose, gold, p.hd, true);
  }

  const turn = group(root, 'TesterTurntable', [0, 1.2, 0]);
  cyl(turn, [0, -0.02, 0], 0.042, 0.042, 0.06, gold, 'y', 10, p.hd);
  cyl(turn, [0, 0.022, 0], 0.35, 0.36, 0.044, p.dark, 'y', 16, p.hd);
  cyl(turn, [0, 0.052, 0], 0.32, 0.32, 0.018, p.stencil, 'y', 16, p.hd);
  perfumeBottle(turn, [0, 0.058, 0], 0.056, 0.24, p.accent, gold, p.hd, true);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.4;
    const mat = flaconMats[i % flaconMats.length] ?? amber;
    perfumeBottle(turn, [Math.cos(a) * 0.21, 0.058, Math.sin(a) * 0.21], 0.04, 0.18, mat, gold, p.hd, i % 2 === 1);
  }

  const samples = group(root, 'SampleFlacons', [0, 0.76, 0.53]);
  rbox(samples, [0, 0.015, 0], [0.34, 0.03, 0.15], gold, p.hd);
  for (const sx of [-0.1, 0, 0.1]) {
    perfumeBottle(samples, [sx, 0.028, -0.01], 0.026, 0.12, sx === 0 ? rose : amber, p.dark, p.hd, true);
  }

  if (detail) {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const flute = box(g, [Math.cos(a) * 0.665, 0.42, Math.sin(a) * 0.665], [0.026, 0.52, 0.026], p.dark);
      flute.rotation.y = -a;
    }
    for (const sx of [-0.08, 0.08]) box(samples, [sx, 0.075, 0.042], [0.024, 0.09, 0.014], p.stencil);
    if (p.hd) for (const sx of [-0.57, 0.57]) fastener(g, [sx, 1.92, 0.1], p, 0.022).rotation.x = HPI;
  }

  root.animations = [
    new T.AnimationClip('Showcase spin', 4, [spinTrack('TesterTurntable', 'y', 4, 1)]),
  ];
}

export function airportBookMagazineRack(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'BookRack');
  const signLight = glow('#fff3d6', '#ffd98a', 0.52, 'Newsstand header glow');
  const bookMats = [
    p.accent,
    matte('#c95848', 0.84, 'Cover crimson'),
    matte('#4c8a7c', 0.84, 'Cover emerald'),
    matte('#e0b248', 0.84, 'Cover ochre'),
    matte('#e8e0cc', 0.86, 'Cover cream'),
    matte('#5c6ea0', 0.84, 'Cover cobalt'),
  ];

  rbox(g, [0, 0.06, 0], [1.62, 0.12, 0.8], p.dark, p.hd);
  rbox(g, [0, 0.22, 0], [1.68, 0.2, 0.86], p.primary, p.hd);
  rbox(g, [0, 1.07, -0.37], [1.64, 1.54, 0.08], p.primary, p.hd);
  for (const sx of [-0.81, 0.81]) {
    rbox(g, [sx, 0.72, 0.01], [0.065, 0.82, 0.8], p.primary, p.hd);
    rbox(g, [sx, 1.46, -0.1], [0.065, 0.72, 0.58], p.primary, p.hd);
  }
  headerBox(g, [0, 1.93, -0.11], 1.72, 0.22, 0.6, p, signLight, detail);

  const tiers: readonly [number, number, number][] = [
    [0.58, 0.21, 0.28],
    [0.9, 0.1, 0.27],
    [1.21, -0.01, 0.26],
    [1.5, -0.11, 0.24],
  ];
  for (let t = 0; t < tiers.length; t++) {
    const [ty, tz, td] = tiers[t] ?? [0.58, 0.21, 0.28];
    box(g, [0, ty, tz], [1.56, 0.036, td], p.stencil);
    box(g, [0, ty + 0.028, tz + td * 0.5 + 0.006], [1.56, 0.044, 0.02], p.accent);
    bookRow(g, ty + 0.018, tz - 0.01, -0.72, 0.72, 0.25 - t * 0.01, 0.055, -0.16, bookMats, 9);
  }

  const feat = group(root, 'FeatureDisplay', [0.34, 0.325, 0.3]);
  cyl(feat, [0, 0, 0], 0.018, 0.018, 0.44, p.alloy, 'x', 8, p.hd);
  rbox(feat, [0, 0.11, 0.016], [0.46, 0.22, 0.026], p.accent, p.hd);
  box(feat, [0, 0.02, 0.048], [0.46, 0.024, 0.064], p.dark);
  for (const [bx, mat] of [[-0.11, bookMats[2]], [0.11, bookMats[4]]] as const) {
    if (mat) box(feat, [bx, 0.11, 0.044], [0.16, 0.17, 0.03], mat);
  }

  const stack = group(root, 'BestsellerStack', [-0.44, 0.32, 0.3]);
  for (let i = 0; i < 4; i++) {
    const mat = bookMats[i % bookMats.length] ?? p.accent;
    box(stack, [0, 0.022 + i * 0.042, 0], [0.28 - i * 0.012, 0.04, 0.2], mat);
  }

  if (detail) {
    for (const sx of [-0.54, 0, 0.54]) box(g, [sx, 1.07, -0.422], [0.06, 1.44, 0.024], p.dark);
    for (const [ty, tz] of [[0.58, 0.36], [0.9, 0.25], [1.21, 0.13]] as const) {
      box(g, [0, ty, tz], [0.42, 0.024, 0.016], p.dark);
    }
    if (p.hd) for (const sx of [-0.74, 0.74]) fastener(g, [sx, 1.91, 0.202], p, 0.022).rotation.x = HPI;
  }

  root.animations = [
    new T.AnimationClip('Tilt feature shelf', 3, [
      rotationTrack('FeatureDisplay', 'x', [0, 0.9, 2.1, 3], [0, 0.65, 0.65, 0]),
    ]),
  ];
}

export function travelPillowStand(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'PillowStand');
  const cream = matte('#e8dec8', 0.88, 'Memory foam ivory');
  const berry = matte('#a84c5e', 0.88, 'Memory foam berry');
  const navy = matte('#324864', 0.88, 'Memory foam navy');
  const signLight = glow('#fff3d4', '#ffd076', 0.48, 'Kiosk topper glow');

  cyl(g, [0, 0.05, 0], 0.46, 0.48, 0.1, p.dark, 'y', 16, p.hd);
  cyl(g, [0, 0.18, 0], 0.22, 0.38, 0.18, p.primary, 'y', 14, p.hd);
  cyl(g, [0, 0.34, 0], 0.1, 0.11, 0.18, p.alloy, 'y', 12, p.hd);

  const car = group(root, 'PillowCarousel', [0, 0.44, 0]);
  cyl(car, [0, -0.02, 0], 0.045, 0.045, 0.06, p.dark, 'y', 10, p.hd);
  cyl(car, [0, 0.78, 0], 0.052, 0.056, 1.56, p.alloy, 'y', 12, p.hd);
  cyl(car, [0, 1.58, 0], 0.28, 0.28, 0.14, p.primary, 'y', 16, p.hd);
  cyl(car, [0, 1.66, 0], 0.3, 0.3, 0.028, p.accent, 'y', 16, p.hd);
  cyl(car, [0, 1.5, 0], 0.3, 0.3, 0.028, p.accent, 'y', 16, p.hd);
  cyl(car, [0, 1.58, 0], 0.292, 0.292, 0.05, signLight, 'y', 16, p.hd);

  const pillowMats = [p.primary, p.accent, berry, navy, cream];
  const tierYs = [0.28, 0.72, 1.14];
  for (let ti = 0; ti < tierYs.length; ti++) {
    const ly = tierYs[ti] ?? 0.28;
    cyl(car, [0, ly, 0], 0.088, 0.088, 0.075, p.dark, 'y', 12, p.hd);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      const dx = Math.sin(a);
      const dz = Math.cos(a);
      strut(car, [dx * 0.06, ly, dz * 0.06], [dx * 0.34, ly + 0.04, dz * 0.34], 0.015, p.alloy, 8);
      strut(car, [dx * 0.34, ly + 0.04, dz * 0.34], [dx * 0.36, ly + 0.11, dz * 0.36], 0.013, p.accent, 8);
      if (ti === 0 && k === 0) continue;
      const mat = pillowMats[(ti * 2 + k) % pillowMats.length] ?? p.accent;
      neckPillow(car, [dx * 0.22, ly - 0.02, dz * 0.22], 0.11, 0.048, mat, p.hd, 0.14, a);
    }
  }

  const frontPillows = group(car, 'NeckPillowSet', [0, 0.26, 0.23]);
  neckPillow(frontPillows, [0, 0, -0.03], 0.11, 0.048, p.accent, p.hd, 0.14, 0);
  neckPillow(frontPillows, [0, 0.01, 0.055], 0.11, 0.048, cream, p.hd, 0.14, 0);

  if (detail) {
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      const dx = Math.sin(a);
      const dz = Math.cos(a);
      strut(car, [dx * 0.05, 1.38, dz * 0.05], [dx * 0.22, 1.4, dz * 0.22], 0.012, p.alloy, 6);
      const mask = box(car, [dx * 0.2, 1.32, dz * 0.2], [0.13, 0.065, 0.022], k % 2 === 0 ? p.dark : berry);
      mask.rotation.y = a;
    }
    if (p.hd) cyl(car, [0, 1.69, 0], 0.07, 0.09, 0.05, p.alloy, 'y', 12, true);
  }

  root.animations = [
    new T.AnimationClip('Spin pillow rack', 4.2, [spinTrack('PillowCarousel', 'y', 4.2, 1)]),
  ];
}

export function grabAndGoCooler(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'GrabCooler');
  const canopyGlow = glow('#e8fff4', '#98f0c8', 0.55, 'Cooler LED glow');
  const orange = matte('#df8234', 0.6, 'Orange juice');
  const green = matte('#58a45c', 0.65, 'Salad greens');
  const berry = matte('#c44d62', 0.6, 'Berry smoothie');
  const kraft = matte('#c8a274', 0.86, 'Kraft sandwich wrap');

  rbox(g, [0, 0.05, 0], [1.5, 0.1, 0.84], p.dark, p.hd);
  rbox(g, [0, 0.29, 0], [1.56, 0.38, 0.9], p.primary, p.hd);
  rbox(g, [0, 1.14, -0.37], [1.54, 1.34, 0.14], p.primary, p.hd);
  box(g, [0, 1.14, -0.285], [1.4, 1.22, 0.024], p.stencil);
  for (const sx of [-0.74, 0.74]) {
    rbox(g, [sx, 1.14, -0.14], [0.08, 1.32, 0.56], p.primary, p.hd);
    retailGlass(g, [sx, 1.14, 0.28], [0.024, 1.24, 0.3]);
    box(g, [sx, 1.14, 0.43], [0.048, 1.3, 0.044], p.alloy);
  }
  rbox(g, [0, 1.94, 0], [1.6, 0.32, 0.94], p.primary, p.hd);
  rbox(g, [0, 1.94, 0.48], [1.46, 0.16, 0.026], p.accent, p.hd);
  box(g, [0, 1.94, -0.48], [1.46, 0.16, 0.024], p.accent);
  box(g, [0, 1.77, 0.18], [1.34, 0.024, 0.08], canopyGlow);

  for (const sx of [-0.52, -0.32, -0.12, 0.08, 0.28, 0.48]) {
    const col = sx < -0.2 ? orange : sx < 0.2 ? green : berry;
    cyl(g, [sx, 0.59, 0.04], 0.045, 0.048, 0.22, col, 'y', 9, p.hd);
    cyl(g, [sx, 0.71, 0.04], 0.022, 0.024, 0.032, p.stencil, 'y', 8, p.hd);
  }

  for (const sy of [0.82, 1.14, 1.46]) {
    box(g, [0, sy, -0.02], [1.42, 0.036, 0.54], p.alloy);
    box(g, [0, sy, 0.262], [1.42, 0.044, 0.02], p.accent);
  }
  for (let i = 0; i < 4; i++) {
    const bx = -0.48 + i * 0.32;
    cyl(g, [bx, 0.89, 0.02], 0.1, 0.08, 0.1, p.stencil, 'y', 10, p.hd);
    orb(g, [bx, 0.95, 0.02], 0.085, green, p.hd, [1, 0.45, 1]);
    cyl(g, [bx, 1.56, 0.02], 0.044, 0.044, 0.16, i % 2 === 0 ? p.optic : orange, 'y', 9, p.hd);
  }
  for (const bx of [-0.52, -0.34, -0.16]) {
    cyl(g, [bx, 1.24, 0.02], 0.042, 0.044, 0.16, berry, 'y', 9, p.hd);
  }

  const tray = group(root, 'SandwichTrays', [0.3, 1.16, 0.02]);
  rbox(tray, [0, 0.015, 0], [0.64, 0.028, 0.36], p.dark, p.hd);
  for (let i = 0; i < 4; i++) {
    prismBar(tray, [-0.21 + i * 0.14, 0.075, 0], 0.1, 0.07, kraft);
  }

  const curtain = group(root, 'NightCurtain', [0, 1.77, 0.45]);
  cyl(curtain, [0, 0, -0.01], 0.022, 0.022, 1.48, p.dark, 'x', 8, p.hd);
  rbox(curtain, [0, -0.14, 0], [1.4, 0.26, 0.03], p.alloy, p.hd);
  box(curtain, [0, -0.28, 0.012], [1.4, 0.036, 0.042], p.accent);

  if (detail) {
    for (let i = 0; i < 4; i++) {
      box(g, [0, 0.18 + i * 0.06, 0.462], [1.28, 0.028, 0.02], p.dark);
    }
    box(g, [0, 1.14, -0.452], [1.2, 1.08, 0.022], p.dark);
    if (p.hd) for (const sx of [-0.68, 0.68]) fastener(g, [sx, 1.94, 0.48], p, 0.022).rotation.x = HPI;
  }

  root.animations = [
    new T.AnimationClip('Lift night curtain', 3, [
      rotationTrack('NightCurtain', 'x', [0, 0.9, 2.1, 3], [0, -1.12, -1.12, 0]),
    ]),
  ];
}

export function dutyFreeLiquorCabinet(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'LiquorCabinet');
  const backGlow = glow('#ffe2a8', '#e89d3c', 0.45, 'Spirits warm backlight');
  const amber = matte('#b46224', 0.34, 'Whiskey bottle');
  const emerald = matte('#2f6d4c', 0.34, 'Gin bottle');
  const ruby = matte('#7c2a34', 0.34, 'Cognac bottle');
  const brass = metal('#d2a44c', 0.38, 0.54, 'Cabinet brass');

  rbox(g, [0, 0.06, 0], [1.46, 0.12, 0.74], p.dark, p.hd);
  rbox(g, [0, 0.4, 0], [1.52, 0.56, 0.8], p.primary, p.hd);
  rbox(g, [0, 0.69, 0], [1.56, 0.045, 0.84], p.accent, p.hd);
  rbox(g, [0, 1.32, -0.35], [1.5, 1.24, 0.08], p.primary, p.hd);
  box(g, [0, 1.32, -0.295], [1.36, 1.14, 0.024], backGlow);
  for (const sx of [-0.72, 0.72]) {
    rbox(g, [sx, 1.32, 0], [0.08, 1.24, 0.78], p.primary, p.hd);
  }
  for (const sx of [-0.54, 0.54]) {
    box(g, [sx, 1.32, 0.37], [0.28, 1.22, 0.04], p.primary);
    retailGlass(g, [sx, 1.32, 0.395], [0.18, 1.06, 0.016]);
  }
  rbox(g, [0, 2.04, 0], [1.58, 0.2, 0.86], p.primary, p.hd);
  rbox(g, [0, 2.155, 0], [1.62, 0.036, 0.9], p.accent, p.hd);

  for (const sy of [0.98, 1.32, 1.64]) {
    box(g, [0, sy, -0.02], [1.34, 0.032, 0.54], p.primary);
    box(g, [0, sy, 0.26], [1.34, 0.024, 0.018], brass);
  }
  const bottles = [amber, emerald, ruby, p.optic];
  for (const sy of [0.71, 1.0, 1.34]) {
    for (let i = 0; i < 6; i++) {
      const mat = bottles[(i + Math.round(sy * 3)) % bottles.length] ?? amber;
      spiritBottle(g, [-0.5 + i * 0.2, sy, -0.02], 0.044, 0.24, mat, p.stencil, brass, p.hd);
    }
  }

  const reserve = group(root, 'ReserveBottles', [0, 1.66, 0]);
  rbox(reserve, [0, 0.014, 0], [0.62, 0.028, 0.24], brass, p.hd);
  for (const [bx, mat] of [[-0.2, ruby], [0, amber], [0.2, emerald]] as const) {
    spiritBottle(reserve, [bx, 0.026, 0], 0.048, 0.24, mat, p.accent, brass, p.hd);
  }

  const door = group(root, 'CabinetDoor', [-0.4, 1.32, 0.39]);
  hingeKnuckles(door, [-0.42, 0.42], 0, 0, 0.018, brass, p.hd);
  box(door, [0.025, 0, 0], [0.045, 1.2, 0.034], brass);
  box(door, [0.775, 0, 0], [0.045, 1.2, 0.034], brass);
  box(door, [0.4, 0.58, 0], [0.72, 0.044, 0.034], brass);
  box(door, [0.4, -0.58, 0], [0.72, 0.044, 0.034], brass);
  retailGlass(door, [0.4, 0, 0], [0.7, 1.11, 0.016]);
  cyl(door, [0.74, 0, 0.04], 0.014, 0.014, 0.28, p.accent, 'y', 8, p.hd);
  for (const hy of [-0.11, 0.11]) cyl(door, [0.74, hy, 0.02], 0.01, 0.01, 0.04, p.accent, 'z', 8, p.hd);

  if (detail) {
    for (let i = 0; i < 6; i++) {
      box(g, [-0.55 + i * 0.22, 0.4, 0.412], [0.08, 0.42, 0.022], p.dark);
    }
    box(g, [0, 2.04, 0.442], [0.96, 0.09, 0.02], backGlow);
    if (p.hd) for (const sx of [-0.66, 0.66]) fastener(g, [sx, 2.04, 0.44], p, 0.02).rotation.x = HPI;
  }

  root.animations = [
    new T.AnimationClip('Open spirits door', 3.2, [
      rotationTrack('CabinetDoor', 'y', [0, 0.9, 2.2, 3.2], [0, -1.48, -1.48, 0]),
    ]),
  ];
}

export function souvenirGiftCarousel(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'SouvenirCarousel');
  const topperGlow = glow('#fff3d8', '#ffc978', 0.5, 'Souvenir crown glow');
  const cards = [
    matte('#e46a52', 0.85, 'Postcard coral'),
    matte('#5292b8', 0.85, 'Postcard sky'),
    matte('#e0b64e', 0.85, 'Postcard gold'),
    matte('#5a9c74', 0.85, 'Postcard mint'),
  ];

  rbox(g, [0, 0.06, 0], [0.84, 0.12, 0.84], p.dark, p.hd);
  rbox(g, [0, 0.26, 0], [0.68, 0.3, 0.68], p.primary, p.hd);
  cyl(g, [0, 0.43, 0], 0.22, 0.24, 0.044, p.alloy, 'y', 14, p.hd);

  const tower = group(root, 'CarouselTower', [0, 0.45, 0]);
  cyl(tower, [0, -0.02, 0], 0.05, 0.05, 0.06, p.dark, 'y', 10, p.hd);
  rbox(tower, [0, 0.032, 0], [0.62, 0.064, 0.62], p.accent, p.hd);
  rbox(tower, [0, 0.72, 0], [0.44, 1.32, 0.44], p.primary, p.hd);

  for (const sz of [-1, 1]) {
    for (let r = 0; r < 3; r++) {
      const py = 0.34 + r * 0.36;
      box(tower, [0, py - 0.08, sz * 0.245], [0.38, 0.024, 0.055], p.alloy);
      for (let c = 0; c < 3; c++) {
        const mat = cards[(r * 3 + c) % cards.length] ?? p.accent;
        box(tower, [-0.12 + c * 0.12, py + 0.02, sz * 0.24], [0.095, 0.17, 0.018], mat);
      }
    }
  }
  for (const sx of [-1, 1]) {
    for (let r = 0; r < 3; r++) {
      const py = 0.42 + r * 0.34;
      for (const pz of [-0.11, 0.11]) {
        cyl(tower, [sx * 0.26, py, pz], 0.01, 0.01, 0.1, p.alloy, 'x', 6, p.hd);
        box(tower, [sx * 0.28, py - 0.06, pz], [0.018, 0.09, 0.06], r % 2 === 0 ? p.accent : cards[1] ?? p.stencil);
      }
    }
  }

  rbox(tower, [0, 1.48, 0], [0.54, 0.2, 0.54], p.accent, p.hd);
  for (const sz of [-1, 1]) box(tower, [0, 1.48, sz * 0.28], [0.42, 0.11, 0.018], topperGlow);
  for (const sx of [-1, 1]) box(tower, [sx * 0.28, 1.48, 0], [0.018, 0.11, 0.42], topperGlow);
  cyl(tower, [0, 1.62, 0], 0.04, 0.12, 0.09, p.dark, 'y', 10, p.hd);

  const globes = group(tower, 'SnowglobeSet', [0, 0.064, 0.24]);
  for (const gx of [-0.14, 0.14]) {
    cyl(globes, [gx, 0.024, 0], 0.052, 0.06, 0.048, p.dark, 'y', 10, p.hd);
    cyl(globes, [gx, 0.075, 0], 0.01, 0.022, 0.07, p.accent, 'y', 8, p.hd);
    const domeMat = new T.MeshStandardMaterial({
      name: 'Snowglobe dome',
      color: '#d4eef6',
      roughness: 0.1,
      metalness: 0.08,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: T.FrontSide,
    });
    const dome = orb(globes, [gx, 0.09, 0], 0.056, domeMat, p.hd);
    dome.castShadow = false;
  }

  if (detail) {
    for (const sx of [-0.228, 0.228]) {
      for (const sz of [-0.228, 0.228]) {
        box(tower, [sx, 0.72, sz], [0.026, 1.3, 0.026], p.alloy);
      }
    }
    if (p.hd) cyl(tower, [0, 1.67, 0], 0.045, 0.045, 0.04, p.accent, 'y', 12, true);
  }

  root.animations = [
    new T.AnimationClip('Spin gift tower', 4.4, [spinTrack('CarouselTower', 'y', 4.4, 1)]),
  ];
}

export function chocolateConfectionGondola(root: T.Group, p: Finish, detail: boolean) {
  const g = group(root, 'ChocolateGondola');
  const archGlow = glow('#fff1cc', '#ffd068', 0.54, 'Confection arch glow');
  const goldFoil = matte('#e0b44c', 0.45, 'Gold chocolate foil');
  const creamBox = matte('#efe5ce', 0.84, 'Cream truffle box');
  const berryBox = matte('#8e3640', 0.84, 'Burgundy truffle box');

  rbox(g, [0, 0.06, 0], [1.68, 0.12, 1.02], p.dark, p.hd);
  rbox(g, [0, 0.4, -0.24], [1.74, 0.56, 0.58], p.primary, p.hd);
  for (const sx of [-0.62, 0.62]) {
    rbox(g, [sx, 0.4, 0.28], [0.5, 0.56, 0.5], p.primary, p.hd);
  }
  box(g, [0, 0.15, 0.28], [0.76, 0.06, 0.5], p.dark);
  rbox(g, [0, 0.68, 0], [1.78, 0.08, 1.12], p.accent, p.hd);

  rbox(g, [0, 0.83, 0], [1.46, 0.22, 0.82], p.primary, p.hd);
  rbox(g, [0, 1.04, 0], [1.06, 0.2, 0.52], p.stencil, p.hd);

  for (const sz of [-0.46, 0.46]) {
    for (let i = 0; i < 4; i++) {
      prismBar(g, [-0.54 + i * 0.36, 0.76, sz], 0.26, 0.052, i % 2 === 0 ? goldFoil : creamBox);
    }
  }
  for (const sz of [-0.32, 0.32]) {
    for (let i = 0; i < 3; i++) {
      rbox(g, [-0.42 + i * 0.42, 0.99, sz], [0.26, 0.1, 0.14], i % 2 === 0 ? berryBox : goldFoil, p.hd);
    }
  }

  for (const sx of [-0.8, 0.8]) {
    rbox(g, [sx, 1.32, 0], [0.09, 1.24, 0.14], p.dark, p.hd);
    box(g, [sx, 1.32, 0], [0.11, 0.14, 0.16], p.accent);
  }
  headerBox(g, [0, 1.96, 0], 1.76, 0.22, 0.2, p, archGlow, detail);

  const drawer = group(root, 'PromoDrawer', [0, 0.36, 0.28]);
  rbox(drawer, [0, -0.1, 0], [0.68, 0.044, 0.46], p.dark, p.hd);
  for (const sx of [-0.32, 0.32]) box(drawer, [sx, 0, 0], [0.04, 0.22, 0.46], p.dark);
  box(drawer, [0, 0, -0.21], [0.64, 0.22, 0.04], p.dark);
  rbox(drawer, [0, 0, 0.24], [0.72, 0.3, 0.036], p.accent, p.hd);
  rbox(drawer, [0, 0.04, 0.285], [0.24, 0.03, 0.036], p.alloy, p.hd);
  for (const sx of [-0.16, 0.16]) prismBar(drawer, [sx, -0.04, 0.02], 0.24, 0.046, goldFoil);

  const gift = group(root, 'GiftTower', [0, 1.14, 0]);
  rbox(gift, [0, 0.06, 0], [0.46, 0.12, 0.34], berryBox, p.hd);
  rbox(gift, [0, 0.17, 0], [0.34, 0.1, 0.26], creamBox, p.hd);
  rbox(gift, [0, 0.26, 0], [0.22, 0.08, 0.18], goldFoil, p.hd);
  box(gift, [0, 0.14, 0], [0.04, 0.28, 0.36], p.accent);

  if (detail) {
    for (const sx of [-0.62, 0.62]) {
      box(g, [sx, 0.4, 0.542], [0.34, 0.36, 0.022], p.dark);
    }
    for (const sx of [-0.52, 0, 0.52]) {
      box(g, [sx, 0.4, -0.542], [0.38, 0.36, 0.022], p.dark);
    }
    if (p.hd) for (const sx of [-0.8, 0.8]) fastener(g, [sx, 1.96, 0.11], p, 0.022).rotation.x = HPI;
  }

  root.animations = [
    new T.AnimationClip('Slide promo drawer', 3, [
      slideTrack('PromoDrawer', [0, 0.36, 0.28], 2, [0, 0.9, 2.1, 3], [0, 0.26, 0.26, 0]),
    ]),
  ];
}
