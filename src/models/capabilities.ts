import * as T from 'three';
import type { Recipe } from '../data/recipe';
import { deriveIkMetadata } from '../capabilities/ik-derive';
import { writeCapabilities, type AssetCapabilities, type RiggedPartSpec } from '../capabilities/schema';
import { deriveSpatialMetadata, type DerivedSpatialMetadata } from '../capabilities/spatial-derive';
import { fastWorldBounds } from '../matrix-utils';
import { extraMetaById } from './collections/meta';
import { expansionMetaById } from './expansion/meta';
import { getExpansionAsset } from './expansion/registry';
import {
  DEFAULT_VARIATION_ID,
  findVariationMeta as findVariation,
  variationsMetaForTemplate as variationsForTemplate,
} from './variations-meta';

const starterDescriptions: Record<string, string> = {
  'relay-drone': 'Quad-rotor autonomous survey drone with articulated rotors and dual-axis camera gimbal.',
  'field-rover': 'Six-wheeled planetary survey rover with rotating optical turret.',
  'survey-bot': 'Rigged humanoid survey robot compatible with the 85-motion humanoid repertoire.',
  'cargo-pod': 'Rugged field transport case with hinged top lid revealing an interior tray.',
  'signal-tower': 'Ground-mounted communications beacon with rotating and tilting parabolic dish.',
  'field-pilot': 'Rigged humanoid field pilot compatible with the 85-motion humanoid repertoire.',
};

const starterParts: Record<string, readonly RiggedPartSpec[]> = {
  'relay-drone': [
    { name: 'CameraYaw', label: 'Camera yaw', type: 'rotate', axis: 'y', range: [-45, 45], describe: 'Pans the front optical gimbal left and right' },
    { name: 'CameraPitch', label: 'Camera pitch', type: 'rotate', axis: 'x', range: [-30, 30], describe: 'Tilts the optical lens up and down' },
    { name: 'RotorFL', label: 'Front-left rotor', type: 'rotate', axis: 'y', range: [0, 360], describe: 'Spins the front-left ducted rotor' },
    { name: 'RotorFR', label: 'Front-right rotor', type: 'rotate', axis: 'y', range: [0, -360], describe: 'Spins the front-right ducted rotor' },
    { name: 'RotorRL', label: 'Rear-left rotor', type: 'rotate', axis: 'y', range: [0, -360], describe: 'Spins the rear-left ducted rotor' },
    { name: 'RotorRR', label: 'Rear-right rotor', type: 'rotate', axis: 'y', range: [0, 360], describe: 'Spins the rear-right ducted rotor' },
  ],
  'field-rover': [
    { name: 'SurveyHead', label: 'Survey turret', type: 'rotate', axis: 'y', range: [-70, 70], describe: 'Pans the mast-mounted camera turret' },
    { name: 'WheelL0', label: 'Rear-left wheel', type: 'rotate', axis: 'x', range: [0, 360], describe: 'Rolls the rear-left wheel' },
    { name: 'WheelL1', label: 'Mid-left wheel', type: 'rotate', axis: 'x', range: [0, 360], describe: 'Rolls the middle-left wheel' },
    { name: 'WheelL2', label: 'Front-left wheel', type: 'rotate', axis: 'x', range: [0, 360], describe: 'Rolls the front-left wheel' },
    { name: 'WheelR0', label: 'Rear-right wheel', type: 'rotate', axis: 'x', range: [0, 360], describe: 'Rolls the rear-right wheel' },
    { name: 'WheelR1', label: 'Mid-right wheel', type: 'rotate', axis: 'x', range: [0, 360], describe: 'Rolls the middle-right wheel' },
    { name: 'WheelR2', label: 'Front-right wheel', type: 'rotate', axis: 'x', range: [0, 360], describe: 'Rolls the front-right wheel' },
  ],
  'cargo-pod': [
    { name: 'CaseLid', label: 'Case lid', type: 'rotate', axis: 'x', range: [0, -72], describe: 'Hinged top lid that swings upward to open the inner tray' },
  ],
  'signal-tower': [
    { name: 'DishMount', label: 'Dish azimuth', type: 'rotate', axis: 'y', range: [0, 360], describe: 'Rotates the parabolic dish mount horizontally' },
    { name: 'DishTilt', label: 'Dish elevation', type: 'rotate', axis: 'x', range: [-27, 22], describe: 'Tilts the parabolic dish elevation angle' },
  ],
  'survey-bot': [],
  'field-pilot': [],
};

function uniqueByName<Item extends { name: string }>(items: readonly Item[]): Item[] {
  const out: Item[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.name)) continue;
    seen.add(item.name);
    out.push(item);
  }
  return out;
}

const SPATIAL_CACHE_LIMIT = 1024;
const spatialCache = new Map<string, DerivedSpatialMetadata>();

function spatialCacheKey(recipe: Recipe): string {
  const paramPart = recipe.params
    ? JSON.stringify(Object.entries(recipe.params).sort(([a], [b]) => a.localeCompare(b)))
    : '';
  return `${recipe.template}|${recipe.variation || DEFAULT_VARIATION_ID}|${recipe.detail ? '1' : '0'}|${recipe.quality ?? 'standard'}|${paramPart}`;
}

