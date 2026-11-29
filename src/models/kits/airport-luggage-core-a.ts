import * as T from 'three';
import type { ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, rotationTrack, type Finish } from '../parts';
import {
  addArchRim,
  addCinchStrap,
  addFlushCornerWrap,
  addFlushRoundedRim,
  addGrabHandle,
  addLuggageTag,
  addRecessedWheel,
  addSpinnerCaster,
  addStandingFoot,
  addTelescopingHandle,
  addZipperTrack,
  lugBox,
  lugCyl,
  lugRoundedPanel,
  lugStrapCurve,
  luggageMaterials,
  slideTrack,
  type LuggageMaterials,
} from './airport-luggage-grammar';

const SOFTSIDE_PRIMARY = '#26384e';
const SOFTSIDE_ACCENT = '#8f5332';
const TRUNK_PRIMARY = '#732c37';
const TRUNK_ACCENT = '#bba072';

function addSoftsideBase(
  parent: T.Object3D,
  w: number,
  d: number,
  baseY: number,
  shellR: number,
  mats: LuggageMaterials,
  hd: boolean,
  detail: boolean,
): void {
  const wheelX = w * 0.5 - 0.044;
  const wheelZ = -d * 0.5 + 0.036;
  const footZ = d * 0.5 - 0.04;
  // Tightly contoured lower molded bumper skirt wrapping cleanly around the base outline (top at baseY + 0.038).
  lugRoundedPanel(parent, [0, baseY + 0.016, 0], w + 0.01, 0.044, d + 0.01, 0.012, shellR * 0.65, mats.dark, hd, 0.005);
  // Continuous rear stair kick-plate seamlessly bridging both rear corner wheel housings.
  lugRoundedPanel(parent, [0, baseY + 0.024, -d * 0.5 - 0.003], w - 0.036, 0.038, 0.016, 0.01, 0.01, mats.dark, hd, 0.003);
  for (const sx of [-1, 1]) {
    const x = sx * wheelX;
    addRecessedWheel(parent, x, wheelZ, 0.036, baseY, mats, hd);
    addStandingFoot(parent, x, footZ, 0.036, 0.036, baseY, mats, hd);
    // Centered full-width molded underside skid rails spanning cleanly from wheel housing into front stand foot.
    if (detail) {
      const spanZ = footZ - wheelZ - 0.006;
      lugRoundedPanel(parent, [x, baseY - 0.014, (wheelZ + footZ) * 0.5], 0.034, 0.016, spanZ, 0.005, 0.005, mats.gunmetal, hd, 0.002);
    }
  }
}

function addSoftsideFrontPockets(
  parent: T.Object3D,
  root: T.Object3D,
  w: number,
  bodyCY: number,
  frontZ: number,
  mats: LuggageMaterials,
  hd: boolean,
  detail: boolean,
): void {
  const lowW = w * 0.81;
  const upW = w * 0.75;
  // Lower soft rounded pocket seated cleanly ABOVE the bumper skirt with slim welt piping.
  const lowH = 0.218;
  const lowY = bodyCY - 0.112;
  const lowDepth = 0.022;
  lugRoundedPanel(parent, [0, lowY, frontZ + lowDepth * 0.5 - 0.004], lowW, lowH, lowDepth, 0.03, 0.016, mats.body, hd, 0.005);
  addFlushRoundedRim(parent, [0, lowY, frontZ + lowDepth - 0.005], lowW + 0.006, lowH + 0.006, 0.0065, 0.01, 0.032, 0.018, mats.accent, hd);
  addZipperTrack(parent, [0, lowY + lowH * 0.5 - 0.012, frontZ + lowDepth - 0.001], lowW * 0.72, 'x', 'z', 1, mats, hd, detail, true);

  // Upper quick-access ticket pocket (cleanly above lower pocket, zero protruding grey hinge bar) + rigged FrontPocketFlap.
  const upH = 0.16;
  const upY = bodyCY + 0.108;
  lugRoundedPanel(parent, [0, upY, frontZ + 0.003], upW - 0.018, upH - 0.018, 0.01, 0.024, 0.01, mats.bodyShade, hd, 0.002);
  const flapHinge = createHingeOnFrame(
    root,
    'FrontPocketFlap',
    localFrame({ x: 0, y: upY - upH * 0.5 + 0.008, z: frontZ + 0.011 }),
    {
      label: 'Front pocket flap',
      type: 'rotate',
      axis: 'x',
      range: [0, 36],
      alignFrame: false,
      describe: 'Tilts the upper front quick-access pocket flap outward',
    },
  );
  const flap = flapHinge.group;
  const localMidY = upH * 0.5 - 0.008;
  lugRoundedPanel(flap, [0, localMidY, 0.005], upW, upH, 0.014, 0.028, 0.012, mats.body, hd, 0.004);
  addFlushRoundedRim(flap, [0, localMidY, 0.01], upW + 0.006, upH + 0.006, 0.0065, 0.009, 0.03, 0.014, mats.accent, hd);
  addZipperTrack(flap, [0, upH - 0.022, 0.013], upW * 0.7, 'x', 'z', 1, mats, hd, detail, true);
}

