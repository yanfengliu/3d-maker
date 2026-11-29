import type * as T from 'three';
import type { Finish } from '../../parts';
import {
  HPI, addBibApron, addCoatTorso, addCollarRing, addCuffs, addDutyBelt, addGlasses,
  addHandTablet, addHeadset, addHiVisVest, addHipBag, addKneePads, addLanyardBadge,
  addLapelBadge, addPeakedCap, addShoulderEpaulets, addTunicSkirt, addWorkGloves, box,
  cone, group, hose, ring, shell, sphere, startCharacter, strut, torus, tube,
} from './airport-people-kit';

export function buildAirportJanitor(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable custodial work cap on j.head
  addPeakedCap(j.head, 'JanitorCap', p, detail, {
    style: 'baseball', capMat: p.primary, bandMat: p.accent, visorMat: p.dark,
  });
  // Collared work shirt + bib work apron + cuffed sleeves
  addCollarRing(j.chest, p.primary, 0.205, 0.056);
  addBibApron(j, p, detail, p.dark, p.accent);
  addCuffs(j, p, p.primary, p.accent);
  // Utility spray pouch mounted on lower rear-left hip clear of hanging LeftArm and base backpack
  const pouch = group(j.hips, 'SprayPouch', [0.22, -0.1, -0.24]);
  pouch.rotation.y = 0.26;
  shell(pouch, [0, 0, 0], [0.185, 0.2, 0.11], p.dark, 0.32);
  shell(pouch, [0, 0.075, -0.02], [0.2, 0.075, 0.115], p.accent, 0.3);
  strut(pouch, [0, 0.08, 0.04], [0, 0.09, 0.1], 0.024, p.dark, 10);
  tube(pouch, [0.02, 0.115, -0.01], 0.034, 0.038, 0.09, p.stencil, 12);
  tube(pouch, [0.02, 0.175, -0.01], 0.015, 0.018, 0.034, p.accent, 10);
  box(pouch, [0.02, 0.195, -0.035], [0.024, 0.026, 0.068], p.accent);
  // Rigged sweeping CustodialMop seated squarely inside closed right hand below wrist cuff
  const mop = group(j.rightHand, 'CustodialMop', [-0.01, -0.048, 0.052]);
  mop.rotation.set(-0.18, 0, -0.14);
  tube(mop, [0, -0.33, 0], 0.02, 0.02, 0.7, p.alloy, 12);
  sphere(mop, [0, 0.025, 0], [0.028, 0.028, 0.028], p.accent, p);
  shell(mop, [0, -0.66, 0], [0.16, 0.06, 0.085], p.dark, 0.35);
  shell(mop, [0, -0.71, 0], [0.28, 0.085, 0.125], p.accent, 0.42);
  if (detail) {
    for (const x of [-0.095, -0.032, 0.032, 0.095]) {
      tube(mop, [x, -0.755, 0], 0.017, 0.022, 0.048, p.stencil, 8);
    }
  }
}

export function buildFlightAttendant(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable airline pillbox service cap seated flush on j.head crown
  addPeakedCap(j.head, 'CabinCap', p, detail, {
    style: 'pillbox', capMat: p.primary, bandMat: p.accent, tiltZ: -0.06,
  });
  // Tailored navy blazer + dark lapels + full skirt covering leg pockets + lapel wings + cuffs
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, lapelMat: p.dark, lapels: true, buttons: true, skirtH: 0.44,
  });
  addCollarRing(j.chest, p.stencil, 0.19, 0.048);
  addLapelBadge(j.chest, [0.205, 0.085, 0.266], p, detail, 'wings', p.alloy);
  addCuffs(j, p, p.primary, p.accent);
  // Neck scarf collar wrap + rigged fluttering CabinScarf bow seated flush against collar & blazer
  torus(j.chest, [0, 0.188, 0.012], 0.195, 0.042, p.accent, p).rotation.x = HPI;
  const scarf = group(j.chest, 'CabinScarf', [0, 0.148, 0.264]);
  sphere(scarf, [0, 0, 0.008], [0.04, 0.034, 0.026], p.accent, p);
  const tailA = shell(scarf, [0.03, -0.085, 0.006], [0.05, 0.155, 0.02], p.accent, 0.35);
  tailA.rotation.z = 0.22;
  const tailB = shell(scarf, [-0.026, -0.095, 0.01], [0.046, 0.165, 0.018], p.stencil, 0.35);
  tailB.rotation.z = -0.18;
  // Slim cabin manifest tablet in right hand
  addHandTablet(j.rightHand, 'CabinManifest', p, detail, p.primary, p.accent);
}

