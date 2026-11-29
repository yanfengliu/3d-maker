import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { matteMaterial } from '../kit-materials';
import { mergeStaticParts } from '../merge-static';
import { box, group, mesh, type Finish, type Point } from '../parts';
import { hotelDiningEventsMeta } from '../expansion/meta/hotel-dining-events';
import { addFlutedTier, addSmoothUBand, addUnifiedCPlinth } from './hotel-curved-geometry';
import {
  addDrawerUnit,
  addSwivelCaster,
  finalizeHotelModel,
  hArcSlab,
  hBox,
  hCyl,
  hSphere,
  hStrut,
  hTubePath,
  hotelMaterials,
  makeClip,
  type HotelMaterials,
} from './hotel-grammar';

function resolveDining(id: string, p: Finish, rawParams?: ModelParamValues, defaultCw = 'grand-heritage', accentMetal = true) {
  const meta = hotelDiningEventsMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = hotelMaterials(p, cw, meta?.primary ?? '#4e3525', meta?.accent ?? '#a88a50', accentMetal, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

function addLathe(parent: T.Object3D, pos: Point, pts: readonly [number, number][], mat: T.Material, hd: boolean, segHd = 20, segStd = 10): T.Mesh {
  const geo = new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), hd ? segHd : segStd);
  geo.computeVertexNormals();
  return mesh(parent, geo, mat, pos);
}

/** Watertight stadium-oval draped tablecloth with smooth rounded sinusoidal pleats and crisp flat caps. */
function addPleatedStadiumCloth(
  parent: T.Object3D, hs: number, r: number, yTop: number, yHem: number, pleated: boolean, mat: T.Material, hd: boolean,
): T.Mesh {
  const segs = hd ? 154 : 48;
  const straight = hs * 2, arc = Math.PI * r, total = straight * 2 + arc * 2;
  const evalEdge = (s: number): [number, number, number, number] => {
    const d = ((s % total) + total) % total;
    if (d <= straight) return [-hs + d, r, 0, 1];
    const d1 = d - straight;
    if (d1 <= arc) {
      const a = Math.PI * 0.5 - (d1 / arc) * Math.PI;
      return [hs + Math.cos(a) * r, Math.sin(a) * r, Math.cos(a), Math.sin(a)];
    }
    const d2 = d1 - arc;
    if (d2 <= straight) return [hs - d2, -r, 0, -1];
    const a = -Math.PI * 0.5 - ((d2 - straight) / arc) * Math.PI;
    return [-hs + Math.cos(a) * r, Math.sin(a) * r, Math.cos(a), Math.sin(a)];
  };
  const amp = pleated ? 0.025 : 0.002, drop = yTop - yHem, waveFreq = Math.PI * 44;
  const rings: [number, number, number][] = [
    [yTop, -0.020, 0], [yTop - 0.015, 0, 0], [yTop - drop * 0.26, 0.005, 0.48], [yTop - drop * 0.62, 0.010, 0.86], [yHem, 0.015, 1.0],
  ];
  const pos: number[] = [], idx: number[] = [], starts: number[] = [];
  const pushRing = (ry: number, inset: number, wave: number): number => {
    const start = pos.length / 3;
    for (let i = 0; i < segs; i++) {
      const u = i / segs;
      const [bx, bz, nx, nz] = evalEdge(u * total);
      const lift = inset + Math.sin(u * waveFreq) * amp * wave;
      pos.push(bx + nx * lift, ry, bz + nz * lift);
    }
    return start;
  };
  for (const [ry, inset, wave] of rings) starts.push(pushRing(ry, inset, wave));
  for (let rIdx = 0; rIdx + 1 < rings.length; rIdx++) {
    const a0 = starts[rIdx] ?? 0, b0 = starts[rIdx + 1] ?? 0;
    for (let i = 0; i < segs; i++) {
      const ni = (i + 1) % segs;
      idx.push(a0 + i, b0 + i, a0 + ni, b0 + i, b0 + ni, a0 + ni);
    }
  }
  const addCapRing = (ry: number, inset: number, wave: number, upward: boolean) => {
    const center = pos.length / 3;
    pos.push(0, ry, 0);
    const ringStart = pushRing(ry, inset, wave);
    for (let i = 0; i < segs; i++) {
      const ni = (i + 1) % segs;
      if (upward) idx.push(center, ringStart + i, ringStart + ni);
      else idx.push(center, ringStart + ni, ringStart + i);
    }
  };
  addCapRing(yTop, -0.020, 0, true);
  addCapRing(yHem, 0.015, 1.0, false);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return mesh(parent, geo, mat, [0, 0, 0]);
}

