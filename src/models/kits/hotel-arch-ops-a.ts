import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { matteMaterial } from '../kit-materials';
import { mergeStaticParts } from '../merge-static';
import { box, group, mesh, type Finish, type Point } from '../parts';
import { hotelArchitectureOpsMeta } from '../expansion/meta/hotel-architecture-ops';
import {
  finalizeHotelModel, hBox, hCyl, hSphere, hStrut, hotelMaterials, makeClip, type HotelMaterials,
} from './hotel-grammar';

function resolveArch(id: string, p: Finish, rawParams: ModelParamValues | undefined, defaultCw: string, accentMetal = true) {
  const meta = hotelArchitectureOpsMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = hotelMaterials(p, cw, meta?.primary ?? '#dcd0bc', meta?.accent ?? '#a88a50', accentMetal, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** Closed 6-face tapered frustum (mansard roof, hip roof tier) with crisp flat normals. */
function addFrustum(parent: T.Object3D, pos: Point, h: number, bw: number, bd: number, tw: number, td: number, mat: T.Material): T.Mesh {
  const hw0 = bw * 0.5, hd0 = bd * 0.5, hw1 = tw * 0.5, hd1 = td * 0.5;
  const v: [number, number, number][] = [
    [-hw0, 0, -hd0], [hw0, 0, -hd0], [hw0, 0, hd0], [-hw0, 0, hd0],
    [-hw1, h, -hd1], [hw1, h, -hd1], [hw1, h, hd1], [-hw1, h, hd1],
  ];
  const quads: [number, number, number, number][] = [
    [0, 1, 2, 3], [4, 7, 6, 5], [3, 2, 6, 7], [1, 0, 4, 5], [0, 3, 7, 4], [2, 1, 5, 6],
  ];
  const pts: number[] = [];
  for (const [a, b, c, d] of quads) {
    const pa = v[a], pb = v[b], pc = v[c], pd = v[d];
    if (pa && pb && pc && pd) pts.push(...pa, ...pb, ...pc, ...pa, ...pc, ...pd);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  geo.computeVertexNormals();
  return mesh(parent, geo, mat, pos);
}

/** Closed extruded round-arch solid centered in X and Z, resting at local y = 0. */
function addArchSolid(parent: T.Object3D, pos: Point, w: number, h: number, d: number, mat: T.Material, hd: boolean): T.Mesh {
  const r = w * 0.5, straightH = Math.max(0.02, h - r), segs = hd ? 9 : 3;
  const s = new T.Shape();
  s.moveTo(-r, 0);
  s.lineTo(r, 0);
  s.lineTo(r, straightH);
  for (let i = 1; i <= segs; i++) {
    const a = (Math.PI * i) / segs;
    s.lineTo(Math.cos(a) * r, straightH + Math.sin(a) * r);
  }
  s.closePath();
  const geo = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: segs });
  geo.translate(0, 0, -d * 0.5);
  return mesh(parent, geo, mat, pos);
}

/** Architectural recessed facade window with surround, mullions, optional arch hood & Juliet balcony. */
function addBuildingWindow(
  parent: T.Object3D, pos: Point, rotY: number, w: number, h: number,
  frameMat: T.Material, paneMat: T.Material, ironMat: T.Material, brassMat: T.Material,
  hd: boolean, detail: boolean, arched: boolean, balcony: boolean,
): void {
  const g = group(parent, '', pos);
  g.rotation.y = rotY;
  if (arched) {
    addArchSolid(g, [0, -h * 0.5, 0.008], w + 0.09, h + 0.055, 0.030, frameMat, hd);
    addArchSolid(g, [0, -h * 0.5, 0.020], w - 0.02, h - 0.015, 0.024, paneMat, hd);
  } else {
    box(g, [0, 0, 0.005], [w, h, 0.026], paneMat);
    for (const s of [-1, 1]) box(g, [s * (w * 0.5 + 0.028), 0, 0.018], [0.056, h + 0.02, 0.044], frameMat);
    box(g, [0, h * 0.5 + 0.032, 0.028], [w + 0.16, 0.064, 0.064], frameMat);
  }
  box(g, [0, -h * 0.5 - 0.024, 0.032], [w + 0.14, 0.048, 0.078], frameMat);
  if (detail) {
    box(g, [0, 0, 0.028], [0.022, h - 0.04, 0.020], ironMat);
    if (hd) box(g, [0, 0.04, 0.028], [w - 0.03, 0.022, 0.020], ironMat);
  }
  if (balcony) {
    const bw = w + 0.16, by = -h * 0.5 - 0.026, railH = 0.21, midY = by + 0.023 + railH * 0.5;
    box(g, [0, by, 0.088], [bw + 0.04, 0.046, 0.16], frameMat);
    box(g, [0, by + 0.023 + railH, 0.145], [bw, 0.022, 0.026], brassMat);
    box(g, [0, by + 0.042, 0.145], [bw, 0.018, 0.022], ironMat);
    for (const s of [-1, 1]) {
      box(g, [s * (bw * 0.5 - 0.012), midY, 0.145], [0.024, railH, 0.024], ironMat);
      box(g, [s * (bw * 0.5 - 0.012), by + 0.023 + railH, 0.075], [0.022, 0.022, 0.14], brassMat);
      box(g, [s * (bw * 0.5 - 0.012), by + 0.042, 0.075], [0.02, 0.018, 0.14], ironMat);
    }
    if (detail) {
      const bars = hd ? [-2, -1, 0, 1, 2] : [-1, 1];
      for (const i of bars) box(g, [i * (bw * 0.16), midY, 0.145], [0.014, railH - 0.02, 0.014], ironMat);
    }
  }
}

function addCoachLantern(parent: T.Object3D, pos: Point, dirZ: 1 | -1, m: HotelMaterials, hd: boolean): void {
  const g = group(parent, '', pos);
  box(g, [0, 0.03, -dirZ * 0.038], [0.046, 0.09, 0.06], m.metalDark);
  box(g, [0, 0.04, 0], [0.022, 0.022, 0.065], m.brass);
  hCyl(g, [0, -0.02, dirZ * 0.024], 0.042, 0.03, 0.095, m.glow, hd, 8, 5);
  hCyl(g, [0, 0.042, dirZ * 0.024], 0.014, 0.052, 0.038, m.brass, hd, 8, 5);
  hCyl(g, [0, -0.076, dirZ * 0.024], 0.026, 0.01, 0.026, m.brass, hd, 8, 5);
}

/** HO-01: Grand Boutique Hotel (Hero #6 — matches reference turnaround closely) */
export function buildGrandBoutiqueHotel(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveArch('grand-boutique-hotel', p, rawParams, 'grand-heritage', false);
  const balconies = resolved.balconies !== false;
  const sandstone = matteMaterial('#c49b72', 0.88), sandstoneDark = matteMaterial('#b0865e', 0.89);
  const stoneTrim = matteMaterial('#e8decb', 0.86), slateRoof = matteMaterial('#424e5b', 0.84);
  const winPane = matteMaterial('#3b4752', 0.42), rearDoorMat = matteMaterial('#75614a', 0.84);

  // 1. Grounded rusticated sandstone base & recessed front entrance vestibule (y = 0..1.06)
  hBox(root, [0, 0.07, 0], [3.26, 0.14, 2.36], sandstoneDark, hd, 0.012);
  hBox(root, [0, 0.59, -0.14], [3.18, 0.90, 1.98], sandstone, hd, 0.012);
  for (const s of [-1, 1]) box(root, [s * 1.02, 0.59, 0.98], [1.14, 0.90, 0.30], sandstone);
  box(root, [0, 0.94, 0.98], [1.02, 0.20, 0.30], sandstone);
  // Butt front & rear stone steps cleanly outside plinth z = ±1.18 (zero coplanar y = 0 Z-fighting!)
  box(root, [0, 0.034, 1.26], [1.04, 0.068, 0.16], stoneTrim);
  box(root, [0, 0.052, 1.185], [1.02, 0.032, 0.05], stoneTrim);
  box(root, [0, 0.034, -1.24], [0.76, 0.068, 0.12], stoneTrim);
  box(root, [0, 0.052, -1.185], [0.74, 0.032, 0.05], stoneTrim);
  for (const s of [-1, 1]) box(root, [s * 0.455, 0.50, 1.12], [0.06, 0.72, 0.08], sandstoneDark);
  box(root, [0, 0.85, 1.12], [0.98, 0.06, 0.09], sandstoneDark);

  if (detail) {
    const courses = hd ? [0.24, 0.42, 0.60, 0.78, 0.94] : [0.34, 0.72];
    for (const ry of courses) {
      box(root, [0, ry, -1.142], [3.20, 0.022, 0.02], sandstoneDark);
      for (const s of [-1, 1]) {
        box(root, [s * 1.602, ry, 0], [0.02, 0.022, 2.28], sandstoneDark);
        if (ry < 0.85) box(root, [s * 1.02, ry, 1.142], [1.14, 0.022, 0.02], sandstoneDark);
      }
    }
  }
  for (const sx of [-1.06, 1.06]) {
    addBuildingWindow(root, [sx, 0.52, 1.13], 0, 0.44, 0.62, sandstoneDark, winPane, m.metalDark, m.brass, hd, detail, true, false);
    addBuildingWindow(root, [sx, 0.52, -1.13], Math.PI, 0.44, 0.62, sandstoneDark, winPane, m.metalDark, m.brass, hd, detail, true, false);
  }
  for (const s of [-1, 1]) {
    for (const sz of [-0.52, 0.52]) {
      addBuildingWindow(root, [s * 1.59, 0.52, sz], s * Math.PI * 0.5, 0.42, 0.62, sandstoneDark, winPane, m.metalDark, m.brass, hd, detail, true, false);
    }
  }
  box(root, [0, 0.44, -1.135], [0.56, 0.70, 0.055], sandstoneDark);
  box(root, [0, 0.43, -1.148], [0.44, 0.64, 0.036], rearDoorMat);
  hSphere(root, [0.15, 0.41, -1.175], 0.032, m.brass, hd);

  // 2. Upper cream-limestone floors (y = 1.04..2.72) + cornices + corner quoins
  hBox(root, [0, 1.08, 0], [3.34, 0.08, 2.44], stoneTrim, hd, 0.012);
  hBox(root, [0, 1.88, 0], [3.14, 1.54, 2.24], m.primary, hd, 0.012);
  hBox(root, [0, 1.88, 0], [3.30, 0.07, 2.40], stoneTrim, hd, 0.01);
  hBox(root, [0, 2.67, 0], [3.44, 0.10, 2.54], stoneTrim, hd, 0.014);
  if (detail) {
    const qCount = hd ? 10 : 5, qStep = hd ? 0.145 : 0.29;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        for (let i = 0; i < qCount; i++) {
          const qy = 1.21 + i * qStep;
          if (Math.abs(qy - 1.88) < 0.05) continue;
          const wideX = i % 2 === 0;
          box(root, [sx * 1.50, qy, sz * 1.05], [wideX ? 0.24 : 0.18, hd ? 0.105 : 0.14, wideX ? 0.18 : 0.24], stoneTrim);
        }
      }
    }
  }
  for (const fy of [1.49, 2.27]) {
    for (const wx of [-0.94, 0, 0.94]) {
      addBuildingWindow(root, [wx, fy, 1.12], 0, 0.42, 0.50, stoneTrim, winPane, m.metalDark, m.brass, hd, detail, false, balconies);
      addBuildingWindow(root, [wx, fy, -1.12], Math.PI, 0.42, 0.50, stoneTrim, winPane, m.metalDark, m.brass, hd, detail, false, false);
    }
    for (const s of [-1, 1]) {
      addBuildingWindow(root, [s * 1.57, fy, 0], s * Math.PI * 0.5, 0.42, 0.50, stoneTrim, winPane, m.metalDark, m.brass, hd, detail, false, false);
    }
  }

  // 3. Dark-slate mansard roof, 6 arched dormers, brass cresting & twin chimneys (y = 2.72..3.80)
  addFrustum(root, [0, 2.72, 0], 0.74, 3.24, 2.34, 2.42, 1.54, slateRoof);
  hBox(root, [0, 3.475, 0], [2.52, 0.065, 1.64], slateRoof, hd, 0.01);
  for (const dir of [1, -1] as const) {
    for (const dx of [-0.80, 0, 0.80]) {
      const dh = 0.46 + (dx === 0 ? 0.06 : 0);
      addArchSolid(root, [dx, 2.82, dir * 0.92], 0.44, dh, 0.34, stoneTrim, hd);
      addArchSolid(root, [dx, 2.84, dir * 1.08], 0.31, dh - 0.08, 0.05, winPane, hd);
      box(root, [dx, 2.82, dir * 1.085], [0.47, 0.036, 0.085], stoneTrim);
      if (detail) {
        box(root, [dx, 2.84 + (dh - 0.14) * 0.5, dir * 1.11], [0.02, dh - 0.16, 0.02], m.metalDark);
        if (hd) box(root, [dx, 2.98, dir * 1.11], [0.28, 0.02, 0.02], m.metalDark);
      }
    }
  }
  const rx = 1.16, rz = 0.72, ry0 = 3.51, ry1 = 3.68;
  for (const s of [-1, 1]) {
    box(root, [0, ry1, s * rz], [rx * 2 + 0.04, 0.022, 0.022], m.brass);
    box(root, [0, ry0 + 0.03, s * rz], [rx * 2 + 0.02, 0.018, 0.018], m.brass);
    box(root, [s * rx, ry1, 0], [0.022, 0.022, rz * 2 + 0.04], m.brass);
    for (const sz of [-1, 1]) {
      hCyl(root, [s * rx, 3.61, sz * rz], 0.016, 0.02, 0.22, m.brass, hd, 8, 5);
      hSphere(root, [s * rx, 3.73, sz * rz], 0.042, m.brass, hd);
    }
  }
  if (detail) {
    const step = hd ? 1 : 2;
    for (let i = -5; i <= 5; i += step) {
      for (const sz of [-rz, rz]) hCyl(root, [i * 0.21, 3.61, sz], 0.008, 0.01, 0.19, m.brass, hd, 6, 4);
    }
  }
  for (const s of [-1, 1]) {
    hBox(root, [s * 1.46, 3.18, 0], [0.30, 0.92, 0.58], sandstone, hd, 0.012);
    box(root, [s * 1.46, 3.66, 0], [0.36, 0.07, 0.64], stoneTrim);
    for (const fz of [-0.14, 0.14]) hCyl(root, [s * 1.46, 3.745, fz], 0.052, 0.058, 0.12, m.brass, hd, 10, 6);
  }

  // 4. Rigged twin bronze-and-glass lobby doors + emerald entrance canopy + detachable lanterns
  for (const [name, hx, side, range] of [
    ['LobbyDoorL', -0.42, 1, [-88, 0] as [number, number]],
    ['LobbyDoorR', 0.42, -1, [0, 88] as [number, number]],
  ] as const) {
    const door = createHingeOnFrame(root, name, localFrame({ x: hx, y: 0.485, z: 1.09 }), { axis: 'y', range }).group;
    const cx = side * 0.205;
    hBox(door, [cx, 0, 0], [0.405, 0.68, 0.036], m.metalDark, hd, 0.006);
    box(door, [cx, 0.12, 0.016], [0.29, 0.34, 0.014], winPane);
    box(door, [cx, -0.17, 0.016], [0.29, 0.19, 0.016], m.brass);
    box(door, [cx, -0.17, 0.024], [0.23, 0.13, 0.012], m.metalDark);
    hCyl(door, [side * 0.35, -0.02, 0.038], 0.01, 0.01, 0.15, m.brass, hd, 8, 5);
    mergeStaticParts(door, { tone: 0.18, seed: side > 0 ? 1102 : 1103 });
  }
  const canopy = createHingeOnFrame(root, 'EntranceCanopy', localFrame({ x: 0, y: 0.99, z: 1.135 }), {
    axis: 'x',
    range: [-18, 0],
  }).group;
  addFrustum(canopy, [0, -0.11, 0.21], 0.14, 1.06, 0.42, 1.02, 0.22, m.accent);
  hBox(canopy, [0, -0.13, 0.21], [1.08, 0.055, 0.44], m.accent, hd, 0.01);
  box(canopy, [0, -0.158, 0.432], [1.10, 0.018, 0.022], m.brass);
  if (detail) {
    box(canopy, [0, -0.104, 0.428], [1.08, 0.012, 0.016], m.brass);
  }
  mergeStaticParts(canopy, { tone: 0.15, seed: 1104 });

  const lanterns = group(root, 'CoachLanterns', [0, 0, 0]);
  addCoachLantern(lanterns, [-0.61, 0.57, 1.16], 1, m, hd);
  addCoachLantern(lanterns, [0.61, 0.57, 1.16], 1, m, hd);
  addCoachLantern(lanterns, [0, 0.87, -1.16], -1, m, hd);
  mergeStaticParts(lanterns, { tone: 0.16, seed: 1105 });

  finalizeHotelModel(root, ['LobbyDoorL', 'LobbyDoorR', 'EntranceCanopy', 'CoachLanterns'], tone, 1101);
  root.animations = [
    makeClip(root, 'Grand Entrance', 3.4, [
      { node: 'LobbyDoorL', prop: 'rotation', axis: 'y', values: [0, -76, -76, 0] },
      { node: 'LobbyDoorR', prop: 'rotation', axis: 'y', values: [0, 76, 76, 0] },
      { node: 'EntranceCanopy', prop: 'rotation', axis: 'x', values: [0, -14, -14, 0] },
    ]),
    makeClip(root, 'Lobby Doors', 2.8, [
      { node: 'LobbyDoorL', prop: 'rotation', axis: 'y', values: [0, -82, -82, 0] },
      { node: 'LobbyDoorR', prop: 'rotation', axis: 'y', values: [0, 82, 82, 0] },
    ]),
  ];
}

