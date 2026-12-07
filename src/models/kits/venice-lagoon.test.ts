import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { checkRiggedSweep } from '../../capabilities/sweep';
import { inspectAsset } from '../../capabilities/runtime';
import { catalog } from '../../data/recipe';
import { auditModelCraft } from '../craft-invariants';
import { buildModel } from '../index';
import { packTaxonomy, veniceLagoonMeta } from '../expansion/meta/venice-lagoon';
import { veniceLagoonPack } from '../expansion/packs/venice-lagoon';

const MODELS_DIR = resolve(import.meta.dirname, '..');

function triCount(group: T.Object3D): number {
  let tris = 0;
  group.traverse(obj => {
    if (obj instanceof T.Mesh) {
      const geo = obj.geometry as T.BufferGeometry;
      tris += (geo.index ? geo.index.count : geo.getAttribute('position').count) / 3;
    }
  });
  return tris;
}

/** Signed volume of a closed mesh in world space: > 0 iff triangles wind outward (catches inverted lofts/tubes!). */
function meshSignedVolume(meshObj: T.Object3D): number {
  if (!(meshObj instanceof T.Mesh)) return 0;
  meshObj.updateWorldMatrix(true, false);
  const geo = meshObj.geometry as T.BufferGeometry;
  const pos = geo.getAttribute('position');
  const idx = geo.index;
  const a = new T.Vector3();
  const b = new T.Vector3();
  const c = new T.Vector3();
  const cross = new T.Vector3();
  const count = idx ? idx.count : pos.count;
  let vol6 = 0;
  for (let i = 0; i < count; i += 3) {
    const i0 = idx ? idx.getX(i) : i;
    const i1 = idx ? idx.getX(i + 1) : i + 1;
    const i2 = idx ? idx.getX(i + 2) : i + 2;
    a.fromBufferAttribute(pos, i0).applyMatrix4(meshObj.matrixWorld);
    b.fromBufferAttribute(pos, i1).applyMatrix4(meshObj.matrixWorld);
    c.fromBufferAttribute(pos, i2).applyMatrix4(meshObj.matrixWorld);
    cross.crossVectors(b, c);
    vol6 += a.dot(cross);
  }
  return vol6 / 6;
}

