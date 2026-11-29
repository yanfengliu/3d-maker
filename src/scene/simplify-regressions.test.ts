import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { readCapabilities } from '../capabilities/schema';
import { createAssetLod, optimizeForGame } from '../sdk';
import { buildAssetLodBundle, buildHlodCluster, simplifyGeometry } from '../sdk-scene';
import { cloneForExport } from '../studio/export';
import { bakeObjectToUnifiedGeometry } from './geometry-normalize';
import { estimateSymmetricSurfaceError } from './surface-error';

async function exportGlbNode(root: T.Object3D): Promise<ArrayBuffer> {
  const g = globalThis as { FileReader?: unknown };
  const prevReader = g.FileReader;
  if (typeof prevReader === 'undefined') {
    class NodeFileReader {
      result: ArrayBuffer | null = null;
      onloadend: (() => void) | null = null;
      onerror: ((err: unknown) => void) | null = null;
      readAsArrayBuffer(blob: Blob): void {
        void blob.arrayBuffer().then(
          buf => {
            this.result = buf;
            this.onloadend?.();
          },
          (err: unknown) => {
            this.onerror?.(err);
          },
        );
      }
    }
    g.FileReader = NodeFileReader;
  }
  try {
    const out = await new GLTFExporter().parseAsync(root, { binary: true });
    return out as ArrayBuffer;
  } finally {
    if (prevReader === undefined) delete g.FileReader;
    else g.FileReader = prevReader;
  }
}