function getDerivedSpatial(
  root: T.Group,
  recipe: Recipe,
  riggedParts: readonly RiggedPartSpec[],
  detachableParts: readonly { name: string; label: string; describe?: string }[],
): DerivedSpatialMetadata {
  const key = spatialCacheKey(recipe);
  const cached = spatialCache.get(key);
  if (cached) return structuredClone(cached);
  const derived = deriveSpatialMetadata(root, riggedParts, detachableParts);
  if (spatialCache.size >= SPATIAL_CACHE_LIMIT) {
    const oldest = spatialCache.keys().next().value;
    if (oldest !== undefined) spatialCache.delete(oldest);
  }
  spatialCache.set(key, structuredClone(derived));
  return derived;
}

/** Attach self-describing Form Foundry capabilities to a built procedural original Group. */
export function attachOriginalCapabilities(root: T.Group, recipe: Recipe): AssetCapabilities {
  const box = fastWorldBounds(root);
  const size = box.isEmpty() ? new T.Vector3(1, 1, 1) : box.getSize(new T.Vector3());
  const round = (n: number) => Math.round(n * 1000) / 1000;
  const extra = getExpansionAsset(recipe.template);
  const meta = extraMetaById.get(recipe.template) ?? expansionMetaById.get(recipe.template);
  const variation = findVariation(recipe.template, recipe.variation);
  const baseDescription = extra?.description ?? meta?.description ?? starterDescriptions[recipe.template];
  const description = variation ? `${variation.label}: ${variation.situation}` : baseDescription;
  const riggedSource = uniqueByName([
    ...(extra?.riggedParts ?? starterParts[recipe.template] ?? []),
    ...(variation?.riggedParts ?? []),
  ]);
  const detachableSource = uniqueByName([
    ...(extra?.detachableParts ?? []),
    ...(variation?.detachableParts ?? []),
  ]);
  const nightZones = uniqueByName([...(extra?.nightZones ?? []), ...(variation?.nightZones ?? [])]);
  const decals = uniqueByName([...(extra?.decals ?? []), ...(variation?.decals ?? [])]);
  const riggedParts = riggedSource.filter(part => Boolean(root.getObjectByName(part.name)));
  const detachableParts = detachableSource.filter(part => Boolean(root.getObjectByName(part.name)));
  const authoredColliders = variation?.colliders ?? extra?.colliders;
  const authoredClearance = variation?.clearanceZones ?? extra?.clearanceZones;
  const authoredSurfaces = variation?.surfaces ?? extra?.surfaces;
  const derivedSpatial = (!authoredColliders || !authoredClearance || !authoredSurfaces)
    ? getDerivedSpatial(root, recipe, riggedParts, detachableParts)
    : null;
  const colliders = authoredColliders ? [...authoredColliders] : (derivedSpatial?.colliders ?? []);
  const clearanceZones = authoredClearance ? [...authoredClearance] : (derivedSpatial?.clearanceZones ?? []);
  const surfaces = authoredSurfaces ? [...authoredSurfaces] : (derivedSpatial?.surfaces ?? []);
  const ik = variation?.ik ?? extra?.ik ?? deriveIkMetadata(root, riggedParts);
  const kit = variation?.kit ?? extra?.kit ?? meta?.kit;
  const paramSpecs = variation?.paramSpecs ?? extra?.params ?? meta?.params;
  const siblingDefs = variationsForTemplate(recipe.template);
  const variations = siblingDefs.length
    ? [
        { id: DEFAULT_VARIATION_ID, label: 'Default', situation: baseDescription ?? '' },
        ...siblingDefs.map(v => ({ id: v.id, label: v.label, situation: v.situation })),
      ]
    : undefined;
  const capabilities: AssetCapabilities = {
    version: 1,
    name: recipe.name,
    ...(description ? { description } : {}),
    source: {
      kind: 'original',
      id: recipe.template,
      variation: variation?.id ?? DEFAULT_VARIATION_ID,
      ...(kit ? { kit } : {}),
    },
    ...(variations ? { variations } : {}),
    riggedParts,
    detachableParts,
    nightZones,
    decals,
    ...(paramSpecs?.length ? { params: [...paramSpecs] } : {}),
    dimensions: {
      sizeM: { x: round(size.x), y: round(size.y), z: round(size.z) },
      originY: round(box.isEmpty() ? 0 : box.min.y),
      origin: 'ground level (minY = 0): the model sits on y=0 as-is',
    },
    physics: {
      body: variation?.physicsBody ?? extra?.physicsBody ?? (recipe.template === 'signal-tower' ? 'static' : 'dynamic'),
    },
    ...(ik ? { ik } : {}),
    ...(colliders.length ? { colliders } : {}),
    ...(clearanceZones.length ? { clearanceZones } : {}),
    ...(surfaces.length ? { surfaces } : {}),
    ...(root.animations.length ? { clips: root.animations.map(c => ({ name: c.name, duration: Math.round(c.duration * 1000) / 1000 })) } : {}),
  };
  writeCapabilities(root, capabilities);
  return capabilities;
}
