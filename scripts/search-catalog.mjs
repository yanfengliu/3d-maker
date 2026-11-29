import { loadNodeCatalog } from '../src/data/publish.ts';
import { matchCatalogEntries, searchCatalogEntries } from '../src/data/tags.ts';
import { buildCatalogTaxonomy } from '../src/data/taxonomy.ts';

function parseArgs(argv) {
  const tags = [];
  const excludeTags = [];
  const categories = [];
  const textParts = [];
  let tagMode = 'all';
  let theme;
  let collection;
  let pack;
  let limit;
  let offset;
  let listTagsOnly = false;
  let listTaxonomyOnly = false;
  let json = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--tag' || arg === '-t') {
      const next = argv[++i];
      if (next) tags.push(...next.split(','));
    } else if (arg === '--exclude-tag' || arg === '-x') {
      const next = argv[++i];
      if (next) excludeTags.push(...next.split(','));
    } else if (arg === '--any') {
      tagMode = 'any';
    } else if (arg === '--category' || arg === '-c') {
      const next = argv[++i];
      if (next) categories.push(...next.split(','));
    } else if (arg === '--theme') {
      theme = argv[++i];
    } else if (arg === '--collection') {
      collection = argv[++i];
    } else if (arg === '--pack') {
      pack = argv[++i];
    } else if (arg === '--limit' || arg === '-n') {
      const parsed = Number(argv[++i]);
      if (Number.isFinite(parsed) && parsed >= 0) limit = parsed;
    } else if (arg === '--offset') {
      const parsed = Number(argv[++i]);
      if (Number.isFinite(parsed) && parsed >= 0) offset = parsed;
    } else if (arg === '--list-tags') {
      listTagsOnly = true;
    } else if (arg === '--list-taxonomy') {
      listTaxonomyOnly = true;
    } else if (arg === '--json') {
      json = true;
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: npm run catalog:search -- [query words | #tag | -tag] [--tag a,b] [--any] [--exclude-tag x] [--category prop] [--theme airport] [--collection airport-luggage] [--pack id] [--limit 20] [--offset 0] [--list-tags | --list-taxonomy] [--json]',
      );
      process.exit(0);
    } else {
      textParts.push(arg);
    }
  }

  return {
    query: {
      ...(textParts.length ? { text: textParts.join(' ') } : {}),
      ...(tags.length ? { tags } : {}),
      tagMode,
      ...(excludeTags.length ? { excludeTags } : {}),
      ...(categories.length ? { category: categories } : {}),
      ...(theme ? { theme } : {}),
      ...(collection ? { collection } : {}),
      ...(pack ? { pack } : {}),
      ...(limit !== undefined ? { limit } : {}),
      ...(offset !== undefined ? { offset } : {}),
    },
    listTagsOnly,
    listTaxonomyOnly,
    json,
  };
}

const { query, listTagsOnly, listTaxonomyOnly, json } = parseArgs(process.argv.slice(2));
const catalog = await loadNodeCatalog();
const searchable = catalog.map(entry => ({ ...entry, name: entry.recipe.name }));
const result = searchCatalogEntries(searchable, query);

if (listTaxonomyOnly) {
  const allMatched = matchCatalogEntries(searchable, query);
  const taxonomy = buildCatalogTaxonomy(allMatched);
  if (json) {
    console.log(JSON.stringify({ totalMatches: allMatched.length, themes: taxonomy }, null, 2));
  } else {
    console.log(`Taxonomy across ${allMatched.length} matched models (${taxonomy.length} themes):`);
    for (const theme of taxonomy) {
      console.log(`  ${theme.label} (${theme.id}) — ${theme.count}`);
      for (const col of theme.collections) {
        console.log(`    · ${col.label} (${col.id}): ${col.count}`);
      }
    }
  }
} else if (listTagsOnly) {
  const tags = query.limit !== undefined ? result.facets.tags.slice(0, query.limit) : result.facets.tags;
  if (json) {
    console.log(JSON.stringify({ totalMatches: result.total, tags }, null, 2));
  } else {
    console.log(`Matched ${result.total} models across ${result.facets.tags.length} tags:`);
    for (const row of tags) console.log(`  #${row.tag.padEnd(22)} ${String(row.count).padStart(4)}`);
  }
} else if (json) {
  console.log(
    JSON.stringify(
      {
        total: result.total,
        items: result.items.map(item => ({
          id: item.id,
          code: item.code,
          name: item.recipe.name,
          category: item.browseCategory,
          pack: item.pack,
          ...(item.theme ? { theme: item.theme, themeLabel: item.themeLabel } : {}),
          ...(item.collection ? { collection: item.collection, collectionLabel: item.collectionLabel } : {}),
          tags: item.tags,
        })),
        topTags: result.facets.tags.slice(0, 20),
      },
      null,
      2,
    ),
  );
} else {
  console.log(`Found ${result.total} model${result.total === 1 ? '' : 's'} (showing ${result.items.length}):`);
  for (const item of result.items) {
    const tagPreview = item.tags.slice(0, 8).map(t => `#${t}`).join(' ');
    console.log(`  ${item.code.padEnd(6)} ${item.id.padEnd(32)} ${item.recipe.name.padEnd(32)} ${tagPreview}`);
  }
}
