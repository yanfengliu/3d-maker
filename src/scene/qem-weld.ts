import * as T from 'three';
import { pointToTriDistSq } from './surface-error';

export interface WeldedMeshData {
  numVerts: number;
  numTris: number;
  pos: Float64Array;
  origPos: Float64Array;
  vCol: Float32Array | null;
  vUv: Float32Array | null;
  hasColor: boolean;
  hasUv: boolean;
  hasGroups: boolean;
  weldSeam: Uint8Array;
  weldColSeam: Uint8Array;
  weldUvSeam: Uint8Array;
  tv: Int32Array;
  triMatIdx: Int32Array;
  triCornerCol: Float32Array | null;
  triCornerUv: Float32Array | null;
  diag: number;
}

/** Weld coincident vertices within `weldEps` and collect non-degenerate triangles, material groups, and corner seams. */
export function weldSourceGeometry(source: T.BufferGeometry, weldEps: number): WeldedMeshData {
  const srcPos = source.getAttribute('position') as T.BufferAttribute;
  const srcIdx = source.getIndex();
  const srcCol = source.getAttribute('color') as T.BufferAttribute | undefined;
  const srcUv = source.getAttribute('uv') as T.BufferAttribute | undefined;
  const hasColor = Boolean(srcCol && srcCol.itemSize >= 3);
  const hasUv = Boolean(srcUv && srcUv.itemSize >= 2);
  const invEps = 1 / weldEps;
  const totalIndexCount = srcIdx ? srcIdx.count : srcPos.count;
  const drawStart = Math.max(0, source.drawRange.start);
  const drawEnd = Math.min(totalIndexCount, drawStart + Math.max(0, source.drawRange.count));
  const startTri = Math.floor(drawStart / 3);
  const endTri = Math.floor(drawEnd / 3);

  const hasGroups = source.groups.length > 0;
  const groupForIndex = (idxOffset: number): number => {
    if (!hasGroups) return 0;
    for (const g of source.groups) {
      if (idxOffset >= g.start && idxOffset < g.start + g.count) return g.materialIndex ?? 0;
    }
    return -1;
  };

  const weldMap = new Map<string, number>();
  const srcToWeld = new Int32Array(srcPos.count);
  const weldPosArr: number[] = [];
  const weldColFirst: number[] = [];
  const weldUvFirst: number[] = [];
  const weldColSum: number[] = [];
  const weldCount: number[] = [];
  const weldSeamArr: number[] = [];
  const weldColSeamArr: number[] = [];
  const weldUvSeamArr: number[] = [];

  for (let i = 0; i < srcPos.count; i++) {
    const x = srcPos.getX(i);
    const y = srcPos.getY(i);
    const z = srcPos.getZ(i);
    const key = `${String(Math.round(x * invEps))},${String(Math.round(y * invEps))},${String(Math.round(z * invEps))}`;
    let wi = weldMap.get(key);
    if (wi === undefined) {
      wi = weldCount.length;
      weldMap.set(key, wi);
      weldPosArr.push(x, y, z);
      weldCount.push(1);
      weldSeamArr.push(0);
      weldColSeamArr.push(0);
      weldUvSeamArr.push(0);
      if (hasColor && srcCol) {
        const r = srcCol.getX(i);
        const g = srcCol.getY(i);
        const b = srcCol.getZ(i);
        weldColFirst.push(r, g, b);
        weldColSum.push(r, g, b);
      }
      if (hasUv && srcUv) weldUvFirst.push(srcUv.getX(i), srcUv.getY(i));
    } else {
      const c = (weldCount[wi] ?? 0) + 1;
      weldCount[wi] = c;
      weldPosArr[wi * 3] = (weldPosArr[wi * 3] ?? 0) + (x - (weldPosArr[wi * 3] ?? 0)) / c;
      weldPosArr[wi * 3 + 1] = (weldPosArr[wi * 3 + 1] ?? 0) + (y - (weldPosArr[wi * 3 + 1] ?? 0)) / c;
      weldPosArr[wi * 3 + 2] = (weldPosArr[wi * 3 + 2] ?? 0) + (z - (weldPosArr[wi * 3 + 2] ?? 0)) / c;
      if (hasColor && srcCol) {
        const r = srcCol.getX(i);
        const g = srcCol.getY(i);
        const b = srcCol.getZ(i);
        const dCol =
          Math.abs(r - (weldColFirst[wi * 3] ?? 0))
          + Math.abs(g - (weldColFirst[wi * 3 + 1] ?? 0))
          + Math.abs(b - (weldColFirst[wi * 3 + 2] ?? 0));
        if (dCol > 0.08) {
          weldSeamArr[wi] = 1;
          weldColSeamArr[wi] = 1;
        }
        weldColSum[wi * 3] = (weldColSum[wi * 3] ?? 0) + r;
        weldColSum[wi * 3 + 1] = (weldColSum[wi * 3 + 1] ?? 0) + g;
        weldColSum[wi * 3 + 2] = (weldColSum[wi * 3 + 2] ?? 0) + b;
      }
      if (hasUv && srcUv) {
        const dUv = Math.abs(srcUv.getX(i) - (weldUvFirst[wi * 2] ?? 0)) + Math.abs(srcUv.getY(i) - (weldUvFirst[wi * 2 + 1] ?? 0));
        if (dUv > 0.01) {
          weldSeamArr[wi] = 1;
          weldUvSeamArr[wi] = 1;
        }
      }
    }
    srcToWeld[i] = wi;
  }

  const numVerts = weldCount.length;
  const pos = Float64Array.from(weldPosArr);
  const origPos = Float64Array.from(weldPosArr);
  const vCol = hasColor ? new Float32Array(numVerts * 3) : null;
  if (vCol) {
    for (let i = 0; i < numVerts; i++) {
      const c = Math.max(1, weldCount[i] ?? 1);
      vCol[i * 3] = (weldColSum[i * 3] ?? 0) / c;
      vCol[i * 3 + 1] = (weldColSum[i * 3 + 1] ?? 0) / c;
      vCol[i * 3 + 2] = (weldColSum[i * 3 + 2] ?? 0) / c;
    }
  }
  const vUv = hasUv ? Float32Array.from(weldUvFirst) : null;
  const weldSeam = Uint8Array.from(weldSeamArr);
  const weldColSeam = Uint8Array.from(weldColSeamArr);
  const weldUvSeam = Uint8Array.from(weldUvSeamArr);

  const triVerts: number[] = [];
  const triMatArr: number[] = [];
  const triCornerColArr: number[] = [];
  const triCornerUvArr: number[] = [];

  for (let t = startTri; t < endTri; t++) {
    const matIdx = groupForIndex(t * 3);
    if (matIdx < 0) continue;
    const s0 = srcIdx ? srcIdx.getX(t * 3) : t * 3;
    const s1 = srcIdx ? srcIdx.getX(t * 3 + 1) : t * 3 + 1;
    const s2 = srcIdx ? srcIdx.getX(t * 3 + 2) : t * 3 + 2;
    const a = srcToWeld[s0] ?? 0;
    const b = srcToWeld[s1] ?? 0;
    const c = srcToWeld[s2] ?? 0;
    if (a === b || b === c || a === c) continue;
    const ax = pos[a * 3] ?? 0;
    const ay = pos[a * 3 + 1] ?? 0;
    const az = pos[a * 3 + 2] ?? 0;
    const ex = (pos[b * 3] ?? 0) - ax;
    const ey = (pos[b * 3 + 1] ?? 0) - ay;
    const ez = (pos[b * 3 + 2] ?? 0) - az;
    const fx = (pos[c * 3] ?? 0) - ax;
    const fy = (pos[c * 3 + 1] ?? 0) - ay;
    const fz = (pos[c * 3 + 2] ?? 0) - az;
    const nx = ey * fz - ez * fy;
    const ny = ez * fx - ex * fz;
    const nz = ex * fy - ey * fx;
    if (nx * nx + ny * ny + nz * nz < 1e-20) continue;
    triVerts.push(a, b, c);
    triMatArr.push(matIdx);
    if (hasColor && srcCol) {
      triCornerColArr.push(
        srcCol.getX(s0), srcCol.getY(s0), srcCol.getZ(s0),
        srcCol.getX(s1), srcCol.getY(s1), srcCol.getZ(s1),
        srcCol.getX(s2), srcCol.getY(s2), srcCol.getZ(s2),
      );
    }
    if (hasUv && srcUv) {
      triCornerUvArr.push(
        srcUv.getX(s0), srcUv.getY(s0),
        srcUv.getX(s1), srcUv.getY(s1),
        srcUv.getX(s2), srcUv.getY(s2),
      );
    }
  }

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < numVerts; i++) {
    const x = pos[i * 3] ?? 0;
    const y = pos[i * 3 + 1] ?? 0;
    const z = pos[i * 3 + 2] ?? 0;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }

  return {
    numVerts,
    numTris: triVerts.length / 3,
    pos,
    origPos,
    vCol,
    vUv,
    hasColor,
    hasUv,
    hasGroups,
    weldSeam,
    weldColSeam,
    weldUvSeam,
    tv: Int32Array.from(triVerts),
    triMatIdx: Int32Array.from(triMatArr),
    triCornerCol: hasColor ? Float32Array.from(triCornerColArr) : null,
    triCornerUv: hasUv ? Float32Array.from(triCornerUvArr) : null,
    diag: Number.isFinite(maxX - minX) ? Math.max(1e-4, Math.hypot(maxX - minX, maxY - minY, maxZ - minZ)) : 1,
  };
}

