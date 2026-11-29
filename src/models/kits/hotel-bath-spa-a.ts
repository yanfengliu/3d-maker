import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { hotelBathSpaMeta } from '../expansion/meta/hotel-bath-spa';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { matteMaterial } from '../kit-materials';
import { mergeStaticParts } from '../merge-static';
import { box, group, mesh, type Finish, type Point } from '../parts';
import {
  addDrawerUnit, finalizeHotelModel, hBox, hCyl, hSphere, hStrut, hTubePath, hotelMaterials, makeClip,
} from './hotel-grammar';

function resolveBathA(id: string, p: Finish, rawParams?: ModelParamValues, defaultCw = 'coastal-resort', accentMetal = true) {
  const meta = hotelBathSpaMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = hotelMaterials(p, cw, meta?.primary ?? '#dcd1bd', meta?.accent ?? '#a68952', accentMetal, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

function stadiumLoop(cx: number, cz: number, halfW: number, halfD: number, segs: number): [number, number][] {
  const pts: [number, number][] = [];
  const horiz = halfW >= halfD;
  const r = Math.max(0.004, horiz ? halfD : halfW);
  const s = Math.max(0, (horiz ? halfW : halfD) - r);
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i <= segs; i++) {
      const a = (horiz ? -Math.PI * 0.5 : 0) + side * Math.PI + (Math.PI * i) / segs;
      const sx = horiz ? (side === 0 ? s : -s) : 0;
      const sz = horiz ? 0 : (side === 0 ? -s : s);
      pts.push([cx + sx + Math.cos(a) * r, cz + sz - Math.sin(a) * r]);
    }
  }
  return pts;
}

/** Build a watertight closed stadium-oval loft with dedicated flat end caps and smooth loft walls. */
function buildStadiumLoft(
  parent: T.Object3D,
  cx: number,
  cz: number,
  rings: readonly (readonly [number, number, number])[],
  mat: T.Material,
  arcSegs: number,
): T.Mesh {
  const loops = rings.map(([hw, hd, y]) => ({ y, pts: stadiumLoop(cx, cz, hw, hd, arcSegs) }));
  const n = loops[0]?.pts.length ?? 0;
  const pos: number[] = [];
  const idx: number[] = [];
  for (const ring of loops) for (const [px, pz] of ring.pts) pos.push(px, ring.y, pz);
  for (let r = 0; r + 1 < loops.length; r++) {
    const r0 = r * n;
    const r1 = (r + 1) * n;
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      idx.push(r0 + i, r0 + next, r1 + next, r0 + i, r1 + next, r1 + i);
    }
  }
  const addCap = (ring: { y: number; pts: [number, number][] } | undefined, flip: boolean) => {
    if (!ring) return;
    const c = pos.length / 3;
    pos.push(cx, ring.y, cz);
    const b = pos.length / 3;
    for (const [px, pz] of ring.pts) pos.push(px, ring.y, pz);
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      idx.push(c, b + (flip ? next : i), b + (flip ? i : next));
    }
  };
  addCap(loops[0], true);
  addCap(loops[loops.length - 1], false);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return mesh(parent, geo, mat, [0, 0, 0]);
}

