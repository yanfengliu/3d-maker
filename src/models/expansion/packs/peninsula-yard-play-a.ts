import * as T from 'three';
import { group, rotationTrack } from '../../parts';
import type { Finish } from '../../parts';
import { HPI, pbox, pcyl, porb, pstrut, ptorus, rockTrack, tone } from './peninsula-yard-play-kit';

export function buildBackyardTrampoline(root: T.Group, p: Finish, detail: boolean): void {
  const steel = tone(p, 'Galvanized steel', '#9ca4ac', 0.42, 0.55);
  const darkMat = tone(p, 'Polypropylene mat', '#23272c', 0.88, 0.02);
  const foam = tone(p, 'Pole foam', '#303945', 0.84, 0.02);
  const netRing = tone(p, 'Enclosure collar', '#2d353f', 0.78, 0.06);
  const white = tone(p, 'Center target', '#e5e7e9', 0.84, 0.02);
  const g = group(root, 'TrampolineBase');

  const R = 1.24;
  const deckY = 0.64;
  // 4 W-shaped galvanized steel legs firmly grounded at y = 0.
  for (let i = 0; i < 4; i++) {
    const a0 = (i * Math.PI) / 2 + 0.14;
    const a1 = a0 + 0.76;
    const footR = R - 0.04;
    const x0 = Math.cos(a0) * footR;
    const z0 = Math.sin(a0) * footR;
    const x1 = Math.cos(a1) * footR;
    const z1 = Math.sin(a1) * footR;
    pstrut(g, p, [x0, 0.025, z0], [x1, 0.025, z1], 0.026, steel, 10);
    pstrut(g, p, [x0, 0.02, z0], [x0, deckY, z0], 0.026, steel, 10);
    pstrut(g, p, [x1, 0.02, z1], [x1, deckY, z1], 0.026, steel, 10);
  }
  // Galvanized perimeter ring frame + padded spring pad + recessed dark jumping mat.
  ptorus(g, p, [0, deckY, 0], R - 0.02, 0.032, steel, [HPI, 0, 0], 10, 28);
  ptorus(g, p, [0, deckY + 0.022, 0], R - 0.08, 0.072, p.primary, [HPI, 0, 0], 10, 28);
  pcyl(g, p, [0, deckY + 0.012, 0], R - 0.13, R - 0.13, 0.026, darkMat, 24);
  pcyl(g, p, [0, deckY + 0.032, 0], 0.14, 0.14, 0.012, white, 16);

  // 6 curved foam-sleeved safety net poles bracketed into the frame + exact interpolated net cords.
  const poleTop = 2.04;
  const poleRAt = (y: number): number => {
    const midY = deckY + 0.65;
    if (y <= midY) {
      const u = Math.max(0, (y - (deckY - 0.14)) / (midY - (deckY - 0.14)));
      return (R + 0.02) + (0.06 * u);
    }
    const u = Math.min(1, (y - midY) / (poleTop - midY));
    return (R + 0.08) - (0.13 * u);
  };
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const bx = ca * (R + 0.02);
    const bz = sa * (R + 0.02);
    const mx = ca * (R + 0.08);
    const mz = sa * (R + 0.08);
    const tx = ca * (R - 0.05);
    const tz = sa * (R - 0.05);
    // Steel clamp bracket bolting each net pole cleanly into the galvanized frame ring.
    pstrut(g, p, [ca * (R - 0.03), deckY, sa * (R - 0.03)], [ca * (R + 0.04), deckY, sa * (R + 0.04)], 0.028, steel, 8);
    pstrut(g, p, [bx, deckY - 0.12, bz], [mx, deckY + 0.65, mz], 0.025, foam, 8);
    pstrut(g, p, [mx, deckY + 0.65, mz], [tx, poleTop, tz], 0.024, foam, 8);
    porb(g, p, [tx, poleTop + 0.02, tz], [0.036, 0.036, 0.036], p.accent, 8);
    const nextA = ((i + 1) * Math.PI * 2) / 6;
    const nca = Math.cos(nextA);
    const nsa = Math.sin(nextA);
    if (detail) {
      for (const cy of [deckY + 0.42, deckY + 0.84]) {
        const cr = poleRAt(cy);
        pstrut(g, p, [ca * cr, cy, sa * cr], [nca * cr, cy, nsa * cr], 0.008, netRing, 6);
      }
    }
  }
  ptorus(g, p, [0, poleTop, 0], R - 0.05, 0.022, p.accent, [HPI, 0, 0], 8, 28);

  // Removable access ladder & animated bouncy play ball on the jumping mat.
  const ladder = group(g, 'AccessLadder');
  for (const s of [-0.17, 0.17]) {
    pstrut(ladder, p, [s, 0.015, R + 0.34], [s, deckY + 0.02, R - 0.02], 0.018, steel, 8);
  }
  pbox(ladder, p, [0, 0.22, R + 0.22], [0.36, 0.026, 0.075], darkMat);
  pbox(ladder, p, [0, 0.44, R + 0.10], [0.36, 0.026, 0.075], darkMat);

  const ball = group(g, 'BounceBall', [0.24, deckY + 0.155, -0.18]);
  porb(ball, p, [0, 0, 0], [0.145, 0.145, 0.145], p.accent, 14);
  if (detail) {
    ptorus(ball, p, [0, 0, 0], 0.144, 0.012, white, [0, 0, 0], 6, 16);
  }
  root.animations = [new T.AnimationClip('Bounce sway', 2.4, [rockTrack('BounceBall', 'z', 14, 2.4)])];
}