/**
 * Emit a compact indexed BufferGeometry from surviving simplified triangles, splitting only across
 * hard crease edges, UV islands, or color seams while preserving material groups.
 */
export function emitSimplifiedGeometry(
  data: WeldedMeshData,
  triAlive: Uint8Array,
  triNormals: Float64Array,
  flatShading: boolean,
  creaseCos = 0.7071,
): { geometry: T.BufferGeometry; outTris: number; outVerts: number } {
  const { numTris, pos, hasColor, hasUv, hasGroups, tv, triMatIdx, triCornerCol, triCornerUv } = data;
  const surviving: number[] = [];
  for (let t = 0; t < numTris; t++) {
    if (triAlive[t]) surviving.push(t);
  }
  if (hasGroups) {
    surviving.sort((a, b) => (triMatIdx[a] ?? 0) - (triMatIdx[b] ?? 0));
  }

  const outTris = surviving.length;
  const outGeo = new T.BufferGeometry();
  if (outTris === 0) {
    outGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(0), 3));
    outGeo.setAttribute('normal', new T.BufferAttribute(new Float32Array(0), 3));
    if (hasColor) outGeo.setAttribute('color', new T.BufferAttribute(new Float32Array(0), 3));
    if (hasUv) outGeo.setAttribute('uv', new T.BufferAttribute(new Float32Array(0), 2));
    outGeo.setIndex(new T.BufferAttribute(new Uint16Array(0), 1));
    outGeo.boundingBox = new T.Box3(new T.Vector3(), new T.Vector3());
    outGeo.boundingSphere = new T.Sphere(new T.Vector3(), 0);
    return { geometry: outGeo, outTris: 0, outVerts: 0 };
  }

  // Group corners per welded vertex into smooth clusters respecting crease angle, color seams, and UV islands.
  interface CornerCluster {
    outIdx: number;
    refNx: number;
    refNy: number;
    refNz: number;
    sumNx: number;
    sumNy: number;
    sumNz: number;
    r: number;
    g: number;
    b: number;
    u: number;
    v: number;
  }
  const vertClusters = new Map<number, CornerCluster[]>();
  const outPosArr: number[] = [];
  const outColArr: number[] = [];
  const outUvArr: number[] = [];
  const clustersFlat: CornerCluster[] = [];
  const outIdxArr = new Int32Array(outTris * 3);

  for (let i = 0; i < outTris; i++) {
    const t = surviving[i] ?? 0;
    const nx = triNormals[t * 4] ?? 0;
    const ny = triNormals[t * 4 + 1] ?? 1;
    const nz = triNormals[t * 4 + 2] ?? 0;

    for (let k = 0; k < 3; k++) {
      const vi = tv[t * 3 + k] ?? 0;
      const r = triCornerCol ? (triCornerCol[t * 9 + k * 3] ?? 1) : 1;
      const g = triCornerCol ? (triCornerCol[t * 9 + k * 3 + 1] ?? 1) : 1;
      const b = triCornerCol ? (triCornerCol[t * 9 + k * 3 + 2] ?? 1) : 1;
      const u = triCornerUv ? (triCornerUv[t * 6 + k * 2] ?? 0) : 0;
      const v = triCornerUv ? (triCornerUv[t * 6 + k * 2 + 1] ?? 0) : 0;

      let chosen: CornerCluster | undefined;
      if (!flatShading) {
        const list = vertClusters.get(vi);
        if (list) {
          for (const cl of list) {
            const dot = cl.refNx * nx + cl.refNy * ny + cl.refNz * nz;
            if (dot < creaseCos) continue;
            if (hasColor && Math.abs(cl.r - r) + Math.abs(cl.g - g) + Math.abs(cl.b - b) > 0.05) continue;
            if (hasUv && Math.abs(cl.u - u) + Math.abs(cl.v - v) > 0.01) continue;
            chosen = cl;
            break;
          }
        }
      }

      if (!chosen) {
        const outIdx = clustersFlat.length;
        chosen = { outIdx, refNx: nx, refNy: ny, refNz: nz, sumNx: nx, sumNy: ny, sumNz: nz, r, g, b, u, v };
        clustersFlat.push(chosen);
        outPosArr.push(pos[vi * 3] ?? 0, pos[vi * 3 + 1] ?? 0, pos[vi * 3 + 2] ?? 0);
        if (hasColor) outColArr.push(r, g, b);
        if (hasUv) outUvArr.push(u, v);
        if (!flatShading) {
          let list = vertClusters.get(vi);
          if (!list) {
            list = [];
            vertClusters.set(vi, list);
          }
          list.push(chosen);
        }
      } else {
        chosen.sumNx += nx;
        chosen.sumNy += ny;
        chosen.sumNz += nz;
      }

      outIdxArr[i * 3 + k] = chosen.outIdx;
    }
  }

  const outVerts = clustersFlat.length;
  const outNorm = new Float32Array(outVerts * 3);
  for (let i = 0; i < outVerts; i++) {
    const cl = clustersFlat[i];
    if (!cl) continue;
    const len = Math.hypot(cl.sumNx, cl.sumNy, cl.sumNz);
    if (len > 1e-12) {
      outNorm[i * 3] = cl.sumNx / len;
      outNorm[i * 3 + 1] = cl.sumNy / len;
      outNorm[i * 3 + 2] = cl.sumNz / len;
    } else {
      outNorm[i * 3 + 1] = 1;
    }
  }

  outGeo.setAttribute('position', new T.BufferAttribute(Float32Array.from(outPosArr), 3));
  outGeo.setAttribute('normal', new T.BufferAttribute(outNorm, 3));
  if (hasColor) outGeo.setAttribute('color', new T.BufferAttribute(Float32Array.from(outColArr), 3));
  if (hasUv) outGeo.setAttribute('uv', new T.BufferAttribute(Float32Array.from(outUvArr), 2));
  const idxBuf = outVerts > 65535 ? Uint32Array.from(outIdxArr) : Uint16Array.from(outIdxArr);
  outGeo.setIndex(new T.BufferAttribute(idxBuf, 1));

  if (hasGroups) {
    let runStart = 0;
    let runMat = triMatIdx[surviving[0] ?? 0] ?? 0;
    for (let i = 1; i < outTris; i++) {
      const mat = triMatIdx[surviving[i] ?? 0] ?? 0;
      if (mat !== runMat) {
        outGeo.addGroup(runStart * 3, (i - runStart) * 3, runMat);
        runStart = i;
        runMat = mat;
      }
    }
    outGeo.addGroup(runStart * 3, (outTris - runStart) * 3, runMat);
  }

  outGeo.computeBoundingBox();
  outGeo.computeBoundingSphere();
  return { geometry: outGeo, outTris, outVerts };
}

