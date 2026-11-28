import { readFileSync } from 'node:fs';
import { AnimationMixer, Raycaster, SkinnedMesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';

async function loadRelease(id: string) {
  const path = new URL('../../public/datasets/site-assets/' + id + '/v1.glb', import.meta.url);
  const bytes = readFileSync(path);
  return new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '');
}

it('imports the mapped forty-riser flight with two landings and a closed load-bearing underside', async () => {
  const { scene } = await loadRelease('sfo-terminal-stair');
  scene.updateMatrixWorld(true);
  const run = Math.hypot(2.13, -9.02);
  const section = (z: number, up: boolean) => {
    const cast = new Raycaster(new Vector3(0, up ? -1 : 9, z), new Vector3(0, up ? 1 : -1, 0));
    return cast.intersectObject(scene, true)[0]?.point.y;
  };
  expect(section(-1, false)).toBeCloseTo(0, 3);
  expect(section(run + 1, false)).toBeCloseTo(6.6, 3);
  // A point just below the handrail touches a real support on either side of every bay.
  const spans = Math.ceil(run / 1.25);
  for (let j = 0; j <= spans; j++) {
    const along = j / spans, point = new Vector3(0, 6.6 * along + 0.985, run * along);
    for (const side of [-1, 1]) {
      const ray = new Raycaster(point, new Vector3(side, 0, 0), 0, 0.91);
      expect(ray.intersectObject(scene, true)[0]?.distance, `post ${String(j)} side ${String(side)}`).toBeCloseTo(0.827, 3);
    }
  }
  for (let step = 0; step < 40; step++) {
    const mid = run * (step + 0.5) / 40;
    const top = 6.6 * step / 40;
    expect(section(mid, false)).toBeCloseTo(top, 3);
    expect(section(mid, true)).toBeCloseTo(top - 0.255, 3);
  }
});

it('loads the distant Family Traveller as a single animated skin with its named joints and three poses', async () => {
  const { scene, animations } = await loadRelease('sfo-family-traveller-distant');
  const skins = scene.children.filter((child): child is SkinnedMesh => child instanceof SkinnedMesh);
  expect(skins).toHaveLength(1);
  const [mesh] = skins;
  if (!mesh) throw new Error('Missing passenger skin');
  expect(mesh.geometry.index?.count).toBe(299 * 3);
  expect(mesh.geometry.getAttribute('position').count).toBe(212);
  expect(mesh.skeleton.bones).toHaveLength(23);
  expect(mesh.skeleton.getBoneByName('RightFoot')?.parent?.name).toBe('RightLeg');
  expect(animations.map(clip => clip.name)).toEqual(['idle', 'walk', 'sit']);
  const mixer = new AnimationMixer(scene), point = new Vector3();
  for (const clip of animations) {
    const action = mixer.clipAction(clip).play();
    mixer.setTime(clip.duration / 4);
    scene.updateMatrixWorld(true);
    let sole = Infinity, crown = -Infinity;
    for (let i = 0; i < mesh.geometry.getAttribute('position').count; i++) {
      mesh.getVertexPosition(i, point);
      sole = Math.min(sole, point.y);
      crown = Math.max(crown, point.y);
    }
    expect(Math.abs(sole)).toBeLessThan(0.05);
    expect(crown).toBeGreaterThan(clip.name === 'sit' ? 1.25 : 1.60);
    expect(crown).toBeLessThan(clip.name === 'sit' ? 1.42 : 1.81);
    action.stop();
  }
});