/** HB-01: Freestanding Sculpted Soaking Tub (Hero #3) */
export function buildFreestandingSoakingTub(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveBathA('freestanding-soaking-tub', p, rawParams, 'coastal-resort');
  const hasWater = resolved.bathWater !== false;
  const hasWand = resolved.handheldWand !== false;
  const arcSegs = hd ? 20 : 8;
  const tubCx = -0.10;

  // Slim honed-stone stadium bath hearth slab uniting tub plinth & freestanding floor filler into 1 watertight component
  const hearthRings: [number, number, number][] = hd
    ? [[1.03, 0.45, 0], [1.03, 0.45, 0.016], [1.018, 0.438, 0.024]]
    : [[1.03, 0.45, 0], [1.022, 0.442, 0.024]];
  buildStadiumLoft(root, 0.0, 0, hearthRings, m.marble, arcSegs);

  // Recessed satin-brass stadium-oval floor plinth ring seated into hearth
  buildStadiumLoft(root, tubCx, 0, [[0.72, 0.34, 0.016], [0.72, 0.34, 0.088]], m.accent, arcSegs);

  // Flared hollow concave matte-limestone soaking tub shell (solid outer + inner walls + inner floor, zero DoubleSide)
  const tubRings: [number, number, number][] = hd
    ? [
        [0.732, 0.352, 0.086], [0.748, 0.362, 0.11], [0.785, 0.380, 0.24], [0.828, 0.400, 0.40],
        [0.866, 0.418, 0.54], [0.890, 0.430, 0.625], [0.880, 0.422, 0.642], [0.822, 0.364, 0.642],
        [0.808, 0.352, 0.626], [0.768, 0.330, 0.46], [0.715, 0.302, 0.28], [0.652, 0.272, 0.172],
        [0.635, 0.264, 0.162],
      ]
    : [
        [0.732, 0.352, 0.086], [0.812, 0.392, 0.36], [0.890, 0.430, 0.64],
        [0.812, 0.354, 0.64], [0.735, 0.312, 0.38], [0.640, 0.266, 0.162],
      ];
  buildStadiumLoft(root, tubCx, 0, tubRings, m.primary, arcSegs);

  // Brushed-brass pop-up center floor drain (crisp bronze bezel for clear contrast through water) & overflow plates
  hCyl(root, [tubCx, 0.168, 0], 0.052, 0.054, 0.012, m.woodDark, hd, 16, 8);
  hCyl(root, [tubCx, 0.175, 0], 0.040, 0.042, 0.012, m.accent, hd, 16, 8);
  if (detail) {
    hCyl(root, [tubCx, 0.183, 0], 0.026, 0.026, 0.006, m.brass, hd, 14, 8);
    hBox(root, [tubCx + 0.782, 0.545, 0], [0.022, 0.026, 0.086], m.accent, hd, 0.005);
    hCyl(root, [tubCx - 0.10, 0.545, -0.340], 0.024, 0.024, 0.014, m.accent, hd, 12, 6).rotation.x = Math.PI / 2;
  }

  // Calm translucent pale-aqua bath water volume recessed cleanly inside hollow basin
  if (hasWater) {
    buildStadiumLoft(root, tubCx, 0, [[0.745, 0.318, 0.452], [0.766, 0.329, 0.495]], m.water, arcSegs);
  }

  // Freestanding floor-mount satin-brass gooseneck tub filler at x = +0.90 (peak ~1.03 m, generous inward basin reach)
  const fx = 0.90;
  hCyl(root, [fx, 0.038, 0], 0.068, 0.084, 0.038, m.accent, hd, 20, 8);
  hCyl(root, [fx, 0.405, 0], 0.024, 0.026, 0.74, m.accent, hd, 16, 8);
  hCyl(root, [fx, 0.775, 0], 0.032, 0.032, 0.038, m.accent, hd, 16, 8);
  hCyl(root, [fx, 0.67, 0.026], 0.022, 0.024, 0.046, m.accent, hd, 14, 6).rotation.x = Math.PI / 2;

  // Rigged swiveling gooseneck faucet spout reaching cleanly over the aqua water (nozzle x = 0.56)
  const spout = createHingeOnFrame(root, 'FaucetSpout', localFrame({ x: fx, y: 0.78, z: 0 }), { axis: 'y', range: [-28, 28] }).group;
  hCyl(spout, [0, 0.015, 0], 0.026, 0.026, 0.05, m.accent, hd, 14, 6);
  const spoutPts: Point[] = [[0, 0.02, 0], [0, 0.135, 0], [-0.06, 0.22, 0], [-0.185, 0.238, 0], [-0.295, 0.19, 0], [-0.34, 0.095, 0]];
  hTubePath(spout, spoutPts, 0.015, m.accent, hd);
  hCyl(spout, [-0.34, 0.085, 0], 0.018, 0.016, 0.026, m.accent, hd, 12, 6);
  mergeStaticParts(spout, { tone: 0.14, seed: 102 });

  // Rigged front temperature mixer lever
  const lever = createHingeOnFrame(root, 'MixerLever', localFrame({ x: fx, y: 0.67, z: 0.054 }), { axis: 'z', range: [-35, 0] }).group;
  hCyl(lever, [0, 0, -0.008], 0.018, 0.02, 0.026, m.accent, hd, 12, 6).rotation.x = Math.PI / 2;
  hCyl(lever, [0, 0.046, 0.004], 0.007, 0.010, 0.092, m.accent, hd, 10, 6);
  hSphere(lever, [0, 0.092, 0.004], 0.017, m.accent, hd);
  mergeStaticParts(lever, { tone: 0.14, seed: 103 });

  // Optional side-cradled handheld shower wand & high-segment smooth rounded U-catenary flex hose
  if (hasWand) {
    hCyl(root, [fx, 0.66, -0.052], 0.014, 0.014, 0.088, m.accent, hd, 10, 6).rotation.x = Math.PI / 2;
    hCyl(root, [fx, 0.74, -0.098], 0.016, 0.012, 0.21, m.accent, hd, 12, 6);
    hCyl(root, [fx, 0.85, -0.098], 0.020, 0.015, 0.024, m.accent, hd, 12, 6);
    if (detail) {
      // Smooth analytical vertical catenary + semicircular bottom U-bend (zero polygonal facets or kinks!)
      const hoseVecs: T.Vector3[] = [];
      hoseVecs.push(new T.Vector3(fx, 0.625, -0.022));
      hoseVecs.push(new T.Vector3(fx, 0.44, -0.032));
      const uCx = -0.078;
      const uCy = 0.245;
      const uRx = 0.052;
      const uRy = 0.068;
      for (let i = 0; i <= 10; i++) {
        const a = (Math.PI * i) / 10; // 0 -> PI: z = uCx + cos(a)*uRx (from -0.026 to -0.130), y = uCy - sin(a)*uRy
        hoseVecs.push(new T.Vector3(fx, uCy - Math.sin(a) * uRy, uCx + Math.cos(a) * uRx));
      }
      hoseVecs.push(new T.Vector3(fx, 0.45, -0.122));
      hoseVecs.push(new T.Vector3(fx, 0.635, -0.098));
      const curve = new T.CatmullRomCurve3(hoseVecs, false, 'centripetal');
      mesh(root, new T.TubeGeometry(curve, hd ? 48 : 16, 0.0075, hd ? 10 : 5, false), m.brass, [0, 0, 0]);
    }
  }

  // Detachable slatted teakwood bath caddy bridging across the tub rim
  const terryMat = matteMaterial('#ddd2bc', 0.92);
  const terryFoldMat = matteMaterial('#bfb29a', 0.94);
  const caddy = group(root, 'BathCaddy', [0.06, 0.642, 0]);
  for (const sx of [-0.11, 0.11]) hBox(caddy, [sx, 0.015, 0], [0.026, 0.028, 0.90], m.woodLight, hd, 0.006);
  for (const sz of [-0.435, 0.435]) hBox(caddy, [0, 0.015, sz], [0.22, 0.028, 0.026], m.woodLight, hd, 0.006);
  const slats = detail ? 5 : 3;
  for (let i = 0; i < slats; i++) hBox(caddy, [-0.08 + (i * 0.16) / (slats - 1), 0.008, 0], [0.022, 0.014, 0.85], m.woodLight, hd, 0.003);
  // Soft warm-cream rolled terry towel with tucked resting fold & concentric cloth layers (not a paper tube)
  const towelRoll = hCyl(caddy, [0, 0.056, 0.19], 0.048, 0.048, 0.168, terryMat, hd, 16, 8);
  towelRoll.rotation.z = Math.PI / 2;
  towelRoll.scale.set(0.80, 1, 1);
  hBox(caddy, [0, 0.024, 0.155], [0.168, 0.016, 0.056], terryMat, hd, 0.006);
  hCyl(caddy, [0, 0.056, -0.05], 0.036, 0.038, 0.082, m.glass, hd, 14, 8);
  hCyl(caddy, [0, 0.098, -0.05], 0.034, 0.036, 0.014, m.woodDark, hd, 12, 6);
  hCyl(caddy, [0, 0.052, -0.23], 0.034, 0.036, 0.074, m.linen, hd, 14, 8);
  if (detail) {
    hCyl(caddy, [0, 0.091, -0.23], 0.026, 0.026, 0.008, m.glow, hd, 10, 6);
    for (const [r, len, mat] of [[0.036, 0.171, terryFoldMat], [0.028, 0.173, terryMat], [0.017, 0.175, terryFoldMat], [0.011, 0.176, terryMat]] as const) {
      const layer = hCyl(caddy, [0, 0.056, 0.19], r, r, len, mat, hd, 12, 6);
      layer.rotation.z = Math.PI / 2;
      layer.scale.set(0.80, 1, 1);
    }
  }
  mergeStaticParts(caddy, { tone: 0.24, seed: 104 });

  finalizeHotelModel(root, ['FaucetSpout', 'MixerLever', 'BathCaddy'], tone, 101);
  root.animations = [
    makeClip(root, 'Bath Fill', 3.2, [
      { node: 'FaucetSpout', prop: 'rotation', axis: 'y', values: [0, 20, -18, 0] },
      { node: 'MixerLever', prop: 'rotation', axis: 'z', values: [0, -28, -28, 0] },
    ]),
  ];
}

