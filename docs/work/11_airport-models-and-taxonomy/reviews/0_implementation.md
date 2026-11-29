# Review 0: implementation

## Target

Repository `3d-maker`, branch `feat/airport-models`, commit `55e70c6` diffed against `main` (`8dcab8d`). Scope: two-level Theme + Sub-collection catalog taxonomy, Studio sidebar/collection-bar filters, `listTaxonomy`, CLI `--list-taxonomy` / `--collection`, and multi-facet tag/PolyFork browse integration.

## Reviewers and coverage

- **Codex** (read-only sandbox via `fleet/scripts/review.mjs`): inspected diff, surrounding search/browse/shelf modules, and executed strict TypeScript, ESLint, 29 focused tests, bundle check, and in-memory app/SDK builds; read-only sandbox precluded headless Chrome E2E.
- **Claude** (`opus[1m]` max effort via `fleet/scripts/review.mjs`): inspected diff, search core, PolyFork path, shelf handlers, pack discovery, and hotel workstream tests; Bash was denied partway through so runtime checks were not executed in that lane.
- Path shortening applied when embedding reports: local worktree prefix `/Users/yanfengliu/worktrees/airport-models/` shortened to repo-relative paths.

## Reports

### Codex

**Request changes on `55e70c6` against `8dcab8d`.** All 700 originals agree across the publisher, `dist/catalog.json`, and both SDKs. The main defects are in how the studio combines filters and counts their results.

### P1 — High

1. **Typing a collection filter includes unrelated PolyFork assets.** Clicking Luggage & Bags returned 14 originals with no remote request. Typing `collection:airport-luggage` under All assets sent PolyFork a request with no search term. A fixture containing one unrelated Park Bench produced 15 results and put the bench in the grid. The remote-routing decision needs to use the parsed taxonomy filters, including inline operators. [src/data/browse.ts:378](src/data/browse.ts:378) · [src/data/tags.ts:454](src/data/tags.ts:454) · [src/data/polyfork.ts:127](src/data/polyfork.ts:127)

### P2 — Medium

2. **Search operators can override a filter while its chip and heading stay active.** With Luggage & Bags selected, typing `col:airport-janitor` showed 10 custodial models under the Luggage heading. Selecting Airport and typing `theme:home-living` similarly returned all 60 Home & Culinary models. The inherited category union also widened Airport + Characters to 74 rows when the query contained `cat:prop`. The grid and displayed controls need to use the same effective constraints. [src/data/browse.ts:186](src/data/browse.ts:186) · [src/data/tags.ts:308](src/data/tags.ts:308) · [src/data/tags.ts:311](src/data/tags.ts:311) · [src/data/tags.ts:318](src/data/tags.ts:318)

3. **The Theme control treats a matching tag as taxonomy membership.** A saved GLB named `Airport souvenir` appeared in the Airport grid even though it had no theme and contributed zero to the Airport facet. The current SDK also returns `commercial-ice-dispenser` for `{theme:'hotel'}` even though its assigned theme is `home-living`. Adding a Hotel pack will expose that discrepancy in the sidebar. Use canonical membership for the hierarchy and retain semantic matches through tag search. [src/data/tags.ts:352](src/data/tags.ts:352) · [src/data/browse.ts:147](src/data/browse.ts:147) · [src/data/browse.ts:214](src/data/browse.ts:214) · [src/models/expansion/meta/kitchen-appliances.ts:32](src/models/expansion/meta/kitchen-appliances.ts:32)

4. **Theme badges use a different population from the grid.** With one saved luggage recipe, the Airport badge read `94` and the grid contained 95 items. Adding `#airport` changed the badge to `95/94`. With PolyFork as the sole source, the Airport badge and collection bar both advertised 94 while the drill-down returned zero. Compute badge totals and matches from the same eligible sources as the grid. [src/studio/shelf-taxonomy.ts:80](src/studio/shelf-taxonomy.ts:80) · [src/studio/shelf-taxonomy.ts:85](src/studio/shelf-taxonomy.ts:85) · [src/studio/shelf-taxonomy.ts:91](src/studio/shelf-taxonomy.ts:91) · [src/studio/shelf-taxonomy.ts:116](src/studio/shelf-taxonomy.ts:116)

