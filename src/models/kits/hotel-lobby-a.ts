import * as T from 'three';
import { resolveModelParams, type ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { matteMaterial } from '../kit-materials';
import { mergeStaticParts } from '../merge-static';
import { box, group, type Finish } from '../parts';
import { hotelLobbyMeta } from '../expansion/meta/hotel-lobby';
import { addFlutedTier, addSmoothUBand, addUnifiedCPlinth } from './hotel-curved-geometry';
import {
  addDrawerUnit,
  addTableBell,
  finalizeHotelModel,
  hBox,
  hCyl,
  hotelMaterials,
  makeClip,
  type HotelMaterials,
} from './hotel-grammar';

function addDeskCarcass(
  root: T.Group,
  m: HotelMaterials,
  hd: boolean,
  detail: boolean,
  flutedFront: boolean,
): void {
  const halfW = 1.37;
  const frontZ = 0.51;
  const rearZ = -0.49;
  const cornerR = 0.39;
  const fluteEndZ = 0.12;
  const plinthH = 0.102;
  const wallT = 0.15;
  const cSegs = hd ? 16 : 4;

  // Single continuous watertight C-shaped satin-brass toe-kick plinth across front, cheeks, pedestals & knee-well
  addUnifiedCPlinth(root, {
    halfW: halfW - 0.02,
    frontZ: frontZ - 0.02,
    rearZ,
    cornerR: cornerR - 0.02,
    kneeHalfW: 0.545,
    kneeBackZ: 0.28,
    height: plinthH,
    mat: m.accent,
    cornerSegs: cSegs,
  });

  // Lower & upper continuous smooth dark-walnut framing rails (outer envelope = halfW + 0.015)
  addSmoothUBand(root, {
    halfW: halfW + 0.015,
    frontZ: frontZ + 0.015,
    rearZ,
    cornerR: cornerR + 0.015,
    wallT: wallT + 0.025,
    yBottom: plinthH,
    height: 0.044,
    mat: m.woodDark,
    cornerSegs: cSegs,
  });
  addSmoothUBand(root, {
    halfW: halfW + 0.015,
    frontZ: frontZ + 0.015,
    rearZ,
    cornerR: cornerR + 0.015,
    wallT: wallT + 0.025,
    yBottom: 0.896,
    height: 0.044,
    mat: m.woodDark,
    cornerSegs: cSegs,
  });

  // Main structural curved walnut carcass spanning y = 0.146..0.896
  addSmoothUBand(root, {
    halfW: halfW - 0.01,
    frontZ: frontZ - 0.01,
    rearZ: rearZ + 0.014,
    cornerR: cornerR - 0.01,
    wallT,
    yBottom: plinthH + 0.044,
    height: 0.896 - (plinthH + 0.044),
    mat: m.primary,
    cornerSegs: cSegs,
  });

  // Full-height framed vertical corner pilasters + recessed side wainscot panels
  for (const s of [-1, 1]) {
    const midY = (plinthH + 0.94) * 0.5;
    const h = 0.94 - plinthH;
    // Wide front transition pilaster (outer face halfW + 0.015, z in [0.058, 0.122]) fully housing dado & brass ends
    box(root, [s * (halfW - 0.017), midY, fluteEndZ - 0.03], [0.064, h, 0.064], m.woodDark);
    // Rear return pier flush down to plinthH (outer face halfW + 0.015, inner face 1.229, rear face -0.490)
    box(root, [s * (halfW - 0.063), midY, rearZ + 0.03], [0.156, h, 0.06], m.woodDark);
    if (detail) {
      const panelMidZ = (fluteEndZ - 0.062 + rearZ + 0.06) * 0.5;
      const panelD = Math.max(0.18, fluteEndZ - 0.062 - (rearZ + 0.06) - 0.04);
      box(root, [s * (halfW - 0.005), 0.521, panelMidZ], [0.014, 0.63, panelD], m.woodDark);
      box(root, [s * (halfW + 0.003), 0.521, panelMidZ], [0.01, 0.54, panelD - 0.075], m.woodLight);
    }
  }

  // Three crisp architectural walnut reed tiers embedding 3 mm cleanly into framing rails & dado bands
  const band1Y = 0.272;
  const band2Y = 0.772;
  const bandH = 0.022;
  const dadoPad = 0.009;
  if (flutedFront && detail) {
    const reeds = hd ? 56 : 22;
    const tiers: [number, number][] = [
      [plinthH + 0.04, band1Y - dadoPad + 0.003 - (plinthH + 0.04)],
      [band1Y + bandH + dadoPad - 0.003, band2Y - dadoPad + 0.003 - (band1Y + bandH + dadoPad - 0.003)],
      [band2Y + bandH + dadoPad - 0.003, 0.9 - (band2Y + bandH + dadoPad - 0.003)],
    ];
    for (const [yb, th] of tiers) {
      addFlutedTier(root, {
        halfW: halfW - 0.008,
        frontZ: frontZ - 0.008,
        rearZ: fluteEndZ - 0.004,
        cornerR: cornerR - 0.008,
        yBottom: yb,
        height: th,
        reeds,
        amplitude: 0.014,
        mat: m.woodLight,
      });
    }
  }

  // Smooth dark-walnut dado fillets above & below each satin-brass inlay ribbon (zero overlapping outer faces!)
  // Both terminate 14 mm inside the wider (halfW + 0.015) vertical pilasters — zero scalloping, zero stubs!
  if (detail) {
    for (const bandY of [band1Y, band2Y]) {
      for (const fy of [bandY - dadoPad, bandY + bandH]) {
        addSmoothUBand(root, {
          halfW: halfW + 0.0085,
          frontZ: frontZ + 0.0085,
          rearZ: fluteEndZ - 0.012,
          cornerR: cornerR + 0.0085,
          wallT: 0.0265,
          yBottom: fy,
          height: dadoPad,
          mat: m.woodDark,
          cornerSegs: cSegs,
        });
      }
      addSmoothUBand(root, {
        halfW: halfW + 0.01,
        frontZ: frontZ + 0.01,
        rearZ: fluteEndZ - 0.012,
        cornerR: cornerR + 0.01,
        wallT: 0.028,
        yBottom: bandY,
        height: bandH,
        mat: m.accent,
        cornerSegs: cSegs,
      });
    }
  }
}

function addMarbleCounterTop(root: T.Group, m: HotelMaterials, hd: boolean, riser: boolean): void {
  const halfW = 1.402;
  const frontZ = 0.538;
  const rearZ = -0.502;
  const cornerR = 0.422;
  const cSegs = hd ? 16 : 4;

  const riserStone = matteMaterial(new T.Color().copy(m.marble.color).multiplyScalar(0.92).getStyle(), 0.86);

  // Lower honed travertine cornice slab aligned cleanly to outer cheek thickness
  addSmoothUBand(root, {
    halfW,
    frontZ,
    rearZ,
    cornerR,
    wallT: 0.19,
    yBottom: 0.94,
    height: 0.046,
    mat: m.marble,
    cornerSegs: cSegs,
  });

  if (riser) {
    // Unified full-width honed travertine riser neck across front and return wing step faces (-0.225)
    addSmoothUBand(root, {
      halfW: halfW - 0.048,
      frontZ: frontZ - 0.048,
      rearZ: -0.225,
      cornerR: cornerR - 0.048,
      wallT: 0.142,
      yBottom: 0.986,
      height: 0.094,
      mat: riserStone,
      cornerSegs: cSegs,
    });
    // Staff-facing interior walnut backsplash strictly behind the marble wing step (-0.185) meeting upper cap
    addSmoothUBand(root, {
      halfW: halfW - 0.172,
      frontZ: frontZ - 0.172,
      rearZ: -0.185,
      cornerR: cornerR - 0.172,
      wallT: 0.044,
      yBottom: 0.77,
      height: 0.318,
      mat: m.primary,
      cornerSegs: cSegs,
    });
    // Overhanging upper honed travertine transaction counter slab extending past riser on all sides (-0.258)
    addSmoothUBand(root, {
      halfW: halfW - 0.02,
      frontZ: frontZ - 0.02,
      rearZ: -0.258,
      cornerR: cornerR - 0.02,
      wallT: 0.23,
      yBottom: 1.08,
      height: 0.058,
      mat: m.marble,
      cornerSegs: cSegs,
    });
  }
}

function addRearWorkstation(root: T.Group, m: HotelMaterials, hd: boolean, detail: boolean): void {
  const plinthH = 0.102;
  // Continuous full-depth staff worktop bridging flush into front apron (+0.38) & both side cheeks (±1.23)
  hBox(root, [0, 0.75, -0.06], [2.46, 0.048, 0.88], m.primary, hd, 0.008);
  // Wall-to-wall knee-well keyboard shelf embedded cleanly into both pedestal inner walls (±0.545)
  box(root, [0, 0.62, -0.15], [1.14, 0.03, 0.56], m.woodDark);

  // Near-flush worktop cable grommet offset cleanly left of monitor stanchion
  if (detail) {
    box(root, [-0.34, 0.775, 0.15], [0.22, 0.005, 0.056], m.accent);
    box(root, [-0.34, 0.778, 0.15], [0.18, 0.004, 0.036], m.metalDark);
  }

  // Under-counter pedestals resting dead-level at y = plinthH (0.102) on the unified C-plinth
  for (const s of [-1, 1]) {
    const px = s * 0.89;
    // Continuous base rail flush with outer pier bottom datum (y = 0.102..0.146)
    box(root, [px, plinthH + 0.022, -0.454], [0.69, 0.044, 0.052], m.woodDark);
    box(root, [px, (plinthH + 0.728) * 0.5, -0.08], [0.69, 0.728 - plinthH, 0.74], m.primary);
    hBox(root, [s * 0.875, 0.305, -0.462], [0.58, 0.37, 0.024], m.woodLight, hd, 0.007);
    if (detail) {
      const pull = hCyl(root, [s * 0.875, 0.415, -0.489], 0.007, 0.007, 0.16, m.accent, hd, 8, 5);
      pull.rotation.z = Math.PI / 2;
      for (const sx of [-0.072, 0.072]) {
        hCyl(root, [s * 0.875 + sx, 0.415, -0.476], 0.005, 0.005, 0.022, m.accent, hd, 6, 4).rotation.x = Math.PI / 2;
      }
    }
  }

  // Right upper static stationery drawer front
  hBox(root, [0.875, 0.605, -0.462], [0.58, 0.175, 0.024], m.woodLight, hd, 0.007);
  if (detail) {
    const rPull = hCyl(root, [0.875, 0.605, -0.489], 0.007, 0.007, 0.16, m.accent, hd, 8, 5);
    rPull.rotation.z = Math.PI / 2;
    for (const sx of [-0.072, 0.072]) {
      hCyl(root, [0.875 + sx, 0.605, -0.476], 0.005, 0.005, 0.022, m.accent, hd, 6, 4).rotation.x = Math.PI / 2;
    }
  }

  // Rigged sliding left upper staff KeyDrawer (-Z slide)
  const keyDrawer = group(root, 'KeyDrawer', [-0.875, 0.605, -0.462]);
  addDrawerUnit(keyDrawer, {
    width: 0.58,
    height: 0.175,
    depth: 0.48,
    frontDir: -1,
    bodyMat: m.woodDark,
    frontMat: m.woodLight,
    pullMat: m.accent,
    hd,
    detail,
  });
  mergeStaticParts(keyDrawer, { tone: 0.2, seed: 102 });

  // Low-profile staff reception monitor stanchion & matte dark-slate rear casing (lowered 3 cm for sleek profile)
  const monX = 0.06;
  const monZ = 0.04;
  hBox(root, [monX, 0.785, monZ], [0.21, 0.022, 0.14], m.accent, hd, 0.005);
  hCyl(root, [monX, 0.855, monZ + 0.014], 0.015, 0.019, 0.13, m.accent, hd, 10, 6);

  const screenPivot = createHingeOnFrame(root, 'CheckInScreen', localFrame({ x: monX, y: 0.925, z: monZ + 0.014 }), {
    axis: 'x',
    range: [-22, 22],
  }).group;
  hBox(screenPivot, [0, 0.135, -0.02], [0.56, 0.34, 0.024], m.metalDark, hd, 0.008);
  box(screenPivot, [0, 0.135, -0.035], [0.525, 0.305, 0.006], m.chrome);
  hBox(screenPivot, [0, 0.095, -0.004], [0.12, 0.1, 0.018], m.metalDark, hd, 0.004);
  mergeStaticParts(screenPivot, { tone: 0.15, seed: 103 });
}

function addGuestAccessories(root: T.Group, m: HotelMaterials, hd: boolean, detail: boolean, riser: boolean): void {
  const topY = riser ? 1.138 : 0.986;
  const zPos = riser ? 0.4 : 0.42;
  const darkFolioMat = matteMaterial('#251d19', 0.84);
  const acc = group(root, 'DeskAccessories', [0, topY, 0]);
  addTableBell(acc, [-0.56, 0, zPos], 1.1, m, hd);
  // Centered charcoal-espresso leather folio with generous front & rear travertine margins
  hBox(acc, [-0.14, 0.013, zPos], [0.3, 0.024, 0.175], darkFolioMat, hd, 0.005);
  if (detail) {
    box(acc, [-0.278, 0.014, zPos], [0.02, 0.026, 0.177], m.metalDark);
    box(acc, [-0.14, 0.027, zPos + 0.048], [0.1, 0.004, 0.014], m.accent);
    const standX = 0.54;
    hBox(acc, [standX, 0.01, zPos], [0.1, 0.024, 0.072], m.accent, hd, 0.005);
    hCyl(acc, [standX - 0.012, 0.028, zPos], 0.015, 0.019, 0.018, m.accent, hd, 10, 6);
    const pen = hCyl(acc, [standX + 0.02, 0.055, zPos], 0.005, 0.006, 0.102, m.metalDark, hd, 8, 5);
    pen.rotation.z = -0.84;
    const nib = hCyl(acc, [standX - 0.003, 0.036, zPos], 0.006, 0.007, 0.022, m.accent, hd, 8, 5);
    nib.rotation.z = -0.84;
  }
  mergeStaticParts(acc, { tone: 0.2, seed: 104 });
}

export function buildCurvedReceptionDesk(root: T.Group, p: Finish, detail: boolean, rawParams?: ModelParamValues): void {
  const meta = hotelLobbyMeta.find(item => item.id === 'curved-reception-desk');
  const resolved = resolveModelParams(meta?.params, rawParams);
  const colorwayId = String(resolved.colorway ?? 'grand-heritage');
  const flutedFront = resolved.flutedFront !== false;
  const transactionRiser = resolved.transactionRiser !== false;
  const tone = Number(resolved.tone ?? 0.32);
  const hd = p.hd;

  const m = hotelMaterials(p, colorwayId, meta?.primary ?? '#4e3525', meta?.accent ?? '#a88a50', true);

  addDeskCarcass(root, m, hd, detail, flutedFront);
  addMarbleCounterTop(root, m, hd, transactionRiser);
  addRearWorkstation(root, m, hd, detail);
  addGuestAccessories(root, m, hd, detail, transactionRiser);

  finalizeHotelModel(root, ['KeyDrawer', 'CheckInScreen', 'DeskAccessories'], tone, 101);

  root.animations = [
    makeClip(root, 'Front Desk Check-In', 3.4, [
      { node: 'KeyDrawer', prop: 'position', axis: 'z', values: [0, -0.22, -0.22, 0] },
      { node: 'CheckInScreen', prop: 'rotation', axis: 'x', values: [0, -14, 10, 0] },
    ]),
    makeClip(root, 'Screen Tilt', 2.4, [
      { node: 'CheckInScreen', prop: 'rotation', axis: 'x', values: [0, -18, 18, 0] },
    ]),
  ];
}