function addSoftsideBackAndSides(
  parent: T.Object3D,
  w: number,
  h: number,
  d: number,
  bodyCY: number,
  topY: number,
  shellR: number,
  mats: LuggageMaterials,
  hd: boolean,
  detail: boolean,
): void {
  const backZ = -d * 0.5;
  const rightX = w * 0.5;

  // Unified contoured top-to-back U-shaped telescoping handle saddle bezel wrapping cleanly over the rear rim.
  lugRoundedPanel(parent, [0, topY - 0.021, backZ + 0.028], 0.196, 0.06, 0.068, 0.014, 0.022, mats.dark, hd, 0.005);
  // Twin pill-capped sculpted vertical telescoping channel spine rails meeting the upper bezel cleanly.
  for (const sx of [-1, 1]) {
    lugRoundedPanel(parent, [sx * 0.072, bodyCY - 0.012, backZ - 0.004], 0.024, h * 0.78, 0.016, 0.011, 0.011, mats.dark, hd, 0.003);
  }
  // Beveled recessed rear luggage ID card window centered between spine rails.
  lugRoundedPanel(parent, [0, bodyCY + 0.092, backZ - 0.004], 0.076, 0.058, 0.014, 0.009, 0.009, mats.dark, hd, 0.003);
  if (detail) {
    box(parent, [0, bodyCY + 0.092, backZ - 0.01], [0.05, 0.034, 0.004], mats.card);
  }

  // Continuous flush main-compartment zipper seam terminating cleanly at the top seam of the base bumper.
  const zipZ = 0.054;
  addArchRim(parent, [0, bodyCY + 0.022, zipZ], w + 0.007, h - 0.034, 0.0085, 0.01, shellR + 0.003, mats.rubber, hd);

  // Slim beveled flush TSA zipper lock seated directly on the continuous right-side zipper track.
  lugRoundedPanel(parent, [rightX + 0.004, bodyCY + 0.145, zipZ], 0.012, 0.056, 0.024, 0.004, 0.004, mats.dark, hd, 0.002);
  if (detail) {
    for (const dy of [-0.011, 0.011]) {
      lugCyl(parent, [rightX + 0.01, bodyCY + 0.145 + dy, zipZ], 0.0038, 0.0038, 0.004, mats.gunmetal, 'x', hd, 6);
    }
  }

  // Right side (+X): smooth arched padded fabric carry handle with tapered saddle-leather anchor tabs.
  addGrabHandle(parent, [rightX - 0.002, bodyCY - 0.012, -0.008], 0.145, 'y', [0.028, 0, 0], mats, hd, detail);

  // Left side (-X): two functional proud molded horizontal rest studs clearing outer trim/corner guards.
  for (const sy of [-0.13, 0.13]) {
    lugRoundedPanel(parent, [-rightX - 0.009, bodyCY + sy, 0], 0.022, 0.024, 0.072, 0.007, 0.007, mats.rubber, hd, 0.003);
  }
}

