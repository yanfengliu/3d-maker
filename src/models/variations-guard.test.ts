import { existsSync, statSync } from 'node:fs';
import { siteAssetReplacements, variationReplacements } from '../data/model-replacements';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { catalog, listVariations } from '../data/recipe';
import {
  computeVariationLockEntry,
  validateVariationLock,
  type VariationLockfile,
} from './fingerprint';
import {
  BASE_LOCK_REL_PATH,
  collectGitLockBaselines,
  loadWorkspaceLock,
  mergeLockShards,
} from './lock-store';
import { DEFAULT_VARIATION_ID, modelVariations, variationKey } from './variations';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const baseLockAbsPath = resolve(repoRoot, BASE_LOCK_REL_PATH);

describe('model variation dataset registry and version history', () => {
  it('keeps the comparison evidence for every retired model available in the repository', () => {
    for (const item of [...Object.values(variationReplacements), ...Object.values(siteAssetReplacements)]) {
      const path = resolve(repoRoot, item.evidence);
      expect(path.startsWith(repoRoot + sep), item.evidence).toBe(true);
      expect(statSync(path).isFile(), item.evidence).toBe(true);
    }
  });

  it('registers valid, unique, kebab-case variations for existing templates', () => {
    const templateIds = new Set(catalog.map(entry => entry.id));
    const seen = new Set<string>();
    for (const variation of modelVariations) {
      expect(templateIds.has(variation.template), `Unknown template "${variation.template}"`).toBe(true);
      expect(variation.id).not.toBe(DEFAULT_VARIATION_ID);
      expect(variation.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(variation.label.trim().length).toBeGreaterThan(0);
      expect(variation.situation.trim().length).toBeGreaterThan(0);
      const key = variationKey(variation.template, variation.id);
      expect(seen.has(key), `Duplicate variation "${key}"`).toBe(false);
      seen.add(key);
    }
    expect(modelVariations.length).toBeGreaterThanOrEqual(5);
  });

  it('preserves every locked variation across base and per-pack lock shards and detects silent deletion or overwrite', () => {
    expect(existsSync(baseLockAbsPath), `Missing ${BASE_LOCK_REL_PATH}; run \`npm run variations:lock\`.`).toBe(true);
    const merged = loadWorkspaceLock(repoRoot);
    expect(merged.errors, merged.errors.join('\n')).toEqual([]);
    const live = listVariations().map(computeVariationLockEntry);
    const baselines = collectGitLockBaselines(repoRoot);
    const errors = validateVariationLock(merged.lock, live, baselines);
    expect(errors, errors.join('\n')).toEqual([]);
  }, 240_000);

  it('accepts a documented compatible replacement while rejecting capability loss, missing proof and cycles', () => {
    const cargo = listVariations('relay-drone').find(v => v.id === 'cargo-lifter');
    if (!cargo) throw new Error('Missing cargo lifter fixture');
    const entry = computeVariationLockEntry(cargo);
    const old = { ...entry, variation: 'earlier' };
    const oldKey = variationKey(old.template, old.variation), key = variationKey(entry.template, entry.variation);
    const lock: VariationLockfile = { version: 1, entries: { [oldKey]: old, [key]: entry }, repairs: [] };
    const comparison = { successor: key, improvement: 'Closed holes in the cargo rig.', evidence: 'comparison.md' };
    const records = { [oldKey]: comparison };
    expect(validateVariationLock(lock, [entry], [], records)).toEqual([]);
    expect(validateVariationLock(lock, [entry], [], {})).not.toEqual([]);
    expect(validateVariationLock(lock, [entry], [], { [oldKey]: { ...comparison, evidence: '' } })).not.toEqual([]);
    expect(validateVariationLock(lock, [entry], [], { [oldKey]: { ...comparison, successor: oldKey } })).not.toEqual([]);
    const regression = validateVariationLock(lock, [{ ...entry, riggedParts: [] }], [], records);
    expect(regression).toContain(`Replacement for "${oldKey}" lost riggedParts "CargoHook".`);
    const weakened = { ...lock, entries: { ...lock.entries, [oldKey]: { ...old, riggedParts: [] } } };
    expect(validateVariationLock(weakened, [entry], [{ ref: 'main', lock }], records)).toContain(
      `Retired variation "${oldKey}" changed its locked riggedParts from main.`,
    );
  });

  it('supports conflict-free per-pack lock shards and rejects cross-shard duplicates or shard wipes', () => {
    const [droneDefault, droneCargo] = listVariations('relay-drone');
    const bakeryWinter = listVariations('bakery-shopfront')[1];
    if (!droneDefault || !droneCargo || !bakeryWinter) throw new Error('Expected core sample variations');
    const sampleA = computeVariationLockEntry(droneDefault);
    const sampleB = computeVariationLockEntry(droneCargo);
    const sampleC = computeVariationLockEntry(bakeryWinter);
    const keyA = variationKey(sampleA.template, sampleA.variation);
    const keyB = variationKey(sampleB.template, sampleB.variation);
    const keyC = variationKey(sampleC.template, sampleC.variation);

    const baseShard: VariationLockfile = { version: 1, entries: { [keyA]: sampleA }, repairs: [] };
    const packAShard: VariationLockfile = { version: 1, entries: { [keyB]: sampleB }, repairs: [] };
    const packBShard: VariationLockfile = { version: 1, entries: { [keyC]: sampleC }, repairs: [] };

    // Two concurrent packs adding independent shards merge cleanly with zero overlap.
    const clean = mergeLockShards([
      { source: BASE_LOCK_REL_PATH, lock: baseShard },
      { source: 'src/models/locks/pack-a.lock.json', lock: packAShard },
      { source: 'src/models/locks/pack-b.lock.json', lock: packBShard },
    ]);
    expect(clean.errors).toEqual([]);
    expect(validateVariationLock(clean.lock, [sampleA, sampleB, sampleC], [{ ref: 'main', lock: baseShard }])).toEqual([]);

    // Duplicate key across two shards is rejected deterministically.
    const dup = mergeLockShards([
      { source: 'src/models/locks/pack-a.lock.json', lock: packAShard },
      { source: 'src/models/locks/pack-b.lock.json', lock: packAShard },
    ]);
    expect(dup.errors.some(msg => msg.includes('Duplicate locked variation'))).toBe(true);

    // Deleting a committed shard file is caught by Git baseline monotonicity.
    const afterDelete = mergeLockShards([
      { source: BASE_LOCK_REL_PATH, lock: baseShard },
      { source: 'src/models/locks/pack-a.lock.json', lock: packAShard },
    ]);
    const deleteErrors = validateVariationLock(afterDelete.lock, [sampleA, sampleB], [{ ref: 'main', lock: clean.lock }]);
    expect(deleteErrors.some(msg => msg.includes(keyC) && msg.includes('wiped'))).toBe(true);
  });

  it('deterministically rejects deletions, in-place overwrites, and lockfile tampering', () => {
    const [droneDefault, droneCargo] = listVariations('relay-drone');
    if (!droneDefault || !droneCargo) throw new Error('Expected relay-drone variations');
    const sampleA = computeVariationLockEntry(droneDefault);
    const sampleB = computeVariationLockEntry(droneCargo);
    const keyA = variationKey(sampleA.template, sampleA.variation);
    const keyB = variationKey(sampleB.template, sampleB.variation);
    const baseLock: VariationLockfile = {
      version: 1,
      entries: { [keyA]: sampleA, [keyB]: sampleB },
      repairs: [],
    };

    expect(validateVariationLock(baseLock, [sampleA, sampleB], [{ ref: 'main', lock: baseLock }])).toEqual([]);

    const deleteErrors = validateVariationLock(baseLock, [sampleA], [{ ref: 'main', lock: baseLock }]);
    expect(deleteErrors.some(msg => msg.includes(keyB) && msg.includes('deleted or renamed'))).toBe(true);

    const mutatedB = { ...sampleB, hdHash: 'sha256:mutated' };
    const overwriteErrors = validateVariationLock(baseLock, [sampleA, mutatedB], [{ ref: 'main', lock: baseLock }]);
    expect(overwriteErrors.some(msg => msg.includes(keyB) && msg.includes('changed its recipe or geometry fingerprint'))).toBe(true);

    const wipedLock: VariationLockfile = { version: 1, entries: { [keyA]: sampleA }, repairs: [] };
    const tamperDeleteErrors = validateVariationLock(wipedLock, [sampleA], [{ ref: 'main', lock: baseLock }]);
    expect(tamperDeleteErrors.some(msg => msg.includes(keyB) && msg.includes('wiped from src/models/variations.lock.json'))).toBe(true);

    const tamperedHashLock: VariationLockfile = {
      version: 1,
      entries: { [keyA]: sampleA, [keyB]: mutatedB },
      repairs: [],
    };
    const tamperHashErrors = validateVariationLock(tamperedHashLock, [sampleA, mutatedB], [{ ref: 'main', lock: baseLock }]);
    expect(tamperHashErrors.some(msg => msg.includes(keyB) && msg.includes('without a matching audited repair record'))).toBe(true);

    const bakeryWinter = listVariations('bakery-shopfront')[1];
    if (!bakeryWinter) throw new Error('Expected bakery-shopfront variation');
    const sampleC = computeVariationLockEntry(bakeryWinter);
    const keyC = variationKey(sampleC.template, sampleC.variation);
    const appendedLock: VariationLockfile = {
      version: 1,
      entries: { [keyA]: sampleA, [keyB]: sampleB, [keyC]: sampleC },
      repairs: [],
    };
    expect(validateVariationLock(appendedLock, [sampleA, sampleB, sampleC], [{ ref: 'main', lock: baseLock }])).toEqual([]);

    const auditedRepairLock: VariationLockfile = {
      version: 1,
      entries: { [keyA]: sampleA, [keyB]: mutatedB },
      repairs: [{
        key: keyB,
        date: '2026-11-27',
        reason: 'Fixed disconnected winch bracket strut on cargo-lifter',
        fromRecipeHash: sampleB.recipeHash,
        toRecipeHash: mutatedB.recipeHash,
        fromStandardHash: sampleB.standardHash,
        toStandardHash: mutatedB.standardHash,
        fromHdHash: sampleB.hdHash,
        toHdHash: mutatedB.hdHash,
      }],
    };
    expect(validateVariationLock(auditedRepairLock, [sampleA, mutatedB], [{ ref: 'main', lock: baseLock }])).toEqual([]);
    const erasedAuditErrors = validateVariationLock(
      { ...auditedRepairLock, repairs: [] },
      [sampleA, mutatedB],
      [{ ref: 'main', lock: auditedRepairLock }],
    );
    expect(erasedAuditErrors.some(msg => msg.includes('Repair audit record'))).toBe(true);

    const mutatedB2 = { ...mutatedB, hdHash: 'sha256:mutated-twice' };
    const chainedRepairLock: VariationLockfile = {
      version: 1,
      entries: { [keyA]: sampleA, [keyB]: mutatedB2 },
      repairs: [
        ...auditedRepairLock.repairs,
        {
          key: keyB,
          date: '2026-11-28',
          reason: 'Fixed mid-motion collision clearance on cargo-lifter',
          fromRecipeHash: mutatedB.recipeHash,
          toRecipeHash: mutatedB2.recipeHash,
          fromStandardHash: mutatedB.standardHash,
          toStandardHash: mutatedB2.standardHash,
          fromHdHash: mutatedB.hdHash,
          toHdHash: mutatedB2.hdHash,
        },
      ],
    };
    expect(validateVariationLock(chainedRepairLock, [sampleA, mutatedB2], [{ ref: 'HEAD~1', lock: baseLock }])).toEqual([]);
    const secondRepair = chainedRepairLock.repairs[1];
    if (!secondRepair) throw new Error('Expected second repair record');
    const brokenChainLock: VariationLockfile = {
      ...chainedRepairLock,
      repairs: [secondRepair],
    };
    const brokenChainErrors = validateVariationLock(brokenChainLock, [sampleA, mutatedB2], [{ ref: 'HEAD~1', lock: baseLock }]);
    expect(brokenChainErrors.some(msg => msg.includes('without a matching audited repair record'))).toBe(true);
  });
});
