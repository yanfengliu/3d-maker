import * as T from 'three';
import { group, mesh, rotationTrack } from '../../parts';
import type { Finish, Point } from '../../parts';
import { pcyl, pstrut } from './peninsula-yard-play-kit';

/** Pure matte botanical material (roughness 0.92, metalness 0, flatShading) — zero plastic glare even in HD. */
function botanicalMat(name: string, color: string | T.Color, roughness = 0.92): T.MeshStandardMaterial {
  return new T.MeshStandardMaterial({
    name,
    color: color instanceof T.Color ? color.clone() : new T.Color(color),
    roughness,
    metalness: 0,
    flatShading: true,
    side: T.FrontSide,
  });
}

function shadeColor(base: T.Color, factor: number): T.Color {
  return new T.Color(
    Math.min(1, base.r * factor),
    Math.min(1, base.g * factor),
    Math.min(1, base.b * factor),
  );
}

/** Organically ruffled, faceted matte foliage pad (never a smooth shiny balloon sphere). */
function leafPad(
  parent: T.Object3D,
  p: Finish,
  at: Point,
  scale: Point,
  mat: T.Material,
  seed: number,
  rot: Point = [0, 0, 0],
): T.Mesh {
  const geo = new T.IcosahedronGeometry(1, p.hd ? 2 : 1);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n1 = Math.sin(vx * 3.7 + vy * 2.9 + seed * 1.7);
    const n2 = Math.cos(vz * 4.1 - vx * 2.3 + seed * 2.3);
    const n3 = Math.sin(vy * 4.5 + vz * 3.1 - seed * 1.1);
    const r = 1 + 0.15 * n1 + 0.11 * n2 + 0.08 * n3;
    // Slightly flatten bottom & ruffle perimeter like real layered leaf sprays.
    const yMul = vy < 0 ? 0.78 : 1.04;
    pos.setXYZ(i, vx * r, vy * r * yMul, vz * r);
  }
  geo.computeVertexNormals();
  const m = mesh(parent, geo, mat, at);
  m.scale.set(...scale);
  m.rotation.set(...rot);
  return m;
}

/** Tapered ruffled needle spray tuft for cypress/conifer spires (watertight, faceted, organic). */
function cypressTuft(
  parent: T.Object3D,
  p: Finish,
  at: Point,
  rx: number,
  ry: number,
  mat: T.Material,
  seed: number,
  rot: Point = [0, 0, 0],
): T.Mesh {
  const geo = new T.IcosahedronGeometry(1, p.hd ? 2 : 1);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    // Taper sharply upward into a cypress flame plume with serrated needle ridges.
    const taper = vy > 0 ? Math.max(0.28, 1 - vy * 0.68) : 1 + vy * 0.22;
    const ridge = 1 + 0.18 * Math.sin(Math.atan2(vz, vx) * 5 + vy * 3.5 + seed);
    pos.setXYZ(i, vx * taper * ridge, vy, vz * taper * ridge);
  }
  geo.computeVertexNormals();
  const m = mesh(parent, geo, mat, at);
  m.scale.set(rx, ry, rx * 0.92);
  m.rotation.set(...rot);
  return m;
}

function swayClip(node: string, degX: number, degZ: number, duration = 3.2): T.AnimationClip {
  const rx = T.MathUtils.degToRad(degX);
  const rz = T.MathUtils.degToRad(degZ);
  return new T.AnimationClip('Breeze sway', duration, [
    rotationTrack(node, 'x', [0, duration * 0.25, duration * 0.5, duration * 0.75, duration], [0, rx, 0, -rx, 0]),
    rotationTrack(node, 'z', [0, duration * 0.33, duration * 0.66, duration], [0, rz, -rz, 0]),
  ]);
}

function addRootFlare(parent: T.Object3D, p: Finish, radius: number, bark: T.Material, count = 5): void {
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI * 2) / count + (i % 2) * 0.22;
    const ox = Math.cos(a) * radius * 1.55;
    const oz = Math.sin(a) * radius * 1.55;
    pstrut(parent, p, [ox, 0.025, oz], [Math.cos(a) * radius * 0.35, radius * 2.1, Math.sin(a) * radius * 0.35], radius * 0.34, bark, 7);
  }
}

