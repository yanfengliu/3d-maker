import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from 'three';
import { describe, expect, it } from 'vitest';
import type { Recipe } from '../../data/recipe';
import { auditModelCraft } from '../craft-invariants';
import { upwardBlendShader } from '../kit-materials';
import { finishes, group } from '../parts';
import {
  addBlossomCluster,
  addFoliageCluster,
  addGnarledTrunk,
  addGrassTuft,
  addLeafFrond,
  addSoilMound,
  addVineSpiral,
  addWaterDisc,
} from './garden-botanical';
import {
  GARDEN_COLORWAYS,
  addCurvedTube,
  addPitchedShingleRoof,
  addPotShell,
  addSlattedPanel,
  addSpokedWheel,
  addStonePlinth,
  addTrellisLattice,
  finalizeGardenModel,
  gBox,
  gCone,
  gCyl,
  gDet,
  gRig,
  gSphere,
  gStrut,
  gTorus,
  gardenColorwayParam,
  gardenMaterials,
  gardenToggleParam,
  gardenToneParam,
  makeGardenClip,
  type GardenMaterials,
} from './garden-grammar';

const SELF_DIR = dirname(fileURLToPath(import.meta.url));

function makeMats(
  overrides: { primary?: string; accent?: string } = {},
  colorwayId = 'english-cottage',
  defaultPrimary = '#8a6345',
  defaultAccent = '#9e6b43',
  accentMetallic = false,
): GardenMaterials {
  const recipe: Recipe = {
    version: 1,
    template: 'rover',
    name: 'Garden Kit Test',
    primary: overrides.primary ?? defaultPrimary,
    accent: overrides.accent ?? defaultAccent,
    scale: 1,
    proportion: 1,
    detail: true,
    quality: 'standard',
  };
  return gardenMaterials(finishes(recipe), colorwayId, defaultPrimary, defaultAccent, accentMetallic);
}

function countTriangles(root: T.Object3D): number {
  let tris = 0;
  root.traverse(obj => {
    if (!(obj instanceof T.Mesh)) return;
    const geo = obj.geometry as T.BufferGeometry;
    const count = geo.index?.count ?? geo.getAttribute('position').count;
    tris += count / 3;
  });
  return Math.round(tris);
}

function totalSignedVolume(root: T.Object3D): number {
  root.updateMatrixWorld(true);
  const a = new T.Vector3();
  const b = new T.Vector3();
  const c = new T.Vector3();
  const cross = new T.Vector3();
  let vol = 0;
  root.traverse(obj => {
    if (!(obj instanceof T.Mesh)) return;
    const geo = obj.geometry as T.BufferGeometry;
    const pos = geo.getAttribute('position') as T.BufferAttribute | undefined;
    if (!pos) return;
    const idx = geo.index;
    const flip = obj.matrixWorld.determinant() < 0;
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i += 3) {
      const i0 = idx ? idx.getX(i) : i;
      const i1 = idx ? idx.getX(i + (flip ? 2 : 1)) : i + (flip ? 2 : 1);
      const i2 = idx ? idx.getX(i + (flip ? 1 : 2)) : i + (flip ? 1 : 2);
      a.fromBufferAttribute(pos, i0).applyMatrix4(obj.matrixWorld);
      b.fromBufferAttribute(pos, i1).applyMatrix4(obj.matrixWorld);
      c.fromBufferAttribute(pos, i2).applyMatrix4(obj.matrixWorld);
      vol += a.dot(cross.crossVectors(b, c)) / 6;
    }
  });
  return vol;
}

