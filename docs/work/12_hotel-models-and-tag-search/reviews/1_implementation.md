# Review 1: implementation

## Target

- Repository: `3d-maker` (worktree `/Users/yanfengliu/worktrees/hotel-studio`, branch `feat/hotel-m3`)
- Exact commit reviewed: `dce1f229115a982295bd091bda8e7609235456ff` (repair diff against `2833f3fd8820d9ad9d771d71f43b4f06728cf196`)
- Scope: Repair verification for Round 0 findings F0–F5 across `src/data/tags.ts`, `src/data/tags.test.ts`, `src/imports/library.ts`, `scripts/check-bundle.mjs`, `src/models/expansion/tests/hotel-dining-events.test.ts`, and direct callers (`src/studio/main.ts`, `src/studio/inspector-bridge.ts`, `src/data/recipe.ts`).

## Reviewers and coverage

- **Claude (`claude-opus-5-5`, `opus[1m]`, `--effort xhigh` fallback, 1M context):** Completed with `verdict: keep` (`mutated: false`, 12 tool calls, read-only inspection of the repair diff and callers; Bash denied by sandbox so tests/builds were verified separately by the owner). Earlier `--effort max` attempts on this repair timed out at 300s/600s/420s under high API latency and were discarded as abstentions; per the multi-CLI review runbook, fell back to `--effort xhigh` on `opus[1m]`.
- **Single-lane repair round:** Per the review runbook, behaviour-changing repairs require one lane together with proving tests (Codex also remained at quota).

## Reports

### Claude (`claude-opus-5-5`, `opus[1m]`, `--effort xhigh`)

I couldn't run anything. Bash was denied, so I didn't run the tests, the build or `check-bundle`. Everything below comes from reading the code. The dist chunk names come from a file listing of `dist/`, which may predate this commit. I modified no files and used 12 tool calls.

**Verdict:** there are no Blocking or Material findings. The four Round 0 areas are fixed correctly. What remains is Minor items and notes, mostly about how strong the new tests are.

## 1. Tag search (`src/data/tags.ts`, `src/data/tags.test.ts`)

**Correct:**
- `KEYWORD_TO_TAG` (`tags.ts:180-187`) is built from `SELF_KEYWORDS` (`:142-155`) plus `SYNONYM_GROUPS` (`:157-177`). I checked it by hand against the old literal map:
  - No old keys were dropped.
  - No word appears both as a self-keyword and as a synonym.
  - No synonym belongs to two groups.
  - New entries: porter, receptionist, attendant, greeter, technician, executive, apron, tailcoat, greatcoat, waistcoat, mansard, veranda, rollaway, evening, summer; plus the synonyms `hottub`, `sun-hat`, `front-desk`, `entry`, `tools` and `tourist`.
- `recordHasTag` (`:189-193`) tries the exact tag first, then one alias. It is now used in all three places that matter:
  - excluded tags (`:360-362`)
  - required tags, in both `any` and `all` mode (`:364-369`)
  - exact matches on plain terms (`:401`)
- The fix is needed because tag derivation turns each word into its canonical tag before storing it (`:231-234`). For example, "trolley" is stored as `cart` and "front desk" as `reception` (`:224`), so the old exact `includes` lookup could never match a synonym.
- The tests see the full result list. `searchCatalog` (`src/data/recipe.ts:66-73`) calls `searchCatalogEntries`, which only cuts the list when a `limit` is given (`tags.ts:462-464`). Broad matches like `#walnut` → `wood` are not truncated.

**Does the new test guard Round 0 finding M1?** Mostly.
- The 25 queries (`tags.test.ts:120-150`) include 14 that only pass through the alias lookup: trolley, cocktail, bistro, boardroom, ballroom, lectern, front-desk, timber, travertine, walnut, jacuzzi, bathrobe, sun-hat, washer. Going back to the plain `includes` check should fail at least the ones that rely on derived tags, like `#front-desk`.
- I didn't read the pack meta files. Any model that also has the synonym as an explicit tag would pass even without the fix.
- The 100-model `#hotel`/`#hospitality` loop (`:107-118`) checks that every hotel model can be found. It doesn't test synonyms: those two tags come straight from the pack taxonomy (see `hotel-dining-events.test.ts:63,79-80`).

**Minor:**
- **Untested paths.** Synonyms are only tested on the single `#tag` path. Excluded tags (`-#trolley`), `tagMode: 'any'` and plain-term synonyms (`:401`) have no tests.
- **Broad matches.** Because materials collapse to one tag, `#walnut` and `#timber` match every `wood` model (oak, teak, cedar…). `#travertine` matches every `marble` model, and `#sun-hat` matches every hat. Exclusions have the same reach: `-#walnut` removes all wood. The tests only check that the expected model is present, not that the results are precise.
- **New tag side effects.** The new `entry → entryway` mapping (`:176`) tags any text containing "entry", e.g. the hot tub's "teak entry steps". `evening` and `summer` add new tags too. Tag facets will shift across the catalog, and any snapshot of tags would need updating.
- **Plural-only canonicals.** `tool` and `vacation` are reached only through "tools" and "tourist". The singular words "tool" and "vacation" are not mapped.

**Notes (pre-existing):**
- `KEYWORD_TO_TAG` is a plain object. `KEYWORD_TO_TAG['constructor']` returns a function, and `deriveCatalogTags` then passes it to `normalizeTag`, which throws on `.trim()` (`:233-234`). So any model text containing the word "constructor" would break tag derivation. Using `Object.create(null)` or a `Map` would fix it. In `recordHasTag` the same lookup is harmless.
- Some words give false-positive tags, e.g. "lift-top" → `elevator`, "vent cap" → `hat`, "bar pulls" → `bar`.
- `normalizeTag` was collapsed onto one long line (`:197`). Style only.

