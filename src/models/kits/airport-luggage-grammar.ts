import * as T from 'three';
import type { Axis, DetachablePartSpec, RiggedPartSpec } from '../../capabilities/schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { box, group, mesh, type Point } from '../parts';
import {
  addFlushRoundedRim,
  lugBox,
  lugCyl,
  lugRoundedPanel,
  lugStrut,
  type LuggageMaterials,
} from './airport-luggage-palette';

export {
  AIRPORT_LUGGAGE_COLORWAYS,
  addArchRim,
  addFlushCornerWrap,
  addFlushRoundedRim,
  lugBox,
  lugCyl,
  lugRoundedBarrelX,
  lugRoundedPanel,
  lugStrut,
  luggageColorwayParam,
  luggageMaterials,
  luggageToneParam,
  roundedRectShape,
  type LuggageColorway,
  type LuggageMaterials,
} from './airport-luggage-palette';

/** Curved padded strap/handle following a 3D spline with solid end caps (closed, single-sided). */
export function lugStrapCurve(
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
      if (a && b) lugStrut(g, a, b, radius, mat, false);
    }
    return g;
  }
  const curve = new T.CatmullRomCurve3(points.map(pt => new T.Vector3(...pt)));
  const geo = new T.TubeGeometry(curve, Math.max(10, points.length * 3), radius, 7, false);
  mesh(g, geo, mat, [0, 0, 0]);
  const capGeo = new T.SphereGeometry(radius * 1.02, 7, 5);
  const first = points[0];
  const last = points[points.length - 1];
  if (first) mesh(g, capGeo.clone(), mat, first);
  if (last) mesh(g, capGeo, mat, last);
  return g;
}

/** Watertight flat-webbing ribbon strap swept along a 3D Catmull-Rom curve with capped ends. */
export function lugRibbonCurve(
  parent: T.Object3D,
  points: readonly Point[],
  width: number,
  thickness: number,
  widthAxisHint: Point,
  mat: T.Material,
  hd: boolean,
): T.Mesh {
  const curve = new T.CatmullRomCurve3(points.map(pt => new T.Vector3(...pt)));
  const segs = hd ? Math.max(14, points.length * 4) : Math.max(6, points.length * 2);
  const hint = new T.Vector3(...widthAxisHint).normalize();
  const hw = width * 0.5;
  const ht = thickness * 0.5;
  const positions: number[] = [];
  const indices: number[] = [];
  const tmpUp = new T.Vector3();
  const side = new T.Vector3();
  const normal = new T.Vector3();

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const center = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();
    side.copy(hint).addScaledVector(tangent, -hint.dot(tangent));
    if (side.lengthSq() < 1e-4) {
      tmpUp.set(0, 1, 0);
      if (Math.abs(tangent.dot(tmpUp)) > 0.9) tmpUp.set(1, 0, 0);
      side.crossVectors(tangent, tmpUp);
    }
    side.normalize();
    normal.crossVectors(tangent, side).normalize();
    const corners: [number, number][] = [[-hw, -ht], [hw, -ht], [hw, ht], [-hw, ht]];
    for (const [cw, ct] of corners) {
      positions.push(
        center.x + side.x * cw + normal.x * ct,
        center.y + side.y * cw + normal.y * ct,
        center.z + side.z * cw + normal.z * ct,
      );
    }
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 4;
    const b = (i + 1) * 4;
    for (let k = 0; k < 4; k++) {
      const kNext = (k + 1) % 4;
      indices.push(a + k, a + kNext, b + kNext, a + k, b + kNext, b + k);
    }
  }
  indices.push(0, 2, 1, 0, 3, 2);
  const last = segs * 4;
  indices.push(last, last + 1, last + 2, last, last + 2, last + 3);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return mesh(parent, geo, mat, [0, 0, 0]);
}

