import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { AnimationClip } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { inspectAsset } from '../capabilities/runtime';
import { catalog, resolveVariationRecipe } from '../data/recipe';
import { buildModel } from '../models';
import { extraAssets } from '../models/collections';
import { COLLECTIONS_PACK_ID } from '../models/collections/meta';
import { registerExpansionPack, unregisterExpansionPack } from '../models/expansion/registry';
import * as sdkCore from '../sdk-core';
import {
  attachLazyMotionPack,
  hydrateAllCharacterClips,
  hydrateCharacterClip,
  isLazyClipUnhydrated,
} from './hydrate';
import { hydrateCharacterClip as lazyHydrateClip, loadCharacterAnimations } from './lazy';
import { decodeClipFromPack, decodeMotionPackBase64, parseMotionPack } from './pack-format';
import { buildHumanoidMotionPackBytes } from './pack-plugin';

interface RawClipJson {
  name: string;
  times: number[];
  hips: number[];
  tracks: Record<string, number[]>;
}

describe('binary humanoid motion pack and lazy clip hydration', () => {
  const packBytes = buildHumanoidMotionPackBytes();
  const pack = parseMotionPack(packBytes);

  it('round-trips all 85 source .clip.gz files losslessly in a compact <= 300 KiB binary pack', () => {
    const motionsDir = join(dirname(fileURLToPath(import.meta.url)), 'motions');
    const files = readdirSync(motionsDir).filter(f => f.endsWith('.clip.gz')).sort();
    expect(pack.headers.length).toBe(files.length);
    expect(packBytes.byteLength).toBeLessThanOrEqual(300 * 1024);

    let maxErr = 0;
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file) continue;
      const raw = JSON.parse(gunzipSync(readFileSync(join(motionsDir, file))).toString('utf8')) as RawClipJson;
      const decoded = decodeClipFromPack(pack, i);
      expect(decoded.name).toBe(raw.name);
      expect(decoded.times.length).toBe(raw.times.length);
      expect(decoded.hips.length).toBe(raw.hips.length);
      for (let k = 0; k < raw.times.length; k++) {
        maxErr = Math.max(maxErr, Math.abs((decoded.times[k] ?? 0) - (raw.times[k] ?? 0)));
      }
      for (let k = 0; k < raw.hips.length; k++) {
        maxErr = Math.max(maxErr, Math.abs((decoded.hips[k] ?? 0) - (raw.hips[k] ?? 0)));
      }
      expect(Object.keys(decoded.tracks)).toEqual(Object.keys(raw.tracks));
      for (const [trackName, rawVals] of Object.entries(raw.tracks)) {
        const decVals = decoded.tracks[trackName];
        expect(decVals?.length).toBe(rawVals.length);
        for (let k = 0; k < rawVals.length; k++) {
          maxErr = Math.max(maxErr, Math.abs((decVals?.[k] ?? 0) - (rawVals[k] ?? 0)));
        }
      }
    }
    expect(maxErr).toBeLessThan(1e-6);
  });

  it('attaches clips lazily without upfront track decoding, hydrates on demand, and deduplicates GLB round-trips', () => {
    const pilotRow = catalog.find(r => r.id === 'field-pilot');
    if (!pilotRow) throw new Error('Missing field-pilot');
    const pilot = buildModel(pilotRow.recipe);
    attachLazyMotionPack(pilot, pack);

    expect(pilot.animations).toHaveLength(87);
    expect(pilot.animations.slice(0, 2).map(c => c.name)).toEqual(['Idle', 'Walk']);
    expect(pilot.animations.map(c => c.name)).toEqual(
      expect.arrayContaining(['Run', 'Dance', 'Swimming', 'Idle (library)', 'Walk (library)']),
    );
    // Native clips are already hydrated; non-colliding library clips remain lazy placeholders.
    expect(isLazyClipUnhydrated(pilot.animations[0])).toBe(false);
    const swimming = pilot.animations.find(c => c.name === 'Swimming');
    if (!swimming) throw new Error('Missing Swimming');
    expect(isLazyClipUnhydrated(swimming)).toBe(true);
    expect(swimming.tracks).toHaveLength(0);
    expect(swimming.duration).toBeGreaterThan(0.5);

    // Single-clip on-demand hydration populates tracks in place without hydrating other clips.
    hydrateCharacterClip(pilot, swimming);
    expect(isLazyClipUnhydrated(swimming)).toBe(false);
    expect(swimming.tracks.length).toBeGreaterThan(10);
    const dancing = pilot.animations.find(c => c.name === 'Dance');
    expect(isLazyClipUnhydrated(dancing)).toBe(true);

    // Full hydration populates all remaining clips for GLB export.
    hydrateAllCharacterClips(pilot);
    expect(pilot.animations.every(c => !isLazyClipUnhydrated(c) && c.tracks.length > 0 && c.validate())).toBe(true);

    // Re-attaching onto a model with cloned exported clips deduplicates all 85 library clips cleanly.
    const roundTripped = buildModel(pilotRow.recipe);
    roundTripped.animations = pilot.animations.map(c => c.clone());
    attachLazyMotionPack(roundTripped, pack);
    expect(roundTripped.animations.map(c => c.name)).toEqual(pilot.animations.map(c => c.name));

    // Preserves custom clip collision suffixes identically to library.ts.
    const withCustom = buildModel(pilotRow.recipe);
    const custom = new AnimationClip('Dance', 3, []);
    withCustom.animations.unshift(custom);
    attachLazyMotionPack(withCustom, pack);
    expect(withCustom.animations[0]).toBe(custom);
    const libDance = withCustom.animations.find(c => c.name === 'Dance (library)');
    expect(libDance).toBeDefined();
    hydrateCharacterClip(withCustom, libDance);
    expect(libDance?.tracks.length).toBeGreaterThan(10);
  });

  it('builds core starters and standalone replaceBase variations cleanly through sdk-core without bundling motions', () => {
    const droneRow = catalog.find(r => r.id === 'relay-drone');
    const pilotRow = catalog.find(r => r.id === 'field-pilot');
    if (!droneRow || !pilotRow) throw new Error('Missing core catalog entries');
    const drone = sdkCore.createAsset(droneRow.recipe, { optimize: true });
    expect(drone.children.length).toBeGreaterThan(0);
    const pilot = sdkCore.createAsset(pilotRow.recipe);
    // Core SDK omits the 85-clip library until motions.js is explicitly attached.
    expect(pilot.animations).toHaveLength(2);

    // Standalone replaceBase variation retains static physics even if collections pack is not loaded.
    unregisterExpansionPack(COLLECTIONS_PACK_ID);
    try {
      expect(sdkCore.isPackLoaded(COLLECTIONS_PACK_ID)).toBe(false);
      const harbor = sdkCore.createAsset(resolveVariationRecipe('market-pavilion', 'harbor-timber-kit'));
      expect(inspectAsset(harbor).physics?.body).toBe('static');
    } finally {
      registerExpansionPack(COLLECTIONS_PACK_ID, extraAssets);
    }
  });

  it('prevents placeholder duplication on re-attach, validates corrupt packs, and hydrates custom-URL loads cleanly', async () => {
    // 1. Re-attaching onto a rebuilt model with transferred unhydrated placeholders stays at 87 clips (never 172).
    const pilotRow = catalog.find(r => r.id === 'field-pilot');
    if (!pilotRow) throw new Error('Missing field-pilot');
    const prevPilot = buildModel(pilotRow.recipe);
    attachLazyMotionPack(prevPilot, pack);
    const nextPilot = buildModel(pilotRow.recipe);
    nextPilot.animations.push(...prevPilot.animations.slice(nextPilot.animations.length));
    attachLazyMotionPack(nextPilot, pack);
    expect(nextPilot.animations).toHaveLength(87);
    const swim = nextPilot.animations.find(c => c.name === 'Swimming');
    expect(isLazyClipUnhydrated(swim)).toBe(true);
    hydrateCharacterClip(nextPilot, swim);
    expect(swim?.tracks.length).toBeGreaterThan(10);

    // 2. Base64 round-trip and negative corrupt-buffer checks.
    const b64Pack = decodeMotionPackBase64(Buffer.from(packBytes).toString('base64'));
    expect(b64Pack.headers.length).toBe(pack.headers.length);
    expect(() => parseMotionPack(new Uint8Array([1, 2, 3]))).toThrow(/truncated header/i);
    expect(() => parseMotionPack(new TextEncoder().encode('BAD!0000'))).toThrow(/magic/i);
    const badManifest = Buffer.from(JSON.stringify([
      { name: 'Zero', duration: 0, frames: 2, tracks: ['Hips'], byteOffset: 0, byteLength: 1 },
    ]));
    const badBuf = Buffer.alloc(8 + badManifest.length + 1);
    badBuf.write('FMBP', 0, 'ascii');
    badBuf.writeUInt32LE(badManifest.length, 4);
    badManifest.copy(badBuf, 8);
    expect(() => parseMotionPack(badBuf)).toThrow(/clip header/i);
    const protoManifest = Buffer.from(JSON.stringify([
      { name: 'Proto', duration: 1, frames: 2, tracks: ['__proto__'], byteOffset: 0, byteLength: 1 },
    ]));
    const protoBuf = Buffer.alloc(8 + protoManifest.length + 1);
    protoBuf.write('FMBP', 0, 'ascii');
    protoBuf.writeUInt32LE(protoManifest.length, 4);
    protoManifest.copy(protoBuf, 8);
    expect(() => parseMotionPack(protoBuf)).toThrow(/clip header/i);
    expect(() => decodeClipFromPack(pack, 999)).toThrow(/out of range/i);

    // 3. lazy.ts custom packUrl hydration and retry after a transient failure.
    const origFetch = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = vi.fn(() => {
      calls++;
      if (calls === 1) return Promise.resolve(new Response(null, { status: 503 }));
      const copy = new Uint8Array(packBytes.byteLength);
      copy.set(packBytes);
      return Promise.resolve(new Response(copy.buffer, { status: 200 }));
    });
    try {
      await expect(loadCharacterAnimations('https://example.test/custom.bin')).rejects.toThrow(/503/);
      const runtime = await loadCharacterAnimations('https://example.test/custom.bin');
      const customPilot = buildModel(pilotRow.recipe);
      runtime.hydrate.attachLazyMotionPack(customPilot, runtime.pack);
      const customSwim = customPilot.animations.find(c => c.name === 'Swimming');
      expect(isLazyClipUnhydrated(customSwim)).toBe(true);
      lazyHydrateClip(customPilot, customSwim);
      expect(isLazyClipUnhydrated(customSwim)).toBe(false);
      expect(customSwim?.tracks.length).toBeGreaterThan(10);
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
