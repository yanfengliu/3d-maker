# Review 1: implementation

## Target

- Repository: `3d-maker` (Form Foundry)
- Commit reviewed: `cce4a05e795ca3b962350f2a639b55d5ac7c79ed` (repair commit `a8c3b78c122f8f08097b3f2ef8fb1a6412cd6af8` + Round 0 review record `cce4a05e`) on branch `feat/scene-lod-batching`, diffed against Round 0 baseline `c018256396fa9d78f3585d3a2970014454972660`
- Scope: Round 0 repairs across `src/scene/*`, `src/studio/export.ts`, `scripts/check-bundle.mjs`, `scripts/check-scene-scaling.mjs`, `scripts/check-studio.mjs`, `public/llms.txt`, `docs/design/scene-scaling.md`, `docs/work/13_scene-lod-batching/plan.md`, and `docs/work/13_scene-lod-batching/reviews/0_implementation.md`

## Reviewers and coverage

- **Claude (`claude-opus-5-5`, requested `opus[1m]`, `effort=xhigh`, 1M context)**: Verdict `keep` (`modelVerified: true`, `mutated: false`, 23 Reads, 14 Greps, 2 Globs, 3 Bashes). Ran at `xhigh` (documented first fallback) after `effort=max` timed out at 900s during final report synthesis (`scene-lod-batching-r1c`). Code-reading review only (restricted git-only Bash; symlinked `node_modules` outside worktree unreadable).
- **Codex**: Abstained on relaunch due to usage/quota limit (`scene-lod-batching-r1b`); an earlier launch (`scene-lod-batching-r1`) was interrupted by a server restart before emitting `codex-report.md`.

## Reports

### Claude (claude-opus-5-5, effort=xhigh)

# Round 1 repair review of `cce4a05` (repair `a8c3b78` + review record), diffed against `c018256`

**Verdict: request changes.** Most of the F0–F25 repairs are genuine. But the repair adds two High regressions, and four of the Round 0 Highs (F0, F1, F7, F9) are only partly fixed. Their proving tests use inputs too small or too simple to expose what's left.

**How this was reviewed:** by reading the code only. Bash was limited to `git`, so I couldn't run vitest or any probes. The Three.js source under `node_modules` is a symlink outside the worktree, so I couldn't open it either. Claims about Three's internals rely on Round 0's citations and on how r185 behaves. No files were written.

## High

**H1. The root-scale change to `rootRelative` breaks HLOD and `THREE.LOD` placement (new regression).**
Baking now keeps the root's scale but strips its translation and rotation (`geometry-normalize.ts:247-251`, `geometry-stats.ts:139-141`).
- **HLOD default path double-scales.** `buildHlodCluster` bakes `item.object` with its own scale (`hlod.ts:259-262`). When `matrix` is omitted, it then applies `object.matrixWorld`, which contains that scale again (`hlod.ts:265-267`; the default is documented at `hlod.ts:10`, outside the diff). Any scaled object gets S·S. The measured error is computed from the same doubled source (`hlod.ts:273,409-411`), so `errorMeters` can't catch it. Round 0's code was correct here.
- **`THREE.LOD` tiers no longer line up.** For a `Group` source, `deepCloneOwned` copies the source's position, rotation and scale onto the LOD0 wrapper (`asset-lod.ts:120-127`). LOD1 and LOD2 are baked from that wrapper with translation and rotation stripped (`asset-lod.ts:161-165,300`). In `toThreeLod` (`asset-lod.ts:408-413`), LOD0 renders at T·R·S·M while LOD1/LOD2 render at S·M, so the object jumps when tiers switch.
- **Mesh and Group sources now behave differently.** Non-`Group` sources take `asset-lod.ts:129` and keep their full transform, so batched placement depends on `root.type`. All tests use roots at the origin with no rotation or scale.

**H2. The sampled Hausdorff error behind F0/F1/F20 is too sparse.**
- **Triangle sampling covers only the start of the list.** The centroid/edge-midpoint loop adds 4 points per step but strides about `valid/33` (`surface-error.ts:163-165`). It stops after about 9 steps, so only the first ~25% of triangles are ever sampled.
- **Vertex sampling misses small parts.** There are only 57 strided vertex samples (`surface-error.ts:158`). An omitted part with fewer than about N/57 vertices, not sitting at an axis extreme, is usually missed. `err1` then falls back to `radius*0.012` (`asset-lod.ts:322,327`), which is exactly the F1 failure.
- **Empty inputs report zero error** (`surface-error.ts:248`).
- **The proving fixture is too small.** It has 48 vertices, so every vertex gets sampled (`simplify-regressions.test.ts:136-150`).

## Medium

