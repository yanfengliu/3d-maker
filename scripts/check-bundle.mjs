import assert from 'node:assert/strict';
import replacements from '../src/data/model-replacements.json' with { type: 'json' };
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = join(repoRoot, 'dist');
const assetsDir = join(distDir, 'assets');
const expansionMetaDir = join(repoRoot, 'src/models/expansion/meta');

// Budgets in gzipped KiB: enforce code-splitting so motions, variation builders, dialogs, and GLTF addons never fold back into startup JS.
const MAX_ENTRY_GZIP_KIB = 145;
const MAX_INITIAL_JS_GZIP_KIB = 315;
const MAX_MOTION_PACK_KIB = 320;
const MAX_SDK_CORE_GZIP_KIB = 165;
const MAX_SDK_MOTIONS_GZIP_KIB = 25;
const MAX_SDK_SCENE_GZIP_KIB = 30;
const REQUIRED_LAZY_CHUNKS = [
  { prefix: 'pack-format-', label: 'binary motion pack decoder (fflate)' },
  { prefix: 'hydrate-', label: 'lazy character clip hydrator' },
  { prefix: 'GLTFLoader-', label: 'GLTFLoader' },
  { prefix: 'GLTFExporter-', label: 'GLTFExporter' },
  { prefix: 'asset-', label: 'lazy GLB importer and paint engine' },
  { prefix: 'variations-', label: 'variation geometry builders' },
  { prefix: 'dialogs-', label: 'import/export/AI dialogs' },
];

const discoveredExpansionPacks = readdirSync(expansionMetaDir)
  .filter(name => name.endsWith('.ts'))
  .map(name => name.slice(0, -3))
  .sort();
assert.ok(discoveredExpansionPacks.length >= 25, `Expected >= 25 expansion packs in ${expansionMetaDir}.`);
const EXPECTED_SDK_PACKS = ['collections', 'variations', ...discoveredExpansionPacks];

function gzipKiB(filePath) {
  return gzipSync(readFileSync(filePath)).byteLength / 1024;
}

