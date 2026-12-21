# AGENTS.md — Form Foundry

## What this is

A desktop-browser three.js object and character studio with an editable procedural starter collection, a browser-local inventory, and PolyFork GLB imports. See [local rules](docs/policies/local-rules.md) for model replacement and authoring rules.

<!-- FLEET-CANON:BEGIN sha=9aa6cadc4547 From ../fleet/FLEET.md. Do not edit. Local rules in docs/policies/local-rules.md -->
## Fleet constitution

Read `../fleet/docs/work-rules.md` first. Local rules may only tighten these. [R13]

- Main agent owns delivery. Use subagents for independent work to save main-thread tokens or improve speed or quality. Summarize results. Keep small or tightly coupled tasks local. [R2, R3]
- `main` in primary checkout only. No side branches or linked worktrees. Check status first. Commit only your paths. Never revert or overwrite others' work. [R7]
- Ask before force-pushing, history rewrites, deploying/publishing, major product/architecture/dependency changes, persistent format or security changes and external actions. Edit rules, skills, runbooks or memory only on request. [R8]
- Fast checks and small commits at each working step and stop. Pass full gates and inspect outgoing commits before pushing to `main`. Follow code CI. Docs alone need content and docs gates. [R14, R15]
- Batch reads. Script routine work. Back off empty polls. Serialize shared writes and heavy gates. Fix contention. Trim stale context at milestones. [R5, R6, R22]
- For substantial or high-risk changes, use independent review when available. Review the exact revision against the task's criteria; `../fleet/docs/skills/multi-cli-review.md` provides the review mechanics. [R10]
- Desktop by default. Verify headlessly at full resolution via real controls, fixed and random views. Rethink after 2 failures per cause, stop at 5. [R11, R16]
- Test invariants and owner defects. Log defects in `docs/learning/defect-register.md`. Gitignore raw output. No binaries >512 KiB, files >1 MiB or `docs/devlog/`. Plans/reviews in `docs/work/`. [R9, R17, R23, R24]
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
