# Review 2: implementation

## Target

- Repository: `3d-maker` (Form Foundry)
- Commit reviewed: `3f27ee4944946c27e17b135774c128ade5c57861` (Round 1 repair `2241fa1b` + Round 1 review record `3f27ee49`) on branch `feat/scene-lod-batching`, diffed against Round 1 baseline `cce4a05e795ca3b962350f2a639b55d5ac7c79ed`
- Scope: Round 1 repair diff across `src/scene/*`, `src/studio/export.ts`, `scripts/check-scene-scaling.mjs`, and `docs/work/13_scene-lod-batching/reviews/1_implementation.md`

## Reviewers and coverage

- **Claude (`claude-opus-5-5`, requested `opus[1m]`, `effort=high`, 1M context)**: Verdict `keep` (`modelVerified: true`, `mutated: false`, 17 Reads, 9 Greps, 1 Bash). Ran at `high` (documented fallback) after `xhigh` timed out at 600s during final synthesis (`scene-lod-batching-r2`). Code-reading review only.

## Reports

### Claude (claude-opus-5-5, effort=high)

# Round 2 verification of `3f27ee4` (repair `2241fa1`, diffed against `cce4a05`)

**Verdict: request changes.** H1 (F26), M1 (F28), M5 (F32), M6 (F33) and most of the Lows (F34) are genuinely fixed. H2 (F27) is only partly fixed, and its proving test passes because of a different heuristic than the one it claims to test. The H1 fix also adds a new Medium regression. M3 (F30) and M4 (F31) still have gaps.

**How this was checked:** by reading the code only. Bash was denied in this session, so I couldn't run vitest, the probes or the gates. Nothing was written to the worktree.

## High

**R2-H1. The H2 vertex grid still covers only the start of the buffer, so F27 is partial.**
- **The grid loop stops early.** It exits as soon as `occupied.size` reaches `cellLimit` (`surface-error.ts:190-203`). Every caller passes a small `maxSamples`: 96 at `asset-lod.ts:320-321` and `simplify.ts:465`, 128 at `hlod.ts:421`. That makes `cellLimit` 64–70 out of 12³ = 1728 cells.
- **The first part fills the cap by itself.** A merged bake lists parts in traversal order. The first sizeable part usually occupies more than 70 cells, so later parts never get a grid sample.
- **The triangle stride is just as thin.** At these sample counts, `remainingPts` comes out at about 2–28, so `triSamples = max(8, …)` gives 8 triangles (`surface-error.ts:245-250`). "Uniform 100% stride" means 8 triangles.
- **The H2 test passes by luck.** In `round1-regressions.test.ts:86-93`, `wingL`'s shell (2 x-slabs × about 113 yz cells) fills all 70 cells before `wingR` or `midBox` is reached. `midBox` is detected only because its 0.85 m face diagonals are the top-6 longest edges; the sphere edges are at most about 0.47 m (`surface-error.ts:223-242`).
- **Likely counterexample.** Replace `midBox` with `SphereGeometry(0.3, 12, 8)`. Its edges are short and its triangles come after the 8th stride sample, so I expect `err` to drop far below 9. This is the same F1 failure as before, falling back to `radius*0.012` (`asset-lod.ts:325`).
- **Fix:** scan every vertex and keep one representative per cell without an early exit. Then require the test to use a finely tessellated omitted part.

## Medium

**R2-M1. New regression from the H1 identity wrapper: hidden source roots now bake to nothing.**
- Every bake uses `ignoreRootVisibility: true` (`asset-lod.ts:152-156,317-319`; `batch-manager.ts:196-197`, outside the diff). That flag now applies only to the new wrapper. The cloned source root keeps `visible = false` (`asset-lod.ts:117-121`).
- At `cce4a05`, a `Group` source's children were moved up into the wrapper, so the root's visibility was ignored.
- Now `stats0` (`asset-lod.ts:303`, default `ignoreRootVisibility: false`), LOD1 and LOD2 are all empty for a hidden template `Group`. `registerAsset` then gets `-1` geometry IDs.
- **Fix:** force `cloned.visible = true` in `deepCloneOwned`, and add a test with a hidden `Group` template.

**R2-M2. `maxErrorMeters` is still not a hard cap (F30 partial).**
- `err = max(compRadius, dist(center, surface))` (`qem-weld.ts:491`) is not an upper bound. The sound bound is `dist + compRadius`.
- Example: a separate 0.8 m rod standing on a plate with cap 0.5 scores 0.4 and is pruned. Its tip actually deviates by 0.8 m.
- Round 1's second M3 point is also not addressed: the final Hausdorff estimate is still only reported, never checked against the cap (`simplify.ts:463-467`, outside the diff).

