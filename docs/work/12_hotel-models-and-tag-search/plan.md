# Versatile tag search and 100 reusable hospitality models

Status: complete
Owner: Antigravity
Created: 2026-11-28
Updated: 2026-11-29

## Problem and outcome

Form Foundry currently searches only titles and coarse categories, leaving hundreds of procedural assets hard to discover by theme, room zone, object class, or material via either the Studio UI or programmatic/agent APIs. Meanwhile, the catalog lacks broad hotel, resort, and reusable interior/hospitality furniture, architectural fixtures, staff/guest characters, and back-of-house assets. Delivering a versatile multi-facet tag search system (across Studio UI, SDK, `window.forgeStudio`, `dist/catalog.json`, and CLI) plus 100 reusable hotel-and-hospitality models across six conflict-free lazy expansion packs makes every asset in the catalog immediately discoverable and reusable across hotel, residential, office, dining, spa, and resort scenes.

## Scope

Included:
- Milestone 0: Versatile tag indexing and search (`src/data/tags.ts`) covering all existing and auto-discovered catalog entries with explicit and derived multi-facet tags (theme, space/zone, object type, material/style), exposed through `CatalogEntry.tags`, `dist/catalog.json`, `src/sdk.ts` / `src/sdk-core.ts` (`searchCatalog`, `listTags`), `window.forgeStudio` (`searchTemplates`, `listTags`, `setBrowseFilter`), `public/llms.txt`, Studio inventory UI (`#inventorySearch` `#tag`/`tag:`/`-tag` syntax, contextual clickable tag pills, tag typeahead, active tag chips, card tag badges), and CLI helper (`scripts/search-catalog.mjs`).
- Milestone 1: Shared hospitality/interior kit grammar (`src/models/kits/hotel-grammar.ts`, `src/models/kits/hotel-palette.ts`) and `hotel-lobby` pack (18 reusable lobby/entry/reception models `HL-01`..`HL-18`, hero `curved-reception-desk` proved through Stages 1–4).
- Milestone 2: `hotel-rooms` (20 reusable bedroom/suite/living models `HR-01`..`HR-20`, hero `upholstered-king-bed`) and `hotel-bath-spa` (16 reusable bath/spa/poolside models `HB-01`..`HB-16`, hero `freestanding-soaking-tub`).
- Milestone 3: `hotel-dining-events` (16 dining/bar/conference models `HD-01`..`HD-16`, hero `room-service-trolley`), `hotel-people` (15 skinned 19-bone humanoid staff and guests `HP-01`..`HP-15`, hero `hotel-bellhop-porter`), and `hotel-architecture-ops` (15 buildings, vehicles, housekeeping ops, handhelds, and wearables `HO-01`..`HO-15`, hero `grand-boutique-hotel`).
- Sharded per-pack lockfiles (`src/models/locks/hotel-*.lock.json`), incremental WebP preview posters (`public/previews/*.webp`), unit and browser E2E checks, and independent review.

Excluded:
- Modifying any previously locked variation in `src/models/variations.lock.json` or any sibling airport pack worktree.
- Weakening craft invariants, size bounds, or startup bundle budgets.

## Approach

Keep tag metadata pure-data with zero Three.js imports so startup JS stays within the 140 KiB entry / 310 KiB initial gzip budget. Author all 100 new models with generic, cross-theme names and versatile neutral styling wherever possible so they work natively across hotel, home, office, restaurant, spa, and resort scenes, while tagging every item with `hotel` and `hospitality` plus its cross-theme, zone, object, and material tags. Build packs on isolated worktrees with sharded lockfiles and pack-scoped poster captures, proving one hero per pack (6 heroes total) through full part briefs, 2D turnaround concept art, 6-angle `inspect:model`, and fresh-session adversarial visual judging.

## Acceptance criteria

- Every catalog entry carries normalized multi-facet `tags` in `catalog`, `dist/catalog.json`, `studio-sdk.js`, and `window.forgeStudio`, with `searchCatalog` / `searchTemplates` / `listTags` / `setBrowseFilter` / `npm run catalog:search` and Studio UI tag pills, `#tag`/`tag:`/`-tag` search, and removable filter chips verified by unit tests and headless-Chrome `check:studio`.
- All 100 reusable hospitality models (`HL-01`..`HL-18`, `HR-01`..`HR-20`, `HB-01`..`HB-16`, `HD-01`..`HD-16`, `HP-01`..`HP-15`, `HO-01`..`HO-15`) pass deterministic craft invariants, animation attachment, rotating solid-collision, detachable integrity, HD > 2x standard triangles, `<= 500` line limits, sharded lock verification, and WebP poster capture, with 6 hero models passing fresh-session adversarial visual judging (`APPROVE`).
- `npm run verify`, `npm run check:studio:ci`, full `npm run check:studio`, independent review, and GitHub Actions CI pass on `main`.

## Implementation steps

- [x] Allocate work unit `12_hotel-models-and-tag-search` and isolated worktree `/Users/yanfengliu/worktrees/hotel-studio`.
- [x] Milestone 0: Implement versatile tag indexing, SDK/agent/CLI APIs, and Studio UI tag search; verify, inspect visually in headless Chrome, and merge to `main`.
- [x] Milestone 1: Author shared hospitality/interior kit grammar and `hotel-lobby` (18 models, hero `curved-reception-desk` Stages 1–4), verify, lock, capture posters, and merge to `main`.
- [x] Milestone 2: Author `hotel-rooms` (20 models, hero `upholstered-king-bed`) and `hotel-bath-spa` (16 models, hero `freestanding-soaking-tub`), verify, lock, capture posters, and merge to `main`.
- [x] Milestone 3: Author `hotel-dining-events` (16 models), `hotel-people` (15 models), and `hotel-architecture-ops` (15 models) with hero proofing, verify, lock, capture posters, run full studio check and independent review, merge to `main`, push, and follow CI to green.

## Outcome

Delivered versatile multi-facet tag search across Studio UI, SDK, `window.forgeStudio`, `dist/catalog.json`, and CLI (`npm run catalog:search`) plus all 100 reusable hospitality models across six lazy expansion packs (`hotel-lobby` 18, `hotel-rooms` 20, `hotel-bath-spa` 16, `hotel-dining-events` 16, `hotel-people` 15, `hotel-architecture-ops` 15; 800 total catalog templates, 806 locked variations). Every pack has its sharded lockfile (`src/models/locks/hotel-*.lock.json`) and WebP preview posters (`public/previews/*.webp`), and all six hero models (`curved-reception-desk`, `upholstered-king-bed`, `freestanding-soaking-tub`, `room-service-trolley`, `hotel-bellhop-porter`, `grand-boutique-hotel`) passed fresh-session adversarial visual judging (`APPROVE`). Verified on `dce1f22` with `npm run verify` (66 Vitest suites, TypeScript strict, ESLint 0 warnings, production app + SDK + modular SDK builds, `check:bundle` at `314.6 KiB <= 315 KiB` startup JS and `150.2 KiB <= 165 KiB` modular SDK core), `npm run check:studio:ci`, and full `npm run check:studio` in headless Chrome. Independent review completed across [reviews/0_implementation.md](reviews/0_implementation.md) (`claude-opus-5-5` `opus[1m]` `--effort max`, `verdict: keep`; Codex abstained at account quota) and [reviews/1_implementation.md](reviews/1_implementation.md) (`claude-opus-5-5` `opus[1m]` `--effort xhigh` fallback, `verdict: keep`, zero blocking or material findings remaining).
