import * as T from 'three';
import { group, mesh } from '../../parts';
import type { Finish } from '../../parts';
import { HPI, pbox, pcone, pcyl, porb, pstrut, ptorus, rockTrack, tone } from './peninsula-yard-play-kit';

export function buildKidsWoodenSandbox(root: T.Group, p: Finish, detail: boolean): void {
  const cedarLight = tone(p, 'Cedar seat', '#b58456', 0.85, 0.02);
  const sand = tone(p, 'Play sand', '#e2cc9c', 0.92, 0.01);
  const sandLight = tone(p, 'Sculpted sand', '#ebd9ad', 0.92, 0.01);
  const shovelYellow = tone(p, 'Toy shovel', '#f0c436', 0.68, 0.04);
  const g = group(root, 'CedarSandbox');

  // Grounded cedar frame walls (1.76 x 1.76 m) + wide corner bench seats.
  const S = 0.84;
  pbox(g, p, [0, 0.13, S], [1.78, 0.26, 0.11], p.primary);
  pbox(g, p, [0, 0.13, -S], [1.78, 0.26, 0.11], p.primary);
  pbox(g, p, [S, 0.13, 0], [0.11, 0.26, 1.58], p.primary);
  pbox(g, p, [-S, 0.13, 0], [0.11, 0.26, 1.58], p.primary);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      pbox(g, p, [sx * 0.69, 0.28, sz * 0.69], [0.42, 0.055, 0.42], cedarLight);
    }
  }
  // Filled warm sand bed (elevated 2 cm off y=0 so bottom face is never coplanar with cedar frame) + soft dunes.
  pbox(g, p, [0, 0.115, 0], [1.60, 0.19, 1.60], sand);
  porb(g, p, [-0.26, 0.18, -0.18], [0.48, 0.10, 0.44], sandLight, 12);
  porb(g, p, [0.24, 0.17, 0.24], [0.42, 0.09, 0.38], sand, 12);

  // Turreted sandcastle + waving pennant flag reaching y = 0.66m.
  const castle = group(g, 'Sandcastle', [-0.24, 0.20, -0.18]);
  pcyl(castle, p, [0, 0.14, 0], 0.14, 0.17, 0.28, sandLight, 12);
  pcone(castle, p, [0, 0.34, 0], 0.15, 0.14, sand, 12);
  for (const [tx, tz] of [[-0.18, 0.10], [0.18, 0.08], [0, -0.18]] as const) {
    pcyl(castle, p, [tx, 0.10, tz], 0.075, 0.09, 0.20, sandLight, 10);
    if (detail) {
      pcone(castle, p, [tx, 0.23, tz], 0.082, 0.08, sand, 10);
    }
  }
  const flag = group(castle, 'CastlePennant', [0, 0.40, 0]);
  pcyl(flag, p, [0, 0.12, 0], 0.010, 0.012, 0.24, cedarLight, 6);
  pbox(flag, p, [0.065, 0.20, 0], [0.12, 0.075, 0.018], p.accent);

  // Detachable toy bucket and yellow spade resting in the sand.
  const toys = group(g, 'SandboxToys', [0.30, 0.20, 0.20]);
  pcyl(toys, p, [0, 0.11, 0], 0.115, 0.088, 0.22, p.accent, 14);
  ptorus(toys, p, [0, 0.22, 0], 0.115, 0.014, shovelYellow, [HPI, 0, 0], 8, 16);
  pstrut(toys, p, [0.22, 0.02, 0.08], [0.06, 0.24, -0.02], 0.018, shovelYellow, 8);
  pbox(toys, p, [0.24, 0.03, 0.09], [0.10, 0.028, 0.13], shovelYellow, [0.18, 0.3, 0]);

  root.animations = [new T.AnimationClip('Pennant flutter', 2.2, [rockTrack('CastlePennant', 'y', 18, 2.2)])];
}

