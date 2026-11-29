import { readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Plugin } from 'vite';
import { extraAssetsMeta } from '../models/collections/meta.ts';
import type { ExpansionMetaItem } from '../models/expansion/types.ts';
import { buildAgentSchema } from './agent-schema.ts';
import { buildCatalogEntries, type CatalogEntry } from './catalog-core.ts';

const metaDir = resolve(dirname(fileURLToPath(import.meta.url)), '../models/expansion/meta');

function extractMetaItems(mod: Record<string, unknown>, file: string): readonly ExpansionMetaItem[] {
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
  if (!candidate) throw new Error(`Expansion metadata module "${file}" does not export an ExpansionMetaItem[] array.`);
  return candidate as readonly ExpansionMetaItem[];
}

/** Discover all expansion pack IDs directly from `src/models/expansion/meta/*.ts` for Node/Vite config. */
export function discoverExpansionPackIds(): string[] {
  return readdirSync(metaDir)
    .filter(name => name.endsWith('.ts'))
    .map(name => name.slice(0, -3))
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

async function loadNodeCatalog(): Promise<readonly CatalogEntry[]> {
  const ids = discoverExpansionPackIds();
  const expansionItems: ExpansionMetaItem[] = [];
  for (const id of ids) {
    const url = pathToFileURL(resolve(metaDir, `${id}.ts`)).href;
    const mod = (await import(url)) as Record<string, unknown>;
    expansionItems.push(...extractMetaItems(mod, `${id}.ts`));
  }
  return buildCatalogEntries(extraAssetsMeta, expansionItems);
}

/**
 * Publish both `catalog.json` and `agent-schema.json` dynamically from the discovered catalog at
 * the same URLs in dev and production so concurrent sessions never conflict on a static template enum.
 */
export function starterCatalog(): Plugin {
  const catalogFile = 'catalog.json';
  const schemaFile = 'agent-schema.json';
  let catalogSource = '';
  let schemaSource = '';
  let loadPromise: Promise<void> | null = null;

  const ensureLoaded = (): Promise<void> => {
    loadPromise ??= loadNodeCatalog().then(entries => {
      catalogSource = JSON.stringify(entries, null, 2) + '\n';
      schemaSource = JSON.stringify(buildAgentSchema(entries), null, 2) + '\n';
    });
    return loadPromise;
  };

  return {
    name: 'form-foundry-starter-catalog',
    async buildStart() {
      await ensureLoaded();
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = request.url?.split('?')[0];
        if (
          (path !== '/' + catalogFile && path !== '/' + schemaFile) ||
          (request.method !== 'GET' && request.method !== 'HEAD')
        ) {
          next();
          return;
        }
        void ensureLoaded()
          .then(() => {
            response.setHeader('Content-Type', 'application/json; charset=utf-8');
            response.end(path === '/' + catalogFile ? catalogSource : schemaSource);
          })
          .catch(next);
      });
    },
    async generateBundle() {
      await ensureLoaded();
      this.emitFile({ type: 'asset', fileName: catalogFile, source: catalogSource });
      this.emitFile({ type: 'asset', fileName: schemaFile, source: schemaSource });
    },
  };
}
