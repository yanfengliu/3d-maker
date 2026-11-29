import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { currentModelKey, replacementErrors, siteAssetReplacements, type Replacements } from './model-replacements';

const root = new URL('../../', import.meta.url);
const catalogPath = 'public/datasets/site-assets/catalog.json';
const catalogFile = new URL(catalogPath, root);
interface SiteCatalog {
  schemaVersion: number;
  assets: { id: string; versions: { version: number; file: string; bytes: number; sha256: string }[] }[];
}
const catalog = JSON.parse(readFileSync(catalogFile, 'utf8')) as SiteCatalog;

function unchangedReleases(current: SiteCatalog, earlier: SiteCatalog, replacements: Replacements = siteAssetReplacements): boolean {
  const active = new Map<string, SiteCatalog['assets'][number]['versions'][number]>(current.assets.flatMap(a => a.versions.map(v => [`${a.id}/${String(v.version)}`, v] as const)));
  return earlier.assets.every(a => a.versions.every(v => {
    const key = `${a.id}/${String(v.version)}`;
    const live = active.get(key);
    if (live) return isDeepStrictEqual(live, v);
    if (!Object.hasOwn(replacements, key)) return false;
    return active.has(currentModelKey(key, replacements));
  }));
}

describe('versioned site assets', () => {
  it('preserves historical release records and accepts explicitly retired versions', () => {
    const git = (...args: string[]) => execFileSync('git', args, { cwd: fileURLToPath(root), encoding: 'utf8' }).trim();
    const history = git('log', '--format=%H', 'HEAD', '--', catalogPath);
    for (const sha of history.split(/\s+/).filter(Boolean)) {
      const old = JSON.parse(git('show', sha + ':' + catalogPath)) as SiteCatalog;
      expect(unchangedReleases(catalog, old), sha).toBe(true);
    }
  });

  it('allows appended versions and rejects edits or removal of any prior version', () => {
    const release = { version: 1, file: 'roof/v1.glb', bytes: 42, sha256: 'example', dimensionsMetres: { width: 10 } };
    const before = { schemaVersion: 1, assets: [{ id: 'roof', versions: [release] }] };
    const v2 = { ...release, version: 2, file: 'roof/v2.glb' };
    const after = { schemaVersion: 1, assets: [{ id: 'roof', versions: [structuredClone(release), v2] }] };
    expect(unchangedReleases(after, before)).toBe(true);
    expect(unchangedReleases(before, after)).toBe(false);
    const retired = { 'roof/1': { successor: 'roof/2', improvement: 'Closed the roof seams.', evidence: 'docs/roof-comparison.md' } };
    const onlyV2 = { ...after, assets: [{ id: 'roof', versions: [v2] }] };
    expect(unchangedReleases(onlyV2, before)).toBe(false);
    expect(unchangedReleases(onlyV2, before, retired)).toBe(true);
    const edited = { ...release, dimensionsMetres: { width: 1 } };
    after.assets = [{ id: 'roof', versions: [edited, v2] }];
    expect(unchangedReleases(after, before)).toBe(false);
  });

  it('pins complete release metadata even when earlier commits are unavailable locally', () => {
    const records: Record<string, string> = {};
    for (const asset of catalog.assets) {
      for (const release of asset.versions) {
        // Sort object keys throughout; retain array order and ignore JSON whitespace.
        const keys = new Set<string>();
        JSON.stringify(release, (key, value: unknown) => { keys.add(key); return value; });
        const bytes = JSON.stringify(release, [...keys].sort());
        records[asset.id + '/' + String(release.version)] = createHash('sha256').update(bytes).digest('hex');
      }
    }
    const pinned: Record<string, string> = {
      'sfo-international-roof/1': 'aa283770dec730727f2da3907097185477cceb76753ac7297b019290a5796f55',
      'sfo-family-traveller-distant/1': '08193f5525149ee185782252a25650bc56faac7c998154991166cc442549622f',
      'sfo-family-traveller-distant/2': '947eb7fd7dd90a3e76b284754a26d3a33ef4b9e42cb076bb2619cf52f04cdc38',
      'sfo-terminal-stair/1': '324ccc9f96b55c21a44efcb39b33a32907e41921a56719a6de5ad1c5a635020f',
    };
    const retired = siteAssetReplacements;
    expect(replacementErrors(retired, new Set(Object.keys(pinned)), new Set(Object.keys(records)))).toEqual([]);
    for (const [key, { successor }] of Object.entries(retired)) {
      const [id, version] = key.split('/');
      const [nextId, nextVersion] = successor.split('/');
      expect(nextId).toBe(id);
      expect(Number(nextVersion)).toBeGreaterThan(Number(version));
    }
    expect(records).toEqual(Object.fromEntries(Object.entries(pinned).filter(([key]) => !Object.hasOwn(retired, key))));
  });

  it('serves the original SFO roof version and every listed binary with its recorded digest', () => {
    expect(catalog.schemaVersion).toBe(1);
    expect(new Set(catalog.assets.map(asset => asset.id)).size).toBe(catalog.assets.length);
    const roof = catalog.assets.find(asset => asset.id === 'sfo-international-roof');
    if (!Object.hasOwn(siteAssetReplacements, 'sfo-international-roof/1')) expect(roof?.versions[0]).toMatchObject({
      version: 1,
      file: 'sfo-international-roof/v1.glb',
      sha256: '96957c35b1b56a920176788c6b6a512a804bac540e85427b0fe648cdee09db2c',
    });
    for (const asset of catalog.assets) {
      asset.versions.forEach((release, i) => {
        const previous = asset.versions[i - 1]?.version ?? 0;
        expect(Number.isSafeInteger(release.version) && release.version > previous).toBe(true);
        for (let skipped = previous + 1; skipped < release.version; skipped++) {
          expect(Object.hasOwn(siteAssetReplacements, `${asset.id}/${String(skipped)}`)).toBe(true);
        }
        expect(release.file).toBe(asset.id + '/v' + String(release.version) + '.glb');
        const glb = readFileSync(new URL(release.file, catalogFile));
        expect(glb.toString('ascii', 0, 4)).toBe('glTF');
        expect(glb.readUInt32LE(4)).toBe(2);
        expect(glb.readUInt32LE(8)).toBe(release.bytes);
        expect(glb.length).toBe(release.bytes);
        expect(createHash('sha256').update(glb).digest('hex')).toBe(release.sha256);
      });
    }
  });
});
