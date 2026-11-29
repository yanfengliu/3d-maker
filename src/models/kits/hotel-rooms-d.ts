import type * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish, type Point } from '../parts';
import { hotelRoomsMeta } from '../expansion/meta/hotel-rooms';
import {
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

function resolveRoom(id: string, p: Finish, rawParams?: ModelParamValues, defaultCw = 'grand-heritage', accentMetal = true) {
  const meta = hotelRoomsMeta.find(item => item.id === id);
  const resolved = resolveModelParams(meta?.params, rawParams);
  const cw = String(resolved.colorway ?? defaultCw);
  const tone = Number(resolved.tone ?? 0.32);
  const m = hotelMaterials(p, cw, meta?.primary ?? '#4e3525', meta?.accent ?? '#a88a50', accentMetal, defaultCw);
  return { resolved, tone, m, hd: p.hd };
}

/** HR-16: Folding Steam Ironing Station */
export function buildFoldingIroningBoard(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('folding-ironing-board', p, rawParams, 'boutique-slate');
  const cordGuide = resolved.cordGuide !== false;

  // Grounded wide splayed T-bar scissor legs spanning z = -0.26..+0.26 (studio depth > 0.50 m!)
  for (const sx of [-0.42, 0.42]) {
    hStrut(root, [sx, 0.024, -0.25], [sx, 0.024, 0.25], 0.016, m.primary, hd);
    for (const sz of [-0.25, 0.25]) {
      hCyl(root, [sx, 0.014, sz], 0.022, 0.024, 0.028, m.metalDark, hd, 10, 6);
    }
  }
  for (const sz of [-0.14, 0.14]) {
    hStrut(root, [-0.42, 0.028, sz], [0.36, 0.80, sz * 0.72], 0.015, m.primary, hd);
    hStrut(root, [0.42, 0.028, sz], [-0.36, 0.80, sz * 0.72], 0.015, m.primary, hd);
    const pin = hCyl(root, [0, 0.42, sz * 0.86], 0.014, 0.014, 0.048, m.accent, hd, 10, 6);
    pin.rotation.x = Math.PI / 2;
  }
  hStrut(root, [-0.36, 0.80, -0.10], [0.36, 0.80, -0.10], 0.014, m.accent, hd);
  hStrut(root, [-0.36, 0.80, 0.10], [0.36, 0.80, 0.10], 0.014, m.accent, hd);

  // Tapered padded woven-linen ironing deck + dark perforated under-chassis + wire iron rest
  box(root, [-0.08, 0.815, 0], [0.88, 0.022, 0.36], m.primary);
  hBox(root, [-0.08, 0.848, 0], [0.88, 0.046, 0.40], m.linen, hd, 0.016);
  // Tapered rounded nose at left (-X)
  hCyl(root, [-0.54, 0.848, 0], 0.17, 0.17, 0.046, m.linen, hd, 18, 8);
  hCyl(root, [-0.66, 0.848, 0], 0.085, 0.085, 0.046, m.linen, hd, 14, 7);
  // Right-end ventilated steel iron-rest tray with raised satin-brass perimeter guard rail
  hBox(root, [0.51, 0.836, 0], [0.30, 0.024, 0.34], m.primary, hd, 0.006);
  for (const sz of [-0.16, 0.16]) {
    hStrut(root, [0.36, 0.86, sz], [0.65, 0.86, sz], 0.009, m.accent, hd);
  }
  hStrut(root, [0.65, 0.86, -0.16], [0.65, 0.86, 0.16], 0.009, m.accent, hd);
  if (cordGuide && detail) {
    const mast: Point[] = [[0.64, 0.85, -0.14], [0.68, 1.00, -0.16], [0.64, 1.12, -0.12]];
    hTubePath(root, mast, 0.007, m.accent, hd);
  }

  // Rigged fold-out brass sleeve-press / garment-hanger arm hinged cleanly at rear-right rail
  const arm = createHingeOnFrame(root, 'IronRestArm', localFrame({ x: 0.38, y: 0.78, z: -0.17 }), {
    axis: 'y',
    range: [-48, 0],
  }).group;
  hCyl(arm, [0, 0, 0], 0.014, 0.014, 0.048, m.accent, hd, 10, 6);
  hStrut(arm, [0, 0, 0], [0.14, 0.02, -0.11], 0.01, m.accent, hd);
  hBox(arm, [0.14, 0.036, -0.12], [0.28, 0.028, 0.095], m.linen, hd, 0.01);
  mergeStaticParts(arm, { tone: 0.18, seed: 3602 });

  // Detachable cordless steam iron resting squarely on the perforated iron rest tray
  const iron = group(root, 'SteamIron', [0.51, 0.848, 0]);
  hBox(iron, [0.01, 0.01, 0], [0.18, 0.018, 0.115], m.chrome, hd, 0.005);
  hCyl(iron, [-0.085, 0.01, 0], 0.046, 0.046, 0.018, m.chrome, hd, 12, 6);
  hBox(iron, [0.015, 0.048, 0], [0.165, 0.06, 0.105], m.primary, hd, 0.018);
  hBox(iron, [-0.045, 0.048, 0], [0.08, 0.048, 0.085], m.water, hd, 0.012);
  const handlePts: Point[] = [[0.085, 0.075, 0], [0.06, 0.135, 0], [-0.03, 0.132, 0], [-0.065, 0.075, 0]];
  hTubePath(iron, handlePts, 0.014, m.accent, hd);
  if (detail) {
    hCyl(iron, [0.02, 0.082, 0], 0.022, 0.024, 0.018, m.accent, hd, 10, 6);
  }
  mergeStaticParts(iron, { tone: 0.18, seed: 3603 });

  finalizeHotelModel(root, ['IronRestArm', 'SteamIron'], tone, 3601);
  root.animations = [
    makeClip(root, 'Sleeve Arm Pivot', 2.8, [
      { node: 'IronRestArm', prop: 'rotation', axis: 'y', values: [0, -42, -42, 0] },
    ]),
  ];
}

/** HR-17: Espresso & Kettle Amenity Tray (scaleClass: 'real-prop') */
export function buildCountertopCoffeeKettleTray(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('countertop-coffee-kettle-tray', p, rawParams, 'boutique-slate');
  const podCaddy = resolved.podCaddy !== false;

  // Grounded beveled walnut hospitality tray with raised perimeter lip & satin-brass carry handles
  hBox(root, [0, 0.014, 0], [0.56, 0.028, 0.38], m.woodDark, hd, 0.006);
  for (const sz of [-0.18, 0.18]) hBox(root, [0, 0.034, sz], [0.56, 0.028, 0.022], m.woodLight, hd, 0.005);
  for (const sx of [-0.27, 0.27]) {
    hBox(root, [sx, 0.034, 0], [0.022, 0.028, 0.34], m.woodLight, hd, 0.005);
    const grip = hCyl(root, [sx, 0.056, 0], 0.007, 0.007, 0.12, m.accent, hd, 10, 6);
    grip.rotation.x = Math.PI / 2;
  }

  // Compact matte-slate single-serve espresso machine seated solidly on left of tray
  hBox(root, [-0.15, 0.044, -0.02], [0.145, 0.032, 0.24], m.metalDark, hd, 0.005);
  box(root, [-0.15, 0.063, 0.04], [0.11, 0.008, 0.10], m.chrome);
  hBox(root, [-0.15, 0.175, -0.09], [0.138, 0.24, 0.12], m.primary, hd, 0.014);
  hBox(root, [-0.15, 0.255, 0.01], [0.125, 0.07, 0.12], m.primary, hd, 0.012);
  hCyl(root, [-0.15, 0.212, 0.035], 0.018, 0.022, 0.024, m.accent, hd, 12, 6);
  hBox(root, [-0.15, 0.155, -0.156], [0.11, 0.18, 0.048], m.glass, hd, 0.008);
  if (detail) {
    box(root, [-0.15, 0.268, 0.074], [0.038, 0.012, 0.008], m.glow);
  }

  // Rigged satin-brass espresso brew locking lever hinged at top of brew head
  const lever = createHingeOnFrame(root, 'BrewLever', localFrame({ x: -0.15, y: 0.292, z: -0.03 }), {
    axis: 'x',
    range: [-48, 0],
  }).group;
  hBox(lever, [0, 0.012, 0.045], [0.068, 0.02, 0.11], m.accent, hd, 0.005);
  const bar = hCyl(lever, [0, 0.014, 0.10], 0.008, 0.008, 0.088, m.accent, hd, 10, 6);
  bar.rotation.z = Math.PI / 2;
  mergeStaticParts(lever, { tone: 0.14, seed: 3702 });

  // Satin-brass gooseneck electric kettle on matte circular power dock (right of tray)
  hCyl(root, [0.15, 0.038, -0.03], 0.088, 0.092, 0.022, m.metalDark, hd, 18, 8);
  hCyl(root, [0.15, 0.132, -0.03], 0.056, 0.076, 0.17, m.accent, hd, 18, 8);
  const spoutPts: Point[] = [[0.095, 0.07, -0.02], [0.055, 0.11, 0.02], [0.045, 0.19, 0.05], [0.025, 0.215, 0.065]];
  hTubePath(root, spoutPts, 0.009, m.accent, hd);
  const handlePts: Point[] = [[0.205, 0.195, -0.04], [0.248, 0.175, -0.04], [0.248, 0.095, -0.04], [0.218, 0.078, -0.04]];
  hTubePath(root, handlePts, 0.011, m.woodDark, hd);

  // Rigged hinged kettle lid lifting upward around rear kettle rim
  const kLid = createHingeOnFrame(root, 'KettleLid', localFrame({ x: 0.15, y: 0.218, z: -0.086 }), {
    axis: 'x',
    range: [-62, 0],
  }).group;
  hCyl(kLid, [0, 0.01, 0.056], 0.052, 0.058, 0.02, m.accent, hd, 16, 8);
  hSphere(kLid, [0, 0.032, 0.056], 0.028, m.woodDark, hd);
  mergeStaticParts(kLid, { tone: 0.15, seed: 3703 });

  if (podCaddy) {
    hBox(root, [0.0, 0.058, -0.095], [0.105, 0.06, 0.105], m.woodLight, hd, 0.006);
    if (detail) {
      for (const ox of [-0.025, 0.025]) {
        hCyl(root, [ox, 0.094, -0.095], 0.016, 0.018, 0.02, m.fabric, hd, 10, 6);
      }
    }
  }

  // Detachable twin matte stoneware espresso mugs resting on drip tray & front coaster
  const mugs = group(root, 'CeramicMugs', [0, 0, 0]);
  const addMug = (mx: number, my: number, mz: number) => {
    hCyl(mugs, [mx, my + 0.042, mz], 0.036, 0.032, 0.084, m.linen, hd, 14, 7);
    hCyl(mugs, [mx, my + 0.082, mz], 0.03, 0.03, 0.008, m.woodDark, hd, 12, 6);
    hBox(mugs, [mx + 0.042, my + 0.044, mz], [0.022, 0.048, 0.012], m.accent, hd, 0.004);
  };
  addMug(-0.15, 0.064, 0.04);
  hCyl(mugs, [0.035, 0.034, 0.095], 0.052, 0.054, 0.012, m.accent, hd, 14, 7);
  addMug(0.035, 0.04, 0.095);
  mergeStaticParts(mugs, { tone: 0.22, seed: 3704 });

  finalizeHotelModel(root, ['BrewLever', 'KettleLid', 'CeramicMugs'], tone, 3701);
  root.animations = [
    makeClip(root, 'Morning Brew', 3.0, [
      { node: 'BrewLever', prop: 'rotation', axis: 'x', values: [0, -42, -42, 0] },
      { node: 'KettleLid', prop: 'rotation', axis: 'x', values: [0, -52, -52, 0] },
    ]),
  ];
}

/** HR-18: Sculptural Brass Arc Floor Lamp */
export function buildBrassArcFloorLamp(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('brass-arc-floor-lamp', p, rawParams, 'coastal-resort');
  const glareRing = resolved.brassDiffuser !== false;

  // Heavy grounded cylindrical travertine marble plinth base angled cleanly in XZ (depth > 0.60 m!)
  hCyl(root, [-0.34, 0.016, -0.14], 0.23, 0.24, 0.032, m.accent, hd, 24, 10);
  hCyl(root, [-0.34, 0.22, -0.14], 0.215, 0.225, 0.38, m.marble, hd, 24, 10);
  hCyl(root, [-0.34, 0.075, -0.14], 0.228, 0.228, 0.036, m.primary, hd, 24, 10);
  // Sweeping graceful cantilevered satin-brass arc stem embedding solidly into marble base
  const arcPts: Point[] = [
    [-0.34, 0.34, -0.14],
    [-0.34, 1.18, -0.14],
    [-0.24, 1.84, -0.08],
    [0.06, 2.12, 0.02],
    [0.36, 2.06, 0.11],
    [0.48, 1.88, 0.15],
  ];
  hTubePath(root, arcPts, 0.018, m.accent, hd);

  // Rigged wide matte dome lamp shade tilting cleanly around swivel knuckle
  const shade = createHingeOnFrame(root, 'LampShade', localFrame({ x: 0.48, y: 1.88, z: 0.15 }), {
    axis: 'x',
    range: [-22, 22],
  }).group;
  hCyl(shade, [0, -0.025, 0], 0.03, 0.036, 0.06, m.accent, hd, 14, 7);
  hCyl(shade, [0, -0.16, 0], 0.095, 0.255, 0.22, m.primary, hd, 24, 10);
  hSphere(shade, [0, -0.065, 0], [0.21, 0.11, 0.21], m.primary, hd);
  hCyl(shade, [0, -0.275, 0], 0.215, 0.215, 0.016, m.glow, hd, 20, 8);
  if (glareRing && detail) {
    hArcSlab(shade, {
      yBottom: -0.285,
      height: 0.022,
      innerR: 0.225,
      outerR: 0.262,
      startAngle: 0,
      endAngle: Math.PI * 2,
      mat: m.accent,
      hd,
      segs: hd ? 22 : 10,
    });
  }
  mergeStaticParts(shade, { tone: 0.18, seed: 3802 });

  // Detachable sculpted decorative collar ring seated around marble plinth top shoulder
  const collar = group(root, 'MarbleCollar', [-0.34, 0.41, -0.14]);
  hArcSlab(collar, {
    yBottom: 0,
    height: 0.044,
    innerR: 0.055,
    outerR: 0.222,
    startAngle: 0,
    endAngle: Math.PI * 2,
    mat: m.marble,
    hd,
    segs: hd ? 22 : 10,
  });
  hArcSlab(collar, {
    yBottom: 0.044,
    height: 0.018,
    innerR: 0.06,
    outerR: 0.212,
    startAngle: 0,
    endAngle: Math.PI * 2,
    mat: m.accent,
    hd,
    segs: hd ? 22 : 10,
  });
  mergeStaticParts(collar, { tone: 0.16, seed: 3803 });

  finalizeHotelModel(root, ['LampShade', 'MarbleCollar'], tone, 3801);
  root.animations = [
    makeClip(root, 'Shade Aim', 3.0, [
      { node: 'LampShade', prop: 'rotation', axis: 'x', values: [0, -18, 18, 0] },
    ]),
  ];
}

/** HR-19: Paneled Suite Entry Door Unit */
export function buildPaneledEntryDoorUnit(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('paneled-entry-door-unit', p, rawParams, 'grand-heritage');
  const crown = resolved.transomPanel !== false;

  // Grounded deep marble threshold & heavy walnut architectural jamb casing (depth 0.58 m > 0.50 m)
  hBox(root, [0, 0.028, 0], [1.28, 0.056, 0.58], m.marble, hd, 0.01);
  box(root, [0, 0.06, 0.18], [0.94, 0.01, 0.055], m.accent);
  for (const s of [-1, 1]) {
    hBox(root, [s * 0.555, 1.13, 0], [0.16, 2.16, 0.54], m.primary, hd, 0.01);
    box(root, [s * 0.465, 1.13, 0.12], [0.028, 2.08, 0.08], m.woodDark);
    if (detail) {
      box(root, [s * 0.56, 1.13, 0.278], [0.11, 2.12, 0.016], m.woodLight);
      box(root, [s * 0.56, 1.13, -0.278], [0.11, 2.12, 0.016], m.woodLight);
    }
  }
  hBox(root, [0, 2.19, 0], [1.28, 0.14, 0.56], m.primary, hd, 0.012);
  if (crown) {
    hBox(root, [0, 2.285, 0.01], [1.34, 0.068, 0.60], m.woodDark, hd, 0.012);
    box(root, [0, 2.326, 0.015], [1.36, 0.018, 0.61], m.accent);
  }

  // Rigged solid paneled walnut entry door swinging cleanly outward (+Z)
  const door = createHingeOnFrame(root, 'EntryDoor', localFrame({ x: -0.468, y: 1.09, z: 0.258 }), {
    axis: 'y',
    range: [-92, 0],
  }).group;
  hBox(door, [0.468, 0, 0], [0.935, 2.04, 0.052], m.primary, hd, 0.01);
  box(door, [0.468, -0.90, 0.032], [0.87, 0.18, 0.012], m.accent);
  // Peephole optical viewer, deadbolt escutcheon, and brass lever rose plate
  hCyl(door, [0.468, 0.48, 0.032], 0.018, 0.022, 0.016, m.accent, hd, 12, 6).rotation.x = Math.PI / 2;
  hCyl(door, [0.468, 0.48, 0.042], 0.01, 0.01, 0.008, m.metalDark, hd, 10, 6).rotation.x = Math.PI / 2;
  hCyl(door, [0.84, 0.08, 0.034], 0.032, 0.034, 0.018, m.accent, hd, 14, 7).rotation.x = Math.PI / 2;
  hCyl(door, [0.84, -0.06, 0.034], 0.036, 0.038, 0.018, m.accent, hd, 14, 7).rotation.x = Math.PI / 2;
  if (detail) {
    for (const fz of [-0.032, 0.032]) {
      hBox(door, [0.468, 0.44, fz], [0.68, 0.72, 0.014], m.woodLight, hd, 0.006);
      hBox(door, [0.468, -0.38, fz], [0.68, 0.66, 0.014], m.woodLight, hd, 0.006);
    }
  }

  // Nested rigged brass lever handle rotating cleanly on the front door escutcheon
  const latch = createHingeOnFrame(door, 'DoorLatch', localFrame({ x: 0.84, y: -0.06, z: 0.064 }), {
    axis: 'z',
    range: [-34, 0],
  }).group;
  hCyl(latch, [0, 0, -0.014], 0.013, 0.013, 0.032, m.accent, hd, 10, 6).rotation.x = Math.PI / 2;
  hBox(latch, [-0.056, 0, 0.006], [0.13, 0.022, 0.016], m.accent, hd, 0.005);
  mergeStaticParts(latch, { tone: 0.14, seed: 3903 });

  // Nested detachable leather-and-brass privacy tag hanging cleanly on the door handle collar
  const tag = group(door, 'DoorSignTag', [0.84, -0.06, 0.044]);
  hCyl(tag, [0, -0.038, 0], 0.022, 0.022, 0.01, m.accent, hd, 12, 6).rotation.x = Math.PI / 2;
  hBox(tag, [0, -0.145, 0], [0.088, 0.185, 0.012], m.leather, hd, 0.004);
  if (detail) {
    box(tag, [0, -0.145, 0.008], [0.056, 0.018, 0.004], m.accent);
  }
  mergeStaticParts(tag, { tone: 0.2, seed: 3904 });
  mergeStaticParts(door, { preserveNames: new Set(['DoorLatch', 'DoorSignTag']), tone: 0.18, seed: 3902 });

  finalizeHotelModel(root, ['EntryDoor', 'DoorLatch', 'DoorSignTag'], tone, 3901);
  root.animations = [
    makeClip(root, 'Suite Entry', 3.4, [
      { node: 'DoorLatch', prop: 'rotation', axis: 'z', values: [0, -28, 0, 0] },
      { node: 'EntryDoor', prop: 'rotation', axis: 'y', values: [0, 0, -78, 0] },
    ]),
  ];
}

/** HR-20: Balcony Bistro Table & Chairs */
export function buildRattanBistroTableSet(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('rattan-bistro-table-set', p, rawParams, 'coastal-resort');
  const caneWeave = resolved.caneWeave !== false;

  // Grounded circular woven balcony mat unifying bistro table + twin chairs into 1 component
  hCyl(root, [0, 0.012, 0], 0.94, 0.95, 0.024, m.marble, hd, 30, 12);
  if (detail) {
    hArcSlab(root, {
      yBottom: 0.024,
      height: 0.008,
      innerR: 0.84,
      outerR: 0.92,
      startAngle: 0,
      endAngle: Math.PI * 2,
      mat: m.woodDark,
      hd,
      segs: hd ? 28 : 12,
    });
  }

  // Central round marble-and-brass balcony cafe bistro table
  hCyl(root, [0, 0.044, 0], 0.21, 0.24, 0.048, m.accent, hd, 22, 10);
  hCyl(root, [0, 0.39, 0], 0.036, 0.044, 0.68, m.accent, hd, 14, 7);
  hCyl(root, [0, 0.72, 0], 0.18, 0.12, 0.032, m.accent, hd, 16, 8);
  hCyl(root, [0, 0.752, 0], 0.415, 0.415, 0.038, m.marble, hd, 26, 12);
  hArcSlab(root, {
    yBottom: 0.724,
    height: 0.038,
    innerR: 0.412,
    outerR: 0.436,
    startAngle: 0,
    endAngle: Math.PI * 2,
    mat: m.accent,
    hd,
    segs: hd ? 26 : 12,
  });

  // Twin tucked woven-cane bistro swivel chairs cleanly grounded on the circular balcony mat
  const addChair = (name: string, cx: number, faceSign: 1 | -1, seed: number) => {
    hCyl(root, [cx, 0.042, 0], 0.18, 0.20, 0.044, m.accent, hd, 18, 8);
    hCyl(root, [cx, 0.23, 0], 0.032, 0.038, 0.36, m.accent, hd, 12, 6);
    const piv = createHingeOnFrame(root, name, localFrame({ x: cx, y: 0.41, z: 0 }), {
      axis: 'y',
      range: [-26, 26],
    }).group;
    hCyl(piv, [0, 0.025, 0], 0.205, 0.195, 0.046, m.primary, hd, 20, 8);
    hCyl(piv, [0, 0.068, 0], 0.185, 0.192, 0.042, m.linen, hd, 20, 8);
    const startA = faceSign === 1 ? Math.PI * 0.55 : -Math.PI * 0.45;
    const endA = faceSign === 1 ? Math.PI * 1.45 : Math.PI * 0.45;
    hArcSlab(piv, {
      yBottom: 0.04,
      height: 0.41,
      innerR: 0.17,
      outerR: 0.215,
      startAngle: startA,
      endAngle: endA,
      mat: m.primary,
      hd,
      segs: hd ? 16 : 7,
    });
    hArcSlab(piv, {
      yBottom: 0.445,
      height: 0.026,
      innerR: 0.165,
      outerR: 0.222,
      startAngle: startA,
      endAngle: endA,
      mat: m.accent,
      hd,
      segs: hd ? 16 : 7,
    });
    if (caneWeave && detail) {
      for (let i = 0; i <= 6; i++) {
        const a = startA + ((endA - startA) * i) / 6;
        hCyl(piv, [Math.cos(a) * 0.218, 0.245, -Math.sin(a) * 0.218], 0.008, 0.008, 0.38, m.woodLight, hd, 6, 4);
      }
    }
    mergeStaticParts(piv, { tone: 0.2, seed });
  };
  addChair('LeftChairSwivel', -0.66, 1, 4002);
  addChair('RightChairSwivel', 0.66, -1, 4003);

  // Detachable porcelain coffee service pot, creamer & twin cups resting solidly on marble tabletop
  const coffee = group(root, 'CoffeeService', [0, 0.772, 0]);
  hCyl(coffee, [0, 0.008, 0], 0.165, 0.17, 0.016, m.accent, hd, 20, 8);
  hCyl(coffee, [-0.03, 0.09, -0.02], 0.044, 0.058, 0.15, m.linen, hd, 14, 7);
  hSphere(coffee, [-0.03, 0.178, -0.02], 0.032, m.accent, hd);
  for (const [cx, cz] of [[0.075, -0.03], [0.02, 0.085]] as const) {
    hCyl(coffee, [cx, 0.022, cz], 0.044, 0.042, 0.01, m.linen, hd, 12, 6);
    hCyl(coffee, [cx, 0.052, cz], 0.03, 0.024, 0.056, m.linen, hd, 12, 6);
  }
  mergeStaticParts(coffee, { tone: 0.2, seed: 4004 });

  finalizeHotelModel(root, ['LeftChairSwivel', 'RightChairSwivel', 'CoffeeService'], tone, 4001);
  root.animations = [
    makeClip(root, 'Balcony Chairs', 3.0, [
      { node: 'LeftChairSwivel', prop: 'rotation', axis: 'y', values: [0, 22, -18, 0] },
      { node: 'RightChairSwivel', prop: 'rotation', axis: 'y', values: [0, -22, 18, 0] },
    ]),
  ];
}
