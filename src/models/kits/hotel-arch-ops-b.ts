import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { matteMaterial } from '../kit-materials';
import { mergeStaticParts } from '../merge-static';
import { box, group, mesh, type Finish, type Point } from '../parts';
import { hotelArchitectureOpsMeta } from '../expansion/meta/hotel-architecture-ops';
import {
  addSwivelCaster, finalizeHotelModel, hBox, hCyl, hSphere, hStrut, hotelMaterials, makeClip, type HotelMaterials,
} from './hotel-grammar';

function resolveOps(id: string, p: Finish, rawParams: ModelParamValues | undefined, defaultCw: string, accentMetal = true) {
  const meta = hotelArchitectureOpsMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = hotelMaterials(p, cw, meta?.primary ?? '#4e3525', meta?.accent ?? '#a88a50', accentMetal, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** Grounded rotating vehicle wheel with static axle bridge & hubcap. */
function addVehicleWheel(parent: T.Object3D, name: string, x: number, r: number, z: number, w: number, m: HotelMaterials, hd: boolean): void {
  const sign = x >= 0 ? 1 : -1;
  hCyl(parent, [x - sign * (w * 0.62), r, z], 0.036, 0.036, w * 1.1, m.metalDark, hd, 10, 6).rotation.z = Math.PI * 0.5;
  const pivot = createHingeOnFrame(parent, name, localFrame({ x, y: r, z }), { axis: 'x', range: [0, 360] }).group;
  hCyl(pivot, [0, 0, 0], r, r, w, m.metalDark, hd, 20, 10).rotation.z = Math.PI * 0.5;
  hCyl(pivot, [0, 0, 0], r * 0.62, r * 0.62, w + 0.018, m.chrome, hd, 16, 8).rotation.z = Math.PI * 0.5;
  hCyl(pivot, [0, 0, 0], r * 0.28, r * 0.28, w + 0.034, m.accent, hd, 12, 6).rotation.z = Math.PI * 0.5;
}

/** Watertight extruded hollow ring along Z (used for washer porthole bezel, drum, and door). */
function addHollowRingZ(parent: T.Object3D, pos: Point, outerR: number, innerR: number, depth: number, mat: T.Material, hd: boolean): T.Mesh {
  const segs = hd ? 28 : 12;
  const shape = new T.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new T.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: segs });
  geo.translate(0, 0, -depth * 0.5);
  return mesh(parent, geo, mat, pos);
}

