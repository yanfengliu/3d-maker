import * as T from 'three';
import { mesh } from '../parts';

export interface PathPoint {
  readonly x: number;
  readonly z: number;
  readonly nx: number;
  readonly nz: number;
}

/**
 * Corner-concentrated C1 rounded-U path: puts `cornerSegs` smooth steps on each quarter-circle
 * arc and minimal segments on the straight runs — silky smooth arcs in bottom/top/side views at
 * less than half the triangle count of uniform sampling.
 */
export function sampleCornerSmoothU(
  halfW: number,
  frontZ: number,
  rearZ: number,
  cornerR: number,
  cornerSegs: number,
): PathPoint[] {
  const r = Math.min(cornerR, halfW * 0.45, Math.max(0.04, frontZ - rearZ - 0.005));
  const pts: PathPoint[] = [];
  const hasSides = frontZ - r > rearZ + 0.002;
  if (hasSides) pts.push({ x: -halfW, z: rearZ, nx: -1, nz: 0 });
  for (let i = 0; i <= cornerSegs; i++) {
    const a = Math.PI - (Math.PI * 0.5 * i) / cornerSegs;
    pts.push({ x: -halfW + r + Math.cos(a) * r, z: frontZ - r + Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a) });
  }
  for (let i = 0; i <= cornerSegs; i++) {
    const a = Math.PI * 0.5 - (Math.PI * 0.5 * i) / cornerSegs;
    pts.push({ x: halfW - r + Math.cos(a) * r, z: frontZ - r + Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a) });
  }
  if (hasSides) pts.push({ x: halfW, z: rearZ, nx: 1, nz: 0 });
  return pts;
}

/** Exact C1 analytical arc-length sampler used for uniformly spaced fluted reeding. */
export function sampleUniformArcU(
  halfW: number,
  frontZ: number,
  rearZ: number,
  cornerR: number,
  count: number,
): PathPoint[] {
  const r = Math.min(cornerR, halfW * 0.45, Math.max(0.04, frontZ - rearZ - 0.005));
  const sideLen = Math.max(0, frontZ - r - rearZ);
  const arcLen = Math.PI * 0.5 * r;
  const frontLen = Math.max(0, (halfW - r) * 2);
  const totalLen = sideLen * 2 + arcLen * 2 + frontLen;

  const evalAt = (s: number): PathPoint => {
    const d = Math.max(0, Math.min(totalLen, s));
    if (d <= sideLen) return { x: -halfW, z: rearZ + d, nx: -1, nz: 0 };
    const d1 = d - sideLen;
    if (d1 <= arcLen) {
      const a = Math.PI - (d1 / arcLen) * (Math.PI * 0.5);
      return { x: -halfW + r + Math.cos(a) * r, z: frontZ - r + Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a) };
    }
    const d2 = d1 - arcLen;
    if (d2 <= frontLen) return { x: -halfW + r + d2, z: frontZ, nx: 0, nz: 1 };
    const d3 = d2 - frontLen;
    if (d3 <= arcLen) {
      const a = Math.PI * 0.5 - (d3 / arcLen) * (Math.PI * 0.5);
      return { x: halfW - r + Math.cos(a) * r, z: frontZ - r + Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a) };
    }
    return { x: halfW, z: frontZ - r - (d3 - arcLen), nx: 1, nz: 0 };
  };

  const out: PathPoint[] = [];
  for (let i = 0; i <= count; i++) out.push(evalAt((totalLen * i) / count));
  return out;
}

