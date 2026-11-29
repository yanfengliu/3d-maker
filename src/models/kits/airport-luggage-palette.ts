import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Axis, ModelParamSpec } from '../../capabilities/schema';
import { hardwareMaterial, matteMaterial } from '../kit-materials';
import { box, mesh, strut, tube, type Finish, type Point } from '../parts';

export interface LuggageColorway {
  readonly id: string;
  readonly label: string;
  readonly primary: string;
  readonly accent: string;
  readonly dark: string;
  readonly rubber: string;
  readonly alloy: string;
  readonly brass: string;
  readonly card: string;
}

export const AIRPORT_LUGGAGE_COLORWAYS: Readonly<Record<string, LuggageColorway>> = {
  'navy-copper': {
    id: 'navy-copper',
    label: 'Navy & Saddle Leather',
    primary: '#26384e',
    accent: '#8f5332',
    dark: '#353a42',
    rubber: '#25292f',
    alloy: '#8d969e',
    brass: '#ab8744',
    card: '#c8c2b6',
  },
  'burgundy-sand': {
    id: 'burgundy-sand',
    label: 'Burgundy & Sand',
    primary: '#732c37',
    accent: '#bba072',
    dark: '#343136',
    rubber: '#242226',
    alloy: '#969da4',
    brass: '#b08c48',
    card: '#cfc8bc',
  },
  'olive-ochre': {
    id: 'olive-ochre',
    label: 'Olive & Ochre',
    primary: '#415644',
    accent: '#b48740',
    dark: '#323733',
    rubber: '#232724',
    alloy: '#8e989d',
    brass: '#ac8640',
    card: '#ccc5b8',
  },
  'slate-terracotta': {
    id: 'slate-terracotta',
    label: 'Slate & Terracotta',
    primary: '#475f76',
    accent: '#b05a39',
    dark: '#32373e',
    rubber: '#24282e',
    alloy: '#929ca4',
    brass: '#aa8646',
    card: '#cdc7ba',
  },
  'charcoal-cognac': {
    id: 'charcoal-cognac',
    label: 'Charcoal & Cognac',
    primary: '#343940',
    accent: '#8f5434',
    dark: '#2c3037',
    rubber: '#202328',
    alloy: '#949ea6',
    brass: '#b48e46',
    card: '#cfc8ba',
  },
  'field-orange': {
    id: 'field-orange',
    label: 'Drab & Signal Orange',
    primary: '#4a5442',
    accent: '#c96529',
    dark: '#303430',
    rubber: '#222622',
    alloy: '#8d979c',
    brass: '#a78342',
    card: '#ccc6b8',
  },
  'saddle-brass': {
    id: 'saddle-brass',
    label: 'Saddle Leather & Brass',
    primary: '#6e3f27',
    accent: '#c0974c',
    dark: '#35261e',
    rubber: '#261d18',
    alloy: '#938c82',
    brass: '#c49b49',
    card: '#d2c9b8',
  },
  'cream-rose': {
    id: 'cream-rose',
    label: 'Ivory & Terracotta Rose',
    primary: '#c6bfb2',
    accent: '#a65a52',
    dark: '#463d3a',
    rubber: '#2e2928',
    alloy: '#9e9b95',
    brass: '#bc9652',
    card: '#dfd8cb',
  },
  'sky-yellow': {
    id: 'sky-yellow',
    label: 'Sky Blue & Taxi Yellow',
    primary: '#3b6d94',
    accent: '#d49a2a',
    dark: '#2e3a46',
    rubber: '#222830',
    alloy: '#96a0a8',
    brass: '#c4983a',
    card: '#d4cfc2',
  },
};

export interface LuggageMaterials {
  readonly body: T.MeshStandardMaterial;
  readonly bodyShade: T.MeshStandardMaterial;
  readonly accent: T.MeshStandardMaterial;
  readonly dark: T.MeshStandardMaterial;
  readonly rubber: T.MeshStandardMaterial;
  readonly gunmetal: T.MeshStandardMaterial;
  readonly lining: T.MeshStandardMaterial;
  readonly card: T.MeshStandardMaterial;
  readonly alloy: T.MeshStandardMaterial;
  readonly brass: T.MeshStandardMaterial;
}