/** HO-05: Resort Electric Shuttle Cart */
export function buildCanopyElectricGolfCart(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveOps('canopy-electric-golf-cart', p, rawParams, 'coastal-resort', true);
  const rearRack = resolved.rearRack !== false;

  addVehicleWheel(root, 'FrontWheelL', -0.60, 0.22, 0.86, 0.17, m, hd);
  addVehicleWheel(root, 'FrontWheelR', 0.60, 0.22, 0.86, 0.17, m, hd);
  addVehicleWheel(root, 'RearWheelL', -0.60, 0.22, -0.82, 0.17, m, hd);
  addVehicleWheel(root, 'RearWheelR', 0.60, 0.22, -0.82, 0.17, m, hd);

  hBox(root, [0, 0.28, 0.02], [0.84, 0.12, 2.38], m.metalDark, hd, 0.014);
  hBox(root, [0, 0.34, 0.02], [1.24, 0.06, 1.12], m.metalDark, hd, 0.012);
  hBox(root, [0, 0.33, 1.24], [1.26, 0.065, 0.08], m.accent, hd, 0.012);
  hBox(root, [0, 0.33, -1.20], [1.26, 0.065, 0.08], m.accent, hd, 0.012);
  hBox(root, [0, 0.66, 0.88], [1.24, 0.36, 0.72], m.primary, hd, 0.028);
  hBox(root, [0, 0.54, -0.66], [1.24, 0.24, 1.06], m.primary, hd, 0.022);
  for (const sx of [-0.42, 0.42]) hBox(root, [sx, 0.68, 1.242], [0.22, 0.10, 0.024], m.glow, hd, 0.008);
  box(root, [0, 0.64, 1.242], [0.52, 0.16, 0.022], m.metalDark);
  if (detail) {
    for (const gy of [0.59, 0.64, 0.69]) box(root, [0, gy, 1.254], [0.48, 0.018, 0.018], m.accent);
    for (const sx of [-0.42, 0.42]) box(root, [sx, 0.56, -1.195], [0.20, 0.07, 0.022], m.fabric);
  }

  hBox(root, [0, 0.86, 0.58], [1.18, 0.14, 0.24], m.metalDark, hd, 0.014);
  for (const sx of [-0.56, 0.56]) hStrut(root, [sx, 0.82, 0.60], [sx, 1.72, 0.44], 0.022, m.metalDark, hd);
  box(root, [0, 1.29, 0.52], [1.08, 0.80, 0.024], m.glass).rotation.x = -0.175;
  box(root, [0, 1.70, 0.44], [1.14, 0.04, 0.04], m.metalDark);

  for (const [sz, backZ] of [[0.14, -0.02], [-0.44, -0.60], [-0.94, -0.74]] as const) {
    hBox(root, [0, 0.72, sz], [1.14, 0.12, 0.42], m.linen, hd, 0.024);
    hBox(root, [0, 0.98, backZ], [1.12, 0.34, 0.11], m.linen, hd, 0.024);
    for (const sx of [-0.57, 0.57]) {
      box(root, [sx, 0.72, sz], [0.036, 0.14, 0.36], m.accent);
      if (detail) hStrut(root, [sx, 0.78, sz + 0.14], [sx, 0.94, backZ], 0.014, m.accent, hd);
    }
  }
  box(root, [0, 0.52, 0.14], [1.04, 0.32, 0.38], m.primary);
  if (rearRack) {
    hBox(root, [0, 0.46, -1.22], [1.08, 0.05, 0.26], m.woodDark, hd, 0.008);
    box(root, [0, 0.55, -1.34], [1.08, 0.024, 0.024], m.accent);
    for (const sx of [-0.52, 0.52]) box(root, [sx, 0.51, -1.24], [0.024, 0.12, 0.24], m.accent);
  }

  hCyl(root, [-0.28, 0.90, 0.52], 0.026, 0.032, 0.20, m.metalDark, hd, 10, 6).rotation.x = Math.PI * 0.5;
  const steer = createHingeOnFrame(root, 'SteeringWheel', localFrame({ x: -0.28, y: 0.90, z: 0.41 }), {
    axis: 'z',
    range: [-120, 120],
  }).group;
  mesh(steer, new T.TorusGeometry(0.145, 0.02, hd ? 12 : 6, hd ? 22 : 10), m.leather, [0, 0, 0]);
  hCyl(steer, [0, 0, 0], 0.042, 0.042, 0.038, m.accent, hd, 10, 6).rotation.x = Math.PI * 0.5;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + Math.PI * 0.5;
    box(steer, [Math.cos(a) * 0.072, Math.sin(a) * 0.072, 0], [0.13, 0.022, 0.018], m.accent).rotation.z = a;
  }
  mergeStaticParts(steer, { tone: 0.15, seed: 1502 });

  const canopy = group(root, 'RoofCanopy', [0, 0, 0]);
  for (const sx of [-0.56, 0.56]) {
    hCyl(canopy, [sx, 1.24, -0.04], 0.02, 0.022, 0.98, m.accent, hd, 10, 6);
    hCyl(canopy, [sx, 1.24, -1.04], 0.02, 0.022, 0.98, m.accent, hd, 10, 6);
  }
  hBox(canopy, [0, 1.76, -0.28], [1.28, 0.09, 1.98], m.linen, hd, 0.024);
  hBox(canopy, [0, 1.72, -0.28], [1.32, 0.042, 2.02], m.accent, hd, 0.01);
  mergeStaticParts(canopy, { tone: 0.18, seed: 1503 });

  finalizeHotelModel(root, ['SteeringWheel', 'FrontWheelL', 'FrontWheelR', 'RearWheelL', 'RearWheelR', 'RoofCanopy'], tone, 1501);
  root.animations = [
    makeClip(root, 'Resort Shuttle Cruise', 3.2, [
      { node: 'FrontWheelL', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'FrontWheelR', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'RearWheelL', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'RearWheelR', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'SteeringWheel', prop: 'rotation', axis: 'z', values: [0, 48, -48, 0] },
    ]),
  ];
}

