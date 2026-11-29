import type * as T from 'three';
import type { Finish } from '../../parts';
import {
  HPI, addBrimmedHat, addCoatTorso, addCollarRing, addCuffs, addDutyBelt, addGlasses,
  addHandTablet, addHipBag, addLapelBadge, addPeakedCap, addSunglasses, addWorkGloves, box,
  cone, getLegJoints, group, hose, shell, sphere, startCharacter, strut, torus, tube,
} from './airport-people-kit';

/** HP-09: Wellness Spa Therapist. */
export function buildWellnessSpaTherapist(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Serene sage Mandarin-collar wrap spa tunic + diagonal wrap trim + oatmeal sash belt
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, buttons: false, skirtH: 0.34,
  });
  addCollarRing(j.chest, p.accent, 0.2, 0.056);
  strut(j.chest, [-0.11, 0.16, 0.278], [0.135, -0.145, 0.278], 0.014, p.accent, 8);
  if (detail) {
    for (const [x, y] of [[-0.04, 0.075], [0.02, 0.0], [0.08, -0.075]] as const) {
      box(j.chest, [x, y, 0.284], [0.046, 0.014, 0.012], p.stencil);
    }
  }
  // Soft knotted waist sash tails on j.hips
  sphere(j.hips, [-0.145, 0.075, 0.24], [0.046, 0.042, 0.032], p.accent, p);
  const sashA = shell(j.hips, [-0.17, -0.045, 0.238], [0.052, 0.21, 0.022], p.accent, 0.32);
  sashA.rotation.z = -0.14;
  const sashB = shell(j.hips, [-0.115, -0.035, 0.24], [0.048, 0.18, 0.02], p.stencil, 0.32);
  sashB.rotation.z = 0.16;
  addCuffs(j, p, p.primary, p.accent);
  // Detachable ribbon-bound SpaTowelRoll strapped cleanly at left hip
  const towel = group(j.hips, 'SpaTowelRoll', [0.33, -0.025, 0.03]);
  towel.rotation.x = 0.22;
  tube(towel, [0, 0, 0], 0.088, 0.088, 0.34, p.stencil, 16).rotation.x = HPI;
  tube(towel, [0, 0, 0], 0.094, 0.094, 0.052, p.accent, 16).rotation.x = HPI;
  strut(towel, [-0.05, 0.08, 0], [-0.13, 0.1, 0], 0.024, p.accent, 10);
  if (detail) {
    for (const z of [-0.11, 0.11]) {
      tube(towel, [0, 0, z], 0.092, 0.092, 0.016, p.primary, 14).rotation.x = HPI;
    }
  }
  // Rigged aromatherapy dropper AromaBottle gripped in j.rightHand
  const bottle = group(j.rightHand, 'AromaBottle', [0, -0.045, 0.055]);
  bottle.rotation.x = 0.25;
  tube(bottle, [0, 0.005, 0.04], 0.048, 0.05, 0.155, p.optic, 14);
  tube(bottle, [0, 0.005, 0.04], 0.052, 0.052, 0.072, p.stencil, 14);
  tube(bottle, [0, 0.102, 0.04], 0.026, 0.036, 0.044, p.dark, 12);
  if (detail) {
    tube(bottle, [0, 0.138, 0.04], 0.014, 0.018, 0.034, p.accent, 10);
  }
}

