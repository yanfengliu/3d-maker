import * as T from 'three';
import {
  addPlaneQuadric,
  addPointPenaltyQuadric,
  buildEmptyIndexedGeometry,
  buildPassthroughGeometry,
  canCollapseMaterialGroups,
  edgeKey,
  MinHeap,
  reverseEndpointsWithinCap,
  solveOptimalPoint,
  updateCollapsedAttributes,
} from './qem-math';
import { emitSimplifiedGeometry, pruneTinyComponents, weldSourceGeometry } from './qem-weld';
import { estimateSymmetricSurfaceError } from './surface-error';

export interface SimplifyOptions {
  /** Target fraction of input triangles in `(0, 1]`. Ignored when `targetTriangles` is explicitly provided. Default `0.35`. */
  targetRatio?: number;
  /** Explicit target triangle count. Clamped to `>= minTriangles`. */
  targetTriangles?: number;
  /** Minimum triangle floor so low-poly silhouettes never collapse into slivers. Default `12`. */
  minTriangles?: number;
  /** Optional per-step local & chained-pruning error limit in meters; skips collapses/prunes exceeding it. */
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
  /** Dihedral crease angle threshold in degrees for splitting hard vs smooth output normals. Default `45`. */
  creaseAngleDeg?: number;
  /** Output flat per-triangle normals (split per face). Default `false`. */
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

/**
 * Deterministic Garland-Heckbert QEM edge-collapse simplifier for arbitrary Three.js BufferGeometries.
 * Preserves open boundaries, sharp silhouette corners, UV/color seams, and material groups while preventing topology fold-overs.
 */
export function simplifyGeometry(source: T.BufferGeometry, options: SimplifyOptions = {}): SimplifyResult {
  const srcPos = source.getAttribute('position') as T.BufferAttribute | undefined;
  if (!srcPos || srcPos.count < 3) return buildEmptyIndexedGeometry(source);

  const srcIdx = source.getIndex();
  const inputTriangles = Math.floor((srcIdx ? srcIdx.count : srcPos.count) / 3);
  const minTriangles = Math.max(4, Math.floor(options.minTriangles ?? 12));
  const targetRatio = Math.max(0.01, Math.min(1, options.targetRatio ?? 0.35));
  const rawTarget = options.targetTriangles !== undefined
    ? Math.floor(options.targetTriangles)
    : Math.floor(inputTriangles * targetRatio);
  const targetTriangles = Math.max(minTriangles, rawTarget);

  const weldEps = Math.max(1e-7, options.weldEpsilon ?? 1e-5);
  const data = weldSourceGeometry(source, weldEps);
  const { numVerts, numTris, pos, origPos, vCol, vUv, hasColor, weldSeam, weldColSeam, weldUvSeam, tv, triMatIdx, triCornerCol, triCornerUv, diag } = data;
  if (numTris === 0) return buildEmptyIndexedGeometry(source);
  if (numTris <= targetTriangles) return buildPassthroughGeometry(source);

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
  const origTriNormals = triNormals.slice();
  const maxOrigTris = options.maxErrorMeters !== undefined ? 64 : 24;
  const maxBoundaryFloats = options.maxErrorMeters !== undefined ? 128 : 48;
  const vertOrigTris: number[][] = vertTris.map(list => list.slice(0, maxOrigTris));
  const boundary = new Uint8Array(numVerts);
  const vertBoundaryPlanes: number[][] = Array.from({ length: numVerts }, () => []);

  const addBoundaryPlane = (vid: number, bx: number, by: number, bz: number, bd: number): void => {
    const planes = vertBoundaryPlanes[vid];
    if (!planes || planes.length >= maxBoundaryFloats) return;
    for (let i = 0; i < planes.length; i += 4) {
      const dot = Math.abs((planes[i] ?? 0) * bx + (planes[i + 1] ?? 0) * by + (planes[i + 2] ?? 0) * bz);
      if (dot > 1 - 1e-6 && Math.abs(Math.abs(planes[i + 3] ?? 0) - Math.abs(bd)) < 1e-5) return;
    }
    planes.push(bx, by, bz, bd);
  };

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
        addBoundaryPlane(u, bx, by, bz, bd);
        addBoundaryPlane(v, bx, by, bz, bd);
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
  const uOppositeEdges = new Set<number>();

  /** Validate manifold link condition, opposite-edge duplicate-face prevention (tetrahedron guard), and normal flips. */
  const checkCollapse = (u: number, v: number, px: number, py: number, pz: number): number => {
    markStamp++;
    let sharedTris = 0;
    let commonNeighbors = 0;
    uOppositeEdges.clear();

    for (const t of vertTris[u] ?? []) {
      if (!triAlive[t]) continue;
      const a = tv[t * 3] ?? 0;
      const b = tv[t * 3 + 1] ?? 0;
      const c = tv[t * 3 + 2] ?? 0;
      if (a === v || b === v || c === v) {
        sharedTris++;
      } else {
        const o1 = a === u ? b : a;
        const o2 = a === u ? c : b === u ? c : b;
        uOppositeEdges.add(edgeKey(o1, o2, stride));
      }
      if (a !== u && a !== v) neighborMark[a] = markStamp;
      if (b !== u && b !== v) neighborMark[b] = markStamp;
      if (c !== u && c !== v) neighborMark[c] = markStamp;
    }
    if (sharedTris === 0) return -1;
    if (aliveTris - sharedTris < minTriangles) return -1;
    if (preserveBoundaries && boundary[u] === 1 && boundary[v] === 1 && sharedTris >= 2) return -1;

    const seenStamp = ++markStamp;
    for (const t of vertTris[v] ?? []) {
      if (!triAlive[t]) continue;
      const a = tv[t * 3] ?? 0;
      const b = tv[t * 3 + 1] ?? 0;
      const c = tv[t * 3 + 2] ?? 0;
      if (a !== u && b !== u && c !== u) {
        const o1 = a === v ? b : a;
        const o2 = a === v ? c : b === v ? c : b;
        // Reject collapse that merges two surviving triangles onto the same opposite edge (tetrahedron/fin collapse).
        if (uOppositeEdges.has(edgeKey(o1, o2, stride))) return -1;
      }
      for (const nb of [a, b, c]) {
        if (nb !== u && nb !== v && neighborMark[nb] === seenStamp - 1) {
          neighborMark[nb] = seenStamp;
          commonNeighbors++;
        }
      }
    }
    if (commonNeighbors > sharedTris) return -1;

    // Preserve material-group seams without locking straight edges shared by two adjacent groups.
    if (data.hasGroups && !canCollapseMaterialGroups(u, v, px, py, pz, pos, vertTris, triAlive, triMatIdx)) {
      return -1;
    }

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
        if (len < 1e-12) return -1;
        const dot = (nx * (triNormals[t * 4] ?? 0) + ny * (triNormals[t * 4 + 1] ?? 0) + nz * (triNormals[t * 4 + 2] ?? 0)) / len;
        if (dot < 0.2) return -1;
      }
    }
    return sharedTris;
  };

  while (aliveTris > targetTriangles && heap.size > 0) {
    const item = heap.pop();
    if (!item) break;
    const { u, v, px, py, pz } = item;
    if (!vertAlive[u] || !vertAlive[v]) continue;
    if (item.verU !== vertVersion[u] || item.verV !== vertVersion[v]) continue;

    let localErr = 0;
    for (const vid of [u, v]) {
      for (const t of vertOrigTris[vid] ?? []) {
        const dist = Math.abs(
          (origTriNormals[t * 4] ?? 0) * px
          + (origTriNormals[t * 4 + 1] ?? 0) * py
          + (origTriNormals[t * 4 + 2] ?? 0) * pz
          + (origTriNormals[t * 4 + 3] ?? 0),
        );
        if (dist > localErr) localErr = dist;
      }
      const bPlanes = vertBoundaryPlanes[vid];
      if (bPlanes && bPlanes.length) {
        for (let i = 0; i < bPlanes.length; i += 4) {
          const bDist = Math.abs(
            (bPlanes[i] ?? 0) * px
            + (bPlanes[i + 1] ?? 0) * py
            + (bPlanes[i + 2] ?? 0) * pz
            + (bPlanes[i + 3] ?? 0),
          );
          if (bDist > localErr) localErr = bDist;
        }
      }
    }
    if (maxErrorMeters !== undefined && localErr > maxErrorMeters) continue;
    if (checkCollapse(u, v, px, py, pz) < 0) continue;
    if (
      maxErrorMeters !== undefined
      && !reverseEndpointsWithinCap(u, v, px, py, pz, maxErrorMeters, pos, origPos, vertTris, triAlive, tv)
    ) {
      continue;
    }

    if (localErr > maxSurfaceError) maxSurfaceError = localErr;
    const uOrig = vertOrigTris[u];
    const vOrig = vertOrigTris[v];
    if (uOrig && vOrig) {
      for (let i = 0; i < vOrig.length && uOrig.length < maxOrigTris; i++) {
        const ot = vOrig[i];
        if (ot !== undefined && !uOrig.includes(ot)) uOrig.push(ot);
      }
    }
    const vBPlanes = vertBoundaryPlanes[v];
    if (vBPlanes && vBPlanes.length) {
      for (let i = 0; i < vBPlanes.length; i += 4) {
        addBoundaryPlane(u, vBPlanes[i] ?? 0, vBPlanes[i + 1] ?? 0, vBPlanes[i + 2] ?? 0, vBPlanes[i + 3] ?? 0);
      }
    }
    const oldUx = pos[u * 3] ?? 0;
    const oldUy = pos[u * 3 + 1] ?? 0;
    const oldUz = pos[u * 3 + 2] ?? 0;
    const oldVx = pos[v * 3] ?? 0;
    const oldVy = pos[v * 3 + 1] ?? 0;
    const oldVz = pos[v * 3 + 2] ?? 0;
    pos[u * 3] = px;
    pos[u * 3 + 1] = py;
    pos[u * 3 + 2] = pz;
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
    updateCollapsedAttributes(
      u, v, oldUx, oldUy, oldUz, oldVx, oldVy, oldVz, px, py, pz,
      combined, tv, vCol, vUv, triCornerCol, triCornerUv, weldColSeam, weldUvSeam,
    );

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

    if (heap.size > Math.max(4096, aliveTris * 8)) {
      heap.compact(h => Boolean(vertAlive[h.u] && vertAlive[h.v] && h.verU === vertVersion[h.u] && h.verV === vertVersion[h.v]));
    }
  }

  if ((options.pruneSmallComponents ?? true) && aliveTris > targetTriangles) {
    const pruned = pruneTinyComponents(data, triAlive, aliveTris, targetTriangles, minTriangles, maxErrorMeters);
    if (pruned.prunedErrorMeters > maxSurfaceError) maxSurfaceError = pruned.prunedErrorMeters;
  }

  const creaseCos = Math.cos(T.MathUtils.degToRad(Math.max(1, Math.min(179, options.creaseAngleDeg ?? 45))));
  const { geometry, outTris, outVerts } = emitSimplifiedGeometry(
    data,
    triAlive,
    triNormals,
    options.flatShading === true,
    creaseCos,
  );

  let measuredError = maxSurfaceError;
  if (outTris < numTris) {
    const hausdorff = estimateSymmetricSurfaceError(source, geometry, 96);
    if (hausdorff > measuredError) measuredError = hausdorff;
  }

  return {
    geometry,
    inputTriangles,
    outputTriangles: outTris,
    inputVertices: srcPos.count,
    outputVertices: outVerts,
    errorMeters: measuredError,
    ratio: inputTriangles > 0 ? outTris / inputTriangles : 0,
  };
}