const COLORWAY_OPTIONS = Object.values(AIRPORT_LUGGAGE_COLORWAYS).map(c => ({ value: c.id, label: c.label }));

export function luggageColorwayParam(defaultId: string): ModelParamSpec {
  return {
    name: 'colorway',
    label: 'Colorway',
    type: 'choice',
    options: COLORWAY_OPTIONS,
    default: defaultId,
    describe: 'Curated matte airport luggage colorway preset',
  };
}

export function luggageToneParam(defaultTone = 0.35): ModelParamSpec {
  return {
    name: 'tone',
    label: 'Surface tone',
    type: 'range',
    min: 0,
    max: 1,
    step: 0.05,
    default: defaultTone,
    describe: 'Subtle per-panel matte vertex-color tonal variation',
  };
}

/** Resolve matte luggage materials honoring live recipe primary/accent overrides while keeping tint zones intact. */
export function luggageMaterials(
  p: Finish,
  colorwayId: string,
  defaultPrimary: string,
  defaultAccent: string,
): LuggageMaterials {
  const cw = AIRPORT_LUGGAGE_COLORWAYS[colorwayId] ?? AIRPORT_LUGGAGE_COLORWAYS['navy-copper'];
  if (!cw) throw new Error('Missing default airport luggage colorway.');
  const recipePrimary = '#' + p.primary.color.getHexString();
  const recipeAccent = '#' + p.accent.color.getHexString();
  const primaryHex = recipePrimary !== defaultPrimary.toLowerCase() ? recipePrimary : cw.primary;
  const accentHex = recipeAccent !== defaultAccent.toLowerCase() ? recipeAccent : cw.accent;

  const body = matteMaterial(primaryHex, 0.87, 'Luggage body');
  body.userData.tintZone = 'primary';
  const shadeHex = '#' + new T.Color(primaryHex).offsetHSL(0, -0.02, -0.05).getHexString();
  const bodyShade = matteMaterial(shadeHex, 0.89, 'Luggage shade');
  const accent = matteMaterial(accentHex, 0.86, 'Luggage accent');
  accent.userData.tintZone = 'accent';

  return {
    body,
    bodyShade,
    accent,
    dark: matteMaterial(cw.dark, 0.86, 'Luggage trim'),
    rubber: matteMaterial(cw.rubber, 0.9, 'Luggage rubber'),
    gunmetal: hardwareMaterial('#4c525a', 0.46, 0.36, 'Luggage gunmetal'),
    lining: matteMaterial('#1d2126', 0.92, 'Luggage lining'),
    card: matteMaterial(cw.card, 0.88, 'Luggage ID card'),
    alloy: hardwareMaterial(cw.alloy, 0.44, 0.44, 'Luggage aluminum'),
    brass: hardwareMaterial(cw.brass, 0.42, 0.48, 'Luggage brass'),
  };
}

/** Construct a 2D rounded-rectangle Shape centered at `(0, 0)` with independent top & bottom corner radii. */
export function roundedRectShape(w: number, h: number, topRadius: number, bottomRadius = topRadius): T.Shape {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const rt = Math.max(0, Math.min(topRadius, hw * 0.9, hh * 0.9));
  const rb = Math.max(0, Math.min(bottomRadius, hw * 0.9, hh * 0.9));
  const s = new T.Shape();
  s.moveTo(-hw + rb, -hh);
  s.lineTo(hw - rb, -hh);
  if (rb > 1e-4) s.absarc(hw - rb, -hh + rb, rb, -Math.PI / 2, 0, false);
  s.lineTo(hw, hh - rt);
  if (rt > 1e-4) s.absarc(hw - rt, hh - rt, rt, 0, Math.PI / 2, false);
  s.lineTo(-hw + rt, hh);
  if (rt > 1e-4) s.absarc(-hw + rt, hh - rt, rt, Math.PI / 2, Math.PI, false);
  s.lineTo(-hw, -hh + rb);
  if (rb > 1e-4) s.absarc(-hw + rb, -hh + rb, rb, Math.PI, Math.PI * 1.5, false);
  s.closePath();
  return s;
}

