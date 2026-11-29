import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, mesh, type Finish, type Point } from '../parts';
import { hotelDiningEventsMeta } from '../expansion/meta/hotel-dining-events';
import {
  addFramedDoor,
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
} from './hotel-grammar';

function resolveDining(
  id: string,
  p: Finish,
  rawParams?: ModelParamValues,
  defaultCw = 'grand-heritage',
  accentMetal = true,
) {
  const meta = hotelDiningEventsMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = hotelMaterials(p, cw, meta?.primary ?? '#4e3525', meta?.accent ?? '#a88a50', accentMetal, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

function addLathe(
  parent: T.Object3D,
  pos: Point,
  pts: readonly [number, number][],
  mat: T.Material,
  hd: boolean,
  segHd = 26,
  segStd = 10,
): T.Mesh {
  const geo = new T.LatheGeometry(
    pts.map(([r, y]) => new T.Vector2(r, y)),
    hd ? segHd : segStd,
  );
  geo.computeVertexNormals();
  return mesh(parent, geo, mat, pos);
}

/** HD-12: Afternoon Tea & Pastry Table */
export function buildTieredPastryTeaTable(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveDining('tiered-pastry-tea-table', p, rawParams, 'coastal-resort');
  const rim = resolved.scallopedRim !== false;

  // Grounded flared satin-brass parlor pedestal + round honed-travertine tabletop
  hCyl(root, [0, 0.024, 0], 0.255, 0.275, 0.048, m.accent, hd, 26, 10);
  hCyl(root, [0, 0.068, 0], 0.145, 0.22, 0.052, m.accent, hd, 22, 10);
  hCyl(root, [0, 0.39, 0], 0.044, 0.058, 0.62, m.accent, hd, 18, 8);
  hCyl(root, [0, 0.70, 0], 0.16, 0.058, 0.055, m.accent, hd, 18, 8);
  if (detail) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      hCyl(root, [Math.cos(a) * 0.052, 0.39, Math.sin(a) * 0.052], 0.009, 0.011, 0.56, m.accent, hd, 6, 4);
    }
  }

  hCyl(root, [0, 0.725, 0], 0.435, 0.415, 0.024, m.accent, hd, 28, 12);
  hCyl(root, [0, 0.75, 0], 0.43, 0.43, 0.042, m.primary, hd, 28, 12);
  if (rim) {
    hArcSlab(root, {
      yBottom: 0.77,
      height: 0.022,
      innerR: 0.412,
      outerR: 0.436,
      startAngle: 0,
      endAngle: Math.PI * 2,
      mat: m.accent,
      hd,
      bevel: 0.005,
      segs: hd ? 28 : 12,
    });
  }

  // Rigged rotating three-tier porcelain & brass pastry stand centered cleanly at [0, 0.771, 0]
  const stand = createHingeOnFrame(root, 'PastryTierStand', localFrame({ x: 0, y: 0.771, z: 0 }), {
    axis: 'y',
    range: [0, 360],
  }).group;
  hCyl(stand, [0, 0.02, 0], 0.07, 0.085, 0.04, m.accent, hd, 16, 8);
  hCyl(stand, [0, 0.21, 0], 0.014, 0.018, 0.38, m.accent, hd, 12, 6);
  // Top sculpted brass carry ring finial
  hArcSlab(stand, {
    yBottom: 0.40,
    height: 0.016,
    innerR: 0.022,
    outerR: 0.036,
    startAngle: 0,
    endAngle: Math.PI * 2,
    mat: m.accent,
    hd,
    bevel: 0.003,
    segs: hd ? 16 : 8,
  });
  const tiers: [number, number][] = [[0.08, 0.165], [0.21, 0.128], [0.335, 0.092]];
  const treatMats = [m.fabric, m.woodLight, m.foliage, m.marble];
  for (let t = 0; t < tiers.length; t++) {
    const tier = tiers[t];
    if (!tier) continue;
    const [ty, tr] = tier;
    hCyl(stand, [0, ty, 0], tr, tr * 0.88, 0.018, m.linen, hd, 22, 10);
    hCyl(stand, [0, ty - 0.012, 0], tr * 0.45, tr * 0.32, 0.012, m.accent, hd, 14, 7);
    if (detail) {
      const nTreats = 5 - t;
      for (let k = 0; k < nTreats; k++) {
        const a = (k * Math.PI * 2) / nTreats + t * 0.4;
        const rPos = tr * 0.60;
        const mat = treatMats[(t + k) % treatMats.length] ?? m.fabric;
        hSphere(stand, [Math.cos(a) * rPos, ty + 0.024, Math.sin(a) * rPos], [0.038, 0.028, 0.038], mat, hd);
      }
    }
  }
  mergeStaticParts(stand, { tone: 0.2, seed: 3202 });

  // Detachable porcelain afternoon TeaService arranged cleanly around outer tabletop ring
  const tea = group(root, 'TeaService', [0, 0.771, 0]);
  // Porcelain teapot with curved brass handle & spout
  hSphere(tea, [0.25, 0.068, 0.12], [0.13, 0.125, 0.13], m.linen, hd);
  hCyl(tea, [0.25, 0.01, 0.12], 0.048, 0.052, 0.02, m.accent, hd, 14, 7);
  hSphere(tea, [0.25, 0.135, 0.12], 0.026, m.accent, hd);
  hStrut(tea, [0.20, 0.065, 0.12], [0.15, 0.11, 0.12], 0.011, m.linen, hd);
  hTubePath(tea, [[0.30, 0.10, 0.12], [0.35, 0.08, 0.12], [0.34, 0.035, 0.12], [0.30, 0.038, 0.12]], 0.008, m.accent, hd);
  // Twin teacups on saucers + lidded sugar bowl
  for (const [cx, cz] of [[-0.25, 0.14], [-0.23, -0.17]] as const) {
    hCyl(tea, [cx, 0.008, cz], 0.062, 0.05, 0.014, m.linen, hd, 16, 8);
    hCyl(tea, [cx, 0.042, cz], 0.038, 0.028, 0.056, m.linen, hd, 14, 7);
    if (detail) hCyl(tea, [cx, 0.075, cz], 0.04, 0.04, 0.01, m.accent, hd, 14, 7);
  }
  hSphere(tea, [0.23, 0.045, -0.16], [0.082, 0.075, 0.082], m.linen, hd);
  hSphere(tea, [0.23, 0.088, -0.16], 0.02, m.accent, hd);
  mergeStaticParts(tea, { tone: 0.2, seed: 3203 });

  finalizeHotelModel(root, ['PastryTierStand', 'TeaService'], tone, 3201);
  root.animations = [
    makeClip(root, 'Tea Stand Spin', 3.8, [
      { node: 'PastryTierStand', prop: 'rotation', axis: 'y', values: [0, 180, 360] },
    ]),
  ];
}