/** Swivel caster aligned to roll along ±X (round wheel hubs facing front/back, treads facing end handles). */
function addTrolleyCaster(
  parent: T.Object3D, x: number, z: number, deckY: number, wheelR: number, m: HotelMaterials, hd: boolean, pivotName?: string,
): void {
  const stemH = Math.max(0.03, deckY - wheelR * 1.15);
  hCyl(parent, [x, deckY - 0.012, z], wheelR * 0.55, wheelR * 0.55, 0.028, m.brass, hd, 12, 6);
  hCyl(parent, [x, wheelR + stemH * 0.5, z], wheelR * 0.22, wheelR * 0.28, stemH + 0.015, m.brass, hd, 10, 6);
  for (const s of [-1, 1]) hBox(parent, [x, wheelR * 1.15, z + s * (wheelR * 0.42)], [wheelR * 0.45, wheelR * 0.95, 0.012], m.brass, false);
  const host = pivotName
    ? createHingeOnFrame(parent, pivotName, localFrame({ x, y: wheelR, z }), { axis: 'z', range: [0, 360] }).group
    : group(parent, '', [x, wheelR, z]);
  hCyl(host, [0, 0, 0], wheelR, wheelR, wheelR * 0.52, m.metalDark, hd, 16, 8).rotation.x = Math.PI / 2;
  hCyl(host, [0, 0, 0], wheelR * 0.52, wheelR * 0.52, wheelR * 0.62, m.brass, hd, 10, 6).rotation.x = Math.PI / 2;
}

class ArcCurve3 extends T.Curve<T.Vector3> {
  constructor(private readonly c: T.Vector3, private readonly u: T.Vector3, private readonly v: T.Vector3, private readonly a0: number, private readonly a1: number) { super(); }
  override getPoint(t: number, target = new T.Vector3()): T.Vector3 {
    const a = this.a0 + (this.a1 - this.a0) * t;
    return target.copy(this.c).addScaledVector(this.u, Math.cos(a)).addScaledVector(this.v, Math.sin(a));
  }
}

/** Low bent-tube brass U-handle built from exact lines + circular-arc bends (parallel arms, dead-level rail below cloche mid-dome). */
function addBrassPushHandle(parent: T.Object3D, side: -1 | 1, mat: T.Material, hd: boolean): void {
  const r = 0.012, zH = 0.145, y0 = 0.678, y1 = 0.768, rx = 0.056, rc = 0.028, q = Math.PI * 0.5;
  const xStart = side * 0.49, xBend = side * 0.562, xOut = side * (0.562 + rx), yArc = y0 + rx, yCor = y1 - rc, zBar = zH - rc;
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  const path = new T.CurvePath<T.Vector3>();
  path.add(new T.LineCurve3(v(xStart, y0, -zH), v(xBend, y0, -zH)));
  path.add(new ArcCurve3(v(xBend, yArc, -zH), v(0, -rx, 0), v(side * rx, 0, 0), 0, q));
  path.add(new T.LineCurve3(v(xOut, yArc, -zH), v(xOut, yCor, -zH)));
  path.add(new ArcCurve3(v(xOut, yCor, -zBar), v(0, 0, -rc), v(0, rc, 0), 0, q));
  path.add(new T.LineCurve3(v(xOut, y1, -zBar), v(xOut, y1, zBar)));
  path.add(new ArcCurve3(v(xOut, yCor, zBar), v(0, rc, 0), v(0, 0, rc), 0, q));
  path.add(new T.LineCurve3(v(xOut, yCor, zH), v(xOut, yArc, zH)));
  path.add(new ArcCurve3(v(xBend, yArc, zH), v(side * rx, 0, 0), v(0, -rx, 0), 0, q));
  path.add(new T.LineCurve3(v(xBend, y0, zH), v(xStart, y0, zH)));
  mesh(parent, new T.TubeGeometry(path, hd ? 40 : 18, r, hd ? 8 : 6, false), mat, [0, 0, 0]);
  for (const sz of [-zH, zH]) hCyl(parent, [side * 0.548, y0, sz], 0.021, 0.021, 0.024, mat, hd, 10, 6).rotation.z = q;
}

/** Watertight pointed botanical leaf blade anchored directly inside the stem centerline (outward right-handed winding). */
function addPointedLeaf(parent: T.Object3D, origin: T.Vector3, dir: T.Vector3, len: number, width: number, mat: T.Material): void {
  const fwd = dir.clone().normalize();
  const side = new T.Vector3().crossVectors(fwd, Math.abs(fwd.y) < 0.85 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0)).normalize();
  const up = new T.Vector3().crossVectors(fwd, side).normalize();
  const pt = (f: number, s: number, u: number) => origin.clone().addScaledVector(fwd, f).addScaledVector(side, s).addScaledVector(up, u);
  const verts = [pt(-0.005, 0, 0), pt(len * 0.36, width, 0.002), pt(len * 0.36, -width, 0.002), pt(len * 0.42, 0, 0.0045), pt(len * 0.42, 0, -0.0045), pt(len, 0, -0.002)];
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(verts.flatMap(v => [v.x, v.y, v.z]), 3));
  geo.setIndex([0, 3, 1, 1, 3, 5, 0, 2, 3, 2, 5, 3, 0, 1, 4, 1, 5, 4, 0, 4, 2, 2, 4, 5]);
  geo.computeVertexNormals();
  mesh(parent, geo, mat, [0, 0, 0]);
}

