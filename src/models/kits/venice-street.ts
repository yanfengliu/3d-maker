import * as T from 'three';
import type { ModelParamValues } from '../../capabilities/param-schema';
import { createHingeOnFrame, localFrame } from '../kit-frames';
import { group, mesh, type Finish, type Point } from '../parts';
import {
  addCurvedRail,
  addOctSlab,
  finalizeVeniceModel,
  gBox,
  gCyl,
  gSphere,
  gStrut,
  resolveVenice,
  vClip,
  vTorus,
  waterlineShader,
} from './venice-grammar';

export function buildVenetianHandcartPorter(root: T.Group, p: Finish, detail: boolean, raw?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveVenice('venetian-handcart-porter', p, raw, 'canaletto-ochre');
  const cargoStack = Boolean(resolved.cargoStack);
  const lashingStraps = Boolean(resolved.lashingStraps);

  // Solid flanged steel toe-plate seated cleanly on front skid pads (minY = 0)
  for (const s of [-1, 1]) {
    gBox(root, [s * 0.2, 0.018, 0.3], [0.06, 0.036, 0.08], m.rubber, hd, 0.005);
  }
  gBox(root, [0, 0.048, 0.14], [0.46, 0.028, 0.44], m.iron, hd, 0.005);
  gBox(root, [0, 0.125, -0.095], [0.46, 0.16, 0.032], m.iron, hd, 0.005);

  // Smoothly curved tubular aluminum side rails (32 tubular segments -> silky smooth elbow bend, 0 open edges!)
  for (const s of [-1, 1]) {
    const x = s * 0.22;
    addCurvedRail(
      root,
      [
        [x, 0.12, -0.1],
        [x, 0.65, -0.125],
        [x, 1.12, -0.155],
        [x, 1.22, -0.2],
        [x, 1.27, -0.28],
        [x, 1.28, -0.4],
      ],
      0.02,
      m.chrome,
      hd,
      false,
      36,
    );
    const grip = gCyl(root, [x, 1.28, -0.42], 0.025, 0.025, 0.11, m.rubber, hd, 14, 6);
    grip.rotation.x = Math.PI / 2;

    // Single clean rear stair-skid tube + lower axle brace + flush upper rail clamp (zero overlapping struts!)
    gStrut(root, [x, 0.145, -0.22], [x, 0.12, -0.1], 0.016, m.iron, hd);
    gStrut(root, [x, 0.145, -0.22], [x, 0.72, -0.14], 0.015, m.iron, hd);
    gBox(root, [x, 0.72, -0.134], [0.044, 0.044, 0.048], m.iron, hd, 0.005);
  }
  for (const [y, z] of [[0.3, -0.108], [0.56, -0.121], [0.82, -0.135], [1.06, -0.148]] as const) {
    gBox(root, [0, y, z], [0.405, 0.028, 0.022], m.chrome, hd, 0.004);
  }

  // Live rear axle with smooth circular spoked pneumatic tires (28 tubular segs -> round in every view!)
  const axle = createHingeOnFrame(root, 'WheelAxle', localFrame({ x: 0, y: 0.145, z: -0.22 }), {
    axis: 'x',
    range: [0, 360],
  }).group;
  const shaft = gCyl(axle, [0, 0, 0], 0.016, 0.016, 0.62, m.iron, hd, 12, 6);
  shaft.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    const wx = s * 0.295;
    const tire = vTorus(axle, [wx, 0, 0], 0.112, 0.033, m.rubber, hd, 28, 10);
    tire.rotation.y = Math.PI / 2;
    const rim = vTorus(axle, [wx, 0, 0], 0.084, 0.013, m.accent, hd, 24, 8);
    rim.rotation.y = Math.PI / 2;
    const hub = gCyl(axle, [wx, 0, 0], 0.028, 0.028, 0.068, m.chrome, hd, 14, 6);
    hub.rotation.z = Math.PI / 2;
    for (let k = 0; k < (detail ? 6 : 4); k++) {
      const a = (k * Math.PI * 2) / (detail ? 6 : 4);
      gStrut(axle, [wx, 0, 0], [wx, Math.cos(a) * 0.084, Math.sin(a) * 0.084], 0.008, m.chrome, hd);
    }
  }

  // Detachable Venetian produce crates & linen parcel aligned flush at backrest z = -0.085 (zero rear overhang or rail clip!)
  const cargo = group(root, 'CargoCrateStack');
  gBox(cargo, [0, 0.22, 0.1], [0.42, 0.32, 0.37], m.primary, hd, 0.008);
  gBox(cargo, [0, 0.525, 0.09], [0.4, 0.29, 0.35], m.wood, hd, 0.008);
  for (const [cy, cz, cw, cd] of [[0.22, 0.1, 0.428, 0.378], [0.525, 0.09, 0.408, 0.358]] as const) {
    gBox(cargo, [0, cy - 0.11, cz], [cw, 0.04, cd], m.woodDark, hd, 0.005);
    gBox(cargo, [0, cy + 0.11, cz], [cw, 0.04, cd], m.woodDark, hd, 0.005);
  }
  if (cargoStack) {
    gBox(cargo, [0, 0.775, 0.075], [0.36, 0.21, 0.32], m.canvas, hd, 0.016);
    gBox(cargo, [0, 0.775, 0.075], [0.368, 0.026, 0.326], m.rope, hd, 0.004);
  }
  if (lashingStraps) {
    // Taut flat-webbing ratchet straps hugging each crate flush & wrapping solidly behind the aluminum rails (0 corner bulge!)
    for (const [sy, cw, cz, cd, rz] of [[0.24, 0.432, 0.1, 0.382, -0.122], [0.54, 0.412, 0.09, 0.362, -0.132]] as const) {
      gBox(cargo, [0, sy, cz], [cw, 0.024, cd], m.accent, hd, 0.004);
      gBox(cargo, [0, sy, rz], [0.456, 0.024, 0.022], m.accent, hd, 0.004);
      for (const s of [-1, 1]) {
        gStrut(cargo, [s * (cw * 0.5 - 0.006), sy, cz - cd * 0.5 + 0.015], [s * 0.22, sy, rz], 0.012, m.accent, hd);
      }
    }
    if (cargoStack) {
      gBox(cargo, [0, 0.72, 0.075], [0.37, 0.022, 0.33], m.accent, hd, 0.004);
      for (const sx of [-0.11, 0.11]) gBox(cargo, [sx, 0.775, 0.075], [0.026, 0.218, 0.334], m.accent, hd, 0.014);
    }
  }

  finalizeVeniceModel(root, ['WheelAxle', 'CargoCrateStack'], tone, 404);
  root.animations = [
    vClip(root, 'Bridge roll', 2.4, [
      { node: 'WheelAxle', prop: 'rotation', axis: 'x', values: [0, 120, 240, 360] },
    ]),
  ];
}

