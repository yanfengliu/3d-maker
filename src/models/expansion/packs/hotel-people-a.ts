import type * as T from 'three';
import { matteMaterial } from '../../kit-materials';
import type { Finish } from '../../parts';
import {
  HPI, addBibApron, addCoatTorso, addCollarRing, addCuffs, addDutyBelt, addHeadset,
  addLapelBadge, addPeakedCap, addShoulderEpaulets, addTunicSkirt, box, cone, getLegJoints,
  group, hose, lathe, ring, shell, sphere, startCharacter, strut, torus, tube,
  type CharacterJoints,
} from './airport-people-kit';

/** Crisp white cotton gloves seated over both hands without adding competing forearm cuff tubes. */
function addWhiteGloves(j: CharacterJoints, p: Finish, detail: boolean) {
  for (const [hand, s] of [[j.leftHand, 1], [j.rightHand, -1]] as const) {
    shell(hand, [0, -0.045, 0], [0.192, 0.165, 0.208], p.stencil, 0.52);
    if (detail) {
      box(hand, [-s * 0.072, -0.042, 0.066], [0.052, 0.088, 0.068], p.stencil);
    }
  }
}

/** Crisp bow tie seated proudly in front of coat torso collar. */
function addBowTie(chest: T.Bone, p: Finish, mat: T.Material) {
  for (const s of [-1, 1]) {
    cone(chest, [s * 0.046, 0.145, 0.286], 0.034, 0.064, mat, p, 10).rotation.z = s * HPI;
  }
  sphere(chest, [0, 0.145, 0.278], [0.024, 0.024, 0.02], mat, p);
}

