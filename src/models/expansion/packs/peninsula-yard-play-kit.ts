import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Axis, DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import { box, mesh, rotationTrack, strut } from '../../parts';
import type { Finish, Point } from '../../parts';
import type { ExpansionMetaItem } from '../types';

export const HPI = Math.PI / 2;

export function tone(
  p: Finish,
  name: string,
  color: string,
  roughness = 0.84,
  metalness = 0.04,
): T.MeshStandardMaterial {
  const safeRough = Math.max(0.24, roughness);
  return p.hd
    ? new T.MeshPhysicalMaterial({
      name,
      color,
      roughness: Math.max(0.22, safeRough * 0.92),
      metalness,
      clearcoat: metalness > 0.25 ? 0.28 : 0.03,
      clearcoatRoughness: 0.38,
      side: T.FrontSide,
    })
    : new T.MeshStandardMaterial({
      name,
      color,
      roughness: safeRough,
      metalness,
      flatShading: metalness < 0.25,
      side: T.FrontSide,
    });
}

export function pbox(
  parent: T.Object3D,
  p: Finish,
  at: Point,
  size: Point,
  mat: T.Material,
  rot: Point = [0, 0, 0],
): T.Mesh {
  const thin = Math.min(size[0], size[1], size[2]);
  const m = p.hd && thin >= 0.035
    ? mesh(parent, new RoundedBoxGeometry(size[0], size[1], size[2], 1, Math.min(0.015, thin * 0.18)), mat, at)
    : box(parent, at, size, mat);
  m.rotation.set(...rot);
  return m;
}

export function pcyl(
  parent: T.Object3D,
  p: Finish,
  at: Point,
  rt: number,
  rb: number,
  h: number,
  mat: T.Material,
  seg = 12,
  rot: Point = [0, 0, 0],
): T.Mesh {
  const m = mesh(parent, new T.CylinderGeometry(rt, rb, h, p.hd ? seg * 3 : seg), mat, at);
  m.rotation.set(...rot);
  return m;
}

export function pcone(
  parent: T.Object3D,
  p: Finish,
  at: Point,
  r: number,
  h: number,
  mat: T.Material,
  seg = 12,
  rot: Point = [0, 0, 0],
): T.Mesh {
  const m = mesh(parent, new T.ConeGeometry(r, h, p.hd ? seg * 3 : seg), mat, at);
  m.rotation.set(...rot);
  return m;
}

export function porb(
  parent: T.Object3D,
  p: Finish,
  at: Point,
  scale: Point,
  mat: T.Material,
  seg = 12,
): T.Mesh {
  const geo = new T.SphereGeometry(1, p.hd ? seg * 2 : seg, p.hd ? seg + 6 : Math.max(8, seg - 2));
  const m = mesh(parent, geo, mat, at);
  m.scale.set(...scale);
  return m;
}

export function ptorus(
  parent: T.Object3D,
  p: Finish,
  at: Point,
  radius: number,
  tubeRadius: number,
  mat: T.Material,
  rot: Point = [HPI, 0, 0],
  radialSeg = 10,
  tubularSeg = 24,
): T.Mesh {
  const geo = new T.TorusGeometry(
    radius,
    tubeRadius,
    p.hd ? radialSeg * 2 : radialSeg,
    p.hd ? tubularSeg * 2 : tubularSeg,
  );
  const m = mesh(parent, geo, mat, at);
  m.rotation.set(...rot);
  return m;
}

export function pstrut(
  parent: T.Object3D,
  p: Finish,
  a: Point,
  b: Point,
  r: number,
  mat: T.Material,
  seg = 8,
): T.Mesh {
  return strut(parent, a, b, r, mat, p.hd ? seg * 3 : seg);
}

export const rig = (
  name: string,
  label: string,
  axis: Axis,
  range: [number, number],
  describe: string,
  type: 'rotate' | 'slide' = 'rotate',
): RiggedPartSpec => ({ name, label, type, axis, range, describe });

export const det = (name: string, label: string, describe: string): DetachablePartSpec =>
  ({ name, label, describe });

export function rockTrack(node: string, axis: Axis, peakDeg: number, duration = 2.6): T.QuaternionKeyframeTrack {
  const r = T.MathUtils.degToRad(peakDeg);
  return rotationTrack(node, axis, [0, duration * 0.25, duration * 0.5, duration * 0.75, duration], [0, r, 0, -r, 0]);
}

export function makeYardPlayDef(
  meta: ExpansionMetaItem,
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly DetachablePartSpec[],
  build: ProceduralAssetDef['build'],
): ProceduralAssetDef {
  return {
    id: meta.id,
    code: meta.code,
    name: meta.name,
    category: meta.category,
    browseCategory: meta.browseCategory,
    primary: meta.primary,
    accent: meta.accent,
    description: meta.description,
    physicsBody: 'static',
    riggedParts,
    detachableParts,
    build,
  };
}