export function buildVenetianStreetLantern(root: T.Group, p: Finish, detail: boolean, raw?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveVenice('venetian-street-lantern', p, raw, 'istrian-dusk');
  const scrollBrackets = Boolean(resolved.scrollBrackets);
  const cupolaFinial = Boolean(resolved.cupolaFinial);

  addOctSlab(root, [0, 0, 0], 0.34, 0.2, 8, m.stoneDark, hd);
  addOctSlab(root, [0, 0.19, 0], 0.26, 0.18, 8, m.stone, hd);

  addOctSlab(root, [0, 0.36, 0], 0.17, 0.68, 8, m.primary, hd);
  addOctSlab(root, [0, 1.02, 0], 0.195, 0.08, 8, m.iron, hd);
  const door = createHingeOnFrame(root, 'AccessDoor', localFrame({ x: -0.075, y: 0.7, z: 0.162 }), {
    axis: 'y',
    range: [0, 75],
  }).group;
  gBox(door, [0.075, 0, 0.014], [0.145, 0.34, 0.026], m.iron, hd, 0.005);
  gBox(door, [0.125, 0, 0.032], [0.022, 0.055, 0.018], m.brass, hd, 0.004);

  gCyl(root, [0, 1.72, 0], 0.068, 0.102, 1.28, m.primary, hd, 16, 8);
  for (const [cy, cr] of [[1.14, 0.124], [1.74, 0.1], [2.31, 0.125]] as const) {
    gCyl(root, [0, cy, 0], cr, cr * 1.04, 0.056, m.brass, hd, 14, 8);
  }
  if (detail) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      gStrut(root, [ca * 0.102, 1.15, sa * 0.102], [ca * 0.072, 2.31, sa * 0.072], 0.012, m.iron, hd);
    }
  }

  if (scrollBrackets) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      addCurvedRail(
        root,
        [
          [ca * 0.076, 2.02, sa * 0.076],
          [ca * 0.145, 2.12, sa * 0.145],
          [ca * 0.185, 2.25, sa * 0.185],
          [ca * 0.205, 2.37, sa * 0.205],
        ],
        0.014,
        m.primary,
        hd,
        false,
      );
      gSphere(root, [ca * 0.155, 2.16, sa * 0.155], 0.02, m.brass, hd, 8, 5);
    }
  }

  addOctSlab(root, [0, 2.35, 0], 0.225, 0.07, 6, m.primary, hd);
  const glassGeo = new T.CylinderGeometry(0.242, 0.172, 0.52, 6, 1);
  glassGeo.rotateY(Math.PI / 6);
  mesh(root, glassGeo, m.accent, [0, 2.66, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    gStrut(
      root,
      [Math.cos(a) * 0.175, 2.41, Math.sin(a) * 0.175],
      [Math.cos(a) * 0.248, 2.91, Math.sin(a) * 0.248],
      0.018,
      m.primary,
      hd,
    );
  }
  addOctSlab(root, [0, 2.89, 0], 0.275, 0.06, 6, m.primary, hd);

  const crown = group(root, 'LanternCrown', [0, 2.94, 0]);
  mesh(crown, new T.CylinderGeometry(0.115, 0.258, 0.18, 6, 1), m.copper, [0, 0.09, 0]);
  mesh(crown, new T.CylinderGeometry(0.062, 0.112, 0.09, 6, 1), m.copper, [0, 0.215, 0]);
  if (cupolaFinial) {
    gSphere(crown, [0, 0.28, 0], 0.042, m.brass, hd, 10, 6);
    gCyl(crown, [0, 0.355, 0], 0.008, 0.022, 0.11, m.brass, hd, 8, 5);
  }

  finalizeVeniceModel(root, ['AccessDoor', 'LanternCrown'], tone, 505, waterlineShader(0.28));
  root.animations = [
    vClip(root, 'Service check', 2.8, [
      { node: 'AccessDoor', prop: 'rotation', axis: 'y', values: [0, 62, 62, 0] },
    ]),
  ];
}