/**
 * AL-01: Softside Rolling Suitcase (0.43 × 0.78 × 0.26 m at rest, real-world metre scale).
 * Extruded rounded-rectangle shell with flush seamless piping rims, curved corner wraps,
 * unified telescoping collar, sculpted wheel arches, live primary/accent tint zones, and static batching.
 */
export function buildSoftsideRollingSuitcase(
  root: T.Group,
  p: Finish,
  detail: boolean,
  rawParams?: ModelParamValues,
): void {
  const hd = p.hd;
  const colorway = typeof rawParams?.colorway === 'string' ? rawParams.colorway : 'navy-copper';
  const showStrap = rawParams?.cinchStrap === true;
  const tone = Math.max(0, Math.min(1, Number(rawParams?.tone ?? 0.35)));
  const mats = luggageMaterials(p, colorway, SOFTSIDE_PRIMARY, SOFTSIDE_ACCENT);

  const w = 0.4;
  const h = 0.55;
  const d = 0.22;
  const baseY = 0.05;
  const bodyCY = baseY + h * 0.5;
  const topY = baseY + h;
  const shellR = 0.038;

  const shellGroup = group(root, 'SuitcaseShell');

  // 1. Contoured lower bumper skirt, rear stair kick-plate, sculpted wheel arches, front feet, and skid rails.
  addSoftsideBase(shellGroup, w, d, baseY, shellR, mats, hd, detail);

  // 2. Main ballistic-nylon extruded rounded shell with 100% flush matching front & back piping rims.
  lugRoundedPanel(shellGroup, [0, bodyCY, 0], w, h, d, shellR, shellR, mats.body, hd, 0.01);
  // Front & rear slim cord U-arch piping rims seat directly into the contoured base bumper skirt.
  addArchRim(shellGroup, [0, bodyCY + 0.02, d * 0.5 - 0.001], w + 0.006, h - 0.032, 0.007, 0.01, shellR + 0.003, mats.accent, hd);
  addArchRim(shellGroup, [0, bodyCY + 0.02, -d * 0.5 + 0.001], w + 0.006, h - 0.032, 0.007, 0.01, shellR + 0.003, mats.accent, hd);
  // Four sleek smooth curved top corner scuff guards hugging shellR flush over piping junctions.
  for (const sx of [-1, 1] as const) {
    addFlushCornerWrap(shellGroup, sx, 1, w, h, bodyCY, d * 0.5 - 0.014, 0.046, shellR, 0.062, mats.dark, hd);
    addFlushCornerWrap(shellGroup, sx, 1, w, h, bodyCY, -d * 0.5 + 0.014, 0.046, shellR, 0.062, mats.dark, hd);
  }

  // 3. Stepped rounded-top front pockets with seamless piping & rigged FrontPocketFlap.
  addSoftsideFrontPockets(shellGroup, root, w, bodyCY, d * 0.5, mats, hd, detail);

  // 4. Unified rear collar, pill-capped spine rails, ID window, continuous main zipper + TSA lock, side handle, rest studs.
  addSoftsideBackAndSides(shellGroup, w, h, d, bodyCY, topY, shellR, mats, hd, detail);

  // 5. Smooth arched padded top grab handle + contoured rounded-elbow TelescopingHandle.
  addGrabHandle(shellGroup, [0, topY - 0.002, 0.004], 0.14, 'x', [0, 0.033, 0], mats, hd, detail);
  const restLift = 0.15;
  addTelescopingHandle(root, mats, {
    topY,
    z: -0.074,
    spanX: 0.144,
    restLift,
    travel: 0.19,
    embedDepth: 0.26,
    detail,
    hd,
  });

  // 6. Optional horizontal security cinch strap wrapping cleanly clear of pockets.
  if (showStrap) {
    addCinchStrap(shellGroup, bodyCY - 0.005, w + 0.006, d + 0.046, 0.032, mats, hd, detail);
  }

  // 7. Detachable LuggageTag looped directly around the lower right side handle strap.
  const tag = addLuggageTag(root, 'LuggageTag', [w * 0.5 + 0.022, bodyCY - 0.054, -0.008], 1, mats, hd, detail);
  mergeStaticParts(tag, { tone: tone * 0.35, seed: 7102, namePrefix: 'LuggageTag', indexed: true });

  // 8. Compress static shell and rigged subtrees into compact vertex-colored draw calls.
  const handleNode = root.getObjectByName('TelescopingHandle');
  if (handleNode) mergeStaticParts(handleNode, { tone: tone * 0.3, seed: 7103, namePrefix: 'Handle', indexed: true });
  const flapNode = root.getObjectByName('FrontPocketFlap');
  if (flapNode) mergeStaticParts(flapNode, { tone: tone * 0.35, seed: 7104, namePrefix: 'Flap', indexed: true });
  mergeStaticParts(root, {
    preserveNames: new Set(['TelescopingHandle', 'FrontPocketFlap', 'LuggageTag']),
    tone,
    seed: 7101,
    namePrefix: 'Softside',
    indexed: true,
  });

  // 9. Exportable animation clips targeting TelescopingHandle and FrontPocketFlap.
  const handleRest: [number, number, number] = [0, topY + restLift, -0.074];
  root.animations = [
    new T.AnimationClip('Extend handle', 2.6, [
      slideTrack('TelescopingHandle', handleRest, 1, [0, 0.8, 1.8, 2.6], [0, 0.18, 0.18, 0]),
    ]),
    new T.AnimationClip('Open front pocket', 2.2, [
      rotationTrack('FrontPocketFlap', 'x', [0, 0.7, 1.5, 2.2], [0, 0.52, 0.52, 0]),
    ]),
  ];
}