/** HP-01 Hero #5: Bellhop & Porter Attendant matching turnaround reference. */
export function buildHotelBellhopPorter(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  const leatherMat = matteMaterial('#6d4329', 0.85);
  // Detachable tilted burgundy-and-gold pillbox cap with symmetric upright-framed brass chinstrap
  const cap = addPeakedCap(j.head, 'BellhopCap', p, detail, {
    style: 'pillbox', capMat: p.primary, bandMat: p.accent, tiltZ: -0.04,
  });
  const strapFrame = group(cap, '', [0, 0, 0]);
  strapFrame.rotation.z = 0.04;
  hose(strapFrame, [
    [-0.209, 0.024, 0.06], [-0.226, -0.042, 0.112], [-0.238, -0.145, 0.138],
    [-0.204, -0.245, 0.186], [-0.115, -0.282, 0.242], [0, -0.288, 0.256],
    [0.115, -0.282, 0.242], [0.204, -0.245, 0.186], [0.238, -0.145, 0.138],
    [0.226, -0.042, 0.112], [0.210, 0.008, 0.06],
  ], 0.011, p.accent, p);
  if (detail) {
    sphere(strapFrame, [-0.209, 0.024, 0.06], [0.018, 0.018, 0.018], p.accent, p);
    sphere(strapFrame, [0.210, 0.008, 0.06], [0.018, 0.018, 0.018], p.accent, p);
  }
  // Double-breasted burgundy tunic (cleanly encloses base chest harness & shoulder hardware) + stand collar
  shell(j.chest, [0, 0.010, 0.048], [0.714, 0.428, 0.514], p.primary, 0.44);
  addCollarRing(j.chest, p.dark, 0.212, 0.024, 0.180);
  addCollarRing(j.chest, p.accent, 0.206, 0.054, 0.204);
  // Tailored burgundy upper-arm sleeves cleanly sheathing base yellow shoulder blocks + gold epaulettes on top
  for (const [arm, s] of [[j.leftArm, 1], [j.rightArm, -1]] as const) {
    shell(arm, [0, -0.03, 0], [0.270, 0.224, 0.290], p.primary, 0.62);
    shell(arm, [s * 0.026, 0.100, 0], [0.194, 0.042, 0.146], p.primary, 0.4);
    if (detail) {
      for (const x of [0.038, 0.082]) box(arm, [s * x, 0.124, 0], [0.022, 0.014, 0.126], p.accent);
      sphere(arm, [-s * 0.036, 0.124, 0], [0.016, 0.012, 0.016], p.accent, p);
    }
  }
  // Double-breasted brass piping placket and dual 4-button rows
  strut(j.chest, [-0.092, 0.148, 0.308], [0.088, 0.180, 0.308], 0.011, p.accent, 8);
  box(j.chest, [-0.092, 0.012, 0.306], [0.016, 0.272, 0.014], p.accent);
  for (const s of [-1, 1]) {
    for (const y of [-0.095, 0.065]) {
      tube(j.chest, [s * 0.088, y, 0.306], 0.017, 0.017, 0.018, p.accent, 10).rotation.x = HPI;
    }
    if (detail) {
      for (const y of [-0.015, 0.135]) {
        tube(j.chest, [s * 0.088, y, 0.306], 0.017, 0.017, 0.018, p.accent, 10).rotation.x = HPI;
      }
    }
  }
  // Tailored burgundy lower-forearm sleeves cleanly sheathing base wrist monitors + unbroken brass cuff bands + flush chevrons
  for (const [fore, s] of [[j.leftForeArm, 1], [j.rightForeArm, -1]] as const) {
    const sleeve = tube(fore, [0, -0.178, 0.022], 0.114, 0.116, 0.194, p.primary, 16);
    sleeve.scale.set(1, 1, 1.24);
    const lowerBraid = tube(fore, [0, -0.258, 0.022], 0.120, 0.120, 0.024, p.accent, 16);
    lowerBraid.scale.set(1, 1, 1.24);
    const upperBraid = tube(fore, [0, -0.214, 0.022], 0.119, 0.119, 0.020, p.accent, 16);
    upperBraid.scale.set(1, 1, 1.24);
    if (detail) {
      strut(fore, [s * 0.116, -0.204, -0.022], [s * 0.116, -0.168, 0.022], 0.01, p.accent, 8);
      strut(fore, [s * 0.116, -0.204, 0.066], [s * 0.116, -0.168, 0.022], 0.01, p.accent, 8);
      sphere(fore, [s * 0.116, -0.168, 0.022], [0.011, 0.011, 0.011], p.accent, p);
    }
  }
  addWhiteGloves(j, p, detail);
  // Dark charcoal tailored trousers from waist to ankle with aligned continuous outer seam gold stripes (world Z = +0.011)
  shell(j.hips, [0, -0.015, 0.011], [0.615, 0.3, 0.428], p.dark, 0.38);
  for (const s of [-1, 1]) {
    box(j.hips, [s * 0.312, -0.015, 0.011], [0.018, 0.25, 0.036], p.accent);
  }
  const legs = getLegJoints(root);
  for (const [upLeg, shin, s] of [
    [legs.leftUpLeg, legs.leftLeg, 1],
    [legs.rightUpLeg, legs.rightLeg, -1],
  ] as const) {
    shell(upLeg, [s * 0.014, -0.180, 0.011], [0.296, 0.365, 0.296], p.dark, 0.42);
    box(upLeg, [s * 0.166, -0.180, 0.011], [0.018, 0.355, 0.036], p.accent);
    shell(shin, [0, -0.165, 0], [0.232, 0.365, 0.244], p.dark, 0.48);
    box(shin, [s * 0.120, -0.165, 0], [0.018, 0.355, 0.036], p.accent);
  }
  // Rigged brass-and-leather LuggageTag held cleanly in j.leftHand
  const tag = group(j.leftHand, 'LuggageTag', [0.025, -0.115, 0.035]);
  torus(tag, [0, 0.01, 0], 0.036, 0.01, leatherMat, p);
  box(tag, [0, -0.035, 0], [0.034, 0.026, 0.022], p.accent);
  shell(tag, [0, -0.125, 0], [0.095, 0.145, 0.024], p.accent, 0.28);
  box(tag, [0, -0.128, 0], [0.068, 0.105, 0.032], p.stencil);
  if (detail) {
    ring(tag, [0, -0.068, 0], 0.016, 0.006, 0.028, leatherMat).rotation.x = HPI;
  }
}

