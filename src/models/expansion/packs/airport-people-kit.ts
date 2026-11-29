import * as T from 'three';
import { addPauldrons } from '../../collections/characters-a';
import { box, group, ring, shell, strut, tube, type Finish, type Point } from '../../parts';
import {
  HPI, addBrimmedHat, addCollarRing, addGlasses,
  addHandHandle, addHipBag, addRivets, addStraps, charAsset, cone, det, hose, lathe, rig,
  sphere, startCharacter, torus, type CharacterJoints,
} from './characters-civilian-kit';

export {
  HPI, addBrimmedHat, addCollarRing, addGlasses,
  addHandHandle, addHipBag, addPauldrons, addRivets, addStraps, box, charAsset, cone, det,
  group, hose, lathe, rig, ring, shell, sphere, startCharacter, strut, torus, tube,
  type CharacterJoints,
};

/** Tailored coat/uniform torso shell with front clearance over base-suit clips and contrast lapels. */
export function addCoatTorso(j: CharacterJoints, p: Finish, detail: boolean, opts: {
  coatMat?: T.Material;
  trimMat?: T.Material;
  lapelMat?: T.Material;
  skirtH?: number;
  lapels?: boolean;
  buttons?: boolean;
  tie?: boolean;
} = {}) {
  const cm = opts.coatMat ?? p.primary;
  const tm = opts.trimMat ?? p.accent;
  const lm = opts.lapelMat ?? tm;
  shell(j.chest, [0, 0, 0.024], [0.688, 0.405, 0.492], cm, 0.44);
  if (opts.skirtH && opts.skirtH > 0) {
    shell(j.hips, [0, -opts.skirtH * 0.3, 0.012], [0.615, opts.skirtH, 0.425], cm, 0.38);
    shell(j.hips, [0, 0.075, 0.016], [0.625, 0.085, 0.435], tm, 0.36);
  }
  if (opts.lapels) {
    for (const s of [-1, 1]) {
      const lap = box(j.chest, [s * 0.135, 0.062, 0.268], [0.1, 0.175, 0.024], lm);
      lap.rotation.z = -s * 0.22;
    }
  }
  if (opts.tie) {
    box(j.chest, [0, 0.015, 0.272], [0.052, 0.24, 0.02], tm);
    sphere(j.chest, [0, 0.148, 0.276], [0.042, 0.036, 0.024], tm, p);
  }
  if (opts.buttons && detail) {
    const rows = opts.lapels ? [-0.095, -0.015] : [-0.095, -0.015, 0.065];
    for (const s of [-1, 1]) {
      for (const y of rows) {
        tube(j.chest, [s * 0.085, y, 0.272], 0.016, 0.016, 0.018, tm, 10).rotation.x = HPI;
      }
    }
  }
}

/** Custodial/service bib apron covering chest straps cleanly with chest pocket & ID badge detail. */
export function addBibApron(j: CharacterJoints, p: Finish, detail: boolean, apronMat: T.Material, pocketMat: T.Material) {
  shell(j.chest, [0, -0.008, 0.264], [0.5, 0.36, 0.048], apronMat, 0.32);
  shell(j.chest, [0, -0.04, 0.292], [0.22, 0.125, 0.02], pocketMat, 0.26);
  box(j.chest, [0.13, 0.095, 0.292], [0.105, 0.048, 0.016], p.stencil);
  shell(j.hips, [0, -0.1, 0.208], [0.49, 0.42, 0.044], apronMat, 0.3);
  shell(j.hips, [0, 0.072, 0.012], [0.595, 0.125, 0.425], pocketMat, 0.36);
  shell(j.hips, [0, -0.12, 0.238], [0.28, 0.14, 0.026], pocketMat, 0.28);
  for (const s of [-1, 1]) {
    hose(j.chest, [[s * 0.165, 0.145, 0.262], [s * 0.17, 0.215, 0.04], [s * 0.145, 0.08, -0.22]], 0.018, pocketMat, p);
  }
  if (detail) {
    box(j.chest, [0.13, 0.095, 0.302], [0.076, 0.016, 0.01], p.primary);
    for (const x of [-0.08, 0, 0.08]) box(j.hips, [x, -0.07, 0.258], [0.024, 0.08, 0.016], p.alloy);
  }
}

