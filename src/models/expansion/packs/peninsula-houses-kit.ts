import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { DetachablePartSpec, RiggedPartSpec } from '../../../capabilities/schema';
import type { ProceduralAssetDef } from '../../collection-types';
import { box, group, mesh, rotationTrack } from '../../parts';
import type { Finish, Point } from '../../parts';
import type { ExpansionMetaItem } from '../types';

export function houseMat(
  name: string,
  color: string | T.Color,
  roughness = 0.89,
  metalness = 0,
): T.MeshStandardMaterial {
  return new T.MeshStandardMaterial({
    name,
    color: color instanceof T.Color ? color.clone() : new T.Color(color),
    roughness: Math.max(0.24, roughness),
    metalness,
    flatShading: metalness < 0.2,
    side: T.FrontSide,
  });
}

export function shadeCol(c: T.Color, factor: number): T.Color {
  return new T.Color(
    Math.min(1, c.r * factor),
    Math.min(1, c.g * factor),
    Math.min(1, c.b * factor),
  );
}

export function hbox(
  parent: T.Object3D,
  p: Finish,
  at: Point,
  size: Point,
  mat: T.Material,
  rot: Point = [0, 0, 0],
): T.Mesh {
  const thin = Math.min(size[0], size[1], size[2]);
  const m = p.hd && thin >= 0.032
    ? mesh(parent, new RoundedBoxGeometry(size[0], size[1], size[2], 1, Math.min(0.012, thin * 0.16)), mat, at)
    : box(parent, at, size, mat);
  m.rotation.set(...rot);
  return m;
}

export function hcyl(
  parent: T.Object3D,
  p: Finish,
  at: Point,
  rt: number,
  rb: number,
  h: number,
  mat: T.Material,
  seg = 10,
  rot: Point = [0, 0, 0],
): T.Mesh {
  const m = mesh(parent, new T.CylinderGeometry(rt, rb, h, p.hd ? seg * 3 : seg), mat, at);
  m.rotation.set(...rot);
  return m;
}

/** Framed multi-pane window mounted cleanly proud of a wall face (zero Z-fighting!). */
export function wallWindow(
  parent: T.Object3D,
  p: Finish,
  at: Point,
  w: number,
  h: number,
  face: '+z' | '-z' | '+x' | '-x',
  trim: T.Material,
  glass: T.Material,
  shutterMat?: T.Material,
  detail = true,
): void {
  const wg = group(parent, '', at);
  if (face === '-z') wg.rotation.y = Math.PI;
  else if (face === '+x') wg.rotation.y = Math.PI / 2;
  else if (face === '-x') wg.rotation.y = -Math.PI / 2;

  // Backing dark glass panel embeds 10 mm into wall & projects +22 mm proud (zero coplanar Z-fighting!).
  hbox(wg, p, [0, 0, 0.006], [w - 0.04, h - 0.04, 0.032], glass);
  // Crisp outer perimeter frame & protruding lower sill embedded into wall with distinct front planes.
  const f = 0.048;
  hbox(wg, p, [0, h / 2 - f / 2, 0.018], [w + 0.04, f, 0.044], trim);
  hbox(wg, p, [0, -h / 2 + f / 2, 0.024], [w + 0.07, f * 1.15, 0.058], trim);
  hbox(wg, p, [-w / 2 + f / 2, 0, 0.016], [f, h - f * 1.4, 0.040], trim);
  hbox(wg, p, [w / 2 - f / 2, 0, 0.016], [f, h - f * 1.4, 0.040], trim);
  // Centre muntin bars cleanly proud of glass (+0.022..+0.036).
  if (detail) {
    hbox(wg, p, [0, 0, 0.029], [0.024, h - f * 1.6, 0.016], trim);
    hbox(wg, p, [0, 0.02, 0.029], [w - f * 1.6, 0.024, 0.016], trim);
  }
  if (shutterMat) {
    const sw = Math.min(0.18, w * 0.24);
    for (const sx of [-1, 1]) {
      hbox(wg, p, [sx * (w / 2 + sw / 2 + 0.024), 0, 0.012], [sw, h - 0.02, 0.036], shutterMat);
    }
  }
}

