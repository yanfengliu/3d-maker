import * as T from 'three';
import type { ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, rotationTrack, type Finish } from '../parts';
import {
  addFlushCornerWrap,
  addFlushRoundedRim,
  addGrabHandle,
  addLuggageTag,
  addStandingFoot,
  addZipperTrack,
  lugBox,
  lugCyl,
  lugRoundedPanel,
  lugStrapCurve,
  luggageMaterials,
} from './airport-luggage-grammar';

const PET_PRIMARY = '#475f76';
const PET_ACCENT = '#b05a39';
const GARMENT_PRIMARY = '#26384e';
const GARMENT_ACCENT = '#8f5332';
const VALISE_PRIMARY = '#6e3f27';
const VALISE_ACCENT = '#c0974c';
const HATBOX_PRIMARY = '#c6bfb2';
const HATBOX_ACCENT = '#a65a52';

/**
 * AL-07: Airline Pet Carrier (0.37 × 0.39 × 0.54 m, real-world metre scale).
 * IATA-style hard two-piece molded cabin/cargo pet kennel with bolted waist flange, side vent louvers,
 * top arched carry handle, hinged steel-bar CarrierDoor over solid padded interior, and detachable PetTag.
 */
export function buildAirlinePetCarrier(
  root: T.Group,
  p: Finish,
  detail: boolean,
  rawParams?: ModelParamValues,
): void {
  const hd = p.hd;
  const colorway = typeof rawParams?.colorway === 'string' ? rawParams.colorway : 'slate-terracotta';
  const showBowls = rawParams?.foodBowl !== false;
  const tone = Math.max(0, Math.min(1, Number(rawParams?.tone ?? 0.35)));
  const mats = luggageMaterials(p, colorway, PET_PRIMARY, PET_ACCENT);

  const w = 0.35;
  const h = 0.34;
  const d = 0.52;
  const baseY = 0.018;
  const shellGroup = group(root, 'CarrierShell');

  // 1. Four low-profile molded base corner skid pads touching y = 0.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      lugBox(shellGroup, [sx * 0.125, 0.012, sz * 0.195], [0.056, 0.024, 0.072], mats.rubber, hd, 0.2, 1);
    }
  }
  // 2. Lower molded basin + bolted contrast waist flange + upper vented canopy.
  lugRoundedPanel(shellGroup, [0, baseY + 0.088, 0], w, 0.165, d, 0.026, 0.044, mats.bodyShade, hd, 0.008);
  lugRoundedPanel(shellGroup, [0, baseY + 0.172, 0], w + 0.024, 0.026, d + 0.018, 0.016, 0.016, mats.accent, hd, 0.004);
  lugRoundedPanel(shellGroup, [0, baseY + 0.256, 0], w - 0.014, 0.165, d - 0.012, 0.068, 0.02, mats.body, hd, 0.009);
  if (detail) {
    for (const sx of [-1, 1]) {
      for (const sz of [-0.18, 0, 0.18]) {
        lugCyl(shellGroup, [sx * (w * 0.5 + 0.006), baseY + 0.172, sz], 0.007, 0.007, 0.032, mats.dark, 'y', hd, 6);
      }
      // Side ventilation window slots on upper canopy (±X).
      for (let i = -2; i <= 2; i++) {
        box(shellGroup, [sx * (w * 0.5 - 0.004), baseY + 0.255, i * 0.062], [0.01, 0.074, 0.024], mats.lining);
      }
    }
  }
  // Solid dark recessed kennel interior backing behind the barred door (watertight, zero hollow hole!).
  lugRoundedPanel(shellGroup, [0, baseY + 0.165, d * 0.5 - 0.004], w * 0.68, h * 0.72, 0.018, 0.042, 0.026, mats.lining, hd, 0.002);
  addFlushRoundedRim(shellGroup, [0, baseY + 0.165, d * 0.5 + 0.006], w * 0.74, h * 0.78, 0.02, 0.018, 0.048, 0.032, mats.dark, hd);

  // 3. Rigged hinged steel-wire front CarrierDoor (rotates about Y on left hinge edge).
  const doorHinge = createHingeOnFrame(
    root,
    'CarrierDoor',
    localFrame({ x: -w * 0.34, y: baseY + 0.165, z: d * 0.5 + 0.014 }),
    {
      label: 'Front grille door',
      type: 'rotate',
      axis: 'y',
      range: [-102, 0],
      alignFrame: false,
      describe: 'Swings the barred steel airline kennel front door open',
    },
  );
  const door = doorHinge.group;
  const dw = w * 0.68;
  const dh = h * 0.72;
  addFlushRoundedRim(door, [dw * 0.5, 0, 0], dw, dh, 0.012, 0.012, 0.04, 0.026, mats.alloy, hd);
  for (let i = 1; i <= 4; i++) {
    lugCyl(door, [(dw * i) / 5, 0, 0], 0.0038, 0.0038, dh - 0.022, mats.alloy, 'y', hd, 6);
  }
  for (const ry of [-0.058, 0.004, 0.064]) {
    lugCyl(door, [dw * 0.5, ry, 0], 0.0038, 0.0038, dw - 0.022, mats.alloy, 'x', hd, 6);
  }
  lugBox(door, [dw - 0.018, 0.012, 0.008], [0.024, 0.046, 0.016], mats.accent, hd, 0.16, 1);
  if (showBowls) {
    lugCyl(door, [dw * 0.5, -0.056, 0.018], 0.036, 0.028, 0.034, mats.card, 'y', hd, 10);
  }

  // 4. Top arched carry handle + detachable airline live-animal PetTag.
  addGrabHandle(shellGroup, [0, baseY + h - 0.002, 0], 0.16, 'z', [0, 0.04, 0], mats, hd, detail);
  const tag = addLuggageTag(root, 'PetTag', [w * 0.5 + 0.014, baseY + 0.172, 0.16], 1, mats, hd, detail);

  mergeStaticParts(tag, { tone: tone * 0.3, seed: 7702, namePrefix: 'PetTag', indexed: true });
  mergeStaticParts(door, { tone: tone * 0.25, seed: 7703, namePrefix: 'CarrierDoor', indexed: true });
  mergeStaticParts(root, {
    preserveNames: new Set(['CarrierDoor', 'PetTag']),
    tone,
    seed: 7701,
    namePrefix: 'PetCarrier',
    indexed: true,
  });

  root.animations = [
    new T.AnimationClip('Open kennel door', 2.4, [
      rotationTrack('CarrierDoor', 'y', [0, 0.75, 1.65, 2.4], [0, -1.35, -1.35, 0]),
    ]),
  ];
}