/** Grounded 360-degree dual-wheel spinner caster touching y = 0 and embedding cleanly into case base. */
export function addSpinnerCaster(
  parent: T.Object3D,
  x: number,
  z: number,
  wheelRadius: number,
  baseBottomY: number,
  mats: LuggageMaterials,
  hd: boolean,
): void {
  const wheelW = wheelRadius * 0.56;
  const spreadX = wheelRadius * 0.62;
  for (const sx of [-1, 1]) {
    lugCyl(parent, [x + sx * spreadX, wheelRadius, z], wheelRadius, wheelRadius, wheelW, mats.rubber, 'x', hd, 8);
    if (hd) {
      lugCyl(parent, [x + sx * (spreadX + wheelW * 0.34), wheelRadius, z], wheelRadius * 0.46, wheelRadius * 0.46, wheelW * 0.36, mats.alloy, 'x', hd, 8);
    }
  }
  lugCyl(parent, [x, wheelRadius, z], wheelRadius * 0.24, wheelRadius * 0.24, spreadX * 2.1, mats.alloy, 'x', hd, 6);
  const stemTop = Math.max(baseBottomY + 0.016, wheelRadius * 2.2);
  const forkH = stemTop - wheelRadius;
  lugBox(parent, [x, wheelRadius + forkH * 0.5, z], [wheelRadius * 0.66, forkH, wheelRadius * 1.1], mats.dark, hd, 0.2, 1);
  lugCyl(parent, [x, baseBottomY + 0.004, z], wheelRadius * 1.04, wheelRadius * 0.78, 0.022, mats.dark, 'y', hd, 8);
}

/**
 * Molded wrap-around corner rear wheel arch housing a recessed rollaboard skate wheel touching y = 0
 * with a solid full-width through-axle spanning both cheek walls (zero tire-to-wall gap!).
 */
/**
 * Continuous molded corner wheel housing enclosing a recessed rollaboard skate wheel touching y = 0.
 * Smooth rounded cheek arches wrap down past the axle centerline with clean bearing caps (zero protruding fins or axle stubs).
 */
export function addRecessedWheel(
  parent: T.Object3D,
  x: number,
  z: number,
  wheelRadius: number,
  baseBottomY: number,
  mats: LuggageMaterials,
  hd: boolean,
): void {
  const wheelW = wheelRadius * 0.72;
  const wallT = 0.013;
  const housingW = wheelW + wallT * 2 + 0.004;
  lugCyl(parent, [x, wheelRadius, z], wheelRadius, wheelRadius, wheelW, mats.rubber, 'x', hd, 9);
  // Fully enclosed through-axle terminating cleanly inside both cheek walls (zero inner or outer poke-through).
  lugCyl(parent, [x, wheelRadius, z], wheelRadius * 0.24, wheelRadius * 0.24, wheelW + wallT * 0.9, mats.alloy, 'x', hd, 6);
  const archTop = baseBottomY + 0.064;
  const archBot = wheelRadius * 0.62;
  const archH = archTop - archBot;
  // Sculpted rounded side cheeks (extruded along X) cradling the wheel smoothly with no rectangular overhanging fins.
  for (const sx of [-1, 1]) {
    const wallX = x + sx * (wheelW * 0.5 + wallT * 0.5 + 0.002);
    lugRoundedPanel(parent, [wallX, archBot + archH * 0.5, z], wallT, archH, wheelRadius * 2.02, 0.004, 0.004, mats.dark, hd, 0.002);
    lugCyl(parent, [wallX + sx * 0.003, wheelRadius, z], wheelRadius * 0.36, wheelRadius * 0.36, 0.006, mats.gunmetal, 'x', hd, 8);
  }
  // Unified upper corner arch bridge merging smoothly into the lower rear bumper skirt.
  lugRoundedPanel(parent, [x, archTop - 0.026, z - 0.003], housingW + 0.008, 0.056, wheelRadius * 2.1, 0.018, 0.012, mats.dark, hd, 0.005);
}

/** Tapered grounded rubberized stabilizing foot resting flush on y = 0 with a readable beveled ground contact pad. */
export function addStandingFoot(
  parent: T.Object3D,
  x: number,
  z: number,
  width: number,
  depth: number,
  baseBottomY: number,
  mats: LuggageMaterials,
  hd: boolean,
): void {
  const h = baseBottomY + 0.012;
  const rTop = Math.max(width, depth) * 0.5;
  const rBot = rTop * 0.78;
  const foot = lugCyl(parent, [x, h * 0.5 + 0.003, z], rTop, rBot, h - 0.006, mats.dark, 'y', hd, 8);
  foot.rotation.y = Math.PI / 4;
  // Distinct chamfered bottom rubber contact pad flush on y = 0 so bottom view reads as a solid grounded foot.
  lugCyl(parent, [x, 0.0035, z], rBot * 0.96, rBot * 0.84, 0.007, mats.gunmetal, 'y', hd, 8);
}

