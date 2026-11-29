import * as T from 'three';

export interface WeldedMeshData {
  numVerts: number;
  numTris: number;
  pos: Float64Array;
  vCol: Float32Array | null;
  vUv: Float32Array | null;
  hasColor: boolean;
  hasUv: boolean;
  weldSeam: Uint8Array;
  tv: Int32Array;
  triFaceCol: Float32Array | null;
  diag: number;
}

/** Weld coincident vertices within `weldEps` and collect non-degenerate triangles + per-face colors. */
export function weldSourceGeometry(source: T.BufferGeometry, weldEps: number): WeldedMeshData {
  const srcPos = source.getAttribute('position') as T.BufferAttribute;
  const srcIdx = source.getIndex();
  const srcCol = source.getAttribute('color') as T.BufferAttribute | undefined;
  const srcUv = source.getAttribute('uv') as T.BufferAttribute | undefined;
  const hasColor = Boolean(srcCol && srcCol.itemSize >= 3);
  const hasUv = Boolean(srcUv && srcUv.itemSize >= 2);
  const invEps = 1 / weldEps;
  const inputTriangles = Math.floor((srcIdx ? srcIdx.count : srcPos.count) / 3);

  const weldMap = new Map<string, number>();
  const srcToWeld = new Int32Array(srcPos.count);
  const weldPosArr: number[] = [];
  const weldColArr: number[] = [];
  const weldUvArr: number[] = [];
  const weldColSum: number[] = [];
  const weldCount: number[] = [];
  const weldSeamArr: number[] = [];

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
      if (hasColor && srcCol) {
        const r = srcCol.getX(i);
        const g = srcCol.getY(i);
        const b = srcCol.getZ(i);
        weldColArr.push(r, g, b);
        weldColSum.push(r, g, b);
      }
      if (hasUv && srcUv) weldUvArr.push(srcUv.getX(i), srcUv.getY(i));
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
          Math.abs(r - (weldColArr[wi * 3] ?? 0))
          + Math.abs(g - (weldColArr[wi * 3 + 1] ?? 0))
          + Math.abs(b - (weldColArr[wi * 3 + 2] ?? 0));
        if (dCol > 0.08) weldSeamArr[wi] = 1;
        weldColSum[wi * 3] = (weldColSum[wi * 3] ?? 0) + r;
        weldColSum[wi * 3 + 1] = (weldColSum[wi * 3 + 1] ?? 0) + g;
        weldColSum[wi * 3 + 2] = (weldColSum[wi * 3 + 2] ?? 0) + b;
      }
    }
    srcToWeld[i] = wi;
  }

  const numVerts = weldCount.length;
  const pos = Float64Array.from(weldPosArr);
  const vCol = hasColor ? new Float32Array(numVerts * 3) : null;
  if (vCol) {
    for (let i = 0; i < numVerts; i++) {
      const c = Math.max(1, weldCount[i] ?? 1);
      vCol[i * 3] = (weldColSum[i * 3] ?? 0) / c;
      vCol[i * 3 + 1] = (weldColSum[i * 3 + 1] ?? 0) / c;
      vCol[i * 3 + 2] = (weldColSum[i * 3 + 2] ?? 0) / c;
    }
  }
  const vUv = hasUv ? Float32Array.from(weldUvArr) : null;
  const weldSeam = Uint8Array.from(weldSeamArr);

  const triVerts: number[] = [];
  const triFaceColArr: number[] = [];
  for (let t = 0; t < inputTriangles; t++) {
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
    if (hasColor && srcCol) {
      triFaceColArr.push(
        (srcCol.getX(s0) + srcCol.getX(s1) + srcCol.getX(s2)) / 3,
        (srcCol.getY(s0) + srcCol.getY(s1) + srcCol.getY(s2)) / 3,
        (srcCol.getZ(s0) + srcCol.getZ(s1) + srcCol.getZ(s2)) / 3,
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
    vCol,
    vUv,
    hasColor,
    hasUv,
    weldSeam,
    tv: Int32Array.from(triVerts),
    triFaceCol: hasColor ? Float32Array.from(triFaceColArr) : null,
    diag: Math.max(1e-4, Math.hypot(maxX - minX, maxY - minY, maxZ - minZ)),
  };
}

/** Emit a compact indexed BufferGeometry from surviving simplified triangles. */
export function emitSimplifiedGeometry(
  data: WeldedMeshData,
  triAlive: Uint8Array,
  triNormals: Float64Array,
  useFlatSplit: boolean,
): { geometry: T.BufferGeometry; outTris: number; outVerts: number } {
  const { numVerts, numTris, pos, vCol, vUv, hasColor, hasUv, tv, triFaceCol } = data;
  const outGeo = new T.BufferGeometry();
  let outTris = 0;
  let outVerts = 0;

  if (useFlatSplit) {
    const surviving: number[] = [];
    for (let t = 0; t < numTris; t++) {
      if (triAlive[t]) surviving.push(t);
    }
    outTris = surviving.length;
    outVerts = outTris * 3;
    const outPos = new Float32Array(outVerts * 3);
    const outNorm = new Float32Array(outVerts * 3);
    const outCol = hasColor ? new Float32Array(outVerts * 3) : null;
    const outUv = hasUv ? new Float32Array(outVerts * 2) : null;
    for (let i = 0; i < outTris; i++) {
      const t = surviving[i] ?? 0;
      const nx = triNormals[t * 4] ?? 0;
      const ny = triNormals[t * 4 + 1] ?? 1;
      const nz = triNormals[t * 4 + 2] ?? 0;
      for (let k = 0; k < 3; k++) {
        const vi = tv[t * 3 + k] ?? 0;
        const dst = i * 3 + k;
        outPos[dst * 3] = pos[vi * 3] ?? 0;
        outPos[dst * 3 + 1] = pos[vi * 3 + 1] ?? 0;
        outPos[dst * 3 + 2] = pos[vi * 3 + 2] ?? 0;
        outNorm[dst * 3] = nx;
        outNorm[dst * 3 + 1] = ny;
        outNorm[dst * 3 + 2] = nz;
        if (outCol && triFaceCol) {
          outCol[dst * 3] = triFaceCol[t * 3] ?? 1;
          outCol[dst * 3 + 1] = triFaceCol[t * 3 + 1] ?? 1;
          outCol[dst * 3 + 2] = triFaceCol[t * 3 + 2] ?? 1;
        }
        if (outUv && vUv) {
          outUv[dst * 2] = vUv[vi * 2] ?? 0;
          outUv[dst * 2 + 1] = vUv[vi * 2 + 1] ?? 0;
        }
      }
    }
    outGeo.setAttribute('position', new T.BufferAttribute(outPos, 3));
    outGeo.setAttribute('normal', new T.BufferAttribute(outNorm, 3));
    if (outCol) outGeo.setAttribute('color', new T.BufferAttribute(outCol, 3));
    if (outUv) outGeo.setAttribute('uv', new T.BufferAttribute(outUv, 2));
    const flatIdx = outVerts > 65535 ? new Uint32Array(outVerts) : new Uint16Array(outVerts);
    for (let i = 0; i < outVerts; i++) flatIdx[i] = i;
    outGeo.setIndex(new T.BufferAttribute(flatIdx, 1));
  } else {
    const remap = new Int32Array(numVerts).fill(-1);
    const outIdxArr: number[] = [];
    for (let t = 0; t < numTris; t++) {
      if (!triAlive[t]) continue;
      for (let k = 0; k < 3; k++) {
        const vi = tv[t * 3 + k] ?? 0;
        let mapped = remap[vi] ?? -1;
        if (mapped === -1) {
          mapped = outVerts++;
          remap[vi] = mapped;
        }
        outIdxArr.push(mapped);
      }
      outTris++;
    }
    const outPos = new Float32Array(outVerts * 3);
    const outCol = hasColor && vCol ? new Float32Array(outVerts * 3) : null;
    const outUv = hasUv && vUv ? new Float32Array(outVerts * 2) : null;
    for (let vi = 0; vi < numVerts; vi++) {
      const m = remap[vi] ?? -1;
      if (m === -1) continue;
      outPos[m * 3] = pos[vi * 3] ?? 0;
      outPos[m * 3 + 1] = pos[vi * 3 + 1] ?? 0;
      outPos[m * 3 + 2] = pos[vi * 3 + 2] ?? 0;
      if (outCol && vCol) {
        outCol[m * 3] = vCol[vi * 3] ?? 1;
        outCol[m * 3 + 1] = vCol[vi * 3 + 1] ?? 1;
        outCol[m * 3 + 2] = vCol[vi * 3 + 2] ?? 1;
      }
      if (outUv && vUv) {
        outUv[m * 2] = vUv[vi * 2] ?? 0;
        outUv[m * 2 + 1] = vUv[vi * 2 + 1] ?? 0;
      }
    }
    outGeo.setAttribute('position', new T.BufferAttribute(outPos, 3));
    if (outCol) outGeo.setAttribute('color', new T.BufferAttribute(outCol, 3));
    if (outUv) outGeo.setAttribute('uv', new T.BufferAttribute(outUv, 2));
    const idxArray = outVerts > 65535 ? new Uint32Array(outIdxArr) : new Uint16Array(outIdxArr);
    outGeo.setIndex(new T.BufferAttribute(idxArray, 1));
    outGeo.computeVertexNormals();
  }

  outGeo.computeBoundingBox();
  outGeo.computeBoundingSphere();
  return { geometry: outGeo, outTris, outVerts };
}

/**
 * When QEM edge collapses exhaust valid manifold moves across disconnected sub-parts (common in procedural
 * assemblies with many small bolts/trim/handles), drop the smallest disconnected shells first until
 * `targetTriangles` is reached while always preserving the primary silhouette and reporting conservative error.
 */
export function pruneTinyComponents(
  data: WeldedMeshData,
  triAlive: Uint8Array,
  aliveTris: number,
  targetTriangles: number,
  minTriangles: number,
): { aliveTris: number; prunedErrorMeters: number } {
  if (aliveTris <= targetTriangles) return { aliveTris, prunedErrorMeters: 0 };
  const { numVerts, numTris, pos, tv } = data;
  const parent = new Int32Array(numVerts);
  for (let i = 0; i < numVerts; i++) parent[i] = i;
  const find = (x: number): number => {
    let r = x;
    while ((parent[r] ?? r) !== r) r = parent[r] ?? r;
    let cur = x;
    while (cur !== r) {
      const next = parent[cur] ?? r;
      parent[cur] = r;
      cur = next;
    }
    return r;
  };
  const union = (a: number, b: number): void => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  for (let t = 0; t < numTris; t++) {
    if (!triAlive[t]) continue;
    const a = tv[t * 3] ?? 0;
    const b = tv[t * 3 + 1] ?? 0;
    const c = tv[t * 3 + 2] ?? 0;
    union(a, b);
    union(b, c);
  }

  interface Comp {
    tris: number[];
    area: number;
    minX: number;
    minY: number;
    minZ: number;
    maxX: number;
    maxY: number;
    maxZ: number;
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
      comp = {
        tris: [],
        area: 0,
        minX: Infinity,
        minY: Infinity,
        minZ: Infinity,
        maxX: -Infinity,
        maxY: -Infinity,
        maxZ: -Infinity,
      };
      comps.set(root, comp);
    }
    comp.tris.push(t);
    const ax = pos[a * 3] ?? 0;
    const ay = pos[a * 3 + 1] ?? 0;
    const az = pos[a * 3 + 2] ?? 0;
    const bx = pos[b * 3] ?? 0;
    const by = pos[b * 3 + 1] ?? 0;
    const bz = pos[b * 3 + 2] ?? 0;
    const cx = pos[c * 3] ?? 0;
    const cy = pos[c * 3 + 1] ?? 0;
    const cz = pos[c * 3 + 2] ?? 0;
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
  let remaining = aliveTris;
  let prunedError = 0;

  for (let i = 0; i < sorted.length - 1 && remaining > targetTriangles; i++) {
    const comp = sorted[i];
    if (!comp || remaining - comp.tris.length < minTriangles) continue;
    for (const t of comp.tris) triAlive[t] = 0;
    remaining -= comp.tris.length;
    const compRadius = 0.5 * Math.hypot(comp.maxX - comp.minX, comp.maxY - comp.minY, comp.maxZ - comp.minZ);
    if (compRadius > prunedError) prunedError = compRadius;
  }

  return { aliveTris: remaining, prunedErrorMeters: prunedError };
}
