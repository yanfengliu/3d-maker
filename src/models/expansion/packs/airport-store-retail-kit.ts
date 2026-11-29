import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Axis, DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import { box, group, mesh, tube } from '../../parts';
import type { Finish, Point } from '../../parts';
import type { ExpansionMetaItem } from '../types';

export const HPI = Math.PI / 2;

export function matte(color: string, roughness = 0.84, name = 'Retail matte'): T.MeshStandardMaterial {
  return new T.MeshStandardMaterial({ name, color, roughness, metalness: 0, side: T.FrontSide });
}

export function metal(
  color: string,
  roughness = 0.42,
  metalness = 0.45,
  name = 'Retail hardware',
): T.MeshStandardMaterial {
  return new T.MeshStandardMaterial({ name, color, roughness, metalness, side: T.FrontSide });
}

export function glow(
  color: string,
  emissive: string,
  intensity = 0.55,
  name = 'Retail glow',
): T.MeshStandardMaterial {
  return new T.MeshStandardMaterial({
    name,
    color,
    emissive,
    emissiveIntensity: intensity,
    roughness: 0.36,
    metalness: 0.04,
    side: T.FrontSide,
  });
}

export function retailGlass(
  parent: T.Object3D,
  at: Point,
  size: Point,
  tint = '#cde8f0',
  opacity = 0.24,
): T.Mesh {
  const mat = new T.MeshStandardMaterial({
    name: 'Retail glass',
    color: tint,
    metalness: 0.1,
    roughness: 0.08,
    transparent: true,
    opacity,
    depthWrite: false,
    side: T.FrontSide,
  });
  const part = box(parent, at, size, mat);
  part.castShadow = false;
  return part;
}

export function rbox(
  parent: T.Object3D,
  at: Point,
  size: Point,
  mat: T.Material,
  hd: boolean,
): T.Mesh {
  const thin = Math.min(size[0], size[1], size[2]);
  if (hd && thin >= 0.045) {
    return mesh(
      parent,
      new RoundedBoxGeometry(size[0], size[1], size[2], 1, Math.min(0.014, thin * 0.15)),
      mat,
      at,
    );
  }
  return box(parent, at, size, mat);
}

export function orb(
  parent: T.Object3D,
  at: Point,
  r: number,
  mat: T.Material,
  hd: boolean,
  scale?: Point,
  hdSegs = 11,
): T.Mesh {
  const part = mesh(
    parent,
    new T.SphereGeometry(r, hd ? hdSegs : 6, hd ? Math.max(7, Math.round(hdSegs * 0.72)) : 4),
    mat,
    at,
  );
  if (scale) part.scale.set(...scale);
  return part;
}

export function cyl(
  parent: T.Object3D,
  at: Point,
  rt: number,
  rb: number,
  h: number,
  mat: T.Material,
  axis: Axis = 'y',
  sides = 10,
  hd = false,
): T.Mesh {
  const segs = hd ? Math.min(28, Math.max(16, sides * 2)) : sides;
  const part = mesh(parent, new T.CylinderGeometry(rt, rb, h, segs), mat, at);
  if (axis === 'x') part.rotation.z = HPI;
  else if (axis === 'z') part.rotation.x = HPI;
  return part;
}

export function torus(
  parent: T.Object3D,
  at: Point,
  r: number,
  t: number,
  mat: T.Material,
  hd: boolean,
): T.Mesh {
  return mesh(parent, new T.TorusGeometry(r, t, hd ? 12 : 6, hd ? 24 : 12), mat, at);
}

export function slideTrack(
  node: string,
  rest: Point,
  axis: 0 | 1 | 2,
  times: number[],
  offsets: number[],
): T.VectorKeyframeTrack {
  return new T.VectorKeyframeTrack(
    `${node}.position`,
    times,
    offsets.flatMap(d => {
      const pt: Point = [rest[0], rest[1], rest[2]];
      pt[axis] += d;
      return pt;
    }),
  );
}

export function plinthBase(
  parent: T.Object3D,
  w: number,
  d: number,
  h: number,
  p: Finish,
  kickInset = 0.05,
): void {
  const kickH = Math.min(0.11, h * 0.45);
  const bodyH = h - kickH;
  rbox(parent, [0, kickH * 0.5, 0], [w - kickInset, kickH, d - kickInset], p.dark, p.hd);
  rbox(parent, [0, kickH + bodyH * 0.5, 0], [w, bodyH, d], p.primary, p.hd);
}

