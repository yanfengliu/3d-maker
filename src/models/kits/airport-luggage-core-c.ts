import * as T from 'three';
import type { ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, rotationTrack, type Finish } from '../parts';
import {
  addArchRim,
  addFlushCornerWrap,
  addFlushRoundedRim,
  addLuggageTag,
  addRecessedWheel,
  addStandingFoot,
  addTelescopingHandle,
  lugBox,
  lugCyl,
  lugRoundedBarrelX,
  lugRoundedPanel,
  lugStrapCurve,
  luggageMaterials,
  slideTrack,
} from './airport-luggage-grammar';

const PILOT_PRIMARY = '#343940';
const PILOT_ACCENT = '#8f5434';
const PELICAN_PRIMARY = '#4a5442';
const PELICAN_ACCENT = '#c96529';

/**
 * AL-05: Pilot Flight Case (0.46 × 0.44 × 0.25 m, real-world metre scale).
 * Structured flight-crew chart & catalog case standing on inset front feet + continuous rear wheel housings,
 * cognac U-arch piping & lower corner wraps, fold-over TopLid with twin brass combination clasp locks
 * and top stitched leather handle, front snap-tab chart pouch, side utility pockets, flush stowed rear
 * TelescopingHandle clearing lid swing, and clearly hung left-side CrewTag.
 */
