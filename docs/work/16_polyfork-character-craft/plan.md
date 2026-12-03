# Author hotel characters from studied PolyFork references

Status: complete
Owner: Codex
Created: 2026-12-03
Updated: 2026-12-03

## Problem and outcome

The hotel's shared hospitality person did not read like a PolyFork character. Base the new original on observed first-party meshes and keep that reference study part of authoring future models.

## Scope

The studio owns the procedural character, its catalog recipe, and the repository’s authoring instructions. The hotel consumes the shared revision in a separate integration.

## Approach

Compare the actual hospitality and traveler GLBs with the old character under matched cameras. Use the recorded proportions, surface treatment and construction to build new original geometry while preserving existing recipes and rig contracts.

## Acceptance criteria

- The reference brief identifies the source assets and observed construction, and the new geometry can be compared in the same views.
- The shared character has a stable catalog identity, works with each role, and preserves existing people and saved recipes.
- Studio tests, typecheck, builds, bundle budgets, rendered inspections and an independent visual review pass.

## Implementation steps

- Study the original meshes and capture neutral front and rear views.
- Implement and version the character, verify the complete studio, then check it in the actual hotel.
- Update the authoring skill and local rule with the latest standing instruction.

## Outcome

The original catalog exposes the twelve wardrobes as one named variation, `hospitality-person@hotel-cast`. Existing edition geometry and recipe locks are preserved. The authoring rules require searching existing originals, PolyFork assets and variations first. A genuine unmet requirement and a study of a comparable publisher mesh precede new geometry.

The final product revision is `b0c29be`. All 14,642 tests, strict analysis, builds, bundle checks, seven-view inspection, complete studio and headless smoke suites passed. The hosted build and deployment succeeded. The catalog has 901 original templates and 908 editions. The local publisher snapshot verified 3,815 records and two full example GLBs.

The [visual review](reviews/0_implementation.md) accepted the porter. The [SDK and animated geometry review](reviews/1_implementation.md) found two gaps, resolved in the [paused wardrobe comparison](reviews/2_implementation.md) and the [animated fabric clearance review](reviews/3_implementation.md). The hotel application assesses direct catalog reuse before opting into this edition for individual roles.