/**
 * AL-08: Folding Garment Bag (0.56 × 0.58 × 0.23 m, real-world metre scale).
 * Structured tri-fold suit carrier on molded base feet with contrast edge piping, twin front gusseted pockets,
 * hinged FrontZipFlap, swiveling steel HangerHook, arched top grip, and detachable ShoulderStrap.
 */
export function buildFoldingGarmentBag(
  root: T.Group,
  p: Finish,
  detail: boolean,
  rawParams?: ModelParamValues,
): void {
  const hd = p.hd;
  const colorway = typeof rawParams?.colorway === 'string' ? rawParams.colorway : 'navy-copper';
  const showStrap = rawParams?.shoulderStrap !== false;
  const tone = Math.max(0, Math.min(1, Number(rawParams?.tone ?? 0.35)));
  const mats = luggageMaterials(p, colorway, GARMENT_PRIMARY, GARMENT_ACCENT);

  const w = 0.54;
  const h = 0.48;
  const d = 0.19;
  const baseY = 0.026;
  const bodyCY = baseY + h * 0.5;
  const topY = baseY + h;
  const shellGroup = group(root, 'GarmentShell');

  // 1. Four wide base stand feet touching y = 0 + reinforced leather base bumper bar.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addStandingFoot(shellGroup, sx * 0.19, sz * 0.062, 0.036, 0.032, baseY, mats, hd);
    }
  }
  lugRoundedPanel(shellGroup, [0, baseY + 0.016, 0], w + 0.016, 0.036, d + 0.018, 0.012, 0.014, mats.dark, hd, 0.004);

  // 2. Folded suit-carrier main folio body + saddle-leather perimeter edge piping + tri-fold side gusset seam.
  lugRoundedPanel(shellGroup, [0, bodyCY, 0], w, h, d, 0.038, 0.024, mats.body, hd, 0.01);
  addFlushRoundedRim(shellGroup, [0, bodyCY + 0.018, d * 0.5 - 0.001], w + 0.008, h - 0.028, 0.01, 0.012, 0.042, 0.024, mats.accent, hd);
  addFlushRoundedRim(shellGroup, [0, bodyCY + 0.018, -d * 0.5 + 0.001], w + 0.008, h - 0.028, 0.01, 0.012, 0.042, 0.024, mats.accent, hd);
  addFlushRoundedRim(shellGroup, [0, bodyCY + 0.018, 0], w + 0.01, h - 0.026, 0.008, 0.012, 0.043, 0.025, mats.rubber, hd);

  // 3. Lower twin front shoe/accessory gusset pockets + upper rigged FrontZipFlap.
  for (const sx of [-1, 1]) {
    lugRoundedPanel(shellGroup, [sx * 0.128, bodyCY - 0.1, d * 0.5 + 0.016], 0.215, 0.18, 0.032, 0.022, 0.014, mats.bodyShade, hd, 0.005);
    addZipperTrack(shellGroup, [sx * 0.128, bodyCY - 0.024, d * 0.5 + 0.033], 0.16, 'x', 'z', 1, mats, hd, detail, false);
  }
  lugRoundedPanel(shellGroup, [0, bodyCY + 0.105, d * 0.5 + 0.005], 0.42, 0.135, 0.012, 0.02, 0.012, mats.lining, hd, 0.002);
  const flap = createHingeOnFrame(
    root,
    'FrontZipFlap',
    localFrame({ x: 0, y: bodyCY + 0.036, z: d * 0.5 + 0.012 }),
    {
      label: 'Front garment pocket flap',
      type: 'rotate',
      axis: 'x',
      range: [0, 38],
      alignFrame: false,
      describe: 'Tilts the upper wide garment document pocket outward',
    },
  );
  lugRoundedPanel(flap.group, [0, 0.072, 0.008], 0.445, 0.148, 0.018, 0.024, 0.012, mats.body, hd, 0.004);
  addZipperTrack(flap.group, [0, 0.132, 0.018], 0.34, 'x', 'z', 1, mats, hd, detail, true);

  // 4. Back full-width boarding pass sleeve + luggage trolley band.
  lugRoundedPanel(shellGroup, [0, bodyCY, -d * 0.5 - 0.008], w * 0.82, h * 0.68, 0.016, 0.02, 0.014, mats.bodyShade, hd, 0.003);
  box(shellGroup, [0, bodyCY, -d * 0.5 - 0.018], [w * 0.84, 0.048, 0.008], mats.accent);

  // 5. Top padded carry handle + rigged swiveling steel closet HangerHook.
  addGrabHandle(shellGroup, [0, topY - 0.002, 0.036], 0.155, 'x', [0, 0.04, 0], mats, hd, detail);
  const hook = createHingeOnFrame(
    root,
    'HangerHook',
    localFrame({ x: 0, y: topY + 0.004, z: -0.022 }),
    {
      label: 'Swivel hanger hook',
      type: 'rotate',
      axis: 'y',
      range: [-90, 90],
      alignFrame: false,
      describe: 'Rotates the brushed-steel folding garment hanger hook',
    },
  );
  lugCyl(hook.group, [0, 0.014, 0], 0.014, 0.016, 0.024, mats.dark, 'y', hd, 8);
  lugStrapCurve(
    hook.group,
    [[0, 0.024, 0], [0, 0.052, 0], [-0.018, 0.072, 0], [0.004, 0.088, 0], [0.024, 0.072, 0], [0.018, 0.052, 0]],
    0.0046,
    mats.alloy,
    hd,
  );

  // 6. Detachable draped ShoulderStrap clipped to brass side D-rings.
  const strap = group(root, 'ShoulderStrap');
  for (const sx of [-1, 1]) {
    lugCyl(shellGroup, [sx * (w * 0.5 + 0.006), topY - 0.06, 0], 0.014, 0.014, 0.01, mats.brass, 'x', hd, 8);
  }
  if (showStrap) {
    lugStrapCurve(
      strap,
      [
        [-w * 0.5 - 0.004, topY - 0.06, 0],
        [-0.24, bodyCY + 0.04, d * 0.5 + 0.04],
        [0, bodyCY - 0.04, d * 0.5 + 0.046],
        [0.24, bodyCY + 0.04, d * 0.5 + 0.04],
        [w * 0.5 + 0.004, topY - 0.06, 0],
      ],
      0.01,
      mats.accent,
      hd,
    );
    lugRoundedPanel(strap, [0, bodyCY - 0.042, d * 0.5 + 0.052], 0.14, 0.044, 0.016, 0.012, 0.012, mats.dark, hd, 0.003);
  } else {
    // Minimal tucked brass hook keeper so detach/toggle remains valid even when strap param off.
    lugBox(strap, [w * 0.5 + 0.01, topY - 0.085, 0], [0.01, 0.038, 0.018], mats.accent, hd, 0.2, 1);
  }

  mergeStaticParts(strap, { tone: tone * 0.3, seed: 7802, namePrefix: 'ShoulderStrap', indexed: true });
  mergeStaticParts(flap.group, { tone: tone * 0.3, seed: 7803, namePrefix: 'FrontFlap', indexed: true });
  mergeStaticParts(hook.group, { tone: tone * 0.25, seed: 7804, namePrefix: 'HangerHook', indexed: true });
  mergeStaticParts(root, {
    preserveNames: new Set(['FrontZipFlap', 'HangerHook', 'ShoulderStrap']),
    tone,
    seed: 7801,
    namePrefix: 'GarmentBag',
    indexed: true,
  });

  root.animations = [
    new T.AnimationClip('Swivel hanger hook', 2.4, [
      rotationTrack('HangerHook', 'y', [0, 0.7, 1.7, 2.4], [0, 1.35, -1.1, 0]),
    ]),
    new T.AnimationClip('Open garment pocket', 2.2, [
      rotationTrack('FrontZipFlap', 'x', [0, 0.7, 1.5, 2.2], [0, 0.55, 0.55, 0]),
    ]),
  ];
}