/** HD-13: Modular Event Stage Riser */
export function buildModularEventStageRiser(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveDining('modular-event-stage-riser', p, rawParams, 'grand-heritage');
  const pleated = resolved.pleatedSkirt !== false;

  // Grounded carpeted hardwood stage deck (2.40 x 0.56 x 1.80 m) with watertight base & brass front nosing
  hBox(root, [-0.18, 0.26, 0], [2.36, 0.52, 1.76], m.woodDark, hd, 0.012);
  hBox(root, [-0.18, 0.54, 0], [2.38, 0.044, 1.78], m.primary, hd, 0.01);
  hBox(root, [-0.18, 0.545, 0.90], [2.42, 0.038, 0.026], m.accent, hd, 0.006);
  // Draped pleated velvet valance skirting along front & left flank
  hBox(root, [-0.18, 0.26, 0.892], [2.38, 0.51, 0.02], m.primary, hd, 0.006);
  hBox(root, [-1.372, 0.26, 0], [0.02, 0.51, 1.78], m.primary, hd, 0.006);
  if (pleated && detail) {
    const pleats = hd ? 20 : 10;
    for (let i = 0; i < pleats; i++) {
      const px = -1.30 + (i * 2.24) / (pleats - 1);
      box(root, [px, 0.26, 0.91], [0.042, 0.50, 0.016], m.primary);
    }
    const sidePleats = hd ? 14 : 7;
    for (let i = 0; i < sidePleats; i++) {
      const pz = -0.80 + (i * 1.60) / (sidePleats - 1);
      box(root, [-1.39, 0.26, pz], [0.016, 0.50, 0.042], m.primary);
    }
  }

  // Integrated 2-step side stairs attached solidly on right stage cheek (x = 1.00..1.52)
  hBox(root, [1.11, 0.19, 0], [0.32, 0.38, 0.94], m.woodDark, hd, 0.008);
  hBox(root, [1.125, 0.388, 0], [0.25, 0.022, 0.92], m.primary, hd, 0.005);
  hBox(root, [1.264, 0.388, 0], [0.028, 0.026, 0.94], m.accent, hd, 0.004);
  hBox(root, [1.38, 0.095, 0], [0.26, 0.19, 0.94], m.woodDark, hd, 0.008);
  hBox(root, [1.375, 0.198, 0], [0.23, 0.022, 0.92], m.primary, hd, 0.005);
  hBox(root, [1.504, 0.198, 0], [0.028, 0.026, 0.94], m.accent, hd, 0.004);

  // Twin rigged front-edge architectural brass floor footlight fixtures
  const addSpotlight = (name: string, sx: number, seed: number) => {
    hBox(root, [sx, 0.572, 0.80], [0.18, 0.022, 0.12], m.metalDark, hd, 0.004);
    for (const dx of [-0.075, 0.075]) {
      hBox(root, [sx + dx, 0.625, 0.80], [0.018, 0.10, 0.036], m.accent, hd, 0.003);
    }
    const spot = createHingeOnFrame(root, name, localFrame({ x: sx, y: 0.66, z: 0.80 }), {
      axis: 'x',
      range: [-32, 24],
    }).group;
    const body = hCyl(spot, [0, 0, 0], 0.056, 0.048, 0.14, m.metalDark, hd, 16, 8);
    body.rotation.x = Math.PI / 2;
    const collar = hCyl(spot, [0, 0, -0.068], 0.062, 0.058, 0.022, m.accent, hd, 16, 8);
    collar.rotation.x = Math.PI / 2;
    const lens = hCyl(spot, [0, 0, -0.078], 0.048, 0.048, 0.01, m.glow, hd, 14, 8);
    lens.rotation.x = Math.PI / 2;
    mergeStaticParts(spot, { tone: 0.16, seed });
  };
  addSpotlight('StageSpotlightL', -0.78, 3302);
  addSpotlight('StageSpotlightR', 0.42, 3303);

  // Detachable tubular satin-brass side step handrails rising smoothly up to y = 1.16 m
  const rail = group(root, 'StepHandrail', [0, 0, 0]);
  for (const sz of [-0.43, 0.43]) {
    hCyl(rail, [1.44, 0.48, sz], 0.016, 0.018, 0.58, m.accent, hd, 10, 6);
    hCyl(rail, [1.14, 0.68, sz], 0.016, 0.018, 0.62, m.accent, hd, 10, 6);
    hCyl(rail, [0.92, 0.85, sz], 0.016, 0.018, 0.62, m.accent, hd, 10, 6);
    hTubePath(rail, [[1.48, 0.74, sz], [1.44, 0.77, sz], [1.14, 0.99, sz], [0.92, 1.15, sz], [0.84, 1.15, sz]], 0.018, m.accent, hd);
  }
  mergeStaticParts(rail, { tone: 0.16, seed: 3304 });

  finalizeHotelModel(root, ['StageSpotlightL', 'StageSpotlightR', 'StepHandrail'], tone, 3301);
  root.animations = [
    makeClip(root, 'Stage Footlights', 3.2, [
      { node: 'StageSpotlightL', prop: 'rotation', axis: 'x', values: [0, -26, 18, 0] },
      { node: 'StageSpotlightR', prop: 'rotation', axis: 'x', values: [0, 18, -26, 0] },
    ]),
  ];
}