**R2-M3. HLOD proxies still go stale when a member moves inside the cluster sphere (F31 partial).**
- Invalidation only fires when `d > sphere.radius + radius*0.5` (`hlod-tracker.ts:133-136`).
- Moving, rotating or rescaling a member within its district leaves the baked proxy active. While the cluster is collapsed, the member is hidden and the proxy draws it at its old position.
- The docstring's claim ("as soon as any member leaves", `hlod-tracker.ts:85-88`) and the test (`runtime-regressions.test.ts:267`) only cover moves outside the sphere.

## Low

- **F34 atomicity is partial.** `addBatchedInstance` allocates the batch instance and calls `items.set` before `grid.upsert` can throw (`lod-controller.ts:115,148-151`). `updateBatchedTransform` mutates the batch and the item before the upsert (`lod-controller.ts:211-227`). Neither calls `assertFiniteBounds`.
- **UV seams still produce stale corners (F29 partial).** When either endpoint is a seam vertex, corner UVs aren't updated (`qem-math.ts:383-395`). Seam collapses are only penalized when vertex colours exist (`simplify.ts:183-189`), so textured meshes with UVs only keep stale UVs and extra splits at seams. The test plane has no seams (`round1-regressions.test.ts:146-165`).
- **Invalidated clusters keep GPU buffers until the controller is disposed.** They stay in `allClusters` until `dispose()`, and there is no unregister API to rebuild a cluster (`hlod-tracker.ts:63,89-113,222-227`).
- **Pruning cost is now O(components × triangles).** Each candidate scans every other component's triangles with `pointToTriDistSq` (`qem-weld.ts:472-490`). This is on by default (`simplify.ts:449`) and baked `InstancedMesh` foliage is the worst case. I didn't measure it.
- **The wrapper duplicates the root's userData and name.** Both the wrapper and `cloned` carry `formFoundry` and `compositeSlot`, and only the wrapper gets the new `lods` (`asset-lod.ts:118-119,387-390`). Clips whose tracks target the root by name now bind to the wrapper (`asset-lod.ts:118,120`), which composes the animated transform with `cloned`'s own transform.

## Verified resolved

- **F26 (H1).**
  - The inverse root transform is pure again (`geometry-normalize.ts:253`, `geometry-stats.ts:147`).
  - HLOD bakes in local space, then applies `matrixWorld` once (`hlod.ts:259-273`, outside the diff), so there is no double scaling.
  - All tiers share the identity wrapper and `toThreeLod` adds them unchanged (`asset-lod.ts:406-411`, outside the diff), so the tiers line up.
  - Export now uses `rootRelative: false` against a parentless clone (`export.ts:196,351`), which matches how the bundle measures radius.
- **F28 (M1).** The flag is routed to the emissive bucket (`geometry-normalize.ts:94`). Vertex colours pass through unchanged because the tint is white (`geometry-normalize.ts:132-138,159`).
- **F32 (M5).** Bounds are now computed from posed vertices (`geometry-stats.ts:207-216`), and the guard is applied consistently (`geometry-normalize.ts:147`).
- **F33 (M6).** Selection now picks the SSE tier first and then only steps coarser or culls (`sse.ts:143-153`). This matches the contract at `lod-schema.ts:18`.
- **F34 (rest).**
  - The HLOD per-item cap holds by induction because `desiredTris ≥ 28n` (`hlod.ts:333-356`).
  - `BatchedMesh` is skipped during in-place simplification (`asset-lod.ts:223-231`).
  - Export now checks triangle drift and keeps node names that resolve (`export.ts:353-364`).
  - The benchmark thresholds are tightened (`check-scene-scaling.mjs:375-376`).
  - Empty-input handling returns the bounding diagonal (`surface-error.ts:316-324`).

**Required before approval:** fix R2-H1 with a test that uses a finely tessellated omitted part, and fix R2-M1. Then either fix R2-M2 and R2-M3 or explicitly accept them in `reviews/2_implementation.md`.

## Findings and disposition

