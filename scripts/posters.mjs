import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { studioBrowser } from './browser.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const onlyMissing = argv.includes('--only-missing');
const packArgIdx = argv.indexOf('--pack');
const packFilter = packArgIdx >= 0 ? (argv[packArgIdx + 1] ?? '').trim() : '';

await mkdir(resolve(repoRoot, 'public/previews'), { recursive: true });

let devServer = null;
let baseUrl = process.env.SHOT_BASE;
if (!baseUrl) {
  devServer = await createServer({
    root: repoRoot,
    server: { host: '127.0.0.1', port: 0, strictPort: false },
    logLevel: 'error',
  });
  await devServer.listen();
  const addr = devServer.httpServer?.address();
  const port = typeof addr === 'object' && addr ? addr.port : 5199;
  baseUrl = `http://127.0.0.1:${String(port)}/`;
}

const skipIds = new Set();
if (onlyMissing) {
  for (const name of await readdir(resolve(repoRoot, 'public/previews'))) {
    if (!name.endsWith('.webp')) continue;
    const info = await stat(resolve(repoRoot, 'public/previews', name));
    if (info.size >= 1000) skipIds.add(name.slice(0, -'.webp'.length));
  }
}

const browser = await studioBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  page.on('pageerror', (error) => console.error(error.message));
  await page.goto(baseUrl);
  const rows = await page.evaluate(
    async ({ skip, pack }) => {
      const [{ catalog }, { expansionPackOf }, { starterPosters }] = await Promise.all([
        import('./src/data/recipe.ts'),
        import('./src/models/expansion/meta.ts'),
        import('./src/studio/thumbnails.ts'),
      ]);
      const skipSet = new Set(skip);
      if (pack) {
        for (const entry of catalog) {
          if (expansionPackOf(entry.id) !== pack) skipSet.add(entry.id);
        }
      }
      return starterPosters(skipSet.size ? [...skipSet] : undefined);
    },
    { skip: [...skipIds], pack: packFilter },
  );
  for (const { id, image } of rows) {
    const bytes = Buffer.from(image.split(',')[1], 'base64');
    if (bytes.byteLength < 1000) throw new Error('Empty poster: ' + id);
    await writeFile(resolve(repoRoot, 'public/previews', id + '.webp'), bytes);
    console.log(id, bytes.byteLength);
  }
  console.log(
    `Posters complete${packFilter ? ` (--pack ${packFilter})` : ''}${onlyMissing ? ' (--only-missing)' : ''}: rendered ${String(rows.length)}.`,
  );
} finally {
  await browser.close();
  if (devServer) await devServer.close();
}
