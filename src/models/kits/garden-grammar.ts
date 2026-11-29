import * as T from 'three';
import type { Axis, DetachablePartSpec, RiggedPartSpec } from '../../capabilities/schema';
import { mergeStaticParts, type VertexColorShader } from '../merge-static';
import { box, group, mesh, type Point } from '../parts';
import { gBox, gCyl, gSphere, gStrut } from './garden-palette';

export {
  GARDEN_COLORWAYS, gBox, gCone, gCyl, gSphere, gStrut, gTorus,
  gardenColorwayParam, gardenMaterials, gardenToggleParam, gardenToneParam,
  type GardenColorway, type GardenMaterials,
} from './garden-palette';

export function gRig(
  name: string, label: string, type: 'rotate' | 'slide', axis: Axis, range: [number, number], describe: string,
): RiggedPartSpec {
  return { name, label, type, axis, range, describe };
}

export function gDet(name: string, label: string, describe: string): DetachablePartSpec {
  return { name, label, describe };
}

/** Build GLB-exportable AnimationClips using `.quaternion` and `.position` relative to rest transforms. */
export function makeGardenClip(
  root: T.Object3D,
  name: string,
  duration: number,
  tracks: { node: string; prop: 'rotation' | 'position'; axis: Axis; values: readonly number[]; times?: readonly number[] }[],
): T.AnimationClip {
  const axisVec = (axis: Axis): T.Vector3 =>
    axis === 'x' ? new T.Vector3(1, 0, 0) : axis === 'y' ? new T.Vector3(0, 1, 0) : new T.Vector3(0, 0, 1);

  const kfTracks: T.KeyframeTrack[] = tracks.map(tr => {
    const obj = root.getObjectByName(tr.node);
    const n = tr.values.length;
    const times = tr.times ? [...tr.times] : tr.values.map((_, i) => (n <= 1 ? 0 : (duration * i) / (n - 1)));
    if (tr.prop === 'rotation') {
      const baseQ = obj ? obj.quaternion.clone() : new T.Quaternion();
      const unitAxis = axisVec(tr.axis);
      const qVals: number[] = [];
      const deltaQ = new T.Quaternion();
      const outQ = new T.Quaternion();
      for (const deg of tr.values) {
        deltaQ.setFromAxisAngle(unitAxis, (deg * Math.PI) / 180);
        outQ.copy(baseQ).multiply(deltaQ);
        qVals.push(outQ.x, outQ.y, outQ.z, outQ.w);
      }
      return new T.QuaternionKeyframeTrack(`${tr.node}.quaternion`, times, qVals);
    }
    const basePos = obj ? obj.position.clone() : new T.Vector3();
    const pVals: number[] = [];
    for (const delta of tr.values) {
      pVals.push(basePos.x + (tr.axis === 'x' ? delta : 0), basePos.y + (tr.axis === 'y' ? delta : 0), basePos.z + (tr.axis === 'z' ? delta : 0));
    }
    return new T.VectorKeyframeTrack(`${tr.node}.position`, times, pVals);
  });
  return new T.AnimationClip(name, duration, kfTracks);
}

/** Compress static meshes while preserving named rigged/detachable pivots, live tint zones, and optional shader. */
export function finalizeGardenModel(
  root: T.Group, preserveNames: readonly string[], tone: number, seed: number, colorFn?: VertexColorShader,
): void {
  mergeStaticParts(root, { preserveNames: new Set(preserveNames), tone, seed, ...(colorFn ? { colorFn } : {}) });
}

function buildPolygonSlab(parent: T.Object3D, pos: Point, radius: number, height: number, sides: number, mat: T.Material, hd: boolean): T.Mesh {
  const shape = new T.Shape();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + Math.PI / sides;
    if (i === 0) shape.moveTo(Math.cos(a) * radius, Math.sin(a) * radius);
    else shape.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
  }
  shape.closePath();
  const bevel = hd ? Math.min(0.014, height * 0.16, radius * 0.08) : 0;
  const geo = new T.ExtrudeGeometry(shape, { depth: Math.max(0.01, height - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: hd ? 2 : 1 });
  geo.rotateX(-Math.PI / 2);
  return mesh(parent, geo, mat, [pos[0], pos[1] + bevel, pos[2]]);
}