/** Watertight extruded rounded-rectangle solid along Z (centered at `at`). */
export function lugRoundedPanel(
  parent: T.Object3D,
  at: Point,
  w: number,
  h: number,
  depth: number,
  topRadius: number,
  bottomRadius: number,
  mat: T.Material,
  hd: boolean,
  bevelSize = 0.008,
): T.Mesh {
  const bevel = hd && bevelSize > 0.003 ? Math.min(bevelSize, depth * 0.25, w * 0.08, h * 0.08) : 0;
  const innerW = Math.max(0.01, w - bevel * 2);
  const innerH = Math.max(0.01, h - bevel * 2);
  const shape = roundedRectShape(innerW, innerH, Math.max(0.002, topRadius - bevel), Math.max(0.002, bottomRadius - bevel));
  const coreDepth = Math.max(0.004, depth - bevel * 2);
  const geo = new T.ExtrudeGeometry(shape, {
    depth: coreDepth,
    curveSegments: hd ? 4 : 2,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -coreDepth * 0.5);
  return mesh(parent, geo, mat, at);
}

/** Watertight extruded rounded-rectangle barrel solid extruded along X (YZ cross-section, centered at `at`). */
export function lugRoundedBarrelX(
  parent: T.Object3D,
  at: Point,
  lengthX: number,
  heightY: number,
  depthZ: number,
  topRadius: number,
  bottomRadius: number,
  mat: T.Material,
  hd: boolean,
  bevelSize = 0.008,
): T.Mesh {
  const m = lugRoundedPanel(parent, at, depthZ, heightY, lengthX, topRadius, bottomRadius, mat, hd, bevelSize);
  m.rotation.y = Math.PI / 2;
  return m;
}

/** Continuous flush watertight extruded rounded-rectangle piping/zipper rim along Z. */
export function addFlushRoundedRim(
  parent: T.Object3D,
  at: Point,
  outerW: number,
  outerH: number,
  rimWidth: number,
  depth: number,
  topRadius: number,
  bottomRadius: number,
  mat: T.Material,
  hd: boolean,
): T.Mesh {
  const shape = roundedRectShape(outerW, outerH, topRadius, bottomRadius);
  const innerW = Math.max(0.01, outerW - rimWidth * 2);
  const innerH = Math.max(0.01, outerH - rimWidth * 2);
  const hole = roundedRectShape(innerW, innerH, Math.max(0.002, topRadius - rimWidth), Math.max(0.002, bottomRadius - rimWidth));
  shape.holes.push(hole);
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    curveSegments: hd ? 4 : 2,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -depth * 0.5);
  return mesh(parent, geo, mat, at);
}

