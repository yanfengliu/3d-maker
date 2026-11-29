import * as T from 'three';

export interface LodSelectionTier {
  /** Geometric error in meters relative to LOD0 (`0` for LOD0). */
  errorMeters: number;
  /** Optional minimum projected screen diameter in pixels required to display this tier. */
  minScreenPx?: number;
}

export interface SelectLodOptions {
  /** Maximum acceptable projected geometric error in pixels before promoting to a finer tier. Default `1.5`. */
  maxErrorPx?: number;
  /** Objects whose projected diameter falls below this pixel threshold are culled (`-1`). Default `2.5`. */
  cullBelowPx?: number;
  /** Relative deadband around switching thresholds (`0.15` = 15% hysteresis) to eliminate LOD popping. Default `0.15`. */
  hysteresis?: number;
}

/**
 * Precompute the camera's vertical projection scale (`pixels per radian-equivalent` for perspective,
 * or `pixels per meter` for orthographic) once per frame, accounting for `zoom` and sub-viewport `camera.view`.
 */
export function computeProjectionScale(camera: T.Camera, viewportHeightPx: number): number {
  const height = Math.max(1, Number.isFinite(viewportHeightPx) ? viewportHeightPx : 1);
  if (camera instanceof T.PerspectiveCamera) {
    const fovRad = T.MathUtils.degToRad(Math.max(1, Math.min(179, camera.fov)));
    const zoom = Math.max(1e-4, camera.zoom || 1);
    const viewScale = camera.view?.enabled && camera.view.height > 0
      ? camera.view.fullHeight / camera.view.height
      : 1;
    return (height * zoom * viewScale) / (2 * Math.tan(fovRad * 0.5));
  }
  if (camera instanceof T.OrthographicCamera) {
    const span = Math.max(1e-4, Math.abs(camera.top - camera.bottom));
    const zoom = Math.max(1e-4, camera.zoom || 1);
    const viewScale = camera.view?.enabled && camera.view.height > 0
      ? camera.view.fullHeight / camera.view.height
      : 1;
    return (height * zoom * viewScale) / span;
  }
  const m11 = Math.abs(camera.projectionMatrix.elements[5]);
  return Math.max(1e-4, height * 0.5 * m11);
}

/**
 * Projected on-screen diameter in pixels of a bounding sphere of `radiusMeters` at camera-space depth `distanceMeters`.
 * For orthographic cameras pass `isOrthographic = true` (distance-independent).
 */
export function computeProjectedPixels(
  radiusMeters: number,
  distanceMeters: number,
  projectionScale: number,
  isOrthographic = false,
): number {
  if (!(radiusMeters > 0) || !(projectionScale > 0)) return 0;
  if (isOrthographic) return 2 * radiusMeters * projectionScale;
  const dist = Math.max(1e-3, distanceMeters);
  return (2 * radiusMeters * projectionScale) / dist;
}

/**
 * Projected on-screen geometric error in pixels for a tier with `errorMeters` surface deviation.
 * Mirrors Nanite's screen-space error criterion (`projectedErrorPx <= maxErrorPx`).
 */
export function computeProjectedErrorPx(
  errorMeters: number,
  distanceMeters: number,
  projectionScale: number,
  isOrthographic = false,
): number {
  if (!(errorMeters > 0) || !(projectionScale > 0)) return 0;
  if (isOrthographic) return errorMeters * projectionScale;
  const dist = Math.max(1e-3, distanceMeters);
  return (errorMeters * projectionScale) / dist;
}

/**
 * Compute the camera distance (in meters) at which a sphere of `radiusMeters` projects to `targetPx` pixels.
 */
export function distanceForProjectedPixels(
  radiusMeters: number,
  targetPx: number,
  projectionScale: number,
): number {
  if (!(radiusMeters > 0) || !(targetPx > 0) || !(projectionScale > 0)) return 0;
  return (2 * radiusMeters * projectionScale) / targetPx;
}

/**
 * Compute the camera distance (in meters) at which a geometric error of `errorMeters` projects to `maxErrorPx`.
 */
export function distanceForProjectedError(
  errorMeters: number,
  maxErrorPx: number,
  projectionScale: number,
): number {
  if (!(errorMeters > 0) || !(maxErrorPx > 0) || !(projectionScale > 0)) return 0;
  return (errorMeters * projectionScale) / maxErrorPx;
}

/**
 * Choose the coarsest acceptable LOD tier index (`0..tiers.length - 1`), or `-1` when small-feature culled.
 * Applies symmetric hysteresis around the currently active tier to eliminate frame-to-frame popping.
 * `tier.minScreenPx`, when set, enforces a minimum projected diameter in pixels required to display that tier.
 */
export function selectLodLevel(
  tiers: readonly LodSelectionTier[],
  radiusMeters: number,
  distanceMeters: number,
  projectionScale: number,
  currentLevel = -1,
  options: SelectLodOptions = {},
  isOrthographic = false,
): number {
  if (!tiers.length) return -1;
  const maxErrorPx = Math.max(0.05, options.maxErrorPx ?? 1.5);
  const cullBelowPx = Math.max(0, options.cullBelowPx ?? 2.5);
  const hysteresis = Math.max(0, Math.min(0.45, options.hysteresis ?? 0.15));

  const screenPx = computeProjectedPixels(radiusMeters, distanceMeters, projectionScale, isOrthographic);
  if (cullBelowPx > 0) {
    const cullThreshold = currentLevel === -1 ? cullBelowPx * (1 + hysteresis) : cullBelowPx * (1 - hysteresis);
    if (screenPx < cullThreshold) return -1;
  }

  // 1. Choose coarsest tier whose projected geometric error fits within budget.
  let chosen = 0;
  for (let i = tiers.length - 1; i >= 1; i--) {
    const tier = tiers[i];
    if (!tier) continue;
    let budget = maxErrorPx;
    if (currentLevel >= 0) {
      if (i <= currentLevel) budget = maxErrorPx * (1 + hysteresis);
      else budget = maxErrorPx * (1 - hysteresis);
    }
    const errPx = computeProjectedErrorPx(tier.errorMeters, distanceMeters, projectionScale, isOrthographic);
    if (errPx <= budget) {
      chosen = i;
      break;
    }
  }

  // 2. Enforce monotonic `minScreenPx`: if too small for `chosen`, step coarser (or cull `-1` past coarsest tier).
  while (chosen < tiers.length) {
    const tier = tiers[chosen];
    if (!tier || tier.minScreenPx === undefined || tier.minScreenPx <= 0) return chosen;
    const pxFloor = currentLevel === chosen
      ? tier.minScreenPx * (1 - hysteresis)
      : tier.minScreenPx * (1 + hysteresis);
    if (screenPx >= pxFloor) return chosen;
    chosen++;
  }
  return -1;
}

/**
 * Decide whether an object is large enough on screen to justify shadow-map rasterization.
 */
export function shouldCastShadow(
  radiusMeters: number,
  distanceMeters: number,
  projectionScale: number,
  shadowMinPx = 16,
  currentlyCasting = false,
  hysteresis = 0.12,
  isOrthographic = false,
): boolean {
  if (shadowMinPx <= 0) return true;
  const screenPx = computeProjectedPixels(radiusMeters, distanceMeters, projectionScale, isOrthographic);
  const threshold = currentlyCasting ? shadowMinPx * (1 - hysteresis) : shadowMinPx * (1 + hysteresis);
  return screenPx >= threshold;
}
