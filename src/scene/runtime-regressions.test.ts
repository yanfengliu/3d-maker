import * as T from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildHlodCluster,
  computeProjectionScale,
  createAssetLod,
  SceneBatchManager,
  SceneLodController,
  selectLodLevel,
  SpatialHashGrid,
} from '../sdk-scene';

function makeSphereMesh(radius = 1, color = 0x5588bb): T.Mesh {
  return new T.Mesh(
    new T.SphereGeometry(radius, 20, 14),
    new T.MeshStandardMaterial({ color }),
  );
}

describe('Round 0 runtime, BatchedMesh, SSE, SpatialHashGrid, and HLOD lifecycle regressions', () => {
  it('updates BatchedMesh draw ranges on LOD swap even when perObjectFrustumCulled=false and sortObjects=false', () => {
    const batch = new SceneBatchManager({
      useShadowProxy: false,
      perObjectFrustumCulled: false,
      sortObjects: false,
    });
    const mesh = makeSphereMesh(1.5);
    batch.registerAsset('ball', mesh);
    const h = batch.addInstance('ball', new T.Matrix4().makeTranslation(0, 0, -10));

    const opaque = batch.group.children[0] as T.BatchedMesh & { _multiDrawCounts?: Int32Array };
    const cam = new T.PerspectiveCamera(45, 16 / 9, 0.5, 500);
    cam.position.set(0, 0, 0);
    cam.lookAt(0, 0, -10);
    cam.updateMatrixWorld();

    const fakeRenderer = null as unknown as T.WebGLRenderer;
    const fakeGroup = null as unknown as T.Group;
    opaque.onBeforeRender(fakeRenderer, new T.Scene(), cam, opaque.geometry, opaque.material, fakeGroup);
    const countLod0 = opaque._multiDrawCounts?.[0] ?? 0;
    expect(countLod0).toBeGreaterThan(600);

    batch.setInstanceLod(h, 2);
    opaque.onBeforeRender(fakeRenderer, new T.Scene(), cam, opaque.geometry, opaque.material, fakeGroup);
    const countLod2 = opaque._multiDrawCounts?.[0] ?? 0;
    expect(countLod2).toBeGreaterThan(0);
    expect(countLod2).toBeLessThan(countLod0 * 0.4);

    batch.dispose();
    mesh.geometry.dispose();
    (mesh.material as T.Material).dispose();
  });

  it('bakes inactive tiers of a previously rendered THREE.LOD bundle and preserves shadow/drawCall/emissive/mirrored invariants', () => {
    const mesh = makeSphereMesh(1.5);
    const { lod, bundle } = createAssetLod(mesh);
    const farCam = new T.PerspectiveCamera(45, 16 / 9, 0.5, 2000);
    farCam.position.set(0, 0, 900);
    farCam.updateMatrixWorld();
    lod.update(farCam);
    expect(bundle.tiers[0]?.object.visible).toBe(false);

    const batch = new SceneBatchManager({ useShadowProxy: true });
    const reg = batch.registerAsset('farBall', bundle);
    expect(reg.tiers[0]?.triangles ?? 0).toBeGreaterThan(200);
    expect(reg.tiers[1]?.triangles ?? 0).toBeGreaterThan(0);
    expect(reg.tiers[2]?.triangles ?? 0).toBeGreaterThan(0);

    // Mirrored matrices throw RangeError on addInstance and setInstanceTransform.
    expect(() => batch.addInstance('farBall', new T.Matrix4().makeScale(-1, 1, 1))).toThrow(RangeError);
    const h = batch.addInstance('farBall', new T.Matrix4());
    expect(() => batch.setInstanceTransform(h, new T.Matrix4().makeScale(1, -1, 1))).toThrow(RangeError);

    // Hide/show restores desired shadow casting and hiding everything drops drawCalls to 0.
    expect(batch.getInstanceInfo(h)?.shadowCasting).toBe(true);
    batch.setInstanceVisible(h, false);
    expect(batch.getInstanceInfo(h)?.shadowCasting).toBe(false);
    expect(batch.getStats().drawCalls).toBe(0);
    batch.setInstanceVisible(h, true);
    expect(batch.getInstanceInfo(h)?.shadowCasting).toBe(true);

    // Dispose empties batch.group so no disposed BatchedMesh remains attached to scene graph.
    batch.dispose();
    expect(batch.group.children.length).toBe(0);

    // useShadowProxy: false reports accurate shadowCasters for visible opaque instances.
    const noProxy = new SceneBatchManager({ useShadowProxy: false });
    noProxy.registerAsset('farBall', bundle);
    noProxy.addInstance('farBall', new T.Matrix4());
    expect(noProxy.getStats().shadowCasters).toBe(1);
    noProxy.dispose();

    // Emissive bucket uses MeshBasicMaterial so colored lights preserve RGB tint cleanly.
    const lamp = new T.Mesh(
      new T.BoxGeometry(0.5, 0.5, 0.5),
      new T.MeshStandardMaterial({ color: 0x222222, emissive: 0xff3311, emissiveIntensity: 1.5 }),
    );
    const emBatch = new SceneBatchManager({ useShadowProxy: false });
    emBatch.registerAsset('lamp', lamp);
    const emMesh = emBatch.group.children.find(c => c.name === 'Batch_Emissive') as T.BatchedMesh | undefined;
    expect(emMesh?.material).toBeInstanceOf(T.MeshBasicMaterial);
    emBatch.dispose();
    lamp.geometry.dispose();
    lamp.material.dispose();

    bundle.dispose();
    mesh.geometry.dispose();
    (mesh.material as T.Material).dispose();
  });

  it('enforces minScreenPx minimum polarity, camera.view offset, off-axis forward depth, reversed-Z frustum, and batch.group translation', () => {
    const tiers = [
      { errorMeters: 0, minScreenPx: 120 },
      { errorMeters: 0.05, minScreenPx: 40 },
      { errorMeters: 0.25, minScreenPx: 8 },
    ];
    // Monotonic minScreenPx: shrinks step coarser or cull, never promoting to finer LOD as objects get smaller.
    expect(selectLodLevel(tiers, 5, 50, 1000, -1, { maxErrorPx: 0.1, hysteresis: 0, cullBelowPx: 1 })).toBe(0);
    expect(selectLodLevel(tiers, 5, 125, 1000, -1, { maxErrorPx: 0.1, hysteresis: 0, cullBelowPx: 1 })).toBe(1);
    expect(selectLodLevel(tiers, 5, 500, 1000, -1, { maxErrorPx: 0.1, hysteresis: 0, cullBelowPx: 1 })).toBe(2);
    expect(selectLodLevel(tiers, 5, 2500, 1000, -1, { maxErrorPx: 0.1, hysteresis: 0, cullBelowPx: 1 })).toBe(-1);

    // Half-height camera.view sub-window doubles projection scale.
    const cam = new T.PerspectiveCamera(45, 16 / 9, 0.5, 500);
    const fullScale = computeProjectionScale(cam, 900);
    cam.setViewOffset(1600, 900, 0, 0, 1600, 450);
    const halfScale = computeProjectionScale(cam, 900);
    expect(halfScale / fullScale).toBeCloseTo(2, 3);
    cam.clearViewOffset();

    // Off-axis perspective object near side of frustum uses forward depth (not inflated radial distance).
    const ctrl = new SceneLodController({ cullBelowPx: 20, hysteresis: 0, maxErrorPx: 1.5 });
    const wideCam = new T.PerspectiveCamera(90, 2, 0.5, 500);
    wideCam.position.set(0, 0, 0);
    wideCam.lookAt(0, 0, -100);
    wideCam.updateMatrixWorld();
    // At z = -100, x = 180 (inside 2:1 90-deg frustum), radius 3 -> forward proj = 6/100*500 = 30px >= 20px, radial proj = 6/206*500 = 14.5px < 20px.
    const sideH = ctrl.registerObject({
      center: new T.Vector3(180, 0, -100),
      radius: 3,
      tiers: [{ errorMeters: 0, triangles: 100 }],
      onStateChange: () => {},
    });
    const sideStats = ctrl.update(wideCam, 1000);
    expect(sideStats.visibleObjects).toBe(1);
    expect(ctrl.getItemState(sideH)?.visible).toBe(true);

    // updateObjectBounds() with worldScale rescales SSE tier error so enlarged object refines to LOD0.
    const scaledH = ctrl.registerObject({
      center: new T.Vector3(0, 0, -50),
      radius: 1,
      tiers: [{ errorMeters: 0, triangles: 200 }, { errorMeters: 0.05, triangles: 40 }],
      onStateChange: () => {},
    });
    ctrl.update(wideCam, 1000);
    expect(ctrl.getItemState(scaledH)?.lodLevel).toBe(1);
    ctrl.updateObjectBounds(scaledH, new T.Vector3(0, 0, -50), 10, 10);
    ctrl.update(wideCam, 1000);
    expect(ctrl.getItemState(scaledH)?.lodLevel).toBe(0);

    // Reversed-Z camera with far = 100 culls object at z = -200.
    const revCam = new T.PerspectiveCamera(45, 16 / 9, 1, 100);
    revCam.projectionMatrix.makePerspective(-0.5, 0.5, 0.5, -0.5, 1, 100, T.WebGPUCoordinateSystem, true);
    revCam.position.set(0, 0, 0);
    revCam.lookAt(0, 0, -50);
    const revCtrl = new SceneLodController({ cullBelowPx: 1 });
    revCtrl.registerObject({
      center: new T.Vector3(0, 0, -200),
      radius: 5,
      tiers: [{ errorMeters: 0, triangles: 50 }],
      onStateChange: () => {},
    });
    expect(revCtrl.update(revCam, 900).visibleObjects).toBe(0);

    // Translating batch.group and camera together keeps instance visible; updateObjectBounds worldScale rescales SSE.
    const batch = new SceneBatchManager({ useShadowProxy: false });
    const cube = new T.Mesh(new T.BoxGeometry(2, 2, 2), new T.MeshStandardMaterial({ color: 0x6688aa }));
    batch.registerAsset('cube', cube);
    const movedCtrl = new SceneLodController({ batchManager: batch, cullBelowPx: 1 });
    movedCtrl.addBatchedInstance('cube', new T.Matrix4().makeTranslation(0, 0, -20));
    batch.group.position.set(100, 0, 0);
    const movedCam = new T.PerspectiveCamera(45, 16 / 9, 0.5, 500);
    movedCam.position.set(100, 0, 0);
    movedCam.lookAt(100, 0, -20);
    expect(movedCtrl.update(movedCam, 900).visibleObjects).toBe(1);

    // Disposing controller removes its spawned instances from shared batchManager.
    movedCtrl.dispose();
    expect(batch.getStats().totalInstances).toBe(0);
    batch.dispose();
    cube.geometry.dispose();
    cube.material.dispose();
    ctrl.dispose();
    revCtrl.dispose();
  });

  it('guards SpatialHashGrid against non-finite bounds, oversized cell blowup, and stale hidden zones on clear()', () => {
    const grid = new SpatialHashGrid({ cellSize: 4 });
    expect(() => { grid.upsert(1, Infinity, 0, 0, 1); }).toThrow(RangeError);
    expect(() => { grid.upsert(2, 0, 0, 0, Number.NaN); }).toThrow(RangeError);

    grid.upsert(10, 0, 0, -50, 256, 'airside');
    expect(grid.cellCount).toBe(0);
    expect(grid.size).toBe(1);

    const cam = new T.PerspectiveCamera(45, 16 / 9, 0.5, 1000);
    cam.position.set(0, 10, 20);
    cam.lookAt(0, 0, -50);
    cam.updateMatrixWorld();
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    );
    const out: number[] = [];
    grid.queryFrustum(frustum, out);
    expect(out).toEqual([10]);

    grid.setZoneVisible('airside', false);
    grid.clear();
    expect(grid.isZoneVisible('airside')).toBe(true);
    grid.upsert(11, 0, 0, -50, 2, 'airside');
    grid.queryFrustum(frustum, out);
    expect(out).toEqual([11]);
  });

  it('tracks HLOD removal, member detachment on move, mixed-zone visibility, overlapping dedup, and zero grid work while collapsed', () => {
    const batch = new SceneBatchManager({ useShadowProxy: false });
    const mesh = makeSphereMesh(1.5);
    batch.registerAsset('prop', mesh);
    const ctrl = new SceneLodController({ batchManager: batch, cellSize: 32, hlodMaxErrorPx: 8, cullBelowPx: 1 });

    const m1 = new T.Matrix4().makeTranslation(-3, 0, -300);
    const m2 = new T.Matrix4().makeTranslation(3, 0, -300);
    const h1 = ctrl.addBatchedInstance('prop', m1, { zone: 'exterior' });
    const h2 = ctrl.addBatchedInstance('prop', m2, { zone: 'interior' });

    const hlodA = buildHlodCluster(
      [{ object: mesh, matrix: m1 }, { object: mesh, matrix: m2 }],
      { name: 'HLOD_A', targetTriangles: 48 },
    );
    const hlodB = buildHlodCluster(
      [{ object: mesh, matrix: m1 }, { object: mesh, matrix: m2 }],
      { name: 'HLOD_B', targetTriangles: 48 },
    );
    ctrl.registerHlodCluster(hlodA, [h1, h2], { zone: 'exterior', maxErrorPx: 12 });
    ctrl.registerHlodCluster(hlodB, [h1, h2], { zone: 'exterior', maxErrorPx: 12 });

    const cam = new T.PerspectiveCamera(45, 16 / 9, 0.5, 1000);
    cam.position.set(0, 10, 0);
    cam.lookAt(0, 0, -300);

    // Overlapping clusters deduplicate collapsed objects (2, not 4) and remove collapsed members from SpatialHashGrid.
    const collapsed = ctrl.update(cam, 900);
    expect(collapsed.hlodActiveClusters).toBe(2);
    expect(collapsed.hlodCollapsedObjects).toBe(2);
    expect(ctrl.grid.size).toBe(0);

    // Hiding one member's zone expands the mixed-zone cluster so the hidden member is never rendered via proxy.
    ctrl.setZoneVisible('interior', false);
    const mixed = ctrl.update(cam, 900);
    expect(mixed.hlodActiveClusters).toBe(0);
    expect(mixed.visibleObjects).toBe(1);
    expect(ctrl.getItemState(h1)?.visible).toBe(true);
    expect(ctrl.getItemState(h2)?.visible).toBe(false);
    ctrl.setZoneVisible('interior', true);
    ctrl.update(cam, 900);

    // Moving h1 outside its cluster immediately invalidates stale baked proxies so no ghost of h1 renders while h2 expands live.
    ctrl.updateBatchedTransform(h1, new T.Matrix4().makeTranslation(0, 8, -15));
    const moved = ctrl.update(cam, 900);
    expect(ctrl.getItemState(h1)?.visible).toBe(true);
    expect(ctrl.getItemState(h2)?.visible).toBe(true);
    expect(moved.hlodActiveClusters).toBe(0);
    expect(moved.hlodCollapsedObjects).toBe(0);
    expect(hlodA.mesh.visible).toBe(false);
    expect(hlodB.mesh.visible).toBe(false);

    // Removing all remaining members leaves zero objects and zero active HLOD proxies.
    ctrl.remove(h1);
    ctrl.remove(h2);
    const empty = ctrl.update(cam, 900);
    expect(empty.totalObjects).toBe(0);
    expect(empty.hlodActiveClusters).toBe(0);
    expect(ctrl.hlodGroup.children.length).toBe(0);

    ctrl.dispose();
    batch.dispose();
    mesh.geometry.dispose();
    (mesh.material as T.Material).dispose();
  });
});
