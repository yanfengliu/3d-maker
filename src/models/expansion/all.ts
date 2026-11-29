import type { ProceduralAssetDef } from '../collection-types';
import { EXPANSION_PACK_IDS } from './meta';
import { registerExpansionPack } from './registry';
import type { ExpansionPackId } from './types';

function basenamePackId(path: string): string {
  const file = path.split('/').pop() ?? path;
  return file.endsWith('.ts') ? file.slice(0, -3) : file;
}

function extractPackDefs(mod: Record<string, unknown>, packId: string): readonly ProceduralAssetDef[] {
  const candidate = Array.isArray(mod.pack)
    ? mod.pack
    : Object.values(mod).find(
        (value): value is readonly ProceduralAssetDef[] =>
          Array.isArray(value) &&
          value.length > 0 &&
          typeof value[0] === 'object' &&
          value[0] !== null &&
          'id' in value[0] &&
          'build' in value[0],
      );
  if (!candidate) {
    throw new Error(`Expansion pack module "${packId}" does not export a ProceduralAssetDef[] array.`);
  }
  return candidate as readonly ProceduralAssetDef[];
}

/**
 * Eagerly auto-discovered expansion packs for synchronous consumers
 * (`src/models/index.ts`, `src/sdk.ts`, Vitest, and `scripts/lock-variations.mjs`).
 * Never import this module from `src/studio/*` or `src/data/*`.
 * Helper sub-modules (`*-a.ts`, `*-b.ts`, `*-c.ts`, `*-d.ts`, `*-kit.ts`) are excluded automatically.
 */
const packModules = import.meta.glob<Record<string, unknown>>(
  ['./packs/*.ts', '!./packs/*-a.ts', '!./packs/*-b.ts', '!./packs/*-c.ts', '!./packs/*-d.ts', '!./packs/*-kit.ts'],
  { eager: true },
);

const packMap = new Map<string, readonly ProceduralAssetDef[]>();
for (const [path, mod] of Object.entries(packModules)) {
  const packId = basenamePackId(path);
  packMap.set(packId, extractPackDefs(mod, packId));
}

const allExpansionPacks: readonly (readonly [ExpansionPackId, readonly ProceduralAssetDef[]])[] =
  EXPANSION_PACK_IDS.map(packId => {
    const defs = packMap.get(packId);
    if (!defs) {
      throw new Error(`Missing builder pack module src/models/expansion/packs/${packId}.ts for discovered metadata pack "${packId}".`);
    }
    return [packId, defs] as const;
  });

let registered = false;

/** Synchronously register all auto-discovered expansion packs in memory (idempotent). */
export function ensureAllExpansionPacks(): void {
  if (registered) return;
  for (const [packId, defs] of allExpansionPacks) {
    registerExpansionPack(packId, defs);
  }
  registered = true;
}
