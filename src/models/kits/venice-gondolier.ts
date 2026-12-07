import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { addCharacterMotions, bindCharacterParts, type ClothBend } from '../character';
import { veniceLagoonMeta } from '../expansion/meta/venice-lagoon';
import { mergeStaticParts } from '../merge-static';
import { group, type Finish } from '../parts';
import { bone } from './hospitality-form';
import { block, castMaterials, cut, patch, type Cloth, type Course } from './hotel-cast-form';
import { dressHead } from './hotel-cast-head';

type Bends = Map<T.Object3D, ClothBend>;

function paintRowStripes(
  meshObj: T.Mesh,
  rows: number,
  stripeA: T.Color,
  stripeB: T.Color,
  rowsPerBand: number,
): void {
  const geo = meshObj.geometry;
  const count = geo.getAttribute('position').count;
  const sides = Math.round(count / ((rows - 1) * 6 + 6));
  const colors = new Float32Array(count * 3);
  const sideVerts = (rows - 1) * sides * 6;
  for (let row = 0; row < rows - 1; row++) {
    const c = Math.floor(row / rowsPerBand) % 2 === 0 ? stripeA : stripeB;
    for (let side = 0; side < sides; side++) {
      for (let i = 0; i < 6; i++) c.toArray(colors, ((row * sides + side) * 6 + i) * 3);
    }
  }
  const capVerts = sides * 3;
  const topColor = Math.floor((rows - 2) / rowsPerBand) % 2 === 0 ? stripeA : stripeB;
  for (let i = 0; i < capVerts && sideVerts + i < count; i++) stripeA.toArray(colors, (sideVerts + i) * 3);
  for (let i = 0; i < capVerts && sideVerts + capVerts + i < count; i++) {
    topColor.toArray(colors, (sideVerts + capVerts + i) * 3);
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
}

function addGondolierTorso(
  hips: T.Bone,
  spine: T.Bone,
  chest: T.Bone,
  m: Cloth,
  stripeMat: T.MeshStandardMaterial,
  rowsPerBand: number,
  hd: boolean,
  detail: boolean,
  bends: Bends,
): void {
  const baseRows: Course[] = [
    [-0.395, 0.156, 0.112],
    [-0.293, 0.15, 0.114],
    [-0.139, 0.155, 0.121],
    [-0.026, 0.172, 0.125],
    [0.048, 0.194, 0.108],
    [0.078, 0.168, 0.088],
    [0.098, 0.078, 0.066],
  ];
  const grid: Course[] = [];
  const steps = 14;
  for (let k = 0; k <= steps; k++) {
    const y = T.MathUtils.lerp(-0.395, 0.098, k / steps);
    const hi = baseRows.findIndex(r => r[0] >= y - 1e-8);
    const lo = Math.max(0, hi - 1);
    const a = baseRows[lo] ?? baseRows[0];
    const b = baseRows[hi] ?? baseRows.at(-1);
    if (!a || !b) continue;
    const t = hi === lo ? 0 : (y - a[0]) / (b[0] - a[0]);
    grid.push([y, T.MathUtils.lerp(a[1], b[1], t), T.MathUtils.lerp(a[2], b[2], t)]);
  }
  const jersey = cut(chest, stripeMat, grid, hd);
  paintRowStripes(jersey, grid.length, m.primary.color, m.ivory.color, rowsPerBand);
  bends.set(jersey, { joint: spine, low: 1.13, high: 1.27 });

  // Tailored upper trouser hip shell widened cleanly to blend seamlessly into outer thighs (no hip shelves!)
  cut(
    hips,
    m.dark,
    [
      [-0.135, 0.172, 0.104],
      [-0.068, 0.175, 0.107],
      [0.008, 0.168, 0.11],
      [0.054, 0.16, 0.112],
    ],
    hd,
  );
  cut(hips, m.accent, [[0.012, 0.17, 0.118], [0.056, 0.166, 0.118]], hd);

  // 360-degree continuous crimson neckerchief collar wrapping around the back of the neck
  cut(
    chest,
    m.accent,
    [
      [0.056, 0.092, 0.098, 0.004],
      [0.082, 0.094, 0.096, 0.004],
      [0.105, 0.074, 0.074, 0.003],
    ],
    hd,
  );
  for (const s of [-1, 1]) {
    patch(chest, m.accent, [
      [0, 0.076, 0.12],
      [s * 0.032, 0.058, 0.124],
      [s * 0.038, -0.042, 0.132],
      [s * 0.012, -0.014, 0.138],
    ]);
  }
  if (detail) block(hips, m.gold, [0, 0.034, 0.124], [0.042, 0.032, 0.014]);
}

function addGondolierArm(
  chest: T.Bone,
  m: Cloth,
  stripeMat: T.MeshStandardMaterial,
  rowsPerBand: number,
  s: number,
  hd: boolean,
  bends: Bends,
): void {
  const side = s > 0 ? 'Left' : 'Right';
  const shoulder = bone(chest, side + 'Shoulder', [s * 0.145, 0.054, 0]);
  const arm = bone(shoulder, side + 'Arm', [s * 0.032, 0, 0]);
  const fore = bone(arm, side + 'ForeArm', [0, -0.285, -0.005]);
  const hand = bone(fore, side + 'Hand', [s * 0.008, -0.247, 0.014]);

  const bare = cut(
    arm,
    m.skin,
    [
      [-0.536, 0.034, 0.035, 0.011],
      [-0.426, 0.045, 0.046, 0.001, s * 0.006],
      [-0.323, 0.047, 0.054, -0.009, s * 0.014],
      [-0.273, 0.05, 0.055, -0.013, s * 0.013],
      [-0.154, 0.052, 0.055, -0.004, s * 0.014],
    ],
    hd,
  );
  bends.set(bare, { joint: fore, low: 1.047, high: 1.166 });

  // Natural sloped deltoid sleeve cap falling smoothly from torso trapezius (zero balloon shoulder humps!)
  const sleeveRows: Course[] = [
    [-0.178, 0.066, 0.068, -0.004, s * 0.012],
    [-0.132, 0.065, 0.072, -0.005, s * 0.011],
    [-0.088, 0.067, 0.074, -0.006, s * 0.009],
    [-0.046, 0.064, 0.071, -0.005, s * 0.005],
    [-0.01, 0.05, 0.056, -0.003, -s * 0.004],
    [0.016, 0.028, 0.032, -0.001, -s * 0.014],
  ];
  const sleeve = cut(arm, stripeMat, sleeveRows, hd);
  paintRowStripes(sleeve, sleeveRows.length, m.primary.color, m.ivory.color, rowsPerBand);
  cut(arm, m.primary, [[-0.184, 0.068, 0.07, -0.004, s * 0.012], [-0.164, 0.069, 0.071, -0.005, s * 0.012]], hd);

  cut(
    hand,
    m.skin,
    [
      [-0.124, 0.033, 0.03, 0.011, s * 0.008],
      [-0.111, 0.042, 0.041, 0.013, s * 0.008],
      [-0.054, 0.044, 0.044, 0.007, s * 0.011],
      [-0.017, 0.039, 0.038, 0.004, s * 0.005],
      [0.003, 0.035, 0.033, 0.003],
    ],
    hd,
  );
  const thumb = cut(hand, m.skin, [[-0.082, 0.017, 0.019, 0.037], [-0.062, 0.021, 0.024, 0.031], [-0.024, 0.017, 0.021, 0.021]], hd);
  thumb.position.x = -s * 0.032;
  thumb.rotation.z = -s * 0.15;
}

function addGondolierLeg(hips: T.Bone, m: Cloth, s: number, hd: boolean, bends: Bends): void {
  const side = s > 0 ? 'Left' : 'Right';
  const thigh = bone(hips, side + 'UpLeg', [s * 0.086, -0.044, 0]);
  const knee = bone(thigh, side + 'Leg', [s * 0.01, -0.414, 0.004]);
  const foot = bone(knee, side + 'Foot', [0, -0.388, -0.003]);
  // Tapered upper thigh cap nested smoothly inside the tailored trouser hip shell
  const leg = cut(
    thigh,
    m.dark,
    [
      [-0.801, 0.058, 0.066, 0.002, s * 0.01],
      [-0.765, 0.061, 0.067, -0.001, s * 0.01],
      [-0.63, 0.063, 0.073, -0.01, s * 0.01],
      [-0.503, 0.07, 0.08, -0.009, s * 0.01],
      [-0.422, 0.065, 0.074, 0.01, s * 0.012],
      [-0.38, 0.07, 0.079, 0.011, s * 0.013],
      [-0.213, 0.078, 0.087, 0.005, s * 0.008],
      [-0.078, 0.083, 0.096, 0, s * 0.002],
      [0.012, 0.07, 0.084, 0, -s * 0.004],
    ],
    hd,
  );
  bends.set(leg, { joint: knee, low: 0.405, high: 0.53 });
  cut(foot, m.sole, [[-0.079, 0.056, 0.123, 0.047], [-0.061, 0.06, 0.125, 0.047]], hd);
  cut(
    foot,
    m.leather,
    [
      [-0.062, 0.058, 0.124, 0.048],
      [-0.039, 0.06, 0.123, 0.048],
      [-0.026, 0.057, 0.118, 0.044],
      [-0.014, 0.052, 0.076, 0.008],
      [0.019, 0.049, 0.059, -0.006],
    ],
    hd,
  );
}

function attachPagliettaBoater(head: T.Bone, m: Cloth, hd: boolean, detail: boolean): void {
  const hat = group(head, 'PagliettaHat', [0, 0.028, 0]);
  const sides = hd ? 24 : 12;
  const ring = Array.from({ length: sides }, (_, i): [number, number] => [
    Math.sin((i * 2 * Math.PI) / sides),
    Math.cos((i * 2 * Math.PI) / sides),
  ]);
  const straw = new T.MeshStandardMaterial({ name: 'Straw boater', color: '#dfc182', roughness: 0.88, metalness: 0 });
  cut(hat, straw, [[0.148, 0.2, 0.19], [0.157, 0.206, 0.196], [0.165, 0.198, 0.188]], hd, ring);
  cut(hat, straw, [[0.158, 0.142, 0.138], [0.228, 0.138, 0.134], [0.236, 0.128, 0.124]], hd, ring);
  cut(hat, m.accent, [[0.165, 0.147, 0.143], [0.196, 0.147, 0.143]], hd, ring);
  if (detail) {
    // Continuous crimson rear knot + ribbon bridges over brim top + around edge + draped close to hair!
    block(hat, m.accent, [0, 0.178, -0.144], [0.052, 0.032, 0.022]);
    for (const s of [-1, 1]) {
      // Top-of-brim bridge from rear knot to outer brim edge
      block(hat, m.accent, [s * 0.016, 0.168, -0.17], [0.022, 0.01, 0.062]);
      // Edge wrap curving cleanly over rear brim rim
      block(hat, m.accent, [s * 0.018, 0.156, -0.198], [0.022, 0.024, 0.014]);
      // Softly draped streamer hugging inward close to hair/nape (zero air gap!)
      const tail = block(hat, m.accent, [s * 0.024, 0.095, -0.166], [0.022, 0.125, 0.01]);
      tail.rotation.z = s * 0.12;
      tail.rotation.x = -0.34;
    }
  }
  mergeStaticParts(hat, { tone: 0.12, seed: 606, namePrefix: 'PagliettaHat' });
}

const COMPLEXION_MAP: Readonly<Record<string, string>> = {
  fair: 'peach',
  olive: 'olive',
  tan: 'sienna',
  brown: 'ebony',
};

export function buildVenetianGondolier(root: T.Group, p: Finish, detail: boolean, raw?: ModelParamValues): void {
  const meta = veniceLagoonMeta.find(item => item.id === 'venetian-gondolier');
  const params = resolveModelParams(meta?.params, raw);
  const hd = p.hd;
  const style = String(params.hair ?? 'short');
  const rowsPerBand = String(params.stripeStyle ?? 'classic') === 'broad' ? 2 : 1;
  const skinKey = COMPLEXION_MAP[String(params.complexion ?? 'olive')] ?? 'olive';
  const m = castMaterials(p, skinKey, style, 'leisure');
  const stripeMat = new T.MeshStandardMaterial({
    name: 'Striped maglia',
    color: '#ffffff',
    roughness: 0.86,
    metalness: 0,
    vertexColors: true,
  });

  const frame = new T.Group();
  const hips = bone(frame, 'Hips', [0, 0.925, 0]);
  const spine = bone(hips, 'Spine', [0, 0.14, 0]);
  const chest = bone(spine, 'Chest', [0, 0.266, 0]);
  const neck = bone(chest, 'Neck', [0, 0.122, 0]);
  const head = bone(neck, 'Head', [0, 0.078, 0.003]);
  const bends: Bends = new Map();

  cut(neck, m.skin, [[-0.027, 0.053, 0.047], [0.028, 0.055, 0.055], [0.089, 0.058, 0.056]], hd);
  addGondolierTorso(hips, spine, chest, m, stripeMat, rowsPerBand, hd, detail, bends);
  dressHead(head, m, 'leisure', style, hd);
  for (const s of [-1, 1]) {
    addGondolierArm(chest, m, stripeMat, rowsPerBand, s, hd, bends);
    addGondolierLeg(hips, m, s, hd, bends);
  }

  frame.traverse(part => {
    if (!(part instanceof T.Mesh)) return;
    const geo = part.geometry as T.BufferGeometry;
    if (!geo.hasAttribute('color')) {
      const count = geo.getAttribute('position').count;
      geo.setAttribute('color', new T.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
    }
  });

  bindCharacterParts(root, frame, hips, bends);
  const badge = group(chest, 'OarBadge', [0.088, 0.032, 0.128]);
  block(badge, m.gold, [0, 0, 0], [0.032, 0.028, 0.011]);
  if (detail) {
    const oarA = block(badge, m.primary, [0, 0, 0.006], [0.034, 0.005, 0.004]);
    oarA.rotation.z = 0.55;
    const oarB = block(badge, m.primary, [0, 0, 0.006], [0.034, 0.005, 0.004]);
    oarB.rotation.z = -0.55;
  }
  mergeStaticParts(badge, { tone: 0.08, seed: 616, namePrefix: 'OarBadge' });
  attachPagliettaBoater(head, m, hd, detail);
  addCharacterMotions(root);
}
