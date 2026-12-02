import { addContextualTags } from './contextual-tags.ts';
import { addWordTags, canonicalTag } from './tag-vocabulary.ts';
import type { BrowseCategory } from './browse.ts';
import { canonicalCollectionId, canonicalThemeId } from './taxonomy.ts';

export interface TagCount {
  readonly tag: string;
  readonly count: number;
}

export interface TaggedCatalogRecord {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly browseCategory: BrowseCategory;
  readonly pack: string;
  readonly theme?: string;
  readonly themeLabel?: string;
  readonly collection?: string;
  readonly collectionLabel?: string;
  readonly tags: readonly string[];
}

export interface CatalogSearchQuery {
  readonly text?: string;
  readonly tags?: readonly string[];
  readonly tagMode?: 'all' | 'any';
  readonly excludeTags?: readonly string[];
  readonly category?: BrowseCategory | readonly BrowseCategory[];
  readonly theme?: string;
  readonly collection?: string;
  readonly pack?: string;
  readonly limit?: number;
  readonly offset?: number;
}

export interface ParsedCatalogQuery {
  readonly terms: readonly string[];
  readonly excludeTerms: readonly string[];
  readonly requiredTags: readonly string[];
  readonly excludeTags: readonly string[];
  readonly tagMode: 'all' | 'any';
  readonly categories: readonly BrowseCategory[];
  readonly theme?: string;
  readonly collection?: string;
  readonly pack?: string;
  readonly impossible?: boolean;
  readonly limit?: number;
  readonly offset: number;
}

export interface CatalogSearchResult<T> {
  readonly items: readonly T[];
  readonly total: number;
  readonly facets: {
    readonly tags: readonly TagCount[];
  };
}

export interface TagDerivationInput {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly browseCategory: BrowseCategory;
  readonly pack?: string;
  readonly theme?: string;
  readonly collection?: string;
  readonly explicitTags?: readonly string[];
  readonly packTags?: readonly string[];
}

const VALID_CATEGORIES = new Set<BrowseCategory>([
  'prop', 'character', 'vehicle', 'building', 'animal', 'terrain', 'ultra', 'attachment', 'hand', 'import',
]);

const CATEGORY_SEARCH_LABELS: Readonly<Record<BrowseCategory, string>> = {
  prop: 'props',
  character: 'characters',
  vehicle: 'vehicles',
  building: 'buildings',
  animal: 'animals',
  terrain: 'terrain',
  ultra: 'handheld items',
  attachment: 'attachments',
  hand: 'hands',
  import: 'uncategorized imports',
};

const CATEGORY_ALIASES: Readonly<Record<string, readonly string[]>> = {
  prop: ['prop'],
  character: ['character'],
  vehicle: ['vehicle', 'transport'],
  building: ['building', 'architecture'],
  animal: ['animal', 'creature'],
  terrain: ['terrain', 'landscape'],
  ultra: ['handheld', 'item'],
  attachment: ['wearable', 'attachment'],
};

const PACK_BASE_TAGS: Readonly<Record<string, readonly string[]>> = {
  core: ['field', 'sci-fi', 'exploration'],
  'home-furniture': ['home', 'residential', 'furniture', 'interior'],
  'kitchen-appliances': ['kitchen', 'appliance', 'culinary'],
  'culinary-market': ['market'],
  'characters-civilian': ['civilian', 'everyday'],
  'characters-adventure': ['adventure'],
  'buildings-world': ['world', 'heritage'],
  'street-civic': ['street', 'civic', 'urban', 'exterior'],
  'sports-play': ['recreation'],
  'music-stage': ['music', 'stage', 'entertainment'],
  'science-medical': ['science'],
  'scifi-stations': ['sci-fi', 'space', 'station'],
  'fantasy-arcane': ['fantasy', 'arcane', 'medieval'],
  'workshop-machinery': ['workshop', 'industrial', 'machinery'],
  'animals-wild': ['nature'],
  'animals-ocean-myth': ['nature'],
  'terrain-biomes': ['nature', 'biome'],
  'terrain-structures': ['structure', 'exterior'],
  'handheld-tools': ['equipment'],
  'attachments-wearables': ['wearable', 'gear'],
  'airport-luggage': ['airport', 'travel', 'luggage', 'baggage'],
};

const SUBJECT_TAGS = new Set(['human', 'robot', 'humanoid']);

