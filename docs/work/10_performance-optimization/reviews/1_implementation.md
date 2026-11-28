# Review 1: implementation

## Target

Repository `3d-maker`, Milestone 3 branch `perf/m3-modular-sdk-motions` (base `b4a66f9`, final verified commit on branch after review fixes). Scope: `src/virtual-modules.d.ts`, `src/animation/{pack-format,pack-plugin,hydrate,library,lazy,pack-format.test}.ts`, `src/models/{build-core,studio-build,variations-meta,capabilities}.ts`, `src/models/collections/index.ts`, `src/sdk-core.ts`, `src/sdk-motions.ts`, `src/studio/{viewport,main,export-flow}.ts`, `vite.config.ts`, `vitest.config.ts`, `package.json`, `scripts/{check-bundle,check-studio}.mjs`, and `public/llms.txt`.

## Reviewers and coverage

- Independent read-only code reviewer (`d89d8584-b137-4c52-808c-67169f25fdd9`, role `M3 SDK & Motions Code Reviewer`): adversarial lens across the binary FMBP motion codec, endianness and Int16 delta validation, lazy per-clip hydration across model swaps and imported GLB exports, modular `dist/sdk/` bundle chunks and singleton integrity, backward-compatible `dist/studio-sdk.js`, and verification scripts. Full read access to all Milestone 3 files, built bundles, and repository callers; completed a focused re-verification pass after all fixes landed.

## Reports

### M3 SDK & Motions Code Reviewer (initial pass)

Adversarial audit of Milestone 3 (`perf/m3-modular-sdk-motions` vs `b4a66f9` in `/Users/yanfengliu/worktrees/3d-maker-opt-m3`).

#### High