- **M1. Batched LOD1 loses emissive glow (new regression).** Non-recipe LOD1 emissive parts now use `MeshBasicMaterial` (`asset-lod.ts:209-211`). `SceneBatchManager` re-bakes every tier (`batch-manager.ts:197`). `classifyBucket` needs `emissive` plus `emissiveIntensity` to pick the emissive bucket (`geometry-normalize.ts:89-90`, outside the diff), so these parts land in the lit opaque bucket. The test only checks the bucket's material type (`runtime-regressions.test.ts:101`).
- **M2. UVs and colours go stale after collapses (F13 is partial).**
  - Output reads each triangle's original corner UV/colour (`qem-weld.ts:262-266`), even after that corner's vertex was replaced by the collapse target.
  - Corners then split on UV difference > 0.01 or colour difference > 0.05 (`qem-weld.ts:272-277`). Smoothly UV-mapped meshes get UV tears and per-cluster normal seams.
  - The per-vertex averaging at `simplify.ts:362-370` (outside the diff) is now dead code.
  - Affects direct `simplifyGeometry` calls and recipe LOD1 simplified in place (`asset-lod.ts:242-247`). The UV test uses a constant U per triangle, so it can't see this.
- **M3. `maxErrorMeters` is not a hard cap (F0 is partial).**
  - Component pruning uses bounding-box separation (`qem-weld.ts:440-460`), which is 0 when one part sits inside another's box. Example: a 0.1 m cube inside a 10 m hollow box, cap 0.5, target 12. The cube scores 0.087 and is pruned, though the true deviation is about 4.9 m.
  - The final Hausdorff estimate is reported but never checked against the cap (`simplify.ts:459-463`).
  - The local check's history is also truncated: 16/24 original triangles per vertex and 12 boundary planes (`simplify.ts:134,140,348`).
- **M4. HLOD proxies still draw members that moved or were removed (F9 is partial).** `detachFromCluster` drops the member but leaves the proxy active while other members remain (`hlod-tracker.ts:85-111`). After the test moves `h1` (`runtime-regressions.test.ts:265-268`), clusters A and B still draw `h1`'s old geometry while `h1` also renders live. A cluster whose membership changes should be disabled or rebuilt.
- **M5. Posed skinned meshes keep bind-pose bounds (F7 is partial).** Positions are posed (`geometry-normalize.ts:141`), but stats use the raw `geo.boundingBox` (`geometry-stats.ts:186`). The bundle sphere and spec radius (`asset-lod.ts:305-307`) and the batch culling sphere (`batch-bucket.ts:158-165`, outside the diff) therefore describe the bind pose. The F7 fixture's posed geometry (x ≈ 10.5) would be culled by a ~0.87 m sphere at the origin.
- **M6. The F19 fix makes `minScreenPx` pick finer tiers for distant objects.** Selection picks the coarsest tier that fits, so a pixel floor can only push toward finer tiers as objects shrink (`sse.ts:141-146`). The new test locks in LOD0 at 10 px (`runtime-regressions.test.ts:118`). Fix the contract (`lod-schema.ts:18`, outside the diff) or make "below floor" go coarser or cull.

## Low

- **Empty HLOD clusters are never disposed.** They are dropped without `dispose()` (`hlod-tracker.ts:105-109`), and a cluster registered with zero members is never tracked (`hlod-tracker.ts:62`). `dispose()` only covers clusters still in the map (`hlod-tracker.ts:220`).
- **Grid errors leave half-registered state.** The grid throws its `RangeError` after the controller has already changed state (`lod-controller.ts:146-150,182-185`). `updateObjectBounds` writes NaN into the item before the throw. Validate at the controller's entry points instead.
- **F20 cap isn't enforced.** The per-item QEM output isn't checked against its budget (`hlod.ts:339-345`).
- **Tests and gates are weaker than claimed.**
  - The F15 test checks only the output count (`simplify-regressions.test.ts:245-246`). Compaction bounds memory, but the number of heap insertions still grows with the square of vertex valence.
  - `targetTriangles` was raised from 140 to 240 (`scene-scaling.test.ts:214`). That moves the fixture off the cell-block HLOD branch, which now has no collapse coverage.
  - The benchmark thresholds are loose: a 14/255 mean diff against a measured 0.52, and a 0.75–1.25 foreground ratio (`check-scene-scaling.mjs:375-376`).
- **HLOD ignores group transforms.** Cluster spheres are static world coordinates, and `syncBatchGroupTransformIfMoved` updates items only (`lod-controller.ts:329-353`). Floating-origin rebasing would put collapse decisions out of sync.
- **Export metadata gaps.** Export strips `node` even where those nodes do exist (`export.ts:357-361`). The 2% radius-drift check ignores triangle-count and hidden-part edits (`export.ts:351-353`).
- **Possible crash with external bones (not confirmed).** `SkeletonUtils.clone` (`asset-lod.ts:82`) likely maps bones outside the passed subtree to `undefined`, so `applyBoneTransform` would throw. I couldn't open the Three.js source to confirm.
- **Type guards are applied inconsistently.** The duck-typed guards themselves are sound (`geometry-stats.ts:3-13`). But the bake branch is still gated by `instanceof T.Mesh` (`geometry-normalize.ts:352`), and in-place simplification doesn't skip `BatchedMesh` (`asset-lod.ts:231`).

