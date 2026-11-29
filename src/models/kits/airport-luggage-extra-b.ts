import * as T from 'three';
import type { ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, rotationTrack, type Finish } from '../parts';
import {
  addCinchStrap,
  addFlushRoundedRim,
  addGrabHandle,
  addLuggageTag,
  addRecessedWheel,
  addStandingFoot,
  addTelescopingHandle,
  addZipperTrack,
  lugBox,
  lugCyl,
  lugRoundedBarrelX,
  lugRoundedPanel,
  lugStrapCurve,
  luggageMaterials,
  slideTrack,
} from './airport-luggage-grammar';

const GOLF_PRIMARY = '#415644';
const GOLF_ACCENT = '#b48740';
const SKI_PRIMARY = '#475f76';
const SKI_ACCENT = '#b05a39';
const KIDS_PRIMARY = '#3b6d94';
const KIDS_ACCENT = '#d49a2a';
const TOTE_PRIMARY = '#26384e';
const TOTE_ACCENT = '#8f5332';

/**
 * AL-11: Golf Travel Cover Bag (0.40 × 1.24 × 0.34 m, real-world metre scale).
 * Tall padded rolling airport golf club cover on molded rear-wheel base + front rest foot,
 * twin rear stair skid rails, twin horizontal cinch straps, lower shoe pocket, hinged padded ClubHood,
 * and detachable ClubTag.
 */
export function buildGolfTravelCoverBag(
  root: T.Group,
  p: Finish,
  detail: boolean,
  rawParams?: ModelParamValues,
): void {
  const hd = p.hd;
  const colorway = typeof rawParams?.colorway === 'string' ? rawParams.colorway : 'olive-ochre';
  const showStraps = rawParams?.cinchStraps !== false;
  const tone = Math.max(0, Math.min(1, Number(rawParams?.tone ?? 0.35)));
  const mats = luggageMaterials(p, colorway, GOLF_PRIMARY, GOLF_ACCENT);

  const w = 0.36;
  const d = 0.28;
  const baseY = 0.048;
  const shellGroup = group(root, 'GolfShell');

  // 1. Molded lower hard wheel base touching y = 0 via twin rear skate wheels + twin front feet.
  lugRoundedPanel(shellGroup, [0, baseY + 0.048, 0], w + 0.016, 0.11, d + 0.016, 0.018, 0.036, mats.dark, hd, 0.006);
  for (const sx of [-1, 1]) {
    addRecessedWheel(shellGroup, sx * 0.135, -d * 0.5 + 0.036, 0.036, baseY, mats, hd);
    addStandingFoot(shellGroup, sx * 0.13, d * 0.5 - 0.042, 0.042, 0.042, baseY, mats, hd);
    // Twin rear armored stair-skid rails ascending the back spine.
    box(shellGroup, [sx * 0.095, 0.58, -d * 0.5 - 0.008], [0.026, 0.92, 0.016], mats.dark);
  }
  // 2. Tall tapered lower column + wider padded club-head upper crown.
  lugRoundedPanel(shellGroup, [0, 0.5, 0], w, 0.82, d, 0.042, 0.036, mats.body, hd, 0.012);
  lugRoundedPanel(shellGroup, [0, 1.04, -0.008], w + 0.022, 0.36, d + 0.026, 0.078, 0.024, mats.bodyShade, hd, 0.012);
  // Lower front zippered golf-shoe pocket.
  lugRoundedPanel(shellGroup, [0, 0.31, d * 0.5 + 0.022], w * 0.78, 0.32, 0.048, 0.028, 0.018, mats.bodyShade, hd, 0.006);
  addZipperTrack(shellGroup, [0, 0.445, d * 0.5 + 0.047], w * 0.58, 'x', 'z', 1, mats, hd, detail, true);

  // 3. Rigged padded front ClubHood flap over recessed dark club-mouth backing.
  lugRoundedPanel(shellGroup, [0, 0.99, d * 0.5 + 0.012], w * 0.72, 0.25, 0.016, 0.046, 0.016, mats.lining, hd, 0.003);
  const hood = createHingeOnFrame(
    root,
    'ClubHood',
    localFrame({ x: 0, y: 0.855, z: d * 0.5 + 0.02 }),
    {
      label: 'Padded club hood flap',
      type: 'rotate',
      axis: 'x',
      range: [0, 46],
      alignFrame: false,
      describe: 'Tilts the padded upper golf club access flap forward',
    },
  );
  lugRoundedPanel(hood.group, [0, 0.145, 0.012], w * 0.8, 0.28, 0.026, 0.056, 0.018, mats.body, hd, 0.006);
  addZipperTrack(hood.group, [0, 0.262, 0.026], w * 0.58, 'x', 'z', 1, mats, hd, detail, true);

  // 4. Optional twin horizontal compression cinch straps + front & top padded drag handles + ClubTag.
  if (showStraps) {
    addCinchStrap(shellGroup, 0.62, w + 0.008, d + 0.014, 0.038, mats, hd, detail);
    addCinchStrap(shellGroup, 0.83, w + 0.01, d + 0.02, 0.038, mats, hd, detail);
  }
  addGrabHandle(shellGroup, [0, 0.725, d * 0.5 + 0.006], 0.17, 'x', [0, 0, 0.036], mats, hd, detail);
  addGrabHandle(shellGroup, [0, 1.22, -0.008], 0.16, 'x', [0, 0.036, 0], mats, hd, detail);
  const tag = addLuggageTag(root, 'ClubTag', [w * 0.5 + 0.018, 0.83, 0.04], 1, mats, hd, detail);

  mergeStaticParts(tag, { tone: tone * 0.3, seed: 8102, namePrefix: 'ClubTag', indexed: true });
  mergeStaticParts(hood.group, { tone: tone * 0.3, seed: 8103, namePrefix: 'ClubHood', indexed: true });
  mergeStaticParts(root, {
    preserveNames: new Set(['ClubHood', 'ClubTag']),
    tone,
    seed: 8101,
    namePrefix: 'GolfTravelBag',
    indexed: true,
  });

  root.animations = [
    new T.AnimationClip('Open club hood', 2.2, [
      rotationTrack('ClubHood', 'x', [0, 0.7, 1.5, 2.2], [0, 0.68, 0.68, 0]),
    ]),
  ];
}