export function headerBox(
  parent: T.Object3D,
  at: Point,
  w: number,
  h: number,
  d: number,
  p: Finish,
  lightMat: T.Material,
  detail: boolean,
): void {
  const [x, y, z] = at;
  rbox(parent, [x, y, z], [w, h, d], p.primary, p.hd);
  rbox(parent, [x, y + h * 0.5 + 0.018, z], [w + 0.04, 0.036, d + 0.04], p.accent, p.hd);
  for (const sz of [-1, 1]) {
    box(parent, [x, y, z + sz * (d * 0.5 + 0.008)], [w - 0.14, h * 0.56, 0.018], lightMat);
    if (detail) {
      box(parent, [x, y, z + sz * (d * 0.5 + 0.022)], [w * 0.52, h * 0.16, 0.014], p.dark);
    }
  }
}

export function hingeKnuckles(
  parent: T.Object3D,
  ys: readonly number[],
  x: number,
  z: number,
  r: number,
  mat: T.Material,
  hd = false,
): void {
  for (const y of ys) {
    cyl(parent, [x, y, z], r, r, r * 3.2, mat, 'y', 8, hd);
  }
}

export function perfumeBottle(
  parent: T.Object3D,
  at: Point,
  r: number,
  h: number,
  bodyMat: T.Material,
  capMat: T.Material,
  hd: boolean,
  square = false,
): void {
  const [x, y, z] = at;
  if (square) {
    rbox(parent, [x, y + h * 0.38, z], [r * 1.75, h * 0.76, r * 1.45], bodyMat, hd);
  } else {
    cyl(parent, [x, y + h * 0.38, z], r * 0.92, r, h * 0.76, bodyMat, 'y', 8, hd);
  }
  cyl(parent, [x, y + h * 0.81, z], r * 0.34, r * 0.42, h * 0.12, capMat, 'y', 8, hd);
  cyl(parent, [x, y + h * 0.93, z], r * 0.48, r * 0.48, h * 0.14, capMat, 'y', 8, hd);
}

export function spiritBottle(
  parent: T.Object3D,
  at: Point,
  r: number,
  h: number,
  bodyMat: T.Material,
  labelMat: T.Material,
  capMat: T.Material,
  hd: boolean,
): void {
  const [x, y, z] = at;
  cyl(parent, [x, y + h * 0.32, z], r, r * 0.98, h * 0.64, bodyMat, 'y', 9, hd);
  cyl(parent, [x, y + h * 0.34, z], r + 0.008, r + 0.008, h * 0.28, labelMat, 'y', 9, hd);
  cyl(parent, [x, y + h * 0.71, z], r * 0.4, r, h * 0.16, bodyMat, 'y', 9, hd);
  cyl(parent, [x, y + h * 0.88, z], r * 0.38, r * 0.4, h * 0.2, capMat, 'y', 8, hd);
}

export function bookRow(
  parent: T.Object3D,
  y: number,
  z: number,
  x0: number,
  x1: number,
  h: number,
  d: number,
  tilt: number,
  mats: readonly T.Material[],
  count: number,
): void {
  const span = x1 - x0;
  const step = span / count;
  for (let i = 0; i < count; i++) {
    const bh = h * (0.86 + ((i * 7) % 4) * 0.05);
    const mat = mats[i % mats.length];
    if (!mat) continue;
    const cx = x0 + (i + 0.5) * step;
    const item = box(parent, [cx, y + bh * 0.5 - 0.005, z], [step * 0.82, bh, d], mat);
    item.rotation.x = tilt;
  }
}

export function neckPillow(
  parent: T.Object3D,
  at: Point,
  r: number,
  tubeR: number,
  mat: T.Material,
  hd: boolean,
  tiltX = 0,
  rotY = 0,
): T.Group {
  const g = group(parent, '', at);
  g.rotation.set(tiltX, rotY, 0);
  const segs = 5;
  for (let i = 0; i < segs; i++) {
    const a = -Math.PI * 0.72 + (i / (segs - 1)) * Math.PI * 1.44;
    orb(g, [Math.sin(a) * r, Math.cos(a) * r, 0], tubeR * 1.12, mat, hd, [1.08, 1.08, 0.84], 10);
  }
  return g;
}

export function prismBar(
  parent: T.Object3D,
  at: Point,
  len: number,
  rad: number,
  mat: T.Material,
): T.Mesh {
  const bar = mesh(parent, new T.CylinderGeometry(rad, rad, len, 3), mat, at);
  bar.rotation.z = HPI;
  bar.rotation.x = Math.PI / 6;
  return bar;
}