export function buildWoodenSwingSet(root: T.Group, p: Finish, detail: boolean): void {
  const cedarDark = tone(p, 'Cedar timber', '#7d5232', 0.86, 0.02);
  const iron = tone(p, 'Bracket steel', '#383e46', 0.44, 0.52);
  const rope = tone(p, 'Swing chain', '#8e969e', 0.42, 0.56);
  const canopy = tone(p, 'Fort tarp', '#e6c347', 0.84, 0.02);
  const g = group(root, 'SwingSetFrame');

  // Elevated cedar play fort on right side (posts terminate cleanly under the peaked tarp canopy!).
  const deckY = 1.04;
  for (const sx of [0.60, 1.50]) {
    for (const sz of [-0.48, 0.48]) {
      pbox(g, p, [sx, 1.04, sz], [0.095, 2.08, 0.095], p.primary);
    }
  }
  // Fort floor deck, perimeter header beam supporting swing crossbeam, open slide/ladder guard rails & peaked roof.
  pbox(g, p, [1.05, deckY, 0], [1.04, 0.08, 1.10], cedarDark);
  // Top side header beams connecting posts at y = 2.04 so the swing crossbeam bolts straight into solid timber!
  pbox(g, p, [0.60, 2.04, 0], [0.10, 0.11, 1.04], cedarDark);
  pbox(g, p, [1.50, 2.04, 0], [0.10, 0.11, 1.04], cedarDark);
  // Right railing + partial front/back flank rails leaving clear openings for slide (+Z) and ladder (-Z).
  pbox(g, p, [1.50, deckY + 0.48, 0], [0.06, 0.07, 0.96], p.primary);
  for (const sz of [-0.48, 0.48]) {
    for (const fx of [0.71, 1.39]) {
      pbox(g, p, [fx, deckY + 0.48, sz], [0.22, 0.07, 0.06], p.primary);
      if (detail) {
        pbox(g, p, [fx, deckY + 0.24, sz], [0.045, 0.46, 0.045], cedarDark);
      }
    }
  }
  if (detail) {
    for (const pz of [-0.24, 0, 0.24]) {
      pbox(g, p, [1.50, deckY + 0.24, pz], [0.045, 0.46, 0.045], cedarDark);
    }
  }
  pbox(g, p, [1.05, 2.20, -0.32], [1.14, 0.06, 0.72], canopy, [-0.46, 0, 0]);
  pbox(g, p, [1.05, 2.20, 0.32], [1.14, 0.06, 0.72], canopy, [0.46, 0, 0]);
  pbox(g, p, [1.05, 2.36, 0], [1.16, 0.07, 0.12], cedarDark);

  // Rear climbing ladder up to fort deck.
  for (const lx of [0.86, 1.24]) {
    pstrut(g, p, [lx, 0.02, -0.82], [lx, deckY, -0.48], 0.032, cedarDark, 8);
  }
  for (let r = 1; r <= 4; r++) {
    const u = r / 5;
    pbox(g, p, [1.05, u * deckY, -0.82 + u * 0.34], [0.42, 0.038, 0.05], p.primary);
  }

  // Molded wavy green slide descending forward (+Z) from fort deck to ground y = 0.
  const slide = group(g, 'PlaySlide');
  pbox(slide, p, [1.05, 0.56, 1.08], [0.48, 0.07, 1.44], p.accent, [0.72, 0, 0]);
  for (const sx of [0.80, 1.30]) {
    pbox(slide, p, [sx, 0.62, 1.08], [0.055, 0.14, 1.44], p.accent, [0.72, 0, 0]);
  }
  pbox(slide, p, [1.05, 0.06, 1.66], [0.54, 0.12, 0.24], p.accent);

  // Heavy top timber swing crossbeam bolting straight into the fort left header at x = 0.60.
  const beamY = 2.04;
  pbox(g, p, [-0.36, beamY, 0], [2.02, 0.12, 0.12], cedarDark);
  // Left A-frame support legs grounded at y = 0 + angled brace.
  pstrut(g, p, [-1.52, 0.03, -0.78], [-1.34, beamY, 0], 0.052, p.primary, 8);
  pstrut(g, p, [-1.52, 0.03, 0.78], [-1.34, beamY, 0], 0.052, p.primary, 8);
  pbox(g, p, [-1.45, 0.82, 0], [0.07, 0.08, 1.04], cedarDark);
  pbox(g, p, [-1.34, beamY, 0], [0.16, 0.15, 0.16], iron);

  // Two rigged hanging swings on chains (all chains connect beam to seat!).
  for (const [idx, sx] of ([-0.90, -0.10] as const).entries()) {
    const sw = group(g, idx === 0 ? 'LeftSwing' : 'RightSwing', [sx, beamY - 0.04, 0]);
    for (const dx of [-0.18, 0.18]) {
      pbox(sw, p, [dx, 0.02, 0], [0.04, 0.05, 0.06], iron);
      pstrut(sw, p, [dx, 0, 0], [dx, -1.34, 0], 0.012, rope, 6);
    }
    pbox(sw, p, [0, -1.34, 0], [0.44, 0.042, 0.18], idx === 0 ? p.accent : p.primary);
    if (detail) {
      pbox(sw, p, [0, -1.31, 0], [0.36, 0.02, 0.14], canopy);
    }
  }
  root.animations = [
    new T.AnimationClip('Swing rock', 2.8, [
      rockTrack('LeftSwing', 'x', 16, 2.8),
      rockTrack('RightSwing', 'x', -12, 2.8),
    ]),
  ];
}

