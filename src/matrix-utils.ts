import * as T from 'three';

/**
 * Return true when the upper-3x3 rotation/scale submatrix is a signed permutation/scaling
 * of the coordinate axes (at most one non-zero entry per column and no two columns sharing a row),
 * guaranteeing `localBox.applyMatrix4(matrix)` is exact without overestimation.
 */
export function isAxisAlignedMatrix(matrix: T.Matrix4): boolean {
  const e = matrix.elements;
  const eps = 1e-6;
  let usedRows = 0;
  for (let col = 0; col < 3; col++) {
    const o = col * 4;
    let row = -1;
    for (let r = 0; r < 3; r++) {
      if (Math.abs(e[o + r] ?? 0) > eps) {
        if (row !== -1) return false;
        row = r;
      }
    }
    if (row !== -1) {
      const bit = 1 << row;
      if (usedRows & bit) return false;
      usedRows |= bit;
    }
  }
  return true;
}

const tmpBox = new T.Box3();
const tmpVertex = new T.Vector3();

/** Exact world-space bounding box using O(1) axis-aligned / containment fast paths for rigid meshes. */
export function fastWorldBounds(root: T.Object3D): T.Box3 {
  root.updateMatrixWorld(true);
  const box = new T.Box3();
  root.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    const mesh = node as T.Mesh;
    if (mesh instanceof T.SkinnedMesh || mesh instanceof T.InstancedMesh) {
      box.expandByObject(mesh);
      return;
    }
    const geo = mesh.geometry;
    const pos = geo.getAttribute('position') as T.BufferAttribute | undefined;
    if (!pos || pos.count === 0) return;
    if (!geo.boundingBox) geo.computeBoundingBox();
    if (geo.boundingBox) {
      tmpBox.copy(geo.boundingBox).applyMatrix4(mesh.matrixWorld);
      if (!box.isEmpty() && box.containsBox(tmpBox)) return;
      if (isAxisAlignedMatrix(mesh.matrixWorld)) {
        box.union(tmpBox);
        return;
      }
    }
    for (let i = 0; i < pos.count; i++) {
      tmpVertex.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      if (Number.isFinite(tmpVertex.x) && Number.isFinite(tmpVertex.y) && Number.isFinite(tmpVertex.z)) {
        box.expandByPoint(tmpVertex);
      }
    }
  });
  return box;
}