/** HB-02: Double Marble Bath Vanity */
export function buildDoubleMarbleVanity(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveBathA('double-marble-vanity', p, rawParams, 'grand-heritage');
  const backlit = resolved.backlitMirrors !== false;
  const arcSegs = hd ? 14 : 6;

  // Grounded satin-brass toe-kick plinth + fluted walnut vanity cabinet + overhanging travertine top
  hBox(root, [0, 0.05, -0.01], [1.64, 0.10, 0.50], m.accent, hd, 0.008);
  hBox(root, [0, 0.46, -0.01], [1.72, 0.72, 0.56], m.primary, hd, 0.012);
  hBox(root, [0, 0.846, 0.01], [1.76, 0.052, 0.62], m.marble, hd, 0.012);
  hBox(root, [0, 0.93, -0.255], [1.74, 0.115, 0.044], m.marble, hd, 0.006);
  hBox(root, [0, 1.38, -0.268], [1.70, 0.98, 0.064], m.primary, hd, 0.01);
  if (detail) {
    for (let i = -8; i <= 8; i++) box(root, [i * 0.096, 0.46, 0.274], [0.022, 0.66, 0.014], m.woodDark);
    hBox(root, [0, 1.878, -0.268], [1.74, 0.028, 0.08], m.accent, hd, 0.005);
  }

  // Twin oval vessel porcelain basins, curved brass gooseneck faucets, and backlit arched mirrors
  for (const s of [-1, 1]) {
    const bx = s * 0.48;
    buildStadiumLoft(root, bx, 0.04, [[0.21, 0.145, 0.87], [0.245, 0.175, 0.985], [0.215, 0.145, 0.985], [0.18, 0.115, 0.895]], m.linen, arcSegs);
    hCyl(root, [bx, 0.902, 0.04], 0.024, 0.024, 0.01, m.accent, hd, 12, 6);
    hCyl(root, [bx, 0.885, -0.17], 0.024, 0.028, 0.024, m.accent, hd, 12, 6);
    hTubePath(root, [[bx, 0.885, -0.17], [bx, 1.07, -0.17], [bx, 1.13, -0.12], [bx, 1.12, -0.04], [bx, 1.055, -0.01]], 0.011, m.accent, hd);
    if (backlit && detail) {
      hBox(root, [bx, 1.38, -0.224], [0.58, 0.56, 0.016], m.glow, hd, 0.006);
      hCyl(root, [bx, 1.66, -0.224], 0.29, 0.29, 0.016, m.glow, hd, 18, 8).rotation.x = Math.PI / 2;
    }
    hBox(root, [bx, 1.38, -0.205], [0.54, 0.54, 0.028], m.accent, hd, 0.008);
    hCyl(root, [bx, 1.65, -0.205], 0.27, 0.27, 0.028, m.accent, hd, 18, 8).rotation.x = Math.PI / 2;
    hBox(root, [bx, 1.38, -0.184], [0.48, 0.48, 0.014], m.chrome, hd, 0.004);
    hCyl(root, [bx, 1.62, -0.184], 0.24, 0.24, 0.014, m.chrome, hd, 18, 8).rotation.x = Math.PI / 2;
  }

  // Twin rigged sliding vanity drawers (+Z)
  for (const [name, dx, seed] of [['VanityDrawerL', -0.46, 202], ['VanityDrawerR', 0.46, 203]] as const) {
    const dr = group(root, name, [dx, 0.50, 0.292]);
    addDrawerUnit(dr, { width: 0.68, height: 0.26, depth: 0.42, frontDir: 1, bodyMat: m.woodDark, frontMat: m.woodLight, pullMat: m.accent, hd, detail });
    mergeStaticParts(dr, { tone: 0.18, seed });
  }

  // Detachable countertop bath amenities tray & soap pump bottles
  const amen = group(root, 'VanityAmenities', [0, 0.872, 0.02]);
  hBox(amen, [0, 0.012, 0], [0.24, 0.022, 0.18], m.marble, hd, 0.006);
  for (const sx of [-0.055, 0.055]) {
    hCyl(amen, [sx, 0.078, -0.02], 0.028, 0.03, 0.11, m.glass, hd, 12, 6);
    hCyl(amen, [sx, 0.145, -0.02], 0.012, 0.014, 0.028, m.accent, hd, 10, 6);
    hBox(amen, [sx, 0.158, 0.0], [0.01, 0.008, 0.036], m.accent, false);
  }
  hBox(amen, [0, 0.036, 0.05], [0.16, 0.03, 0.06], m.linen, hd, 0.008);
  mergeStaticParts(amen, { tone: 0.2, seed: 204 });

  finalizeHotelModel(root, ['VanityDrawerL', 'VanityDrawerR', 'VanityAmenities'], tone, 201);
  root.animations = [
    makeClip(root, 'Vanity Drawers', 3.0, [
      { node: 'VanityDrawerL', prop: 'position', axis: 'z', values: [0, 0.20, 0.20, 0] },
      { node: 'VanityDrawerR', prop: 'position', axis: 'z', values: [0, 0, 0.20, 0] },
    ]),
  ];
}