/** HD-14: Pyramid Outdoor Patio Heater */
export function buildPyramidPatioHeater(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveDining('pyramid-patio-heater', p, rawParams, 'boutique-slate');
  const glowOn = resolved.flameGlow !== false;

  // Grounded weighted square plinth + tapered architectural 4-sided pyramid base cabinet
  hBox(root, [0, 0.03, 0], [0.64, 0.06, 0.64], m.metalDark, hd, 0.012);
  hBox(root, [0, 0.072, 0], [0.58, 0.028, 0.58], m.accent, hd, 0.008);
  const frustum = hCyl(root, [0, 0.49, 0], 0.28, 0.39, 0.82, m.primary, hd, 4, 4);
  frustum.rotation.y = Math.PI / 4;
  // Crisp upright front brass door surround bezel + waist burner deck
  hBox(root, [0, 0.45, 0.245], [0.38, 0.68, 0.06], m.metalDark, hd, 0.008);
  hBox(root, [0, 0.925, 0], [0.46, 0.056, 0.46], m.accent, hd, 0.01);

  // 4 tapered structural corner posts + quartz glass flame column + inner glowing flame
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    hStrut(root, [sx * 0.185, 0.94, sz * 0.185], [sx * 0.105, 2.06, sz * 0.105], 0.016, m.primary, hd);
  }
  hCyl(root, [0, 1.50, 0], 0.062, 0.062, 1.12, m.glass, hd, 18, 8);
  hCyl(root, [0, 0.985, 0], 0.088, 0.095, 0.065, m.accent, hd, 16, 8);
  hCyl(root, [0, 2.03, 0], 0.085, 0.078, 0.065, m.accent, hd, 16, 8);
  if (glowOn) {
    hCyl(root, [0, 1.46, 0], 0.022, 0.042, 0.92, m.glow, hd, 14, 7);
  }
  if (detail) {
    for (const [ry, half] of [[1.20, 0.165], [1.48, 0.146], [1.76, 0.128]] as const) {
      hStrut(root, [-half, ry, half], [half, ry, half], 0.008, m.accent, hd);
      hStrut(root, [-half, ry, -half], [half, ry, -half], 0.008, m.accent, hd);
      hStrut(root, [-half, ry, -half], [-half, ry, half], 0.008, m.accent, hd);
      hStrut(root, [half, ry, -half], [half, ry, half], 0.008, m.accent, hd);
    }
  }

  // Rigged hinged propane TankAccessDoor swinging cleanly outward (+Z)
  const door = createHingeOnFrame(root, 'TankAccessDoor', localFrame({ x: -0.17, y: 0.45, z: 0.285 }), {
    axis: 'y',
    range: [-92, 0],
  }).group;
  addFramedDoor(door, {
    width: 0.34,
    height: 0.62,
    thickness: 0.024,
    side: 1,
    frameMat: m.primary,
    panelMat: m.metalDark,
    pullMat: m.accent,
    hd,
    detail,
  });
  mergeStaticParts(door, { tone: 0.18, seed: 3402 });

  // Detachable wide square pyramidal satin-brass ReflectorHood crowning the heater
  const hood = group(root, 'ReflectorHood', [0, 2.05, 0]);
  const canopy = hCyl(hood, [0, 0.085, 0], 0.14, 0.47, 0.16, m.accent, hd, 4, 4);
  canopy.rotation.y = Math.PI / 4;
  hBox(hood, [0, 0.185, 0], [0.22, 0.042, 0.22], m.metalDark, hd, 0.008);
  hSphere(hood, [0, 0.22, 0], 0.048, m.accent, hd);
  mergeStaticParts(hood, { tone: 0.16, seed: 3403 });

  finalizeHotelModel(root, ['TankAccessDoor', 'ReflectorHood'], tone, 3401);
  root.animations = [
    makeClip(root, 'Tank Service', 2.8, [
      { node: 'TankAccessDoor', prop: 'rotation', axis: 'y', values: [0, -80, -80, 0] },
    ]),
  ];
}