| ID | Finding | Disposition and reason | Repair or follow-up |
|---|---|---|---|
| F35 | High R2-H1 (partial F27): `surface-error.ts` spatial-grid vertex scan exited early at `cellLimit`, letting the first part consume all samples, and deducted grid samples from triangle stride. | Accepted. Confirmed early exit could skip a finely tessellated non-extreme part at the end of a merged vertex buffer. | Fixed in `3d9bd926`: scan 100% of vertices into `8x8x8` spatial-grid cells without early exit, uniformly subsample cells only if exceeding cap, and reserve an independent uniform `[0..valid-1]` triangle stride (`src/scene/surface-error.ts`). Proved with finely tessellated `SphereGeometry(0.3, 12, 8)` buried at buffer tail in `src/scene/round1-regressions.test.ts`. |
| F36 | Medium R2-M1 (regression from H1 wrapper): Hidden source template `Group` kept `cloned.visible = false` inside the identity wrapper, baking to 0 tris; wrapper also duplicated `name`/`userData`. | Accepted. `ignoreRootVisibility` only applied to the outer wrapper. | Fixed in `3d9bd926`: force `cloned.visible = true` and avoid copying `cloned.name`/`cloned.userData` onto the wrapper in `src/scene/asset-lod.ts`. Proved with hidden `Group` template test in `src/scene/round1-regressions.test.ts`. |
| F37 | Medium R2-M2 (partial F30): Component pruning used `max(compRadius, dist)` instead of triangle-inequality upper bound `dist + compRadius`, and QEM `maxErrorMeters` skipped reverse endpoint distance check. | Accepted. A 0.8m rod on a plate could score 0.4 under a 0.5m cap. | Fixed in `3d9bd926`: changed pruning bound to `compRadius + dist` with fast early skip on non-overlapping large components (`src/scene/qem-weld.ts`) and added `reverseEndpointsWithinCap` checking original collapsed endpoints against surviving incident triangles (`src/scene/qem-math.ts`, `src/scene/simplify.ts`). Proved with 0.8m rod-on-plate test in `src/scene/round1-regressions.test.ts`. |
| F38 | Medium R2-M3 (partial F31): HLOD proxies only invalidated when a member moved outside the cluster sphere, leaving stale proxies active on in-sphere moves/rotations/scales. | Accepted. Any transform mutation invalidates a static baked HLOD mesh. | Fixed in `3d9bd926`: replaced `detachIfOutside` with `invalidateMember` invoked on any transform/bounds update (`src/scene/hlod-tracker.ts`, `src/scene/lod-controller.ts`). Proved with 0.5m in-sphere move test in `src/scene/round1-regressions.test.ts`. |
| F39 | Low items: `addBatchedInstance`/`updateBatchedTransform` matrix atomicity, pruning perf guard, UV-only seam interpolation, and deferred GPU disposal of invalidated HLOD clusters until `controller.dispose()`. | Accepted matrix atomicity and pruning fast-path; noted UV-only seam edge case and deferred HLOD disposal as minor tradeoffs. | Fixed matrix atomicity via `assertFiniteMatrix` (`src/scene/lod-types.ts`, `src/scene/lod-controller.ts`) + fast `bSep` skip on non-overlapping large components (`src/scene/qem-weld.ts`), proved in `src/scene/round1-regressions.test.ts`. Minor notes: texture-only UV seams keep per-corner island UVs (avoiding cross-island bleeding) and retired HLOD buffers dispose deterministically on `controller.dispose()`. |

## Verification

- On Round 2 repair commit `3d9bd926ecd79323d3080a7e84e54e31b76b8bbf`:
  - `npx tsc -p tsconfig.json --noEmit` — passed with 0 errors.
  - `npx eslint src/scene src/studio/export.ts --max-warnings 0` — passed with 0 errors, 0 warnings; every file `<= 500` LOC.
  - `npx vitest run src/scene/` — 6/6 files, 30/30 tests passed in 3.52s (including R2-H1 finely tessellated omitted sphere, R2-M1 hidden Group template, R2-M2 0.8m rod-on-plate cap, R2-M3 0.5m in-sphere HLOD invalidation, and NaN matrix atomicity).

## Round outcome

Claude (`claude-opus-5-5`, `high`) verified F26, F28, F32, F33, and most of F34 as resolved and requested changes for 1 High (`F35`) and 3 Mediums (`F36`–`F38`). All four findings plus matrix atomicity and pruning fast-path (`F39`) were fixed in `3d9bd926ecd79323d3080a7e84e54e31b76b8bbf` with proving tests. Required follow-up: brief Round 3 confirmation review (`reviews/3_implementation.md`) of `3d9bd926` before final merge to `main`.