/** HP-02: Front Desk Receptionist. */
export function buildFrontDeskReceptionist(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Tailored navy/slate blazer + dark lapels + ivory collar + cuffs + nametag
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, lapelMat: p.dark, lapels: true, buttons: true, skirtH: 0.36,
  });
  addCollarRing(j.chest, p.stencil, 0.195, 0.05);
  addLapelBadge(j.chest, [0.215, 0.085, 0.272], p, detail, 'nametag', p.accent);
  addCuffs(j, p, p.primary, p.stencil);
  // Crisp silk neck scarf knot & twin tails on j.chest
  torus(j.chest, [0, 0.188, 0.012], 0.195, 0.042, p.accent, p).rotation.x = HPI;
  sphere(j.chest, [0, 0.148, 0.276], [0.038, 0.034, 0.026], p.accent, p);
  const tailA = shell(j.chest, [0.028, 0.062, 0.278], [0.048, 0.155, 0.02], p.accent, 0.35);
  tailA.rotation.z = 0.22;
  const tailB = shell(j.chest, [-0.024, 0.052, 0.282], [0.044, 0.165, 0.018], p.stencil, 0.35);
  tailB.rotation.z = -0.18;
  // Single-ear reception headset with rigged swiveling DeskHeadset mic boom on j.head
  addHeadset(j.head, 'DeskHeadsetBand', p, detail, {
    cupMat: p.accent, padMat: p.dark, bandMat: p.edge, singleEar: true,
    withBoom: true, boomGroupName: 'DeskHeadset',
  });
  // Detachable hotel RoomKeyFolio held in right hand
  const folio = group(j.rightHand, 'RoomKeyFolio', [0, -0.065, 0.075]);
  folio.rotation.x = 0.22;
  shell(folio, [0, -0.055, 0.048], [0.038, 0.21, 0.165], p.primary, 0.24);
  box(folio, [-0.022, -0.055, 0.048], [0.01, 0.17, 0.13], p.stencil);
  box(folio, [0, 0.055, 0.065], [0.014, 0.075, 0.095], p.accent);
  if (detail) {
    box(folio, [0.022, -0.045, 0.048], [0.01, 0.052, 0.052], p.accent);
  }
}

/** HP-03: Chief Concierge. */
export function buildChiefConcierge(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Distinguished morning-coat tailcoat with dark silk lapels, tie, pocket square & split coat tails
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, lapelMat: p.dark, lapels: true, tie: true, buttons: true, skirtH: 0.34,
  });
  addCollarRing(j.chest, p.stencil, 0.195, 0.05);
  addCuffs(j, p, p.primary, p.accent);
  box(j.chest, [0.21, 0.025, 0.274], [0.062, 0.032, 0.014], p.stencil);
  // Split formal morning-coat rear tails on j.hips
  for (const s of [-1, 1]) {
    shell(j.hips, [s * 0.145, -0.24, -0.195], [0.24, 0.36, 0.048], p.primary, 0.32);
  }
  // Crossed gold keys lapel insignia on left chest lapel
  for (const s of [-1, 1]) {
    const shaft = box(j.chest, [0.205, 0.095, 0.278], [0.016, 0.095, 0.014], p.accent);
    shaft.rotation.z = s * 0.68;
    if (detail) {
      ring(j.chest, [0.205 + s * 0.028, 0.128, 0.28], 0.018, 0.006, 0.012, p.accent).rotation.x = HPI;
    }
  }
  // Waistcoat gold watch chain & rigged swaying PocketWatch fob on j.hips
  hose(j.hips, [[-0.08, 0.085, 0.235], [0.07, 0.055, 0.245], [0.21, 0.078, 0.23]], 0.011, p.accent, p);
  const watch = group(j.hips, 'PocketWatch', [0.215, 0.072, 0.23]);
  tube(watch, [0, -0.055, 0.01], 0.044, 0.044, 0.022, p.accent, 14).rotation.x = HPI;
  tube(watch, [0, -0.055, 0.022], 0.032, 0.032, 0.008, p.stencil, 12).rotation.x = HPI;
  if (detail) {
    ring(watch, [0, -0.006, 0.01], 0.015, 0.005, 0.012, p.accent);
  }
  // Detachable leather-bound ConciergeLedger held in right hand
  const ledger = group(j.rightHand, 'ConciergeLedger', [0, -0.065, 0.075]);
  ledger.rotation.x = 0.2;
  shell(ledger, [0, -0.06, 0.052], [0.052, 0.25, 0.2], p.dark, 0.22);
  box(ledger, [0, -0.06, 0.065], [0.036, 0.22, 0.185], p.stencil);
  box(ledger, [-0.028, -0.06, 0.052], [0.012, 0.24, 0.044], p.accent);
  if (detail) {
    box(ledger, [0, -0.195, 0.07], [0.014, 0.055, 0.022], p.accent);
  }
}