/**
 * Drop tiny disconnected detail shells when manifold edge collapses alone cannot meet `targetTriangles`,
 * measuring true separation distance from each pruned shell to surviving geometry.
 */
export function pruneTinyComponents(
  data: WeldedMeshData,
  triAlive: Uint8Array,
  aliveTris: number,
  targetTriangles: number,
  minTriangles: number,
  maxErrorMeters?: number,
): { aliveTris: number; prunedErrorMeters: number } {
  if (aliveTris <= targetTriangles) return { aliveTris, prunedErrorMeters: 0 };
  const { numVerts, numTris, pos, tv } = data;
  const parent = new Int32Array(numVerts);
  for (let i = 0; i < numVerts; i++) parent[i] = i;
  const find = (x: number): number => {
    let r = x;
    while ((parent[r] ?? r) !== r) r = parent[r] ?? r;
    for (let cur = x; cur !== r; ) { const next = parent[cur] ?? r; parent[cur] = r; cur = next; }
    return r;
  };
  const union = (a: number, b: number): void => {
    const ra = find(a); const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  for (let t = 0; t < numTris; t++) {
    if (!triAlive[t]) continue;
    union(tv[t * 3] ?? 0, tv[t * 3 + 1] ?? 0);
    union(tv[t * 3 + 1] ?? 0, tv[t * 3 + 2] ?? 0);
  }

  interface Comp {
    tris: number[];
    area: number;
    minX: number; minY: number; minZ: number;
    maxX: number; maxY: number; maxZ: number;
  }
  const comps = new Map<number, Comp>();
  for (let t = 0; t < numTris; t++) {
    if (!triAlive[t]) continue;
    const a = tv[t * 3] ?? 0;
    const b = tv[t * 3 + 1] ?? 0;
    const c = tv[t * 3 + 2] ?? 0;
    const root = find(a);
    let comp = comps.get(root);
    if (!comp) {
      comp = { tris: [], area: 0, minX: Infinity, minY: Infinity, minZ: Infinity, maxX: -Infinity, maxY: -Infinity, maxZ: -Infinity };
      comps.set(root, comp);
    }
    comp.tris.push(t);
    const ax = pos[a * 3] ?? 0; const ay = pos[a * 3 + 1] ?? 0; const az = pos[a * 3 + 2] ?? 0;
    const bx = pos[b * 3] ?? 0; const by = pos[b * 3 + 1] ?? 0; const bz = pos[b * 3 + 2] ?? 0;
    const cx = pos[c * 3] ?? 0; const cy = pos[c * 3 + 1] ?? 0; const cz = pos[c * 3 + 2] ?? 0;
    const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    comp.area += 0.5 * Math.hypot(nx, ny, nz);
    for (const [x, y, z] of [[ax, ay, az], [bx, by, bz], [cx, cy, cz]] as const) {
      if (x < comp.minX) comp.minX = x;
      if (y < comp.minY) comp.minY = y;
      if (z < comp.minZ) comp.minZ = z;
      if (x > comp.maxX) comp.maxX = x;
      if (y > comp.maxY) comp.maxY = y;
      if (z > comp.maxZ) comp.maxZ = z;
    }
  }

  if (comps.size <= 1) return { aliveTris, prunedErrorMeters: 0 };
  const sorted = [...comps.values()].sort((a, b) => a.area - b.area);
  const dropped = new Uint8Array(sorted.length);
  const childChainErr = new Float64Array(sorted.length);
  let remaining = aliveTris;
  let prunedError = 0;

  const boxSeparation = (a: Comp, b: Comp): number => {
    const dx = a.maxX < b.minX ? b.minX - a.maxX : b.maxX < a.minX ? a.minX - b.maxX : 0;
    const dy = a.maxY < b.minY ? b.minY - a.maxY : b.maxY < a.minY ? a.minY - b.maxY : 0;
    const dz = a.maxZ < b.minZ ? b.minZ - a.maxZ : b.maxZ < a.minZ ? a.minZ - b.maxZ : 0;
    return Math.hypot(dx, dy, dz);
  };

  for (let i = 0; i < sorted.length - 1 && remaining > targetTriangles; i++) {
    const comp = sorted[i];
    if (!comp || remaining - comp.tris.length < minTriangles) continue;
    const compRadius = 0.5 * Math.hypot(comp.maxX - comp.minX, comp.maxY - comp.minY, comp.maxZ - comp.minZ);
    const priorChain = childChainErr[i] ?? 0;
    if (maxErrorMeters !== undefined && compRadius + priorChain > maxErrorMeters) continue;
    const cx = 0.5 * (comp.minX + comp.maxX); const cy = 0.5 * (comp.minY + comp.maxY); const cz = 0.5 * (comp.minZ + comp.maxZ);
    let bestSurfSq = Infinity; let nearestIdx = -1;
    for (let j = 0; j < sorted.length; j++) {
      if (j === i || dropped[j] === 1) continue;
      const other = sorted[j];
      if (!other) continue;
      const bSep = boxSeparation(comp, other);
      if (bSep * bSep >= bestSurfSq) continue;
      if (maxErrorMeters === undefined && bSep > 0 && other.tris.length > 512) {
        bestSurfSq = bSep * bSep; nearestIdx = j;
        continue;
      }
      for (const t of other.tris) {
        const a = tv[t * 3] ?? 0; const b = tv[t * 3 + 1] ?? 0; const c = tv[t * 3 + 2] ?? 0;
        const dSq = pointToTriDistSq(
          cx, cy, cz,
          pos[a * 3] ?? 0, pos[a * 3 + 1] ?? 0, pos[a * 3 + 2] ?? 0,
          pos[b * 3] ?? 0, pos[b * 3 + 1] ?? 0, pos[b * 3 + 2] ?? 0,
          pos[c * 3] ?? 0, pos[c * 3 + 1] ?? 0, pos[c * 3 + 2] ?? 0,
        );
        if (dSq < bestSurfSq) { bestSurfSq = dSq; nearestIdx = j; }
      }
    }
    // Triangle-inequality bound + chained error carried from any component previously pruned against `comp`.
    const err = priorChain + compRadius + (Number.isFinite(bestSurfSq) ? Math.sqrt(bestSurfSq) : 0);
    if (maxErrorMeters !== undefined && err > maxErrorMeters) continue;
    dropped[i] = 1;
    if (nearestIdx >= 0 && err > (childChainErr[nearestIdx] ?? 0)) childChainErr[nearestIdx] = err;
    for (const t of comp.tris) triAlive[t] = 0;
    remaining -= comp.tris.length;
    if (err > prunedError) prunedError = err;
  }

  return { aliveTris: remaining, prunedErrorMeters: prunedError };
}
