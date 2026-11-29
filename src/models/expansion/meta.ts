import type { ExpansionMetaItem, ExpansionPackId, PackTaxonomyHint } from './types.ts';
import { isValidPackIdFormat } from './types.ts';

function basenamePackId(path: string): string {
  const file = path.split('/').pop() ?? path;
  return file.endsWith('.ts') ? file.slice(0, -3) : file;
}

function extractMetaArray(mod: Record<string, unknown>, packId: string): readonly ExpansionMetaItem[] {
  const candidate = Array.isArray(mod.meta)
    ? mod.meta
    : Object.values(mod).find(
        (value): value is readonly ExpansionMetaItem[] =>
          Array.isArray(value) &&
          (value.length === 0 ||
            (typeof value[0] === 'object' &&
              value[0] !== null &&
              'id' in value[0] &&
              'pack' in value[0])),
      );
  if (!candidate) {
    throw new Error(`Expansion metadata module "${packId}" does not export an ExpansionMetaItem[] array.`);
  }
  return candidate as readonly ExpansionMetaItem[];
}

function extractTaxonomyHint(mod: Record<string, unknown>): PackTaxonomyHint | undefined {
  const raw = mod.packTaxonomy;
  if (!raw || typeof raw !== 'object') return undefined;
  const hint = raw as Partial<PackTaxonomyHint>;
  if (
    typeof hint.themeId === 'string' && hint.themeId.trim().length > 0
    && typeof hint.collectionId === 'string' && hint.collectionId.trim().length > 0
  ) {
    return hint as PackTaxonomyHint;
  }
  return undefined;
}

const metaModules = import.meta.glob<Record<string, unknown>>('./meta/*.ts', { eager: true });

const discoveredPacks: {
  readonly id: ExpansionPackId;
  readonly items: readonly ExpansionMetaItem[];
  readonly taxonomy?: PackTaxonomyHint;
}[] = Object.entries(metaModules)
  .map(([path, mod]) => {
    const id = basenamePackId(path);
    if (!isValidPackIdFormat(id)) {
      throw new Error(`Invalid expansion pack filename "${path}": pack IDs must be kebab-case.`);
    }
    const items = extractMetaArray(mod, id);
    const taxonomy = extractTaxonomyHint(mod);
    return { id, items, ...(taxonomy ? { taxonomy } : {}) };
  })
  .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

/** Auto-discovered kebab-case expansion pack IDs from `src/models/expansion/meta/*.ts`. */
export const EXPANSION_PACK_IDS: readonly ExpansionPackId[] = discoveredPacks.map(p => p.id);

const expansionPackIdSet = new Set<string>(EXPANSION_PACK_IDS);

export function isExpansionPackId(value: string): value is ExpansionPackId {
  return expansionPackIdSet.has(value);
}

/** Lightweight startup metadata auto-discovered from `src/models/expansion/meta/*.ts` (zero Three.js imports). */
export const expansionMeta: readonly ExpansionMetaItem[] = discoveredPacks.flatMap(p => p.items);

export const expansionMetaById: ReadonlyMap<string, ExpansionMetaItem> = new Map(
  expansionMeta.map(item => [item.id, item]),
);

/** Optional self-declared per-pack taxonomy hints exported by `meta/<pack-id>.ts` modules. */
export const discoveredPackTaxonomy: ReadonlyMap<string, PackTaxonomyHint> = new Map(
  discoveredPacks.flatMap(p => (p.taxonomy ? [[p.id, p.taxonomy] as const] : [])),
);

/** Return the owning expansion pack id for `id`, or undefined for core/existing templates. */
export function expansionPackOf(id: string): string | undefined {
  return expansionMetaById.get(id)?.pack;
}
