import * as T from 'three';
import { seededNoise } from '../merge-static';
import { group, mesh, type Point } from '../parts';
import { gBox, gCyl, gSphere, gStrut, gTorus } from './garden-palette';

/** Watertight tapered swept tube along a 3D spline with parallel-transport frames and closed end caps. */
function buildTaperedTubeGeometry(
  curve: T.Curve<T.Vector3>,
  radii: readonly number[],
  tubularSegs: number,
  radialSegs: number,
): T.BufferGeometry {
  const rings = Math.max(2, tubularSegs);
  const sides = Math.max(4, radialSegs);
  const centers: T.Vector3[] = [];
  const tangents: T.Vector3[] = [];
  for (let i = 0; i <= rings; i++) {
    centers.push(curve.getPoint(i / rings));
    tangents.push(curve.getTangent(i / rings).normalize());
  }

  const t0 = tangents[0] ?? new T.Vector3(0, 1, 0);
  const ref = Math.abs(t0.y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0);
  const n0 = new T.Vector3().crossVectors(t0, ref).normalize();
  const b0 = new T.Vector3().crossVectors(t0, n0).normalize();
  const normals: T.Vector3[] = [n0];
  const binormals: T.Vector3[] = [b0];
  const rotAxis = new T.Vector3();
  const q = new T.Quaternion();

  for (let i = 1; i <= rings; i++) {
    const prevT = tangents[i - 1] ?? t0;
    const curT = tangents[i] ?? prevT;
    const nextN = (normals[i - 1] ?? n0).clone();
    rotAxis.crossVectors(prevT, curT);
    if (rotAxis.lengthSq() > 1e-10) {
      q.setFromAxisAngle(rotAxis.normalize(), Math.acos(Math.max(-1, Math.min(1, prevT.dot(curT)))));
      nextN.applyQuaternion(q);
    }
    nextN.addScaledVector(curT, -nextN.dot(curT)).normalize();
    normals.push(nextN);
    binormals.push(new T.Vector3().crossVectors(curT, nextN).normalize());
  }

  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= rings; i++) {
    const c = centers[i] ?? new T.Vector3();
    const n = normals[i] ?? n0;
    const b = binormals[i] ?? b0;
    const r = radii[i] ?? radii[radii.length - 1] ?? 0.02;
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const ca = Math.cos(a) * r;
      const sa = Math.sin(a) * r;
      pos.push(c.x + n.x * ca + b.x * sa, c.y + n.y * ca + b.y * sa, c.z + n.z * ca + b.z * sa);
    }
  }
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < sides; j++) {
      const jn = (j + 1) % sides;
      const a = i * sides + j;
      const bIdx = (i + 1) * sides + j;
      const cIdx = (i + 1) * sides + jn;
      const d = i * sides + jn;
      idx.push(a, d, bIdx, d, cIdx, bIdx);
    }
  }
  const firstC = centers[0] ?? new T.Vector3();
  const botCenter = pos.length / 3;
  pos.push(firstC.x, firstC.y, firstC.z);
  for (let j = 0; j < sides; j++) idx.push(botCenter, (j + 1) % sides, j);

  const lastC = centers[rings] ?? new T.Vector3();
  const topCenter = pos.length / 3;
  pos.push(lastC.x, lastC.y, lastC.z);
  const topBase = rings * sides;
  for (let j = 0; j < sides; j++) idx.push(topCenter, topBase + j, topBase + ((j + 1) % sides));

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Closed 3D arched diamond-section blade from z=0 to z=length with outward FrontSide normals. */
function buildArchedBladeGeometry(length: number, width: number, thickness: number, arch: number, segs: number): T.BufferGeometry {
  const n = Math.max(2, segs);
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const z = t * length;
    const y = Math.sin(t * Math.PI * 0.82) * arch - t * t * arch * 0.3;
    const w = width * 0.5 * Math.max(0.14, Math.sin(Math.pow(t, 0.72) * Math.PI * 0.92 + 0.16));
    const ht = Math.max(0.002, thickness * 0.5 * (1 - 0.62 * t));
    pos.push(0, y + ht, z, w, y, z, 0, y - ht, z, -w, y, z);
  }
  const tipIdx = pos.length / 3;
  pos.push(0, Math.sin(Math.PI * 0.82) * arch - arch * 0.3, length);
  idx.push(0, 1, 2, 0, 2, 3);
  for (let i = 0; i < n - 1; i++) {
    const r0 = i * 4;
    const r1 = (i + 1) * 4;
    for (let k = 0; k < 4; k++) {
      const kn = (k + 1) % 4;
      idx.push(r0 + k, r1 + k, r0 + kn, r1 + k, r1 + kn, r0 + kn);
    }
  }
  const lastRing = (n - 1) * 4;
  for (let k = 0; k < 4; k++) idx.push(lastRing + k, tipIdx, lastRing + ((k + 1) % 4));

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export interface SoilMoundOptions {
  pos?: Point;
  shape?: 'round' | 'rect';
  radius?: number;
  width?: number;
  depth?: number;
  height?: number;
  mat: T.Material;
  pebbleMat?: T.Material;
  hd: boolean;
  seed?: number;
}

