import { defineConfig } from 'vitest/config';
import { BaseSequencer, type TestSpecification } from 'vitest/node';
import { humanoidMotionPack } from './src/animation/pack-plugin.ts';

// Schedule heaviest full-catalog suites first so all 4 workers stay saturated with minimal tail latency on cold CI runners.
const HEAVY_SUFFIXES = [
  'craft-invariants.test.ts',
  'models.test.ts',
  'variations-guard.test.ts',
  'chars-gear.test.ts',
  'optimize-game.test.ts',
  'invariants.test.ts',
  'spatial.test.ts',
];

function priorityOf(spec: TestSpecification): number {
  const idx = HEAVY_SUFFIXES.findIndex(suffix => spec.moduleId.endsWith(suffix));
  return idx === -1 ? HEAVY_SUFFIXES.length : idx;
}

class HeavyFirstSequencer extends BaseSequencer {
  override async sort(files: TestSpecification[]): Promise<TestSpecification[]> {
    const base = await super.sort(files);
    return [...base].sort((a, b) => priorityOf(a) - priorityOf(b));
  }
}

export default defineConfig({
  plugins: [humanoidMotionPack({ emitAsset: false })],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    maxWorkers: 4,
    testTimeout: 15_000,
    sequence: { sequencer: HeavyFirstSequencer },
  },
});
