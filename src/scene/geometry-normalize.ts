import * as T from 'three';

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

export interface ObjectGeometryStats {
  triangles: number;
  vertices: number;
  drawCalls: number;
  boundingBox: T.Box3;
  boundingSphere: T.Sphere;
}

export interface BakeUnifiedOptions {
  /** Transform matrices relative to `root` (default true) or world space (false). */
  rootRelative?: boolean;
  /** Include meshes whose `.visible` is false. Default false. */
  includeHidden?: boolean;
  /** Merge emissive and transparent parts into the single `opaque` bucket (useful for coarse LOD2/HLOD proxies). Default false. */
  collapseAllToOpaque?: boolean;
}

interface PendingPart {
  geo: T.BufferGeometry;
  matrix: T.Matrix4;
  flip: boolean;
  color: T.Color;
  emissive: T.Color;
  emissiveIntensity: number;
  roughness: number;
  metalness: number;
  opacity: number;
  transparent: boolean;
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
}): {
  color: T.Color;
  emissive: T.Color;
  emissiveIntensity: number;
  roughness: number;
  metalness: number;
  opacity: number;
  transparent: boolean;
} {
  const m = mat;
  const color = m.color instanceof T.Color ? m.color.clone() : new T.Color(0xffffff);
  const emissive = m.emissive instanceof T.Color ? m.emissive.clone() : new T.Color(0x000000);
  const emissiveIntensity = typeof m.emissiveIntensity === 'number' && Number.isFinite(m.emissiveIntensity) ? m.emissiveIntensity : 0;
  const roughness = typeof m.roughness === 'number' && Number.isFinite(m.roughness) ? m.roughness : 0.72;
  const metalness = typeof m.metalness === 'number' && Number.isFinite(m.metalness) ? m.metalness : 0.08;
  const opacity = typeof m.opacity === 'number' && Number.isFinite(m.opacity) ? m.opacity : 1;
  const transparent = m.transparent === true || opacity < 0.99;
  return { color, emissive, emissiveIntensity, roughness, metalness, opacity, transparent };
}

function classifyBucket(
  props: ReturnType<typeof readMaterialProps>,
  collapseAllToOpaque: boolean,
): 'opaque' | 'emissive' | 'transparent' {
  if (collapseAllToOpaque) return 'opaque';
  if (props.transparent) return 'transparent';
  const emissiveLum = props.emissive.r + props.emissive.g + props.emissive.b;
  if (emissiveLum > 0.02 && props.emissiveIntensity > 0.05) return 'emissive';
  return 'opaque';
}