function addTrunkRibsAndFrame(
  parent: T.Object3D,
  w: number,
  h: number,
  d: number,
  bodyCY: number,
  shellR: number,
  cornerGuards: boolean,
  mats: LuggageMaterials,
  hd: boolean,
  detail: boolean,
): void {
  // Continuous split anodized aluminum valance frame (non-overlapping Z strips) + dark center gasket cleanly below cinch straps.
  addFlushRoundedRim(parent, [0, bodyCY, 0.011], w + 0.011, h + 0.011, 0.014, 0.011, shellR + 0.0055, shellR + 0.0055, mats.alloy, hd);
  addFlushRoundedRim(parent, [0, bodyCY, -0.011], w + 0.011, h + 0.011, 0.014, 0.011, shellR + 0.0055, shellR + 0.0055, mats.alloy, hd);
  addFlushRoundedRim(parent, [0, bodyCY, 0], w + 0.011, h + 0.011, 0.012, 0.01, shellR + 0.0055, shellR + 0.0055, mats.dark, hd);

  // Horizontal structural polycarbonate shell ribs framed cleanly ABOVE & BELOW both cinch strap channels (±0.162)!
  const ribYs = [-0.228, -0.098, 0.002, 0.102, 0.232];
  for (const ry of ribYs) {
    lugRoundedPanel(parent, [0, bodyCY + ry, d * 0.5 + 0.005], w - 0.072, 0.036, 0.012, 0.008, 0.008, mats.bodyShade, hd, 0.003);
    for (const sx of [-1, 1]) {
      lugRoundedPanel(parent, [sx * 0.155, bodyCY + ry, -d * 0.5 - 0.005], 0.102, 0.036, 0.012, 0.008, 0.008, mats.bodyShade, hd, 0.003);
    }
  }

  // All 8 riveted protective corner scuff bumpers hugging shellR cleanly, rivets seated ON the guard flanges.
  if (cornerGuards) {
    for (const sx of [-1, 1] as const) {
      for (const sy of [-1, 1] as const) {
        addFlushCornerWrap(parent, sx, sy, w, h, bodyCY, d * 0.5 - 0.026, 0.062, shellR, 0.082, mats.dark, hd);
        addFlushCornerWrap(parent, sx, sy, w, h, bodyCY, -d * 0.5 + 0.026, 0.062, shellR, 0.082, mats.dark, hd);
        if (detail) {
          for (const sz of [-1, 1]) {
            lugCyl(parent, [sx * (w * 0.5 - 0.014), bodyCY + sy * (h * 0.5 - 0.014), sz * (d * 0.5 + 0.004)], 0.0042, 0.0042, 0.005, mats.alloy, 'z', hd, 6);
          }
        }
      }
    }
  }
}