function addPanelFrame(g: T.Object3D, width: number, height: number, fw: number, t: number, mat: T.Material, hd: boolean): void {
  for (const sx of [-1, 1]) gBox(g, [sx * (width - fw) * 0.5, 0, 0], [fw, height, t], mat, hd, 0.006);
  const railW = Math.max(0.02, width - fw * 2 + 0.008);
  for (const sy of [-1, 1]) gBox(g, [0, sy * (height - fw) * 0.5, 0], [railW, fw, Math.max(0.012, t - 0.004)], mat, hd, 0.006);
}

export interface StonePlinthOptions {
  pos?: Point;
  width: number;
  depth?: number;
  height: number;
  stoneMat: T.Material;
  capMat?: T.Material;
  hd: boolean;
  shape?: 'rect' | 'octagonal' | 'round';
  steps?: number;
  courses?: number;
}

/** Grounded masonry plinth (rect, octagonal, or round) with solid sole, stepped coping, and zero Z-fighting. */
export function addStonePlinth(parent: T.Object3D, opts: StonePlinthOptions): { topY: number } {
  const [px, py, pz] = opts.pos ?? [0, 0, 0];
  const w = opts.width;
  const d = opts.depth ?? opts.width;
  const h = Math.max(0.04, opts.height);
  const capMat = opts.capMat ?? opts.stoneMat;
  const steps = opts.steps ?? 2;
  const shape = opts.shape ?? 'rect';

  if (shape === 'octagonal' || shape === 'round') {
    const lowerH = steps >= 2 ? h * 0.56 : h;
    if (shape === 'octagonal') {
      buildPolygonSlab(parent, [px, py, pz], w * 0.5, lowerH, 8, opts.stoneMat, opts.hd);
      if (steps >= 2) buildPolygonSlab(parent, [px, py + lowerH - 0.004, pz], w * 0.42, h - lowerH + 0.004, 8, capMat, opts.hd);
    } else {
      gCyl(parent, [px, py + lowerH * 0.5, pz], w * 0.49, w * 0.5, lowerH, opts.stoneMat, opts.hd, 24, 9);
      if (steps >= 2) gCyl(parent, [px, py + lowerH + (h - lowerH) * 0.5 - 0.002, pz], w * 0.41, w * 0.43, h - lowerH + 0.004, capMat, opts.hd, 24, 9);
    }
    return { topY: py + h };
  }
  if (steps <= 1) {
    const capH = Math.min(0.052, h * 0.32);
    const bodyH = Math.max(0.02, h - capH + 0.004);
    box(parent, [px, py + bodyH * 0.5, pz], [Math.max(0.04, w - 0.024), bodyH, Math.max(0.04, d - 0.024)], opts.stoneMat);
    gBox(parent, [px, py + h - capH * 0.5, pz], [w, capH, d], capMat, opts.hd, 0.012);
    return { topY: py + h };
  }

  const soleH = Math.min(0.014, h * 0.14), lowerH = h * 0.54, upperH = h - lowerH;
  const kerbT = Math.min(0.036, Math.min(w, d) * 0.09);
  box(parent, [px, py + soleH * 0.5, pz], [w, soleH, d], opts.stoneMat);
  box(parent, [px, py + soleH + (lowerH - soleH) * 0.5, pz], [w - 0.02, lowerH - soleH, d - 0.02], opts.stoneMat);
  const kerbH = Math.max(0.012, lowerH - soleH - 0.004), kerbY = py + soleH + kerbH * 0.5;
  const countX = Math.max(2, Math.round(opts.courses ?? Math.max(3, Math.round(w / 0.36)))), segW = w / countX;
  for (let i = 0; i < countX; i++) {
    const bx = px - w * 0.5 + (i + 0.5) * segW;
    for (const sz of [-1, 1]) gBox(parent, [bx, kerbY, pz + sz * (d * 0.5 - kerbT * 0.5)], [Math.max(0.02, segW - 0.01), kerbH, kerbT], opts.stoneMat, opts.hd, 0.005);
  }
  const sideSpan = Math.max(0.04, d - kerbT * 2 - 0.016), countZ = Math.max(2, Math.round(sideSpan / segW)), segD = sideSpan / countZ;
  for (let i = 0; i < countZ; i++) {
    const bz = pz - sideSpan * 0.5 + (i + 0.5) * segD;
    for (const sx of [-1, 1]) gBox(parent, [px + sx * (w * 0.5 - kerbT * 0.5), kerbY, bz], [kerbT, kerbH, Math.max(0.02, segD - 0.01)], opts.stoneMat, opts.hd, 0.005);
  }
  gBox(parent, [px, py + lowerH + upperH * 0.5 - 0.002, pz], [w * 0.84, upperH + 0.004, d * 0.84], capMat, opts.hd, 0.012);
  return { topY: py + h };
}