/** HD-01: Drop-Leaf Service Trolley (Hero #4 — matches turnaround reference) */
export function buildRoomServiceTrolley(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveDining('room-service-trolley', p, rawParams, 'grand-heritage');
  const pleated = resolved.pleatedCloth !== false;
  const ivoryCloth = matteMaterial('#dfd1b7', 0.94);
  const porcelain = matteMaterial('#f8f6f0', 0.34);
  const napkinMat = matteMaterial('#d3c4a7', 0.92);

  // 4 grounded swivel casters rolling along ±X + vertical tubular brass legs rising into tabletop underside
  addTrolleyCaster(root, -0.35, 0.19, 0.155, 0.052, m, hd, 'FrontLeftCaster');
  addTrolleyCaster(root, 0.35, 0.19, 0.155, 0.052, m, hd, 'FrontRightCaster');
  addTrolleyCaster(root, -0.35, -0.19, 0.155, 0.052, m, hd);
  addTrolleyCaster(root, 0.35, -0.19, 0.155, 0.052, m, hd);
  for (const [lx, lz] of [[-0.35, -0.19], [0.35, -0.19], [-0.35, 0.19], [0.35, 0.19]] as const) {
    hCyl(root, [lx, 0.44, lz], 0.015, 0.015, 0.58, m.accent, hd, 10, 6);
  }

  // Lower walnut shelf + rear-plane crossed brass X-frame struts (100% clear behind walnut warming cabinet!)
  hBox(root, [0, 0.165, 0], [0.70, 0.022, 0.38], m.primary, hd, 0.006);
  for (const sz of [-0.19, 0.19]) hStrut(root, [-0.35, 0.168, sz], [0.35, 0.168, sz], 0.013, m.accent, hd);
  for (const sx of [-0.35, 0.35]) hStrut(root, [sx, 0.168, -0.19], [sx, 0.168, 0.19], 0.013, m.accent, hd);
  hStrut(root, [-0.35, 0.172, -0.19], [0.35, 0.62, -0.19], 0.012, m.accent, hd);
  hStrut(root, [0.35, 0.172, -0.19], [-0.35, 0.62, -0.19], 0.012, m.accent, hd);
  hBox(root, [0, 0.275, 0.025], [0.46, 0.20, 0.30], m.primary, hd, 0.008);
  for (const sz of [-0.128, 0.178]) {
    for (const sy of [0.184, 0.366]) hStrut(root, [-0.235, sy, sz], [0.235, sy, sz], 0.009, m.accent, hd);
    for (const sx of [-0.235, 0.235]) hStrut(root, [sx, 0.184, sz], [sx, 0.366, sz], 0.009, m.accent, hd);
  }
  if (detail) box(root, [0, 0.325, 0.192], [0.125, 0.018, 0.018], m.accent);

  // Warm matte cream-ivory stadium-oval pleated linen tablecloth (22 smooth vertical folds, crisp oval top)
  addPleatedStadiumCloth(root, 0.17, 0.38, 0.76, 0.472, pleated, ivoryCloth, hd);

  // Twin low curved satin-brass U-shaped end push handles
  for (const s of [-1, 1] as const) addBrassPushHandle(root, s, m.accent, hd);

  // Raised-rim bright porcelain dinner plate + gourmet plated dish revealed underneath the lifting cloche
  addLathe(root, [-0.22, 0.76, 0], [
    [0.001, 0], [0.122, 0], [0.152, 0.016], [0.176, 0.025], [0.172, 0.028], [0.136, 0.014], [0.001, 0.012],
  ], porcelain, hd, 24, 10);
  hCyl(root, [-0.22, 0.784, 0], 0.088, 0.095, 0.022, m.woodLight, hd, 12, 8);
  if (detail) {
    hSphere(root, [-0.18, 0.804, 0.03], [0.055, 0.032, 0.048], m.marble, false);
    hSphere(root, [-0.25, 0.806, -0.02], [0.048, 0.028, 0.048], m.foliage, false);
  }

  // Rigged ServingCloche (vertical +Y slide lifting cleanly off the raised porcelain plate)
  const cloche = group(root, 'ServingCloche', [-0.22, 0.774, 0]);
  addLathe(cloche, [0, 0, 0], [
    [0.001, 0.086], [0.088, 0.082], [0.114, 0.004], [0.132, 0], [0.136, 0.012],
    [0.124, 0.045], [0.102, 0.086], [0.068, 0.116], [0.024, 0.132], [0.010, 0.138],
    [0.018, 0.150], [0.014, 0.162], [0.001, 0.165],
  ], m.chrome, hd, 24, 10);
  mergeStaticParts(cloche, { tone: 0.14, seed: 2102 });

  // Detachable TableSetting: smooth satin-brass carafe, tulip goblets, layered linen napkin & leafy bud vase
  const setting = group(root, 'TableSetting', [0, 0.76, 0]);
  addLathe(setting, [0.14, 0, -0.10], [
    [0.001, 0], [0.054, 0], [0.068, 0.056], [0.056, 0.125], [0.032, 0.182],
    [0.045, 0.232], [0.038, 0.236], [0.025, 0.178], [0.001, 0.166],
  ], m.brass, hd, 24, 10);
  hTubePath(setting, [[0.175, 0.214, -0.10], [0.226, 0.192, -0.10], [0.22, 0.11, -0.10], [0.194, 0.072, -0.10]], 0.009, m.brass, hd);
  if (detail) {
    hCyl(setting, [0.14, 0.182, -0.10], 0.037, 0.037, 0.01, m.brass, hd, 18, 8);
  }
  const gobletPts: [number, number][] = [
    [0.001, 0], [0.032, 0], [0.009, 0.014], [0.007, 0.072], [0.022, 0.084], [0.033, 0.104],
    [0.036, 0.132], [0.035, 0.152], [0.030, 0.154], [0.026, 0.106], [0.001, 0.094],
  ];
  for (const [gx, gz] of [[0.07, 0.04], [0.20, 0.05]] as const) addLathe(setting, [gx, 0, gz], gobletPts, m.brass, hd, 20, 8);
  // Layered folded ecru linen napkin with subtle upper lapel crease
  hBox(setting, [0.22, 0.008, 0.195], [0.136, 0.016, 0.176], napkinMat, hd, 0.005);
  hBox(setting, [0.224, 0.019, 0.19], [0.118, 0.011, 0.154], ivoryCloth, hd, 0.004);
  addLathe(setting, [0.34, 0, -0.05], [
    [0.001, 0], [0.026, 0], [0.032, 0.045], [0.017, 0.12], [0.023, 0.164], [0.017, 0.166], [0.001, 0.144],
  ], m.brass, hd, 18, 8);
  const stemCurve = new T.CatmullRomCurve3([
    new T.Vector3(0.34, 0.145, -0.05), new T.Vector3(0.354, 0.214, -0.05), new T.Vector3(0.386, 0.278, -0.042),
  ]);
  mesh(setting, new T.TubeGeometry(stemCurve, hd ? 16 : 8, 0.0042, hd ? 8 : 5, false), m.foliage, [0, 0, 0]);
  if (detail) {
    const sprigs: [number, [number, number, number], number, number][] = [
      [0.36, [0.78, 0.55, 0.42], 0.054, 0.015], [0.48, [-0.75, 0.58, -0.45], 0.052, 0.015],
      [0.64, [0.72, 0.56, -0.52], 0.050, 0.014], [0.76, [-0.62, 0.68, 0.52], 0.048, 0.014],
      [0.88, [0.58, 0.72, 0.35], 0.044, 0.013], [0.99, [0.42, 0.85, 0.18], 0.042, 0.012],
    ];
    for (const [t, d, len, w] of sprigs) {
      addPointedLeaf(setting, stemCurve.getPoint(t), new T.Vector3(...d), len, w, m.foliage);
    }
  }
  mergeStaticParts(setting, { tone: 0.2, seed: 2103 });

  finalizeHotelModel(root, ['FrontLeftCaster', 'FrontRightCaster', 'ServingCloche', 'TableSetting'], tone, 2101);
  root.animations = [
    makeClip(root, 'Room Service Reveal', 3.4, [
      { node: 'FrontLeftCaster', prop: 'rotation', axis: 'z', values: [0, -180, -360] },
      { node: 'FrontRightCaster', prop: 'rotation', axis: 'z', values: [0, -180, -360] },
      { node: 'ServingCloche', prop: 'position', axis: 'y', values: [0, 0.068, 0.068, 0] },
    ]),
  ];
}

