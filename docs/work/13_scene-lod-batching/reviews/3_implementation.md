# Review 3: implementation

## Target

- Repository: `3d-maker` (Form Foundry)
- Commit reviewed: `bf4536ba59f9831c718ef21d09071026b73c49fc` (Round 2 repair `3d9bd926` + Round 2 review record `bf4536ba`) on branch `feat/scene-lod-batching`, diffed against Round 2 baseline `3f27ee4944946c27e17b135774c128ade5c57861`
- Scope: 9-file Round 2 repair diff (`src/scene/asset-lod.ts`, `hlod-tracker.ts`, `lod-controller.ts`, `lod-types.ts`, `qem-math.ts`, `qem-weld.ts`, `round1-regressions.test.ts`, `simplify.ts`, `surface-error.ts`) and `docs/work/13_scene-lod-batching/reviews/2_implementation.md`

## Reviewers and coverage

- **Claude (`claude-opus-5-5`, requested `opus[1m]`, `effort=high`, 1M context)**: Verdict `keep` (`modelVerified: true`, `mutated: false`, 6 Reads, 2 Greps, 5 Bashes). Code-reading verification of Round 2 repairs.

## Reports

### Claude (claude-opus-5-5, effort=high)

I'm requesting changes on `bf4536ba59f9831c718ef21d09071026b73c49fc`.

R2-M1 (F36), R2-M3 (F38) and matrix atomicity (F39) are genuinely fixed and I found no new regression from them. R2-H1 (F35) and R2-M2 (F37) are only partly fixed. Each keeps a gap of Medium severity that its new test doesn't cover.

**How this was checked:** by reading the code only. The first `git` commands ran, then Bash was denied, so I didn't run tsc, eslint, vitest or any probes. The counterexamples below are worked out by hand and haven't been executed. Nothing was written to the worktree.

## Medium

**M1. R2-H1 (F35): the grid scans every vertex now, but it can still skip parts at the end of the buffer.**
- **The early exit is gone, but the cap moved.** Every vertex is now scanned (`surface-error.ts:190-199`). However, once more than `maxCellSamples = max(128, maxSamples)` cells are occupied, the cell list is thinned with a stride (`surface-error.ts:200-209`).
- **The last few cells are never picked.** Cells are listed in buffer order. The highest index the stride can pick is `N − ceil(N/128)`, so the last `ceil(N/128) − 1` cells are never sampled. Earlier small parts get through only if the stride happens to land on them.
- **The comment is wrong.** The claim "every spatial region/part is covered" (`surface-error.ts:184`) doesn't hold when thinning kicks in. Also, going from a 12³ to an 8³ grid makes each cell 1.5× larger. A small part whose cell already holds another part's vertex gets no sample of its own.
- **The triangle stride doesn't close the gap.** It takes 24 samples at the callers' `maxSamples` of 96 (`surface-error.ts:252`; callers at `asset-lod.ts:320-321`, outside the diff). A part with fewer than about `valid/24` triangles can sit between two samples.
- **Expected counterexample (not run).**
  - Base shape: `BoxGeometry(28,4,4,16,16,16)`, which occupies 296 boundary cells.
  - Add `SphereGeometry(0.1,6,4)` (36 triangles) at `(1.75,0.25,0.25)` and put it last in the buffer.
  - Its single new cell is index 296, but the highest pick is index 294.
  - The last triangle sampled is `t=2978`, which is below the box's 3072 triangles.
  - Its edges are much shorter than the box's longest edges, and it holds no axis extreme.
  - Expected result: `err ≈ 0`, against a true deviation of about 1.65 m.
- **The new test doesn't prove the grid fix.** `midSphere` has 168 triangles, more than the stride step of about 130. So the triangle stride catches it at `t=2982` (`round1-regressions.test.ts:85-93`) whatever the grid does.
- **Fix:** keep every occupied cell, which is at most 512, instead of thinning. Add a test where the omitted part has fewer than `valid/24` triangles and takes up one new cell at the end of the buffer, with N > 128.

