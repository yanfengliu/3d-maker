import type * as T from 'three';
import type { ModelParamSpec, ModelParamValues } from '../capabilities/param-schema.ts';
import type {
  AssetIkSpec,
  ClearanceZoneSpec,
  ColliderSpec,
  DecalSlotSpec,
  DetachablePartSpec,
  NightZoneSpec,
  RiggedPartSpec,
  SurfaceSpec,
  VariationSummary,
} from '../capabilities/schema.ts';
import { hotelCastParams } from './kits/hospitality-params.ts';
import type { Finish } from './parts.ts';

export type { VariationSummary };

export const HARBOR_PAVILION_PARAM_SPECS: readonly ModelParamSpec[] = [
  {
    name: 'bays',
    label: 'Structural bays',
    type: 'range',
    default: 3,
    min: 2,
    max: 4,
    step: 1,
    describe: 'Number of timber bays controlling overall pavilion width, posts, roof tiles, and display crates',
  },
  {
    name: 'roofPitch',
    label: 'Roof pitch',
    type: 'range',
    default: 34,
    min: 24,
    max: 40,
    step: 2,
    unit: '°',
    describe: 'Pitched gable roof angle in degrees',
  },
  {
    name: 'awning',
    label: 'Front awning',
    type: 'toggle',
    default: true,
    describe: 'Toggle the cantilevered ribbed storefront awning and wrought-iron brackets',
  },
  {
    name: 'colorway',
    label: 'Kit colorway',
    type: 'choice',
    default: 'harbor-oak',
    options: [
      { value: 'harbor-oak', label: 'Harbor Oak' },
      { value: 'cedar-slate', label: 'Cedar & Slate' },
      { value: 'coastal-chalk', label: 'Coastal Chalk' },
    ],
    describe: 'Cohesive matte architectural palette from the Harbor Timber kit',
  },
  {
    name: 'tone',
    label: 'Surface tonal jitter',
    type: 'range',
    default: 0.4,
    min: 0,
    max: 1,
    step: 0.05,
    describe: 'Per-element vertex-color shade variation across roof shingles, plinth stones, and boards',
  },
];

export interface VariationRecipeOverrides {
  name?: string;
  primary?: string;
  accent?: string;
  scale?: number;
  proportion?: number;
  detail?: boolean;
  quality?: 'standard' | 'hd';
  params?: ModelParamValues;
}

export interface VariationInitialState {
  pose?: Record<string, number>;
  hiddenParts?: readonly string[];
  night?: boolean;
  decalText?: Record<string, string>;
}

export type VariationModifier = (root: T.Group, p: Finish, detail: boolean, params?: ModelParamValues) => void;

export interface ModelVariationMeta extends VariationSummary {
  /** Base template ID in the catalog (for example 'bakery-shopfront'). */
  template: string;
  /** Optional kit grammar identifier shared across a cohesive model collection. */
  kit?: string;
  /** Optional model-specific semantic structural knobs exposed in studio UI and recipes. */
  paramSpecs?: readonly ModelParamSpec[];
  /** Optional recipe overrides merged onto the base catalog entry. */
  recipe?: VariationRecipeOverrides;
  /** Optional initial interactive state applied when opening this variation in the studio. */
  state?: VariationInitialState;
  /** True when this variation attaches or replaces geometry via a modifier function. */
  hasModifier?: boolean;
  /** When true, modify() builds the entire geometry instead of calling the base template builder first. */
  replaceBase?: boolean;
  /** Optional physics body override for standalone `replaceBase` variations built without the base pack. */
  physicsBody?: 'static' | 'dynamic';
  riggedParts?: readonly RiggedPartSpec[];
  detachableParts?: readonly DetachablePartSpec[];
  nightZones?: readonly NightZoneSpec[];
  decals?: readonly DecalSlotSpec[];
  ik?: AssetIkSpec;
  colliders?: readonly ColliderSpec[];
  clearanceZones?: readonly ClearanceZoneSpec[];
  surfaces?: readonly SurfaceSpec[];
}

export const DEFAULT_VARIATION_ID = 'default';

export function variationKey(template: string, variation?: string): string {
  return `${template}@${variation && variation !== DEFAULT_VARIATION_ID ? variation : DEFAULT_VARIATION_ID}`;
}

/**
 * Append-only metadata catalog of named model variations (zero Three.js or geometry builder imports).
 */