function recordHasTag(record: TaggedCatalogRecord, tag: string): boolean {
  return record.tags.includes(tag) || record.tags.includes(canonicalTag(tag));
}

/** Normalize any user or author tag string into canonical lowercase kebab-case. */
export function normalizeTag(raw: string): string {
  return raw.trim().toLowerCase().replace(/^(?:#|tag:)+/, '').replace(/[_\s]+/g, '-').replace(/[^a-z0-9-]+/g, '').replace(/-{2,}/g, '-').replace(/^-|-$/g, '');
}

/** Deterministically derive versatile multi-facet tags from metadata and text. */
export function deriveCatalogTags(input: TagDerivationInput): readonly string[] {
  const seen = new Set<string>();
  const add = (value: string | undefined) => {
    if (!value) return;
    const clean = normalizeTag(value);
    if (clean.length >= 2) seen.add(clean);
  };

  if (input.explicitTags) for (const tag of input.explicitTags) {
    add(tag);
    addWordTags(normalizeTag(tag), add);
  }
  if (input.packTags) for (const tag of input.packTags) add(tag);
  add(input.theme);
  if (input.collection && input.collection !== input.pack) add(input.collection);

  // The legacy animal shelf also contains mechanical and mythical constructs.
  const constructedAnimal = input.browseCategory === 'animal' && (seen.has('robot') || seen.has('construct'));
  if (!constructedAnimal) {
    for (const alias of CATEGORY_ALIASES[input.browseCategory] ?? [input.browseCategory]) add(alias);
  }
  if (input.pack) {
    for (const tag of PACK_BASE_TAGS[input.pack] ?? []) add(tag);
  }
  const phraseSource = `${input.name} ${input.description}`.toLowerCase();
  if (/\bart[\s-]deco\b/.test(phraseSource)) add('art-deco');
  if (/\broom[\s-]service\b/.test(phraseSource)) add('room-service');
  if (/\bfront[\s-]desk\b/.test(phraseSource)) { add('front-desk'); add('reception'); }
  if (/\bcheck[\s-]in\b/.test(phraseSource)) add('check-in');
  if (/\bhot[\s-]tub\b/.test(phraseSource)) add('hot-tub');
  if (/\bsci[\s-]fi\b/.test(phraseSource)) add('sci-fi');
  if (/\bmid[\s-]century\b/.test(phraseSource)) add('mid-century');
  if (/\bfour[\s-]poster\b/.test(phraseSource)) add('bed');

  const words = phraseSource.match(/[a-z0-9]+/g) ?? [];
  for (const word of words) {
    if (input.pack && SUBJECT_TAGS.has(canonicalTag(word))) continue;
    if (canonicalTag(word) === 'guest' && input.browseCategory !== 'character') continue;
    addWordTags(word, add);
  }
  addContextualTags(input.name, input.description, input.browseCategory, add);

  return [...seen].sort();
}

function asCategory(raw: string): BrowseCategory | undefined {
  const clean = raw.trim().toLowerCase() as BrowseCategory;
  return VALID_CATEGORIES.has(clean) ? clean : undefined;
}

/** Parse free text (`#tag`, `tag:foo`, `-tag`, `cat:prop`, `pack:id`, plain terms) plus structured filters. */
export function parseSearchQuery(input?: string | CatalogSearchQuery): ParsedCatalogQuery {
  const query: CatalogSearchQuery = typeof input === 'string' ? { text: input } : (input ?? {});
  const terms: string[] = [];
  const excludeTerms: string[] = [];
  const requiredSet = new Set<string>();
  const excludeSet = new Set<string>();
  const structuredCategories = new Set<BrowseCategory>();
  const inlineCategories = new Set<BrowseCategory>();
  let theme = query.theme ? canonicalThemeId(query.theme) : undefined;
  let collection = query.collection ? canonicalCollectionId(query.collection) : undefined;
  let pack = query.pack ? normalizeTag(query.pack) : undefined;
  let impossible = false;

  const constrain = (current: string | undefined, incoming: string): string | undefined => {
    if (!incoming) {
      impossible = true;
      return current;
    }
    if (current && current !== incoming) {
      impossible = true;
      return current;
    }
    return incoming;
  };

  if (query.tags) {
    for (const raw of query.tags) {
      const clean = normalizeTag(raw);
      if (clean) requiredSet.add(clean);
    }
  }
  if (query.excludeTags) {
    for (const raw of query.excludeTags) {
      const clean = normalizeTag(raw);
      if (clean) excludeSet.add(clean);
    }
  }
  if (query.category) {
    const list: readonly BrowseCategory[] = typeof query.category === 'string' ? [query.category] : query.category;
    for (const cat of list) {
      const parsed = asCategory(cat);
      if (parsed) structuredCategories.add(parsed);
    }
  }

  const rawText = (query.text ?? '').trim();
  if (rawText) {
    for (const token of rawText.split(/\s+/)) {
      const lower = token.toLowerCase();
      if (lower.startsWith('-#') || lower.startsWith('-tag:')) {
        const clean = normalizeTag(lower.slice(lower.startsWith('-#') ? 2 : 5));
        if (clean) excludeSet.add(clean);
      } else if (lower.startsWith('#') || lower.startsWith('tag:')) {
        const clean = normalizeTag(lower.startsWith('#') ? lower.slice(1) : lower.slice(4));
        if (clean) requiredSet.add(clean);
      } else if (lower.startsWith('theme:')) {
        theme = constrain(theme, canonicalThemeId(lower.slice(6)));
      } else if (lower.startsWith('collection:') || lower.startsWith('col:')) {
        const value = lower.startsWith('collection:') ? lower.slice(11) : lower.slice(4);
        collection = constrain(collection, canonicalCollectionId(value));
      } else if (lower.startsWith('pack:')) {
        pack = constrain(pack, normalizeTag(lower.slice(5)));
      } else if (lower.startsWith('cat:') || lower.startsWith('category:')) {
        const value = lower.startsWith('cat:') ? lower.slice(4) : lower.slice(9);
        const cat = asCategory(value);
        if (cat) inlineCategories.add(cat);
      } else if (lower.startsWith('-') && lower.length > 1) {
        excludeTerms.push(lower.slice(1));
      } else if (lower) {
        terms.push(lower);
      }
    }
  }

  let categories: BrowseCategory[];
  if (structuredCategories.size > 0 && inlineCategories.size > 0) {
    categories = [...structuredCategories].filter(cat => inlineCategories.has(cat));
    if (categories.length === 0) impossible = true;
  } else {
    categories = structuredCategories.size > 0 ? [...structuredCategories] : [...inlineCategories];
  }

  return {
    terms,
    excludeTerms,
    requiredTags: [...requiredSet],
    excludeTags: [...excludeSet],
    tagMode: query.tagMode === 'any' ? 'any' : 'all',
    categories,
    ...(theme ? { theme } : {}),
    ...(collection ? { collection } : {}),
    ...(pack ? { pack } : {}),
    ...(impossible ? { impossible: true } : {}),
    ...(typeof query.limit === 'number' && Number.isFinite(query.limit) && query.limit >= 0
      ? { limit: Math.floor(query.limit) }
      : {}),
    offset: typeof query.offset === 'number' && Number.isFinite(query.offset) && query.offset > 0
      ? Math.floor(query.offset)
      : 0,
  };
}

/** Compute a match score (> 0 means match, 0 means no match) for one tagged catalog record. */
export function scoreCatalogRecord(record: TaggedCatalogRecord, parsed: ParsedCatalogQuery): number {
  if (parsed.impossible) return 0;
  if (parsed.categories.length > 0 && !parsed.categories.includes(record.browseCategory)) return 0;
  if (parsed.pack && normalizeTag(record.pack) !== parsed.pack) return 0;
  if (parsed.theme) {
    if (!record.theme || canonicalThemeId(record.theme) !== parsed.theme) return 0;
  }
  if (parsed.collection) {
    if (!record.collection || canonicalCollectionId(record.collection) !== parsed.collection) return 0;
  }

  for (const tag of parsed.excludeTags) {
    if (recordHasTag(record, tag)) return 0;
  }

  if (parsed.requiredTags.length > 0) {
    const ok = parsed.tagMode === 'any'
      ? parsed.requiredTags.some(tag => recordHasTag(record, tag))
      : parsed.requiredTags.every(tag => recordHasTag(record, tag));
    if (!ok) return 0;
  }

  const nameLower = record.name.toLowerCase();
  const idLower = record.id.toLowerCase();
  const codeLower = record.code.toLowerCase();
  const descLower = record.description.toLowerCase();
  const packLower = record.pack.toLowerCase();
  const collectionLower = `${record.collection ?? ''} ${record.collectionLabel ?? ''}`.toLowerCase();
  const categoryText = `${record.browseCategory} ${CATEGORY_SEARCH_LABELS[record.browseCategory]}`;

  // In the original catalog a subject query is exact. "Human" is a prefix of "humanoid"
  // and "bot" is a prefix of "botanical"; neither denotes the same subject.
  const isSubjectQuery = (term: string) => record.code !== '' && SUBJECT_TAGS.has(canonicalTag(term));
  for (const bad of parsed.excludeTerms) {
    if (isSubjectQuery(bad)) {
      if (recordHasTag(record, bad)) return 0;
      continue;
    }
    const badTag = normalizeTag(bad);
    if (
      nameLower.includes(bad)
      || idLower.includes(bad)
      || codeLower === bad
      || descLower.includes(bad)
      || packLower.includes(bad)
      || collectionLower.includes(bad)
      || categoryText.includes(bad)
      || record.tags.some(tag => tag === bad || tag.includes(bad) || (badTag !== '' && (tag === badTag || tag.includes(badTag))))
    ) {
      return 0;
    }
  }

  if (parsed.terms.length === 0) return 1;

  let score = 0;
  for (const term of parsed.terms) {
    if (isSubjectQuery(term) && !recordHasTag(record, term)) return 0;
    const normalized = normalizeTag(term);
    let termScore = 0;
    if (normalized && recordHasTag(record, normalized)) termScore = Math.max(termScore, 7);
    else if (normalized && record.tags.some(tag => tag.startsWith(normalized))) termScore = Math.max(termScore, 5);
    else if (normalized && record.tags.some(tag => tag.includes(normalized))) termScore = Math.max(termScore, 3);
    if (nameLower.includes(term)) termScore = Math.max(termScore, 6);
    if (idLower.includes(term) || codeLower === term) termScore = Math.max(termScore, 5);
    if (packLower.includes(term) || collectionLower.includes(term) || categoryText.includes(term)) {
      termScore = Math.max(termScore, 4);
    }
    if (descLower.includes(term)) termScore = Math.max(termScore, 2);
    if (termScore === 0) return 0;
    score += termScore;
  }
  return score;
}

/** Tally tags across a set of tagged records, sorted by count descending then alphabetically. */
export function countTags(records: readonly Pick<TaggedCatalogRecord, 'tags'>[]): readonly TagCount[] {
  const counts = new Map<string, number>();
  for (const record of records) {
    for (const tag of record.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

function filterAndRankEntries<T extends TaggedCatalogRecord>(
  entries: readonly T[],
  parsed: ParsedCatalogQuery,
): readonly T[] {
  const scored: { entry: T; score: number; index: number }[] = [];
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index];
    if (!entry) continue;
    const score = scoreCatalogRecord(entry, parsed);
    if (score > 0) scored.push({ entry, score, index });
  }
  if (parsed.terms.length > 0) {
    scored.sort((a, b) => b.score - a.score || a.index - b.index);
  }
  return scored.map(row => row.entry);
}

/** Match and rank all catalog records satisfying `query`, ignoring `limit`/`offset` pagination. */
export function matchCatalogEntries<T extends TaggedCatalogRecord>(
  entries: readonly T[],
  query?: string | CatalogSearchQuery,
): readonly T[] {
  return filterAndRankEntries(entries, parseSearchQuery(query));
}

/** Search tagged catalog records with relevance sorting and contextual tag facets. */
export function searchCatalogEntries<T extends TaggedCatalogRecord>(
  entries: readonly T[],
  query?: string | CatalogSearchQuery,
): CatalogSearchResult<T> {
  const parsed = parseSearchQuery(query);
  const matched = filterAndRankEntries(entries, parsed);
  const facets = { tags: countTags(matched) };
  const sliced = parsed.limit === undefined
    ? matched.slice(parsed.offset)
    : matched.slice(parsed.offset, parsed.offset + parsed.limit);
  return { items: sliced, total: matched.length, facets };
}

/** Strip structured tag operators into clean plain terms suitable for remote PolyFork search. */
export function stripTagOperatorsForRemote(query: string, activeTags?: readonly string[]): string {
  const parsed = parseSearchQuery({ text: query, ...(activeTags ? { tags: activeTags } : {}) });
  const parts = new Set<string>();
  for (const tag of parsed.requiredTags) parts.add(tag.replace(/-/g, ' '));
  if (parsed.theme) parts.add(parsed.theme.replace(/-/g, ' '));
  for (const term of parsed.terms) parts.add(term);
  return [...parts].join(' ').trim();
}