/** HO-06: Executive Shuttle Van */
export function buildExecutiveShuttleMinibus(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveOps('executive-shuttle-minibus', p, rawParams, 'boutique-slate', true);
  const privacy = resolved.privacyGlass !== false;
  const tailMat = matteMaterial('#a43434', 0.45);
  const tintWin = matteMaterial('#232c34', 0.36);

  addVehicleWheel(root, 'FrontWheelL', -0.81, 0.32, 1.34, 0.22, m, hd);
  addVehicleWheel(root, 'FrontWheelR', 0.81, 0.32, 1.34, 0.22, m, hd);
  addVehicleWheel(root, 'RearWheelL', -0.81, 0.32, -1.24, 0.22, m, hd);
  addVehicleWheel(root, 'RearWheelR', 0.81, 0.32, -1.24, 0.22, m, hd);

  hBox(root, [0, 0.42, 0.02], [1.24, 0.24, 4.10], m.metalDark, hd, 0.016);
  hBox(root, [0, 0.50, 0.05], [1.80, 0.32, 1.72], m.primary, hd, 0.02);
  hBox(root, [0, 0.50, 1.92], [1.80, 0.32, 0.38], m.primary, hd, 0.02);
  hBox(root, [0, 0.50, -1.86], [1.80, 0.32, 0.46], m.primary, hd, 0.02);
  hBox(root, [0, 0.40, 2.09], [1.84, 0.16, 0.14], m.metalDark, hd, 0.018);
  hBox(root, [0, 0.40, -2.07], [1.84, 0.16, 0.14], m.metalDark, hd, 0.018);

  hBox(root, [0, 1.38, -0.26], [1.82, 1.36, 3.64], m.primary, hd, 0.045);
  hBox(root, [0, 0.96, 1.80], [1.78, 0.58, 0.62], m.primary, hd, 0.036);
  // Champagne waist trim (rear strip stops cleanly between taillights -> zero Z-fight!)
  box(root, [0, 0.98, 2.115], [1.74, 0.06, 0.03], m.accent);
  box(root, [0, 0.98, -2.085], [1.06, 0.06, 0.03], m.accent);
  box(root, [-0.916, 0.98, -0.26], [0.024, 0.06, 3.56], m.accent);
  box(root, [0.918, 0.98, -0.24], [0.028, 0.055, 2.50], m.accent);

  box(root, [0, 0.74, 2.115], [0.94, 0.30, 0.028], m.metalDark);
  box(root, [0, 0.74, 2.126], [0.98, 0.032, 0.022], m.accent);
  for (const sx of [-0.66, 0.66]) {
    box(root, [sx, 0.84, 2.115], [0.30, 0.14, 0.028], m.glow);
    box(root, [sx, 0.88, -2.088], [0.22, 0.30, 0.032], tailMat);
  }
  hBox(root, [0, 1.56, 1.62], [1.62, 0.66, 0.06], tintWin, hd, 0.012).rotation.x = -0.34;
  box(root, [0, 1.56, -2.085], [1.46, 0.56, 0.026], tintWin);

  if (privacy) {
    box(root, [-0.915, 1.56, -0.24], [0.026, 0.56, 3.16], tintWin);
    box(root, [0.915, 1.56, -1.16], [0.026, 0.56, 1.34], tintWin);
    box(root, [0.915, 1.56, 1.06], [0.026, 0.56, 0.62], tintWin);
    if (detail) {
      for (const mz of [-1.22, -0.34, 0.54]) box(root, [-0.928, 1.56, mz], [0.018, 0.56, 0.055], m.primary);
      for (const sx of [-0.98, 0.98]) box(root, [sx, 1.32, 1.38], [0.14, 0.16, 0.10], m.metalDark);
    }
  }

  const sideDoor = group(root, 'SidePassengerDoor', [0.928, 1.32, 0.28]);
  hBox(sideDoor, [0, 0, 0], [0.038, 1.18, 0.86], m.primary, hd, 0.01);
  box(sideDoor, [0.016, 0.24, 0], [0.018, 0.52, 0.74], tintWin);
  box(sideDoor, [0.018, -0.34, 0], [0.018, 0.058, 0.82], m.accent);
  hBox(sideDoor, [0.028, -0.14, 0.28], [0.022, 0.04, 0.16], m.accent, hd, 0.005);
  mergeStaticParts(sideDoor, { tone: 0.15, seed: 1602 });

  // Detachable roof luggage rack (mounting feet sit strictly below horizontal rails -> zero coplanar sides!)
  const rack = group(root, 'RoofLuggageRack', [0, 2.06, -0.36]);
  for (const sx of [-0.66, 0.66]) {
    box(rack, [sx, 0.125, 0], [0.045, 0.042, 2.52], m.accent);
    for (const sz of [-1.14, 0, 1.14]) box(rack, [sx, 0.052, sz], [0.068, 0.104, 0.072], m.metalDark);
  }
  for (const sz of [-1.14, -0.38, 0.38, 1.14]) box(rack, [0, 0.122, sz], [1.30, 0.030, 0.045], m.accent);
  mergeStaticParts(rack, { tone: 0.18, seed: 1603 });

  finalizeHotelModel(root, ['SidePassengerDoor', 'FrontWheelL', 'FrontWheelR', 'RearWheelL', 'RearWheelR', 'RoofLuggageRack'], tone, 1601);
  root.animations = [
    makeClip(root, 'Shuttle Curbside Arrival', 3.4, [
      { node: 'FrontWheelL', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'FrontWheelR', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'RearWheelL', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'RearWheelR', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'SidePassengerDoor', prop: 'position', axis: 'z', values: [0, -0.80, -0.80, 0] },
    ]),
  ];
}