/** HO-02: Mid-Century Motor Lodge */
export function buildRetroRoadsideMotel(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveArch('retro-roadside-motel', p, rawParams, 'coastal-resort', false);
  const roofFin = resolved.roofFin !== false;
  const concrete = matteMaterial('#c9c3b8', 0.88), winPane = matteMaterial('#394c56', 0.42), stoneTower = matteMaterial('#b59876', 0.88);

  hBox(root, [0, 0.05, 0], [4.18, 0.10, 2.12], concrete, hd, 0.012);
  hBox(root, [-0.35, 1.11, -0.34], [3.24, 2.02, 1.16], m.primary, hd, 0.014);
  for (const [cx, cw] of [[-1.36, 1.22], [0.66, 1.22]] as const) box(root, [cx, 0.59, 0.36], [cw, 0.98, 0.28], m.primary);
  box(root, [-0.35, 1.60, 0.36], [3.24, 1.04, 0.28], m.primary);
  box(root, [-0.35, 0.98, 0.36], [0.84, 0.20, 0.28], m.primary);
  hBox(root, [1.64, 1.21, -0.06], [0.72, 2.30, 1.84], stoneTower, hd, 0.014);
  if (detail) for (let i = 0; i < 6; i++) box(root, [1.64, 0.30 + i * 0.34, 0.87], [0.68, 0.04, 0.025], m.marble);

  hBox(root, [-0.34, 1.10, 0.68], [3.34, 0.08, 0.64], concrete, hd, 0.01);
  box(root, [-0.34, 1.10, 1.005], [3.36, 0.06, 0.03], m.accent);
  for (const px of [-1.88, -0.84, 0.22, 1.24]) hCyl(root, [px, 0.58, 0.92], 0.036, 0.044, 0.98, m.metalDark, hd, 10, 6);
  box(root, [-0.62, 1.48, 0.97], [2.74, 0.032, 0.036], m.metalDark);
  box(root, [-0.62, 1.31, 0.97], [2.72, 0.022, 0.016], m.accent);
  for (const rxPos of [-1.96, -1.28, -0.62, 0.05, 0.72]) box(root, [rxPos, 1.31, 0.97], [0.028, 0.36, 0.038], m.metalDark);
  for (let i = 0; i < 7; i++) box(root, [1.02, 0.16 + (i / 6) * 0.90, 0.90 - (i / 6) * 0.26], [0.54, 0.048, 0.22], concrete);
  for (const sx of [0.76, 1.28]) {
    hStrut(root, [sx, 0.10, 0.96], [sx, 1.12, 0.64], 0.028, m.metalDark, hd);
    hStrut(root, [sx, 0.44, 0.96], [sx, 1.48, 0.64], 0.02, m.accent, hd);
  }

  hBox(root, [0.02, 2.20, 0.02], [4.24, 0.14, 2.18], concrete, hd, 0.014);
  box(root, [0.02, 2.22, 1.115], [4.26, 0.08, 0.03], m.accent);
  if (roofFin) hBox(root, [1.64, 2.38, 0.46], [0.16, 0.32, 0.76], m.accent, hd, 0.01);

  for (const wx of [-1.42, 0.56]) {
    addBuildingWindow(root, [wx, 0.58, 0.50], 0, 0.62, 0.52, m.accent, winPane, m.metalDark, m.brass, hd, detail, false, false);
  }
  for (const wx of [-1.42, -0.34, 0.56]) {
    addBuildingWindow(root, [wx, 1.62, 0.50], 0, 0.62, 0.54, m.accent, winPane, m.metalDark, m.brass, hd, detail, false, false);
    addBuildingWindow(root, [wx, 0.58, -0.92], Math.PI, 0.56, 0.46, concrete, winPane, m.metalDark, m.brass, hd, detail, false, false);
    addBuildingWindow(root, [wx, 1.62, -0.92], Math.PI, 0.56, 0.46, concrete, winPane, m.metalDark, m.brass, hd, detail, false, false);
  }
  if (detail) for (const lx of [-1.42, -0.34, 0.56]) hCyl(root, [lx, 2.11, 0.88], 0.055, 0.055, 0.024, m.glow, hd, 10, 6);

  for (const [name, hx, side, range] of [
    ['RoomDoorL', -0.71, 1, [-88, 0] as [number, number]],
    ['RoomDoorR', 0.03, -1, [0, 88] as [number, number]],
  ] as const) {
    const door = createHingeOnFrame(root, name, localFrame({ x: hx, y: 0.48, z: 0.48 }), { axis: 'y', range }).group;
    hBox(door, [side * 0.18, 0, 0], [0.35, 0.74, 0.036], m.accent, hd, 0.006);
    box(door, [side * 0.18, 0.14, 0.018], [0.22, 0.28, 0.014], winPane);
    hSphere(door, [side * 0.30, -0.02, 0.032], 0.032, m.brass, hd);
    mergeStaticParts(door, { tone: 0.18, seed: side > 0 ? 1202 : 1203 });
  }
  const beaconY = roofFin ? 2.54 : 2.27;
  hCyl(root, [1.64, beaconY + 0.06, 0.46], 0.04, 0.055, 0.16, m.metalDark, hd, 10, 6);
  const beacon = createHingeOnFrame(root, 'NeonSignBeacon', localFrame({ x: 1.64, y: beaconY + 0.24, z: 0.46 }), { axis: 'y', range: [0, 360] }).group;
  hBox(beacon, [0, 0, 0], [0.26, 0.26, 0.075], m.brass, hd, 0.01).rotation.z = Math.PI * 0.25;
  box(beacon, [0, 0, 0], [0.16, 0.16, 0.095], m.glow).rotation.z = Math.PI * 0.25;
  mergeStaticParts(beacon, { tone: 0.15, seed: 1204 });

  const planters = group(root, 'BalconyPlanters', [0, 1.14, 0.84]);
  for (const px of [-1.62, -0.84, -0.06]) {
    hBox(planters, [px, 0.08, 0], [0.44, 0.16, 0.18], m.marble, hd, 0.008);
    hSphere(planters, [px - 0.09, 0.22, 0], [0.20, 0.16, 0.16], m.foliage, hd);
    hSphere(planters, [px + 0.09, 0.24, 0], [0.22, 0.18, 0.16], m.foliage, hd);
  }
  mergeStaticParts(planters, { tone: 0.24, seed: 1205 });

  finalizeHotelModel(root, ['RoomDoorL', 'RoomDoorR', 'NeonSignBeacon', 'BalconyPlanters'], tone, 1201);
  root.animations = [
    makeClip(root, 'Motel Evening', 3.4, [
      { node: 'NeonSignBeacon', prop: 'rotation', axis: 'y', values: [0, 180, 360] },
      { node: 'RoomDoorL', prop: 'rotation', axis: 'y', values: [0, -72, -72, 0] },
      { node: 'RoomDoorR', prop: 'rotation', axis: 'y', values: [0, 72, 72, 0] },
    ]),
  ];
}

