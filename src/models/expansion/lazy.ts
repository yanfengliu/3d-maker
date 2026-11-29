import type { ProceduralAssetDef } from '../collection-types';
import { COLLECTIONS_PACK_ID, extraMetaById } from '../collections/meta';
import { EXPANSION_PACK_IDS, expansionPackOf } from './meta';
import { isExpansionPackLoaded, registerExpansionPack } from './registry';

export type ExpansionPackLoader = () => Promise<readonly ProceduralAssetDef[]>;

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
 * Dynamic pack loaders auto-discovered via Vite glob so adding a new pack never requires editing
 * a shared registry and Vite code-splits every `packs/<pack-id>.ts` chunk automatically on demand.
 */
const lazyPackGlob = import.meta.glob<Record<string, unknown>>([
  './packs/*.ts',
  '!./packs/*-a.ts',
  '!./packs/*-b.ts',
  '!./packs/*-c.ts',
  '!./packs/*-d.ts',
  '!./packs/*-kit.ts',
]);

const discoveredSet = new Set<string>(EXPANSION_PACK_IDS);
const packLoaders: Record<string, ExpansionPackLoader> = {
  [COLLECTIONS_PACK_ID]: () => import('../collections').then(m => m.extraAssets),
};

for (const [path, loadMod] of Object.entries(lazyPackGlob)) {
  const packId = basenamePackId(path);
  if (!discoveredSet.has(packId)) continue;
  packLoaders[packId] = () => loadMod().then(mod => extractPackDefs(mod, packId));
}

export interface ExpansionLazyLoader {
  ensurePackLoaded: (packId: string) => Promise<void>;
  ensureTemplateLoaded: (templateId: string) => Promise<void>;
  preloadAll: () => Promise<void>;
}

/** Create a lazy pack loader with in-flight promise deduplication and retry-safe failure cleanup. */
export function createExpansionLazyLoader(
  loaders: Readonly<Partial<Record<string, ExpansionPackLoader>>>,
  resolvePack: (templateId: string) => string | undefined,
): ExpansionLazyLoader {
  const inFlight = new Map<string, Promise<void>>();

  async function ensurePackLoaded(packId: string): Promise<void> {
    if (isExpansionPackLoaded(packId)) return;
    const existing = inFlight.get(packId);
    if (existing) return existing;
    const load = loaders[packId];
    if (!load) {
      throw new Error(`No lazy loader registered for expansion pack "${packId}".`);
    }
    const pending = load()
      .then(defs => {
        registerExpansionPack(packId, defs);
      })
      .finally(() => {
        if (inFlight.get(packId) === pending) inFlight.delete(packId);
      });
    inFlight.set(packId, pending);
    return pending;
  }

  async function ensureTemplateLoaded(templateId: string): Promise<void> {
    const packId = resolvePack(templateId);
    if (!packId) return;
    await ensurePackLoaded(packId);
  }

  async function preloadAll(): Promise<void> {
    const ids = Object.keys(loaders).filter(packId => loaders[packId] !== undefined);
    await Promise.all(ids.map(packId => ensurePackLoaded(packId)));
  }

  return { ensurePackLoaded, ensureTemplateLoaded, preloadAll };
}

const defaultLoader = createExpansionLazyLoader(
  packLoaders,
  id => (extraMetaById.has(id) ? COLLECTIONS_PACK_ID : expansionPackOf(id)),
);

/** Ensure the expansion pack owning `templateId` is dynamically loaded and registered (no-op for core templates). */
export function ensureExpansionPackLoaded(templateId: string): Promise<void> {
  return defaultLoader.ensureTemplateLoaded(templateId);
}

/** Preload all expansion packs in parallel (used for full thumbnail/poster generation). */
export function preloadAllExpansionPacks(): Promise<void> {
  return defaultLoader.preloadAll();
}
