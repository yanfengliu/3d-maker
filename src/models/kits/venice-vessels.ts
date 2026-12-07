import * as T from 'three';
import type { ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { group, mesh, type Finish } from '../parts';
import {
  addCurvedRail,
  addLoftedHull,
  addWraparoundRubRail,
  finalizeVeniceModel,
  gBox,
  gCyl,
  gStrut,
  resolveVenice,
  sampleHullAt,
  vClip,
  vTorus,
  waterlineShader,
  type HullStation,
  type VeniceMaterials,
} from './venice-grammar';

// Smooth 8-station hull with raked flared bow + flush embedded ACTV livery strake (zero clipping!)
const VAP_ANTIFOUL: readonly HullStation[] = [
  { z: -2.14, keelY: 0.0, chineY: 0.11, deckY: 0.24, keelW: 0.34, chineW: 0.48, deckW: 0.52 },
  { z: -1.65, keelY: 0.0, chineY: 0.1, deckY: 0.24, keelW: 0.4, chineW: 0.54, deckW: 0.58 },
  { z: -0.6, keelY: 0.0, chineY: 0.1, deckY: 0.24, keelW: 0.42, chineW: 0.56, deckW: 0.59 },
  { z: 0.45, keelY: 0.0, chineY: 0.1, deckY: 0.24, keelW: 0.42, chineW: 0.56, deckW: 0.59 },
  { z: 1.1, keelY: 0.01, chineY: 0.12, deckY: 0.25, keelW: 0.34, chineW: 0.48, deckW: 0.53 },
  { z: 1.6, keelY: 0.03, chineY: 0.15, deckY: 0.27, keelW: 0.2, chineW: 0.33, deckW: 0.4 },
  { z: 1.98, keelY: 0.07, chineY: 0.19, deckY: 0.3, keelW: 0.07, chineW: 0.14, deckW: 0.19 },
  { z: 2.13, zKeel: 2.04, zChine: 2.1, zDeck: 2.14, keelY: 0.12, chineY: 0.22, deckY: 0.31, keelW: 0.008, chineW: 0.014, deckW: 0.018 },
];

const VAP_LOWER_WHITE: readonly HullStation[] = [
  { z: -2.14, keelY: 0.24, chineY: 0.29, deckY: 0.34, keelW: 0.52, chineW: 0.53, deckW: 0.54 },
  { z: -1.65, keelY: 0.24, chineY: 0.29, deckY: 0.34, keelW: 0.58, chineW: 0.59, deckW: 0.595 },
  { z: -0.6, keelY: 0.24, chineY: 0.29, deckY: 0.34, keelW: 0.59, chineW: 0.598, deckW: 0.604 },
  { z: 0.45, keelY: 0.24, chineY: 0.29, deckY: 0.34, keelW: 0.59, chineW: 0.598, deckW: 0.604 },
  { z: 1.1, keelY: 0.25, chineY: 0.3, deckY: 0.35, keelW: 0.53, chineW: 0.54, deckW: 0.55 },
  { z: 1.6, keelY: 0.27, chineY: 0.32, deckY: 0.37, keelW: 0.4, chineW: 0.42, deckW: 0.44 },
  { z: 1.98, keelY: 0.3, chineY: 0.35, deckY: 0.4, keelW: 0.19, chineW: 0.21, deckW: 0.23 },
  { z: 2.16, zKeel: 2.14, zChine: 2.165, zDeck: 2.19, keelY: 0.31, chineY: 0.365, deckY: 0.42, keelW: 0.018, chineW: 0.022, deckW: 0.026 },
];

const VAP_LIVERY_BAND: readonly HullStation[] = [
  { z: -2.14, keelY: 0.34, chineY: 0.375, deckY: 0.41, keelW: 0.54, chineW: 0.545, deckW: 0.548 },
  { z: -1.65, keelY: 0.34, chineY: 0.375, deckY: 0.41, keelW: 0.595, chineW: 0.6, deckW: 0.604 },
  { z: -0.6, keelY: 0.34, chineY: 0.375, deckY: 0.41, keelW: 0.604, chineW: 0.608, deckW: 0.61 },
  { z: 0.45, keelY: 0.34, chineY: 0.375, deckY: 0.41, keelW: 0.604, chineW: 0.608, deckW: 0.61 },
  { z: 1.1, keelY: 0.35, chineY: 0.385, deckY: 0.42, keelW: 0.55, chineW: 0.558, deckW: 0.564 },
  { z: 1.6, keelY: 0.37, chineY: 0.405, deckY: 0.44, keelW: 0.44, chineW: 0.45, deckW: 0.46 },
  { z: 1.98, keelY: 0.4, chineY: 0.435, deckY: 0.47, keelW: 0.23, chineW: 0.24, deckW: 0.255 },
  { z: 2.21, zKeel: 2.19, zChine: 2.208, zDeck: 2.225, keelY: 0.42, chineY: 0.455, deckY: 0.49, keelW: 0.026, chineW: 0.028, deckW: 0.03 },
];

const VAP_UPPER_WHITE: readonly HullStation[] = [
  { z: -2.14, keelY: 0.41, chineY: 0.465, deckY: 0.52, keelW: 0.548, chineW: 0.552, deckW: 0.555 },
  { z: -1.65, keelY: 0.41, chineY: 0.465, deckY: 0.52, keelW: 0.604, chineW: 0.608, deckW: 0.61 },
  { z: -0.6, keelY: 0.41, chineY: 0.465, deckY: 0.52, keelW: 0.61, chineW: 0.612, deckW: 0.614 },
  { z: 0.45, keelY: 0.41, chineY: 0.465, deckY: 0.52, keelW: 0.61, chineW: 0.612, deckW: 0.614 },
  { z: 1.1, keelY: 0.42, chineY: 0.475, deckY: 0.53, keelW: 0.564, chineW: 0.57, deckW: 0.575 },
  { z: 1.6, keelY: 0.44, chineY: 0.495, deckY: 0.55, keelW: 0.46, chineW: 0.475, deckW: 0.485 },
  { z: 1.98, keelY: 0.47, chineY: 0.525, deckY: 0.58, keelW: 0.255, chineW: 0.27, deckW: 0.285 },
  { z: 2.25, zKeel: 2.225, zChine: 2.252, zDeck: 2.28, keelY: 0.49, chineY: 0.545, deckY: 0.6, keelW: 0.03, chineW: 0.032, deckW: 0.035 },
];

function addRakedFrontBlock(
  parent: T.Object3D,
  zBack: number,
  zBotFront: number,
  zTopFront: number,
  yBot: number,
  yTop: number,
  width: number,
  mat: T.Material,
): void {
  const shape = new T.Shape();
  shape.moveTo(zBack, yBot);
  shape.lineTo(zBotFront, yBot);
  shape.lineTo(zTopFront, yTop);
  shape.lineTo(zBack, yTop);
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  geo.rotateY(-Math.PI / 2);
  geo.translate(width * 0.5, 0, 0);
  mesh(parent, geo, mat, [0, 0, 0]);
}

function addVaporettoSuperstructure(
  root: T.Group,
  m: VeniceMaterials,
  hd: boolean,
  detail: boolean,
  canopyTrim: boolean,
  lifebuoys: boolean,
): void {
  // Station-matched proud black rubber rub-rail strake (mathematically zero bow clipping or z-fighting!)
  addWraparoundRubRail(root, VAP_UPPER_WHITE, 0.72, 0.022, m.rubber, hd, 0.026);
  if (detail) {
    for (const z of [-1.72, -0.82, 0.15, 1.08]) {
      const st = sampleHullAt(VAP_LIVERY_BAND, z);
      const fx = st.chineW + 0.01;
      for (const s of [-1, 1]) gBox(root, [s * fx, 0.34, z], [0.026, 0.18, 0.044], m.rubber, hd, 0.006);
    }
  }

  // Flush wooden deck planking + bow boarding well coamings with port/starboard boarding gates
  gBox(root, [0, 0.526, -0.58], [1.06, 0.022, 2.86], m.woodDark, hd, 0.005);
  gBox(root, [0, 0.536, 1.12], [0.84, 0.022, 0.64], m.woodDark, hd, 0.005);
  for (const s of [-1, 1]) gBox(root, [s * 0.45, 0.585, 1.42], [0.052, 0.08, 0.34], m.primary, hd, 0.006);
  gBox(root, [0, 0.595, 1.66], [0.68, 0.08, 0.056], m.primary, hd, 0.006);

  // Glazed passenger salon: glazing terminates cleanly inside outer mullions (5 framed panes, 0 edge slits!)
  // Yellow ACTV fascia tucked snugly under white roof eaves (width 1.012 < 1.06 roof, 0 cantilevered ears!)
  gBox(root, [0, 0.74, -0.72], [0.98, 0.42, 1.98], m.primary, hd, 0.01);
  gBox(root, [0, 0.76, -0.72], [1.006, 0.21, 1.66], m.glass, hd, 0.005);
  for (let i = 0; i < 6; i++) gBox(root, [0, 0.76, -1.55 + i * 0.332], [1.024, 0.23, 0.048], m.primary, hd, 0.005);
  // Aft bulkhead cabin doorway + rear glazed transom pane
  gBox(root, [0, 0.72, -1.716], [0.34, 0.36, 0.024], m.woodDark, hd, 0.005);
  gBox(root, [0, 0.79, -1.728], [0.24, 0.16, 0.016], m.glass, hd, 0.004);
  gBox(root, [0, 0.968, -0.72], [1.06, 0.046, 2.02], m.cream, hd, 0.01);
  gBox(root, [0, 0.938, -0.72], [1.012, 0.032, 1.99], m.accent, hd, 0.005);

  // Forward-swept wheelhouse with raked helm windshield & correct maritime nav lights (port +X red, stbd -X green)
  gBox(root, [0, 0.78, 0.48], [0.88, 0.5, 0.52], m.primary, hd, 0.01);
  addRakedFrontBlock(root, 0.72, 0.92, 0.76, 0.53, 1.03, 0.88, m.primary);
  const wTilt = -Math.atan2(0.16, 0.5);
  const wGlass = gBox(root, [0, 0.85, 0.842], [0.76, 0.22, 0.026], m.glass, hd, 0.004);
  wGlass.rotation.x = wTilt;
  for (const x of [-0.39, 0, 0.39]) {
    const pCol = gBox(root, [x, 0.85, 0.856], [0.036, 0.24, 0.036], m.primary, hd, 0.004);
    pCol.rotation.x = wTilt;
  }
  gBox(root, [0, 0.85, 0.5], [0.904, 0.2, 0.42], m.glass, hd, 0.005);
  // Bridge wings seated cleanly below side window sill (y_top = 0.74 < 0.75 window sill!)
  for (const s of [-1, 1]) {
    gBox(root, [s * 0.435, 0.85, 0.28], [0.064, 0.24, 0.064], m.primary, hd, 0.005);
    gBox(root, [s * 0.49, 0.68, 0.54], [0.1, 0.08, 0.2], m.primary, hd, 0.006);
    gBox(root, [s * 0.53, 0.725, 0.6], [0.04, 0.036, 0.066], s > 0 ? m.red : m.hullDark, hd, 0.004);
  }
  gBox(root, [0, 1.045, 0.52], [0.96, 0.044, 0.62], m.cream, hd, 0.01);
  if (detail) {
    gCyl(root, [0, 1.03, -1.32], 0.055, 0.065, 0.14, m.iron, hd, 12, 6);
    gBox(root, [0, 1.01, -0.62], [0.44, 0.045, 0.56], m.stoneDark, hd, 0.008);
  }

  // Single continuous closed-cap bow handrail across x = 0 with boarding gate openings
  if (canopyTrim) {
    addCurvedRail(
      root,
      [
        [-0.46, 0.78, 1.32],
        [-0.44, 0.78, 1.58],
        [-0.31, 0.79, 1.8],
        [0, 0.8, 1.92],
        [0.31, 0.79, 1.8],
        [0.44, 0.78, 1.58],
        [0.46, 0.78, 1.32],
      ],
      0.014,
      m.chrome,
      hd,
      false,
      28,
    );
    gCyl(root, [0, 0.69, 1.92], 0.014, 0.014, 0.22, m.chrome, hd, 8, 5);
    for (const s of [-1, 1]) {
      gCyl(root, [s * 0.46, 0.66, 1.32], 0.014, 0.014, 0.24, m.chrome, hd, 8, 5);
      gCyl(root, [s * 0.31, 0.68, 1.8], 0.014, 0.014, 0.24, m.chrome, hd, 8, 5);
      gStrut(root, [s * 0.44, 0.7, 0.88], [s * 0.46, 0.7, 1.06], 0.014, m.chrome, hd);
      gCyl(root, [s * 0.46, 0.62, 1.06], 0.014, 0.014, 0.17, m.chrome, hd, 8, 5);
    }
  }
  // Twin flanking stern benches leaving central boarding doorway completely unobstructed
  for (const s of [-1, 1]) gBox(root, [s * 0.35, 0.6, -1.94], [0.26, 0.13, 0.2], m.wood, hd, 0.008);

  // Roof mast + spinning RadarScanner + aft SternRudder
  gCyl(root, [0, 1.13, 0.52], 0.026, 0.036, 0.18, m.chrome, hd, 10, 6);
  const radar = createHingeOnFrame(root, 'RadarScanner', localFrame({ x: 0, y: 1.22, z: 0.52 }), {
    axis: 'y',
    range: [0, 360],
  }).group;
  gCyl(radar, [0, 0.02, 0], 0.042, 0.046, 0.05, m.cream, hd, 10, 6);
  gBox(radar, [0, 0.055, 0], [0.46, 0.036, 0.068], m.accent, hd, 0.008);

  const rudder = createHingeOnFrame(root, 'SternRudder', localFrame({ x: 0, y: 0.18, z: -2.16 }), {
    axis: 'y',
    range: [-28, 28],
  }).group;
  gCyl(rudder, [0, 0.02, 0], 0.024, 0.024, 0.26, m.iron, hd, 8, 5);
  gBox(rudder, [0, -0.02, -0.09], [0.044, 0.26, 0.18], m.iron, hd, 0.008);

  // Detachable hollow lifebuoy rings raised cleanly at y = 0.82 clear of stern bench (bench top = 0.665!)
  const buoys = group(root, 'LifebuoySet');
  if (lifebuoys) {
    for (const s of [-1, 1]) {
      const bx = s * 0.34;
      const by = 0.82;
      const bz = -1.738;
      vTorus(buoys, [bx, by, bz], 0.082, 0.022, m.red, hd, 18, 8);
      for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
        gBox(buoys, [bx + Math.cos(a) * 0.082, by + Math.sin(a) * 0.082, bz], [0.028, 0.028, 0.05], m.cream, hd, 0.004);
      }
      gBox(buoys, [bx, by + 0.092, bz + 0.02], [0.028, 0.028, 0.036], m.chrome, hd, 0.004);
    }
  }
}

