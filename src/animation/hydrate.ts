import { AnimationClip, type Object3D } from 'three';
import { sameMotion } from './duplicates';
import { decodeClipFromPack, type DecodedMotion, type MotionPack } from './pack-format';
import { bindCharacterClip, characterRig, type CharacterRig } from './rig';

interface LazyClipBinding {
  model: Object3D;
  rig: CharacterRig;
  readonly pack: MotionPack;
  readonly index: number;
}

const attachedModels = new WeakSet<Object3D>();
const lazyBindings = new WeakMap<AnimationClip, LazyClipBinding>();
const decodedByPack = new WeakMap<MotionPack, Map<number, DecodedMotion>>();

function getDecoded(pack: MotionPack, index: number): DecodedMotion {
  let cache = decodedByPack.get(pack);
  if (!cache) {
    cache = new Map<number, DecodedMotion>();
    decodedByPack.set(pack, cache);
  }
  let entry = cache.get(index);
  if (!entry) {
    entry = decodeClipFromPack(pack, index);
    cache.set(index, entry);
  }
  return entry;
}

/** Report whether a clip is still a lightweight lazy placeholder awaiting track hydration. */
export function isLazyClipUnhydrated(clip: AnimationClip | null | undefined): boolean {
  return Boolean(clip && lazyBindings.has(clip));
}

/**
 * Hydrate a single lazy library clip on demand, decoding and binding its tracks in place.
 * Safe and idempotent to call before playback, seeking, framing, or export.
 */
export function hydrateCharacterClip(
  model: Object3D | null | undefined,
  clip: AnimationClip | null | undefined,
): AnimationClip | null {
  if (!clip) return null;
  const binding = lazyBindings.get(clip);
  if (!binding) return clip;
  const rig = model && model !== binding.model ? (characterRig(model) ?? binding.rig) : binding.rig;
  const decoded = getDecoded(binding.pack, binding.index);
  const bound = bindCharacterClip(rig, clip.name, decoded);
  clip.tracks = bound.tracks;
  clip.duration = bound.duration;
  lazyBindings.delete(clip);
  return clip;
}

/** Hydrate every unhydrated lazy library clip attached to `model` (used before GLB export). */
export function hydrateAllCharacterClips<T extends Object3D>(model: T): T {
  for (const clip of model.animations) {
    if (lazyBindings.has(clip)) hydrateCharacterClip(model, clip);
  }
  return model;
}

/**
 * Attach all clips from a parsed FMBP motion pack to a compatible humanoid rig lazily.
 * Non-colliding clips are pushed as zero-track placeholders with accurate names and durations
 * and decoded individually on first playback or export.
 */
export function attachLazyMotionPack<T extends Object3D>(model: T, pack: MotionPack): T {
  if (attachedModels.has(model)) return model;
  const rig = characterRig(model);
  if (rig) {
    const embedded = new Set(model.animations.map(clip => clip.name));
    const additions: AnimationClip[] = [];
    for (let index = 0; index < pack.headers.length; index++) {
      const header = pack.headers[index];
      if (!header) continue;
      let label = header.name;
      let suffix = 1;
      let prebound: AnimationClip | null = null;
      let matchedDuplicate = false;

      while (embedded.has(label)) {
        const sameNameClips = model.animations.filter(
          clip => clip.name === label && Math.abs(clip.duration - header.duration) <= 1e-4,
        );
        if (sameNameClips.length > 0) {
          for (const existing of sameNameClips) {
            const lazy = lazyBindings.get(existing);
            if (lazy) {
              const existingHeader = lazy.pack.headers[lazy.index];
              if (
                (lazy.pack === pack && lazy.index === index) ||
                (existingHeader?.name === header.name && Math.abs(existingHeader.duration - header.duration) <= 1e-4)
              ) {
                // Rebind transferred placeholder to the current model/rig so any disposed prior model can be GC'd.
                lazy.model = model;
                lazy.rig = rig;
                matchedDuplicate = true;
                break;
              }
              continue;
            }
            prebound ??= bindCharacterClip(rig, header.name, getDecoded(pack, index));
            if (sameMotion(model, existing, prebound)) {
              matchedDuplicate = true;
              break;
            }
          }
          if (matchedDuplicate) break;
        }
        label = suffix === 1 ? `${header.name} (library)` : `${header.name} (library ${String(suffix)})`;
        suffix++;
      }

      if (matchedDuplicate) continue;
      if (prebound) {
        prebound.name = label;
        additions.push(prebound);
      } else {
        const placeholder = new AnimationClip(label, header.duration, []);
        lazyBindings.set(placeholder, { model, rig, pack, index });
        additions.push(placeholder);
      }
      embedded.add(label);
    }
    model.animations.push(...additions);
  }
  attachedModels.add(model);
  return model;
}
