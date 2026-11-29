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
  character: ['character', 'person'],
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
  'kitchen-appliances': ['kitchen', 'appliance', 'culinary', 'interior'],
  'culinary-market': ['culinary', 'food', 'market', 'dining'],
  'characters-civilian': ['civilian', 'everyday'],
  'characters-adventure': ['adventure', 'fantasy'],
  'buildings-civic': ['civic', 'urban'],
  'buildings-world': ['world', 'heritage'],
  'buildings-fantasy-scifi': ['fantasy', 'sci-fi'],
  'street-civic': ['street', 'civic', 'urban', 'exterior'],
  'sports-play': ['sports', 'recreation', 'fitness'],
  'music-stage': ['music', 'stage', 'entertainment'],
  'science-medical': ['science', 'medical', 'laboratory'],
  'scifi-stations': ['sci-fi', 'space', 'station'],
  'fantasy-arcane': ['fantasy', 'arcane', 'medieval'],
  'workshop-machinery': ['workshop', 'industrial', 'machinery'],
  'vehicles-road': ['road', 'urban'],
  'vehicles-sea-air': ['maritime', 'aviation'],
  'vehicles-scifi-fantasy': ['sci-fi', 'fantasy'],
  'animals-wild': ['wildlife', 'nature'],
  'animals-ocean-myth': ['ocean', 'mythical', 'nature'],
  'terrain-biomes': ['nature', 'biome'],
  'terrain-structures': ['structure', 'exterior'],
  'handheld-tools': ['tool', 'equipment'],
  'handheld-fantasy-scifi': ['fantasy', 'sci-fi'],
  'attachments-wearables': ['wearable', 'gear'],
  'airport-luggage': ['airport', 'travel', 'luggage', 'baggage'],
};

const CODE_PREFIX_TAGS: Readonly<Record<string, readonly string[]>> = {
  BT: ['town', 'heritage'],
  BS: ['sci-fi', 'industrial'],
  CH: ['costumed'],
  VH: ['transport'],
  AN: ['wildlife'],
  TR: ['nature'],
  PR: ['prop'],
  HI: ['handheld'],
  AT: ['wearable'],
};

