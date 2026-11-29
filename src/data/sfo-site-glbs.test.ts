import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { AnimationMixer, Raycaster, SkinnedMesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';
import { currentModelKey, siteAssetReplacements } from './model-replacements';

const dataset = new URL('../../public/datasets/site-assets/', import.meta.url);
const catalog = JSON.parse(readFileSync(new URL('catalog.json', dataset), 'utf8')) as {
  assets: { id: string; versions: { version: number; file: string }[] }[];
};

function releaseFor(id: string, version: number, replacements = siteAssetReplacements) {
  const key = currentModelKey(id + '/' + String(version), replacements);
  const [liveId, liveVersion] = key.split('/');
  const asset = catalog.assets.find(candidate => candidate.id === liveId);
  const release = asset?.versions.find(candidate => candidate.version === Number(liveVersion));
  if (!release) throw Error('Missing active site asset ' + key);
  return release;
}

async function loadRelease(id: string, version = 1) {
  const release = releaseFor(id, version);
  const bytes = readFileSync(new URL(release.file, dataset));
  const gltf = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '');
  return { ...gltf, release };
}

it('runs the geometry checks against a registered successor when an earlier traveller is retired', () => {
  const id = 'sfo-family-traveller-distant';
  const replacements = { ...siteAssetReplacements, [id + '/1']: {
    successor: id + '/2', improvement: 'Closed the animated shells.', evidence: 'docs/dataset.md',
  } };
  expect(releaseFor(id, 1, replacements)).toEqual(releaseFor(id, 2));
});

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

it.each([1, 2])('loads Family Traveller v%i as a single animated skin with its named joints and three clips', async (version) => {
  const { scene, animations, release } = await loadRelease('sfo-family-traveller-distant', version);
  const skins = scene.children.filter((child): child is SkinnedMesh => child instanceof SkinnedMesh);
  expect(skins).toHaveLength(1);
  const [mesh] = skins;
  if (!mesh) throw new Error('Missing passenger skin');
  if (release.version === 1) {
    expect(mesh.geometry.index?.count).toBe(299 * 3);
    expect(mesh.geometry.getAttribute('position').count).toBe(212);
  }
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

it('keeps every rigid shell of the revised distant Family Traveller closed through animation', async () => {
  const { scene } = await loadRelease('sfo-family-traveller-distant', 2);
  const mesh = scene.children.find((child): child is SkinnedMesh => child instanceof SkinnedMesh);
  if (!mesh?.geometry.index) throw Error('Missing indexed passenger skin');
  const { index } = mesh.geometry;
  const position = mesh.geometry.getAttribute('position');
  const joint = mesh.geometry.getAttribute('skinIndex');
  const weights = mesh.geometry.getAttribute('skinWeight');
  const keys = Array.from({ length: position.count }, (_, i) => {
    expect([weights.getX(i), weights.getY(i), weights.getZ(i), weights.getW(i)]).toEqual([1, 0, 0, 0]);
    // A colour seam duplicates a GPU vertex. Weld by physical position and joint.
    return [joint.getX(i), position.getX(i), position.getY(i), position.getZ(i)].join(',');
  });
  const edges = new Map<string, { count: number; winding: number }>();
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    expect([joint.getX(b), joint.getX(c)]).toEqual([joint.getX(a), joint.getX(a)]);
    for (const [start, end] of [[a, b], [b, c], [c, a]] as const) {
      const u = keys[start], v = keys[end];
      if (!u || !v) throw Error('Face references a missing vertex');
      expect(u).not.toBe(v);
      const edge = u < v ? u + '|' + v : v + '|' + u;
      const record = edges.get(edge) ?? { count: 0, winding: 0 };
      record.count++;
      record.winding += u < v ? 1 : -1;
      edges.set(edge, record);
    }
  }
  expect(edges.size).toBeGreaterThan(0);
  for (const [edge, record] of edges) expect(record, edge).toEqual({ count: 2, winding: 0 });
});

it('regenerates the revised traveller release and compares every posed vertex with the retained airport rig', () => {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const release = releaseFor('sfo-family-traveller-distant', 2);
  const result = execFileSync(process.execPath, ['scripts/export-sfo-site-assets.mjs', 'sfo-family-traveller-distant', '--version', String(release.version)], {
    cwd: root, encoding: 'utf8',
  });
  expect(JSON.parse(result)).toMatchObject({ version: release.version, clips: ['idle', 'walk', 'sit'] });
});
