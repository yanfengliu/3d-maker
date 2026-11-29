import * as T from 'three';
import { bakeObjectToUnifiedGeometry } from './geometry-normalize';
import { simplifyGeometry } from './simplify';
import { estimateSymmetricSurfaceError } from './surface-error';

export interface HlodClusterItem {
  /** Source Three.js Object3D placed inside the cluster. */
  object: T.Object3D;
  /** Optional world transform override; if omitted, uses `object.matrixWorld`. */
  matrix?: T.Matrix4;
}

export interface HlodBuildOptions {
  /** Human-readable cluster name (for example `HLOD_Gate_B12`). */
  name?: string;
  /** Target triangle cap for the merged HLOD proxy mesh. Default `240`. */
  targetTriangles?: number;
  /** Target triangle ratio relative to merged input triangles (whichever is smaller with `targetTriangles`). Default `0.08`. */
  targetRatio?: number;
  /** Minimum triangle floor so the cluster silhouette stays recognizable. Default `24`. */
  minTriangles?: number;
  /** Whether the resulting HLOD proxy should cast shadows. Default `false`. */
  castShadow?: boolean;
  /** Whether the resulting HLOD proxy should receive shadows. Default `true`. */
  receiveShadow?: boolean;
}

export interface HlodCluster {
  name: string;
  /** Single merged, simplified proxy mesh positioned at the cluster centroid. */
  mesh: T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>;
  /** World-space bounding box enclosing all merged cluster children. */
  boundingBox: T.Box3;
  /** World-space bounding sphere enclosing all merged cluster children. */
  boundingSphere: T.Sphere;
  /** Conservative geometric surface error in meters relative to the individual full-detail children. */
  errorMeters: number;
  inputObjects: number;
  inputTriangles: number;
  outputTriangles: number;
  dispose: () => void;
}

interface PreparedItem {
  localGeo: T.BufferGeometry;
  worldMatrix: T.Matrix4;
  localBox: T.Box3;
  worldBox: T.Box3;
  area: number;
  triangles: number;
  topColor: [number, number, number];
  sideColor: [number, number, number];
}

function measureSurfaceAndColors(geo: T.BufferGeometry): {
  area: number;
  topColor: [number, number, number];
  sideColor: [number, number, number];
} {
  const pos = geo.getAttribute('position') as T.BufferAttribute;
  const col = geo.getAttribute('color') as T.BufferAttribute | undefined;
  const idx = geo.getIndex();
  const tris = Math.floor((idx ? idx.count : pos.count) / 3);
  let totalArea = 0;
  let topW = 0;
  let sideW = 0;
  let tr = 0;
  let tg = 0;
  let tb = 0;
  let sr = 0;
  let sg = 0;
  let sb = 0;

  for (let t = 0; t < tris; t++) {
    const a = idx ? idx.getX(t * 3) : t * 3;
    const b = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const c = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    const ax = pos.getX(a);
    const ay = pos.getY(a);
    const az = pos.getZ(a);
    const ex = pos.getX(b) - ax;
    const ey = pos.getY(b) - ay;
    const ez = pos.getZ(b) - az;
    const fx = pos.getX(c) - ax;
    const fy = pos.getY(c) - ay;
    const fz = pos.getZ(c) - az;
    const nx = ey * fz - ez * fy;
    const ny = ez * fx - ex * fz;
    const nz = ex * fy - ey * fx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-12) continue;
    const area = 0.5 * len;
    totalArea += area;
    const r = col ? (col.getX(a) + col.getX(b) + col.getX(c)) / 3 : 0.7;
    const g = col ? (col.getY(a) + col.getY(b) + col.getY(c)) / 3 : 0.7;
    const bl = col ? (col.getZ(a) + col.getZ(b) + col.getZ(c)) / 3 : 0.7;
    if (ny / len > 0.45) {
      topW += area;
      tr += r * area;
      tg += g * area;
      tb += bl * area;
    } else {
      sideW += area;
      sr += r * area;
      sg += g * area;
      sb += bl * area;
    }
  }

  const sideColor: [number, number, number] = sideW > 0
    ? [sr / sideW, sg / sideW, sb / sideW]
    : topW > 0
      ? [tr / topW, tg / topW, tb / topW]
      : [0.65, 0.65, 0.65];
  const topColor: [number, number, number] = topW > 0
    ? [tr / topW, tg / topW, tb / topW]
    : sideColor;
  return { area: totalArea, topColor, sideColor };
}