/** Maps exact word tokens (case-insensitive) to canonical kebab-case tags. */
const KEYWORD_TO_TAG: Readonly<Record<string, string>> = {
  // Objects & furniture
  armchair: 'chair', armchairing: 'chair', chair: 'chair', chairs: 'chair', stool: 'stool', stools: 'stool',
  barstool: 'stool', barstools: 'stool', bench: 'bench', benches: 'bench', sofa: 'sofa', sofas: 'sofa',
  couch: 'sofa', loveseat: 'sofa', banquette: 'sofa', ottoman: 'ottoman', footstool: 'ottoman',
  bed: 'bed', beds: 'bed', bunk: 'bed', daybed: 'bed', crib: 'bed', cot: 'bed',
  table: 'table', tables: 'table', desk: 'desk', desks: 'desk', console: 'console', credenza: 'cabinet',
  sideboard: 'cabinet', cabinet: 'cabinet', cabinets: 'cabinet', cupboard: 'cabinet', hutch: 'cabinet',
  wardrobe: 'wardrobe', armoire: 'wardrobe', closet: 'closet', bookcase: 'bookcase', shelf: 'shelf',
  shelves: 'shelf', rack: 'rack', racks: 'rack', stand: 'stand', stands: 'stand', podium: 'podium',
  lectern: 'podium', counter: 'counter', counters: 'counter', vanity: 'vanity', dresser: 'dresser',
  mirror: 'mirror', mirrors: 'mirror', lamp: 'lamp', lamps: 'lamp', lantern: 'lamp', lanterns: 'lamp',
  sconce: 'lamp', chandelier: 'lamp', clock: 'clock', clocks: 'clock', piano: 'piano',
  door: 'door', doors: 'door', gate: 'gate', gates: 'gate', window: 'window', windows: 'window',
  elevator: 'elevator', lift: 'elevator', fountain: 'fountain', fountains: 'fountain',
  cart: 'cart', carts: 'cart', trolley: 'cart', trolleys: 'cart', wagon: 'cart',
  luggage: 'luggage', suitcase: 'suitcase', suitcases: 'suitcase', baggage: 'baggage',
  backpack: 'backpack', rucksack: 'backpack', duffel: 'bag', bag: 'bag', bags: 'bag', tote: 'bag',
  briefcase: 'bag', valise: 'suitcase', trunk: 'suitcase',
  safe: 'safe', vault: 'safe', minibar: 'minibar', refrigerator: 'fridge', fridge: 'fridge',
  oven: 'oven', stove: 'stove', range: 'stove', grill: 'grill', fryer: 'fryer', mixer: 'mixer',
  coffee: 'coffee', espresso: 'coffee', kettle: 'kettle', tea: 'tea', teapot: 'tea', wine: 'wine',
  champagne: 'wine', buffet: 'buffet', chafing: 'buffet', bar: 'bar', cocktail: 'bar',
  bathtub: 'bathtub', tub: 'bathtub', shower: 'shower', toilet: 'toilet', bidet: 'toilet',
  sink: 'sink', towel: 'towel', towels: 'towel', sauna: 'sauna', jacuzzi: 'hot-tub',
  umbrella: 'umbrella', umbrellas: 'umbrella', lounger: 'lounger', chaise: 'lounger', cabana: 'cabana',
  planter: 'planter', planters: 'planter', palm: 'plant', plant: 'plant', plants: 'plant', tree: 'tree',
  sign: 'sign', signs: 'sign', signpost: 'sign', kiosk: 'kiosk', booth: 'booth', stall: 'stall',
  television: 'tv', flatscreen: 'tv', tv: 'tv', projector: 'projector',
  washer: 'laundry', laundry: 'laundry', hamper: 'laundry', ironing: 'ironing',
  dumbbell: 'fitness', treadmill: 'fitness', barbell: 'fitness',
  hat: 'hat', hats: 'hat', cap: 'hat', helmet: 'helmet', helm: 'helmet', robe: 'robe', bathrobe: 'robe',
  bell: 'bell', cloche: 'dining', keycard: 'keycard', key: 'key', keys: 'key',
  // Vehicles & architecture
  shuttle: 'shuttle', bus: 'bus', minibus: 'bus', van: 'van', truck: 'truck', train: 'train',
  tramcar: 'tram', boat: 'boat', ship: 'ship', sailboat: 'boat', tugboat: 'boat', ferry: 'boat',
  biplane: 'aircraft', seaplane: 'aircraft', helicopter: 'aircraft', starfighter: 'aircraft',
  drone: 'drone', rover: 'rover', robot: 'robot',
  hotel: 'hotel', motel: 'motel', bungalow: 'bungalow', villa: 'villa', cabin: 'cabin',
  house: 'house', bakery: 'bakery', library: 'library', lighthouse: 'lighthouse', windmill: 'windmill',
  tower: 'tower', bridge: 'bridge', canopy: 'canopy', pavilion: 'pavilion',
  // Themes, spaces & roles
  hospitality: 'hospitality', resort: 'resort', lobby: 'lobby', reception: 'reception',
  concierge: 'concierge', bellhop: 'bellhop', bellman: 'bellhop', doorman: 'doorman', valet: 'valet',
  housekeeping: 'housekeeping', maid: 'housekeeping', guest: 'guest', guests: 'guest',
  staff: 'staff', suite: 'suite', bedroom: 'bedroom', bathroom: 'bathroom', kitchen: 'kitchen',
  dining: 'dining', restaurant: 'restaurant', bistro: 'restaurant', cafe: 'cafe', banquet: 'banquet',
  ballroom: 'banquet', conference: 'conference', boardroom: 'conference', office: 'office',
  spa: 'spa', wellness: 'spa', massage: 'spa', pool: 'pool', poolside: 'pool', beach: 'beach',
  patio: 'patio', balcony: 'balcony', terrace: 'patio', garden: 'garden', courtyard: 'courtyard',
  corridor: 'corridor', hallway: 'corridor', entryway: 'entryway', curbside: 'exterior',
  airport: 'airport', travel: 'travel', commercial: 'commercial', residential: 'residential',
  waiter: 'waiter', bartender: 'bartender', mixologist: 'bartender', chef: 'chef', barista: 'barista',
  pilot: 'pilot', therapist: 'therapist', lifeguard: 'lifeguard', manager: 'manager', engineer: 'engineer',
  // Materials & styles
  brass: 'brass', bronze: 'brass', gold: 'brass', marble: 'marble', travertine: 'marble',
  stone: 'stone', walnut: 'wood', oak: 'wood', teak: 'wood', cedar: 'wood', maple: 'wood',
  timber: 'wood', wood: 'wood', wooden: 'wood', mahogany: 'wood', bamboo: 'bamboo', rattan: 'rattan',
  velvet: 'velvet', leather: 'leather', linen: 'linen', boucle: 'upholstered', upholstered: 'upholstered',
  glass: 'glass', glazed: 'glass', steel: 'metal', stainless: 'metal', iron: 'metal', chrome: 'metal',
  ceramic: 'ceramic', brick: 'brick',
  vintage: 'vintage', retro: 'retro', modern: 'modern', victorian: 'victorian', luxury: 'luxury',
  boutique: 'boutique', folding: 'folding', wheeled: 'wheeled', rolling: 'wheeled', sliding: 'sliding',
  portable: 'portable', outdoor: 'exterior', indoor: 'interior',
};