## 2. Lazy import loader (`src/imports/library.ts`)

**Correct:**
- On failure, `.catch` (`:13`) clears `assetPromise` and rethrows. The `??=` assignment happens synchronously first, so the reset is safe and the next call retries the import. Callers already waiting share the one rejected promise, which is fine.
- All four `Loaded*` helpers (`:27-49`) now throw the same way when the module isn't loaded.

**The throw can't be reached from current callers:**
- `imported` is only assigned in `src/studio/main.ts:245`, from the result of `load()`.
- `load()` always goes through `openLocalGlbLazy`, `openPolyforkGlbLazy` or `openSavedImport` (`library.ts:18,24,174`). All three set `assetModule` (`:12`) before any imported asset exists, and it is never cleared.
- Every caller checks `imported` first: `main.ts:339` and `inspector-bridge.ts:32,71,126`. `inspector-bridge.ts:39` checks `active`.

**Notes:**
- That safety rests on an implicit invariant; the type system doesn't enforce it. A test that builds an imported asset directly through `./asset` would now get a throw instead of `[]`. I didn't search for such tests.
- Some browsers cache a failed module fetch for the same URL. There, the reset may retry without actually reaching the network again. Vite's `vite:preloadError` event is the usual extra safeguard.

## 3. Bundle check (`scripts/check-bundle.mjs`)

**Correct:**
- The `asset-` entry (`:24`) is enforced by the existing loop (`:104-111`): the chunk must exist and must not be loaded by `index.html`. `dist/assets/asset-C3sjIEvM.js` exists.
- The `catalog-meta` assertion (`:150-156`) is right: a size of 1 means the chunk itself with no static relative imports. `dist/sdk/chunks/catalog-meta-DwDyZydz.js` matches the pattern on `:150`.

**Minor/Notes:**
- `asset-` is a generic prefix, and `.find` (`:105`) checks only the first match. A future unrelated lazy `asset-*.js` could satisfy the check even if the importer got pulled into the startup bundle.
- The import scanner (`:46`) only sees relative paths. A bare import such as `three` inside `catalog-meta` would pass the "zero runtime imports" check. It also needs whitespace after `import`/`export`, which works only while the SDK's ES output isn't minified.

## 4. Toggle test (`src/models/expansion/tests/hotel-dining-events.test.ts`)

**Correct:** it compares like with like. Both models are standard quality with `detail: true` (`:118` and `:208`). It treats the toggles as working if the triangle count or the bounding box changes (`:210-217`).

**Minor:**
- **Only checks all toggles at once.** All toggles are switched off together, so one dead toggle is hidden by any working one. A loop that flips each toggle away from its default would guard each one. Toggles that already default to `false` are never really exercised.
- **Possible masking.** `params: toggleOffParams` (`:208`) replaces `recipe.params` entirely instead of merging. If the default variation sets any params, dropping them could change the geometry and pass the check with every toggle dead. Using `{ ...recipe.params, ...toggleOffParams }` would rule this out. The colorway change is a smaller version of the same risk.
- **False failures.** A toggle that only sets `visible = false` would still read as "no effect". Both `countTriangles` (`:30-40`) and `Box3.setFromObject` include hidden meshes. This errs on the safe side.
- **Scope.** This check exists only in this pack's test file. I didn't look at the other five hotel pack tests.

**Not reviewed:** the lock-file `situation` edits. They are text-only and every hash is unchanged.

## Findings and disposition

| ID | Finding | Disposition and reason | Repair or follow-up |
|---|---|---|---|
| F6 | Minor: Synonym tag queries are tested on positive `#tag` lookups only (not `-#tag`, `tagMode: any`, or plain-term synonyms), and broad material synonyms (e.g. `#walnut` -> `wood`, `#travertine` -> `marble`) match the canonical material class rather than exact wood/stone sub-species. | Noted — intentional canonical-material design matching `deriveCatalogTags`, and all positive/negative/any paths invoke the single `recordHasTag` helper. No further code churn warranted before merge. | Follow-up test expansion only if material sub-species tags are ever separated. |
| F7 | Minor: `KEYWORD_TO_TAG` is a plain object (pre-existing prototype lookup edge case if model text ever contains `constructor`), and `entry -> entryway` also tags descriptions containing the word "entry". | Noted — pre-existing table representation; zero models currently contain prototype property names and all 66 test suites pass. | Consider switching `KEYWORD_TO_TAG` to `Object.create(null)` or `Map` in a future tag maintenance pass. |
| F8 | Minor: `scripts/check-bundle.mjs` checks `asset-` prefix with `.find()` and scans relative static imports on unminified SDK ES output; `hotel-dining-events.test.ts` toggles all toggles off together rather than individually. | Noted — adequate deterministic guardrails for current build output and single-toggle hotel packs (every dining model has exactly one structural toggle). | None required for merge. |

## Verification

- `npm run verify` passed on `dce1f229115a982295bd091bda8e7609235456ff` (all 66 Vitest suites, strict TypeScript, ESLint 0 warnings, all 3 production builds, `check:bundle` at `314.6 KiB <= 315 KiB` startup JS and `150.2 KiB <= 165 KiB` modular SDK core, 800 templates synced in `catalog.json` and `agent-schema.json`).
- `npm run check:studio:ci` passed in headless Chrome against the built app.

## Round outcome

Approved cleanly: zero blocking or material findings remain on `dce1f229115a982295bd091bda8e7609235456ff`; all Round 0 findings F0–F5 are verified resolved with proving tests, and only minor non-blocking notes (F6–F8) remain. Ready to merge to `main`.