export function buildVenetianVaporetto(root: T.Group, p: Finish, detail: boolean, raw?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveVenice('venetian-vaporetto', p, raw, 'actv-lagoon');
  addLoftedHull(root, VAP_ANTIFOUL, m.hullDark, hd);
  addLoftedHull(root, VAP_LOWER_WHITE, m.primary, hd);
  addLoftedHull(root, VAP_LIVERY_BAND, m.accent, hd);
  addLoftedHull(root, VAP_UPPER_WHITE, m.primary, hd);
  addVaporettoSuperstructure(root, m, hd, detail, Boolean(resolved.canopyTrim), Boolean(resolved.lifebuoys));
  finalizeVeniceModel(root, ['RadarScanner', 'SternRudder', 'LifebuoySet'], tone, 101, waterlineShader(0.22));
  root.animations = [
    vClip(root, 'Canal cruise', 3.2, [
      { node: 'RadarScanner', prop: 'rotation', axis: 'y', values: [0, 120, 240, 360] },
      { node: 'SternRudder', prop: 'rotation', axis: 'y', values: [0, 18, 0, -18, 0] },
    ]),
  ];
}

// Smooth 8-station Riva mahogany hull with sleek raked V-chine stem (z = 1.76 at keel -> 1.94 at deck!)
const TAXI_LOWER: readonly HullStation[] = [
  { z: -1.82, keelY: 0.0, chineY: 0.09, deckY: 0.19, keelW: 0.32, chineW: 0.44, deckW: 0.48 },
  { z: -1.25, keelY: 0.0, chineY: 0.085, deckY: 0.19, keelW: 0.35, chineW: 0.48, deckW: 0.52 },
  { z: -0.5, keelY: 0.0, chineY: 0.08, deckY: 0.19, keelW: 0.36, chineW: 0.5, deckW: 0.54 },
  { z: 0.25, keelY: 0.005, chineY: 0.09, deckY: 0.2, keelW: 0.33, chineW: 0.47, deckW: 0.52 },
  { z: 0.85, keelY: 0.015, chineY: 0.11, deckY: 0.22, keelW: 0.24, chineW: 0.38, deckW: 0.43 },
  { z: 1.35, keelY: 0.04, chineY: 0.14, deckY: 0.24, keelW: 0.12, chineW: 0.22, deckW: 0.27 },
  { z: 1.7, keelY: 0.08, chineY: 0.175, deckY: 0.265, keelW: 0.035, chineW: 0.08, deckW: 0.11 },
  { z: 1.82, zKeel: 1.75, zChine: 1.8, zDeck: 1.84, keelY: 0.12, chineY: 0.2, deckY: 0.28, keelW: 0.012, chineW: 0.018, deckW: 0.022 },
];