export function buildBackyardDoghouse(root: T.Group, p: Finish, detail: boolean): void {
  const shingle = tone(p, 'Cedar shingle roof', '#4d4642', 0.88, 0.02);
  const darkIn = tone(p, 'Interior recess', '#231d19', 0.92, 0.01);
  const steel = tone(p, 'Water bowl steel', '#bcc4cc', 0.36, 0.62);
  const water = tone(p, 'Bowl water', '#4caed4', 0.24, 0.18);
  const g = group(root, 'DoghouseShell');

  // Raised timber deck plinth grounded at y = 0.
  pbox(g, p, [0, 0.055, 0.06], [1.12, 0.11, 1.38], p.accent);
  // Main redwood plank cabin walls (closed 360 degrees, reaching cleanly into the roof eaves at y = 0.87).
  pbox(g, p, [0, 0.48, -0.04], [0.96, 0.78, 1.12], p.primary);
  // Crisp white corner posts & front arched recessed doorway.
  for (const sx of [-0.47, 0.47]) {
    for (const sz of [-0.59, 0.51]) {
      pbox(g, p, [sx, 0.48, sz], [0.07, 0.80, 0.07], p.accent);
    }
  }
  pbox(g, p, [0, 0.34, 0.53], [0.42, 0.50, 0.045], darkIn);
  pcyl(g, p, [0, 0.58, 0.53], 0.21, 0.21, 0.045, darkIn, 16, [HPI, 0, 0]);
  // White doorway arch trim frame.
  for (const sx of [-0.22, 0.22]) {
    pbox(g, p, [sx, 0.34, 0.54], [0.045, 0.52, 0.05], p.accent);
  }

  // Pitched gabled roof with closed watertight flat-shaded gable prism seated inside the roof slabs.
  const ridgeY = 1.24;
  pbox(g, p, [-0.34, 0.98, -0.02], [0.78, 0.075, 1.34], shingle, [0, 0, 0.62]);
  pbox(g, p, [0.34, 0.98, -0.02], [0.78, 0.075, 1.34], shingle, [0, 0, -0.62]);
  pbox(g, p, [0, ridgeY, -0.02], [0.14, 0.08, 1.36], p.accent);
  const gv = [
    -0.47, 0.865, 0.51,
    0.47, 0.865, 0.51,
    0.47, 0.865, -0.59,
    -0.47, 0.865, -0.59,
    0, 1.22, 0.51,
    0, 1.22, -0.59,
  ];
  const gi = [
    0, 1, 4,
    2, 3, 5,
    1, 2, 5, 1, 5, 4,
    3, 0, 4, 3, 4, 5,
    0, 3, 2, 0, 2, 1,
  ];
  const rawGable = new T.BufferGeometry();
  rawGable.setAttribute('position', new T.Float32BufferAttribute(gv, 3));
  rawGable.setIndex(gi);
  const gGeo = rawGable.toNonIndexed();
  gGeo.computeVertexNormals();
  mesh(g, gGeo, p.primary, [0, 0, 0]);
  if (detail) {
    // Horizontal clapboard siding ribs on left/right walls.
    for (let k = 0; k < 4; k++) {
      pbox(g, p, [0, 0.18 + k * 0.15, -0.04], [0.99, 0.025, 1.04], p.primary);
    }
  }

  // Rigged hanging bone nameplate sign mounted flush on the front gable with backing cleat (zero float!).
  const sign = group(g, 'BoneSign', [0, 0.88, 0.51]);
  pbox(sign, p, [0, 0, 0.014], [0.28, 0.09, 0.036], p.accent);
  for (const sx of [-0.13, 0.13]) {
    for (const sy of [-0.038, 0.038]) {
      porb(sign, p, [sx, sy, 0.016], [0.042, 0.038, 0.024], p.accent, 8);
    }
  }

  // Detachable stainless water bowl sitting right on the front porch plinth.
  const bowl = group(g, 'WaterBowl', [0.34, 0.11, 0.62]);
  pcyl(bowl, p, [0, 0.045, 0], 0.115, 0.135, 0.09, steel, 16);
  pcyl(bowl, p, [0, 0.075, 0], 0.098, 0.098, 0.038, water, 14);

  root.animations = [new T.AnimationClip('Sign sway', 2.6, [rockTrack('BoneSign', 'z', 8, 2.6)])];
}

