import type * as T from 'three';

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