/** Continuous flush U-arch piping rim wrapping left, rounded top corners, and right edge of a rounded panel. */
export function addArchRim(
  parent: T.Object3D,
  at: Point,
  outerW: number,
  outerH: number,
  rimWidth: number,
  depth: number,
  topRadius: number,
  mat: T.Material,
  hd: boolean,
): T.Mesh {
  const hw = outerW * 0.5;
  const hh = outerH * 0.5;
  const rOut = Math.min(topRadius, hw * 0.85, hh * 0.85);
  const iw = hw - rimWidth;
  const ih = hh - rimWidth;
  const rIn = Math.max(0.002, rOut - rimWidth);
  const s = new T.Shape();
  s.moveTo(-hw, -hh);
  s.lineTo(-hw, hh - rOut);
  s.absarc(-hw + rOut, hh - rOut, rOut, Math.PI, Math.PI / 2, true);
  s.lineTo(hw - rOut, hh);
  s.absarc(hw - rOut, hh - rOut, rOut, Math.PI / 2, 0, true);
  s.lineTo(hw, -hh);
  s.lineTo(iw, -hh);
  s.lineTo(iw, ih - rIn);
  s.absarc(iw - rIn, ih - rIn, rIn, 0, Math.PI / 2, false);
  s.lineTo(-iw + rIn, ih);
  s.absarc(-iw + rIn, ih - rIn, rIn, Math.PI / 2, Math.PI, false);
  s.lineTo(-iw, -hh);
  s.closePath();

  const geo = new T.ExtrudeGeometry(s, {
    depth,
    curveSegments: hd ? 4 : 2,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -depth * 0.5);
  return mesh(parent, geo, mat, at);
}

/** Curved flush corner scuff-guard cap smoothly hugging a rounded-shell corner curve with zero boxy ears. */
export function addFlushCornerWrap(
  parent: T.Object3D,
  xSign: -1 | 1,
  ySign: -1 | 1,
  shellW: number,
  shellH: number,
  bodyCY: number,
  zCenter: number,
  zDepth: number,
  shellRadius: number,
  armLen: number,
  mat: T.Material,
  hd: boolean,
): T.Mesh {
  const pad = 0.0052;
  const thick = 0.011;
  const rOut = shellRadius + pad;
  const rIn = Math.max(0.004, rOut - thick);
  const cx = xSign * (shellW * 0.5 - shellRadius);
  const cy = bodyCY + ySign * (shellH * 0.5 - shellRadius);
  const leg = Math.max(0.008, armLen - shellRadius);

  const s = new T.Shape();
  const pt = (lx: number, ly: number): [number, number] => [cx + xSign * lx, cy + ySign * ly];
  const steps = hd ? 8 : 3;
  const outerPts: [number, number][] = [pt(-leg, rOut)];
  for (let i = 0; i <= steps; i++) {
    const a = (Math.PI / 2) * (1 - i / steps);
    outerPts.push(pt(Math.cos(a) * rOut, Math.sin(a) * rOut));
  }
  outerPts.push(pt(rOut, -leg));
  const innerPts: [number, number][] = [pt(rIn, -leg)];
  for (let i = steps; i >= 0; i--) {
    const a = (Math.PI / 2) * (1 - i / steps);
    innerPts.push(pt(Math.cos(a) * rIn, Math.sin(a) * rIn));
  }
  innerPts.push(pt(-leg, rIn));
  const ring = [...outerPts, ...innerPts];
  let area2 = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    if (a && b) area2 += a[0] * b[1] - b[0] * a[1];
  }
  const ordered = area2 >= 0 ? ring : [...ring].reverse();
  const first = ordered[0];
  if (first) s.moveTo(first[0], first[1]);
  for (let i = 1; i < ordered.length; i++) {
    const p = ordered[i];
    if (p) s.lineTo(p[0], p[1]);
  }
  s.closePath();

  const geo = new T.ExtrudeGeometry(s, { depth: zDepth, bevelEnabled: false });
  geo.translate(0, 0, zCenter - zDepth * 0.5);
  return mesh(parent, geo, mat, [0, 0, 0]);
}

/** Lean box in standard quality; crisp beveled RoundedBoxGeometry in HD only on structural bodies. */
export function lugBox(
  parent: T.Object3D,
  at: Point,
  size: [number, number, number],
  mat: T.Material,
  hd: boolean,
  radiusRatio = 0.16,
  hdSegments?: number,
): T.Mesh {
  const thin = Math.min(size[0], size[1], size[2]);
  if (hd && thin >= 0.036) {
    const segs = hdSegments ?? (thin >= 0.12 ? 2 : 1);
    const r = Math.min(0.028, thin * radiusRatio);
    return mesh(parent, new RoundedBoxGeometry(size[0], size[1], size[2], segs, r), mat, at);
  }
  return box(parent, at, size, mat);
}

/** Oriented cylinder with clean low-poly standard sides and lean HD sides. */
export function lugCyl(
  parent: T.Object3D,
  at: Point,
  rt: number,
  rb: number,
  height: number,
  mat: T.Material,
  axis: Axis,
  hd: boolean,
  stdSides = 6,
): T.Mesh {
  const sides = hd ? Math.max(12, stdSides * 2) : stdSides;
  const part = tube(parent, at, rt, rb, height, mat, sides);
  if (axis === 'x') part.rotation.z = Math.PI / 2;
  else if (axis === 'z') part.rotation.x = Math.PI / 2;
  return part;
}

/** Smooth strut connecting two 3D points. */
export function lugStrut(parent: T.Object3D, a: Point, b: Point, radius: number, mat: T.Material, hd: boolean): T.Mesh {
  return strut(parent, a, b, radius, mat, hd ? 10 : 5);
}
