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
import { airportJanitorOpsMeta, packTaxonomy } from '../meta/airport-janitor-ops';
import { airportJanitorOpsPack } from '../packs/airport-janitor-ops';

type PaintedMesh = T.Mesh<T.BufferGeometry, T.MeshStandardMaterial | T.MeshStandardMaterial[]>;

const SELF_DIR = dirname(fileURLToPath(import.meta.url));
const EXPANSION_DIR = resolve(SELF_DIR, '..');
const variationsByModel = new Map(listVariations().map(v => [v.recipe.template, v]));

function meshes(root: T.Object3D): PaintedMesh[] {
  const out: PaintedMesh[] = [];
  root.traverse(obj => {
    if (obj instanceof T.Mesh) out.push(obj as PaintedMesh);
  });
  return out;
}

function countVertices(root: T.Object3D): number {
  return meshes(root).reduce((sum, part) => sum + part.geometry.getAttribute('position').count, 0);
}

function countTriangles(root: T.Object3D): number {
  return Math.round(
    meshes(root).reduce((sum, part) => {
      const count = part.geometry.index?.count ?? part.geometry.getAttribute('position').count;
      return sum + count / 3;
    }, 0),
  );
}

describe('airport-janitor-ops pack metadata, taxonomy, and file budgets', () => {
  it('declares 20 unique studio-scale airport janitor and terminal-ops assets with exact taxonomy', () => {
    expect(packTaxonomy).toEqual({
      themeId: 'airport',
      themeLabel: 'Airport & Travel',
      collectionId: 'airport-janitor',
      collectionLabel: 'Janitor & Custodial',
    });

    expect(airportJanitorOpsMeta).toHaveLength(20);
    expect(airportJanitorOpsPack).toHaveLength(20);
    expect(new Set(airportJanitorOpsMeta.map(m => m.id)).size).toBe(20);
    expect(new Set(airportJanitorOpsMeta.map(m => m.name)).size).toBe(20);
    expect(airportJanitorOpsMeta.map(m => m.code)).toEqual(
      Array.from({ length: 20 }, (_, i) => `AJ-${String(i + 1).padStart(2, '0')}`),
    );
    expect(airportJanitorOpsPack.map(a => a.id)).toEqual(airportJanitorOpsMeta.map(m => m.id));

    for (const [idx, item] of airportJanitorOpsMeta.entries()) {
      expect(item.category).toBe('Object');
      expect(item.browseCategory).toBe(item.id === 'airport-courtesy-cart' ? 'vehicle' : 'prop');
      expect(item.pack).toBe('airport-janitor-ops');
      expect(item.theme).toBe('airport');
      expect(item.collection).toBe(idx < 10 ? 'airport-janitor' : 'airport-terminal-ops');
      expect(item.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });

  it('keeps pack metadata free of Three.js imports and all pack source files <= 500 lines', () => {
    const packFiles = [
      resolve(EXPANSION_DIR, 'meta/airport-janitor-ops.ts'),
      resolve(EXPANSION_DIR, 'packs/airport-janitor-ops.ts'),
      resolve(EXPANSION_DIR, 'packs/airport-janitor-ops-kit.ts'),
      resolve(EXPANSION_DIR, 'packs/airport-janitor-ops-a.ts'),
      resolve(EXPANSION_DIR, 'packs/airport-janitor-ops-b.ts'),
      resolve(EXPANSION_DIR, 'packs/airport-janitor-ops-c.ts'),
      resolve(EXPANSION_DIR, 'tests/airport-janitor-ops.test.ts'),
    ];
    for (const file of packFiles) {
      const text = readFileSync(file, 'utf8');
      const lines = text.split(/\r\n|\r|\n/);
      if (lines[lines.length - 1] === '') lines.pop();
      expect(lines.length, `${file} has ${String(lines.length)} lines`).toBeLessThanOrEqual(500);
      expect(text, `${file} must not read control channels`).not.toMatch(/process\.env|import\.meta\.env|window\.location/);
      if (file.includes('/meta/')) {
        expect(text, `${file} must not import three`).not.toMatch(/from\s+['"]three/);
      }
    }
  });
});

describe.each(airportJanitorOpsPack)('$code $name ($id)', asset => {
  const entry = variationsByModel.get(asset.id);
  let cachedStd: T.Group | undefined;
  let cachedStdSimple: T.Group | undefined;
  let cachedHd: T.Group | undefined;
  let cachedHdSimple: T.Group | undefined;
  let cachedTinted: T.Group | undefined;

  const getRecipe = () => {
    if (!entry) throw new Error(`Missing auto-discovered variation for ${asset.id}`);
    return entry.recipe;
  };
  const getStd = () => (cachedStd ??= buildModel({ ...getRecipe(), quality: 'standard', detail: true }));
  const getStdSimple = () => (cachedStdSimple ??= buildModel({ ...getRecipe(), quality: 'standard', detail: false }));
  const getHd = () => (cachedHd ??= buildModel({ ...getRecipe(), quality: 'hd', detail: true }));
  const getHdSimple = () => (cachedHdSimple ??= buildModel({ ...getRecipe(), quality: 'hd', detail: false }));
  const getTinted = () => (
    cachedTinted ??= buildModel({ ...getRecipe(), quality: 'standard', primary: '#ed5a19', accent: '#b6e623' })
  );

  afterAll(() => {
    cachedStd = undefined;
    cachedStdSimple = undefined;
    cachedHd = undefined;
    cachedHdSimple = undefined;
    cachedTinted = undefined;
  });

  it('meets studio scale bounds, grounding, live primary/accent colors, HD triangle budget, and detail reduction', () => {
    const std = getStd();
    const stdSimple = getStdSimple();
    const hd = getHd();
    const hdSimple = getHdSimple();
    const tinted = getTinted();

    const tintedHexes = new Set(meshes(tinted).flatMap(p => [p.material].flat().map(m => m.color.getHexString())));
    expect(tintedHexes.has('ed5a19')).toBe(true);
    expect(tintedHexes.has('b6e623')).toBe(true);

    const defHexes = new Set(meshes(hd).flatMap(p => [p.material].flat().map(m => m.color.getHexString())));
    expect(defHexes.has(new T.Color(asset.primary).getHexString())).toBe(true);
    expect(defHexes.has(new T.Color(asset.accent).getHexString())).toBe(true);

    for (const model of [std, hd]) {
      model.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(model);
      const size = box.getSize(new T.Vector3()).toArray();
      for (const dim of size) {
        expect(Number.isFinite(dim)).toBe(true);
        expect(dim).toBeGreaterThan(0.5);
        expect(dim).toBeLessThan(5.0);
      }
      expect(box.min.y).toBeGreaterThanOrEqual(-0.025);
      expect(box.min.y).toBeLessThanOrEqual(0.08);
    }

    const stdTris = countTriangles(std);
    const hdTris = countTriangles(hd);
    expect(hdTris).toBeGreaterThan(stdTris * 2);
    expect(hdTris).toBeLessThanOrEqual(12000);

    expect(countVertices(stdSimple)).toBeLessThan(countVertices(std));
    expect(countVertices(hdSimple)).toBeLessThan(countVertices(hd));

    const bindings = (m: T.Group) => m.animations.map(c => [c.name, ...c.tracks.map(t => t.name)]);
    expect(bindings(hd)).toEqual(bindings(std));
    expect(bindings(stdSimple)).toEqual(bindings(std));
  });

  it('passes craft invariants, zero detachments, zero mid-motion solid collisions, and detachable visibility', () => {
    for (const [label, model] of [['standard', getStd()], ['std-simple', getStdSimple()], ['hd', getHd()]] as const) {
      const audit = auditModelCraft(model);
      expect(audit.meshCount, label).toBeGreaterThan(0);
      expect(audit.nonFiniteVertices, label).toBe(0);
      expect(audit.doubleSidedMeshes, label).toEqual([]);
      expect(audit.materialIssues, label).toEqual([]);
      expect(audit.floatingComponents, label).toEqual([]);
      expect(audit.exposedZFightPairs, label).toEqual([]);
      expect(audit.rotatingRigOverlaps, label).toEqual([]);
      expect(audit.minY, label).toBeGreaterThanOrEqual(-0.025);
      expect(audit.minY, label).toBeLessThanOrEqual(0.08);
      expect(audit.bottomToTopRatio, label).toBeGreaterThanOrEqual(0.55);
      expect(audit.backToFrontRatio, label).toBeGreaterThanOrEqual(0.55);
      expect(audit.leftRightBalance, label).toBeGreaterThanOrEqual(0.45);
    }

    const std = getStd();
    expect(findAnimationDetachments(std)).toEqual([]);
    expect(findMidMotionSolidCollisions(std)).toEqual([]);

    const caps = inspectAsset(std);
    expect(caps.riggedParts.length).toBeGreaterThanOrEqual(1);
    expect(caps.detachableParts.length).toBeGreaterThanOrEqual(1);
    for (const part of caps.detachableParts) {
      const node = std.getObjectByName(part.name);
      expect(node).toBeDefined();
      if (!node) continue;
      node.visible = false;
      const detached = auditModelCraft(std);
      node.visible = true;
      expect(detached.floatingComponents).toEqual([]);
      expect(detached.bottomToTopRatio).toBeGreaterThanOrEqual(0.55);
      expect(detached.backToFrontRatio).toBeGreaterThanOrEqual(0.55);
    }
  });

  it('plays animation clips with non-zero motion at t = 0.193 * duration and drives controller cleanly', () => {
    const model = getStd();
    expect(model.animations.length).toBeGreaterThanOrEqual(1);
    for (const clip of model.animations) {
      const mixer = new T.AnimationMixer(model);
      const tracked = clip.tracks.map(track => {
        const { nodeName, propertyName } = T.PropertyBinding.parseTrackName(track.name);
        expect(['quaternion', 'position', 'scale']).toContain(propertyName);
        const node = model.getObjectByName(nodeName);
        if (!node) throw new Error(`Missing animation node ${nodeName}`);
        return { node, original: node.matrix.clone() };
      });
      model.updateMatrixWorld(true);
      for (const item of tracked) item.original.copy(item.node.matrix);
      mixer.clipAction(clip).play();
      mixer.update(clip.duration * 0.193);
      model.updateMatrixWorld(true);
      expect(tracked.some(({ node, original }) => !node.matrix.equals(original))).toBe(true);
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      model.updateMatrixWorld(true);
    }

    const ctrl = createAssetController(model);
    for (const part of asset.riggedParts) {
      expect(ctrl.openPart(part.name)).not.toBe(0);
      expect(ctrl.closePart(part.name)).toBe(0);
    }
    for (const part of asset.detachableParts ?? []) {
      ctrl.setVisible(part.name, false);
      expect(ctrl.isVisible(part.name)).toBe(false);
      ctrl.setVisible(part.name, true);
      expect(ctrl.isVisible(part.name)).toBe(true);
    }
    ctrl.dispose();
  });
});
