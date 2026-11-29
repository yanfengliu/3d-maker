# Review 0: implementation

## Target

- Repository: `3d-maker` (worktree `/Users/yanfengliu/worktrees/hotel-studio`, branch `feat/hotel-m3`)
- Exact commit reviewed: `2833f3fd8820d9ad9d771d71f43b4f06728cf196` (diff against base `448ab3c`)
- Scope: Milestone 3 implementation of the 100-model hotel expansion and tag-search work unit — lazy GLB paint loading (`src/imports/asset.ts`, `src/imports/library.ts`, `src/studio/main.ts`, `src/studio/inspector-bridge.ts`), modular SDK `catalog-meta` chunk splitting (`vite.config.ts`), compacted hotel expansion metadata (`src/models/expansion/meta/hotel-*.ts`), sharded lockfiles (`src/models/locks/hotel-*.lock.json`), and Milestone 3 packs/tests (`hotel-dining-events`, `hotel-people`, `hotel-architecture-ops`).

## Reviewers and coverage

- **Claude (`claude-opus-5-5`, `opus[1m]`, `--effort max`, 1M context):** Completed with `verdict: keep` (`mutated: false`, 37 tool calls, read-only repo inspection against `2833f3f`, no tests/builds executed in lane). Earlier full-diff attempts (`hotel-m3-r0` at 420s and `hotel-m3-r0-claude` at 780s) timed out while auditing geometry builders line by line and were discarded as abstentions; this scoped run completed cleanly.
- **Codex (`gpt-6.2-astra` / `gpt-6.2-sol` / `gpt-6.1-terra` / default, `max` effort):** Abstained across all flagship candidates due to Codex account usage/quota exhaustion (`Codex usage/quota limit reached`, `verdict: abstain`).

## Reports

### Claude (`claude-opus-5-5`, `opus[1m]`, `--effort max`)

I found nothing blocking. There's **one material issue**: the metadata compaction removed tags that tag derivation can't rebuild, so some `#tag` searches no longer find hotel models. Everything else is minor: missing tests or guards, plus one stale-lock-text drift.

**What I couldn't run:** I ran no tests and no build. The shell command I'd have used to compare old and new tags for all 100 models was denied. So the lost-tag list below only covers the parts of the diff I read (11 of 16 dining items, HP-01..06, HO-01..05, the first rooms entries). Treat it as a minimum. For the SDK chunk checks I used the existing `dist/sdk` build, which already contains this commit's shortened descriptions.

## Material

**M1: The compaction dropped searchable tags that derivation doesn't rebuild.**
- `makeHotelMeta` keeps explicit tags as written (`src/models/expansion/hotel-meta-helpers.ts:75`). Derivation only adds tags for words listed in `KEYWORD_TO_TAG` (`src/data/tags.ts:143-207`, applied at `:252-256`). It maps synonyms to a single standard tag (e.g. `trolley` to `cart`).
- Searches like `#tag`, `tag:`, `tags:[...]` only clean up the text with `normalizeTag` and never apply that synonym mapping (`tags.ts:292-296`, `:319-321`). So any removed tag that was a synonym, or had no mapping, is now gone from tag search.

| Lost tag | Model (current `tags` line) | Why derivation doesn't restore it |
|---|---|---|
| `trolley` | hero `room-service-trolley` (`meta/hotel-dining-events.ts:23`), `brass-carving-gueridon` (`:47`) | mapped to `cart` (`tags.ts:158`) |
| `cocktail` | `fluted-cocktail-bar-counter` (`:57`) | mapped to `bar` (`tags.ts:165`) |
| `bistro` | `curved-bistro-dining-booth` (`:87`), `restaurant-maitre-d-stand` (`:117`) | mapped to `restaurant` (`tags.ts:189`) |
| `boardroom`, `ballroom`, `lectern` | `executive-boardroom-table` (`:97`), `ballroom-speaker-lectern` (`:107`) | mapped to `conference` / `banquet` / `podium` (`tags.ts:190`, `:153`) |
| `porter`, `receptionist`, `front-desk`, `tailcoat`, `attendant`, `apron`, `greeter`, `greatcoat`, `waistcoat` | HP-01..06 (`meta/hotel-people.ts:25,35,45,55,65,75`) | no mapping; the phrase "front desk" becomes `reception` (`tags.ts:245`) |
| `entry` | HP-06 (`meta/hotel-people.ts:75`) | renamed to `entryway`, probably on purpose |
| `mansard`, `veranda` | HO-01, HO-03 (`meta/hotel-architecture-ops.ts:23,45`) | no mapping |
| `timber`, `travertine` | HO-03, HO-04 (`meta/hotel-architecture-ops.ts:45,56`) | mapped to `wood` / `marble` (`tags.ts:198-200`) |
| `walnut` | `upholstered-king-bed` (`meta/hotel-rooms.ts:23`) | mapped to `wood` (`tags.ts:199`) |