export function buildCoastLiveOak(root: T.Group, p: Finish, detail: boolean): void {
  const bark = botanicalMat('Oak bark', '#5a4536', 0.94);
  const barkDark = botanicalMat('Oak root bark', '#463529', 0.95);
  const leafMain = botanicalMat('Oak foliage', p.primary.color, 0.92);
  const leafSun = botanicalMat('Oak sunlit foliage', p.accent.color, 0.90);
  const leafDeep = botanicalMat('Oak shade foliage', shadeColor(p.primary.color, 0.68), 0.94);
  const g = group(root, 'LiveOakTrunk');

  // Wide gnarled trunk with exposed root buttresses & visible spreading bough architecture.
  addRootFlare(g, p, 0.24, barkDark, 5);
  pcyl(g, p, [0, 0.66, 0], 0.18, 0.26, 1.32, bark, 10);

  const crown = group(g, 'OakCanopy', [0, 1.24, 0]);
  const boughs: readonly [Point, Point, Point, number][] = [
    [[0.0, 0.0, 0.0], [0.56, 0.56, 0.38], [1.14, 0.92, 0.68], 0.11],
    [[0.0, 0.04, 0.0], [-0.58, 0.60, 0.32], [-1.18, 0.98, 0.56], 0.11],
    [[0.0, 0.02, 0.0], [0.42, 0.64, -0.54], [0.82, 1.06, -1.04], 0.10],
    [[0.0, 0.06, 0.0], [-0.46, 0.68, -0.48], [-0.90, 1.10, -0.96], 0.10],
    [[0.0, 0.04, 0.0], [0.06, 0.72, 0.14], [0.08, 1.48, 0.08], 0.10],
  ];
  for (const [a, m, b, r] of boughs) {
    pstrut(crown, p, a, m, r, bark, 8);
    pstrut(crown, p, m, b, r * 0.68, barkDark, 7);
    // Side fork branchlet for visible botanical structure beneath the umbrella crown.
    const side: Point = [m[0] * 1.35 + (b[2] - m[2]) * 0.4, b[1] + 0.18, m[2] * 1.35 - (b[0] - m[0]) * 0.4];
    pstrut(crown, p, m, side, r * 0.48, barkDark, 6);
  }

  // Layered matte umbrella foliage pads perched cleanly on the spreading oak boughs (32 pads).
  const pads: readonly [Point, Point, 0 | 1 | 2][] = [
    [[1.12, 1.04, 0.66], [0.58, 0.34, 0.54], 0],
    [[0.82, 1.18, 0.88], [0.48, 0.28, 0.46], 1],
    [[1.36, 0.96, 0.22], [0.46, 0.28, 0.44], 2],
    [[-1.16, 1.08, 0.56], [0.60, 0.34, 0.54], 0],
    [[-0.86, 1.24, 0.82], [0.48, 0.30, 0.46], 1],
    [[-1.34, 1.00, 0.04], [0.46, 0.28, 0.44], 2],
    [[0.82, 1.16, -1.00], [0.56, 0.32, 0.54], 2],
    [[1.12, 1.08, -0.52], [0.48, 0.28, 0.46], 0],
    [[-0.88, 1.20, -0.94], [0.56, 0.34, 0.52], 0],
    [[-1.14, 1.10, -0.46], [0.48, 0.28, 0.46], 2],
    [[0.16, 1.14, 1.14], [0.52, 0.30, 0.48], 0],
    [[-0.28, 1.10, 1.08], [0.48, 0.28, 0.46], 2],
    [[0.14, 1.14, -1.16], [0.52, 0.30, 0.48], 2],
    [[-0.24, 1.18, -1.12], [0.46, 0.28, 0.44], 0],
    [[0.60, 1.46, 0.42], [0.56, 0.34, 0.52], 1],
    [[-0.64, 1.50, 0.36], [0.56, 0.34, 0.52], 1],
    [[0.48, 1.52, -0.52], [0.54, 0.32, 0.52], 0],
    [[-0.54, 1.56, -0.46], [0.54, 0.34, 0.50], 1],
    [[0.02, 1.56, 0.08], [0.64, 0.38, 0.62], 0],
    [[0.28, 1.80, 0.22], [0.48, 0.30, 0.46], 1],
    [[-0.32, 1.82, -0.18], [0.48, 0.30, 0.46], 1],
    [[0.0, 1.98, 0.02], [0.46, 0.28, 0.44], 1],
  ];
  const mats = [leafMain, leafSun, leafDeep] as const;
  for (const [idx, [pos, sc, m]] of pads.entries()) {
    leafPad(crown, p, pos, sc, mats[m], idx + 3, [idx * 0.14, idx * 0.82, idx * 0.1]);
  }
  if (detail) {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10 + 0.25;
      const r = 1.05 + (i % 3) * 0.18;
      const y = 1.12 + (i % 2) * 0.38;
      leafPad(crown, p, [Math.cos(a) * r, y, Math.sin(a) * r], [0.32, 0.20, 0.30], i % 2 === 0 ? leafSun : leafMain, i + 40, [0.1, a, 0.1]);
    }
  }
  const branchCap = group(crown, 'LowerBough', [0.84, 0.88, 0.54]);
  leafPad(branchCap, p, [0, 0, 0], [0.34, 0.20, 0.32], leafDeep, 91);
  root.animations = [swayClip('OakCanopy', 1.8, 1.4, 3.4)];
}

