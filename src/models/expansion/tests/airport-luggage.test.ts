import * as T from 'three';
import { describe, expect, it } from 'vitest';
import type { ModelParamValues } from '../../../capabilities/param-schema';
import { inspectAsset } from '../../../capabilities/runtime';
import { listVariations } from '../../../data/recipe';
import { findAnimationDetachments } from '../../craft-animation';
import { auditModelCraft } from '../../craft-invariants';
import { findMidMotionSolidCollisions } from '../../craft-motion-collision';
import { buildModel } from '../../index';
import { airportLuggageMeta } from '../meta/airport-luggage';

const variationsByModel = new Map(listVariations().map(v => [v.recipe.template, v]));

function countTriangles(root: T.Object3D): number {
  let tris = 0;
  root.traverse(obj => {
    if (obj instanceof T.Mesh) {
      const geo = obj.geometry as T.BufferGeometry;
      const count = geo.index?.count ?? geo.getAttribute('position').count;
      tris += count / 3;
    }
  });
  return Math.round(tris);
}

describe('airport-luggage pack (14 real-world metre luggage models)', () => {
  it('declares 14 unique real-prop models under the airport / airport-luggage taxonomy', () => {
    expect(airportLuggageMeta).toHaveLength(14);
    const ids = new Set(airportLuggageMeta.map(m => m.id));
    expect(ids.size).toBe(14);
    for (const item of airportLuggageMeta) {
      expect(item.scaleClass).toBe('real-prop');
      expect(item.theme).toBe('airport');
      expect(item.collection).toBe('airport-luggage');
      expect(item.code).toMatch(/^AL-\d{2}$/);
    }
  });

  for (const item of airportLuggageMeta) {
    it(`${item.id} (${item.code}) passes craft invariants, real-world envelope, HD>2x, live tinting, and knob extremes`, () => {
      const variation = variationsByModel.get(item.id);
      if (!variation) throw new Error(`Missing variation for ${item.id}`);
      const recipe = variation.recipe;
      const std = buildModel({ ...recipe, quality: 'standard' });
      const hd = buildModel({ ...recipe, quality: 'hd' });

      const audit = auditModelCraft(hd);
      expect(audit.floatingComponents).toEqual([]);
      expect(audit.exposedZFightPairs).toEqual([]);
      expect(audit.doubleSidedMeshes).toEqual([]);
      expect(audit.materialIssues).toEqual([]);
      expect(audit.rotatingRigOverlaps).toEqual([]);
      expect(audit.minY).toBeGreaterThanOrEqual(-0.025);
      expect(audit.minY).toBeLessThanOrEqual(0.08);
      expect(audit.bottomToTopRatio).toBeGreaterThanOrEqual(0.55);
      expect(audit.backToFrontRatio).toBeGreaterThanOrEqual(0.55);

      // Real-world metre envelope check
      const box = new T.Box3().setFromObject(hd);
      const size = box.getSize(new T.Vector3());
      for (const dim of [size.x, size.y, size.z]) {
        expect(dim).toBeGreaterThanOrEqual(0.18);
        expect(dim).toBeLessThanOrEqual(1.8);
      }
      expect(Math.max(size.x, size.y, size.z)).toBeGreaterThanOrEqual(0.35);

      // HD triangle budget and > 2x standard
      const hdTris = countTriangles(hd);
      const stdTris = countTriangles(std);
      expect(hdTris).toBeLessThanOrEqual(12000);
      expect(hdTris).toBeGreaterThan(stdTris * 2);

      // Rigged animation attachment and solid collision checks
      expect(findAnimationDetachments(hd)).toEqual([]);
      expect(findMidMotionSolidCollisions(hd)).toEqual([]);

      // Live recipe primary/accent tint override verification
      const tinted = buildModel({ ...recipe, quality: 'standard', primary: '#123456', accent: '#ab4321' });
      const seenHexes = new Set<string>();
      tinted.traverse(obj => {
        if (obj instanceof T.Mesh && obj.material instanceof T.MeshStandardMaterial) {
          seenHexes.add('#' + obj.material.color.getHexString());
        }
      });
      expect(seenHexes.has('#123456')).toBe(true);
      expect(seenHexes.has('#ab4321')).toBe(true);

      // Detachable + rigged capability inspection + flipped toggle knob check
      const inspected = inspectAsset(hd);
      expect(inspected.riggedParts.length).toBeGreaterThan(0);
      expect(inspected.detachableParts.length).toBeGreaterThan(0);

      const flipped: ModelParamValues = {};
      for (const spec of item.params ?? []) {
        if (spec.type === 'toggle') flipped[spec.name] = !spec.default;
        else if (spec.type === 'choice' && spec.options.length > 1) {
          flipped[spec.name] = spec.options[spec.options.length - 1]?.value ?? spec.default;
        } else if (spec.type === 'range') {
          flipped[spec.name] = spec.max;
        }
      }
      const alt = buildModel({ ...recipe, quality: 'standard', params: flipped });
      const altAudit = auditModelCraft(alt);
      expect(altAudit.floatingComponents).toEqual([]);
      expect(altAudit.exposedZFightPairs).toEqual([]);
    });
  }
});