- **No test catches this.** The per-pack tests only check for `hotel`/`hospitality` on meta items (`hotel-dining-events.test.ts:79-80`, `hotel-people.test.ts:81`). `tags.test.ts:67-91` only pins airport and home examples.
- **Fix:** put the non-derivable tags back. They're a few short strings each, so the startup cost is tiny. The alternative is mapping synonyms at query time. Either way, add a snapshot test of the final tags for each of the 100 models.

## Minor / Notes

### 1. Lazy-loaded paint
- **Checked, OK: no null-module race.** `assetModule` is set in the first `.then` of the dynamic import (`library.ts:10-13`, outside the diff). That happens before `openLocalGlbLazy`, `openPolyforkGlbLazy` or `saveImport` (`library.ts:15-23`, `:112`) can create or use an asset. I didn't read the body of `openSavedImport`.
- **Checked, OK: re-exports.**
  - Studio code only reaches `../imports` through `import type` (`export-flow.ts:4`, `dialogs.ts:5`, `inspector.ts:4`, `model-paint.ts:2`). So the paint re-export at `imports/index.ts:3` doesn't load paint at startup.
  - Tests import `./paint` directly (`capabilities.test.ts:8`).
  - `asset.ts:16-17` re-exports the three paint helpers, so the module's types stay correct.
- **Minor: the wrappers fail in two different ways.**
  - Two of them fail silently: `listLoadedImportPaintSlots` returns `[]` and `pickLoadedImportPaintSlot` returns `null` (`library.ts:30-38`). The other two throw (`:26`, `:43`).
  - If an `ImportedAsset` is ever created outside the lazy loader (a test, or a future code path), three things happen with no error: the eyedropper hides (`inspector-bridge.ts:71-73`), the paint panel is empty (`:126`) and `paintSlots()` returns `[]` (`main.ts:339`).
  - The picker would also show a misleading "No editable paint slot" message (`inspector-bridge.ts:40`).
- **Minor: nothing guards the new lazy boundary.** `REQUIRED_LAZY_CHUNKS` in `scripts/check-bundle.mjs:19-26` has no entry for the import/paint chunk. A future static import of `../imports/paint` would pull paint back into startup, and only the size budgets (`:89-96`) might catch it.
- **Note (existed before this commit):** `assetPromise ??=` keeps a failed dynamic import for the whole session (`library.ts:11`). After one failed chunk fetch, every later cold import fails with no retry.

### 2. `catalog-meta` chunk in the modular SDK
- **Checked, OK.** `dist/sdk/chunks/catalog-meta-DwDyZydz.js` imports nothing, so it can't create a circular import or pull in pack code. It already contains this commit's text (`:4081`). `core.js` and all 36 `packs/*.js` import it, and pack users already need core, so it adds no new cost.
- **Minor: the chunk's contents aren't asserted.**
  - Rolldown also pulls a matched module's dependencies into the chunk, and the regex matches everything under `expansion/meta*` (`vite.config.ts:42`, `:60`). So any runtime import later added to a meta file would end up in the chunk loaded at startup.
  - The only guards are the "no three import" text check (`hotel-dining-events.test.ts:86-89`) and the size budgets.
  - `check-bundle.mjs:148-164` follows the SDK import graph but never asserts that `catalog-meta` imports nothing. A one-line assertion would lock that in.

### 3. Tags, taxonomy, locks
- **Minor: nothing tests that `#hotel` and `#hospitality` each return all 100 models.**
  - It's true by construction (`hotel-meta-helpers.ts:75`; explicit tags are kept at `tags.ts:230`), but no test checks the count.
  - `tags.test.ts:67` and `scripts/check-inventory.mjs:360-363` only test `#airport`. The counts in `taxonomy.test.ts:63,82` compare against the registry itself.
  - The acceptance criteria name this capability, so a simple total check for each of the two tags is worth adding.
- **Checked, OK: lock sharding is sound.**
  - The six hotel shards hold exactly 100 entries (18/20/16/16/15/15).
  - The merge rejects duplicate keys across the base lockfile and shards (`lock-store.ts:41-46`).
  - It also checks each file's header (`:20-24`, `:37-39`) and loads shards in sorted order (`:74-76`).
- **Minor: stale `situation` text in two shards.** This commit shortened the `hotel-rooms` and `hotel-bath-spa` descriptions but didn't regenerate their lock shards. Their `situation` fields still hold the old long text (`hotel-rooms.lock.json:8`), while the new shards carry the new text (`hotel-people.lock.json:7`). Lock checks only compare hashes (`fingerprint.ts:187-189`), so CI won't notice. Regenerating those two shards fixes it.

### 4. Packs and tests
- **Checked, OK.**
  - The dining test pins the count (16) and that pack and meta ids are in the same order (`hotel-dining-events.test.ts:65-72`).
  - All 11 dining toggle names I sampled are read by the builders (`kits/hotel-dining-a.ts:159,261,329,388,456`; `kits/hotel-dining-b.ts:103,153,199,253,299,340`).
  - The people tests check the 19-bone rig (`hotel-people.test.ts:194-206`).