/**
 * AL-12: Ski & Snowboard Bag (1.60 × 0.28 × 0.33 m, real-world metre scale).
 * Long horizontal padded wheeled snow-sports airport bag on rigid -X skate wheels + underside skid rails,
 * reinforced nose/tail armor caps, 3 wrap-around cinch straps, center carry bridge, hinged AccessFlap, and GearTag.
 */
export function buildSkiSnowboardBag(
  root: T.Group,
  p: Finish,
  detail: boolean,
  rawParams?: ModelParamValues,
): void {
  const hd = p.hd;
  const colorway = typeof rawParams?.colorway === 'string' ? rawParams.colorway : 'slate-terracotta';
  const showStraps = rawParams?.cinchStraps !== false;
  const tone = Math.max(0, Math.min(1, Number(rawParams?.tone ?? 0.35)));
  const mats = luggageMaterials(p, colorway, SKI_PRIMARY, SKI_ACCENT);

  const w = 1.54;
  const h = 0.215;
  const d = 0.31;
  const bodyCY = 0.034 + h * 0.5;
  const topY = 0.034 + h;
  const shellGroup = group(root, 'SkiShell');

  // 1. Twin full-length rubber bottom skid rails + +X resting pad + twin -X inline wheels touching y = 0.
  for (const sz of [-1, 1]) {
    lugBox(shellGroup, [0.06, 0.016, sz * 0.095], [w * 0.82, 0.032, 0.026], mats.rubber, hd, 0.2, 1);
    const wz = sz * (d * 0.5 - 0.044);
    lugCyl(shellGroup, [-w * 0.5 + 0.056, 0.032, wz], 0.032, 0.032, 0.028, mats.rubber, 'z', hd, 9);
    lugCyl(shellGroup, [-w * 0.5 + 0.056, 0.032, wz], 0.01, 0.01, 0.048, mats.alloy, 'z', hd, 6);
    lugBox(shellGroup, [-w * 0.5 + 0.052, 0.052, wz], [0.072, 0.058, 0.054], mats.dark, hd, 0.18, 1);
  }
  lugBox(shellGroup, [w * 0.5 - 0.085, 0.016, 0], [0.068, 0.032, d * 0.66], mats.rubber, hd, 0.2, 1);

  // 2. Long padded tapered barrel body + molded dark armor nose & tail end bumpers.
  lugRoundedBarrelX(shellGroup, [0, bodyCY, 0], w, h, d, 0.052, 0.022, mats.body, hd, 0.01);
  lugRoundedBarrelX(shellGroup, [-w * 0.5 + 0.06, bodyCY, 0], 0.14, h + 0.012, d + 0.014, 0.056, 0.026, mats.dark, hd, 0.006);
  lugRoundedBarrelX(shellGroup, [w * 0.5 - 0.06, bodyCY, 0], 0.14, h + 0.012, d + 0.014, 0.056, 0.026, mats.dark, hd, 0.006);

  // 3. Rigged top central gear AccessFlap over closed dark interior lining.
  lugRoundedBarrelX(shellGroup, [0, topY - 0.008, 0], 0.58, 0.016, d * 0.66, 0.008, 0.008, mats.lining, hd, 0.002);
  const flap = createHingeOnFrame(
    root,
    'AccessFlap',
    localFrame({ x: 0, y: topY - 0.002, z: -d * 0.34 }),
    {
      label: 'Ski access flap',
      type: 'rotate',
      axis: 'x',
      range: [-48, 0],
      alignFrame: false,
      describe: 'Lifts the central padded top ski & boot loading hatch open',
    },
  );
  lugRoundedBarrelX(flap.group, [0, 0.009, d * 0.34], 0.62, 0.018, d * 0.7, 0.008, 0.008, mats.bodyShade, hd, 0.004);
  addZipperTrack(flap.group, [0, 0.014, d * 0.68], 0.5, 'x', 'z', 1, mats, hd, detail, true);

  // 4. Three flush terracotta wrap-around compression cinch straps hugging the barrel profile cleanly.
  if (showStraps) {
    for (const sx of [-0.46, 0, 0.46]) {
      const band = addFlushRoundedRim(shellGroup, [sx, bodyCY, 0], d + 0.022, h + 0.022, 0.012, 0.04, 0.058, 0.028, mats.accent, hd);
      band.rotation.y = Math.PI / 2;
      lugBox(shellGroup, [sx, topY + 0.016, 0.04], [0.048, 0.014, 0.044], mats.dark, hd, 0.16, 1);
    }
  }
  addGrabHandle(shellGroup, [w * 0.5 + 0.008, bodyCY + 0.01, 0], 0.14, 'z', [0.036, 0, 0], mats, hd, detail);
  addGrabHandle(shellGroup, [0, bodyCY + 0.01, d * 0.5 + 0.008], 0.18, 'x', [0, 0, 0.034], mats, hd, detail);
  const tag = addLuggageTag(root, 'GearTag', [w * 0.5 + 0.038, bodyCY - 0.01, 0.035], 1, mats, hd, detail);

  mergeStaticParts(tag, { tone: tone * 0.3, seed: 8202, namePrefix: 'GearTag', indexed: true });
  mergeStaticParts(flap.group, { tone: tone * 0.3, seed: 8203, namePrefix: 'AccessFlap', indexed: true });
  mergeStaticParts(root, {
    preserveNames: new Set(['AccessFlap', 'GearTag']),
    tone,
    seed: 8201,
    namePrefix: 'SkiBag',
    indexed: true,
  });

  root.animations = [
    new T.AnimationClip('Open ski flap', 2.2, [
      rotationTrack('AccessFlap', 'x', [0, 0.7, 1.5, 2.2], [0, -0.72, -0.72, 0]),
    ]),
  ];
}