/** Forearm wrist cuffs with radial clearance over base-suit forearm shell and wrist pad. */
export function addCuffs(j: CharacterJoints, _p: Finish, mat: T.Material, trim?: T.Material) {
  for (const fore of [j.leftForeArm, j.rightForeArm]) {
    tube(fore, [0, -0.228, 0.002], 0.128, 0.13, 0.082, mat, 14);
    if (trim) tube(fore, [0, -0.266, 0.002], 0.134, 0.134, 0.024, trim, 14);
  }
}

export interface LegJoints {
  leftUpLeg: T.Bone;
  rightUpLeg: T.Bone;
  leftLeg: T.Bone;
  rightLeg: T.Bone;
}

export function getLegJoints(root: T.Group): LegJoints {
  const skin = root.getObjectByName('Suit');
  if (!(skin instanceof T.SkinnedMesh)) throw new Error('Missing Suit skinned mesh');
  const bone = (name: string): T.Bone => {
    const found = skin.skeleton.bones.find(b => b.name === name);
    if (!found) throw new Error('Missing skeleton bone ' + name);
    return found;
  };
  return {
    leftUpLeg: bone('LeftUpLeg'),
    rightUpLeg: bone('RightUpLeg'),
    leftLeg: bone('LeftLeg'),
    rightLeg: bone('RightLeg'),
  };
}

/** Add a peaked officer cap, baseball cap, visor cap, or tweed flat cap cleanly on j.head. */
export function addPeakedCap(head: T.Bone, name: string, p: Finish, detail: boolean, opts: {
  style: 'service' | 'baseball' | 'flat' | 'pillbox';
  capMat: T.Material;
  bandMat: T.Material;
  visorMat?: T.Material;
  tiltZ?: number;
}) {
  const capY = opts.style === 'pillbox' ? 0.205 : 0.242;
  const cap = group(head, name, [0, capY, 0]);
  if (opts.tiltZ) cap.rotation.z = opts.tiltZ;
  const vm = opts.visorMat ?? p.dark;
  if (opts.style === 'service') {
    tube(cap, [0, 0.055, 0], 0.258, 0.238, 0.11, opts.capMat, 16);
    sphere(cap, [0, 0.125, -0.01], [0.305, 0.08, 0.305], opts.capMat, p);
    tube(cap, [0, 0.022, 0], 0.25, 0.25, 0.036, opts.bandMat, 16);
    shell(cap, [0, -0.008, 0.215], [0.34, 0.026, 0.2], vm, 0.55);
    if (detail) {
      box(cap, [0, 0.078, 0.26], [0.095, 0.068, 0.024], opts.bandMat);
      for (const s of [-1, 1]) sphere(cap, [s * 0.248, 0.024, 0.04], [0.018, 0.018, 0.018], opts.bandMat, p);
    }
  } else if (opts.style === 'baseball') {
    sphere(cap, [0, 0.028, 0], [0.262, 0.165, 0.266], opts.capMat, p);
    shell(cap, [0, -0.012, 0.22], [0.31, 0.026, 0.2], vm, 0.52);
    tube(cap, [0, 0.008, 0], 0.275, 0.275, 0.036, opts.bandMat, 16);
    if (detail) {
      sphere(cap, [0, 0.195, 0], [0.026, 0.018, 0.026], opts.bandMat, p);
      box(cap, [0, 0.068, 0.264], [0.088, 0.05, 0.02], opts.bandMat);
    }
  } else if (opts.style === 'flat') {
    const crown = sphere(cap, [0, 0.052, 0.028], [0.275, 0.105, 0.31], opts.capMat, p);
    crown.rotation.x = 0.08;
    tube(cap, [0, 0.004, 0], 0.258, 0.258, 0.036, opts.bandMat, 16);
    shell(cap, [0, -0.016, 0.22], [0.28, 0.024, 0.14], vm, 0.52);
    if (detail) sphere(cap, [0, 0.156, 0.01], [0.024, 0.016, 0.024], opts.bandMat, p);
  } else {
    tube(cap, [0, 0.062, -0.008], 0.196, 0.204, 0.118, opts.capMat, 16);
    sphere(cap, [0, 0.12, -0.008], [0.194, 0.028, 0.194], opts.capMat, p);
    tube(cap, [0, 0.016, -0.008], 0.21, 0.21, 0.038, opts.bandMat, 16);
    if (detail) {
      box(cap, [0, 0.072, 0.186], [0.104, 0.032, 0.02], p.stencil);
      sphere(cap, [0, 0.072, 0.196], [0.02, 0.02, 0.014], opts.bandMat, p);
    }
  }
  return cap;
}

