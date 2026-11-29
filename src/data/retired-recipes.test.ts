import { expect, it, vi } from 'vitest';
import { buildAgentSchema } from './agent-schema';
import { catalog, listVariations, parseRecipe, resolveVariationRecipe } from './recipe';
import { createAsset } from '../sdk';

// A test-only historical model was first renamed, then replaced by the current rig.
vi.mock('./model-replacements.json', () => ({ default: { variations: {
  'early-drone@default': { successor: 'relay-drone@old-hoist', improvement: 'Closed a seam.', evidence: 'comparison.md' },
  'relay-drone@old-hoist': { successor: 'relay-drone@cargo-lifter', improvement: 'Improved hook clearance.', evidence: 'comparison.md' },
}, siteAssets: {} } }));

it('loads an old recipe and preserves its overrides, rig and quality through a replacement chain', () => {
  const canonical = resolveVariationRecipe('relay-drone', 'cargo-lifter');
  expect(resolveVariationRecipe('early-drone')).toEqual(canonical);
  const legacy = { ...canonical, template: 'early-drone', variation: 'default', primary: '#ed8722', quality: 'hd' };
  const expected = { ...canonical, primary: '#ed8722', quality: 'hd' };
  expect(parseRecipe(legacy)).toEqual(expected);
  expect(createAsset(legacy).getObjectByName('CargoHook')).toBeDefined();
  expect(listVariations('relay-drone').map(v => v.id)).not.toContain('old-hoist');
  expect(buildAgentSchema(catalog).properties.template.enum).toContain('early-drone');
  expect(() => parseRecipe({ ...legacy, variation: 'unregistered' })).toThrow();
});
