import * as T from 'three';
import { pointToTriDistSq } from './surface-error';

export interface HeapItem {
  u: number;
  v: number;
  verU: number;
  verV: number;
  cost: number;
  px: number;
  py: number;
  pz: number;
}

export class MinHeap {
  private readonly items: HeapItem[] = [];

  get size(): number {
    return this.items.length;
  }

  push(item: HeapItem): void {
    const arr = this.items;
    arr.push(item);
    let i = arr.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      const p = arr[parent];
      if (!p || p.cost <= item.cost) break;
      arr[i] = p;
      i = parent;
    }
    arr[i] = item;
  }

  pop(): HeapItem | undefined {
    const arr = this.items;
    const top = arr[0];
    if (!top) return undefined;
    const last = arr.pop();
    if (last && arr.length) {
      let i = 0;
      const n = arr.length;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let smallest = i;
        let bestCost = last.cost;
        const left = l < n ? arr[l] : undefined;
        if (left && left.cost < bestCost) {
          smallest = l;
          bestCost = left.cost;
        }
        const right = r < n ? arr[r] : undefined;
        if (right && right.cost < bestCost) {
          smallest = r;
        }
        if (smallest === i) break;
        const chosen = arr[smallest];
        if (!chosen) break;
        arr[i] = chosen;
        i = smallest;
      }
      arr[i] = last;
    }
    return top;
  }

  /** Remove stale records in O(N) when high-valence vertices accumulate superseded heap entries. */
  compact(isValid: (item: HeapItem) => boolean): void {
    const kept: HeapItem[] = [];
    for (const item of this.items) {
      if (isValid(item)) kept.push(item);
    }
    this.items.length = 0;
    for (const item of kept) this.push(item);
  }
}

export function addPlaneQuadric(q: Float64Array, vi: number, a: number, b: number, c: number, d: number, w: number): void {
  const o = vi * 10;
  q[o] = (q[o] ?? 0) + w * a * a;
  q[o + 1] = (q[o + 1] ?? 0) + w * a * b;
  q[o + 2] = (q[o + 2] ?? 0) + w * a * c;
  q[o + 3] = (q[o + 3] ?? 0) + w * a * d;
  q[o + 4] = (q[o + 4] ?? 0) + w * b * b;
  q[o + 5] = (q[o + 5] ?? 0) + w * b * c;
  q[o + 6] = (q[o + 6] ?? 0) + w * b * d;
  q[o + 7] = (q[o + 7] ?? 0) + w * c * c;
  q[o + 8] = (q[o + 8] ?? 0) + w * c * d;
  q[o + 9] = (q[o + 9] ?? 0) + w * d * d;
}

export function addPointPenaltyQuadric(q: Float64Array, vi: number, x: number, y: number, z: number, w: number): void {
  const o = vi * 10;
  q[o] = (q[o] ?? 0) + w;
  q[o + 3] = (q[o + 3] ?? 0) - w * x;
  q[o + 4] = (q[o + 4] ?? 0) + w;
  q[o + 6] = (q[o + 6] ?? 0) - w * y;
  q[o + 7] = (q[o + 7] ?? 0) + w;
  q[o + 8] = (q[o + 8] ?? 0) - w * z;
  q[o + 9] = (q[o + 9] ?? 0) + w * (x * x + y * y + z * z);
}

export function evalSumQuadric(q: Float64Array, u: number, v: number, x: number, y: number, z: number): number {
  const ou = u * 10;
  const ov = v * 10;
  const q00 = (q[ou] ?? 0) + (q[ov] ?? 0);
  const q01 = (q[ou + 1] ?? 0) + (q[ov + 1] ?? 0);
  const q02 = (q[ou + 2] ?? 0) + (q[ov + 2] ?? 0);
  const q03 = (q[ou + 3] ?? 0) + (q[ov + 3] ?? 0);
  const q11 = (q[ou + 4] ?? 0) + (q[ov + 4] ?? 0);
  const q12 = (q[ou + 5] ?? 0) + (q[ov + 5] ?? 0);
  const q13 = (q[ou + 6] ?? 0) + (q[ov + 6] ?? 0);
  const q22 = (q[ou + 7] ?? 0) + (q[ov + 7] ?? 0);
  const q23 = (q[ou + 8] ?? 0) + (q[ov + 8] ?? 0);
  const q33 = (q[ou + 9] ?? 0) + (q[ov + 9] ?? 0);
  const err =
    q00 * x * x + 2 * q01 * x * y + 2 * q02 * x * z + 2 * q03 * x
    + q11 * y * y + 2 * q12 * y * z + 2 * q13 * y
    + q22 * z * z + 2 * q23 * z
    + q33;
  return err > 0 ? err : 0;
}

