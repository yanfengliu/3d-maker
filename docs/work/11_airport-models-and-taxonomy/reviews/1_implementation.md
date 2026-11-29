# Review 1: implementation

## Target

Repository `3d-maker`, branch `feat/airport-models`, repair commit `9d155f5` (HEAD `7657a24`) diffed against Round 0 target `55e70c6`. Scope: verification of Round 0 fixes `F0`–`F8` and regression check.

## Reviewers and coverage

- **Codex** (`gpt-6.2-astra`, max effort, read-only sandbox via `fleet/scripts/review.mjs`): inspected diff, verified all 9 Round 0 findings (`F0`–`F8`), executed 36 focused tests, TypeScript, ESLint, app/SDK builds, full Chrome gate, and full Vitest suite (11,335/11,336 — only failure was expected variation guard seeing 18 Hotel Lobby locks already merged on `main` prior to branch merge).
- Path shortening applied when embedding report: local worktree prefix `/Users/yanfengliu/worktrees/airport-models/` shortened to repo-relative paths.

## Reports

### Codex

**Request changes on `9d155f5`.** I reproduced two regressions against `55e70c6`: the “All collections” count can misstate what clicking it opens, and a previously valid theme ID can prevent the catalog from loading.

| Finding | Verification |
|---|---|
| **F0** | All four operators with values made zero PolyFork requests. A bare `col:` still sent an unfiltered request and displayed the remote Park Bench fixture. [tags.ts:281](src/data/tags.ts:281) · [browse.ts:389](src/data/browse.ts:389) |
| **F1** | **Resolved.** Canonical theme counts agreed with search across all 700 originals. The unthemed Airport souvenir and cross-theme hotel ice dispenser matched only through tag search. |
| **F2** | All 606 legacy tag lists matched their pre-taxonomy values, `themeLabel` left free text, and `culinary -culinary` returned zero. Exclusions still use raw tag spelling while positive terms normalize it. `carry_on -carry_on` returned seven models. [tags.ts:406](src/data/tags.ts:406) · [tags.ts:416](src/data/tags.ts:416) |
| **F3** | Both SDKs counted all 94 Airport entries with `limit:0, offset:9999`. CLI `--limit` also passed. The CLI still consumes `--offset` as search text, so adding `--offset 2` reported one Airport match. [search-catalog.mjs:53](scripts/search-catalog.mjs:53) |
| **F4** | Saved-recipe badges agreed with the grid. **New regression:** on Originals, a collection-only Luggage filter displayed “All collections 94”; clicking it opened 700 originals. Also, switching to PolyFork with `collection:'all'` retained an inherited Airport theme and returned zero. [Count](src/studio/shelf-taxonomy.ts:340) · [Click handler](src/studio/shelf.ts:395) · [Source transition](src/studio/shelf-taxonomy.ts:176) |
| **F5** | All reported sidebar/operator conflicts now intersect correctly. An inherited remote gap remains: with PolyFork selected, `cat:character bench` returned a prop because the request used only the sidebar category. [browse.ts:413](src/data/browse.ts:413) |
| **F6** | Aliasing, base-prefix scoping, and explicit `(theme, collection)` pairs passed. From All themes, `{collection:'staff'}` still selected both fixture branches and pressed both pills. **New regression:** declaring `themeId:'constructor'` now throws during catalog construction because the alias lookup returns an inherited function. [Collection resolution](src/studio/shelf-taxonomy.ts:157) · [Pill state](src/studio/shelf-taxonomy.ts:348) · [Alias lookup](src/data/taxonomy.ts:191) |
| **F7** | Unknown collections and explicit mismatches threw atomically. Through the browser API, `{source:'saved',query:42}` threw **after** changing the source. The next empty patch also threw. [Unchecked query](src/studio/shelf-taxonomy.ts:196) · [Live mutation](src/studio/shelf.ts:344) |
| **F8** | Optional labels, CLI JSON fields, the contract stub, and zero-match pill visibility passed. Core starters still bypass shared labels, so filtering can rename the same branch. A zero-match pill can become the 17th pill. Whole-theme totals are dynamic, but a sibling pack adding a 15th luggage model still fails both gates. [Labels](src/data/catalog-core.ts:150) · [Pill insertion](src/studio/shelf-taxonomy.ts:329) · [Unit gate](src/data/taxonomy.test.ts:91) · [Chrome gate](scripts/check-inventory.mjs:410) |