/** HB-03: Walk-In Glass Rain Shower */
export function buildWalkInRainShower(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveBathA('walk-in-rain-shower', p, rawParams, 'boutique-slate');
  const bench = resolved.showerBench !== false;

  // Grounded marble shower floor pan, perimeter curb, linear brass drain & corner stone walls
  hBox(root, [0, 0.045, 0], [1.34, 0.09, 1.14], m.marble, hd, 0.01);
  hBox(root, [0, 0.098, -0.34], [0.84, 0.014, 0.075], m.accent, hd, 0.003);
  hBox(root, [0, 1.14, -0.52], [1.34, 2.12, 0.10], m.marble, hd, 0.01);
  hBox(root, [-0.62, 1.14, 0], [0.10, 2.12, 1.14], m.marble, hd, 0.01);
  for (const [px, pz] of [[-0.62, -0.52], [0.62, -0.52], [-0.62, 0.52]] as const) {
    hBox(root, [px, 1.14, pz], [0.12, 2.14, 0.12], m.primary, hd, 0.008);
  }
  hBox(root, [0, 2.21, -0.52], [1.36, 0.055, 0.13], m.primary, hd, 0.008);
  hBox(root, [-0.62, 2.21, 0], [0.13, 0.055, 1.16], m.primary, hd, 0.008);
  if (detail) {
    for (let r = 0; r < 4; r++) {
      box(root, [0.02, 0.48 + r * 0.44, -0.462], [1.14, 0.012, 0.01], m.primary);
      box(root, [-0.562, 0.48 + r * 0.44, 0.02], [0.01, 0.012, 0.92], m.primary);
    }
  }
  if (bench) {
    hBox(root, [-0.34, 0.44, -0.26], [0.46, 0.07, 0.44], m.marble, hd, 0.012);
    hBox(root, [-0.34, 0.24, -0.38], [0.40, 0.34, 0.14], m.primary, hd, 0.008);
  }

  // Fixed clear glass enclosure panel, brass stabilizer header & overhead rain showerhead
  hBox(root, [0.62, 1.14, 0.52], [0.07, 2.12, 0.07], m.primary, hd, 0.008);
  hBox(root, [0.62, 2.15, 0], [0.065, 0.065, 1.06], m.primary, hd, 0.006);
  hBox(root, [0.62, 0.12, 0], [0.065, 0.065, 1.06], m.primary, hd, 0.006);
  box(root, [0.62, 1.14, 0], [0.018, 1.96, 0.96], m.glass);
  hBox(root, [0, 2.15, 0.52], [1.22, 0.05, 0.05], m.accent, hd, 0.006);
  hBox(root, [0.44, 1.14, 0.52], [0.044, 2.02, 0.05], m.primary, hd, 0.006);
  box(root, [0.53, 1.14, 0.52], [0.16, 1.94, 0.016], m.glass);
  hCyl(root, [0.06, 2.04, -0.45], 0.032, 0.036, 0.03, m.accent, hd, 12, 6).rotation.x = Math.PI / 2;
  hTubePath(root, [[0.06, 2.04, -0.46], [0.06, 2.04, -0.02], [0.06, 1.96, -0.02]], 0.016, m.accent, hd);
  hBox(root, [0.06, 1.94, -0.02], [0.32, 0.026, 0.32], m.accent, hd, 0.008);
  hBox(root, [0.06, 1.16, -0.458], [0.22, 0.14, 0.028], m.accent, hd, 0.006);
  for (const dx of [-0.05, 0.05]) hCyl(root, [0.06 + dx, 1.16, -0.425], 0.022, 0.022, 0.044, m.accent, hd, 12, 6).rotation.x = Math.PI / 2;

  // Rigged outward-swinging framed clear glass shower door (-Y outward toward +Z)
  const door = createHingeOnFrame(root, 'ShowerDoor', localFrame({ x: -0.54, y: 1.12, z: 0.54 }), { axis: 'y', range: [-92, 0] }).group;
  hBox(door, [0.025, 0, 0], [0.044, 1.98, 0.042], m.accent, hd, 0.006);
  hBox(door, [0.92, 0, 0], [0.044, 1.98, 0.042], m.accent, hd, 0.006);
  hBox(door, [0.47, 0.97, 0], [0.94, 0.044, 0.042], m.accent, hd, 0.006);
  hBox(door, [0.47, -0.97, 0], [0.94, 0.044, 0.042], m.accent, hd, 0.006);
  box(door, [0.47, 0, 0], [0.85, 1.88, 0.016], m.glass);
  for (const sz of [-0.048, 0.048]) hCyl(door, [0.84, 0, sz], 0.011, 0.011, 0.34, m.accent, hd, 10, 6);
  mergeStaticParts(door, { tone: 0.14, seed: 302 });

  // Detachable brass shower caddy shelf, soap bottles & hanging squeegee on left inner wall
  const caddy = group(root, 'ShowerCaddy', [-0.54, 1.24, -0.02]);
  hBox(caddy, [0.05, 0, 0], [0.13, 0.024, 0.32], m.accent, hd, 0.005);
  for (const dz of [-0.08, 0.0, 0.08]) {
    hCyl(caddy, [0.055, 0.085, dz], 0.024, 0.026, 0.14, m.linen, hd, 10, 6);
    hCyl(caddy, [0.055, 0.165, dz], 0.010, 0.012, 0.024, m.accent, hd, 8, 5);
  }
  if (detail) {
    hCyl(caddy, [0.04, -0.09, 0.12], 0.008, 0.008, 0.16, m.accent, hd, 8, 5);
    hBox(caddy, [0.04, -0.17, 0.12], [0.018, 0.024, 0.18], m.metalDark, hd, 0.004);
  }
  mergeStaticParts(caddy, { tone: 0.18, seed: 303 });

  finalizeHotelModel(root, ['ShowerDoor', 'ShowerCaddy'], tone, 301);
  root.animations = [makeClip(root, 'Shower Door Open', 3.0, [{ node: 'ShowerDoor', prop: 'rotation', axis: 'y', values: [0, -78, -78, 0] }])];
}