/** Closed watertight soil mound (round dome or rectangular garden bed crown) with sealed flat base. */
export function addSoilMound(parent: T.Object3D, opts: SoilMoundOptions): T.Group {
  const g = group(parent, '', opts.pos ?? [0, 0, 0]);
  const h = Math.max(0.025, opts.height ?? 0.08);
  const seed = opts.seed ?? 101;

  if (opts.shape === 'rect') {
    const w = opts.width ?? (opts.radius ? opts.radius * 2 : 0.6);
    const d = opts.depth ?? (opts.radius ? opts.radius * 2 : 0.4);
    const baseH = h * 0.55;
    gBox(g, [0, baseH * 0.5, 0], [w, baseH, d], opts.mat, opts.hd, Math.min(0.016, baseH * 0.35));
    const crownH = h - baseH + 0.008;
    gBox(g, [0, baseH + crownH * 0.5 - 0.008, 0], [w * 0.88, crownH, d * 0.86], opts.mat, opts.hd, Math.min(0.022, crownH * 0.42));
    if (opts.pebbleMat) {
      const count = opts.hd ? 7 : 4;
      for (let i = 0; i < count; i++) {
        const px = seededNoise(seed, i * 3) * w * 0.36;
        const pz = seededNoise(seed, i * 3 + 1) * d * 0.34;
        const pr = 0.018 + (seededNoise(seed, i * 3 + 2) + 1) * 0.01;
        gSphere(g, [px, h - pr * 0.25, pz], [pr * 2.1, pr * 1.15, pr * 1.7], opts.pebbleMat, opts.hd, 10, 5);
      }
    }
    return g;
  }

  const r = Math.max(0.04, opts.radius ?? (opts.width ? opts.width * 0.5 : 0.22));
  const steps = opts.hd ? 7 : 3;
  const profile: T.Vector2[] = [new T.Vector2(0, 0)];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 0.5;
    profile.push(new T.Vector2(Math.max(0, Math.cos(a) * r), Math.sin(a) * h));
  }
  const geo = new T.LatheGeometry(profile, opts.hd ? 22 : 8);
  geo.computeVertexNormals();
  mesh(g, geo, opts.mat, [0, 0, 0]);

  if (opts.pebbleMat) {
    const count = opts.hd ? 6 : 3;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + seededNoise(seed, i) * 0.4;
      const dist = r * (0.35 + (seededNoise(seed, i + 17) + 1) * 0.2);
      const ySurf = Math.sqrt(Math.max(0, 1 - (dist / r) * (dist / r))) * h;
      const pr = Math.min(0.028, r * 0.14);
      gSphere(g, [Math.cos(a) * dist, ySurf, Math.sin(a) * dist], [pr * 2, pr * 1.1, pr * 1.6], opts.pebbleMat, opts.hd, 10, 5);
    }
  }
  return g;
}

export interface FoliageClusterOptions {
  pos: Point;
  radius: number;
  scale?: Point;
  count?: number;
  mat: T.Material;
  darkMat?: T.Material;
  hd: boolean;
  seed?: number;
}

/** Lush multi-lobed watertight organic foliage bush/canopy with overlapping rooted lobes (zero floating parts). */
export function addFoliageCluster(parent: T.Object3D, opts: FoliageClusterOptions): T.Group {
  const g = group(parent, '', opts.pos);
  const r = Math.max(0.04, opts.radius);
  const [sx, sy, sz] = opts.scale ?? [1, 1, 1];
  const seed = opts.seed ?? 211;
  const lobes = Math.max(4, Math.round(opts.count ?? 7));

  gSphere(g, [0, 0, 0], [r * 1.35 * sx, r * 1.25 * sy, r * 1.35 * sz], opts.darkMat ?? opts.mat, opts.hd, 14, 6);
  for (let i = 0; i < lobes; i++) {
    const theta = (i / lobes) * Math.PI * 2 + seededNoise(seed, i * 4) * 0.35;
    const elev = seededNoise(seed, i * 4 + 1) * 0.42;
    const dist = r * (0.36 + (seededNoise(seed, i * 4 + 2) + 1) * 0.14);
    const lr = r * (0.52 + (seededNoise(seed, i * 4 + 3) + 1) * 0.16);
    const mat = opts.darkMat && i % 3 === 0 ? opts.darkMat : opts.mat;
    gSphere(
      g,
      [Math.cos(theta) * Math.cos(elev) * dist * sx, Math.sin(elev) * dist * sy, Math.sin(theta) * Math.cos(elev) * dist * sz],
      [lr * 1.8 * sx, lr * 1.55 * sy, lr * 1.75 * sz],
      mat,
      opts.hd,
      12,
      5,
    );
  }
  return g;
}