All 36 focused tests, TypeScript, ESLint, the app and SDK builds, and the full Chrome gate passed. Full Vitest passed **11,335 of 11,336** tests. The variation guard flagged 18 Hotel locks on current `main` that are absent from both reviewed revisions. [Variation guard](src/models/variations-guard.test.ts:55)

## Findings and disposition

| ID | Finding | Disposition and reason | Repair or follow-up |
|---|---|---|---|
| F9 | Prototype-inherited lookup in `THEME_ALIASES[clean]` caused `themeId: "constructor"` to return `Object.prototype.constructor` and crash catalog construction (regression from Round 0 F6 fix). | Accepted. Guard all static taxonomy record lookups with `Object.hasOwn`. | Fixed in `5619d49` (`src/data/taxonomy.ts`); regression test in `src/data/taxonomy.test.ts`. |
| F10 | Collection-only filter on Originals showed "All collections 94" while clicking it opened all originals; switching to PolyFork with `collection: "all"` retained inherited theme; ambiguous `{ collection: "staff" }` from All themes pressed multiple pills; zero-match pill could be 17th pill (regressions/edge cases on F4, F6, F8). | Accepted. Compute `totalMatches` before scoping pills, clear `theme`/`collection` independently on PolyFork switch, reject ambiguous collection without theme, and cap zero-match insertion to 16 pills. | Fixed in `5619d49` (`src/studio/shelf-taxonomy.ts`); regression tests in `src/data/taxonomy.test.ts`. |
| F11 | Runtime non-string `query` or non-array `tags` passed through browser API `setBrowseFilter` threw after mutating live filter state; bare `col:` operator queried PolyFork; underscore exclusion `carry_on -carry_on` missed normalized tags; CLI ignored `--offset`; core starters skipped shared label lookup; hardcoded `14`/`10` collection assertions would break if another pack added to those collections (edge cases on F0, F2, F3, F7, F8). | Accepted. Validate runtime `query`/`tags` types inside `resolveNextBrowseFilter`, treat empty operator values as impossible local-only queries, normalize negative exclusion tags, add CLI `--offset`, apply shared labels to core starters, and use `>=` + live API counts on cross-pack collections. | Fixed in `5619d49` (`src/data/{tags,catalog-core}.ts`, `src/studio/shelf-taxonomy.ts`, `scripts/{search-catalog,check-inventory}.mjs`, `src/data/taxonomy.test.ts`). |
| F12 | Inherited pre-existing remote gap (F5 note): with PolyFork selected, inline `cat:character` in the text box still sent the sidebar category to PolyFork rather than forwarding inline `cat:`. | Noted (minor inherited pre-existing behavior outside taxonomy scope; sidebar category control handles PolyFork class filtering). | No change required for this deliverable; keep tracked here. |

## Verification

Merged latest `origin/main` (`1807b2a`, including the sibling `hotel-lobby` 18-model pack) cleanly into `feat/airport-models`, confirmed live taxonomy auto-discovers 11 themes / 718 models (`Airport & Travel` 94 across 8 collections, `Hotel & Hospitality` 18 in `Lobby, Entry & Reception`), and ran full `npm run verify`, `npm run check:studio:ci`, and `npm run check:studio` on the merged tree.

## Round outcome

Round 1 caught two real regressions (`F9`, `F10`) and small edge cases (`F11`), all repaired with deterministic regression tests in `5619d49`. One minor inherited remote gap (`F12`) is noted. Ready for full gate verification and merge to `main`.
