import type * as T from 'three';
import type { Finish } from '../../parts';
import {
  HPI, addBackDaypack, addBrimmedHat, addCoatTorso, addCollarRing, addCuffs, addGlasses,
  addHeadset, addHipBag, addKnitBeanie, addLanyardBadge, addNeckPillow, addNeckScarf,
  addPeakedCap, addRivets, addStraps, addSunglasses, box, group, hose, ring, shell, sphere,
  startCharacter, strut, torus, tube,
} from './airport-people-kit';

export function buildBusinessFlyer(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Executive spectacles on j.head
  addGlasses(j.head, p, 0.115, 0.268, p.dark);
  // Crisp tailored suit coat + dark lapels + silk tie + shirt cuffs + pocket square
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, lapelMat: p.dark, lapels: true, tie: true, buttons: true, skirtH: 0.44,
  });
  addCollarRing(j.chest, p.stencil, 0.195, 0.05);
  addCuffs(j, p, p.stencil, p.primary);
  box(j.chest, [0.21, 0.075, 0.268], [0.062, 0.034, 0.016], p.stencil);
  // Metallic wristwatch seated cleanly below left cuff on wrist
  tube(j.leftForeArm, [0, -0.292, 0.002], 0.136, 0.136, 0.028, p.dark, 14);
  tube(j.leftForeArm, [0.138, -0.292, 0.014], 0.032, 0.032, 0.018, p.alloy, 12).rotation.z = HPI;
  tube(j.leftForeArm, [0.148, -0.292, 0.014], 0.022, 0.022, 0.01, p.optic, 12).rotation.z = HPI;
  // Detachable conference / boarding pass lanyard with dark cord contrasting cleanly against silk tie
  addLanyardBadge(j.chest, 'BoardingLanyard', p, detail, {
    cordMat: p.dark, cardMat: p.stencil, stripeMat: p.accent,
  });
  // Rigged leather executive BoardingFolder gripped cleanly in right hand below cuff
  const folder = group(j.rightHand, 'BoardingFolder', [0, -0.065, 0.075]);
  folder.rotation.x = 0.2;
  shell(folder, [0, -0.06, 0.05], [0.044, 0.24, 0.19], p.dark, 0.24);
  box(folder, [0, 0.045, 0.07], [0.018, 0.05, 0.12], p.stencil);
  if (detail) {
    box(folder, [-0.026, -0.04, 0.05], [0.012, 0.044, 0.165], p.accent);
  }
}

export function buildBackpackerTraveller(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Cuffed knit adventure beanie on j.head
  addKnitBeanie(j.head, 'TrailBeanie', p, detail, { domeMat: p.accent, cuffMat: p.dark });
  // Field jacket with utility pockets and standing collar
  addCoatTorso(j, p, detail, { coatMat: p.primary, trimMat: p.accent, buttons: true, skirtH: 0.26 });
  addCollarRing(j.chest, p.dark, 0.21, 0.062);
  for (const s of [-1, 1]) {
    shell(j.chest, [s * 0.16, -0.08, 0.28], [0.135, 0.125, 0.036], p.dark, 0.28);
  }
  addCuffs(j, p, p.primary, p.dark);
  // Detachable expedition daypack mounted cleanly on j.chest back
  addBackDaypack(j.chest, 'ExpeditionPack', p, detail, {
    bodyMat: p.primary, trimMat: p.accent, strapMat: p.dark, withBedroll: true,
  });
  // Rigged insulated stainless TrailBottle in right hand
  const bottle = group(j.rightHand, 'TrailBottle', [0, -0.05, 0.05]);
  bottle.rotation.x = 0.35;
  tube(bottle, [0, 0.02, 0.04], 0.054, 0.054, 0.24, p.alloy, 14);
  tube(bottle, [0, 0.01, 0.04], 0.062, 0.062, 0.078, p.accent, 14);
  tube(bottle, [0, 0.16, 0.04], 0.036, 0.042, 0.045, p.dark, 12);
  if (detail) torus(bottle, [0, 0.205, 0.04], 0.024, 0.008, p.dark, p);
}

