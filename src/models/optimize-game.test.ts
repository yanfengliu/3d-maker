import * as T from 'three';
import { describe, expect, it, vi } from 'vitest';
import { createAssetController, inspectAsset } from '../capabilities/runtime';
import { catalog, resolveVariationRecipe } from '../data/recipe';
import { isAxisAlignedMatrix } from '../matrix-utils';
import { composeAsset, createAsset, mergeStaticParts, optimizeForGame } from '../sdk';
import { tryApplyOriginalEditInPlace } from '../studio/live-edit';
import { buildModel } from './index';

function meshCount(root: T.Object3D): number {
  let n = 0;
  root.traverse(obj => {
    if (!obj.userData.studioOverlay && obj instanceof T.Mesh) n++;
  });
  return n;
}

describe('indexed mergeStaticParts', () => {
  it('preserves indexed geometry and reduces vertex buffer size when indexed: true', () => {
    const buildBoxes = () => {
      const root = new T.Group();
      const mat = new T.MeshStandardMaterial({ color: '#8a6b4f', roughness: 0.85, metalness: 0 });
      for (let i = 0; i < 6; i++) {
        const m = new T.Mesh(new T.BoxGeometry(0.4, 0.4, 0.4), mat);
        m.position.set(i * 0.5, 0.2, 0);
        root.add(m);
      }
      return root;
    };

    const unindexed = buildBoxes();
    const unindexedReport = mergeStaticParts(unindexed, { indexed: false });
    const indexed = buildBoxes();
    const indexedReport = mergeStaticParts(indexed, { indexed: true });

    expect(indexedReport.drawCalls).toBe(1);
    expect(indexedReport.triangles).toBe(unindexedReport.triangles);

    let unindexedVerts = 0;
    let indexedVerts = 0;
    let hasIndex = false;
    unindexed.traverse(n => {
      if (n instanceof T.Mesh) unindexedVerts += (n.geometry as T.BufferGeometry).getAttribute('position').count;
    });
    indexed.traverse(n => {
      if (n instanceof T.Mesh) {
        const geo = n.geometry as T.BufferGeometry;
        indexedVerts += geo.getAttribute('position').count;
        hasIndex = geo.index !== null;
      }
    });
    expect(hasIndex).toBe(true);
    expect(indexedVerts).toBeLessThan(unindexedVerts);
  });
});