function makeTwoToneProxyBox(
  box: T.Box3,
  topColor: readonly [number, number, number],
  sideColor: readonly [number, number, number],
  matrix?: T.Matrix4,
): T.BufferGeometry {
  const size = box.getSize(new T.Vector3());
  const center = box.getCenter(new T.Vector3());
  const geo = new T.BoxGeometry(
    Math.max(1e-3, size.x),
    Math.max(1e-3, size.y),
    Math.max(1e-3, size.z),
  );
  geo.translate(center.x, center.y, center.z);
  const norm = geo.getAttribute('normal') as T.BufferAttribute;
  const cols = new Float32Array(norm.count * 3);
  for (let i = 0; i < norm.count; i++) {
    const isTop = norm.getY(i) > 0.5;
    const c = isTop ? topColor : sideColor;
    cols[i * 3] = c[0];
    cols[i * 3 + 1] = c[1];
    cols[i * 3 + 2] = c[2];
  }
  geo.setAttribute('color', new T.BufferAttribute(cols, 3));
  if (matrix) {
    geo.applyMatrix4(matrix);
    // Preserve outward CCW winding on mirrored (negative-determinant) placements.
    if (matrix.determinant() < 0) {
      const idx = geo.getIndex();
      if (idx) {
        for (let i = 0; i < idx.count; i += 3) {
          const b = idx.getX(i + 1);
          const c = idx.getX(i + 2);
          idx.setX(i + 1, c);
          idx.setX(i + 2, b);
        }
        idx.needsUpdate = true;
      }
      geo.computeVertexNormals();
    }
  }
  return geo;
}

