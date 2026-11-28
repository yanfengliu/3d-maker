import * as T from 'three';
import type { AssetController } from '../capabilities/runtime';
import { readCapabilities, writeCapabilities } from '../capabilities/schema';
import type { Recipe } from '../data/recipe';
import { findVariationMeta } from '../models/variations-meta';

/** Apply saved interactive rig poses, hidden detachables, night lighting, and decals to an original controller. */
export function applyOriginalState(
  ctrl: AssetController,
  stage: { playing: boolean; syncExternalPose: () => void; invalidate: (shadowDirty?: boolean) => void },
  state?: ReturnType<AssetController['getState']>,
): void {
  if (!state) return;
  if (state.pose && Object.keys(state.pose).length) {
    if (!stage.playing) stage.syncExternalPose();
    const names = new Set(ctrl.capabilities.riggedParts.map(p => p.name));
    const coupled = new Set(ctrl.capabilities.riggedParts.filter(p => p.mimic && names.has(p.mimic.part)).map(p => p.name));
    for (const [part, value] of Object.entries(state.pose)) {
      if (names.has(part) && !coupled.has(part)) ctrl.setPart(part, value);
    }
  }
  for (const part of state.hiddenParts ?? []) {
    if (ctrl.capabilities.detachableParts.some(p => p.name === part)) ctrl.setVisible(part, false);
  }
  if (state.night && ctrl.capabilities.nightZones.length) ctrl.setNight(true);
  if (state.decalText && ctrl.capabilities.decals.length) ctrl.setDecalsVisible(true, state.decalText);
  stage.invalidate();
}

export interface LiveEditResult {
  applied: boolean;
  boundsChanged: boolean;
  visualChanged: boolean;
  scaleRatios?: [number, number, number];
}

const NOT_APPLIED: LiveEditResult = { applied: false, boundsChanged: false, visualChanged: false };

function sameParams(a: Recipe['params'], b: Recipe['params']): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every(k => a[k] === b[k]);
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

/**
 * Apply lightweight property edits (`name`, `scale`, `proportion`, `primary`, `accent`)
 * directly onto an existing procedural model Group without rebuilding geometry or GPU buffers.
 * Returns `{ applied: false }` when a structural rebuild is required (e.g. `detail`, `quality`,
 * `variation`, `params`, or kit models that bake primary/accent colors into vertex colors).
 */
export function tryApplyOriginalEditInPlace(
  model: T.Group | null,
  prev: Recipe,
  next: Recipe,
): LiveEditResult {
  if (!model) return NOT_APPLIED;
  if (
    prev.template !== next.template ||
    (prev.variation ?? 'default') !== (next.variation ?? 'default') ||
    prev.detail !== next.detail ||
    (prev.quality ?? 'standard') !== (next.quality ?? 'standard') ||
    !sameParams(prev.params, next.params)
  ) {
    return NOT_APPLIED;
  }

  const primaryChanged = prev.primary !== next.primary;
  const accentChanged = prev.accent !== next.accent;
  const scaleChanged = prev.scale !== next.scale || prev.proportion !== next.proportion;
  const nameChanged = prev.name !== next.name;

  if (primaryChanged || accentChanged) {
    const varMeta = findVariationMeta(next.template, next.variation);
    if (varMeta?.kit) return NOT_APPLIED;

    const primaryMats = new Set<T.MeshStandardMaterial>();
    const accentMats = new Set<T.MeshStandardMaterial>();
    let bakedVertexTintCount = 0;

    model.traverse(node => {
      if (node.userData.studioOverlay || !(node instanceof T.Mesh)) return;
      const mats: unknown[] = Array.isArray(node.material) ? (node.material as unknown[]) : [node.material];
      for (const mat of mats) {
        if (!(mat instanceof T.MeshStandardMaterial)) continue;
        if (mat.vertexColors) bakedVertexTintCount++;
        if (mat.name === 'Primary paint') primaryMats.add(mat);
        else if (mat.name === 'Trim paint') accentMats.add(mat);
      }
    });

    if (bakedVertexTintCount > 0) return NOT_APPLIED;
    if (primaryChanged && primaryMats.size === 0) return NOT_APPLIED;
    if (accentChanged && accentMats.size === 0) return NOT_APPLIED;

    if (primaryChanged) {
      for (const mat of primaryMats) mat.color.set(next.primary);
    }
    if (accentChanged) {
      for (const mat of accentMats) mat.color.set(next.accent);
    }
  }

  let scaleRatios: [number, number, number] | undefined;
  if (scaleChanged) {
    const prevSX = prev.scale * prev.proportion;
    const nextSX = next.scale * next.proportion;
    const sxRatio = prevSX > 0 ? nextSX / prevSX : 1;
    const syRatio = prev.scale > 0 ? next.scale / prev.scale : 1;
    scaleRatios = [sxRatio, syRatio, syRatio];
    model.scale.set(nextSX, next.scale, next.scale);
    model.updateMatrixWorld(true);
  }

  model.userData.recipe = { ...next, ...(next.params ? { params: { ...next.params } } : {}) };

  const caps = readCapabilities(model);
  if (caps) {
    let capsDirty = false;
    if (nameChanged && caps.name !== next.name) {
      caps.name = next.name;
      capsDirty = true;
    }
    if (scaleRatios && caps.dimensions) {
      const [sxRatio, syRatio, szRatio] = scaleRatios;
      caps.dimensions = {
        ...caps.dimensions,
        sizeM: {
          x: round3(caps.dimensions.sizeM.x * sxRatio),
          y: round3(caps.dimensions.sizeM.y * syRatio),
          z: round3(caps.dimensions.sizeM.z * szRatio),
        },
        originY: round3(caps.dimensions.originY * syRatio),
      };
      capsDirty = true;
    }
    if (capsDirty) writeCapabilities(model, caps);
  }

  return {
    applied: true,
    boundsChanged: scaleChanged,
    visualChanged: primaryChanged || accentChanged || scaleChanged,
    ...(scaleRatios ? { scaleRatios } : {}),
  };
}