/** HD-02: Marble Buffet & Chafing Counter */
export function buildChafingBuffetCounter(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveDining('chafing-buffet-counter', p, rawParams, 'grand-heritage');
  const guard = resolved.sneezeGuard !== false;

  hBox(root, [0, 0.045, 0], [2.00, 0.09, 0.74], m.accent, hd, 0.008);
  hBox(root, [0, 0.48, 0], [2.06, 0.78, 0.78], m.primary, hd, 0.012);
  for (const s of [-1, 1]) hBox(root, [s * 1.00, 0.48, 0], [0.09, 0.79, 0.80], m.woodDark, hd, 0.008);
  hBox(root, [0, 0.875, 0], [2.08, 0.024, 0.80], m.accent, hd, 0.006);
  hBox(root, [0, 0.915, 0], [2.14, 0.056, 0.86], m.marble, hd, 0.014);
  if (detail) {
    const ribs = hd ? 22 : 10;
    for (let i = 0; i < ribs; i++) {
      box(root, [-0.90 + (i * 1.80) / (ribs - 1), 0.48, 0.402], [0.028, 0.72, 0.02], m.woodLight);
    }
    for (const sx of [-0.52, 0.52]) {
      box(root, [sx, 0.48, -0.402], [0.78, 0.66, 0.018], m.woodDark);
      hCyl(root, [sx, 0.48, -0.424], 0.009, 0.009, 0.16, m.accent, hd, 8, 5);
    }
  }

  const addChafing = (cx: number, lidName: string, seed: number) => {
    for (const [dx, dz] of [[-0.22, -0.14], [0.22, -0.14], [-0.22, 0.14], [0.22, 0.14]] as const) {
      hCyl(root, [cx + dx, 0.99, dz], 0.012, 0.014, 0.10, m.accent, hd, 10, 6);
    }
    hBox(root, [cx, 0.955, 0], [0.46, 0.018, 0.30], m.accent, hd, 0.004);
    if (detail) {
      for (const bx of [-0.11, 0.11]) hCyl(root, [cx + bx, 0.985, 0], 0.036, 0.036, 0.042, m.chrome, hd, 12, 6);
    }
    hBox(root, [cx, 1.055, 0], [0.48, 0.075, 0.32], m.chrome, hd, 0.01);
    hBox(root, [cx, 1.088, 0], [0.43, 0.02, 0.27], m.woodLight, hd, 0.005);

    const lid = createHingeOnFrame(root, lidName, localFrame({ x: cx, y: 1.095, z: -0.15 }), { axis: 'x', range: [-78, 0] }).group;
    hBox(lid, [0, 0.032, 0.15], [0.47, 0.06, 0.31], m.chrome, hd, 0.018);
    hBox(lid, [0, 0.068, 0.15], [0.39, 0.032, 0.23], m.accent, hd, 0.012);
    hCyl(lid, [0, 0.055, 0.318], 0.009, 0.009, 0.16, m.accent, hd, 10, 6).rotation.z = Math.PI / 2;
    mergeStaticParts(lid, { tone: 0.15, seed });
  };
  addChafing(-0.34, 'ChafingLidL', 2202);
  addChafing(0.34, 'ChafingLidR', 2203);

  if (guard) {
    for (const [px, pz] of [[-0.68, -0.24], [0.68, -0.24], [-0.68, 0.24], [0.68, 0.24]] as const) {
      hCyl(root, [px, 1.19, pz], 0.014, 0.016, 0.51, m.accent, hd, 10, 6);
    }
    hBox(root, [0, 1.45, 0], [1.40, 0.022, 0.52], m.accent, hd, 0.006);
    box(root, [0, 1.466, 0.04], [1.34, 0.016, 0.48], m.glass);
    box(root, [0, 1.32, 0.31], [1.34, 0.24, 0.014], m.glass).rotation.x = -0.35;
  }

  const plates = group(root, 'BuffetPlates', [0, 0.943, 0]);
  for (let i = 0; i < (detail ? 6 : 3); i++) {
    hCyl(plates, [-0.84, 0.012 + i * 0.022, 0.06], 0.125, 0.105, 0.018, m.linen, hd, 18, 8);
  }
  hBox(plates, [0.84, 0.012, 0.06], [0.24, 0.02, 0.34], m.accent, hd, 0.005);
  hStrut(plates, [0.80, 0.032, -0.06], [0.88, 0.032, 0.14], 0.008, m.chrome, hd);
  hStrut(plates, [0.86, 0.032, -0.06], [0.88, 0.032, 0.14], 0.008, m.chrome, hd);
  mergeStaticParts(plates, { tone: 0.2, seed: 2204 });

  finalizeHotelModel(root, ['ChafingLidL', 'ChafingLidR', 'BuffetPlates'], tone, 2201);
  root.animations = [
    makeClip(root, 'Buffet Service', 3.4, [
      { node: 'ChafingLidL', prop: 'rotation', axis: 'x', values: [0, -68, -68, 0] },
      { node: 'ChafingLidR', prop: 'rotation', axis: 'x', values: [0, -68, -68, 0] },
    ]),
  ];
}

