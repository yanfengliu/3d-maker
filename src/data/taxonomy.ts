import type { BrowseCategory } from './browse.ts';
import type { PackTaxonomyHint } from '../models/expansion/types.ts';

export interface ResolvedTaxonomy {
  readonly theme: string;
  readonly themeLabel: string;
  readonly collection: string;
  readonly collectionLabel: string;
}

export interface CatalogCollectionSummary {
  readonly id: string;
  readonly label: string;
  readonly theme: string;
  readonly themeLabel: string;
  readonly count: number;
}

export interface CatalogThemeSummary {
  readonly id: string;
  readonly label: string;
  readonly count: number;
  readonly collections: readonly CatalogCollectionSummary[];
}

export interface TaxonomyInput {
  readonly id: string;
  readonly code: string;
  readonly pack: string;
  readonly browseCategory: BrowseCategory;
  readonly theme?: string;
  readonly collection?: string;
}

const THEME_ALIASES: Readonly<Record<string, string>> = {
  hospitality: 'hotel',
};

const THEME_LABELS: Readonly<Record<string, string>> = {
  airport: 'Airport & Travel',
  hotel: 'Hotel & Hospitality',
  'home-living': 'Home & Culinary',
  'city-architecture': 'City & Architecture',
  'vehicles-transit': 'Vehicles & Transit',
  'characters-gear': 'Characters & Gear',
  'workshop-tools': 'Workshop & Tools',
  'science-scifi': 'Science & Sci-Fi',
  'fantasy-myth': 'Fantasy & Myth',
  'nature-wildlife': 'Nature & Wildlife',
  'music-leisure': 'Music & Leisure',
};

const THEME_ORDER: readonly string[] = [
  'airport',
  'hotel',
  'home-living',
  'city-architecture',
  'vehicles-transit',
  'characters-gear',
  'workshop-tools',
  'science-scifi',
  'fantasy-myth',
  'nature-wildlife',
  'music-leisure',
];

const COLLECTION_LABELS: Readonly<Record<string, string>> = {
  'airport-luggage': 'Luggage & Bags',
  'airport-staff': 'Airport Staff',
  'airport-travelers': 'Airport Travelers',
  'airport-store-retail': 'Duty-Free & Retail',
  'airport-janitor': 'Janitor & Custodial',
  'airport-terminal-ops': 'Terminal Operations',
  'airport-staff-gear': 'Staff & Travel Handhelds',
  'airport-wearables': 'Airport Wearables',
  'home-furniture': 'Home Furniture',
  'kitchen-appliances': 'Kitchen & Appliances',
  'culinary-market': 'Culinary & Market',
  'buildings-civic': 'Civic & Urban Buildings',
  'buildings-world': 'World Architecture',
  'street-civic': 'Street & Civic Props',
  'classic-landmarks': 'Classic Town Landmarks',
  'vehicles-road': 'Road Vehicles',
  'vehicles-sea-air': 'Sea & Air Vehicles',
  'vehicles-scifi-fantasy': 'Sci-Fi & Fantasy Craft',
  'classic-vehicles': 'Classic & Utility Fleet',
  'characters-civilian': 'Civilian Characters',
  'characters-adventure': 'Adventure Heroes',
  'signature-characters': 'Signature Characters',
  'attachments-wearables': 'Packs & Wearables',
  'workshop-machinery': 'Workshop & Machinery',
  'handheld-tools': 'Tools & Instruments',
  'science-medical': 'Science & Medical',
  'scifi-stations': 'Sci-Fi Stations & Tech',
  'fantasy-arcane': 'Arcane & Medieval Props',
  'buildings-fantasy-scifi': 'Fantasy & Sci-Fi Buildings',
  'handheld-fantasy-scifi': 'Arcane & Sci-Fi Handhelds',
  'animals-wild': 'Wild Animals',
  'animals-ocean-myth': 'Ocean & Mythic Creatures',
  'companion-animals': 'Signature Animals',
  'terrain-biomes': 'Biomes & Flora',
  'terrain-structures': 'Bridges & Landmarks',
  'scenic-terrain': 'Scenic Landscapes',
  'music-stage': 'Music & Stage Gear',
  'sports-play': 'Sports & Recreation',
};