export function buildBackyardSoccerGoal(root: T.Group, p: Finish, detail: boolean): void {
  const netCord = tone(p, 'Net cord', '#d8dce0', 0.84, 0.02);
  const darkHex = tone(p, 'Ball panels', '#22262c', 0.72, 0.04);
  const g = group(root, 'SoccerGoalFrame');

  const W = 1.24;
  const H = 1.58;
  const D = 0.96;
  const r = 0.038;
  // Front upright posts & crossbar.
  pstrut(g, p, [-W, 0.02, 0.42], [-W, H, 0.42], r, p.primary, 10);
  pstrut(g, p, [W, 0.02, 0.42], [W, H, 0.42], r, p.primary, 10);
  pstrut(g, p, [-W - 0.02, H, 0.42], [W + 0.02, H, 0.42], r, p.primary, 10);
  // Grounded rear perimeter base & angled top/side stanchions.
  pstrut(g, p, [-W, 0.028, 0.42], [-W, 0.028, 0.42 - D], 0.032, p.accent, 10);
  pstrut(g, p, [W, 0.028, 0.42], [W, 0.028, 0.42 - D], 0.032, p.accent, 10);
  pstrut(g, p, [-W, 0.028, 0.42 - D], [W, 0.028, 0.42 - D], 0.032, p.accent, 10);
  pstrut(g, p, [-W, H, 0.42], [-W, H - 0.16, 0.42 - D * 0.46], 0.028, p.accent, 8);
  pstrut(g, p, [W, H, 0.42], [W, H - 0.16, 0.42 - D * 0.46], 0.028, p.accent, 8);
  pstrut(g, p, [-W, H - 0.16, 0.42 - D * 0.46], [-W, 0.028, 0.42 - D], 0.028, p.accent, 8);
  pstrut(g, p, [W, H - 0.16, 0.42 - D * 0.46], [W, 0.028, 0.42 - D], 0.028, p.accent, 8);
  pstrut(g, p, [-W, H - 0.16, 0.42 - D * 0.46], [W, H - 0.16, 0.42 - D * 0.46], 0.024, p.primary, 8);

  // Crisp net support ribs along top, back and sides.
  const cols = detail ? 7 : 4;
  for (let i = 1; i < cols; i++) {
    const x = -W + (i * 2 * W) / cols;
    pstrut(g, p, [x, H, 0.42], [x, H - 0.16, 0.42 - D * 0.46], 0.011, netCord, 6);
    pstrut(g, p, [x, H - 0.16, 0.42 - D * 0.46], [x, 0.03, 0.42 - D], 0.011, netCord, 6);
  }
  const rows = detail ? 4 : 2;
  for (let j = 1; j <= rows; j++) {
    const u = j / (rows + 1);
    const y = (H - 0.16) * (1 - u) + 0.04 * u;
    const z = (0.42 - D * 0.46) * (1 - u) + (0.42 - D) * u;
    pstrut(g, p, [-W, y, z], [W, y, z], 0.010, netCord, 6);
    pstrut(g, p, [-W, y, 0.42], [-W, y, z], 0.010, netCord, 6);
    pstrut(g, p, [W, y, 0.42], [W, y, z], 0.010, netCord, 6);
  }

  // Rigged & detachable soccer ball with flush-seated pentagonal panels.
  const ball = group(g, 'SoccerBall', [-W + 0.14, 0.145, 0.34]);
  porb(ball, p, [0, 0, 0], [0.145, 0.145, 0.145], p.primary, 14);
  if (detail) {
    for (const [bx, by, bz] of [[0, 0.116, 0], [0.102, 0.036, 0.055], [-0.102, 0.036, 0.055], [0, -0.046, 0.11], [0, 0.036, -0.11]] as const) {
      porb(ball, p, [bx, by, bz], [0.036, 0.036, 0.036], darkHex, 8);
    }
  }
  root.animations = [new T.AnimationClip('Ball roll', 2.4, [rockTrack('SoccerBall', 'x', 26, 2.4)])];
}

