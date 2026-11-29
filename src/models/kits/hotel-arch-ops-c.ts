import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { matteMaterial } from '../kit-materials';
import { mergeStaticParts } from '../merge-static';
import { box, group, mesh, type Finish, type Point } from '../parts';
import { hotelArchitectureOpsMeta } from '../expansion/meta/hotel-architecture-ops';
import {
  finalizeHotelModel,
  hBox,
  hCyl,
  hSphere,
  hTubePath,
  hotelMaterials,
  makeClip,
} from './hotel-grammar';

function resolveProp(
  id: string,
  p: Finish,
  rawParams: ModelParamValues | undefined,
  defaultCw: string,
  accentMetal = true,
) {
  const meta = hotelArchitectureOpsMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = hotelMaterials(p, cw, meta?.primary ?? '#4e3525', meta?.accent ?? '#a88a50', accentMetal, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** Watertight revolved lathe mesh from CCW [radius, y] profile points. */
function addLathe(
  parent: T.Object3D,
  pos: Point,
  pts: readonly [number, number][],
  mat: T.Material,
  hd: boolean,
  segHd = 32,
  segStd = 10,
): T.Mesh {
  const vecs = pts.map(([r, y]) => new T.Vector2(r, y));
  return mesh(parent, new T.LatheGeometry(vecs, hd ? segHd : segStd), mat, pos);
}

function addTorus(
  parent: T.Object3D,
  pos: Point,
  radius: number,
  tubeR: number,
  mat: T.Material,
  hd: boolean,
  rotX = Math.PI * 0.5,
): T.Mesh {
  const out = mesh(
    parent,
    new T.TorusGeometry(radius, tubeR, hd ? 12 : 6, hd ? 30 : 12),
    mat,
    pos,
  );
  out.rotation.x = rotX;
  return out;
}

/** HO-11: Brass Reception Service Bell (real-prop ultra) */
export function buildBrassReceptionCallBell(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveProp('brass-reception-call-bell', p, rawParams, 'grand-heritage', true);
  const band = resolved.engravedBand !== false;

  // Grounded turned walnut stepped plinth base (m.primary, y = 0..0.048 -> stays grounded when coaster hidden!)
  addLathe(
    root,
    [0, 0, 0],
    [
      [0, 0], [0.132, 0], [0.134, 0.016], [0.124, 0.026],
      [0.120, 0.042], [0.106, 0.048], [0, 0.048],
    ],
    m.primary,
    hd,
  );
  // Turned satin-brass bell dome (m.accent, y = 0.042..0.180)
  addLathe(
    root,
    [0, 0, 0],
    [
      [0, 0.042], [0.118, 0.042], [0.124, 0.056], [0.116, 0.076],
      [0.106, 0.112], [0.082, 0.146], [0.044, 0.168], [0.028, 0.180], [0, 0.180],
    ],
    m.accent,
    hd,
  );
  if (band) addTorus(root, [0, 0.068, 0], 0.120, 0.008, m.brass, hd);
  if (detail) {
    addTorus(root, [0, 0.172, 0], 0.032, 0.007, m.woodDark, hd);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      hSphere(root, [Math.cos(a) * 0.122, 0.056, Math.sin(a) * 0.122], 0.012, m.brass, hd);
    }
  }

  // Rigged BellPlunger sliding cleanly downward [-0.025, 0] while staying seated in collar
  const plunger = group(root, 'BellPlunger', [0, 0.178, 0]);
  hCyl(plunger, [0, -0.014, 0], 0.014, 0.014, 0.078, m.chrome, hd, 14, 8);
  addLathe(
    plunger,
    [0, 0.024, 0],
    [
      [0, 0], [0.036, 0], [0.042, 0.012], [0.036, 0.026], [0.018, 0.036], [0, 0.038],
    ],
    m.accent,
    hd,
    24,
    10,
  );
  mergeStaticParts(plunger, { tone: 0.14, seed: 2102 });

  // Detachable scalloped satin-brass presentation coaster tray ring framing walnut base (0.38 x 0.24 x 0.38 m)
  const tray = group(root, 'CoasterTray', [0, 0, 0]);
  addLathe(
    tray,
    [0, 0, 0],
    [
      [0.136, 0], [0.184, 0], [0.194, 0.018], [0.188, 0.028],
      [0.174, 0.024], [0.168, 0.014], [0.118, 0.014], [0.118, 0.008], [0.136, 0],
    ],
    m.accent,
    hd,
  );
  for (const s of [-1, 1]) {
    const hdl = addTorus(tray, [s * 0.190, 0.018, 0], 0.022, 0.006, m.brass, hd, Math.PI * 0.5);
    hdl.scale.set(0.7, 1.3, 1);
  }
  mergeStaticParts(tray, { tone: 0.16, seed: 2103 });

  finalizeHotelModel(root, ['BellPlunger', 'CoasterTray'], tone, 2101);
  root.animations = [
    makeClip(root, 'Service Ring', 2.4, [
      { node: 'BellPlunger', prop: 'position', axis: 'y', values: [0, -0.024, 0, -0.024, 0] },
    ]),
  ];
}

/** HO-12: Silver Domed Service Cloche (real-prop ultra) */
export function buildSilverRoomServiceCloche(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveProp('silver-room-service-cloche', p, rawParams, 'boutique-slate', true);
  const beading = resolved.brassBeading !== false;
  const roastMat = matteMaterial('#8f5c38', 0.84);

  // Grounded brushed-silver charger platter (m.primary, r = 0.218 m, y = 0..0.034)
  addLathe(
    root,
    [0, 0, 0],
    [
      [0, 0], [0.175, 0], [0.218, 0.024], [0.216, 0.034],
      [0.174, 0.022], [0, 0.022],
    ],
    m.primary,
    hd,
  );
  for (const s of [-1, 1]) {
    const hdl = addTorus(root, [s * 0.212, 0.032, 0], 0.028, 0.007, m.accent, hd, Math.PI * 0.5);
    hdl.scale.set(0.65, 1.35, 1);
  }
  if (beading) addTorus(root, [0, 0.032, 0], 0.214, 0.007, m.accent, hd);

  // Static porcelain serving plate & sculpted gourmet entree presentation (peak y = 0.168 keeps lifted dome anchored!)
  addLathe(
    root,
    [0, 0.022, 0],
    [[0, 0], [0.105, 0], [0.122, 0.018], [0.115, 0.022], [0, 0.014]],
    m.linen,
    hd,
    24,
    10,
  );
  hSphere(root, [0, 0.088, 0], [0.15, 0.11, 0.13], roastMat, hd);
  hSphere(root, [0, 0.148, 0], [0.062, 0.044, 0.062], m.foliage, hd);
  if (detail) {
    for (const a of [0, 2.1, 4.2]) {
      hSphere(root, [Math.cos(a) * 0.072, 0.052, Math.sin(a) * 0.072], [0.038, 0.026, 0.038], m.marble, hd);
    }
  }

  // Rigged ClocheDome: true hollow double-walled hemispherical silver dome sliding y [0, 0.16]
  const dome = group(root, 'ClocheDome', [0, 0.024, 0]);
  addLathe(
    dome,
    [0, 0, 0],
    [
      [0.156, 0], [0.174, 0], [0.172, 0.018], [0.164, 0.072],
      [0.140, 0.124], [0.095, 0.164], [0.038, 0.188], [0, 0.194],
      [0, 0.178], [0.036, 0.172], [0.088, 0.150], [0.128, 0.114],
      [0.150, 0.068], [0.156, 0],
    ],
    m.primary,
    hd,
  );
  addTorus(dome, [0, 0.010, 0], 0.174, 0.008, m.accent, hd);
  hCyl(dome, [0, 0.202, 0], 0.018, 0.028, 0.024, m.accent, hd, 14, 8);
  addTorus(dome, [0, 0.236, 0], 0.028, 0.007, m.accent, hd, 0);
  mergeStaticParts(dome, { tone: 0.12, seed: 2202 });

  // Detachable garnish saucer & brass accent ring resting inside platter shelf
  const garnish = group(root, 'GarnishPlate', [0, 0.024, 0]);
  addTorus(garnish, [0, 0.008, 0], 0.132, 0.006, m.accent, hd);
  hCyl(garnish, [0.105, 0.022, 0.03], 0.026, 0.02, 0.038, m.linen, hd, 14, 8);
  hCyl(garnish, [0.105, 0.036, 0.03], 0.022, 0.022, 0.012, m.fabric, hd, 12, 6);
  mergeStaticParts(garnish, { tone: 0.16, seed: 2203 });

  finalizeHotelModel(root, ['ClocheDome', 'GarnishPlate'], tone, 2201);
  root.animations = [
    makeClip(root, 'Cloche Reveal', 3.2, [
      { node: 'ClocheDome', prop: 'position', axis: 'y', values: [0, 0.15, 0.15, 0] },
    ]),
  ];
}

/** HO-13: Desktop Keycard Encoder (real-prop ultra) */
export function buildHotelKeycardEncoder(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveProp('hotel-keycard-encoder', p, rawParams, 'boutique-slate', true);
  const tapDome = resolved.tapDome !== false;

  // Grounded chamfered leather-and-brass reception desk mat pad (0.36 x 0.020 x 0.36 m)
  hBox(root, [0, 0.010, 0], [0.36, 0.020, 0.36], m.accent, hd, 0.006);
  hBox(root, [0, 0.013, 0], [0.33, 0.018, 0.33], m.leather, hd, 0.005);

  // Sloped RFID encoder body built around a recessed horizontal card slot (x = -0.06, y = 0.020..0.168)
  const ex = -0.06;
  hBox(root, [ex, 0.036, -0.01], [0.175, 0.032, 0.23], m.primary, hd, 0.008);
  hBox(root, [ex, 0.114, -0.01], [0.175, 0.088, 0.22], m.primary, hd, 0.012);
  for (const s of [-1, 1]) hBox(root, [ex + s * 0.072, 0.062, -0.01], [0.032, 0.028, 0.22], m.primary, hd, 0.005);
  box(root, [ex, 0.062, -0.08], [0.12, 0.028, 0.08], m.metalDark);
  // Raised upper display bezel & glowing RFID status bar (height >= 0.172 even without tap dome!)
  hBox(root, [ex, 0.162, -0.05], [0.145, 0.024, 0.10], m.metalDark, hd, 0.006);
  box(root, [ex, 0.176, -0.05], [0.11, 0.008, 0.036], m.glow);
  hBox(root, [ex, 0.062, 0.108], [0.115, 0.036, 0.016], m.accent, hd, 0.004);

  if (tapDome) {
    addLathe(
      root,
      [ex, 0.156, 0.042],
      [[0, 0], [0.052, 0], [0.048, 0.018], [0.034, 0.032], [0, 0.038]],
      m.chrome,
      hd,
      24,
      10,
    );
    addTorus(root, [ex, 0.160, 0.042], 0.052, 0.006, m.accent, hd);
  }
  if (detail) {
    for (let i = 0; i < 3; i++) {
      hCyl(root, [ex - 0.042 + i * 0.042, 0.164, -0.01], 0.010, 0.011, 0.014, m.accent, hd, 10, 6);
    }
    hTubePath(root, [[ex, 0.04, -0.12], [ex, 0.028, -0.155], [0.02, 0.026, -0.16]], 0.009, m.metalDark, hd);
  }

  // Rigged KeycardSlide ejecting cleanly forward z [0, 0.08] while staying engaged in front slot
  const card = group(root, 'KeycardSlide', [ex, 0.060, 0.075]);
  hBox(card, [0, 0, 0], [0.082, 0.008, 0.125], m.linen, hd, 0.002);
  box(card, [0, 0.005, 0.028], [0.076, 0.004, 0.022], m.accent);
  mergeStaticParts(card, { tone: 0.12, seed: 2302 });

  // Detachable blank keycard dispenser stack on right side of desk pad
  const stack = group(root, 'KeycardStack', [0.10, 0.020, -0.01]);
  hBox(stack, [0, 0.014, 0], [0.11, 0.028, 0.14], m.accent, hd, 0.005);
  hBox(stack, [0, 0.065, -0.062], [0.105, 0.11, 0.016], m.accent, hd, 0.004);
  for (let i = 0; i < 6; i++) {
    hBox(stack, [0, 0.034 + i * 0.013, 0.004], [0.084, 0.008, 0.116], i % 2 === 0 ? m.linen : m.marble, hd, 0.002);
  }
  mergeStaticParts(stack, { tone: 0.18, seed: 2303 });

  finalizeHotelModel(root, ['KeycardSlide', 'KeycardStack'], tone, 2301);
  root.animations = [
    makeClip(root, 'Encode Keycard', 2.8, [
      { node: 'KeycardSlide', prop: 'position', axis: 'z', values: [0, 0.075, 0.075, 0] },
    ]),
  ];
}

/** HO-14: Braided Pillbox Service Cap (real-prop attachment) */
export function buildBellhopPillboxCap(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveProp('bellhop-pillbox-cap', p, rawParams, 'grand-heritage', true);
  const piping = resolved.crownPiping !== false;

  // Grounded turned walnut & satin-brass millinery hat display stand (y = 0..0.24)
  addLathe(
    root,
    [0, 0, 0],
    [
      [0, 0], [0.118, 0], [0.116, 0.016], [0.098, 0.028],
      [0.032, 0.044], [0.024, 0.165], [0.056, 0.184],
      [0.124, 0.205], [0.122, 0.232], [0.088, 0.252], [0, 0.258],
    ],
    m.woodDark,
    hd,
  );
  addTorus(root, [0, 0.036, 0], 0.048, 0.008, m.accent, hd);

  // Structured burgundy velvet pillbox cap crown (m.primary, y = 0.214..0.356, closed inner rim)
  addLathe(
    root,
    [0, 0.214, 0],
    [
      [0.124, 0], [0.148, 0], [0.146, 0.048], [0.141, 0.112],
      [0.132, 0.138], [0.112, 0.142], [0, 0.142],
      [0, 0.122], [0.120, 0.122], [0.124, 0],
    ],
    m.primary,
    hd,
  );
  // Woven satin-gold lower & upper braid bands + center crown button + side chinstrap buttons
  addTorus(root, [0, 0.228, 0], 0.148, 0.010, m.accent, hd);
  addTorus(root, [0, 0.344, 0], 0.136, 0.008, m.accent, hd);
  hSphere(root, [0, 0.358, 0], [0.034, 0.022, 0.034], m.accent, hd);
  for (const s of [-1, 1]) hSphere(root, [s * 0.150, 0.242, 0.018], 0.024, m.accent, hd);
  if (piping && detail) {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const bar = box(root, [Math.cos(a) * 0.064, 0.357, Math.sin(a) * 0.064], [0.125, 0.008, 0.012], m.accent);
      bar.rotation.y = -a;
    }
  }

  // Rigged braided satin-brass ChinStrap swaying freely in front of stand neck
  const strap = createHingeOnFrame(root, 'ChinStrap', localFrame({ x: 0, y: 0.242, z: 0.018 }), {
    axis: 'x',
    range: [-24, 24],
  }).group;
  hTubePath(
    strap,
    [
      [-0.148, 0, 0],
      [-0.136, -0.056, 0.095],
      [-0.066, -0.088, 0.148],
      [0, -0.096, 0.160],
      [0.066, -0.088, 0.148],
      [0.136, -0.056, 0.095],
      [0.148, 0, 0],
    ],
    0.010,
    m.accent,
    hd,
  );
  mergeStaticParts(strap, { tone: 0.14, seed: 2402 });

  // Detachable front brass-and-enamel crest emblem brooch
  const pin = group(root, 'CrestPin', [0, 0.284, 0.146]);
  hCyl(pin, [0, 0, 0], 0.028, 0.028, 0.014, m.accent, hd, 16, 8).rotation.x = Math.PI * 0.5;
  hCyl(pin, [0, 0, 0.007], 0.018, 0.018, 0.008, m.metalDark, hd, 14, 8).rotation.x = Math.PI * 0.5;
  hSphere(pin, [0, 0, 0.012], 0.014, m.brass, hd);
  mergeStaticParts(pin, { tone: 0.14, seed: 2403 });

  finalizeHotelModel(root, ['ChinStrap', 'CrestPin'], tone, 2401);
  root.animations = [
    makeClip(root, 'Chin Strap Sway', 2.8, [
      { node: 'ChinStrap', prop: 'rotation', axis: 'x', values: [0, 18, -16, 0] },
    ]),
  ];
}