/** HP-04: Housekeeping Attendant. */
export function buildHousekeepingAttendant(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable pleated linen HairBand / service cap seated cleanly on j.head
  const band = group(j.head, 'HairBand', [0, 0.205, 0.01]);
  torus(band, [0, -0.02, 0], 0.246, 0.024, p.primary, p, Math.PI * 1.15).rotation.z = -0.22;
  shell(band, [0, 0.072, 0.04], [0.34, 0.088, 0.105], p.accent, 0.45);
  box(band, [0, 0.048, 0.095], [0.28, 0.024, 0.018], p.primary);
  if (detail) {
    for (const x of [-0.1, 0, 0.1]) {
      box(band, [x, 0.082, 0.095], [0.016, 0.056, 0.014], p.stencil);
    }
  }
  // Collared service tunic + bib apron + front pocket & ID badge + cuffs
  addCollarRing(j.chest, p.accent, 0.205, 0.056);
  addBibApron(j, p, detail, p.accent, p.primary);
  addCuffs(j, p, p.primary, p.accent);
  // Tucked rear utility cloth hip pouch clear of arms
  const pouch = group(j.hips, 'ClothPouch', [0.22, -0.1, -0.24]);
  pouch.rotation.y = 0.26;
  shell(pouch, [0, 0, 0], [0.18, 0.19, 0.105], p.primary, 0.32);
  shell(pouch, [0, 0.075, -0.018], [0.195, 0.068, 0.11], p.accent, 0.3);
  strut(pouch, [0, 0.08, 0.04], [0, 0.09, 0.1], 0.024, p.dark, 10);
  tube(pouch, [0, 0.125, -0.01], 0.042, 0.042, 0.12, p.stencil, 12).rotation.z = HPI;
  // Rigged housekeeping SprayBottle gripped in j.rightHand
  const spray = group(j.rightHand, 'SprayBottle', [0, -0.045, 0.055]);
  spray.rotation.x = 0.24;
  tube(spray, [0, -0.045, 0.045], 0.046, 0.056, 0.165, p.stencil, 14);
  tube(spray, [0, 0.052, 0.045], 0.024, 0.036, 0.05, p.primary, 12);
  box(spray, [0, 0.092, 0.068], [0.042, 0.04, 0.095], p.accent);
  box(spray, [0, 0.055, 0.092], [0.018, 0.05, 0.02], p.dark);
  if (detail) {
    tube(spray, [0, 0.092, 0.12], 0.013, 0.016, 0.026, p.dark, 10).rotation.x = HPI;
  }
}

/** HP-05: Grand Doorman Greeter. */
export function buildGrandDoormanGreeter(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable stately peaked service cap on j.head
  addPeakedCap(j.head, 'DoormanCap', p, detail, {
    style: 'service', capMat: p.primary, bandMat: p.accent, visorMat: p.dark,
  });
  // Long emerald double-breasted greatcoat + cape collar + duty belt + epaulettes + white gloves
  addCoatTorso(j, p, detail, { coatMat: p.primary, trimMat: p.accent, buttons: true });
  addTunicSkirt(j.hips, 0.46, p.primary, p.accent);
  addDutyBelt(j.hips, p, detail, { beltMat: p.dark, buckleMat: p.accent, pouches: false });
  addCollarRing(j.chest, p.accent, 0.21, 0.062, 0.194);
  // Sculpted shoulder cape collar clearing coat torso cleanly
  shell(j.chest, [0, 0.148, 0.024], [0.73, 0.105, 0.525], p.primary, 0.46);
  shell(j.chest, [0, 0.092, 0.024], [0.742, 0.022, 0.536], p.accent, 0.46);
  addShoulderEpaulets(j, p, detail, p.primary, p.accent);
  addCuffs(j, p, p.primary, p.accent);
  addWhiteGloves(j, p, detail);
  // Rigged furled grand hotel DoorUmbrella angled forward in j.rightHand (well above y=0)
  const umb = group(j.rightHand, 'DoorUmbrella', [-0.015, -0.045, 0.055]);
  umb.rotation.set(0.42, 0, -0.1);
  tube(umb, [0, -0.26, 0], 0.018, 0.018, 0.78, p.dark, 12);
  torus(umb, [0, 0.135, -0.036], 0.038, 0.015, p.accent, p, Math.PI).rotation.y = HPI;
  cone(umb, [0, -0.34, 0], 0.062, 0.56, p.primary, p, 14).rotation.x = Math.PI;
  tube(umb, [0, -0.28, 0], 0.052, 0.052, 0.028, p.accent, 14);
  if (detail) {
    tube(umb, [0, -0.665, 0], 0.012, 0.02, 0.075, p.accent, 10);
  }
}