export function buildVacationTourist(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable wide resort sun hat + sunglasses on j.head
  addBrimmedHat(j.head, 'SunHat', p, detail, {
    brimR: 0.39, crownR: 0.235, crownH: 0.145, hatMat: p.accent, bandMat: p.primary, tiltZ: -0.08,
  });
  addSunglasses(j.head, p, 0.118, 0.268, p.dark);
  // Patterned collared resort shirt with contrast horizontal pattern bands
  addCoatTorso(j, p, detail, { coatMat: p.primary, trimMat: p.accent, lapels: true, buttons: true });
  for (const [y, mat] of [[-0.12, p.stencil], [0.02, p.accent]] as const) {
    shell(j.chest, [0, y, 0.024], [0.71, 0.046, 0.514], mat, 0.44);
  }
  addCollarRing(j.chest, p.accent, 0.205, 0.05);
  // Neck camera strap + rigged tilting chest-slung TouristCamera on j.chest
  hose(j.chest, [[-0.15, 0.185, 0.12], [-0.14, 0.1, 0.272], [-0.075, 0.02, 0.295]], 0.013, p.dark, p);
  hose(j.chest, [[0.15, 0.185, 0.12], [0.14, 0.1, 0.272], [0.075, 0.02, 0.295]], 0.013, p.dark, p);
  const cam = group(j.chest, 'TouristCamera', [0, -0.01, 0.295]);
  shell(cam, [0, 0, 0.03], [0.21, 0.13, 0.092], p.dark, 0.32);
  box(cam, [0, 0.078, 0.024], [0.085, 0.032, 0.058], p.alloy);
  tube(cam, [0, -0.005, 0.105], 0.052, 0.056, 0.085, p.edge, 14).rotation.x = HPI;
  tube(cam, [0, -0.005, 0.15], 0.042, 0.042, 0.014, p.optic, 14).rotation.x = HPI;
  if (detail) {
    tube(cam, [-0.068, 0.075, 0.032], 0.018, 0.018, 0.024, p.accent, 10);
    ring(cam, [0, -0.005, 0.13], 0.058, 0.01, 0.018, p.accent).rotation.x = HPI;
  }
}

export function buildWinterSkiTraveller(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable pom knit toque on j.head (lifted cleanly above forehead goggles strap)
  const toque = addKnitBeanie(j.head, 'SkiToque', p, detail, {
    domeMat: p.accent, cuffMat: p.primary, pom: true,
  });
  toque.position.y = 0.242;
  // Rigged forehead SkiGoggles on j.head
  const gog = group(j.head, 'SkiGoggles', [0, 0.148, 0.035]);
  torus(gog, [0, 0, 0], 0.268, 0.02, p.dark, p).rotation.x = HPI;
  shell(gog, [0, 0.006, 0.248], [0.34, 0.115, 0.085], p.dark, 0.48);
  shell(gog, [0, 0.006, 0.278], [0.295, 0.084, 0.044], p.optic, 0.5);
  if (detail) box(gog, [0, 0.062, 0.27], [0.26, 0.018, 0.026], p.accent);
  // Quilted alpine parka jacket with baffle ribs + winter neck scarf + cuffs
  addCoatTorso(j, p, detail, { coatMat: p.primary, trimMat: p.accent, buttons: true, skirtH: 0.32 });
  for (const y of [-0.11, 0.01, 0.11]) {
    shell(j.chest, [0, y, 0.016], [0.706, 0.046, 0.486], p.primary, 0.48);
  }
  addNeckScarf(j.chest, p, detail, p.accent, p.primary);
  addCuffs(j, p, p.accent, p.dark);
}

