import * as T from 'three';
import type { Axis, DetachablePartSpec, RiggedPartSpec } from '../../capabilities/schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { group, mesh, type Point } from '../parts';
import { hBox, hCyl, hSphere, hStrut, type HotelMaterials } from './hotel-palette';

export {
  HOTEL_COLORWAYS,
  hBox,
  hCyl,
  hSphere,
  hStrut,
  hotelColorwayParam,
  hotelMaterials,
  hotelToggleParam,
  hotelToneParam,
  type HotelColorway,
  type HotelMaterials,
} from './hotel-palette';

export function hRig(
  name: string,
  label: string,
  type: 'rotate' | 'slide',
  axis: Axis,
  range: [number, number],
  describe: string,
): RiggedPartSpec {
  return { name, label, type, axis, range, describe };
}

export function hDet(name: string, label: string, describe: string): DetachablePartSpec {
  return { name, label, describe };
}

/** Build a closed extruded arc-band (curved counter wall, sofa shell, bar apron) resting flat on Y. */
export function hArcSlab(
  parent: T.Object3D,
  opts: {
    cx?: number;
    cz?: number;
    yBottom: number;
    height: number;
    innerR: number;
    outerR: number;
    startAngle: number;
    endAngle: number;
    mat: T.Material;
    hd: boolean;
    bevel?: number;
    segs?: number;
  },
): T.Mesh {
  const segs = opts.segs ?? (opts.hd ? 28 : 10);
  const shape = new T.Shape();
  for (let i = 0; i <= segs; i++) {
    const a = opts.startAngle + ((opts.endAngle - opts.startAngle) * i) / segs;
    const x = Math.cos(a) * opts.outerR;
    const y = Math.sin(a) * opts.outerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const a = opts.startAngle + ((opts.endAngle - opts.startAngle) * i) / segs;
    shape.lineTo(Math.cos(a) * opts.innerR, Math.sin(a) * opts.innerR);
  }
  shape.closePath();

  const b = opts.hd ? (opts.bevel ?? 0.012) : 0;
  const depth = Math.max(0.01, opts.height - b * 2);
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: opts.hd ? 2 : 1,
    curveSegments: segs,
  });
  // ExtrudeGeometry extrudes in +Z; rotate -PI/2 around X so shape Y becomes -Z and depth becomes +Y.
  geo.rotateX(-Math.PI / 2);
  const m = mesh(parent, geo, opts.mat, [opts.cx ?? 0, opts.yBottom + b, opts.cz ?? 0]);
  return m;
}

/** Grounded swivel caster wheel assembly (y = 0 at tire bottom, stem embedding cleanly into parent deck). */
export function addSwivelCaster(
  parent: T.Object3D,
  x: number,
  z: number,
  deckY: number,
  wheelR: number,
  m: HotelMaterials,
  hd: boolean,
  wheelPivotName?: string,
): void {
  const stemH = Math.max(0.03, deckY - wheelR * 1.15);
  // Fork collar & mounting plate flush into deck underside
  hCyl(parent, [x, deckY - 0.012, z], wheelR * 0.55, wheelR * 0.55, 0.028, m.brass, hd, 12, 6);
  hCyl(parent, [x, wheelR + stemH * 0.5, z], wheelR * 0.22, wheelR * 0.28, stemH + 0.015, m.brass, hd, 10, 6);
  for (const s of [-1, 1]) {
    hBox(parent, [x + s * (wheelR * 0.42), wheelR * 1.15, z], [0.012, wheelR * 0.95, wheelR * 0.45], m.brass, false);
  }
  const wheelHost = wheelPivotName
    ? createHingeOnFrame(parent, wheelPivotName, localFrame({ x, y: wheelR, z }), { axis: 'x', range: [0, 360] }).group
    : group(parent, '', [x, wheelR, z]);
  const tire = hCyl(wheelHost, [0, 0, 0], wheelR, wheelR, wheelR * 0.52, m.metalDark, hd, 16, 8);
  tire.rotation.z = Math.PI / 2;
  const hub = hCyl(wheelHost, [0, 0, 0], wheelR * 0.52, wheelR * 0.52, wheelR * 0.62, m.brass, hd, 10, 6);
  hub.rotation.z = Math.PI / 2;
}