export interface SlattedPanelOptions {
  pos: Point;
  width: number;
  height: number;
  thickness?: number;
  slatCount?: number;
  orientation?: 'horizontal' | 'vertical';
  slatMat: T.Material;
  frameMat?: T.Material;
  hd: boolean;
  gapRatio?: number;
  framed?: boolean;
  rotY?: number;
}

/** Framed or batten-backed slatted timber panel with recessed slats (zero Z-fighting, zero floating slats). */
export function addSlattedPanel(parent: T.Object3D, opts: SlattedPanelOptions): T.Group {
  const g = group(parent, '', opts.pos);
  if (opts.rotY) g.rotation.y = opts.rotY;
  const t = opts.thickness ?? 0.036;
  const framed = opts.framed ?? true;
  const orient = opts.orientation ?? 'horizontal';
  const frameMat = opts.frameMat ?? opts.slatMat;
  const fw = framed ? Math.min(0.055, Math.min(opts.width, opts.height) * 0.14) : 0;
  if (framed) addPanelFrame(g, opts.width, opts.height, fw, t, frameMat, opts.hd);

  const innerW = Math.max(0.04, opts.width - fw * 2);
  const innerH = Math.max(0.04, opts.height - fw * 2);
  const span = orient === 'horizontal' ? innerH : innerW;
  const count = Math.max(2, Math.round(opts.slatCount ?? Math.max(3, Math.round(span / 0.09))));
  const step = span / count;
  const slatFace = step * (1 - Math.max(0.04, Math.min(0.45, opts.gapRatio ?? 0.14)));
  const slatD = Math.max(0.01, t * 0.56);
  const embed = framed ? 0.008 : 0;
  for (let i = 0; i < count; i++) {
    const offset = -span * 0.5 + (i + 0.5) * step;
    const bevel = opts.hd && (count <= 16 || i % 2 === 0);
    if (orient === 'horizontal') gBox(g, [0, offset, 0], [innerW + embed * 2, slatFace, slatD], opts.slatMat, bevel, 0.004);
    else gBox(g, [offset, 0, 0], [slatFace, innerH + embed * 2, slatD], opts.slatMat, bevel, 0.004);
  }
  if (!framed) {
    const battenD = Math.max(0.014, t * 0.44);
    const battenZ = -(slatD * 0.5 + battenD * 0.5 - 0.004);
    for (const s of [-0.34, 0.34]) {
      if (orient === 'horizontal') gBox(g, [s * opts.width, 0, battenZ], [Math.min(0.045, opts.width * 0.12), opts.height * 0.94, battenD], frameMat, opts.hd, 0.004);
      else gBox(g, [0, s * opts.height, battenZ], [opts.width * 0.94, Math.min(0.045, opts.height * 0.12), battenD], frameMat, opts.hd, 0.004);
    }
  }
  return g;
}

export interface TrellisLatticeOptions {
  pos: Point;
  width: number;
  height: number;
  thickness?: number;
  cellsX?: number;
  cellsY?: number;
  pattern?: 'diamond' | 'grid';
  frameMat: T.Material;
  lathMat?: T.Material;
  hd: boolean;
  rotY?: number;
}