export function buildKidsRideOnToyCar(root: T.Group, p: Finish, detail: boolean): void {
  const tire = tone(p, 'Chunky tire', '#24282e', 0.86, 0.04);
  const hub = tone(p, 'Wheel hubcap', '#e8eaec', 0.56, 0.12);
  const seat = tone(p, 'Molded seat', '#353b42', 0.82, 0.02);
  const headLight = tone(p, 'Headlight lens', '#f7f5e8', 0.34, 0.08);
  const g = group(root, 'RideOnCoupe');

  // Lower chassis pan & rounded red coupe body shell.
  pbox(g, p, [0, 0.24, 0], [0.68, 0.26, 1.12], p.primary);
  pbox(g, p, [0, 0.36, 0.36], [0.64, 0.18, 0.44], p.primary);
  pbox(g, p, [0, 0.36, -0.40], [0.66, 0.22, 0.34], p.primary);
  // Sculpted interior seat & rear backrest.
  pbox(g, p, [0, 0.28, -0.14], [0.48, 0.10, 0.36], seat);
  pbox(g, p, [0, 0.44, -0.28], [0.46, 0.26, 0.09], seat);
  // Rounded yellow canopy roof on four arched pillars.
  pbox(g, p, [0, 0.80, -0.06], [0.64, 0.10, 0.64], p.accent);
  pstrut(g, p, [-0.27, 0.42, 0.24], [-0.26, 0.78, 0.16], 0.036, p.accent, 8);
  pstrut(g, p, [0.27, 0.42, 0.24], [0.26, 0.78, 0.16], 0.036, p.accent, 8);
  pstrut(g, p, [-0.27, 0.42, -0.42], [-0.26, 0.78, -0.32], 0.038, p.accent, 8);
  pstrut(g, p, [0.27, 0.42, -0.42], [0.26, 0.78, -0.32], 0.038, p.accent, 8);

  // Chunky front/rear bumpers & smiling headlights.
  pbox(g, p, [0, 0.18, 0.58], [0.66, 0.10, 0.09], seat);
  pbox(g, p, [0, 0.18, -0.58], [0.66, 0.10, 0.09], seat);
  for (const sx of [-0.20, 0.20]) {
    porb(g, p, [sx, 0.34, 0.57], [0.065, 0.065, 0.04], headLight, 10);
    if (detail) {
      porb(g, p, [sx, 0.34, 0.595], [0.026, 0.026, 0.02], tire, 8);
    }
  }

  // Four chunky wheels grounded strictly at y = 0 (radius 0.155 -> center y = 0.155).
  for (const sx of [-0.36, 0.36]) {
    for (const sz of [-0.34, 0.34]) {
      pcyl(g, p, [sx, 0.155, sz], 0.155, 0.155, 0.11, tire, 16, [0, 0, HPI]);
      pcyl(g, p, [sx + Math.sign(sx) * 0.045, 0.155, sz], 0.082, 0.082, 0.04, hub, 12, [0, 0, HPI]);
    }
  }

  // Fixed dashboard steering column + rigged spinning steering wheel rim.
  pstrut(g, p, [0, 0.38, 0.30], [0, 0.52, 0.18], 0.025, seat, 8);
  const steer = group(g, 'SteeringWheel', [0, 0.52, 0.18]);
  ptorus(steer, p, [0, 0, 0], 0.105, 0.022, tire, [0.45, 0, 0], 8, 16);
  porb(steer, p, [0, 0, 0], [0.036, 0.036, 0.036], p.accent, 8);

  const roofCap = group(g, 'RoofHandle', [0, 0.85, -0.06]);
  pbox(roofCap, p, [0, 0.02, 0], [0.34, 0.045, 0.12], p.primary);

  root.animations = [new T.AnimationClip('Steer wiggle', 2.4, [rockTrack('SteeringWheel', 'z', 24, 2.4)])];
}