/** Add a cuffed knit beanie or pom ski toque seated cleanly on j.head. */
export function addKnitBeanie(head: T.Bone, name: string, p: Finish, detail: boolean, opts: {
  domeMat: T.Material;
  cuffMat: T.Material;
  pom?: boolean;
}) {
  const hat = group(head, name, [0, 0.22, -0.01]);
  sphere(hat, [0, 0.06, -0.015], [0.266, 0.205, 0.274], opts.domeMat, p);
  torus(hat, [0, -0.015, 0], 0.254, 0.044, opts.cuffMat, p).rotation.x = HPI;
  if (opts.pom) {
    sphere(hat, [0, 0.28, -0.02], [0.072, 0.072, 0.072], opts.domeMat, p);
    if (detail) {
      for (const a of [0, 1.57, 3.14, 4.71]) {
        sphere(hat, [Math.cos(a) * 0.04, 0.285, -0.02 + Math.sin(a) * 0.04], [0.034, 0.034, 0.034], opts.cuffMat, p);
      }
    }
  } else if (detail) {
    box(hat, [0, -0.015, 0.288], [0.068, 0.042, 0.02], p.stencil);
  }
  return hat;
}

/** Add dual-ear aviation ear-defenders or headphones with optional swiveling mic boom. */
export function addHeadset(head: T.Bone, name: string, p: Finish, detail: boolean, opts: {
  cupMat: T.Material;
  padMat?: T.Material;
  bandMat?: T.Material;
  bandR?: number;
  bandY?: number;
  singleEar?: boolean;
  withBoom?: boolean;
  boomGroupName?: string;
}) {
  const hs = group(head, name, [0, opts.bandY ?? 0.09, -0.01]);
  const pm = opts.padMat ?? p.dark;
  const bm = opts.bandMat ?? p.dark;
  const r = opts.bandR ?? 0.282;
  torus(hs, [0, 0.04, 0], r, 0.022, bm, p, Math.PI);
  if (detail) torus(hs, [0, 0.04, 0], r + 0.008, 0.028, opts.cupMat, p, 0.9).rotation.z = 1.12;
  const sides = opts.singleEar ? [1] : [-1, 1];
  for (const s of sides) {
    tube(hs, [s * (r - 0.002), -0.02, 0], 0.078, 0.078, 0.046, pm, 14).rotation.z = HPI;
    tube(hs, [s * (r + 0.026), -0.02, 0], 0.066, 0.056, 0.038, opts.cupMat, 14).rotation.z = HPI;
    if (detail) {
      sphere(hs, [s * (r + 0.046), -0.02, 0], [0.016, 0.034, 0.034], p.alloy, p);
    }
  }
  if (opts.singleEar) {
    shell(hs, [-(r - 0.01), -0.01, 0], [0.032, 0.095, 0.072], pm, 0.4);
  }
  if (opts.withBoom) {
    const boomParent = opts.boomGroupName ? group(hs, opts.boomGroupName, [r, -0.03, 0.02]) : hs;
    const ox = opts.boomGroupName ? 0 : r;
    const oy = opts.boomGroupName ? 0 : -0.03;
    const oz = opts.boomGroupName ? 0 : 0.02;
    hose(boomParent, [
      [ox, oy, oz],
      [ox + 0.015, oy - 0.035, oz + 0.16],
      [ox - 0.145, oy - 0.045, oz + 0.27],
    ], 0.011, p.edge, p);
    sphere(boomParent, [ox - 0.155, oy - 0.045, oz + 0.278], [0.026, 0.02, 0.02], p.tire, p);
  }
  return hs;
}

