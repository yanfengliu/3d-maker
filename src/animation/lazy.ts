import { SkinnedMesh, type AnimationClip, type Bone, type Object3D } from 'three';
import type * as HydrateModule from './hydrate';
import type { MotionPack } from './pack-format';

const CORE_RIG_BONES = ['Hips', 'Spine', 'Head', 'LeftUpLeg', 'RightUpLeg'] as const;

/** Lightweight humanoid-rig detector that avoids pulling `rig.ts` into the non-character startup bundle. */
function hasHumanoidSkeleton(root: Object3D): boolean {
  const bones = new Map<string, Bone>();
  const state = { ambiguous: false };
  root.traverse(node => {
    if (!(node instanceof SkinnedMesh)) return;
    for (const bone of node.skeleton.bones) {
      const name = typeof bone.userData.name === 'string' ? bone.userData.name : bone.name;
      if (bones.has(name) && bones.get(name) !== bone) state.ambiguous = true;
      bones.set(name, bone);
    }
  });
  if (state.ambiguous) return false;
  return CORE_RIG_BONES.every(name => bones.has(name));
}

export interface LoadedMotionRuntime {
  readonly pack: MotionPack;
  readonly hydrate: typeof HydrateModule;
}

let loadedHydrate: typeof HydrateModule | null = null;
let loadedRuntime: LoadedMotionRuntime | null = null;
let pendingRuntime: Promise<LoadedMotionRuntime> | null = null;

function defaultPackUrl(): string {
  if (typeof document !== 'undefined' && document.baseURI) {
    return new URL('./motions/humanoid-motions.bin', document.baseURI).href;
  }
  return './motions/humanoid-motions.bin';
}

/**
 * Load the compact binary humanoid motion pack and decoder chunk on demand.
 * Keeps `fflate` and binary parsing out of the initial non-character studio bundle.
 */
export function loadCharacterAnimations(packUrl?: string): Promise<LoadedMotionRuntime> {
  const customUrl = packUrl?.trim() || undefined;
  if (!customUrl) {
    if (loadedRuntime) return Promise.resolve(loadedRuntime);
    if (pendingRuntime) return pendingRuntime;
  }
  const url = customUrl ?? defaultPackUrl();
  const task = Promise.all([
    import('./hydrate'),
    import('./pack-format'),
    fetch(url).then(response => {
      if (!response.ok) throw new Error(`Failed to load character motions (${String(response.status)}): ${url}`);
      return response.arrayBuffer();
    }),
  ])
    .then(([hydrate, packFormat, buffer]) => {
      loadedHydrate = hydrate;
      const runtime: LoadedMotionRuntime = { pack: packFormat.parseMotionPack(buffer), hydrate };
      if (!customUrl) loadedRuntime = runtime;
      return runtime;
    })
    .catch((error: unknown) => {
      if (!customUrl) pendingRuntime = null;
      throw error;
    });
  if (!customUrl) pendingRuntime = task;
  return task;
}

/** Synchronously hydrate one lazy character clip if the hydrate runtime is loaded (works for both default and custom pack URLs). */
export function hydrateCharacterClip(
  model: Object3D | null | undefined,
  clip: AnimationClip | null | undefined,
): AnimationClip | null {
  if (!clip || !loadedHydrate) return clip ?? null;
  return loadedHydrate.hydrateCharacterClip(model, clip);
}

/**
 * Attach character clips lazily if the binary pack is cached, or fetch and attach asynchronously.
 * Returns true if `model` has a compatible humanoid rig, false otherwise.
 */
export function attachCharacterAnimations(
  model: Object3D,
  onLoaded?: () => void,
  onError?: (error: unknown) => void,
): boolean {
  if (!hasHumanoidSkeleton(model)) return false;
  if (loadedRuntime) {
    const before = model.animations.length;
    loadedRuntime.hydrate.attachLazyMotionPack(model, loadedRuntime.pack);
    if (model.animations.length !== before) onLoaded?.();
    return true;
  }
  const before = model.animations.length;
  void loadCharacterAnimations()
    .then(runtime => {
      runtime.hydrate.attachLazyMotionPack(model, runtime.pack);
      if (model.animations.length !== before) onLoaded?.();
    })
    .catch((error: unknown) => {
      onError?.(error);
    });
  return true;
}

/** Ensure all character clips are attached and fully hydrated before GLB export or inspection. */
export async function ensureCharacterAnimations<T extends Object3D>(model: T): Promise<T> {
  if (!hasHumanoidSkeleton(model)) return model;
  const runtime = loadedRuntime ?? (await loadCharacterAnimations());
  runtime.hydrate.attachLazyMotionPack(model, runtime.pack);
  return runtime.hydrate.hydrateAllCharacterClips(model);
}