/** HD-03: Brass Carving & Flambé Cart */
export function buildBrassCarvingGueridon(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveDining('brass-carving-gueridon', p, rawParams, 'grand-heritage');
  const rails = resolved.galleryRails !== false;

  for (const [cx, cz] of [[-0.38, -0.22], [0.38, -0.22], [-0.38, 0.22], [0.38, 0.22]] as const) {
    addSwivelCaster(root, cx, cz, 0.155, 0.052, m, hd);
    hCyl(root, [cx, 0.49, cz], 0.022, 0.024, 0.67, m.primary, hd, 14, 7);
    hCyl(root, [cx, 0.49, cz], 0.028, 0.028, 0.045, m.accent, hd, 12, 6);
  }
  hBox(root, [0, 0.168, 0], [0.86, 0.036, 0.54], m.primary, hd, 0.008);
  hBox(root, [0, 0.48, 0], [0.84, 0.032, 0.52], m.woodDark, hd, 0.008);
  hBox(root, [0, 0.825, 0], [0.92, 0.054, 0.60], m.primary, hd, 0.012);
  if (detail) {
    for (let i = 0; i < 3; i++) {
      const bx = -0.24 + i * 0.14;
      hCyl(root, [bx, 0.28, -0.08], 0.038, 0.042, 0.18, m.foliage, hd, 12, 6);
      hCyl(root, [bx, 0.39, -0.08], 0.014, 0.022, 0.07, m.accent, hd, 10, 6);
    }
  }
  if (rails) {
    for (const yRail of [0.23, 0.89]) {
      for (const sz of [-0.26, 0.26]) hStrut(root, [-0.42, yRail, sz], [0.42, yRail, sz], 0.01, m.accent, hd);
      hStrut(root, [-0.42, yRail, -0.26], [-0.42, yRail, 0.26], 0.01, m.accent, hd);
    }
  }
  hTubePath(root, [[-0.44, 0.83, -0.20], [-0.56, 0.88, -0.20], [-0.56, 0.88, 0.20], [-0.44, 0.83, 0.20]], 0.014, m.accent, hd);

  // Rigged DropLeaf hinged flush at right deck edge (x = 0.464) with brass knuckle pins bridging cleanly
  const leaf = createHingeOnFrame(root, 'DropLeaf', localFrame({ x: 0.466, y: 0.83, z: 0 }), { axis: 'z', range: [-82, 0] }).group;
  for (const hz of [-0.18, 0.18]) hCyl(leaf, [0, 0, hz], 0.014, 0.014, 0.044, m.accent, hd, 10, 6).rotation.x = Math.PI / 2;
  hBox(leaf, [0.132, 0, 0], [0.25, 0.034, 0.56], m.woodLight, hd, 0.008);
  hBox(leaf, [0.268, 0, 0], [0.024, 0.042, 0.56], m.accent, hd, 0.005);
  mergeStaticParts(leaf, { tone: 0.18, seed: 2302 });

  const dome = createHingeOnFrame(root, 'CarvingDome', localFrame({ x: -0.10, y: 0.862, z: -0.21 }), { axis: 'x', range: [-80, 0] }).group;
  hBox(dome, [0, 0.095, 0.21], [0.46, 0.18, 0.40], m.chrome, hd, 0.07);
  hCyl(dome, [0, 0.085, 0.425], 0.01, 0.01, 0.22, m.accent, hd, 10, 6).rotation.z = Math.PI / 2;
  mergeStaticParts(dome, { tone: 0.15, seed: 2303 });

  const board = group(root, 'CarvingBoard', [0, 0.852, 0]);
  hBox(board, [-0.10, 0.016, 0], [0.40, 0.028, 0.34], m.woodLight, hd, 0.006);
  hCyl(board, [0.28, 0.036, 0], 0.095, 0.11, 0.072, m.accent, hd, 16, 8);
  hCyl(board, [0.28, 0.084, 0], 0.105, 0.085, 0.03, m.chrome, hd, 16, 8);
  if (detail) {
    box(board, [-0.10, 0.038, 0.10], [0.24, 0.012, 0.026], m.chrome);
    box(board, [-0.24, 0.038, 0.10], [0.09, 0.018, 0.028], m.woodDark);
  }
  mergeStaticParts(board, { tone: 0.2, seed: 2304 });

  finalizeHotelModel(root, ['DropLeaf', 'CarvingDome', 'CarvingBoard'], tone, 2301);
  root.animations = [
    makeClip(root, 'Tableside Carving', 3.4, [
      { node: 'CarvingDome', prop: 'rotation', axis: 'x', values: [0, -72, -72, 0] },
      { node: 'DropLeaf', prop: 'rotation', axis: 'z', values: [0, -74, -74, 0] },
    ]),
  ];
}