5. **Pagination truncates taxonomy counts.** In both SDKs, `{theme:'airport', limit:1}` gave a search total of 94 and an Airport tag count of 94, but `listTaxonomy` reported one model in one collection. The CLI likewise printed `totalMatches: 94` beside a taxonomy summing to one. Aggregate taxonomy over all matches before applying `limit` or `offset` to items. [src/data/recipe.ts:81](src/data/recipe.ts:81) · [src/data/tags.ts:442](src/data/tags.ts:442) · [scripts/search-catalog.mjs:81](scripts/search-catalog.mjs:81)

6. **Two packs can silently redirect a collection to the wrong theme.** Two fixture packs declaring `airport/staff` and `hotel/staff` produced distinct taxonomy branches. The shelf indexed both under `staff`, so `setBrowseFilter({theme:'airport', collection:'staff'})` selected Hotel. Both Staff pills could also appear pressed. Carry `(theme, collection)` through lookup, rendering, and selection. [src/studio/shelf-taxonomy.ts:39](src/studio/shelf-taxonomy.ts:39) · [src/studio/shelf-taxonomy.ts:139](src/studio/shelf-taxonomy.ts:139) · [src/studio/shelf.ts:363](src/studio/shelf.ts:363)

7. **A rejected `setBrowseFilter` call partially changes live state.** Starting from Airport / Luggage, a patch with valid theme `home-living` and an unknown collection threw and left the 14 luggage cards on screen. The next query-only patch unexpectedly opened all 60 Home & Culinary models. Validate the whole proposed state before mutating filters or clearing the previous collection. [src/studio/shelf.ts:357](src/studio/shelf.ts:357) · [src/studio/shelf.ts:361](src/studio/shelf.ts:361)

### P3 — Lower severity

- **Sibling packs can change a label when the user filters.** An item-level `exam-rooms` declaration displayed as *Exam Rooms* globally and *Exam & Diagnostics* when scoped to the sibling pack that supplied the explicit label. Aggregation keeps whichever matching row it encounters first. Resolve shared labels before filtering. [src/data/taxonomy.ts:184](src/data/taxonomy.ts:184) · [src/data/taxonomy.ts:240](src/data/taxonomy.ts:240) · [src/data/taxonomy.ts:248](src/data/taxonomy.ts:248)
- **A future pack can inherit an unrelated legacy collection.** A `hotel-lobby` item declaring `theme:'hotel'` with code `PR-101` resolved to `classic-landmarks`. The base-model prefix fallback runs for every pack. Scope it to the base models it describes. [src/data/taxonomy.ts:164](src/data/taxonomy.ts:164) · [src/data/taxonomy.ts:206](src/data/taxonomy.ts:206)
- **Negative free text ignores the newly searchable labels.** `searchCatalog('culinary -culinary')` returned 20 furniture models. Their *Home & Culinary* label satisfies the positive term, but the exclusion never examines that field. [src/data/tags.ts:376](src/data/tags.ts:376) · [src/data/tags.ts:380](src/data/tags.ts:380) · [src/data/tags.ts:402](src/data/tags.ts:402)
- **CLI JSON omits each item’s collection.** `--collection` filters correctly, but ordinary `--json` output only includes `theme`. Consumers cannot reliably recover the collection from `pack`, since one pack can supply several collections. [scripts/search-catalog.mjs:106](scripts/search-catalog.mjs:106)
- **The new gates freeze the whole Airport theme at 94 models and eight collections.** A correctly discovered ninth collection would fail both gates. Keep exact historical assertions on the five shipped packs and check whole-theme totals against the discovered entries. [src/data/taxonomy.test.ts:36](src/data/taxonomy.test.ts:36) · [scripts/check-inventory.mjs:381](scripts/check-inventory.mjs:381) · [scripts/check-inventory.mjs:400](scripts/check-inventory.mjs:400)

