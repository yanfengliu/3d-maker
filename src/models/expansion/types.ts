import type { ModelParamSpec } from '../../capabilities/schema';
import type { BrowseCategory } from '../../data/browse';

/**
 * Physical scale envelope declared by an original model pack:
 * - `'studio'` (default): Form Foundry studio showcase scale (~0.5–5.0 m per axis).
 * - `'real-prop'`: Real-world 1:1 metre-scale props such as luggage (~0.16–2.2 m per axis).
 */
export type ModelScaleClass = 'studio' | 'real-prop';

/** Optional self-declared taxonomy metadata exported by a pack's `meta/<pack-id>.ts` module. */
export interface PackTaxonomyHint {
  readonly themeId: string;
  readonly themeLabel?: string;
  readonly collectionId: string;
  readonly collectionLabel?: string;
  readonly tags?: readonly string[];
}

export interface ExpansionMetaItem {
  readonly id: string;
  readonly code: string;
  readonly category: 'Object' | 'Character';
  readonly browseCategory: BrowseCategory;
  readonly name: string;
  readonly primary: string;
  readonly accent: string;
  readonly description: string;
  readonly pack: string;
  readonly kit?: string;
  readonly params?: readonly ModelParamSpec[];
  readonly scaleClass?: ModelScaleClass;
  readonly theme?: string;
  readonly collection?: string;
  readonly tags?: readonly string[];
}

export type ExpansionPackId = string;

export const PACK_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidPackIdFormat(value: string): boolean {
  return PACK_ID_PATTERN.test(value);
}