export function buildTsaSecurityOfficer(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Navy uniform shirt + tie + shoulder epaulettes + sleeve shoulder badges + shield badge
  addCoatTorso(j, p, detail, { coatMat: p.primary, trimMat: p.dark, tie: true, buttons: true });
  addCollarRing(j.chest, p.primary, 0.2, 0.056);
  addShoulderEpaulets(j, p, detail, p.dark, p.accent);
  addLapelBadge(j.chest, [-0.145, 0.09, 0.264], p, detail, 'shield', p.accent);
  for (const [arm, s] of [[j.leftArm, 1], [j.rightArm, -1]] as const) {
    shell(arm, [s * 0.132, -0.09, 0], [0.024, 0.105, 0.09], p.accent, 0.35);
  }
  // Tactical duty belt + detachable hip DutyRadio + coiled cord to rigged ShoulderMic
  addDutyBelt(j.hips, p, detail, { beltMat: p.dark, buckleMat: p.accent });
  const radio = group(j.hips, 'DutyRadio', [0.33, 0.02, -0.02]);
  shell(radio, [0, 0, 0], [0.088, 0.18, 0.105], p.dark, 0.32);
  tube(radio, [0.01, 0.185, -0.02], 0.01, 0.014, 0.22, p.tire, 10);
  if (detail) {
    box(radio, [0.048, 0.03, 0], [0.014, 0.058, 0.068], p.optic);
    box(radio, [0.048, -0.045, 0], [0.014, 0.05, 0.062], p.alloy);
  }
  const mic = group(j.chest, 'ShoulderMic', [0.195, 0.135, 0.278]);
  shell(mic, [0, 0, 0.018], [0.072, 0.098, 0.042], p.dark, 0.35);
  box(mic, [0, 0.014, 0.042], [0.048, 0.042, 0.012], p.alloy);
  hose(j.chest, [[0.195, 0.09, 0.28], [0.27, -0.04, 0.23], [0.28, -0.18, 0.15]], 0.012, p.tire, p);
}

export function buildGateCheckInAgent(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Crisp airline waistcoat + shirt collar + cuffs + boarding tablet
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, lapels: true, tie: true, buttons: true,
  });
  addCollarRing(j.chest, p.stencil, 0.195, 0.052);
  addCuffs(j, p, p.stencil, p.primary);
  // Detachable airline lanyard ID badge on j.chest
  addLanyardBadge(j.chest, 'GateLanyard', p, detail, {
    cordMat: p.accent, cardMat: p.stencil, stripeMat: p.accent,
  });
  // Single-ear gate desk headset with rigged swiveling GateHeadset mic boom on j.head
  addHeadset(j.head, 'GateHeadsetBand', p, detail, {
    cupMat: p.accent, padMat: p.dark, bandMat: p.edge, singleEar: true,
    withBoom: true, boomGroupName: 'GateHeadset',
  });
  // Compact boarding pass tablet in right hand
  addHandTablet(j.rightHand, 'BoardingTablet', p, detail, p.dark, p.accent);
}

export function buildRampBaggageHandler(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable heavy aviation ear-defender muffs on j.head
  addHeadset(j.head, 'EarDefenders', p, detail, {
    cupMat: p.accent, padMat: p.dark, bandMat: p.dark, bandR: 0.286,
  });
  // Hi-vis reflective vest + heavy work gloves + molded knee pads on leg bones
  addHiVisVest(j, p, detail, { vestMat: p.accent, stripeMat: p.stencil, zipMat: p.dark });
  addWorkGloves(j, p, p.dark, p.accent);
  addKneePads(root, p, detail, p.dark, p.accent);
  // Rigged handheld baggage tag barcode scanner in right hand
  const scan = group(j.rightHand, 'BaggageScanner', [0, -0.04, 0.05]);
  tube(scan, [0, 0.01, 0.04], 0.028, 0.032, 0.16, p.dark, 12);
  shell(scan, [0, 0.095, 0.1], [0.088, 0.092, 0.17], p.accent, 0.34);
  box(scan, [0, 0.095, 0.19], [0.066, 0.058, 0.016], p.optic);
  if (detail) box(scan, [0, 0.148, 0.085], [0.06, 0.016, 0.085], p.dark);
}