/** Smooth arched padded grab handle with soft rounded leather anchor tabs and outboard rivets. */
export function addGrabHandle(
  parent: T.Object3D,
  at: Point,
  span: number,
  axis: 'x' | 'y' | 'z',
  outward: [number, number, number],
  mats: LuggageMaterials,
  hd: boolean,
  detail: boolean,
): void {
  const [cx, cy, cz] = at;
  const [ox, oy, oz] = outward;
  const half = span * 0.5;
  const ptAlong = (frac: number, lift: number): Point => [
    cx + (axis === 'x' ? frac * half : 0) + ox * lift,
    cy + (axis === 'y' ? frac * half : 0) + oy * lift,
    cz + (axis === 'z' ? frac * half : 0) + oz * lift,
  ];
  lugStrapCurve(
    parent,
    [ptAlong(-0.88, -0.15), ptAlong(-0.56, 0.76), ptAlong(0, 1.0), ptAlong(0.56, 0.76), ptAlong(0.88, -0.15)],
    0.0115,
    mats.bodyShade,
    hd,
  );
  for (const s of [-1, 1]) {
    const tabPos = ptAlong(s * 0.96, 0.08);
    lugCyl(parent, tabPos, 0.013, 0.013, 0.012, mats.accent, oy !== 0 ? 'y' : ox !== 0 ? 'x' : 'z', hd, 8);
    if (detail) {
      const riv = ptAlong(s * 1.03, 0.26);
      lugCyl(parent, riv, 0.0032, 0.0032, 0.005, mats.gunmetal, oy !== 0 ? 'y' : ox !== 0 ? 'x' : 'z', hd, 6);
    }
  }
}

export interface TelescopingHandleOptions {
  readonly name?: string;
  readonly topY: number;
  readonly z: number;
  readonly spanX: number;
  readonly restLift: number;
  readonly travel: number;
  readonly embedDepth?: number;
  readonly detail: boolean;
  readonly hd: boolean;
}

/** Rear twin-tube telescoping handle with smooth contoured rounded-elbow grip bar centered on z = 0. */
export function addTelescopingHandle(
  parent: T.Object3D,
  mats: LuggageMaterials,
  opts: TelescopingHandleOptions,
): { group: T.Group; spec: RiggedPartSpec } {
  const name = opts.name ?? 'TelescopingHandle';
  const embed = opts.embedDepth ?? 0.24;
  for (const s of [-1, 1]) {
    lugCyl(parent, [s * opts.spanX * 0.5, opts.topY + 0.008, opts.z], 0.0125, 0.0135, 0.016, mats.dark, 'y', opts.hd, 8);
  }
  const hinge = createHingeOnFrame(
    parent,
    name,
    localFrame({ x: 0, y: opts.topY + opts.restLift, z: opts.z }),
    {
      label: 'Telescoping handle',
      type: 'slide',
      axis: 'y',
      range: [0, opts.travel],
      alignFrame: false,
      describe: 'Extends and retracts the twin-tube aluminum trolley handle',
    },
  );
  const g = hinge.group;
  const half = opts.spanX * 0.5;
  const tubeLen = opts.restLift + opts.travel + embed;
  const tubeCenterY = -tubeLen * 0.5 - 0.008;
  for (const s of [-1, 1]) {
    const tx = s * half;
    lugCyl(g, [tx, tubeCenterY, 0], 0.0078, 0.0078, tubeLen, mats.alloy, 'y', opts.hd, 8);
    lugCyl(g, [tx, -0.006, 0], 0.0108, 0.0096, 0.016, mats.dark, 'y', opts.hd, 8);
  }
  lugStrapCurve(
    g,
    [
      [-half, -0.008, 0],
      [-half, 0.01, 0],
      [-half + 0.016, 0.018, 0],
      [0, 0.02, 0],
      [half - 0.016, 0.018, 0],
      [half, 0.01, 0],
      [half, -0.008, 0],
    ],
    0.0115,
    mats.rubber,
    opts.hd,
  );
  if (opts.detail) {
    box(g, [0, 0.03, 0], [0.038, 0.005, 0.011], mats.dark);
  }
  return hinge;
}

/** Flush rounded perimeter luggage cinch strap hugging the rounded shell tightly with front buckle. */
export function addCinchStrap(
  parent: T.Object3D,
  centerY: number,
  bodyW: number,
  bodyD: number,
  bandH: number,
  mats: LuggageMaterials,
  hd: boolean,
  detail: boolean,
): void {
  const proud = 0.0025;
  const thick = 0.009;
  const outerW = bodyW + proud * 2 + thick;
  const outerD = bodyD + proud * 2 + thick;
  const cornerR = Math.min(0.044, bodyW * 0.14, bodyD * 0.16);
  const loop = addFlushRoundedRim(parent, [0, centerY, 0], outerW, outerD, thick, bandH, cornerR, cornerR, mats.accent, hd);
  loop.rotation.x = Math.PI / 2;
  const frontZ = outerD * 0.5 + 0.004;
  box(parent, [0, centerY, frontZ], [0.048, bandH * 1.24, 0.014], mats.dark);
  if (detail) {
    for (const sx of [-1, 1]) {
      box(parent, [sx * 0.02, centerY, frontZ + 0.004], [0.009, bandH * 0.6, 0.008], mats.gunmetal);
    }
  }
}