/** HD-04: Fluted Cocktail Bar Counter */
export function buildFlutedCocktailBarCounter(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveDining('fluted-cocktail-bar-counter', p, rawParams, 'grand-heritage');
  const riser = resolved.bottleRiser !== false;
  const cSegs = hd ? 14 : 5;

  addUnifiedCPlinth(root, { halfW: 1.18, frontZ: 0.48, rearZ: -0.48, cornerR: 0.34, kneeHalfW: 0.48, kneeBackZ: 0.22, height: 0.10, mat: m.accent, cornerSegs: cSegs });
  addSmoothUBand(root, { halfW: 1.20, frontZ: 0.50, rearZ: -0.48, cornerR: 0.36, wallT: 0.16, yBottom: 0.10, height: 0.92, mat: m.primary, cornerSegs: cSegs });
  if (detail) {
    addFlutedTier(root, { halfW: 1.202, frontZ: 0.502, rearZ: -0.18, cornerR: 0.362, yBottom: 0.16, height: 0.80, reeds: hd ? 48 : 18, amplitude: 0.015, mat: m.woodLight });
  }
  addSmoothUBand(root, { halfW: 1.24, frontZ: 0.55, rearZ: -0.50, cornerR: 0.40, wallT: 0.30, yBottom: 1.02, height: 0.06, mat: m.marble, cornerSegs: cSegs });

  const railPts: Point[] = [
    [-1.28, 0.20, -0.22], [-1.28, 0.20, 0.26], [-1.02, 0.20, 0.60],
    [0, 0.20, 0.64], [1.02, 0.20, 0.60], [1.28, 0.20, 0.26], [1.28, 0.20, -0.22],
  ];
  hTubePath(root, railPts, 0.018, m.accent, hd);
  for (const [bx, bz] of [[-0.95, 0.58], [0, 0.62], [0.95, 0.58]] as const) {
    hCyl(root, [bx, 0.10, bz], 0.014, 0.018, 0.20, m.accent, hd, 10, 6);
    hStrut(root, [bx, 0.20, bz], [bx * 0.92, 0.20, bz - 0.14], 0.012, m.accent, hd);
  }

  // Rear bartender worktop embedded past inner cheeks (x = ±1.09) while pedestals tuck neatly at x = ±1.04 (zero Z-fighting)
  hBox(root, [0, 0.83, -0.06], [2.18, 0.044, 0.82], m.woodDark, hd, 0.008);
  for (const s of [-1, 1]) hBox(root, [s * 0.76, 0.455, -0.06], [0.56, 0.71, 0.76], m.primary, hd, 0.008);
  hBox(root, [-0.42, 0.855, -0.08], [0.50, 0.022, 0.36], m.chrome, hd, 0.006);
  hTubePath(root, [[-0.78, 0.85, -0.08], [-0.78, 1.05, -0.08], [-0.70, 1.04, -0.08]], 0.012, m.accent, hd);
  if (riser) {
    hBox(root, [0, 0.92, 0.21], [1.46, 0.14, 0.18], m.woodDark, hd, 0.008);
    hBox(root, [0, 0.995, 0.21], [1.42, 0.018, 0.15], m.glow, hd, 0.004);
  }

  const iceLid = createHingeOnFrame(root, 'IceWellLid', localFrame({ x: -0.42, y: 0.87, z: -0.24 }), { axis: 'x', range: [-82, 0] }).group;
  hBox(iceLid, [0, 0.012, 0.16], [0.46, 0.022, 0.32], m.chrome, hd, 0.006);
  hCyl(iceLid, [0, 0.032, 0.28], 0.007, 0.007, 0.12, m.accent, hd, 8, 5).rotation.z = Math.PI / 2;
  mergeStaticParts(iceLid, { tone: 0.14, seed: 2402 });

  const barDrawer = group(root, 'BarDrawer', [0.76, 0.68, -0.44]);
  addDrawerUnit(barDrawer, { width: 0.48, height: 0.18, depth: 0.48, frontDir: -1, bodyMat: m.woodDark, frontMat: m.woodLight, pullMat: m.accent, hd, detail });
  mergeStaticParts(barDrawer, { tone: 0.18, seed: 2403 });

  const bottles = group(root, 'BottleLineup', [0, 1.08, 0.38]);
  hCyl(bottles, [-0.46, 0.095, 0], 0.036, 0.044, 0.19, m.chrome, hd, 14, 7);
  hCyl(bottles, [-0.46, 0.205, 0], 0.022, 0.032, 0.035, m.accent, hd, 12, 6);
  const bMats = [m.foliage, m.fabric, m.accent, m.glass];
  for (let i = 0; i < 4; i++) {
    const bx = -0.16 + i * 0.15;
    hCyl(bottles, [bx, 0.09, 0], 0.038, 0.04, 0.18, bMats[i] ?? m.foliage, hd, 14, 7);
    hCyl(bottles, [bx, 0.22, 0], 0.014, 0.02, 0.085, m.accent, hd, 10, 6);
  }
  if (detail) {
    for (const gx of [0.54, 0.68]) {
      hCyl(bottles, [gx, 0.055, 0], 0.008, 0.026, 0.11, m.glass, hd, 10, 6);
      hCyl(bottles, [gx, 0.118, 0], 0.042, 0.022, 0.04, m.glass, hd, 14, 7);
    }
  }
  mergeStaticParts(bottles, { tone: 0.22, seed: 2404 });

  finalizeHotelModel(root, ['IceWellLid', 'BarDrawer', 'BottleLineup'], tone, 2401);
  root.animations = [
    makeClip(root, 'Cocktail Prep', 3.2, [
      { node: 'IceWellLid', prop: 'rotation', axis: 'x', values: [0, -72, -72, 0] },
      { node: 'BarDrawer', prop: 'position', axis: 'z', values: [0, -0.20, -0.20, 0] },
    ]),
  ];
}

