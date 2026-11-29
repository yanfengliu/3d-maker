import * as T from 'three';
import {
  collectMaterialSlices,
  ensureIndexedNormalizedGeometry,
  hasValidSkeleton,
  isBatchedMeshNode,
  isInstancedMeshNode,
  isSkinnedMeshNode,
  measureObjectGeometryStats,
  type ObjectGeometryStats,
} from './geometry-stats';

export { ensureIndexedNormalizedGeometry, measureObjectGeometryStats };
export type { ObjectGeometryStats };

export interface UnifiedGeometryBuckets {
  opaque: T.BufferGeometry | null;
  emissive: T.BufferGeometry | null;
  transparent: T.BufferGeometry | null;
  avgRoughness: number;
  avgMetalness: number;
  emissiveColor: T.Color;
  emissiveIntensity: number;
  transparentOpacity: number;
  inputMeshes: number;
  inputTriangles: number;
}

export interface BakeUnifiedOptions {
  /** Transform matrices relative to `root` (default true) or world space (false). */
  rootRelative?: boolean;
  /** Include meshes whose `.visible` is false. Default false. */
  includeHidden?: boolean;
  /** Ignore `root.visible === false` while still skipping intentionally hidden descendants (for inactive `THREE.LOD` tiers). Default false. */
  ignoreRootVisibility?: boolean;
  /** Merge emissive and transparent parts into the single `opaque` bucket (useful for coarse LOD2/HLOD proxies). Default false. */
  collapseAllToOpaque?: boolean;
}

interface PendingPart {
  geo: T.BufferGeometry;
  skinned?: T.SkinnedMesh;
  rangeStart: number;
  rangeCount: number;
  matrix: T.Matrix4;
  flip: boolean;
  color: T.Color;
  emissive: T.Color;
  emissiveIntensity: number;
  roughness: number;
  metalness: number;
  opacity: number;
  transparent: boolean;
  prebakedEmissive: boolean;
  bucket: 'opaque' | 'emissive' | 'transparent';
}

function readMaterialProps(mat: {
  color?: unknown;
  emissive?: unknown;
  emissiveIntensity?: unknown;
  roughness?: unknown;
  metalness?: unknown;
  opacity?: unknown;
  transparent?: unknown;
  userData?: Record<string, unknown>;
}): {
  color: T.Color;
  emissive: T.Color;
  emissiveIntensity: number;
  roughness: number;
  metalness: number;
  opacity: number;
  transparent: boolean;
  prebakedEmissive: boolean;
} {
  const color = mat.color instanceof T.Color ? mat.color.clone() : new T.Color(0xffffff);
  const emissive = mat.emissive instanceof T.Color ? mat.emissive.clone() : new T.Color(0x000000);
  const emissiveIntensity = typeof mat.emissiveIntensity === 'number' && Number.isFinite(mat.emissiveIntensity) ? mat.emissiveIntensity : 0;
  const roughness = typeof mat.roughness === 'number' && Number.isFinite(mat.roughness) ? mat.roughness : 0.72;
  const metalness = typeof mat.metalness === 'number' && Number.isFinite(mat.metalness) ? mat.metalness : 0.08;
  const opacity = typeof mat.opacity === 'number' && Number.isFinite(mat.opacity) ? mat.opacity : 1;
  const transparent = mat.transparent === true || opacity < 0.99;
  const prebakedEmissive = mat.userData?.formFoundryEmissive === true;
  return { color, emissive, emissiveIntensity, roughness, metalness, opacity, transparent, prebakedEmissive };
}

function classifyBucket(
  props: ReturnType<typeof readMaterialProps>,
  collapseAllToOpaque: boolean,
): 'opaque' | 'emissive' | 'transparent' {
  if (collapseAllToOpaque) return 'opaque';
  if (props.transparent) return 'transparent';
  if (props.prebakedEmissive) return 'emissive';
  const emissiveLum = props.emissive.r + props.emissive.g + props.emissive.b;
  if (emissiveLum > 0.02 && props.emissiveIntensity > 0.05) return 'emissive';
  return 'opaque';
}