/** Framed diamond or square trellis lattice with Z-offset crossing laths (zero Z-fighting, exact clipped ends). */
export function addTrellisLattice(parent: T.Object3D, opts: TrellisLatticeOptions): T.Group {
  const g = group(parent, '', opts.pos);
  if (opts.rotY) g.rotation.y = opts.rotY;
  const t = opts.thickness ?? 0.042;
  const fw = Math.min(0.052, Math.min(opts.width, opts.height) * 0.14);
  const lathMat = opts.lathMat ?? opts.frameMat;
  addPanelFrame(g, opts.width, opts.height, fw, t, opts.frameMat, opts.hd);

  const innerW = Math.max(0.06, opts.width - fw * 2);
  const innerH = Math.max(0.06, opts.height - fw * 2);
  const lathW = Math.min(0.02, Math.min(innerW, innerH) * 0.075);
  const lathD = Math.max(0.006, Math.min(0.011, (t - 0.012) * 0.48));
  const zOff = lathD * 0.44;
  const hx = innerW * 0.5 + 0.006;
  const hy = innerH * 0.5 + 0.006;

  if (opts.pattern === 'grid') {
    const nx = Math.max(2, Math.round(opts.cellsX ?? Math.max(3, Math.round(innerW / 0.16))));
    const ny = Math.max(2, Math.round(opts.cellsY ?? Math.max(3, Math.round(innerH / 0.16))));
    for (let i = 1; i < nx; i++) box(g, [-innerW * 0.5 + (innerW * i) / nx, 0, zOff], [lathW, hy * 2, lathD], lathMat);
    for (let j = 1; j < ny; j++) box(g, [0, -innerH * 0.5 + (innerH * j) / ny, -zOff], [hx * 2, lathW, lathD], lathMat);
    return g;
  }

  const cells = Math.max(2, Math.round(opts.cellsX ?? Math.max(3, Math.round(Math.max(innerW, innerH) / 0.18))));
  const spacing = (innerW + innerH) / (cells + 1);
  const spanC = hx + hy;
  for (const slope of [1, -1] as const) {
    const lz = slope === 1 ? zOff : -zOff;
    for (let c = -spanC + spacing * 0.5; c < spanC - spacing * 0.25; c += spacing) {
      const sMin = Math.max(-hx, slope === 1 ? -hy - c : c - hy);
      const sMax = Math.min(hx, slope === 1 ? hy - c : c + hy);
      if (sMax - sMin < 0.025) continue;
      const y0 = slope * sMin + c;
      const y1 = slope * sMax + c;
      const bar = box(g, [(sMin + sMax) * 0.5, (y0 + y1) * 0.5, lz], [Math.hypot(sMax - sMin, y1 - y0), lathW, lathD], lathMat);
      bar.rotation.z = Math.atan2(y1 - y0, sMax - sMin);
    }
  }
  return g;
}

function extrudeXCentered(shape: T.Shape, depth: number, hd: boolean, bevel: number): T.ExtrudeGeometry {
  const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: hd && bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: hd ? 2 : 1 });
  geo.rotateY(-Math.PI / 2).translate(depth * 0.5, 0, 0);
  return geo;
}

export interface GardenRoofOptions {
  pos: Point;
  width: number;
  depth: number;
  pitchDeg?: number;
  overhangX?: number;
  overhangZ?: number;
  courses?: number;
  roofMat: T.Material;
  ridgeMat: T.Material;
  gableMat: T.Material;
  trimMat: T.Material;
  hd: boolean;
  shingles?: boolean;
}