/** Classic tapered furniture foot grounded at y = 0 with a satin-brass ferrule boot. */
export function addTaperedFoot(
  parent: T.Object3D,
  x: number,
  z: number,
  height: number,
  topR: number,
  mat: T.Material,
  ferruleMat: T.Material,
  hd: boolean,
): void {
  const footH = Math.max(0.06, height);
  const ferruleH = Math.min(0.055, footH * 0.36);
  const botR = topR * 0.62;
  const midR = botR + (topR - botR) * (ferruleH / footH);
  hCyl(parent, [x, ferruleH * 0.5, z], midR, botR, ferruleH, ferruleMat, hd, 14, 7);
  hCyl(parent, [x, ferruleH + (footH - ferruleH) * 0.5, z], topR, midR * 0.98, footH - ferruleH + 0.015, mat, hd, 14, 7);
}

/** Framed cabinet door panel (recessed panel + brass pull handle) built in local hinge space. */
export function addFramedDoor(
  pivot: T.Group,
  opts: {
    width: number;
    height: number;
    thickness: number;
    side: 1 | -1; // +1 extends toward +X from hinge, -1 toward -X
    frameMat: T.Material;
    panelMat: T.Material;
    pullMat: T.Material;
    hd: boolean;
    detail: boolean;
    facingZ?: 1 | -1;
  },
): void {
  const cx = opts.side * opts.width * 0.5;
  const fz = opts.facingZ ?? 1;
  hBox(pivot, [cx, 0, 0], [opts.width, opts.height, opts.thickness], opts.frameMat, opts.hd, 0.012);
  if (opts.detail) {
    const pw = Math.max(0.04, opts.width - 0.08);
    const ph = Math.max(0.04, opts.height - 0.08);
    hBox(
      pivot,
      [cx, 0, fz * (opts.thickness * 0.5 + 0.006)],
      [pw, ph, 0.012],
      opts.panelMat,
      opts.hd,
      0.008,
    );
  }
  const pullX = opts.side * (opts.width - 0.055);
  const pullZ = fz * (opts.thickness * 0.5 + 0.022);
  for (const dy of [-0.055, 0.055]) {
    hCyl(pivot, [pullX, dy, pullZ - fz * 0.012], 0.008, 0.008, 0.024, opts.pullMat, opts.hd, 8, 6).rotation.x = Math.PI / 2;
  }
  hCyl(pivot, [pullX, 0, pullZ], 0.009, 0.009, 0.13, opts.pullMat, opts.hd, 10, 6);
}

/** Sliding drawer box with brass pull bar, centered in local drawer group. */
export function addDrawerUnit(
  drawer: T.Group,
  opts: {
    width: number;
    height: number;
    depth: number;
    frontDir?: 1 | -1;
    bodyMat: T.Material;
    frontMat: T.Material;
    pullMat: T.Material;
    hd: boolean;
    detail: boolean;
  },
): void {
  const dir = opts.frontDir ?? 1;
  hBox(drawer, [0, 0, -dir * opts.depth * 0.48], [opts.width - 0.02, opts.height - 0.02, opts.depth * 0.94], opts.bodyMat, false);
  hBox(drawer, [0, 0, 0], [opts.width, opts.height, 0.026], opts.frontMat, opts.hd, 0.01);
  if (opts.detail) {
    const pullZ = dir * 0.028;
    const span = Math.min(0.16, opts.width * 0.36);
    for (const s of [-1, 1]) {
      hCyl(drawer, [s * span * 0.5, 0, dir * 0.016], 0.007, 0.007, 0.024, opts.pullMat, opts.hd, 8, 6).rotation.x = Math.PI / 2;
    }
    const bar = hCyl(drawer, [0, 0, pullZ], 0.008, 0.008, span + 0.016, opts.pullMat, opts.hd, 10, 6);
    bar.rotation.z = Math.PI / 2;
  }
}

/** Classic brass tabletop service bell resting at local y = 0. */
export function addTableBell(parent: T.Object3D, pos: Point, scale: number, m: HotelMaterials, hd: boolean): void {
  const g = group(parent, '', pos);
  hCyl(g, [0, 0.012 * scale, 0], 0.056 * scale, 0.062 * scale, 0.024 * scale, m.woodDark, hd, 14, 8);
  hSphere(g, [0, 0.036 * scale, 0], [0.098 * scale, 0.062 * scale, 0.098 * scale], m.brass, hd);
  hCyl(g, [0, 0.072 * scale, 0], 0.012 * scale, 0.014 * scale, 0.018 * scale, m.brass, hd, 10, 6);
}

