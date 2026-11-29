import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { ModelParamSpec } from '../../capabilities/schema';
import { hardwareMaterial, matteMaterial } from '../kit-materials';
import { box, mesh, strut, tube, type Finish, type Point } from '../parts';

export interface HotelColorway {
  readonly id: string;
  readonly label: string;
  readonly primary: string;
  readonly accent: string;
  readonly woodDark: string;
  readonly woodLight: string;
  readonly marble: string;
  readonly fabric: string;
  readonly linen: string;
  readonly brass: string;
  readonly metalDark: string;
  readonly chrome: string;
  readonly leather: string;
  readonly foliage: string;
}

const GRAND_HERITAGE: HotelColorway = {
  id: 'grand-heritage',
  label: 'Grand Heritage (Walnut & Brass)',
  primary: '#4e3525',
  accent: '#a88a50',
  woodDark: '#392519',
  woodLight: '#5a3e2c',
  marble: '#c2b49b',
  fabric: '#722c36',
  linen: '#e5dfd3',
  brass: '#a88a50',
  metalDark: '#2c3035',
  chrome: '#9fa8af',
  leather: '#322219',
  foliage: '#3d6946',
};

export const HOTEL_COLORWAYS: Readonly<Record<string, HotelColorway>> = {
  'grand-heritage': GRAND_HERITAGE,
  'coastal-resort': {
    id: 'coastal-resort',
    label: 'Coastal Resort (Teak & Sand)',
    primary: '#8f6742',
    accent: '#4a767d',
    woodDark: '#63452a',
    woodLight: '#a67d54',
    marble: '#dcd1bd',
    fabric: '#4c757c',
    linen: '#eae5da',
    brass: '#a68952',
    metalDark: '#343e44',
    chrome: '#a5aeb3',
    leather: '#744b2e',
    foliage: '#46764f',
  },
  'boutique-slate': {
    id: 'boutique-slate',
    label: 'Boutique Slate & Champagne',
    primary: '#3c454e',
    accent: '#ab966e',
    woodDark: '#2a3037',
    woodLight: '#555f68',
    marble: '#ccc9bf',
    fabric: '#50606e',
    linen: '#e3e2dc',
    brass: '#ab966e',
    metalDark: '#23272c',
    chrome: '#a4abb1',
    leather: '#4c382e',
    foliage: '#3b6047',
  },
  'art-deco-emerald': {
    id: 'art-deco-emerald',
    label: 'Art Deco Emerald & Gilt',
    primary: '#254e45',
    accent: '#b09250',
    woodDark: '#1b3832',
    woodLight: '#38635a',
    marble: '#d8ceba',
    fabric: '#28564c',
    linen: '#e7e2d6',
    brass: '#b09250',
    metalDark: '#252a2c',
    chrome: '#a3abae',
    leather: '#482e1f',
    foliage: '#326646',
  },
};

export interface HotelMaterials {
  readonly primary: T.MeshStandardMaterial;
  readonly accent: T.MeshStandardMaterial;
  readonly woodDark: T.MeshStandardMaterial;
  readonly woodLight: T.MeshStandardMaterial;
  readonly marble: T.MeshStandardMaterial;
  readonly fabric: T.MeshStandardMaterial;
  readonly linen: T.MeshStandardMaterial;
  readonly brass: T.MeshStandardMaterial;
  readonly metalDark: T.MeshStandardMaterial;
  readonly chrome: T.MeshStandardMaterial;
  readonly leather: T.MeshStandardMaterial;
  readonly foliage: T.MeshStandardMaterial;
  readonly glass: T.MeshStandardMaterial;
  readonly glow: T.MeshStandardMaterial;
  readonly water: T.MeshStandardMaterial;
}

const COLORWAY_CHOICES = Object.values(HOTEL_COLORWAYS).map(c => ({ value: c.id, label: c.label }));

export function hotelColorwayParam(defaultId = 'grand-heritage'): ModelParamSpec {
  return {
    name: 'colorway',
    label: 'Colorway',
    type: 'choice',
    options: COLORWAY_CHOICES,
    default: defaultId,
    describe: 'Curated matte architectural & hospitality finish preset',
  };
}

export const hotelToneParam: ModelParamSpec = {
  name: 'tone',
  label: 'Surface tone',
  type: 'range',
  min: 0,
  max: 1,
  step: 0.05,
  default: 0.32,
  describe: 'Subtle per-element matte vertex-color tonal variation',
};