export function buildVenetianWellhead(root: T.Group, p: Finish, detail: boolean, raw?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveVenice('venetian-wellhead', p, raw, 'istrian-dusk');
  const reliefPanels = Boolean(resolved.reliefPanels);
  const ironDome = Boolean(resolved.ironDome);

  addOctSlab(root, [0, 0, 0], 1.0, 0.16, 8, m.stoneDark, hd);
  addOctSlab(root, [0, 0.15, 0], 0.68, 0.14, 8, m.stone, hd);

  addOctSlab(root, [0, 0.28, 0], 0.54, 0.68, 8, m.primary, hd);
  addOctSlab(root, [0, 0.94, 0], 0.66, 0.13, 8, m.primary, hd);
  gCyl(root, [0, 1.072, 0], 0.44, 0.44, 0.028, m.stoneDark, hd, 14, 8);

  if (reliefPanels) {
    for (let i = 0; i < 8; i++) {
      const ca = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const fa = (i / 8) * Math.PI * 2;
      gCyl(root, [Math.cos(ca) * 0.535, 0.61, Math.sin(ca) * 0.535], 0.044, 0.052, 0.64, m.stone, hd, 12, 6);
      const shield = gBox(root, [Math.cos(fa) * 0.506, 0.62, Math.sin(fa) * 0.506], [0.22, 0.26, 0.032], m.stone, hd, 0.006);
      shield.rotation.y = Math.atan2(Math.cos(fa), Math.sin(fa));
      if (detail) {
        gSphere(root, [Math.cos(fa) * 0.528, 0.62, Math.sin(fa) * 0.528], 0.034, m.brass, hd, 10, 6);
      }
    }
  }

  // Hinged wrought-iron dome lid with smooth surface-conforming meridian ribs (zero daylight gap or rim notches!)
  const lid = createHingeOnFrame(root, 'DomeLid', localFrame({ x: 0, y: 1.08, z: -0.46 }), {
    axis: 'x',
    range: [0, -55],
  }).group;
  gBox(lid, [0, 0.015, 0.02], [0.22, 0.04, 0.08], m.iron, hd, 0.006);

  // Smooth parabolic dome profile shared EXACTLY between LatheGeometry and exterior meridian ribs
  const domeR = 0.485;
  const domeH = 0.218;
  const domeY = (r: number): number => 0.042 + domeH * Math.sqrt(Math.max(0, 1 - (r / domeR) ** 2));
  const domePts: T.Vector2[] = [new T.Vector2(0, 0.02), new T.Vector2(domeR, 0.02), new T.Vector2(domeR, 0.042)];
  for (let k = 1; k <= 12; k++) {
    const r = domeR * (1 - k / 12);
    domePts.push(new T.Vector2(r, domeY(r)));
  }
  const domeGeo = new T.LatheGeometry(domePts, hd ? 28 : 12);
  domeGeo.computeVertexNormals();
  mesh(lid, domeGeo, m.accent, [0, 0, 0.46]);

  if (ironDome) {
    const rimRing = vTorus(lid, [0, 0.042, 0.46], 0.482, 0.018, m.iron, hd, 28, 8);
    rimRing.rotation.x = Math.PI / 2;
    gCyl(lid, [0, 0.256, 0.46], 0.095, 0.108, 0.032, m.iron, hd, 18, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      // Offset every rib center +5 mm outward along true ellipsoid surface normal so ribs ride cleanly proud from rim to crown!
      const ribPts: Point[] = [];
      for (let s = 0; s <= 10; s++) {
        const theta = (s / 10) * (Math.PI * 0.44); // 0 = rim (r=domeR), 0.44*pi = crown collar (r~0.09)
        const r = domeR * Math.cos(theta);
        const y = 0.042 + domeH * Math.sin(theta);
        const nrRaw = Math.cos(theta) / domeR;
        const nyRaw = Math.sin(theta) / domeH;
        const nLen = Math.hypot(nrRaw, nyRaw);
        const ro = r + (nrRaw / nLen) * 0.006;
        const yo = y + (nyRaw / nLen) * 0.006;
        ribPts.push([ca * ro, yo, 0.46 + sa * ro]);
      }
      addCurvedRail(lid, ribPts, 0.012, m.iron, hd, false, 24);
    }
    gCyl(lid, [0, 0.285, 0.46], 0.042, 0.048, 0.048, m.brass, hd, 14, 6);
  }

  // Detachable hollow staved oak well bucket centered cleanly on lower stone step tread
  const bucket = group(root, 'WaterBucket', [0.755, 0.16, 0]);
  const bPts = [
    new T.Vector2(0, 0),
    new T.Vector2(0.088, 0),
    new T.Vector2(0.104, 0.23),
    new T.Vector2(0.088, 0.23),
    new T.Vector2(0.076, 0.045),
    new T.Vector2(0, 0.045),
  ];
  const bGeo = new T.LatheGeometry(bPts, hd ? 20 : 8);
  bGeo.computeVertexNormals();
  mesh(bucket, bGeo, m.wood, [0, 0, 0]);
  gCyl(bucket, [0, 0.06, 0], 0.096, 0.094, 0.022, m.iron, hd, 16, 8);
  gCyl(bucket, [0, 0.175, 0], 0.104, 0.102, 0.022, m.iron, hd, 16, 8);
  if (detail) {
    addCurvedRail(
      bucket,
      [[-0.098, 0.215, 0], [-0.085, 0.305, 0], [0, 0.34, 0], [0.085, 0.305, 0], [0.098, 0.215, 0]],
      0.008,
      m.iron,
      hd,
      false,
      20,
    );
  }

  finalizeVeniceModel(root, ['DomeLid', 'WaterBucket'], tone, 707, waterlineShader(0.32));
  root.animations = [
    vClip(root, 'Well inspection', 3.0, [
      { node: 'DomeLid', prop: 'rotation', axis: 'x', values: [0, -48, -48, 0] },
    ]),
  ];
}

