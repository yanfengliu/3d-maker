import * as T from 'three';
import type { Axis, DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import { fastener } from '../../hd-detail';
import { box, group, mesh, ring, rotationTrack, shell, spinTrack, strut, tube, type Finish, type Point } from '../../parts';
import type { ExpansionMetaItem } from '../types';

export { box, fastener, group, mesh, ring, rotationTrack, shell, spinTrack, strut, tube };
export type { Finish, Point };

export const HPI = Math.PI / 2;

export function rig(
  name: string, label: string, axis: Axis, range: [number, number], describe: string,
  type: 'rotate' | 'slide' = 'rotate',
): RiggedPartSpec {
  return { name, label, type, axis, range, describe };
}

export function det(name: string, label: string, describe: string): DetachablePartSpec {
  return { name, label, describe };
}

export function airportGearAsset(
  meta: ExpansionMetaItem,
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly DetachablePartSpec[],
  build: (root: T.Group, p: Finish, detail: boolean) => void,
): ProceduralAssetDef {
  return {
    id: meta.id,
    code: meta.code,
    category: meta.category,
    browseCategory: meta.browseCategory,
    name: meta.name,
    primary: meta.primary,
    accent: meta.accent,
    description: meta.description,
    physicsBody: 'dynamic',
    riggedParts,
    detachableParts,
    build,
  };
}

export function orb(parent: T.Object3D, at: Point, r: number, mat: T.Material, hd: boolean, scale?: Point) {
  const part = mesh(parent, new T.SphereGeometry(r, hd ? 16 : 8, hd ? 10 : 6), mat, at);
  if (scale) part.scale.set(...scale);
  return part;
}

export function cone(parent: T.Object3D, at: Point, r: number, h: number, mat: T.Material, hd: boolean, sides = 10) {
  return mesh(parent, new T.ConeGeometry(r, h, hd ? sides * 3 : sides), mat, at);
}

export function torus(parent: T.Object3D, at: Point, r: number, t: number, mat: T.Material, hd: boolean, arc = Math.PI * 2) {
  return mesh(parent, new T.TorusGeometry(r, t, hd ? 10 : 6, hd ? 24 : 12, arc), mat, at);
}

export function solidLathe(
  parent: T.Object3D, at: Point, profile: readonly [number, number][], mat: T.Material, hd: boolean, sides = 12,
) {
  const first = profile[0];
  const last = profile[profile.length - 1];
  if (!first || !last) throw new Error('solidLathe requires a non-empty profile');
  const pts: T.Vector2[] = [
    new T.Vector2(0, first[1]),
    ...profile.map(([r, y]) => new T.Vector2(r, y)),
    new T.Vector2(0, last[1]),
  ];
  const geom = new T.LatheGeometry(pts, hd ? sides * 3 : sides);
  geom.normalizeNormals();
  return mesh(parent, geom, mat, at);
}

export function hollowBell(
  parent: T.Object3D, at: Point, profile: readonly [number, number][], wall: number,
  mat: T.Material, hd: boolean, sides = 14,
) {
  const first = profile[0];
  const last = profile[profile.length - 1];
  if (!first || !last) throw new Error('hollowBell requires a non-empty profile');
  const innerFloorY = Math.min(last[1] - 0.01, first[1] + wall);
  const pts: T.Vector2[] = [
    new T.Vector2(0, first[1]),
    ...profile.map(([r, y]) => new T.Vector2(r, y)),
  ];
  for (let i = profile.length - 1; i >= 0; i--) {
    const pt = profile[i];
    if (!pt) continue;
    const ir = Math.max(0.008, pt[0] - wall);
    const iy = i === 0 ? innerFloorY : Math.max(innerFloorY, pt[1]);
    pts.push(new T.Vector2(ir, iy));
  }
  pts.push(new T.Vector2(0, innerFloorY));
  const geom = new T.LatheGeometry(pts, hd ? sides * 3 : sides);
  geom.normalizeNormals();
  return mesh(parent, geom, mat, at);
}

export function hose(parent: T.Object3D, path: readonly Point[], r: number, mat: T.Material, hd: boolean) {
  const curve = new T.CatmullRomCurve3(path.map(pt => new T.Vector3(...pt)));
  return mesh(parent, new T.TubeGeometry(curve, hd ? 16 : 8, r, hd ? 8 : 5), mat, [0, 0, 0]);
}

export function coil(
  parent: T.Object3D, from: Point, to: Point, turns: number, radius: number, wireR: number,
  mat: T.Material, hd: boolean,
) {
  const start = new T.Vector3(...from);
  const end = new T.Vector3(...to);
  const delta = end.clone().sub(start);
  const len = delta.length();
  const dir = delta.clone().normalize();
  const ref = Math.abs(dir.y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0);
  const u = new T.Vector3().crossVectors(dir, ref).normalize();
  const v = new T.Vector3().crossVectors(dir, u).normalize();
  const steps = Math.max(14, Math.round(turns * (hd ? 8 : 4)));
  const pts: T.Vector3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const env = Math.min(1, t * 7, (1 - t) * 7);
    const a = t * turns * Math.PI * 2;
    const pt = start.clone().addScaledVector(dir, t * len)
      .addScaledVector(u, Math.cos(a) * radius * env)
      .addScaledVector(v, Math.sin(a) * radius * env);
    pts.push(pt);
  }
  const curve = new T.CatmullRomCurve3(pts);
  return mesh(parent, new T.TubeGeometry(curve, hd ? steps * 2 : steps, wireR, hd ? 6 : 4), mat, [0, 0, 0]);
}