/** HP-10: Poolside Lifeguard Attendant. */
export function buildPoolsideLifeguardAttendant(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable open-crown athletic SunVisor + wrap sunglasses on j.head
  const visor = group(j.head, 'SunVisor', [0, 0.215, 0]);
  torus(visor, [0, 0, 0], 0.258, 0.028, p.primary, p).rotation.x = HPI;
  shell(visor, [0, -0.014, 0.225], [0.33, 0.028, 0.21], p.accent, 0.54);
  box(visor, [0, 0.02, 0.268], [0.11, 0.046, 0.022], p.stencil);
  if (detail) {
    box(visor, [0, 0.02, 0.282], [0.046, 0.014, 0.01], p.primary);
    box(visor, [0, 0.02, 0.282], [0.014, 0.04, 0.01], p.primary);
  }
  addSunglasses(j.head, p, 0.118, 0.268, p.dark);
  // Coral-red rashguard + rescue cross emblem + navy swim shorts trim
  addCoatTorso(j, p, detail, { coatMat: p.primary, trimMat: p.accent, skirtH: 0.22 });
  addCollarRing(j.chest, p.accent, 0.205, 0.052);
  addLapelBadge(j.chest, [0.155, 0.082, 0.274], p, detail, 'cross', p.primary);
  addCuffs(j, p, p.accent, p.stencil);
  const legs = getLegJoints(root);
  for (const [upLeg, s] of [[legs.leftUpLeg, 1], [legs.rightUpLeg, -1]] as const) {
    shell(upLeg, [s * 0.014, -0.125, 0], [0.296, 0.24, 0.296], p.accent, 0.42);
    box(upLeg, [s * 0.17, -0.125, 0], [0.018, 0.22, 0.036], p.stencil);
  }
  // Chest whistle lanyard & metallic pea whistle on j.chest
  hose(j.chest, [[-0.12, 0.19, 0.08], [-0.075, 0.13, 0.278], [0, -0.02, 0.292]], 0.011, p.stencil, p);
  hose(j.chest, [[0.12, 0.19, 0.08], [0.075, 0.13, 0.278], [0, -0.02, 0.292]], 0.011, p.stencil, p);
  sphere(j.chest, [0, -0.048, 0.295], [0.028, 0.028, 0.024], p.alloy, p);
  box(j.chest, [0, -0.028, 0.305], [0.024, 0.022, 0.036], p.alloy);
  // Rigged buoyant RescueFloat torpedo buoy gripped cleanly in j.rightHand
  const buoy = group(j.rightHand, 'RescueFloat', [-0.035, -0.065, 0.06]);
  buoy.rotation.set(0.32, 0, -0.14);
  tube(buoy, [0, -0.18, 0.02], 0.075, 0.075, 0.38, p.primary, 14);
  sphere(buoy, [0, 0.01, 0.02], [0.075, 0.075, 0.075], p.primary, p);
  sphere(buoy, [0, -0.37, 0.02], [0.075, 0.075, 0.075], p.primary, p);
  tube(buoy, [0, -0.18, 0.02], 0.082, 0.082, 0.052, p.stencil, 14);
  strut(buoy, [0, 0.075, 0.02], [0.03, 0.075, -0.04], 0.014, p.dark, 8);
  if (detail) {
    for (const s of [-1, 1]) {
      strut(buoy, [s * 0.082, -0.09, 0.02], [s * 0.082, -0.27, 0.02], 0.014, p.dark, 8);
    }
  }
}