function collectStaticImportClosure(entryPath, seen = new Set()) {
  const abs = resolve(entryPath);
  assert.ok(existsSync(abs), `Broken relative import target in built SDK bundle: ${abs}`);
  if (seen.has(abs)) return seen;
  seen.add(abs);
  const src = readFileSync(abs, 'utf8');
  for (const m of src.matchAll(/\b(?:import|export)\s+[^'"]*?from\s*["'](\.[^"']+)["']|\bimport\s*["'](\.[^"']+)["']/g)) {
    const rel = m[1] ?? m[2];
    if (rel) collectStaticImportClosure(resolve(dirname(abs), rel), seen);
  }
  return seen;
}

function readExportedSymbols(filePath) {
  const src = readFileSync(filePath, 'utf8');
  const exportBlockMatch = src.match(/export\s*\{([^}]+)\}\s*;?\s*$/);
  assert.ok(exportBlockMatch, `Could not locate ES export list in built ${filePath}.`);
  return new Set(
    exportBlockMatch[1]
      .split(',')
      .map(part => {
        const pieces = part.trim().split(/\s+as\s+/);
        return (pieces[1] ?? pieces[0] ?? '').trim();
      })
      .filter(Boolean),
  );
}

const indexHtmlPath = join(distDir, 'index.html');
assert.ok(existsSync(indexHtmlPath), 'Missing dist/index.html; run npm run build first.');
const html = readFileSync(indexHtmlPath, 'utf8');

const initialAssets = new Set();
for (const match of html.matchAll(/(?:src|href)="\.\/assets\/([^"]+\.js)"/g)) {
  if (match[1]) initialAssets.add(match[1]);
}
assert.ok(initialAssets.size > 0, 'No startup JS assets found in dist/index.html.');

const entryJs = [...initialAssets].find(file => /^index-.*\.js$/.test(file));
assert.ok(entryJs, `No entry index-*.js script found in dist/index.html (${[...initialAssets].join(', ')}).`);

const entryKiB = gzipKiB(join(assetsDir, entryJs));
let totalInitialKiB = 0;
const breakdown = [];
for (const file of [...initialAssets].sort()) {
  const kib = gzipKiB(join(assetsDir, file));
  totalInitialKiB += kib;
  breakdown.push(`${file}=${kib.toFixed(1)}KiB`);
}

assert.ok(
  entryKiB <= MAX_ENTRY_GZIP_KIB,
  `Startup entry ${entryJs} is ${entryKiB.toFixed(1)} KiB gzip (budget <= ${String(MAX_ENTRY_GZIP_KIB)} KiB). Check for accidental static imports of lazy chunks.`,
);
assert.ok(
  totalInitialKiB <= MAX_INITIAL_JS_GZIP_KIB,
  `Initial JS loaded by index.html is ${totalInitialKiB.toFixed(1)} KiB gzip (budget <= ${String(MAX_INITIAL_JS_GZIP_KIB)} KiB): ${breakdown.join(', ')}.`,
);

const allAssets = readdirSync(assetsDir);
assert.ok(
  !allAssets.some(name => name.startsWith('library-') && name.endsWith('.js')),
  'Found legacy base64 library-*.js chunk in dist/assets/; browser studio must use dist/motions/humanoid-motions.bin.',
);
for (const lazy of REQUIRED_LAZY_CHUNKS) {
  const file = allAssets.find(name => name.startsWith(lazy.prefix) && name.endsWith('.js'));
  assert.ok(file, `Expected lazy chunk ${lazy.prefix}*.js (${lazy.label}) in dist/assets/ — it was folded into another bundle.`);
  assert.ok(
    !initialAssets.has(file),
    `Lazy chunk ${file} (${lazy.label}) is referenced by dist/index.html on startup! Keep it dynamically imported.`,
  );
}

// Verify compact binary humanoid motion pack.
const motionPackPath = join(distDir, 'motions/humanoid-motions.bin');
assert.ok(existsSync(motionPackPath), 'Missing dist/motions/humanoid-motions.bin.');
const motionPackBytes = readFileSync(motionPackPath);
assert.equal(motionPackBytes.subarray(0, 4).toString('ascii'), 'FMBP', 'Invalid magic in dist/motions/humanoid-motions.bin.');
const motionPackKiB = motionPackBytes.byteLength / 1024;
assert.ok(
  motionPackKiB <= MAX_MOTION_PACK_KIB,
  `dist/motions/humanoid-motions.bin is ${motionPackKiB.toFixed(1)} KiB (budget <= ${String(MAX_MOTION_PACK_KIB)} KiB).`,
);

// Verify built studio-sdk.js actually exports every symbol documented in public/llms.txt.
const sdkPath = join(distDir, 'studio-sdk.js');
assert.ok(existsSync(sdkPath), 'Missing dist/studio-sdk.js.');
const exportedSymbols = readExportedSymbols(sdkPath);
const llmsText = readFileSync(join(repoRoot, 'public/llms.txt'), 'utf8');
const sdkLine = llmsText.match(/studio-sdk\.js` exports ([^\n]+)/)?.[1] ?? '';
const documentedSdkSymbols = [...sdkLine.matchAll(/`([a-zA-Z0-9_]+)(?:\([^)]*\))?`/g)].map(m => m[1]);
assert.ok(documentedSdkSymbols.length >= 3, 'Expected documented studio-sdk.js exports in public/llms.txt.');
for (const sym of documentedSdkSymbols) {
  assert.ok(exportedSymbols.has(sym), `public/llms.txt documents studio-sdk.js export "${sym}", but built dist/studio-sdk.js exports: ${[...exportedSymbols].join(', ')}`);
}

// Verify modular tree-shakeable SDK outputs under dist/sdk/.
const sdkCorePath = join(distDir, 'sdk/core.js');
const sdkMotionsPath = join(distDir, 'sdk/motions.js');
const sdkScenePath = join(distDir, 'sdk/scene.js');
assert.ok(existsSync(sdkCorePath), 'Missing modular SDK entry dist/sdk/core.js.');
assert.ok(existsSync(sdkMotionsPath), 'Missing modular SDK entry dist/sdk/motions.js.');
assert.ok(existsSync(sdkScenePath), 'Missing modular SDK entry dist/sdk/scene.js.');
const coreExports = readExportedSymbols(sdkCorePath);
for (const sym of [...documentedSdkSymbols, 'registerPack', 'isPackLoaded']) {
  assert.ok(coreExports.has(sym), `dist/sdk/core.js missing expected export "${sym}".`);
}
const motionsExports = readExportedSymbols(sdkMotionsPath);
for (const sym of ['loadCharacterMotions', 'attachCharacterMotions', 'hydrateCharacterClip', 'hydrateAllCharacterClips']) {
  assert.ok(motionsExports.has(sym), `dist/sdk/motions.js missing expected export "${sym}".`);
}
const sceneRequiredSymbols = [
  'simplifyGeometry',
  'buildAssetLodBundle',
  'createAssetLod',
  'SceneBatchManager',
  'SceneLodController',
  'SpatialHashGrid',
  'buildHlodCluster',
  'computeProjectionScale',
  'computeProjectedPixels',
  'computeProjectedErrorPx',
  'selectLodLevel',
  'shouldCastShadow',
];
for (const sym of [...sceneRequiredSymbols, 'buildAssetLod']) {
  assert.ok(exportedSymbols.has(sym), `dist/studio-sdk.js missing scene-scaling export "${sym}".`);
}
const sceneExports = readExportedSymbols(sdkScenePath);
for (const sym of sceneRequiredSymbols) {
  assert.ok(sceneExports.has(sym), `dist/sdk/scene.js missing expected export "${sym}".`);
}
const sdkCoreClosure = [...collectStaticImportClosure(sdkCorePath)];
const sdkMetaChunk = sdkCoreClosure.find(p => /[/\\]catalog-meta-[^/\\]+\.js$/.test(p));
assert.ok(sdkMetaChunk, 'Expected modular SDK core to split catalog-meta chunk.');
assert.equal(
  collectStaticImportClosure(sdkMetaChunk).size,
  1,
  `Modular SDK ${sdkMetaChunk} must be pure metadata with zero runtime imports.`,
);
const sdkCoreKiB = sdkCoreClosure.reduce((sum, p) => sum + gzipKiB(p), 0);
const sdkMotionsClosure = [...collectStaticImportClosure(sdkMotionsPath)];
const sdkMotionsKiB = sdkMotionsClosure.reduce((sum, p) => sum + gzipKiB(p), 0);
const sdkSceneClosure = [...collectStaticImportClosure(sdkScenePath)];
const sdkSceneKiB = sdkSceneClosure.reduce((sum, p) => sum + gzipKiB(p), 0);
assert.ok(
  sdkCoreKiB <= MAX_SDK_CORE_GZIP_KIB,
  `dist/sdk/core.js (+ shared chunks) is ${sdkCoreKiB.toFixed(1)} KiB gzip (budget <= ${String(MAX_SDK_CORE_GZIP_KIB)} KiB).`,
);
assert.ok(
  sdkMotionsKiB <= MAX_SDK_MOTIONS_GZIP_KIB,
  `dist/sdk/motions.js (+ shared chunks) is ${sdkMotionsKiB.toFixed(1)} KiB gzip (budget <= ${String(MAX_SDK_MOTIONS_GZIP_KIB)} KiB).`,
);
assert.ok(
  sdkSceneKiB <= MAX_SDK_SCENE_GZIP_KIB,
  `dist/sdk/scene.js (+ shared chunks) is ${sdkSceneKiB.toFixed(1)} KiB gzip (budget <= ${String(MAX_SDK_SCENE_GZIP_KIB)} KiB).`,
);
assert.ok(
  !sdkSceneClosure.some(p => p.includes('/packs/') || p.endsWith('/core.js') || p.endsWith('/motions.js')),
  `dist/sdk/scene.js must remain catalog-free; closure imported: ${sdkSceneClosure.join(', ')}`,
);
const forbiddenSceneTokens = ['relay-drone', 'bakery-shopfront', 'yellow-school-bus', 'humanoid-motions'];
for (const closureFile of sdkSceneClosure) {
  const code = readFileSync(closureFile, 'utf8');
  for (const token of forbiddenSceneTokens) {
    assert.ok(
      !code.includes(token),
      `dist/sdk/scene.js closure file ${closureFile} appears to inline catalog/motion code (matched "${token}").`,
    );
  }
}
for (const pack of EXPECTED_SDK_PACKS) {
  const packPath = join(distDir, `sdk/packs/${pack}.js`);
  assert.ok(existsSync(packPath), `Missing modular SDK pack dist/sdk/packs/${pack}.js.`);
  collectStaticImportClosure(packPath);
}

// Verify generated dist/catalog.json and dist/agent-schema.json stay 100% synchronized.
const catalogPath = join(distDir, 'catalog.json');
assert.ok(existsSync(catalogPath), 'Missing dist/catalog.json.');
const parsedCatalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
assert.ok(Array.isArray(parsedCatalog) && parsedCatalog.length >= 606, 'dist/catalog.json is missing original entries.');

const agentSchemaPath = join(distDir, 'agent-schema.json');
assert.ok(existsSync(agentSchemaPath), 'Missing generated dist/agent-schema.json.');
const parsedSchema = JSON.parse(readFileSync(agentSchemaPath, 'utf8'));
assert.deepEqual(
  parsedSchema.properties?.template?.enum,
  [...new Set([...parsedCatalog.map(row => row.id), ...Object.keys(replacements.variations).map(key => key.split('@')[0])])],
  'dist/agent-schema.json template enum drifted out of sync with dist/catalog.json.',
);

console.log(
  `Bundle check passed: startup JS ${totalInitialKiB.toFixed(1)} KiB gzip (${breakdown.join(', ')}); binary motion pack ${motionPackKiB.toFixed(1)} KiB; modular SDK core ${sdkCoreKiB.toFixed(1)} KiB gzip + scene ${sdkSceneKiB.toFixed(1)} KiB gzip + motions ${sdkMotionsKiB.toFixed(1)} KiB gzip + ${String(EXPECTED_SDK_PACKS.length)} packs; ${String(parsedCatalog.length)} templates synced in catalog.json and agent-schema.json.`,
);
