# Correct original model tags

Status: active
Owner: Codex
Created: 2026-12-01
Updated: 2026-12-01

## Problem and outcome

The original catalog assigns personhood by browse category and unrelated attributes by pack, word or synonym. Tag filters should identify assets with the requested attributes.

## Scope

Audit the 900 originals, their published tags and the studio and SDK search paths. The PolyFork snapshot is a separate upstream dataset.

## Approach

Check subjects against authored model descriptions and builders. Keep shared pack attributes only where they apply throughout. Use explicit classifications for identities and ambiguous groups, and distinguish equivalent search terms from narrower material or object types.

## Acceptance criteria

- Human, robot and humanoid searches agree with authored subjects across the original catalog.
- Regression checks cover mixed packs, ambiguous words and shared search behavior. Production and studio gates pass.

## Implementation steps

- Audit character and creature identity, legacy mixed packs, and the airport, garden and hotel metadata independently.
- Correct tag derivation and integrate catalog-wide checks. Compare the published data with source and exercise the studio filters.

## Outcome

In progress.