/** HO-07: Housekeeping Service Cart */
export function buildHotelLinenTrolley(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveOps('hotel-linen-trolley', p, rawParams, 'grand-heritage', true);
  const bottles = resolved.amenityBottles !== false;

  addSwivelCaster(root, -0.42, 0.21, 0.16, 0.068, m, hd, 'FrontLeftWheel');
  addSwivelCaster(root, 0.42, 0.21, 0.16, 0.068, m, hd, 'FrontRightWheel');
  addSwivelCaster(root, -0.42, -0.21, 0.16, 0.068, m, hd);
  addSwivelCaster(root, 0.42, -0.21, 0.16, 0.068, m, hd);

  hBox(root, [0, 0.185, 0], [1.06, 0.055, 0.60], m.metalDark, hd, 0.014);
  hBox(root, [0, 0.63, -0.245], [0.96, 0.84, 0.048], m.primary, hd, 0.008);
  for (const sx of [-0.46, 0.46]) {
    hBox(root, [sx, 0.63, 0], [0.05, 0.84, 0.52], m.primary, hd, 0.008);
    // Corner brass guard posts offset cleanly proud of panels
    for (const sz of [-0.278, 0.272]) hCyl(root, [sx * 1.07, 0.63, sz], 0.018, 0.018, 0.86, m.accent, hd, 8, 5);
  }
  for (const sy of [0.22, 0.50, 0.78, 1.04]) hBox(root, [0, sy, 0], [0.94, 0.036, 0.50], m.woodLight, hd, 0.006);
  for (const sy of [0.24, 0.52, 0.80]) {
    for (const sx of [-0.23, 0.23]) {
      for (let k = 0; k < 3; k++) {
        hBox(root, [sx, sy + 0.035 + k * 0.064, 0.02], [0.36, 0.054, 0.38], k % 2 === 0 ? m.linen : m.marble, hd, 0.012);
      }
    }
  }
  // Top caddy rim walls inset cleanly inside top shelf outer edge & seated atop y = 1.058
  for (const [cx, cz, cw, cd] of [[0, -0.23, 0.90, 0.026], [0, 0.23, 0.90, 0.026], [-0.442, 0, 0.026, 0.46], [0.442, 0, 0.026, 0.46]] as const) {
    box(root, [cx, 1.108, cz], [cw, 0.10, cd], m.accent);
  }
  if (bottles && detail) {
    for (const bx of [-0.30, -0.14, 0.04, 0.22, 0.34]) {
      hCyl(root, [bx, 1.10, 0], 0.026, 0.028, 0.085, m.chrome, hd, 8, 5);
      hCyl(root, [bx, 1.148, 0], 0.012, 0.012, 0.022, m.accent, hd, 6, 4);
    }
  }

  const lid = createHingeOnFrame(root, 'TopCaddyLid', localFrame({ x: 0, y: 1.16, z: -0.24 }), {
    axis: 'x',
    range: [-78, 0],
  }).group;
  hBox(lid, [0, 0.018, 0.24], [0.94, 0.032, 0.49], m.primary, hd, 0.008);
  hBox(lid, [0, 0.038, 0.44], [0.22, 0.022, 0.028], m.accent, hd, 0.005);
  mergeStaticParts(lid, { tone: 0.18, seed: 1702 });

  const bags = group(root, 'LaundryBags', [0, 0, 0]);
  for (const s of [-1, 1]) {
    box(bags, [s * 0.59, 0.96, 0], [0.24, 0.028, 0.44], m.accent);
    box(bags, [s * 0.59, 0.24, 0], [0.22, 0.028, 0.42], m.accent);
    hBox(bags, [s * 0.59, 0.60, 0], [0.21, 0.68, 0.38], m.fabric, hd, 0.022);
  }
  mergeStaticParts(bags, { tone: 0.22, seed: 1703 });

  finalizeHotelModel(root, ['FrontLeftWheel', 'FrontRightWheel', 'TopCaddyLid', 'LaundryBags'], tone, 1701);
  root.animations = [
    makeClip(root, 'Housekeeping Rounds', 3.2, [
      { node: 'FrontLeftWheel', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'FrontRightWheel', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'TopCaddyLid', prop: 'rotation', axis: 'x', values: [0, -68, -68, 0] },
    ]),
  ];
}