function mergePositionGeos(geos: T.BufferGeometry[]): T.BufferGeometry {
  const nonIdx = geos.map(g => (g.index ? g.toNonIndexed() : g.clone()));
  const totalVerts = nonIdx.reduce((sum, g) => sum + (g.getAttribute('position') as T.BufferAttribute).count, 0);
  const pos = new Float32Array(totalVerts * 3);
  let off = 0;
  for (const g of nonIdx) {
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

function signedVolume(geo: T.BufferGeometry): number {
  const pos = geo.getAttribute('position') as T.BufferAttribute;
  const idx = geo.getIndex();
  const tris = Math.floor((idx ? idx.count : pos.count) / 3);
  let v6 = 0;
  for (let t = 0; t < tris; t++) {
    const a = idx ? idx.getX(t * 3) : t * 3;
    const b = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const c = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    const ax = pos.getX(a);
    const ay = pos.getY(a);
    const az = pos.getZ(a);
    const bx = pos.getX(b);
    const by = pos.getY(b);
    const bz = pos.getZ(b);
    const cx = pos.getX(c);
    const cy = pos.getY(c);
    const cz = pos.getZ(c);
    v6 += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
  }
  return v6 / 6;
}

describe('Round 0 geometry, QEM, baking, asset-LOD, GLB, and HLOD regressions', () => {
  it('enforces maxErrorMeters: 0 on curved disk boundaries and reports true separation on component pruning', () => {
    const disk = new T.CircleGeometry(1, 64);
    const zeroErr = simplifyGeometry(disk, {
      targetTriangles: 8,
      minTriangles: 8,
      maxErrorMeters: 0,
      preserveBoundaries: true,
    });
    // Center vertex may collapse cleanly to a rim vertex (64 -> 62) with 0 geometric silhouette change, but no curved rim vertex may move.
    expect(zeroErr.outputTriangles).toBeGreaterThanOrEqual(62);
    expect(zeroErr.errorMeters).toBeLessThan(1e-6);
    expect(estimateSymmetricSurfaceError(disk, zeroErr.geometry, 256)).toBeLessThan(1e-6);

    const relaxed = simplifyGeometry(disk, {
      targetTriangles: 8,
      minTriangles: 8,
      preserveBoundaries: true,
    });
    expect(relaxed.outputTriangles).toBeLessThan(64);
    expect(relaxed.errorMeters).toBeGreaterThan(0.03);
    disk.dispose();
    zeroErr.geometry.dispose();
    relaxed.geometry.dispose();

    const mainTet = new T.TetrahedronGeometry(1.5);
    const farCube = new T.BoxGeometry(0.1, 0.1, 0.1).translate(100, 0, 0);
    const combined = mergePositionGeos([mainTet, farCube]);
    const capped = simplifyGeometry(combined, {
      targetTriangles: 4,
      minTriangles: 4,
      pruneSmallComponents: true,
      maxErrorMeters: 1,
    });
    expect(capped.geometry.boundingBox?.max.x ?? 0).toBeGreaterThan(99);
    const pruned = simplifyGeometry(combined, {
      targetTriangles: 4,
      minTriangles: 4,
      pruneSmallComponents: true,
    });
    expect(pruned.outputTriangles).toBe(4);
    expect(pruned.geometry.boundingBox?.max.x ?? 999).toBeLessThan(5);
    expect(pruned.errorMeters).toBeGreaterThan(95);
    mainTet.dispose();
    farCube.dispose();
    combined.dispose();
    capped.geometry.dispose();
    pruned.geometry.dispose();
  });

  it('measures real surface error for semantic LOD omissions and spanning HLOD proxies', () => {
    const bundle = buildAssetLodBundle({
      recipe: { quality: 'hd', detail: true },
      buildRecipe: r => {
        const g = new T.Group();
        g.add(new T.Mesh(new T.BoxGeometry(2, 2, 2), new T.MeshStandardMaterial({ color: 0x6688aa })));
        if (r.quality === 'hd') {
          const far = new T.Mesh(new T.BoxGeometry(0.5, 0.5, 0.5), new T.MeshStandardMaterial({ color: 0xcc5544 }));
          far.position.set(100, 0, 0);
          g.add(far);
        }
        return g;
      },
    });
    expect(bundle.specs[1]?.errorMeters ?? 0).toBeGreaterThan(95);
    bundle.dispose();

    const left = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0x557799 }));
    const right = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xaa6644 }));
    const hlod = buildHlodCluster(
      [
        { object: left, matrix: new T.Matrix4().makeTranslation(0, 0, 0) },
        { object: right, matrix: new T.Matrix4().makeTranslation(100, 0, 0) },
      ],
      { targetTriangles: 12 },
    );
    expect(hlod.errorMeters).toBeGreaterThan(40);
    hlod.dispose();
    left.geometry.dispose();
    left.material.dispose();
    right.geometry.dispose();
    right.material.dispose();
  });

  it('prevents closed tetrahedron collapse/erasure and enforces minTriangles, over-limit continue, and empty degenerate output', () => {
    const t0 = new T.TetrahedronGeometry(1).translate(0, 0, 0);
    const t1 = new T.TetrahedronGeometry(1).translate(4, 0, 0);
    const t2 = new T.TetrahedronGeometry(1).translate(8, 0, 0);
    const threeTets = mergePositionGeos([t0, t1, t2]);
    const r10 = simplifyGeometry(threeTets, { targetTriangles: 10, minTriangles: 4, pruneSmallComponents: false });
    const r8 = simplifyGeometry(threeTets, { targetTriangles: 8, minTriangles: 4, pruneSmallComponents: false });
    expect(r10.outputTriangles).toBe(12);
    expect(r8.outputTriangles).toBe(12);
    t0.dispose();
    t1.dispose();
    t2.dispose();
    threeTets.dispose();
    r10.geometry.dispose();
    r8.geometry.dispose();

    // Over-limit candidate must continue instead of breaking: planar sheet still simplifies next to a tetrahedron under maxErrorMeters: 0.
    const sheet = new T.PlaneGeometry(8, 8, 8, 8);
    const tet = new T.TetrahedronGeometry(1).translate(20, 0, 0);
    const mixed = mergePositionGeos([sheet, tet]);
    const mixedRes = simplifyGeometry(mixed, {
      targetTriangles: 8,
      minTriangles: 8,
      maxErrorMeters: 0,
      pruneSmallComponents: false,
    });
    expect(mixedRes.outputTriangles).toBeLessThan(mixedRes.inputTriangles);
    sheet.dispose();
    tet.dispose();
    mixed.dispose();
    mixedRes.geometry.dispose();

    // minTriangles floor: 13 must never dip to 12.
    const sphere = new T.SphereGeometry(1, 12, 8);
    const floor13 = simplifyGeometry(sphere, { targetTriangles: 13, minTriangles: 13, pruneSmallComponents: false });
    expect(floor13.outputTriangles).toBeGreaterThanOrEqual(13);
    sphere.dispose();
    floor13.geometry.dispose();

    // All-degenerate triangles return 0-tri indexed geometry.
    const degen = new T.BufferGeometry();
    degen.setAttribute('position', new T.BufferAttribute(new Float32Array(45), 3));
    const degenRes = simplifyGeometry(degen, { targetRatio: 0.5 });
    expect(degenRes.outputTriangles).toBe(0);
    expect(degenRes.geometry.getIndex()).not.toBeNull();
    degen.dispose();
    degenRes.geometry.dispose();
  });

  it('preserves UV islands, hard cube normals, multi-material groups, and scales cleanly on high-valence fans', () => {
    // Hard-edged cube keeps orthogonal axis normals (no smooth diagonal averaging).
    const box = new T.BoxGeometry(2, 2, 2, 2, 2, 2);
    const boxRes = simplifyGeometry(box, { targetTriangles: 12, creaseAngleDeg: 45 });
    const norm = boxRes.geometry.getAttribute('normal') as T.BufferAttribute;
    for (let i = 0; i < norm.count; i++) {
      const maxAxis = Math.max(Math.abs(norm.getX(i)), Math.abs(norm.getY(i)), Math.abs(norm.getZ(i)));
      expect(maxAxis).toBeGreaterThan(0.95);
    }
    box.dispose();
    boxRes.geometry.dispose();

    // 6-material box retains valid non-empty material groups after simplification.
    const multi = new T.BoxGeometry(2, 2, 2, 3, 3, 3);
    expect(multi.groups.length).toBe(6);
    const multiRes = simplifyGeometry(multi, { targetRatio: 0.35 });
    expect(multiRes.geometry.groups.length).toBeGreaterThan(0);
    const idxLen = multiRes.geometry.getIndex()?.count ?? 0;
    const sumGroups = multiRes.geometry.groups.reduce((s, g) => s + g.count, 0);
    expect(sumGroups).toBe(idxLen);
    multi.dispose();
    multiRes.geometry.dispose();

    // High-valence 512-triangle planar fan completes cleanly without quadratic heap blowup.
    const fan = new T.CircleGeometry(3, 512);
    const fanRes = simplifyGeometry(fan, { targetTriangles: 32, preserveBoundaries: false });
    expect(fanRes.outputTriangles).toBeLessThanOrEqual(40);
    expect(fanRes.outputTriangles).toBeGreaterThanOrEqual(12);
    fan.dispose();
    fanRes.geometry.dispose();

    // Two-island UV sheet preserves crisp per-island U coordinates without cross-island interpolation.
    const uvSheet = new T.PlaneGeometry(4, 2, 4, 2).toNonIndexed();
    const uvPos = uvSheet.getAttribute('position') as T.BufferAttribute;
    const uvArr = new Float32Array(uvPos.count * 2);
    for (let t = 0; t < uvPos.count; t += 3) {
      const cx = (uvPos.getX(t) + uvPos.getX(t + 1) + uvPos.getX(t + 2)) / 3;
      const uVal = cx < 0 ? 0.1 : 0.9;
      for (let k = 0; k < 3; k++) {
        uvArr[(t + k) * 2] = uVal;
        uvArr[(t + k) * 2 + 1] = 0.5;
      }
    }
    uvSheet.setAttribute('uv', new T.BufferAttribute(uvArr, 2));
    const uvRes = simplifyGeometry(uvSheet, { targetRatio: 0.5, preserveBoundaries: true });
    const outUv = uvRes.geometry.getAttribute('uv') as T.BufferAttribute | undefined;
    const outIdx = uvRes.geometry.getIndex();
    expect(outUv).toBeDefined();
    if (outUv && outIdx) {
      for (let t = 0; t < outIdx.count; t += 3) {
        const u0 = outUv.getX(outIdx.getX(t));
        const u1 = outUv.getX(outIdx.getX(t + 1));
        const u2 = outUv.getX(outIdx.getX(t + 2));
        expect(Math.max(u0, u1, u2) - Math.min(u0, u1, u2)).toBeLessThan(0.15);
      }
    }
    uvSheet.dispose();
    uvRes.geometry.dispose();
  });

  it('preserves posed SkinnedMesh, animated Door targets, drawRange/groups, BatchedMesh live instances, and caller resource ownership', () => {
    // Caller resource ownership: bundle.dispose() must not fire dispose on caller's geometry/material.
    const callerGeo = new T.SphereGeometry(1, 16, 12);
    const callerMat = new T.MeshStandardMaterial({ color: 0x3377aa });
    let geoDisposed = 0;
    let matDisposed = 0;
    callerGeo.addEventListener('dispose', () => { geoDisposed++; });
    callerMat.addEventListener('dispose', () => { matDisposed++; });
    const mesh = new T.Mesh(callerGeo, callerMat);
    const b = buildAssetLodBundle(mesh);
    b.dispose();
    expect(geoDisposed).toBe(0);
    expect(matDisposed).toBe(0);

    // Repeated toThreeLod() preserves first LOD's children and honors writeManifest: false.
    const b2 = buildAssetLodBundle(mesh, { writeManifest: false });
    const lodA = b2.toThreeLod();
    const lodB = b2.toThreeLod();
    expect(lodA.children.length).toBe(3);
    expect(lodB.children.length).toBe(3);
    expect(readCapabilities(lodA)).toBeNull();
    b2.dispose();
    callerGeo.dispose();
    callerMat.dispose();

    // InstancedMesh bundle teardown disposes cloned InstancedMesh GPU attributes without disposing caller mesh.
    const instGeo = new T.BoxGeometry(1, 1, 1);
    const instMat = new T.MeshStandardMaterial({ color: 0x44aa77 });
    const instMesh = new T.InstancedMesh(instGeo, instMat, 2);
    instMesh.setMatrixAt(0, new T.Matrix4().makeTranslation(0, 0, 0));
    instMesh.setMatrixAt(1, new T.Matrix4().makeTranslation(3, 0, 0));
    let callerInstDisposed = 0;
    instMesh.addEventListener('dispose', () => { callerInstDisposed++; });
    const instBundle = buildAssetLodBundle(instMesh);
    let clonedInstDisposed = 0;
    instBundle.tiers[0]?.object.traverse(n => {
      if (n instanceof T.InstancedMesh) n.addEventListener('dispose', () => { clonedInstDisposed++; });
    });
    instBundle.dispose();
    expect(callerInstDisposed).toBe(0);
    expect(clonedInstDisposed).toBe(1);
    instMesh.dispose();
    instGeo.dispose();
    instMat.dispose();

    // Posed SkinnedMesh bakes at posed world X (> 10), not bind pose (0.5).
    const skinGeo = new T.BoxGeometry(1, 1, 1);
    const vCount = (skinGeo.getAttribute('position') as T.BufferAttribute).count;
    skinGeo.setAttribute('skinIndex', new T.Uint16BufferAttribute(new Uint16Array(vCount * 4), 4));
    const weights = new Float32Array(vCount * 4);
    for (let i = 0; i < vCount; i++) weights[i * 4] = 1;
    skinGeo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
    const bone = new T.Bone();
    const skinned = new T.SkinnedMesh(skinGeo, new T.MeshStandardMaterial({ color: 0x7799aa }));
    skinned.add(bone);
    skinned.bind(new T.Skeleton([bone]));
    bone.position.set(10, 0, 0);
    skinned.updateMatrixWorld(true);
    const bakedSkin = bakeObjectToUnifiedGeometry(skinned);
    expect(bakedSkin.opaque).not.toBeNull();
    bakedSkin.opaque?.computeBoundingBox();
    expect(bakedSkin.opaque?.boundingBox?.max.x ?? 0).toBeGreaterThan(10.4);
    bakedSkin.opaque?.dispose();
    skinGeo.dispose();
    skinned.material.dispose();

    // Animated Door node survives createAssetLod with optimizeForGame.
    const doorRoot = new T.Group();
    const frame = new T.Mesh(new T.BoxGeometry(1, 2, 0.2), new T.MeshStandardMaterial({ color: 0x888888 }));
    frame.name = 'Frame';
    const door = new T.Mesh(new T.BoxGeometry(0.9, 1.9, 0.1), new T.MeshStandardMaterial({ color: 0x888888 }));
    door.name = 'Door';
    doorRoot.add(frame, door);
    doorRoot.animations = [new T.AnimationClip('Open', 1, [new T.NumberKeyframeTrack('Door.rotation[y]', [0, 1], [0, 1.2])])];
    const animLod = createAssetLod(doorRoot, { optimizeObject: g => { optimizeForGame(g); } });
    expect(animLod.bundle.tiers[0]?.object.getObjectByName('Door')).toBeDefined();
    animLod.bundle.dispose();
    frame.geometry.dispose();
    frame.material.dispose();
    door.geometry.dispose();
    door.material.dispose();

    // drawRange + multi-material groups split opaque vs transparent accurately.
    const rangedBox = new T.BoxGeometry(1, 1, 1);
    rangedBox.setDrawRange(0, 12);
    const mats = [
      new T.MeshStandardMaterial({ color: 0x888888 }),
      new T.MeshStandardMaterial({ color: 0x88ccff, transparent: true, opacity: 0.4 }),
    ];
    const rangedMesh = new T.Mesh(rangedBox, mats);
    const bakedRanged = bakeObjectToUnifiedGeometry(rangedMesh);
    expect(Math.floor((bakedRanged.opaque?.getIndex()?.count ?? 0) / 3)).toBe(2);
    expect(Math.floor((bakedRanged.transparent?.getIndex()?.count ?? 0) / 3)).toBe(2);
    bakedRanged.opaque?.dispose();
    bakedRanged.transparent?.dispose();
    rangedBox.dispose();
    for (const m of mats) m.dispose();

    // Live BatchedMesh bakes only active instance range at its placed transform.
    const bm = new T.BatchedMesh(4, 256, 512, new T.MeshStandardMaterial({ color: 0x998877 }));
    const gBox = new T.BoxGeometry(1, 1, 1);
    const gDead = new T.SphereGeometry(1, 8, 6);
    const idBox = bm.addGeometry(gBox);
    const idDead = bm.addGeometry(gDead);
    const inst = bm.addInstance(idBox);
    bm.setMatrixAt(inst, new T.Matrix4().makeTranslation(100, 0, 0));
    bm.deleteGeometry(idDead);
    const bakedBm = bakeObjectToUnifiedGeometry(bm);
    expect(Math.floor((bakedBm.opaque?.getIndex()?.count ?? 0) / 3)).toBe(12);
    bakedBm.opaque?.computeBoundingBox();
    expect(bakedBm.opaque?.boundingBox?.min.x ?? 0).toBeGreaterThan(99);
    bakedBm.opaque?.dispose();
    gBox.dispose();
    gDead.dispose();
    bm.dispose();
  });

  it('strips unresolved GLB node names, recomputes scaled radii, and keeps HLOD caps and positive mirrored winding', async () => {
    const crate = new T.Group();
    crate.name = 'Crate';
    const shellGeo = new T.BoxGeometry(2, 2, 2);
    let liveGeoDisposed = 0;
    shellGeo.addEventListener('dispose', () => { liveGeoDisposed++; });
    const shell = new T.Mesh(shellGeo, new T.MeshStandardMaterial({ color: 0xaa8855 }));
    shell.name = 'Shell';
    crate.add(shell);

    const snap = cloneForExport(crate, { includeLods: true });
    const glb = await exportGlbNode(snap.root);
    snap.dispose();
    expect(liveGeoDisposed).toBe(0);
    expect(glb).toBeInstanceOf(ArrayBuffer);

    const loader = new GLTFLoader();
    const gltf = await loader.parseAsync(glb, '');
    const reopenedNode = gltf.scene.children[0] ?? gltf.scene;
    const reopened = new T.Group();
    reopened.name = reopenedNode.name;
    reopened.userData = { ...reopenedNode.userData };
    reopened.add(reopenedNode);
    const caps = readCapabilities(reopened);
    expect(caps?.lods?.length).toBe(3);
    for (const spec of caps?.lods ?? []) {
      expect(spec.node).toBeUndefined();
    }
    const r0 = caps?.lods?.[0]?.boundingRadius ?? 0;

    // Scaling 1.5x and re-exporting with includeLods recomputes boundingRadius; without includeLods drops stale lods.
    reopened.scale.setScalar(1.5);
    const rescaledSnap = cloneForExport(reopened, { includeLods: true });
    const rescaledR = readCapabilities(rescaledSnap.root)?.lods?.[0]?.boundingRadius ?? 0;
    expect(rescaledR / r0).toBeCloseTo(1.5, 1);
    rescaledSnap.dispose();

    const staleSnap = cloneForExport(reopened);
    expect(readCapabilities(staleSnap.root)?.lods).toBeUndefined();
    staleSnap.dispose();
    shell.geometry.dispose();
    shell.material.dispose();

    // Mirrored HLOD proxy has positive signed volume and proportional HLOD obeys targetTriangles cap.
    const unitCube = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0x6688aa }));
    const mirroredHlod = buildHlodCluster(
      [{ object: unitCube, matrix: new T.Matrix4().makeScale(-1, 1, 1) }],
      { targetTriangles: 12 },
    );
    expect(signedVolume(mirroredHlod.mesh.geometry)).toBeGreaterThan(0.5);
    mirroredHlod.dispose();
    unitCube.geometry.dispose();
    unitCube.material.dispose();

    const spheres = [0.6, 1.0, 1.8, 3.0].map((rad, i) => {
      const m = new T.Mesh(new T.SphereGeometry(rad, 16, 12), new T.MeshStandardMaterial({ color: 0x557799 }));
      return { object: m, matrix: new T.Matrix4().makeTranslation(i * 6, 0, 0) };
    });
    const cappedHlod = buildHlodCluster(spheres, { targetTriangles: 128 });
    expect(cappedHlod.outputTriangles).toBeLessThanOrEqual(128);
    cappedHlod.dispose();
    for (const s of spheres) {
      s.object.geometry.dispose();
      s.object.material.dispose();
    }
  });
});