export interface LeafFrondOptions {
  pos: Point;
  length: number;
  width: number;
  thickness?: number;
  arch?: number;
  yaw?: number;
  pitch?: number;
  roll?: number;
  mat: T.Material;
  hd: boolean;
  stemLength?: number;
  stemMat?: T.Material;
}

/** Closed 3D arched leaf/fern/palm frond with solid thickness and optional anchoring petiole stem. */
export function addLeafFrond(parent: T.Object3D, opts: LeafFrondOptions): T.Group {
  const g = group(parent, '', opts.pos);
  g.rotation.set(opts.pitch ?? 0, opts.yaw ?? 0, opts.roll ?? 0, 'YXZ');
  const stemLen = opts.stemLength ?? 0;
  if (stemLen > 0.005) {
    const sr = Math.max(0.004, Math.min(0.012, opts.width * 0.09));
    gStrut(g, [0, 0, -0.004], [0, 0, stemLen + 0.008], sr, opts.stemMat ?? opts.mat, opts.hd, 8, 4);
  }
  const thick = Math.max(0.006, opts.thickness ?? Math.min(0.018, opts.width * 0.14));
  const geo = buildArchedBladeGeometry(opts.length, opts.width, thick, opts.arch ?? opts.length * 0.24, opts.hd ? 10 : 4);
  mesh(g, geo, opts.mat, [0, 0, Math.max(0, stemLen)]);
  return g;
}

export interface BlossomClusterOptions {
  pos: Point;
  radius: number;
  count?: number;
  blossomMat: T.Material;
  centerMat?: T.Material;
  stemMat?: T.Material;
  style?: 'rosette' | 'bell' | 'spike' | 'cluster';
  hd: boolean;
  seed?: number;
}

/** Watertight 3D flower head or spray (rosette, bell, spike, or cluster) with solid anchored pedicel. */
export function addBlossomCluster(parent: T.Object3D, opts: BlossomClusterOptions): T.Group {
  const g = group(parent, '', opts.pos);
  const r = Math.max(0.02, opts.radius);
  const style = opts.style ?? 'rosette';
  const seed = opts.seed ?? 307;
  const centerMat = opts.centerMat ?? opts.blossomMat;
  if (opts.stemMat) gCyl(g, [0, -r * 0.36, 0], r * 0.12, r * 0.15, r * 0.78, opts.stemMat, opts.hd, 8, 5);

  if (style === 'spike' || style === 'bell') {
    const isBell = style === 'bell';
    const tiers = Math.max(isBell ? 3 : 4, Math.round(opts.count ?? (isBell ? 5 : 6)));
    const span = r * (isBell ? 2.8 : 3.2);
    gCyl(g, [0, (isBell ? -0.45 : 0.46) * span, 0], r * 0.1, r * (isBell ? 0.06 : 0.14), span * 0.96, opts.stemMat ?? centerMat, opts.hd, 8, 5);
    for (let i = 0; i < tiers; i++) {
      const t = i / Math.max(1, tiers - 1);
      const y = isBell ? -t * span * 0.88 : r * 0.35 + t * (span - r * 0.55);
      const ringR = r * ((isBell ? 0.55 : 0.48) - t * (isBell ? 0.32 : 0.26));
      const buds = i === tiers - 1 ? 1 : (isBell ? 3 : 4);
      for (let b = 0; b < buds; b++) {
        const a = (b / buds) * Math.PI * 2 + i * (isBell ? 1.1 : 0.85);
        const s = r * ((isBell ? 0.62 : 0.58) - t * 0.2);
        gSphere(g, [buds === 1 ? 0 : Math.cos(a) * ringR, y, buds === 1 ? 0 : Math.sin(a) * ringR], [s, s * (isBell ? 1.3 : 1.15), s], opts.blossomMat, opts.hd, 10, 5);
      }
    }
    return g;
  }

  if (style === 'cluster') {
    const n = Math.max(5, Math.round(opts.count ?? 7));
    gSphere(g, [0, 0, 0], r * 0.95, centerMat, opts.hd, 10, 5);
    for (let i = 0; i < n; i++) {
      const theta = (i / n) * Math.PI * 2 + seededNoise(seed, i) * 0.3;
      const elev = 0.1 + (seededNoise(seed, i + 11) + 1) * 0.35;
      const dist = r * 0.48;
      const s = r * 0.72;
      gSphere(g, [Math.cos(theta) * Math.cos(elev) * dist, Math.sin(elev) * dist, Math.sin(theta) * Math.cos(elev) * dist], [s, s * 0.88, s], opts.blossomMat, opts.hd, 10, 5);
    }
    return g;
  }

  const petals = Math.max(5, Math.round(opts.count ?? 6));
  gSphere(g, [0, r * 0.08, 0], [r * 0.65, r * 0.48, r * 0.65], centerMat, opts.hd, 10, 5);
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    const p = gSphere(g, [Math.cos(a) * r * 0.5, r * 0.06, Math.sin(a) * r * 0.5], [r * 0.72, r * 0.44, r * 0.56], opts.blossomMat, opts.hd, 10, 5);
    p.rotation.y = -a;
  }
  return g;
}

