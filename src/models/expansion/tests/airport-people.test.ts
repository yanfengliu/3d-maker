import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import { characterRig } from '../../../animation/rig';
import { createAssetController, inspectAsset } from '../../../capabilities/runtime';
import { listVariations } from '../../../data/recipe';
import { findAnimationDetachments } from '../../craft-animation';
import { auditModelCraft } from '../../craft-invariants';
import { findMidMotionSolidCollisions } from '../../craft-motion-collision';
import { buildModel } from '../../index';
import { airportPeopleMeta, packTaxonomy } from '../meta/airport-people';
import { airportPeoplePack } from '../packs/airport-people';

const repoRoot = resolve(fileURLToPath(new URL('../../../..', import.meta.url)));
const variationsByModel = new Map(listVariations().map(v => [v.recipe.template, v]));

const requiredBones = [
  'Hips', 'Spine', 'Chest', 'Neck', 'Head',
  'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
  'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
  'LeftUpLeg', 'LeftLeg', 'LeftFoot',
  'RightUpLeg', 'RightLeg', 'RightFoot',
] as const;

const packFiles = [
  'src/models/expansion/meta/airport-people.ts',
  'src/models/expansion/packs/airport-people.ts',
  'src/models/expansion/packs/airport-people-kit.ts',
  'src/models/expansion/packs/airport-people-a.ts',
  'src/models/expansion/packs/airport-people-b.ts',
  'src/models/expansion/tests/airport-people.test.ts',
] as const;

type PaintedMesh = T.Mesh<T.BufferGeometry, T.MeshStandardMaterial | T.MeshStandardMaterial[]>;

function meshes(root: T.Object3D): PaintedMesh[] {
  const out: PaintedMesh[] = [];
  root.traverse(obj => {
    if (obj instanceof T.Mesh) out.push(obj as PaintedMesh);
  });
  return out;
}

function vertices(root: T.Object3D): number {
  return meshes(root).reduce((sum, m) => sum + m.geometry.getAttribute('position').count, 0);
}

function triangles(root: T.Object3D): number {
  return Math.round(
    meshes(root).reduce((sum, m) => {
      const count = m.geometry.index?.count ?? m.geometry.getAttribute('position').count;
      return sum + count / 3;
    }, 0),
  );
}