1. **Lazy placeholder duplication, disposed-model memory leak, and in-flight race on `swap(built, false)`**
   - Files: `src/animation/hydrate.ts:70-108`, `src/studio/main.ts:89-97, 130-132`
   - Root cause:
     - On a same-template rebuild (changing `quality`, `detail`, `params`, or `variation` on any humanoid such as `field-pilot`, `survey-bot`, or `medieval-knight`), `src/studio/main.ts:131` runs `model.animations.push(...previous.animations.slice(model.animations.length))`, copying unhydrated 0-track placeholder `AnimationClip` objects onto the newly built `model` without adding `model` to `attachedModels` (`hydrate.ts:13`).
     - **Deterministic clip duplication (87 -> 172 clips)**: If `attachLazyMotionPack(model, pack)` subsequently runs on `model` — which happens deterministically in `?shot=1&noui=1` (`shot-only`) mode on the next `listClips()` or `playClip()` call (`main.ts:92-95`), or whenever an SDK user transfers clips onto another model — `attachedModels.has(model)` is `false`. Inside `hydrate.ts:83-96`, `sameNameClips` matches each existing 0-track placeholder by name and duration (`<= 1e-4`), binds a full 16-track `prebound` clip, and calls `sameMotion(model, placeholder, prebound)` (`duplicates.ts:19`), which returns `false` because `0 !== 16` tracks. Every library clip is then appended a second time with `(library)` / `(library 2)` suffixes, leaving 85 broken 0-track placeholders alongside 85 eagerly decoded duplicates.
     - **Disposed-model leak & repeated rig traversal**: Every copied unhydrated placeholder keeps `{ model: previous, rig }` in `lazyBindings` (`WeakMap<AnimationClip, LazyClipBinding>`), pinning the disposed `previous` `T.Group` (bones, skeleton, userData) in memory until all 85 clips are hydrated or the user switches assets, and forcing `characterRig(model)` to recompute on every single clip hydration (`hydrate.ts:47`).
     - **Lost motions race**: If `swap(built, false)` runs while the initial `loadCharacterAnimations()` fetch is still in flight, `previous.animations.slice(model.animations.length)` is `[]`, `swap(built, false)` never calls `attachCharacterAnimations(built, ...)`, and when the fetch finishes `onMotionsReady(previous, ...)` returns early (`main.ts:81`: `stage.model !== previous`), leaving the character permanently stuck with only its 2 native clips.
   - Fix:
     - In `src/animation/hydrate.ts:84-93`, check `lazyBindings.get(clip)` inside `sameNameClips`: if an existing clip is an unhydrated lazy placeholder for the same motion (`existing.pack === pack && existing.index === index`, or comparing decoded motion), treat it as a duplicate and refresh its binding to `{ model, rig }` instead of passing a 0-track placeholder into `sameMotion`.
     - In `src/studio/main.ts:130-132`, replace the raw `previous.animations.slice(...)` transfer for characters with `attachCharacterAnimations(model, () => { onMotionsReady(model, hadClips); })` whenever `!shot-only` or `previous.animations.length > model.animations.length` (instant & synchronous once `loadedRuntime` is cached, rebinds placeholders cleanly to the new `model` so `previous` is GC'd, marks `model` in `attachedModels`, and attaches once fetched if still downloading).

2. **`hydrateCharacterClip` in `src/animation/lazy.ts` is a silent no-op for packs loaded via `loadCharacterAnimations(customUrl)`**
   - Files: `src/animation/lazy.ts:11, 25-59` (callers: `src/studio/viewport.ts:265, 386`)
   - Root cause: `loadCharacterAnimations(packUrl)` skips setting `loadedRuntime` when `packUrl` is passed (`lazy.ts:41`), yet `hydrateCharacterClip(model, clip)` gates on `if (!clip || !loadedRuntime) return clip ?? null;` (`lazy.ts:57`). Even though `hydrate.ts` already stores `{ pack, index }` per placeholder in `lazyBindings`, `hydrateCharacterClip` never delegates to `hydrate.hydrateCharacterClip`, leaving clips permanently at 0 tracks (frozen playback in `Viewport.bindClip` and permanently caching rest bounds in `Viewport.clipBounds`).
   - Fix: Store `let loadedHydrate: typeof HydrateModule | null = null;` unconditionally whenever `import('./hydrate')` resolves in `loadCharacterAnimations`, and gate `hydrateCharacterClip` on `loadedHydrate` instead of `loadedRuntime`.

#### Medium

3. **Redundant `ensureCharacterAnimations(model)` on `snapshot.root` during imported humanoid GLB export**
   - Files: `src/studio/export-flow.ts:22-24, 42-45`
   - Root cause: Line 23 already runs `if (source) await ensureCharacterAnimations(source);` before `cloneForExport`, and line 38 runs `await ensureCharacterAnimations(builtOriginal);` for originals. Line 45 (`if (!builtOriginal) await ensureCharacterAnimations(model);`) therefore always receives `snapshot.root`, a brand-new clone NOT in `attachedModels` that already holds all 85+ hydrated clips. On every imported humanoid export, line 45 redundantly runs `characterRig(snapshot.root)`, re-binds all 85 clips via `bindCharacterClip`, and runs `sameMotion` 85 times only to discard them (and if any clip ever failed `sameMotion`, it would append after `capabilities.clips` was already serialized at `src/studio/export.ts:337`).
   - Fix: Delete line 45 (`if (!builtOriginal) await ensureCharacterAnimations(model);`) from `src/studio/export-flow.ts`.

4. **Unhandled promise rejection in `attachCharacterAnimations` on fetch/parse failure**
   - Files: `src/animation/lazy.ts:69-72`
   - Root cause: `attachCharacterAnimations` runs `void loadCharacterAnimations().then(...)` with no `.catch(...)`. If fetching or parsing `./motions/humanoid-motions.bin` fails (offline, 404, corrupt payload), the rejection escapes as an unhandled promise rejection (`unhandledrejection` / Playwright `pageerror`).
   - Fix: Add an optional `onError?: (error: unknown) => void` callback (or catch and pass `report` from `src/studio/main.ts`) so failures are handled cleanly while keeping `pendingRuntime = null` retryable.

5. **Missing build-time NaN/length validation in `pack-plugin.ts` and missing `duration > 0` / prototype-key guards in `pack-format.ts`**
   - Files: `src/animation/pack-plugin.ts:21-56, 72-76`, `src/animation/pack-format.ts:50-60, 105-116`
   - Root cause:
     - In `pack-plugin.ts:32-40`, `arr[i * stride + offset] ?? 0` silently zero-pads truncated `hips`/`tracks` arrays (and ignores extra entries), `frames < 2` is not checked at encode time, and `NaN` bypasses both `Math.abs(...) > 1e-6` and `delta < -32768 || delta > 32767` (silently writing `0`).
     - In `pack-format.ts:52`, `parseMotionPack` accepts `duration <= 0` (`typeof duration !== 'number' || !Number.isFinite(duration)`). Negative duration causes `new AnimationClip(label, duration, [])` to reset `duration` to `0`, and `duration === 0` produces `NaN` (`0 / 0`) in `src/studio/viewport.ts:449`.
     - In `pack-format.ts:105-115`, `const tracks: Record<string, number[]> = {}; tracks[trackName] = values;` mutates the prototype of `tracks` if a crafted manifest (e.g. via custom `packUrl`) puts `"__proto__"` in `header.tracks`.
   - Fix:
     - In `pack-plugin.ts`, assert `frames >= 2`, `raw.hips.length === frames * 3`, `vals.length === frames * 4`, and `Number.isFinite(value)` before quantizing.
     - In `pack-format.ts`, validate `duration > 0`, `name.length > 0`, `tracks.length > 0`, and allocate `const tracks = Object.create(null) as Record<string, number[]>` (or reject `__proto__`/`constructor`/`prototype`).

6. **Async `listClips()` / `playClip()` timing in `?shot=1&noui=1` (`shot-only`) mode and skipped `onLoaded` on synchronous cache hit**
   - Files: `src/studio/main.ts:89-97, 473-478`, `src/animation/lazy.ts:62-73`, `public/llms.txt:46`
   - Root cause:
     - In `shot-only` mode, `swap(model, true)` defers `attachCharacterAnimations` until `availableClips()` (`listClips()` / `playClip()`). Because `loadCharacterAnimations()` is now asynchronous, the first `listClips()` returns only native clips (`2` for `field-pilot`, `0` for an imported 0-clip humanoid) and an immediate `playClip(2)` throws `'Unknown animation clip.'`.
     - Even once `loadedRuntime` is cached, `lazy.ts:64-67` returns early without invoking `onLoaded?.()`, so a 0-clip imported humanoid opened in `shot-only` mode after cache warm-up skips `onMotionsReady` (leaving `stage.action === null` until played).
   - Fix: In `lazy.ts:64-67`, record `before = model.animations.length`, call `attachLazyMotionPack`, and invoke `onLoaded?.()` if `model.animations.length !== before`. Document in `public/llms.txt` that humanoid library clips attach asynchronously on first load (or await readiness in `shot-only` flows).

7. **Modular SDK `market-pavilion@harbor-timber-kit` silently changes `physics.body` from `'static'` to `'dynamic'` without `packs/collections.js`**
   - Files: `src/models/build-core.ts:26, 56`, `src/models/capabilities.ts:98, 155-157`, `src/models/variations-meta.ts:184-204`
   - Root cause: `market-pavilion@harbor-timber-kit` sets `replaceBase: true`, so `sdk/core.js` + `sdk/packs/variations.js` builds it without requiring `packs/collections.js`. However, `attachOriginalCapabilities` looks up `physicsBody` from `getExpansionAsset('market-pavilion')`, which is `undefined`, falling back to `'dynamic'` instead of `'static'` (diverging from `studio-sdk.js` / `buildModel`).
   - Fix: Add optional `physicsBody?: 'static' | 'dynamic'` to `ModelVariationMeta` (set `'static'` on `market-pavilion@harbor-timber-kit`) and read `variation?.physicsBody ?? extra?.physicsBody ?? ...` in `src/models/capabilities.ts:156`.

#### Low

8. **Empty-string `packUrl = ""` breaks cache/URL consistency in `loadCharacterAnimations` and `loadCharacterMotions`**
   - Files: `src/animation/lazy.ts:26-30, 41, 45, 48`, `src/sdk-motions.ts:33-37, 45, 49, 52`
   - Root cause: Both check `if (!packUrl)` for default-cache handling, then compute `packUrl ?? defaultUrl`. Passing `""` enters the default-cache branch (`!'' === true`) while calling `fetch("")` instead of the default pack URL.
   - Fix: Normalize `const customUrl = packUrl?.trim() || undefined;` and use `customUrl` for both cache branching and URL fallback.

9. **Verification gaps in `scripts/check-bundle.mjs`, `scripts/check-studio.mjs`, and `src/animation/pack-format.test.ts`**
   - Files: `scripts/check-bundle.mjs:17-22, 36-46, 127-146`, `scripts/check-studio.mjs:215, 303, 308-373`, `src/animation/pack-format.test.ts:26-121`
   - Root cause:
     - `check-bundle.mjs` removed `library-` from `REQUIRED_LAZY_CHUNKS` without adding `pack-format-` / `hydrate-` (so folding `fflate` + `pack-format` into startup JS would slip under the 310 KiB ceiling), silently ignores missing import targets in `collectStaticImportClosure` (`!existsSync(abs)` at line 38), skips checking `packs/*.js` closures, and doesn't verify `sdk/core.js` / `sdk/motions.js` exports against `public/llms.txt`.
     - `check-studio.mjs` never exercises `swap(built, false)` on a character *after* all 85 lazy clips load (lines 215 and 303 click `Sage`, which now takes `tryApplyOriginalEditInPlace`, while line 174 switches `quality` before waiting for 87 clips and then reloads). The modular SDK browser test (`lines 340-372`) doesn't tick `AnimationMixer` on the hydrated clip, doesn't test `hydrateAllCharacterClips` or `packs/collections.js`, and doesn't attach `pageerror`/4xx listeners to the `sdk` page.
     - `pack-format.test.ts` has no negative tests for corrupt/truncated headers, bad magic, invalid offsets/indices, corrupt gzip/byte length, `decodeMotionPackBase64`, `lazy.ts` custom-URL hydration / fetch retry, or re-attaching onto unhydrated placeholders.
   - Fix: Add `pack-format-` and `hydrate-` to `REQUIRED_LAZY_CHUNKS`, assert `existsSync(abs)` in `collectStaticImportClosure` across `core.js`, `motions.js`, and `packs/*.js`, verify modular SDK exports, add a post-87-clip `quality`/`detail` rebuild check + modular `AnimationMixer` tick in `check-studio.mjs`, and add corrupt-input / `lazy.ts` / re-attach tests in `pack-format.test.ts`.

10. **Dev server middleware ignores non-root `base` and never invalidates `cachedPack`**
    - Files: `src/animation/pack-plugin.ts:19, 60, 112-123`
    - Root cause: `request.url?.split('?')[0] !== '/' + ASSET_PATH` fails if `vite` dev server runs with a non-root `--base`, and `cachedPack` stays stale during `vite dev` if `.clip.gz` files change.
    - Fix: Match against normalized `server.config.base + ASSET_PATH` (or suffix `'/' + ASSET_PATH`) and invalidate `cachedPack` on changes in dev mode.

11. **Minor modular SDK pack export asymmetry and docs clarity**
    - Files: `src/models/collections/index.ts:15`, `src/models/variations.ts:176`, `public/llms.txt:26`
    - Root cause: All 25 expansion packs export `<camelCase>Pack`, whereas `dist/sdk/packs/collections.js` exports `extraAssets` and `dist/sdk/packs/variations.js` self-registers via side-effect import (`registerVariationModifiers`) rather than `registerPack`. `public/llms.txt:26` lists both without showing how to import/register them.
    - Fix: Add a short usage snippet in `public/llms.txt` (and optionally alias `export { extraAssets as collectionsPack }` in `src/models/collections/index.ts`).

### M3 SDK & Motions Code Reviewer (verification pass)

Verification pass complete on `/Users/yanfengliu/worktrees/3d-maker-opt-m3`.

All High (1–2), Medium (3–7), and Low (8–11) production fixes are cleanly implemented and verified:
- **High #1 (`src/animation/hydrate.ts`, `src/studio/main.ts`)**: `attachLazyMotionPack` recognizes existing unhydrated lazy placeholders in `sameNameClips` and rebinds `lazy.model`/`lazy.rig` without duplicating; `swap()` routes character rebuilds (`refit === false`) through `attachCharacterAnimations` (both normal mode and `shot-only` after clips exist), fixing placeholder duplication, disposed-model retention, and the in-flight fetch race. Synchronous `onLoaded` firing inside `swap()` safely short-circuits on `stage.model !== model` while firing properly in `availableClips()` (`shot-only`).
- **High #2 (`src/animation/lazy.ts`)**: `loadedHydrate` is now cached unconditionally on module load, so `hydrateCharacterClip` works for custom `packUrl` loads as well as default loads.
- **Medium #3 (`src/studio/export-flow.ts`)**: Redundant `ensureCharacterAnimations(model)` on `snapshot.root` is removed.
- **Medium #4 (`src/animation/lazy.ts`, `src/studio/main.ts`)**: `attachCharacterAnimations` catches rejections and forwards to `onError` (`report`).
- **Medium #5 (`src/animation/pack-plugin.ts`, `src/animation/pack-format.ts`)**: Encode guards (`frames >= 2`, `hips`/`tracks` length checks, `Number.isFinite`) and decode/parse guards (`name.length > 0`, `duration > 0`, `tracks.length > 0`, `FORBIDDEN_TRACK_KEYS`, `Object.create(null)`) are all in place.
- **Medium #6 (`src/animation/lazy.ts`, `public/llms.txt`)**: Synchronous cache hit invokes `onLoaded?.()` when clips are added; `public/llms.txt` documents async first-load attachment.
- **Medium #7 (`src/models/variations-meta.ts`, `src/models/capabilities.ts`)**: `market-pavilion@harbor-timber-kit` declares `physicsBody: 'static'` and `attachOriginalCapabilities` checks `variation?.physicsBody ?? extra?.physicsBody`.
- **Low #8–#11**: `packUrl?.trim() || undefined` normalization, `check-bundle.mjs` (`pack-format-`/`hydrate-` lazy chunks, strict `existsSync` across all 27 packs, modular export checks), `check-studio.mjs` (post-87-clip `#quality` rebuild, `sdk` error listeners, modular `AnimationMixer` tick, `hydrateAllCharacterClips`, `collectionsPack`, `harborBody === 'static'`), `pack-plugin.ts` suffix path check, and `collectionsPack` alias + `public/llms.txt` snippet all check out. All files remain <= 500 physical lines (`main.ts`: 493, `viewport.ts`: 490).

#### One Minor Test Nit (Low)
- `src/animation/pack-format.test.ts:126,131`: `unregisterExpansionPack('collections')` uses `'collections'` instead of `COLLECTIONS_PACK_ID` (`'collections-base'` from `src/models/collections/meta.ts:4`, which `src/models/index.ts:15` registers `extraAssets` under). Fix: import `COLLECTIONS_PACK_ID` from `'../models/collections/meta'`, unregister/re-register `COLLECTIONS_PACK_ID`, and assert `expect(sdkCore.isPackLoaded(COLLECTIONS_PACK_ID)).toBe(false)` inside the `try` block.

No remaining High or Medium issues. Ready to proceed once that test nit is tightened.

## Findings and disposition

| ID | Finding | Disposition and reason | Repair or follow-up |
|---|---|---|---|
| F10 | High #1: Lazy placeholder duplication (87 -> 172), disposed-model retention, and in-flight fetch race on `swap(built, false)` | Accepted — real defect on structural character rebuilds and `shot-only` re-attach | Fixed in `src/animation/hydrate.ts` and `src/studio/main.ts` + regression tests in `pack-format.test.ts` and `scripts/check-studio.mjs`; verified by reviewer |
| F11 | High #2: `hydrateCharacterClip` in `lazy.ts` no-ops for custom `packUrl` loads | Accepted — custom URL packs would stay at 0 tracks in `Viewport` | Fixed via unconditional `loadedHydrate` capture in `src/animation/lazy.ts` + regression test; verified by reviewer |
| F12 | Medium #3: Redundant `ensureCharacterAnimations(model)` on `snapshot.root` in `export-flow.ts` | Accepted — wasted 85× `bindCharacterClip` + `sameMotion` on imported humanoid export | Removed redundant line in `src/studio/export-flow.ts`; verified by reviewer |
| F13 | Medium #4: Unhandled promise rejection in `attachCharacterAnimations` on fetch/parse failure | Accepted — offline or 404 motion fetches would raise unhandled rejections | Added `onError` callback in `src/animation/lazy.ts` and wired `report` from `src/studio/main.ts`; verified by reviewer |
| F14 | Medium #5: Missing encode NaN/length checks in `pack-plugin.ts` and `duration > 0` / prototype-key guards in `pack-format.ts` | Accepted — strict binary validation prevents silent corruption and prototype pollution | Fixed in `src/animation/pack-plugin.ts` and `src/animation/pack-format.ts` + negative unit tests; verified by reviewer |
| F15 | Medium #6: Skipped `onLoaded` on synchronous cache hit and async `shot-only` documentation | Accepted — 0-clip imported characters after cache warm-up needed `onMotionsReady` | Fixed in `src/animation/lazy.ts` and documented in `public/llms.txt`; verified by reviewer |
| F16 | Medium #7: Standalone `market-pavilion@harbor-timber-kit` defaulted `physics.body` to `'dynamic'` without `collections` pack | Accepted — broke parity with `studio-sdk.js` in modular SDK | Added `physicsBody: 'static'` in `src/models/variations-meta.ts` and read it in `src/models/capabilities.ts` + unit and browser tests; verified by reviewer |
| F17 | Low #8: Empty-string `packUrl = ""` cache/URL mismatch | Accepted — clean normalization | Fixed via `packUrl?.trim() || undefined` in `lazy.ts` and `sdk-motions.ts`; verified by reviewer |
| F18 | Low #9: Bundle/studio/unit test coverage gaps (plus follow-up `COLLECTIONS_PACK_ID` nit in `pack-format.test.ts`) | Accepted — stronger deterministic gates prevent regressions | Tightened `scripts/check-bundle.mjs`, `scripts/check-studio.mjs`, and `src/animation/pack-format.test.ts` (including `COLLECTIONS_PACK_ID` assertion); verified by reviewer |
| F19 | Low #10: Non-root dev server `base` matching in `pack-plugin.ts` | Accepted — clean suffix matching | Updated middleware check in `src/animation/pack-plugin.ts`; verified by reviewer |
| F20 | Low #11: `collectionsPack` export alias and modular SDK snippet in `public/llms.txt` | Accepted — cleaner modular SDK ergonomics | Added `collectionsPack` alias in `src/models/collections/index.ts` and usage snippet in `public/llms.txt`; verified by reviewer |

## Verification

- `npm run typecheck`, `npm run lint` (0 warnings), `npm run build` (client + `studio-sdk.js` + modular `dist/sdk/`), and `npm run check:bundle` passed (`index` `125.5 KiB` gzip, startup `283.3 KiB` gzip, `dist/motions/humanoid-motions.bin` `289.4 KiB`, `dist/sdk/core.js` `123.5 KiB` gzip, `dist/sdk/motions.js` `3.9 KiB` gzip, 27 packs verified).
- `npx vitest run src/animation/pack-format.test.ts src/animation/library.test.ts src/animation/rig.test.ts src/contracts.test.ts src/repo-conventions.test.ts`, `npm run check:studio:ci`, and full `npm run check:studio` passed.

## Round outcome

Closed cleanly: all 11 findings (2 High, 5 Medium, 4 Low, plus the verification-pass test nit) fixed, covered by deterministic unit and headless-Chrome regressions, and confirmed resolved by the independent reviewer. No material findings remain for Milestone 3.