function assertCleanCraft(root: T.Object3D, expectPositiveVolume = false): void {
  const audit = auditModelCraft(root);
  expect(audit.meshCount).toBeGreaterThan(0);
  expect(audit.nonFiniteVertices).toBe(0);
  expect(audit.doubleSidedMeshes).toEqual([]);
  expect(audit.materialIssues).toEqual([]);
  expect(audit.floatingComponents).toEqual([]);
  expect(audit.exposedZFightPairs).toEqual([]);
  expect(audit.bottomToTopRatio).toBeGreaterThanOrEqual(0.55);
  expect(audit.backToFrontRatio).toBeGreaterThanOrEqual(0.55);
  expect(audit.leftRightBalance).toBeGreaterThanOrEqual(0.45);
  if (expectPositiveVolume) expect(totalSignedVolume(root)).toBeGreaterThan(0);
}

describe('garden-palette colorways, PBR discipline, and param specs', () => {
  it('defines all 4 curated garden colorways and all 18 GardenMaterials with FrontSide matte/hardware PBR', () => {
    expect(Object.keys(GARDEN_COLORWAYS)).toEqual([
      'english-cottage',
      'mediterranean-terracotta',
      'zen-stone',
      'botanical-conservatory',
    ]);

    for (const cwId of Object.keys(GARDEN_COLORWAYS)) {
      const m = makeMats({}, cwId);
      const allMats = Object.values(m) as T.MeshStandardMaterial[];
      expect(allMats).toHaveLength(18);
      for (const mat of allMats) {
        expect(mat.side).toBe(T.FrontSide);
        expect(mat.roughness).toBeGreaterThanOrEqual(0);
        expect(mat.roughness).toBeLessThanOrEqual(1);
      }
      expect(m.primary.userData.tintZone).toBe('primary');
      expect(m.accent.userData.tintZone).toBe('accent');
      expect(m.cedar.roughness).toBeGreaterThanOrEqual(0.84);
      expect(m.stone.metalness).toBe(0);
      expect(m.iron.metalness).toBeGreaterThanOrEqual(0.35);
      expect(m.glass.transparent).toBe(true);
      expect(m.water.transparent).toBe(true);
      expect(m.glow.emissive.getHex()).not.toBe(0);
    }
  });

  it('switches colorways when default hexes match and preserves live recipe.primary / recipe.accent overrides', () => {
    const preset = makeMats({}, 'zen-stone', '#8a6345', '#9e6b43');
    expect(`#${preset.primary.color.getHexString()}`).toBe(GARDEN_COLORWAYS['zen-stone']?.primary);
    expect(`#${preset.accent.color.getHexString()}`).toBe(GARDEN_COLORWAYS['zen-stone']?.accent);

    const custom = makeMats({ primary: '#ed5a19', accent: '#b6e623' }, 'zen-stone', '#8a6345', '#9e6b43', true);
    expect(`#${custom.primary.color.getHexString()}`).toBe('#ed5a19');
    expect(`#${custom.accent.color.getHexString()}`).toBe('#b6e623');
    expect(custom.accent.metalness).toBeGreaterThanOrEqual(0.4);

    const cwParam = gardenColorwayParam('zen-stone');
    expect(cwParam.type).toBe('choice');
    expect(cwParam.default).toBe('zen-stone');
    expect(gardenToneParam.type).toBe('range');
    const toggle = gardenToggleParam('trellis', 'Back trellis', true, 'Toggle climbing trellis');
    expect(toggle.type).toBe('toggle');
  });
});

describe('garden-palette primitives', () => {
  const cases: readonly [string, (root: T.Group, m: GardenMaterials, hd: boolean) => void][] = [
    ['gBox', (r, m, hd) => { gBox(r, [0, 0.25, 0], [0.6, 0.5, 0.4], m.cedar, hd); }],
    ['gCyl', (r, m, hd) => { gCyl(r, [0, 0.3, 0], 0.18, 0.22, 0.6, m.terracotta, hd); }],
    ['gSphere', (r, m, hd) => { gSphere(r, [0, 0.25, 0], [0.5, 0.42, 0.5], m.foliage, hd); }],
    ['gStrut', (r, m, hd) => { gStrut(r, [0, 0, 0], [0.2, 0.6, 0.1], 0.03, m.iron, hd); }],
    ['gCone', (r, m, hd) => { gCone(r, [0, 0.3, 0], 0.24, 0.6, m.copper, hd); }],
    ['gTorus', (r, m, hd) => { gTorus(r, [0, 0.3, 0], 0.26, 0.04, m.brass, hd); }],
  ];

  it.each(cases)('%s builds watertight FrontSide geometry with HD > 2x standard triangles', (_label, build) => {
    const m = makeMats();
    const std = new T.Group();
    const hd = new T.Group();
    build(std, m, false);
    build(hd, m, true);
    assertCleanCraft(std, true);
    assertCleanCraft(hd, true);
    expect(countTriangles(hd)).toBeGreaterThan(countTriangles(std) * 2);
  });
});

