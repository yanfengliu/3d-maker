# Multi-LOD simplification, BatchedMesh packing, spatial SSE culling, and HLOD for scalable Three.js scenes

Status: active
Owner: Antigravity
Created: 2026-11-29
Updated: 2026-11-29

## Problem and outcome

Form Foundry assets currently ship only two authored quality switches (`standard` and `hd`) plus per-asset static batching (`optimizeForGame()`), with no automatic geometric LOD cascade, no screen-space error (SSE) distance metric, no `THREE.BatchedMesh` multi-asset/multi-LOD scene packer, no spatial frustum/zone culling index, no Hierarchical LOD (HLOD) cluster merger, and no self-describing `lods` manifest in exported GLBs. As Three.js game scenes grow to hundreds of distinct models and thousands of placed objects (such as large airports, cities, or hospitality spaces), drawing full-detail meshes regardless of camera distance wastes draw calls, CPU traversal, shadow-map throughput, and sub-pixel rasterization. Deliver a zero-dependency, deterministic multi-LOD generation and scalable Three.js scene runtime toolkit in Form Foundry—exposed via a dedicated catalog-free modular entrypoint (`dist/sdk/scene.js`), re-exported from `dist/studio-sdk.js` and `dist/sdk/core.js`, carried in `extras.formFoundry.lods`, and verified by unit invariants, bundle gates, independent review, and a full-resolution WebGL 2 headless-Chrome dense-scene benchmark.

## Scope

Included:
- Schema & GLB manifest (`src/capabilities/lod-schema.ts`, `src/capabilities/schema.ts`, `src/studio/export.ts`): versioned `AssetLodTierSpec` (`level`, `label`, `triangles`, `vertices`, `drawCalls`, `boundingRadius`, `errorMeters`, optional `node` and `minScreenPx`), optional `AssetCapabilities.lods`, and opt-in GLB LOD metadata round-trip.
- Deterministic QEM geometry simplifier (`src/scene/simplify.ts`): pure TypeScript Garland-Heckbert quadric error metric edge collapse with position welding, open-boundary locking, crease-angle & vertex-color boundary preservation, normal-flip rejection, monotonic reduction, and conservative geometric `errorMeters` measurement.
- Multi-LOD asset generator (`src/scene/asset-lod.ts`): builds semantic procedural `LOD0` (HD) / `LOD1` (standard + optional QEM) / `LOD2` (merged flat coarse proxy) + optional `shadowProxy` for `3d-maker` recipes AND arbitrary Three.js `Object3D`/GLB models, returning `AssetLodBundle` and `THREE.LOD` with automatic SSE thresholds and `extras.formFoundry.lods`.
- Screen-space error (SSE) math & hysteresis (`src/scene/sse.ts`): `computeProjectionScale`, `computeProjectedPixels`, `computeProjectedErrorPx`, `selectLodLevel` (with hysteresis deadband & small-feature culling), `shouldCastShadow`, and `distanceForProjectedPixels` for both perspective and orthographic cameras.
- Spatial tile culling & zone occlusion (`src/scene/spatial-grid.ts`): zero-allocation `SpatialHashGrid` with per-cell AABB frustum culling, radius queries, dynamic transforms, and O(1) semantic zone visibility toggles (e.g., closed terminal interiors).
- Unified multi-LOD `BatchedMesh` packer (`src/scene/batch-manager.ts`): `SceneBatchManager` packing diverse static/rigid assets and all their LOD tiers into shared vertex-colored `THREE.BatchedMesh` buckets (opaque matte/PBR, emissive, transparent, plus optional coarse shadow-proxy bucket) with O(1) `setGeometryIdAt` LOD swaps and per-instance tinting/visibility.
- Hierarchical LOD (HLOD) merger (`src/scene/hlod.ts`): `buildHlodCluster` merging spatially grouped objects into a single simplified proxy mesh with conservative `errorMeters` and world bounds.
- Unified runtime controller (`src/scene/lod-controller.ts`): `SceneLodController` orchestrating `SpatialHashGrid`, `SceneBatchManager`, HLOD clusters, standalone `THREE.LOD` / custom callbacks, shadow eligibility, and distance-based dynamic update-rate throttling (`shouldUpdateDynamic`).
- Modular SDK, documentation, and verification (`src/sdk-scene.ts`, `src/sdk.ts`, `src/sdk-core.ts`, `vite.config.ts`, `scripts/check-bundle.mjs`, `public/llms.txt`, `src/contracts.test.ts`, `docs/design/scene-scaling.md`, `src/scene/*.test.ts`, `scripts/check-scene-scaling.mjs`, `scripts/check-studio.mjs`).