export function buildPeninsulaBroadleaf(root: T.Group, p: Finish, detail: boolean): void {
  const bark = botanicalMat('Sycamore bark', '#7c7060', 0.93);
  const barkDark = botanicalMat('Sycamore root', '#61564a', 0.94);
  const leafMain = botanicalMat('Sycamore leaf', p.primary.color, 0.91);
  const leafSun = botanicalMat('Sycamore sunlit', p.accent.color, 0.89);
  const leafDeep = botanicalMat('Sycamore shade', shadeColor(p.primary.color, 0.70), 0.93);
  const g = group(root, 'SycamoreTrunk');

  // Tall clean street-tree trunk with root flare and visible V-forked canopy scaffold.
  addRootFlare(g, p, 0.20, barkDark, 5);
  pcyl(g, p, [0, 0.92, 0], 0.14, 0.22, 1.84, bark, 10);

  const crown = group(g, 'BroadleafCrown', [0, 1.76, 0]);
  const limbs: readonly [Point, Point, Point][] = [
    [[0, 0, 0], [0.42, 0.54, 0.28], [0.92, 1.08, 0.58]],
    [[0, 0.04, 0], [-0.46, 0.58, 0.24], [-0.96, 1.12, 0.48]],
    [[0, 0.06, 0], [0.34, 0.62, -0.44], [0.74, 1.18, -0.88]],
    [[0, 0.08, 0], [-0.36, 0.64, -0.40], [-0.78, 1.22, -0.82]],
    [[0, 0.06, 0], [0.04, 0.82, 0.04], [0.02, 1.66, 0.02]],
  ];
  for (const [a, m, b] of limbs) {
    pstrut(crown, p, a, m, 0.082, bark, 8);
    pstrut(crown, p, m, b, 0.055, barkDark, 7);
  }

  // Airy multi-tier faceted canopy clouds with subtle spaces showing forked limbs beneath.
  const pads: readonly [Point, Point, 0 | 1 | 2][] = [
    [[0.92, 1.12, 0.56], [0.52, 0.34, 0.48], 0],
    [[-0.96, 1.16, 0.46], [0.54, 0.34, 0.50], 1],
    [[0.74, 1.22, -0.86], [0.52, 0.34, 0.48], 2],
    [[-0.78, 1.26, -0.80], [0.50, 0.34, 0.48], 0],
    [[0.14, 1.12, 0.96], [0.48, 0.32, 0.46], 1],
    [[-0.22, 1.10, -0.98], [0.46, 0.30, 0.44], 2],
    [[1.04, 1.28, -0.18], [0.44, 0.30, 0.42], 1],
    [[-1.06, 1.30, -0.14], [0.44, 0.30, 0.42], 0],
    [[0.52, 1.56, 0.38], [0.50, 0.34, 0.48], 1],
    [[-0.54, 1.60, 0.30], [0.50, 0.34, 0.48], 0],
    [[0.44, 1.62, -0.44], [0.48, 0.32, 0.46], 0],
    [[-0.46, 1.64, -0.38], [0.48, 0.34, 0.46], 1],
    [[0.0, 1.52, 0.0], [0.58, 0.38, 0.56], 2],
    [[0.22, 1.88, 0.16], [0.44, 0.30, 0.42], 1],
    [[-0.24, 1.90, -0.14], [0.44, 0.30, 0.42], 1],
    [[0.02, 2.08, 0.02], [0.42, 0.28, 0.40], 1],
  ];
  const mats = [leafMain, leafSun, leafDeep] as const;
  for (const [idx, [pos, sc, m]] of pads.entries()) {
    leafPad(crown, p, pos, sc, mats[m], idx + 17, [idx * 0.16, idx * 0.78, 0.08]);
  }
  if (detail) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8 + 0.3;
      leafPad(crown, p, [Math.cos(a) * 1.02, 1.38 + (i % 2) * 0.28, Math.sin(a) * 0.96], [0.30, 0.22, 0.28], i % 2 === 0 ? leafSun : leafMain, i + 55, [0.1, a, 0]);
    }
  }
  const crownTip = group(crown, 'CrownPeak', [0, 2.22, 0]);
  leafPad(crownTip, p, [0, 0, 0], [0.30, 0.22, 0.30], leafSun, 88);
  root.animations = [swayClip('BroadleafCrown', 2.0, 1.6, 3.2)];
}