/** HD-15: Rolling AV Conference Cart */
export function buildRollingAvProjectorCart(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveDining('rolling-av-projector-cart', p, rawParams, 'boutique-slate');
  const tray = resolved.cableTray !== false;

  // 4 grounded swivel casters + 4 vertical brushed-brass corner tubular uprights
  for (const [cx, cz] of [[-0.29, -0.21], [0.29, -0.21], [-0.29, 0.21], [0.29, 0.21]] as const) {
    addSwivelCaster(root, cx, cz, 0.145, 0.048, m, hd);
    hCyl(root, [cx, 0.555, cz], 0.017, 0.017, 0.82, m.accent, hd, 12, 6);
  }

  // Lower, middle & top matte-slate steel decks + lower rack-mount AV amplifier unit
  hBox(root, [0, 0.155, 0], [0.70, 0.036, 0.54], m.primary, hd, 0.008);
  hBox(root, [0, 0.54, 0], [0.70, 0.036, 0.54], m.primary, hd, 0.008);
  hBox(root, [0, 0.96, 0], [0.76, 0.042, 0.58], m.primary, hd, 0.01);
  // Rear curved brass push bar + top deck perimeter retainer rail
  hTubePath(root, [[-0.29, 0.96, -0.24], [-0.29, 1.04, -0.33], [0.29, 1.04, -0.33], [0.29, 0.96, -0.24]], 0.014, m.accent, hd);
  for (const sx of [-0.36, 0.36]) hStrut(root, [sx, 0.995, -0.26], [sx, 0.995, 0.26], 0.009, m.accent, hd);

  // Rack-mount AV amplifier & matrix switcher resting solidly on lower deck
  hBox(root, [0, 0.275, 0], [0.54, 0.20, 0.42], m.metalDark, hd, 0.01);
  if (detail) {
    hBox(root, [-0.14, 0.31, 0.218], [0.16, 0.042, 0.01], m.glow, hd, 0.003);
    for (const kx of [0.06, 0.14, 0.21]) {
      hCyl(root, [kx, 0.31, 0.222], 0.018, 0.018, 0.018, m.accent, hd, 10, 6).rotation.x = Math.PI / 2;
    }
  }
  if (tray) {
    hBox(root, [0, 0.68, -0.29], [0.52, 0.10, 0.10], m.accent, hd, 0.006);
  }

  // Rigged pull-out presenter LaptopShelf (+Z slide, anchored deep inside cart frame)
  const shelf = group(root, 'LaptopShelf', [0, 0.78, 0.02]);
  hBox(shelf, [0, 0, 0], [0.56, 0.028, 0.46], m.woodDark, hd, 0.006);
  hBox(shelf, [0, 0, 0.236], [0.58, 0.038, 0.02], m.accent, hd, 0.005);
  if (detail) {
    hBox(shelf, [0, 0.025, 0.02], [0.34, 0.02, 0.24], m.metalDark, hd, 0.004);
    hBox(shelf, [0, 0.037, 0.02], [0.30, 0.006, 0.20], m.chrome, hd, 0.002);
  }
  mergeStaticParts(shelf, { tone: 0.18, seed: 3502 });

  // Detachable PresentationProjector on top deck housing the rigged tilting ProjectorLens
  const proj = group(root, 'PresentationProjector', [0, 0.981, 0]);
  hBox(proj, [0, 0.072, 0], [0.40, 0.14, 0.34], m.linen, hd, 0.016);
  hBox(proj, [0, 0.146, -0.02], [0.32, 0.014, 0.24], m.metalDark, hd, 0.005);
  if (detail) {
    for (const s of [-1, 1]) {
      for (let i = -2; i <= 2; i++) {
        hBox(proj, [s * 0.206, 0.072, i * 0.045], [0.01, 0.08, 0.018], m.accent, hd, 0.002);
      }
    }
  }
  const lens = createHingeOnFrame(proj, 'ProjectorLens', localFrame({ x: 0.06, y: 0.074, z: 0.168 }), {
    axis: 'x',
    range: [-16, 16],
  }).group;
  const barrel = hCyl(lens, [0, 0, 0.032], 0.048, 0.052, 0.072, m.metalDark, hd, 18, 8);
  barrel.rotation.x = Math.PI / 2;
  const ring = hCyl(lens, [0, 0, 0.054], 0.054, 0.054, 0.018, m.accent, hd, 18, 8);
  ring.rotation.x = Math.PI / 2;
  const optic = hCyl(lens, [0, 0, 0.072], 0.038, 0.038, 0.012, m.glass, hd, 16, 8);
  optic.rotation.x = Math.PI / 2;
  mergeStaticParts(lens, { tone: 0.15, seed: 3504 });
  mergeStaticParts(proj, { preserveNames: new Set(['ProjectorLens']), tone: 0.18, seed: 3503 });

  finalizeHotelModel(root, ['LaptopShelf', 'PresentationProjector', 'ProjectorLens'], tone, 3501);
  root.animations = [
    makeClip(root, 'AV Presentation Setup', 3.2, [
      { node: 'LaptopShelf', prop: 'position', axis: 'z', values: [0, 0.20, 0.20, 0] },
      { node: 'ProjectorLens', prop: 'rotation', axis: 'x', values: [0, -14, 12, 0] },
    ]),
  ];
}

