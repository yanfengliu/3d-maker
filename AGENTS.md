# AGENTS.md — Form Foundry

## What this is

A desktop-browser three.js object and character studio with an editable procedural starter collection, a browser-local inventory, and PolyFork GLB imports. See [local rules](docs/policies/local-rules.md) for model replacement and authoring rules.

<!-- FLEET-CANON:BEGIN sha=bbfd89b7be50 generated from ../fleet/FLEET.md by `npm run sync-canon` — do not edit inside this block; this repo's own rules go in docs/policies/local-rules.md -->
## Fleet constitution

Shared rules for `github/` repos (`../fleet/FLEET.md`); repo rules live in `docs/policies/local-rules.md` and cannot weaken these limits. [R13]

- Work directly on `main` in the primary checkout (no side branches or linked worktrees); check status before editing, commit only your paths, and never revert or overwrite others' work. [R7]
- Commit and push directly to `main` in small coherent units; ask before force-pushing, rewriting history, deploying/publishing, major architecture/dependency/format/security changes, external actions, or editing fleet/local rules (propose in `../fleet/canon-candidates.md`). [R8, R14]
- Pass fast checks on intermediate commits and full gates before pushing; inspect outgoing commits first and follow CI to completion. [R14, R15]
- Batch independent reads. Script mechanical work or use lower effort. Back off after empty polls. Trim stale context at milestones, keeping evidence. [R5, R6]
- For substantial or high-risk changes, use independent review when available. Review the exact revision against the task's criteria; `../fleet/docs/skills/multi-cli-review.md` provides the review mechanics. [R10]
- Desktop-only unless specified; verify visual work headlessly at full resolution; stop after 5 failed attempts at one root cause. [R11, R16]
- Encode invariants and owner defects as tests/lints (record owner defects in `docs/learning/defect-register.md`); keep raw output ignored, no binaries >512 KiB or files >1 MiB, no `docs/devlog/`; keep multi-session plans/reviews in `docs/work/`. [R9, R17, R23, R24]
- Node 24 baseline; plain words, one line per paragraph. Reviewers never hardcode CLI versions or model IDs; use the latest flagship model at highest thinking effort with fallback per `../fleet/docs/skills/multi-cli-review.md`. [R25, R28, R29]
<!-- FLEET-CANON:END -->

## Gates

- `npm run verify` runs Vitest (including `src/models/craft-invariants.test.ts` and version/replacement guards), strict TypeScript, ESLint (`--max-warnings 0`), and production app/SDK builds on Node 24.
- `npm run check:studio` drives Chrome through the built studio and round-trips saved/exported assets; `npm run check:studio:ci` runs the fast headless CI smoke subset.
- `npm run inspect:model -- <id>` renders full-resolution 6-angle plus `3/4` views and geometry metrics into ignored `output/inspect/`.
- After dependency changes, `npm audit --audit-level=high` and `npm audit --omit=dev --audit-level=high` must report zero vulnerabilities.

## Invariants and conventions

- Keep original models procedural (`three.js` Group with stable animation targets at standard and HD). Follow [model craft guidelines](docs/design/model-craft.md) and [local rules](docs/policies/local-rules.md).
- Honor the screenshot query contract (`?asset=<id>&shot=1&view=...&grid=0&noui=1`) and set `window.__shotReady` after five rendered frames.
- Keep the local PolyFork dataset outside Git and the public build (`src/dataset-policy.test.ts`); see [dataset guide](docs/dataset.md).
- Use two-space indentation.
