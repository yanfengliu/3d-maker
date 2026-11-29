import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import { createAssetController, inspectAsset } from '../../../capabilities/runtime';
import { listVariations } from '../../../data/recipe';
import { findAnimationDetachments } from '../../craft-animation';
import { auditModelCraft } from '../../craft-invariants';
import { findMidMotionSolidCollisions } from '../../craft-motion-collision';
import { buildModel } from '../../index';
import { airportGearHandheldMeta, packTaxonomy } from '../meta/airport-gear-handheld';
import { airportGearHandheldPack } from '../packs/airport-gear-handheld';

const repoRoot = resolve(fileURLToPath(new URL('../../../..', import.meta.url)));
const variationsByModel = new Map(listVariations().map(v => [v.recipe.template, v]));

type TypedMesh = T.Mesh<T.BufferGeometry, T.Material | T.Material[]>;

function meshesOf(root: T.Object3D): TypedMesh[] {
  const out: TypedMesh[] = [];
  root.traverse(obj => {
    if (obj instanceof T.Mesh) out.push(obj as TypedMesh);
  });
  return out;
}

function countVertices(root: T.Object3D): number {
  return meshesOf(root).reduce((sum, m) => sum + m.geometry.getAttribute('position').count, 0);
}

function countTriangles(root: T.Object3D): number {
  const tris = meshesOf(root).reduce((sum, m) => {
    const geo = m.geometry;
    const count = geo.index?.count ?? geo.getAttribute('position').count;
    return sum + count / 3;
  }, 0);
  return Math.round(tris);
}

function renderedHexes(root: T.Object3D): Set<string> {
  const hexes = new Set<string>();
  for (const m of meshesOf(root)) {
    for (const mat of [m.material].flat()) {
      if (mat instanceof T.MeshStandardMaterial) hexes.add('#' + mat.color.getHexString());
    }
  }
  return hexes;
}