describe('garden-grammar joinery helpers', () => {
  const cases: readonly [string, (root: T.Group, m: GardenMaterials, hd: boolean) => void, boolean][] = [
    [
      'addStonePlinth (rect 2-step)',
      (r, m, hd) => { addStonePlinth(r, { width: 1.4, depth: 1.1, height: 0.28, stoneMat: m.stone, capMat: m.stoneLight, hd }); },
      true,
    ],
    [
      'addStonePlinth (octagonal)',
      (r, m, hd) => { addStonePlinth(r, { width: 1.6, height: 0.26, stoneMat: m.stone, capMat: m.stoneLight, hd, shape: 'octagonal' }); },
      true,
    ],
    [
      'addStonePlinth (round)',
      (r, m, hd) => { addStonePlinth(r, { width: 1.0, height: 0.22, stoneMat: m.stone, capMat: m.stoneLight, hd, shape: 'round' }); },
      true,
    ],
    [
      'addSlattedPanel (framed horizontal)',
      (r, m, hd) => { addSlattedPanel(r, { pos: [0, 0.5, 0], width: 1.1, height: 0.85, slatMat: m.cedar, frameMat: m.woodDark, hd }); },
      true,
    ],
    [
      'addSlattedPanel (unframed vertical)',
      (r, m, hd) => { addSlattedPanel(r, { pos: [0, 0.5, 0], width: 0.9, height: 0.7, orientation: 'vertical', framed: false, slatMat: m.cedar, frameMat: m.woodDark, hd }); },
      true,
    ],
    [
      'addTrellisLattice (diamond)',
      (r, m, hd) => { addTrellisLattice(r, { pos: [0, 0.8, 0], width: 1.0, height: 1.4, frameMat: m.woodDark, lathMat: m.cedar, hd }); },
      true,
    ],
    [
      'addTrellisLattice (grid)',
      (r, m, hd) => { addTrellisLattice(r, { pos: [0, 0.8, 0], width: 1.0, height: 1.2, pattern: 'grid', frameMat: m.woodDark, lathMat: m.cedar, hd }); },
      true,
    ],
    [
      'addPitchedShingleRoof',
      (r, m, hd) => {
        addPitchedShingleRoof(r, {
          pos: [0, 0.4, 0],
          width: 1.6,
          depth: 1.2,
          roofMat: m.cedar,
          ridgeMat: m.woodDark,
          gableMat: m.stoneLight,
          trimMat: m.woodDark,
          hd,
        });
      },
      false,
    ],
    [
      'addSpokedWheel (x-axis with tire)',
      (r, m, hd) => { addSpokedWheel(r, { pos: [0, 0.3, 0], radius: 0.3, rimMat: m.cedar, tireMat: m.iron, hubMat: m.brass, hd }); },
      true,
    ],
    [
      'addCurvedTube (shepherd crook)',
      (r, m, hd) => {
        addCurvedTube(r, {
          points: [[0, 0, 0], [0, 0.9, 0], [0.06, 1.32, 0], [0.24, 1.4, 0], [0.32, 1.24, 0]],
          radius: 0.018,
          mat: m.iron,
          hd,
        });
      },
      true,
    ],
    [
      'addPotShell (thick-walled closed amphora)',
      (r, m, hd) => {
        addPotShell(r, {
          profile: [[0.14, 0], [0.22, 0.14], [0.25, 0.32], [0.2, 0.44], [0.24, 0.5]],
          wallThickness: 0.024,
          mat: m.terracotta,
          hd,
        });
      },
      true,
    ],
  ];

  it.each(cases)('%s passes craft invariants and HD > 2x standard triangles', (_label, build, checkVol) => {
    const m = makeMats();
    const std = new T.Group();
    const hd = new T.Group();
    build(std, m, false);
    build(hd, m, true);
    assertCleanCraft(std, checkVol);
    assertCleanCraft(hd, checkVol);
    expect(countTriangles(hd)).toBeGreaterThan(countTriangles(std) * 2);
  });
});