export interface GnarledTrunkOptions {
  points: readonly Point[];
  baseRadius: number;
  topRadius: number;
  mat: T.Material;
  hd: boolean;
  rootFlare?: boolean;
  segsHd?: number;
  segsStd?: number;
}

/** Closed organic tapering tree trunk or branch along a 3D spline with optional root flare and sealed end caps. */
export function addGnarledTrunk(parent: T.Object3D, opts: GnarledTrunkOptions): T.Mesh {
  const vecs = opts.points.map(pt => new T.Vector3(pt[0], pt[1], pt[2]));
  if (vecs.length < 2) return gCyl(parent, opts.points[0] ?? [0, 0, 0], opts.topRadius, opts.baseRadius, 0.2, opts.mat, opts.hd);
  const curve = new T.CatmullRomCurve3(vecs, false, 'catmullrom', 0.45);
  const tSegs = opts.hd ? (opts.segsHd ?? Math.max(14, vecs.length * 4)) : (opts.segsStd ?? Math.max(5, vecs.length * 2));
  const radii = Array.from({ length: tSegs + 1 }, (_, i) => {
    const t = i / tSegs;
    const baseR = opts.baseRadius + (opts.topRadius - opts.baseRadius) * t;
    const flare = opts.rootFlare !== false && t < 0.22 ? (1 - t / 0.22) ** 2 * opts.baseRadius * 0.34 : 0;
    return Math.max(0.005, baseR + flare);
  });
  return mesh(parent, buildTaperedTubeGeometry(curve, radii, tSegs, opts.hd ? 12 : 5), opts.mat, [0, 0, 0]);
}

export interface VineSpiralOptions {
  pos: Point;
  height: number;
  bottomRadius: number;
  topRadius?: number;
  turns?: number;
  stemRadius?: number;
  stemMat: T.Material;
  leafMat: T.Material;
  blossomMat?: T.Material;
  hd: boolean;
  leafCount?: number;
  seed?: number;
}

/** Helical climbing vine with anchored 3D foliage buds and optional blossoms wrapping an obelisk, post, or arch. */
export function addVineSpiral(parent: T.Object3D, opts: VineSpiralOptions): T.Group {
  const g = group(parent, '', opts.pos);
  const turns = opts.turns ?? 2.2;
  const topR = opts.topRadius ?? opts.bottomRadius;
  const stemR = Math.max(0.007, opts.stemRadius ?? 0.014);
  const samples = Math.max(10, Math.round(turns * 8));
  const pts = Array.from({ length: samples + 1 }, (_, i) => {
    const t = i / samples;
    const a = t * turns * Math.PI * 2;
    const r = opts.bottomRadius + (topR - opts.bottomRadius) * t;
    return new T.Vector3(Math.cos(a) * r, t * opts.height, Math.sin(a) * r);
  });
  const curve = new T.CatmullRomCurve3(pts);
  const tSegs = opts.hd ? Math.max(24, Math.round(turns * 16)) : Math.max(10, Math.round(turns * 7));
  const radii = Array.from({ length: tSegs + 1 }, (_, i) => stemR * (1 - 0.35 * (i / tSegs)));
  mesh(g, buildTaperedTubeGeometry(curve, radii, tSegs, opts.hd ? 8 : 4), opts.stemMat, [0, 0, 0]);

  const leafCount = Math.max(4, Math.round(opts.leafCount ?? Math.round(turns * 7)));
  const seed = opts.seed ?? 409;
  for (let i = 0; i < leafCount; i++) {
    const pt = curve.getPoint((i + 0.5) / leafCount);
    const outLen = Math.hypot(pt.x, pt.z) || 1;
    const nx = pt.x / outLen;
    const nz = pt.z / outLen;
    const leafSize = Math.max(0.032, stemR * 3.4);
    const leaf = gSphere(g, [pt.x + nx * leafSize * 0.32, pt.y + seededNoise(seed, i) * 0.012, pt.z + nz * leafSize * 0.32], [leafSize * 1.15, leafSize * 0.55, leafSize * 0.9], opts.leafMat, opts.hd, 10, 5);
    leaf.rotation.y = Math.atan2(nx, nz);
    if (opts.blossomMat && i % 3 === 1) {
      const bs = leafSize * 0.9;
      gSphere(g, [pt.x + nx * leafSize * 0.52, pt.y + leafSize * 0.25, pt.z + nz * leafSize * 0.52], [bs, bs * 0.85, bs], opts.blossomMat, opts.hd, 10, 5);
    }
  }
  return g;
}