/** Add a sleek wraparound pair of sunglasses on j.head. */
export function addSunglasses(head: T.Bone, p: Finish, y = 0.118, z = 0.268, frameMat: T.Material = p.dark) {
  box(head, [0, y + 0.026, z + 0.008], [0.29, 0.02, 0.022], frameMat);
  for (const s of [-1, 1]) {
    shell(head, [s * 0.088, y, z + 0.004], [0.125, 0.084, 0.028], frameMat, 0.45);
    shell(head, [s * 0.088, y, z + 0.018], [0.105, 0.064, 0.016], p.optic, 0.48);
    strut(head, [s * 0.148, y + 0.012, z + 0.004], [s * 0.246, y + 0.01, 0.05], 0.011, frameMat, 10);
  }
}

/** Add a hi-vis safety vest with reflective bands cleanly offset from Suit chest & hips. */
export function addHiVisVest(j: CharacterJoints, p: Finish, detail: boolean, opts: {
  vestMat?: T.Material;
  stripeMat?: T.Material;
  zipMat?: T.Material;
} = {}) {
  const vm = opts.vestMat ?? p.accent;
  const sm = opts.stripeMat ?? p.stencil;
  const zm = opts.zipMat ?? p.dark;
  shell(j.chest, [0, 0, 0.016], [0.68, 0.4, 0.46], vm, 0.44);
  shell(j.chest, [0, -0.09, 0.016], [0.702, 0.052, 0.482], sm, 0.44);
  shell(j.chest, [0, 0.05, 0.016], [0.702, 0.048, 0.482], sm, 0.44);
  for (const s of [-1, 1]) {
    box(j.chest, [s * 0.155, 0.04, 0.256], [0.054, 0.34, 0.02], sm);
    box(j.chest, [s * 0.155, 0.04, -0.228], [0.054, 0.34, 0.02], sm);
  }
  box(j.chest, [0, 0, 0.258], [0.036, 0.38, 0.022], zm);
  shell(j.hips, [0, 0.068, 0.014], [0.61, 0.13, 0.43], vm, 0.36);
  shell(j.hips, [0, 0.03, 0.014], [0.632, 0.042, 0.452], sm, 0.36);
  if (detail) {
    shell(j.chest, [0.16, -0.03, 0.268], [0.105, 0.105, 0.028], zm, 0.28);
    box(j.chest, [-0.16, 0.09, 0.268], [0.088, 0.065, 0.02], p.stencil);
  }
}

/** Add a tactical utility / duty belt around j.hips with buckle and side pouches. */
export function addDutyBelt(hips: T.Bone, p: Finish, detail: boolean, opts: {
  beltMat?: T.Material;
  buckleMat?: T.Material;
  pouches?: boolean;
} = {}) {
  const bm = opts.beltMat ?? p.dark;
  const km = opts.buckleMat ?? p.alloy;
  shell(hips, [0, 0.074, 0.012], [0.635, 0.115, 0.455], bm, 0.36);
  box(hips, [0, 0.074, 0.25], [0.105, 0.088, 0.028], km);
  if (opts.pouches !== false) {
    for (const s of [-1, 1]) {
      shell(hips, [s * 0.32, 0.04, 0.08], [0.085, 0.13, 0.11], bm, 0.32);
      if (detail) box(hips, [s * 0.368, 0.06, 0.08], [0.016, 0.035, 0.044], km);
    }
  }
  if (detail) {
    shell(hips, [0, 0.05, -0.24], [0.18, 0.11, 0.065], bm, 0.3);
  }
}

/** Add a lower tunic/jacket hem skirt on j.hips without adding a second waist belt. */
export function addTunicSkirt(hips: T.Bone, skirtH: number, mat: T.Material, trimMat?: T.Material) {
  shell(hips, [0, -skirtH * 0.3, 0.01], [0.6, skirtH, 0.415], mat, 0.38);
  if (trimMat) {
    shell(hips, [0, -skirtH * 0.78, 0.012], [0.624, 0.042, 0.44], trimMat, 0.38);
  }
}

/** Add shoulder epaulettes with crisp rank stripes cleanly on both upper arms. */
export function addShoulderEpaulets(j: CharacterJoints, p: Finish, detail: boolean, padMat: T.Material, stripeMat: T.Material) {
  for (const [arm, s] of [[j.leftArm, 1], [j.rightArm, -1]] as const) {
    shell(arm, [s * 0.018, 0.092, 0], [0.21, 0.04, 0.145], padMat, 0.4);
    if (detail) {
      for (const x of [0.03, 0.075]) {
        box(arm, [s * x, 0.116, 0], [0.022, 0.014, 0.125], stripeMat);
      }
      sphere(arm, [-s * 0.06, 0.116, 0], [0.016, 0.012, 0.016], stripeMat, p);
    }
  }
}

