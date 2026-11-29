import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import { createAssetController, inspectAsset } from '../../../capabilities/runtime';
import { listVariations } from '../../../data/recipe';
import { findAnimationDetachments } from '../../craft-animation';
import { auditModelCraft } from '../../craft-invariants';
import { findMidMotionSolidCollisions } from '../../craft-motion-collision';
import { buildModel } from '../../index';
import { gardenPatioMeta, packTaxonomy } from '../meta/garden-patio';
import { gardenPatioPack } from '../packs/garden-patio';

const SELF_DIR = dirname(fileURLToPath(import.meta.url));
const MODELS_DIR = resolve(SELF_DIR, '../..');
const variationsByModel = new Map(listVariations().map(v => [v.recipe.template, v]));

function countVertices(root: T.Object3D): number {
  let verts = 0;
  root.traverse(obj => {
    if (obj instanceof T.Mesh) {
      const geo = obj.geometry as T.BufferGeometry;
      verts += geo.getAttribute('position').count;
    }
  });
  return verts;
}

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

function collectHexes(root: T.Object3D): Set<string> {
  const seen = new Set<string>();
  root.traverse(obj => {
    if (!(obj instanceof T.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (mat instanceof T.MeshStandardMaterial) {
        seen.add(`#${mat.color.getHexString()}`);
      }
    }
  });
  return seen;
}

describe('garden-patio metadata, taxonomy, and file conventions', () => {
  it('declares 20 unique patio/outdoor living props with exact GP-01..GP-20 codes and cross-theme tags', () => {
    expect(packTaxonomy).toEqual({
      themeId: 'garden',
      themeLabel: 'Garden & Botanical',
      collectionId: 'garden-patio',
      collectionLabel: 'Patio, Seating & Outdoor Living',
      tags: ['garden', 'patio', 'furniture', 'exterior'],
    });
    expect(gardenPatioMeta).toHaveLength(20);
    expect(gardenPatioPack).toHaveLength(20);
    expect(new Set(gardenPatioMeta.map(m => m.id)).size).toBe(20);
    expect(new Set(gardenPatioMeta.map(m => m.name)).size).toBe(20);
    expect(gardenPatioMeta.map(m => m.code)).toEqual(
      Array.from({ length: 20 }, (_, i) => `GP-${String(i + 1).padStart(2, '0')}`),
    );
    expect(gardenPatioPack.map(a => a.id)).toEqual(gardenPatioMeta.map(m => m.id));
    for (const item of gardenPatioMeta) {
      expect(item.category).toBe('Object');
      expect(item.browseCategory).toBe('prop');
      expect(item.pack).toBe('garden-patio');
      expect(item.theme).toBe('garden');
      expect(item.collection).toBe('garden-patio');
      expect(item.tags).toContain('garden');
      expect(item.tags).toContain('patio');
      expect(item.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(item.params?.length ?? 0).toBeGreaterThanOrEqual(2);
      expect(item.params?.length ?? 0).toBeLessThanOrEqual(4);
    }
  });

  it('keeps meta free of Three.js imports and all pack source files <= 500 physical lines', () => {
    const metaPath = resolve(MODELS_DIR, 'expansion/meta/garden-patio.ts');
    const metaText = readFileSync(metaPath, 'utf8');
    expect(metaText).not.toMatch(/from\s+['"]three/);

    const files = [
      'expansion/meta/garden-patio.ts',
      'expansion/packs/garden-patio.ts',
      'expansion/tests/garden-patio.test.ts',
      'kits/garden-patio-a.ts',
      'kits/garden-patio-b.ts',
      'kits/garden-patio-c.ts',
      'kits/garden-patio-d.ts',
    ];
    for (const rel of files) {
      const text = readFileSync(resolve(MODELS_DIR, rel), 'utf8');
      const lines = text.split(/\r\n|\r|\n/);
      if (lines[lines.length - 1] === '') lines.pop();
      expect(lines.length, `${rel} has ${String(lines.length)} lines`).toBeLessThanOrEqual(500);
      expect(text, `${rel} must not read control channels`).not.toMatch(/process\.env|import\.meta\.env|window\.location/);
    }
  });
});

describe.each(gardenPatioMeta)('$code $name ($id)', item => {
  const variation = variationsByModel.get(item.id);
  if (!variation) throw new Error(`Missing default variation for ${item.id}`);
  const { recipe } = variation;
  const isRealProp = item.scaleClass === 'real-prop';

  let cachedStd: T.Group | undefined;
  let cachedStdSimple: T.Group | undefined;
  let cachedHd: T.Group | undefined;
  let cachedHdSimple: T.Group | undefined;
  const getStd = () => (cachedStd ??= buildModel({ ...recipe, quality: 'standard', detail: true }));
  const getStdSimple = () => (cachedStdSimple ??= buildModel({ ...recipe, quality: 'standard', detail: false }));
  const getHd = () => (cachedHd ??= buildModel({ ...recipe, quality: 'hd', detail: true }));
  const getHdSimple = () => (cachedHdSimple ??= buildModel({ ...recipe, quality: 'hd', detail: false }));

  afterAll(() => {
    cachedStd = undefined;
    cachedStdSimple = undefined;
    cachedHd = undefined;
    cachedHdSimple = undefined;
  });

  it('satisfies scale envelope, grounding, live primary/accent tinting, and detail/HD triangle budgets', () => {
    const std = getStd();
    const stdSimple = getStdSimple();
    const hd = getHd();
    const hdSimple = getHdSimple();

    for (const model of [std, hd]) {
      model.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(model);
      const size = box.getSize(new T.Vector3());
      for (const dim of [size.x, size.y, size.z]) {
        expect(Number.isFinite(dim)).toBe(true);
        if (isRealProp) {
          expect(dim).toBeGreaterThanOrEqual(0.16);
          expect(dim).toBeLessThanOrEqual(2.2);
        } else {
          expect(dim).toBeGreaterThan(0.5);
          expect(dim).toBeLessThan(5.0);
        }
      }
      if (isRealProp) expect(Math.max(size.x, size.y, size.z)).toBeGreaterThanOrEqual(0.34);
      expect(box.min.y).toBeGreaterThanOrEqual(-0.025);
      expect(box.min.y).toBeLessThanOrEqual(0.08);
    }

    expect(countVertices(stdSimple)).toBeLessThan(countVertices(std));
    expect(countVertices(hdSimple)).toBeLessThan(countVertices(hd));

    const stdTris = countTriangles(std);
    const hdTris = countTriangles(hd);
    expect(hdTris).toBeGreaterThan(stdTris * 2);
    expect(hdTris).toBeLessThanOrEqual(12000);

    const tinted = buildModel({ ...recipe, quality: 'standard', primary: '#ed5a19', accent: '#b6e623' });
    const hexes = collectHexes(tinted);
    expect(hexes.has('#ed5a19')).toBe(true);
    expect(hexes.has('#b6e623')).toBe(true);

    const bindings = (m: T.Group) => m.animations.map(c => [c.name, ...c.tracks.map(t => t.name)]);
    expect(bindings(hd)).toEqual(bindings(std));
    expect(bindings(stdSimple)).toEqual(bindings(std));
  });

  it('passes craft invariants, watertight coverage, zero Z-fighting, and zero floating/detachable regressions', () => {
    for (const [isDetail, model] of [[true, getStd()], [false, getStdSimple()], [true, getHd()]] as const) {
      const audit = auditModelCraft(model);
      expect(audit.meshCount).toBeGreaterThan(0);
      expect(audit.nonFiniteVertices).toBe(0);
      expect(audit.doubleSidedMeshes).toEqual([]);
      expect(audit.materialIssues).toEqual([]);
      expect(audit.minY).toBeGreaterThanOrEqual(-0.025);
      expect(audit.minY).toBeLessThanOrEqual(0.08);
      expect(audit.bottomToTopRatio).toBeGreaterThanOrEqual(0.55);
      expect(audit.backToFrontRatio).toBeGreaterThanOrEqual(0.55);
      expect(audit.leftRightBalance).toBeGreaterThanOrEqual(0.45);
      expect(audit.floatingComponents).toEqual([]);
      expect(audit.exposedZFightPairs).toEqual([]);
      expect(audit.rotatingRigOverlaps).toEqual([]);

      if (isDetail) {
        const caps = inspectAsset(model);
        for (const part of caps.detachableParts) {
          const node = model.getObjectByName(part.name);
          expect(node).toBeDefined();
          if (!node) continue;
          node.visible = false;
          const detached = auditModelCraft(model);
          node.visible = true;
          expect(detached.bottomToTopRatio).toBeGreaterThanOrEqual(0.55);
          expect(detached.backToFrontRatio).toBeGreaterThanOrEqual(0.55);
          expect(detached.floatingComponents).toEqual([]);
        }
      }
    }
  });

  it('animates cleanly at t = 0.193 * duration with zero animation detachments or mid-motion solid collisions', () => {
    const std = getStd();
    const caps = inspectAsset(std);
    expect(caps.riggedParts.length).toBeGreaterThanOrEqual(1);
    expect(std.animations.length).toBeGreaterThanOrEqual(1);

    for (const clip of std.animations) {
      const mixer = new T.AnimationMixer(std);
      const tracked = clip.tracks.map(track => {
        const { nodeName, propertyName } = T.PropertyBinding.parseTrackName(track.name);
        expect(['quaternion', 'position', 'scale']).toContain(propertyName);
        const node = std.getObjectByName(nodeName);
        if (!node) throw new Error(`Missing animation node ${nodeName}`);
        return { node, original: node.matrix.clone() };
      });
      std.updateMatrixWorld(true);
      for (const entry of tracked) entry.original.copy(entry.node.matrix);
      mixer.clipAction(clip).play();
      mixer.update(clip.duration * 0.193);
      std.updateMatrixWorld(true);
      expect(tracked.some(({ node, original }) => !node.matrix.equals(original))).toBe(true);
      mixer.stopAllAction();
      mixer.uncacheRoot(std);
    }

    const ctrl = createAssetController(std);
    for (const part of caps.riggedParts) {
      expect(ctrl.openPart(part.name)).not.toBe(0);
      expect(ctrl.closePart(part.name)).toBe(0);
    }
    ctrl.dispose();

    expect(findAnimationDetachments(std)).toEqual([]);
    expect(findMidMotionSolidCollisions(std)).toEqual([]);
    expect(findAnimationDetachments(getHd())).toEqual([]);
    expect(findMidMotionSolidCollisions(getHd())).toEqual([]);
  });

  it('holds craft invariants under toggled structural params and alternate colorways', () => {
    const altParams: Record<string, string | number | boolean> = {};
    for (const spec of item.params ?? []) {
      if (spec.type === 'toggle') altParams[spec.name] = !spec.default;
      else if (spec.type === 'range') altParams[spec.name] = spec.max;
      else if (spec.options.length > 1) {
        const next = spec.options.find(opt => opt.value !== spec.default) ?? spec.options[0];
        if (next) altParams[spec.name] = next.value;
      }
    }
    const alt = buildModel({ ...recipe, quality: 'standard', detail: true, params: altParams });
    const audit = auditModelCraft(alt);
    expect(audit.nonFiniteVertices).toBe(0);
    expect(audit.doubleSidedMeshes).toEqual([]);
    expect(audit.floatingComponents).toEqual([]);
    expect(audit.exposedZFightPairs).toEqual([]);
    expect(audit.bottomToTopRatio).toBeGreaterThanOrEqual(0.55);
    expect(audit.backToFrontRatio).toBeGreaterThanOrEqual(0.55);
    expect(findAnimationDetachments(alt)).toEqual([]);
    expect(findMidMotionSolidCollisions(alt)).toEqual([]);
  });
});