/** Sectional paneled garage door with upper glass lite row and exterior frame. */
export function garageDoor(
  parent: T.Object3D,
  p: Finish,
  at: Point,
  w: number,
  h: number,
  doorMat: T.Material,
  trim: T.Material,
  glass: T.Material,
  detail: boolean,
): void {
  const gg = group(parent, '', at);
  hbox(gg, p, [0, 0, 0.008], [w, h, 0.036], doorMat);
  // Crisp jamb & header frame embedded cleanly into wall (zero coplanar back faces).
  hbox(gg, p, [0, h / 2 + 0.026, 0.020], [w + 0.14, 0.064, 0.048], trim);
  for (const sx of [-1, 1]) {
    hbox(gg, p, [sx * (w / 2 + 0.036), 0, 0.020], [0.072, h + 0.02, 0.048], trim);
  }
  // Upper row of 4 garage door windows & horizontal sectional ribs.
  const liteW = (w - 0.28) / 4;
  for (let i = 0; i < 4; i++) {
    const lx = -w / 2 + 0.14 + (i + 0.5) * liteW;
    hbox(gg, p, [lx, h * 0.30, 0.032], [liteW - 0.06, h * 0.15, 0.016], glass);
  }
  if (detail) {
    for (let r = 0; r < 3; r++) {
      const ry = -h * 0.30 + r * (h * 0.21);
      hbox(gg, p, [0, ry, 0.031], [w - 0.08, 0.018, 0.014], trim);
    }
  }
}

/** Rigged outward-opening paneled front door with threshold, frame & brass handle (zero wall clip). */
export function frontEntryDoor(
  parent: T.Object3D,
  p: Finish,
  at: Point,
  w: number,
  h: number,
  doorMat: T.Material,
  trim: T.Material,
  glass: T.Material,
  brass: T.Material,
  detail: boolean,
): T.Group {
  const frame = group(parent, '', at);
  // Dark recess backing behind the door leaf + exterior casing frame.
  const recess = houseMat('Entry recess', '#282422', 0.94);
  hbox(frame, p, [0, 0, 0.004], [w - 0.02, h - 0.02, 0.028], recess);
  hbox(frame, p, [0, h / 2 + 0.024, 0.018], [w + 0.12, 0.062, 0.048], trim);
  for (const sx of [-1, 1]) {
    hbox(frame, p, [sx * (w / 2 + 0.032), 0, 0.018], [0.064, h + 0.02, 0.048], trim);
  }
  // Hinged door leaf pivots strictly outward (+Z) around its left jamb (-w/2, 0, +0.038).
  const leaf = group(frame, 'FrontDoor', [-w / 2 + 0.01, 0, 0.038]);
  hbox(leaf, p, [w / 2 - 0.01, 0, 0.016], [w - 0.03, h - 0.03, 0.032], doorMat);
  hbox(leaf, p, [w / 2 - 0.01, h * 0.22, 0.036], [w * 0.56, h * 0.26, 0.014], glass);
  if (detail) {
    hbox(leaf, p, [w / 2 - 0.01, -h * 0.18, 0.035], [w * 0.60, h * 0.28, 0.012], trim);
    hbox(leaf, p, [w - 0.10, -0.02, 0.048], [0.034, 0.095, 0.032], brass);
  }
  return leaf;
}

/** Solid 4-sided hipped roof built from an explicit outward-wound closed BufferGeometry (watertight!). */
export function hippedRoof(
  parent: T.Object3D,
  p: Finish,
  yBase: number,
  w: number,
  d: number,
  ridgeLen: number,
  height: number,
  roofMat: T.Material,
  fasciaMat: T.Material,
  detail: boolean,
  offsetX = 0,
  offsetZ = 0,
): void {
  const rg = group(parent, '', [offsetX, 0, offsetZ]);
  const hw = w / 2;
  const hd = d / 2;
  const hr = Math.min(hw - 0.08, ridgeLen / 2);
  const topY = yBase + height;

  // Fascia overhang skirt directly under the eaves.
  hbox(rg, p, [0, yBase - 0.045, 0], [w, 0.09, d], fasciaMat);

  // Explicit watertight closed hipped-roof prism (4 sloped faces + bottom seal).
  const verts = [
    -hw, yBase, hd,   // 0 FL
    hw, yBase, hd,    // 1 FR
    hw, yBase, -hd,   // 2 BR
    -hw, yBase, -hd,  // 3 BL
    -hr, topY, 0,     // 4 Ridge L
    hr, topY, 0,      // 5 Ridge R
  ];
  const indices = [
    0, 1, 5, 0, 5, 4, // Front slope (+Z)
    1, 2, 5,          // Right hip (+X)
    2, 3, 4, 2, 4, 5, // Back slope (-Z)
    3, 0, 4,          // Left hip (-X)
    0, 3, 2, 0, 2, 1, // Closed underside (-Y)
  ];
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  geo.setIndex(indices);
  const finalGeo = p.hd ? geo.toNonIndexed() : geo;
  finalGeo.computeVertexNormals();
  mesh(rg, finalGeo, roofMat, [0, 0, 0]);

  // Crisp ridge cap along roof peak + subtle horizontal shingle course bands when detailed.
  hbox(rg, p, [0, topY + 0.025, 0], [hr * 2 + 0.08, 0.065, 0.095], fasciaMat);
  if (detail) {
    const courses = p.hd ? 4 : 2;
    for (let i = 1; i <= courses; i++) {
      const u = i / (courses + 1);
      const cy = yBase + u * height;
      const cw = w * (1 - u) + ridgeLen * u + 0.03;
      const cd = d * (1 - u) + 0.03;
      hbox(rg, p, [0, cy, 0], [cw, 0.028, cd], roofMat);
    }
  }
}