/** HB-04: Modern Ceramic Bidet Toilet */
export function buildModernBidetToilet(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveBathA('modern-bidet-toilet', p, rawParams, 'coastal-resort');
  const bidetPanel = resolved.bidetPanel !== false;
  const arcSegs = hd ? 16 : 6;

  // Grounded honed-marble floor plinth uniting rear concealed-tank column & monolithic ceramic bowl
  hBox(root, [0, 0.018, 0], [0.68, 0.036, 0.78], m.marble, hd, 0.008);
  hBox(root, [0, 0.566, -0.27], [0.66, 1.06, 0.22], m.woodLight, hd, 0.012);
  hBox(root, [0, 1.106, -0.27], [0.68, 0.032, 0.24], m.accent, hd, 0.006);
  hBox(root, [0, 0.94, -0.152], [0.24, 0.15, 0.024], m.accent, hd, 0.006);

  // Sculpted monolithic matte-ceramic bidet toilet body (hollow basin + calm water surface)
  buildStadiumLoft(
    root, 0, 0.04,
    [[0.165, 0.23, 0.036], [0.185, 0.27, 0.22], [0.205, 0.30, 0.415], [0.165, 0.25, 0.415], [0.135, 0.20, 0.22]],
    m.primary, arcSegs,
  );
  // Rear ceramic bridge collar clear of rear cistern column underside (z = -0.155..0.005, y = 0.05..0.415)
  hBox(root, [0, 0.232, -0.078], [0.33, 0.366, 0.16], m.primary, hd, 0.014);
  buildStadiumLoft(root, 0, 0.04, [[0.125, 0.185, 0.24], [0.138, 0.205, 0.265]], m.water, arcSegs);
  if (bidetPanel && detail) {
    hBox(root, [0.22, 0.39, -0.02], [0.065, 0.032, 0.18], m.primary, hd, 0.006);
    hCyl(root, [0.228, 0.408, 0.01], 0.012, 0.012, 0.01, m.accent, hd, 10, 6);
    hCyl(root, [0.228, 0.408, -0.04], 0.012, 0.012, 0.01, m.chrome, hd, 10, 6);
  }

  // Rigged soft-close ceramic toilet lid lifting cleanly upward (-X)
  const lid = createHingeOnFrame(root, 'ToiletLid', localFrame({ x: 0, y: 0.435, z: -0.10 }), { axis: 'x', range: [-88, 0] }).group;
  hCyl(lid, [0, 0, 0], 0.014, 0.014, 0.26, m.accent, hd, 10, 6).rotation.z = Math.PI / 2;
  buildStadiumLoft(lid, 0, 0.16, [[0.20, 0.285, 0], [0.19, 0.275, 0.028]], m.primary, arcSegs);
  mergeStaticParts(lid, { tone: 0.16, seed: 402 });

  // Rigged dual-flush brass button pressing smoothly inward (-Z)
  const btn = group(root, 'FlushButton', [0, 0.94, -0.134]);
  hBox(btn, [-0.042, 0, 0], [0.068, 0.088, 0.024], m.accent, hd, 0.005);
  hBox(btn, [0.042, 0, 0], [0.046, 0.088, 0.024], m.brass, hd, 0.005);
  mergeStaticParts(btn, { tone: 0.14, seed: 403 });

  // Detachable side brass tissue roll stand anchored solidly to right side of floor plinth & cistern
  const stand = group(root, 'ToiletRollStand', [0.34, 0.036, -0.14]);
  hBox(stand, [-0.04, 0.56, 0], [0.12, 0.026, 0.04], m.accent, hd, 0.004);
  hCyl(stand, [0.02, 0.30, 0], 0.016, 0.018, 0.60, m.accent, hd, 12, 6);
  hCyl(stand, [0.02, 0.015, 0], 0.058, 0.062, 0.03, m.accent, hd, 14, 7);
  hCyl(stand, [0.02, 0.58, 0.07], 0.01, 0.01, 0.15, m.accent, hd, 10, 6).rotation.x = Math.PI / 2;
  hCyl(stand, [0.02, 0.58, 0.08], 0.056, 0.056, 0.11, m.linen, hd, 16, 8).rotation.x = Math.PI / 2;
  if (detail) hCyl(stand, [0.02, 0.16, 0], 0.054, 0.054, 0.11, m.linen, hd, 14, 8);
  mergeStaticParts(stand, { tone: 0.18, seed: 404 });

  finalizeHotelModel(root, ['ToiletLid', 'FlushButton', 'ToiletRollStand'], tone, 401);
  root.animations = [
    makeClip(root, 'Lid & Flush', 3.0, [
      { node: 'ToiletLid', prop: 'rotation', axis: 'x', values: [0, -80, -80, 0] },
      { node: 'FlushButton', prop: 'position', axis: 'z', values: [0, 0, -0.016, 0] },
    ]),
  ];
}

