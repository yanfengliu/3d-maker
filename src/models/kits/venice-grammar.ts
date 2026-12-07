import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import type { Axis, DetachablePartSpec, RiggedPartSpec } from '../../capabilities/schema';
import { veniceLagoonMeta } from '../expansion/meta/venice-lagoon';
import { hardwareMaterial, matteMaterial } from '../kit-materials';
import { mergeStaticParts, type VertexColorShader } from '../merge-static';
import { mesh, type Finish, type Point } from '../parts';
import { gBox, gCyl, gSphere, gStrut, makeGardenClip } from './garden-grammar';

export { gBox, gCyl, gSphere, gStrut, makeGardenClip as vClip };

export interface VeniceColorway {
  readonly hullDark: string;
  readonly wood: string;
  readonly woodDark: string;
  readonly stone: string;
  readonly stoneDark: string;
  readonly cream: string;
  readonly rubber: string;
  readonly iron: string;
  readonly chrome: string;
  readonly brass: string;
  readonly copper: string;
  readonly glass: string;
  readonly rope: string;
  readonly canvas: string;
  readonly red: string;
}

export const VENICE_COLORWAYS: Record<string, VeniceColorway> = {
  'actv-lagoon': {
    hullDark: '#26343d',
    wood: '#88613d',
    woodDark: '#583d27',
    stone: '#cfc8ba',
    stoneDark: '#8f8a7e',
    cream: '#ebe4d4',
    rubber: '#26292d',
    iron: '#2e343a',
    chrome: '#b8bfc4',
    brass: '#b39149',
    copper: '#8f5b42',
    glass: '#314756',
    rope: '#bda77b',
    canvas: '#dcd4c2',
    red: '#b83c32',
  },
  'canaletto-ochre': {
    hullDark: '#2d2926',
    wood: '#7e482c',
    woodDark: '#4d2b1b',
    stone: '#d5cbb8',
    stoneDark: '#948b7c',
    cream: '#f0e7d5',
    rubber: '#252629',
    iron: '#32363b',
    chrome: '#bfc4c8',
    brass: '#c29947',
    copper: '#966045',
    glass: '#2c4150',
    rope: '#c2ab7e',
    canvas: '#e4dac5',
    red: '#c24334',
  },
  'istrian-dusk': {
    hullDark: '#232c35',
    wood: '#75563b',
    woodDark: '#4a3625',
    stone: '#dad4c8',
    stoneDark: '#8a867d',
    cream: '#e8e2d6',
    rubber: '#23262b',
    iron: '#2a3036',
    chrome: '#adb5bc',
    brass: '#a48545',
    copper: '#7a5948',
    glass: '#344958',
    rope: '#b39e77',
    canvas: '#d8d0be',
    red: '#ad3b32',
  },
};

export interface VeniceMaterials {
  readonly primary: T.MeshStandardMaterial;
  readonly accent: T.MeshStandardMaterial;
  readonly hullDark: T.MeshStandardMaterial;
  readonly wood: T.MeshStandardMaterial;
  readonly woodDark: T.MeshStandardMaterial;
  readonly stone: T.MeshStandardMaterial;
  readonly stoneDark: T.MeshStandardMaterial;
  readonly cream: T.MeshStandardMaterial;
  readonly rubber: T.MeshStandardMaterial;
  readonly iron: T.MeshStandardMaterial;
  readonly chrome: T.MeshStandardMaterial;
  readonly brass: T.MeshStandardMaterial;
  readonly copper: T.MeshStandardMaterial;
  readonly glass: T.MeshStandardMaterial;
  readonly rope: T.MeshStandardMaterial;
  readonly canvas: T.MeshStandardMaterial;
  readonly red: T.MeshStandardMaterial;
}

export function vRig(
  name: string,
  label: string,
  type: 'rotate' | 'slide',
  axis: Axis,
  range: [number, number],
  describe: string,
): RiggedPartSpec {
  return { name, label, type, axis, range, describe };
}