/** HD-05: Velvet & Brass Swivel Bar Stool */
export function buildVelvetBrassBarStool(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveDining('velvet-brass-bar-stool', p, rawParams, 'art-deco-emerald');
  const ring = resolved.footrestRing !== false;

  hCyl(root, [0, 0.54, 0], 0.042, 0.048, 0.34, m.accent, hd, 16, 8);
  hCyl(root, [0, 0.37, 0], 0.068, 0.068, 0.048, m.accent, hd, 16, 8);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const fx = Math.cos(a) * 0.29;
    const fz = Math.sin(a) * 0.29;
    hCyl(root, [fx, 0.015, fz], 0.026, 0.032, 0.03, m.metalDark, hd, 12, 6);
    hStrut(root, [fx, 0.02, fz], [Math.cos(a) * 0.06, 0.37, Math.sin(a) * 0.06], 0.017, m.accent, hd);
    hStrut(root, [Math.cos(a) * 0.22, 0.29, Math.sin(a) * 0.22], [Math.cos(a) * 0.05, 0.29, Math.sin(a) * 0.05], 0.012, m.accent, hd);
  }
  if (ring) {
    hArcSlab(root, { yBottom: 0.278, height: 0.024, innerR: 0.218, outerR: 0.244, startAngle: 0, endAngle: Math.PI * 2, mat: m.accent, hd, bevel: 0.006, segs: hd ? 26 : 12 });
  }

  const seat = createHingeOnFrame(root, 'StoolSeat', localFrame({ x: 0, y: 0.70, z: 0 }), { axis: 'y', range: [0, 360] }).group;
  hCyl(seat, [0, 0.018, 0], 0.255, 0.238, 0.036, m.accent, hd, 24, 10);
  hCyl(seat, [0, 0.072, 0], 0.25, 0.248, 0.088, m.primary, hd, 24, 10);
  for (const sx of [-0.15, 0.15]) hStrut(seat, [sx, 0.04, -0.22], [sx, 0.24, -0.235], 0.014, m.accent, hd);
  hArcSlab(seat, { yBottom: 0.125, height: 0.24, innerR: 0.20, outerR: 0.275, startAngle: -0.14, endAngle: Math.PI + 0.14, mat: m.primary, hd, bevel: 0.016, segs: hd ? 22 : 10 });
  if (detail) {
    hArcSlab(seat, { yBottom: 0.12, height: 0.022, innerR: 0.256, outerR: 0.282, startAngle: -0.14, endAngle: Math.PI + 0.14, mat: m.accent, hd, bevel: 0.005, segs: hd ? 22 : 10 });
  }

  const pillow = group(seat, 'BackPillow', [0, 0.185, -0.135]);
  hBox(pillow, [0, 0, 0], [0.28, 0.13, 0.085], m.linen, hd, 0.032);
  if (detail) {
    hSphere(pillow, [-0.07, 0, 0.042], 0.022, m.accent, false);
    hSphere(pillow, [0.07, 0, 0.042], 0.022, m.accent, false);
  }
  mergeStaticParts(pillow, { tone: 0.2, seed: 2503 });
  mergeStaticParts(seat, { preserveNames: new Set(['BackPillow']), tone: 0.18, seed: 2502 });

  finalizeHotelModel(root, ['StoolSeat', 'BackPillow'], tone, 2501);
  root.animations = [
    makeClip(root, 'Swivel Turn', 3.2, [{ node: 'StoolSeat', prop: 'rotation', axis: 'y', values: [0, 125, -55, 0] }]),
  ];
}
