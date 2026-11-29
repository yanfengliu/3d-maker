import * as T from 'three';

export function isBatchedMeshNode(node: T.Object3D): node is T.BatchedMesh {
  return (node as { isBatchedMesh?: boolean }).isBatchedMesh === true;
}

export function isInstancedMeshNode(node: T.Object3D): node is T.InstancedMesh {
  return (node as { isInstancedMesh?: boolean }).isInstancedMesh === true;
}

export function isSkinnedMeshNode(node: T.Object3D): node is T.SkinnedMesh {
  return (node as { isSkinnedMesh?: boolean }).isSkinnedMesh === true;
}

export function hasValidSkeleton(node: T.SkinnedMesh): boolean {
  const bones = (node as { skeleton?: { bones?: (T.Bone | undefined)[] } }).skeleton?.bones;
  return Boolean(bones && bones.length > 0 && bones.every(Boolean));
}

export interface ObjectGeometryStats {
  triangles: number;
  vertices: number;
  drawCalls: number;
  boundingBox: T.Box3;
  boundingSphere: T.Sphere;
}

export function collectMaterialSlices(
  geo: T.BufferGeometry,
  rawMat: unknown,
  overrideStart?: number,
  overrideCount?: number,
): { start: number; count: number; mat: T.Material }[] {
  const pos = geo.getAttribute('position') as T.BufferAttribute | undefined;
  if (!pos || pos.count < 3) return [];
  const idx = geo.getIndex();
  const totalLen = idx ? idx.count : pos.count;
  const drawStart = overrideStart ?? Math.max(0, geo.drawRange.start);
  const drawCount = overrideCount ?? Math.max(0, Math.min(totalLen - drawStart, geo.drawRange.count));
  const drawEnd = Math.min(totalLen, drawStart + drawCount);
  if (drawEnd - drawStart < 3) return [];

  if (Array.isArray(rawMat) && geo.groups.length > 0 && overrideStart === undefined) {
    const mats = rawMat as T.Material[];
    const out: { start: number; count: number; mat: T.Material }[] = [];
    for (const g of geo.groups) {
      const s = Math.max(drawStart, g.start);
      const e = Math.min(drawEnd, g.start + g.count);
      if (e - s < 3) continue;
      const m = mats[g.materialIndex ?? 0];
      if (m) out.push({ start: s, count: e - s, mat: m });
    }
    return out;
  }

  const single = (Array.isArray(rawMat) ? rawMat[0] : rawMat) as T.Material | undefined;
  if (!single) return [];
  return [{ start: drawStart, count: drawEnd - drawStart, mat: single }];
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

/** Measure visible triangle, vertex, draw-call counts and root-local (or world) bounding box/sphere for an Object3D. */
export function measureObjectGeometryStats(
  root: T.Object3D,
  options: { includeHidden?: boolean; ignoreRootVisibility?: boolean; rootRelative?: boolean } = {},
): ObjectGeometryStats {
  const includeHidden = options.includeHidden ?? false;
  const ignoreRootVisibility = options.ignoreRootVisibility ?? false;
  const rootRelative = options.rootRelative ?? true;
  root.updateWorldMatrix(true, true);
  const invRoot = new T.Matrix4();
  if (rootRelative) invRoot.copy(root.matrixWorld).invert();
  const rel = new T.Matrix4();
  const instMat = new T.Matrix4();
  const box = new T.Box3();
  const tempBox = new T.Box3();
  const tempVec = new T.Vector3();
  let triangles = 0;
  let vertices = 0;
  let drawCalls = 0;

  const visit = (node: T.Object3D, ancestorVisible: boolean, isRoot: boolean): void => {
    const nodeVisible = isRoot && ignoreRootVisibility ? true : node.visible;
    const visible = ancestorVisible && nodeVisible;
    if (!includeHidden && !visible) return;
    if (node.userData.studioOverlay) return;

    if (isBatchedMeshNode(node)) {
      rel.multiplyMatrices(invRoot, node.matrixWorld);
      let anyVisible = false;
      for (let i = 0; i < node.maxInstanceCount; i++) {
        let active: boolean;
        try {
          active = includeHidden || node.getVisibleAt(i);
        } catch {
          continue;
        }
        if (!active) continue;
        anyVisible = true;
        const geoId = node.getGeometryIdAt(i);
        const range = node.getGeometryRangeAt(geoId);
        if (range) triangles += Math.floor(range.count / 3);
        const gBox = node.getBoundingBoxAt(geoId, tempBox);
        if (gBox) {
          node.getMatrixAt(i, instMat);
          box.union(gBox.clone().applyMatrix4(rel.clone().multiply(instMat)));
        }
      }
      if (anyVisible) drawCalls++;
    } else if (node instanceof T.Mesh) {
      const geo = node.geometry as T.BufferGeometry | undefined;
      const pos = geo?.getAttribute('position') as T.BufferAttribute | undefined;
      if (geo && pos && pos.count >= 3) {
        const slices = collectMaterialSlices(geo, node.material);
        const sliceTris = slices.reduce((sum, s) => sum + Math.floor(s.count / 3), 0);
        if (sliceTris > 0) {
          if (!geo.boundingBox) geo.computeBoundingBox();
          const localBox = geo.boundingBox;
          rel.multiplyMatrices(invRoot, node.matrixWorld);
          drawCalls += slices.length;
          if (isInstancedMeshNode(node)) {
            const count = Math.min(node.count, node.instanceMatrix.count);
            triangles += sliceTris * count;
            vertices += pos.count * count;
            if (localBox) {
              for (let i = 0; i < count; i++) {
                node.getMatrixAt(i, instMat);
                tempBox.copy(localBox).applyMatrix4(rel.clone().multiply(instMat));
                box.union(tempBox);
              }
            }
          } else if (isSkinnedMeshNode(node) && hasValidSkeleton(node)) {
            triangles += sliceTris;
            vertices += pos.count;
            node.skeleton.update();
            for (let i = 0; i < pos.count; i++) {
              tempVec.fromBufferAttribute(pos, i);
              node.applyBoneTransform(i, tempVec);
              tempVec.applyMatrix4(rel);
              box.expandByPoint(tempVec);
            }
          } else {
            triangles += sliceTris;
            vertices += pos.count;
            if (localBox) {
              tempBox.copy(localBox).applyMatrix4(rel);
              box.union(tempBox);
            }
          }
        }
      }
    }

    for (const child of node.children) visit(child, visible, false);
  };

  visit(root, true, true);
  if (box.isEmpty()) box.set(new T.Vector3(), new T.Vector3());
  const sphere = new T.Sphere();
  box.getBoundingSphere(sphere);
  return { triangles, vertices, drawCalls, boundingBox: box, boundingSphere: sphere };
}