/** HP-11: Executive General Manager. */
export function buildExecutiveSuitManager(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Crisp executive spectacles on j.head
  addGlasses(j.head, p, 0.115, 0.268, p.alloy);
  // Sharp charcoal tailored business suit + dark lapels + silk tie + lapel pin + cuffs
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, lapelMat: p.dark, lapels: true, tie: true, buttons: true, skirtH: 0.4,
  });
  addCollarRing(j.chest, p.stencil, 0.195, 0.05);
  addCuffs(j, p, p.stencil, p.primary);
  box(j.chest, [0.21, 0.065, 0.274], [0.062, 0.032, 0.014], p.stencil);
  sphere(j.chest, [-0.145, 0.105, 0.282], [0.02, 0.02, 0.014], p.alloy, p);
  // Detachable structured leather BriefcaseFolio held cleanly in j.leftHand
  const brief = group(j.leftHand, 'BriefcaseFolio', [0.035, -0.135, 0.03]);
  shell(brief, [0, -0.145, 0], [0.115, 0.26, 0.34], p.dark, 0.24);
  strut(brief, [0, -0.01, -0.065], [0, 0.095, -0.065], 0.015, p.alloy, 10);
  strut(brief, [0, -0.01, 0.065], [0, 0.095, 0.065], 0.015, p.alloy, 10);
  strut(brief, [0, 0.095, -0.065], [0, 0.095, 0.065], 0.018, p.dark, 10);
  if (detail) {
    for (const z of [-0.085, 0.085]) {
      box(brief, [0.062, -0.065, z], [0.016, 0.036, 0.034], p.alloy);
    }
    box(brief, [0.062, -0.145, 0], [0.012, 0.022, 0.28], p.accent);
  }
  // Rigged leather operations TabletBinder gripped cleanly in j.rightHand
  const tab = addHandTablet(j.rightHand, 'TabletBinder', p, detail, p.dark, p.accent);
  if (detail) {
    strut(tab, [0.024, -0.12, 0.115], [0.024, 0.01, 0.115], 0.008, p.alloy, 8);
  }
}

/** HP-12: Facility Maintenance Technician. */
export function buildFacilityMaintenanceTech(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable technician baseball cap on j.head
  addPeakedCap(j.head, 'TechCap', p, detail, {
    style: 'baseball', capMat: p.primary, bandMat: p.accent, visorMat: p.dark,
  });
  // Collared navy work shirt + twin chest pockets + nametag + leather tool belt + work gloves
  addCoatTorso(j, p, detail, { coatMat: p.primary, trimMat: p.accent, buttons: true });
  addCollarRing(j.chest, p.primary, 0.205, 0.056);
  for (const s of [-1, 1]) {
    shell(j.chest, [s * 0.17, -0.045, 0.28], [0.125, 0.115, 0.032], p.dark, 0.26);
    if (detail) box(j.chest, [s * 0.17, -0.005, 0.298], [0.105, 0.022, 0.012], p.accent);
  }
  addLapelBadge(j.chest, [0.175, 0.085, 0.276], p, detail, 'nametag', p.stencil);
  addDutyBelt(j.hips, p, detail, { beltMat: p.dark, buckleMat: p.accent, pouches: true });
  addWorkGloves(j, p, p.dark, p.accent);
  // Rigged steel adjustable UtilityWrench gripped in j.rightHand
  const wrench = group(j.rightHand, 'UtilityWrench', [0, -0.045, 0.055]);
  wrench.rotation.x = 0.55;
  box(wrench, [0, 0.05, 0.02], [0.026, 0.29, 0.048], p.alloy);
  box(wrench, [0, 0.225, 0.035], [0.034, 0.095, 0.115], p.edge);
  box(wrench, [0, 0.255, 0.075], [0.036, 0.036, 0.055], p.alloy);
  box(wrench, [0, 0.195, 0.075], [0.036, 0.036, 0.055], p.alloy);
  if (detail) {
    tube(wrench, [0, 0.195, 0.02], 0.018, 0.018, 0.042, p.accent, 10).rotation.z = HPI;
    box(wrench, [0, -0.03, 0.02], [0.034, 0.11, 0.056], p.accent);
  }
}