/** Watertight garden-scaled pitched shingle roof with closed gable, mitered chevron bargeboards, and V-saddle ridge. */
export function addPitchedShingleRoof(parent: T.Object3D, opts: GardenRoofOptions): { ridgeY: number } {
  const [cx, baseY, cz] = opts.pos;
  const sc = Math.min(1, Math.max(0.22, Math.min(opts.width, opts.depth) / 1.4));
  const halfWallZ = opts.depth * 0.5;
  const pitchRad = T.MathUtils.degToRad(Math.max(16, Math.min(50, opts.pitchDeg ?? 32)));
  const tanP = Math.tan(pitchRad), cosP = Math.cos(pitchRad), sinP = Math.sin(pitchRad);
  const rise = halfWallZ * tanP;
  const ovZ = opts.overhangZ ?? 0.14 * sc;
  const eaveZ = halfWallZ + ovZ;
  const eaveDrop = ovZ * tanP;
  const deckW = opts.width + (opts.overhangX ?? 0.1 * sc) * 2;
  const bargeT = 0.048 * sc;
  const innerW = Math.max(0.04, deckW - bargeT * 2);

  const gableW = Math.max(0.02, innerW - 0.014 * sc);
  const tri = new T.Shape().moveTo(-halfWallZ, 0).lineTo(halfWallZ, 0).lineTo(0, rise).closePath();
  mesh(parent, extrudeXCentered(tri, gableW, false, 0), opts.gableMat, [cx, baseY, cz]);

  const deckHalfZ = eaveZ - 0.008 * sc;
  const deckSlopeLen = deckHalfZ / cosP;
  const deckT = 0.028 * sc;
  for (const s of [-1, 1]) {
    box(parent, [cx, baseY + rise - deckHalfZ * 0.5 * tanP, cz + s * deckHalfZ * 0.5], [innerW - 0.006 * sc, deckT, deckSlopeLen], opts.ridgeMat).rotation.x = s * pitchRad;
  }

  if (opts.shingles !== false) {
    const courses = Math.max(3, Math.round(opts.courses ?? Math.max(3, Math.round(deckSlopeLen / (0.2 * sc))))) + (opts.hd ? 1 : 0);
    const usableW = Math.max(0.04, innerW - 0.012 * sc);
    const cols = Math.max(3, Math.round(usableW / (0.28 * sc))) + (opts.hd ? 1 : 0);
    const tileW = usableW / cols;
    const topInset = 0.02 * sc;
    const courseStep = (deckSlopeLen - topInset - 0.01 * sc) / (courses * (1 + 0.08 / courses));
    const tileT = 0.016 * sc;
    for (const s of [-1, 1]) {
      for (let r = 0; r < courses; r++) {
        const dist = topInset + (r + 0.5) * courseStep;
        const lift = deckT * 0.52 + tileT * 0.55 + (courses - r) * 0.003 * sc;
        const stag = r % 2 === 1;
        for (let c = 0; c < (stag ? cols + 1 : cols); c++) {
          const left = stag ? Math.max(-usableW * 0.5, -usableW * 0.5 + (c - 0.5) * tileW) : -usableW * 0.5 + c * tileW;
          const right = stag ? Math.min(usableW * 0.5, -usableW * 0.5 + (c + 0.5) * tileW) : -usableW * 0.5 + (c + 1) * tileW;
          const tw = right - left - 0.006 * sc;
          if (tw < 0.02 * sc) continue;
          box(parent, [cx + (left + right) * 0.5, baseY + rise - dist * sinP + cosP * lift, cz + s * (dist * cosP + sinP * lift)], [tw, tileT, courseStep * 1.14], opts.roofMat).rotation.x = s * (pitchRad - 0.022);
        }
      }
    }
  }

  const topPadY = (0.05 * sc) / cosP, botPadY = (0.036 * sc) / cosP;
  const chevron = new T.Shape()
    .moveTo(0, rise + topPadY).lineTo(eaveZ, -eaveDrop + topPadY).lineTo(eaveZ, -eaveDrop - botPadY)
    .lineTo(0, rise - botPadY).lineTo(-eaveZ, -eaveDrop - botPadY).lineTo(-eaveZ, -eaveDrop + topPadY).closePath();
  const bargeGeo = extrudeXCentered(chevron, bargeT, opts.hd, 0.004 * sc);
  for (const sx of [-1, 1]) mesh(parent, bargeGeo.clone(), opts.trimMat, [cx + sx * (deckW * 0.5 - bargeT * 0.5), baseY, cz]);
  bargeGeo.dispose();

  if (opts.hd) {
    const rafters = Math.max(3, Math.min(7, Math.round(innerW / (0.38 * sc))));
    const rHalfZ = eaveZ - 0.022 * sc;
    for (let i = 0; i < rafters; i++) {
      const rx = cx - innerW * 0.42 + (rafters === 1 ? 0.5 : i / (rafters - 1)) * innerW * 0.84;
      for (const s of [-1, 1]) gBox(parent, [rx, baseY + rise - rHalfZ * 0.5 * tanP - 0.032 * sc, cz + s * rHalfZ * 0.5], [0.036 * sc, 0.044 * sc, rHalfZ / cosP], opts.trimMat, true, 0.004 * sc).rotation.x = s * pitchRad;
    }
  }

  const ridgeSegs = opts.hd ? Math.max(3, Math.round(deckW / (0.36 * sc))) : 1;
  const ridgeW = deckW / ridgeSegs;
  const legZ = 0.095 * sc, legDrop = legZ * tanP, capT = (0.026 * sc) / cosP, capApexY = rise + topPadY + 0.012 * sc;
  const saddle = new T.Shape()
    .moveTo(0, capApexY + capT * 0.55).lineTo(legZ, capApexY - legDrop + capT * 0.45).lineTo(legZ, capApexY - legDrop - capT * 0.65)
    .lineTo(0, capApexY - capT * 0.55).lineTo(-legZ, capApexY - legDrop - capT * 0.65).lineTo(-legZ, capApexY - legDrop + capT * 0.45).closePath();
  const segLen = ridgeSegs === 1 ? deckW : ridgeW - 0.005 * sc;
  const saddleGeo = extrudeXCentered(saddle, segLen, opts.hd, 0.004 * sc);
  for (let i = 0; i < ridgeSegs; i++) mesh(parent, saddleGeo.clone(), opts.ridgeMat, [cx - deckW * 0.5 + (i + 0.5) * ridgeW, baseY, cz]);
  saddleGeo.dispose();
  return { ridgeY: baseY + capApexY + capT * 0.55 };
}

