import packBase64 from 'virtual:humanoid-motions-pack';
import type { Object3D } from 'three';
import { sameMotion } from './duplicates';
import { decodeClipFromPack, decodeMotionPackBase64, type DecodedMotion, type MotionPack } from './pack-format';
import { bindCharacterClip, characterRig } from './rig';

let cachedPack: MotionPack | null = null;
const decoded = new Map<number, DecodedMotion>();
const visited = new WeakSet<Object3D>();

function getPack(): MotionPack {
  cachedPack ??= decodeMotionPackBase64(packBase64);
  return cachedPack;
}

function readMotion(pack: MotionPack, index: number): DecodedMotion {
  let entry = decoded.get(index);
  if (!entry) {
    entry = decodeClipFromPack(pack, index);
    decoded.set(index, entry);
  }
  return entry;
}

/** Attach the redistributable repertoire once synchronously. Keep native clips and their public indices stable. */
export function addCharacterAnimations<T extends Object3D>(model: T): T {
  if (visited.has(model)) return model;
  const rig = characterRig(model);
  if (rig) {
    const pack = getPack();
    const embedded = new Set(model.animations.map(clip => clip.name));
    const additions = [];
    for (let i = 0; i < pack.headers.length; i++) {
      const header = pack.headers[i];
      if (!header) continue;
      const motion = readMotion(pack, i);
      const candidate = bindCharacterClip(rig, motion.name, motion);
      // A custom clip can use a publisher's title or even its collision suffix.
      // Keep each distinct motion and recognize our tracks again after a GLB round trip.
      let label = motion.name;
      let suffix = 1;
      while (embedded.has(label)) {
        if (model.animations.some(clip => clip.name === label && sameMotion(model, clip, candidate))) break;
        label = suffix === 1 ? `${motion.name} (library)` : `${motion.name} (library ${String(suffix)})`;
        suffix++;
      }
      if (embedded.has(label)) continue;
      candidate.name = label;
      additions.push(candidate);
      embedded.add(label);
    }
    model.animations.push(...additions);
  }
  visited.add(model);
  return model;
}
