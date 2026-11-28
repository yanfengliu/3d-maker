import {
  attachLazyMotionPack,
  hydrateAllCharacterClips,
  hydrateCharacterClip,
  isLazyClipUnhydrated,
} from './animation/hydrate';
import {
  decodeClipFromPack,
  parseMotionPack,
  type DecodedMotion,
  type MotionClipHeader,
  type MotionPack,
} from './animation/pack-format';

export {
  attachLazyMotionPack as attachCharacterMotions,
  decodeClipFromPack,
  hydrateAllCharacterClips,
  hydrateCharacterClip,
  isLazyClipUnhydrated,
  parseMotionPack,
};
export type { DecodedMotion, MotionClipHeader, MotionPack };

let defaultPack: MotionPack | null = null;
let pendingDefaultPack: Promise<MotionPack> | null = null;

/**
 * Fetch and parse the compact binary humanoid motion pack (`motions/humanoid-motions.bin`) on demand.
 * Defaults to `../motions/humanoid-motions.bin` resolved relative to this module URL.
 */
export function loadCharacterMotions(packUrl?: string): Promise<MotionPack> {
  const customUrl = packUrl?.trim() || undefined;
  if (!customUrl) {
    if (defaultPack) return Promise.resolve(defaultPack);
    if (pendingDefaultPack) return pendingDefaultPack;
  }
  const url = customUrl ?? new URL(/* @vite-ignore */ '../motions/humanoid-motions.bin', import.meta.url).href;
  const task = fetch(url)
    .then(response => {
      if (!response.ok) throw new Error(`Failed to fetch character motion pack (${String(response.status)}): ${url}`);
      return response.arrayBuffer();
    })
    .then(buffer => {
      const pack = parseMotionPack(buffer);
      if (!customUrl) defaultPack = pack;
      return pack;
    })
    .catch((error: unknown) => {
      if (!customUrl) pendingDefaultPack = null;
      throw error;
    });
  if (!customUrl) pendingDefaultPack = task;
  return task;
}