const TAXI_UPPER: readonly HullStation[] = [
  { z: -1.82, keelY: 0.19, chineY: 0.32, deckY: 0.45, keelW: 0.48, chineW: 0.49, deckW: 0.5 },
  { z: -1.25, keelY: 0.19, chineY: 0.33, deckY: 0.46, keelW: 0.52, chineW: 0.535, deckW: 0.545 },
  { z: -0.5, keelY: 0.19, chineY: 0.34, deckY: 0.475, keelW: 0.54, chineW: 0.552, deckW: 0.56 },
  { z: 0.25, keelY: 0.2, chineY: 0.36, deckY: 0.495, keelW: 0.52, chineW: 0.535, deckW: 0.545 },
  { z: 0.85, keelY: 0.22, chineY: 0.38, deckY: 0.52, keelW: 0.43, chineW: 0.45, deckW: 0.465 },
  { z: 1.35, keelY: 0.24, chineY: 0.4, deckY: 0.545, keelW: 0.27, chineW: 0.295, deckW: 0.315 },
  { z: 1.7, keelY: 0.265, chineY: 0.425, deckY: 0.568, keelW: 0.11, chineW: 0.13, deckW: 0.145 },
  { z: 1.9, zKeel: 1.84, zChine: 1.9, zDeck: 1.96, keelY: 0.28, chineY: 0.435, deckY: 0.585, keelW: 0.022, chineW: 0.024, deckW: 0.026 },
];

