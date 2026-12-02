# Correct original model tags

Status: complete
Owner: Codex
Created: 2026-12-01
Updated: 2026-12-01

## Problem and outcome

The character category applied the person tag to robots. Mixed packs and ambiguous words also assigned roles, materials, object types and settings to unrelated models. The audit checked every original and changed 672 of the 900 tag lists.

## Scope

The audit covered authored original models, built-in browse categories, tag generation, and searches in the studio, SDK and published catalog.

## Approach

Identity tags describe the modeled subject. Human and robot aliases resolve to those exact identities. Humanoid describes body form. Mixed collections carry per-item roles, genres and settings. More specific object and material terms contribute broader facets while retaining their own exact search results.

## Acceptance criteria

- The published catalog and SDK agree on all 900 entries, including 91 humans, seven robots and 94 humanoids.
- All model IDs, order, codes, names, descriptions, recipes and variations match the pre-audit catalog.
- Production and studio gates pass, including real search controls for human and robot characters.

## Implementation steps

- Checked character and creature identity, mixed legacy packs, and airport, garden and hotel metadata against authored subjects. Inspected the 99 originals returned by the union of the robot and humanoid filters in their model previews.
- Reviewed valid facets lost when retiring ID-derived tags and added them to the relevant entries. Checked exact queries, aliases, exclusions, material subtypes and ambiguous words.
- Verified the courtesy cart as a vehicle and the wooden duck decoy as a prop. Preserved the existing animal browse grouping for the Clockwork Crab and stone golem while correcting their subject tags.

## Outcome

On `997f992`, the original catalog, the built catalog JSON and the SDK matched entry for entry. The 82 test files ran 14,573 tests, strict TypeScript and ESLint passed, all production bundles built, and startup measured 314.5 KiB gzip against a 315 KiB limit. The full headless Chrome studio gate passed. The [implementation review](reviews/0_implementation.md) and [repair review](reviews/1_implementation.md) record the findings and their verification.