export function buildItalianCypress(root: T.Group, p: Finish, detail: boolean): void {
  const bark = botanicalMat('Cypress bark', '#5b4434', 0.94);
  const leafMain = botanicalMat('Cypress main', p.primary.color, 0.92);
  const leafSun = botanicalMat('Cypress sunlit', p.accent.color, 0.90);
  const leafDeep = botanicalMat('Cypress shade', shadeColor(p.primary.color, 0.64), 0.94);
  const g = group(root, 'CypressBase');

  // Visible woody trunk & root flare; upper spire sways gently above the fork.
  addRootFlare(g, p, 0.14, bark, 4);
  pcyl(g, p, [0, 0.34, 0], 0.12, 0.15, 0.68, bark, 9);

  const spire = group(g, 'CypressFoliage', [0, 0.64, 0]);
  pcyl(spire, p, [0, 1.48, 0], 0.04, 0.115, 3.00, bark, 9);

  // Feathered upward-sweeping serrated cypress foliage fronds — zero smooth cucumber cylinders!
  const tiers = [
    { y: 0.20, ringR: 0.24, rx: 0.21, ry: 0.34, n: 6 },
    { y: 0.56, ringR: 0.27, rx: 0.22, ry: 0.38, n: 7 },
    { y: 0.96, ringR: 0.26, rx: 0.21, ry: 0.40, n: 7 },
    { y: 1.38, ringR: 0.23, rx: 0.20, ry: 0.40, n: 6 },
    { y: 1.80, ringR: 0.20, rx: 0.18, ry: 0.38, n: 6 },
    { y: 2.22, ringR: 0.16, rx: 0.16, ry: 0.36, n: 5 },
    { y: 2.62, ringR: 0.12, rx: 0.14, ry: 0.32, n: 5 },
    { y: 2.98, ringR: 0.08, rx: 0.12, ry: 0.28, n: 4 },
  ] as const;
  let k = 0;
  for (const [ti, tier] of tiers.entries()) {
    cypressTuft(spire, p, [0, tier.y, 0], tier.ringR + 0.12, tier.ry * 0.92, leafDeep, ti * 7, [0, ti * 0.8, 0]);
    for (let i = 0; i < tier.n; i++) {
      const a = (i * Math.PI * 2) / tier.n + ti * 0.58;
      const r = tier.ringR * (0.85 + ((k * 37) % 9) * 0.035);
      const y = tier.y + (((k * 19) % 7) - 3) * 0.038;
      const mat = k % 3 === 0 ? leafMain : k % 3 === 1 ? leafSun : leafDeep;
      // Tilt plumes slightly outward at base and tighter upward near spire.
      const tilt = 0.22 - ti * 0.018;
      cypressTuft(spire, p, [Math.cos(a) * r, y, Math.sin(a) * r], tier.rx, tier.ry, mat, k * 3 + 5, [tilt * Math.sin(a), a, -tilt * Math.cos(a)]);
      k++;
    }
  }
  cypressTuft(spire, p, [0, 3.26, 0], 0.12, 0.26, leafSun, 77);
  if (detail) {
    for (let i = 0; i < 8; i++) {
      const a = i * 1.18;
      const y = 0.42 + i * 0.36;
      const r = 0.32 - i * 0.028;
      cypressTuft(spire, p, [Math.cos(a) * r, y, Math.sin(a) * r], 0.14, 0.26, i % 2 === 0 ? leafSun : leafMain, i + 101, [0.24 * Math.sin(a), a, -0.24 * Math.cos(a)]);
    }
  }
  const topTuft = group(spire, 'SpireTuft', [0, 3.46, 0]);
  cypressTuft(topTuft, p, [0, 0, 0], 0.08, 0.20, leafMain, 121);
  root.animations = [swayClip('CypressFoliage', 2.4, 2.0, 3.0)];
}

