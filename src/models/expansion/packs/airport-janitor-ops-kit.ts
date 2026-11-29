import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Axis, DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import { fastener } from '../../hd-detail';
import { box, group, mesh, rotationTrack, shell, spinTrack } from '../../parts';
import type { Finish, Point } from '../../parts';

export { box, fastener, group, mesh, rotationTrack, shell, spinTrack };
export type { Finish, Point };

export const HPI = Math.PI / 2;

export function matteMat(color: string, roughness = 0.8, metalness = 0.05): T.MeshStandardMaterial {
  return new T.MeshStandardMaterial({ name: 'Airport matte', color, roughness, metalness });
}

export function glassMat(color = '#b2dce4', opacity = 0.28): T.MeshStandardMaterial {
  return new T.MeshStandardMaterial({
    name: 'Terminal glazing', color, metalness: 0.1, roughness: 0.14, transparent: true, opacity, depthWrite: false,
  });
}

export function lampMat(color: string, emissive = color, intensity = 0.52): T.MeshStandardMaterial {
  return new T.MeshStandardMaterial({
    name: 'Indicator lamp', color, emissive, emissiveIntensity: intensity, metalness: 0.1, roughness: 0.28,
  });
}

export function kbox(parent: T.Object3D, at: Point, size: Point, mat: T.Material, hd: boolean): T.Mesh {
  const thin = Math.min(size[0], size[1], size[2]);
  const geo = hd && thin >= 0.036
    ? new RoundedBoxGeometry(size[0], size[1], size[2], 1, Math.min(0.014, thin * 0.16))
    : new T.BoxGeometry(size[0], size[1], size[2]);
  return mesh(parent, geo, mat, at);
}

export function pane(parent: T.Object3D, at: Point, size: Point, mat?: T.Material): T.Mesh {
  const part = mesh(parent, new T.BoxGeometry(size[0], size[1], size[2]), mat ?? glassMat(), at);
  part.castShadow = false;
  return part;
}

export function cyl(
  parent: T.Object3D,
  at: Point,
  rt: number,
  rb: number,
  h: number,
  mat: T.Material,
  hd: boolean,
  axis: Axis = 'y',
  stdSides = 8,
): T.Mesh {
  const segs = hd ? Math.max(16, stdSides * 2) : stdSides;
  const part = mesh(parent, new T.CylinderGeometry(rt, rb, h, segs), mat, at);
  if (axis === 'x') part.rotation.z = HPI;
  else if (axis === 'z') part.rotation.x = HPI;
  return part;
}

export function orb(parent: T.Object3D, at: Point, r: number, mat: T.Material, hd: boolean, scale?: Point): T.Mesh {
  const part = mesh(parent, new T.SphereGeometry(r, hd ? 16 : 8, hd ? 12 : 6), mat, at);
  if (scale) part.scale.set(...scale);
  return part;
}

export function dome(parent: T.Object3D, at: Point, rx: number, ry: number, rz: number, mat: T.Material, hd: boolean): T.Mesh {
  return orb(parent, at, 1, mat, hd, [rx, ry, rz]);
}

export function torus(parent: T.Object3D, at: Point, r: number, t: number, mat: T.Material, hd: boolean): T.Mesh {
  return mesh(parent, new T.TorusGeometry(r, t, hd ? 10 : 6, hd ? 22 : 10), mat, at);
}

export function collar(
  parent: T.Object3D,
  at: Point,
  r: number,
  t: number,
  h: number,
  mat: T.Material,
  hd: boolean,
  axis: Axis = 'y',
): T.Mesh {
  const inner = Math.max(0.004, r - t);
  const c = Math.min(t * 0.28, h * 0.22);
  const profile = [
    new T.Vector2(inner, -h / 2),
    new T.Vector2(inner, h / 2),
    new T.Vector2(r - c, h / 2),
    new T.Vector2(r, h / 2 - c),
    new T.Vector2(r, -h / 2 + c),
    new T.Vector2(r - c, -h / 2),
    new T.Vector2(inner, -h / 2),
  ].reverse();
  const geo = new T.LatheGeometry(profile, hd ? 32 : 12);
  geo.normalizeNormals();
  const part = mesh(parent, geo, mat, at);
  if (axis === 'x') part.rotation.z = HPI;
  else if (axis === 'z') part.rotation.x = HPI;
  return part;
}

