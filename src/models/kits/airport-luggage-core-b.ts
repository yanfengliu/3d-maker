import * as T from 'three';
import type { ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, rotationTrack, type Finish } from '../parts';
import {
  addArchRim,
  addFlushRoundedRim,
  addGrabHandle,
  addZipperTrack,
  lugBox,
  lugCyl,
  lugRibbonCurve,
  lugRoundedBarrelX,
  lugRoundedPanel,
  lugStrapCurve,
  luggageMaterials,
  slideTrack,
  type LuggageMaterials,
} from './airport-luggage-grammar';

const DUFFEL_PRIMARY = '#415644';
const DUFFEL_ACCENT = '#b48740';
const PACK_PRIMARY = '#475f76';
const PACK_ACCENT = '#b05a39';

function addDuffelChassis(
  parent: T.Object3D,
  w: number,
  d: number,
  mats: LuggageMaterials,
  hd: boolean,
  detail: boolean,
): void {
  // Molded charcoal rigid lower chassis tray sitting cleanly above enclosed wheels & level feet.
  lugRoundedBarrelX(parent, [0, 0.068, 0], w + 0.01, 0.084, d + 0.01, 0.016, 0.024, mats.dark, hd, 0.006);
  const footZ = d * 0.5 - 0.048;
  for (const sz of [-1, 1]) {
    const wz = sz * footZ;
    // Distinct twin lengthwise rubber skid rails strictly between wheels & +X stand feet (zero corner interpenetration!).
    lugBox(parent, [0.005, 0.014, sz * (d * 0.5 - 0.082)], [w * 0.56, 0.028, 0.024], mats.rubber, hd, 0.2, 1);
    lugBox(parent, [w * 0.5 - 0.054, 0.014, wz], [0.064, 0.028, 0.038], mats.rubber, hd, 0.2, 1);
    // Twin enclosed recessed skate wheel wells on -X end cradling axles completely inside molded cheek walls!
    const wheelR = 0.032;
    const wheelX = -w * 0.5 + 0.044;
    const wheelW = 0.024;
    const wallT = 0.011;
    lugCyl(parent, [wheelX, wheelR, wz], wheelR, wheelR, wheelW, mats.rubber, 'z', hd, 9);
    lugCyl(parent, [wheelX, wheelR, wz], wheelR * 0.24, wheelR * 0.24, wheelW + wallT * 1.1, mats.alloy, 'z', hd, 6);
    for (const cw of [-1, 1]) {
      const cheekZ = wz + cw * (wheelW * 0.5 + wallT * 0.5 + 0.002);
      lugRoundedPanel(parent, [wheelX, wheelR + 0.016, cheekZ], wheelR * 2.05, 0.068, wallT, 0.008, 0.004, mats.dark, hd, 0.002);
      lugCyl(parent, [wheelX, wheelR, cheekZ + cw * 0.003], wheelR * 0.34, wheelR * 0.34, 0.006, mats.gunmetal, 'z', hd, 8);
    }
    lugRoundedPanel(parent, [wheelX - 0.004, wheelR + 0.036, wz], 0.072, 0.042, wheelW + wallT * 2 + 0.008, 0.014, 0.01, mats.dark, hd, 0.003);
  }
  if (detail) {
    box(parent, [w * 0.5 + 0.004, 0.056, 0], [0.014, 0.026, 0.105], mats.rubber);
  }
}

/**
 * AL-03: Wheeled Travel Duffel (0.68 × 0.38 × 0.34 m, real-world metre scale).
 * Horizontal rolling soft-cargo airport duffel on rigid molded chassis with level wheels & stand feet,
 * barrel-crowned canvas body, continuous flat webbing carry handles, conformed arched U-zip TopFlap,
 * contoured end zip pockets, +X EndPullHandle, and detachable flat contoured ShoulderStrap.
 */