/**
 * AL-13: Kids Ride-On Suitcase (0.48 × 0.37 × 0.25 m, real-world metre scale).
 * Contoured saddle-top hardshell ride-on airport roller on 4 chunky yellow wheels, front steering horns,
 * footrest pegs, hinged top SeatHatch, and detachable front TowStrap.
 */
export function buildKidsRideOnSuitcase(
  root: T.Group,
  p: Finish,
  detail: boolean,
  rawParams?: ModelParamValues,
): void {
  const hd = p.hd;
  const colorway = typeof rawParams?.colorway === 'string' ? rawParams.colorway : 'sky-yellow';
  const showHorns = rawParams?.steeringHorns !== false;
  const tone = Math.max(0, Math.min(1, Number(rawParams?.tone ?? 0.35)));
  const mats = luggageMaterials(p, colorway, KIDS_PRIMARY, KIDS_ACCENT);

  const w = 0.45;
  const h = 0.255;
  const d = 0.215;
  const wheelR = 0.044;
  const bodyCY = 0.042 + h * 0.5;
  const topY = 0.042 + h;
  const shellGroup = group(root, 'RideOnShell');

  // 1. Four wide chunky ride-on wheels flush on y = 0 with molded wheel arches & alloy hubcaps.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const wx = sx * 0.148;
      const wz = sz * (d * 0.5 + 0.008);
      lugCyl(shellGroup, [wx, wheelR, wz], wheelR, wheelR, 0.032, mats.dark, 'z', hd, 10);
      lugCyl(shellGroup, [wx, wheelR, wz + sz * 0.012], wheelR * 0.58, wheelR * 0.58, 0.014, mats.accent, 'z', hd, 8);
    }
    // Through-axle spanning each wheel pair cleanly.
    lugCyl(shellGroup, [sx * 0.148, wheelR, 0], 0.01, 0.01, d + 0.02, mats.alloy, 'z', hd, 6);
  }
  // 2. Sculpted saddle-profile hardshell body (higher front nose & rear tail flanking dipped seat deck).
  lugRoundedBarrelX(shellGroup, [0, bodyCY - 0.012, 0], w, h - 0.02, d, 0.056, 0.048, mats.body, hd, 0.012);
  lugRoundedBarrelX(shellGroup, [0.145, bodyCY + 0.046, 0], 0.16, 0.15, d - 0.012, 0.064, 0.032, mats.body, hd, 0.01);
  lugRoundedBarrelX(shellGroup, [-0.155, bodyCY + 0.036, 0], 0.14, 0.135, d - 0.012, 0.056, 0.028, mats.body, hd, 0.01);
  // Center perimeter yellow rubber gasket bumper strip separating left & right clam shells.
  lugRoundedBarrelX(shellGroup, [0, bodyCY - 0.012, 0], w + 0.012, h - 0.008, 0.024, 0.058, 0.05, mats.accent, hd, 0.003);

  // 3. Front grip horns rooted deeply into the blue nose (±Z on +X nose) + side molded footrest pegs.
  if (showHorns) {
    for (const sz of [-1, 1]) {
      lugStrapCurve(
        shellGroup,
        [[0.145, topY - 0.028, sz * 0.044], [0.162, topY + 0.046, sz * 0.068], [0.184, topY + 0.068, sz * 0.088]],
        0.014,
        mats.accent,
        hd,
      );
      lugCyl(shellGroup, [0.12, 0.105, sz * (d * 0.5 + 0.016)], 0.014, 0.014, 0.036, mats.dark, 'z', hd, 8);
    }
  }
  // 4. Rigged contoured saddle SeatHatch over dark interior tray + detachable front TowStrap.
  lugRoundedBarrelX(shellGroup, [-0.01, topY - 0.022, 0], 0.19, 0.016, d * 0.72, 0.008, 0.008, mats.lining, hd, 0.002);
  const hatch = createHingeOnFrame(
    root,
    'SeatHatch',
    localFrame({ x: -0.01, y: topY - 0.016, z: -d * 0.34 }),
    {
      label: 'Saddle seat hatch',
      type: 'rotate',
      axis: 'x',
      range: [-50, 0],
      alignFrame: false,
      describe: 'Lifts the central contoured ride-on luggage saddle lid open',
    },
  );
  lugRoundedBarrelX(hatch.group, [0, 0.01, d * 0.34], 0.21, 0.022, d * 0.76, 0.012, 0.01, mats.bodyShade, hd, 0.004);
  if (detail) {
    box(hatch.group, [0, 0.022, d * 0.34], [0.14, 0.006, d * 0.44], mats.accent);
  }
  const tow = group(root, 'TowStrap', [w * 0.5 + 0.006, bodyCY - 0.01, 0]);
  lugCyl(shellGroup, [w * 0.5 + 0.004, bodyCY - 0.01, 0], 0.014, 0.014, 0.016, mats.dark, 'y', hd, 8);
  lugStrapCurve(
    tow,
    [[0, 0, 0], [0.032, -0.024, 0.012], [0.048, -0.072, 0.018], [0.028, -0.095, -0.012], [0.006, -0.04, -0.016], [0, 0, 0]],
    0.008,
    mats.accent,
    hd,
  );

  mergeStaticParts(tow, { tone: tone * 0.3, seed: 8302, namePrefix: 'TowStrap', indexed: true });
  mergeStaticParts(hatch.group, { tone: tone * 0.3, seed: 8303, namePrefix: 'SeatHatch', indexed: true });
  mergeStaticParts(root, {
    preserveNames: new Set(['SeatHatch', 'TowStrap']),
    tone,
    seed: 8301,
    namePrefix: 'KidsRideOn',
    indexed: true,
  });

  root.animations = [
    new T.AnimationClip('Open seat hatch', 2.2, [
      rotationTrack('SeatHatch', 'x', [0, 0.7, 1.5, 2.2], [0, -0.74, -0.74, 0]),
    ]),
  ];
}