const LEGACY_PACK_TAXONOMY: Readonly<Record<string, { readonly theme: string; readonly collection: string }>> = {
  'home-furniture': { theme: 'home-living', collection: 'home-furniture' },
  'kitchen-appliances': { theme: 'home-living', collection: 'kitchen-appliances' },
  'culinary-market': { theme: 'home-living', collection: 'culinary-market' },
  'buildings-civic': { theme: 'city-architecture', collection: 'buildings-civic' },
  'buildings-world': { theme: 'city-architecture', collection: 'buildings-world' },
  'street-civic': { theme: 'city-architecture', collection: 'street-civic' },
  'vehicles-road': { theme: 'vehicles-transit', collection: 'vehicles-road' },
  'vehicles-sea-air': { theme: 'vehicles-transit', collection: 'vehicles-sea-air' },
  'vehicles-scifi-fantasy': { theme: 'vehicles-transit', collection: 'vehicles-scifi-fantasy' },
  'characters-civilian': { theme: 'characters-gear', collection: 'characters-civilian' },
  'characters-adventure': { theme: 'characters-gear', collection: 'characters-adventure' },
  'attachments-wearables': { theme: 'characters-gear', collection: 'attachments-wearables' },
  'workshop-machinery': { theme: 'workshop-tools', collection: 'workshop-machinery' },
  'handheld-tools': { theme: 'workshop-tools', collection: 'handheld-tools' },
  'science-medical': { theme: 'science-scifi', collection: 'science-medical' },
  'scifi-stations': { theme: 'science-scifi', collection: 'scifi-stations' },
  'fantasy-arcane': { theme: 'fantasy-myth', collection: 'fantasy-arcane' },
  'buildings-fantasy-scifi': { theme: 'fantasy-myth', collection: 'buildings-fantasy-scifi' },
  'handheld-fantasy-scifi': { theme: 'fantasy-myth', collection: 'handheld-fantasy-scifi' },
  'animals-wild': { theme: 'nature-wildlife', collection: 'animals-wild' },
  'animals-ocean-myth': { theme: 'nature-wildlife', collection: 'animals-ocean-myth' },
  'terrain-biomes': { theme: 'nature-wildlife', collection: 'terrain-biomes' },
  'terrain-structures': { theme: 'nature-wildlife', collection: 'terrain-structures' },
  'music-stage': { theme: 'music-leisure', collection: 'music-stage' },
  'sports-play': { theme: 'music-leisure', collection: 'sports-play' },
};

const CORE_ITEM_TAXONOMY: Readonly<Record<string, { readonly theme: string; readonly collection: string }>> = {
  'relay-drone': { theme: 'vehicles-transit', collection: 'classic-vehicles' },
  'field-rover': { theme: 'vehicles-transit', collection: 'classic-vehicles' },
  'survey-bot': { theme: 'characters-gear', collection: 'signature-characters' },
  'cargo-pod': { theme: 'workshop-tools', collection: 'handheld-tools' },
  'signal-tower': { theme: 'science-scifi', collection: 'scifi-stations' },
  'field-pilot': { theme: 'characters-gear', collection: 'signature-characters' },
};

const BASE_ITEM_OVERRIDES: Readonly<Record<string, { readonly theme: string; readonly collection: string }>> = {
  'wizard-spire': { theme: 'fantasy-myth', collection: 'fantasy-arcane' },
  'castle-gatehouse': { theme: 'fantasy-myth', collection: 'fantasy-arcane' },
  'fortress-drawbridge': { theme: 'fantasy-myth', collection: 'fantasy-arcane' },
  'treasure-chest': { theme: 'fantasy-myth', collection: 'fantasy-arcane' },
  'siege-catapult': { theme: 'fantasy-myth', collection: 'fantasy-arcane' },
  'apothecary-cabinet': { theme: 'fantasy-myth', collection: 'fantasy-arcane' },
  'blacksmith-forge': { theme: 'workshop-tools', collection: 'handheld-tools' },
  'retro-arcade-cabinet': { theme: 'music-leisure', collection: 'sports-play' },
  'plasma-wrench': { theme: 'science-scifi', collection: 'scifi-stations' },
  'runic-lantern-staff': { theme: 'fantasy-myth', collection: 'handheld-fantasy-scifi' },
  'acoustic-lute': { theme: 'music-leisure', collection: 'music-stage' },
};

