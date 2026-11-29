import * as T from 'three';
import {
  addPlaneQuadric,
  addPointPenaltyQuadric,
  edgeKey,
  MinHeap,
  solveOptimalPoint,
} from './qem-math';
import { emitSimplifiedGeometry, pruneTinyComponents, weldSourceGeometry } from './qem-weld';

export interface SimplifyOptions {
  /** Target fraction of input triangles in `(0, 1]`. Ignored when `targetTriangles` is explicitly provided. Default `0.35`. */
  targetRatio?: number;
  /** Explicit target triangle count. Clamped to `>= minTriangles`. */
  targetTriangles?: number;
  /** Minimum triangle floor so low-poly silhouettes never collapse into slivers. Default `12`. */
  minTriangles?: number;
  /** Optional maximum allowed geometric surface error in meters; stops collapsing before exceeding it. */
  maxErrorMeters?: number;
  /** Spatial welding tolerance in meters for building the topological edge graph. Default `1e-5`. */
  weldEpsilon?: number;
  /** Lock open boundary edges with perpendicular boundary-plane quadrics. Default `true`. */
  preserveBoundaries?: boolean;
  /** Weight multiplier for open-boundary preservation planes. Default `100`. */
  boundaryWeight?: number;
  /** Penalize collapses across distinct vertex-color zones so paint/livery seams stay crisp. Default `true`. */
  preserveColorSeams?: boolean;
  /** Drop tiny disconnected detail shells when manifold edge collapses alone cannot meet `targetTriangles`. Default `true`. */
  pruneSmallComponents?: boolean;
  /** Output flat per-triangle normals (with split corners so color seams and sharp faces stay crisp). Default `false`. */
  flatShading?: boolean;
}

export interface SimplifyResult {
  geometry: T.BufferGeometry;
  inputTriangles: number;
  outputTriangles: number;
  inputVertices: number;
  outputVertices: number;
  /** Conservative geometric surface deviation in meters introduced by simplification. */
  errorMeters: number;
  /** Ratio `outputTriangles / inputTriangles` in `[0, 1]`. */
  ratio: number;
}

function buildPassthrough(source: T.BufferGeometry): SimplifyResult {
  const pos = source.getAttribute('position') as T.BufferAttribute | undefined;
  const idx = source.getIndex();
  const verts = pos?.count ?? 0;
  const tris = Math.floor((idx ? idx.count : verts) / 3);
  const cloned = source.clone();
  if (!cloned.hasAttribute('normal') && verts >= 3) cloned.computeVertexNormals();
  if (!cloned.getIndex() && verts >= 3) {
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
    ratio: tris > 0 ? 1 : 0,
  };
}

/**
 * Deterministic Garland-Heckbert QEM edge-collapse simplifier for arbitrary Three.js BufferGeometries.
 * Preserves open boundaries, sharp silhouette corners, and vertex-color zones while rejecting normal flips.
 */