## Status of F0–F25

| Status | IDs |
|---|---|
| Resolved | F2, F3, F4, F5, F6\*, F8, F10, F11, F14, F16, F17, F18, F21, F22, F23, F24\*, F25 |
| Partial | F0 (M3), F1 (H2), F7 (M5), F9 (M4, plus the disposal leak), F13 (M2), F15 (memory only), F20 (cap not enforced) |
| Resolved but adds a regression | F5/F6 (H1), F12 (M1), F19 (M6) |

\* F6: the deep clone fixes caller disposal but introduces H1's wrapper-transform copy. F24: fixed, but with loose thresholds.

Checks that hold up:
- **F2:** the opposite-edge tetrahedron guard is correct (`simplify.ts:241-267`).
- **F3:** the visibility-toggle workaround is proven against the real `onBeforeRender` plus two GPU gates.
- **F17:** reversed-Z detection plus the WebGPU coordinate system gives the correct pair of depth half-spaces.

**Required before merge:** fix H1 and H2. Then make M1–M6 either fixed or explicitly accepted in `reviews/1_implementation.md`, each with a regression test that would fail on the current code.

## Findings and disposition

| ID | Finding | Disposition and reason | Repair or follow-up |
|---|---|---|---|
| F26 | High H1 (regression on F5/F6): `rootRelative` root-scale change double-scaled HLOD without explicit matrix, misaligned `THREE.LOD` tiers, and made `Group` vs `Mesh` sources diverge. | Accepted. Confirmed real regression introduced by scaling `invRoot` and copying `Group` transform onto `wrapper`. | Fixed in `2241fa1b`: restored pure `invRoot` in `geometry-normalize.ts` & `geometry-stats.ts`, always wrapped `cloned` inside an identity `Group` in `asset-lod.ts`, and measured `rootRelative: false` in `export.ts`. Proved in `src/scene/round1-regressions.test.ts` (H1). |
| F27 | High H2 (partial F0/F1/F20): Sampled Hausdorff error only covered ~25% of triangles, missed non-extreme small omitted parts, and returned 0 on empty inputs. | Accepted. Confirmed bug in triangle stride and sparse vertex sampling in `surface-error.ts`. | Fixed in `2241fa1b`: added 12x12x12 spatial-grid vertex representatives, top-6 longest-edge triangle sampling, exact uniform `[0..valid-1]` triangle stride, and bounding-diagonal error on empty-vs-non-empty inputs in `src/scene/surface-error.ts`. Proved in `src/scene/round1-regressions.test.ts` (H2). |
| F28 | Medium M1 (regression on F12): Batched LOD1 lost emissive glow because `MeshBasicMaterial` failed `classifyBucket`. | Accepted. Confirmed LOD1 emissive parts landed in the opaque bucket when re-baked by `SceneBatchManager`. | Fixed in `2241fa1b`: tagged LOD1 emissive material with `userData.formFoundryEmissive = true` in `asset-lod.ts` and recognized it without re-tinting in `geometry-normalize.ts`. Proved in `src/scene/round1-regressions.test.ts` (M1). |
| F29 | Medium M2 (partial F13): QEM emitted stale pre-collapse corner UVs/colors, tearing smoothly UV-mapped meshes. | Accepted. `emitSimplifiedGeometry` read unmodified `triCornerUv`/`triCornerCol` while `vUv`/`vCol` updates went unused. | Fixed in `2241fa1b`: separated `weldColSeam`/`weldUvSeam` in `qem-weld.ts` and linearly interpolated non-seam triangle corner attributes along collapsed edges via `updateCollapsedAttributes` (`qem-math.ts`, `simplify.ts`). Proved in `src/scene/round1-regressions.test.ts` (M2). |
| F30 | Medium M3 (partial F0): Component pruning AABB separation returned 0 for a part inside a hollow shell, and plane history caps were low. | Accepted. Confirmed cube inside a 10m hollow box scored 0 AABB separation and bypassed `maxErrorMeters`. | Fixed in `2241fa1b`: computed exact `pointToTriDistSq` surface distance during component pruning (`qem-weld.ts`) and raised original plane/boundary history caps under `maxErrorMeters` (`simplify.ts`). Proved in `src/scene/round1-regressions.test.ts` (M3). |
| F31 | Medium M4 (partial F9): Static HLOD proxies stayed active after one member moved/was removed, drawing ghost geometry; emptied/zero-member clusters leaked GPU resources; HLOD ignored `hlodGroup.matrixWorld`. | Accepted. Baked cluster proxies are stale as soon as any member leaves. | Fixed in `2241fa1b`: `invalidateCluster` immediately hides/unmounts stale proxy and expands remaining live members, `allClusters` guarantees leak-free disposal of every registered cluster, and `evaluate`/`detachIfOutside` apply `this.group.matrixWorld` (`hlod-tracker.ts`). Proved in `src/scene/runtime-regressions.test.ts` & `src/scene/round1-regressions.test.ts`. |
| F32 | Medium M5 (partial F7): Posed `SkinnedMesh` kept bind-pose bounds in `measureObjectGeometryStats` and could crash if external bones were missing. | Accepted. Confirmed `geo.boundingBox` ignored posed bones. | Fixed in `2241fa1b`: compute posed vertex bounds in `geometry-stats.ts` guarded by `hasValidSkeleton` (also guarding `geometry-normalize.ts`). Proved in `src/scene/round1-regressions.test.ts` (M5). |
| F33 | Medium M6 (regression on F19): `minScreenPx` inside coarsest-to-finest selection promoted distant objects to finer LOD0 when below the pixel floor. | Accepted. Shrinking objects must step monotonically coarser or cull, never refine. | Fixed in `2241fa1b`: `selectLodLevel` (`sse.ts`) now chooses SSE tier first, then steps monotonically coarser (or culls `-1` past coarsest tier) whenever `screenPx < pxFloor`. Proved in `src/scene/runtime-regressions.test.ts` & `src/scene/round1-regressions.test.ts`. |
| F34 | Low items: atomic controller bounds validation, HLOD proportional QEM cap enforcement, tight benchmark pixel-diff/foreground thresholds, cell-block HLOD collapse coverage, in-place `BatchedMesh` skip, and export stale-`lods` check on triangle drift / existing-node preservation. | Accepted. All low items are quick, high-clarity hardenings. | Fixed in `2241fa1b`: `assertFiniteBounds` before state mutation (`lod-types.ts`, `lod-controller.ts`), per-item proxy fallback enforcing `outputTriangles <= targetTriangles` (`hlod.ts`), tightened `<= 5/255` diff & `0.85..1.15` fgRatio (`check-scene-scaling.mjs`), `isBatchedMeshNode` skip (`asset-lod.ts`), triangle-drift invalidation + resolved-node retention (`export.ts`), and cell-block HLOD + atomic-error + export-hide tests (`round1-regressions.test.ts`). Note: heap-insertion count on pathological high-valence fans remains O(degree) per collapse with bounded peak memory via `MinHeap.compact()`; accepted as bounded memory & sub-100ms runtime. |