export function buildPilotFlightCase(
  root: T.Group,
  p: Finish,
  detail: boolean,
  rawParams?: ModelParamValues,
): void {
  const hd = p.hd;
  const colorway = typeof rawParams?.colorway === 'string' ? rawParams.colorway : 'charcoal-cognac';
  const showPouch = rawParams?.frontPouch !== false;
  const showCaps = rawParams?.cornerCaps !== false;
  const tone = Math.max(0, Math.min(1, Number(rawParams?.tone ?? 0.35)));
  const mats = luggageMaterials(p, colorway, PILOT_PRIMARY, PILOT_ACCENT);

  const w = 0.43;
  const h = 0.33;
  const d = 0.21;
  const baseY = 0.036;
  const bodyCY = baseY + h * 0.5;
  const topY = baseY + h;
  const shellR = 0.022;
  const shellGroup = group(root, 'PilotShell');

  // 1. Molded dark underside chassis skirt + inset front stand feet + continuous rear recessed corner wheel housings.
  lugRoundedPanel(shellGroup, [0, baseY + 0.005, 0], w + 0.008, 0.03, d + 0.008, 0.01, 0.016, mats.dark, hd, 0.004);
  for (const sx of [-1, 1]) {
    addStandingFoot(shellGroup, sx * (w * 0.5 - 0.072), d * 0.5 - 0.05, 0.036, 0.036, baseY, mats, hd);
    addRecessedWheel(shellGroup, sx * (w * 0.5 - 0.056), -d * 0.5 + 0.038, 0.03, baseY, mats, hd);
  }

  // 2. Structured charcoal boxy body + front/back cognac U-arch piping terminating cleanly into base skirt.
  lugRoundedPanel(shellGroup, [0, bodyCY, 0], w, h, d, shellR, shellR, mats.body, hd, 0.008);
  addArchRim(shellGroup, [0, bodyCY + 0.014, d * 0.5 - 0.001], w + 0.008, h - 0.022, 0.0085, 0.012, shellR + 0.004, mats.accent, hd);
  addArchRim(shellGroup, [0, bodyCY + 0.014, -d * 0.5 + 0.001], w + 0.008, h - 0.022, 0.0085, 0.012, shellR + 0.004, mats.accent, hd);
  if (showCaps) {
    for (const sx of [-1, 1] as const) {
      addFlushCornerWrap(shellGroup, sx, -1, w, h, bodyCY, d * 0.5 - 0.018, 0.05, shellR, 0.06, mats.accent, hd);
      addFlushCornerWrap(shellGroup, sx, -1, w, h, bodyCY, -d * 0.5 + 0.018, 0.05, shellR, 0.06, mats.accent, hd);
    }
  }
  // Solid dark inner divider deck underneath TopLid so opening reveals watertight interior structure.
  lugRoundedPanel(shellGroup, [0, topY - 0.004, 0], w - 0.036, 0.016, d - 0.036, 0.008, 0.008, mats.lining, hd, 0.002);
  if (detail) {
    box(shellGroup, [0, topY + 0.004, -0.022], [w - 0.056, 0.01, 0.008], mats.dark);
    box(shellGroup, [0, topY + 0.004, 0.032], [w - 0.056, 0.01, 0.008], mats.dark);
  }

  // 3. Rigged fold-over catalog TopLid with contoured rounded apron border, brass clasp locks, and stitched handle.
  const lidHinge = createHingeOnFrame(
    root,
    'TopLid',
    localFrame({ x: 0, y: topY + 0.004, z: -d * 0.5 + 0.006 }),
    {
      label: 'Fold-over catalog lid',
      type: 'rotate',
      axis: 'x',
      range: [-72, 0],
      alignFrame: false,
      describe: 'Swings the fold-over flight-crew chart case lid open cleanly from the rear hinge',
    },
  );
  const lid = lidHinge.group;
  // Seamless continuous curved fold-over top lid & cascading front apron (zero severed groove or top plaque bar!).
  lugRoundedPanel(lid, [0, 0.008, d * 0.5 - 0.002], w + 0.008, 0.024, d + 0.014, 0.012, 0.012, mats.bodyShade, hd, 0.005);
  lugRoundedPanel(lid, [0, -0.032, d + 0.003], w + 0.008, 0.1, 0.018, 0.012, 0.022, mats.bodyShade, hd, 0.005);
  // Inverted U-arch cognac piping wrapping ONLY the sides & bottom of the front apron (top fold stays seamlessly dark!).
  const apronRim = addArchRim(lid, [0, -0.042, d + 0.008], w + 0.012, 0.088, 0.007, 0.01, 0.024, mats.accent, hd);
  apronRim.rotation.z = Math.PI;
  // Twin brushed-brass combination clasp locks seated near the lid closure rim + stitched leather carry handle.
  for (const sx of [-1, 1]) {
    lugBox(lid, [sx * 0.145, 0.024, d * 0.72], [0.052, 0.018, 0.038], mats.brass, hd, 0.15, 1);
    box(lid, [sx * 0.145, 0.022, d * 0.72 + 0.022], [0.026, 0.012, 0.012], mats.brass);
    if (detail) {
      for (const dx of [-0.014, 0, 0.014]) {
        box(lid, [sx * 0.145 + dx, 0.034, d * 0.72], [0.008, 0.005, 0.014], mats.dark);
      }
    }
  }
  for (const sx of [-1, 1]) {
    lugBox(lid, [sx * 0.074, 0.022, d * 0.5 + 0.006], [0.02, 0.016, 0.026], mats.brass, hd, 0.2, 1);
  }
  lugStrapCurve(
    lid,
    [[-0.072, 0.022, d * 0.5 + 0.006], [-0.052, 0.06, d * 0.5 + 0.006], [0, 0.068, d * 0.5 + 0.006], [0.052, 0.06, d * 0.5 + 0.006], [0.072, 0.022, d * 0.5 + 0.006]],
    0.0115,
    mats.dark,
    hd,
  );

  // 4. Exterior snap-tab front flight-chart document pouch.
  if (showPouch) {
    lugRoundedPanel(shellGroup, [0, bodyCY - 0.036, d * 0.5 + 0.015], w * 0.76, 0.175, 0.032, 0.016, 0.014, mats.body, hd, 0.004);
    lugRoundedPanel(shellGroup, [0, bodyCY + 0.024, d * 0.5 + 0.026], w * 0.77, 0.068, 0.016, 0.012, 0.014, mats.bodyShade, hd, 0.003);
    for (const sx of [-1, 1]) {
      lugRoundedPanel(shellGroup, [sx * 0.095, bodyCY - 0.014, d * 0.5 + 0.034], 0.024, 0.056, 0.01, 0.008, 0.01, mats.accent, hd, 0.002);
      if (detail) {
        lugCyl(shellGroup, [sx * 0.095, bodyCY - 0.002, d * 0.5 + 0.04], 0.005, 0.005, 0.004, mats.brass, 'z', hd, 6);
      }
    }
  }

  // 5. Twin side snap-flap utility pockets (±X, shifted slightly toward -Z so front-left CrewTag hangs 100% clear!).
  for (const sx of [-1, 1]) {
    lugRoundedBarrelX(shellGroup, [sx * (w * 0.5 + 0.014), bodyCY - 0.036, -0.012], 0.03, 0.15, 0.105, 0.016, 0.012, mats.bodyShade, hd, 0.004);
    lugRoundedBarrelX(shellGroup, [sx * (w * 0.5 + 0.025), bodyCY + 0.012, -0.012], 0.014, 0.05, 0.108, 0.01, 0.014, mats.body, hd, 0.003);
  }

  // 6. Flush recessed rear telescoping channel frame showing visible aluminum twin guide rails + low-profile stowed handle.
  const backZ = -d * 0.5;
  addFlushRoundedRim(shellGroup, [0, bodyCY - 0.002, backZ - 0.005], 0.172, h - 0.032, 0.016, 0.014, 0.014, 0.014, mats.dark, hd);
  lugRoundedPanel(shellGroup, [0, baseY + 0.034, backZ - 0.006], 0.168, 0.034, 0.016, 0.008, 0.008, mats.dark, hd, 0.002);
  for (const sx of [-1, 1]) {
    lugRoundedPanel(shellGroup, [sx * 0.068, bodyCY - 0.002, backZ - 0.006], 0.02, h - 0.056, 0.014, 0.006, 0.006, mats.alloy, hd, 0.002);
  }
  const restLift = 0.004;
  addTelescopingHandle(root, mats, {
    topY: topY - 0.018,
    z: backZ - 0.007,
    spanX: 0.136,
    restLift,
    travel: 0.22,
    embedDepth: 0.04,
    detail,
    hd,
  });

  // 7. Detachable left-side CrewTag hung flush through the forward brass D-ring completely clear ahead of side pocket!
  lugBox(shellGroup, [-w * 0.5 - 0.004, bodyCY + 0.072, 0.076], [0.01, 0.022, 0.018], mats.accent, hd, 0.2, 1);
  lugCyl(shellGroup, [-w * 0.5 - 0.008, bodyCY + 0.06, 0.076], 0.009, 0.009, 0.008, mats.brass, 'x', hd, 8);
  const tag = addLuggageTag(root, 'CrewTag', [-w * 0.5 - 0.008, bodyCY + 0.05, 0.076], -1, mats, hd, detail, true);

  mergeStaticParts(tag, { tone: tone * 0.3, seed: 7502, namePrefix: 'CrewTag', indexed: true });
  mergeStaticParts(lid, { tone: tone * 0.3, seed: 7503, namePrefix: 'TopLid', indexed: true });
  const hNode = root.getObjectByName('TelescopingHandle');
  if (hNode) mergeStaticParts(hNode, { tone: tone * 0.3, seed: 7504, namePrefix: 'Handle', indexed: true });
  mergeStaticParts(root, {
    preserveNames: new Set(['TopLid', 'TelescopingHandle', 'CrewTag']),
    tone,
    seed: 7501,
    namePrefix: 'PilotCase',
    indexed: true,
  });

  const handleRest: [number, number, number] = [0, topY - 0.018 + restLift, backZ - 0.007];
  root.animations = [
    new T.AnimationClip('Open chart lid', 2.4, [
      rotationTrack('TopLid', 'x', [0, 0.75, 1.65, 2.4], [0, -1.05, -1.05, 0]),
    ]),
    new T.AnimationClip('Extend rear handle', 2.6, [
      slideTrack('TelescopingHandle', handleRest, 1, [0, 0.8, 1.8, 2.6], [0, 0.2, 0.2, 0]),
    ]),
  ];
}