export function simplifyGeometry(source: T.BufferGeometry, options: SimplifyOptions = {}): SimplifyResult {
  const srcPos = source.getAttribute('position') as T.BufferAttribute | undefined;
  if (!srcPos || srcPos.count < 3) return buildPassthrough(source);

  const srcIdx = source.getIndex();
  const inputTriangles = Math.floor((srcIdx ? srcIdx.count : srcPos.count) / 3);
  const minTriangles = Math.max(4, Math.floor(options.minTriangles ?? 12));
  const targetRatio = Math.max(0.01, Math.min(1, options.targetRatio ?? 0.35));
  const rawTarget = options.targetTriangles !== undefined
    ? Math.floor(options.targetTriangles)
    : Math.floor(inputTriangles * targetRatio);
  const targetTriangles = Math.max(minTriangles, rawTarget);
  if (inputTriangles <= targetTriangles) return buildPassthrough(source);

  const weldEps = Math.max(1e-7, options.weldEpsilon ?? 1e-5);
  const data = weldSourceGeometry(source, weldEps);
  const { numVerts, numTris, pos, vCol, vUv, hasColor, weldSeam, tv, diag } = data;
  if (numTris <= targetTriangles) return buildPassthrough(source);

  const triAlive = new Uint8Array(numTris).fill(1);
  const triNormals = new Float64Array(numTris * 4);
  const vertTris: number[][] = Array.from({ length: numVerts }, () => []);
  const quadrics = new Float64Array(numVerts * 10);
  const edgeCounts = new Map<number, number>();
  const edgeTri = new Map<number, number>();
  const stride = numVerts + 1;

  for (let t = 0; t < numTris; t++) {
    const a = tv[t * 3] ?? 0;
    const b = tv[t * 3 + 1] ?? 0;
    const c = tv[t * 3 + 2] ?? 0;
    vertTris[a]?.push(t);
    vertTris[b]?.push(t);
    vertTris[c]?.push(t);

    const ax = pos[a * 3] ?? 0;
    const ay = pos[a * 3 + 1] ?? 0;
    const az = pos[a * 3 + 2] ?? 0;
    const ex = (pos[b * 3] ?? 0) - ax;
    const ey = (pos[b * 3 + 1] ?? 0) - ay;
    const ez = (pos[b * 3 + 2] ?? 0) - az;
    const fx = (pos[c * 3] ?? 0) - ax;
    const fy = (pos[c * 3 + 1] ?? 0) - ay;
    const fz = (pos[c * 3 + 2] ?? 0) - az;
    let nx = ey * fz - ez * fy;
    let ny = ez * fx - ex * fz;
    let nz = ex * fy - ey * fx;
    const len = Math.hypot(nx, ny, nz);
    const area = 0.5 * len;
    nx /= len;
    ny /= len;
    nz /= len;
    const d = -(nx * ax + ny * ay + nz * az);
    triNormals[t * 4] = nx;
    triNormals[t * 4 + 1] = ny;
    triNormals[t * 4 + 2] = nz;
    triNormals[t * 4 + 3] = d;

    const w = Math.max(area, 1e-10);
    addPlaneQuadric(quadrics, a, nx, ny, nz, d, w);
    addPlaneQuadric(quadrics, b, nx, ny, nz, d, w);
    addPlaneQuadric(quadrics, c, nx, ny, nz, d, w);

    const k0 = edgeKey(a, b, stride);
    const k1 = edgeKey(b, c, stride);
    const k2 = edgeKey(c, a, stride);
    edgeCounts.set(k0, (edgeCounts.get(k0) ?? 0) + 1);
    edgeCounts.set(k1, (edgeCounts.get(k1) ?? 0) + 1);
    edgeCounts.set(k2, (edgeCounts.get(k2) ?? 0) + 1);
    edgeTri.set(k0, t);
    edgeTri.set(k1, t);
    edgeTri.set(k2, t);
  }

  const preserveBoundaries = options.preserveBoundaries ?? true;
  const boundaryWeight = options.boundaryWeight ?? 100;
  const preserveColorSeams = options.preserveColorSeams ?? true;
  const boundary = new Uint8Array(numVerts);

  if (preserveBoundaries) {
    for (const [key, count] of edgeCounts) {
      if (count !== 1) continue;
      const u = Math.floor(key / stride);
      const v = key - u * stride;
      boundary[u] = 1;
      boundary[v] = 1;
      const t = edgeTri.get(key) ?? 0;
      const ex = (pos[v * 3] ?? 0) - (pos[u * 3] ?? 0);
      const ey = (pos[v * 3 + 1] ?? 0) - (pos[u * 3 + 1] ?? 0);
      const ez = (pos[v * 3 + 2] ?? 0) - (pos[u * 3 + 2] ?? 0);
      const nx = triNormals[t * 4] ?? 0;
      const ny = triNormals[t * 4 + 1] ?? 1;
      const nz = triNormals[t * 4 + 2] ?? 0;
      let bx = ey * nz - ez * ny;
      let by = ez * nx - ex * nz;
      let bz = ex * ny - ey * nx;
      const bLen = Math.hypot(bx, by, bz);
      if (bLen > 1e-12) {
        bx /= bLen;
        by /= bLen;
        bz /= bLen;
        const bd = -(bx * (pos[u * 3] ?? 0) + by * (pos[u * 3 + 1] ?? 0) + bz * (pos[u * 3 + 2] ?? 0));
        const bw = (ex * ex + ey * ey + ez * ez) * boundaryWeight;
        addPlaneQuadric(quadrics, u, bx, by, bz, bd, bw);
        addPlaneQuadric(quadrics, v, bx, by, bz, bd, bw);
      }
    }
  }

  if (preserveColorSeams && hasColor) {
    const seamPenalty = diag * diag * 0.02;
    for (let i = 0; i < numVerts; i++) {
      if (weldSeam[i] === 1) {
        addPointPenaltyQuadric(quadrics, i, pos[i * 3] ?? 0, pos[i * 3 + 1] ?? 0, pos[i * 3 + 2] ?? 0, seamPenalty);
      }
    }
  }

  const heap = new MinHeap();
  const vertAlive = new Uint8Array(numVerts).fill(1);
  const vertVersion = new Int32Array(numVerts);
  const scratchPt = new Float64Array(3);

  const pushEdge = (u: number, v: number): void => {
    const a = u < v ? u : v;
    const b = u < v ? v : u;
    let cost = solveOptimalPoint(quadrics, a, b, pos, boundary, scratchPt);
    if (preserveColorSeams && vCol) {
      const dc =
        Math.abs((vCol[a * 3] ?? 0) - (vCol[b * 3] ?? 0))
        + Math.abs((vCol[a * 3 + 1] ?? 0) - (vCol[b * 3 + 1] ?? 0))
        + Math.abs((vCol[a * 3 + 2] ?? 0) - (vCol[b * 3 + 2] ?? 0));
      if (dc > 0.12) cost += diag * diag * 0.05 * dc;
    }
    heap.push({
      u: a,
      v: b,
      verU: vertVersion[a] ?? 0,
      verV: vertVersion[b] ?? 0,
      cost,
      px: scratchPt[0] ?? 0,
      py: scratchPt[1] ?? 0,
      pz: scratchPt[2] ?? 0,
    });
  };

  for (const key of edgeCounts.keys()) {
    const u = Math.floor(key / stride);
    pushEdge(u, key - u * stride);
  }

  const maxErrorMeters = options.maxErrorMeters;
  let aliveTris = numTris;
  let maxSurfaceError = 0;
  const neighborMark = new Int32Array(numVerts);
  let markStamp = 0;

  const wouldPinchOrFlip = (u: number, v: number, px: number, py: number, pz: number): boolean => {
    markStamp++;
    let sharedTris = 0;
    let commonNeighbors = 0;
    for (const t of vertTris[u] ?? []) {
      if (!triAlive[t]) continue;
      const a = tv[t * 3] ?? 0;
      const b = tv[t * 3 + 1] ?? 0;
      const c = tv[t * 3 + 2] ?? 0;
      if (a === v || b === v || c === v) sharedTris++;
      if (a !== u && a !== v) neighborMark[a] = markStamp;
      if (b !== u && b !== v) neighborMark[b] = markStamp;
      if (c !== u && c !== v) neighborMark[c] = markStamp;
    }
    if (sharedTris === 0) return true;
    if (preserveBoundaries && boundary[u] === 1 && boundary[v] === 1 && sharedTris >= 2) return true;
    const seenStamp = ++markStamp;
    for (const t of vertTris[v] ?? []) {
      if (!triAlive[t]) continue;
      for (const nb of [tv[t * 3] ?? 0, tv[t * 3 + 1] ?? 0, tv[t * 3 + 2] ?? 0]) {
        if (nb !== u && nb !== v && neighborMark[nb] === seenStamp - 1) {
          neighborMark[nb] = seenStamp;
          commonNeighbors++;
        }
      }
    }
    if (commonNeighbors > sharedTris) return true;
    for (const vid of [u, v]) {
      for (const t of vertTris[vid] ?? []) {
        if (!triAlive[t]) continue;
        const a = tv[t * 3] ?? 0;
        const b = tv[t * 3 + 1] ?? 0;
        const c = tv[t * 3 + 2] ?? 0;
        if ((a === u || b === u || c === u) && (a === v || b === v || c === v)) continue;
        const ax = a === vid ? px : (pos[a * 3] ?? 0);
        const ay = a === vid ? py : (pos[a * 3 + 1] ?? 0);
        const az = a === vid ? pz : (pos[a * 3 + 2] ?? 0);
        const bx = b === vid ? px : (pos[b * 3] ?? 0);
        const by = b === vid ? py : (pos[b * 3 + 1] ?? 0);
        const bz = b === vid ? pz : (pos[b * 3 + 2] ?? 0);
        const cx = c === vid ? px : (pos[c * 3] ?? 0);
        const cy = c === vid ? py : (pos[c * 3 + 1] ?? 0);
        const cz = c === vid ? pz : (pos[c * 3 + 2] ?? 0);
        const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
        const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
        const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        const len = Math.hypot(nx, ny, nz);
        if (len < 1e-12) return true;
        const dot = (nx * (triNormals[t * 4] ?? 0) + ny * (triNormals[t * 4 + 1] ?? 0) + nz * (triNormals[t * 4 + 2] ?? 0)) / len;
        if (dot < 0.2) return true;
      }
    }
    return false;
  };

  while (aliveTris > targetTriangles && heap.size > 0) {
    const item = heap.pop();
    if (!item) break;
    const { u, v, px, py, pz } = item;
    if (!vertAlive[u] || !vertAlive[v]) continue;
    if (item.verU !== vertVersion[u] || item.verV !== vertVersion[v]) continue;

    let localErr = 0;
    for (const vid of [u, v]) {
      for (const t of vertTris[vid] ?? []) {
        if (!triAlive[t]) continue;
        const dist = Math.abs(
          (triNormals[t * 4] ?? 0) * px
          + (triNormals[t * 4 + 1] ?? 0) * py
          + (triNormals[t * 4 + 2] ?? 0) * pz
          + (triNormals[t * 4 + 3] ?? 0),
        );
        if (dist > localErr) localErr = dist;
      }
    }
    if (maxErrorMeters !== undefined && localErr > maxErrorMeters) break;
    if (wouldPinchOrFlip(u, v, px, py, pz)) continue;

    if (localErr > maxSurfaceError) maxSurfaceError = localErr;
    pos[u * 3] = px;
    pos[u * 3 + 1] = py;
    pos[u * 3 + 2] = pz;
    if (vCol) {
      vCol[u * 3] = 0.5 * ((vCol[u * 3] ?? 0) + (vCol[v * 3] ?? 0));
      vCol[u * 3 + 1] = 0.5 * ((vCol[u * 3 + 1] ?? 0) + (vCol[v * 3 + 1] ?? 0));
      vCol[u * 3 + 2] = 0.5 * ((vCol[u * 3 + 2] ?? 0) + (vCol[v * 3 + 2] ?? 0));
    }
    if (vUv) {
      vUv[u * 2] = 0.5 * ((vUv[u * 2] ?? 0) + (vUv[v * 2] ?? 0));
      vUv[u * 2 + 1] = 0.5 * ((vUv[u * 2 + 1] ?? 0) + (vUv[v * 2 + 1] ?? 0));
    }
    if (boundary[v] === 1) boundary[u] = 1;
    const ou = u * 10;
    const ov = v * 10;
    for (let k = 0; k < 10; k++) quadrics[ou + k] = (quadrics[ou + k] ?? 0) + (quadrics[ov + k] ?? 0);

    vertAlive[v] = 0;
    vertVersion[u] = (vertVersion[u] ?? 0) + 1;
    vertVersion[v] = (vertVersion[v] ?? 0) + 1;

    const combined: number[] = [];
    for (const t of vertTris[u] ?? []) {
      if (!triAlive[t]) continue;
      if (tv[t * 3] === v || tv[t * 3 + 1] === v || tv[t * 3 + 2] === v) {
        triAlive[t] = 0;
        aliveTris--;
      } else {
        combined.push(t);
      }
    }
    for (const t of vertTris[v] ?? []) {
      if (!triAlive[t]) continue;
      let a = tv[t * 3] ?? 0;
      let b = tv[t * 3 + 1] ?? 0;
      let c = tv[t * 3 + 2] ?? 0;
      if (a === v) a = u;
      if (b === v) b = u;
      if (c === v) c = u;
      if (a === b || b === c || a === c) {
        triAlive[t] = 0;
        aliveTris--;
        continue;
      }
      tv[t * 3] = a;
      tv[t * 3 + 1] = b;
      tv[t * 3 + 2] = c;
      combined.push(t);
    }
    vertTris[u] = combined;
    vertTris[v] = [];

    markStamp++;
    for (const t of combined) {
      const a = tv[t * 3] ?? 0;
      const b = tv[t * 3 + 1] ?? 0;
      const c = tv[t * 3 + 2] ?? 0;
      const ax = pos[a * 3] ?? 0;
      const ay = pos[a * 3 + 1] ?? 0;
      const az = pos[a * 3 + 2] ?? 0;
      const nx = ((pos[b * 3 + 1] ?? 0) - ay) * ((pos[c * 3 + 2] ?? 0) - az) - ((pos[b * 3 + 2] ?? 0) - az) * ((pos[c * 3 + 1] ?? 0) - ay);
      const ny = ((pos[b * 3 + 2] ?? 0) - az) * ((pos[c * 3] ?? 0) - ax) - ((pos[b * 3] ?? 0) - ax) * ((pos[c * 3 + 2] ?? 0) - az);
      const nz = ((pos[b * 3] ?? 0) - ax) * ((pos[c * 3 + 1] ?? 0) - ay) - ((pos[b * 3 + 1] ?? 0) - ay) * ((pos[c * 3] ?? 0) - ax);
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-12) {
        const unx = nx / len;
        const uny = ny / len;
        const unz = nz / len;
        triNormals[t * 4] = unx;
        triNormals[t * 4 + 1] = uny;
        triNormals[t * 4 + 2] = unz;
        triNormals[t * 4 + 3] = -(unx * ax + uny * ay + unz * az);
      }
      for (const nb of [a, b, c]) {
        if (nb !== u && vertAlive[nb] && neighborMark[nb] !== markStamp) {
          neighborMark[nb] = markStamp;
          pushEdge(u, nb);
        }
      }
    }
  }

  if ((options.pruneSmallComponents ?? true) && aliveTris > targetTriangles && maxErrorMeters === undefined) {
    const pruned = pruneTinyComponents(data, triAlive, aliveTris, targetTriangles, minTriangles);
    if (pruned.prunedErrorMeters > maxSurfaceError) maxSurfaceError = pruned.prunedErrorMeters;
  }

  const useFlatSplit = options.flatShading === true || (hasColor && weldSeam.some(s => s === 1));
  const { geometry, outTris, outVerts } = emitSimplifiedGeometry(data, triAlive, triNormals, useFlatSplit);

  return {
    geometry,
    inputTriangles,
    outputTriangles: outTris,
    inputVertices: srcPos.count,
    outputVertices: outVerts,
    errorMeters: maxSurfaceError,
    ratio: inputTriangles > 0 ? outTris / inputTriangles : 0,
  };
}