export interface SpokedWheelOptions {
  pos?: Point;
  radius: number;
  rimWidth?: number;
  rimThickness?: number;
  spokes?: number;
  rimMat: T.Material;
  tireMat?: T.Material;
  hubMat?: T.Material;
  spokeMat?: T.Material;
  axis?: 'x' | 'z';
  hd: boolean;
}

function buildRimLathe(rIn: number, rOut: number, halfW: number, segs: number): T.LatheGeometry {
  const b = Math.min(0.004, (rOut - rIn) * 0.2, halfW * 0.25);
  const geo = new T.LatheGeometry([
    new T.Vector2(rIn, -halfW + b), new T.Vector2(rIn + b, -halfW), new T.Vector2(rOut - b, -halfW),
    new T.Vector2(rOut, -halfW + b), new T.Vector2(rOut, halfW - b), new T.Vector2(rOut - b, halfW),
    new T.Vector2(rIn + b, halfW), new T.Vector2(rIn, halfW - b), new T.Vector2(rIn, -halfW + b),
  ], segs);
  geo.computeVertexNormals();
  return geo;
}

/** Closed spoked garden wheel (wheelbarrow, flower cart, hose reel, trolley) with solid hub & thick-walled rim. */
export function addSpokedWheel(parent: T.Object3D, opts: SpokedWheelOptions): T.Group {
  const g = group(parent, '', opts.pos ?? [0, 0, 0]);
  const r = Math.max(0.05, opts.radius), rimW = opts.rimWidth ?? r * 0.18, rimT = opts.rimThickness ?? r * 0.14;
  const tireT = opts.tireMat ? Math.min(0.012, rimT * 0.34) : 0;
  const rimOuter = r - tireT * 0.6, rimInner = Math.max(r * 0.32, rimOuter - rimT), segs = opts.hd ? 24 : 9;
  const holder = group(g, '');
  if ((opts.axis ?? 'x') === 'x') holder.rotation.z = Math.PI / 2;
  else holder.rotation.x = Math.PI / 2;

  mesh(holder, buildRimLathe(rimInner, rimOuter, rimW * 0.5, segs), opts.rimMat, [0, 0, 0]);
  if (opts.tireMat) mesh(holder, buildRimLathe(r - tireT, r, rimW * 0.44, segs), opts.tireMat, [0, 0, 0]);
  const hubR = Math.max(0.022, r * 0.19);
  gCyl(holder, [0, 0, 0], hubR, hubR, rimW * 1.24, opts.hubMat ?? opts.rimMat, opts.hd, 16, 7);

  const spokes = Math.max(4, Math.round(opts.spokes ?? 8)), spokeR = Math.max(0.006, r * 0.042);
  const spokeMat = opts.spokeMat ?? opts.rimMat;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    gStrut(holder, [Math.cos(a) * hubR * 0.55, 0, Math.sin(a) * hubR * 0.55], [Math.cos(a) * (rimInner + rimT * 0.25), 0, Math.sin(a) * (rimInner + rimT * 0.25)], spokeR, spokeMat, opts.hd, 10, 5);
  }
  return g;
}

export interface CurvedTubeOptions {
  points: readonly Point[];
  radius: number;
  mat: T.Material;
  hd: boolean;
  closed?: boolean;
  tubularSegsHd?: number;
  radialSegsHd?: number;
  tubularSegsStd?: number;
  radialSegsStd?: number;
  endCaps?: boolean;
}