export function vDet(name: string, label: string, describe: string): DetachablePartSpec {
  return { name, label, describe };
}

export function resolveVenice(id: string, p: Finish, raw?: ModelParamValues, defaultCw = 'actv-lagoon') {
  const meta = veniceLagoonMeta.find(entry => entry.id === id);
  const resolved = resolveModelParams(meta?.params, raw);
  const cwKey = String(resolved.colorway ?? defaultCw);
  const cw = VENICE_COLORWAYS[cwKey] ?? VENICE_COLORWAYS['actv-lagoon'];
  if (!cw) throw new Error('Missing Venice colorway.');
  const tone = Number(resolved.tone ?? 0.32);

  const primary = matteMaterial('#' + p.primary.color.getHexString(), 0.84, 'Venice primary');
  const accent = matteMaterial('#' + p.accent.color.getHexString(), 0.82, 'Venice accent');
  primary.userData.tintZone = 'primary';
  accent.userData.tintZone = 'accent';

  const m: VeniceMaterials = {
    primary,
    accent,
    hullDark: matteMaterial(cw.hullDark, 0.86, 'Antifouling hull'),
    wood: matteMaterial(cw.wood, 0.84, 'Venetian timber'),
    woodDark: matteMaterial(cw.woodDark, 0.86, 'Dark timber'),
    stone: matteMaterial(cw.stone, 0.88, 'Istrian stone'),
    stoneDark: matteMaterial(cw.stoneDark, 0.9, 'Weathered stone'),
    cream: matteMaterial(cw.cream, 0.86, 'Venetian cream'),
    rubber: matteMaterial(cw.rubber, 0.9, 'Fender rubber'),
    iron: hardwareMaterial(cw.iron, 0.4, 0.42, 'Wrought iron'),
    chrome: hardwareMaterial(cw.chrome, 0.4, 0.42, 'Marine stainless'),
    brass: hardwareMaterial(cw.brass, 0.4, 0.42, 'Marine brass'),
    copper: hardwareMaterial(cw.copper, 0.4, 0.42, 'Weathered copper'),
    glass: hardwareMaterial(cw.glass, 0.24, 0.32, 'Marine glass'),
    rope: matteMaterial(cw.rope, 0.9, 'Hemp hawser'),
    canvas: matteMaterial(cw.canvas, 0.88, 'Sail canvas'),
    red: matteMaterial(cw.red, 0.84, 'Venetian crimson'),
  };
  return { resolved, tone, m, hd: p.hd };
}

/** Smooth circular closed torus with explicit HD/standard tubular and radial segmentation. */
export function vTorus(
  parent: T.Object3D,
  pos: Point,
  radius: number,
  tube: number,
  mat: T.Material,
  hd: boolean,
  tubularHd = 28,
  radialHd = 10,
): T.Mesh {
  const radial = hd ? radialHd : Math.max(5, Math.round(radialHd * 0.55));
  const tubular = hd ? tubularHd : Math.max(10, Math.round(tubularHd * 0.45));
  return mesh(parent, new T.TorusGeometry(radius, tube, radial, tubular), mat, pos);
}

