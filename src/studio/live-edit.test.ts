import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { inspectAsset } from '../capabilities/runtime';
import { catalog, resolveVariationRecipe } from '../data/recipe';
import { buildModel } from '../models';
import { fastBounds } from './framing';
import { tryApplyOriginalEditInPlace } from './live-edit';
import { isAxisAlignedMatrix, measureModelBounds } from './stage-env';

function bruteForceBounds(root: T.Object3D): T.Box3 {
  root.updateMatrixWorld(true);
  const box = new T.Box3();
  const v = new T.Vector3();
  root.traverse(node => {
    if (node.userData.studioOverlay || !(node instanceof T.Mesh)) return;
    const geo = node.geometry as T.BufferGeometry;
    const pos = geo.getAttribute('position') as T.BufferAttribute | undefined;
    if (!pos || !pos.count) return;
    const skinned = node instanceof T.SkinnedMesh;
    if (skinned) node.skeleton.update();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      if (skinned) node.applyBoneTransform(i, v);
      v.applyMatrix4(node.matrixWorld);
      box.expandByPoint(v);
    }
  });
  return box;
}

describe('in-place live studio edits', () => {
  it('updates scale, proportion, primary, accent, and name without rebuilding geometry', () => {
    const pilotRow = catalog.find(row => row.id === 'field-pilot');
    if (!pilotRow) throw new Error('Missing Field Pilot.');
    const prev = { ...pilotRow.recipe };
    const model = buildModel(prev);
    const suitBefore = model.getObjectByName('Suit');

    const next = {
      ...prev,
      name: 'Renamed Pilot',
      primary: '#2a7f62',
      accent: '#f2c14e',
      scale: 1.25,
      proportion: 1.15,
    };
    const res = tryApplyOriginalEditInPlace(model, prev, next);
    expect(res).toEqual({
      applied: true,
      boundsChanged: true,
      visualChanged: true,
      scaleRatios: [1.25 * 1.15, 1.25, 1.25],
    });
    expect(model.getObjectByName('Suit')).toBe(suitBefore);
    expect(model.scale.toArray()).toEqual([1.25 * 1.15, 1.25, 1.25]);

    const rebuilt = buildModel(next);
    const liveCaps = inspectAsset(model);
    const rebuiltCaps = inspectAsset(rebuilt);
    expect(liveCaps.name).toBe('Renamed Pilot');
    expect(liveCaps.dimensions?.sizeM.x).toBeCloseTo(rebuiltCaps.dimensions?.sizeM.x ?? 0, 2);
    expect(liveCaps.dimensions?.sizeM.y).toBeCloseTo(rebuiltCaps.dimensions?.sizeM.y ?? 0, 2);
    expect(liveCaps.dimensions?.sizeM.z).toBeCloseTo(rebuiltCaps.dimensions?.sizeM.z ?? 0, 2);

    const colors = new Set<string>();
    model.traverse(node => {
      if (!(node instanceof T.Mesh)) return;
      const mats: unknown[] = Array.isArray(node.material) ? (node.material as unknown[]) : [node.material];
      for (const m of mats) {
        if (m instanceof T.MeshStandardMaterial && (m.name === 'Primary paint' || m.name === 'Trim paint')) {
          colors.add('#' + m.color.getHexString());
        }
      }
    });
    expect(colors.has('#2a7f62')).toBe(true);
    expect(colors.has('#f2c14e')).toBe(true);
  });

  it('skips visual redraw for name-only edits and falls back for structural or kit edits', () => {
    const droneRow = catalog.find(row => row.id === 'relay-drone');
    if (!droneRow) throw new Error('Missing Relay Drone.');
    const model = buildModel(droneRow.recipe);
    const renamed = tryApplyOriginalEditInPlace(model, droneRow.recipe, { ...droneRow.recipe, name: 'Scout Drone' });
    expect(renamed).toEqual({ applied: true, boundsChanged: false, visualChanged: false });
    expect(inspectAsset(model).name).toBe('Scout Drone');

    const qualityChange = tryApplyOriginalEditInPlace(model, droneRow.recipe, { ...droneRow.recipe, quality: 'standard' });
    expect(qualityChange.applied).toBe(false);

    const detailChange = tryApplyOriginalEditInPlace(model, droneRow.recipe, { ...droneRow.recipe, detail: false });
    expect(detailChange.applied).toBe(false);

    const pavilionRecipe = resolveVariationRecipe('market-pavilion', 'harbor-timber-kit');
    const pavilion = buildModel(pavilionRecipe);
    const kitColorEdit = tryApplyOriginalEditInPlace(pavilion, pavilionRecipe, { ...pavilionRecipe, primary: '#123456' });
    expect(kitColorEdit.applied).toBe(false);

    const kitScaleEdit = tryApplyOriginalEditInPlace(pavilion, pavilionRecipe, { ...pavilionRecipe, scale: 1.2 });
    expect(kitScaleEdit).toEqual({
      applied: true,
      boundsChanged: true,
      visualChanged: true,
      scaleRatios: [1.2, 1.2, 1.2],
    });
  });
});

describe('fast exact rigid bounding boxes', () => {
  it('matches brute-force vertex bounds on axis-aligned, rotated, and skinned models', () => {
    expect(isAxisAlignedMatrix(new T.Matrix4())).toBe(true);
    expect(isAxisAlignedMatrix(new T.Matrix4().makeRotationY(Math.PI / 2))).toBe(true);
    expect(isAxisAlignedMatrix(new T.Matrix4().makeRotationZ(0.4))).toBe(false);

    for (const id of ['relay-drone', 'field-rover', 'dwarven-vault-door', 'field-pilot']) {
      const row = catalog.find(r => r.id === id);
      if (!row) throw new Error('Missing ' + id);
      const model = buildModel(row.recipe);
      const expected = bruteForceBounds(model);
      const measured = measureModelBounds(model);
      const fast = fastBounds(model);
      expect(measured.min.distanceTo(expected.min)).toBeLessThan(1e-4);
      expect(measured.max.distanceTo(expected.max)).toBeLessThan(1e-4);
      expect(fast.min.distanceTo(expected.min)).toBeLessThan(id === 'field-pilot' ? 0.03 : 1e-4);
      expect(fast.max.distanceTo(expected.max)).toBeLessThan(id === 'field-pilot' ? 0.03 : 1e-4);
    }
  });
});