export function kstrut(parent: T.Object3D, a: Point, b: Point, r: number, mat: T.Material, hd: boolean, stdSides = 6): T.Mesh {
  const start = new T.Vector3(...a);
  const end = new T.Vector3(...b);
  const dir = end.clone().sub(start);
  const len = Math.max(0.002, dir.length());
  const part = cyl(parent, [0, 0, 0], r, r, len, mat, hd, 'y', stdSides);
  part.position.copy(start.add(end).multiplyScalar(0.5));
  part.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  return part;
}

export function khose(parent: T.Object3D, path: readonly Point[], r: number, mat: T.Material, hd: boolean): T.Mesh {
  const curve = new T.CatmullRomCurve3(path.map(pt => new T.Vector3(...pt)));
  const tubePart = mesh(parent, new T.TubeGeometry(curve, hd ? 16 : 7, r, hd ? 10 : 5), mat, [0, 0, 0]);
  const first = path[0];
  const last = path[path.length - 1];
  if (first) orb(parent, first, r * 1.05, mat, hd);
  if (last) orb(parent, last, r * 1.05, mat, hd);
  return tubePart;
}

export function wedgePrism(
  parent: T.Object3D,
  at: Point,
  w: number,
  h: number,
  d: number,
  mat: T.Material,
  hd: boolean,
): T.Mesh {
  const shape = new T.Shape();
  shape.moveTo(-d * 0.5, 0);
  shape.lineTo(d * 0.5, 0);
  shape.lineTo(0, h);
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, {
    depth: w,
    bevelEnabled: hd,
    bevelSize: 0.006,
    bevelThickness: 0.006,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -w * 0.5);
  geo.rotateY(HPI);
  return mesh(parent, geo, mat, at);
}

/** Rolling swivel caster grounded at y = 0 with fork yoke, hub, and top mounting plate. */
export function caster(parent: T.Object3D, x: number, z: number, r: number, plateY: number, p: Finish): void {
  const g = group(parent, '', [x, 0, z]);
  const w = Math.max(0.032, r * 0.56);
  cyl(g, [0, r, 0], r, r, w, p.tire, p.hd, 'x', 10);
  cyl(g, [0, r, 0], r * 0.45, r * 0.45, w + 0.012, p.alloy, p.hd, 'x', 8);
  const forkTop = Math.max(plateY - 0.025, r * 1.65);
  for (const s of [-1, 1]) {
    box(g, [s * (w * 0.5 + 0.012), (r + forkTop) * 0.5, 0], [0.016, forkTop - r + 0.02, r * 0.72], p.edge);
  }
  cyl(g, [0, forkTop + 0.012, 0], r * 0.62, r * 0.62, Math.max(0.03, plateY - forkTop + 0.01), p.dark, p.hd, 'y', 8);
  box(g, [0, plateY, 0], [r * 1.4, 0.024, r * 1.4], p.edge);
}

/** Rugged wheel grounded at y = 0 with rubber tread, alloy rim, and dark axle cap. */
export function wheel(parent: T.Object3D, at: Point, r: number, w: number, p: Finish, hubMat?: T.Material): void {
  const g = group(parent, '', at);
  cyl(g, [0, 0, 0], r, r, w, p.tire, p.hd, 'x', 12);
  cyl(g, [0, 0, 0], r * 0.6, r * 0.6, w + 0.014, hubMat ?? p.alloy, p.hd, 'x', 10);
  cyl(g, [0, 0, 0], r * 0.24, r * 0.24, w + 0.026, p.dark, p.hd, 'x', 8);
}