/** Add a lanyard cord and ID badge cleanly proud of chest garment. */
export function addLanyardBadge(chest: T.Bone, name: string, p: Finish, detail: boolean, opts: {
  cordMat?: T.Material;
  cardMat?: T.Material;
  stripeMat?: T.Material;
} = {}) {
  const lan = group(chest, name, [0, 0, 0]);
  const cm = opts.cordMat ?? p.accent;
  const km = opts.cardMat ?? p.stencil;
  const sm = opts.stripeMat ?? p.accent;
  hose(lan, [[-0.13, 0.195, 0.08], [-0.085, 0.16, 0.278], [0, -0.005, 0.292]], 0.012, cm, p);
  hose(lan, [[0.13, 0.195, 0.08], [0.085, 0.16, 0.278], [0, -0.005, 0.292]], 0.012, cm, p);
  box(lan, [0, -0.01, 0.294], [0.032, 0.032, 0.018], p.alloy);
  box(lan, [0, -0.088, 0.294], [0.112, 0.132, 0.018], km);
  box(lan, [0, -0.04, 0.306], [0.098, 0.026, 0.01], sm);
  if (detail) {
    box(lan, [-0.025, -0.096, 0.306], [0.04, 0.048, 0.01], p.dark);
    box(lan, [0.025, -0.094, 0.306], [0.036, 0.014, 0.01], p.primary);
    box(lan, [0.025, -0.116, 0.306], [0.036, 0.014, 0.01], p.primary);
  }
  return lan;
}

/** Add a cozy draped neck scarf around the collar and chest front. */
export function addNeckScarf(chest: T.Bone, p: Finish, detail: boolean, scarfMat: T.Material, trimMat: T.Material) {
  const wrap = torus(chest, [0, 0.192, 0.012], 0.205, 0.054, scarfMat, p);
  wrap.rotation.x = HPI;
  shell(chest, [-0.075, 0.03, 0.285], [0.105, 0.26, 0.036], scarfMat, 0.35);
  if (detail) {
    box(chest, [-0.075, -0.08, 0.305], [0.102, 0.024, 0.014], trimMat);
    box(chest, [-0.075, -0.04, 0.305], [0.102, 0.018, 0.014], trimMat);
  }
}

/** Add a plush U-shaped ergonomic travel neck pillow cleanly seated around j.chest collar. */
export function addNeckPillow(chest: T.Bone, name: string, p: Finish, detail: boolean, pillowMat: T.Material, claspMat: T.Material) {
  const pillow = group(chest, name, [0, 0.202, -0.008]);
  const arc = torus(pillow, [0, 0, 0], 0.215, 0.068, pillowMat, p, Math.PI * 1.48);
  arc.rotation.set(HPI, 0, Math.PI * 0.76);
  for (const s of [-1, 1]) {
    sphere(pillow, [s * 0.148, 0, 0.16], [0.068, 0.068, 0.068], pillowMat, p);
  }
  if (detail) {
    box(pillow, [0, 0, 0.195], [0.16, 0.026, 0.024], claspMat);
    sphere(pillow, [0, 0, 0.21], [0.022, 0.022, 0.016], p.alloy, p);
  }
  return pillow;
}

/** Add a structured travel daypack cleanly mounted on j.chest back with shoulder straps. */
export function addBackDaypack(chest: T.Bone, name: string, p: Finish, detail: boolean, opts: {
  bodyMat: T.Material;
  trimMat: T.Material;
  strapMat?: T.Material;
  withBedroll?: boolean;
}) {
  const pack = group(chest, name, [0, 0.01, -0.435]);
  shell(pack, [0, -0.01, -0.04], [0.44, 0.52, 0.23], opts.bodyMat, 0.42);
  shell(pack, [0, -0.09, -0.155], [0.34, 0.24, 0.08], opts.trimMat, 0.36);
  shell(pack, [0, 0.23, -0.04], [0.42, 0.095, 0.24], opts.trimMat, 0.4);
  if (opts.withBedroll) {
    tube(pack, [0, 0.325, -0.04], 0.072, 0.072, 0.48, opts.trimMat, 14).rotation.z = HPI;
    if (detail) {
      for (const x of [-0.15, 0.15]) tube(pack, [x, 0.325, -0.04], 0.078, 0.078, 0.028, p.dark, 12).rotation.z = HPI;
    }
  }
  if (detail) {
    for (const s of [-1, 1]) {
      box(pack, [s * 0.12, 0.12, -0.162], [0.032, 0.14, 0.022], p.dark);
      box(pack, [s * 0.12, 0.05, -0.172], [0.04, 0.036, 0.02], p.alloy);
    }
    tube(pack, [0.245, -0.1, -0.04], 0.048, 0.048, 0.19, p.alloy, 12);
  }
  addStraps(pack, p, 0.168, 0.185, opts.strapMat ?? p.dark);
  return pack;
}