/** HP-06: Valet Parking Attendant. */
export function buildValetParkingAttendant(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable flat valet cap on j.head
  addPeakedCap(j.head, 'ValetCap', p, detail, {
    style: 'flat', capMat: p.primary, bandMat: p.accent, visorMat: p.dark,
  });
  // Tailored burgundy waistcoat + dark lapels + crisp white shirt collar/cuffs + bow tie
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, lapelMat: p.dark, lapels: true, buttons: true, skirtH: 0.24,
  });
  addCollarRing(j.chest, p.stencil, 0.195, 0.05);
  addBowTie(j.chest, p, p.dark);
  addLapelBadge(j.chest, [0.215, 0.085, 0.272], p, detail, 'nametag', p.accent);
  addCuffs(j, p, p.stencil, p.primary);
  // Slim key-tag belt pouch on left hip
  const pouch = group(j.hips, 'KeyTagPouch', [0.32, 0.015, 0.06]);
  shell(pouch, [0, 0, 0], [0.075, 0.155, 0.13], p.dark, 0.3);
  box(pouch, [0.042, 0.02, 0], [0.016, 0.055, 0.085], p.accent);
  strut(pouch, [-0.03, 0.06, 0], [-0.09, 0.08, 0], 0.02, p.dark, 8);
  // Rigged CarKeyFob with key ring & numbered valet ticket tag in j.rightHand
  const fob = group(j.rightHand, 'CarKeyFob', [-0.015, -0.105, 0.04]);
  ring(fob, [0, 0.015, 0], 0.032, 0.008, 0.014, p.alloy);
  shell(fob, [-0.022, -0.068, 0.01], [0.054, 0.095, 0.028], p.dark, 0.32);
  box(fob, [0.028, -0.082, -0.008], [0.056, 0.098, 0.016], p.accent);
  if (detail) {
    box(fob, [-0.022, -0.055, 0.028], [0.026, 0.042, 0.008], p.alloy);
    box(fob, [0.028, -0.082, 0.004], [0.036, 0.058, 0.008], p.stencil);
  }
}