describe('optimizeForGame draw-call batching, accessory skinning, and material downgrade', () => {
  it('drastically cuts draw calls on complex rigid models while preserving bounds, rigs, animations, and live paint', () => {
    const expectations: [string, number][] = [
      ['relay-drone', 40],
      ['field-rover', 50],
      ['municipal-courthouse', 20],
      ['dwarven-vault-door', 14],
      ['bakery-shopfront', 20],
    ];

    for (const [id, maxAfter] of expectations) {
      const row = catalog.find(r => r.id === id);
      if (!row) throw new Error('Missing ' + id);
      const raw = buildModel(row.recipe);
      const rawBox = new T.Box3().setFromObject(raw, true);
      const before = meshCount(raw);

      const opt = createAsset(row.recipe, { optimize: true });
      const after = meshCount(opt);
      const optBox = new T.Box3().setFromObject(opt, true);

      expect(after, `${id} draw calls ${String(before)} -> ${String(after)}`).toBeLessThanOrEqual(maxAfter);
      expect(after).toBeLessThan(before);
      expect(optBox.min.distanceTo(rawBox.min)).toBeLessThan(1e-3);
      expect(optBox.max.distanceTo(rawBox.max)).toBeLessThan(1e-3);

      // Verify uncoated MeshPhysicalMaterial instances were downgraded to MeshStandardMaterial.
      opt.traverse(obj => {
        if (!(obj instanceof T.Mesh)) return;
        const mats: unknown[] = Array.isArray(obj.material) ? (obj.material as unknown[]) : [obj.material];
        for (const m of mats) {
          if (m instanceof T.MeshPhysicalMaterial) {
            expect(m.clearcoat).toBeGreaterThan(0);
          }
        }
      });

      // Verify rigged parts, detachables, animations, and in-place live paint still work cleanly.
      const caps = inspectAsset(opt);
      const ctrl = createAssetController(opt);
      for (const part of caps.riggedParts) {
        expect(opt.getObjectByName(part.name)).toBeDefined();
        ctrl.openPart(part.name);
        ctrl.closePart(part.name);
      }
      for (const det of caps.detachableParts) {
        expect(opt.getObjectByName(det.name)).toBeDefined();
        ctrl.setVisible(det.name, false);
        ctrl.setVisible(det.name, true);
      }
      ctrl.dispose();

      const live = tryApplyOriginalEditInPlace(opt, row.recipe, { ...row.recipe, primary: '#2d7d6e', accent: '#f4d35e' });
      expect(live.applied).toBe(true);
    }
  });

  it('folds rigid bone-child accessories on expansion characters into the single Suit SkinnedMesh', () => {
    for (const id of ['medieval-knight', 'chrono-tinkerer', 'orbital-star-marine']) {
      const row = catalog.find(r => r.id === id);
      if (!row) throw new Error('Missing ' + id);
      const raw = buildModel(row.recipe);
      const rawBox = new T.Box3().setFromObject(raw, true);
      const before = meshCount(raw);
      expect(before).toBeGreaterThan(30);

      const report = optimizeForGame(raw);
      expect(report.skinnedAccessoriesMerged).toBeGreaterThan(15);
      expect(report.afterDrawCalls).toBeLessThanOrEqual(10);
      const optBox = new T.Box3().setFromObject(raw, true);
      expect(optBox.min.distanceTo(rawBox.min)).toBeLessThan(1e-4);
      expect(optBox.max.distanceTo(rawBox.max)).toBeLessThan(1e-4);

      // Verify skeletal bone deformation still moves vertices on the merged Suit.
      const suit = raw.getObjectByName('Suit');
      expect(suit).toBeInstanceOf(T.SkinnedMesh);
      if (suit instanceof T.SkinnedMesh) {
        const armIdx = suit.skeleton.bones.findIndex(b => b.name === 'LeftArm');
        expect(armIdx).toBeGreaterThan(0);
        const bone = suit.skeleton.bones[armIdx];
        if (!bone) throw new Error('Missing LeftArm');
        const suitGeo = suit.geometry as T.BufferGeometry;
        const skinIdx = suitGeo.getAttribute('skinIndex') as T.BufferAttribute;
        const vert = Array.from({ length: skinIdx.count }, (_, i) => i).find(i => skinIdx.getX(i) === armIdx);
        expect(vert).toBeDefined();
        if (vert !== undefined) {
          raw.updateMatrixWorld(true);
          const beforePt = suit.getVertexPosition(vert, new T.Vector3());
          bone.rotation.z = 0.7;
          raw.updateMatrixWorld(true);
          const afterPt = suit.getVertexPosition(vert, new T.Vector3());
          expect(beforePt.distanceTo(afterPt)).toBeGreaterThan(0.02);
        }
      }
    }
  });

  it('reduces average draw calls across all 606 catalog templates to <= 12 without errors', () => {
    let totalBefore = 0;
    let totalAfter = 0;
    for (const row of catalog) {
      const model = buildModel({ ...row.recipe, quality: 'standard' });
      const report = optimizeForGame(model);
      totalBefore += report.beforeDrawCalls;
      totalAfter += report.afterDrawCalls;
      expect(report.afterDrawCalls).toBeGreaterThan(0);
      expect(report.afterDrawCalls).toBeLessThanOrEqual(report.beforeDrawCalls);
    }
    const avgAfter = totalAfter / catalog.length;
    expect(totalBefore / catalog.length).toBeGreaterThan(35);
    expect(avgAfter).toBeLessThanOrEqual(12);
  }, 60_000);

  it('preserves Harbor Timber Kit variation intact through optimizeForGame', () => {
    const recipe = resolveVariationRecipe('market-pavilion', 'harbor-timber-kit');
    const model = buildModel(recipe);
    const beforeBox = new T.Box3().setFromObject(model);
    const report = optimizeForGame(model);
    const afterBox = new T.Box3().setFromObject(model);
    expect(report.afterDrawCalls).toBeGreaterThan(0);
    expect(afterBox.min.distanceTo(beforeBox.min)).toBeLessThan(1e-3);
    expect(afterBox.max.distanceTo(beforeBox.max)).toBeLessThan(1e-3);
  });

  it('deduplicates Suit multi-material slots without doubling triangles and preserves posed / DetachedBindMode skinning', () => {
    for (const bindMode of [T.AttachedBindMode, T.DetachedBindMode] as const) {
      const root = new T.Group();
      const bone = new T.Bone();
      bone.name = 'Hips';
      bone.position.set(0, 1, 0);
      const childBone = new T.Bone();
      childBone.name = 'Head';
      childBone.position.set(0, 0.5, 0);
      bone.add(childBone);

      const suitGeo = new T.BoxGeometry(0.4, 0.4, 0.4);
      const vCount = suitGeo.getAttribute('position').count;
      const idxAttr = suitGeo.getIndex();
      if (!idxAttr) throw new Error('Expected indexed BoxGeometry');
      suitGeo.clearGroups();
      suitGeo.addGroup(0, idxAttr.count / 2, 0);
      suitGeo.addGroup(idxAttr.count / 2, idxAttr.count / 2, 1);
      const skinIdx = new Uint16Array(vCount * 4);
      const skinWgt = new Float32Array(vCount * 4);
      for (let i = 0; i < vCount; i++) skinWgt[i * 4] = 1;
      suitGeo.setAttribute('skinIndex', new T.Uint16BufferAttribute(skinIdx, 4));
      suitGeo.setAttribute('skinWeight', new T.Float32BufferAttribute(skinWgt, 4));
      suitGeo.deleteAttribute('uv');

      // Two identical textureless materials that optimizeMaterials will collapse to one instance.
      const matA = new T.MeshStandardMaterial({ color: '#336699', roughness: 0.6 });
      const matB = new T.MeshStandardMaterial({ color: '#336699', roughness: 0.6 });
      const suit = new T.SkinnedMesh(suitGeo, [matA, matB]);
      suit.name = 'Suit';
      suit.bindMode = bindMode;
      suit.add(bone);
      root.add(suit);
      root.updateMatrixWorld(true);
      const skeleton = new T.Skeleton([bone, childBone]);
      const bindMat = new T.Matrix4().makeTranslation(0.2, 0.1, -0.15);
      suit.bind(skeleton, bindMat);

      const hatGeo = new T.BoxGeometry(0.2, 0.2, 0.2);
      const hat = new T.Mesh(hatGeo, new T.MeshStandardMaterial({ color: '#cc5522', roughness: 0.5 }));
      hat.position.set(0, 0.25, 0);
      childBone.add(hat);

      // Pose the bone BEFORE optimizing!
      childBone.rotation.z = 0.65;
      root.updateMatrixWorld(true);
      const beforeBox = new T.Box3().setFromObject(root, true);
      const hatIdx = hatGeo.getIndex();
      if (!hatIdx) throw new Error('Expected indexed hat geometry');
      const beforeTriCount = (idxAttr.count + hatIdx.count) / 3;

      const report = optimizeForGame(root);
      expect(report.skinnedAccessoriesMerged).toBe(1);
      const nextGeo = suit.geometry as T.BufferGeometry;
      const nextIdx = nextGeo.getIndex();
      if (!nextIdx) throw new Error('Expected indexed merged suit geometry');
      expect(nextIdx.count / 3).toBe(beforeTriCount);
      expect(nextGeo.groups.length).toBe(2);

      // Verify exact world-space position right after optimization AND after further posing.
      root.updateMatrixWorld(true);
      const afterBox = new T.Box3().setFromObject(root, true);
      expect(afterBox.min.distanceTo(beforeBox.min)).toBeLessThan(1e-4);
      expect(afterBox.max.distanceTo(beforeBox.max)).toBeLessThan(1e-4);

      childBone.rotation.z = -0.4;
      root.updateMatrixWorld(true);
      const movedBox = new T.Box3().setFromObject(root, true);
      expect(movedBox.min.distanceTo(afterBox.min)).toBeGreaterThan(0.05);
    }
  });

  it('protects composite child rigs, dotted/hierarchical/UUID animation tracks, hidden subtrees, morph targets, and shared resources', () => {
    // 1. Composite child rigged parts stay distinct after optimizeForGame.
    const baseRow = catalog.find(r => r.id === 'bakery-shopfront');
    const childRow = catalog.find(r => r.id === 'cargo-pod');
    if (!baseRow || !childRow) throw new Error('Missing catalog rows');
    const composite = composeAsset({
      name: 'ShopWithPod',
      parts: [
        { id: 'shop', recipe: baseRow.recipe },
        { id: 'pod1', recipe: childRow.recipe, mount: { at: [1.5, 0, 0] } },
      ],
    });
    optimizeForGame(composite);
    expect(composite.getObjectByName('pod1__CaseLid')).toBeDefined();

    // 2. Dotted/hierarchical/UUID animation tracks, hidden ancestors, morph targets, and shared geometry/material disposal.
    const root = new T.Group();
    const sharedGeo = new T.BoxGeometry(0.4, 0.4, 0.4);
    const geoDisposeSpy = vi.spyOn(sharedGeo, 'dispose');
    const sharedPhysMat = new T.MeshPhysicalMaterial({ color: '#4488aa', roughness: 0.4, clearcoat: 0 });
    const matDisposeSpy = vi.spyOn(sharedPhysMat, 'dispose');

    const m1 = new T.Mesh(sharedGeo, sharedPhysMat);
    const m2 = new T.Mesh(sharedGeo, sharedPhysMat);
    m2.position.x = 1;
    const protectedDotted = new T.Mesh(sharedGeo, sharedPhysMat);
    protectedDotted.name = 'Wheel.001';
    protectedDotted.position.x = 2;
    const protectedUuid = new T.Mesh(new T.BoxGeometry(0.3, 0.3, 0.3), sharedPhysMat);
    protectedUuid.position.x = 3;

    // Hidden group with visible children must NOT hoist children into visible batched mesh.
    const hiddenGroup = new T.Group();
    hiddenGroup.visible = false;
    const hiddenChildA = new T.Mesh(new T.BoxGeometry(0.2, 0.2, 0.2), sharedPhysMat);
    const hiddenChildB = new T.Mesh(new T.BoxGeometry(0.2, 0.2, 0.2), sharedPhysMat);
    hiddenChildB.position.x = 0.5;
    hiddenGroup.add(hiddenChildA, hiddenChildB);

    // Morph target mesh must be preserved intact.
    const morphGeo = new T.BoxGeometry(0.3, 0.3, 0.3);
    morphGeo.morphAttributes.position = [morphGeo.getAttribute('position').clone()];
    const morphMesh = new T.Mesh(morphGeo, sharedPhysMat);
    morphMesh.name = 'MorphTargetMesh';
    morphMesh.morphTargetInfluences = [0.5];

    // Overlay referencing sharedPhysMat must prevent sharedPhysMat from being disposed.
    const overlay = new T.Mesh(new T.BoxGeometry(0.1, 0.1, 0.1), sharedPhysMat);
    overlay.userData.studioOverlay = true;

    // Distinct physical materials (transmissive vs clearcoated) must NOT merge.
    const glassA = new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.1, transmission: 0.9, ior: 1.5 });
    const glassB = new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.1, clearcoat: 0.8 });
    const gMeshA = new T.Mesh(new T.BoxGeometry(0.2, 0.2, 0.2), glassA);
    const gMeshB = new T.Mesh(new T.BoxGeometry(0.2, 0.2, 0.2), glassB);

    root.add(m1, m2, protectedDotted, protectedUuid, hiddenGroup, morphMesh, overlay, gMeshA, gMeshB);
    root.animations.push(new T.AnimationClip('Spin', 1, [
      new T.QuaternionKeyframeTrack('Wheel.001.quaternion', [0, 1], [0, 0, 0, 1, 0, 1, 0, 0]),
      new T.VectorKeyframeTrack(`${protectedUuid.uuid}.position`, [0, 1], [3, 0, 0, 3, 1, 0]),
    ]));

    optimizeForGame(root);
    expect(root.getObjectByName('Wheel.001')).toBe(protectedDotted);
    expect(root.getObjectByProperty('uuid', protectedUuid.uuid)).toBe(protectedUuid);
    expect(root.getObjectByName('MorphTargetMesh')).toBe(morphMesh);
    expect(hiddenChildA.parent).toBe(hiddenGroup);
    expect(hiddenChildB.parent).toBe(hiddenGroup);
    expect(hiddenGroup.visible).toBe(false);
    expect(geoDisposeSpy).not.toHaveBeenCalled();
    expect(matDisposeSpy).not.toHaveBeenCalled();
    expect(gMeshA.material).toBe(glassA);
    expect(gMeshB.material).toBe(glassB);
  });

  it('rejects rank-deficient matrices in isAxisAlignedMatrix', () => {
    const collapsed = new T.Matrix4().set(
      1, 1, 0, 0,
      0, 0, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    );
    expect(isAxisAlignedMatrix(collapsed)).toBe(false);
    const rotated90 = new T.Matrix4().makeRotationY(Math.PI / 2);
    expect(isAxisAlignedMatrix(rotated90)).toBe(true);
  });
});
