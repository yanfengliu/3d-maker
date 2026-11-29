import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { replacementErrors, variationReplacements } from '../src/data/model-replacements.ts';
import { createServer } from 'vite';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const baseLockRel = 'src/models/variations.lock.json';
const shardsRelDir = 'src/models/locks';

function parseArgs(argv) {
  const repairs = new Map();
  let packFilter = null;
  let pendingKey = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--pack') {
      const value = (argv[++i] ?? '').trim();
      if (!value) throw new Error('--pack requires an expansion pack ID.');
      packFilter = value;
    } else if (arg === '--repair') {
      if (pendingKey !== null) throw new Error(`Missing --reason for --repair ${pendingKey}.`);
      pendingKey = argv[++i] ?? '';
      if (!pendingKey) throw new Error('--repair requires <template@variation>.');
    } else if (arg === '--reason') {
      const text = (argv[++i] ?? '').trim();
      if (pendingKey === null) throw new Error('--reason must follow --repair <template@variation>.');
      if (text.length < 12) throw new Error(`--reason for ${pendingKey} must explain the bug fix in at least 12 characters.`);
      repairs.set(pendingKey, text);
      pendingKey = null;
    } else if (arg === '--help' || arg === '-h') {
      console.log('Usage: npm run variations:lock [-- --pack <pack-id>] [-- --repair <template@variation> --reason "<bug fix reason>"]...');
      process.exit(0);
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  if (pendingKey !== null) throw new Error(`Missing --reason for --repair ${pendingKey}.`);
  return { repairs, packFilter };
}

function sameHashes(a, b) {
  return a.recipeHash === b.recipeHash && a.standardHash === b.standardHash && a.hdHash === b.hdHash;
}

function sortEntries(entries) {
  return Object.fromEntries(
    Object.keys(entries)
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
      .map(key => [key, entries[key]]),
  );
}

function loadLockFiles() {
  const files = new Map();
  const ownerByKey = new Map();
  const addFile = (relPath) => {
    const abs = resolve(rootDir, relPath);
    if (!existsSync(abs)) return;
    const data = JSON.parse(readFileSync(abs, 'utf8'));
    files.set(relPath, { version: 1, entries: { ...(data.entries ?? {}) }, repairs: [...(data.repairs ?? [])] });
    for (const key of Object.keys(data.entries ?? {})) {
      if (ownerByKey.has(key)) {
        throw new Error(`Duplicate locked variation "${key}" in both ${ownerByKey.get(key)} and ${relPath}.`);
      }
      ownerByKey.set(key, relPath);
    }
  };
  addFile(baseLockRel);
  const shardsAbs = resolve(rootDir, shardsRelDir);
  if (existsSync(shardsAbs)) {
    for (const name of readdirSync(shardsAbs).filter(f => f.endsWith('.lock.json')).sort()) {
      addFile(`${shardsRelDir}/${name}`);
    }
  }
  if (!files.has(baseLockRel)) {
    files.set(baseLockRel, { version: 1, entries: {}, repairs: [] });
  }
  return { files, ownerByKey };
}