Excluded:
- Editing the sibling `../airport` repository directly (remains separate; `dist/sdk/scene.js` is built as a standalone Three.js module ready for `airport` and any other Three.js game to import).
- Touching active sibling worktree surfaces (`src/models/expansion/`, `src/models/kits/`, `src/models/locks/`, `src/models/variations.lock.json`, `public/previews/`, `src/data/*`, `src/studio/{shelf,filter-state,agent-api}.ts`, `src/ui/{layout.ts,workspace.css}`).
- Adding new npm runtime dependencies or weakening any bundle, line-count (`<= 500` LOC), or craft gate.

## Approach

Implement all new scene-scaling code inside an isolated worktree (`/Users/yanfengliu/worktrees/scene-lod-batching`, branch `feat/scene-lod-batching`) under `src/scene/` and `src/capabilities/lod-schema.ts`, with minimal additive-only wiring into `src/capabilities/schema.ts`, `src/studio/export.ts`, `src/sdk*.ts`, `vite.config.ts`, `scripts/check-bundle.mjs`, `public/llms.txt`, and `scripts/check-studio.mjs` so merges stay conflict-free against concurrent `airport-models` and `hotel-studio` worktrees. Keep every source file `<= 500` physical lines, keep startup Studio JS unchanged, publish catalog-free `dist/sdk/scene.js` (`<= 30 KiB` gzip), and verify with deterministic unit tests, real WebGL 2 headless-Chrome visual and draw-call/triangle benchmarks (`scripts/check-scene-scaling.mjs`), full `npm run verify`, `npm run check:studio`, and independent multi-CLI review (`[R10]`).

## Acceptance criteria

- [ ] `simplifyGeometry()` deterministically simplifies indexed/non-indexed meshes while preserving boundaries, sharp creases, and vertex-color zones, rejecting normal flips, reporting non-negative finite `errorMeters`, and never producing NaN or degenerate triangles.
- [ ] `buildAssetLodBundle()` / `createAssetLod()` produce monotonic `LOD0 >= LOD1 >= LOD2` triangle counts (`LOD1 <= 50%` and `LOD2 <= 20%` of `LOD0` on multi-hundred-triangle assets), preserve bounding-box dimensions within tolerance, stamp valid `extras.formFoundry.lods`, and work on both Form Foundry recipes and arbitrary Three.js `Object3D`s.
- [ ] `SceneBatchManager` + `SpatialHashGrid` + `buildHlodCluster` + `SceneLodController` pack dozens of distinct assets into `<= 4` `BatchedMesh` draw calls, support O(1) SSE LOD swapping with hysteresis, frustum/size/zone culling, HLOD cluster collapse, shadow-proxy tiering, and update-rate throttling.
- [ ] `dist/sdk/scene.js` builds with zero catalog/motion imports (`<= 30 KiB` gzip), `dist/sdk/core.js` stays within its `165 KiB` gzip budget, Studio initial JS stays within budget, and `public/llms.txt` / `src/contracts.test.ts` / `scripts/check-bundle.mjs` stay in sync.
- [ ] Full-resolution headless-Chrome WebGL 2 verification (`scripts/check-scene-scaling.mjs` + `scripts/check-studio.mjs`) renders a 500-instance multi-asset scene across close, mid, and wide views, visually verified via captured PNGs, proving `>= 80%` draw-call reduction and `>= 60%` triangle reduction in mid/wide views versus an unbatched full-LOD baseline.
- [ ] Independent multi-CLI review completes (`reviews/0_implementation.md`) with all material findings fixed and verified, `npm run verify` and `npm run check:studio` pass, changes merge to `main`, push, and GitHub Actions CI passes.

## Implementation steps

- [x] Allocate work unit `13_scene-lod-batching` and isolated worktree `/Users/yanfengliu/worktrees/scene-lod-batching`.
- [ ] Implement `src/capabilities/lod-schema.ts`, `src/scene/simplify.ts`, and `src/scene/asset-lod.ts` with unit tests.
- [ ] Implement `src/scene/sse.ts`, `src/scene/spatial-grid.ts`, `src/scene/hlod.ts`, `src/scene/batch-manager.ts`, and `src/scene/lod-controller.ts` with unit tests.
- [ ] Wire `src/sdk-scene.ts`, `src/sdk.ts`, `src/sdk-core.ts`, `src/capabilities/schema.ts`, `src/studio/export.ts`, `vite.config.ts`, `scripts/check-bundle.mjs`, `public/llms.txt`, `src/contracts.test.ts`, and `docs/design/scene-scaling.md`.
- [ ] Build and run headless-Chrome visual & performance benchmark (`scripts/check-scene-scaling.mjs`), inspect full-resolution PNG captures across views, wire SDK check into `scripts/check-studio.mjs`, and run full `npm run verify` + `npm run check:studio`.
- [ ] Run independent multi-CLI review (`reviews/0_implementation.md`), fix material findings with regression tests, update `docs/devlog/summary.md`, merge to `main`, push, follow CI to green, and clean up worktree & branch.

## Outcome

Pending.