/** HD-16: Fluted Champagne Cooler Stand */
export function buildChampagneBucketStand(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveDining('champagne-bucket-stand', p, rawParams, 'grand-heritage');
  const fluted = resolved.flutedColumn !== false;

  // Weighted round travertine & brass floor pedestal (base diameter 0.56 m > 0.52 m studio scale)
  hCyl(root, [0, 0.016, 0], 0.28, 0.285, 0.032, m.accent, hd, 28, 12);
  hCyl(root, [0, 0.064, 0], 0.26, 0.272, 0.068, m.primary, hd, 28, 12);
  hCyl(root, [0, 0.122, 0], 0.115, 0.18, 0.052, m.accent, hd, 22, 10);
  hCyl(root, [0, 0.445, 0], 0.044, 0.058, 0.62, m.accent, hd, 18, 8);
  hCyl(root, [0, 0.76, 0], 0.125, 0.056, 0.068, m.accent, hd, 20, 10);
  if (fluted && detail) {
    const ribs = hd ? 12 : 6;
    for (let i = 0; i < ribs; i++) {
      const a = (i * Math.PI * 2) / ribs;
      hStrut(
        root,
        [Math.cos(a) * 0.058, 0.15, Math.sin(a) * 0.058],
        [Math.cos(a) * 0.045, 0.73, Math.sin(a) * 0.045],
        0.008,
        m.accent,
        hd,
      );
    }
  }

  // Hollow concave brushed-silver ice bucket with watertight thick rim & brass side ring handles
  addLathe(
    root,
    [0, 0.775, 0],
    [
      [0.001, 0],
      [0.114, 0],
      [0.132, 0.045],
      [0.158, 0.16],
      [0.172, 0.222],
      [0.164, 0.232],
      [0.148, 0.222],
      [0.128, 0.13],
      [0.102, 0.042],
      [0.001, 0.036],
    ],
    m.chrome,
    hd,
    28,
    12,
  );
  for (const s of [-1, 1]) {
    hSphere(root, [s * 0.158, 0.92, 0], 0.032, m.accent, hd);
    const ring = hArcSlab(root, {
      yBottom: -0.008,
      height: 0.016,
      innerR: 0.024,
      outerR: 0.038,
      startAngle: 0,
      endAngle: Math.PI * 2,
      mat: m.accent,
      hd,
      bevel: 0.003,
      segs: hd ? 16 : 8,
    });
    ring.position.set(s * 0.174, 0.885, 0);
    ring.rotation.z = Math.PI / 2;
  }

  // Rigged satin-brass IceTongs draped across the bucket rim rocking cleanly
  const tongs = createHingeOnFrame(root, 'IceTongs', localFrame({ x: 0.158, y: 1.008, z: 0 }), {
    axis: 'z',
    range: [-26, 26],
  }).group;
  hTubePath(tongs, [[-0.038, -0.07, -0.018], [-0.018, 0.014, -0.012], [0.005, 0.018, 0], [0.025, 0.008, 0.012], [0.042, -0.08, 0.018]], 0.007, m.accent, hd);
  mergeStaticParts(tongs, { tone: 0.15, seed: 3602 });

  // Detachable ChampagneBottle & faceted ice-cube mound nested inside the hollow cooler bucket
  const bottleG = group(root, 'ChampagneBottle', [0, 0.812, 0]);
  hCyl(bottleG, [0, 0.065, 0], 0.132, 0.10, 0.13, m.glass, hd, 16, 8);
  if (detail) {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const cube = hBox(bottleG, [Math.cos(a) * 0.072, 0.135 + (i % 2) * 0.012, Math.sin(a) * 0.072], [0.042, 0.036, 0.042], m.linen, hd, 0.006);
      cube.rotation.set(0.3 * i, 0.5 * i, 0.2 * i);
    }
  }
  const bottle = group(bottleG, '', [-0.015, 0.16, 0.01]);
  bottle.rotation.z = 0.24;
  hCyl(bottle, [0, -0.04, 0], 0.044, 0.046, 0.18, m.foliage, hd, 16, 8);
  hCyl(bottle, [0, 0.085, 0], 0.018, 0.044, 0.08, m.foliage, hd, 16, 8);
  hCyl(bottle, [0, 0.155, 0], 0.016, 0.019, 0.075, m.accent, hd, 14, 7);
  hSphere(bottle, [0, 0.20, 0], [0.036, 0.028, 0.036], m.accent, hd);
  mergeStaticParts(bottleG, { tone: 0.22, seed: 3603 });

  finalizeHotelModel(root, ['IceTongs', 'ChampagneBottle'], tone, 3601);
  root.animations = [
    makeClip(root, 'Tableside Pour', 2.8, [
      { node: 'IceTongs', prop: 'rotation', axis: 'z', values: [0, 22, -18, 0] },
    ]),
  ];
}
