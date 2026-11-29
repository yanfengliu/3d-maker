export interface AssetLodTierSpec {
  /** Zero-based LOD tier index (`0` = highest detail, larger indices = coarser). */
  level: number;
  /** Human-readable tier identifier (for example `lod0`, `lod1`, `lod2`, `shadow`). */
  label: string;
  /** Triangle count for this tier. */
  triangles: number;
  /** Vertex count for this tier. */
  vertices: number;
  /** Renderable mesh draw-call count for this tier. */
  drawCalls: number;
  /** Local bounding sphere radius in meters. */
  boundingRadius: number;
  /** Conservative geometric surface error in meters relative to LOD0 (`0` for LOD0). */
  errorMeters: number;
  /** Optional node name inside a multi-LOD group or exported GLB. */
  node?: string;
  /** Optional recommended minimum projected screen diameter in pixels to display this tier. */
  minScreenPx?: number;
}

const MAX_LOD_TIERS = 16;
const MAX_LABEL_LEN = 64;
const MAX_NODE_LEN = 256;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function nonNegInt(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;
}

function nonNegFinite(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

/** Validate and normalize `extras.formFoundry.lods` metadata read from GLB extras or JSON. */
export function parseLodTiers(value: unknown): AssetLodTierSpec[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const rows: AssetLodTierSpec[] = [];
  const seenLevels = new Set<number>();
  for (const raw of value) {
    if (rows.length >= MAX_LOD_TIERS || !isRecord(raw)) continue;
    const level = nonNegInt(raw.level);
    const triangles = nonNegInt(raw.triangles);
    const vertices = nonNegInt(raw.vertices);
    const drawCalls = nonNegInt(raw.drawCalls);
    const boundingRadius = nonNegFinite(raw.boundingRadius);
    const errorMeters = nonNegFinite(raw.errorMeters);
    const label = typeof raw.label === 'string' ? raw.label.trim().slice(0, MAX_LABEL_LEN) : '';
    if (
      level === null
      || triangles === null
      || vertices === null
      || drawCalls === null
      || boundingRadius === null
      || errorMeters === null
      || !label
      || seenLevels.has(level)
    ) {
      continue;
    }
    seenLevels.add(level);
    const spec: AssetLodTierSpec = {
      level,
      label,
      triangles,
      vertices,
      drawCalls,
      boundingRadius,
      errorMeters,
    };
    if (typeof raw.node === 'string' && raw.node.trim()) {
      spec.node = raw.node.trim().slice(0, MAX_NODE_LEN);
    }
    const minScreenPx = nonNegFinite(raw.minScreenPx);
    if (minScreenPx !== null) spec.minScreenPx = minScreenPx;
    rows.push(spec);
  }
  if (!rows.length) return undefined;
  rows.sort((a, b) => a.level - b.level);
  return rows;
}
