import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { readCapabilities } from '../capabilities/schema';
import {
  buildAssetLodBundle,
  buildHlodCluster,
  createAssetLod,
  SceneBatchManager,
  SceneLodController,
  selectLodLevel,
  simplifyGeometry,
} from '../sdk-scene';
import { cloneForExport } from '../studio/export';
import { estimateSymmetricSurfaceError } from './surface-error';

function mergeGeos(geos: T.BufferGeometry[]): T.BufferGeometry {
  const parts = geos.map(g => (g.index ? g.toNonIndexed() : g.clone()));
  const count = parts.reduce((s, g) => s + (g.getAttribute('position') as T.BufferAttribute).count, 0);
  const pos = new Float32Array(count * 3);
  let off = 0;
  for (const g of parts) {
    const p = g.getAttribute('position') as T.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      pos[off++] = p.getX(i);
      pos[off++] = p.getY(i);
      pos[off++] = p.getZ(i);
    }
    g.dispose();
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(pos, 3));
  out.computeVertexNormals();
  return out;
}

describe('Round 1 review regressions (H1, H2, M1-M6, and Lows)', () => {
  it('H1: avoids HLOD double-scaling without explicit matrix and aligns THREE.LOD tiers across Group and Mesh sources', () => {
    const scaledCube = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0x6688aa }));
    scaledCube.scale.set(2, 2, 2);
    scaledCube.position.set(5, 1, -3);
    scaledCube.updateMatrixWorld(true);

    const hlod = buildHlodCluster([{ object: scaledCube }], { targetTriangles: 12 });
    const size = hlod.boundingBox.getSize(new T.Vector3());
    expect(size.x).toBeCloseTo(2, 2);
    expect(size.y).toBeCloseTo(2, 2);
    expect(size.z).toBeCloseTo(2, 2);
    hlod.mesh.geometry.computeBoundingBox();
    const proxySize = hlod.mesh.geometry.boundingBox?.getSize(new T.Vector3());
    expect(proxySize?.x ?? 0).toBeCloseTo(2, 1);
    hlod.dispose();

    const makeTransformedGroup = (): T.Group => {
      const g = new T.Group();
      g.position.set(10, 2, -5);
      g.rotation.y = 0.65;
      g.scale.set(1.5, 1.5, 1.5);
      g.add(new T.Mesh(new T.BoxGeometry(2, 1, 1, 4, 2, 2), new T.MeshStandardMaterial({ color: 0x88aa66 })));
      return g;
    };
    const grp = makeTransformedGroup();
    const msh = new T.Mesh(new T.BoxGeometry(2, 1, 1, 4, 2, 2), new T.MeshStandardMaterial({ color: 0x88aa66 }));
    msh.position.set(10, 2, -5);
    msh.rotation.y = 0.65;
    msh.scale.set(1.5, 1.5, 1.5);

    const grpLod = createAssetLod(grp);
    const mshLod = createAssetLod(msh);
    const box0 = new T.Box3().setFromObject(grpLod.bundle.tiers[0]?.object ?? new T.Group());
    const box1 = new T.Box3().setFromObject(grpLod.bundle.tiers[1]?.object ?? new T.Group());
    const box2 = new T.Box3().setFromObject(grpLod.bundle.tiers[2]?.object ?? new T.Group());
    expect(box0.getCenter(new T.Vector3()).distanceTo(box1.getCenter(new T.Vector3()))).toBeLessThan(0.15);
    expect(box0.getCenter(new T.Vector3()).distanceTo(box2.getCenter(new T.Vector3()))).toBeLessThan(0.2);
    expect(grpLod.bundle.boundingSphere.center.distanceTo(mshLod.bundle.boundingSphere.center)).toBeLessThan(1e-3);
    expect(grpLod.bundle.boundingSphere.radius).toBeCloseTo(mshLod.bundle.boundingSphere.radius, 3);

    grpLod.bundle.dispose();
    mshLod.bundle.dispose();
    scaledCube.geometry.dispose();
    scaledCube.material.dispose();
    msh.geometry.dispose();
    msh.material.dispose();
  });

  it('H2: catches non-extreme small omitted parts in large meshes, tail triangles, and empty-vs-non-empty inputs', () => {
    // Two dense wings at x = ±12 (3,000+ verts) plus a small 8-vert cube at the non-extreme origin (0,0,0).
    const wingL = new T.SphereGeometry(2, 32, 24).translate(-12, 0, 0);
    const wingR = new T.SphereGeometry(2, 32, 24).translate(12, 0, 0);
    const midBox = new T.BoxGeometry(0.6, 0.6, 0.6);
    const fullGeo = mergeGeos([wingL, wingR, midBox]);
    const omittedGeo = mergeGeos([wingL, wingR]);
    const err = estimateSymmetricSurfaceError(fullGeo, omittedGeo, 128);
    expect(err).toBeGreaterThan(9);

    // Empty geometry vs non-empty geometry reports bounding diagonal (never 0).
    const empty = new T.BufferGeometry();
    empty.setAttribute('position', new T.BufferAttribute(new Float32Array(0), 3));
    expect(estimateSymmetricSurfaceError(midBox, empty)).toBeGreaterThan(0.9);
    expect(estimateSymmetricSurfaceError(empty, midBox)).toBeGreaterThan(0.9);

    wingL.dispose();
    wingR.dispose();
    midBox.dispose();
    fullGeo.dispose();
    omittedGeo.dispose();
    empty.dispose();
  });

  it('M1 + M5: preserves LOD1 emissive bucket in SceneBatchManager and computes posed SkinnedMesh bounds', () => {
    // M1: Emissive lamp keeps emissiveGeoId >= 0 across BOTH LOD0 and LOD1 when registered in SceneBatchManager.
    const lamp = new T.Mesh(
      new T.SphereGeometry(0.6, 18, 12),
      new T.MeshStandardMaterial({ color: 0x222222, emissive: 0xff5522, emissiveIntensity: 1.6 }),
    );
    const batch = new SceneBatchManager({ useShadowProxy: false });
    const reg = batch.registerAsset('lamp', lamp);
    expect(reg.tiers[0]?.emissiveGeoId ?? -1).toBeGreaterThanOrEqual(0);
    expect(reg.tiers[1]?.emissiveGeoId ?? -1).toBeGreaterThanOrEqual(0);
    batch.dispose();
    lamp.geometry.dispose();
    lamp.material.dispose();

    // M5: Posed SkinnedMesh bundle bounds reflect posed world X (~10.5), not bind pose (~0.5).
    const skinGeo = new T.BoxGeometry(1, 1, 1);
    const vCount = (skinGeo.getAttribute('position') as T.BufferAttribute).count;
    skinGeo.setAttribute('skinIndex', new T.Uint16BufferAttribute(new Uint16Array(vCount * 4), 4));
    const weights = new Float32Array(vCount * 4);
    for (let i = 0; i < vCount; i++) weights[i * 4] = 1;
    skinGeo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
    const bone = new T.Bone();
    const skinned = new T.SkinnedMesh(skinGeo, new T.MeshStandardMaterial({ color: 0x6699bb }));
    skinned.add(bone);
    skinned.bind(new T.Skeleton([bone]));
    bone.position.set(10, 0, 0);
    skinned.updateMatrixWorld(true);

    const skinBundle = buildAssetLodBundle(skinned, { includeShadowProxy: false });
    expect(skinBundle.boundingBox.max.x).toBeGreaterThan(10.4);
    expect(skinBundle.boundingSphere.center.x).toBeGreaterThan(9.5);
    skinBundle.dispose();
    skinGeo.dispose();
    skinned.material.dispose();
  });

  it('M2 + M3: interpolates smooth UVs without tearing after QEM collapse and respects maxErrorMeters inside hollow shells', () => {
    // M2: Smoothly UV-mapped plane maintains linear UV correlation and welded interior vertices after collapse.
    const plane = new T.PlaneGeometry(4, 4, 8, 8);
    const res = simplifyGeometry(plane, { targetRatio: 0.3, preserveBoundaries: true });
    const pos = res.geometry.getAttribute('position') as T.BufferAttribute;
    const uv = res.geometry.getAttribute('uv') as T.BufferAttribute;
    const seenPos = new Map<string, number>();
    let maxUvDrift = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const key = `${x.toFixed(4)},${y.toFixed(4)}`;
      seenPos.set(key, (seenPos.get(key) ?? 0) + 1);
      const expU = (x + 2) / 4;
      const expV = (y + 2) / 4;
      maxUvDrift = Math.max(maxUvDrift, Math.abs(uv.getX(i) - expU), Math.abs(uv.getY(i) - expV));
    }
    expect(maxUvDrift).toBeLessThan(0.02);
    expect(Math.max(...seenPos.values())).toBe(1);
    plane.dispose();
    res.geometry.dispose();

    // M3: Small 0.1m cube inside a 10m hollow box has AABB separation 0 but surface distance 4.95m -> NOT pruned under cap 0.5m.
    const outer = new T.BoxGeometry(10, 10, 10);
    const inner = new T.BoxGeometry(0.1, 0.1, 0.1);
    const nested = mergeGeos([outer, inner]);
    const capped = simplifyGeometry(nested, {
      targetTriangles: 12,
      minTriangles: 12,
      pruneSmallComponents: true,
      maxErrorMeters: 0.5,
    });
    expect(capped.outputTriangles).toBeGreaterThan(12);
    outer.dispose();
    inner.dispose();
    nested.dispose();
    capped.geometry.dispose();
  });

  it('M4 + M6 + Lows: enforces monotonic minScreenPx, disposes empty/invalidated HLODs, validates controller bounds atomically, and drops stale export lods on hide', () => {
    // M6: Coarse tier with minScreenPx: 100 culls (-1) at 10px instead of promoting to LOD0.
    const twoTier = [{ errorMeters: 0 }, { errorMeters: 0.01, minScreenPx: 100 }];
    expect(selectLodLevel(twoTier, 5, 50, 1000, -1, { maxErrorPx: 100, hysteresis: 0, cullBelowPx: 1 })).toBe(1);
    expect(selectLodLevel(twoTier, 5, 1000, 1000, -1, { maxErrorPx: 100, hysteresis: 0, cullBelowPx: 1 })).toBe(-1);

    // Atomic validation on registerObject / updateObjectBounds leaves state intact when throwing RangeError.
    const ctrl = new SceneLodController({ cellSize: 32, hlodMaxErrorPx: 25, cullBelowPx: 1 });
    expect(() => ctrl.registerObject({
      center: new T.Vector3(Number.NaN, 0, 0),
      radius: 1,
      tiers: [{ errorMeters: 0, triangles: 10 }],
      onStateChange: () => {},
    })).toThrow(RangeError);
    const cam = new T.PerspectiveCamera(45, 16 / 9, 0.5, 2000);
    cam.position.set(0, 20, 0);
    cam.lookAt(0, 0, -400);
    expect(ctrl.update(cam, 900).totalObjects).toBe(0);

    const hValid = ctrl.registerObject({
      center: new T.Vector3(0, 0, -50),
      radius: 2,
      tiers: [{ errorMeters: 0, triangles: 10 }],
      onStateChange: () => {},
    });
    expect(() => ctrl.updateObjectBounds(hValid, new T.Vector3(Infinity, 0, 0), 2)).toThrow(RangeError);
    expect(ctrl.update(cam, 900).visibleObjects).toBe(1);

    // Cell-block HLOD branch (16 items with targetTriangles: 48 < 16*12) collapses far and zero-member clusters dispose cleanly.
    const boxMesh = new T.Mesh(new T.BoxGeometry(2, 2, 2), new T.MeshStandardMaterial({ color: 0x7799aa }));
    const blockHandles: number[] = [];
    const blockItems: { object: T.Object3D; matrix: T.Matrix4 }[] = [];
    for (let i = 0; i < 16; i++) {
      const m = new T.Matrix4().makeTranslation((i % 4) * 3 - 4.5, 0, -400 - Math.floor(i / 4) * 3);
      blockItems.push({ object: boxMesh, matrix: m });
      blockHandles.push(ctrl.registerObject({
        center: new T.Vector3((i % 4) * 3 - 4.5, 0, -400 - Math.floor(i / 4) * 3),
        radius: 1.8,
        tiers: [{ errorMeters: 0, triangles: 12 }],
        onStateChange: () => {},
      }));
    }
    const cellHlod = buildHlodCluster(blockItems, { name: 'CellBlock', targetTriangles: 48 });
    expect(cellHlod.outputTriangles).toBeLessThanOrEqual(48);
    ctrl.registerHlodCluster(cellHlod, blockHandles, { maxErrorPx: 30 });
    expect(ctrl.update(cam, 900).hlodActiveClusters).toBe(1);

    const orphanHlod = buildHlodCluster([{ object: boxMesh, matrix: new T.Matrix4() }], { targetTriangles: 12 });
    let orphanDisposed = 0;
    orphanHlod.mesh.geometry.addEventListener('dispose', () => { orphanDisposed++; });
    ctrl.registerHlodCluster(orphanHlod, []);
    ctrl.dispose();
    expect(orphanDisposed).toBe(1);
    boxMesh.geometry.dispose();
    boxMesh.material.dispose();

    // Export drops stale lods when triangle count changes (e.g. hiding a mesh) even if bounding radius is unchanged.
    const grp = new T.Group();
    const outerMesh = new T.Mesh(new T.BoxGeometry(4, 4, 4), new T.MeshStandardMaterial({ color: 0x888888 }));
    const innerMesh = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xaa6644 }));
    grp.add(outerMesh, innerMesh);
    const snap1 = cloneForExport(grp, { includeLods: true });
    expect(readCapabilities(snap1.root)?.lods?.length).toBe(3);
    const innerClone = snap1.root.children[1];
    if (innerClone) innerClone.visible = false;
    const rewrap = new T.Group();
    rewrap.userData = { ...snap1.root.userData };
    rewrap.add(snap1.root);
    const snap2 = cloneForExport(rewrap);
    expect(readCapabilities(snap2.root)?.lods).toBeUndefined();
    snap2.dispose();
    snap1.dispose();
    outerMesh.geometry.dispose();
    outerMesh.material.dispose();
    innerMesh.geometry.dispose();
    innerMesh.material.dispose();
  });
});
