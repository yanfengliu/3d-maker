# Airport luggage, themed models, and fine-grained catalog discovery

Status: complete
Owner: Antigravity
Created: 2026-11-28
Updated: 2026-11-28

## Problem and outcome

The sibling SFO airport simulation currently renders every piece of luggage with one PolyFork spinner suitcase, and Form Foundry's 606-model procedural catalog contains zero airport luggage and only coarse category filtering across hundreds of assets. Adding 94 original airport-themed models across five lazy-loaded expansion packs (hitting the exact 700-model catalog cap) plus a two-level Theme and Collection discovery taxonomy with multi-field tag search makes airport luggage, staff, travelers, store fixtures, custodial gear, and all 700 studio models immediately discoverable and usable via Studio, SDK, and GLB export.

## Scope

Included:
- Milestone 1: Shared real-world metre-scale luggage kit grammar (`src/models/kits/airport-luggage-grammar.ts`) and `airport-luggage` pack (14 models `AL-01`..`AL-14`, led by the 6 user-selected core airport luggage models authored through the 5-stage brief, 2D turnaround reference, parametric code, deterministic gates, and fresh-session adversarial visual judge workflow, plus 8 complementary luggage models).
- Milestone 2: Four lazy-loaded airport expansion packs totaling 80 models (`airport-people` 20 skinned 19-bone humanoid characters `AP-01`..`AP-20`, `airport-store-retail` 20 retail/duty-free/cafe props `AS-01`..`AS-20`, `airport-janitor-ops` 20 custodial & terminal ops props `AJ-01`..`AJ-20`, `airport-gear-handheld` 14 handheld staff/janitor/traveler items + 6 wearable attachments `AG-01`..`AG-20`), bringing the catalog to exactly 700 original models (706 locked variations).
- Milestone 3: Fine-grained catalog discovery taxonomy (`src/data/taxonomy.ts`) classifying all 700 originals into meaningful Themes, contextual Sub-collections, and searchable semantic tags across the Studio sidebar, contextual pill bar, card captions, active filter chips, multi-field search, `dist/catalog.json`, `public/llms.txt`, and `window.forgeStudio`.
- Append-only lockfile updates (`src/models/variations.lock.json`), incremental WebP preview posters (`public/previews/*.webp`), `public/agent-schema.json`, unit tests, browser E2E checks, and independent review.

Excluded:
- Editing the sibling `../airport` repository (left untouched for now per owner decision).
- Modifying any previously locked model variation or weakening existing craft, size, or bundle guards.

## Approach

Build real-world metre-scale luggage (`0.18–1.85 m` envelope, `+Z` front, `+Y` up, `minY = 0`, matte PBR, live `primary`/`accent` tint zones, `mergeStaticParts()` draw-call compression) in `src/models/kits/` exposed through a lazy expansion pack `airport-luggage` so startup JS stays within the 140 KiB entry / 310 KiB total initial gzip budgets and modular `dist/sdk/packs/` exposes each pack independently. Keep the strict `0.5 < v < 5` size guard for all existing templates while enforcing dedicated real-world luggage bounds in `models.test.ts` and `airport-luggage.test.ts`. Author the 4 additional airport packs in parallel isolated subagents with serialized registry/lock integration on the coordinator branch. Add a pure-data, zero-Three.js taxonomy module classifying all 700 originals into Themes + Collections + Tags without disturbing PolyFork API category parity.

## Acceptance criteria

- Catalog contains exactly 700 unique original templates (606 existing + 94 new) with zero ID, code, or name collisions across `catalog`, `public/agent-schema.json`, `dist/catalog.json`, `dist/studio-sdk.js`, and modular `dist/sdk/packs/`.
- All 6 core airport luggage models pass the full 5-stage authoring pipeline (part brief, 2D turnaround art, semantic `ModelParamSpec[]`, 6-angle `inspect:model`, and fresh-session adversarial visual judge `APPROVE`), and all 94 new models pass deterministic craft, animation attachment, rotating solid-collision, detachable integrity, HD > 2x standard triangle, and `<= 500` line limits.
- `src/models/variations.lock.json` appends 94 new locked entries cleanly (706 total, `< 1 MiB`) with zero changes to prior hashes, and all 700 `public/previews/*.webp` posters exist and load cleanly.
- Fine-grained Theme + Collection + multi-field tag discovery works across all 700 originals and saved recipes in the Studio UI, unit tests, and headless-Chrome `check:studio` / `check:inventory` checks without breaking PolyFork or bundle budgets.
- Independent review findings are resolved, `npm run verify`, `npm run check:studio:ci`, and `npm run check:studio` pass, and GitHub Actions CI turns green on `main`.

## Implementation steps

- [x] Allocate work unit `11_airport-models-and-taxonomy` and isolated worktree `/Users/yanfengliu/worktrees/airport-models`.
- [x] Milestone 1: Author `airport-luggage-grammar.ts`, prove hero `softside-rolling-suitcase` through Stages 1–4, author remaining 13 luggage models (core 5 + 8 complementary), verify, inspect, lock, capture posters, and merge to `main` (`b0fbe20` / `fe7f642`).
- [x] Milestone 2: Fan out `airport-people`, `airport-store-retail`, `airport-janitor-ops`, and `airport-gear-handheld` (80 models) across parallel subagents, audit visuals & craft gates, lock, capture posters, and merge to `main` (`8dcab8d`).
- [x] Milestone 3: Implement fine-grained Theme/Collection/Tag taxonomy and Studio discovery UI across all originals, verify visually in headless Chrome, run independent multi-CLI review (`reviews/0_implementation.md`, `reviews/1_implementation.md`), resolve findings (`9d155f5`, `5619d49`), merge with `hotel-lobby` (`1807b2a`), verify full gates, and merge to `main`.

## Outcome

Delivered all three milestones without conflicts alongside concurrent sibling workstreams:
- Conflict-free concurrent pack architecture (`import.meta.glob`, build-generated `agent-schema.json` + `catalog.json`, per-pack sharded lockfiles in `src/models/locks/<pack-id>.lock.json`, `catalog-meta` chunk split) proven across 5 airport packs and seamlessly auto-discovering the sibling `hotel-lobby` pack on merge.
- 94 original airport-themed models (`airport-luggage` 14, `airport-people` 20, `airport-store-retail` 20, `airport-janitor-ops` 20, `airport-gear-handheld` 20) hitting the exact 700 original model cap prior to the sibling `hotel-lobby` merge (718 total originals post-merge), with 16/16 core heroes approved across all 7 views by fresh-session adversarial visual judges.
- Two-level Theme + Sub-collection taxonomy (`src/data/taxonomy.ts`, `src/studio/shelf-taxonomy.ts`) classifying 100% of originals across 11 discovered themes (including `Airport & Travel` 94 across 8 sub-collections and `Hotel & Hospitality` 18 in `Lobby, Entry & Reception`) with `listTaxonomy()`, Studio `THEME FILTER`, contextual sub-collection pills, removable chips, CLI `--collection` / `--list-taxonomy` / `--offset`, and full PolyFork/tag interoperability.
- Independently reviewed across Round 0 (Codex + Claude) and Round 1 (Codex verification) in `reviews/0_implementation.md` and `reviews/1_implementation.md`; all findings `F0`–`F11` fixed with deterministic regression tests (`F12` minor pre-existing PolyFork inline `cat:` noted). Verified with full `npm run verify`, `npm run check:studio:ci`, `npm run check:studio`, and `work-docs.mjs check`.