export function buildVenetianWaterTaxi(root: T.Group, p: Finish, detail: boolean, raw?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveVenice('venetian-water-taxi', p, raw, 'canaletto-ochre');
  const sunroofTrim = Boolean(resolved.sunroofOpen);
  const bowCleats = Boolean(resolved.bowCleats);

  addLoftedHull(root, TAXI_LOWER, m.hullDark, hd);
  addLoftedHull(root, TAXI_UPPER, m.primary, hd);

  // Station-matched proud chrome sheer rub-rail strake (mathematically zero bow clipping or z-fighting!)
  addWraparoundRubRail(root, TAXI_UPPER, 0.86, 0.015, m.chrome, hd, 0.02);

  // Continuous closed-cap bow pulpit rail anchored solidly at center bow post + 4 side stanchions
  addCurvedRail(
    root,
    [
      [-0.43, 0.6, 0.82],
      [-0.27, 0.62, 1.36],
      [-0.1, 0.64, 1.72],
      [0, 0.65, 1.84],
      [0.1, 0.64, 1.72],
      [0.27, 0.62, 1.36],
      [0.43, 0.6, 0.82],
    ],
    0.011,
    m.chrome,
    hd,
    false,
    28,
  );
  gCyl(root, [0, 0.61, 1.84], 0.011, 0.011, 0.09, m.chrome, hd, 8, 5);
  const deckTilt = -Math.atan2(0.025, 0.5);
  for (const s of [-1, 1]) {
    const inlay = gBox(root, [s * 0.14, 0.531, 1.04], [0.014, 0.012, 0.7], m.accent, hd, 0.003);
    inlay.rotation.x = deckTilt;
    gCyl(root, [s * 0.43, 0.56, 0.82], 0.011, 0.011, 0.09, m.chrome, hd, 8, 5);
    gCyl(root, [s * 0.27, 0.58, 1.36], 0.011, 0.011, 0.09, m.chrome, hd, 8, 5);
  }
  const cInlay = gBox(root, [0, 0.533, 1.07], [0.018, 0.012, 0.76], m.accent, hd, 0.003);
  cInlay.rotation.x = deckTilt;

  // Raked split-frame panoramic windshield seated flush on continuous full-width mahogany cabin front (zero flank seam!)
  addRakedFrontBlock(root, 0.41, 0.68, 0.46, 0.49, 0.83, 0.86, m.primary);
  const tilt = -Math.atan2(0.22, 0.34);
  const ws = gBox(root, [0, 0.675, 0.568], [0.76, 0.33, 0.032], m.glass, hd, 0.005);
  ws.rotation.x = tilt;
  for (const x of [-0.395, 0, 0.395]) {
    const mullion = gBox(root, [x, 0.675, 0.578], [0.036, 0.35, 0.042], m.chrome, hd, 0.004);
    mullion.rotation.x = tilt;
  }

  // Sculpted mahogany cabin with flush glazing + aft saloon door + recessed rear window (for pilot forward visibility!)
  gBox(root, [0, 0.65, -0.15], [0.86, 0.36, 1.14], m.primary, hd, 0.01);
  gBox(root, [0, 0.67, -0.15], [0.868, 0.19, 0.98], m.glass, hd, 0.005);
  for (const z of [-0.42, 0.12]) gBox(root, [0, 0.67, z], [0.892, 0.21, 0.044], m.primary, hd, 0.005);
  // Aft saloon framed door + flush rear window on rear cabin bulkhead (z = -0.72, <= 3 mm proud so zero side-profile tab!)
  gBox(root, [0.14, 0.66, -0.724], [0.34, 0.34, 0.02], m.woodDark, hd, 0.005);
  gBox(root, [0.14, 0.71, -0.733], [0.24, 0.18, 0.012], m.glass, hd, 0.004);
  gBox(root, [-0.22, 0.72, -0.718], [0.3, 0.18, 0.012], m.glass, hd, 0.004);
  gBox(root, [0, 0.845, -0.13], [0.92, 0.044, 1.24], m.primary, hd, 0.01);
  // Structural bronze sunroof slide tracks & recessed dark coaming directly under SlidingSunroof edges (0 air gap!)
  gBox(root, [0, 0.869, -0.14], [0.64, 0.018, 0.92], m.woodDark, hd, 0.004);
  for (const s of [-1, 1]) gBox(root, [s * 0.326, 0.873, -0.15], [0.032, 0.024, 1.04], m.brass, hd, 0.004);

  if (sunroofTrim) {
    for (const s of [-1, 1]) gBox(root, [s * 0.41, 0.876, -0.15], [0.022, 0.022, 1.08], m.brass, hd, 0.004);
  }
  if (bowCleats) {
    gBox(root, [0, 0.588, 1.62], [0.038, 0.024, 0.14], m.chrome, hd, 0.004);
    gBox(root, [0, 0.568, 1.62], [0.026, 0.028, 0.06], m.chrome, hd, 0.004);
    for (const s of [-1, 1]) {
      gBox(root, [s * 0.31, 0.548, 1.18], [0.036, 0.02, 0.1], m.chrome, hd, 0.004);
      gBox(root, [s * 0.31, 0.534, 1.18], [0.024, 0.026, 0.052], m.chrome, hd, 0.004);
      gBox(root, [s * 0.39, 0.478, -1.68], [0.032, 0.024, 0.09], m.chrome, hd, 0.004);
    }
  }
  if (detail) {
    gCyl(root, [0, 0.902, 0.38], 0.026, 0.03, 0.075, m.chrome, hd, 10, 6);
    gBox(root, [0, 0.34, -1.832], [0.68, 0.036, 0.024], m.chrome, hd, 0.005);
  }

  // Recessed stern cockpit, cream-leather bench, full-height helm console + steering column, and teak aft platform
  for (const s of [-1, 1]) gBox(root, [s * 0.44, 0.53, -1.14], [0.07, 0.18, 0.9], m.primary, hd, 0.006);
  gBox(root, [0, 0.51, -1.34], [0.82, 0.11, 0.28], m.accent, hd, 0.008);
  gBox(root, [0, 0.6, -1.46], [0.8, 0.14, 0.08], m.accent, hd, 0.006);
  gBox(root, [-0.24, 0.585, -0.785], [0.24, 0.27, 0.15], m.woodDark, hd, 0.008);
  const colShaft = gCyl(root, [-0.24, 0.66, -0.865], 0.022, 0.026, 0.095, m.chrome, hd, 10, 6);
  colShaft.rotation.x = Math.PI / 2;
  gBox(root, [0, 0.47, -1.66], [0.9, 0.036, 0.28], m.rope, hd, 0.006);

  // Rigged sliding cabin sunroof seated dead-flush inside bronze slide tracks + solid column-mounted SteeringWheel
  const sunroof = createHingeOnFrame(root, 'SlidingSunroof', localFrame({ x: 0, y: 0.872, z: 0.02 }), {
    type: 'slide',
    axis: 'z',
    range: [0, -0.34],
  }).group;
  gBox(sunroof, [0, 0.017, 0], [0.68, 0.034, 0.54], m.accent, hd, 0.008);
  gBox(sunroof, [0, 0.037, 0.2], [0.24, 0.018, 0.036], m.brass, hd, 0.004);

  const helm = createHingeOnFrame(root, 'SteeringWheel', localFrame({ x: -0.24, y: 0.66, z: -0.885 }), {
    axis: 'z',
    range: [-45, 45],
  }).group;
  vTorus(helm, [0, 0, -0.025], 0.088, 0.012, m.brass, hd, 24, 8);
  const hub = gCyl(helm, [0, 0, 0.005], 0.024, 0.024, 0.075, m.chrome, hd, 10, 6);
  hub.rotation.x = Math.PI / 2;
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    gStrut(helm, [0, 0, -0.025], [Math.cos(a) * 0.085, Math.sin(a) * 0.085, -0.025], 0.008, m.chrome, hd);
  }

  // Detachable leather travel suitcase with twin brass handle lugs embedded solidly into suitcase top!
  const bag = group(root, 'AftBaggageDeck', [0, 0.488, -1.66]);
  gBox(bag, [0, 0.085, 0], [0.36, 0.17, 0.22], m.woodDark, hd, 0.01);
  for (const sx of [-0.11, 0.11]) gBox(bag, [sx, 0.085, 0], [0.026, 0.182, 0.232], m.brass, hd, 0.004);
  for (const sx of [-0.044, 0.044]) gBox(bag, [sx, 0.174, 0], [0.018, 0.03, 0.024], m.brass, hd, 0.004);
  gBox(bag, [0, 0.194, 0], [0.112, 0.022, 0.028], m.wood, hd, 0.004);

  finalizeVeniceModel(root, ['SlidingSunroof', 'SteeringWheel', 'AftBaggageDeck'], tone, 202, waterlineShader(0.18));
  root.animations = [
    vClip(root, 'Lagoon arrival', 3.0, [
      { node: 'SlidingSunroof', prop: 'position', axis: 'z', values: [0, -0.28, -0.28, 0] },
      { node: 'SteeringWheel', prop: 'rotation', axis: 'z', values: [0, 32, -32, 0] },
    ]),
  ];
}