/** HO-15: Wide-Brim Resort Sun Hat (real-prop attachment) */
export function buildResortWovenSunHat(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveProp('resort-woven-sun-hat', p, rawParams, 'coastal-resort', false);
  const ridges = resolved.wovenRidges !== false;

  // Single closed watertight thick LatheGeometry woven-straw sun hat grounded at y = 0 (0.48 x 0.22 x 0.48 m)
  addLathe(
    root,
    [0, 0, 0],
    [
      [0.236, 0], [0.244, 0.008], [0.238, 0.018], [0.186, 0.044],
      [0.122, 0.062], [0.116, 0.122], [0.102, 0.186], [0.068, 0.214],
      [0, 0.218],
      [0, 0.200], [0.062, 0.198], [0.090, 0.174], [0.104, 0.118],
      [0.110, 0.048], [0.178, 0.028], [0.230, 0.004], [0.236, 0],
    ],
    m.primary,
    hd,
    36,
    12,
  );
  // Contrast coastal-teal fabric ribbon band around crown base (m.accent)
  addLathe(
    root,
    [0, 0, 0],
    [
      [0.116, 0.056], [0.126, 0.060], [0.124, 0.096], [0.114, 0.098], [0.116, 0.056],
    ],
    m.accent,
    hd,
    32,
    12,
  );
  if (ridges && detail) {
    for (const [rr, ry] of [[0.212, 0.032], [0.160, 0.052], [0.114, 0.145], [0.088, 0.200]] as const) {
      addTorus(root, [0, ry, 0], rr, 0.005, m.woodLight, hd);
    }
  }

  // Rigged trailing RibbonTails anchored directly to rear ribbon band, fluttering cleanly upward [0, 22]
  const tails = createHingeOnFrame(root, 'RibbonTails', localFrame({ x: 0, y: 0.076, z: -0.122 }), {
    axis: 'x',
    range: [0, 22],
  }).group;
  for (const [sx, rotY, len] of [[-0.026, 0.24, 0.13], [0.026, -0.24, 0.115]] as const) {
    const strip = hBox(tails, [sx, -0.018, -len * 0.5], [0.032, 0.009, len], m.accent, hd, 0.003);
    strip.rotation.y = rotY;
    strip.rotation.x = 0.24;
  }
  mergeStaticParts(tails, { tone: 0.14, seed: 2502 });

  // Detachable pleated twin-loop HatRibbonBow mounted on rear crown ribbon band
  const bow = group(root, 'HatRibbonBow', [0, 0.082, -0.128]);
  hBox(bow, [0, 0, 0], [0.030, 0.034, 0.026], m.accent, hd, 0.008);
  for (const s of [-1, 1]) {
    const loop = hBox(bow, [s * 0.048, 0.004, -0.006], [0.076, 0.042, 0.024], m.accent, hd, 0.012);
    loop.rotation.z = s * 0.18;
    loop.rotation.y = -s * 0.24;
  }
  mergeStaticParts(bow, { tone: 0.16, seed: 2503 });

  finalizeHotelModel(root, ['RibbonTails', 'HatRibbonBow'], tone, 2501);
  root.animations = [
    makeClip(root, 'Breeze Ribbon Flutter', 3.0, [
      { node: 'RibbonTails', prop: 'rotation', axis: 'x', values: [0, 18, 6, 20, 0] },
    ]),
  ];
}