export function buildWheeledTravelDuffel(
  root: T.Group,
  p: Finish,
  detail: boolean,
  rawParams?: ModelParamValues,
): void {
  const hd = p.hd;
  const colorway = typeof rawParams?.colorway === 'string' ? rawParams.colorway : 'olive-ochre';
  const showEndPockets = rawParams?.endPockets !== false;
  const showCompression = rawParams?.compressionStraps !== false;
  const tone = Math.max(0, Math.min(1, Number(rawParams?.tone ?? 0.35)));
  const mats = luggageMaterials(p, colorway, DUFFEL_PRIMARY, DUFFEL_ACCENT);

  const w = 0.61;
  const bodyH = 0.22;
  const d = 0.305;
  const bodyCY = 0.102 + bodyH * 0.5;
  const topY = 0.102 + bodyH;
  const shellGroup = group(root, 'DuffelShell');

  // 1. Rigid lower rolling chassis, distinct twin lengthwise skid rails, level +X feet, -X skate wheels.
  addDuffelChassis(shellGroup, w, d, mats, hd, detail);

  // 2. Barrel-crowned canvas main body seated solidly into lower tray.
  lugRoundedBarrelX(shellGroup, [0, bodyCY, 0], w, bodyH, d, 0.064, 0.016, mats.body, hd, 0.01);
  // Closed recessed dark top interior deck underneath TopFlap (watertight when flap opens).
  lugRoundedBarrelX(shellGroup, [0, topY - 0.012, 0], w * 0.64, 0.016, d * 0.56, 0.008, 0.008, mats.lining, hd, 0.002);

  // 3. Smooth contoured U-zip TopFlap conformed flush into the curved barrel crown.
  const flapHinge = createHingeOnFrame(
    root,
    'TopFlap',
    localFrame({ x: 0, y: topY - 0.008, z: -d * 0.27 }),
    {
      label: 'Top U-zip flap',
      type: 'rotate',
      axis: 'x',
      range: [-50, 0],
      alignFrame: false,
      describe: 'Lifts the arched top duffel lid flap open along its rear seam',
    },
  );
  lugRoundedBarrelX(flapHinge.group, [0, 0.006, d * 0.27], w * 0.66, 0.016, d * 0.56, 0.012, 0.006, mats.bodyShade, hd, 0.004);
  addZipperTrack(flapHinge.group, [0, 0.011, d * 0.548], w * 0.54, 'x', 'z', 1, mats, hd, detail, true);

  // 4. Straight sewn vertical webbing risers seamlessly converging INSIDE the padded olive top grip bridge (zero poke-through!).
  for (const sx of [-1, 1]) {
    const x = sx * 0.132;
    for (const sz of [-1, 1]) {
      const zSurf = sz * (d * 0.5 + 0.005);
      box(shellGroup, [x, 0.106 + (bodyH - 0.052) * 0.5, zSurf], [0.032, bodyH - 0.052, 0.008], mats.accent);
      lugRibbonCurve(
        shellGroup,
        [
          [x, topY - 0.056, zSurf],
          [x, topY - 0.034, zSurf],
          [x * 0.78, topY + 0.018, sz * 0.088],
          [sx * 0.048, topY + 0.054, sz * 0.003],
        ],
        0.03,
        0.007,
        [1, 0, 0],
        mats.accent,
        hd,
      );
    }
  }
  lugRoundedBarrelX(shellGroup, [0, topY + 0.056, 0], 0.134, 0.034, 0.038, 0.014, 0.014, mats.bodyShade, hd, 0.005);

  // 5. Front (+Z) zipped document slip pocket + woven brand patch.
  lugRoundedPanel(shellGroup, [0, bodyCY - 0.016, d * 0.5 + 0.007], 0.21, 0.115, 0.014, 0.014, 0.01, mats.bodyShade, hd, 0.003);
  addZipperTrack(shellGroup, [0, bodyCY + 0.03, d * 0.5 + 0.015], 0.175, 'x', 'z', 1, mats, hd, detail, false);

  // 6. Contoured rounded-arch zipped end pockets on ±X (zero square overhanging backing slabs!).
  if (showEndPockets) {
    for (const sx of [-1, 1]) {
      const ex = sx * (w * 0.5 + 0.014);
      lugRoundedBarrelX(shellGroup, [ex, 0.165, 0], 0.03, 0.118, d * 0.7, 0.032, 0.01, mats.body, hd, 0.004);
      const rim = addFlushRoundedRim(shellGroup, [sx * (w * 0.5 + 0.005), 0.165, 0], d * 0.7 + 0.01, 0.126, 0.008, 0.012, 0.035, 0.012, mats.rubber, hd);
      rim.rotation.y = Math.PI / 2;
      if (detail) {
        addZipperTrack(shellGroup, [sx * (w * 0.5 + 0.028), 0.208, 0], d * 0.42, 'z', 'x', sx as -1 | 1, mats, hd, true, false);
      }
    }
  }
  if (showCompression) {
    // Sculpted arched top end haul grip on +X above the end pocket.
    addGrabHandle(shellGroup, [w * 0.5 + 0.003, 0.258, 0], 0.11, 'z', [0.022, 0, 0], mats, hd, detail);
  }

  // 7. Rigged +X EndPullHandle sliding cleanly along +X out of the lower chassis.
  const pullHinge = createHingeOnFrame(
    root,
    'EndPullHandle',
    localFrame({ x: w * 0.5 + 0.02, y: 0.068, z: 0 }),
    {
      label: 'End pull handle',
      type: 'slide',
      axis: 'x',
      range: [0, 0.22],
      alignFrame: false,
      describe: 'Extends the twin-tube rolling pull handle out of the right duffel end',
    },
  );
  for (const sz of [-1, 1]) {
    lugCyl(pullHinge.group, [-0.2, 0, sz * 0.056], 0.007, 0.007, 0.42, mats.alloy, 'x', hd, 8);
  }
  lugStrapCurve(
    pullHinge.group,
    [[0, 0, -0.056], [0.015, 0, -0.052], [0.02, 0, 0], [0.015, 0, 0.052], [0, 0, 0.056]],
    0.0105,
    mats.rubber,
    hd,
  );

  // 8. Detachable flat contoured ShoulderStrap hanging in a gravity catenary from flat-wall coaxial anchor tabs & alloy clasps.
  const strap = group(root, 'ShoulderStrap');
  const claspX = w * 0.5 - 0.036;
  const claspY = topY - 0.082;
  const claspZ = d * 0.5 + 0.011;
  for (const sx of [-1, 1]) {
    lugBox(shellGroup, [sx * claspX, claspY + 0.016, d * 0.5 + 0.004], [0.024, 0.024, 0.012], mats.dark, hd, 0.2, 1);
    lugCyl(strap, [sx * claspX, claspY + 0.002, claspZ], 0.009, 0.009, 0.012, mats.alloy, 'z', hd, 8);
    lugBox(strap, [sx * claspX, claspY - 0.01, claspZ], [0.024, 0.02, 0.012], mats.alloy, hd, 0.2, 1);
  }
  lugRibbonCurve(
    strap,
    [
      [-claspX, claspY - 0.014, claspZ + 0.002],
      [-claspX * 0.68, bodyCY - 0.04, claspZ + 0.008],
      [0, bodyCY - 0.058, claspZ + 0.01],
      [claspX * 0.68, bodyCY - 0.04, claspZ + 0.008],
      [claspX, claspY - 0.014, claspZ + 0.002],
    ],
    0.028,
    0.007,
    [0, 1, 0],
    mats.accent,
    hd,
  );
  // Wrap-around olive padded shoulder sleeve centered cleanly AROUND the catenary trough.
  lugRoundedPanel(strap, [0, bodyCY - 0.058, claspZ + 0.01], 0.135, 0.044, 0.018, 0.012, 0.012, mats.bodyShade, hd, 0.004);

  mergeStaticParts(strap, { tone: tone * 0.3, seed: 7302, namePrefix: 'ShoulderStrap', indexed: true });
  mergeStaticParts(flapHinge.group, { tone: tone * 0.3, seed: 7303, namePrefix: 'TopFlap', indexed: true });
  mergeStaticParts(pullHinge.group, { tone: tone * 0.3, seed: 7304, namePrefix: 'EndHandle', indexed: true });
  mergeStaticParts(root, {
    preserveNames: new Set(['TopFlap', 'EndPullHandle', 'ShoulderStrap']),
    tone,
    seed: 7301,
    namePrefix: 'WheeledDuffel',
    indexed: true,
  });

  const pullRest: [number, number, number] = [w * 0.5 + 0.02, 0.068, 0];
  root.animations = [
    new T.AnimationClip('Extend pull handle', 2.4, [
      slideTrack('EndPullHandle', pullRest, 0, [0, 0.75, 1.65, 2.4], [0, 0.2, 0.2, 0]),
    ]),
    new T.AnimationClip('Open duffel lid', 2.2, [
      rotationTrack('TopFlap', 'x', [0, 0.7, 1.5, 2.2], [0, -0.72, -0.72, 0]),
    ]),
  ];
}

