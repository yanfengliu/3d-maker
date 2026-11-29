import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { BaselineLock, VariationLockEntry, VariationLockfile, VariationRepairRecord } from './fingerprint';

export const BASE_LOCK_REL_PATH = 'src/models/variations.lock.json';
export const LOCK_SHARDS_REL_DIR = 'src/models/locks';

export interface LockShardPart {
  readonly source: string;
  readonly lock: VariationLockfile;
}

export interface MergedLockResult {
  readonly lock: VariationLockfile;
  readonly ownerByKey: ReadonlyMap<string, string>;
  readonly errors: string[];
}

function isValidLockShape(raw: unknown): raw is VariationLockfile {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return obj.version === 1 && typeof obj.entries === 'object' && obj.entries !== null && Array.isArray(obj.repairs);
}

/**
 * Merge the base `variations.lock.json` and any per-pack shard files in `src/models/locks/*.lock.json`
 * into a single deterministic lockfile view, rejecting duplicate keys across shards or malformed headers.
 */
export function mergeLockShards(parts: readonly LockShardPart[]): MergedLockResult {
  const entries: Record<string, VariationLockEntry> = {};
  const repairs: VariationRepairRecord[] = [];
  const ownerByKey = new Map<string, string>();
  const errors: string[] = [];

  for (const { source, lock } of parts) {
    if (!isValidLockShape(lock)) {
      errors.push(`${source} has an invalid header; expected { version: 1, entries, repairs }.`);
      continue;
    }
    for (const [key, entry] of Object.entries(lock.entries)) {
      const existingOwner = ownerByKey.get(key);
      if (existingOwner) {
        errors.push(`Duplicate locked variation "${key}" found in both ${existingOwner} and ${source}.`);
        continue;
      }
      ownerByKey.set(key, source);
      entries[key] = entry;
    }
    for (const repair of lock.repairs) {
      repairs.push(repair);
    }
  }

  return {
    lock: { version: 1, entries, repairs },
    ownerByKey,
    errors,
  };
}

/** Load and merge `src/models/variations.lock.json` plus all `src/models/locks/*.lock.json` from disk. */
export function loadWorkspaceLock(repoRoot: string): MergedLockResult {
  const parts: LockShardPart[] = [];
  const basePath = resolve(repoRoot, BASE_LOCK_REL_PATH);
  if (existsSync(basePath)) {
    parts.push({
      source: BASE_LOCK_REL_PATH,
      lock: JSON.parse(readFileSync(basePath, 'utf8')) as VariationLockfile,
    });
  }
  const shardsDir = resolve(repoRoot, LOCK_SHARDS_REL_DIR);
  if (existsSync(shardsDir)) {
    const files = readdirSync(shardsDir)
      .filter(name => name.endsWith('.lock.json'))
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    for (const file of files) {
      const rel = `${LOCK_SHARDS_REL_DIR}/${file}`;
      parts.push({
        source: rel,
        lock: JSON.parse(readFileSync(resolve(shardsDir, file), 'utf8')) as VariationLockfile,
      });
    }
  }
  return mergeLockShards(parts);
}

function readGitJson(repoRoot: string, ref: string, relPath: string): VariationLockfile | null {
  try {
    const raw = execFileSync('git', ['show', `${ref}:${relPath}`], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return JSON.parse(raw) as VariationLockfile;
  } catch {
    return null;
  }
}

function listGitShardFiles(repoRoot: string, ref: string): string[] {
  try {
    const out = execFileSync('git', ['ls-tree', '--name-only', ref, `${LOCK_SHARDS_REL_DIR}/`], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return out
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(line => line.endsWith('.lock.json'))
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  } catch {
    return [];
  }
}

/** Load and merge base + sharded lockfiles at a Git ref (`HEAD`, `main`, etc.). */
export function loadGitRefLock(repoRoot: string, ref: string): VariationLockfile | null {
  const parts: LockShardPart[] = [];
  const baseLock = readGitJson(repoRoot, ref, BASE_LOCK_REL_PATH);
  if (baseLock) parts.push({ source: BASE_LOCK_REL_PATH, lock: baseLock });
  for (const relPath of listGitShardFiles(repoRoot, ref)) {
    const shard = readGitJson(repoRoot, ref, relPath);
    if (shard) parts.push({ source: relPath, lock: shard });
  }
  if (!parts.length) return null;
  return mergeLockShards(parts).lock;
}

/** Collect merged Git lock baselines across reachable history refs for append-only enforcement. */
export function collectGitLockBaselines(
  repoRoot: string,
  refs: readonly string[] = ['HEAD', 'HEAD~1', 'main', 'origin/main'],
): BaselineLock[] {
  const seen = new Set<string>();
  const baselines: BaselineLock[] = [];
  for (const ref of refs) {
    let sha: string;
    try {
      sha = execFileSync('git', ['rev-parse', '--verify', ref], {
        cwd: repoRoot,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
    } catch {
      continue;
    }
    if (seen.has(sha)) continue;
    seen.add(sha);
    const lock = loadGitRefLock(repoRoot, ref);
    if (lock) baselines.push({ ref, lock });
  }
  return baselines;
}