/** HP-13: Spa Bathrobe Guest. */
export function buildTerryBathrobeLounger(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable plush wrapped HeadTowel turban seated cleanly on j.head
  const wrap = group(j.head, 'HeadTowel', [0, 0.215, -0.01]);
  torus(wrap, [0, -0.01, 0], 0.258, 0.052, p.primary, p).rotation.x = HPI;
  sphere(wrap, [0, 0.075, -0.015], [0.255, 0.19, 0.265], p.primary, p);
  const twist = sphere(wrap, [0, 0.22, -0.02], [0.135, 0.088, 0.145], p.primary, p);
  twist.rotation.z = 0.18;
  tube(wrap, [0, -0.01, 0], 0.314, 0.314, 0.028, p.accent, 16);
  if (detail) {
    sphere(wrap, [0, -0.005, 0.316], [0.048, 0.038, 0.026], p.accent, p);
  }
  // Plush belted ivory terrycloth shawl-collar spa robe covering chest & upper legs cleanly
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, buttons: false, skirtH: 0.46,
  });
  // Thick rolled shawl collar + wide front overlap lapels
  torus(j.chest, [0, 0.192, 0.012], 0.215, 0.056, p.primary, p).rotation.x = HPI;
  for (const s of [-1, 1]) {
    const shawl = shell(j.chest, [s * 0.105, 0.055, 0.286], [0.11, 0.26, 0.038], p.primary, 0.36);
    shawl.rotation.z = -s * 0.26;
    if (detail) {
      const pipe = box(j.chest, [s * 0.155, 0.055, 0.304], [0.018, 0.24, 0.012], p.accent);
      pipe.rotation.z = -s * 0.26;
    }
  }
  // Tied terrycloth sash belt knot & hanging tails on j.hips
  sphere(j.hips, [0.04, 0.075, 0.244], [0.052, 0.046, 0.036], p.accent, p);
  const tieA = shell(j.hips, [0.075, -0.05, 0.242], [0.056, 0.22, 0.024], p.accent, 0.32);
  tieA.rotation.z = 0.16;
  const tieB = shell(j.hips, [0.005, -0.065, 0.246], [0.056, 0.25, 0.024], p.primary, 0.32);
  tieB.rotation.z = -0.12;
  addCuffs(j, p, p.primary, p.accent);
  // Rigged ceramic HerbalTeaCup on saucer held cleanly in j.rightHand
  const cup = group(j.rightHand, 'HerbalTeaCup', [-0.015, -0.035, 0.085]);
  tube(cup, [0, -0.022, 0.04], 0.095, 0.072, 0.018, p.stencil, 16);
  tube(cup, [0, 0.03, 0.04], 0.062, 0.044, 0.09, p.stencil, 16);
  tube(cup, [0, 0.081, 0.04], 0.052, 0.052, 0.012, p.accent, 14);
  torus(cup, [-0.062, 0.032, 0.04], 0.026, 0.009, p.stencil, p, Math.PI * 1.4).rotation.z = HPI;
  if (detail) {
    torus(cup, [0, 0.084, 0.04], 0.062, 0.009, p.accent, p).rotation.x = HPI;
  }
}

/** HP-14: Resort Summer Vacationer. */
export function buildSummerResortVacationer(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable wide-brim woven ResortSunHat + wrap sunglasses on j.head
  addBrimmedHat(j.head, 'ResortSunHat', p, detail, {
    brimR: 0.4, crownR: 0.235, crownH: 0.14, hatMat: p.accent, bandMat: p.primary, tiltZ: -0.07,
  });
  addSunglasses(j.head, p, 0.118, 0.268, p.dark);
  // Breezy coastal teal camp-collar resort shirt + contrast stripes + breast pocket
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, lapelMat: p.accent, lapels: true, buttons: true, skirtH: 0.22,
  });
  addCollarRing(j.chest, p.primary, 0.205, 0.048);
  shell(j.chest, [0, -0.105, 0.024], [0.71, 0.044, 0.514], p.stencil, 0.44);
  shell(j.chest, [0.165, 0.025, 0.28], [0.11, 0.105, 0.024], p.accent, 0.28);
  // Crossbody strap & woven beach hip tote on left hip
  hose(j.chest, [
    [-0.22, 0.21, -0.16], [-0.22, 0.22, 0.04], [-0.2, 0.175, 0.26],
    [0.02, -0.01, 0.29], [0.27, -0.175, 0.245], [0.34, -0.18, 0.04], [0.24, -0.18, -0.18],
  ], 0.026, p.accent, p);
  addHipBag(j.hips, 'ResortTote', 1, p, detail, p.accent, p.stencil);
  // Rigged chilled ColdDrinkCup with dome lid & sipping straw in j.rightHand
  const drink = group(j.rightHand, 'ColdDrinkCup', [0, -0.045, 0.065]);
  drink.rotation.x = 0.2;
  tube(drink, [0, 0.015, 0.04], 0.062, 0.045, 0.18, p.optic, 16);
  sphere(drink, [0, 0.108, 0.04], [0.062, 0.046, 0.062], p.stencil, p);
  tube(drink, [0, 0.106, 0.04], 0.066, 0.066, 0.016, p.accent, 14);
  strut(drink, [0, 0.12, 0.04], [0.028, 0.25, 0.06], 0.01, p.primary, 8);
  if (detail) {
    tube(drink, [0, 0.015, 0.04], 0.06, 0.056, 0.055, p.accent, 14);
  }
}