function mergePendingParts(parts: readonly PendingPart[]): T.BufferGeometry | null {
  if (!parts.length) return null;
  let totalIndices = 0;
  for (const part of parts) {
    const triCount = Math.floor(part.rangeCount / 3);
    if (triCount > 0) totalIndices += triCount * 3;
  }
  if (totalIndices < 3) return null;

  // Compact only vertices referenced inside each part's active index slice (avoids baking unused BatchedMesh/group vertices).
  const outPosArr: number[] = [];
  const outNormArr: number[] = [];
  const outColArr: number[] = [];
  const outIdxArr = new Int32Array(totalIndices);

  const v = new T.Vector3();
  const n = new T.Vector3();
  const normalMat = new T.Matrix3();
  let idxCursor = 0;

  for (const part of parts) {
    const pos = part.geo.getAttribute('position') as T.BufferAttribute | undefined;
    if (!pos || pos.count < 3) continue;
    if (!part.geo.hasAttribute('normal') && !part.skinned) part.geo.computeVertexNormals();
    const norm = part.geo.getAttribute('normal') as T.BufferAttribute | undefined;
    const col = part.geo.getAttribute('color') as T.BufferAttribute | undefined;
    const idx = part.geo.getIndex();
    const triCount = Math.floor(part.rangeCount / 3);
    if (triCount <= 0) continue;

    normalMat.getNormalMatrix(part.matrix);
    // For emissive buckets, bake the material's emissive color unless vertex colors already carry prebaked emission.
    const tint = part.bucket === 'emissive' && !part.prebakedEmissive
      ? new T.Color(
          Math.min(1, part.color.r * 0.25 + part.emissive.r * Math.min(1.5, part.emissiveIntensity)),
          Math.min(1, part.color.g * 0.25 + part.emissive.g * Math.min(1.5, part.emissiveIntensity)),
          Math.min(1, part.color.b * 0.25 + part.emissive.b * Math.min(1.5, part.emissiveIntensity)),
        )
      : part.color;

    const localRemap = new Map<number, number>();
    const mapVert = (srcVi: number): number => {
      const existing = localRemap.get(srcVi);
      if (existing !== undefined) return existing;
      const dst = outPosArr.length / 3;
      localRemap.set(srcVi, dst);
      v.fromBufferAttribute(pos, srcVi);
      if (part.skinned && hasValidSkeleton(part.skinned)) part.skinned.applyBoneTransform(srcVi, v);
      v.applyMatrix4(part.matrix);
      outPosArr.push(v.x, v.y, v.z);
      if (norm && !part.skinned) {
        n.fromBufferAttribute(norm, srcVi).applyMatrix3(normalMat);
        if (n.lengthSq() > 1e-12) n.normalize();
        else n.set(0, 1, 0);
        outNormArr.push(n.x, n.y, n.z);
      } else {
        outNormArr.push(0, 1, 0);
      }
      if (col && col.itemSize >= 3) {
        outColArr.push(col.getX(srcVi) * tint.r, col.getY(srcVi) * tint.g, col.getZ(srcVi) * tint.b);
      } else {
        outColArr.push(tint.r, tint.g, tint.b);
      }
      return dst;
    };

    const startTriIdx = idxCursor;
    for (let t = 0; t < triCount; t++) {
      const base = part.rangeStart + t * 3;
      const s0 = idx ? idx.getX(base) : base;
      const s1 = idx ? idx.getX(base + 1) : base + 1;
      const s2 = idx ? idx.getX(base + 2) : base + 2;
      if (s0 >= pos.count || s1 >= pos.count || s2 >= pos.count) continue;
      const a = mapVert(s0);
      const b = mapVert(s1);
      const c = mapVert(s2);
      outIdxArr[idxCursor++] = a;
      outIdxArr[idxCursor++] = part.flip ? c : b;
      outIdxArr[idxCursor++] = part.flip ? b : c;
    }

    // Recompute outward normals for posed SkinnedMesh parts so lighting follows the posed deformation.
    if (part.skinned && idxCursor > startTriIdx) {
      const acc = new Map<number, [number, number, number]>();
      for (let k = startTriIdx; k < idxCursor; k += 3) {
        const a = outIdxArr[k] ?? 0;
        const b = outIdxArr[k + 1] ?? 0;
        const c = outIdxArr[k + 2] ?? 0;
        const ax = outPosArr[a * 3] ?? 0;
        const ay = outPosArr[a * 3 + 1] ?? 0;
        const az = outPosArr[a * 3 + 2] ?? 0;
        const ex = (outPosArr[b * 3] ?? 0) - ax;
        const ey = (outPosArr[b * 3 + 1] ?? 0) - ay;
        const ez = (outPosArr[b * 3 + 2] ?? 0) - az;
        const fx = (outPosArr[c * 3] ?? 0) - ax;
        const fy = (outPosArr[c * 3 + 1] ?? 0) - ay;
        const fz = (outPosArr[c * 3 + 2] ?? 0) - az;
        const nx = ey * fz - ez * fy;
        const ny = ez * fx - ex * fz;
        const nz = ex * fy - ey * fx;
        for (const vi of [a, b, c]) {
          const prev = acc.get(vi);
          if (prev) {
            prev[0] += nx;
            prev[1] += ny;
            prev[2] += nz;
          } else {
            acc.set(vi, [nx, ny, nz]);
          }
        }
      }
      for (const [vi, [nx, ny, nz]] of acc) {
        const len = Math.hypot(nx, ny, nz);
        if (len > 1e-12) {
          outNormArr[vi * 3] = nx / len;
          outNormArr[vi * 3 + 1] = ny / len;
          outNormArr[vi * 3 + 2] = nz / len;
        }
      }
    }
  }

  const totalVerts = outPosArr.length / 3;
  if (totalVerts < 3 || idxCursor < 3) return null;
  const indices = totalVerts > 65535
    ? Uint32Array.from(outIdxArr.subarray(0, idxCursor))
    : Uint16Array.from(outIdxArr.subarray(0, idxCursor));

  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(Float32Array.from(outPosArr), 3));
  out.setAttribute('normal', new T.BufferAttribute(Float32Array.from(outNormArr), 3));
  out.setAttribute('color', new T.BufferAttribute(Float32Array.from(outColArr), 3));
  out.setIndex(new T.BufferAttribute(indices, 1));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