/** HO-03: Coastal Stilted Resort Villa */
export function buildOverwaterResortBungalow(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveArch('overwater-resort-bungalow', p, rawParams, 'coastal-resort', false);
  const loungers = resolved.verandaLoungers !== false;
  const thatch = matteMaterial('#8a6842', 0.90), sand = matteMaterial('#d8ccb2', 0.88), winPane = matteMaterial('#3b555c', 0.40);

  hBox(root, [0, 0.035, 0], [3.38, 0.07, 3.18], sand, hd, 0.014);
  hBox(root, [0, 0.105, 0], [3.30, 0.075, 3.10], m.water, hd, 0.01);
  for (const sx of [-1.42, -0.48, 0.48, 1.42]) for (const sz of [-1.28, 1.28]) hCyl(root, [sx, 0.38, sz], 0.068, 0.078, 0.68, m.woodDark, hd, 10, 6);
  hBox(root, [0, 0.73, 0], [3.16, 0.09, 2.92], m.woodLight, hd, 0.012);
  for (let i = 0; i < 4; i++) box(root, [0, 0.16 + i * 0.15, 1.56 - i * 0.09], [0.92, 0.055, 0.24], m.woodDark);
  for (const s of [-1, 1]) hStrut(root, [s * 0.46, 0.08, 1.60], [s * 0.46, 0.73, 1.28], 0.034, m.woodDark, hd);

  for (const [rxPos, rzPos, rw, rd] of [
    [-1.52, 0, 0.05, 2.80], [1.52, 0, 0.05, 2.80], [0, -1.40, 3.06, 0.05], [-1.04, 1.40, 0.98, 0.05], [1.04, 1.40, 0.98, 0.05],
  ] as const) {
    box(root, [rxPos, 1.12, rzPos], [rw, 0.045, rd], m.woodDark);
    box(root, [rxPos, 0.94, rzPos], [rw * 0.85, 0.028, rd * 0.85], m.accent);
  }
  for (const [px, pz] of [[-1.52, -1.40], [1.52, -1.40], [-1.52, 1.40], [1.52, 1.40], [-0.56, 1.40], [0.56, 1.40]] as const) {
    box(root, [px, 0.96, pz], [0.075, 0.42, 0.075], m.woodDark);
  }
  for (const sx of [-1.42, 1.42]) for (const sz of [-1.26, 1.26]) hCyl(root, [sx, 1.38, sz], 0.052, 0.06, 1.28, m.woodDark, hd, 10, 6);

  hBox(root, [0, 1.41, -0.34], [2.16, 1.26, 1.68], m.primary, hd, 0.012);
  for (const s of [-1, 1]) {
    box(root, [s * 0.82, 1.41, 0.60], [0.52, 1.26, 0.24], m.primary);
    addBuildingWindow(root, [s * 1.08, 1.42, -0.24], s * Math.PI * 0.5, 0.64, 0.58, m.woodDark, winPane, m.accent, m.brass, hd, detail, false, false);
  }
  addBuildingWindow(root, [0, 1.42, -1.18], Math.PI, 0.88, 0.60, m.woodDark, winPane, m.accent, m.brass, hd, detail, false, false);
  box(root, [0, 1.91, 0.62], [1.14, 0.16, 0.22], m.woodDark);
  box(root, [0, 0.79, 0.68], [1.88, 0.036, 0.12], m.brass);
  box(root, [0, 1.83, 0.68], [1.88, 0.036, 0.12], m.brass);

  hBox(root, [0, 2.025, 0], [3.34, 0.09, 3.06], m.woodDark, hd, 0.012);
  addFrustum(root, [0, 2.06, 0], 0.36, 3.36, 3.08, 2.12, 1.84, thatch);
  addFrustum(root, [0, 2.40, 0], 0.28, 2.22, 1.94, 0.88, 0.52, thatch);
  hBox(root, [0, 2.70, 0], [0.96, 0.06, 0.18], m.accent, hd, 0.01);

  if (loungers && detail) {
    for (const sx of [-1.04, 1.04]) {
      box(root, [sx, 0.88, 0.96], [0.46, 0.06, 0.76], m.woodDark);
      box(root, [sx, 0.93, 0.96], [0.42, 0.05, 0.70], m.linen);
      box(root, [sx, 1.04, 0.68], [0.42, 0.05, 0.28], m.linen).rotation.x = 0.62;
    }
  }
  for (const [name, x0] of [['PatioDoorL', -0.28], ['PatioDoorR', 0.28]] as const) {
    const leaf = group(root, name, [x0, 1.31, 0.68]);
    hBox(leaf, [0, 0, 0], [0.56, 1.02, 0.042], m.woodDark, hd, 0.006);
    box(leaf, [0, 0, 0], [0.44, 0.86, 0.052], m.glass);
    hBox(leaf, [x0 < 0 ? 0.22 : -0.22, 0, 0.032], [0.024, 0.22, 0.024], m.brass, hd, 0.004);
    mergeStaticParts(leaf, { tone: 0.16, seed: x0 < 0 ? 1302 : 1303 });
  }
  hCyl(root, [0, 1.93, 1.02], 0.024, 0.024, 0.16, m.brass, hd, 8, 5);
  const fan = createHingeOnFrame(root, 'CeilingFan', localFrame({ x: 0, y: 1.84, z: 1.02 }), { axis: 'y', range: [0, 360] }).group;
  hCyl(fan, [0, 0, 0], 0.08, 0.075, 0.06, m.brass, hd, 12, 6);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    box(fan, [Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22], [0.34, 0.016, 0.09], m.woodLight).rotation.y = -a;
  }
  mergeStaticParts(fan, { tone: 0.18, seed: 1304 });

  const lanterns = group(root, 'VerandaLanterns', [0, 1.17, 1.40]);
  for (const sx of [-0.56, 0.56]) {
    hCyl(lanterns, [sx, 0.02, 0], 0.055, 0.06, 0.04, m.brass, hd, 10, 6);
    hCyl(lanterns, [sx, 0.11, 0], 0.048, 0.042, 0.14, m.glow, hd, 10, 6);
    hCyl(lanterns, [sx, 0.20, 0], 0.012, 0.075, 0.06, m.woodDark, hd, 10, 6);
  }
  mergeStaticParts(lanterns, { tone: 0.18, seed: 1305 });

  finalizeHotelModel(root, ['PatioDoorL', 'PatioDoorR', 'CeilingFan', 'VerandaLanterns'], tone, 1301);
  root.animations = [
    makeClip(root, 'Island Breeze', 3.4, [
      { node: 'CeilingFan', prop: 'rotation', axis: 'y', values: [0, 180, 360] },
      { node: 'PatioDoorL', prop: 'position', axis: 'x', values: [0, -0.32, -0.32, 0] },
      { node: 'PatioDoorR', prop: 'position', axis: 'x', values: [0, 0.32, 0.32, 0] },
    ]),
  ];
}

