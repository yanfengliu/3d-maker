import * as T from 'three';
import { mesh, type Point } from '../parts';

// Each ring follows a human cross-section in local metres: height, half-width, half-depth, forward offset.
export type Section = [number, number, number, number?];
export function form(parent: T.Object3D, material: T.Material, rings: Section[], sides: number,
  at: Point = [0, 0, 0], rim?: (angle: number, row: number) => number) {
  const xyz: number[] = [], indices: number[] = [];
  rings.forEach(([y, w, d, z = 0], row) => {
    for (let k = 0; k < sides; k++) {
      const angle = k * 2 * Math.PI / sides;
      xyz.push(w * Math.sin(angle), y + (rim?.(angle, row) ?? 0), z + d * Math.cos(angle));
      const a = row * sides + k, b = row * sides + (k + 1) % sides;
      if (row) indices.push(a - sides, b - sides, a, b - sides, b, a);
    }
  });
  const last = (rings.length - 1) * sides;
  // Duplicate the cap rings so a flat hem or sole cannot pull the side normals inward.
  const bottom = xyz.length / 3, top = bottom + sides;
  xyz.push(...xyz.slice(0, sides * 3), ...xyz.slice(last * 3, (last + sides) * 3));
  for (let k = 1; k < sides - 1; k++) indices.push(bottom, bottom + k + 1, bottom + k, top, top + k, top + k + 1);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return mesh(parent, geo, material, at);
}

// A cloth panel follows the torso's curve with a closed back and hem.
export function clothPanel(parent: T.Object3D, material: T.Material, rows: [number, number, number][]) {
  const points: number[] = [], indices: number[] = [];
  const columns = 6, layer = (columns + 1) * rows.length;
  for (const thickness of [0, -.008]) for (const [y, halfWidth, z] of rows) {
    for (let col = 0; col <= columns; col++) {
      const t = col / columns * 2 - 1;
      points.push(t * halfWidth, y, z + thickness - .035 * t * t);
    }
  }
  function quad(a: number, b: number, c: number, d: number) { indices.push(a, b, c, a, c, d); }
  for (let j = 0; j < rows.length - 1; j++) {
    for (let i = 0; i < columns; i++) {
      const a = j * (columns + 1) + i, b = a + 1, c = b + columns + 1, d = c - 1;
      quad(a, b, c, d); quad(a + layer, d + layer, c + layer, b + layer);
      if (i === 0) quad(a, d, d + layer, a + layer);
      if (i === columns - 1) quad(b + layer, c + layer, c, b);
      if (j === 0) quad(a + layer, b + layer, b, a);
      if (j === rows.length - 2) quad(d, c, c + layer, d + layer);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  return mesh(parent, geo, material, [0, 0, 0]);
}

export function oval(parent: T.Object3D, at: Point, radii: Point, material: T.Material, sides: number) {
  const part = mesh(parent, new T.SphereGeometry(1, sides, Math.max(4, Math.ceil(sides / 2))), material, at);
  part.scale.set(...radii);
  return part;
}

export function bone(parent: T.Object3D, name: string, at: Point) {
  const joint = new T.Bone();
  joint.name = name;
  joint.position.set(...at);
  parent.add(joint);
  return joint;
}
