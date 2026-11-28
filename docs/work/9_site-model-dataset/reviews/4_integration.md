# SFO staircase and distant traveller integration

## Target

Form Foundry commit `98d6ef558986d420e73d7dc5ff71e3218049c2f1`, compared with `408de234df15ace4d6033657e89ace019f91ded4`. Scope included both v1 GLBs, the site catalog's three immutable releases, source provenance, the exporter and the regression tests.

## Reviewers and coverage

The independent airport rendering reviewer inspected the committed exports and independently computed the character’s deformed positions from the glTF accessor bytes. Automatic approval review rejected the external Claude and Codex CLI review because the repository diff could be transferred to those services. The integration owner used the local reviewer’s report for acceptance.

## Reports

### Independent airport rendering reviewer

Reviewed exact 98d6ef5 vs 408de23. No functional findings: unchanged roof metadata; both GLBs match catalog byte length, digest, dimensions and source geometry; all five referenced source blob IDs match. Independently applying the raw glTF TRS/skin accessors gave max 0.0774 mm source error across 2,968 vertices for all 13 samples and initial idle. Six focused tests passed, including stair geometry. git diff --check flags an extra blank line at EOF in both scripts and src/data/sfo-site-glbs.test.ts, a hygiene issue only.

## Findings and disposition

F5. Removed the extra blank line at the end of both export scripts and the new GLB regression test. The complete diff from the reviewed base now passes `git diff --check`.

## Verification

The exporter compared the imported staircase with the airport mesh and checked each retained character vertex in every pose. Rays passed through all forty closed tread sections, both landings and all eighteen handrail contacts. The independent reviewer measured the largest skin-position error at 0.0774 mm. The studio imported both GLBs at their recorded dimensions and rendered each from seven views. The CI browser smoke and full local browser gates passed.

## Round outcome

Both immutable releases passed functional review. The hygiene correction leaves both binary digests unchanged.