export function solveOptimalPoint(
  q: Float64Array,
  u: number,
  v: number,
  pos: Float64Array,
  boundary: Uint8Array,
  out: Float64Array,
): number {
  const ux = pos[u * 3] ?? 0;
  const uy = pos[u * 3 + 1] ?? 0;
  const uz = pos[u * 3 + 2] ?? 0;
  const vx = pos[v * 3] ?? 0;
  const vy = pos[v * 3 + 1] ?? 0;
  const vz = pos[v * 3 + 2] ?? 0;
  const bu = boundary[u] === 1;
  const bv = boundary[v] === 1;

  if (bu && !bv) {
    out[0] = ux;
    out[1] = uy;
    out[2] = uz;
    return evalSumQuadric(q, u, v, ux, uy, uz);
  }
  if (bv && !bu) {
    out[0] = vx;
    out[1] = vy;
    out[2] = vz;
    return evalSumQuadric(q, u, v, vx, vy, vz);
  }

  const ou = u * 10;
  const ov = v * 10;
  const a00 = (q[ou] ?? 0) + (q[ov] ?? 0);
  const a01 = (q[ou + 1] ?? 0) + (q[ov + 1] ?? 0);
  const a02 = (q[ou + 2] ?? 0) + (q[ov + 2] ?? 0);
  const b0 = -((q[ou + 3] ?? 0) + (q[ov + 3] ?? 0));
  const a11 = (q[ou + 4] ?? 0) + (q[ov + 4] ?? 0);
  const a12 = (q[ou + 5] ?? 0) + (q[ov + 5] ?? 0);
  const b1 = -((q[ou + 6] ?? 0) + (q[ov + 6] ?? 0));
  const a22 = (q[ou + 7] ?? 0) + (q[ov + 7] ?? 0);
  const b2 = -((q[ou + 8] ?? 0) + (q[ov + 8] ?? 0));

  const det =
    a00 * (a11 * a22 - a12 * a12)
    - a01 * (a01 * a22 - a12 * a02)
    + a02 * (a01 * a12 - a11 * a02);

  const edgeLenSq = (vx - ux) ** 2 + (vy - uy) ** 2 + (vz - uz) ** 2;
  const maxJumpSq = Math.max(edgeLenSq * 2.25, 1e-8);
  const mx = 0.5 * (ux + vx);
  const my = 0.5 * (uy + vy);
  const mz = 0.5 * (uz + vz);

  if (Math.abs(det) > 1e-10) {
    const px = (b0 * (a11 * a22 - a12 * a12) - a01 * (b1 * a22 - a12 * b2) + a02 * (b1 * a12 - a11 * b2)) / det;
    const py = (a00 * (b1 * a22 - a12 * b2) - b0 * (a01 * a22 - a12 * a02) + a02 * (a01 * b2 - b1 * a02)) / det;
    const pz = (a00 * (a11 * b2 - b1 * a12) - a01 * (a01 * b2 - b1 * a02) + b0 * (a01 * a12 - a11 * a02)) / det;
    const dSq = (px - mx) ** 2 + (py - my) ** 2 + (pz - mz) ** 2;
    if (Number.isFinite(px) && Number.isFinite(py) && Number.isFinite(pz) && dSq <= maxJumpSq) {
      out[0] = px;
      out[1] = py;
      out[2] = pz;
      return evalSumQuadric(q, u, v, px, py, pz);
    }
  }

  const cu = evalSumQuadric(q, u, v, ux, uy, uz);
  const cv = evalSumQuadric(q, u, v, vx, vy, vz);
  const cm = evalSumQuadric(q, u, v, mx, my, mz);
  if (cu <= cv && cu <= cm) {
    out[0] = ux;
    out[1] = uy;
    out[2] = uz;
    return cu;
  }
  if (cv <= cm) {
    out[0] = vx;
    out[1] = vy;
    out[2] = vz;
    return cv;
  }
  out[0] = mx;
  out[1] = my;
  out[2] = mz;
  return cm;
}

export function edgeKey(a: number, b: number, stride: number): number {
  return a < b ? a * stride + b : b * stride + a;
}