export function buildCommuterStudent(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Baseball cap + rigged swiveling over-ear CampusHeadphones cleanly clearing cap crown
  addPeakedCap(j.head, 'CampusCap', p, detail, {
    style: 'baseball', capMat: p.accent, bandMat: p.primary, visorMat: p.dark,
  });
  addHeadset(j.head, 'CampusHeadphones', p, detail, {
    cupMat: p.accent, padMat: p.dark, bandMat: p.dark, bandR: 0.298, bandY: 0.115,
  });
  // Hooded sweatshirt with bunched rear hood collar, kangaroo pocket, and drawstrings
  addCoatTorso(j, p, detail, { coatMat: p.primary, trimMat: p.accent, skirtH: 0.24 });
  torus(j.chest, [0, 0.19, -0.045], 0.22, 0.066, p.primary, p).rotation.x = HPI;
  shell(j.chest, [0, -0.095, 0.28], [0.35, 0.135, 0.044], p.accent, 0.32);
  if (detail) {
    for (const s of [-1, 1]) {
      strut(j.chest, [s * 0.06, 0.15, 0.28], [s * 0.068, 0.01, 0.284], 0.01, p.stencil, 8);
    }
  }
  // Detachable angled CampusSling pack on j.chest back
  const sling = group(j.chest, 'CampusSling', [0, 0.0, -0.43]);
  const body = shell(sling, [0, -0.01, -0.035], [0.36, 0.48, 0.19], p.dark, 0.42);
  body.rotation.z = -0.22;
  const pocket = shell(sling, [-0.02, -0.09, -0.13], [0.26, 0.22, 0.06], p.accent, 0.36);
  pocket.rotation.z = -0.22;
  hose(sling, [[-0.14, 0.18, 0.04], [-0.15, 0.22, 0.24], [-0.16, 0.16, 0.44]], 0.024, p.accent, p);
  hose(sling, [[0.14, -0.18, 0.04], [0.16, -0.15, 0.24], [0.16, -0.14, 0.44]], 0.024, p.accent, p);
  addRivets(sling, [[-0.08, 0.14, -0.136], [0.08, 0.12, -0.136]], p, detail, 0.014, -HPI);
}

export function buildSeniorTraveller(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable tweed flat cap + round spectacles on j.head
  addPeakedCap(j.head, 'TweedFlatCap', p, detail, {
    style: 'flat', capMat: p.accent, bandMat: p.primary, visorMat: p.dark,
  });
  addGlasses(j.head, p, 0.115, 0.268, p.alloy);
  // Cozy knit cardigan vest + collared shirt + waist pockets
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, lapels: true, buttons: true, skirtH: 0.28,
  });
  addCollarRing(j.chest, p.stencil, 0.195, 0.05);
  for (const s of [-1, 1]) {
    shell(j.hips, [s * 0.16, -0.07, 0.225], [0.13, 0.11, 0.028], p.accent, 0.3);
  }
  addCuffs(j, p, p.primary, p.stencil);
  // Rigged ergonomic U-shaped NeckPillow around j.chest collar
  addNeckPillow(j.chest, 'NeckPillow', p, detail, p.accent, p.dark);
  // Rolled travel magazine/guide in right hand
  const roll = group(j.rightHand, 'TravelGuide', [0, -0.05, 0.05]);
  roll.rotation.x = 0.65;
  tube(roll, [0, 0.04, 0], 0.035, 0.036, 0.34, p.stencil, 12);
  if (detail) tube(roll, [0, 0.04, 0], 0.044, 0.044, 0.045, p.accent, 12);
}

export function buildFamilyParentTraveller(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Layered travel cardigan + inner blouse placket + cuffs
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.stencil, lapels: true, buttons: true, skirtH: 0.34,
  });
  box(j.chest, [0, 0.01, 0.276], [0.12, 0.34, 0.02], p.stencil);
  addCuffs(j, p, p.primary, p.stencil);
  // Detachable travel neck pillow on j.chest collar
  addNeckPillow(j.chest, 'FamilyNeckPillow', p, detail, p.accent, p.stencil);
  // Crossbody strap on j.chest + diaper/organizer sling on left hip with rigged OrganizerFlap
  hose(j.chest, [
    [-0.22, 0.21, -0.16], [-0.22, 0.22, 0.04], [-0.2, 0.175, 0.26],
    [0, 0.0, 0.288], [0.27, -0.175, 0.245], [0.34, -0.18, 0.04], [0.24, -0.18, -0.18],
  ], 0.028, p.dark, p);
  const bag = group(j.hips, 'OrganizerSling', [0.335, -0.05, 0.02]);
  shell(bag, [0, 0, 0], [0.165, 0.28, 0.32], p.accent, 0.32);
  strut(bag, [-0.06, 0.12, 0], [-0.14, 0.14, 0], 0.026, p.dark, 10);
  tube(bag, [0.01, 0.02, 0.19], 0.044, 0.044, 0.17, p.stencil, 12);
  tube(bag, [0.01, 0.12, 0.19], 0.028, 0.036, 0.042, p.primary, 10);
  const flap = group(bag, 'OrganizerFlap', [0.045, 0.145, 0]);
  shell(flap, [0.055, -0.08, 0], [0.04, 0.19, 0.33], p.primary, 0.3);
  if (detail) {
    box(flap, [0.082, -0.145, 0], [0.018, 0.044, 0.068], p.alloy);
  }
}