/** Watertight tube geometry along a 3D curve with sealed end caps (0 open edges!). */
export function addCurvedRail(
  parent: T.Object3D,
  points: readonly Point[],
  radius: number,
  mat: T.Material,
  hd: boolean,
  closed = false,
  tubularHd?: number,
): T.Mesh {
  const curve = new T.CatmullRomCurve3(
    points.map(([x, y, z]) => new T.Vector3(x, y, z)),
    closed,
  );
  const segs = hd ? (tubularHd ?? Math.max(20, points.length * 6)) : Math.min(18, Math.max(8, points.length * 2));
  const radial = hd ? 10 : 6;
  const frames = curve.computeFrenetFrames(segs, closed);
  const rings = segs + 1;
  const verts: number[] = [];
  const indices: number[] = [];
  const p = new T.Vector3();
  const n = new T.Vector3();
  const b = new T.Vector3();

  for (let i = 0; i < rings; i++) {
    const u = closed ? (i % segs) / segs : i / segs;
    curve.getPointAt(u, p);
    const ni = closed ? i % segs : i;
    n.copy(frames.normals[ni] ?? new T.Vector3(1, 0, 0));
    b.copy(frames.binormals[ni] ?? new T.Vector3(0, 1, 0));
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const ca = Math.cos(a) * radius;
      const sa = Math.sin(a) * radius;
      verts.push(p.x + ca * n.x + sa * b.x, p.y + ca * n.y + sa * b.y, p.z + ca * n.z + sa * b.z);
    }
  }
  for (let i = 0; i < segs; i++) {
    const r0 = i * radial;
    const r1 = (i + 1) * radial;
    for (let j = 0; j < radial; j++) {
      const jn = (j + 1) % radial;
      // Outward CCW winding in right-handed Frenet frame (n x b = +t -> d_theta x +t = +r_outward)
      indices.push(r0 + j, r0 + jn, r1 + j, r1 + j, r0 + jn, r1 + jn);
    }
  }
  if (!closed) {
    // Seal start (-t normal) and end (+t normal) rings with outward centroid fans so openEdges === 0
    const capRing = (ringIdx: number, reverse: boolean) => {
      curve.getPointAt(ringIdx === 0 ? 0 : 1, p);
      const center = verts.length / 3;
      verts.push(p.x, p.y, p.z);
      const base = ringIdx * radial;
      for (let j = 0; j < radial; j++) {
        const a = base + j;
        const next = base + ((j + 1) % radial);
        if (reverse) indices.push(center, next, a);
        else indices.push(center, a, next);
      }
    };
    capRing(0, true);
    capRing(segs, false);
  }
  const indexed = new T.BufferGeometry();
  indexed.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  indexed.setIndex(indices);
  const geo = indexed.toNonIndexed();
  indexed.dispose();
  geo.computeVertexNormals();
  return mesh(parent, geo, mat, [0, 0, 0]);
}

export interface HullStation {
  readonly z: number;
  readonly keelY: number;
  readonly chineY: number;
  readonly deckY: number;
  readonly keelW: number;
  readonly chineW: number;
  readonly deckW: number;
  readonly zKeel?: number;
  readonly zChine?: number;
  readonly zDeck?: number;
}

export function sampleHullAt(stations: readonly HullStation[], z: number): HullStation {
  const first = stations[0];
  const last = stations.at(-1);
  if (!first || !last) throw new Error('Empty hull station table');
  if (z <= first.z) return first;
  if (z >= last.z) return last;
  for (let i = 0; i < stations.length - 1; i++) {
    const a = stations[i];
    const b = stations[i + 1];
    if (!a || !b) continue;
    if (z <= b.z) {
      const t = (z - a.z) / Math.max(1e-5, b.z - a.z);
      return {
        z,
        keelY: T.MathUtils.lerp(a.keelY, b.keelY, t),
        chineY: T.MathUtils.lerp(a.chineY, b.chineY, t),
        deckY: T.MathUtils.lerp(a.deckY, b.deckY, t),
        keelW: T.MathUtils.lerp(a.keelW, b.keelW, t),
        chineW: T.MathUtils.lerp(a.chineW, b.chineW, t),
        deckW: T.MathUtils.lerp(a.deckW, b.deckW, t),
        zKeel: T.MathUtils.lerp(a.zKeel ?? a.z, b.zKeel ?? b.z, t),
        zChine: T.MathUtils.lerp(a.zChine ?? a.z, b.zChine ?? b.z, t),
        zDeck: T.MathUtils.lerp(a.zDeck ?? a.z, b.zDeck ?? b.z, t),
      };
    }
  }
  return last;
}

