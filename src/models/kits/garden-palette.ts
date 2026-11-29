import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { ModelParamSpec } from '../../capabilities/schema';
import { hardwareMaterial, matteMaterial } from '../kit-materials';
import { box, mesh, strut, tube, type Finish, type Point } from '../parts';

export interface GardenColorway {
  readonly id: string;
  readonly label: string;
  readonly primary: string;
  readonly accent: string;
  readonly cedar: string;
  readonly woodDark: string;
  readonly stone: string;
  readonly stoneLight: string;
  readonly terracotta: string;
  readonly foliage: string;
  readonly foliageDark: string;
  readonly blossom: string;
  readonly soil: string;
  readonly iron: string;
  readonly copper: string;
  readonly brass: string;
  readonly fabric: string;
}

const ENGLISH_COTTAGE: GardenColorway = {
  id: 'english-cottage',
  label: 'English Cottage (Cedar & Sage)',
  primary: '#8a6345',
  accent: '#9e6b43',
  cedar: '#966b47',
  woodDark: '#543b28',
  stone: '#8e8c82',
  stoneLight: '#c8c2b2',
  terracotta: '#b65e3e',
  foliage: '#4a7343',
  foliageDark: '#2e4f2d',
  blossom: '#c97b84',
  soil: '#4a3728',
  iron: '#313639',
  copper: '#a56244',
  brass: '#a68a4c',
  fabric: '#d9d2c0',
};

export const GARDEN_COLORWAYS: Readonly<Record<string, GardenColorway>> = {
  'english-cottage': ENGLISH_COTTAGE,
  'mediterranean-terracotta': {
    id: 'mediterranean-terracotta',
    label: 'Mediterranean (Terracotta & Olive)',
    primary: '#b85c3b',
    accent: '#6f8054',
    cedar: '#a67c52',
    woodDark: '#66482e',
    stone: '#bfb39c',
    stoneLight: '#dfd5c2',
    terracotta: '#c4623e',
    foliage: '#627a4d',
    foliageDark: '#415736',
    blossom: '#d4884a',
    soil: '#5c4330',
    iron: '#353332',
    copper: '#b36846',
    brass: '#b09052',
    fabric: '#e5dcc8',
  },
  'zen-stone': {
    id: 'zen-stone',
    label: 'Zen Stone (Granite & Bamboo)',
    primary: '#6d716e',
    accent: '#8f8d58',
    cedar: '#8c7450',
    woodDark: '#42382e',
    stone: '#737773',
    stoneLight: '#adb0a8',
    terracotta: '#8f5742',
    foliage: '#4d6d47',
    foliageDark: '#2b432b',
    blossom: '#d6a7ad',
    soil: '#3e342c',
    iron: '#2b2f30',
    copper: '#786b54',
    brass: '#948252',
    fabric: '#d6d3c9',
  },
  'botanical-conservatory': {
    id: 'botanical-conservatory',
    label: 'Botanical Conservatory (Iron & Verdigris)',
    primary: '#36534a',
    accent: '#a98a4e',
    cedar: '#7c563a',
    woodDark: '#3e2b1f',
    stone: '#858b88',
    stoneLight: '#cfd4ce',
    terracotta: '#a85a40',
    foliage: '#396949',
    foliageDark: '#224531',
    blossom: '#b86e96',
    soil: '#413227',
    iron: '#283130',
    copper: '#5c8577',
    brass: '#ad8f50',
    fabric: '#dce0d8',
  },
};

export interface GardenMaterials {
  readonly primary: T.MeshStandardMaterial;
  readonly accent: T.MeshStandardMaterial;
  readonly cedar: T.MeshStandardMaterial;
  readonly woodDark: T.MeshStandardMaterial;
  readonly stone: T.MeshStandardMaterial;
  readonly stoneLight: T.MeshStandardMaterial;
  readonly terracotta: T.MeshStandardMaterial;
  readonly foliage: T.MeshStandardMaterial;
  readonly foliageDark: T.MeshStandardMaterial;
  readonly blossom: T.MeshStandardMaterial;
  readonly soil: T.MeshStandardMaterial;
  readonly iron: T.MeshStandardMaterial;
  readonly copper: T.MeshStandardMaterial;
  readonly brass: T.MeshStandardMaterial;
  readonly fabric: T.MeshStandardMaterial;
  readonly glass: T.MeshStandardMaterial;
  readonly water: T.MeshStandardMaterial;
  readonly glow: T.MeshStandardMaterial;
}