/** HB-05: Freestanding Brass Towel Warmer */
export function buildHeatedTowelWarmer(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveBathA('heated-towel-warmer', p, rawParams, 'grand-heritage');
  const extraRails = resolved.extraRails !== false;

  // Weighted travertine-and-brass floor plinth (depth 0.56 m > 0.52 m studio spec)
  hBox(root, [0, 0.032, 0], [0.76, 0.064, 0.56], m.primary, hd, 0.012);
  hBox(root, [0, 0.082, -0.02], [0.68, 0.036, 0.44], m.accent, hd, 0.008);
  for (const sx of [-0.28, 0.28]) {
    hBox(root, [sx, 0.112, 0.0], [0.044, 0.034, 0.46], m.accent, hd, 0.008);
    hCyl(root, [sx, 0.70, -0.08], 0.020, 0.022, 1.18, m.accent, hd, 14, 7);
    hStrut(root, [sx, 0.12, 0.18], [sx, 0.42, -0.08], 0.014, m.accent, hd);
  }
  hTubePath(root, [[-0.28, 1.26, -0.08], [-0.24, 1.33, -0.08], [0, 1.35, -0.08], [0.24, 1.33, -0.08], [0.28, 1.26, -0.08]], 0.019, m.accent, hd);
  const railYs = extraRails ? [0.32, 0.46, 0.60, 0.74, 0.88, 1.02, 1.16] : [0.36, 0.56, 0.76, 0.96, 1.16];
  for (const ry of railYs) hCyl(root, [0, ry, -0.08], 0.013, 0.013, 0.56, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;
  if (detail) {
    for (let i = -2; i <= 2; i++) hBox(root, [i * 0.11, 0.106, 0.11], [0.068, 0.014, 0.18], m.woodLight, hd, 0.003);
    hBox(root, [0.28, 0.26, -0.045], [0.044, 0.09, 0.044], m.metalDark, hd, 0.006);
    hCyl(root, [0.28, 0.275, -0.02], 0.012, 0.012, 0.01, m.glow, hd, 8, 5).rotation.x = Math.PI / 2;
  }

  // Forward projecting knuckle bracket + rigged pivoting upper drying SwingRail
  hCyl(root, [0.28, 1.20, 0.0], 0.014, 0.014, 0.14, m.accent, hd, 10, 6).rotation.x = Math.PI / 2;
  const swing = createHingeOnFrame(root, 'SwingRail', localFrame({ x: 0.28, y: 1.20, z: 0.07 }), { axis: 'y', range: [-65, 65] }).group;
  hCyl(swing, [0, 0, 0], 0.022, 0.022, 0.056, m.accent, hd, 12, 6);
  hCyl(swing, [0, 0, 0.125], 0.012, 0.012, 0.25, m.accent, hd, 12, 6).rotation.x = Math.PI / 2;
  hSphere(swing, [0, 0, 0.255], 0.032, m.accent, hd);
  mergeStaticParts(swing, { tone: 0.14, seed: 502 });

  // Detachable plush folded cream bath towels draped cleanly over heated rails
  const towels = group(root, 'BathTowels', [0, 0, -0.08]);
  const drape = (x: number, y: number, w: number, dropF: number, dropB: number, mat: T.Material) => {
    hCyl(towels, [x, y + 0.008, 0], 0.026, 0.026, w, mat, hd, 14, 6).rotation.z = Math.PI / 2;
    hBox(towels, [x, y - dropF * 0.5, 0.022], [w, dropF, 0.022], mat, hd, 0.008);
    hBox(towels, [x, y - dropB * 0.5, -0.022], [w, dropB, 0.022], mat, hd, 0.008);
    if (detail) hBox(towels, [x, y - dropF + 0.036, 0.036], [w - 0.01, 0.018, 0.008], m.marble, hd, 0.002);
  };
  drape(-0.04, 0.88, 0.36, 0.24, 0.18, m.linen);
  drape(0.08, 0.56, 0.30, 0.19, 0.16, m.marble);
  mergeStaticParts(towels, { tone: 0.24, seed: 503 });

  finalizeHotelModel(root, ['SwingRail', 'BathTowels'], tone, 501);
  root.animations = [makeClip(root, 'Swing Drying Rail', 2.8, [{ node: 'SwingRail', prop: 'rotation', axis: 'y', values: [0, -56, 52, 0] }])];
}