export interface GrassTuftOptions {
  pos: Point;
  radius: number;
  height: number;
  bladeCount?: number;
  spread?: number;
  mat: T.Material;
  tipMat?: T.Material;
  hd: boolean;
  seed?: number;
}

/** Rooted clump of closed 3D arching grass, reed, or thyme blades united by a solid turf base collar. */
export function addGrassTuft(parent: T.Object3D, opts: GrassTuftOptions): T.Group {
  const g = group(parent, '', opts.pos);
  const r = Math.max(0.03, opts.radius);
  const h = Math.max(0.08, opts.height);
  const blades = Math.max(5, Math.round(opts.bladeCount ?? 10));
  const spread = opts.spread ?? 0.55;
  const seed = opts.seed ?? 521;
  gCyl(g, [0, 0.01, 0], r * 0.65, r * 0.78, 0.022, opts.mat, opts.hd, 12, 6);

  const bladeSegs = opts.hd ? 8 : 3;
  const bladeW = Math.max(0.012, Math.min(0.036, r * 0.32));
  const bladeT = Math.max(0.005, bladeW * 0.36);
  for (let i = 0; i < blades; i++) {
    const yaw = (i / blades) * Math.PI * 2 + seededNoise(seed, i * 3) * 0.28;
    const len = h * (0.76 + (seededNoise(seed, i * 3 + 1) + 1) * 0.22);
    const lean = 0.22 + (seededNoise(seed, i * 3 + 2) + 1) * 0.28 * spread;
    const baseDist = r * (0.12 + (i % 3) * 0.14);
    const holder = group(g, '', [Math.cos(yaw) * baseDist, 0.008, Math.sin(yaw) * baseDist]);
    holder.rotation.set(-(Math.PI * 0.5 - lean), yaw, 0, 'YXZ');
    mesh(holder, buildArchedBladeGeometry(len, bladeW, bladeT, len * 0.26 * spread, bladeSegs), opts.tipMat && i % 3 === 0 ? opts.tipMat : opts.mat, [0, 0, 0]);
  }
  return g;
}

export interface WaterDiscOptions {
  pos: Point;
  radius: number;
  thickness?: number;
  mat: T.Material;
  hd: boolean;
  ripples?: number;
  shape?: 'round' | 'octagonal';
}

/** Solid thick-walled translucent water disc with optional concentric raised ripple rings (never an open plane). */
export function addWaterDisc(parent: T.Object3D, opts: WaterDiscOptions): T.Group {
  const g = group(parent, '', opts.pos);
  const r = Math.max(0.04, opts.radius);
  const t = Math.max(0.012, opts.thickness ?? 0.018);
  gCyl(g, [0, 0, 0], r, r * 0.98, t, opts.mat, opts.hd, opts.shape === 'octagonal' ? 8 : 24, opts.shape === 'octagonal' ? 8 : 10);

  const ripples = Math.max(0, Math.round(opts.ripples ?? 2));
  for (let i = 1; i <= ripples; i++) {
    const rr = r * (0.28 + (0.52 * i) / (ripples + 0.5));
    const tubeR = Math.max(0.003, Math.min(0.008, r * 0.022));
    const ring = gTorus(g, [0, t * 0.5 + tubeR * 0.15, 0], rr, tubeR, opts.mat, opts.hd, 8, 20, 4, 8);
    ring.rotation.x = Math.PI / 2;
  }
  return g;
}
