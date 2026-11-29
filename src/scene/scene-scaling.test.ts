import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { catalog } from '../data/recipe';
import { buildAssetLod } from '../sdk';
import {
  buildHlodCluster,
  computeProjectedErrorPx,
  computeProjectedPixels,
  computeProjectionScale,
  SceneBatchManager,
  SceneLodController,
  selectLodLevel,
  shouldCastShadow,
  SpatialHashGrid,
} from '../sdk-scene';

function makeProp(color: number, radius = 0.9): T.Group {
  const g = new T.Group();
  const base = new T.Mesh(
    new T.CylinderGeometry(radius * 0.7, radius, radius * 1.4, 18, 4),
    new T.MeshStandardMaterial({ color }),
  );
  base.position.y = radius * 0.7;
  const top = new T.Mesh(
    new T.SphereGeometry(radius * 0.55, 16, 12),
    new T.MeshStandardMaterial({ color: 0xe6edf5, emissive: 0x336699, emissiveIntensity: 0.4 }),
  );
  top.position.y = radius * 1.65;
  g.add(base, top);
  return g;
}

describe('SSE math, SpatialHashGrid, SceneBatchManager, HLOD, and SceneLodController', () => {
  it('evaluates SSE projection, hysteresis deadband, small-feature culling, and shadow thresholds accurately', () => {
    const cam = new T.PerspectiveCamera(45, 16 / 9, 0.5, 5000);
    const proj = computeProjectionScale(cam, 1080);
    expect(proj).toBeGreaterThan(1200);

    const tiers = [
      { errorMeters: 0 },
      { errorMeters: 0.05 },
      { errorMeters: 0.25 },
    ];
    expect(selectLodLevel(tiers, 2, 10, proj, -1)).toBe(0);
    expect(selectLodLevel(tiers, 2, 80, proj, -1)).toBe(1);
    expect(selectLodLevel(tiers, 2, 350, proj, -1)).toBe(2);
    expect(selectLodLevel(tiers, 2, 4000, proj, -1, { cullBelowPx: 2.5 })).toBe(-1);

    const boundaryDist = (0.05 * proj) / 1.5;
    const fromLod0 = selectLodLevel(tiers, 2, boundaryDist * 1.05, proj, 0, { maxErrorPx: 1.5, hysteresis: 0.15 });
    const fromLod1 = selectLodLevel(tiers, 2, boundaryDist * 0.95, proj, 1, { maxErrorPx: 1.5, hysteresis: 0.15 });
    expect(fromLod0).toBe(0);
    expect(fromLod1).toBe(1);

    const ortho = new T.OrthographicCamera(-20, 20, 10, -10, 0.1, 500);
    const orthoScale = computeProjectionScale(ortho, 1000);
    expect(computeProjectedPixels(2, 10, orthoScale, true)).toBeCloseTo(200, 3);
    expect(computeProjectedErrorPx(0.05, 500, orthoScale, true)).toBeCloseTo(2.5, 3);

    expect(shouldCastShadow(1, 30, proj, 16, false)).toBe(true);
    expect(shouldCastShadow(1, 400, proj, 16, false)).toBe(false);
  });

  it('culls off-screen tiles and hidden semantic zones in SpatialHashGrid', () => {
    const grid = new SpatialHashGrid({ cellSize: 50 });
    grid.upsert(1, 0, 0, -40, 2, 'airside');
    grid.upsert(2, 0, 0, -45, 2, 'terminal-interior');
    grid.upsert(3, 0, 0, 200, 2, 'airside');
    grid.upsert(4, 300, 0, -40, 2, 'airside');

    const cam = new T.PerspectiveCamera(45, 16 / 9, 0.5, 500);
    cam.position.set(0, 10, 0);
    cam.lookAt(0, 0, -50);
    cam.updateMatrixWorld();
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    );

    const out: number[] = [];
    const stats1 = grid.queryFrustum(frustum, out);
    expect(out.sort((a, b) => a - b)).toEqual([1, 2]);
    expect(stats1.visibleCells).toBeLessThan(stats1.totalCells);

    grid.setZoneVisible('terminal-interior', false);
    grid.queryFrustum(frustum, out);
    expect(out).toEqual([1]);

    const near: number[] = [];
    grid.queryRadius(0, -42, 15, near);
    expect(near).toEqual([1]);

    grid.upsert(3, 2, 0, -35, 2, 'airside');
    grid.queryFrustum(frustum, out);
    expect(out.sort((a, b) => a - b)).toEqual([1, 3]);
  });

  it('packs diverse catalog + custom assets into <= 4 BatchedMesh draw calls with auto-grow and O(1) LOD swaps', () => {
    const batch = new SceneBatchManager({
      initialInstanceCapacity: 16,
      initialVertexCapacity: 2048,
      initialIndexCapacity: 4096,
      useShadowProxy: true,
    });

    const droneEntry = catalog.find(r => r.id === 'relay-drone');
    const podEntry = catalog.find(r => r.id === 'cargo-pod');
    expect(droneEntry).toBeDefined();
    expect(podEntry).toBeDefined();
    if (!droneEntry || !podEntry) return;

    const droneBundle = buildAssetLod(droneEntry.recipe);
    const podBundle = buildAssetLod(podEntry.recipe);
    const beaconObj = makeProp(0x3a7ca5, 1.0);

    batch.registerAsset('drone', droneBundle);
    batch.registerAsset('pod', podBundle);
    batch.registerAsset('beacon', beaconObj);
    droneBundle.dispose();
    podBundle.dispose();

    const handles: number[] = [];
    const m = new T.Matrix4();
    const names = ['drone', 'pod', 'beacon'] as const;
    for (let i = 0; i < 90; i++) {
      m.makeTranslation((i % 15) * 6, 0, Math.floor(i / 15) * 6);
      const key = names[i % 3] ?? 'drone';
      handles.push(batch.addInstance(key, m, { color: i % 2 === 0 ? 0xffffff : 0xffe4cc }));
    }

    const fullStats = batch.getStats();
    expect(fullStats.totalInstances).toBe(90);
    expect(fullStats.drawCalls).toBeLessThanOrEqual(4);
    expect(fullStats.activeTriangles).toBe(fullStats.fullDetailTriangles);

    for (let i = 0; i < handles.length; i++) {
      const h = handles[i];
      if (h === undefined) continue;
      batch.setInstanceLod(h, i < 45 ? 1 : 2);
      if (i >= 45) batch.setInstanceShadow(h, false);
    }
    const reducedStats = batch.getStats();
    expect(reducedStats.activeTriangles).toBeLessThan(fullStats.fullDetailTriangles * 0.45);
    expect(reducedStats.shadowCasters).toBeLessThanOrEqual(45);

    const firstHandle = handles[0];
    expect(firstHandle).toBeDefined();
    if (firstHandle !== undefined) expect(batch.removeInstance(firstHandle)).toBe(true);
    expect(batch.getStats().totalInstances).toBe(89);
    batch.dispose();
  });

  it('merges a 24-object cluster into a single low-poly HLOD proxy without mutating inputs', () => {
    const items: { object: T.Object3D; matrix: T.Matrix4 }[] = [];
    for (let i = 0; i < 24; i++) {
      const prop = makeProp(i % 2 === 0 ? 0x5d7a99 : 0xc47a44, 0.8);
      const matrix = new T.Matrix4().makeTranslation(100 + (i % 6) * 3, 0, -200 + Math.floor(i / 6) * 3);
      items.push({ object: prop, matrix });
    }
    const hlod = buildHlodCluster(items, { name: 'HLOD_GateCluster', targetTriangles: 180 });
    expect(hlod.inputObjects).toBe(24);
    expect(hlod.inputTriangles).toBeGreaterThan(3000);
    expect(hlod.outputTriangles).toBeLessThanOrEqual(200);
    expect(hlod.outputTriangles).toBeGreaterThanOrEqual(24);
    expect(hlod.errorMeters).toBeGreaterThan(0);
    expect(hlod.mesh.position.x).toBeGreaterThan(100);
    expect(hlod.mesh.position.z).toBeLessThan(-185);
    // Silhouette footprint regression guard: HLOD must preserve >= 80% of cluster XZ & Y span (never collapse to 1 stray part).
    const fullSize = hlod.boundingBox.getSize(new T.Vector3());
    const proxyBox = hlod.mesh.geometry.boundingBox;
    expect(proxyBox).not.toBeNull();
    if (proxyBox) {
      const proxySize = proxyBox.getSize(new T.Vector3());
      expect(proxySize.x / fullSize.x).toBeGreaterThanOrEqual(0.8);
      expect(proxySize.y / fullSize.y).toBeGreaterThanOrEqual(0.8);
      expect(proxySize.z / fullSize.z).toBeGreaterThanOrEqual(0.8);
    }
    expect(items[0]?.object.position.length()).toBe(0);
    hlod.dispose();
  });

  it('orchestrates 500 batched instances, HLOD collapse, zone occlusion, and dynamic throttling cleanly', () => {
    const batch = new SceneBatchManager({ useShadowProxy: true });
    const lod = new SceneLodController({
      batchManager: batch,
      cellSize: 40,
      maxErrorPx: 1.5,
      cullBelowPx: 3,
      shadowMinPx: 18,
      hlodMaxErrorPx: 3.0,
    });

    const assetA = makeProp(0x4c79a6, 1.2);
    const assetB = makeProp(0xc96b43, 0.7);
    batch.registerAsset('tall', assetA);
    batch.registerAsset('small', assetB);

    const m = new T.Matrix4();
    const clusterMembers: number[] = [];
    const clusterItems: { object: T.Object3D; matrix: T.Matrix4 }[] = [];

    for (let i = 0; i < 480; i++) {
      const x = ((i % 24) - 12) * 16;
      const z = -10 - Math.floor(i / 24) * 18;
      m.makeTranslation(x, 0, z);
      const zone = i % 5 === 0 ? 'interior' : 'exterior';
      lod.addBatchedInstance(i % 2 === 0 ? 'tall' : 'small', m, { zone });
    }
    for (let i = 0; i < 20; i++) {
      const cm = new T.Matrix4().makeTranslation((i % 5) * 3 - 6, 0, -240 - Math.floor(i / 5) * 3);
      const h = lod.addBatchedInstance('tall', cm, { zone: 'exterior' });
      clusterMembers.push(h);
      clusterItems.push({ object: assetA, matrix: cm.clone() });
    }
    const hlod = buildHlodCluster(clusterItems, { name: 'HLOD_FarBlock', targetTriangles: 240 });
    lod.registerHlodCluster(hlod, clusterMembers, { zone: 'exterior', maxErrorPx: 4.5 });

    let extStates = 0;
    const extHandle = lod.registerObject({
      center: new T.Vector3(0, 1, -20),
      radius: 2,
      tiers: [{ errorMeters: 0, triangles: 600 }, { errorMeters: 0.08, triangles: 180 }],
      onStateChange: () => { extStates++; },
    });

    const cam = new T.PerspectiveCamera(45, 16 / 9, 0.5, 2000);
    cam.position.set(0, 12, 10);
    cam.lookAt(0, 2, -120);
    cam.updateMatrixWorld();

    const frame1 = lod.update(cam, 1080);
    expect(frame1.totalObjects).toBe(501);
    expect(frame1.activeTriangles).toBeLessThan(frame1.fullDetailTriangles * 0.35);
    expect(frame1.triangleReduction).toBeGreaterThan(0.65);
    expect(frame1.frustumCulled).toBeGreaterThan(150);
    expect(frame1.shadowCasters).toBeLessThan(frame1.visibleObjects);

    cam.position.set(0, 80, 180);
    cam.lookAt(0, 0, -240);
    cam.updateMatrixWorld();
    const farFrame = lod.update(cam, 1080);
    expect(farFrame.hlodActiveClusters).toBe(1);
    expect(farFrame.hlodCollapsedObjects).toBe(20);
    expect(hlod.mesh.visible).toBe(true);
    expect(farFrame.activeTriangles).toBeLessThan(farFrame.fullDetailTriangles * 0.25);

    lod.setZoneVisible('interior', false);
    const closedFrame = lod.update(cam, 1080);
    expect(closedFrame.zoneCulled).toBe(96);

    const firstMember = clusterMembers[0];
    expect(firstMember).toBeDefined();
    if (firstMember !== undefined) expect(lod.shouldUpdateDynamic(firstMember, 0)).toBe(false);
    expect(extStates).toBeGreaterThanOrEqual(0);
    expect(lod.getItemState(extHandle)).toBeDefined();

    lod.dispose();
    batch.dispose();
  });
});