/** Closed, watertight outward-facing lofted boat hull from stern (-Z) to bow (+Z) with continuous stem rake. */
export function addLoftedHull(
  parent: T.Object3D,
  stations: readonly HullStation[],
  mat: T.Material,
  hd: boolean,
): T.Mesh {
  const sampled: HullStation[] = [];
  if (hd && stations.length >= 2) {
    for (let i = 0; i < stations.length - 1; i++) {
      const a = stations[i];
      const b = stations[i + 1];
      if (!a || !b) continue;
      sampled.push(a);
      for (const k of [0.33, 0.67]) {
        sampled.push({
          z: T.MathUtils.lerp(a.z, b.z, k),
          keelY: T.MathUtils.lerp(a.keelY, b.keelY, k),
          chineY: T.MathUtils.lerp(a.chineY, b.chineY, k),
          deckY: T.MathUtils.lerp(a.deckY, b.deckY, k),
          keelW: T.MathUtils.lerp(a.keelW, b.keelW, k),
          chineW: T.MathUtils.lerp(a.chineW, b.chineW, k),
          deckW: T.MathUtils.lerp(a.deckW, b.deckW, k),
          zKeel: T.MathUtils.lerp(a.zKeel ?? a.z, b.zKeel ?? b.z, k),
          zChine: T.MathUtils.lerp(a.zChine ?? a.z, b.zChine ?? b.z, k),
          zDeck: T.MathUtils.lerp(a.zDeck ?? a.z, b.zDeck ?? b.z, k),
        });
      }
    }
    const last = stations.at(-1);
    if (last) sampled.push(last);
  } else {
    sampled.push(...stations);
  }

  const ringOf = (s: HullStation): Point[] => {
    const zk = s.zKeel ?? s.z;
    const zc = s.zChine ?? s.z;
    const zd = s.zDeck ?? s.z;
    return [
      [-s.deckW, s.deckY, zd],
      [s.deckW, s.deckY, zd],
      [s.chineW, s.chineY, zc],
      [s.keelW, s.keelY, zk],
      [-s.keelW, s.keelY, zk],
      [-s.chineW, s.chineY, zc],
    ];
  };

  const verts: number[] = [];
  const indices: number[] = [];
  const ringLen = 6;
  for (const s of sampled) {
    for (const [x, y, z] of ringOf(s)) verts.push(x, y, z);
  }
  for (let i = 0; i < sampled.length - 1; i++) {
    const r0 = i * ringLen;
    const r1 = (i + 1) * ringLen;
    for (let k = 0; k < ringLen; k++) {
      const kn = (k + 1) % ringLen;
      indices.push(r0 + k, r1 + k, r1 + kn, r0 + k, r1 + kn, r0 + kn);
    }
  }
  const capStation = (sIdx: number, reverse: boolean) => {
    const s = sampled[sIdx];
    if (!s) return;
    const center = verts.length / 3;
    const cz = ((s.zKeel ?? s.z) + (s.zDeck ?? s.z)) * 0.5;
    verts.push(0, (s.keelY + s.deckY) * 0.5, cz);
    const base = sIdx * ringLen;
    for (let k = 0; k < ringLen; k++) {
      const a = base + k;
      const b = base + ((k + 1) % ringLen);
      if (reverse) indices.push(center, b, a);
      else indices.push(center, a, b);
    }
  };
  capStation(0, false);
  capStation(sampled.length - 1, true);

  const indexed = new T.BufferGeometry();
  indexed.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  indexed.setIndex(indices);
  const geo = indexed.toNonIndexed();
  indexed.dispose();
  geo.computeVertexNormals();
  return mesh(parent, geo, mat, [0, 0, 0]);
}

/**
 * Station-matched proud lofted rub-rail strake: shares exact station topology with the hull so it
 * can NEVER clip, z-fight, or detach from the hull cheeks at any bow flare angle (0 open edges!).
 */