function mergePendingParts(parts: readonly PendingPart[]): T.BufferGeometry | null {
  if (!parts.length) return null;
  let totalVerts = 0;
  let totalIndices = 0;

  for (const part of parts) {
    const pos = part.geo.getAttribute('position') as T.BufferAttribute | undefined;
    if (!pos || pos.count < 3) continue;
    const idx = part.geo.getIndex();
    const triCount = Math.floor((idx ? idx.count : pos.count) / 3);
    if (triCount <= 0) continue;
    totalVerts += pos.count;
    totalIndices += triCount * 3;
  }
  if (totalVerts < 3 || totalIndices < 3) return null;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const indices = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

  const v = new T.Vector3();
  const n = new T.Vector3();
  const normalMat = new T.Matrix3();
  let vertBase = 0;
  let idxCursor = 0;

  for (const part of parts) {
    const pos = part.geo.getAttribute('position') as T.BufferAttribute | undefined;
    if (!pos || pos.count < 3) continue;
    if (!part.geo.hasAttribute('normal')) part.geo.computeVertexNormals();
    const norm = part.geo.getAttribute('normal') as T.BufferAttribute | undefined;
    const col = part.geo.getAttribute('color') as T.BufferAttribute | undefined;
    const idx = part.geo.getIndex();
    const triCount = Math.floor((idx ? idx.count : pos.count) / 3);
    if (triCount <= 0) continue;

    normalMat.getNormalMatrix(part.matrix);
    const tintR = part.color.r;
    const tintG = part.color.g;
    const tintB = part.color.b;

    for (let i = 0; i < pos.count; i++) {
      const dst = vertBase + i;
      v.fromBufferAttribute(pos, i).applyMatrix4(part.matrix);
      positions[dst * 3] = v.x;
      positions[dst * 3 + 1] = v.y;
      positions[dst * 3 + 2] = v.z;
      if (norm) {
        n.fromBufferAttribute(norm, i).applyMatrix3(normalMat);
        if (n.lengthSq() > 1e-12) n.normalize();
        else n.set(0, 1, 0);
        normals[dst * 3] = n.x;
        normals[dst * 3 + 1] = n.y;
        normals[dst * 3 + 2] = n.z;
      } else {
        normals[dst * 3 + 1] = 1;
      }
      if (col && col.itemSize >= 3) {
        colors[dst * 3] = col.getX(i) * tintR;
        colors[dst * 3 + 1] = col.getY(i) * tintG;
        colors[dst * 3 + 2] = col.getZ(i) * tintB;
      } else {
        colors[dst * 3] = tintR;
        colors[dst * 3 + 1] = tintG;
        colors[dst * 3 + 2] = tintB;
      }
    }

    for (let t = 0; t < triCount; t++) {
      const a = vertBase + (idx ? idx.getX(t * 3) : t * 3);
      const b = vertBase + (idx ? idx.getX(t * 3 + 1) : t * 3 + 1);
      const c = vertBase + (idx ? idx.getX(t * 3 + 2) : t * 3 + 2);
      indices[idxCursor++] = a;
      indices[idxCursor++] = part.flip ? c : b;
      indices[idxCursor++] = part.flip ? b : c;
    }
    vertBase += pos.count;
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

/**
 * Bake any Three.js Object3D hierarchy (including InstancedMeshes) into unified, indexed,
 * vertex-colored BufferGeometries separated into opaque, emissive, and transparent buckets.
 */
export function bakeObjectToUnifiedGeometry(
  root: T.Object3D,
  options: BakeUnifiedOptions = {},
): UnifiedGeometryBuckets {
  const rootRelative = options.rootRelative ?? true;
  const includeHidden = options.includeHidden ?? false;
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

  const visit = (node: T.Object3D, ancestorVisible: boolean): void => {
    const visible = ancestorVisible && node.visible;
    if (!includeHidden && !visible) return;
    if (node.userData.studioOverlay) return;

    if (node instanceof T.Mesh) {
      const geo = node.geometry as T.BufferGeometry | undefined;
      const pos = geo?.getAttribute('position') as T.BufferAttribute | undefined;
      if (geo && pos && pos.count >= 3) {
        const rawMat: unknown = node.material;
        const firstMat: unknown = Array.isArray(rawMat) ? rawMat[0] : rawMat;
        if (firstMat instanceof T.Material) {
          const props = readMaterialProps(firstMat);
          const bucket = classifyBucket(props, collapseAllToOpaque);
          const idx = geo.getIndex();
          const tris = Math.floor((idx ? idx.count : pos.count) / 3);
          const baseMat = rootRelative ? new T.Matrix4().multiplyMatrices(invRoot, node.matrixWorld) : node.matrixWorld.clone();

          const pushOne = (mat4: T.Matrix4, colorOverride?: T.Color): void => {
            const part: PendingPart = {
              geo,
              matrix: mat4,
              flip: mat4.determinant() < 0,
              color: colorOverride ? props.color.clone().multiply(colorOverride) : props.color,
              emissive: props.emissive,
              emissiveIntensity: props.emissiveIntensity,
              roughness: props.roughness,
              metalness: props.metalness,
              opacity: props.opacity,
              transparent: props.transparent,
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

          if (node instanceof T.InstancedMesh) {
            const count = Math.min(node.count, node.instanceMatrix.count);
            for (let i = 0; i < count; i++) {
              node.getMatrixAt(i, instanceMat);
              const combined = baseMat.clone().multiply(instanceMat);
              let instCol: T.Color | undefined;
              if (node.instanceColor) {
                node.getColorAt(i, instanceColor);
                instCol = instanceColor.clone();
              }
              pushOne(combined, instCol);
            }
            inputMeshes++;
          } else {
            pushOne(baseMat);
            inputMeshes++;
          }
        }
      }
    }

    for (const child of node.children) visit(child, visible);
  };

  visit(root, true);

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

/**
 * Normalize any BufferGeometry into an indexed geometry with exactly `position`, `normal`,
 * and RGB `color` attributes so diverse geometries can share a single `THREE.BatchedMesh`.
 */
export function ensureIndexedNormalizedGeometry(
  source: T.BufferGeometry,
  fallbackColor: T.ColorRepresentation = 0xffffff,
): T.BufferGeometry {
  const pos = source.getAttribute('position') as T.BufferAttribute | undefined;
  const out = new T.BufferGeometry();
  if (!pos || pos.count < 3) {
    out.setAttribute('position', new T.BufferAttribute(new Float32Array(0), 3));
    out.setAttribute('normal', new T.BufferAttribute(new Float32Array(0), 3));
    out.setAttribute('color', new T.BufferAttribute(new Float32Array(0), 3));
    out.setIndex(new T.BufferAttribute(new Uint16Array(0), 1));
    out.boundingBox = new T.Box3(new T.Vector3(), new T.Vector3());
    out.boundingSphere = new T.Sphere(new T.Vector3(), 0);
    return out;
  }

  const count = pos.count;
  const posOut = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    posOut[i * 3] = pos.getX(i);
    posOut[i * 3 + 1] = pos.getY(i);
    posOut[i * 3 + 2] = pos.getZ(i);
  }
  out.setAttribute('position', new T.BufferAttribute(posOut, 3));

  const srcIdx = source.getIndex();
  if (srcIdx) {
    const idxOut = count > 65535 ? new Uint32Array(srcIdx.count) : new Uint16Array(srcIdx.count);
    for (let i = 0; i < srcIdx.count; i++) idxOut[i] = srcIdx.getX(i);
    out.setIndex(new T.BufferAttribute(idxOut, 1));
  } else {
    const triIndices = Math.floor(count / 3) * 3;
    const idxOut = count > 65535 ? new Uint32Array(triIndices) : new Uint16Array(triIndices);
    for (let i = 0; i < triIndices; i++) idxOut[i] = i;
    out.setIndex(new T.BufferAttribute(idxOut, 1));
  }

  const srcNorm = source.getAttribute('normal') as T.BufferAttribute | undefined;
  if (srcNorm && srcNorm.count === count && srcNorm.itemSize >= 3) {
    const normOut = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      normOut[i * 3] = srcNorm.getX(i);
      normOut[i * 3 + 1] = srcNorm.getY(i);
      normOut[i * 3 + 2] = srcNorm.getZ(i);
    }
    out.setAttribute('normal', new T.BufferAttribute(normOut, 3));
  } else {
    out.computeVertexNormals();
  }

  const srcCol = source.getAttribute('color') as T.BufferAttribute | undefined;
  const colOut = new Float32Array(count * 3);
  if (srcCol && srcCol.count === count && srcCol.itemSize >= 3) {
    for (let i = 0; i < count; i++) {
      colOut[i * 3] = srcCol.getX(i);
      colOut[i * 3 + 1] = srcCol.getY(i);
      colOut[i * 3 + 2] = srcCol.getZ(i);
    }
  } else {
    const c = new T.Color(fallbackColor);
    for (let i = 0; i < count; i++) {
      colOut[i * 3] = c.r;
      colOut[i * 3 + 1] = c.g;
      colOut[i * 3 + 2] = c.b;
    }
  }
  out.setAttribute('color', new T.BufferAttribute(colOut, 3));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

/** Measure triangle, vertex, draw-call counts and root-local bounding box/sphere for an Object3D. */
export function measureObjectGeometryStats(root: T.Object3D): ObjectGeometryStats {
  root.updateWorldMatrix(true, true);
  const invRoot = new T.Matrix4().copy(root.matrixWorld).invert();
  const rel = new T.Matrix4();
  const instMat = new T.Matrix4();
  const box = new T.Box3();
  const tempBox = new T.Box3();
  let triangles = 0;
  let vertices = 0;
  let drawCalls = 0;

  root.traverse(node => {
    if (node.userData.studioOverlay || !(node instanceof T.Mesh)) return;
    const geo = node.geometry as T.BufferGeometry | undefined;
    const pos = geo?.getAttribute('position') as T.BufferAttribute | undefined;
    if (!geo || !pos || pos.count < 3) return;
    const idx = geo.getIndex();
    const tris = Math.floor((idx ? idx.count : pos.count) / 3);
    if (!geo.boundingBox) geo.computeBoundingBox();
    const localBox = geo.boundingBox;
    if (!localBox) return;
    rel.multiplyMatrices(invRoot, node.matrixWorld);
    drawCalls++;
    if (node instanceof T.InstancedMesh) {
      const count = Math.min(node.count, node.instanceMatrix.count);
      triangles += tris * count;
      vertices += pos.count * count;
      for (let i = 0; i < count; i++) {
        node.getMatrixAt(i, instMat);
        tempBox.copy(localBox).applyMatrix4(rel.clone().multiply(instMat));
        box.union(tempBox);
      }
    } else {
      triangles += tris;
      vertices += pos.count;
      tempBox.copy(localBox).applyMatrix4(rel);
      box.union(tempBox);
    }
  });

  if (box.isEmpty()) box.set(new T.Vector3(), new T.Vector3());
  const sphere = new T.Sphere();
  box.getBoundingSphere(sphere);
  return { triangles, vertices, drawCalls, boundingBox: box, boundingSphere: sphere };
}
