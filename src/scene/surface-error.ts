import type * as T from 'three';

/** Exact squared distance from point `(px, py, pz)` to triangle `(a, b, c)` (Ericson, Real-Time Collision Detection). */
export function pointToTriDistSq(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const acx = cx - ax;
  const acy = cy - ay;
  const acz = cz - az;
  const apx = px - ax;
  const apy = py - ay;
  const apz = pz - az;

  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) return apx * apx + apy * apy + apz * apz;

  const bpx = px - bx;
  const bpy = py - by;
  const bpz = pz - bz;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return bpx * bpx + bpy * bpy + bpz * bpz;

  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    const dx = px - (ax + v * abx);
    const dy = py - (ay + v * aby);
    const dz = pz - (az + v * abz);
    return dx * dx + dy * dy + dz * dz;
  }

  const cpx = px - cx;
  const cpy = py - cy;
  const cpz = pz - cz;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return cpx * cpx + cpy * cpy + cpz * cpz;

  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    const dx = px - (ax + w * acx);
    const dy = py - (ay + w * acy);
    const dz = pz - (az + w * acz);
    return dx * dx + dy * dy + dz * dz;
  }

  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / ((d4 - d3) + (d5 - d6));
    const dx = px - (bx + w * (cx - bx));
    const dy = py - (by + w * (cy - by));
    const dz = pz - (bz + w * (cz - bz));
    return dx * dx + dy * dy + dz * dz;
  }

  const denom = 1 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  const dx = px - (ax + abx * v + acx * w);
  const dy = py - (ay + aby * v + acy * w);
  const dz = pz - (az + abz * v + acz * w);
  return dx * dx + dy * dy + dz * dz;
}

interface TriSoup {
  tris: Float32Array;
  aabbs: Float32Array;
  count: number;
  samples: Float32Array;
  sampleCount: number;
  diag: number;
}