describe('airport-gear-handheld pack metadata, taxonomy, and file budgets', () => {
  it('declares 20 unique models (14 staff/travel handhelds + 6 airport wearables) with zero Three.js meta imports', () => {
    expect(packTaxonomy).toEqual({
      themeId: 'airport',
      themeLabel: 'Airport & Travel',
      collectionId: 'airport-staff-gear',
      collectionLabel: 'Staff & Travel Handhelds',
    });
    expect(airportGearHandheldMeta).toHaveLength(20);
    expect(airportGearHandheldPack).toHaveLength(20);
    expect(airportGearHandheldPack.map(d => d.id)).toEqual(airportGearHandheldMeta.map(m => m.id));
    expect(new Set(airportGearHandheldMeta.map(m => m.id)).size).toBe(20);
    expect(new Set(airportGearHandheldMeta.map(m => m.code)).size).toBe(20);
    expect(new Set(airportGearHandheldMeta.map(m => m.name)).size).toBe(20);

    const handhelds = airportGearHandheldMeta.filter(m => m.browseCategory === 'ultra');
    const wearables = airportGearHandheldMeta.filter(m => m.browseCategory === 'attachment');
    expect(handhelds).toHaveLength(14);
    expect(wearables).toHaveLength(6);
    for (const item of handhelds) expect(item.collection).toBe('airport-staff-gear');
    for (const item of wearables) expect(item.collection).toBe('airport-wearables');
    for (const item of airportGearHandheldMeta) {
      expect(item.category).toBe('Object');
      expect(item.pack).toBe('airport-gear-handheld');
      expect(item.theme).toBe('airport');
      expect(item.code).toMatch(/^AG-\d{2}$/);
    }

    const metaSrc = readFileSync(join(repoRoot, 'src/models/expansion/meta/airport-gear-handheld.ts'), 'utf8');
    expect(metaSrc).not.toMatch(/from\s+['"]three['"]/);
  });

  it('keeps every pack source file <= 500 physical lines', () => {
    const relPaths = [
      'src/models/expansion/meta/airport-gear-handheld.ts',
      'src/models/expansion/packs/airport-gear-handheld.ts',
      'src/models/expansion/packs/airport-gear-handheld-kit.ts',
      'src/models/expansion/packs/airport-gear-handheld-a.ts',
      'src/models/expansion/packs/airport-gear-handheld-b.ts',
      'src/models/expansion/packs/airport-gear-handheld-c.ts',
      'src/models/expansion/tests/airport-gear-handheld.test.ts',
    ];
    for (const rel of relPaths) {
      const lines = readFileSync(join(repoRoot, rel), 'utf8').split(/\r\n|\r|\n/);
      if (lines[lines.length - 1] === '') lines.pop();
      expect(lines.length, `${rel} exceeds 500 lines (${String(lines.length)})`).toBeLessThanOrEqual(500);
    }
  });
});

describe.each(airportGearHandheldPack)('$code $name ($id)', def => {
  const variation = variationsByModel.get(def.id);
  let cachedStd: T.Group | undefined;
  let cachedStdSimple: T.Group | undefined;
  let cachedHd: T.Group | undefined;
  let cachedHdSimple: T.Group | undefined;

  const getRecipe = () => {
    if (!variation) throw new Error(`Missing catalog variation for ${def.id}`);
    return variation.recipe;
  };
  const getStd = () => (cachedStd ??= buildModel({ ...getRecipe(), quality: 'standard', detail: true }));
  const getStdSimple = () => (cachedStdSimple ??= buildModel({ ...getRecipe(), quality: 'standard', detail: false }));
  const getHd = () => (cachedHd ??= buildModel({ ...getRecipe(), quality: 'hd', detail: true }));
  const getHdSimple = () => (cachedHdSimple ??= buildModel({ ...getRecipe(), quality: 'hd', detail: false }));

  afterAll(() => {
    cachedStd = undefined;
    cachedStdSimple = undefined;
    cachedHd = undefined;
    cachedHdSimple = undefined;
  });

  it('meets studio scale envelope, live primary/accent tinting, detail reduction, and HD triangle budgets', () => {
    const std = getStd();
    const stdSimple = getStdSimple();
    const hd = getHd();
    const hdSimple = getHdSimple();

    for (const scene of [std, hd]) {
      scene.updateMatrixWorld(true);
      const bounds = new T.Box3().setFromObject(scene);
      const size = bounds.getSize(new T.Vector3()).toArray();
      for (const dim of size) {
        expect(Number.isFinite(dim)).toBe(true);
        expect(dim).toBeGreaterThan(0.5);
        expect(dim).toBeLessThan(5.0);
      }
      expect(bounds.min.y).toBeGreaterThanOrEqual(-0.025);
      expect(bounds.min.y).toBeLessThanOrEqual(0.08);
    }

    const stdTris = countTriangles(std);
    const hdTris = countTriangles(hd);
    expect(hdTris).toBeGreaterThan(stdTris * 2);
    expect(hdTris).toBeLessThanOrEqual(12000);
    expect(countVertices(stdSimple)).toBeLessThan(countVertices(std));
    expect(countVertices(hdSimple)).toBeLessThan(countVertices(hd));

    const tinted = buildModel({ ...getRecipe(), quality: 'standard', primary: '#ed5a19', accent: '#b6e623' });
    const hexes = renderedHexes(tinted);
    expect(hexes.has('#ed5a19')).toBe(true);
    expect(hexes.has('#b6e623')).toBe(true);
  });

  it('passes craft audit, detachable hiding, animation detachment, and mid-motion solid collision checks', () => {
    for (const scene of [getStd(), getStdSimple(), getHd()]) {
      const audit = auditModelCraft(scene);
      expect(audit.meshCount).toBeGreaterThan(0);
      expect(audit.nonFiniteVertices).toBe(0);
      expect(audit.doubleSidedMeshes).toEqual([]);
      expect(audit.materialIssues).toEqual([]);
      expect(audit.floatingComponents).toEqual([]);
      expect(audit.exposedZFightPairs).toEqual([]);
      expect(audit.rotatingRigOverlaps).toEqual([]);
      expect(audit.minY).toBeGreaterThanOrEqual(-0.025);
      expect(audit.minY).toBeLessThanOrEqual(0.08);
      expect(audit.bottomToTopRatio).toBeGreaterThanOrEqual(0.55);
      expect(audit.backToFrontRatio).toBeGreaterThanOrEqual(0.55);
      expect(audit.leftRightBalance).toBeGreaterThanOrEqual(0.45);
    }

    const std = getStd();
    const hd = getHd();
    expect(findAnimationDetachments(std)).toEqual([]);
    expect(findAnimationDetachments(hd)).toEqual([]);
    expect(findMidMotionSolidCollisions(std)).toEqual([]);
    expect(findMidMotionSolidCollisions(hd)).toEqual([]);

    for (const part of def.detachableParts ?? []) {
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

  it('animates with non-zero motion at t = 0.193 * duration and exposes valid rigged/detachable controls', () => {
    const std = getStd();
    const hd = getHd();
    const bindings = (m: T.Group) => m.animations.map(c => [c.name, ...c.tracks.map(t => t.name)]);
    expect(bindings(hd)).toEqual(bindings(std));
    expect(hd.animations.length).toBeGreaterThanOrEqual(1);

    for (const clip of hd.animations) {
      const mixer = new T.AnimationMixer(hd);
      const tracked = clip.tracks.map(track => {
        const { nodeName, propertyName } = T.PropertyBinding.parseTrackName(track.name);
        expect(['quaternion', 'position', 'scale']).toContain(propertyName);
        const node = hd.getObjectByName(nodeName);
        if (!node) throw new Error(`Missing track target ${nodeName}`);
        return { node, original: node.matrix.clone() };
      });
      hd.updateMatrixWorld(true);
      for (const item of tracked) item.original.copy(item.node.matrix);
      mixer.clipAction(clip).play();
      mixer.update(clip.duration * 0.193);
      hd.updateMatrixWorld(true);
      expect(tracked.some(({ node, original }) => !node.matrix.equals(original))).toBe(true);
      mixer.stopAllAction();
      hd.updateMatrixWorld(true);
    }

    const caps = inspectAsset(hd);
    expect(caps.riggedParts.length).toBeGreaterThanOrEqual(1);
    const controller = createAssetController(hd);
    for (const part of caps.riggedParts) {
      expect(getStdSimple().getObjectByName(part.name)).toBeDefined();
      expect(controller.openPart(part.name)).not.toBe(0);
      controller.closePart(part.name);
    }
    for (const part of caps.detachableParts) {
      expect(getStdSimple().getObjectByName(part.name)).toBeDefined();
      expect(controller.isVisible(part.name)).toBe(true);
      controller.setVisible(part.name, false);
      expect(controller.isVisible(part.name)).toBe(false);
      controller.setVisible(part.name, true);
    }
    controller.dispose();
  });
});
