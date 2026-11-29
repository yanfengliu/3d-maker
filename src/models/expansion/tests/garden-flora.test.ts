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
import { gardenFloraMeta, packTaxonomy } from '../meta/garden-flora';
import { gardenFloraPack } from '../packs/garden-flora';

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

describe('garden-flora metadata, taxonomy, and file conventions', () => {
  it('declares 20 unique garden flora assets with exact GF-01..GF-20 codes and cross-theme tags', () => {
    expect(packTaxonomy).toEqual({
      themeId: 'garden',
      themeLabel: 'Garden & Botanical',
      collectionId: 'garden-flora',
      collectionLabel: 'Flora, Planters & Botanicals',
      tags: ['garden', 'botanical', 'flora', 'exterior'],
    });
    expect(gardenFloraMeta).toHaveLength(20);
    expect(gardenFloraPack).toHaveLength(20);
    expect(new Set(gardenFloraMeta.map(m => m.id)).size).toBe(20);
    expect(new Set(gardenFloraMeta.map(m => m.name)).size).toBe(20);
    expect(gardenFloraMeta.map(m => m.code)).toEqual(
      Array.from({ length: 20 }, (_, i) => `GF-${String(i + 1).padStart(2, '0')}`),
    );
    expect(gardenFloraPack.map(a => a.id)).toEqual(gardenFloraMeta.map(m => m.id));
    for (const item of gardenFloraMeta) {
      expect(item.category).toBe('Object');
      expect(item.browseCategory).toBe(item.id === 'pumpkin-patch-mound' ? 'terrain' : 'prop');
      expect(item.pack).toBe('garden-flora');
      expect(item.theme).toBe('garden');
      expect(item.collection).toBe('garden-flora');
      expect(item.tags).toContain('garden');
      expect(item.tags).toContain('botanical');
      expect(item.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(item.params?.length ?? 0).toBeGreaterThanOrEqual(2);
      expect(item.params?.length ?? 0).toBeLessThanOrEqual(4);
    }
  });

  it('keeps meta free of Three.js imports and all pack source files <= 500 physical lines', () => {
    const metaPath = resolve(MODELS_DIR, 'expansion/meta/garden-flora.ts');
    const metaText = readFileSync(metaPath, 'utf8');
    expect(metaText).not.toMatch(/from\s+['"]three/);

    const files = [
      'expansion/meta/garden-flora.ts',
      'expansion/packs/garden-flora.ts',
      'expansion/tests/garden-flora.test.ts',
      'kits/garden-palette.ts',
      'kits/garden-grammar.ts',
      'kits/garden-botanical.ts',
      'kits/garden-flora-a.ts',
      'kits/garden-flora-b.ts',
      'kits/garden-flora-c.ts',
      'kits/garden-flora-d.ts',
    ];
    for (const rel of files) {
      const text = readFileSync(resolve(MODELS_DIR, rel), 'utf8');
      const lines = text.split(/\r\n|\r|\n/);
      if (lines[lines.length - 1] === '') lines.pop();
      expect(lines.length, `${rel} has ${String(lines.length)} lines`).toBeLessThanOrEqual(500);
      expect(text, `${rel} must not read control channels`).not.toMatch(/process\.env|import\.meta\.env|window\.location/);
    }
  });

  it('passes craft invariants across hero semantic knob extremes', () => {
    const hero = variationsByModel.get('terracotta-tiered-planter');
    if (!hero) throw new Error('Missing default variation for terracotta-tiered-planter');
    const extremes = [
      { colorway: 'english-cottage', flutedBowls: false, herbSpill: false, tone: 0 },
      { colorway: 'mediterranean-terracotta', flutedBowls: true, herbSpill: true, tone: 0.34 },
      { colorway: 'zen-stone', flutedBowls: true, herbSpill: false, tone: 1 },
      { colorway: 'botanical-conservatory', flutedBowls: false, herbSpill: true, tone: 0.65 },
    ];
    for (const params of extremes) {
      const model = buildModel({ ...hero.recipe, quality: 'standard', params });
      const audit = auditModelCraft(model);
      expect(audit.nonFiniteVertices).toBe(0);
      expect(audit.doubleSidedMeshes).toEqual([]);
      expect(audit.floatingComponents).toEqual([]);
      expect(audit.exposedZFightPairs).toEqual([]);
      expect(audit.rotatingRigOverlaps).toEqual([]);
      expect(findAnimationDetachments(model)).toEqual([]);
      expect(findMidMotionSolidCollisions(model)).toEqual([]);
    }
  });
});

describe.each(gardenFloraMeta)('$code $name ($id)', item => {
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
});