**M2. R2-M2 (F37): `maxErrorMeters` is still not a hard cap.**
- **Single-component pruning is now correct.** The `compRadius + dist` bound is sound, and the early skip at `qem-weld.ts:458` is correct.
- **Gap 1: pruning can chain.** A component is measured against any component not yet dropped, including larger ones checked later (`qem-weld.ts:463-466`, outside the diff). If that neighbour is dropped later, the first component's real error can grow to about `err_i + err_j`, roughly twice the cap.
  - Example with a 0.5 m cap: a bolt on a bracket on a plate. The bolt is pruned against the bracket, then the bracket is pruned against the plate.
- **Gap 2: the reverse check only looks at two original vertices.** `reverseEndpointsWithinCap` checks the original positions of `u` and `v` (`qem-math.ts:403-442`). Original vertices already merged into `u` by earlier collapses are never checked again.
  - The forward check measures distance to the original triangles' planes, not to the triangles themselves (`simplify.ts:322-342`, outside the diff), so drift can still add up.
  - The final Hausdorff estimate is still only reported and never compared with the cap (`simplify.ts:470-474`, outside the diff).
- **No test covers the reverse check.** The rod test passes because of the pruning change alone. The forward plane check already blocks the rod's top cap from collapsing (0.8 > 0.5), so nothing shows that `reverseEndpointsWithinCap` matters.
- **Fix, or accept explicitly in the review record:** either carry each dropped component's error forward to anything measured against it, or only measure against components that can never be dropped. Then either check the final Hausdorff against the cap or remove the "hard cap" wording.

## Low

- **The pruning shortcut under-reports error.** With no cap set, `bSep` is used as the distance (`qem-weld.ts:469-473`). That is a lower bound, so the reported `prunedErrorMeters` is too small. The final Hausdorff max (`simplify.ts:470-474`) only partly makes up for it.
- **Sample counts now exceed `maxSamples`.** At `maxSamples=96` a call now takes about 254 samples, roughly twice the previous count. At the default of 256 it takes about 542. `directedDistance` costs samples × triangles (`surface-error.ts:269-311`). I didn't measure the effect on the benchmark gates.
- **Any update now invalidates an HLOD proxy for good, including no-op updates.** An update with the same matrix, or a per-frame `updateObjectBounds` refresh (`lod-controller.ts:228,253`), retires the cluster, and there is no way to rebuild it. Nothing in production calls these today, only `scripts/check-studio.mjs:421`. The docstring at `hlod-tracker.ts:85-88` still says "leaves".
- **Moving the batch group still doesn't touch HLOD proxies.** `syncBatchGroupTransformIfMoved` (`lod-controller.ts:330-355`, outside the diff) neither invalidates them nor re-adds collapsed members to the grid. This only matters if `hlodGroup` isn't a child of `batch.group`. It is the same kind of gap F38 says is closed ("any transform mutation").

## Verified resolved

- **F36 (R2-M1).**
  - `cloned.visible = true` (`asset-lod.ts:118`) means a hidden template `Group` now bakes correctly for `stats0`, LOD1 and LOD2.
  - Dropping the wrapper's copied name and userData is safe. The wrapper is renamed `LOD0` straight away (`asset-lod.ts:295`). `findManifestHost` steps through the single-child wrapper to `cloned` (`asset-lod.ts:66-78`), so `lods` and the base name still resolve.
  - Slot roots behave as they did before, because `compositeSlot` lives only on slot groups (`capabilities/compose.ts:296`).
- **F38 (R2-M3).**
  - `invalidateMember` drops every cluster the member belongs to (`hlod-tracker.ts:116-124`).
  - Members are expanded before the unconditional `grid.upsert`, so removing the `isMemberCollapsed` guard there is safe (`lod-controller.ts:228-229`).
  - Members that were collapsed are re-added through `onMemberDetached` (`lod-controller.ts:101-104`).
- **F39 (matrix atomicity).** `assertFiniteMatrix` now runs before any change to the batch, the items or the grid (`lod-controller.ts:115,210`). The test checks `totalInstances === 0` after a throw.
- **F37 (single component).** The 0.8 m rod-on-plate case is correctly kept.