/** Closed architectural lamp with weighted plinth, stem, and drum shade (resting at local y = 0). */
export function addTableLamp(
  parent: T.Object3D,
  pos: Point,
  height: number,
  shadeR: number,
  m: HotelMaterials,
  hd: boolean,
): void {
  const g = group(parent, '', pos);
  const baseH = height * 0.12;
  const stemH = height * 0.54;
  const shadeH = height * 0.38;
  hCyl(g, [0, baseH * 0.5, 0], shadeR * 0.44, shadeR * 0.56, baseH, m.brass, hd, 16, 8);
  hCyl(g, [0, baseH + stemH * 0.5, 0], shadeR * 0.09, shadeR * 0.14, stemH + 0.02, m.brass, hd, 12, 6);
  // Closed shade drum + warm recessed lower diffuser plate (offset below shade rim so zero Z-fighting)
  hCyl(g, [0, height - shadeH * 0.5, 0], shadeR * 0.86, shadeR, shadeH, m.linen, hd, 18, 8);
  hCyl(g, [0, height - shadeH - 0.005, 0], shadeR * 0.82, shadeR * 0.82, 0.014, m.glow, hd, 14, 8);
  hSphere(g, [0, height + 0.018, 0], [0.036, 0.036, 0.036], m.brass, hd);
}

/** Grounded curved brass rail/arch using smooth tube + solid end spheres. */
export function hTubePath(
  parent: T.Object3D,
  points: readonly Point[],
  radius: number,
  mat: T.Material,
  hd: boolean,
): T.Group {
  const g = group(parent, '');
  if (!hd) {
    for (let i = 0; i + 1 < points.length; i++) {
      const a = points[i];
      const b = points[i + 1];
      if (a && b) hStrut(g, a, b, radius, mat, false);
    }
    return g;
  }
  const curve = new T.CatmullRomCurve3(points.map(pt => new T.Vector3(...pt)));
  const geo = new T.TubeGeometry(curve, Math.max(12, points.length * 4), radius, 8, false);
  mesh(g, geo, mat, [0, 0, 0]);
  const first = points[0];
  const last = points[points.length - 1];
  if (first) hSphere(g, first, radius * 2.04, mat, true);
  if (last) hSphere(g, last, radius * 2.04, mat, true);
  return g;
}

/**
 * Build GLB-exportable AnimationClips using QuaternionKeyframeTrack (`.quaternion`) and
 * VectorKeyframeTrack (`.position`) relative to each target node's rest transform.
 */
export function makeClip(
  root: T.Object3D,
  name: string,
  duration: number,
  tracks: {
    node: string;
    prop: 'rotation' | 'position';
    axis: Axis;
    values: readonly number[];
    times?: readonly number[];
  }[],
): T.AnimationClip {
  const axisVec = (axis: Axis): T.Vector3 =>
    axis === 'x' ? new T.Vector3(1, 0, 0) : axis === 'y' ? new T.Vector3(0, 1, 0) : new T.Vector3(0, 0, 1);

  const kfTracks: T.KeyframeTrack[] = tracks.map(tr => {
    const obj = root.getObjectByName(tr.node);
    const n = tr.values.length;
    const times = tr.times
      ? [...tr.times]
      : tr.values.map((_, i) => (n <= 1 ? 0 : (duration * i) / (n - 1)));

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
      pVals.push(
        basePos.x + (tr.axis === 'x' ? delta : 0),
        basePos.y + (tr.axis === 'y' ? delta : 0),
        basePos.z + (tr.axis === 'z' ? delta : 0),
      );
    }
    return new T.VectorKeyframeTrack(`${tr.node}.position`, times, pVals);
  });
  return new T.AnimationClip(name, duration, kfTracks);
}

/** Compress static meshes in `root` while preserving named rigged/detachable pivots and live tint zones. */
export function finalizeHotelModel(
  root: T.Group,
  preserveNames: readonly string[],
  tone: number,
  seed: number,
): void {
  mergeStaticParts(root, {
    preserveNames: new Set(preserveNames),
    tone,
    seed,
  });
}