/** Build a watertight extruded strip between outer & inner PathPoint strips with smooth side normals. */
export function buildStripBand(
  parent: T.Object3D,
  outer: readonly PathPoint[],
  inner: readonly PathPoint[],
  y0: number,
  y1: number,
  mat: T.Material,
  sharpOuter = false,
): T.Mesh {
  const pos: number[] = [];
  const norm: number[] = [];
  const idx: number[] = [];

  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    n: [number, number, number],
  ) => {
    const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
    const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
    const dot = (aby * acz - abz * acy) * n[0] + (abz * acx - abx * acz) * n[1] + (abx * acy - aby * acx) * n[2];
    const base = pos.length / 3;
    if (dot >= 0) pos.push(...a, ...b, ...c);
    else pos.push(...a, ...c, ...b);
    norm.push(...n, ...n, ...n);
    idx.push(base, base + 1, base + 2);
  };

  const nPts = outer.length;
  for (let i = 0; i + 1 < nPts; i++) {
    const o0 = outer[i], o1 = outer[i + 1], in0 = inner[i], in1 = inner[i + 1];
    if (!o0 || !o1 || !in0 || !in1) continue;
    pushTri([o0.x, y1, o0.z], [in0.x, y1, in0.z], [in1.x, y1, in1.z], [0, 1, 0]);
    pushTri([o0.x, y1, o0.z], [in1.x, y1, in1.z], [o1.x, y1, o1.z], [0, 1, 0]);
    pushTri([o0.x, y0, o0.z], [in1.x, y0, in1.z], [in0.x, y0, in0.z], [0, -1, 0]);
    pushTri([o0.x, y0, o0.z], [o1.x, y0, o1.z], [in1.x, y0, in1.z], [0, -1, 0]);
  }

  const addWall = (pts: readonly PathPoint[], outwardSign: 1 | -1, flatQuads: boolean) => {
    if (flatQuads) {
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1];
        if (!a || !b) continue;
        const dx = b.x - a.x, dz = b.z - a.z;
        const len = Math.hypot(dx, dz) || 1;
        const n: [number, number, number] = [(-dz / len) * outwardSign, 0, (dx / len) * outwardSign];
        pushTri([a.x, y0, a.z], [b.x, y1, b.z], [a.x, y1, a.z], n);
        pushTri([a.x, y0, a.z], [b.x, y0, b.z], [b.x, y1, b.z], n);
      }
      return;
    }
    const base = pos.length / 3;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (!p) continue;
      pos.push(p.x, y0, p.z, p.x, y1, p.z);
      norm.push(p.nx * outwardSign, 0, p.nz * outwardSign, p.nx * outwardSign, 0, p.nz * outwardSign);
    }
    for (let i = 0; i + 1 < pts.length; i++) {
      const v0 = base + i * 2, v1 = v0 + 1, v2 = v0 + 2, v3 = v0 + 3;
      if (outwardSign === 1) idx.push(v0, v3, v1, v0, v2, v3);
      else idx.push(v0, v1, v3, v0, v3, v2);
    }
  };
  addWall(outer, 1, sharpOuter);
  addWall(inner, -1, false);

  const oL = outer[0], iL = inner[0];
  if (oL && iL) {
    pushTri([oL.x, y0, oL.z], [iL.x, y0, iL.z], [iL.x, y1, iL.z], [0, 0, -1]);
    pushTri([oL.x, y0, oL.z], [iL.x, y1, iL.z], [oL.x, y1, oL.z], [0, 0, -1]);
  }
  const oR = outer[nPts - 1], iR = inner[nPts - 1];
  if (oR && iR) {
    pushTri([iR.x, y0, iR.z], [oR.x, y0, oR.z], [oR.x, y1, oR.z], [0, 0, -1]);
    pushTri([iR.x, y0, iR.z], [oR.x, y1, oR.z], [iR.x, y1, iR.z], [0, 0, -1]);
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
  geo.setIndex(idx);
  return mesh(parent, geo, mat, [0, 0, 0]);
}

export function addSmoothUBand(
  parent: T.Object3D,
  opts: {
    halfW: number;
    frontZ: number;
    rearZ: number;
    cornerR: number;
    wallT: number;
    yBottom: number;
    height: number;
    mat: T.Material;
    cornerSegs: number;
  },
): T.Mesh {
  const outer = sampleCornerSmoothU(opts.halfW, opts.frontZ, opts.rearZ, opts.cornerR, opts.cornerSegs);
  const inner = outer.map(p => ({
    x: p.x - p.nx * opts.wallT,
    z: p.z - p.nz * opts.wallT,
    nx: p.nx,
    nz: p.nz,
  }));
  return buildStripBand(parent, outer, inner, opts.yBottom, opts.yBottom + opts.height, opts.mat);
}