function addBackpackHarness(
  parent: T.Object3D,
  w: number,
  bodyCY: number,
  backZ: number,
  mats: LuggageMaterials,
  hd: boolean,
  detail: boolean,
): void {
  // Four sculpted charcoal air-mesh lumbar & shoulder foam bolsters framing central airflow channel.
  for (const sx of [-1, 1]) {
    lugRoundedPanel(parent, [sx * 0.072, bodyCY + 0.092, backZ - 0.007], 0.104, 0.158, 0.018, 0.02, 0.016, mats.dark, hd, 0.005);
    lugRoundedPanel(parent, [sx * 0.072, bodyCY - 0.112, backZ - 0.007], 0.104, 0.138, 0.018, 0.016, 0.02, mats.dark, hd, 0.005);
  }
  // Flush horizontal luggage pass-through sleeve band hugging the back bolsters cleanly into side seams (zero floating gap!).
  lugRibbonCurve(
    parent,
    [
      [-w * 0.5 + 0.006, bodyCY - 0.014, backZ + 0.008],
      [-w * 0.44, bodyCY - 0.014, backZ - 0.013],
      [0, bodyCY - 0.014, backZ - 0.016],
      [w * 0.44, bodyCY - 0.014, backZ - 0.013],
      [w * 0.5 - 0.006, bodyCY - 0.014, backZ + 0.008],
    ],
    0.042,
    0.007,
    [0, 1, 0],
    mats.rubber,
    hd,
  );

  // Slim flat contoured S-curved padded shoulder harness straps terminating cleanly INSIDE lower triangle gussets.
  for (const sx of [-1, 1]) {
    lugRibbonCurve(
      parent,
      [
        [sx * 0.074, bodyCY + 0.194, backZ + 0.004],
        [sx * 0.088, bodyCY + 0.16, backZ - 0.036],
        [sx * 0.106, bodyCY + 0.06, backZ - 0.044],
        [sx * 0.112, bodyCY - 0.062, backZ - 0.038],
        [sx * 0.132, bodyCY - 0.156, backZ - 0.018],
        [sx * (w * 0.5 - 0.012), bodyCY - 0.174, backZ - 0.002],
      ],
      0.046,
      0.012,
      [1, 0, 0],
      mats.bodyShade,
      hd,
    );
    // Compact rear-corner lower webbing anchor tab strictly rearward of the side bottle sleeve.
    lugRoundedPanel(parent, [sx * (w * 0.5 - 0.004), bodyCY - 0.172, backZ - 0.002], 0.016, 0.036, 0.022, 0.006, 0.006, mats.dark, hd, 0.002);
  }
  // Horizontal chest sternum strap with center quick-release buckle.
  lugRibbonCurve(
    parent,
    [[-0.105, bodyCY + 0.052, backZ - 0.044], [0, bodyCY + 0.052, backZ - 0.049], [0.105, bodyCY + 0.052, backZ - 0.044]],
    0.016,
    0.006,
    [0, 1, 0],
    mats.dark,
    hd,
  );
  if (detail) {
    box(parent, [0, bodyCY + 0.052, backZ - 0.052], [0.032, 0.02, 0.01], mats.gunmetal);
  }
}

