// Run with Node 24 and the airport checkout containing the relevant source revision.
// node scripts/export-sfo-site-assets.mjs <airport checkout> <asset id> [--write]
// Verification is the default. --write creates a new release and refuses to replace one.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { distantTraveller } from './sfo-distant-traveller.mjs';

const [, , sourceDir, id, action] = process.argv;
const character = 'sfo-family-traveller-distant', stair = 'sfo-terminal-stair';
if (!sourceDir || ![character, stair].includes(id) || (action && action !== '--write')) {
  throw Error('Expected <airport checkout> <sfo-family-traveller-distant|sfo-terminal-stair> [--write]');
}
const root = fileURLToPath(new URL('../', import.meta.url));
const src = file => resolve(sourceDir, file);
const json = file => JSON.parse(readFileSync(src(file), 'utf8'));
const airportModule = file => import(pathToFileURL(src(file)).href);
const output = resolve(root, 'public/datasets/site-assets', id, 'v1.glb');
const checksum = bytes => createHash('sha256').update(bytes).digest('hex');

function same(a, b, tolerance, name) {
  if (a.length !== b.length || a.some((value, i) => !Number.isFinite(b[i]) || Math.abs(value - b[i]) > tolerance)) {
    throw Error(name + ' differs from the airport scene');
  }
}

async function staircase() {
  const { terminalStairs } = await airportModule('src/shared/terminal-stairs.ts');
  const { buildTerminalStair } = await airportModule('src/render/static/terminal-stairs.ts');
  const flight = terminalStairs(json('public/data/terminals.json')).find(s => s.osmWay === 1102874608);
  if (!flight) throw Error('Missing SFO stair, OSM way 1102874608');
  const geometry = buildTerminalStair(flight);
  // From east/up/south to a portable lower landing at the origin with ascent toward +Z.
  geometry.translate(-flight.lower.x, -0.6, flight.lower.y);
  geometry.rotateY(Math.atan2(-flight.ux, -flight.uy));
  const scene = new T.Scene();
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'SFO terminal staircase';
  scene.add(mesh);
  scene.userData = { osmWay: 1102874608, credit: 'Design: Yanfeng Liu (MIT). Footprint: © OpenStreetMap contributors (ODbL).' };
  return { scene, mesh };
}

const data = id === character ? json('src/render/dynamic/distant-traveller-v1.json') : undefined;
const asset = data ? distantTraveller(data, json('src/render/models/claim-motion-v1.json')) : await staircase();

let bytes;
if (action === '--write') {
  // The binary Three.js exporter reads a Blob using the browser FileReader contract.
  globalThis.FileReader ??= class {
    async readAsArrayBuffer(blob) { this.result = await blob.arrayBuffer(); this.onloadend?.(); }
  };
  const exporter = new GLTFExporter();
  exporter.register(writer => ({ afterParse() { writer.json.asset.copyright = asset.scene.userData.credit; } }));
  const result = await exporter.parseAsync(asset.scene, { binary: true, animations: asset.scene.animations });
  bytes = Buffer.from(result);
} else {
  bytes = readFileSync(output);
}
const gltf = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
let copy;
gltf.scene.traverse(o => { if (o.isMesh) { if (copy) throw Error('Unexpected second mesh'); copy = o; } });
if (!copy) throw Error('No mesh in GLB');
for (const key of Object.keys(asset.mesh.geometry.attributes)) {
  const a = asset.mesh.geometry.getAttribute(key), b = copy.geometry.getAttribute(key);
  if (!b || a.itemSize !== b.itemSize) throw Error('Missing or mismatched attribute ' + key);
  same(a.array, b.array, 1e-5, key);
}
same(asset.mesh.geometry.index.array, copy.geometry.index.array, 0, 'triangle indices');
gltf.scene.updateMatrixWorld(true);
const size = new T.Box3().setFromObject(gltf.scene, true).getSize(new T.Vector3());

if (data) {
  if (!copy.isSkinnedMesh || copy.skeleton.bones.length !== data.bones) throw Error('Missing passenger joints');
  const mixer = new T.AnimationMixer(gltf.scene), p = new T.Vector3();
  for (const [name, [first, count]] of Object.entries(data.poses)) {
    const clip = gltf.animations.find(c => c.name === name);
    if (!clip) throw Error('Missing ' + name + ' animation');
    const play = mixer.clipAction(clip);
    play.play();
    for (let f = 0; f < count; f++) {
      mixer.setTime((f + 0.25) * clip.duration / count);
      gltf.scene.updateMatrixWorld(true);
      for (let v = 0; v < data.bone.length; v++) {
        const k = ((first + f) * data.bones + data.bone[v]) * 12;
        const xyz = data.positionMillimetres.slice(v * 3, v * 3 + 3).map(n => n / 1000);
        const wanted = [0, 1, 2].map(axis => {
          const m = k + 4 * axis;
          return (data.matrices[m] * xyz[0] + data.matrices[m + 1] * xyz[1] + data.matrices[m + 2] * xyz[2] + data.matrices[m + 3]) / 10000;
        });
        same(wanted, copy.getVertexPosition(v, p).toArray(), 0.0005, name + ' posed vertex ' + v);
      }
    }
    play.stop();
  }
}
if (action === '--write') {
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, bytes, { flag: 'wx' });
}
console.log(JSON.stringify({ asset: id, bytes: bytes.length, sha256: checksum(bytes), dimensionsMetres: size.toArray(),
  triangles: copy.geometry.index.count / 3, vertices: copy.geometry.getAttribute('position').count,
  clips: gltf.animations.map(c => c.name) }));