- **Minor: the dining toggle test can't catch a broken toggle.** It turns every toggle off at once and only checks build-quality invariants (`hotel-dining-events.test.ts:199-210`). The architecture-ops test also asserts that turning a toggle off reduces the vertex count (`hotel-architecture-ops.test.ts:260-269`). Without that, a misspelled toggle name in meta would pass silently.
- **Note: the hero trolley's rig changed.** The casters now rotate on `z` instead of `x`, and the cloche lift dropped from 0.16 to 0.07 (`packs/hotel-dining-events.ts:63-65`). Its lock shard was created in this same commit and these packs aren't on `main` yet, so no lock repair record is needed. The 0.07 lift is small and worth a quick look.

These citations are outside this commit's diff: `library.ts:10-13`, `tags.ts:143-321`, `hotel-meta-helpers.ts:75`, `lock-store.ts:20-76`, `fingerprint.ts:187-189` and `check-bundle.mjs:19-26`, `:148-164`.

### Codex (abstained)

Abstained across all flagship candidates (`gpt-6.2-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, default at `max` effort): Codex usage/quota limit reached before a report could be produced.

## Findings and disposition

| ID | Finding | Disposition and reason | Repair or follow-up |
|---|---|---|---|
| F0 | Material M1: Metadata compaction removed explicit synonym/domain tags not rebuilt by `deriveCatalogTags` or matched by query-time `normalizeTag` (`#trolley`, `#cocktail`, `#bistro`, `#boardroom`, `#ballroom`, `#lectern`, `#porter`, `#receptionist`, `#front-desk`, `#walnut`, `#timber`, `#travertine`, etc.), with no catalog-level regression test. | Accepted — real user-visible search regression. Added domain keywords to `KEYWORD_TO_TAG`, added query-time synonym alias resolution (`recordHasTag`) across required/excluded/plain terms in `src/data/tags.ts`, and added deterministic catalog tests covering all 100 hotel models and 25 synonym/domain `#tag` queries. | Fixed in `dce1f229115a982295bd091bda8e7609235456ff`, verified in Round 1 (`1_implementation.md`). |
| F1 | Minor: Lazy import paint wrappers in `src/imports/library.ts` mixed silent fallbacks (`[]`/`null`) with throws, and failed dynamic import cached rejected `assetPromise` for the session. | Accepted — cheap hardening that makes all four `*LoadedImport*` wrappers fail consistently and allows retry after a transient chunk load failure. | Fixed in `dce1f229115a982295bd091bda8e7609235456ff`, verified in Round 1. |
| F2 | Minor: `scripts/check-bundle.mjs` lacked explicit assertions keeping the lazy GLB import/paint chunk out of startup JS and verifying `catalog-meta` has zero static runtime imports. | Accepted — locks both bundle invariants deterministically in CI. | Fixed in `dce1f229115a982295bd091bda8e7609235456ff`, verified in Round 1. |
| F3 | Minor: No catalog-level test asserted that `#hotel` and `#hospitality` each return all 100 new hotel models. | Accepted — explicitly required by acceptance criteria. | Fixed in `dce1f229115a982295bd091bda8e7609235456ff` (`src/data/tags.test.ts`), verified in Round 1. |
| F4 | Minor: `hotel-rooms.lock.json` and `hotel-bath-spa.lock.json` retained pre-compaction `situation` descriptions (hashes unchanged). | Accepted — refreshed both lock shards cleanly via `npm run variations:lock` with zero hash changes. | Fixed in `dce1f229115a982295bd091bda8e7609235456ff`. |
| F5 | Minor: `hotel-dining-events.test.ts` did not assert that turning structural toggles off alters built geometry. | Accepted — added triangle-count / bounding-box delta assertion when toggles are turned off. | Fixed in `dce1f229115a982295bd091bda8e7609235456ff`, verified in Round 1. |

## Verification

- Against `2833f3f`: `npm run verify` (all 66 Vitest suites, ESLint 0 warnings, TypeScript strict, 3 Vite builds, `check:bundle` at 314.8 KiB startup JS / 150.4 KiB SDK core), `npm run check:studio:ci`, full `npm run check:studio`, and 6/6 fresh-session visual hero approvals passed.
- Against repair `dce1f22`: `npm run verify` (including new `tags.test.ts` 100-model and 25-synonym checks, `hotel-dining-events.test.ts` toggle-delta check, `check:bundle` at 314.6 KiB startup JS / 150.2 KiB SDK core with `asset-` lazy and `catalog-meta` zero-import assertions) and `npm run check:studio:ci` passed.

## Round outcome

Zero blocking findings; one material finding (F0) and five minor findings (F1–F5) were accepted and fixed in `dce1f229115a982295bd091bda8e7609235456ff`. Proceeded to Round 1 verification (`1_implementation.md`). Codex coverage was unavailable due to account quota exhaustion.