/**
 * AL-02: Checked Trunk Suitcase (0.48 × 0.78 × 0.33 m, real-world metre scale).
 * Deep-bodied split-shell polycarbonate international trunk on 4 dual-wheel spinner casters,
 * anodized aluminum center frame, 8 riveted corner guards, twin sand cinch straps, TSA latches,
 * and rigged TelescopingHandle + TopCarryHandle.
 */
export function buildCheckedTrunkSuitcase(
  root: T.Group,
  p: Finish,
  detail: boolean,
  rawParams?: ModelParamValues,
): void {
  const hd = p.hd;
  const colorway = typeof rawParams?.colorway === 'string' ? rawParams.colorway : 'burgundy-sand';
  const showStraps = rawParams?.cinchStraps !== false;
  const showCorners = rawParams?.cornerGuards !== false;
  const tone = Math.max(0, Math.min(1, Number(rawParams?.tone ?? 0.35)));
  const mats = luggageMaterials(p, colorway, TRUNK_PRIMARY, TRUNK_ACCENT);

  const w = 0.45;
  const h = 0.635;
  const d = 0.295;
  const baseY = 0.072;
  const bodyCY = baseY + h * 0.5;
  const topY = baseY + h;
  const shellR = 0.04;
  const shellGroup = group(root, 'TrunkShell');

  // 1. Four grounded 360-degree dual-wheel spinner casters + underside stiffening ribs.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addSpinnerCaster(shellGroup, sx * (w * 0.5 - 0.058), sz * (d * 0.5 - 0.056), 0.032, baseY, mats, hd);
    }
  }
  if (detail) {
    // Split bottom stiffening rails cleanly on either side of the z = 0 aluminum split-shell frame seam.
    for (const sx of [-0.072, 0.072]) {
      for (const sz of [-0.068, 0.068]) {
        box(shellGroup, [sx, baseY - 0.004, sz], [0.022, 0.01, 0.082], mats.dark);
      }
    }
  }

  // 2. Deep polycarbonate clamshell body + perimeter aluminum frame + horizontal ribs + 8 corner caps.
  lugRoundedPanel(shellGroup, [0, bodyCY, 0], w, h, d, shellR, shellR, mats.body, hd, 0.012);
  addTrunkRibsAndFrame(shellGroup, w, h, d, bodyCY, shellR, showCorners, mats, hd, detail);

  // 3. Rear recessed twin-tube trolley well frame coaxial in X AND Z with the emerging telescoping handle shafts!
  const backZ = -d * 0.5;
  lugRoundedPanel(shellGroup, [0, topY - 0.018, backZ + 0.016], 0.204, 0.056, 0.048, 0.014, 0.018, mats.dark, hd, 0.005);
  lugRoundedPanel(shellGroup, [0, baseY + 0.052, backZ - 0.005], 0.194, 0.042, 0.018, 0.01, 0.01, mats.dark, hd, 0.003);
  for (const sx of [-1, 1]) {
    lugRoundedPanel(shellGroup, [sx * 0.078, bodyCY - 0.006, backZ - 0.002], 0.022, h * 0.84, 0.014, 0.008, 0.008, mats.alloy, hd, 0.003);
  }

  // 4. Right side (+X): padded carry handle clear of both cinch straps, recessed TSA combination lock, detachable barcode LuggageTag.
  const rightX = w * 0.5;
  addGrabHandle(shellGroup, [rightX + 0.004, bodyCY + 0.024, -0.052], 0.124, 'y', [0.028, 0, 0], mats, hd, detail);
  lugRoundedPanel(shellGroup, [rightX + 0.007, bodyCY + 0.015, 0.04], 0.016, 0.102, 0.036, 0.006, 0.006, mats.dark, hd, 0.002);
  box(shellGroup, [rightX + 0.015, bodyCY + 0.015, 0.008], [0.012, 0.026, 0.046], mats.alloy);
  if (detail) {
    for (const dy of [-0.024, 0, 0.024]) {
      lugCyl(shellGroup, [rightX + 0.015, bodyCY + 0.015 + dy, 0.04], 0.0045, 0.0045, 0.005, mats.gunmetal, 'x', hd, 6);
    }
  }

  // 5. Left side (-X): twin alloy frame latches centered between cinch straps + 4 side rest studs cleanly clear of straps.
  for (const sy of [-0.045, 0.045]) {
    lugBox(shellGroup, [-rightX - 0.008, bodyCY + sy, 0], [0.016, 0.048, 0.042], mats.alloy, hd, 0.18, 1);
  }
  for (const sy of [-0.232, 0.232]) {
    for (const sz of [-0.078, 0.078]) {
      lugCyl(shellGroup, [-rightX - 0.009, bodyCY + sy, sz], 0.013, 0.015, 0.016, mats.rubber, 'x', hd, 8);
    }
  }

  // 6. Twin wrap-around sand cinch straps seated cleanly in the recessed horizontal channels between ribs (±0.165)!
  if (showStraps) {
    addCinchStrap(shellGroup, bodyCY + 0.167, w + 0.011, d + 0.016, 0.034, mats, hd, detail);
    addCinchStrap(shellGroup, bodyCY - 0.163, w + 0.011, d + 0.016, 0.034, mats, hd, detail);
  }

  // 7. Rigged TopCarryHandle (clear of center aluminum seam) + coaxial rear TelescopingHandle (~0.78 m total).
  const topHandle = createHingeOnFrame(
    root,
    'TopCarryHandle',
    localFrame({ x: 0, y: topY + 0.004, z: 0.048 }),
    {
      label: 'Top carry handle',
      type: 'rotate',
      axis: 'x',
      range: [-42, 42],
      alignFrame: false,
      describe: 'Pivots the padded top trunk carry handle upright or flat',
    },
  );
  lugStrapCurve(
    topHandle.group,
    [[-0.078, -0.004, 0], [-0.054, 0.026, 0], [0, 0.032, 0], [0.054, 0.026, 0], [0.078, -0.004, 0]],
    0.012,
    mats.dark,
    hd,
  );
  for (const sx of [-1, 1]) {
    lugBox(shellGroup, [sx * 0.082, topY + 0.006, 0.048], [0.024, 0.016, 0.028], mats.dark, hd, 0.2, 1);
  }

  const restLift = 0.042;
  const handleZ = backZ + 0.006;
  addTelescopingHandle(root, mats, {
    topY,
    z: handleZ,
    spanX: 0.156,
    restLift,
    travel: 0.21,
    embedDepth: 0.26,
    detail,
    hd,
  });

  // 8. Detachable barcode LuggageTag looped high on right side carry handle cleanly above lower cinch strap.
  const tag = addLuggageTag(root, 'LuggageTag', [rightX + 0.024, bodyCY + 0.01, -0.052], 1, mats, hd, detail);
  mergeStaticParts(tag, { tone: tone * 0.3, seed: 7202, namePrefix: 'LuggageTag', indexed: true });
  const hNode = root.getObjectByName('TelescopingHandle');
  if (hNode) mergeStaticParts(hNode, { tone: tone * 0.3, seed: 7203, namePrefix: 'Handle', indexed: true });
  mergeStaticParts(topHandle.group, { tone: tone * 0.3, seed: 7204, namePrefix: 'TopHandle', indexed: true });
  mergeStaticParts(root, {
    preserveNames: new Set(['TelescopingHandle', 'TopCarryHandle', 'LuggageTag']),
    tone,
    seed: 7201,
    namePrefix: 'CheckedTrunk',
    indexed: true,
  });

  const handleRest: [number, number, number] = [0, topY + restLift, handleZ];
  root.animations = [
    new T.AnimationClip('Extend trunk handle', 2.6, [
      slideTrack('TelescopingHandle', handleRest, 1, [0, 0.8, 1.8, 2.6], [0, 0.2, 0.2, 0]),
    ]),
    new T.AnimationClip('Lift carry handle', 2.0, [
      rotationTrack('TopCarryHandle', 'x', [0, 0.65, 1.35, 2.0], [0, 0.58, 0.58, 0]),
    ]),
  ];
}
