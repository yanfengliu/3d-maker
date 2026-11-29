import * as T from 'three';
import type { SceneBatchManager } from './batch-manager';
import type { LodSelectionTier } from './sse';

export interface SceneLodControllerOptions {
  /** Spatial grid cell size in meters. Default `64`. */
  cellSize?: number;
  /** Optional `SceneBatchManager` managed directly by this controller. */
  batchManager?: SceneBatchManager;
  /** Maximum acceptable projected geometric error in pixels before refining LOD. Default `1.5`. */
  maxErrorPx?: number;
  /** Objects smaller than this projected screen diameter in pixels are culled. Default `2.5`. */
  cullBelowPx?: number;
  /** Hysteresis deadband fraction around LOD/cull thresholds. Default `0.15`. */
  hysteresis?: number;
  /** Objects smaller than this projected screen diameter disable shadow casting. Default `16`. */
  shadowMinPx?: number;
  /** Maximum projected error in pixels at which an HLOD cluster replaces its member objects. Default `2.0`. */
  hlodMaxErrorPx?: number;
  /** Projected diameter below which dynamic objects throttle to half-rate (`stride = 2`). Default `60`. */
  midUpdatePx?: number;
  /** Projected diameter below which dynamic objects throttle to quarter-rate (`stride = 4`). Default `20`. */
  farUpdatePx?: number;
}

export interface ManagedLodState {
  visible: boolean;
  lodLevel: number;
  castShadow: boolean;
  projectedPx: number;
  /** Recommended dynamic update period in frames: `1` near, `2` mid, `4` far, `0` culled/HLOD. */
  updateStride: number;
}

export interface ManagedLodObjectDescriptor {
  /** World-space bounding sphere center. */
  center: T.Vector3;
  /** World-space bounding sphere radius in meters. */
  radius: number;
  /** Uniform or max axis scale applied to `tiers[i].errorMeters`. Default `1`. */
  worldScale?: number;
  /** Per-tier error & triangle metadata (ordered fine -> coarse). */
  tiers: readonly (LodSelectionTier & { triangles?: number })[];
  /** Optional semantic occlusion zone (e.g. `terminal-interior`). */
  zone?: string;
  /** Whether this object is eligible to cast shadows when near enough. Default `true`. */
  castShadow?: boolean;
  /** Called only when visibility, LOD tier, or shadow casting state transitions. */
  onStateChange: (state: ManagedLodState) => void;
}

export interface RegisterHlodOptions {
  /** Optional semantic occlusion zone for this cluster. */
  zone?: string;
  /** Override controller's `hlodMaxErrorPx` for this specific cluster. */
  maxErrorPx?: number;
}

export interface SceneLodFrameStats {
  totalObjects: number;
  visibleObjects: number;
  frustumCulled: number;
  sizeCulled: number;
  zoneCulled: number;
  hlodActiveClusters: number;
  hlodCollapsedObjects: number;
  lodCounts: number[];
  activeTriangles: number;
  fullDetailTriangles: number;
  triangleReduction: number;
  shadowCasters: number;
  visibleCells: number;
  totalCells: number;
}

export interface ManagedItem {
  handle: number;
  batchHandle: number;
  localCx: number;
  localCy: number;
  localCz: number;
  localRadius: number;
  cx: number;
  cy: number;
  cz: number;
  radius: number;
  worldScale: number;
  tiers: readonly (LodSelectionTier & { triangles?: number })[];
  scaledTiers: readonly LodSelectionTier[];
  zone: string | undefined;
  shadowAllowed: boolean;
  visible: boolean;
  lodLevel: number;
  castShadow: boolean;
  projectedPx: number;
  updateStride: number;
  onStateChange?: (state: ManagedLodState) => void;
}

export function matrixMaxScale(m: T.Matrix4): number {
  const e = m.elements;
  return Math.max(
    Math.hypot(e[0], e[1], e[2]),
    Math.hypot(e[4], e[5], e[6]),
    Math.hypot(e[8], e[9], e[10]),
    1e-6,
  );
}

export function buildScaledTiers(
  tiers: readonly (LodSelectionTier & { triangles?: number })[],
  worldScale: number,
): readonly LodSelectionTier[] {
  if (Math.abs(worldScale - 1) < 1e-6) return tiers;
  return tiers.map(t => ({
    errorMeters: t.errorMeters * worldScale,
    ...(t.minScreenPx !== undefined ? { minScreenPx: t.minScreenPx } : {}),
  }));
}

export function extractCameraFrustum(
  camera: T.Camera,
  projScreen: T.Matrix4,
  frustum: T.Frustum,
  camPos: T.Vector3,
  camForward: T.Vector3,
): { isOrtho: boolean; nearDist: number } {
  camera.updateWorldMatrix(true, false);
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  projScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const pm = camera.projectionMatrix.elements;
  const isReversedDepth = pm[10] >= 0 && pm[14] > 0;
  frustum.setFromProjectionMatrix(
    projScreen,
    isReversedDepth ? T.WebGPUCoordinateSystem : T.WebGLCoordinateSystem,
  );
  camera.getWorldPosition(camPos);
  camera.getWorldDirection(camForward);
  const isOrtho = camera instanceof T.OrthographicCamera;
  const nearDist = camera instanceof T.PerspectiveCamera ? Math.max(0.01, camera.near) : 0.01;
  return { isOrtho, nearDist };
}

export function assertFiniteBounds(center: T.Vector3, radius: number, context: string): void {
  if (!Number.isFinite(center.x) || !Number.isFinite(center.y) || !Number.isFinite(center.z) || !Number.isFinite(radius)) {
    throw new RangeError(`${context}: bounds must be finite.`);
  }
}

export function assertFiniteMatrix(matrix: T.Matrix4, context: string): void {
  for (let i = 0; i < 16; i++) {
    if (!Number.isFinite(matrix.elements[i])) throw new RangeError(`${context}: matrix must contain finite elements.`);
  }
}

export function computeViewDepth(
  item: ManagedItem,
  camPos: T.Vector3,
  camForward: T.Vector3,
  nearDist: number,
  isOrtho: boolean,
): number {
  const dx = item.cx - camPos.x;
  const dy = item.cy - camPos.y;
  const dz = item.cz - camPos.z;
  const radial = Math.hypot(dx, dy, dz);
  if (isOrtho) return Math.max(nearDist, radial);
  const forward = dx * camForward.x + dy * camForward.y + dz * camForward.z;
  return Math.max(nearDist, forward > nearDist ? forward : radial);
}