/**
 * AL-04: Travel Backpack (0.37 × 0.54 × 0.245 m, real-world metre scale).
 * Structured personal-item cabin backpack standing upright on a flat rubberized protective boot,
 * recessed side water-bottle sleeve with seated alloy bottle, flat +X side handle, contoured flat S-curve harness,
 * flush back trolley band, stepped front pockets + FrontPocketFlap, TopHaulHandle, and D-ring LuggageTag.
 */
export function buildTravelBackpack(
  root: T.Group,
  p: Finish,
  detail: boolean,
  rawParams?: ModelParamValues,
): void {
  const hd = p.hd;
  const colorway = typeof rawParams?.colorway === 'string' ? rawParams.colorway : 'slate-terracotta';
  const showCompression = rawParams?.compressionStraps !== false;
  const showBottle = rawParams?.waterBottle !== false;
  const tone = Math.max(0, Math.min(1, Number(rawParams?.tone ?? 0.35)));
  const mats = luggageMaterials(p, colorway, PACK_PRIMARY, PACK_ACCENT);

  const w = 0.335;
  const h = 0.455;
  const d = 0.155;
  const bootH = 0.062;
  const bodyCY = bootH - 0.008 + h * 0.5;
  const topY = bootH - 0.008 + h;
  const frontZ = d * 0.5;
  const backZ = -d * 0.5;
  const shellGroup = group(root, 'BackpackShell');

  // 1. Protective flat rubberized bottom boot flush on y = 0.
  lugRoundedPanel(shellGroup, [0, bootH * 0.5, 0.008], w + 0.01, bootH, d + 0.03, 0.018, 0.024, mats.dark, hd, 0.006);

  // 2. Main arched structured cabin backpack shell + continuous terracotta clamshell zipper welt.
  lugRoundedPanel(shellGroup, [0, bodyCY, 0], w, h, d, 0.064, 0.02, mats.body, hd, 0.012);
  addArchRim(shellGroup, [0, bodyCY + 0.013, 0.024], w + 0.012, h - 0.014, 0.01, 0.014, 0.068, mats.accent, hd);

  // 3. Lower stepped front organizer pocket cleanly ABOVE rubber boot with closed recessed gusset piping.
  const lowH = 0.188;
  const lowY = bootH + lowH * 0.5 + 0.016;
  lugRoundedPanel(shellGroup, [0, lowY, frontZ + 0.016], w * 0.84, lowH, 0.036, 0.026, 0.014, mats.body, hd, 0.005);
  addFlushRoundedRim(shellGroup, [0, lowY, frontZ + 0.008], w * 0.84 + 0.008, lowH + 0.008, 0.007, 0.012, 0.028, 0.016, mats.accent, hd);
  box(shellGroup, [0, lowY + 0.024, frontZ + 0.035], [w * 0.78, 0.014, 0.007], mats.bodyShade);
  addZipperTrack(shellGroup, [0, lowY + lowH * 0.5 - 0.012, frontZ + 0.036], w * 0.58, 'x', 'z', 1, mats, hd, detail, true);

  // 4. Upper quick-access front stash pocket + rigged FrontPocketFlap over closed lining.
  const upH = 0.14;
  const upY = lowY + lowH * 0.5 + upH * 0.5 + 0.024;
  lugRoundedPanel(shellGroup, [0, upY, frontZ + 0.004], w * 0.76, upH - 0.016, 0.01, 0.022, 0.01, mats.lining, hd, 0.002);
  const flapHinge = createHingeOnFrame(
    root,
    'FrontPocketFlap',
    localFrame({ x: 0, y: upY - upH * 0.5 + 0.008, z: frontZ + 0.013 }),
    {
      label: 'Front stash flap',
      type: 'rotate',
      axis: 'x',
      range: [0, 38],
      alignFrame: false,
      describe: 'Tilts the upper quick-access front passport pocket outward',
    },
  );
  lugRoundedPanel(flapHinge.group, [0, upH * 0.5 - 0.008, 0.009], w * 0.8, upH, 0.02, 0.024, 0.012, mats.body, hd, 0.005);
  addFlushRoundedRim(flapHinge.group, [0, upH * 0.5 - 0.008, 0.005], w * 0.8 + 0.007, upH + 0.007, 0.0065, 0.01, 0.026, 0.014, mats.accent, hd);
  addZipperTrack(flapHinge.group, [0, upH - 0.024, 0.021], w * 0.54, 'x', 'z', 1, mats, hd, detail, false);

  // 5. Left (-X): elasticated bottle sleeve strictly between the orange zipper (+0.017) & compact rear anchor (-0.0685).
  const sleeveX = -w * 0.5 - 0.018;
  const sleeveZ = -0.016;
  lugRoundedBarrelX(shellGroup, [sleeveX, bootH + 0.078, sleeveZ], 0.046, 0.128, 0.056, 0.012, 0.012, mats.bodyShade, hd, 0.004);
  lugRoundedBarrelX(shellGroup, [sleeveX, bootH + 0.14, sleeveZ], 0.048, 0.012, 0.058, 0.005, 0.005, mats.dark, hd, 0.002);
  if (showBottle) {
    // Centered cleanly inside the sleeve rim, clearing the upper compression buckle cleanly.
    lugCyl(shellGroup, [sleeveX - 0.002, bootH + 0.138, sleeveZ], 0.021, 0.021, 0.132, mats.alloy, 'y', hd, 10);
    lugCyl(shellGroup, [sleeveX - 0.002, bootH + 0.212, sleeveZ], 0.015, 0.018, 0.02, mats.dark, 'y', hd, 8);
  }
  // Right (+X) flat side carry handle seated cleanly BETWEEN lower (0.142) & upper (0.320) compression straps.
  addGrabHandle(shellGroup, [w * 0.5 + 0.002, 0.228, -0.006], 0.092, 'y', [0.022, 0, 0], mats, hd, detail);
  if (showCompression) {
    // Upper pair cleanly below tag bay (0.362+) & above side handle (0.274); lower right strap cleanly below side handle (0.182).
    const straps: [number, number][] = [
      [-1, 0.32],
      [1, 0.32],
      [1, 0.142],
    ];
    for (const [sx, sy] of straps) {
      box(shellGroup, [sx * (w * 0.5 + 0.005), sy, 0.01], [0.01, 0.022, d * 0.78], mats.dark);
      if (detail) {
        box(shellGroup, [sx * (w * 0.5 + 0.01), sy, 0.018], [0.009, 0.028, 0.032], mats.gunmetal);
      }
    }
  }

  // 6. Back ergonomic air-mesh bolsters, flush pass-through sleeve, flat S-curved padded harness + sternum buckle.
  addBackpackHarness(shellGroup, w, bodyCY, backZ, mats, hd, detail);

  // 7. Rigged padded TopHaulHandle + detachable compact LuggageTag on flat-wall brass D-ring (0.362..0.434, 100% clear of shoulder bevel & straps!).
  const haul = createHingeOnFrame(
    root,
    'TopHaulHandle',
    localFrame({ x: 0, y: topY - 0.004, z: -0.014 }),
    {
      label: 'Top haul handle',
      type: 'rotate',
      axis: 'x',
      range: [-30, 30],
      alignFrame: false,
      describe: 'Pivots the padded top cabin backpack haul loop',
    },
  );
  lugStrapCurve(
    haul.group,
    [[-0.072, -0.008, 0], [-0.048, 0.032, 0], [0, 0.04, 0], [0.048, 0.032, 0], [0.072, -0.008, 0]],
    0.0125,
    mats.dark,
    hd,
  );
  const dRingY = 0.432;
  lugBox(shellGroup, [w * 0.5 + 0.003, dRingY + 0.006, -0.018], [0.008, 0.016, 0.016], mats.dark, hd, 0.2, 1);
  lugCyl(shellGroup, [w * 0.5 + 0.006, dRingY - 0.002, -0.018], 0.008, 0.008, 0.007, mats.brass, 'x', hd, 8);
  const tag = group(root, 'LuggageTag', [w * 0.5 + 0.006, dRingY - 0.01, -0.018]);
  lugStrapCurve(tag, [[0, 0.008, -0.004], [0.003, 0.01, 0], [0, 0.008, 0.004], [0.002, -0.01, 0], [0, 0.008, -0.004]], 0.0025, mats.dark, hd);
  box(tag, [0.003, -0.036, 0], [0.008, 0.052, 0.034], mats.dark);
  if (detail) {
    box(tag, [0.007, -0.036, 0], [0.003, 0.034, 0.02], mats.card);
    lugCyl(tag, [0.003, -0.014, 0], 0.0038, 0.0038, 0.009, mats.brass, 'x', hd, 6);
  }

  mergeStaticParts(tag, { tone: tone * 0.3, seed: 7402, namePrefix: 'LuggageTag', indexed: true });
  mergeStaticParts(flapHinge.group, { tone: tone * 0.3, seed: 7403, namePrefix: 'Flap', indexed: true });
  mergeStaticParts(haul.group, { tone: tone * 0.3, seed: 7404, namePrefix: 'Haul', indexed: true });
  mergeStaticParts(root, {
    preserveNames: new Set(['FrontPocketFlap', 'TopHaulHandle', 'LuggageTag']),
    tone,
    seed: 7401,
    namePrefix: 'TravelBackpack',
    indexed: true,
  });

  root.animations = [
    new T.AnimationClip('Open top pocket', 2.2, [
      rotationTrack('FrontPocketFlap', 'x', [0, 0.7, 1.5, 2.2], [0, 0.56, 0.56, 0]),
    ]),
    new T.AnimationClip('Flex haul loop', 2.0, [
      rotationTrack('TopHaulHandle', 'x', [0, 0.5, 1.5, 2.0], [0, 0.44, -0.32, 0]),
    ]),
  ];
}
