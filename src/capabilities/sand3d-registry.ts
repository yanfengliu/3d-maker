import type * as T from 'three';
import type { AssetCapabilities } from './schema';

export type Sand3dCapabilitiesReader = (
  root: T.Object3D,
  options?: { name?: string; animations?: readonly T.AnimationClip[] },
) => AssetCapabilities | null;

let registeredReader: Sand3dCapabilitiesReader | null = null;

/** Register the Sand3D GLB capability reader (called by `sand3d.ts` when loaded by SDK or lazy GLB import). */
export function registerSand3dReader(reader: Sand3dCapabilitiesReader): void {
  registeredReader = reader;
}

/** Invoke the registered Sand3D capability reader if loaded; returns null for non-Sand3D startup studio scenes. */
export function readRegisteredSand3dCapabilities(
  root: T.Object3D,
  options?: { name?: string; animations?: readonly T.AnimationClip[] },
): AssetCapabilities | null {
  return registeredReader ? registeredReader(root, options) : null;
}