describe('garden-botanical organic helpers', () => {
  const cases: readonly [string, (root: T.Group, m: GardenMaterials, hd: boolean) => void][] = [
    ['addSoilMound (round + pebbles)', (r, m, hd) => { addSoilMound(r, { radius: 0.32, height: 0.1, mat: m.soil, pebbleMat: m.stone, hd }); }],
    ['addSoilMound (rect + pebbles)', (r, m, hd) => { addSoilMound(r, { shape: 'rect', width: 0.9, depth: 0.5, height: 0.12, mat: m.soil, pebbleMat: m.stone, hd }); }],
    ['addFoliageCluster', (r, m, hd) => { addFoliageCluster(r, { pos: [0, 0.4, 0], radius: 0.34, mat: m.foliage, darkMat: m.foliageDark, hd }); }],
    ['addLeafFrond (with stem)', (r, m, hd) => { addLeafFrond(r, { pos: [0, 0.2, 0], length: 0.42, width: 0.14, stemLength: 0.09, mat: m.foliage, hd }); }],
    ['addBlossomCluster (rosette)', (r, m, hd) => { addBlossomCluster(r, { pos: [0, 0.2, 0], radius: 0.08, blossomMat: m.blossom, centerMat: m.brass, stemMat: m.foliageDark, style: 'rosette', hd }); }],
    ['addBlossomCluster (bell)', (r, m, hd) => { addBlossomCluster(r, { pos: [0, 0.4, 0], radius: 0.07, blossomMat: m.blossom, stemMat: m.foliageDark, style: 'bell', hd }); }],
    ['addBlossomCluster (spike)', (r, m, hd) => { addBlossomCluster(r, { pos: [0, 0.1, 0], radius: 0.06, blossomMat: m.blossom, stemMat: m.foliageDark, style: 'spike', hd }); }],
    ['addBlossomCluster (cluster)', (r, m, hd) => { addBlossomCluster(r, { pos: [0, 0.2, 0], radius: 0.11, blossomMat: m.blossom, centerMat: m.foliageDark, style: 'cluster', hd }); }],
    [
      'addGnarledTrunk',
      (r, m, hd) => {
        addGnarledTrunk(r, {
          points: [[0, 0, 0], [0.05, 0.3, 0.02], [-0.04, 0.65, -0.03], [0.06, 0.95, 0.04]],
          baseRadius: 0.08,
          topRadius: 0.03,
          mat: m.woodDark,
          hd,
        });
      },
    ],
    [
      'addVineSpiral',
      (r, m, hd) => {
        addVineSpiral(r, { pos: [0, 0, 0], height: 1.2, bottomRadius: 0.22, topRadius: 0.12, stemMat: m.woodDark, leafMat: m.foliage, blossomMat: m.blossom, hd });
      },
    ],
    ['addGrassTuft', (r, m, hd) => { addGrassTuft(r, { pos: [0, 0, 0], radius: 0.18, height: 0.45, mat: m.foliage, tipMat: m.foliageDark, hd }); }],
    ['addWaterDisc', (r, m, hd) => { addWaterDisc(r, { pos: [0, 0.1, 0], radius: 0.35, mat: m.water, hd, ripples: 2 }); }],
  ];

  it.each(cases)('%s builds closed FrontSide geometry passing craft invariants with HD > 2x standard triangles', (_label, build) => {
    const m = makeMats();
    const std = new T.Group();
    const hd = new T.Group();
    build(std, m, false);
    build(hd, m, true);
    assertCleanCraft(std, true);
    assertCleanCraft(hd, true);
    expect(countTriangles(hd)).toBeGreaterThan(countTriangles(std) * 2);
  });
});