/**
 * AL-06: Hard Equipment Case (0.60 × 0.45 × 0.26 m, real-world metre scale).
 * Rugged waterproof Pelican-style camera/instrument transit case standing on molded skid feet,
 * chamfer-matched structural stiffening ribs front & back, dark waterproof perimeter gasket lip,
 * recessed front nameplate + circular barometric pressure valve, cleanly aligned lower rear barrel hinges,
 * 4 safety-orange double-throw latches (top pair rigged), folding CarryHandle, and properly looped PriorityTag.
 */
export function buildHardEquipmentCase(
  root: T.Group,
  p: Finish,
  detail: boolean,
  rawParams?: ModelParamValues,
): void {
  const hd = p.hd;
  const colorway = typeof rawParams?.colorway === 'string' ? rawParams.colorway : 'field-orange';
  const heavyRibs = rawParams?.ribDensity === 'heavy';
  const showBumpers = rawParams?.cornerBumpers !== false;
  const tone = Math.max(0, Math.min(1, Number(rawParams?.tone ?? 0.35)));
  const mats = luggageMaterials(p, colorway, PELICAN_PRIMARY, PELICAN_ACCENT);

  const w = 0.56;
  const h = 0.355;
  const d = 0.23;
  const baseY = 0.032;
  const bodyCY = baseY + h * 0.5;
  const topY = baseY + h;
  const shellR = 0.034;
  const shellGroup = group(root, 'PelicanShell');

  // 1. Four heavy integrated molded standing skid feet touching y = 0 + lower rear barrel hinges clear of ribs.
  for (const sx of [-1, 1]) {
    lugBox(shellGroup, [sx * 0.175, baseY * 0.5 + 0.008, 0], [0.102, baseY + 0.016, d - 0.048], mats.bodyShade, hd, 0.2, 1);
  }
  // Twin rear barrel hinges seated cleanly inside the unobstructed central bay between inner ribs (±0.13) on the lower rear seam.
  for (const sx of [-1, 1]) {
    lugBox(shellGroup, [sx * 0.07, baseY + 0.022, -d * 0.5 + 0.004], [0.068, 0.026, 0.022], mats.bodyShade, hd, 0.2, 1);
    lugCyl(shellGroup, [sx * 0.07, baseY + 0.018, -d * 0.5 - 0.002], 0.011, 0.011, 0.056, mats.dark, 'x', hd, 8);
    if (detail) {
      lugCyl(shellGroup, [sx * 0.07, baseY + 0.018, -d * 0.5 - 0.002], 0.0042, 0.0042, 0.062, mats.alloy, 'x', hd, 6);
    }
  }

  // 2. Heavy chamfered polymer shell + bold recessed dark waterproof gasket seam around full perimeter.
  lugRoundedPanel(shellGroup, [0, bodyCY, 0], w, h, d, shellR, shellR, mats.body, hd, 0.014);
  addFlushRoundedRim(shellGroup, [0, bodyCY, 0.012], w + 0.014, h + 0.014, 0.016, 0.036, shellR + 0.006, shellR + 0.006, mats.dark, hd);

  // 3. Chamfer-matched structural stiffening vertical ribs sitting strictly inside flat front/back & top faces (zero overhangs!).
  const ribXs = heavyRibs ? [-0.21, -0.14, -0.06, 0.06, 0.14, 0.21] : [-0.195, -0.135, 0.135, 0.195];
  for (const rx of ribXs) {
    for (const sz of [-1, 1]) {
      lugRoundedPanel(shellGroup, [rx, bodyCY, sz * (d * 0.5 + 0.006)], 0.026, h - 0.058, 0.016, 0.009, 0.009, mats.bodyShade, hd, 0.004);
    }
    lugRoundedPanel(shellGroup, [rx, topY + 0.006, 0], 0.026, 0.014, d - 0.058, 0.007, 0.007, mats.bodyShade, hd, 0.003);
  }
  if (showBumpers) {
    for (const sx of [-1, 1] as const) {
      addFlushCornerWrap(shellGroup, sx, 1, w, h, bodyCY, 0.012, 0.048, shellR, 0.066, mats.dark, hd);
      addFlushCornerWrap(shellGroup, sx, -1, w, h, bodyCY, 0.012, 0.048, shellR, 0.066, mats.dark, hd);
    }
  }

  // 4. Front circular barometric pressure-equalization valve dial + recessed lower nameplate plaque + padlock eyelets.
  lugCyl(shellGroup, [0, bodyCY + 0.058, d * 0.5 + 0.007], 0.034, 0.036, 0.015, mats.dark, 'z', hd, 10);
  if (detail) {
    lugCyl(shellGroup, [0, bodyCY + 0.058, d * 0.5 + 0.014], 0.021, 0.023, 0.008, mats.rubber, 'z', hd, 10);
    box(shellGroup, [0, bodyCY + 0.058, d * 0.5 + 0.019], [0.008, 0.026, 0.005], mats.gunmetal);
    // Recessed front nameplate plaque on lower front center panel.
    lugRoundedPanel(shellGroup, [0, bodyCY - 0.064, d * 0.5 + 0.005], 0.14, 0.046, 0.01, 0.006, 0.006, mats.dark, hd, 0.002);
    box(shellGroup, [0, bodyCY - 0.064, d * 0.5 + 0.011], [0.118, 0.028, 0.003], mats.bodyShade);
    for (const sx of [-1, 1]) {
      lugCyl(shellGroup, [sx * 0.215, topY + 0.006, 0.048], 0.011, 0.011, 0.012, mats.dark, 'z', hd, 8);
    }
  }

  // 5. Side safety-orange double-throw latches framed by contoured molded latch-guard ribs (±X).
  for (const sx of [-1, 1]) {
    lugBox(shellGroup, [sx * (w * 0.5 + 0.01), bodyCY - 0.005, 0.012], [0.02, 0.066, 0.06], mats.accent, hd, 0.16, 1);
    for (const sy of [-0.046, 0.04]) {
      lugRoundedBarrelX(shellGroup, [sx * (w * 0.5 + 0.009), bodyCY + sy, 0.012], 0.022, 0.014, 0.088, 0.005, 0.005, mats.bodyShade, hd, 0.002);
    }
  }

  // 6. Rigged pair of safety-orange TopLatches (rotate cleanly open about X).
  const latchSpecs: ReadonlyArray<{ name: string; x: number; label: string }> = [
    { name: 'TopLatchLeft', x: -0.165, label: 'Left top toggle latch' },
    { name: 'TopLatchRight', x: 0.165, label: 'Right top toggle latch' },
  ];
  for (const ls of latchSpecs) {
    const latch = createHingeOnFrame(
      root,
      ls.name,
      localFrame({ x: ls.x, y: topY + 0.01, z: -0.01 }),
      {
        label: ls.label,
        type: 'rotate',
        axis: 'x',
        range: [-64, 0],
        alignFrame: false,
        describe: 'Flips the heavy-duty double-throw top safety latch open',
      },
    );
    lugBox(latch.group, [0, 0.008, 0.022], [0.054, 0.02, 0.054], mats.accent, hd, 0.16, 1);
    if (detail) {
      box(latch.group, [0, 0.019, 0.026], [0.034, 0.005, 0.015], mats.dark);
    }
    mergeStaticParts(latch.group, { tone: tone * 0.25, seed: ls.x < 0 ? 7603 : 7604, namePrefix: ls.name, indexed: true });
  }

  // 7. Rigged molded folding rubberized CarryHandle centered between top mount lugs.
  for (const sx of [-1, 1]) {
    lugBox(shellGroup, [sx * 0.088, topY + 0.014, 0.012], [0.026, 0.03, 0.038], mats.bodyShade, hd, 0.2, 1);
  }
  const carryHinge = createHingeOnFrame(
    root,
    'CarryHandle',
    localFrame({ x: 0, y: topY + 0.016, z: 0.012 }),
    {
      label: 'Folding carry handle',
      type: 'rotate',
      axis: 'x',
      range: [-52, 52],
      alignFrame: false,
      describe: 'Folds the heavy rubber-grip transit case carry handle forward or back',
    },
  );
  lugStrapCurve(
    carryHinge.group,
    [[-0.08, 0, 0], [-0.076, 0.044, 0], [-0.046, 0.054, 0], [0.046, 0.054, 0], [0.076, 0.044, 0], [0.08, 0, 0]],
    0.013,
    mats.bodyShade,
    hd,
  );
  lugCyl(carryHinge.group, [0, 0.054, 0], 0.016, 0.016, 0.112, mats.rubber, 'x', hd, 8);
  mergeStaticParts(carryHinge.group, { tone: tone * 0.3, seed: 7605, namePrefix: 'CarryHandle', indexed: true });

  // 8. Detachable orange PriorityTag properly looped around the right padlock eyelet and resting flush against the front face!
  const tag = group(root, 'PriorityTag', [0.088, topY + 0.018, 0.012]);
  // Closed cord collar looping cleanly AROUND the right handle mounting post, then draping over front shoulder onto front wall.
  lugStrapCurve(
    tag,
    [
      [-0.014, 0.01, -0.01],
      [0, 0.012, -0.016],
      [0.015, 0.01, 0],
      [0.012, 0.008, 0.024],
      [-0.014, 0.01, -0.01],
    ],
    0.0032,
    mats.card,
    hd,
  );
  lugStrapCurve(
    tag,
    [
      [0.006, 0.006, 0.018],
      [0.008, -0.002, d * 0.5 - 0.016],
      [0.008, -0.018, d * 0.5 - 0.004],
      [0.008, -0.046, d * 0.5 - 0.001],
    ],
    0.0032,
    mats.card,
    hd,
  );
  lugRoundedPanel(tag, [0.008, -0.082, d * 0.5 - 0.001], 0.044, 0.07, 0.009, 0.007, 0.007, mats.accent, hd, 0.002);
  if (detail) {
    box(tag, [0.008, -0.082, d * 0.5 + 0.005], [0.028, 0.048, 0.003], mats.card);
  }
  mergeStaticParts(tag, { tone: tone * 0.25, seed: 7602, namePrefix: 'PriorityTag', indexed: true });

  mergeStaticParts(root, {
    preserveNames: new Set(['CarryHandle', 'TopLatchLeft', 'TopLatchRight', 'PriorityTag']),
    tone,
    seed: 7601,
    namePrefix: 'HardEquipmentCase',
    indexed: true,
  });

  root.animations = [
    new T.AnimationClip('Fold carry handle', 2.0, [
      rotationTrack('CarryHandle', 'x', [0, 0.65, 1.35, 2.0], [0, 0.78, 0.78, 0]),
    ]),
    new T.AnimationClip('Release top latches', 2.2, [
      rotationTrack('TopLatchLeft', 'x', [0, 0.6, 1.5, 2.2], [0, -0.96, -0.96, 0]),
      rotationTrack('TopLatchRight', 'x', [0, 0.6, 1.5, 2.2], [0, -0.96, -0.96, 0]),
    ]),
  ];
}