export function carryOnCase(
  parent: T.Object3D,
  at: Point,
  w: number,
  h: number,
  d: number,
  bodyMat: T.Material,
  trimMat: T.Material,
  p: Finish,
  hd: boolean,
): void {
  const [x, y, z] = at;
  const wheelH = 0.045;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cyl(parent, [x + sx * (w * 0.34), y + wheelH * 0.5, z + sz * (d * 0.3)], 0.022, 0.022, wheelH, p.tire, 'y', 8, hd);
    }
  }
  rbox(parent, [x, y + wheelH + h * 0.5 - 0.004, z], [w, h, d], bodyMat, hd);
  for (const ry of [-0.24, 0, 0.24]) {
    box(parent, [x, y + wheelH + h * (0.5 + ry), z + d * 0.5 + 0.006], [w * 0.82, 0.022, 0.014], trimMat);
    box(parent, [x, y + wheelH + h * (0.5 + ry), z - d * 0.5 - 0.006], [w * 0.82, 0.022, 0.014], trimMat);
  }
  const topY = y + wheelH + h;
  for (const sx of [-1, 1]) {
    tube(parent, [x + sx * (w * 0.22), topY + 0.11, z - d * 0.2], 0.012, 0.012, 0.24, p.alloy, 8);
  }
  rbox(parent, [x, topY + 0.23, z - d * 0.2], [w * 0.52, 0.036, 0.042], p.dark, hd);
}

export function flowerBucket(
  parent: T.Object3D,
  at: Point,
  r: number,
  h: number,
  bucketMat: T.Material,
  wrapMat: T.Material,
  bloomMat: T.Material,
  leafMat: T.Material,
  hd: boolean,
): void {
  const [x, y, z] = at;
  cyl(parent, [x, y + h * 0.5, z], r, r * 0.78, h, bucketMat, 'y', 8, hd);
  cyl(parent, [x, y + h + 0.05, z], r * 1.18, r * 0.72, 0.16, wrapMat, 'y', 8, hd);
  orb(parent, [x, y + h + 0.15, z], r * 0.85, leafMat, hd, [1.1, 0.62, 1.1], 9);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.3;
    orb(parent, [x + Math.cos(a) * r * 0.48, y + h + 0.2, z + Math.sin(a) * r * 0.48], r * 0.48, bloomMat, hd, undefined, 9);
  }
  orb(parent, [x, y + h + 0.24, z], r * 0.5, bloomMat, hd, undefined, 9);
}

export function plushBear(
  parent: T.Object3D,
  at: Point,
  s: number,
  furMat: T.Material,
  snoutMat: T.Material,
  hd: boolean,
): void {
  const [x, y, z] = at;
  orb(parent, [x, y + 0.1 * s, z], 0.11 * s, furMat, hd, [1, 1.12, 0.9]);
  orb(parent, [x, y + 0.24 * s, z], 0.088 * s, furMat, hd);
  orb(parent, [x, y + 0.22 * s, z + 0.075 * s], 0.04 * s, snoutMat, hd, [1.1, 0.82, 0.85]);
  for (const sx of [-1, 1]) {
    orb(parent, [x + sx * 0.068 * s, y + 0.31 * s, z], 0.032 * s, furMat, hd);
    orb(parent, [x + sx * 0.095 * s, y + 0.11 * s, z + 0.04 * s], 0.042 * s, furMat, hd);
  }
}

export function plushPlane(
  parent: T.Object3D,
  at: Point,
  s: number,
  bodyMat: T.Material,
  wingMat: T.Material,
  hd: boolean,
): void {
  const [x, y, z] = at;
  orb(parent, [x, y + 0.09 * s, z], 0.095 * s, bodyMat, hd, [0.9, 0.88, 1.65]);
  rbox(parent, [x, y + 0.085 * s, z + 0.01 * s], [0.34 * s, 0.038 * s, 0.11 * s], wingMat, hd);
  rbox(parent, [x, y + 0.17 * s, z - 0.11 * s], [0.036 * s, 0.12 * s, 0.08 * s], wingMat, hd);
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

export function makeRetailDef(
  meta: ExpansionMetaItem,
  physicsBody: 'static' | 'dynamic',
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly DetachablePartSpec[],
  build: ProceduralAssetDef['build'],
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
    physicsBody,
    riggedParts,
    detachableParts,
    build,
  };
}
