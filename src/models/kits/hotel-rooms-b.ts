import type * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { matteMaterial } from '../kit-materials';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish } from '../parts';
import { hotelRoomsMeta } from '../expansion/meta/hotel-rooms';
import {
  addDrawerUnit,
  addFramedDoor,
  addTaperedFoot,
  finalizeHotelModel,
  hBox,
  hCyl,
  hStrut,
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

/** HR-06: Glass-Door Minibar Cooler */
export function buildCompactMinibarFridge(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('compact-minibar-fridge', p, rawParams, 'boutique-slate');
  const lit = resolved.interiorLight !== false;

  // Grounded ventilated plinth base & hollow built-in walnut/slate cabinet chamber (0.58 x 0.87 x 0.56 m)
  hBox(root, [0, 0.045, 0], [0.56, 0.09, 0.54], m.metalDark, hd, 0.008);
  if (detail) {
    for (let i = -2; i <= 2; i++) {
      box(root, [i * 0.09, 0.045, 0.275], [0.06, 0.016, 0.008], m.accent);
    }
  }
  // Hollow cooler chamber: floor, roof, back wall, side cheeks + warm glowing back display diffuser
  hBox(root, [0, 0.112, -0.01], [0.58, 0.046, 0.52], m.primary, hd, 0.008);
  hBox(root, [0, 0.836, 0], [0.58, 0.048, 0.54], m.primary, hd, 0.01);
  hBox(root, [0, 0.868, 0], [0.54, 0.02, 0.50], m.accent, hd, 0.006);
  hBox(root, [0, 0.475, -0.23], [0.58, 0.72, 0.08], m.primary, hd, 0.008);
  box(root, [0, 0.475, -0.176], [0.44, 0.62, 0.016], lit ? m.glow : m.linen);
  for (const s of [-1, 1]) {
    hBox(root, [s * 0.262, 0.475, -0.01], [0.056, 0.72, 0.52], m.primary, hd, 0.008);
    if (detail) box(root, [s * 0.296, 0.475, -0.01], [0.012, 0.62, 0.42], m.woodLight);
  }
  // Two glazed interior display shelves with brushed-brass front bottle guards
  for (const sy of [0.36, 0.58]) {
    box(root, [0, sy, -0.02], [0.46, 0.016, 0.36], m.glass);
    box(root, [0, sy + 0.014, 0.16], [0.46, 0.014, 0.014], m.accent);
  }

  // Rigged framed glass cooler door hinged cleanly on right front corner (swings outward +Y)
  const door = createHingeOnFrame(root, 'CoolerDoor', localFrame({ x: 0.276, y: 0.475, z: 0.268 }), {
    axis: 'y',
    range: [0, 96],
  }).group;
  hBox(door, [-0.276, 0.325, 0], [0.552, 0.056, 0.032], m.primary, hd, 0.006);
  hBox(door, [-0.276, -0.325, 0], [0.552, 0.056, 0.032], m.primary, hd, 0.006);
  hBox(door, [-0.028, 0, 0], [0.056, 0.60, 0.032], m.primary, hd, 0.006);
  hBox(door, [-0.524, 0, 0], [0.056, 0.60, 0.032], m.primary, hd, 0.006);
  box(door, [-0.276, 0, 0], [0.435, 0.585, 0.012], m.glass);
  // Satin-brass vertical pull handle on left door stile
  hCyl(door, [-0.52, 0.04, 0.038], 0.01, 0.01, 0.28, m.accent, hd, 10, 6);
  for (const dy of [-0.10, 0.18]) {
    hCyl(door, [-0.52, dy, 0.024], 0.008, 0.008, 0.028, m.accent, hd, 8, 5).rotation.x = Math.PI / 2;
  }
  mergeStaticParts(door, { tone: 0.16, seed: 2602 });

  // Detachable chilled beverage bottles & canned drinks resting cleanly on interior shelves
  const bottles = group(root, 'BeverageBottles', [0, 0, 0]);
  const addBottle = (bx: number, by: number, bz: number, h: number, r: number, mat: T.Material) => {
    hCyl(bottles, [bx, by + h * 0.36, bz], r, r, h * 0.72, mat, hd, 12, 6);
    hCyl(bottles, [bx, by + h * 0.84, bz], r * 0.42, r * 0.78, h * 0.28, mat, hd, 10, 6);
    hCyl(bottles, [bx, by + h + 0.006, bz], r * 0.45, r * 0.45, 0.016, m.accent, hd, 8, 5);
  };
  addBottle(-0.14, 0.135, -0.02, 0.19, 0.032, m.foliage);
  addBottle(0.0, 0.135, -0.04, 0.19, 0.032, m.fabric);
  addBottle(0.14, 0.135, -0.02, 0.18, 0.032, m.marble);
  addBottle(-0.12, 0.368, -0.02, 0.17, 0.028, m.foliage);
  addBottle(0.04, 0.368, -0.03, 0.16, 0.028, m.chrome);
  if (detail) {
    addBottle(0.15, 0.368, 0.02, 0.12, 0.028, m.accent);
    addBottle(-0.08, 0.588, -0.02, 0.16, 0.028, m.marble);
    addBottle(0.09, 0.588, -0.02, 0.16, 0.028, m.fabric);
  }
  mergeStaticParts(bottles, { tone: 0.2, seed: 2603 });

  finalizeHotelModel(root, ['CoolerDoor', 'BeverageBottles'], tone, 2601);
  root.animations = [
    makeClip(root, 'Cooler Door Open', 3.0, [
      { node: 'CoolerDoor', prop: 'rotation', axis: 'y', values: [0, 84, 84, 0] },
    ]),
  ];
}

/** HR-07: Architectural Writing Desk */
export function buildModernWritingDesk(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('modern-writing-desk', p, rawParams, 'grand-heritage');
  const blotter = resolved.deskBlotter !== false;

  // 4 grounded tapered walnut legs with satin-brass ferrules & architectural brass H-stretchers
  for (const [lx, lz] of [[-0.66, -0.28], [0.66, -0.28], [-0.66, 0.28], [0.66, 0.28]] as const) {
    addTaperedFoot(root, lx, lz, 0.65, 0.028, m.primary, m.accent, hd);
  }
  hStrut(root, [-0.66, 0.19, -0.28], [0.66, 0.19, -0.28], 0.012, m.accent, hd);
  for (const s of [-1, 1]) {
    hStrut(root, [s * 0.66, 0.19, -0.28], [s * 0.66, 0.19, 0.28], 0.012, m.accent, hd);
  }

  // Walnut writing desk apron carcass & overhanging honed-travertine desktop slab
  hBox(root, [0, 0.698, -0.275], [1.40, 0.12, 0.042], m.primary, hd, 0.008);
  for (const s of [-1, 1]) {
    hBox(root, [s * 0.675, 0.698, 0], [0.05, 0.12, 0.59], m.primary, hd, 0.008);
    hBox(root, [s * 0.505, 0.698, 0.278], [0.37, 0.12, 0.036], m.primary, hd, 0.008);
  }
  box(root, [0, 0.65, 0], [1.34, 0.028, 0.54], m.woodDark);
  hBox(root, [0, 0.78, 0], [1.48, 0.044, 0.68], m.marble, hd, 0.012);
  if (blotter) {
    hBox(root, [-0.04, 0.809, 0.05], [0.66, 0.016, 0.38], m.leather, hd, 0.005);
  }

  // Rigged sliding center pencil & stationery drawer (+Z slide)
  const drawer = group(root, 'DeskDrawer', [0, 0.698, 0.296]);
  addDrawerUnit(drawer, {
    width: 0.61,
    height: 0.098,
    depth: 0.44,
    frontDir: 1,
    bodyMat: m.woodDark,
    frontMat: m.woodLight,
    pullMat: m.accent,
    hd,
    detail,
  });
  mergeStaticParts(drawer, { tone: 0.18, seed: 2702 });

  // Stationary brass desk lamp base & articulated hinged reading lamp arm
  hCyl(root, [-0.56, 0.816, -0.21], 0.075, 0.085, 0.028, m.accent, hd, 16, 8);
  hCyl(root, [-0.56, 0.945, -0.21], 0.013, 0.016, 0.24, m.accent, hd, 10, 6);
  const lampArm = createHingeOnFrame(root, 'DeskLampArm', localFrame({ x: -0.56, y: 1.06, z: -0.21 }), {
    axis: 'x',
    range: [-24, 22],
  }).group;
  hCyl(lampArm, [0, 0, 0], 0.018, 0.018, 0.038, m.accent, hd, 10, 6).rotation.z = Math.PI / 2;
  hStrut(lampArm, [0, 0, 0], [0.06, 0.11, 0.18], 0.01, m.accent, hd);
  hCyl(lampArm, [0.07, 0.085, 0.19], 0.038, 0.095, 0.09, m.accent, hd, 16, 8);
  hCyl(lampArm, [0.07, 0.038, 0.19], 0.082, 0.082, 0.012, m.glow, hd, 14, 8);
  mergeStaticParts(lampArm, { tone: 0.15, seed: 2703 });

  // Detachable laptop riser stand, brass pen caddy, and leather portfolio
  const stat = group(root, 'DeskStationery', [0, 0.802, 0]);
  hBox(stat, [0.46, 0.016, -0.08], [0.28, 0.02, 0.22], m.accent, hd, 0.005);
  const deck = hBox(stat, [0.46, 0.068, -0.09], [0.30, 0.022, 0.22], m.metalDark, hd, 0.006);
  deck.rotation.x = 0.24;
  hCyl(stat, [0.46, 0.045, -0.14], 0.02, 0.028, 0.065, m.accent, hd, 10, 6);
  if (detail) {
    hCyl(stat, [0.62, 0.055, -0.22], 0.034, 0.036, 0.10, m.woodDark, hd, 12, 6);
    hStrut(stat, [0.61, 0.09, -0.22], [0.635, 0.16, -0.20], 0.005, m.accent, hd);
    hBox(stat, [-0.14, 0.024, 0.04], [0.22, 0.022, 0.28], m.linen, hd, 0.004);
  }
  mergeStaticParts(stat, { tone: 0.2, seed: 2704 });

  finalizeHotelModel(root, ['DeskDrawer', 'DeskLampArm', 'DeskStationery'], tone, 2701);
  root.animations = [
    makeClip(root, 'Desk Workspace', 3.0, [
      { node: 'DeskDrawer', prop: 'position', axis: 'z', values: [0, 0.22, 0.22, 0] },
      { node: 'DeskLampArm', prop: 'rotation', axis: 'x', values: [0, -18, 16, 0] },
    ]),
  ];
}

/** HR-08: Credenza & Flatscreen TV Console */
export function buildDresserMediaTvConsole(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('dresser-media-tv-console', p, rawParams, 'grand-heritage');
  const fluted = resolved.flutedDoors !== false;
  const screenMat = matteMaterial('#1e232a', 0.28);

  // 5 grounded tapered walnut legs with satin-brass ferrule boots (y = 0..0.14)
  for (const [lx, lz] of [[-0.82, -0.21], [0.82, -0.21], [-0.82, 0.21], [0.82, 0.21], [0, 0]] as const) {
    addTaperedFoot(root, lx, lz, 0.14, 0.028, m.primary, m.accent, hd);
  }

  // Wide fluted walnut media credenza carcass + overhanging honed-travertine stone top
  hBox(root, [0, 0.43, 0], [1.80, 0.58, 0.52], m.primary, hd, 0.012);
  hBox(root, [0, 0.742, 0], [1.84, 0.044, 0.56], m.marble, hd, 0.012);
  box(root, [0, 0.56, 0.258], [0.56, 0.21, 0.018], m.metalDark);
  if (detail) {
    // Slim streaming soundbar resting in upper center niche
    hBox(root, [0, 0.50, 0.264], [0.46, 0.055, 0.044], m.metalDark, hd, 0.008);
    box(root, [0, 0.50, 0.29], [0.36, 0.01, 0.006], m.accent);
  }
  // Flanking left & right cabinet doors with optional fluted architectural ribbing & brass bar pulls
  for (const s of [-1, 1]) {
    const cx = s * 0.59;
    hBox(root, [cx, 0.43, 0.272], [0.54, 0.51, 0.024], m.woodLight, hd, 0.008);
    if (fluted && detail) {
      for (let i = -4; i <= 4; i++) {
        hCyl(root, [cx + i * 0.054, 0.43, 0.286], 0.009, 0.009, 0.46, m.woodDark, hd, 8, 4);
      }
    }
    const px = s * 0.37;
    hCyl(root, [px, 0.43, 0.304], 0.009, 0.009, 0.24, m.accent, hd, 10, 6);
    for (const dy of [-0.09, 0.09]) {
      hCyl(root, [px, 0.43 + dy, 0.292], 0.007, 0.007, 0.026, m.accent, hd, 8, 5).rotation.x = Math.PI / 2;
    }
  }

  // Rigged sliding lower center media drawer (+Z slide)
  const drawer = group(root, 'MediaDrawer', [0, 0.29, 0.272]);
  addDrawerUnit(drawer, {
    width: 0.56,
    height: 0.22,
    depth: 0.44,
    frontDir: 1,
    bodyMat: m.woodDark,
    frontMat: m.woodLight,
    pullMat: m.accent,
    hd,
    detail,
  });
  mergeStaticParts(drawer, { tone: 0.18, seed: 2802 });

  // Stationary brass TV swivel pedestal base + rigged swiveling matte-bezel smart flatscreen TV
  hCyl(root, [0, 0.776, -0.07], 0.21, 0.23, 0.026, m.accent, hd, 20, 8);
  hCyl(root, [0, 0.85, -0.07], 0.036, 0.044, 0.14, m.accent, hd, 14, 7);
  const tv = createHingeOnFrame(root, 'ScreenSwivel', localFrame({ x: 0, y: 0.92, z: -0.07 }), {
    axis: 'y',
    range: [-28, 28],
  }).group;
  hBox(tv, [0, 0.12, 0.005], [0.22, 0.18, 0.026], m.metalDark, hd, 0.006);
  hBox(tv, [0, 0.24, 0.024], [1.24, 0.68, 0.034], m.metalDark, hd, 0.01);
  box(tv, [0, 0.245, 0.044], [1.18, 0.62, 0.008], screenMat);
  box(tv, [0, -0.09, 0.045], [1.18, 0.014, 0.008], m.accent);
  mergeStaticParts(tv, { tone: 0.14, seed: 2803 });

  // Detachable media console styling accessories (art books & ceramic diffuser vessel)
  const acc = group(root, 'MediaAccessories', [0, 0.764, 0]);
  hBox(acc, [-0.68, 0.018, 0.06], [0.24, 0.036, 0.18], m.fabric, hd, 0.005);
  hBox(acc, [-0.67, 0.048, 0.06], [0.20, 0.026, 0.15], m.linen, hd, 0.005);
  hCyl(acc, [0.72, 0.075, -0.02], 0.056, 0.068, 0.15, m.linen, hd, 14, 7);
  hCyl(acc, [0.72, 0.155, -0.02], 0.028, 0.036, 0.035, m.accent, hd, 12, 6);
  if (detail) {
    hStrut(acc, [0.72, 0.16, -0.02], [0.68, 0.29, 0.01], 0.004, m.woodDark, hd);
    hStrut(acc, [0.72, 0.16, -0.02], [0.76, 0.30, -0.04], 0.004, m.woodDark, hd);
    hBox(acc, [0.50, 0.012, 0.12], [0.055, 0.018, 0.16], m.metalDark, hd, 0.004);
  }
  mergeStaticParts(acc, { tone: 0.22, seed: 2804 });

  finalizeHotelModel(root, ['MediaDrawer', 'ScreenSwivel', 'MediaAccessories'], tone, 2801);
  root.animations = [
    makeClip(root, 'Console Showcase', 3.4, [
      { node: 'MediaDrawer', prop: 'position', axis: 'z', values: [0, 0.22, 0.22, 0] },
      { node: 'ScreenSwivel', prop: 'rotation', axis: 'y', values: [0, -24, 24, 0] },
    ]),
  ];
}

/** HR-09: Electronic Keypad Room Safe (scaleClass: 'real-prop') */
export function buildElectronicKeypadSafe(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('electronic-keypad-safe', p, rawParams, 'boutique-slate');
  const statusLed = resolved.statusLed !== false;

  // Grounded low steel leveling feet + heavy hollow matte-slate vault carcass (0.46 x 0.36 x 0.38 m)
  for (const [fx, fz] of [[-0.18, -0.14], [0.18, -0.14], [-0.18, 0.14], [0.18, 0.14]] as const) {
    hCyl(root, [fx, 0.01, fz], 0.022, 0.024, 0.02, m.metalDark, hd, 10, 6);
  }
  // Hollow vault walls so swinging SafeDoor open reveals a real recessed dark interior
  hBox(root, [0, 0.038, -0.01], [0.46, 0.036, 0.36], m.primary, hd, 0.008);
  hBox(root, [0, 0.342, -0.01], [0.46, 0.036, 0.36], m.primary, hd, 0.008);
  hBox(root, [0, 0.19, -0.168], [0.46, 0.34, 0.044], m.primary, hd, 0.008);
  for (const s of [-1, 1]) {
    hBox(root, [s * 0.209, 0.19, -0.01], [0.042, 0.34, 0.36], m.primary, hd, 0.008);
  }
  box(root, [0, 0.062, -0.01], [0.36, 0.014, 0.28], m.leather);
  // Satin-brass outer front vault collar bezel (proud by 8 mm, zero Z-fighting)
  box(root, [0, 0.348, 0.174], [0.466, 0.022, 0.016], m.accent);
  box(root, [0, 0.032, 0.174], [0.466, 0.022, 0.016], m.accent);

  // Rigged outward-swinging locking safe vault door hinged cleanly on right front knuckle
  const door = createHingeOnFrame(root, 'SafeDoor', localFrame({ x: 0.206, y: 0.19, z: 0.186 }), {
    axis: 'y',
    range: [0, 98],
  }).group;
  hBox(door, [-0.195, 0, 0], [0.39, 0.278, 0.028], m.primary, hd, 0.007);
  // Twin chrome locking bolts on inner left door edge
  for (const dy of [-0.072, 0.072]) {
    hCyl(door, [-0.388, dy, -0.018], 0.012, 0.012, 0.034, m.chrome, hd, 10, 6).rotation.z = Math.PI / 2;
  }
  // Brushed-brass keypad housing, glowing LED status bar, and rotary thumb-turn latch
  hBox(door, [-0.135, 0.005, 0.022], [0.165, 0.145, 0.016], m.accent, hd, 0.005);
  box(door, [-0.135, 0.056, 0.034], [0.125, 0.018, 0.008], statusLed ? m.glow : m.metalDark);
  hCyl(door, [-0.305, 0, 0.024], 0.028, 0.03, 0.022, m.accent, hd, 14, 7).rotation.x = Math.PI / 2;
  hBox(door, [-0.305, 0, 0.04], [0.052, 0.014, 0.016], m.metalDark, hd, 0.003);
  if (detail) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        box(door, [-0.175 + c * 0.04, 0.02 - r * 0.032, 0.033], [0.024, 0.02, 0.006], m.metalDark);
      }
    }
  }
  mergeStaticParts(door, { tone: 0.16, seed: 2902 });

  // Detachable interior vault organizer shelf with brass lip & passport folio
  const shelf = group(root, 'InteriorShelf', [0, 0.195, -0.02]);
  hBox(shelf, [0, 0, 0], [0.368, 0.018, 0.28], m.woodLight, hd, 0.004);
  box(shelf, [0, 0.006, 0.138], [0.368, 0.018, 0.012], m.accent);
  if (detail) {
    hBox(shelf, [-0.04, 0.024, -0.02], [0.16, 0.024, 0.12], m.leather, hd, 0.004);
  }
  mergeStaticParts(shelf, { tone: 0.2, seed: 2903 });

  finalizeHotelModel(root, ['SafeDoor', 'InteriorShelf'], tone, 2901);
  root.animations = [
    makeClip(root, 'Safe Vault Open', 3.0, [
      { node: 'SafeDoor', prop: 'rotation', axis: 'y', values: [0, 86, 86, 0] },
    ]),
  ];
}