/** HO-08: Canvas Rolling Linen Hamper */
export function buildRollingLaundryHamper(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveOps('rolling-laundry-hamper', p, rawParams, 'coastal-resort', true);
  const brassRim = resolved.brassRim !== false;

  addSwivelCaster(root, -0.39, 0.23, 0.16, 0.068, m, hd, 'FrontLeftWheel');
  addSwivelCaster(root, 0.39, 0.23, 0.16, 0.068, m, hd, 'FrontRightWheel');
  addSwivelCaster(root, -0.39, -0.23, 0.16, 0.068, m, hd);
  addSwivelCaster(root, 0.39, -0.23, 0.16, 0.068, m, hd);

  hBox(root, [0, 0.18, 0], [1.02, 0.048, 0.64], m.woodDark, hd, 0.012);
  hBox(root, [0, 0.50, -0.29], [0.96, 0.60, 0.04], m.primary, hd, 0.01);
  for (const sx of [-0.47, 0.47]) hBox(root, [sx, 0.50, 0], [0.04, 0.60, 0.60], m.primary, hd, 0.01);
  hBox(root, [0, 0.36, 0.29], [0.92, 0.32, 0.04], m.primary, hd, 0.01);
  for (const sx of [-0.495, 0.495]) {
    for (const sz of [-0.31, 0.31]) hCyl(root, [sx, 0.50, sz], 0.018, 0.018, 0.64, m.accent, hd, 8, 5);
    if (detail) {
      hStrut(root, [sx, 0.22, -0.29], [sx, 0.78, 0.29], 0.014, m.accent, hd);
      hStrut(root, [sx, 0.22, 0.29], [sx, 0.78, -0.29], 0.014, m.accent, hd);
    }
  }
  if (brassRim) {
    box(root, [0, 0.81, -0.31], [1.02, 0.032, 0.032], m.accent);
    for (const sx of [-0.495, 0.495]) box(root, [sx, 0.81, 0], [0.032, 0.032, 0.64], m.accent);
  }

  const flap = createHingeOnFrame(root, 'HingedFlap', localFrame({ x: 0, y: 0.52, z: 0.295 }), {
    axis: 'x',
    range: [0, 82],
  }).group;
  hBox(flap, [0, 0.145, 0], [0.91, 0.28, 0.036], m.primary, hd, 0.008);
  hBox(flap, [0, 0.285, 0], [0.93, 0.03, 0.044], m.accent, hd, 0.006);
  mergeStaticParts(flap, { tone: 0.16, seed: 1802 });

  const bundle = group(root, 'LinenBundle', [0, 0.20, 0]);
  hBox(bundle, [0, 0.22, 0], [0.84, 0.44, 0.50], m.linen, hd, 0.035);
  hBox(bundle, [-0.18, 0.50, -0.02], [0.42, 0.16, 0.42], m.marble, hd, 0.03);
  hBox(bundle, [0.22, 0.52, 0.02], [0.36, 0.18, 0.38], m.linen, hd, 0.03);
  hCyl(bundle, [0, 0.62, -0.04], 0.085, 0.085, 0.46, m.linen, hd, 14, 7).rotation.z = Math.PI * 0.5;
  mergeStaticParts(bundle, { tone: 0.22, seed: 1803 });

  finalizeHotelModel(root, ['FrontLeftWheel', 'FrontRightWheel', 'HingedFlap', 'LinenBundle'], tone, 1801);
  root.animations = [
    makeClip(root, 'Laundry Unload', 3.0, [
      { node: 'HingedFlap', prop: 'rotation', axis: 'x', values: [0, 74, 74, 0] },
      { node: 'FrontLeftWheel', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'FrontRightWheel', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
    ]),
  ];
}

/** HO-09: Commercial Front-Load Washer (true hollow drum cavity -> zero solid collision!) */
export function buildCommercialFrontLoadWasher(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveOps('commercial-front-load-washer', p, rawParams, 'boutique-slate', true);
  const panel = resolved.digitalPanel !== false;

  hBox(root, [0, 0.07, 0], [0.90, 0.14, 0.90], m.metalDark, hd, 0.012);
  hBox(root, [0, 0.19, 0], [0.92, 0.10, 0.92], m.primary, hd, 0.01);
  hBox(root, [0, 0.76, -0.38], [0.92, 1.06, 0.16], m.primary, hd, 0.012);
  for (const sx of [-0.40, 0.40]) hBox(root, [sx, 0.76, 0.04], [0.12, 1.06, 0.84], m.primary, hd, 0.012);
  hBox(root, [0, 1.12, 0.04], [0.92, 0.32, 0.84], m.primary, hd, 0.014);
  box(root, [0, 0.24, 0.43], [0.70, 0.12, 0.06], m.primary);
  box(root, [0, 0.95, 0.43], [0.70, 0.08, 0.06], m.primary);
  for (const sx of [-0.36, 0.36]) box(root, [sx, 0.60, 0.43], [0.08, 0.66, 0.06], m.primary);
  addHollowRingZ(root, [0, 0.60, 0.43], 0.34, 0.27, 0.064, m.chrome, hd);

  hBox(root, [-0.26, 1.12, 0.465], [0.26, 0.14, 0.032], m.chrome, hd, 0.008);
  if (panel) {
    box(root, [0.16, 1.12, 0.466], [0.46, 0.16, 0.024], m.metalDark);
    hCyl(root, [0.04, 1.12, 0.486], 0.042, 0.046, 0.032, m.accent, hd, 12, 6).rotation.x = Math.PI * 0.5;
    if (detail) {
      box(root, [0.24, 1.14, 0.482], [0.22, 0.055, 0.014], m.glow);
      for (const bx of [0.16, 0.24, 0.32]) hCyl(root, [bx, 1.08, 0.482], 0.014, 0.014, 0.014, m.accent, hd, 8, 5).rotation.x = Math.PI * 0.5;
    }
  }

  const drum = createHingeOnFrame(root, 'InnerDrum', localFrame({ x: 0, y: 0.60, z: 0.04 }), {
    axis: 'z',
    range: [0, 360],
  }).group;
  hCyl(drum, [0, 0, -0.32], 0.055, 0.055, 0.14, m.metalDark, hd, 10, 6).rotation.x = Math.PI * 0.5;
  hCyl(drum, [0, 0, -0.25], 0.28, 0.28, 0.04, m.chrome, hd, 18, 10).rotation.x = Math.PI * 0.5;
  addHollowRingZ(drum, [0, 0, 0.02], 0.285, 0.25, 0.52, m.chrome, hd);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    box(drum, [Math.cos(a) * 0.225, Math.sin(a) * 0.225, 0.02], [0.055, 0.045, 0.46], m.accent).rotation.z = a;
  }
  mergeStaticParts(drum, { tone: 0.14, seed: 1902 });

  const door = createHingeOnFrame(root, 'WasherDoor', localFrame({ x: -0.31, y: 0.60, z: 0.472 }), {
    axis: 'y',
    range: [-108, 0],
  }).group;
  addHollowRingZ(door, [0.31, 0, 0.025], 0.30, 0.20, 0.05, m.accent, hd);
  hCyl(door, [0.31, 0, 0.032], 0.205, 0.205, 0.03, m.glass, hd, 16, 8).rotation.x = Math.PI * 0.5;
  hBox(door, [0.58, 0, 0.06], [0.04, 0.18, 0.034], m.chrome, hd, 0.008);
  mergeStaticParts(door, { tone: 0.15, seed: 1903 });

  const caddy = group(root, 'DetergentCaddy', [0.16, 1.28, -0.04]);
  hBox(caddy, [0, 0.02, 0], [0.42, 0.04, 0.30], m.accent, hd, 0.008);
  hBox(caddy, [-0.10, 0.14, 0], [0.13, 0.20, 0.11], m.linen, hd, 0.014);
  hCyl(caddy, [-0.10, 0.255, 0], 0.028, 0.028, 0.035, m.accent, hd, 8, 5);
  hCyl(caddy, [0.10, 0.12, 0.02], 0.055, 0.06, 0.16, m.fabric, hd, 12, 6);
  mergeStaticParts(caddy, { tone: 0.2, seed: 1904 });

  finalizeHotelModel(root, ['WasherDoor', 'InnerDrum', 'DetergentCaddy'], tone, 1901);
  root.animations = [
    makeClip(root, 'Commercial Spin Cycle', 3.4, [
      { node: 'InnerDrum', prop: 'rotation', axis: 'z', values: [0, 180, 360] },
      { node: 'WasherDoor', prop: 'rotation', axis: 'y', values: [0, -88, -88, 0] },
    ]),
  ];
}