/** HP-07: Formal Dining Waiter. */
export function buildFormalDiningWaiter(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Crisp ivory tuxedo jacket + dark lapels + bow tie + cuffs + long waist bistro apron
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, lapelMat: p.accent, lapels: true, buttons: true,
  });
  addCollarRing(j.chest, p.stencil, 0.195, 0.05);
  addBowTie(j.chest, p, p.accent);
  addCuffs(j, p, p.primary, p.accent);
  // Long waist bistro apron on j.hips
  shell(j.hips, [0, 0.072, 0.012], [0.625, 0.11, 0.44], p.accent, 0.36);
  shell(j.hips, [0, -0.15, 0.215], [0.5, 0.44, 0.04], p.primary, 0.3);
  shell(j.hips, [0, -0.12, 0.242], [0.24, 0.12, 0.022], p.accent, 0.28);
  // Rigged folded WineTowel draped cleanly over j.leftForeArm
  const towel = group(j.leftForeArm, 'WineTowel', [0.005, -0.14, 0.025]);
  shell(towel, [0, 0.025, 0.098], [0.225, 0.115, 0.048], p.stencil, 0.34);
  shell(towel, [0, -0.082, 0.118], [0.195, 0.18, 0.032], p.stencil, 0.3);
  box(towel, [0, -0.135, 0.136], [0.185, 0.024, 0.01], p.accent);
  if (detail) {
    box(towel, [0, -0.095, 0.136], [0.185, 0.014, 0.01], p.accent);
  }
  // Detachable polished ServingTray with covered cloche dome balanced cleanly at j.rightHand
  const tray = group(j.rightHand, 'ServingTray', [-0.045, -0.025, 0.165]);
  tube(tray, [0.03, -0.015, -0.1], 0.058, 0.058, 0.032, p.dark, 12);
  tube(tray, [0, 0.012, 0], 0.235, 0.215, 0.022, p.alloy, 18);
  torus(tray, [0, 0.028, 0], 0.232, 0.012, p.alloy, p).rotation.x = HPI;
  lathe(tray, [0, 0.026, 0], [
    [0.004, 0], [0.146, 0], [0.144, 0.026], [0.122, 0.068], [0.072, 0.098], [0.004, 0.11],
  ], p.alloy, p, 16);
  sphere(tray, [0, 0.146, 0], [0.024, 0.022, 0.024], p.accent, p);
  if (detail) {
    torus(tray, [0, 0.036, 0], 0.148, 0.01, p.accent, p).rotation.x = HPI;
  }
}

/** HP-08: Lounge Mixologist Bartender. */
export function buildLoungeMixologistBartender(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Tailored charcoal waistcoat + rolled white cuffs + bow tie + leather bar apron
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, lapelMat: p.dark, lapels: true, buttons: false,
  });
  addCollarRing(j.chest, p.stencil, 0.195, 0.05);
  addBowTie(j.chest, p, p.accent);
  addCuffs(j, p, p.stencil, p.primary);
  // Leather bar apron cleanly proud of waistcoat & hips with over-shoulder straps
  shell(j.chest, [0, -0.018, 0.284], [0.46, 0.32, 0.036], p.accent, 0.3);
  shell(j.chest, [0, -0.06, 0.308], [0.22, 0.11, 0.02], p.dark, 0.26);
  for (const s of [-1, 1]) {
    hose(j.chest, [[s * 0.165, 0.135, 0.282], [s * 0.17, 0.215, 0.04], [s * 0.145, 0.08, -0.22]], 0.018, p.dark, p);
    if (detail) sphere(j.chest, [s * 0.165, 0.11, 0.306], [0.016, 0.016, 0.012], p.alloy, p);
  }
  shell(j.hips, [0, 0.072, 0.012], [0.625, 0.115, 0.44], p.dark, 0.36);
  shell(j.hips, [0, -0.11, 0.215], [0.49, 0.42, 0.042], p.accent, 0.3);
  shell(j.hips, [0, -0.12, 0.244], [0.28, 0.135, 0.024], p.dark, 0.28);
  // Detachable hip BarStrainer holster on left hip
  const holster = group(j.hips, 'BarStrainer', [0.325, -0.01, 0.04]);
  shell(holster, [0, -0.02, 0], [0.082, 0.17, 0.125], p.dark, 0.3);
  strut(holster, [-0.03, 0.05, 0], [-0.09, 0.07, 0], 0.02, p.dark, 8);
  tube(holster, [0.015, 0.09, 0], 0.052, 0.052, 0.018, p.alloy, 14).rotation.z = HPI;
  if (detail) {
    torus(holster, [0.025, 0.09, 0], 0.048, 0.009, p.edge, p).rotation.y = HPI;
  }
  // Rigged stainless cobbler CocktailShaker gripped in j.rightHand
  const shaker = group(j.rightHand, 'CocktailShaker', [0, -0.045, 0.055]);
  shaker.rotation.x = 0.28;
  tube(shaker, [0, 0.01, 0.04], 0.058, 0.044, 0.19, p.alloy, 16);
  tube(shaker, [0, 0.128, 0.04], 0.032, 0.058, 0.052, p.alloy, 16);
  tube(shaker, [0, 0.168, 0.04], 0.026, 0.03, 0.034, p.edge, 14);
  if (detail) {
    tube(shaker, [0, 0.098, 0.04], 0.062, 0.062, 0.018, p.accent, 14);
  }
}