/**
 * AL-14: Rolling Laptop Tote (0.42 × 0.72 × 0.25 m, real-world metre scale).
 * Compact under-seat mobile business tote roller on twin rear recessed wheels + front stand feet,
 * wide horizontal laptop chassis, hinged FrontAccordion pocket, twin leather top shoulder handles,
 * tall rear TelescopingHandle, and detachable LuggageTag.
 */
export function buildRollingLaptopTote(
  root: T.Group,
  p: Finish,
  detail: boolean,
  rawParams?: ModelParamValues,
): void {
  const hd = p.hd;
  const colorway = typeof rawParams?.colorway === 'string' ? rawParams.colorway : 'navy-copper';
  const showSidePocket = rawParams?.sidePocket !== false;
  const tone = Math.max(0, Math.min(1, Number(rawParams?.tone ?? 0.35)));
  const mats = luggageMaterials(p, colorway, TOTE_PRIMARY, TOTE_ACCENT);

  const w = 0.4;
  const h = 0.34;
  const d = 0.21;
  const baseY = 0.044;
  const bodyCY = baseY + h * 0.5;
  const topY = baseY + h;
  const shellGroup = group(root, 'ToteShell');

  // 1. Contoured lower bumper skirt + twin recessed rear skate wheels + twin front stand feet touching y = 0.
  lugRoundedPanel(shellGroup, [0, baseY + 0.015, 0], w + 0.012, 0.038, d + 0.012, 0.012, 0.018, mats.dark, hd, 0.004);
  for (const sx of [-1, 1]) {
    addRecessedWheel(shellGroup, sx * 0.15, -d * 0.5 + 0.034, 0.032, baseY, mats, hd);
    addStandingFoot(shellGroup, sx * 0.148, d * 0.5 - 0.038, 0.034, 0.034, baseY, mats, hd);
  }

  // 2. Crisp under-seat laptop tote body + twin leather top tote shoulder arches.
  lugRoundedPanel(shellGroup, [0, bodyCY, 0], w, h, d, 0.028, 0.024, mats.body, hd, 0.009);
  for (const sz of [-1, 1]) {
    lugStrapCurve(
      shellGroup,
      [
        [-0.088, topY - 0.018, sz * 0.068],
        [-0.072, topY + 0.095, sz * 0.056],
        [0, topY + 0.125, sz * 0.042],
        [0.072, topY + 0.095, sz * 0.056],
        [0.088, topY - 0.018, sz * 0.068],
      ],
      0.0095,
      mats.accent,
      hd,
    );
  }
  if (showSidePocket) {
    lugRoundedBarrelX(shellGroup, [-w * 0.5 - 0.014, bodyCY - 0.032, 0], 0.034, 0.165, 0.125, 0.016, 0.012, mats.bodyShade, hd, 0.004);
  }
  // Rear luggage pass-through strap + twin telescoping spine channels.
  for (const sx of [-1, 1]) {
    lugRoundedPanel(shellGroup, [sx * 0.07, bodyCY + 0.005, -d * 0.5 - 0.005], 0.022, h * 0.84, 0.016, 0.009, 0.009, mats.dark, hd, 0.002);
  }
  box(shellGroup, [0, bodyCY - 0.01, -d * 0.5 - 0.015], [w * 0.72, 0.044, 0.008], mats.accent);

  // 3. Rigged gusseted FrontAccordion organizer flap over closed dark backing.
  lugRoundedPanel(shellGroup, [0, bodyCY - 0.01, d * 0.5 + 0.004], w * 0.82, 0.22, 0.012, 0.018, 0.012, mats.lining, hd, 0.002);
  const acc = createHingeOnFrame(
    root,
    'FrontAccordion',
    localFrame({ x: 0, y: bodyCY - 0.12, z: d * 0.5 + 0.012 }),
    {
      label: 'Front accordion organizer',
      type: 'rotate',
      axis: 'x',
      range: [0, 32],
      alignFrame: false,
      describe: 'Tilts the front laptop business organizer pocket open',
    },
  );
  lugRoundedPanel(acc.group, [0, 0.115, 0.012], w * 0.86, 0.235, 0.026, 0.022, 0.014, mats.bodyShade, hd, 0.005);
  addZipperTrack(acc.group, [0, 0.214, 0.026], w * 0.66, 'x', 'z', 1, mats, hd, detail, true);

  // 4. Tall rear twin-tube TelescopingHandle (clamped inside tote floor) + detachable right-side LuggageTag.
  const restLift = 0.24;
  addTelescopingHandle(root, mats, {
    topY,
    z: -d * 0.5 + 0.022,
    spanX: 0.14,
    restLift,
    travel: 0.2,
    embedDepth: 0.06,
    detail,
    hd,
  });
  lugCyl(shellGroup, [w * 0.5 + 0.005, bodyCY + 0.062, 0.032], 0.011, 0.011, 0.008, mats.brass, 'x', hd, 8);
  const tag = addLuggageTag(root, 'LuggageTag', [w * 0.5 + 0.008, bodyCY + 0.045, 0.032], 1, mats, hd, detail);

  mergeStaticParts(tag, { tone: tone * 0.3, seed: 8402, namePrefix: 'LuggageTag', indexed: true });
  mergeStaticParts(acc.group, { tone: tone * 0.3, seed: 8403, namePrefix: 'Accordion', indexed: true });
  const hNode = root.getObjectByName('TelescopingHandle');
  if (hNode) mergeStaticParts(hNode, { tone: tone * 0.3, seed: 8404, namePrefix: 'Handle', indexed: true });
  mergeStaticParts(root, {
    preserveNames: new Set(['TelescopingHandle', 'FrontAccordion', 'LuggageTag']),
    tone,
    seed: 8401,
    namePrefix: 'LaptopTote',
    indexed: true,
  });

  const handleRest: [number, number, number] = [0, topY + restLift, -d * 0.5 + 0.022];
  root.animations = [
    new T.AnimationClip('Extend tote handle', 2.6, [
      slideTrack('TelescopingHandle', handleRest, 1, [0, 0.8, 1.8, 2.6], [0, 0.18, 0.18, 0]),
    ]),
    new T.AnimationClip('Open laptop organizer', 2.2, [
      rotationTrack('FrontAccordion', 'x', [0, 0.7, 1.5, 2.2], [0, 0.48, 0.48, 0]),
    ]),
  ];
}