export function buildInflatableKiddiePool(root: T.Group, p: Finish, detail: boolean): void {
  const whiteVinyl = tone(p, 'Inflatable white vinyl', '#eef4f8', 0.56, 0.04);
  const water = tone(p, 'Splash water', '#44b8de', 0.24, 0.18);
  const orange = tone(p, 'Duck beak', '#e57628', 0.72, 0.04);
  const stripeRed = tone(p, 'Beach ball stripe', '#de483c', 0.62, 0.04);
  const darkEye = tone(p, 'Duck eye', '#22262c', 0.50, 0.06);
  const g = group(root, 'KiddiePoolBody');

  const R = 0.86;
  // Grounded soft floor pad + 3 plump stacked circular vinyl torus rings.
  pcyl(g, p, [0, 0.025, 0], R + 0.04, R + 0.06, 0.05, p.primary, 28);
  ptorus(g, p, [0, 0.11, 0], R, 0.092, p.primary, [HPI, 0, 0], 12, 28);
  ptorus(g, p, [0, 0.26, 0], R, 0.092, p.primary, [HPI, 0, 0], 12, 28);
  ptorus(g, p, [0, 0.41, 0], R, 0.092, whiteVinyl, [HPI, 0, 0], 12, 28);

  // Recessed turquoise water basin spanning inside the rings and seated on the bottom liner.
  pcyl(g, p, [0, 0.19, 0], R - 0.03, R - 0.03, 0.30, water, 28);

  // Sculpted floating yellow rubber ducky connected into water surface (reaches y ~ 0.60m).
  const duck = group(g, 'FloatingDuck', [-0.26, 0.34, 0.14]);
  porb(duck, p, [0, 0.05, 0], [0.11, 0.085, 0.145], p.accent, 14);
  porb(duck, p, [0, 0.175, 0.085], [0.075, 0.075, 0.075], p.accent, 12);
  pbox(duck, p, [0, 0.165, 0.165], [0.055, 0.026, 0.065], orange);
  pbox(duck, p, [0, 0.095, -0.14], [0.06, 0.065, 0.06], p.accent, [-0.5, 0, 0]);
  if (detail) {
    for (const s of [-1, 1]) {
      porb(duck, p, [s * 0.095, 0.06, -0.01], [0.028, 0.045, 0.075], p.accent, 8);
      porb(duck, p, [s * 0.045, 0.195, 0.142], [0.014, 0.014, 0.014], darkEye, 8);
    }
  }

  // Detachable striped beach ball resting cleanly in the water (reaches y ~ 0.63m).
  const toys = group(g, 'PoolToys');
  const ballPos: [number, number, number] = [0.28, 0.46, -0.18];
  porb(toys, p, ballPos, [0.175, 0.175, 0.175], whiteVinyl, 16);
  ptorus(toys, p, ballPos, 0.168, 0.024, stripeRed, [0, 0, 0], 8, 20);
  ptorus(toys, p, ballPos, 0.168, 0.024, p.primary, [0, HPI, 0], 8, 20);
  if (detail) {
    ptorus(toys, p, ballPos, 0.168, 0.022, p.accent, [HPI, 0, 0], 8, 20);
  }
  root.animations = [new T.AnimationClip('Duck bob', 2.4, [rockTrack('FloatingDuck', 'z', 9, 2.4)])];
}