export function buildEmptyIndexedGeometry(source: T.BufferGeometry): {
  geometry: T.BufferGeometry;
  inputTriangles: number;
  outputTriangles: number;
  inputVertices: number;
  outputVertices: number;
  errorMeters: number;
  ratio: number;
} {
  const srcPos = source.getAttribute('position') as T.BufferAttribute | undefined;
  const srcIdx = source.getIndex();
  const inVerts = srcPos?.count ?? 0;
  const inTris = Math.floor((srcIdx ? srcIdx.count : inVerts) / 3);
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(new Float32Array(0), 3));
  out.setAttribute('normal', new T.BufferAttribute(new Float32Array(0), 3));
  if (source.hasAttribute('color')) out.setAttribute('color', new T.BufferAttribute(new Float32Array(0), 3));
  if (source.hasAttribute('uv')) out.setAttribute('uv', new T.BufferAttribute(new Float32Array(0), 2));
  out.setIndex(new T.BufferAttribute(new Uint16Array(0), 1));
  out.boundingBox = new T.Box3(new T.Vector3(), new T.Vector3());
  out.boundingSphere = new T.Sphere(new T.Vector3(), 0);
  return {
    geometry: out,
    inputTriangles: inTris,
    outputTriangles: 0,
    inputVertices: inVerts,
    outputVertices: 0,
    errorMeters: 0,
    ratio: 0,
  };
}

export function buildPassthroughGeometry(source: T.BufferGeometry): {
  geometry: T.BufferGeometry;
  inputTriangles: number;
  outputTriangles: number;
  inputVertices: number;
  outputVertices: number;
  errorMeters: number;
  ratio: number;
} {
  const pos = source.getAttribute('position') as T.BufferAttribute | undefined;
  if (!pos || pos.count < 3) return buildEmptyIndexedGeometry(source);
  const idx = source.getIndex();
  const verts = pos.count;
  const tris = Math.floor((idx ? idx.count : verts) / 3);
  if (tris <= 0) return buildEmptyIndexedGeometry(source);
  const cloned = source.clone();
  if (!cloned.hasAttribute('normal')) cloned.computeVertexNormals();
  if (!cloned.getIndex()) {
    const triIdxCount = tris * 3;
    const flatIdx = verts > 65535 ? new Uint32Array(triIdxCount) : new Uint16Array(triIdxCount);
    for (let i = 0; i < triIdxCount; i++) flatIdx[i] = i;
    cloned.setIndex(new T.BufferAttribute(flatIdx, 1));
  }
  cloned.computeBoundingBox();
  cloned.computeBoundingSphere();
  return {
    geometry: cloned,
    inputTriangles: tris,
    outputTriangles: tris,
    inputVertices: verts,
    outputVertices: verts,
    errorMeters: 0,
    ratio: 1,
  };
}

/** Verify edge `(u, v)` collapse does not merge incompatible material groups or drag a group seam into an interior. */
export function canCollapseMaterialGroups(
  u: number,
  v: number,
  px: number,
  py: number,
  pz: number,
  pos: Float64Array,
  vertTris: readonly (readonly number[])[],
  triAlive: Uint8Array,
  triMatIdx: Int32Array,
): boolean {
  const matsU = new Set<number>();
  const matsV = new Set<number>();
  for (const t of vertTris[u] ?? []) {
    if (triAlive[t]) matsU.add(triMatIdx[t] ?? 0);
  }
  for (const t of vertTris[v] ?? []) {
    if (triAlive[t]) matsV.add(triMatIdx[t] ?? 0);
  }
  let uInV = true;
  for (const m of matsU) {
    if (!matsV.has(m)) {
      uInV = false;
      break;
    }
  }
  let vInU = true;
  for (const m of matsV) {
    if (!matsU.has(m)) {
      vInU = false;
      break;
    }
  }
  if (uInV && vInU) return true;
  if (!uInV && !vInU) return false;
  const anchor = vInU ? u : v;
  const dist = Math.hypot(
    px - (pos[anchor * 3] ?? 0),
    py - (pos[anchor * 3 + 1] ?? 0),
    pz - (pos[anchor * 3 + 2] ?? 0),
  );
  return dist < 1e-3;
}