export function addWraparoundRubRail(
  parent: T.Object3D,
  stations: readonly HullStation[],
  yFrac: number,
  halfH: number,
  mat: T.Material,
  hd: boolean,
  proudW = halfH * 1.15,
): void {
  const railStations: HullStation[] = stations.map((s, idx) => {
    const yMid = T.MathUtils.lerp(s.keelY, s.deckY, yFrac);
    const yBot = yMid - halfH;
    const yTop = yMid + halfH;
    const interpW = (y: number): number => {
      if (y <= s.chineY) {
        const t = (y - s.keelY) / Math.max(1e-5, s.chineY - s.keelY);
        return T.MathUtils.lerp(s.keelW, s.chineW, Math.max(0, Math.min(1, t)));
      }
      const t = (y - s.chineY) / Math.max(1e-5, s.deckY - s.chineY);
      return T.MathUtils.lerp(s.chineW, s.deckW, Math.max(0, Math.min(1, t)));
    };
    const interpZ = (y: number): number => {
      const zk = s.zKeel ?? s.z;
      const zc = s.zChine ?? s.z;
      const zd = s.zDeck ?? s.z;
      if (y <= s.chineY) {
        const t = (y - s.keelY) / Math.max(1e-5, s.chineY - s.keelY);
        return T.MathUtils.lerp(zk, zc, Math.max(0, Math.min(1, t)));
      }
      const t = (y - s.chineY) / Math.max(1e-5, s.deckY - s.chineY);
      return T.MathUtils.lerp(zc, zd, Math.max(0, Math.min(1, t)));
    };
    const zBump = idx === stations.length - 1 ? proudW : idx === 0 ? -proudW * 0.65 : 0;
    const wBot = interpW(yBot) + proudW * 0.72;
    const wMid = interpW(yMid) + proudW;
    const wTop = interpW(yTop) + proudW * 0.72;
    return {
      z: s.z + zBump,
      keelY: yBot,
      chineY: yMid,
      deckY: yTop,
      keelW: wBot,
      chineW: wMid,
      deckW: wTop,
      zKeel: interpZ(yBot) + zBump,
      zChine: interpZ(yMid) + zBump,
      zDeck: interpZ(yTop) + zBump,
    };
  });
  addLoftedHull(parent, railStations, mat, hd);
}

export function addOctSlab(
  parent: T.Object3D,
  pos: Point,
  radius: number,
  height: number,
  sides: number,
  mat: T.Material,
  hd: boolean,
): T.Mesh {
  const shape = new T.Shape();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + Math.PI / sides;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();
  const bevel = hd ? Math.min(0.012, height * 0.16, radius * 0.08) : 0;
  const geo = new T.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, height - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: hd ? 2 : 1,
  });
  geo.rotateX(-Math.PI / 2);
  return mesh(parent, geo, mat, [pos[0], pos[1] + bevel, pos[2]]);
}

export function waterlineShader(bandH: number): VertexColorShader {
  const tide = new T.Color('#273326');
  const out = new T.Color();
  const safeH = Math.max(0.05, bandH);
  return (_x, y, _z, _normal, base) => {
    if (y >= safeH) return out.copy(base);
    const t = 1 - Math.max(0, Math.min(1, y / safeH));
    return out.copy(base).lerp(tide, t * t * 0.65);
  };
}

export function finalizeVeniceModel(
  root: T.Group,
  preserveNames: readonly string[],
  tone: number,
  seed: number,
  colorFn?: VertexColorShader,
): void {
  const keep = new Set(preserveNames);
  mergeStaticParts(root, { preserveNames: keep, tone, seed, ...(colorFn ? { colorFn } : {}) });
  let idx = 1;
  for (const name of preserveNames) {
    const sub = root.getObjectByName(name);
    if (!sub) continue;
    const nestedKeep = new Set(preserveNames.filter(other => other !== name && Boolean(sub.getObjectByName(other))));
    mergeStaticParts(sub, {
      ...(nestedKeep.size > 0 ? { preserveNames: nestedKeep } : {}),
      tone,
      seed: seed + idx * 31,
      namePrefix: name,
    });
    idx++;
  }
}