describe('makeGardenClip, finalizeGardenModel, and kit file hygiene', () => {
  it('builds relative clips, merges static parts while preserving pivots, tint zones, and colorFn', () => {
    const m = makeMats({ primary: '#ed5a19', accent: '#b6e623' }, 'english-cottage', '#8a6345', '#9e6b43');
    const root = new T.Group();
    addStonePlinth(root, { width: 0.8, height: 0.16, stoneMat: m.stone, capMat: m.primary, hd: false });
    const pot = addPotShell(root, {
      pos: [0, 0.15, 0],
      profile: [[0.2, 0], [0.26, 0.36]],
      mat: m.accent,
      hd: false,
    });
    addSoilMound(root, { pos: [0, pot.floorY, 0], radius: pot.innerTopR, height: 0.22, mat: m.soil, hd: false });

    const crown = group(root, 'CanopySway', [0, pot.topY + 0.05, 0]);
    crown.rotation.y = 0.2;
    addFoliageCluster(crown, { pos: [0, 0.18, 0], radius: 0.26, mat: m.foliage, darkMat: m.foliageDark, hd: false });

    const det = group(root, 'ClaySaucer', [0, 0.02, 0]);
    gCyl(det, [0, 0, 0], 0.28, 0.25, 0.03, m.terracotta, false);

    const rig = gRig('CanopySway', 'Canopy Sway', 'rotate', 'z', [-8, 8], 'Gentle breeze sway');
    const detach = gDet('ClaySaucer', 'Clay Saucer', 'Removable terracotta drip saucer');
    expect(rig.name).toBe('CanopySway');
    expect(detach.name).toBe('ClaySaucer');

    const clip = makeGardenClip(root, 'Breeze', 2.4, [
      { node: 'CanopySway', prop: 'rotation', axis: 'z', values: [0, 6, -6, 0] },
      { node: 'ClaySaucer', prop: 'position', axis: 'y', values: [0, 0.01, 0] },
    ]);
    root.animations.push(clip);
    expect(clip.tracks).toHaveLength(2);
    expect(clip.tracks[0]?.name).toBe('CanopySway.quaternion');
    expect(clip.tracks[1]?.name).toBe('ClaySaucer.position');

    finalizeGardenModel(root, ['CanopySway', 'ClaySaucer'], 0.34, 42, upwardBlendShader('#4c6b3f', 0.65, 0.2, 0.25));

    expect(root.getObjectByName('CanopySway')).toBeDefined();
    expect(root.getObjectByName('ClaySaucer')).toBeDefined();
    const hexes = new Set<string>();
    root.traverse(obj => {
      if (obj instanceof T.Mesh && obj.material instanceof T.MeshStandardMaterial) {
        hexes.add(`#${obj.material.color.getHexString()}`);
      }
    });
    expect(hexes.has('#ed5a19')).toBe(true);
    expect(hexes.has('#b6e623')).toBe(true);
    assertCleanCraft(root);
  });

  it('keeps all garden kit files <= 500 physical lines and free of control-channel reads', () => {
    for (const file of ['garden-palette.ts', 'garden-grammar.ts', 'garden-botanical.ts', 'garden-kit.test.ts']) {
      const text = readFileSync(resolve(SELF_DIR, file), 'utf8');
      const lines = text.split(/\r\n|\r|\n/);
      if (lines[lines.length - 1] === '') lines.pop();
      expect(lines.length, `${file} has ${String(lines.length)} lines`).toBeLessThanOrEqual(500);
      expect(text).not.toMatch(/process\.env|import\.meta\.env|window\.location/);
    }
  });
});
