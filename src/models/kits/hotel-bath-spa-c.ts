import type * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { hotelBathSpaMeta } from '../expansion/meta/hotel-bath-spa';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish, type Point } from '../parts';
import {
  addDrawerUnit,
  addSwivelCaster,
  finalizeHotelModel,
  hBox,
  hCyl,
  hSphere,
  hStrut,
  hTubePath,
  hotelMaterials,
  makeClip,
} from './hotel-grammar';

function resolveBathC(id: string, p: Finish, rawParams?: ModelParamValues, defaultCw = 'coastal-resort', accentMetal = true) {
  const meta = hotelBathSpaMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = hotelMaterials(p, cw, meta?.primary ?? '#8f6742', meta?.accent ?? '#a68952', accentMetal, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** HB-12: Nordic Cedar Sauna Cabin */
export function buildCedarSaunaCabin(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveBathC('cedar-sauna-cabin', p, rawParams, 'coastal-resort');
  const warmGlow = resolved.warmGlow !== false;

  // Grounded cedar floor deck, tongue-and-groove architectural walls & stepped roof cornice
  hBox(root, [0, 0.04, 0], [1.92, 0.08, 1.64], m.woodDark, hd, 0.01);
  hBox(root, [0, 1.07, -0.77], [1.90, 1.98, 0.10], m.primary, hd, 0.01);
  for (const sx of [-0.91, 0.91]) {
    hBox(root, [sx, 1.07, 0], [0.10, 1.98, 1.62], m.primary, hd, 0.01);
  }
  // Front-left fixed glazed window wall + center vertical timber mullion
  hBox(root, [-0.46, 0.16, 0.77], [0.84, 0.18, 0.09], m.primary, hd, 0.008);
  hBox(root, [-0.46, 1.98, 0.77], [0.84, 0.16, 0.09], m.primary, hd, 0.008);
  hBox(root, [0.02, 1.07, 0.77], [0.10, 1.98, 0.10], m.primary, hd, 0.008);
  box(root, [-0.46, 1.07, 0.77], [0.78, 1.68, 0.018], m.glass);
  // Roof cap & satin-brass fascia accent trim
  hBox(root, [0, 2.11, 0], [1.96, 0.12, 1.68], m.primary, hd, 0.012);
  hBox(root, [0, 2.04, 0], [1.99, 0.032, 1.71], m.accent, hd, 0.006);

  if (detail) {
    for (let i = 0; i < 6; i++) {
      const y = 0.28 + i * 0.30;
      box(root, [-0.966, y, 0], [0.01, 0.024, 1.48], m.woodDark);
      box(root, [0.966, y, 0], [0.01, 0.024, 1.48], m.woodDark);
    }
  }

  // Interior two-tier slatted Nordic cedar benches along rear wall + optional warm ambient LED strip
  for (const [by, bz, bd] of [[0.48, -0.14, 0.44], [0.90, -0.48, 0.48]] as const) {
    hBox(root, [0, by, bz], [1.72, 0.056, bd], m.woodLight, hd, 0.008);
    hBox(root, [0, by - 0.21, bz + bd * 0.42], [1.70, 0.38, 0.04], m.woodDark, hd, 0.006);
    if (warmGlow) {
      hBox(root, [0, by - 0.042, bz + bd * 0.47], [1.62, 0.018, 0.018], m.glow, false);
    }
  }

  // Corner basalt-stone dry-sauna heater stove in front-left interior corner
  hBox(root, [-0.64, 0.36, 0.36], [0.34, 0.56, 0.30], m.metalDark, hd, 0.012);
  for (const gy of [0.24, 0.48]) {
    hBox(root, [-0.64, gy, 0.36], [0.37, 0.028, 0.33], m.accent, hd, 0.004);
  }
  hBox(root, [-0.64, 0.65, 0.36], [0.28, 0.03, 0.24], m.glow, false);
  for (const [dx, dz] of [[-0.08, -0.05], [0.07, -0.06], [0.0, 0.0], [-0.07, 0.06], [0.08, 0.05]] as const) {
    hSphere(root, [-0.64 + dx, 0.68, 0.36 + dz], [0.095, 0.068, 0.085], m.metalDark, hd);
  }

  // Rigged outward-swinging glazed cedar sauna door (+Y outward toward +Z)
  const door = createHingeOnFrame(root, 'SaunaDoor', localFrame({ x: 0.84, y: 1.07, z: 0.785 }), {
    axis: 'y',
    range: [0, 95],
  }).group;
  hBox(door, [-0.03, 0, 0], [0.056, 1.92, 0.044], m.primary, hd, 0.006);
  hBox(door, [-0.73, 0, 0], [0.056, 1.92, 0.044], m.primary, hd, 0.006);
  hBox(door, [-0.38, 0.92, 0], [0.76, 0.075, 0.044], m.primary, hd, 0.006);
  hBox(door, [-0.38, -0.92, 0], [0.76, 0.075, 0.044], m.primary, hd, 0.006);
  box(door, [-0.38, 0, 0], [0.64, 1.72, 0.016], m.glass);
  for (const sz of [-0.052, 0.052]) {
    hCyl(door, [-0.66, 0, sz], 0.013, 0.013, 0.34, m.accent, hd, 10, 6);
  }
  mergeStaticParts(door, { tone: 0.18, seed: 1202 });

  // Detachable coopered cedar sauna bucket & wooden ladle resting on lower interior bench
  const bucket = group(root, 'SaunaBucketLadle', [0.46, 0.508, -0.14]);
  hCyl(bucket, [0, 0.11, 0], 0.125, 0.102, 0.22, m.primary, hd, 16, 8);
  hCyl(bucket, [0, 0.065, 0], 0.114, 0.110, 0.02, m.accent, hd, 16, 8);
  hCyl(bucket, [0, 0.175, 0], 0.128, 0.124, 0.02, m.accent, hd, 16, 8);
  hCyl(bucket, [0, 0.195, 0], 0.105, 0.105, 0.024, m.water, hd, 14, 8);
  hStrut(bucket, [-0.04, 0.17, 0], [0.16, 0.34, 0.06], 0.012, m.woodLight, hd);
  hSphere(bucket, [-0.04, 0.17, 0], [0.06, 0.036, 0.06], m.woodLight, hd);
  mergeStaticParts(bucket, { tone: 0.22, seed: 1203 });

  finalizeHotelModel(root, ['SaunaDoor', 'SaunaBucketLadle'], tone, 1201);
  root.animations = [
    makeClip(root, 'Sauna Door Open', 3.0, [
      { node: 'SaunaDoor', prop: 'rotation', axis: 'y', values: [0, 82, 82, 0] },
    ]),
  ];
}

/** HB-13: Rolling Spa Treatment Trolley */
export function buildSpaAromaTrolley(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveBathC('spa-aroma-trolley', p, rawParams, 'grand-heritage');
  const rails = resolved.guardRails !== false;

  // 4 grounded brass-hubbed rolling swivel casters (front 2 rigged for wheel rotation)
  addSwivelCaster(root, -0.34, 0.20, 0.14, 0.045, m, hd, 'FrontCasterL');
  addSwivelCaster(root, 0.34, 0.20, 0.14, 0.045, m, hd, 'FrontCasterR');
  addSwivelCaster(root, -0.34, -0.20, 0.14, 0.045, m, hd);
  addSwivelCaster(root, 0.34, -0.20, 0.14, 0.045, m, hd);

  // Brushed-brass tubular corner uprights & curved side push handles
  for (const [cx, cz] of [[-0.36, -0.22], [0.36, -0.22], [-0.36, 0.22], [0.36, 0.22]] as const) {
    hCyl(root, [cx, 0.49, cz], 0.015, 0.015, 0.72, m.accent, hd, 12, 6);
  }
  for (const sx of [-1, 1]) {
    const pts: Point[] = [
      [sx * 0.36, 0.84, -0.22],
      [sx * 0.42, 0.92, -0.18],
      [sx * 0.42, 0.92, 0.18],
      [sx * 0.36, 0.84, 0.22],
    ];
    hTubePath(root, pts, 0.014, m.accent, hd);
  }

  // Three walnut tray tiers + optional brushed-brass perimeter gallery rails
  for (const ty of [0.155, 0.45, 0.80]) {
    hBox(root, [0, ty, 0], [0.74, 0.032, 0.48], m.primary, hd, 0.01);
    if (detail) {
      hBox(root, [0, ty + 0.018, 0], [0.68, 0.008, 0.42], m.woodLight, hd, 0.003);
    }
    if (rails && ty > 0.2) {
      for (const sz of [-0.22, 0.22]) {
        hCyl(root, [0, ty + 0.068, sz], 0.008, 0.008, 0.72, m.accent, hd, 8, 5).rotation.z = Math.PI / 2;
      }
      for (const sx of [-0.36, 0.36]) {
        hCyl(root, [sx, ty + 0.068, 0], 0.008, 0.008, 0.44, m.accent, hd, 8, 5).rotation.x = Math.PI / 2;
      }
    }
  }
  // Under-top walnut utility drawer housing + rigged sliding UtilityDrawer (+Z)
  hBox(root, [0, 0.72, -0.01], [0.68, 0.125, 0.43], m.woodDark, hd, 0.008);
  const drawer = group(root, 'UtilityDrawer', [0, 0.72, 0.225]);
  addDrawerUnit(drawer, {
    width: 0.62,
    height: 0.105,
    depth: 0.38,
    frontDir: 1,
    bodyMat: m.woodDark,
    frontMat: m.woodLight,
    pullMat: m.accent,
    hd,
    detail,
  });
  mergeStaticParts(drawer, { tone: 0.18, seed: 1302 });

  // Detachable aroma diffuser, essential oil bottles & rolled facial cloths on top tier
  const jars = group(root, 'AromaJars', [0, 0.822, 0]);
  hCyl(jars, [-0.20, 0.06, -0.04], 0.048, 0.056, 0.12, m.linen, hd, 14, 7);
  for (const [rx, rz] of [[-0.24, -0.07], [-0.18, -0.02], [-0.21, 0.01]] as const) {
    hStrut(jars, [-0.20, 0.11, -0.04], [rx, 0.24, rz], 0.005, m.woodLight, hd);
  }
  for (const [ox, h] of [[0.0, 0.105], [0.08, 0.088], [0.16, 0.096]] as const) {
    hCyl(jars, [ox, h * 0.5, -0.06], 0.022, 0.024, h, m.glass, hd, 10, 6);
    hCyl(jars, [ox, h + 0.014, -0.06], 0.014, 0.016, 0.028, m.accent, hd, 8, 5);
  }
  for (const rz of [0.06, 0.13]) {
    hCyl(jars, [0.14, 0.032, rz], 0.030, 0.030, 0.20, m.linen, hd, 12, 6).rotation.z = Math.PI / 2;
  }
  mergeStaticParts(jars, { tone: 0.22, seed: 1303 });

  finalizeHotelModel(root, ['FrontCasterL', 'FrontCasterR', 'UtilityDrawer', 'AromaJars'], tone, 1301);
  root.animations = [
    makeClip(root, 'Trolley Roll', 3.0, [
      { node: 'FrontCasterL', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'FrontCasterR', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'UtilityDrawer', prop: 'position', axis: 'z', values: [0, 0.18, 0.18, 0] },
    ]),
  ];
}

/** HB-14: Elevated Pool Lifeguard Chair */
export function buildPoolLifeguardChair(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveBathC('pool-lifeguard-chair', p, rawParams, 'coastal-resort');
  const footrest = resolved.footrest !== false;

  // 4 flared marine-white architectural legs grounded on brass floor shoes
  for (const s of [-1, 1]) {
    hCyl(root, [s * 0.39, 0.024, 0.48], 0.036, 0.044, 0.048, m.accent, hd, 12, 6);
    hCyl(root, [s * 0.39, 0.024, -0.44], 0.036, 0.044, 0.048, m.accent, hd, 12, 6);
    hStrut(root, [s * 0.39, 0.03, 0.48], [s * 0.33, 1.48, 0.24], 0.028, m.primary, hd);
    hStrut(root, [s * 0.39, 0.03, -0.44], [s * 0.33, 1.48, -0.26], 0.028, m.primary, hd);
    // Side horizontal & diagonal tie braces
    hStrut(root, [s * 0.38, 0.38, 0.42], [s * 0.38, 0.38, -0.39], 0.020, m.primary, hd);
    hStrut(root, [s * 0.36, 0.92, 0.33], [s * 0.36, 0.92, -0.32], 0.020, m.primary, hd);
    hStrut(root, [s * 0.34, 1.44, 0.25], [s * 0.34, 1.44, -0.26], 0.024, m.primary, hd);
  }
  // Rear cross-braces & 4 angled front slatted teak ladder rungs
  hStrut(root, [-0.38, 0.42, -0.39], [0.38, 0.42, -0.39], 0.020, m.primary, hd);
  hStrut(root, [-0.36, 0.98, -0.32], [0.36, 0.98, -0.32], 0.020, m.primary, hd);
  for (let i = 0; i < 4; i++) {
    const t = (i + 1) / 5;
    const ly = 0.04 + t * 1.40;
    const lz = 0.48 - t * 0.24;
    const lw = 0.76 - t * 0.11;
    hBox(root, [0, ly, lz], [lw, 0.036, 0.11], m.woodLight, hd, 0.008);
  }
  if (footrest) {
    hBox(root, [0, 1.10, 0.42], [0.68, 0.036, 0.20], m.woodLight, hd, 0.008);
    for (const s of [-1, 1]) {
      hStrut(root, [s * 0.34, 0.92, 0.33], [s * 0.32, 1.10, 0.48], 0.016, m.accent, hd);
    }
  }

  // Elevated contoured slatted teak observer seat, slanted backrest, wide armrests & canopy stanchions
  hBox(root, [0, 1.47, 0.0], [0.68, 0.056, 0.56], m.woodLight, hd, 0.012);
  const back = hBox(root, [0, 1.72, -0.25], [0.66, 0.46, 0.052], m.woodLight, hd, 0.012);
  back.rotation.x = -0.14;
  for (const s of [-1, 1]) {
    hBox(root, [s * 0.34, 1.58, 0.20], [0.044, 0.20, 0.048], m.primary, hd, 0.006);
    hBox(root, [s * 0.34, 1.58, -0.22], [0.044, 0.20, 0.048], m.primary, hd, 0.006);
    hBox(root, [s * 0.36, 1.69, 0.02], [0.11, 0.042, 0.58], m.woodLight, hd, 0.01);
    hCyl(root, [s * 0.33, 1.88, -0.28], 0.018, 0.020, 0.80, m.accent, hd, 12, 6);
  }
  if (detail) {
    hCyl(root, [0.36, 1.716, 0.22], 0.038, 0.038, 0.014, m.accent, hd, 12, 6);
    hBox(root, [0, 1.72, -0.284], [0.58, 0.028, 0.02], m.accent, hd, 0.004);
  }

  // Rigged tilting overhead architectural fabric sun canopy
  const canopy = createHingeOnFrame(root, 'SunCanopy', localFrame({ x: 0, y: 2.26, z: -0.28 }), {
    axis: 'x',
    range: [-24, 20],
  }).group;
  hCyl(canopy, [0, 0, 0], 0.016, 0.016, 0.72, m.accent, hd, 10, 6).rotation.z = Math.PI / 2;
  hBox(canopy, [0, 0.032, 0.34], [0.91, 0.034, 0.85], m.fabric, hd, 0.01);
  for (const sx of [-0.47, 0.47]) {
    hBox(canopy, [sx, 0.032, 0.34], [0.034, 0.064, 0.92], m.accent, hd, 0.006);
  }
  hBox(canopy, [0, 0.032, 0.78], [0.96, 0.064, 0.034], m.accent, hd, 0.006);
  mergeStaticParts(canopy, { tone: 0.2, seed: 1402 });

  // Detachable contoured poolside rescue torpedo buoy mounted on right-side brass brackets
  const buoy = group(root, 'RescueBuoy', [0.44, 1.12, 0.02]);
  hBox(buoy, [-0.04, 0.16, 0], [0.10, 0.024, 0.04], m.accent, hd, 0.004);
  hBox(buoy, [-0.04, -0.16, 0], [0.10, 0.024, 0.04], m.accent, hd, 0.004);
  hSphere(buoy, [0.03, 0, 0], [0.11, 0.62, 0.14], m.fabric, hd);
  if (detail) {
    hCyl(buoy, [0.03, 0.12, 0], 0.056, 0.056, 0.03, m.accent, hd, 12, 6);
    hCyl(buoy, [0.03, -0.12, 0], 0.056, 0.056, 0.03, m.accent, hd, 12, 6);
  }
  mergeStaticParts(buoy, { tone: 0.22, seed: 1403 });

  finalizeHotelModel(root, ['SunCanopy', 'RescueBuoy'], tone, 1401);
  root.animations = [
    makeClip(root, 'Canopy Shade', 3.0, [
      { node: 'SunCanopy', prop: 'rotation', axis: 'x', values: [0, -20, 16, 0] },
    ]),
  ];
}

/** HB-15: Teak & Brass Poolside Shower */
export function buildPoolsideRinseShower(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveBathC('poolside-rinse-shower', p, rawParams, 'coastal-resort');
  const footWash = resolved.footWash !== false;

  // Grounded 0.92 x 0.92 m slatted teakwood square duckboard floor deck
  hBox(root, [0, 0.022, 0], [0.92, 0.044, 0.92], m.woodDark, hd, 0.008);
  hBox(root, [0, 0.046, 0], [0.90, 0.016, 0.90], m.accent, hd, 0.004);
  for (let i = 0; i < 8; i++) {
    const z = -0.385 + i * 0.11;
    hBox(root, [0, 0.056, z], [0.86, 0.026, 0.088], m.primary, hd, 0.006);
  }

  // Tall brushed-brass curved outdoor shower column & optional lower foot-wash tap
  const cz = -0.34;
  hCyl(root, [0, 0.086, cz], 0.082, 0.098, 0.042, m.accent, hd, 18, 8);
  hCyl(root, [0, 1.04, cz], 0.034, 0.036, 1.92, m.accent, hd, 16, 8);
  const archPts: Point[] = [
    [0, 1.98, cz],
    [0, 2.18, cz + 0.08],
    [0, 2.22, cz + 0.28],
    [0, 2.18, 0.06],
    [0, 2.11, 0.12],
  ];
  hTubePath(root, archPts, 0.022, m.accent, hd);
  // Valve escutcheon collar
  hCyl(root, [0, 1.12, cz + 0.044], 0.036, 0.042, 0.048, m.accent, hd, 14, 7).rotation.x = Math.PI / 2;
  if (footWash) {
    hCyl(root, [0, 0.38, cz + 0.065], 0.014, 0.016, 0.10, m.accent, hd, 10, 6).rotation.x = Math.PI / 2;
    hCyl(root, [0, 0.355, cz + 0.11], 0.013, 0.011, 0.048, m.accent, hd, 10, 6);
    if (detail) {
      hBox(root, [0, 0.42, cz + 0.065], [0.068, 0.014, 0.018], m.accent, hd, 0.003);
    }
  }

  // Rigged brushed-brass mixing valve lever (rotate Z)
  const valve = createHingeOnFrame(root, 'ShowerValve', localFrame({ x: 0, y: 1.12, z: cz + 0.078 }), {
    axis: 'z',
    range: [-65, 65],
  }).group;
  hCyl(valve, [0, 0, -0.01], 0.022, 0.024, 0.032, m.accent, hd, 12, 6).rotation.x = Math.PI / 2;
  hCyl(valve, [0, 0.058, 0.006], 0.009, 0.013, 0.115, m.accent, hd, 10, 6);
  hSphere(valve, [0, 0.115, 0.006], 0.022, m.accent, hd);
  mergeStaticParts(valve, { tone: 0.14, seed: 1502 });

  // Rigged tilting wide brushed-brass rain shower rose (rotate X)
  const head = createHingeOnFrame(root, 'ShowerHead', localFrame({ x: 0, y: 2.10, z: 0.12 }), {
    axis: 'x',
    range: [-24, 24],
  }).group;
  hSphere(head, [0, 0.01, 0], 0.044, m.accent, hd);
  hCyl(head, [0, -0.026, 0], 0.038, 0.138, 0.046, m.accent, hd, 20, 10);
  hCyl(head, [0, -0.052, 0], 0.128, 0.128, 0.012, m.chrome, hd, 18, 8);
  mergeStaticParts(head, { tone: 0.14, seed: 1503 });

  // Detachable clamp-on teak & brass soap caddy tray on shower column
  const soap = group(root, 'SoapDishTray', [0.13, 0.96, cz + 0.015]);
  hBox(soap, [-0.10, 0, -0.015], [0.14, 0.034, 0.078], m.accent, hd, 0.006);
  hBox(soap, [0.02, 0, 0], [0.19, 0.024, 0.13], m.woodLight, hd, 0.006);
  hBox(soap, [-0.02, 0.028, 0.01], [0.075, 0.028, 0.052], m.linen, hd, 0.008);
  hCyl(soap, [0.065, 0.075, -0.01], 0.022, 0.024, 0.125, m.glass, hd, 10, 6);
  if (detail) {
    hCyl(soap, [0.065, 0.145, -0.01], 0.010, 0.012, 0.022, m.accent, hd, 8, 5);
  }
  mergeStaticParts(soap, { tone: 0.2, seed: 1504 });

  finalizeHotelModel(root, ['ShowerValve', 'ShowerHead', 'SoapDishTray'], tone, 1501);
  root.animations = [
    makeClip(root, 'Rinse Shower', 3.0, [
      { node: 'ShowerValve', prop: 'rotation', axis: 'z', values: [0, -52, 52, 0] },
      { node: 'ShowerHead', prop: 'rotation', axis: 'x', values: [0, 18, -16, 0] },
    ]),
  ];
}

/** HB-16: Gym Weight Bench & Dumbbell Rack */
export function buildDumbbellRackWeightBench(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveBathC('dumbbell-rack-weight-bench', p, rawParams, 'boutique-slate');
  const legRoller = resolved.legRoller !== false;

  // Grounded matte-rubber gym floor mat uniting bench & dumbbell rack into 1 watertight connected component
  hBox(root, [0, 0.012, 0], [1.74, 0.024, 1.36], m.metalDark, hd, 0.008);
  hBox(root, [0, 0.026, -0.64], [1.66, 0.008, 0.036], m.accent, hd, 0.002);
  hBox(root, [0, 0.026, 0.64], [1.66, 0.008, 0.036], m.accent, hd, 0.002);

  // Left: adjustable steel & stitched leather gym workout bench (x = -0.34)
  const bx = -0.34;
  for (const lz of [-0.48, 0.48]) {
    hBox(root, [bx, 0.056, lz], [0.54, 0.062, 0.072], m.primary, hd, 0.01);
    hBox(root, [bx, 0.21, lz], [0.072, 0.30, 0.072], m.primary, hd, 0.01);
  }
  hBox(root, [bx, 0.335, 0], [0.084, 0.076, 1.04], m.primary, hd, 0.01);
  hBox(root, [bx, 0.376, -0.18], [0.044, 0.028, 0.56], m.accent, hd, 0.004);
  // Fixed front padded seat cushion
  hBox(root, [bx, 0.425, 0.34], [0.34, 0.088, 0.38], m.leather, hd, 0.022);
  if (detail) {
    hBox(root, [bx, 0.385, 0.34], [0.352, 0.014, 0.392], m.accent, hd, 0.003);
  }
  if (legRoller) {
    hBox(root, [bx, 0.22, 0.55], [0.055, 0.26, 0.055], m.primary, hd, 0.008);
    hCyl(root, [bx, 0.24, 0.58], 0.052, 0.052, 0.46, m.leather, hd, 14, 7).rotation.z = Math.PI / 2;
    for (const sx of [-0.235, 0.235]) {
      hCyl(root, [bx + sx, 0.24, 0.58], 0.036, 0.036, 0.02, m.accent, hd, 10, 6).rotation.z = Math.PI / 2;
    }
  }

  // Rigged inclining workout BenchBackrest (+X lifts -Z backrest cleanly from flat to incline)
  const back = createHingeOnFrame(root, 'BenchBackrest', localFrame({ x: bx, y: 0.38, z: 0.11 }), {
    axis: 'x',
    range: [0, 58],
  }).group;
  hCyl(back, [0, 0, 0], 0.018, 0.018, 0.22, m.accent, hd, 10, 6).rotation.z = Math.PI / 2;
  hBox(back, [0, 0.006, -0.40], [0.28, 0.028, 0.74], m.primary, hd, 0.006);
  hBox(back, [0, 0.054, -0.40], [0.34, 0.086, 0.78], m.leather, hd, 0.022);
  if (detail) {
    hBox(back, [0, 0.016, -0.40], [0.352, 0.014, 0.792], m.accent, hd, 0.003);
  }
  mergeStaticParts(back, { tone: 0.18, seed: 1602 });

  // Right: compact two-tier steel & brass dumbbell rack (x = +0.52)
  const rx = 0.52;
  for (const rz of [-0.42, 0.42]) {
    hBox(root, [rx, 0.05, rz], [0.46, 0.056, 0.068], m.primary, hd, 0.01);
    hStrut(root, [rx - 0.14, 0.06, rz], [rx - 0.06, 0.68, rz], 0.030, m.primary, hd);
    hStrut(root, [rx + 0.16, 0.06, rz], [rx + 0.06, 0.68, rz], 0.030, m.primary, hd);
  }
  for (const [ty, tx] of [[0.30, rx - 0.02], [0.60, rx + 0.02]] as const) {
    hBox(root, [tx, ty, 0], [0.32, 0.034, 0.90], m.primary, hd, 0.008);
    hBox(root, [tx - 0.165, ty + 0.022, 0], [0.022, 0.036, 0.90], m.accent, hd, 0.004);
  }

  // Detachable graded set of 6 hexagonal iron dumbbells with machined brass knurled grips
  const dbs = group(root, 'DumbbellSet', [0, 0, 0]);
  const addDumbbell = (x: number, y: number, z: number, headR: number, span: number) => {
    hCyl(dbs, [x, y, z], 0.017, 0.017, span, m.accent, hd, 12, 6).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
      hCyl(dbs, [x + s * (span * 0.5), y, z], headR, headR, 0.055, m.metalDark, hd, 6, 6).rotation.z = Math.PI / 2;
      if (detail) {
        hCyl(dbs, [x + s * (span * 0.5 + 0.03), y, z], headR * 0.52, headR * 0.52, 0.012, m.accent, hd, 6, 6).rotation.z = Math.PI / 2;
      }
    }
  };
  for (let i = 0; i < 3; i++) {
    const dz = -0.28 + i * 0.28;
    addDumbbell(rx - 0.02, 0.375, dz, 0.072 - i * 0.005, 0.22);
    addDumbbell(rx + 0.02, 0.665, dz, 0.056 - i * 0.004, 0.20);
  }
  mergeStaticParts(dbs, { tone: 0.16, seed: 1603 });

  finalizeHotelModel(root, ['BenchBackrest', 'DumbbellSet'], tone, 1601);
  root.animations = [
    makeClip(root, 'Bench Incline', 3.0, [
      { node: 'BenchBackrest', prop: 'rotation', axis: 'x', values: [0, 50, 50, 0] },
    ]),
  ];
}