const BASE_PREFIX_TAXONOMY: Readonly<Record<string, { readonly theme: string; readonly collection: string }>> = {
  BT: { theme: 'city-architecture', collection: 'classic-landmarks' },
  BS: { theme: 'science-scifi', collection: 'scifi-stations' },
  CH: { theme: 'characters-gear', collection: 'signature-characters' },
  VH: { theme: 'vehicles-transit', collection: 'classic-vehicles' },
  AN: { theme: 'nature-wildlife', collection: 'companion-animals' },
  TR: { theme: 'nature-wildlife', collection: 'scenic-terrain' },
  PR: { theme: 'city-architecture', collection: 'classic-landmarks' },
  HI: { theme: 'workshop-tools', collection: 'handheld-tools' },
  AT: { theme: 'characters-gear', collection: 'attachments-wearables' },
};

export interface TaxonomyLabelLookup {
  readonly themes: ReadonlyMap<string, string>;
  readonly collections: ReadonlyMap<string, string>;
}

/** Normalize any theme or collection identifier into canonical lowercase kebab-case. */
export function normalizeTaxonomyId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^(?:#|tag:)+/, '')
    .replace(/[_\s]+/g, '-')
    .replace(/[^a-z0-9-]+/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '');
}

function ownLookup<T>(record: Readonly<Record<string, T>>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

/** Canonicalize a theme ID (kebab-case + alias consolidation such as `hospitality` -> `hotel`). */
export function canonicalThemeId(raw: string): string {
  const clean = normalizeTaxonomyId(raw);
  return ownLookup(THEME_ALIASES, clean) ?? clean;
}

/** Canonicalize a collection ID into lowercase kebab-case. */
export function canonicalCollectionId(raw: string): string {
  return normalizeTaxonomyId(raw);
}

/** Composite lookup key isolating collections with the same ID across distinct themes. */
export function collectionKey(theme: string, collection: string): string {
  return `${canonicalThemeId(theme)}/${canonicalCollectionId(collection)}`;
}

/** Format any kebab-case identifier into a readable display label. */
export function humanizeTaxonomyId(id: string): string {
  return id
    .split('-')
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** Pre-collect explicit theme and collection labels deterministically across all discovered pack hints. */
export function collectTaxonomyLabels(
  packTaxonomy?: ReadonlyMap<string, PackTaxonomyHint>,
): TaxonomyLabelLookup {
  const themes = new Map<string, string>();
  const collections = new Map<string, string>();
  if (!packTaxonomy || packTaxonomy.size === 0) return { themes, collections };

  const ordered = [...packTaxonomy.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  for (const [, hint] of ordered) {
    const themeId = canonicalThemeId(hint.themeId);
    const colId = canonicalCollectionId(hint.collectionId);
    if (themeId && hint.themeLabel?.trim() && !themes.has(themeId)) {
      themes.set(themeId, hint.themeLabel.trim());
    }
    if (themeId && colId && hint.collectionLabel?.trim()) {
      const key = `${themeId}/${colId}`;
      if (!collections.has(key)) collections.set(key, hint.collectionLabel.trim());
    }
  }
  return { themes, collections };
}

export function themeDisplayLabel(
  id: string,
  hint?: PackTaxonomyHint,
  labels?: TaxonomyLabelLookup,
): string {
  const canonical = canonicalThemeId(id);
  const shared = labels?.themes.get(canonical);
  if (shared) return shared;
  if (hint && canonicalThemeId(hint.themeId) === canonical && hint.themeLabel?.trim()) {
    return hint.themeLabel.trim();
  }
  return ownLookup(THEME_LABELS, canonical) ?? humanizeTaxonomyId(canonical);
}

export function collectionDisplayLabel(
  id: string,
  hint?: PackTaxonomyHint,
  themeId?: string,
  labels?: TaxonomyLabelLookup,
): string {
  const canonicalCol = canonicalCollectionId(id);
  if (themeId) {
    const shared = labels?.collections.get(collectionKey(themeId, canonicalCol));
    if (shared) return shared;
  }
  if (
    hint
    && canonicalCollectionId(hint.collectionId) === canonicalCol
    && (!themeId || canonicalThemeId(hint.themeId) === canonicalThemeId(themeId))
    && hint.collectionLabel?.trim()
  ) {
    return hint.collectionLabel.trim();
  }
  return ownLookup(COLLECTION_LABELS, canonicalCol) ?? humanizeTaxonomyId(canonicalCol);
}

/**
 * Resolve a canonical two-level Theme + Sub-collection for every catalog entry.
 * Self-declared item/pack taxonomy always wins so concurrent sessions adding new packs
 * automatically appear in Studio filters without editing this file.
 */
export function resolveItemTaxonomy(
  input: TaxonomyInput,
  packTaxonomy?: ReadonlyMap<string, PackTaxonomyHint>,
  precomputedLabels?: TaxonomyLabelLookup,
): ResolvedTaxonomy {
  const hint = packTaxonomy?.get(input.pack);
  const labels = precomputedLabels ?? (packTaxonomy ? collectTaxonomyLabels(packTaxonomy) : undefined);
  const rawTheme = input.theme ?? hint?.themeId;
  const rawCollection = input.collection ?? hint?.collectionId;
  let theme = rawTheme ? canonicalThemeId(rawTheme) : '';
  let collection = rawCollection ? canonicalCollectionId(rawCollection) : '';

  if (!theme || !collection) {
    const legacy =
      input.pack === 'core'
        ? ownLookup(CORE_ITEM_TAXONOMY, input.id)
        : input.pack === 'collections-base'
          ? ownLookup(BASE_ITEM_OVERRIDES, input.id) ?? ownLookup(BASE_PREFIX_TAXONOMY, input.code.replace(/-\d+$/, ''))
          : ownLookup(LEGACY_PACK_TAXONOMY, input.pack);
    if (!theme) theme = canonicalThemeId(legacy?.theme ?? input.pack);
    if (!collection) collection = canonicalCollectionId(legacy?.collection ?? input.pack);
  }

  return {
    theme,
    themeLabel: themeDisplayLabel(theme, hint, labels),
    collection,
    collectionLabel: collectionDisplayLabel(collection, hint, theme, labels),
  };
}

function themeSortRank(id: string): number {
  const idx = THEME_ORDER.indexOf(id);
  return idx === -1 ? THEME_ORDER.length : idx;
}

/** Aggregate catalog entries into an ordered list of Themes with nested Sub-collections and counts. */
export function buildCatalogTaxonomy(
  entries: readonly ResolvedTaxonomy[],
): readonly CatalogThemeSummary[] {
  const byTheme = new Map<
    string,
    {
      label: string;
      count: number;
      collections: Map<string, { label: string; count: number }>;
    }
  >();

  for (const entry of entries) {
    let bucket = byTheme.get(entry.theme);
    if (!bucket) {
      bucket = { label: entry.themeLabel, count: 0, collections: new Map() };
      byTheme.set(entry.theme, bucket);
    }
    bucket.count += 1;
    const col = bucket.collections.get(entry.collection);
    if (col) {
      col.count += 1;
    } else {
      bucket.collections.set(entry.collection, { label: entry.collectionLabel, count: 1 });
    }
  }

  return [...byTheme.entries()]
    .sort(([aId, a], [bId, b]) => {
      const rankDiff = themeSortRank(aId) - themeSortRank(bId);
      return rankDiff !== 0 ? rankDiff : a.label.localeCompare(b.label);
    })
    .map(([themeId, bucket]) => ({
      id: themeId,
      label: bucket.label,
      count: bucket.count,
      collections: [...bucket.collections.entries()]
        .map(([colId, col]) => ({
          id: colId,
          label: col.label,
          theme: themeId,
          themeLabel: bucket.label,
          count: col.count,
        }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    }));
}