export function buildPoolFloatRingSet(root: T.Group, p: Finish, detail: boolean): void {
  const white = tone(p, 'Float vinyl white', '#f4f6f8', 0.55, 0.04);
  const aqua = tone(p, 'Foam noodle aqua', '#37b4c4', 0.78, 0.02);
  const darkEye = tone(p, 'Flamingo eye', '#22262c', 0.50, 0.06);
  const g = group(root, 'FloatRingSet');

  // Plump grounded flamingo-coral inflatable swim ring (torus sits cleanly at y = 0..0.28).
  const ringR = 0.44;
  const tubeR = 0.14;
  ptorus(g, p, [0, tubeR, 0], ringR, tubeR, p.primary, [HPI, 0, 0], 14, 28);
  // Subtle rounded decorative tail & graceful flamingo-style neck/head curving up to y = 0.66m.
  pstrut(g, p, [0, 0.22, ringR], [0, 0.50, ringR + 0.04], 0.068, p.primary, 12);
  porb(g, p, [0, 0.56, ringR + 0.06], [0.088, 0.084, 0.105], p.primary, 12);
  pbox(g, p, [0, 0.535, ringR + 0.165], [0.056, 0.044, 0.085], p.accent, [0.25, 0, 0]);
  porb(g, p, [0, 0.26, -ringR - 0.06], [0.09, 0.07, 0.13], p.primary, 10);
  if (detail) {
    for (const s of [-1, 1]) {
      porb(g, p, [s * (ringR + 0.06), 0.24, -0.04], [0.06, 0.08, 0.18], p.primary, 10);
      porb(g, p, [s * 0.054, 0.585, ringR + 0.116], [0.014, 0.014, 0.014], darkEye, 8);
    }
  }

  // Foam noodle resting cleanly ON TOP of the back rim of the float ring (zero skewering!).
  pstrut(g, p, [-0.50, 0.30, -0.30], [0.50, 0.30, -0.30], 0.045, aqua, 10);

  // Rigged & detachable multi-panel striped beach ball nestled inside the float ring.
  const ball = group(g, 'FloatBeachBall', [0.02, 0.22, -0.02]);
  porb(ball, p, [0, 0, 0], [0.21, 0.21, 0.21], white, 16);
  ptorus(ball, p, [0, 0, 0], 0.204, 0.026, p.accent, [0, 0, 0], 8, 20);
  ptorus(ball, p, [0, 0, 0], 0.204, 0.026, aqua, [0, HPI, 0], 8, 20);
  // Connecting cushion bridge into inner ring wall ensures 100% AABB connectivity.
  pcyl(g, p, [0, 0.04, 0], 0.34, 0.34, 0.08, white, 20);

  root.animations = [new T.AnimationClip('Float rock', 2.6, [rockTrack('FloatBeachBall', 'z', 14, 2.6)])];
}