/**
 * AL-09: Vintage Leather Valise (0.54 × 0.42 × 0.22 m, real-world metre scale).
 * Heritage belted saddle-leather suitcase with 8 brass corner caps, twin full-wrap leather harness straps
 * with brass roller buckles, dual brass flip clasps, rigged TopHandle, and detachable vintage LuggageTag.
 */
export function buildVintageLeatherValise(
  root: T.Group,
  p: Finish,
  detail: boolean,
  rawParams?: ModelParamValues,
): void {
  const hd = p.hd;
  const colorway = typeof rawParams?.colorway === 'string' ? rawParams.colorway : 'saddle-brass';
  const showBelts = rawParams?.leatherBelts !== false;
  const tone = Math.max(0, Math.min(1, Number(rawParams?.tone ?? 0.35)));
  const mats = luggageMaterials(p, colorway, VALISE_PRIMARY, VALISE_ACCENT);

  const w = 0.52;
  const h = 0.345;
  const d = 0.205;
  const baseY = 0.022;
  const bodyCY = baseY + h * 0.5;
  const topY = baseY + h;
  const shellR = 0.026;
  const shellGroup = group(root, 'ValiseShell');

  // 1. Four brass-capped heritage base dome feet touching y = 0.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      lugCyl(shellGroup, [sx * 0.195, baseY * 0.5 + 0.004, sz * 0.068], 0.018, 0.014, baseY + 0.008, mats.brass, 'y', hd, 8);
    }
  }
  // 2. Saddle-leather structured case body + center seam piping + 8 riveted brass corner guards.
  lugRoundedPanel(shellGroup, [0, bodyCY, 0], w, h, d, shellR, shellR, mats.body, hd, 0.01);
  addFlushRoundedRim(shellGroup, [0, bodyCY, 0.016], w + 0.01, h + 0.01, 0.01, 0.014, shellR + 0.005, shellR + 0.005, mats.dark, hd);
  for (const sx of [-1, 1] as const) {
    for (const sy of [-1, 1] as const) {
      addFlushCornerWrap(shellGroup, sx, sy, w, h, bodyCY, d * 0.5 - 0.02, 0.048, shellR, 0.064, mats.accent, hd);
      addFlushCornerWrap(shellGroup, sx, sy, w, h, bodyCY, -d * 0.5 + 0.02, 0.048, shellR, 0.064, mats.accent, hd);
    }
  }
  // 3. Twin vertical wrap-around heritage harness belts with brass roller buckles.
  if (showBelts) {
    for (const sx of [-1, 1]) {
      const bx = sx * 0.145;
      for (const sz of [-1, 1]) {
        box(shellGroup, [bx, bodyCY, sz * (d * 0.5 + 0.006)], [0.032, h + 0.008, 0.009], mats.bodyShade);
      }
      box(shellGroup, [bx, topY + 0.006, 0], [0.032, 0.009, d + 0.014], mats.bodyShade);
      box(shellGroup, [bx, baseY - 0.002, 0], [0.032, 0.009, d + 0.014], mats.bodyShade);
      lugBox(shellGroup, [bx, bodyCY + 0.032, d * 0.5 + 0.013], [0.042, 0.042, 0.014], mats.brass, hd, 0.16, 1);
      if (detail) {
        box(shellGroup, [bx, bodyCY + 0.032, d * 0.5 + 0.018], [0.024, 0.022, 0.006], mats.dark);
      }
    }
  }
  // 4. Twin top brass latch clasps flanking the rigged TopHandle + rear brass hinges.
  for (const sx of [-1, 1]) {
    lugBox(shellGroup, [sx * 0.195, topY + 0.012, 0.018], [0.044, 0.02, 0.038], mats.brass, hd, 0.15, 1);
    lugCyl(shellGroup, [sx * 0.165, baseY + 0.016, -d * 0.5 - 0.004], 0.009, 0.009, 0.046, mats.brass, 'x', hd, 8);
  }
  const topHandle = createHingeOnFrame(
    root,
    'TopHandle',
    localFrame({ x: 0, y: topY + 0.006, z: 0 }),
    {
      label: 'Stitched leather handle',
      type: 'rotate',
      axis: 'x',
      range: [-48, 48],
      alignFrame: false,
      describe: 'Pivots the classic stitched leather suitcase handle upright or flat',
    },
  );
  lugStrapCurve(
    topHandle.group,
    [[-0.078, 0, 0], [-0.056, 0.048, 0], [0, 0.058, 0], [0.056, 0.048, 0], [0.078, 0, 0]],
    0.0125,
    mats.dark,
    hd,
  );
  for (const sx of [-1, 1]) {
    lugBox(shellGroup, [sx * 0.082, topY + 0.008, 0], [0.022, 0.018, 0.028], mats.brass, hd, 0.2, 1);
  }
  const tag = addLuggageTag(root, 'LuggageTag', [w * 0.5 + 0.008, bodyCY + 0.055, 0.016], 1, mats, hd, detail);
  lugCyl(shellGroup, [w * 0.5 + 0.006, bodyCY + 0.072, 0.016], 0.011, 0.011, 0.008, mats.brass, 'x', hd, 8);

  mergeStaticParts(tag, { tone: tone * 0.3, seed: 7902, namePrefix: 'LuggageTag', indexed: true });
  mergeStaticParts(topHandle.group, { tone: tone * 0.3, seed: 7903, namePrefix: 'TopHandle', indexed: true });
  mergeStaticParts(root, {
    preserveNames: new Set(['TopHandle', 'LuggageTag']),
    tone,
    seed: 7901,
    namePrefix: 'VintageValise',
    indexed: true,
  });

  root.animations = [
    new T.AnimationClip('Swing valise handle', 2.0, [
      rotationTrack('TopHandle', 'x', [0, 0.5, 1.5, 2.0], [0, 0.68, -0.52, 0]),
    ]),
  ];
}