/** HO-04: Porte-Cochère Arrival Canopy */
export function buildCantileveredArrivalCanopy(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveArch('cantilevered-arrival-canopy', p, rawParams, 'boutique-slate', true);
  const coffered = resolved.cofferedSoffit !== false;
  const cobble = matteMaterial('#585e64', 0.90), granite = matteMaterial('#82878c', 0.86);

  hBox(root, [0, 0.045, 0], [4.38, 0.09, 2.78], cobble, hd, 0.012);
  if (detail) for (const sz of [-1.18, 1.18]) box(root, [0, 0.096, sz], [2.42, 0.016, 0.12], granite);
  for (const s of [-1, 1]) {
    hBox(root, [s * 1.72, 0.165, 0], [0.88, 0.15, 2.68], granite, hd, 0.014);
    box(root, [s * 1.275, 0.165, 0], [0.022, 0.036, 2.58], m.accent);
  }

  for (const sx of [-1.68, 1.68]) {
    for (const sz of [-0.92, 0.92]) {
      hBox(root, [sx, 0.31, sz], [0.42, 0.14, 0.42], m.primary, hd, 0.012);
      hCyl(root, [sx, 0.40, sz], 0.175, 0.185, 0.06, m.accent, hd, 14, 8);
      hCyl(root, [sx, 1.34, sz], 0.15, 0.162, 1.84, m.primary, hd, 16, 8);
      hCyl(root, [sx, 2.28, sz], 0.185, 0.162, 0.07, m.accent, hd, 14, 8);
      hBox(root, [sx, 2.345, sz], [0.44, 0.08, 0.44], m.primary, hd, 0.012);
      if (detail) {
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          box(root, [sx + Math.cos(a) * 0.154, 1.34, sz + Math.sin(a) * 0.154], [0.022, 1.76, 0.022], m.marble);
        }
      }
    }
    box(root, [sx, 2.41, 0], [0.30, 0.10, 2.20], m.metalDark);
  }

  hBox(root, [0, 2.54, 0], [4.36, 0.26, 2.76], m.metalDark, hd, 0.016);
  hBox(root, [0, 2.74, 0], [4.42, 0.16, 2.82], m.primary, hd, 0.014);
  hBox(root, [0, 2.65, 0], [4.44, 0.048, 2.84], m.accent, hd, 0.008);
  hBox(root, [0, 2.86, 0], [3.96, 0.10, 2.38], m.metalDark, hd, 0.012);
  if (coffered) {
    for (const bx of [-0.76, 0, 0.76]) box(root, [bx, 2.39, 0], [0.09, 0.05, 2.54], m.accent);
    for (const bz of [-0.66, 0.66]) box(root, [0, 2.39, bz], [3.20, 0.05, 0.09], m.accent);
    if (detail) {
      for (const lx of [-0.38, 0.38]) for (const lz of [-1.02, 0, 1.02]) hCyl(root, [lx, 2.405, lz], 0.08, 0.08, 0.026, m.glow, hd, 10, 6);
    }
  }

  hBox(root, [-1.34, 0.64, 1.06], [0.24, 0.80, 0.24], m.metalDark, hd, 0.012);
  hBox(root, [-1.34, 1.06, 1.06], [0.27, 0.055, 0.27], m.accent, hd, 0.008);
  const arm = createHingeOnFrame(root, 'BarrierArm', localFrame({ x: -1.24, y: 0.84, z: 1.06 }), { axis: 'z', range: [0, 76] }).group;
  hCyl(arm, [0, 0, 0], 0.055, 0.055, 0.16, m.accent, hd, 12, 6).rotation.x = Math.PI * 0.5;
  hBox(arm, [0.74, 0, 0], [1.46, 0.068, 0.042], m.linen, hd, 0.008);
  for (const bx of [0.26, 0.62, 0.98, 1.32]) box(arm, [bx, 0, 0], [0.14, 0.074, 0.048], m.accent);
  mergeStaticParts(arm, { tone: 0.15, seed: 1402 });

  const bollards = group(root, 'CurbBollards', [0, 0.24, 0]);
  for (const sx of [-1.36, 1.36]) {
    for (const sz of [-0.46, 0.46]) {
      hCyl(bollards, [sx, 0.30, sz], 0.058, 0.072, 0.60, m.metalDark, hd, 12, 6);
      hCyl(bollards, [sx, 0.62, sz], 0.05, 0.05, 0.07, m.glow, hd, 10, 6);
      hCyl(bollards, [sx, 0.675, sz], 0.062, 0.064, 0.045, m.accent, hd, 10, 6);
    }
  }
  mergeStaticParts(bollards, { tone: 0.18, seed: 1403 });

  finalizeHotelModel(root, ['BarrierArm', 'CurbBollards'], tone, 1401);
  root.animations = [
    makeClip(root, 'Valet Arrival Gate', 3.2, [{ node: 'BarrierArm', prop: 'rotation', axis: 'z', values: [0, 72, 72, 0] }]),
  ];
}