/** Detachable looped airport luggage identification tag wrapped cleanly around a handle strap or flush D-ring. */
export function addLuggageTag(
  parent: T.Object3D,
  name: string,
  anchor: Point,
  outDirX: -1 | 1,
  mats: LuggageMaterials,
  hd: boolean,
  detail: boolean,
  ringMount = false,
): T.Group {
  const tag = group(parent, name, anchor);
  const loopPts: readonly Point[] = ringMount
    ? [
        [0, 0.012, -0.005],
        [outDirX * 0.003, 0.014, 0],
        [0, 0.012, 0.005],
        [outDirX * 0.002, -0.004, 0.004],
        [outDirX * 0.003, -0.02, 0],
        [outDirX * 0.002, -0.004, -0.004],
        [0, 0.012, -0.005],
      ]
    : [
        [outDirX * 0.006, 0.012, -0.011],
        [outDirX * 0.014, 0.016, 0],
        [outDirX * 0.006, 0.012, 0.011],
        [outDirX * 0.002, -0.002, 0.006],
        [outDirX * 0.003, -0.02, 0],
        [outDirX * 0.002, -0.002, -0.006],
        [outDirX * 0.006, 0.012, -0.011],
      ];
  lugStrapCurve(tag, loopPts, 0.0028, mats.dark, hd);
  const bodyX = outDirX * 0.003;
  box(tag, [bodyX, -0.056, 0], [0.008, 0.072, 0.042], mats.dark);
  if (detail) {
    box(tag, [bodyX + outDirX * 0.004, -0.056, 0], [0.0035, 0.048, 0.026], mats.card);
    lugCyl(tag, [bodyX, -0.024, 0], 0.0045, 0.0045, 0.01, mats.brass, 'x', hd, 6);
  }
  return tag;
}

/** Paired gunmetal teardrop zipper pulls seated flush inside a recessed dark zipper channel. */
export function addZipperTrack(
  parent: T.Object3D,
  at: Point,
  length: number,
  axis: 'x' | 'y' | 'z',
  outwardAxis: 'x' | 'y' | 'z',
  outwardSign: -1 | 1,
  mats: LuggageMaterials,
  hd: boolean,
  detail: boolean,
  pairedPulls = true,
): void {
  const size: [number, number, number] = [0.006, 0.006, 0.006];
  size[axis === 'x' ? 0 : axis === 'y' ? 1 : 2] = length;
  box(parent, at, size, mats.rubber);
  if (detail) {
    const outIdx = outwardAxis === 'x' ? 0 : outwardAxis === 'y' ? 1 : 2;
    const axIdx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
    const offsets = pairedPulls ? [-0.011, 0.011] : [0];
    for (const off of offsets) {
      const pull: Point = [...at];
      pull[outIdx] += outwardSign * 0.0045;
      pull[axIdx] += off;
      lugCyl(parent, [pull[0], pull[1] - 0.007, pull[2]], 0.0032, 0.0042, 0.015, mats.gunmetal, 'y', hd, 6);
      box(parent, pull, [0.006, 0.006, 0.006], mats.gunmetal);
    }
  }
}

export function slideTrack(
  node: string,
  rest: Point,
  axis: 0 | 1 | 2,
  times: readonly number[],
  offsets: readonly number[],
): T.VectorKeyframeTrack {
  const values = offsets.flatMap(delta => {
    const pt: Point = [rest[0], rest[1], rest[2]];
    pt[axis] += delta;
    return pt;
  });
  return new T.VectorKeyframeTrack(`${node}.position`, [...times], values);
}

export function lugRig(
  name: string,
  label: string,
  type: 'rotate' | 'slide',
  axis: Axis,
  range: [number, number],
  describe: string,
): RiggedPartSpec {
  return { name, label, type, axis, range, describe };
}

export function lugDet(name: string, label: string, describe: string): DetachablePartSpec {
  return { name, label, describe };
}