const { repairs, packFilter } = parseArgs(process.argv.slice(2));
const server = await createServer({
  root: rootDir,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

try {
  const [{ listVariations }, { computeVariationLockEntry }, { variationKey }, { expansionPackOf, isExpansionPackId }] = await Promise.all([
    server.ssrLoadModule('/src/data/recipe.ts'),
    server.ssrLoadModule('/src/models/fingerprint.ts'),
    server.ssrLoadModule('/src/models/variations.ts'),
    server.ssrLoadModule('/src/models/expansion/meta.ts'),
  ]);

  if (packFilter && !isExpansionPackId(packFilter)) {
    throw new Error(`Unknown expansion pack "${packFilter}".`);
  }

  const { files, ownerByKey } = loadLockFiles();
  const targetShardRel = packFilter ? `${shardsRelDir}/${packFilter}.lock.json` : null;
  const allItems = listVariations();
  const items = packFilter ? allItems.filter(item => expansionPackOf(item.template) === packFilter) : allItems;

  const liveMap = new Map();
  for (const item of items) {
    const entry = computeVariationLockEntry(item);
    liveMap.set(variationKey(entry.template, entry.variation), entry);
  }

  const errors = replacementErrors(variationReplacements, new Set(ownerByKey.keys()), new Set(allItems.map(item => item.key)));
  for (const [key, ownerRel] of ownerByKey) {
    if (packFilter && ownerRel !== targetShardRel && expansionPackOf(key.split('@')[0]) !== packFilter) {
      continue;
    }
    const prev = files.get(ownerRel).entries[key];
    const live = liveMap.get(key);
    if (!live) {
      if (Object.hasOwn(variationReplacements, key)) continue; // The verification gate checks its live successor and compatibility.
      errors.push(`Refusing to update lockfile: previously locked variation "${key}" (${ownerRel}) is missing from code.`);
      continue;
    }
    if (!sameHashes(prev, live) && !repairs.has(key)) {
      errors.push(
        `Refusing to overwrite "${key}" (${ownerRel}): fingerprint changed. Add a new variation instead, or pass --repair ${key} --reason "<bug fix>" ONLY for a genuine broken-geometry bug fix.`,
      );
    }
  }
  for (const key of repairs.keys()) {
    if (!ownerByKey.has(key)) {
      errors.push(`Cannot --repair "${key}": it is not an existing locked variation.`);
    }
  }

  if (errors.length) {
    for (const msg of errors) console.error('ERROR:', msg);
    process.exitCode = 1;
  } else {
    const dirtyFiles = new Set();
    let added = 0;
    const repairedKeys = [];

    for (const [key, live] of liveMap) {
      const existingOwner = ownerByKey.get(key);
      if (!existingOwner) {
        const packId = expansionPackOf(live.template);
        const destRel = packId
          ? `${shardsRelDir}/${packId}.lock.json`
          : `${shardsRelDir}/variation-${live.template}--${live.variation}.lock.json`;
        if (!files.has(destRel)) {
          files.set(destRel, { version: 1, entries: {}, repairs: [] });
        }
        files.get(destRel).entries[key] = live;
        ownerByKey.set(key, destRel);
        dirtyFiles.add(destRel);
        added++;
      } else {
        const lockObj = files.get(existingOwner);
        const prev = lockObj.entries[key];
        if (repairs.has(key) && !sameHashes(prev, live)) {
          lockObj.entries[key] = live;
          lockObj.repairs.push({
            key,
            date: new Date().toISOString().slice(0, 10),
            reason: repairs.get(key),
            fromRecipeHash: prev.recipeHash,
            toRecipeHash: live.recipeHash,
            fromStandardHash: prev.standardHash,
            toStandardHash: live.standardHash,
            fromHdHash: prev.hdHash,
            toHdHash: live.hdHash,
          });
          dirtyFiles.add(existingOwner);
          repairedKeys.push(key);
        } else if (prev.label !== live.label || prev.situation !== live.situation) {
          lockObj.entries[key] = { ...prev, label: live.label, situation: live.situation };
          dirtyFiles.add(existingOwner);
        }
      }
    }

    for (const relPath of [...dirtyFiles].sort()) {
      const abs = resolve(rootDir, relPath);
      mkdirSync(dirname(abs), { recursive: true });
      const data = files.get(relPath);
      const payload = { version: 1, entries: sortEntries(data.entries), repairs: data.repairs };
      writeFileSync(abs, JSON.stringify(payload, null, 2) + '\n', 'utf8');
    }

    const totalLocked = ownerByKey.size;
    const writtenList = [...dirtyFiles].sort().join(', ');
    console.log(
      `Locked ${String(totalLocked)} total model variations (${String(added)} added${repairedKeys.length ? `, repaired ${String(repairedKeys.length)}: ${repairedKeys.join(', ')}` : ''})${dirtyFiles.size ? ` -> ${writtenList}` : ' (no changes)'}.`,
    );
  }
} finally {
  await server.close();
}