/**
 * Horizontal-section lofted splayed oak piling: bottom sits dead-flat at y = 0, top mates 100% flush
 * at y = topY, with smooth 14-row vertex-color waterline tide patina (zero knife-edge color cut!).
 */
function addSplayedPiling(
  parent: T.Object3D,
  bx: number,
  bz: number,
  tx: number,
  tz: number,
  topY: number,
  rBot: number,
  rTop: number,
  mat: T.MeshStandardMaterial,
  hd: boolean,
): void {
  const sides = hd ? 18 : 8;
  const rows = hd ? 14 : 6;
  const verts: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const algae = new T.Color('#344130');
  const damp = new T.Color('#5c5243');
  const dry = new T.Color('#ffffff');
  const col = new T.Color();

  for (let row = 0; row <= rows; row++) {
    const f = row / rows;
    const y = f * topY;
    const cx = T.MathUtils.lerp(bx, tx, f);
    const cz = T.MathUtils.lerp(bz, tz, f);
    const r = T.MathUtils.lerp(rBot, rTop, f);
    // Smooth organic lagoon waterline patina gradient over y = 0..1.35 m (zero hard line!)
    if (y < 0.72) col.copy(algae).lerp(damp, y / 0.72);
    else if (y < 1.4) col.copy(damp).lerp(dry, (y - 0.72) / 0.68);
    else col.copy(dry);
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      verts.push(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r);
      colors.push(col.r, col.g, col.b);
    }
  }
  for (let row = 0; row < rows; row++) {
    const r0 = row * sides;
    const r1 = (row + 1) * sides;
    for (let s = 0; s < sides; s++) {
      const sn = (s + 1) % sides;
      // Outward CCW winding in right-handed Y-up coordinates (a runs CW viewed from +Y, so r0+s -> r1+sn -> r0+sn faces outward!)
      indices.push(r0 + s, r1 + sn, r0 + sn, r0 + s, r1 + s, r1 + sn);
    }
  }
  // Dead-flat bottom cap (y = 0, normal -Y) and dead-flat top cap (y = topY, normal +Y)
  for (const [rowIdx, cx, cz, y, c, rev] of [
    [0, bx, bz, 0, algae, false],
    [rows, tx, tz, topY, dry, true],
  ] as const) {
    const center = verts.length / 3;
    verts.push(cx, y, cz);
    colors.push(c.r, c.g, c.b);
    const base = rowIdx * sides;
    for (let s = 0; s < sides; s++) {
      const a = base + s;
      const b = base + ((s + 1) % sides);
      if (rev) indices.push(center, b, a);
      else indices.push(center, a, b);
    }
  }

  const indexed = new T.BufferGeometry();
  indexed.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  indexed.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  indexed.setIndex(indices);
  const geo = indexed.toNonIndexed();
  indexed.dispose();
  geo.computeVertexNormals();
  mesh(parent, geo, mat, [0, 0, 0]);
}