/** Lean watertight collar ring (36 radial segments in HD vs 80 for parts.ring). */
export function collar(
  parent: T.Object3D, at: Point, r: number, t: number, h: number, mat: T.Material, hd: boolean, axis: Axis = 'y',
) {
  const ir = Math.max(0.008, r - t);
  const profile = [
    new T.Vector2(ir, -h / 2), new T.Vector2(ir, h / 2), new T.Vector2(r, h / 2),
    new T.Vector2(r, -h / 2), new T.Vector2(ir, -h / 2),
  ].reverse();
  const geom = new T.LatheGeometry(profile, hd ? 32 : 12);
  geom.normalizeNormals();
  const part = mesh(parent, geom, mat, at);
  if (axis === 'x') part.rotation.z = HPI;
  else if (axis === 'z') part.rotation.x = HPI;
  return part;
}

export function cyl(parent: T.Object3D, at: Point, rt: number, rb: number, h: number, mat: T.Material, axis: Axis, sides = 12) {
  const part = tube(parent, at, rt, rb, h, mat, sides);
  if (axis === 'x') part.rotation.z = HPI;
  else if (axis === 'z') part.rotation.x = HPI;
  return part;
}

export function band(parent: T.Object3D, at: Point, r: number, t: number, h: number, mat: T.Material, axis: Axis) {
  const part = ring(parent, at, r, t, h, mat);
  if (axis === 'x') part.rotation.z = HPI;
  else if (axis === 'z') part.rotation.x = HPI;
  return part;
}

export function slideTrack(node: string, rest: Point, axis: 0 | 1 | 2, times: number[], offsets: number[]) {
  const values = offsets.flatMap(d => {
    const pt: Point = [rest[0], rest[1], rest[2]];
    pt[axis] += d;
    return pt;
  });
  return new T.VectorKeyframeTrack(node + '.position', times, values);
}

/** Grounded studio plinth base (minY = 0) with optional pedestal post and non-coplanar accent plaque. */
export function addPlinth(
  parent: T.Object3D, p: Finish, detail: boolean, w = 0.82, d = 0.72, h = 0.11, postH = 0,
) {
  shell(parent, [0, h * 0.5, 0], [w, h, d], p.dark, 0.22);
  if (postH > 0) {
    tube(parent, [0, h + postH * 0.5 - 0.02, 0], 0.068, 0.105, postH + 0.04, p.edge, 12);
    ring(parent, [0, h + 0.024, 0], 0.138, 0.026, 0.042, p.alloy);
  }
  if (detail) {
    box(parent, [0, h * 0.52, d * 0.5 + 0.01], [w * 0.32, h * 0.42, 0.028], p.accent);
    if (p.hd) for (const sx of [-w * 0.36, w * 0.36]) fastener(parent, [sx, h + 0.008, d * 0.32], p, 0.02);
  }
}

/** Grounded desktop charging dock base (minY = 0) with sloped rear bay and proud status LED strip. */
export function addDockBase(
  parent: T.Object3D, p: Finish, detail: boolean, w = 0.78, d = 0.7, h = 0.11,
) {
  shell(parent, [0, h * 0.5, 0], [w, h, d], p.dark, 0.22);
  shell(parent, [0, h + 0.075, -0.02], [w * 0.68, 0.18, d * 0.56], p.edge, 0.2);
  box(parent, [0, h + 0.04, d * 0.28 - 0.016], [w * 0.34, 0.036, 0.034], p.optic);
  if (detail) {
    for (const sx of [-w * 0.36, w * 0.36]) box(parent, [sx, h + 0.015, d * 0.24], [0.06, 0.03, 0.14], p.tire);
    if (p.hd) for (const sx of [-w * 0.34, w * 0.34]) fastener(parent, [sx, h + 0.008, -d * 0.3], p, 0.018);
  }
}

/** Grounded tabletop display stand with curved rear spine mast (minY = 0) for wearables & hanging scales. */
export function addBackStand(
  parent: T.Object3D, p: Finish, detail: boolean, w = 0.82, d = 0.72, topY = 1.24, backZ = -0.22,
) {
  addPlinth(parent, p, detail, w, d, 0.11, 0);
  tube(parent, [0, 0.14, backZ], 0.068, 0.088, 0.09, p.alloy, 12);
  strut(parent, [0, 0.14, backZ], [0, topY, backZ], 0.032, p.edge, 12);
  strut(parent, [0, topY, backZ], [0, topY, 0.02], 0.028, p.alloy, 12);
  orb(parent, [0, topY, backZ], 0.044, p.dark, p.hd);
}