/** Solid gabled roof prism with closed underside, gable ends, bargeboards & ridge cap. */
export function gabledRoof(
  parent: T.Object3D,
  p: Finish,
  at: Point,
  w: number,
  d: number,
  height: number,
  roofMat: T.Material,
  wallMat: T.Material,
  trimMat: T.Material,
  alongX: boolean,
  detail: boolean,
): void {
  const rg = group(parent, '', at);
  if (!alongX) rg.rotation.y = Math.PI / 2;
  const hw = w / 2;
  const hd = d / 2;
  const wallHalfW = hw - 0.14;
  const wallHalfD = hd - 0.14;
  // Gable wall triangles closed cleanly from y=0 to y=height.
  const gv = [
    -wallHalfW, 0, wallHalfD,
    wallHalfW, 0, wallHalfD,
    wallHalfW, 0, -wallHalfD,
    -wallHalfW, 0, -wallHalfD,
    -wallHalfW, height - 0.02, 0,
    wallHalfW, height - 0.02, 0,
  ];
  const gi = [
    0, 1, 5, 0, 5, 4,
    2, 3, 4, 2, 4, 5,
    1, 2, 5,
    3, 0, 4,
    0, 3, 2, 0, 2, 1,
  ];
  const gGeo = new T.BufferGeometry();
  gGeo.setAttribute('position', new T.Float32BufferAttribute(gv, 3));
  gGeo.setIndex(gi);
  gGeo.computeVertexNormals();
  mesh(rg, gGeo, wallMat, [0, 0, 0]);

  // Two overhanging pitched roof slabs meeting at ridge + crisp ridge cap.
  const slopeLen = Math.hypot(hd, height) + 0.06;
  const angle = Math.atan2(height, hd);
  hbox(rg, p, [0, height / 2 + 0.03, hd / 2], [w, 0.095, slopeLen], roofMat, [angle, 0, 0]);
  hbox(rg, p, [0, height / 2 + 0.03, -hd / 2], [w, 0.095, slopeLen], roofMat, [-angle, 0, 0]);
  hbox(rg, p, [0, height + 0.055, 0], [w + 0.04, 0.075, 0.11], trimMat);
  if (detail) {
    // Exposed decorative rafter tails along front & rear eaves.
    const tails = p.hd ? 8 : 5;
    for (let i = 0; i < tails; i++) {
      const rx = -hw + 0.18 + (i * (w - 0.36)) / Math.max(1, tails - 1);
      hbox(rg, p, [rx, -0.02, hd - 0.08], [0.055, 0.065, 0.18], trimMat);
      hbox(rg, p, [rx, -0.02, -hd + 0.08], [0.055, 0.065, 0.18], trimMat);
    }
  }
}

export function doorSwingClip(peakDeg = 42, duration = 2.8): T.AnimationClip {
  const rad = T.MathUtils.degToRad(peakDeg);
  return new T.AnimationClip('Front door welcome', duration, [
    rotationTrack('FrontDoor', 'y', [0, duration * 0.5, duration], [0, -rad, 0]),
  ]);
}

export function makeHouseDef(
  meta: ExpansionMetaItem,
  detachable: readonly DetachablePartSpec[],
  build: ProceduralAssetDef['build'],
): ProceduralAssetDef {
  const riggedParts: readonly RiggedPartSpec[] = [
    { name: 'FrontDoor', label: 'Front door', type: 'rotate', axis: 'y', range: [-48, 0], describe: 'Swings the front entry door outward' },
  ];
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
    detachableParts: detachable,
    build,
  };
}