export function buildLuxuryFirstClassGuest(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable chic tilted fedora + designer gold-framed sunglasses on j.head
  addBrimmedHat(j.head, 'LoungeFedora', p, detail, {
    brimR: 0.36, crownR: 0.228, crownH: 0.16, hatMat: p.primary, bandMat: p.accent, tiltZ: 0.12,
  });
  addSunglasses(j.head, p, 0.118, 0.268, p.accent);
  // Tailored belted trench/overcoat + upturned designer collar + flowing designer scarf
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, lapels: true, buttons: true, skirtH: 0.44,
  });
  shell(j.chest, [0, 0.195, -0.15], [0.44, 0.15, 0.072], p.primary, 0.38);
  box(j.hips, [0, 0.075, 0.24], [0.11, 0.092, 0.028], p.accent);
  addNeckScarf(j.chest, p, detail, p.accent, p.stencil);
  addCuffs(j, p, p.primary, p.accent);
  // Rigged luxury leather travel clutch in right hand
  const clutch = group(j.rightHand, 'LoungeClutch', [-0.02, -0.05, 0.07]);
  clutch.rotation.x = 0.25;
  shell(clutch, [0, 0, 0.05], [0.058, 0.18, 0.26], p.dark, 0.28);
  box(clutch, [-0.036, 0.02, 0.05], [0.014, 0.04, 0.24], p.accent);
  if (detail) sphere(clutch, [-0.044, 0.02, 0.05], [0.014, 0.022, 0.028], p.stencil, p);
}

export function buildAthleteTeamTraveller(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable athletic sweatband & visor cap on j.head
  const cap = addPeakedCap(j.head, 'TeamCap', p, detail, {
    style: 'baseball', capMat: p.primary, bandMat: p.accent, visorMat: p.accent,
  });
  torus(cap, [0, -0.02, 0], 0.262, 0.026, p.stencil, p).rotation.x = HPI;
  // Striped warm-up tracksuit jacket + athletic sleeve stripes
  addCoatTorso(j, p, detail, { coatMat: p.primary, trimMat: p.accent, skirtH: 0.22 });
  addCollarRing(j.chest, p.accent, 0.205, 0.06);
  box(j.chest, [0, 0, 0.258], [0.032, 0.36, 0.018], p.stencil);
  for (const s of [-1, 1]) {
    const stripe = box(j.chest, [s * 0.145, 0.05, 0.256], [0.22, 0.044, 0.018], p.accent);
    stripe.rotation.z = -s * 0.35;
  }
  for (const [arm, fore, s] of [[j.leftArm, j.leftForeArm, 1], [j.rightArm, j.rightForeArm, -1]] as const) {
    box(arm, [s * 0.128, -0.15, 0], [0.024, 0.19, 0.052], p.accent);
    box(fore, [s * 0.098, -0.16, 0], [0.022, 0.15, 0.046], p.accent);
  }
  addCuffs(j, p, p.accent, p.stencil);
  // Team shoulder duffel sling across chest & on left hip
  hose(j.chest, [
    [-0.22, 0.21, -0.16], [-0.22, 0.22, 0.04], [-0.2, 0.175, 0.26],
    [0.02, -0.01, 0.288], [0.27, -0.175, 0.245], [0.34, -0.18, 0.04], [0.24, -0.18, -0.18],
  ], 0.028, p.dark, p);
  const duffel = group(j.hips, 'TeamSling', [0.34, -0.06, -0.01]);
  duffel.rotation.x = 0.24;
  tube(duffel, [0, 0, 0], 0.115, 0.115, 0.42, p.dark, 14).rotation.x = HPI;
  for (const z of [-0.14, 0.14]) {
    tube(duffel, [0, 0, z], 0.122, 0.122, 0.032, p.accent, 14).rotation.x = HPI;
  }
  strut(duffel, [-0.06, 0.11, 0], [-0.15, 0.14, 0], 0.024, p.dark, 10);
  // Rigged squeeze SportsBottle in right hand
  const bottle = group(j.rightHand, 'SportsBottle', [0, -0.05, 0.05]);
  bottle.rotation.x = 0.32;
  tube(bottle, [0, 0.02, 0.04], 0.05, 0.05, 0.22, p.stencil, 14);
  tube(bottle, [0, 0.02, 0.04], 0.058, 0.058, 0.068, p.primary, 14);
  tube(bottle, [0, 0.15, 0.04], 0.046, 0.05, 0.036, p.accent, 12);
  tube(bottle, [0, 0.19, 0.04], 0.015, 0.018, 0.04, p.dark, 10);
}