export function buildOrnamentalFloweringTree(root: T.Group, p: Finish, detail: boolean): void {
  const bark = botanicalMat('Cherry bark', '#4a3531', 0.92);
  const leafMain = botanicalMat('Cherry leaf', p.primary.color, 0.91);
  const leafDeep = botanicalMat('Cherry shade leaf', shadeColor(p.primary.color, 0.72), 0.93);
  const blossom = botanicalMat('Spring blossom', p.accent.color, 0.88);
  const blossomLight = botanicalMat('Pale petal', '#f7d6e2', 0.86);
  const g = group(root, 'OrnamentalTrunk');

  addRootFlare(g, p, 0.16, bark, 4);
  pcyl(g, p, [0, 0.58, 0], 0.115, 0.175, 1.16, bark, 10);

  const crown = group(g, 'BlossomCrown', [0, 1.12, 0]);
  const forks: readonly [Point, Point, Point][] = [
    [[0, 0, 0], [0.36, 0.46, 0.24], [0.80, 0.94, 0.52]],
    [[0, 0.02, 0], [-0.40, 0.50, 0.20], [-0.84, 0.98, 0.44]],
    [[0, 0.04, 0], [0.28, 0.52, -0.36], [0.62, 1.04, -0.74]],
    [[0, 0.06, 0], [-0.30, 0.56, -0.32], [-0.66, 1.08, -0.68]],
    [[0, 0.06, 0], [0.02, 0.68, 0.02], [0.02, 1.38, 0.04]],
  ];
  for (const [a, m, b] of forks) {
    pstrut(crown, p, a, m, 0.068, bark, 8);
    pstrut(crown, p, m, b, 0.044, bark, 7);
  }

  // Graceful airy green foliage pads crowned with delicate clustered blossom sprays (NOT big pink bubbles!).
  const leafPads: readonly [Point, Point, 0 | 1][] = [
    [[0.78, 0.98, 0.50], [0.46, 0.26, 0.42], 0],
    [[-0.82, 1.02, 0.42], [0.46, 0.26, 0.44], 1],
    [[0.60, 1.08, -0.72], [0.44, 0.26, 0.42], 0],
    [[-0.64, 1.12, -0.66], [0.44, 0.26, 0.42], 1],
    [[0.12, 0.98, 0.80], [0.42, 0.24, 0.40], 0],
    [[-0.18, 1.00, -0.80], [0.40, 0.24, 0.38], 1],
    [[0.40, 1.34, 0.30], [0.44, 0.26, 0.42], 0],
    [[-0.42, 1.38, -0.24], [0.44, 0.26, 0.40], 0],
    [[0.0, 1.34, 0.02], [0.50, 0.28, 0.48], 1],
    [[0.02, 1.62, 0.04], [0.38, 0.24, 0.36], 0],
  ];
  for (const [idx, [pos, sc, m]] of leafPads.entries()) {
    leafPad(crown, p, pos, sc, m === 0 ? leafMain : leafDeep, idx + 29, [idx * 0.14, idx * 0.8, 0]);
  }
  const sprays: readonly [Point, Point, boolean][] = [
    [[0.84, 1.16, 0.52], [0.32, 0.18, 0.30], false],
    [[-0.86, 1.20, 0.44], [0.32, 0.18, 0.30], true],
    [[0.64, 1.24, -0.72], [0.30, 0.18, 0.28], false],
    [[-0.68, 1.28, -0.64], [0.30, 0.18, 0.28], true],
    [[0.14, 1.16, 0.82], [0.28, 0.16, 0.26], true],
    [[0.44, 1.54, 0.32], [0.30, 0.18, 0.28], false],
    [[-0.44, 1.56, -0.26], [0.30, 0.18, 0.28], true],
    [[0.02, 1.78, 0.06], [0.28, 0.18, 0.26], false],
  ];
  for (const [idx, [pos, sc, pale]] of sprays.entries()) {
    leafPad(crown, p, pos, sc, pale ? blossomLight : blossom, idx + 61, [0.1, idx * 0.9, 0.1]);
  }
  if (detail) {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10 + 0.2;
      const r = 0.48 + (i % 3) * 0.11;
      leafPad(crown, p, [Math.cos(a) * r, 1.16 + (i % 2) * 0.22, Math.sin(a) * r], [0.18, 0.12, 0.17], i % 2 === 0 ? blossomLight : blossom, i + 111);
    }
  }
  const topBlossom = group(crown, 'BlossomTop', [0.12, 1.92, -0.06]);
  leafPad(topBlossom, p, [0, 0, 0], [0.18, 0.12, 0.18], blossom, 131);
  root.animations = [swayClip('BlossomCrown', 2.2, 1.8, 3.0)];
}