export const modelVariationMeta: readonly ModelVariationMeta[] = [
  {
    template: 'hospitality-person',
    id: 'hotel-cast',
    label: 'Hotel Cast',
    situation: 'Square-faced guests and staff with planar hair, tailored uniforms and role-specific workwear.',
    paramSpecs: hotelCastParams,
    recipe: { name: 'Hotel Cast', primary: '#783446', accent: '#c8a35a',
      params: { outfit: 'porter', complexion: 'sienna', hair: 'crop', cut: 'faceted' } },
  },
  {
    template: 'bakery-shopfront',
    id: 'winter-frost',
    label: 'Winter Frost',
    situation: 'Cold-weather snowy street scene with snow drifts on roof, chimney, and awning.',
    recipe: { name: 'Bakery Shopfront (Winter)', primary: '#d8cfc4', accent: '#3d6b7d' },
    hasModifier: true,
    detachableParts: [
      { name: 'RoofSnow', label: 'Snow drifts', describe: 'Accumulated winter snow along the roof, ridge, and chimney' },
    ],
  },
  {
    template: 'bakery-shopfront',
    id: 'evening-bistro',
    label: 'Evening Bistro',
    situation: 'Dusk and night street dining scene with slate facade, brass awning, and hanging corner lantern.',
    recipe: { name: 'Bakery Shopfront (Evening)', primary: '#475569', accent: '#d97706' },
    hasModifier: true,
    riggedParts: [
      { name: 'PatioLantern', label: 'Patio lantern', type: 'rotate', axis: 'z', range: [-24, 24], describe: 'Swings the hanging corner bistro lantern in the breeze' },
    ],
    detachableParts: [
      { name: 'LanternMount', label: 'Bistro lantern', describe: 'Removable wrought-iron corner lantern bracket and glowing lamp' },
    ],
  },
  {
    template: 'nordic-timber-cabin',
    id: 'snowbound',
    label: 'Snowbound',
    situation: 'Deep-winter mountain clearing with weathered spruce logs and snow-blanketed pitched roof.',
    recipe: { name: 'Nordic Timber Cabin (Snowbound)', primary: '#7c6552', accent: '#4a7c8c' },
    hasModifier: true,
    detachableParts: [
      { name: 'CabinSnow', label: 'Snow blanket', describe: 'Winter snow layer on the cabin roof, chimney, and woodpile' },
    ],
  },
  {
    template: 'relay-drone',
    id: 'cargo-lifter',
    label: 'Cargo Lifter',
    situation: 'Industrial supply drop configuration with high-visibility livery and under-slung cargo winch hook.',
    recipe: { name: 'Relay Drone (Cargo Lifter)', primary: '#e06d2b', accent: '#2c353d' },
    hasModifier: true,
    riggedParts: [
      { name: 'CargoHook', label: 'Cargo hook', type: 'rotate', axis: 'z', range: [-35, 35], describe: 'Swings the under-slung heavy supply hook' },
    ],
    detachableParts: [
      { name: 'CargoWinch', label: 'Cargo winch', describe: 'Removable belly-mounted cargo winch drum and hook rig' },
    ],
  },
  {
    template: 'medieval-knight',
    id: 'obsidian-paladin',
    label: 'Obsidian Paladin',
    situation: 'Dark fantasy night-watch or boss encounter variant with gunmetal plate and crimson trim.',
    recipe: { name: 'Medieval Knight (Obsidian)', primary: '#383d47', accent: '#c0392b' },
  },
  {
    template: 'market-pavilion',
    id: 'harbor-timber-kit',
    label: 'Harbor Timber Kit',
    kit: 'harbor-timber',
    situation: 'Parametric waterfront timber market pavilion with adjustable bays, pitched shingled roof, toggleable ribbed awning, matte colorways, and tonal vertex-color variation.',
    paramSpecs: HARBOR_PAVILION_PARAM_SPECS,
    recipe: {
      name: 'Harbor Timber Pavilion',
      primary: '#8b6a4e',
      accent: '#a64533',
      params: { bays: 3, roofPitch: 34, awning: true, colorway: 'harbor-oak', tone: 0.4 },
    },
    hasModifier: true,
    replaceBase: true,
    physicsBody: 'static',
    riggedParts: [
      { name: 'HangingSign', label: 'Hanging sign', type: 'rotate', axis: 'z', range: [-22, 22], describe: 'Swings the brass-bracketed timber market signboard in the breeze' },
    ],
    detachableParts: [
      { name: 'ProduceStall', label: 'Produce stall', describe: 'Central timber counter stacked with tilted produce crates' },
    ],
  },
];

const metaByTemplate = new Map<string, ModelVariationMeta[]>();
const metaByKey = new Map<string, ModelVariationMeta>();
for (const entry of modelVariationMeta) {
  const list = metaByTemplate.get(entry.template) ?? [];
  list.push(entry);
  metaByTemplate.set(entry.template, list);
  metaByKey.set(variationKey(entry.template, entry.id), entry);
}

export function variationsMetaForTemplate(template: string): readonly ModelVariationMeta[] {
  return metaByTemplate.get(template) ?? [];
}

export function findVariationMeta(template: string, variation?: string): ModelVariationMeta | undefined {
  if (!variation || variation === DEFAULT_VARIATION_ID) return undefined;
  return metaByKey.get(variationKey(template, variation));
}

const modifierRegistry = new Map<string, VariationModifier>();
let modifiersRegistered = false;

export function registerVariationModifiers(entries: Readonly<Record<string, VariationModifier>>): void {
  for (const [key, fn] of Object.entries(entries)) modifierRegistry.set(key, fn);
  modifiersRegistered = true;
}

export function areVariationModifiersLoaded(): boolean {
  return modifiersRegistered;
}

export function getVariationModifier(template: string, variation?: string): VariationModifier | undefined {
  if (!variation || variation === DEFAULT_VARIATION_ID) return undefined;
  return modifierRegistry.get(variationKey(template, variation));
}