const COLORWAY_CHOICES = Object.values(GARDEN_COLORWAYS).map(c => ({ value: c.id, label: c.label }));

export function gardenColorwayParam(defaultId = 'english-cottage'): ModelParamSpec {
  return {
    name: 'colorway',
    label: 'Colorway',
    type: 'choice',
    options: COLORWAY_CHOICES,
    default: defaultId,
    describe: 'Curated matte garden, timber, terracotta & botanical finish preset',
  };
}

export const gardenToneParam: ModelParamSpec = {
  name: 'tone',
  label: 'Surface tone',
  type: 'range',
  min: 0,
  max: 1,
  step: 0.05,
  default: 0.34,
  describe: 'Subtle per-element matte vertex-color tonal variation',
};

export function gardenToggleParam(
  name: string,
  label: string,
  def: boolean,
  describe: string,
): ModelParamSpec {
  return { name, label, type: 'toggle', default: def, describe };
}

function sameHex(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function tagged(mat: T.MeshStandardMaterial, zone: 'primary' | 'accent'): T.MeshStandardMaterial {
  mat.userData.tintZone = zone;
  return mat;
}

/**
 * Create matte botanical & garden PBR materials honoring colorway presets while preserving
 * live studio `recipe.primary` / `recipe.accent` overrides whenever edited away from defaults.
 */
export function gardenMaterials(
  p: Finish,
  colorwayId: string,
  defaultPrimary: string,
  defaultAccent: string,
  accentMetallic = false,
  defaultColorway = 'english-cottage',
): GardenMaterials {
  const cw = GARDEN_COLORWAYS[colorwayId] ?? ENGLISH_COTTAGE;
  const livePrimary = '#' + p.primary.color.getHexString();
  const liveAccent = '#' + p.accent.color.getHexString();
  const usePresetPrimary = colorwayId !== defaultColorway && sameHex(livePrimary, defaultPrimary);
  const usePresetAccent = colorwayId !== defaultColorway && sameHex(liveAccent, defaultAccent);
  const primaryHex = usePresetPrimary ? cw.primary : livePrimary;
  const accentHex = usePresetAccent ? cw.accent : liveAccent;

  const primary = tagged(matteMaterial(primaryHex, 0.85, 'Garden primary'), 'primary');
  const accent = tagged(
    accentMetallic
      ? hardwareMaterial(accentHex, 0.44, 0.54, 'Garden accent metal')
      : matteMaterial(accentHex, 0.85, 'Garden accent'),
    'accent',
  );

  const glass = new T.MeshStandardMaterial({
    name: 'Garden glass',
    color: '#bfd6d8',
    roughness: 0.14,
    metalness: 0.08,
    transparent: true,
    opacity: 0.4,
    side: T.FrontSide,
  });

  const water = new T.MeshStandardMaterial({
    name: 'Garden water',
    color: '#589ba3',
    roughness: 0.14,
    metalness: 0.06,
    transparent: true,
    opacity: 0.74,
    side: T.FrontSide,
  });

  const glow = new T.MeshStandardMaterial({
    name: 'Garden lantern glow',
    color: '#f3e1b2',
    emissive: '#e5b762',
    emissiveIntensity: 0.48,
    roughness: 0.62,
    metalness: 0,
    side: T.FrontSide,
  });

  return {
    primary,
    accent,
    cedar: matteMaterial(cw.cedar, 0.86, 'Garden cedar'),
    woodDark: matteMaterial(cw.woodDark, 0.88, 'Garden dark wood'),
    stone: matteMaterial(cw.stone, 0.9, 'Garden stone'),
    stoneLight: matteMaterial(cw.stoneLight, 0.88, 'Garden light stone'),
    terracotta: matteMaterial(cw.terracotta, 0.86, 'Garden terracotta'),
    foliage: matteMaterial(cw.foliage, 0.85, 'Garden foliage'),
    foliageDark: matteMaterial(cw.foliageDark, 0.87, 'Garden dark foliage'),
    blossom: matteMaterial(cw.blossom, 0.84, 'Garden blossom'),
    soil: matteMaterial(cw.soil, 0.94, 'Garden soil'),
    iron: hardwareMaterial(cw.iron, 0.48, 0.42, 'Garden wrought iron'),
    copper: hardwareMaterial(cw.copper, 0.44, 0.56, 'Garden copper'),
    brass: hardwareMaterial(cw.brass, 0.44, 0.6, 'Garden brass'),
    fabric: matteMaterial(cw.fabric, 0.9, 'Garden fabric'),
    glass,
    water,
    glow,
  };
}

/** Closed box or HD-beveled RoundedBoxGeometry (108 vs 12 tris at segs=1 for crisp HD > 2x progression within budget). */
export function gBox(
  parent: T.Object3D,
  pos: Point,
  size: Point,
  mat: T.Material,
  hd: boolean,
  radius = 0.016,
  segs = 1,
): T.Mesh {
  if (!hd) return box(parent, pos, size, mat);
  const maxR = Math.min(size[0], size[1], size[2]) * 0.42;
  const r = Math.min(radius, maxR);
  if (r < 0.002) return box(parent, pos, size, mat);
  return mesh(parent, new RoundedBoxGeometry(size[0], size[1], size[2], segs, r), mat, pos);
}

/** Closed cylinder with automatic standard/HD radial segment scaling (default 18 vs 7 = 2.57x tris). */
export function gCyl(
  parent: T.Object3D,
  pos: Point,
  rTop: number,
  rBot: number,
  h: number,
  mat: T.Material,
  hd: boolean,
  segHd = 18,
  segStd = 7,
): T.Mesh {
  return tube(parent, pos, rTop, rBot, h, mat, hd ? segHd : segStd);
}

/** Closed sphere/ellipsoid with automatic standard/HD subdivision scaling. */
export function gSphere(
  parent: T.Object3D,
  pos: Point,
  scale: Point | number,
  mat: T.Material,
  hd: boolean,
  segHd = 14,
  segStd = 6,
): T.Mesh {
  const s: Point = typeof scale === 'number' ? [scale, scale, scale] : scale;
  const wSeg = hd ? segHd : segStd;
  const hSeg = Math.max(4, Math.round(wSeg * 0.72));
  const geo = new T.SphereGeometry(0.5, wSeg, hSeg);
  geo.scale(s[0], s[1], s[2]);
  return mesh(parent, geo, mat, pos);
}

/** Closed cylindrical strut between two 3D points with standard/HD radial scaling. */
export function gStrut(
  parent: T.Object3D,
  a: Point,
  b: Point,
  radius: number,
  mat: T.Material,
  hd: boolean,
  segHd = 12,
  segStd = 5,
): T.Mesh {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  if (dx * dx + dy * dy + dz * dz < 1e-10) {
    return gCyl(parent, a, radius, radius, 0.004, mat, hd, segHd, segStd);
  }
  return strut(parent, a, b, radius, mat, hd ? segHd : segStd);
}

/** Closed cone (`openEnded = false`) with solid base cap and standard/HD radial scaling. */
export function gCone(
  parent: T.Object3D,
  pos: Point,
  radius: number,
  height: number,
  mat: T.Material,
  hd: boolean,
  segHd = 18,
  segStd = 7,
): T.Mesh {
  const geo = new T.ConeGeometry(radius, height, hd ? segHd : segStd, 1, false);
  return mesh(parent, geo, mat, pos);
}

/** Closed torus ring with standard/HD radial and tubular segment scaling. */
export function gTorus(
  parent: T.Object3D,
  pos: Point,
  radius: number,
  tubeR: number,
  mat: T.Material,
  hd: boolean,
  radialHd = 10,
  tubularHd = 22,
  radialStd = 5,
  tubularStd = 9,
): T.Mesh {
  const geo = new T.TorusGeometry(
    radius,
    tubeR,
    hd ? radialHd : radialStd,
    hd ? tubularHd : tubularStd,
  );
  return mesh(parent, geo, mat, pos);
}