/**
 * Bake any Three.js Object3D hierarchy (including multi-material groups, drawRange, posed SkinnedMeshes,
 * InstancedMeshes, and BatchedMeshes) into unified, indexed, vertex-colored BufferGeometries.
 */
export function bakeObjectToUnifiedGeometry(
  root: T.Object3D,
  options: BakeUnifiedOptions = {},
): UnifiedGeometryBuckets {
  const rootRelative = options.rootRelative ?? true;
  const includeHidden = options.includeHidden ?? false;
  const ignoreRootVisibility = options.ignoreRootVisibility ?? false;
  const collapseAllToOpaque = options.collapseAllToOpaque ?? false;

  root.updateWorldMatrix(true, true);
  const invRoot = new T.Matrix4();
  if (rootRelative) invRoot.copy(root.matrixWorld).invert();

  const opaqueParts: PendingPart[] = [];
  const emissiveParts: PendingPart[] = [];
  const transparentParts: PendingPart[] = [];
  const instanceMat = new T.Matrix4();
  const instanceColor = new T.Color();

  let roughSum = 0;
  let metalSum = 0;
  let opaqueTris = 0;
  let emissiveIntensityMax = 0;
  const emissiveColor = new T.Color(0x000000);
  let transOpacitySum = 0;
  let transCount = 0;
  let inputMeshes = 0;
  let inputTriangles = 0;

  const pushSlice = (
    geo: T.BufferGeometry,
    mat: T.Material,
    rangeStart: number,
    rangeCount: number,
    mat4: T.Matrix4,
    colorOverride?: T.Color,
    skinned?: T.SkinnedMesh,
  ): void => {
    const tris = Math.floor(rangeCount / 3);
    if (tris <= 0) return;
    const props = readMaterialProps(mat);
    const bucket = classifyBucket(props, collapseAllToOpaque);
    const part: PendingPart = {
      geo,
      ...(skinned ? { skinned } : {}),
      rangeStart,
      rangeCount,
      matrix: mat4,
      flip: mat4.determinant() < 0,
      color: colorOverride ? props.color.clone().multiply(colorOverride) : props.color,
      emissive: props.emissive,
      emissiveIntensity: props.emissiveIntensity,
      roughness: props.roughness,
      metalness: props.metalness,
      opacity: props.opacity,
      transparent: props.transparent,
      prebakedEmissive: props.prebakedEmissive,
      bucket,
    };
    if (bucket === 'opaque') {
      opaqueParts.push(part);
      roughSum += props.roughness * tris;
      metalSum += props.metalness * tris;
      opaqueTris += tris;
    } else if (bucket === 'emissive') {
      emissiveParts.push(part);
      if (props.emissiveIntensity > emissiveIntensityMax) {
        emissiveIntensityMax = props.emissiveIntensity;
        emissiveColor.copy(props.emissive);
      }
    } else {
      transparentParts.push(part);
      transOpacitySum += props.opacity;
      transCount++;
    }
    inputTriangles += tris;
  };

  const visit = (node: T.Object3D, ancestorVisible: boolean, isRoot: boolean): void => {
    const nodeVisible = isRoot && ignoreRootVisibility ? true : node.visible;
    const visible = ancestorVisible && nodeVisible;
    if (!includeHidden && !visible) return;
    if (node.userData.studioOverlay) return;

    if (isBatchedMeshNode(node)) {
      const baseMat = rootRelative ? new T.Matrix4().multiplyMatrices(invRoot, node.matrixWorld) : node.matrixWorld.clone();
      const rawMat = node.material as T.Material | T.Material[];
      const singleMat = Array.isArray(rawMat) ? rawMat[0] : rawMat;
      if (singleMat) {
        const limit = node.maxInstanceCount;
        for (let i = 0; i < limit; i++) {
          let active: boolean;
          try {
            active = includeHidden || node.getVisibleAt(i);
          } catch {
            continue;
          }
          if (!active) continue;
          const geoId = node.getGeometryIdAt(i);
          const range = node.getGeometryRangeAt(geoId);
          if (!range || range.count < 3) continue;
          node.getMatrixAt(i, instanceMat);
          let instCol: T.Color | undefined;
          try {
            node.getColorAt(i, instanceColor);
            instCol = instanceColor.clone();
          } catch {
            instCol = undefined;
          }
          pushSlice(node.geometry, singleMat, range.start, range.count, baseMat.clone().multiply(instanceMat), instCol);
        }
        inputMeshes++;
      }
    } else if (node instanceof T.Mesh) {
      const geo = node.geometry as T.BufferGeometry | undefined;
      if (geo) {
        const slices = collectMaterialSlices(geo, node.material);
        if (slices.length) {
          const baseMat = rootRelative ? new T.Matrix4().multiplyMatrices(invRoot, node.matrixWorld) : node.matrixWorld.clone();
          const skinned = isSkinnedMeshNode(node) ? node : undefined;
          if (isInstancedMeshNode(node)) {
            const count = Math.min(node.count, node.instanceMatrix.count);
            for (let i = 0; i < count; i++) {
              node.getMatrixAt(i, instanceMat);
              const combined = baseMat.clone().multiply(instanceMat);
              let instCol: T.Color | undefined;
              if (node.instanceColor) {
                node.getColorAt(i, instanceColor);
                instCol = instanceColor.clone();
              }
              for (const s of slices) pushSlice(geo, s.mat, s.start, s.count, combined, instCol);
            }
          } else {
            for (const s of slices) pushSlice(geo, s.mat, s.start, s.count, baseMat, undefined, skinned);
          }
          inputMeshes++;
        }
      }
    }

    for (const child of node.children) visit(child, visible, false);
  };

  visit(root, true, true);

  return {
    opaque: mergePendingParts(opaqueParts),
    emissive: mergePendingParts(emissiveParts),
    transparent: mergePendingParts(transparentParts),
    avgRoughness: opaqueTris > 0 ? roughSum / opaqueTris : 0.72,
    avgMetalness: opaqueTris > 0 ? metalSum / opaqueTris : 0.08,
    emissiveColor,
    emissiveIntensity: emissiveIntensityMax,
    transparentOpacity: transCount > 0 ? transOpacitySum / transCount : 0.45,
    inputMeshes,
    inputTriangles,
  };
}
