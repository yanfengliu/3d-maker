import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { simplifyGeometry } from './simplify';

function assertValidIndexedGeometry(geo: T.BufferGeometry): void {
  const pos = geo.getAttribute('position') as T.BufferAttribute | undefined;
  const norm = geo.getAttribute('normal') as T.BufferAttribute | undefined;
  const idx = geo.getIndex();
  expect(pos).toBeDefined();
  expect(norm).toBeDefined();
  expect(idx).not.toBeNull();
  if (!pos || !norm || !idx) return;
  for (let i = 0; i < pos.count; i++) {
    expect(Number.isFinite(pos.getX(i))).toBe(true);
    expect(Number.isFinite(pos.getY(i))).toBe(true);
    expect(Number.isFinite(pos.getZ(i))).toBe(true);
    const nLen = Math.hypot(norm.getX(i), norm.getY(i), norm.getZ(i));
    expect(nLen).toBeGreaterThan(0.5);
    expect(nLen).toBeLessThan(1.5);
  }
  for (let i = 0; i < idx.count; i++) {
    const vi = idx.getX(i);
    expect(vi).toBeGreaterThanOrEqual(0);
    expect(vi).toBeLessThan(pos.count);
  }
}

describe('simplifyGeometry (deterministic QEM edge collapse)', () => {
  it('reduces a dense sphere cleanly while preserving silhouette bounds and finite normals', () => {
    const sphere = new T.SphereGeometry(2, 24, 16);
    const res1 = simplifyGeometry(sphere, { targetRatio: 0.3 });
    const res2 = simplifyGeometry(sphere, { targetRatio: 0.12 });

    expect(res1.inputTriangles).toBeGreaterThan(600);
    expect(res1.outputTriangles).toBeLessThanOrEqual(Math.ceil(res1.inputTriangles * 0.35));
    expect(res2.outputTriangles).toBeLessThan(res1.outputTriangles);
    expect(res2.outputTriangles).toBeGreaterThanOrEqual(12);
    expect(res1.errorMeters).toBeGreaterThanOrEqual(0);
    expect(res2.errorMeters).toBeGreaterThanOrEqual(res1.errorMeters);

    assertValidIndexedGeometry(res1.geometry);
    assertValidIndexedGeometry(res2.geometry);

    const origBox = new T.Box3().setFromBufferAttribute(sphere.getAttribute('position') as T.BufferAttribute);
    const box1 = res1.geometry.boundingBox;
    expect(box1).not.toBeNull();
    if (box1) {
      const origSize = origBox.getSize(new T.Vector3());
      const size1 = box1.getSize(new T.Vector3());
      expect(Math.abs(size1.x - origSize.x) / origSize.x).toBeLessThan(0.08);
      expect(Math.abs(size1.y - origSize.y) / origSize.y).toBeLessThan(0.08);
      expect(Math.abs(size1.z - origSize.z) / origSize.z).toBeLessThan(0.08);
    }

    sphere.dispose();
    res1.geometry.dispose();
    res2.geometry.dispose();
  });

  it('preserves open boundary footprints on subdivided sheets', () => {
    const plane = new T.PlaneGeometry(10, 6, 12, 8);
    const res = simplifyGeometry(plane, { targetRatio: 0.25, preserveBoundaries: true });

    expect(res.outputTriangles).toBeLessThan(res.inputTriangles * 0.4);
    assertValidIndexedGeometry(res.geometry);
    const box = res.geometry.boundingBox;
    expect(box).not.toBeNull();
    if (box) {
      expect(box.min.x).toBeCloseTo(-5, 2);
      expect(box.max.x).toBeCloseTo(5, 2);
      expect(box.min.y).toBeCloseTo(-3, 2);
      expect(box.max.y).toBeCloseTo(3, 2);
    }
    expect(res.errorMeters).toBeLessThan(1e-4);

    plane.dispose();
    res.geometry.dispose();
  });

  it('preserves crisp color zones on multi-colored meshes', () => {
    const raw = new T.BoxGeometry(4, 2, 2, 6, 4, 4).toNonIndexed();
    const pos = raw.getAttribute('position') as T.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const top = pos.getY(i) > 0;
      cols[i * 3] = top ? 0.9 : 0.1;
      cols[i * 3 + 1] = top ? 0.15 : 0.35;
      cols[i * 3 + 2] = top ? 0.15 : 0.85;
    }
    raw.setAttribute('color', new T.BufferAttribute(cols, 3));

    const res = simplifyGeometry(raw, { targetRatio: 0.2, preserveColorSeams: true });
    expect(res.outputTriangles).toBeLessThan(res.inputTriangles * 0.3);
    assertValidIndexedGeometry(res.geometry);
    const outCol = res.geometry.getAttribute('color') as T.BufferAttribute | undefined;
    expect(outCol).toBeDefined();
    let hasRed = false;
    let hasBlue = false;
    if (outCol) {
      for (let i = 0; i < outCol.count; i++) {
        if (outCol.getX(i) > 0.7 && outCol.getZ(i) < 0.3) hasRed = true;
        if (outCol.getZ(i) > 0.65 && outCol.getX(i) < 0.3) hasBlue = true;
      }
    }
    expect(hasRed).toBe(true);
    expect(hasBlue).toBe(true);

    raw.dispose();
    res.geometry.dispose();
  });

  it('respects maxErrorMeters and leaves already-coarse boxes untouched', () => {
    const box = new T.BoxGeometry(1, 1, 1);
    const boxRes = simplifyGeometry(box, { targetRatio: 0.2, minTriangles: 12 });
    expect(boxRes.outputTriangles).toBe(12);
    expect(boxRes.errorMeters).toBe(0);

    const torus = new T.TorusGeometry(2, 0.5, 16, 32);
    const tight = simplifyGeometry(torus, { targetRatio: 0.05, maxErrorMeters: 0.02 });
    expect(tight.errorMeters).toBeLessThanOrEqual(0.02001);
    expect(tight.outputTriangles).toBeLessThan(tight.inputTriangles);
    assertValidIndexedGeometry(tight.geometry);

    box.dispose();
    boxRes.geometry.dispose();
    torus.dispose();
    tight.geometry.dispose();
  });

  it('is 100% deterministic across repeated runs', () => {
    const cyl = new T.CylinderGeometry(1, 1.5, 4, 24, 6);
    const a = simplifyGeometry(cyl, { targetRatio: 0.25 });
    const b = simplifyGeometry(cyl, { targetRatio: 0.25 });
    expect(a.outputTriangles).toBe(b.outputTriangles);
    expect(a.errorMeters).toBe(b.errorMeters);
    expect(Array.from((a.geometry.getAttribute('position') as T.BufferAttribute).array)).toEqual(
      Array.from((b.geometry.getAttribute('position') as T.BufferAttribute).array),
    );
    cyl.dispose();
    a.geometry.dispose();
    b.geometry.dispose();
  });
});
