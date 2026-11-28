import { defineConfig } from 'vitest/config';
import { humanoidMotionPack } from './src/animation/pack-plugin.ts';

export default defineConfig({
  plugins: [humanoidMotionPack({ emitAsset: false })],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    maxWorkers: 4,
    testTimeout: 15_000,
  },
});