function buildTriSoup(geo: T.BufferGeometry, maxSamples: number): TriSoup {
  const pos = geo.getAttribute('position') as T.BufferAttribute | undefined;
  if (!pos || pos.count < 3) {
    return { tris: new Float32Array(0), aabbs: new Float32Array(0), count: 0, samples: new Float32Array(0), sampleCount: 0, diag: 0 };
  }
  const idx = geo.getIndex();
  const triCount = Math.floor((idx ? idx.count : pos.count) / 3);
  const tris = new Float32Array(triCount * 9);
  const aabbs = new Float32Array(triCount * 6);
  const maxEdgeSq = new Float32Array(triCount);
  let valid = 0;
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (let t = 0; t < triCount; t++) {
    const i0 = idx ? idx.getX(t * 3) : t * 3;
    const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    const ax = pos.getX(i0);
    const ay = pos.getY(i0);
    const az = pos.getZ(i0);
    const bx = pos.getX(i1);
    const by = pos.getY(i1);
    const bz = pos.getZ(i1);
    const cx = pos.getX(i2);
    const cy = pos.getY(i2);
    const cz = pos.getZ(i2);
    const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (nx * nx + ny * ny + nz * nz < 1e-20) continue;
    const o = valid * 9;
    tris[o] = ax;
    tris[o + 1] = ay;
    tris[o + 2] = az;
    tris[o + 3] = bx;
    tris[o + 4] = by;
    tris[o + 5] = bz;
    tris[o + 6] = cx;
    tris[o + 7] = cy;
    tris[o + 8] = cz;
    const b = valid * 6;
    const tMinX = Math.min(ax, bx, cx);
    const tMinY = Math.min(ay, by, cy);
    const tMinZ = Math.min(az, bz, cz);
    const tMaxX = Math.max(ax, bx, cx);
    const tMaxY = Math.max(ay, by, cy);
    const tMaxZ = Math.max(az, bz, cz);
    aabbs[b] = tMinX;
    aabbs[b + 1] = tMinY;
    aabbs[b + 2] = tMinZ;
    aabbs[b + 3] = tMaxX;
    aabbs[b + 4] = tMaxY;
    aabbs[b + 5] = tMaxZ;
    if (tMinX < minX) minX = tMinX;
    if (tMinY < minY) minY = tMinY;
    if (tMinZ < minZ) minZ = tMinZ;
    if (tMaxX > maxX) maxX = tMaxX;
    if (tMaxY > maxY) maxY = tMaxY;
    if (tMaxZ > maxZ) maxZ = tMaxZ;
    const e0 = (bx - ax) ** 2 + (by - ay) ** 2 + (bz - az) ** 2;
    const e1 = (cx - bx) ** 2 + (cy - by) ** 2 + (cz - bz) ** 2;
    const e2 = (ax - cx) ** 2 + (ay - cy) ** 2 + (az - cz) ** 2;
    maxEdgeSq[valid] = Math.max(e0, e1, e2);
    valid++;
  }

  const diag = valid > 0 ? Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) : 0;
  const pts: number[] = [];
  if (valid > 0) {
    // 1. Axis extremes (catches outer silhouette shrinks).
    let minXi = 0;
    let maxXi = 0;
    let minYi = 0;
    let maxYi = 0;
    let minZi = 0;
    let maxZi = 0;
    for (let i = 1; i < pos.count; i++) {
      if (pos.getX(i) < pos.getX(minXi)) minXi = i;
      if (pos.getX(i) > pos.getX(maxXi)) maxXi = i;
      if (pos.getY(i) < pos.getY(minYi)) minYi = i;
      if (pos.getY(i) > pos.getY(maxYi)) maxYi = i;
      if (pos.getZ(i) < pos.getZ(minZi)) minZi = i;
      if (pos.getZ(i) > pos.getZ(maxZi)) maxZi = i;
    }
    for (const ei of [minXi, maxXi, minYi, maxYi, minZi, maxZi]) {
      pts.push(pos.getX(ei), pos.getY(ei), pos.getZ(ei));
    }

    // 2. Spatial-grid vertex representatives across 100% of vertices (no early exit; every spatial region/part is covered).
    const gridN = 8;
    const invX = maxX > minX ? gridN / (maxX - minX) : 0;
    const invY = maxY > minY ? gridN / (maxY - minY) : 0;
    const invZ = maxZ > minZ ? gridN / (maxZ - minZ) : 0;
    const occupied = new Map<number, number>();
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const gx = Math.min(gridN - 1, Math.max(0, Math.floor((px - minX) * invX)));
      const gy = Math.min(gridN - 1, Math.max(0, Math.floor((py - minY) * invY)));
      const gz = Math.min(gridN - 1, Math.max(0, Math.floor((pz - minZ) * invZ)));
      const cellKey = (gx * gridN + gy) * gridN + gz;
      if (!occupied.has(cellKey)) occupied.set(cellKey, i);
    }
    const cellVerts = [...occupied.values()];
    const maxCellSamples = Math.max(128, maxSamples);
    if (cellVerts.length <= maxCellSamples) {
      for (const vi of cellVerts) pts.push(pos.getX(vi), pos.getY(vi), pos.getZ(vi));
    } else {
      for (let k = 0; k < maxCellSamples; k++) {
        const vi = cellVerts[Math.floor((k * cellVerts.length) / maxCellSamples)] ?? 0;
        pts.push(pos.getX(vi), pos.getY(vi), pos.getZ(vi));
      }
    }

    const pushTriMidpoints = (t: number): void => {
      const o = t * 9;
      const ax = tris[o] ?? 0;
      const ay = tris[o + 1] ?? 0;
      const az = tris[o + 2] ?? 0;
      const bx = tris[o + 3] ?? 0;
      const by = tris[o + 4] ?? 0;
      const bz = tris[o + 5] ?? 0;
      const cx = tris[o + 6] ?? 0;
      const cy = tris[o + 7] ?? 0;
      const cz = tris[o + 8] ?? 0;
      pts.push(
        (ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3,
        (ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5,
        (bx + cx) * 0.5, (by + cy) * 0.5, (bz + cz) * 0.5,
        (cx + ax) * 0.5, (cy + ay) * 0.5, (cz + az) * 0.5,
      );
    };

    // 3. Longest-edge triangles (always catches stretched bridging HLOD/simplified faces).
    const topLongest: number[] = [];
    for (let t = 0; t < valid; t++) {
      const eSq = maxEdgeSq[t] ?? 0;
      if (topLongest.length < 6) {
        topLongest.push(t);
      } else {
        let minIdx = 0;
        let minVal = maxEdgeSq[topLongest[0] ?? 0] ?? 0;
        for (let k = 1; k < topLongest.length; k++) {
          const val = maxEdgeSq[topLongest[k] ?? 0] ?? 0;
          if (val < minVal) {
            minVal = val;
            minIdx = k;
          }
        }
        if (eSq > minVal) topLongest[minIdx] = t;
      }
    }
    for (const t of topLongest) pushTriMidpoints(t);

    // 4. Dedicated uniform stride across 100% of triangles [0..valid-1] independent of vertex cell count.
    const triSamples = Math.min(valid, Math.max(24, Math.floor(maxSamples / 4)));
    for (let s = 0; s < triSamples; s++) {
      const t = Math.floor((s * valid) / triSamples);
      pushTriMidpoints(t);
    }
  }

  return {
    tris: tris.subarray(0, valid * 9),
    aabbs: aabbs.subarray(0, valid * 6),
    count: valid,
    samples: Float32Array.from(pts),
    sampleCount: pts.length / 3,
    diag,
  };
}