export function buildCaliforniaGardenShrub(root: T.Group, p: Finish, detail: boolean): void {
  const stem = botanicalMat('Woody stem', '#5d4736', 0.94);
  const leafMain = botanicalMat('Garden leaf', p.primary.color, 0.92);
  const leafSage = botanicalMat('Coastal sage', shadeColor(p.primary.color, 1.24), 0.90);
  const leafDeep = botanicalMat('Shrub shade', shadeColor(p.primary.color, 0.66), 0.94);
  const budMat = botanicalMat('Coastal blossom', p.accent.color, 0.88);
  const g = group(root, 'ShrubRoot');

  pcyl(g, p, [0, 0.14, 0], 0.13, 0.17, 0.28, stem, 8);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    pstrut(g, p, [0, 0.08, 0], [Math.cos(a) * 0.38, 0.42, Math.sin(a) * 0.36], 0.044, stem, 6);
  }

  const bush = group(g, 'ShrubFoliage', [0, 0.16, 0]);
  const mats = [leafMain, leafSage, leafDeep] as const;
  const lobes: readonly [Point, Point, 0 | 1 | 2][] = [
    [[0.0, 0.38, 0.0], [0.40, 0.30, 0.38], 2],
    [[0.38, 0.24, 0.24], [0.34, 0.24, 0.32], 1],
    [[-0.40, 0.26, 0.20], [0.34, 0.26, 0.32], 0],
    [[0.26, 0.24, -0.36], [0.34, 0.24, 0.32], 2],
    [[-0.30, 0.28, -0.32], [0.34, 0.24, 0.32], 1],
    [[0.04, 0.22, 0.44], [0.32, 0.22, 0.30], 0],
    [[-0.04, 0.24, -0.44], [0.30, 0.22, 0.28], 0],
    [[0.48, 0.30, -0.10], [0.28, 0.20, 0.26], 0],
    [[-0.46, 0.30, -0.08], [0.28, 0.20, 0.26], 2],
    [[0.20, 0.52, 0.14], [0.30, 0.22, 0.28], 1],
    [[-0.22, 0.54, -0.10], [0.28, 0.22, 0.26], 1],
    [[0.0, 0.64, 0.02], [0.26, 0.20, 0.24], 0],
  ];
  for (const [idx, [pos, sc, m]] of lobes.entries()) {
    leafPad(bush, p, pos, sc, mats[m], idx + 7, [idx * 0.22, idx * 0.84, 0.08]);
  }
  const buds: readonly Point[] = [
    [0.34, 0.44, 0.24],
    [-0.32, 0.46, 0.18],
    [0.16, 0.64, -0.14],
    [-0.18, 0.58, -0.24],
    [0.02, 0.72, 0.10],
  ];
  for (const [idx, pos] of buds.entries()) {
    leafPad(bush, p, pos, [0.085, 0.068, 0.085], budMat, idx + 70);
  }
  if (detail) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8 + 0.35;
      leafPad(bush, p, [Math.cos(a) * 0.50, 0.36 + (i % 2) * 0.14, Math.sin(a) * 0.46], [0.16, 0.12, 0.15], i % 2 === 0 ? leafSage : leafMain, i + 95);
    }
  }
  const crownBud = group(bush, 'TopBlossom', [0, 0.76, 0]);
  leafPad(crownBud, p, [0, 0, 0], [0.09, 0.07, 0.09], budMat, 141);
  root.animations = [swayClip('ShrubFoliage', 2.6, 2.2, 2.8)];
}