/** Crisp architectural fluted reeding tier along a C1 rounded-U contour. */
export function addFlutedTier(
  parent: T.Object3D,
  opts: {
    halfW: number;
    frontZ: number;
    rearZ: number;
    cornerR: number;
    yBottom: number;
    height: number;
    reeds: number;
    amplitude: number;
    mat: T.Material;
  },
): T.Mesh {
  const total = opts.reeds * 2;
  const base = sampleUniformArcU(opts.halfW, opts.frontZ, opts.rearZ, opts.cornerR, total);
  const outer: PathPoint[] = [];
  const inner: PathPoint[] = [];
  for (let i = 0; i <= total; i++) {
    const p = base[i];
    if (!p) continue;
    const isCrest = i % 2 === 1;
    const lift = isCrest ? opts.amplitude : 0;
    outer.push({ x: p.x + p.nx * lift, z: p.z + p.nz * lift, nx: p.nx, nz: p.nz });
    inner.push({ x: p.x - p.nx * 0.028, z: p.z - p.nz * 0.028, nx: p.nx, nz: p.nz });
  }
  return buildStripBand(parent, outer, inner, opts.yBottom, opts.yBottom + opts.height, opts.mat, true);
}

/** Single-mesh watertight C-shaped plinth extrusion (zero tonal seams across front, sides, knee-well, and rear). */
export function addUnifiedCPlinth(
  parent: T.Object3D,
  opts: {
    halfW: number;
    frontZ: number;
    rearZ: number;
    cornerR: number;
    kneeHalfW: number;
    kneeBackZ: number;
    height: number;
    mat: T.Material;
    cornerSegs: number;
  },
): T.Mesh {
  const { halfW, frontZ, rearZ, cornerR, kneeHalfW, kneeBackZ, height, mat, cornerSegs } = opts;
  const r = Math.min(cornerR, halfW * 0.45, Math.max(0.04, frontZ - rearZ - 0.005));
  // Shape coords (sx = x, sy = -z), extruded along +Z then rotateX(-PI/2) -> (x, y, z)
  const shape = new T.Shape();
  shape.moveTo(-halfW, -rearZ);
  shape.lineTo(-halfW, -(frontZ - r));
  for (let i = 1; i <= cornerSegs; i++) {
    const a = Math.PI + (Math.PI * 0.5 * i) / cornerSegs;
    shape.lineTo(-halfW + r + Math.cos(a) * r, -(frontZ - r) + Math.sin(a) * r);
  }
  shape.lineTo(halfW - r, -frontZ);
  for (let i = 1; i <= cornerSegs; i++) {
    const a = Math.PI * 1.5 + (Math.PI * 0.5 * i) / cornerSegs;
    shape.lineTo(halfW - r + Math.cos(a) * r, -(frontZ - r) + Math.sin(a) * r);
  }
  shape.lineTo(halfW, -rearZ);
  shape.lineTo(kneeHalfW, -rearZ);
  shape.lineTo(kneeHalfW, -kneeBackZ);
  shape.lineTo(-kneeHalfW, -kneeBackZ);
  shape.lineTo(-kneeHalfW, -rearZ);
  shape.closePath();

  const geo = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: cornerSegs });
  geo.rotateX(-Math.PI / 2);
  return mesh(parent, geo, mat, [0, 0, 0]);
}