describe('airport-people pack metadata, taxonomy, and file budgets', () => {
  it('declares 20 unique airport staff and traveler characters with zero Three.js imports in meta', () => {
    expect(packTaxonomy).toEqual({
      themeId: 'airport',
      themeLabel: 'Airport & Travel',
      collectionId: 'airport-staff',
      collectionLabel: 'Airport Staff',
    });
    expect(airportPeopleMeta).toHaveLength(20);
    expect(airportPeoplePack).toHaveLength(20);
    expect(airportPeoplePack.map(d => d.id)).toEqual(airportPeopleMeta.map(m => m.id));
    expect(new Set(airportPeopleMeta.map(m => m.id)).size).toBe(20);
    expect(new Set(airportPeopleMeta.map(m => m.code)).size).toBe(20);
    expect(new Set(airportPeopleMeta.map(m => m.name)).size).toBe(20);

    const staff = airportPeopleMeta.filter(m => m.collection === 'airport-staff');
    const travelers = airportPeopleMeta.filter(m => m.collection === 'airport-travelers');
    expect(staff).toHaveLength(10);
    expect(travelers).toHaveLength(10);

    for (const [idx, item] of airportPeopleMeta.entries()) {
      expect(item.category).toBe('Character');
      expect(item.browseCategory).toBe('character');
      expect(item.pack).toBe('airport-people');
      expect(item.theme).toBe('airport');
      expect(item.code).toBe(`AP-${String(idx + 1).padStart(2, '0')}`);
      expect(item.tags).toContain('airport');
      expect(item.primary).toMatch(/^#[\da-f]{6}$/i);
      expect(item.accent).toMatch(/^#[\da-f]{6}$/i);
      expect(item.description.trim().length).toBeGreaterThan(20);
    }

    const metaSrc = readFileSync(join(repoRoot, 'src/models/expansion/meta/airport-people.ts'), 'utf8');
    expect(metaSrc).not.toMatch(/from\s+['"]three['"]/);
  });

  it('keeps every airport-people source file <= 500 physical lines and free of env/url channels', () => {
    for (const rel of packFiles) {
      const text = readFileSync(join(repoRoot, rel), 'utf8');
      const lines = text.split(/\r\n|\r|\n/);
      if (lines[lines.length - 1] === '') lines.pop();
      expect(lines.length, `${rel} exceeds 500 lines (${String(lines.length)})`).toBeLessThanOrEqual(500);
      expect(text).not.toMatch(/process\.env|import\.meta\.env|window\.location/);
    }
  });
});

describe.each(airportPeopleMeta)('$code $name ($id)', item => {
  let stdCached: T.Group | undefined;
  let stdSimpleCached: T.Group | undefined;
  let hdCached: T.Group | undefined;
  let hdSimpleCached: T.Group | undefined;

  const getRecipe = () => {
    const variation = variationsByModel.get(item.id);
    if (!variation) throw new Error(`Missing variation for ${item.id}`);
    return variation.recipe;
  };
  const getStd = () => (stdCached ??= buildModel({ ...getRecipe(), quality: 'standard' }));
  const getStdSimple = () => (stdSimpleCached ??= buildModel({ ...getRecipe(), quality: 'standard', detail: false }));
  const getHd = () => (hdCached ??= buildModel({ ...getRecipe(), quality: 'hd' }));
  const getHdSimple = () => (hdSimpleCached ??= buildModel({ ...getRecipe(), quality: 'hd', detail: false }));

  afterAll(() => {
    stdCached = undefined;
    stdSimpleCached = undefined;
    hdCached = undefined;
    hdSimpleCached = undefined;
  });

  it('passes craft invariants across standard, hd, detail=false, and detachable hiding', () => {
    for (const model of [getStd(), getStdSimple(), getHd()]) {
      const audit = auditModelCraft(model);
      expect(audit.meshCount).toBeGreaterThan(0);
      expect(audit.nonFiniteVertices).toBe(0);
      expect(audit.floatingComponents).toEqual([]);
      expect(audit.exposedZFightPairs).toEqual([]);
      expect(audit.doubleSidedMeshes).toEqual([]);
      expect(audit.materialIssues).toEqual([]);
      expect(audit.rotatingRigOverlaps).toEqual([]);
      expect(audit.minY).toBeGreaterThanOrEqual(-0.025);
      expect(audit.minY).toBeLessThanOrEqual(0.08);
      expect(audit.bottomToTopRatio).toBeGreaterThanOrEqual(0.55);
      expect(audit.backToFrontRatio).toBeGreaterThanOrEqual(0.55);
      expect(audit.leftRightBalance).toBeGreaterThanOrEqual(0.45);
    }

    const std = getStd();
    const caps = inspectAsset(std);
    expect(caps.riggedParts.length).toBeGreaterThan(0);
    expect(caps.detachableParts.length).toBeGreaterThan(0);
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

  it('meets studio character bounds, HD>2x triangles, detail=false reduction, and exact tint overrides', () => {
    const std = getStd();
    const stdSimple = getStdSimple();
    const hd = getHd();
    const hdSimple = getHdSimple();

    for (const model of [std, hd]) {
      model.updateMatrixWorld(true);
      const size = new T.Box3().setFromObject(model).getSize(new T.Vector3());
      for (const dim of [size.x, size.y, size.z]) {
        expect(Number.isFinite(dim)).toBe(true);
        expect(dim).toBeGreaterThan(0.5);
        expect(dim).toBeLessThan(5.0);
      }
    }

    expect(vertices(stdSimple)).toBeLessThan(vertices(std));
    expect(vertices(hdSimple)).toBeLessThan(vertices(hd));
    const stdTris = triangles(std);
    const hdTris = triangles(hd);
    expect(hdTris).toBeGreaterThan(stdTris * 2);
    // Base 19-bone Suit SkinnedMesh is ~40k HD tris; keep added character gear compact.
    expect(hdTris).toBeLessThanOrEqual(62000);

    const tinted = buildModel({ ...getRecipe(), quality: 'standard', primary: '#123456', accent: '#ab4321' });
    const seenHexes = new Set<string>();
    for (const mesh of meshes(tinted)) {
      for (const mat of [mesh.material].flat()) {
        seenHexes.add('#' + mat.color.getHexString());
      }
    }
    expect(seenHexes.has('#123456')).toBe(true);
    expect(seenHexes.has('#ab4321')).toBe(true);
  });

  it('preserves full 19-bone humanoid rig, bone-mounted parts, animations, and interactive controls', () => {
    const hd = getHd();
    expect(characterRig(hd)).not.toBeNull();
    const skin = hd.getObjectByName('Suit');
    if (!(skin instanceof T.SkinnedMesh)) throw new Error('Missing Suit SkinnedMesh');
    const boneNames = skin.skeleton.bones.map(b => b.name);
    for (const name of requiredBones) expect(boneNames).toContain(name);

    expect(findAnimationDetachments(hd)).toEqual([]);
    expect(findMidMotionSolidCollisions(hd)).toEqual([]);

    const caps = inspectAsset(hd);
    for (const part of [...caps.riggedParts, ...caps.detachableParts]) {
      const node = hd.getObjectByName(part.name);
      expect(node, `Missing node ${part.name}`).toBeDefined();
      expect(getStdSimple().getObjectByName(part.name), `Missing detail=false node ${part.name}`).toBeDefined();
      let cur = node?.parent ?? null;
      let underBone = false;
      while (cur) {
        if (cur instanceof T.Bone) {
          underBone = true;
          break;
        }
        cur = cur.parent;
      }
      expect(underBone, `${part.name} must be mounted under a skeleton Bone`).toBe(true);
    }

    const controller = createAssetController(hd);
    try {
      for (const part of caps.riggedParts) {
        expect(controller.openPart(part.name)).not.toBe(0);
        controller.closePart(part.name);
      }
      for (const part of caps.detachableParts) {
        expect(controller.isVisible(part.name)).toBe(true);
        controller.setVisible(part.name, false);
        expect(controller.isVisible(part.name)).toBe(false);
        controller.setVisible(part.name, true);
      }
    } finally {
      controller.dispose();
    }
  });
});