/**
 * AL-10: Hardshell Hatbox Case (0.37 × 0.40 × 0.23 m, real-world metre scale).
 * Sculptural round vintage-modern vanity hatbox standing upright on curved cradle feet with contrast trim rings,
 * brass clasp lock, top leather grip, hinged HatboxLid over dark lining deck, and detachable ShoulderStrap.
 */
export function buildHardshellHatboxCase(
  root: T.Group,
  p: Finish,
  detail: boolean,
  rawParams?: ModelParamValues,
): void {
  const hd = p.hd;
  const colorway = typeof rawParams?.colorway === 'string' ? rawParams.colorway : 'cream-rose';
  const showStrap = rawParams?.shoulderStrap !== false;
  const tone = Math.max(0, Math.min(1, Number(rawParams?.tone ?? 0.35)));
  const mats = luggageMaterials(p, colorway, HATBOX_PRIMARY, HATBOX_ACCENT);

  const radius = 0.172;
  const depth = 0.195;
  const cy = radius + 0.016;
  const shellGroup = group(root, 'HatboxShell');

  // 1. Twin curved lower brass-capped cradle stand feet resting flush on y = 0.
  for (const sx of [-1, 1]) {
    lugBox(shellGroup, [sx * 0.092, 0.018, 0], [0.044, 0.036, depth - 0.036], mats.accent, hd, 0.2, 1);
    lugCyl(shellGroup, [sx * 0.092, 0.01, 0], 0.016, 0.014, 0.02, mats.brass, 'y', hd, 8);
  }
  // 2. Cylindrical vanity hatbox drum (main rear + center body) with contrast rim bands & trolley pass-through.
  lugCyl(shellGroup, [0, cy, -0.018], radius, radius, depth - 0.036, mats.body, 'z', hd, 14);
  lugCyl(shellGroup, [0, cy, -depth * 0.5 + 0.012], radius + 0.008, radius + 0.008, 0.018, mats.accent, 'z', hd, 14);
  lugCyl(shellGroup, [0, cy, depth * 0.5 - 0.042], radius + 0.008, radius + 0.008, 0.016, mats.accent, 'z', hd, 14);
  // Closed interior velvet mirror deck inside the front rim so hinged HatboxLid opens cleanly.
  lugCyl(shellGroup, [0, cy, depth * 0.5 - 0.032], radius - 0.016, radius - 0.016, 0.016, mats.lining, 'z', hd, 12);
  // Rear luggage pass-through elastic strap.
  box(shellGroup, [0, cy, -depth * 0.5 - 0.006], [radius * 1.45, 0.048, 0.01], mats.accent);

  // 3. Rigged front circular HatboxLid hinged at the bottom front rim (tilts smoothly outward).
  const lid = createHingeOnFrame(
    root,
    'HatboxLid',
    localFrame({ x: 0, y: cy - radius + 0.01, z: depth * 0.5 - 0.032 }),
    {
      label: 'Hatbox front lid',
      type: 'rotate',
      axis: 'x',
      range: [0, 58],
      alignFrame: false,
      describe: 'Tilts the circular vanity hatbox front shell open on its lower hinge',
    },
  );
  lugCyl(lid.group, [0, radius - 0.01, 0.018], radius, radius, 0.032, mats.body, 'z', hd, 14);
  lugCyl(lid.group, [0, radius - 0.01, 0.022], radius + 0.006, radius + 0.006, 0.014, mats.accent, 'z', hd, 14);
  if (detail) {
    lugCyl(lid.group, [0, radius - 0.01, 0.036], 0.048, 0.048, 0.006, mats.bodyShade, 'z', hd, 10);
  }

  // 4. Top leather carry handle + top brass lock clasp + detachable ShoulderStrap.
  lugBox(shellGroup, [0, cy + radius + 0.008, 0.056], [0.042, 0.02, 0.034], mats.brass, hd, 0.15, 1);
  addGrabHandle(shellGroup, [0, cy + radius - 0.004, -0.016], 0.135, 'x', [0, 0.04, 0], mats, hd, detail);
  const strap = group(root, 'ShoulderStrap');
  for (const sx of [-1, 1]) {
    lugCyl(shellGroup, [sx * (radius + 0.008), cy + 0.04, -0.016], 0.014, 0.014, 0.01, mats.brass, 'x', hd, 8);
  }
  if (showStrap) {
    lugStrapCurve(
      strap,
      [
        [-radius - 0.006, cy + 0.04, -0.016],
        [-radius - 0.02, cy + 0.15, -0.016],
        [0, cy + radius + 0.088, -0.016],
        [radius + 0.02, cy + 0.15, -0.016],
        [radius + 0.006, cy + 0.04, -0.016],
      ],
      0.009,
      mats.accent,
      hd,
    );
  } else {
    lugBox(strap, [radius + 0.014, cy + 0.015, -0.016], [0.01, 0.036, 0.018], mats.accent, hd, 0.2, 1);
  }

  mergeStaticParts(strap, { tone: tone * 0.3, seed: 8002, namePrefix: 'ShoulderStrap', indexed: true });
  mergeStaticParts(lid.group, { tone: tone * 0.3, seed: 8003, namePrefix: 'HatboxLid', indexed: true });
  mergeStaticParts(root, {
    preserveNames: new Set(['HatboxLid', 'ShoulderStrap']),
    tone,
    seed: 8001,
    namePrefix: 'HatboxCase',
    indexed: true,
  });

  root.animations = [
    new T.AnimationClip('Open hatbox lid', 2.2, [
      rotationTrack('HatboxLid', 'x', [0, 0.7, 1.5, 2.2], [0, 0.78, 0.78, 0]),
    ]),
  ];
}