describe('venice-lagoon pack metadata, craft invariants, and knob extremes', () => {
  it('registers all 8 Venetian models cleanly under venice taxonomy and <= 500 physical lines per source file', () => {
    expect(packTaxonomy.themeId).toBe('venice');
    expect(packTaxonomy.collectionId).toBe('venice-lagoon');
    expect(veniceLagoonMeta).toHaveLength(8);
    expect(veniceLagoonPack).toHaveLength(8);
    for (const file of [
      'expansion/meta/venice-lagoon.ts',
      'expansion/packs/venice-lagoon.ts',
      'kits/venice-grammar.ts',
      'kits/venice-vessels.ts',
      'kits/venice-street.ts',
      'kits/venice-gondolier.ts',
    ]) {
      const lines = readFileSync(resolve(MODELS_DIR, file), 'utf8').split('\n').length;
      expect(lines, file).toBeLessThanOrEqual(500);
    }
  });

  it.each(veniceLagoonMeta.map(m => m.id))(
    '%s passes craft invariants, HD > 2x standard tris, and zero rigged sweep issues across knob extremes',
    id => {
      const entry = catalog.find(c => c.id === id);
      expect(entry, `catalog entry ${id}`).toBeDefined();
      if (!entry) return;
      const base = {
        ...entry.recipe,
        scale: 1,
        proportion: 1,
        detail: true,
      };
      const std = buildModel({ ...base, quality: 'standard' });
      const hd = buildModel({ ...base, quality: 'hd' });
      expect(triCount(hd)).toBeGreaterThan(triCount(std) * 2);
      // Every non-skinned watertight mesh in HD must have strictly positive signed volume (zero inside-out winding!)
      hd.updateWorldMatrix(true, true);
      hd.traverse(obj => {
        if (obj instanceof T.Mesh && !(obj instanceof T.SkinnedMesh)) {
          const vol = meshSignedVolume(obj);
          expect(vol, `${id} mesh ${obj.name} outward signed volume`).toBeGreaterThan(0);
        }
      });

      const paramConfigs: Record<string, string | number | boolean>[] = [{}];
      const minCfg: Record<string, string | number | boolean> = {};
      const maxCfg: Record<string, string | number | boolean> = {};
      const meta = veniceLagoonMeta.find(m => m.id === id);
      for (const spec of meta?.params ?? []) {
        if (spec.type === 'range') {
          minCfg[spec.name] = spec.min;
          maxCfg[spec.name] = spec.max;
        } else if (spec.type === 'toggle') {
          minCfg[spec.name] = false;
          maxCfg[spec.name] = true;
        } else {
          minCfg[spec.name] = spec.options[0]?.value ?? spec.default;
          maxCfg[spec.name] = spec.options.at(-1)?.value ?? spec.default;
        }
      }
      paramConfigs.push(minCfg, maxCfg);

      for (const params of paramConfigs) {
        const model = buildModel({ ...base, quality: 'standard', params });
        const audit = auditModelCraft(model);
        expect(audit.floatingComponents, `${id} floating`).toEqual([]);
        expect(audit.exposedZFightPairs, `${id} z-fight`).toEqual([]);
        expect(audit.doubleSidedMeshes, `${id} doubleSide`).toEqual([]);
        expect(audit.materialIssues, `${id} material`).toEqual([]);
        expect(audit.bottomToTopRatio, `${id} bottom`).toBeGreaterThanOrEqual(0.55);
        expect(audit.backToFrontRatio, `${id} back`).toBeGreaterThanOrEqual(0.55);
        expect(audit.leftRightBalance, `${id} lr`).toBeGreaterThanOrEqual(0.45);
        const cap = inspectAsset(model);
        expect(cap.riggedParts.length, `${id} riggedParts`).toBeGreaterThan(0);
        const sweep = checkRiggedSweep(model, { steps: 9, tolerance: 0.015 });
        expect(sweep.valid, `${id} sweep: ${JSON.stringify(sweep)}`).toBe(true);
      }
    },
  );

  it('produces 4 distinct Skin colors across all venetian-gondolier complexion presets', () => {
    const entry = catalog.find(c => c.id === 'venetian-gondolier');
    expect(entry).toBeDefined();
    if (!entry) return;
    const hexes = new Set<string>();
    for (const complexion of ['fair', 'olive', 'tan', 'brown']) {
      const model = buildModel({ ...entry.recipe, quality: 'standard', params: { complexion } });
      let skinHex = '';
      model.traverse(obj => {
        if (!(obj instanceof T.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (mat instanceof T.MeshStandardMaterial && mat.name === 'Skin') skinHex = '#' + mat.color.getHexString();
        }
      });
      expect(skinHex, `Skin color for ${complexion}`).not.toBe('');
      hexes.add(skinHex);
    }
    expect(hexes.size).toBe(4);
  });

  it('keeps venetian-bricola DaymarkBoard physically anchored to front pilings when ironCollars is false', () => {
    const entry = catalog.find(c => c.id === 'venetian-bricola');
    expect(entry).toBeDefined();
    if (!entry) return;
    const model = buildModel({ ...entry.recipe, quality: 'standard', params: { daymarkSign: true, ironCollars: false } });
    model.updateWorldMatrix(true, true);
    const board = model.getObjectByName('DaymarkBoard');
    expect(board).toBeDefined();
    if (!board) return;
    // Verify rear mounting vertices (z < 0.18) span across BOTH front splayed pilings (x = ±0.13..±0.16);
    // fails red (-0.026..+0.026) if direct piling yokes are absent when ironCollars is false!
    let minRearX = Infinity;
    let maxRearX = -Infinity;
    const v = new T.Vector3();
    board.traverse(obj => {
      if (!(obj instanceof T.Mesh)) return;
      const pos = (obj.geometry as T.BufferGeometry).getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
        if (v.z < 0.18) {
          if (v.x < minRearX) minRearX = v.x;
          if (v.x > maxRearX) maxRearX = v.x;
        }
      }
    });
    expect(minRearX).toBeLessThanOrEqual(-0.14);
    expect(maxRearX).toBeGreaterThanOrEqual(0.14);
    const audit = auditModelCraft(model);
    expect(audit.floatingComponents).toEqual([]);
    expect(audit.exposedZFightPairs).toEqual([]);
  });
});