export function buildAircraftMarshaller(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable protective tarmac aviation headset on j.head
  addHeadset(j.head, 'TarmacHeadset', p, detail, {
    cupMat: p.accent, padMat: p.dark, bandMat: p.dark, bandR: 0.286, withBoom: true,
  });
  // High-vis striped tarmac jacket + safety belt + reflective baton cuffs
  addCoatTorso(j, p, detail, { coatMat: p.primary, trimMat: p.accent, buttons: true });
  addTunicSkirt(j.hips, 0.24, p.primary, p.accent);
  for (const y of [-0.09, 0.07]) {
    shell(j.chest, [0, y, 0.016], [0.702, 0.05, 0.482], p.accent, 0.44);
    shell(j.chest, [0, y, 0.016], [0.714, 0.022, 0.494], p.stencil, 0.44);
  }
  addDutyBelt(j.hips, p, detail, { beltMat: p.dark, buckleMat: p.accent });
  addCuffs(j, p, p.accent, p.stencil);
  // Illuminated signal marshalling batons in both hands (right baton rigged)
  for (const [hand, name] of [[j.rightHand, 'SignalBatonRight'], [j.leftHand, 'SignalBatonLeft']] as const) {
    const baton = group(hand, name, [0, -0.04, 0.05]);
    baton.rotation.x = 0.92;
    tube(baton, [0, 0.02, 0], 0.028, 0.03, 0.16, p.dark, 12);
    ring(baton, [0, 0.11, 0], 0.042, 0.012, 0.026, p.alloy);
    tube(baton, [0, 0.275, 0], 0.03, 0.038, 0.31, p.accent, 14);
    cone(baton, [0, 0.455, 0], 0.03, 0.062, p.optic, p, 12);
    if (detail) tube(baton, [0, 0.22, 0], 0.042, 0.042, 0.026, p.stencil, 12);
  }
}

export function buildCustomsBorderOfficer(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Detachable peaked service cap on j.head
  addPeakedCap(j.head, 'CustomsCap', p, detail, {
    style: 'service', capMat: p.primary, bandMat: p.accent, visorMat: p.dark,
  });
  // Dark navy belted tunic + lapels + tie + epaulettes + gold shield badge
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, lapels: true, tie: true, buttons: true,
  });
  addTunicSkirt(j.hips, 0.34, p.primary);
  addDutyBelt(j.hips, p, detail, { beltMat: p.dark, buckleMat: p.accent });
  addShoulderEpaulets(j, p, detail, p.primary, p.accent);
  addLapelBadge(j.chest, [-0.22, 0.085, 0.264], p, detail, 'shield', p.accent);
  addCuffs(j, p, p.primary, p.accent);
  // Rigged side-holstered BorderRadio on left hip
  const holster = group(j.hips, 'RadioHolster', [0.33, 0.01, -0.02]);
  shell(holster, [0, -0.02, 0], [0.095, 0.15, 0.12], p.dark, 0.3);
  const radio = group(holster, 'BorderRadio', [0.01, 0.02, 0]);
  shell(radio, [0, 0.04, 0], [0.072, 0.17, 0.092], p.edge, 0.3);
  tube(radio, [0, 0.21, -0.02], 0.01, 0.013, 0.2, p.tire, 10);
  if (detail) {
    box(radio, [0.04, 0.06, 0], [0.012, 0.052, 0.056], p.optic);
    sphere(radio, [0, 0.135, 0.025], [0.018, 0.024, 0.018], p.accent, p);
  }
}

export function buildAirTrafficController(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Spectacles + boom comms headset with rigged swiveling TowerComms mic boom on j.head
  addGlasses(j.head, p, 0.115, 0.268, p.dark);
  addHeadset(j.head, 'TowerHeadset', p, detail, {
    cupMat: p.accent, padMat: p.dark, bandMat: p.edge, singleEar: true,
    withBoom: true, boomGroupName: 'TowerComms',
  });
  // Collared polo/cardigan + knit cuffs + detachable tower badge lanyard
  addCoatTorso(j, p, detail, { coatMat: p.primary, trimMat: p.accent, lapels: true, buttons: true });
  addCollarRing(j.chest, p.stencil, 0.195, 0.052);
  addCuffs(j, p, p.primary, p.stencil);
  addLanyardBadge(j.chest, 'TowerLanyard', p, detail, {
    cordMat: p.accent, cardMat: p.stencil, stripeMat: p.accent,
  });
  // Flight-strip clipboard in right hand
  addHandTablet(j.rightHand, 'FlightStripBoard', p, detail, p.dark, p.accent);
}