## Verification

- On Round 1 repair commit `2241fa1b1a0fa09f50782c9d919204106887cd8c`:
  - `npx tsc -p tsconfig.json --noEmit` — passed with 0 errors.
  - `npx eslint src/scene src/studio/export.ts --max-warnings 0` — passed with 0 errors, 0 warnings; all files `<= 500` LOC.
  - `npx vitest run src/scene/` — 6/6 files, 29/29 tests passed in 1.93s (including 5 new Round 1 regression suites in `round1-regressions.test.ts`).
  - `npm run build && npm run check:bundle` — startup JS `312.6 KiB` gzip (unchanged), `core.js` `154.8 KiB`, `scene.js` `27.2 KiB` (`<= 30 KiB`, catalog-free verified).
  - `node scripts/check-scene-scaling.mjs` — 480 instances: wide calls `19263 -> 9` (`-100.0%`), wide tris `15771846 -> 2504158` (`-84.1%`), mid calls `16159 -> 9` (`-99.9%`), mid tris `13267014 -> 3299090` (`-75.1%`), wide pixel diff `0.55/255` (`<= 5`), foreground ratio `0.989` (`0.85..1.15`), unculled/unsorted GPU swap `720 -> 100` tris, 4/4 HLOD clusters active far, 80 interior items zone-culled. Re-inspected full-resolution `wide.png` and `close.png`.
  - `npm run check:studio:ci` — passed including live WebGL 2 GPU LOD swap check.

## Round outcome

Claude (`claude-opus-5-5`, `xhigh`) returned **Request changes** on `cce4a05e`, identifying 2 Highs (`F26`, `F27`), 6 Mediums (`F28`–`F33`), and actionable Lows (`F34`). All Highs, Mediums, and actionable Lows were repaired in `2241fa1b1a0fa09f50782c9d919204106887cd8c` with deterministic proving tests (`round1-regressions.test.ts`). Required follow-up: focused Round 2 verification review (`reviews/2_implementation.md`) of `2241fa1b` before final merge to `main`.