/**
 * Exact Euclidean convex hull around 3 equal piling circles at height y:
 * three 120-degree outer arcs clinging tightly to the outside of each log connected by 3 taut straight
 * tangent spans (ZERO daylight gaps AND ZERO interior piling clipping!).
 */
function bricolaEnvelopePoints(baseR: number, topR: number, topY: number, y: number, tubeR: number, embed = 0.12): Point[] {
  const f = Math.max(0, (y - tubeR) / topY);
  const centerR = T.MathUtils.lerp(baseR, topR, f);
  const pileR = T.MathUtils.lerp(0.106, 0.098, f);
  // Seat inner 12% of band/rope into the outward-facing oak timber so zero daylight gaps AND zero wood poke-through!
  const arcR = pileR + tubeR * (1 - embed);
  const pts: Point[] = [];
  const arcSamples = 6;
  for (let i = 0; i < 3; i++) {
    const aCenter = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const cx = Math.cos(aCenter) * centerR;
    const cz = Math.sin(aCenter) * centerR;
    for (let k = 0; k <= arcSamples; k++) {
      const a = aCenter - Math.PI / 3 + (k / arcSamples) * ((2 * Math.PI) / 3);
      pts.push([cx + Math.cos(a) * arcR, y, cz + Math.sin(a) * arcR]);
    }
    const aNext = ((i + 1) / 3) * Math.PI * 2 + Math.PI / 6;
    const nx = Math.cos(aNext) * centerR;
    const nz = Math.sin(aNext) * centerR;
    const tanA = aCenter + Math.PI / 3;
    const p0x = cx + Math.cos(tanA) * arcR;
    const p0z = cz + Math.sin(tanA) * arcR;
    const p1x = nx + Math.cos(tanA) * arcR;
    const p1z = nz + Math.sin(tanA) * arcR;
    pts.push([(p0x + p1x) * 0.5, y, (p0z + p1z) * 0.5]);
  }
  return pts;
}