/** HR-10: Boutique Wardrobe Armoire */
export function buildOpenWardrobeCloset(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveRoom('open-wardrobe-closet', p, rawParams, 'grand-heritage');
  const louvered = resolved.louveredPanels !== false;

  // Grounded satin-brass toe-kick plinth & lower two-drawer chest base (1.28 x 2.18 x 0.62 m)
  hBox(root, [0, 0.045, 0], [1.20, 0.09, 0.56], m.accent, hd, 0.008);
  hBox(root, [0, 0.36, 0], [1.24, 0.54, 0.58], m.primary, hd, 0.012);
  for (const dy of [0.225, 0.485]) {
    hBox(root, [0, dy, 0.302], [1.12, 0.20, 0.024], m.woodLight, hd, 0.007);
    if (detail) {
      const pull = hCyl(root, [0, dy, 0.33], 0.008, 0.008, 0.22, m.accent, hd, 10, 6);
      pull.rotation.z = Math.PI / 2;
    }
  }
  // Hollow upper wardrobe chamber + interior shelf + brass hanging rod + stepped cornice crown
  hBox(root, [0, 1.36, -0.265], [1.24, 1.46, 0.05], m.primary, hd, 0.008);
  for (const s of [-1, 1]) {
    hBox(root, [s * 0.592, 1.36, 0], [0.056, 1.46, 0.58], m.primary, hd, 0.01);
  }
  box(root, [0, 1.84, -0.02], [1.14, 0.032, 0.50], m.woodLight);
  hBox(root, [0, 2.09, 0], [1.28, 0.05, 0.62], m.primary, hd, 0.01);
  hBox(root, [0, 2.145, 0], [1.32, 0.055, 0.65], m.woodDark, hd, 0.012);
  box(root, [0, 2.178, 0], [1.34, 0.018, 0.66], m.accent);
  const hangRod = hCyl(root, [0, 1.74, 0], 0.014, 0.014, 1.14, m.accent, hd, 12, 6);
  hangRod.rotation.z = Math.PI / 2;

  // Twin outward-swinging framed upper wardrobe doors with optional timber ventilation louvers
  const addWardrobeDoor = (name: string, hx: number, side: 1 | -1, range: [number, number], seed: number) => {
    const piv = createHingeOnFrame(root, name, localFrame({ x: hx, y: 1.35, z: 0.304 }), {
      axis: 'y',
      range,
    }).group;
    addFramedDoor(piv, {
      width: 0.58,
      height: 1.40,
      thickness: 0.028,
      side,
      frameMat: m.woodDark,
      panelMat: m.woodLight,
      pullMat: m.accent,
      hd,
      detail,
    });
    if (louvered && detail) {
      const cx = side * 0.29;
      for (let i = -5; i <= 5; i++) {
        box(piv, [cx, i * 0.095, 0.026], [0.42, 0.022, 0.01], m.primary);
      }
    }
    mergeStaticParts(piv, { tone: 0.18, seed });
  };
  addWardrobeDoor('WardrobeDoorL', -0.59, 1, [-96, 0], 3002);
  addWardrobeDoor('WardrobeDoorR', 0.59, -1, [0, 96], 3003);

  // Detachable hung garments & wooden hangers suspended solidly from the brass hanging rod
  const garments = group(root, 'HangingGarments', [0, 1.74, 0]);
  const slots: [number, number, T.Material][] = [
    [-0.36, 0.86, m.linen],
    [-0.12, 0.74, m.fabric],
    [0.14, 0.78, m.marble],
    [0.36, 0.70, m.metalDark],
  ];
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    if (!slot || (!detail && i % 2 === 1)) continue;
    const [gx, len, mat] = slot;
    hCyl(garments, [gx, -0.02, 0], 0.01, 0.01, 0.06, m.accent, hd, 8, 5);
    hBox(garments, [gx, -0.075, 0], [0.028, 0.036, 0.36], m.woodLight, hd, 0.006);
    hBox(garments, [gx, -0.095 - len * 0.5, 0], [0.095, len, 0.34], mat, hd, 0.018);
  }
  mergeStaticParts(garments, { tone: 0.24, seed: 3004 });

  finalizeHotelModel(root, ['WardrobeDoorL', 'WardrobeDoorR', 'HangingGarments'], tone, 3001);
  root.animations = [
    makeClip(root, 'Wardrobe Open', 3.2, [
      { node: 'WardrobeDoorL', prop: 'rotation', axis: 'y', values: [0, -84, -84, 0] },
      { node: 'WardrobeDoorR', prop: 'rotation', axis: 'y', values: [0, 84, 84, 0] },
    ]),
  ];
}