export function buildAirportParamedic(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Medical polo + hi-vis shoulder stripes + bold medical cross emblem
  addCoatTorso(j, p, detail, { coatMat: p.primary, trimMat: p.accent, buttons: true });
  addCollarRing(j.chest, p.primary, 0.2, 0.054);
  addLapelBadge(j.chest, [0.148, 0.085, 0.264], p, detail, 'cross', p.accent);
  for (const [arm, s] of [[j.leftArm, 1], [j.rightArm, -1]] as const) {
    shell(arm, [s * 0.02, 0.088, 0], [0.22, 0.044, 0.17], p.stencil, 0.42);
    shell(arm, [s * 0.02, 0.112, 0], [0.16, 0.022, 0.155], p.accent, 0.4);
  }
  addCuffs(j, p, p.stencil, p.accent);
  // Draped stethoscope hose + rigged swaying StethoscopeBell chestpiece on j.chest
  hose(j.chest, [
    [-0.145, 0.185, 0.12], [-0.165, 0.03, 0.27], [0, -0.075, 0.28], [0.165, 0.03, 0.27], [0.145, 0.185, 0.12],
  ], 0.015, p.dark, p);
  const bell = group(j.chest, 'StethoscopeBell', [0, -0.075, 0.282]);
  tube(bell, [0, -0.04, 0.006], 0.044, 0.044, 0.024, p.alloy, 14).rotation.x = HPI;
  tube(bell, [0, -0.04, 0.02], 0.03, 0.03, 0.01, p.accent, 12).rotation.x = HPI;
  // Duty belt + detachable TraumaPouch on right hip
  addDutyBelt(j.hips, p, detail, { beltMat: p.dark, buckleMat: p.alloy, pouches: false });
  const pouch = addHipBag(j.hips, 'TraumaPouch', -1, p, detail, p.accent, p.dark);
  box(pouch, [-0.088, -0.025, 0], [0.018, 0.08, 0.024], p.stencil);
  box(pouch, [-0.088, -0.025, 0], [0.018, 0.024, 0.08], p.stencil);
  shell(j.hips, [0.315, 0.03, 0.06], [0.078, 0.13, 0.1], p.dark, 0.3);
}

export function buildDutyFreeClerk(root: T.Group, p: Finish, detail: boolean) {
  const j = startCharacter(root, p, detail, true);
  // Tailored boutique vest + ivory collar + bow tie + gold nametag
  addCoatTorso(j, p, detail, {
    coatMat: p.primary, trimMat: p.accent, lapels: true, buttons: true, skirtH: 0.28,
  });
  addCollarRing(j.chest, p.stencil, 0.195, 0.052);
  addCuffs(j, p, p.stencil, p.accent);
  for (const s of [-1, 1]) {
    cone(j.chest, [s * 0.046, 0.145, 0.286], 0.034, 0.064, p.accent, p, 10).rotation.z = s * HPI;
  }
  sphere(j.chest, [0, 0.145, 0.272], [0.022, 0.022, 0.018], p.accent, p);
  addLapelBadge(j.chest, [0.225, 0.078, 0.265], p, detail, 'nametag', p.accent);
  // Detachable diagonal BoutiqueSash across j.chest
  const sash = group(j.chest, 'BoutiqueSash', [0, 0, 0]);
  hose(sash, [
    [-0.22, 0.21, -0.18], [-0.22, 0.22, 0.02], [-0.21, 0.18, 0.26],
    [-0.06, 0.05, 0.286], [0.1, -0.08, 0.286], [0.27, -0.175, 0.25], [0.34, -0.18, 0.05], [0.26, -0.18, -0.18],
  ], 0.028, p.accent, p);
  hose(sash, [
    [-0.22, 0.21, -0.18], [-0.02, 0.0, -0.242], [0.24, -0.18, -0.19],
  ], 0.028, p.accent, p);
  if (detail) {
    sphere(sash, [-0.21, 0.17, 0.268], [0.044, 0.044, 0.024], p.stencil, p);
  }
  // Rigged swinging ribboned BoutiqueBag carried in right hand
  const bag = group(j.rightHand, 'BoutiqueBag', [-0.03, -0.14, 0.04]);
  shell(bag, [0, -0.14, 0], [0.13, 0.26, 0.28], p.stencil, 0.22);
  box(bag, [-0.072, -0.14, 0], [0.014, 0.22, 0.08], p.primary);
  box(bag, [0.072, -0.14, 0], [0.014, 0.22, 0.08], p.primary);
  strut(bag, [0, -0.01, -0.07], [0, 0.11, -0.06], 0.014, p.accent, 10);
  strut(bag, [0, -0.01, 0.07], [0, 0.11, 0.06], 0.014, p.accent, 10);
  strut(bag, [0, 0.11, -0.06], [0, 0.11, 0.06], 0.016, p.accent, 10);
  if (detail) {
    sphere(bag, [-0.078, -0.07, 0], [0.016, 0.036, 0.058], p.accent, p);
  }
}
