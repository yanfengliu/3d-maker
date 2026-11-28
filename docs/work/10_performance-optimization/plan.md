# Performance optimization across studio, game rendering, SDK, and CI

Status: active
Owner: Antigravity
Created: 2026-11-28
Updated: 2026-11-28

## Problem and outcome

Measured baselines across Form Foundry show four concrete bottlenecks affecting studio responsiveness, browser-game rendering, initial transfer size, and CI speed: live `#scale` and color edits rebuild the entire 3D model (`30.3 ms/tick` on `Field Pilot`, `17.6 ms/tick` on `Relay Drone`), the 606 catalog models average `48.1` draw calls (`240` max) with zero instancing or static batching, non-character studio startup eagerly fetches the `767 KB` (`572 KiB` gzip) character motion library plus `36` high-priority thumbnails alongside a `388 KB` (`134.2 KiB` gzip) entry chunk, `dist/studio-sdk.js` is a monolithic `2.69 MB` (`1.06 MB` gzip) file with `758 KB` of base64-inlined `.clip.gz` strings, and GitHub Actions CI takes `3m 54s` (`107s` verify + `115s` Linux SwiftShader smoke). Deliver all four optimization milestones cleanly without weakening any test or churning the 612 locked variation fingerprints.

## Scope

- Included:
  - Milestone 1: Studio in-place live edits (`name`, `scale`, `proportion`, `primary`, `accent`), `requestAnimationFrame`-coalesced structural `params` sliders, fast rigid bounding boxes (`measureModelBounds`, `fastBounds`), idle WebGL/shadow-map hygiene (`pendingFrames = 1` post-settle, on-demand shadow updates, idle thumbnail context disposal), lazy character motion loading, shelf eager-image capping (`index < 12`), split variation metadata vs. builders (eliminating Vite `configLoader` warnings), and lazy dialog loading.
  - Milestone 2: Indexed geometry preservation in `mergeStaticParts()`, reusable `optimizeForGame()` pass (`batchStatic`, `mergeCharacterAccessories`, `downgradeUncoatedPhysical`) wired into the studio display path and exported from `src/sdk.ts`, and fast cached `deriveSpatialMetadata()`.
  - Milestone 3: Compact binary humanoid motion bundle + lazy per-clip hydration (removing 85× base64-in-JS inflation and upfront decode stalls) and tree-shakeable modular SDK outputs under `dist/sdk/` (`core.js`, `packs/*.js`, `motions.js`) alongside backward-compatible `dist/studio-sdk.js`.
  - Milestone 4: Single-pass `tsc` in `npm run verify`, incremental moving-subtree updates and local AABB/triangle caching in `craft-animation.ts` and `craft-motion-collision.ts`, eliminating duplicate variation builds in `models.test.ts`, and trimming CI SwiftShader WebGL context churn in `scripts/check-studio.mjs`.
- Excluded:
  - Altering locked `standardHash` / `hdHash` fingerprints in `src/models/variations.lock.json` (zero lockfile churn; all 612 locked variations remain identical under `buildModel()`).
  - Changing the PolyFork dataset layout or removing any public `studio-sdk.js` / `window.forgeStudio` API.

## Approach

Deliver in four independent milestones, each implemented in an isolated worktree outside the fleet root (`../../worktrees/`), verified with `npm run verify`, `npm run check:studio:ci`, `npm run check:studio`, and full-resolution visual inspection, independently reviewed on high-risk SDK/optimizer milestones (`[R10]`), merged fast-forward to `main`, pushed, and followed to green CI before moving to the next milestone.

## Acceptance criteria

- [x] M1: Live `#scale`/`#proportion`/color/`#assetName` edits complete in `< 1 ms/tick` (measured `0.14–0.44 ms`), non-character startup downloads `0 KiB` of `library-*.js` and `<= 12` eager `fetchpriority="high"` thumbnails, `index-*.js` dropped from `133.9` to `120.6 KiB` gzip (with `variations-*.js` and `dialogs-*.js` lazy-split), Vite prints zero `configLoader: 'native'` warnings, and all studio/unit/CI gates pass.
- [x] M2: `optimizeForGame()` cuts 606-model HD average draw calls from `48.1` to `12.6` (`11.8` standard, `33.9 -> 6.8` on characters, `Relay Drone` `240 -> 37`, `Medieval Knight` `56 -> 8`, `Harbor Customs House` `189 -> 13`) while preserving geometry, animations, rigs, detachables, night glow, live paint, and GLB round-trips; `mergeStaticParts({ indexed: true })` preserves indexed geometry; `deriveSpatialMetadata()` uses fast axis-aligned bounds and caches unit-scale results; independent review (`reviews/0_implementation.md`) + visual checks + CI pass.
- [x] M3: Browser studio loads humanoid motions from a compact `289.4 KiB` binary FMBP pack (`dist/motions/humanoid-motions.bin`, down from `785.3 kB` / `585.7 KiB` gzip JS) with lazy per-clip hydration (`parseAndLazyAttach85Clips` `3.47 ms` vs `227 ms`, `dist/studio-sdk.js` shrunk from `1,091` to `782 KiB` gzip), modular `dist/sdk/{core,motions,packs/*}.js` (`core.js` `123.5 KiB` gzip, `motions.js` `3.9 KiB` gzip, 27 packs) build and verify alongside backward-compatible `dist/studio-sdk.js`, and independent review (`reviews/1_implementation.md`) + CI pass.
- [ ] M4: `npm run verify` runs `tsc` once, `models.test.ts` and `craft-invariants.test.ts` cut redundant static work while keeping 100% of assertions and all 6 synthetic defect traps intact, and GitHub Actions CI `build` job drops from `3m 54s` to `< 2m 00s`.

## Implementation steps

- [x] Milestone 1: Studio responsiveness, startup transfer, lazy variations/dialogs, and idle GPU hygiene.
- [x] Milestone 2: Indexed `mergeStaticParts()`, `optimizeForGame()` draw-call batcher + character accessory skinning, and fast cached `deriveSpatialMetadata()`.
- [x] Milestone 3: Binary humanoid motion pack with lazy clip hydration and tree-shakeable modular `dist/sdk/` entrypoints.
- [x] Milestone 4: Test suite, build, and CI gate acceleration (`verify` + `craft-*` + `models.test.ts` + `check:studio:ci`).

## Outcome

Pending.