**Verification.** Strict TypeScript, ESLint, 29 focused tests, the bundle gate, and fresh in-memory builds of the app and both SDKs passed. Structured Airport filtering paged 94 originals plus one saved copy into 36, 36, and 23 distinct cards. The inspected HTML paths escape labels, tags, and query chips, and the listing heading uses `textContent`. The read-only session precluded a fresh Chrome gate and the multi-CLI skill’s separately logged Claude run. [src/ui/dom.ts:9](src/ui/dom.ts:9) · [src/studio/shelf-taxonomy.ts:137](src/studio/shelf-taxonomy.ts:137) · [src/studio/shelf.ts:182](src/studio/shelf.ts:182) · [src/studio/shelf.ts:201](src/studio/shelf.ts:201)

### Claude

## Review of 55e70c6 (diff vs 8dcab8d): Theme + Sub-collection taxonomy

I didn't run anything. Bash was denied partway through, so vitest, tsc, eslint and the e2e are all unrun. Every finding below comes from reading the code. Counts come from the pack metadata: 6 core + 100 base + 25 packs × 20 + 94 airport = 700. Beyond the diff, I read the search core, the PolyFork path, the unchanged shelf handlers, pack discovery and the hotel workstream's tests. I didn't hand any of it to agents: it's one coherent change, and reading it directly was cheaper than writing briefs.

### High

**H1. Clicking a theme can show items its badge doesn't count**
- The rewritten check at `src/data/tags.ts:350-355` behaves exactly like the old one. Both branches still accept an item whose *tags* contain the theme id. Badge and pill counts, though, group strictly by each item's assigned theme (`src/data/taxonomy.ts:238`, `src/studio/shelf-taxonomy.ts:32,85`).
- Tags come from words in names and descriptions: "hotel", "hospitality" and "airport" each become a tag (`tags.ts:179,183,192`).
- **You can see this today.** A saved import whose name contains "airport" gets the `airport` tag (`browse.ts:137`) but has no theme (`browse.ts:147`). It shows up under Airport & Travel, yet the counter skips it (`browse.ts:214`). Result: badge 94, "All Airport & Travel" pill 94, grid 95.
- **It gets worse with the first hotel pack.** The hotel workstream uses `theme: 'hotel'` (`tags.test.ts:25-27`). `commercial-ice-dispenser` ("…stainless hotel ice dispenser…", `kitchen-appliances.ts:32`) has the `hotel` tag, so the Hotel grid shows one more item than its badge. The sub-collection bar merges collections from every theme it gets back (`shelf-taxonomy.ts:120-121,133`), so a stray "Kitchen & Appliances 1" pill appears in the Hotel bar.
- **Fix:** if an item has a theme, compare the theme only; items with no theme never match a theme filter. No existing test relies on the tag fallback.

**H2. All 606 pre-existing models silently gained theme tags, changing tag search**
- `catalog-core.ts:83-84` now always passes the resolved theme and collection into tag generation, which turns them into tags (`tags.ts:230-231`). Before this commit, only the 5 airport packs declared a theme; I checked that no other pack file does.
- **Tag filter:** 9 theme ids become tags, e.g. `home-living` (60 items) and `nature-wildlife` (80+), plus fallback ids like `classic-landmarks`. The default tag list shows the 16 most common tags (`shelf-taxonomy.ts:163-168`), and the hidden list doesn't exclude these (`shelf-taxonomy.ts:13-15`). So the Tag filter now repeats the Theme filter, and model pills show `#home-living` (`shelf-taxonomy.ts:182`).
- **Free-text search:** "music" now matches all 20 sports-play items, through the `music-leisure` tag (`tags.ts:398`) and the theme label (`tags.ts:376,402`). "gear" matches every Characters & Gear item. Exclusions widen too: `-music` removes all sports items (`tags.ts:385`).
- **Published catalog:** `catalog.json` tags change for all 606 items, because the catalog is written out as-is (`publish.ts:74`).
- **Fix:** pass only explicitly declared theme/collection into tag generation, as before this commit.

### Medium

**M1. `listTaxonomy(query)` and `--list-taxonomy` count only the current page**
- `recipe.ts:81` counts the returned items, which `limit`/`offset` have already cut (`tags.ts:443-446`). `listTags` counts all matches (`tags.ts:442`), and `tags.test.ts:91-94` pins that behaviour.
- `listTaxonomy({ theme: 'airport', limit: 5 })` reports 5. In the CLI, `--list-taxonomy --limit 5` prints "across 94 matched models" while its counts add up to 5.
- **Fix:** count the taxonomy over all matches inside `searchCatalogEntries`, the same way tag counts are done.