/** Safety cone sitting cleanly on yBase with weighted square base and reflective collar. */
export function safetyCone(
  parent: T.Object3D,
  x: number,
  yBase: number,
  z: number,
  h: number,
  rBase: number,
  p: Finish,
  coneMat?: T.Material,
): void {
  const cm = coneMat ?? matteMat('#e65b22', 0.68);
  kbox(parent, [x, yBase + 0.024, z], [rBase * 2.25, 0.048, rBase * 2.25], p.dark, p.hd);
  cyl(parent, [x, yBase + 0.044 + h * 0.5, z], rBase * 0.22, rBase, h, cm, p.hd, 'y', 10);
  cyl(parent, [x, yBase + 0.044 + h * 0.62, z], rBase * 0.5, rBase * 0.67, h * 0.22, p.stencil, p.hd, 'y', 10);
}

/** Spray bottle prop with rounded shoulder, collar, and trigger nozzle. */
export function sprayBottle(parent: T.Object3D, x: number, yBase: number, z: number, mat: T.Material, p: Finish): void {
  cyl(parent, [x, yBase + 0.095, z], 0.044, 0.048, 0.19, mat, p.hd, 'y', 8);
  cyl(parent, [x, yBase + 0.205, z], 0.022, 0.044, 0.045, mat, p.hd, 'y', 8);
  cyl(parent, [x, yBase + 0.238, z], 0.024, 0.024, 0.03, p.stencil, p.hd, 'y', 8);
  box(parent, [x, yBase + 0.262, z + 0.025], [0.026, 0.03, 0.088], p.stencil);
  box(parent, [x, yBase + 0.242, z + 0.048], [0.016, 0.038, 0.016], p.accent);
}

/** U-shaped tubular push handle spanning width `w` along X at `[x, y, z]` extending toward `zDir`. */
export function pushHandle(
  parent: T.Object3D,
  at: Point,
  w: number,
  depth: number,
  r: number,
  mat: T.Material,
  gripMat: T.Material,
  hd: boolean,
): void {
  const [x, y, z] = at;
  for (const s of [-1, 1]) {
    kstrut(parent, [x + s * w * 0.5, y, z], [x + s * w * 0.5, y, z + depth], r, mat, hd);
    orb(parent, [x + s * w * 0.5, y, z + depth], r * 1.12, mat, hd);
  }
  cyl(parent, [x, y, z + depth], r, r, w, mat, hd, 'x', 8);
  cyl(parent, [x, y, z + depth], r * 1.32, r * 1.32, w * 0.72, gripMat, hd, 'x', 8);
}

/** Amber rooftop or pedestal beacon dome with dark skirt base. */
export function amberBeacon(parent: T.Object3D, at: Point, r: number, p: Finish, color = '#f2a61c'): void {
  const glow = lampMat(color, color, 0.65);
  cyl(parent, [at[0], at[1] + 0.025, at[2]], r * 1.06, r * 1.15, 0.05, p.dark, p.hd, 'y', 10);
  cyl(parent, [at[0], at[1] + 0.085, at[2]], r * 0.88, r * 0.94, 0.09, glow, p.hd, 'y', 10);
  dome(parent, [at[0], at[1] + 0.13, at[2]], r * 0.88, r * 0.56, r * 0.88, glow, p.hd);
}

export function slideTrack(
  node: string,
  rest: Point,
  axis: 0 | 1 | 2,
  times: number[],
  offsets: number[],
): T.VectorKeyframeTrack {
  return new T.VectorKeyframeTrack(`${node}.position`, times, offsets.flatMap(d => {
    const pt: Point = [rest[0], rest[1], rest[2]];
    pt[axis] += d;
    return pt;
  }));
}

export function rig(
  name: string,
  label: string,
  axis: Axis,
  range: [number, number],
  describe: string,
  type: 'rotate' | 'slide' = 'rotate',
): RiggedPartSpec {
  return { name, label, type, axis, range, describe };
}

export function det(name: string, label: string, describe: string): DetachablePartSpec {
  return { name, label, describe };
}