function directedDistance(from: TriSoup, to: TriSoup): number {
  if (from.sampleCount === 0 || to.count === 0) return 0;
  let maxDistSq = 0;
  const { samples, sampleCount } = from;
  const { tris, aabbs, count } = to;

  for (let s = 0; s < sampleCount; s++) {
    const px = samples[s * 3] ?? 0;
    const py = samples[s * 3 + 1] ?? 0;
    const pz = samples[s * 3 + 2] ?? 0;
    let bestSq = Infinity;

    for (let t = 0; t < count; t++) {
      const b = t * 6;
      const dx = px < (aabbs[b] ?? 0) ? (aabbs[b] ?? 0) - px : px > (aabbs[b + 3] ?? 0) ? px - (aabbs[b + 3] ?? 0) : 0;
      const dy = py < (aabbs[b + 1] ?? 0) ? (aabbs[b + 1] ?? 0) - py : py > (aabbs[b + 4] ?? 0) ? py - (aabbs[b + 4] ?? 0) : 0;
      const dz = pz < (aabbs[b + 2] ?? 0) ? (aabbs[b + 2] ?? 0) - pz : pz > (aabbs[b + 5] ?? 0) ? pz - (aabbs[b + 5] ?? 0) : 0;
      if (dx * dx + dy * dy + dz * dz >= bestSq) continue;
      const o = t * 9;
      const dSq = pointToTriDistSq(
        px,
        py,
        pz,
        tris[o] ?? 0,
        tris[o + 1] ?? 0,
        tris[o + 2] ?? 0,
        tris[o + 3] ?? 0,
        tris[o + 4] ?? 0,
        tris[o + 5] ?? 0,
        tris[o + 6] ?? 0,
        tris[o + 7] ?? 0,
        tris[o + 8] ?? 0,
      );
      if (dSq < bestSq) {
        bestSq = dSq;
        if (bestSq < 1e-10) break;
      }
    }
    if (bestSq > maxDistSq && Number.isFinite(bestSq)) maxDistSq = bestSq;
  }

  return Math.sqrt(maxDistSq);
}

/**
 * Deterministic two-way sampled Hausdorff surface deviation in meters between two geometries.
 * Measures both omission error (A -> B) and false-bridge/inflation error (B -> A).
 */
export function estimateSymmetricSurfaceError(
  geoA: T.BufferGeometry | null,
  geoB: T.BufferGeometry | null,
  maxSamples = 256,
): number {
  const soupA = geoA ? buildTriSoup(geoA, maxSamples) : null;
  const soupB = geoB ? buildTriSoup(geoB, maxSamples) : null;
  const hasA = Boolean(soupA && soupA.count > 0);
  const hasB = Boolean(soupB && soupB.count > 0);
  if (!hasA && !hasB) return 0;
  if (hasA && !hasB) return Math.max(1e-3, soupA?.diag ?? 0);
  if (!hasA && hasB) return Math.max(1e-3, soupB?.diag ?? 0);
  if (!soupA || !soupB) return 0;
  return Math.max(directedDistance(soupA, soupB), directedDistance(soupB, soupA));
}