**M2. Themes and PolyFork don't coexist cleanly**
- **PolyFork source plus any theme gives an empty grid with non-zero badges.** There are no local items for the PolyFork source (`browse.ts:156,170`), and a theme limits results to local items (`browse.ts:378-380`). Badges and pills quietly count originals instead (`shelf-taxonomy.ts:73-80,116`). Neither the source handler (`shelf.ts:441-445`) nor the theme handler (`shelf.ts:413-420`) clears the other filter.
- **Typing `collection:` in the search box pulls in all of PolyFork.** llms.txt documents this syntax (`public/llms.txt:39`). The local-only check looks only at sidebar fields (`browse.ts:378`). The query sent to PolyFork drops the collection term (`tags.ts:450-457`), and an empty query asks PolyFork for everything (`polyfork.ts:127`). You get the 14 luggage items followed by every free PolyFork asset. `pack:` already had the same hole.

**M3. Theme and collection ids aren't normalized or namespaced, which is risky for new packs**
- **Aliases:** `hotel` and `hospitality` are separate ids with the same label (`taxonomy.ts:37-38,52-53`), and counts group by the raw id (`taxonomy.ts:238`). A `hospitality` pack next to `hotel` packs gives two identical "Hotel & Hospitality" rows, and with H1 the `hospitality` row also pulls in hotel items tagged `hospitality` (`tags.test.ts:27`).
- **Raw vs normalized ids:** ids keep their original spelling (`taxonomy.ts:198-199`). Search normalizes them (`tags.ts:272-273`) but Studio checks the raw form (`shelf.ts:356,361`). With `themeId: 'Hotel'`, `searchTemplates` works but `setBrowseFilter({theme:'hotel'})` throws.
- **Shared collection ids:** collections are looked up by id alone, and the last theme to use an id wins (`shelf-taxonomy.ts:38-40`). If two themes share a collection id, `setBrowseFilter` switches to the wrong theme (`shelf.ts:363-364`), and a collection-only filter returns both themes' items (`tags.ts:356-358`).
- **Code-prefix fallback applies to every pack:** the 2-letter code table (`taxonomy.ts:157-167`) is used whenever a pack lacks a theme or collection (`taxonomy.ts:201-208`), though it was written only for the base collection (`collections/meta.ts:4`). A new pack with `BS-`, `PR-` or `AT-` codes and no declared taxonomy lands silently in Sci-Fi Stations, Classic Landmarks or Packs & Wearables.
- **Fix:** normalize ids and map aliases in `resolveItemTaxonomy`, limit the prefix table to the base collection, and default the collection to the pack id when only a theme is declared.

**M4. Theme badges count a different set of items than the grid**
- With nothing else filtered, badges count catalog items only (`shelf-taxonomy.ts:85,91`). With source "All assets", though, the grid (`browse.ts:170-175`) and the collection bar (`shelf-taxonomy.ts:114-121,133`) also include saved recipes, which take their template's theme (`browse.ts:111-114`).
- With two saved airport recipes: badge 94, pill 96, grid 96. When other filters are active, the "matching/total" badge mixes the two sets and can read higher than its own total. The source badges split these correctly (`shelf.ts:156-166`).

### Low
- **L1:** `setBrowseFilter({theme:'home-living', collection:'airport-luggage'})` quietly returns theme `airport` (`shelf.ts:363-364`), while an unknown id throws (`shelf.ts:356,361`).
- **L2:** typed `theme:`/`collection:` tokens override the sidebar choice (`tags.ts:272-273` vs `306-311`, fed from `browse.ts:183-189`). The title and chips still show the sidebar value (`shelf.ts:174,201`).
- **L3:** changing category keeps the active collection (`shelf.ts:446-452`). If that leaves it with 0 matches, its pill isn't drawn and nothing shows as pressed (`shelf-taxonomy.ts:121,136-141`). A collection chosen with no theme set skips the 16-pill cap (`:122`), so roughly 38 pills render.
- **L4:** a theme or collection takes the label of the first item seen (`taxonomy.ts:240,248`). If two packs give one theme different labels, the sidebar text depends on pack file order (`meta.ts:53`).
- **L5:** a pack's `packTaxonomy` is dropped silently if it lacks `collectionLabel` (`meta.ts:31`, duplicated at `publish.ts:32`), even though labels already have a fallback (`taxonomy.ts:183-186`). Hints are stored by filename (`meta.ts:72-74`) but looked up by each item's `pack` field (`catalog-core.ts:118`).
- **L6:** each keystroke rescans the catalog up to 8 times before the debounce kicks in (`shelf.ts:226,453`); this commit adds 2 of those (`shelf-taxonomy.ts:85,120`).

