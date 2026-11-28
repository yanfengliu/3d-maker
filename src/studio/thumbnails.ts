import { Viewport, disposeModel } from './viewport';
import { catalog, type Recipe } from '../data/recipe';
import { preloadAllExpansionPacks } from '../models/expansion/lazy';
import { buildStudioModel } from '../models/studio-build';

const IDLE_DISPOSE_MS = 15_000;
let stage: Viewport | undefined;
let hostEl: HTMLDivElement | undefined;
let idleTimer = 0;

export function disposeThumbnailStage() {
  if (idleTimer) {
    window.clearTimeout(idleTimer);
    idleTimer = 0;
  }
  stage?.dispose();
  stage = undefined;
  hostEl?.remove();
  hostEl = undefined;
}

function scheduleIdleDispose() {
  if (idleTimer) window.clearTimeout(idleTimer);
  idleTimer = window.setTimeout(() => {
    idleTimer = 0;
    disposeThumbnailStage();
  }, IDLE_DISPOSE_MS);
}

export function thumbnail(recipe: Recipe) {
  if (!stage) {
    hostEl = document.createElement('div');
    hostEl.style.cssText = 'position:fixed;width:300px;height:164px;left:-10000px;top:0;pointer-events:none';
    document.body.append(hostEl);
    stage = new Viewport(hostEl, true);
  }
  const old = stage.model;
  stage.setModel(buildStudioModel(recipe));
  if (old) disposeModel(old);
  const image = stage.snapshot();
  scheduleIdleDispose();
  return image;
}

export async function starterPosters(skipIds?: readonly string[]) {
  await preloadAllExpansionPacks();
  const skip = skipIds?.length ? new Set(skipIds) : null;
  const rows = skip ? catalog.filter((row) => !skip.has(row.id)) : catalog;
  try {
    return rows.map((row) => ({ id: row.id, image: thumbnail(row.recipe) }));
  } finally {
    disposeThumbnailStage();
  }
}