/** Closed curved pipe, arch, shepherd's crook, or handle with solid end-cap spheres and smooth HD scaling. */
export function addCurvedTube(parent: T.Object3D, opts: CurvedTubeOptions): T.Group {
  const g = group(parent, '');
  const clean: T.Vector3[] = [];
  for (const pt of opts.points) {
    const v = new T.Vector3(pt[0], pt[1], pt[2]);
    const prev = clean[clean.length - 1];
    if (!prev || prev.distanceToSquared(v) > 1e-8) clean.push(v);
  }
  if (clean.length < 2) return g;
  if (clean.length === 2) {
    const a = clean[0];
    const b = clean[1];
    if (a && b) gStrut(g, [a.x, a.y, a.z], [b.x, b.y, b.z], opts.radius, opts.mat, opts.hd);
    return g;
  }
  const closed = Boolean(opts.closed);
  const curve = new T.CatmullRomCurve3(clean, closed, 'catmullrom', 0.45);
  const tSegs = opts.hd ? (opts.tubularSegsHd ?? Math.max(16, clean.length * 5)) : (opts.tubularSegsStd ?? Math.max(6, clean.length * 2));
  const rSegs = opts.hd ? (opts.radialSegsHd ?? 10) : (opts.radialSegsStd ?? 5);
  mesh(g, new T.TubeGeometry(curve, tSegs, opts.radius, rSegs, closed), opts.mat, [0, 0, 0]);
  if (!closed && opts.endCaps !== false) {
    const first = clean[0];
    const last = clean[clean.length - 1];
    if (first) gSphere(g, [first.x, first.y, first.z], opts.radius * 2.02, opts.mat, opts.hd, 10, 5);
    if (last) gSphere(g, [last.x, last.y, last.z], opts.radius * 2.02, opts.mat, opts.hd, 10, 5);
  }
  return g;
}

export interface PotShellOptions {
  pos?: Point;
  profile: readonly (readonly [number, number])[];
  wallThickness?: number;
  floorThickness?: number;
  mat: T.Material;
  hd: boolean;
  segsHd?: number;
  segsStd?: number;
  solidFillY?: number;
}

/** Thick-walled closed FrontSide LatheGeometry planter, urn, bowl, or basin with a solid flat bottom. */
export function addPotShell(
  parent: T.Object3D, opts: PotShellOptions,
): { mesh: T.Mesh; topY: number; innerTopR: number; floorY: number } {
  const outer = [...opts.profile].sort((a, b) => a[1] - b[1]);
  const first = outer[0] ?? [0.12, 0], last = outer[outer.length - 1] ?? [0.18, 0.25];
  const y0 = first[1], yTop = last[1];
  const wallT = Math.max(0.008, opts.wallThickness ?? 0.024);
  const floorY = Math.min(yTop - 0.01, Math.max(y0 + 0.01, opts.solidFillY ?? y0 + Math.max(0.012, opts.floorThickness ?? wallT * 1.25)));
  const innerTopR = Math.max(0.01, last[0] - wallT);

  const pts: T.Vector2[] = [new T.Vector2(0, y0)];
  for (const [r, y] of outer) pts.push(new T.Vector2(Math.max(0.004, r), y));
  pts.push(new T.Vector2(innerTopR, yTop));
  for (let i = outer.length - 1; i >= 0; i--) {
    const st = outer[i];
    if (!st || st[1] <= floorY + 0.004) break;
    pts.push(new T.Vector2(Math.max(0.008, st[0] - wallT), st[1]));
  }
  const floorOuterR = outer.find(st => st[1] >= floorY)?.[0] ?? first[0];
  pts.push(new T.Vector2(Math.max(0.008, floorOuterR - wallT), floorY), new T.Vector2(0, floorY));

  const geo = new T.LatheGeometry(pts, opts.hd ? (opts.segsHd ?? 24) : (opts.segsStd ?? 9));
  geo.computeVertexNormals();
  const pot = mesh(parent, geo, opts.mat, opts.pos ?? [0, 0, 0]);
  return { mesh: pot, topY: (opts.pos?.[1] ?? 0) + yTop, innerTopR, floorY: (opts.pos?.[1] ?? 0) + floorY };
}