/** HO-10: Folding Rollaway Cot Bed */
export function buildFoldingRollawayBed(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveOps('folding-rollaway-bed', p, rawParams, 'grand-heritage', true);
  const headboard = resolved.headboard !== false;

  addSwivelCaster(root, -0.44, 0.16, 0.16, 0.068, m, hd, 'CasterL');
  addSwivelCaster(root, 0.44, 0.16, 0.16, 0.068, m, hd, 'CasterR');
  addSwivelCaster(root, -0.44, -0.16, 0.16, 0.068, m, hd);
  addSwivelCaster(root, 0.44, -0.16, 0.16, 0.068, m, hd);
  hBox(root, [0, 0.19, 0], [0.96, 0.055, 0.42], m.primary, hd, 0.01);
  for (const sx of [-0.46, 0.46]) {
    box(root, [sx, 0.36, 0], [0.045, 0.36, 0.12], m.accent);
    hCyl(root, [sx, 0.17, -0.82], 0.022, 0.022, 0.34, m.metalDark, hd, 8, 5);
  }
  box(root, [0, 0.04, -0.82], [0.94, 0.036, 0.036], m.metalDark);

  hBox(root, [0, 0.35, -0.49], [0.98, 0.06, 0.94], m.metalDark, hd, 0.01);
  hBox(root, [0, 0.46, -0.48], [0.94, 0.16, 0.90], m.linen, hd, 0.03);
  if (headboard) {
    hBox(root, [0, 0.56, -0.96], [1.02, 0.44, 0.06], m.primary, hd, 0.016);
    hBox(root, [0, 0.79, -0.96], [1.04, 0.038, 0.072], m.accent, hd, 0.008);
  }
  if (detail) {
    for (const tz of [-0.72, -0.48, -0.24]) {
      for (const tx of [-0.26, 0.26]) hSphere(root, [tx, 0.545, tz], [0.04, 0.018, 0.04], m.accent, hd);
    }
  }

  const foot = createHingeOnFrame(root, 'FoldFootSection', localFrame({ x: 0, y: 0.54, z: 0 }), {
    axis: 'x',
    range: [-82, 0],
  }).group;
  hBox(foot, [0, -0.08, 0.48], [0.94, 0.16, 0.90], m.linen, hd, 0.03);
  hBox(foot, [0, -0.19, 0.49], [0.98, 0.06, 0.94], m.metalDark, hd, 0.01);
  for (const sx of [-0.46, 0.46]) hCyl(foot, [sx, -0.37, 0.80], 0.022, 0.022, 0.34, m.metalDark, hd, 8, 5);
  box(foot, [0, -0.50, 0.80], [0.94, 0.036, 0.036], m.metalDark);
  hBox(foot, [0, -0.08, 0.945], [0.96, 0.055, 0.03], m.accent, hd, 0.008);
  mergeStaticParts(foot, { tone: 0.18, seed: 2002 });

  const pillow = group(root, 'CotPillow', [0, 0.54, -0.72]);
  hBox(pillow, [0, 0.065, 0], [0.64, 0.13, 0.34], m.marble, hd, 0.045);
  hBox(pillow, [0, 0.025, 0.44], [0.95, 0.05, 0.28], m.fabric, hd, 0.014);
  mergeStaticParts(pillow, { tone: 0.2, seed: 2003 });

  finalizeHotelModel(root, ['FoldFootSection', 'CasterL', 'CasterR', 'CotPillow'], tone, 2001);
  root.animations = [
    makeClip(root, 'Rollaway Cot Fold', 3.4, [
      { node: 'FoldFootSection', prop: 'rotation', axis: 'x', values: [0, -76, -76, 0] },
      { node: 'CasterL', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
      { node: 'CasterR', prop: 'rotation', axis: 'x', values: [0, 180, 360] },
    ]),
  ];
}
