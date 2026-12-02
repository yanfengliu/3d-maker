import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { catalog } from '../../data/recipe';
import { buildModel } from '../index';
import { hospitalityParams } from './hospitality-params';

const recipe = catalog.find(row => row.id === 'hospitality-person')?.recipe;
if (!recipe) throw new Error('Missing hospitality-person template');

describe('hospitality wardrobe and natural-face rig', () => {
  const outfits = hospitalityParams.find(spec => spec.name === 'outfit');
  if (outfits?.type !== 'choice') throw new Error('Missing outfit choices');
  it.each(outfits.options)('keeps the human face, articulated rig and role accessories for $label', ({ value }) => {
    const root = buildModel({ ...recipe, params: { outfit: value, complexion: 'ebony', hair: 'bun' } });
    const skin = root.getObjectByName('Suit');
    if (!(skin instanceof T.SkinnedMesh)) throw new Error('Missing human skin');
    expect(skin.skeleton.bones).toHaveLength(19);
    const weights = (skin.geometry as T.BufferGeometry).getAttribute('skinWeight');
    let blended = 0;
    for (let i = 0; i < weights.count; i++) {
      if (weights.getY(i) > 0) blended++;
      expect(weights.getX(i) + weights.getY(i)).toBeCloseTo(1, 6);
    }
    expect(blended).toBeGreaterThan(0);
    expect(root.animations.map(clip => clip.name)).toEqual(['Idle', 'Walk']);
    expect(new T.Box3().setFromObject(root, true).getSize(new T.Vector3()).y).toBeGreaterThan(1.6);
    const palette = (Array.isArray(skin.material) ? skin.material : [skin.material]) as T.MeshStandardMaterial[];
    for (const name of ['Hair', 'Iris', 'Skin', 'Leather', 'Trouser cloth', 'Outer cloth'])
      expect(palette.map(m => m.name)).toContain(name);
    expect(palette.find(m => m.name === 'Skin')?.color.getHexString()).toBe('68432e');
    expect(Boolean(root.getObjectByName('ServingTray'))).toBe(value === 'dining');
    expect(root.getObjectByName('ChestPin')?.parent?.name).toBe('Chest');
  });
});