/** Update interpolated vertex & non-seam triangle corner color/UV attributes after collapsing `v` into `u` at `(px, py, pz)`. */
export function updateCollapsedAttributes(
  u: number,
  v: number,
  ux: number,
  uy: number,
  uz: number,
  vx: number,
  vy: number,
  vz: number,
  px: number,
  py: number,
  pz: number,
  combinedTris: readonly number[],
  tv: Int32Array,
  vCol: Float32Array | null,
  vUv: Float32Array | null,
  triCornerCol: Float32Array | null,
  triCornerUv: Float32Array | null,
  weldColSeam: Uint8Array,
  weldUvSeam: Uint8Array,
): void {
  const ex = vx - ux;
  const ey = vy - uy;
  const ez = vz - uz;
  const lenSq = ex * ex + ey * ey + ez * ez;
  const alpha = lenSq > 1e-16
    ? Math.max(0, Math.min(1, ((px - ux) * ex + (py - uy) * ey + (pz - uz) * ez) / lenSq))
    : 0.5;
  const inv = 1 - alpha;

  if (vCol) {
    const r = inv * (vCol[u * 3] ?? 0) + alpha * (vCol[v * 3] ?? 0);
    const g = inv * (vCol[u * 3 + 1] ?? 0) + alpha * (vCol[v * 3 + 1] ?? 0);
    const b = inv * (vCol[u * 3 + 2] ?? 0) + alpha * (vCol[v * 3 + 2] ?? 0);
    vCol[u * 3] = r;
    vCol[u * 3 + 1] = g;
    vCol[u * 3 + 2] = b;
    const isSeam = weldColSeam[u] === 1 || weldColSeam[v] === 1;
    if (isSeam) weldColSeam[u] = 1;
    if (triCornerCol && !isSeam) {
      for (const t of combinedTris) {
        for (let k = 0; k < 3; k++) {
          if (tv[t * 3 + k] === u) {
            triCornerCol[t * 9 + k * 3] = r;
            triCornerCol[t * 9 + k * 3 + 1] = g;
            triCornerCol[t * 9 + k * 3 + 2] = b;
          }
        }
      }
    }
  }

  if (vUv) {
    const uu = inv * (vUv[u * 2] ?? 0) + alpha * (vUv[v * 2] ?? 0);
    const vv = inv * (vUv[u * 2 + 1] ?? 0) + alpha * (vUv[v * 2 + 1] ?? 0);
    vUv[u * 2] = uu;
    vUv[u * 2 + 1] = vv;
    const isSeam = weldUvSeam[u] === 1 || weldUvSeam[v] === 1;
    if (isSeam) weldUvSeam[u] = 1;
    if (triCornerUv && !isSeam) {
      for (const t of combinedTris) {
        for (let k = 0; k < 3; k++) {
          if (tv[t * 3 + k] === u) {
            triCornerUv[t * 6 + k * 2] = uu;
            triCornerUv[t * 6 + k * 2 + 1] = vv;
          }
        }
      }
    }
  }
}

/** Verify original endpoints `u` and `v` stay within `maxErrorMeters` of the post-collapse surviving incident triangles. */
export function reverseEndpointsWithinCap(
  u: number,
  v: number,
  px: number,
  py: number,
  pz: number,
  maxErrorMeters: number,
  pos: Float64Array,
  origPos: Float64Array,
  vertTris: readonly (readonly number[])[],
  triAlive: Uint8Array,
  tv: Int32Array,
): boolean {
  const capSq = maxErrorMeters * maxErrorMeters + 1e-12;
  for (const origVid of [u, v]) {
    const ox = origPos[origVid * 3] ?? 0;
    const oy = origPos[origVid * 3 + 1] ?? 0;
    const oz = origPos[origVid * 3 + 2] ?? 0;
    let minSq = Infinity;
    for (const vid of [u, v]) {
      for (const t of vertTris[vid] ?? []) {
        if (!triAlive[t]) continue;
        const a = tv[t * 3] ?? 0;
        const b = tv[t * 3 + 1] ?? 0;
        const c = tv[t * 3 + 2] ?? 0;
        if ((a === u || b === u || c === u) && (a === v || b === v || c === v)) continue;
        const dSq = pointToTriDistSq(
          ox, oy, oz,
          a === u || a === v ? px : (pos[a * 3] ?? 0), a === u || a === v ? py : (pos[a * 3 + 1] ?? 0), a === u || a === v ? pz : (pos[a * 3 + 2] ?? 0),
          b === u || b === v ? px : (pos[b * 3] ?? 0), b === u || b === v ? py : (pos[b * 3 + 1] ?? 0), b === u || b === v ? pz : (pos[b * 3 + 2] ?? 0),
          c === u || c === v ? px : (pos[c * 3] ?? 0), c === u || c === v ? py : (pos[c * 3 + 1] ?? 0), c === u || c === v ? pz : (pos[c * 3 + 2] ?? 0),
        );
        if (dSq < minSq) minSq = dSq;
      }
    }
    if (minSq > capSq) return false;
  }
  return true;
}