/** Add heavy protective work gloves wrapping both hands cleanly. */
export function addWorkGloves(j: CharacterJoints, p: Finish, gloveMat: T.Material, cuffMat: T.Material) {
  for (const [hand, fore] of [[j.leftHand, j.leftForeArm], [j.rightHand, j.rightForeArm]] as const) {
    shell(hand, [0, -0.045, 0], [0.192, 0.165, 0.208], gloveMat, 0.52);
    tube(fore, [0, -0.235, 0.012], 0.118, 0.122, 0.075, cuffMat, 12);
  }
}

/** Add molded protective knee pads mounted directly onto LeftLeg and RightLeg bones. */
export function addKneePads(root: T.Group, p: Finish, detail: boolean, padMat: T.Material, trimMat: T.Material) {
  const legs = getLegJoints(root);
  for (const shin of [legs.leftLeg, legs.rightLeg]) {
    shell(shin, [0, 0.0, 0.156], [0.225, 0.175, 0.068], padMat, 0.48);
    for (const y of [-0.042, 0.042]) {
      tube(shin, [0, y, 0.048], 0.118, 0.118, 0.024, p.dark, 14);
    }
    if (detail) {
      shell(shin, [0, 0.0, 0.188], [0.135, 0.095, 0.024], trimMat, 0.45);
    }
  }
}

/** Add a crisp lapel emblem (wings, shield, medical cross, or nametag) proud of the chest coat. */
export function addLapelBadge(
  chest: T.Bone, at: Point, p: Finish, detail: boolean,
  style: 'wings' | 'shield' | 'cross' | 'nametag',
  badgeMat: T.Material,
) {
  const [x, y, z] = at;
  if (style === 'wings') {
    box(chest, [x, y, z], [0.11, 0.028, 0.018], badgeMat);
    sphere(chest, [x, y, z + 0.008], [0.024, 0.024, 0.016], p.stencil, p);
    if (detail) box(chest, [x, y - 0.014, z + 0.004], [0.082, 0.012, 0.012], badgeMat);
  } else if (style === 'shield') {
    shell(chest, [x, y, z], [0.076, 0.092, 0.022], badgeMat, 0.42);
    if (detail) sphere(chest, [x, y + 0.006, z + 0.012], [0.022, 0.026, 0.012], p.stencil, p);
  } else if (style === 'cross') {
    box(chest, [x, y, z], [0.095, 0.095, 0.018], p.stencil);
    box(chest, [x, y, z + 0.012], [0.068, 0.022, 0.012], badgeMat);
    box(chest, [x, y, z + 0.012], [0.022, 0.068, 0.012], badgeMat);
  } else {
    box(chest, [x, y, z], [0.105, 0.044, 0.018], badgeMat);
    if (detail) box(chest, [x, y, z + 0.01], [0.078, 0.016, 0.01], p.dark);
  }
}

/** Add a compact handheld clipboard / tablet gripped cleanly on a hand bone. */
export function addHandTablet(hand: T.Bone, name: string, p: Finish, detail: boolean, bodyMat: T.Material, trimMat: T.Material) {
  const tab = group(hand, name, [0, -0.065, 0.075]);
  tab.rotation.x = 0.2;
  box(tab, [0, -0.055, 0.045], [0.032, 0.22, 0.17], bodyMat);
  box(tab, [0.018, -0.055, 0.045], [0.012, 0.175, 0.138], p.stencil);
  if (detail) {
    box(tab, [0.022, 0.035, 0.045], [0.014, 0.026, 0.076], trimMat);
  }
  return tab;
}