### Test gaps
- Exact counts in `taxonomy.test.ts:36-53,105-115` and `check-inventory.mjs:381-382,400,403,407,412` will fail as soon as another airport pack lands. Invariants would hold up better, e.g. `searchCatalog({theme}).total === theme.count`.
- The "auto-discovers" test builds its input by hand (`taxonomy.test.ts:57-101`). It never exercises real pack discovery, so it can't catch L5.
- No tests cover:
  - theme count vs theme filter results (H1)
  - theme ids appearing in legacy tags (H2)
  - `limit`/`offset` in `listTaxonomy` (M1)
  - PolyFork + theme, or `collection:` in the PolyFork query (M2)
  - alias and capitalized ids (M3)
  - `setBrowseFilter` validation (the shelf has no tests at all)
  - escaping of a hostile theme or collection label

### Checked and fine
- **No HTML injection path found.** Every new HTML insertion goes through `escapeHtml`, which covers `& < > " '` (`dom.ts:8-13`), including chips (`shelf.ts:180-183`) and the tile subtitle (`shelf.ts:132`). Ids are validated before use.
- **API parity holds.** `listTaxonomy` is exported from the SDK, the agent API and llms.txt, and `contracts.test.ts:116-130` enforces the docs. `catalog.json` comes from the same builder and hints (`publish.ts:47-58`), so it includes all four taxonomy fields. One nit: the contract test's `setBrowseFilter` stub still returns the old shape (`contracts.test.ts:114`).
- Icons exist, and the tag-pill layout survives the CSS change (`workspace.css:35`).

**Suggested fix order:** H1 and H2 first (small, related changes in `tags.ts`/`catalog-core.ts`), then M1 and M2.

## Findings and disposition

