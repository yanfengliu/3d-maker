import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { parseCapabilities, readCapabilities } from '../capabilities/schema';
import { catalog } from '../data/recipe';
import { buildAssetLod, createAssetLod } from '../sdk';
import { cloneForExport } from '../studio/export';

describe('buildAssetLod and createAssetLod (semantic procedural + generic multi-LOD)', () => {
  const sampleIds = ['relay-drone', 'field-rover', 'cargo-pod', 'signal-tower', 'bakery-shopfront', 'yellow-school-bus'];

  it('generates monotonic LOD0/LOD1/LOD2 + shadow proxies with preserved footprints across catalog archetypes', () => {
    for (const id of sampleIds) {
      const entry = catalog.find(r => r.id === id);
      expect(entry, `Missing catalog entry ${id}`).toBeDefined();
      if (!entry) continue;

      const bundle = buildAssetLod(entry.recipe);
      expect(bundle.tiers.length).toBe(3);
      expect(bundle.specs.length).toBe(3);

      const [s0, s1, s2] = bundle.specs;
      expect(s0).toBeDefined();
      expect(s1).toBeDefined();
      expect(s2).toBeDefined();
      if (!s0 || !s1 || !s2) continue;

      expect(s0.level).toBe(0);
      expect(s1.level).toBe(1);
      expect(s2.level).toBe(2);
      expect(s0.triangles).toBeGreaterThan(0);
      expect(s1.triangles).toBeLessThanOrEqual(s0.triangles);
      expect(s2.triangles).toBeLessThanOrEqual(s1.triangles);

      if (s0.triangles >= 400) {
        expect(s1.triangles, `${id} LOD1 ratio`).toBeLessThanOrEqual(Math.ceil(s0.triangles * 0.55));
        expect(s2.triangles, `${id} LOD2 ratio`).toBeLessThanOrEqual(Math.ceil(s0.triangles * 0.25));
      }

      expect(s0.errorMeters).toBe(0);
      expect(s1.errorMeters).toBeGreaterThan(0);
      expect(s2.errorMeters).toBeGreaterThan(s1.errorMeters);
      expect(s2.drawCalls).toBeLessThanOrEqual(1);

      expect(bundle.shadowProxy).not.toBeNull();
      const shadowIdx = bundle.shadowProxy?.getIndex();
      expect(shadowIdx).not.toBeNull();
      const shadowTris = Math.floor((shadowIdx?.count ?? 0) / 3);
      expect(shadowTris).toBeGreaterThan(0);
      expect(shadowTris).toBeLessThanOrEqual(180);

      const tier0Obj = bundle.tiers[0]?.object;
      expect(tier0Obj).toBeDefined();
      if (tier0Obj) {
        const caps = readCapabilities(tier0Obj);
        expect(caps?.lods?.length).toBe(3);
        const reparsed = parseCapabilities(caps);
        expect(reparsed?.lods).toEqual(bundle.specs);
      }

      bundle.dispose();
    }
  });

  it('builds a ready-to-render THREE.LOD with increasing SSE switch distances and works on arbitrary Three.js Object3Ds', () => {
    const custom = new T.Group();
    custom.name = 'CustomTerminal';
    const body = new T.Mesh(
      new T.BoxGeometry(12, 4, 8, 6, 4, 6),
      new T.MeshStandardMaterial({ color: 0x8ea3b8, roughness: 0.7 }),
    );
    body.position.y = 2;
    const dome = new T.Mesh(
      new T.SphereGeometry(2.5, 24, 16),
      new T.MeshStandardMaterial({ color: 0xd06b42, roughness: 0.5 }),
    );
    dome.position.set(0, 5.5, 0);
    const wing = new T.Mesh(
      new T.CylinderGeometry(0.6, 0.8, 5, 18, 4),
      new T.MeshStandardMaterial({ color: 0x3b4d63 }),
    );
    wing.position.set(-6, 2, 0);
    wing.scale.set(-1, 1, 1);
    custom.add(body, dome, wing);

    const { lod, bundle } = createAssetLod(custom, { viewportHeightPx: 1080, fovDeg: 45, maxErrorPx: 1.5 });
    expect(lod).toBeInstanceOf(T.LOD);
    expect(lod.levels.length).toBe(3);
    expect(lod.levels[0]?.distance).toBe(0);
    expect(lod.levels[1]?.distance ?? 0).toBeGreaterThan(0);
    expect(lod.levels[2]?.distance ?? 0).toBeGreaterThan(lod.levels[1]?.distance ?? 0);
    expect(bundle.specs[2]?.triangles ?? 999999).toBeLessThan((bundle.specs[0]?.triangles ?? 0) * 0.25);

    bundle.dispose();
    body.geometry.dispose();
    body.material.dispose();
    dome.geometry.dispose();
    dome.material.dispose();
    wing.geometry.dispose();
    wing.material.dispose();
  });

  it('embeds and preserves extras.formFoundry.lods during opt-in GLB export cloning', () => {
    const entry = catalog.find(r => r.id === 'cargo-pod');
    expect(entry).toBeDefined();
    if (!entry) return;
    const bundle = buildAssetLod(entry.recipe);
    const root0 = bundle.tiers[0]?.object;
    expect(root0).toBeDefined();
    if (root0) {
      const snap = cloneForExport(root0, { includeLods: true });
      const exportedCaps = readCapabilities(snap.root);
      expect(exportedCaps?.lods?.length).toBe(3);
      expect(exportedCaps?.lods?.[0]?.triangles).toBe(bundle.specs[0]?.triangles);
      snap.dispose();
    }
    bundle.dispose();
  });
});