function mergeGeometriesCentered(parts: readonly T.BufferGeometry[], centroid: T.Vector3): T.BufferGeometry {
  let totalVerts = 0;
  let totalIndices = 0;
  for (const part of parts) {
    totalVerts += part.getAttribute('position').count;
    const idx = part.getIndex();
    totalIndices += idx ? idx.count : Math.floor(part.getAttribute('position').count / 3) * 3;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const indices = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

  let vBase = 0;
  let iCursor = 0;
  for (const part of parts) {
    const pos = part.getAttribute('position') as T.BufferAttribute;
    if (!part.hasAttribute('normal')) part.computeVertexNormals();
    const norm = part.getAttribute('normal') as T.BufferAttribute;
    const col = part.getAttribute('color') as T.BufferAttribute | undefined;
    const idx = part.getIndex();
    for (let i = 0; i < pos.count; i++) {
      const dst = vBase + i;
      positions[dst * 3] = pos.getX(i) - centroid.x;
      positions[dst * 3 + 1] = pos.getY(i) - centroid.y;
      positions[dst * 3 + 2] = pos.getZ(i) - centroid.z;
      normals[dst * 3] = norm.getX(i);
      normals[dst * 3 + 1] = norm.getY(i);
      normals[dst * 3 + 2] = norm.getZ(i);
      colors[dst * 3] = col ? col.getX(i) : 0.7;
      colors[dst * 3 + 1] = col ? col.getY(i) : 0.7;
      colors[dst * 3 + 2] = col ? col.getZ(i) : 0.7;
    }
    if (idx) {
      for (let i = 0; i < idx.count; i++) indices[iCursor++] = vBase + idx.getX(i);
    } else {
      const n = Math.floor(pos.count / 3) * 3;
      for (let i = 0; i < n; i++) indices[iCursor++] = vBase + i;
    }
    vBase += pos.count;
  }

  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(positions, 3));
  out.setAttribute('normal', new T.BufferAttribute(normals, 3));
  out.setAttribute('color', new T.BufferAttribute(colors, 3));
  out.setIndex(new T.BufferAttribute(indices, 1));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

/** Allocate integer per-item triangle budgets summing strictly to `<= cap`, each `>= floorPerItem`. */
function allocateBudgets(areas: readonly number[], cap: number, floorPerItem: number): number[] {
  const n = areas.length;
  const budgets = new Array<number>(n).fill(floorPerItem);
  let remaining = Math.max(0, cap - n * floorPerItem);
  const sumArea = areas.reduce((s, a) => s + a, 0);
  if (remaining > 0 && sumArea > 0) {
    for (let i = 0; i < n; i++) {
      const extra = Math.floor(remaining * ((areas[i] ?? 0) / sumArea));
      budgets[i] = (budgets[i] ?? floorPerItem) + extra;
    }
    const used = budgets.reduce((s, b) => s + b, 0);
    remaining = Math.max(0, cap - used);
    // Distribute any rounding remainder to the largest-area items first.
    const order = areas.map((a, i) => ({ a, i })).sort((x, y) => y.a - x.a);
    for (let k = 0; k < remaining && k < order.length; k++) {
      const idx = order[k]?.i ?? 0;
      budgets[idx] = (budgets[idx] ?? floorPerItem) + 1;
    }
  }
  return budgets;
}

/**
 * Merge a spatially grouped set of static objects into one silhouette-preserving Hierarchical LOD (HLOD)
 * proxy mesh with measured symmetric Hausdorff `errorMeters`.
 */
export function buildHlodCluster(
  items: readonly HlodClusterItem[],
  options: HlodBuildOptions = {},
): HlodCluster {
  const name = options.name ?? 'HLOD_Cluster';
  const targetTriangles = Math.max(12, Math.floor(options.targetTriangles ?? 240));
  const targetRatio = Math.max(0.01, Math.min(1, options.targetRatio ?? 0.08));
  const minTriangles = Math.max(12, Math.min(targetTriangles, Math.floor(options.minTriangles ?? 24)));

  const prepared: PreparedItem[] = [];
  const worldGeosForError: T.BufferGeometry[] = [];
  const worldBox = new T.Box3();
  let inputTriangles = 0;

  for (const item of items) {
    const baked = bakeObjectToUnifiedGeometry(item.object, {
      rootRelative: true,
      collapseAllToOpaque: true,
    });
    if (!baked.opaque) continue;
    inputTriangles += baked.inputTriangles;
    const worldMatrix = item.matrix
      ? item.matrix.clone()
      : (item.object.updateWorldMatrix(true, false), item.object.matrixWorld.clone());
    if (!baked.opaque.boundingBox) baked.opaque.computeBoundingBox();
    const localBox = baked.opaque.boundingBox ? baked.opaque.boundingBox.clone() : new T.Box3();
    const itemWorldBox = localBox.clone().applyMatrix4(worldMatrix);
    worldBox.union(itemWorldBox);
    const { area, topColor, sideColor } = measureSurfaceAndColors(baked.opaque);
    const worldGeo = baked.opaque.clone().applyMatrix4(worldMatrix);
    if (worldMatrix.determinant() < 0) {
      const idx = worldGeo.getIndex();
      if (idx) {
        for (let i = 0; i < idx.count; i += 3) {
          const b = idx.getX(i + 1);
          const c = idx.getX(i + 2);
          idx.setX(i + 1, c);
          idx.setX(i + 2, b);
        }
      }
    }
    worldGeosForError.push(worldGeo);
    prepared.push({
      localGeo: baked.opaque,
      worldMatrix,
      localBox,
      worldBox: itemWorldBox,
      area,
      triangles: baked.inputTriangles,
      topColor,
      sideColor,
    });
  }

  if (!prepared.length) {
    const emptyGeo = new T.BufferGeometry();
    emptyGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(0), 3));
    emptyGeo.setAttribute('normal', new T.BufferAttribute(new Float32Array(0), 3));
    emptyGeo.setAttribute('color', new T.BufferAttribute(new Float32Array(0), 3));
    emptyGeo.setIndex(new T.BufferAttribute(new Uint16Array(0), 1));
    const mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const mesh = new T.Mesh(emptyGeo, mat);
    mesh.name = name;
    return {
      name,
      mesh,
      boundingBox: new T.Box3(new T.Vector3(), new T.Vector3()),
      boundingSphere: new T.Sphere(new T.Vector3(), 0),
      errorMeters: 0,
      inputObjects: items.length,
      inputTriangles: 0,
      outputTriangles: 0,
      dispose: () => {
        emptyGeo.dispose();
        mat.dispose();
      },
    };
  }

  const worldSphere = worldBox.getBoundingSphere(new T.Sphere());
  const centroid = worldSphere.center.clone();
  const desiredTris = Math.max(
    minTriangles,
    Math.min(targetTriangles, Math.floor(inputTriangles * targetRatio)),
  );

  const proxyParts: T.BufferGeometry[] = [];
  let maxErr = 0;

  if (desiredTris >= prepared.length * 28) {
    const budgets = allocateBudgets(prepared.map(p => p.area), desiredTris, 12);
    let remainingTris = desiredTris;
    for (let i = 0; i < prepared.length; i++) {
      const p = prepared[i];
      const wg = worldGeosForError[i];
      if (!p || !wg) continue;
      const reserveAfter = (prepared.length - 1 - i) * 12;
      const itemCap = Math.max(12, Math.min(budgets[i] ?? 12, remainingTris - reserveAfter));
      const simplified = simplifyGeometry(wg, {
        targetTriangles: itemCap,
        minTriangles: Math.min(12, itemCap),
        flatShading: true,
      });
      if (simplified.outputTriangles <= itemCap) {
        if (simplified.errorMeters > maxErr) maxErr = simplified.errorMeters;
        proxyParts.push(simplified.geometry);
        remainingTris -= simplified.outputTriangles;
      } else {
        simplified.geometry.dispose();
        proxyParts.push(makeTwoToneProxyBox(p.localBox, p.topColor, p.sideColor, p.worldMatrix));
        remainingTris -= 12;
      }
    }
  } else if (prepared.length * 12 <= targetTriangles) {
    for (const p of prepared) {
      proxyParts.push(makeTwoToneProxyBox(p.localBox, p.topColor, p.sideColor, p.worldMatrix));
      const itemDiag = p.worldBox.getSize(new T.Vector3()).length();
      if (itemDiag * 0.08 > maxErr) maxErr = itemDiag * 0.08;
    }
  } else {
    const maxCells = Math.max(1, Math.floor(targetTriangles / 12));
    const side = Math.max(1, Math.floor(Math.sqrt(maxCells)));
    const span = worldBox.getSize(new T.Vector3());
    const cellX = Math.max(1e-3, span.x / side);
    const cellZ = Math.max(1e-3, span.z / side);
    const buckets = new Map<string, { box: T.Box3; w: number; tr: number; tg: number; tb: number; sr: number; sg: number; sb: number }>();

    for (const p of prepared) {
      const c = p.worldBox.getCenter(new T.Vector3());
      const gx = Math.min(side - 1, Math.max(0, Math.floor((c.x - worldBox.min.x) / cellX)));
      const gz = Math.min(side - 1, Math.max(0, Math.floor((c.z - worldBox.min.z) / cellZ)));
      const key = `${String(gx)},${String(gz)}`;
      const w = Math.max(1e-3, p.area);
      const b = buckets.get(key);
      if (!b) {
        buckets.set(key, {
          box: p.worldBox.clone(),
          w,
          tr: p.topColor[0] * w,
          tg: p.topColor[1] * w,
          tb: p.topColor[2] * w,
          sr: p.sideColor[0] * w,
          sg: p.sideColor[1] * w,
          sb: p.sideColor[2] * w,
        });
      } else {
        b.box.union(p.worldBox);
        b.w += w;
        b.tr += p.topColor[0] * w;
        b.tg += p.topColor[1] * w;
        b.tb += p.topColor[2] * w;
        b.sr += p.sideColor[0] * w;
        b.sg += p.sideColor[1] * w;
        b.sb += p.sideColor[2] * w;
      }
    }
    for (const b of buckets.values()) {
      proxyParts.push(
        makeTwoToneProxyBox(
          b.box,
          [b.tr / b.w, b.tg / b.w, b.tb / b.w],
          [b.sr / b.w, b.sg / b.w, b.sb / b.w],
        ),
      );
      const d = b.box.getSize(new T.Vector3()).length();
      if (d * 0.1 > maxErr) maxErr = d * 0.1;
    }
  }

  for (const p of prepared) p.localGeo.dispose();

  const mergedGeo = mergeGeometriesCentered(proxyParts, centroid);
  for (const part of proxyParts) part.dispose();

  // Measure real two-way symmetric surface deviation between the merged source items and the centered HLOD proxy.
  const sourceCentered = mergeGeometriesCentered(worldGeosForError, centroid);
  for (const wg of worldGeosForError) wg.dispose();
  const surfErr = estimateSymmetricSurfaceError(sourceCentered, mergedGeo, 128);
  sourceCentered.dispose();

  const outputTriangles = Math.floor((mergedGeo.getIndex()?.count ?? 0) / 3);
  const material = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const mesh = new T.Mesh(mergedGeo, material);
  mesh.name = name;
  mesh.position.copy(centroid);
  mesh.castShadow = options.castShadow ?? false;
  mesh.receiveShadow = options.receiveShadow ?? true;
  mesh.updateMatrix();
  mesh.updateMatrixWorld(true);

  const conservativeError = Math.max(maxErr, surfErr, worldSphere.radius * 0.04);

  return {
    name,
    mesh,
    boundingBox: worldBox,
    boundingSphere: worldSphere,
    errorMeters: Number(conservativeError.toFixed(5)),
    inputObjects: items.length,
    inputTriangles,
    outputTriangles,
    dispose: () => {
      mergedGeo.dispose();
      material.dispose();
    },
  };
}