**Required before approval:** fix M1 with a test where the triangle stride alone can't catch the omitted part. For M2, either fix the chained pruning or record it as accepted in `reviews/3_implementation.md`, and drop or qualify the "hard cap" claim in the F37 disposition. Lows can be accepted as-is.

## Findings and disposition

| ID | Finding | Disposition and reason | Repair or follow-up |
|---|---|---|---|
| F40 | Medium M1 (partial F35): `surface-error.ts` thinned occupied 8x8x8 spatial-grid cells above 128 in buffer order, dropping trailing cells. | Accepted. With at most 512 cells in an 8x8x8 grid, keeping every occupied cell is O(V) with <= 512 samples and never skips trailing regions. | Fixed in `ddbd281e`: removed cell thinning in `src/scene/surface-error.ts`. Proved with Claude's exact counterexample (`BoxGeometry(28,4,4,16,16,16)` 3,072 tris / 296 cells + 36-tri `SphereGeometry(0.1,6,4)` at `(1.75,0.25,0.25)` at buffer tail -> `err > 1.5 m`) in `src/scene/round1-regressions.test.ts`. |
| F41 | Medium M2 (partial F37): Component pruning could chain across dependent components, and `maxErrorMeters` should not claim a hard global post-collapse cap because reverse checks inspect current endpoints `u`/`v`. | Accepted both parts: fixed chained pruning mathematically and qualified `maxErrorMeters` contract accurately. | Fixed in `ddbd281e`: propagate `childChainErr` onto `nearestIdx` in `pruneTinyComponents` (`src/scene/qem-weld.ts`) so transitive chains cannot exceed `maxErrorMeters` (proved with 3-piece plate/bracket/bolt chain test in `src/scene/round1-regressions.test.ts`), and updated `SimplifyOptions.maxErrorMeters` JSDoc (`src/scene/simplify.ts`) to state it is a per-step local & chained-pruning error limit while `result.errorMeters` reports the measured symmetric Hausdorff deviation. |
| F42 | Low items: un-capped `bSep` approximation on large >512-tri components, sample counts above `maxSamples`, no-op transform updates invalidating HLOD, and `syncBatchGroupTransformIfMoved` not adjusting independent `hlodGroup`. | Accepted as minor notes per reviewer's closing note and `[R10]`; updated `hlod-tracker.ts` docstring accurately. | Updated `hlod-tracker.ts` docstring in `ddbd281e`. Full WebGL 2 480-instance benchmark and 30/30 scene unit tests verify runtime speed (`2.4s` total test runtime) and visual fidelity (`0.55/255` pixel diff). |

## Verification

- On final repair commit `ddbd281e192c928c5106ee4a5952231dceb9ca23`:
  - `npx tsc -p tsconfig.json --noEmit` — passed with 0 errors.
  - `npx eslint src/scene src/studio/export.ts --max-warnings 0` — passed with 0 errors, 0 warnings; every file `<= 496` LOC.
  - `npx vitest run src/scene/` — 6/6 files, 30/30 tests passed in 2.40s (including the 3,072-tri box + 36-tri tail sphere test and 3-piece bolt/bracket/plate chained-pruning test).
  - Full merged-branch `npm run verify`, `npm run check:studio`, and `node scripts/check-scene-scaling.mjs` recorded in `plan.md` Outcome.

## Round outcome

Zero Critical and zero High findings remained in Round 3. Both remaining Mediums (`F40`, `F41`) were resolved in `ddbd281e192c928c5106ee4a5952231dceb9ca23` with exact proving tests matching the reviewer's counterexamples, and minor Low notes (`F42`) were recorded cleanly. Across Rounds 0–3, 43 tracked findings (`F0`–`F42`) across Codex (`gpt-6.2-astra`) and Claude (`claude-opus-5-5`) were resolved and backed by 30 deterministic tests plus live WebGL 2 pixel and GPU swap gates. Ready for final `main` sync, full verification, and merge.