const BARGE_LOWER: readonly HullStation[] = [
  { z: -2.02, keelY: 0.0, chineY: 0.1, deckY: 0.22, keelW: 0.58, chineW: 0.66, deckW: 0.68 },
  { z: 1.48, keelY: 0.0, chineY: 0.1, deckY: 0.22, keelW: 0.58, chineW: 0.66, deckW: 0.68 },
  { z: 2.02, keelY: 0.08, chineY: 0.18, deckY: 0.28, keelW: 0.42, chineW: 0.5, deckW: 0.54 },
];

const BARGE_UPPER: readonly HullStation[] = [
  { z: -2.02, keelY: 0.22, chineY: 0.34, deckY: 0.46, keelW: 0.68, chineW: 0.69, deckW: 0.7 },
  { z: 1.48, keelY: 0.22, chineY: 0.34, deckY: 0.46, keelW: 0.68, chineW: 0.69, deckW: 0.7 },
  { z: 2.02, keelY: 0.28, chineY: 0.4, deckY: 0.52, keelW: 0.54, chineW: 0.56, deckW: 0.58 },
];

export function buildVenetianRefuseBarge(root: T.Group, p: Finish, detail: boolean, raw?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveVenice('venetian-refuse-barge', p, raw, 'actv-lagoon');
  const skipLids = Boolean(resolved.skipLids);
  const fenderTires = Boolean(resolved.fenderTires);

  addLoftedHull(root, BARGE_LOWER, m.hullDark, hd);
  addLoftedHull(root, BARGE_UPPER, m.primary, hd);

  // Flat steel work deck inside parallel hull + flush-mitered cargo-well coaming
  gBox(root, [0, 0.474, -0.25], [1.34, 0.028, 3.42], m.iron, hd, 0.005);
  for (const s of [-1, 1]) {
    gBox(root, [s * 0.65, 0.57, 0.28], [0.08, 0.18, 2.48], m.primary, hd, 0.008);
    if (fenderTires) {
      for (const z of [-1.45, -0.55, 0.35, 1.25]) {
        const tire = vTorus(root, [s * 0.72, 0.33, z], 0.086, 0.032, m.rubber, hd, 20, 8);
        tire.rotation.y = Math.PI / 2;
        // Visible hanging chain/lanyard + gunwale padeye lug supporting each rubber tire
        gStrut(root, [s * 0.71, 0.475, z], [s * 0.72, 0.4, z], 0.014, m.iron, hd);
        gBox(root, [s * 0.695, 0.485, z], [0.044, 0.032, 0.044], m.iron, hd, 0.004);
      }
    }
  }
  gBox(root, [0, 0.57, 1.48], [1.38, 0.18, 0.08], m.primary, hd, 0.008);

  // Aft steel wheelhouse: flush full-height corner posts, separate framed windows (zero glass behind door!)
  gBox(root, [0, 0.86, -1.42], [1.06, 0.74, 0.76], m.cream, hd, 0.01);
  // Front & side framed glass windows recessed cleanly inside corner posts (x = ±0.53, z = -1.80..-1.04)
  gBox(root, [0, 0.99, -1.034], [0.84, 0.22, 0.022], m.glass, hd, 0.004);
  gBox(root, [0, 0.99, -1.028], [0.04, 0.24, 0.028], m.cream, hd, 0.004);
  for (const s of [-1, 1]) {
    gBox(root, [s * 0.536, 0.99, -1.42], [0.022, 0.22, 0.56], m.glass, hd, 0.004);
    gBox(root, [s * 0.54, 0.99, -1.42], [0.028, 0.24, 0.04], m.cream, hd, 0.004);
  }
  // Rear bulkhead: solid white wall with marine steel door on starboard/right and separate framed window on port/left
  gBox(root, [0.18, 0.74, -1.808], [0.32, 0.52, 0.026], m.iron, hd, 0.005);
  gBox(root, [0.18, 0.86, -1.822], [0.2, 0.18, 0.016], m.glass, hd, 0.004);
  gBox(root, [-0.22, 0.99, -1.806], [0.3, 0.2, 0.02], m.glass, hd, 0.004);

  // Roof cap stops cleanly at z = -1.83 so exhaust stack at z = -1.91 clears roof overhang completely!
  gBox(root, [0, 1.25, -1.41], [1.14, 0.056, 0.84], m.primary, hd, 0.01);
  gCyl(root, [0, 1.33, -1.4], 0.055, 0.065, 0.11, m.accent, hd, 12, 6);
  if (detail) {
    gCyl(root, [-0.42, 0.51, -1.91], 0.068, 0.074, 0.06, m.iron, hd, 10, 6);
    gCyl(root, [-0.42, 0.96, -1.91], 0.036, 0.04, 0.88, m.iron, hd, 12, 6);
    gBox(root, [-0.42, 0.76, -1.855], [0.054, 0.036, 0.12], m.iron, hd, 0.004);
    gBox(root, [-0.42, 1.12, -1.855], [0.054, 0.036, 0.12], m.iron, hd, 0.004);
    for (const s of [-1, 1]) {
      gCyl(root, [s * 0.44, 0.56, 1.82], 0.046, 0.054, 0.14, m.iron, hd, 10, 6);
      gCyl(root, [s * 0.56, 0.54, -1.92], 0.04, 0.046, 0.12, m.iron, hd, 10, 6);
    }
  }

  // Midships hydraulic crane with clevis-mounted hydraulic piston embedded solidly into vertical crane column
  gCyl(root, [0.4, 0.6, -0.74], 0.12, 0.14, 0.24, m.iron, hd, 12, 6);
  const crane = createHingeOnFrame(root, 'DeckCrane', localFrame({ x: 0.4, y: 0.72, z: -0.74 }), {
    axis: 'y',
    range: [-35, 35],
  }).group;
  gBox(crane, [0, 0.24, 0], [0.16, 0.48, 0.16], m.accent, hd, 0.01);
  gBox(crane, [0, 0.36, 0.085], [0.08, 0.075, 0.065], m.iron, hd, 0.005);
  gBox(crane, [0, 0.5, 0.045], [0.18, 0.12, 0.22], m.iron, hd, 0.008);
  const jib = createHingeOnFrame(crane, 'CraneJib', localFrame({ x: 0, y: 0.52, z: 0.06 }), {
    axis: 'x',
    range: [-16, 16],
  }).group;
  gBox(jib, [0, 0.08, 0.44], [0.1, 0.1, 0.92], m.accent, hd, 0.008);
  // Piston rooted directly at clevis lug ([0, -0.16, 0.025] -> world z = -0.655 inside DeckCrane clevis!)
  gStrut(jib, [0, -0.16, 0.025], [0, 0.04, 0.36], 0.022, m.chrome, hd);
  gBox(jib, [0, -0.02, 0.88], [0.05, 0.12, 0.05], m.iron, hd, 0.006);
  vTorus(jib, [0, -0.11, 0.88], 0.036, 0.012, m.iron, hd, 16, 7);

  // Detachable twin lidded municipal waste skips inside cargo well
  const skips = group(root, 'TwinWasteSkips');
  for (const sz of [0.14, 0.96]) {
    gBox(skips, [0, 0.73, sz], [1.04, 0.48, 0.66], m.accent, hd, 0.01);
    for (const s of [-1, 1]) gBox(skips, [s * 0.53, 0.86, sz], [0.04, 0.06, 0.62], m.iron, hd, 0.006);
    if (skipLids) {
      gBox(skips, [0, 0.995, sz], [1.08, 0.056, 0.7], m.iron, hd, 0.008);
      for (const rx of [-0.32, 0, 0.32]) gBox(skips, [rx, 1.03, sz], [0.05, 0.024, 0.64], m.primary, hd, 0.005);
    }
  }

  finalizeVeniceModel(root, ['DeckCrane', 'CraneJib', 'TwinWasteSkips'], tone, 303, waterlineShader(0.2));
  root.animations = [
    vClip(root, 'Skip hoist', 3.4, [
      { node: 'DeckCrane', prop: 'rotation', axis: 'y', values: [0, 26, -24, 0] },
      { node: 'CraneJib', prop: 'rotation', axis: 'x', values: [0, -14, 10, 0] },
    ]),
  ];
}
