import { defineConfig } from 'vite';
import { humanoidMotionPack } from './src/animation/pack-plugin.ts';
import { discoverExpansionPackIds, starterCatalog } from './src/data/publish.ts';

const expansionPackIds = discoverExpansionPackIds();

const modularEntries: Record<string, string> = {
  core: 'src/sdk-core.ts',
  motions: 'src/sdk-motions.ts',
  scene: 'src/sdk-scene.ts',
  'packs/collections': 'src/models/collections/index.ts',
  'packs/variations': 'src/models/variations.ts',
  ...Object.fromEntries(expansionPackIds.map(id => [`packs/${id}`, `src/models/expansion/packs/${id}.ts`])),
};

const isThreeExternal = (id: string) => id === 'three' || id.startsWith('three/');

export default defineConfig(({ mode }) => {
  if (mode === 'sdk') {
    return {
      plugins: [humanoidMotionPack({ emitAsset: false })],
      build: {
        emptyOutDir: false,
        lib: { entry: 'src/sdk.ts', formats: ['es'], fileName: () => 'studio-sdk.js' },
        rolldownOptions: { external: isThreeExternal },
        copyPublicDir: false,
      },
    };
  }
  if (mode === 'sdk-modular') {
    return {
      build: {
        outDir: 'dist/sdk',
        emptyOutDir: true,
        lib: { entry: modularEntries, formats: ['es'] },
        rolldownOptions: {
          external: isThreeExternal,
          output: {
            entryFileNames: '[name].js',
            chunkFileNames: 'chunks/[name]-[hash].js',
            codeSplitting: {
              groups: [
                { name: 'catalog-meta', test: /src[\\/]models[\\/](?:collections[\\/]meta|expansion[\\/](?:meta|.*-meta-helpers))/ },
              ],
            },
          },
        },
        copyPublicDir: false,
      },
    };
  }
  return {
    base: './',
    plugins: [starterCatalog(), humanoidMotionPack({ emitAsset: true })],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'three-vendor', test: /node_modules[\\/]three[\\/](?:build|src|examples[\\/]jsm[\\/](?:controls|environments|utils[\\/]BufferGeometryUtils))/ },
              { name: 'catalog-meta', test: /src[\\/]models[\\/](?:collections[\\/]meta|expansion[\\/](?:meta|.*-meta-helpers))/ },
              { name: 'studio-core', test: /src[\\/](?:capabilities[\\/](?:schema|spatial-schema|compose-schema|rig-math|rig-schedule|compose-tree|compose-scope|runtime|param-schema)|models[\\/](?:parts|hd-detail|hd-geometry|hd-suit))/ },
            ],
          },
        },
      },
    },
  };
});