| ID | Finding | Disposition and reason | Repair or follow-up |
|---|---|---|---|
| F0 | Inline `collection:`, `col:`, `theme:`, and `pack:` operators in the search box sent an unqueried request to PolyFork and mixed unrelated remote assets into local taxonomy results (Codex P1#1, Claude M2). | Accepted. `browseAssets` checked sidebar fields only, while `stripTagOperatorsForRemote` stripped local-only operators. | Fixed in `9d155f5` (`src/data/browse.ts`); regression test in `src/data/taxonomy.test.ts`. |
| F1 | Theme filtering matched `tags.includes(theme)` in addition to canonical `record.theme`, causing un-themed saved imports and cross-theme tagged items (e.g. `commercial-ice-dispenser`) to appear in Theme grids while missing from Theme counts (Codex P2#3, Claude H1). | Accepted. Hierarchy membership must be strictly canonical while semantic cross-theme matches stay in `#tag` search. | Fixed in `9d155f5` (`src/data/tags.ts`); regression tests in `src/data/taxonomy.test.ts`. |
| F2 | Passing resolved fallback `theme`/`collection` into `deriveCatalogTags` injected synthetic theme tags into all 606 pre-existing models, and compound `themeLabel` in free-text caused false positives (e.g. `music` matching `sports-play`) and asymmetric negative exclusions (Claude H2, Codex P3#3). | Accepted. Legacy models must retain their pre-existing tags; negative free-text exclusions must inspect the same text surface as positive terms. | Fixed in `9d155f5` (`src/data/catalog-core.ts`, `src/data/tags.ts`); regression tests in `src/data/taxonomy.test.ts`. |
| F3 | `listTaxonomy(query)` and CLI `--list-taxonomy` aggregated over post-`limit`/`offset` sliced items instead of all matches (Codex P2#5, Claude M1). | Accepted. Taxonomy counts must match `listTags` and total match counts regardless of pagination. | Fixed in `9d155f5` (`src/data/tags.ts`, `src/data/recipe.ts`, `scripts/search-catalog.mjs`); regression test in `src/data/taxonomy.test.ts`. |
| F4 | Theme badges and the collection bar counted a different population from the grid under Saved recipes and PolyFork source, and PolyFork + Theme trapped the user in an empty grid (Codex P2#4, Claude M2, Claude M4). | Accepted. Badge totals/matches must use the same eligible source population as the grid, and switching between PolyFork and Theme should clear/exit cleanly. | Fixed in `9d155f5` (`src/studio/shelf-taxonomy.ts`, `src/studio/shelf.ts`, `scripts/check-inventory.mjs`); verified in Vitest and headless Chrome. |
| F5 | Inline `theme:`, `collection:`/`col:`, and `cat:` operators overrode or unioned sidebar filters while leaving stale chips and headings active (Codex P2#2, Claude L2). | Accepted. Structured and inline constraints must intersect (AND) rather than override or widen each other. | Fixed in `9d155f5` (`src/data/tags.ts`); regression tests in `src/data/taxonomy.test.ts`. |
| F6 | Theme/collection IDs were not canonicalized/aliased (`hospitality` -> `hotel`), collections were keyed without their theme (risking cross-theme redirection on shared IDs), and `BASE_PREFIX_TAXONOMY` ran for every pack (Codex P2#6, Codex P3#2, Claude M3). | Accepted. Canonicalize IDs/aliases, isolate collections by composite `(theme, collection)` key, and scope base prefix fallbacks to `collections-base`. | Fixed in `9d155f5` (`src/data/taxonomy.ts`, `src/studio/shelf-taxonomy.ts`, `src/studio/shelf.ts`); regression tests in `src/data/taxonomy.test.ts`. |
| F7 | `setBrowseFilter` partially mutated live filter state before throwing on an invalid collection and silently flipped theme on mismatched `(theme, collection)` patches (Codex P2#7, Claude L1). | Accepted. Validate the full candidate filter state atomically in pure `resolveNextBrowseFilter` before mutating live shelf state. | Fixed in `9d155f5` (`src/studio/shelf-taxonomy.ts`, `src/studio/shelf.ts`); unit tests in `src/data/taxonomy.test.ts`. |
| F8 | Lower-severity polish: deterministic pre-collected shared labels across sibling packs, optional `collectionLabel` in `packTaxonomy`, keeping zero-match active collection pills visible and capped, CLI `--json` collection fields, updated `contracts.test.ts` stub, and non-fragile whole-theme assertions (Codex P3#1/#4/#5, Claude L3/L4/L5/nits). | Accepted. All low-severity findings addressed in the same repair pass; redundant scan count (Claude L6) also trimmed when no saved recipes or narrowing filters are active. | Fixed in `9d155f5` across `src/data/{taxonomy,publish,catalog-core}.ts`, `src/models/expansion/{types,meta}.ts`, `src/studio/shelf-taxonomy.ts`, `scripts/{search-catalog,check-inventory}.mjs`, and tests. |

## Verification

Against repair `9d155f5`:
- Targeted Vitest suite (`taxonomy.test.ts`, `tags.test.ts`, `browse.test.ts`, `filter-state.test.ts`, `contracts.test.ts`, `repo-conventions.test.ts`): 6/6 files, 36/36 tests passed.
- `tsc --noEmit`, `npm run lint` (0 warnings), `npm run build` (app + SDK + modular SDK), and `npm run check:bundle` (308.2 KiB startup JS gzip, 700 templates synced): all passed.
- CLI checks (`--theme airport --list-taxonomy --limit 5 --json` returned 94 across 8 collections; `--collection airport-luggage --limit 2 --json` returned `themeLabel`/`collection`/`collectionLabel`): passed.
- Full headless Chrome `npm run check:studio` + visual inspection of refreshed Studio screenshots: passed.

## Round outcome

Round 0 requested changes on `55e70c6`. All high, medium, and low findings (`F0`–`F8`) were fixed and covered by deterministic regression tests in `9d155f5`; follow-up verification review scheduled in Round 1.