/** Normalize any user or author tag string into canonical lowercase kebab-case. */
export function normalizeTag(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^(?:#|tag:)+/, '')
    .replace(/[_\s]+/g, '-')
    .replace(/[^a-z0-9-]+/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '');
}

/** Deterministically derive versatile multi-facet tags from metadata and text. */
export function deriveCatalogTags(input: TagDerivationInput): readonly string[] {
  const seen = new Set<string>();
  const add = (value: string | undefined) => {
    if (!value) return;
    const clean = normalizeTag(value);
    if (clean.length >= 2) seen.add(clean);
  };

  if (input.explicitTags) for (const tag of input.explicitTags) add(tag);
  if (input.packTags) for (const tag of input.packTags) add(tag);
  add(input.theme);
  if (input.collection && input.collection !== input.pack) add(input.collection);

  for (const alias of CATEGORY_ALIASES[input.browseCategory] ?? [input.browseCategory]) add(alias);
  if (input.pack) {
    for (const tag of PACK_BASE_TAGS[input.pack] ?? []) add(tag);
  }
  const prefix = input.code.replace(/-\d+$/, '');
  for (const tag of CODE_PREFIX_TAGS[prefix] ?? []) add(tag);

  const phraseSource = `${input.id.replace(/-/g, ' ')} ${input.name} ${input.description}`.toLowerCase();
  if (/\bart[\s-]deco\b/.test(phraseSource)) add('art-deco');
  if (/\broom[\s-]service\b/.test(phraseSource)) add('room-service');
  if (/\bfront[\s-]desk\b/.test(phraseSource)) add('reception');
  if (/\bcheck[\s-]in\b/.test(phraseSource)) add('check-in');
  if (/\bhot[\s-]tub\b/.test(phraseSource)) add('hot-tub');
  if (/\bsci[\s-]fi\b/.test(phraseSource)) add('sci-fi');
  if (/\bmid[\s-]century\b/.test(phraseSource)) add('mid-century');
  if (/\bfour[\s-]poster\b/.test(phraseSource)) add('bed');

  const words = phraseSource.match(/[a-z0-9]+/g) ?? [];
  for (const word of words) {
    const mapped = KEYWORD_TO_TAG[word];
    if (mapped) add(mapped);
  }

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
    if (record.tags.includes(tag)) return 0;
  }

  if (parsed.requiredTags.length > 0) {
    const ok = parsed.tagMode === 'any'
      ? parsed.requiredTags.some(tag => record.tags.includes(tag))
      : parsed.requiredTags.every(tag => record.tags.includes(tag));
    if (!ok) return 0;
  }

  const nameLower = record.name.toLowerCase();
  const idLower = record.id.toLowerCase();
  const codeLower = record.code.toLowerCase();
  const descLower = record.description.toLowerCase();
  const packLower = record.pack.toLowerCase();
  const collectionLower = `${record.collection ?? ''} ${record.collectionLabel ?? ''}`.toLowerCase();
  const categoryText = `${record.browseCategory} ${CATEGORY_SEARCH_LABELS[record.browseCategory]}`;

  for (const bad of parsed.excludeTerms) {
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
    const normalized = normalizeTag(term);
    let termScore = 0;
    if (normalized && record.tags.includes(normalized)) termScore = Math.max(termScore, 7);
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