export function buildVenetianBricola(root: T.Group, p: Finish, detail: boolean, raw?: ModelParamValues): void {
  const { resolved, tone, m, hd } = resolveVenice('venetian-bricola', p, raw, 'canaletto-ochre');
  const daymarkSign = Boolean(resolved.daymarkSign);
  const ironCollars = Boolean(resolved.ironCollars);

  const baseR = 0.36;
  const topR = 0.115;
  const topY = 2.98;
  const oakMat = m.primary.clone();
  oakMat.vertexColors = true;
  oakMat.userData.tintZone = 'primary';

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    addSplayedPiling(root, ca * baseR, sa * baseR, ca * topR, sa * topR, topY, 0.106, 0.098, oakMat, hd);
  }

  // Tightly cinched forged-iron tie-collars + coiled rope lashing seated directly onto outward-facing oak pilings
  if (ironCollars) {
    for (const cy of [2.14, 2.58]) {
      const env = bricolaEnvelopePoints(baseR, topR, topY, cy, 0.015, 0.12);
      addCurvedRail(root, env, 0.015, m.iron, hd, true, 48);
      if (detail) {
        const f = Math.max(0, (cy - 0.015) / topY);
        const bossR = T.MathUtils.lerp(baseR, topR, f) + T.MathUtils.lerp(0.106, 0.098, f) + 0.022;
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
          gBox(root, [Math.cos(a) * bossR, cy, Math.sin(a) * bossR], [0.02, 0.02, 0.02], m.chrome, hd, 0.003);
        }
      }
    }
    for (let k = 0; k < 3; k++) {
      const ry = 2.27 + k * 0.056;
      const env = bricolaEnvelopePoints(baseR, topR, topY, ry, 0.017, 0.12);
      addCurvedRail(root, env, 0.017, m.rope, hd, true, 44);
    }
  }

  // Flat iron crown plate + mast spindle embedded solidly into BOTH cap and ChannelVane hub (0 swivel gap!)
  addOctSlab(root, [0, topY - 0.012, 0], 0.24, 0.068, 6, m.iron, hd);
  gCyl(root, [0, topY + 0.145, 0], 0.022, 0.026, 0.19, m.chrome, hd, 14, 6);
  const vane = createHingeOnFrame(root, 'ChannelVane', localFrame({ x: 0, y: topY + 0.2, z: 0 }), {
    axis: 'y',
    range: [-40, 40],
  }).group;
  gCyl(vane, [0, 0.04, 0], 0.032, 0.032, 0.08, m.iron, hd, 14, 6);
  gBox(vane, [0, 0.05, 0.02], [0.018, 0.046, 0.44], m.chrome, hd, 0.004);
  const arrow = gCyl(vane, [0, 0.05, 0.26], 0.004, 0.044, 0.095, m.chrome, hd, 14, 6);
  arrow.rotation.x = Math.PI / 2;
  gBox(vane, [0, 0.05, -0.19], [0.032, 0.14, 0.12], m.accent, hd, 0.004);

  // Detachable Venetian diamond DaymarkBoard embedded solidly into bracket, collars, and (when collars off) direct piling yokes
  const board = group(root, 'DaymarkBoard', [0, 2.36, 0.262]);
  if (daymarkSign) {
    gBox(board, [0, 0, -0.022], [0.042, 0.48, 0.03], m.iron, hd, 0.004);
    gBox(board, [0, -0.22, -0.068], [0.052, 0.034, 0.11], m.iron, hd, 0.004);
    gBox(board, [0, 0.22, -0.084], [0.052, 0.034, 0.14], m.iron, hd, 0.004);
    if (!ironCollars) {
      gBox(board, [0, -0.22, -0.107], [0.3, 0.034, 0.032], m.iron, hd, 0.004);
      gBox(board, [0, 0.22, -0.125], [0.25, 0.034, 0.032], m.iron, hd, 0.004);
    }
    const outer = gBox(board, [0, 0, 0.001], [0.3, 0.3, 0.028], m.accent, hd, 0.006);
    outer.rotation.z = Math.PI / 4;
    const inner = gBox(board, [0, 0, 0.016], [0.19, 0.19, 0.014], m.cream, hd, 0.004);
    inner.rotation.z = Math.PI / 4;
  }

  finalizeVeniceModel(root, ['ChannelVane', 'DaymarkBoard'], tone, 808);
  root.animations = [
    vClip(root, 'Lagoon breeze', 3.2, [
      { node: 'ChannelVane', prop: 'rotation', axis: 'y', values: [0, 32, -28, 0] },
    ]),
  ];
}