/** Lightweight beveled rectangular cushion pad for channel-tufted headboards and banquettes. */
export function addChannelTuftPad(
  parent: T.Object3D,
  pos: [number, number, number],
  size: [number, number, number],
  mat: T.Material,
  hd: boolean,
  bevel = 0.02,
): T.Mesh {
  const [w, h, d] = size;
  const b = hd ? Math.min(bevel, w * 0.35, h * 0.35, d * 0.42) : 0;
  const hw = w * 0.5 - b;
  const hh = h * 0.5 - b;
  const shape = new T.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();
  const depth = Math.max(0.008, d - b * 2);
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: hd ? 2 : 1,
  });
  geo.translate(0, 0, -depth * 0.5);
  return mesh(parent, geo, mat, pos);
}

/** Tailored rectangular bed pillow with softly rounded corners, plump gravity-settled loft, and pinched sewn edges. */
export function addSculptedPillow(
  parent: T.Object3D,
  pos: [number, number, number],
  rotX: number,
  w: number,
  h: number,
  d: number,
  mat: T.Material,
  hd: boolean,
): T.Mesh {
  const nx = hd ? 10 : 4;
  const ny = hd ? 6 : 3;
  const posArr: number[] = [];
  const idx: number[] = [];
  const frontIdx = new Int32Array((nx + 1) * (ny + 1));
  const backIdx = new Int32Array((nx + 1) * (ny + 1));

  const pushVert = (x: number, y: number, z: number): number => {
    const id = posArr.length / 3;
    posArr.push(x, y, z);
    return id;
  };

  for (let iy = 0; iy <= ny; iy++) {
    const v = (iy / ny) * 2 - 1; // -1 (bottom) .. +1 (top)
    const cv = Math.max(0, Math.cos(v * Math.PI * 0.5));
    for (let ix = 0; ix <= nx; ix++) {
      const u = (ix / nx) * 2 - 1; // -1 (left) .. +1 (right)
      const cu = Math.max(0, Math.cos(u * Math.PI * 0.5));
      const isEdge = ix === 0 || ix === nx || iy === 0 || iy === ny;
      // Authentic rectangular bed-pillow silhouette with subtle soft corner rounding (no octagonal chops)
      const u2 = u * u;
      const v2 = v * v;
      const px = u * (1 - 0.045 * v2 * v2) * (w * 0.5);
      const py = v * (1 - 0.045 * u2 * u2) * (h * 0.5);
      const cell = iy * (nx + 1) + ix;
      if (isEdge) {
        const id = pushVert(px, py, 0);
        frontIdx[cell] = id;
        backIdx[cell] = id;
      } else {
        // Plump down-pillow crown with subtly fuller settled lower belly for grounded side profiles
        const settle = 1 + 0.14 * (1 - v) * 0.5;
        const loft = Math.pow(cu, 0.68) * Math.pow(cv, 0.68) * settle;
        const pz = (d * 0.5) * loft;
        frontIdx[cell] = pushVert(px, py, pz);
        backIdx[cell] = pushVert(px, py, -pz);
      }
    }
  }

  for (let iy = 0; iy < ny; iy++) {
    for (let ix = 0; ix < nx; ix++) {
      const c00 = iy * (nx + 1) + ix;
      const c10 = c00 + 1;
      const c01 = c00 + (nx + 1);
      const c11 = c01 + 1;
      const f00 = frontIdx[c00] ?? 0;
      const f10 = frontIdx[c10] ?? 0;
      const f01 = frontIdx[c01] ?? 0;
      const f11 = frontIdx[c11] ?? 0;
      const b00 = backIdx[c00] ?? 0;
      const b10 = backIdx[c10] ?? 0;
      const b01 = backIdx[c01] ?? 0;
      const b11 = backIdx[c11] ?? 0;
      // Front face (+Z) and back face (-Z)
      idx.push(f00, f10, f11, f00, f11, f01, b00, b11, b10, b00, b01, b11);
    }
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(posArr, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = mesh(parent, geo, mat, pos);
  m.rotation.x = rotX;
  return m;
}

/** Smoothly shaded contoured drape hugging a rounded duvet cleanly with zero flare gaps or shoulder banding. */
export function addContouredThrow(
  parent: T.Object3D,
  opts: { halfW: number; yTop: number; yDrop: number; thickness: number; z0: number; z1: number; mat: T.Material; hd: boolean },
): T.Mesh {
  const { halfW, yTop, yDrop, thickness, z0, z1, mat, hd } = opts;
  const r = 0.076;
  const segs = hd ? 10 : 5;
  const outer: [number, number][] = [[halfW, yDrop]];
  for (let i = 0; i <= segs; i++) {
    const a = (Math.PI * 0.5 * i) / segs;
    outer.push([halfW - r + Math.cos(a) * r, yTop - r + Math.sin(a) * r]);
  }
  for (let i = 0; i <= segs; i++) {
    const a = Math.PI * 0.5 + (Math.PI * 0.5 * i) / segs;
    outer.push([-halfW + r + Math.cos(a) * r, yTop - r + Math.sin(a) * r]);
  }
  outer.push([-halfW, yDrop]);

  const iw = halfW - thickness;
  const ir = Math.max(0.02, r - thickness * 0.7);
  const it = yTop - thickness;
  const inner: [number, number][] = [[iw, yDrop]];
  for (let i = 0; i <= segs; i++) {
    const a = (Math.PI * 0.5 * i) / segs;
    inner.push([iw - ir + Math.cos(a) * ir, it - ir + Math.sin(a) * ir]);
  }
  for (let i = 0; i <= segs; i++) {
    const a = Math.PI * 0.5 + (Math.PI * 0.5 * i) / segs;
    inner.push([-iw + ir + Math.cos(a) * ir, it - ir + Math.sin(a) * ir]);
  }
  inner.push([-iw, yDrop]);

  const k = outer.length;
  const loop: [number, number][] = [...outer, ...inner.slice().reverse()];
  const mCount = loop.length;
  const zStations: [number, number][] = [
    [z0, 0.005],
    [z0 + 0.016, 0],
    [z1 - 0.016, 0],
    [z1, 0.005],
  ];

  const pos: number[] = [];
  const idx: number[] = [];
  const pushRing = (z: number, inset: number): number => {
    const base = pos.length / 3;
    for (let j = 0; j < mCount; j++) {
      const pt = loop[j];
      if (!pt) continue;
      const [px, py] = pt;
      const isOuter = j < k;
      const dx = px === 0 ? 0 : Math.sign(px);
      const shrink = isOuter ? -inset : inset * 0.35;
      const sx = Math.abs(px) > halfW - r ? px + dx * shrink : px;
      const sy = py > yTop - r ? py + shrink : py;
      pos.push(sx, sy, z);
    }
    return base;
  };

  const rings = zStations.map(([z, inset]) => pushRing(z, inset));
  for (let s = 0; s < rings.length - 1; s++) {
    const r0 = rings[s];
    const r1 = rings[s + 1];
    if (r0 === undefined || r1 === undefined) continue;
    for (let j = 0; j < mCount; j++) {
      const jn = (j + 1) % mCount;
      idx.push(r0 + j, r0 + jn, r1 + jn, r0 + j, r1 + jn, r1 + j);
    }
  }
  const addCap = (z: number, inset: number, flip: boolean) => {
    const base = pushRing(z, inset);
    for (let i = 0; i < k - 1; i++) {
      const o0 = base + i;
      const o1 = base + i + 1;
      const i0 = base + (mCount - 1 - i);
      const i1 = base + (mCount - 2 - i);
      if (flip) idx.push(o0, i1, o1, o0, i0, i1);
      else idx.push(o0, o1, i1, o0, i1, i0);
    }
  };
  const firstSt = zStations[0];
  const lastSt = zStations[zStations.length - 1];
  if (firstSt) addCap(firstSt[0], firstSt[1], true);
  if (lastSt) addCap(lastSt[0], lastSt[1], false);

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return mesh(parent, geo, mat, [0, 0, 0]);
}