export function buildBackyardBbqStation(root: T.Group, p: Finish, detail: boolean): void {
  const steel = tone(p, 'Brushed stainless', '#c6cdd4', 0.38, 0.65);
  const darkIron = tone(p, 'Cast iron grate', '#22262b', 0.72, 0.32);
  const white = tone(p, 'Cooler lid white', '#f0f2f4', 0.76, 0.04);
  const slate = tone(p, 'Patio paver', '#8c8982', 0.88, 0.02);
  const g = group(root, 'BbqGrillStation');

  // Subtle patio stone base slab unifying grill + drink cooler cleanly at y = 0.
  pbox(g, p, [0.16, 0.03, 0], [2.14, 0.06, 0.86], slate);

  // Wheeled gas BBQ cabinet on left (x = -0.32) with casters resting cleanly on top of the patio paver (y=0.06).
  const gx = -0.32;
  pbox(g, p, [gx, 0.48, 0], [0.84, 0.64, 0.56], p.primary);
  for (const sx of [-0.34, 0.34]) {
    for (const sz of [-0.24, 0.24]) {
      pcyl(g, p, [gx + sx, 0.115, sz], 0.055, 0.055, 0.045, darkIron, 12, [0, 0, HPI]);
      pbox(g, p, [gx + sx, 0.16, sz], [0.05, 0.08, 0.05], steel);
    }
  }
  // Stainless front control panel, burner dials & dual fold-out stainless side prep shelves.
  pbox(g, p, [gx, 0.82, 0.03], [0.88, 0.14, 0.56], steel);
  pbox(g, p, [gx - 0.66, 0.82, 0], [0.46, 0.048, 0.52], steel);
  pbox(g, p, [gx + 0.66, 0.82, 0], [0.46, 0.048, 0.52], steel);
  pbox(g, p, [gx, 0.90, 0.01], [0.80, 0.05, 0.46], darkIron);
  if (detail) {
    for (let k = -1.5; k <= 1.5; k += 1) {
      pcyl(g, p, [gx + k * 0.17, 0.82, 0.33], 0.032, 0.035, 0.04, darkIron, 10, [HPI, 0, 0]);
    }
    pbox(g, p, [gx - 0.20, 0.44, 0.295], [0.03, 0.24, 0.03], steel);
    pbox(g, p, [gx + 0.20, 0.44, 0.295], [0.03, 0.24, 0.03], steel);
  }

  // Rigged hinged stainless BBQ hood (opens strictly upward from 0 to -32 deg).
  const hood = group(g, 'GrillHood', [gx, 0.925, -0.24]);
  pcyl(hood, p, [0, 0.145, 0.24], 0.28, 0.28, 0.86, steel, 16, [0, 0, HPI]);
  pbox(hood, p, [0, 0.075, 0.24], [0.88, 0.13, 0.54], p.primary);
  pbox(hood, p, [0, 0.13, 0.55], [0.68, 0.032, 0.032], steel);
  for (const sx of [-0.30, 0.30]) {
    pbox(hood, p, [sx, 0.13, 0.51], [0.035, 0.035, 0.08], darkIron);
  }
  if (detail) {
    pcyl(hood, p, [0, 0.26, 0.48], 0.042, 0.042, 0.025, white, 12, [HPI, 0, 0]);
  }

  // Detachable red-and-white lidded beverage cooler beside the grill (x = +0.86).
  const cooler = group(g, 'PatioCooler', [0.86, 0.06, 0.02]);
  pbox(cooler, p, [0, 0.22, 0], [0.62, 0.44, 0.42], p.accent);
  pbox(cooler, p, [0, 0.47, 0], [0.65, 0.08, 0.45], white);
  for (const sx of [-0.33, 0.33]) {
    pbox(cooler, p, [sx, 0.32, 0], [0.04, 0.06, 0.18], white);
  }
  if (detail) {
    pbox(cooler, p, [0, 0.44, 0.235], [0.12, 0.06, 0.03], steel);
  }
  root.animations = [
    new T.AnimationClip('Hood open', 3.0, [
      rotationTrack('GrillHood', 'x', [0, 1.5, 3.0], [0, -0.56, 0]),
    ]),
  ];
}