export function buildPhotographerTraveller(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable peaked press cap on j.head
  addPeakedCap(j.head, 'PressCap', p, detail, {
    style: 'baseball', capMat: p.primary, bandMat: p.accent, visorMat: p.dark,
  });
  // Multi-pocket utility vest + press pockets + shoulder harness
  addCoatTorso(j, p, detail, { coatMat: p.primary, trimMat: p.dark, buttons: true, skirtH: 0.24 });
  addCollarRing(j.chest, p.dark, 0.2, 0.052);
  for (const s of [-1, 1]) {
    shell(j.chest, [s * 0.17, 0.08, 0.28], [0.12, 0.1, 0.038], p.dark, 0.26);
    shell(j.chest, [s * 0.17, -0.09, 0.28], [0.135, 0.115, 0.042], p.accent, 0.26);
    if (detail) {
      box(j.chest, [s * 0.17, 0.115, 0.285], [0.095, 0.022, 0.014], p.accent);
      box(j.chest, [s * 0.17, -0.05, 0.286], [0.105, 0.022, 0.014], p.dark);
    }
  }
  // Spare telephoto lens case on left hip
  const lensBag = addHipBag(j.hips, 'LensCase', 1, p, detail, p.dark, p.accent);
  tube(lensBag, [0.02, 0.16, 0.01], 0.055, 0.055, 0.12, p.edge, 14);
  // Camera neck strap + rigged chest-strapped dual-lens DSLR PressCamera on j.chest
  hose(j.chest, [[-0.16, 0.185, 0.12], [-0.15, 0.1, 0.274], [-0.09, 0.02, 0.3]], 0.016, p.accent, p);
  hose(j.chest, [[0.16, 0.185, 0.12], [0.15, 0.1, 0.274], [0.09, 0.02, 0.3]], 0.016, p.accent, p);
  const dslr = group(j.chest, 'PressCamera', [0, 0.01, 0.302]);
  shell(dslr, [0, 0, 0.035], [0.24, 0.15, 0.105], p.dark, 0.3);
  shell(dslr, [0, 0.095, 0.028], [0.095, 0.052, 0.088], p.dark, 0.32);
  // Primary telephoto zoom lens barrel
  tube(dslr, [-0.025, -0.005, 0.15], 0.058, 0.062, 0.16, p.dark, 16).rotation.x = HPI;
  ring(dslr, [-0.025, -0.005, 0.18], 0.065, 0.01, 0.026, p.accent).rotation.x = HPI;
  tube(dslr, [-0.025, -0.005, 0.235], 0.048, 0.048, 0.016, p.optic, 14).rotation.x = HPI;
  // Secondary wide-angle turret lens beside primary barrel
  tube(dslr, [0.072, -0.01, 0.115], 0.034, 0.038, 0.078, p.edge, 14).rotation.x = HPI;
  tube(dslr, [0.072, -0.01, 0.156], 0.026, 0.026, 0.014, p.optic, 12).rotation.x = HPI;
  if (detail) {
    box(dslr, [0, 0.132, 0.03], [0.072, 0.028, 0.044], p.alloy);
    tube(dslr, [-0.085, 0.085, 0.04], 0.022, 0.022, 0.024, p.alloy, 10);
  }
  const harness = group(j.chest, 'PressHarness', [0, 0, -0.43]);
  shell(harness, [0, -0.02, -0.02], [0.36, 0.34, 0.11], p.dark, 0.34);
  addStraps(harness, p, 0.165, 0.18, p.dark);
}