/** HP-15: Formal Evening Gala Guest. */
export function buildFormalEveningGalaGuest(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Sleek midnight-emerald formal evening attire + satin waist clasp + cuffs + pendant necklace
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, lapelMat: p.dark, lapels: true, buttons: false, skirtH: 0.48,
  });
  addCuffs(j, p, p.primary, p.accent);
  // Delicate gold gala necklace collar & pendant
  torus(j.chest, [0, 0.188, 0.014], 0.195, 0.018, p.accent, p).rotation.x = HPI;
  sphere(j.chest, [0, 0.145, 0.278], [0.028, 0.036, 0.018], p.accent, p);
  // Gold waist clasp brooch on j.hips
  box(j.hips, [0, 0.075, 0.242], [0.095, 0.072, 0.024], p.accent);
  if (detail) {
    sphere(j.hips, [0, 0.075, 0.258], [0.026, 0.026, 0.014], p.stencil, p);
  }
  // Detachable draped EveningStole shawl wrap across shoulders & upper chest
  const stole = group(j.chest, 'EveningStole', [0, 0.155, 0.024]);
  shell(stole, [0, 0.015, 0], [0.74, 0.125, 0.535], p.accent, 0.48);
  for (const s of [-1, 1]) {
    shell(stole, [s * 0.185, -0.14, 0.272], [0.115, 0.25, 0.036], p.accent, 0.36);
    if (detail) {
      box(stole, [s * 0.185, -0.25, 0.292], [0.105, 0.024, 0.014], p.stencil);
    }
  }
  // Subtle gold evening clutch bag held cleanly in j.leftHand
  const clutch = group(j.leftHand, 'EveningClutch', [0.025, -0.055, 0.065]);
  clutch.rotation.x = 0.22;
  shell(clutch, [0, 0, 0.045], [0.054, 0.155, 0.24], p.accent, 0.28);
  box(clutch, [0.032, 0.02, 0.045], [0.012, 0.034, 0.22], p.stencil);
  // Rigged crystal ChampagneFlute held cleanly by the stem in j.rightHand
  const flute = group(j.rightHand, 'ChampagneFlute', [0, -0.035, 0.065]);
  flute.rotation.x = 0.16;
  tube(flute, [0, -0.055, 0.04], 0.048, 0.052, 0.014, p.alloy, 14);
  tube(flute, [0, 0.018, 0.04], 0.012, 0.012, 0.135, p.alloy, 10);
  cone(flute, [0, 0.125, 0.04], 0.038, 0.085, p.optic, p, 14).rotation.x = Math.PI;
  tube(flute, [0, 0.205, 0.04], 0.042, 0.038, 0.115, p.optic, 16);
  if (detail) {
    tube(flute, [0, 0.195, 0.04], 0.034, 0.03, 0.082, p.accent, 14);
    torus(flute, [0, 0.264, 0.04], 0.042, 0.006, p.accent, p).rotation.x = HPI;
  }
}