export function hotelToggleParam(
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
 * Create matte architectural & hospitality PBR materials that respect colorway presets while
 * honoring custom studio `recipe.primary` / `recipe.accent` overrides whenever edited away from defaults.
 */
export function hotelMaterials(
  p: Finish,
  colorwayId: string,
  defaultPrimary: string,
  defaultAccent: string,
  accentMetallic = true,
  defaultColorway = 'grand-heritage',
): HotelMaterials {
  const cw = HOTEL_COLORWAYS[colorwayId] ?? GRAND_HERITAGE;
  const livePrimary = '#' + p.primary.color.getHexString();
  const liveAccent = '#' + p.accent.color.getHexString();
  const usePresetPrimary = colorwayId !== defaultColorway && sameHex(livePrimary, defaultPrimary);
  const usePresetAccent = colorwayId !== defaultColorway && sameHex(liveAccent, defaultAccent);
  const primaryHex = usePresetPrimary ? cw.primary : livePrimary;
  const accentHex = usePresetAccent ? cw.accent : liveAccent;

  const primary = tagged(matteMaterial(primaryHex, 0.85), 'primary');
  const accent = tagged(
    accentMetallic ? hardwareMaterial(accentHex, 0.44, 0.58) : matteMaterial(accentHex, 0.85),
    'accent',
  );

  const glass = new T.MeshStandardMaterial({
    color: '#b7cdd4',
    roughness: 0.14,
    metalness: 0.08,
    transparent: true,
    opacity: 0.42,
    side: T.FrontSide,
  });

  const water = new T.MeshStandardMaterial({
    color: '#5fa4ad',
    roughness: 0.16,
    metalness: 0.06,
    transparent: true,
    opacity: 0.72,
    side: T.FrontSide,
  });

  const glow = new T.MeshStandardMaterial({
    color: '#f2ddae',
    emissive: '#e5b868',
    emissiveIntensity: 0.45,
    roughness: 0.62,
    metalness: 0,
    side: T.FrontSide,
  });

  return {
    primary,
    accent,
    woodDark: matteMaterial(cw.woodDark, 0.87),
    woodLight: matteMaterial(cw.woodLight, 0.85),
    marble: matteMaterial(cw.marble, 0.82),
    fabric: matteMaterial(cw.fabric, 0.90),
    linen: matteMaterial(cw.linen, 0.88),
    brass: hardwareMaterial(cw.brass, 0.44, 0.62),
    metalDark: hardwareMaterial(cw.metalDark, 0.48, 0.42),
    chrome: hardwareMaterial(cw.chrome, 0.42, 0.68),
    leather: matteMaterial(cw.leather, 0.84),
    foliage: matteMaterial(cw.foliage, 0.86),
    glass,
    glow,
    water,
  };
}

/** Closed box or HD-beveled RoundedBoxGeometry ensuring crisp HD > 2x triangle progression. */
export function hBox(
  parent: T.Object3D,
  pos: Point,
  size: Point,
  mat: T.Material,
  hd: boolean,
  radius = 0.018,
): T.Mesh {
  if (!hd) return box(parent, pos, size, mat);
  const maxR = Math.min(size[0], size[1], size[2]) * 0.42;
  const r = Math.min(radius, maxR);
  if (r < 0.002) return box(parent, pos, size, mat);
  return mesh(parent, new RoundedBoxGeometry(size[0], size[1], size[2], 2, r), mat, pos);
}

/** Closed cylinder with automatic standard/HD radial segment scaling. */
export function hCyl(
  parent: T.Object3D,
  pos: Point,
  rTop: number,
  rBot: number,
  h: number,
  mat: T.Material,
  hd: boolean,
  segHd = 20,
  segStd = 8,
): T.Mesh {
  return tube(parent, pos, rTop, rBot, h, mat, hd ? segHd : segStd);
}

/** Closed sphere with automatic standard/HD subdivision scaling. */
export function hSphere(
  parent: T.Object3D,
  pos: Point,
  scale: Point | number,
  mat: T.Material,
  hd: boolean,
): T.Mesh {
  const s: Point = typeof scale === 'number' ? [scale, scale, scale] : scale;
  const geo = new T.SphereGeometry(0.5, hd ? 16 : 8, hd ? 12 : 6);
  geo.scale(s[0], s[1], s[2]);
  return mesh(parent, geo, mat, pos);
}

/** Closed strut connecting two 3D points with standard/HD radial segments. */
export function hStrut(
  parent: T.Object3D,
  a: Point,
  b: Point,
  radius: number,
  mat: T.Material,
  hd: boolean,
): T.Mesh {
  return strut(parent, a, b, radius, mat, hd ? 12 : 6);
}
