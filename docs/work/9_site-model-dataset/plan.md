# Versioned site models and instanced GLB import

Status: complete
Owner: Codex integration owner
Created: 2026-11-28
Updated: 2026-11-28

## Problem and outcome

The SFO simulation needs a reusable International Terminal roof. A catalog search found generic bays and facade modules and no matching headhouse. Register the roof at its physical scale with provenance so another project can reuse it.

## Scope

Register an original roof GLB exported from the airport scene in a first-party catalog. Correct imported model framing and inspection for instanced architecture.

## Approach

The catalog records each immutable version’s path, digest, dimensions, source and credit. The airport exporter checks geometry and every steel placement against the imported GLB. Measure the transformed vertices of each instance for the studio camera and geometry audit.

## Acceptance criteria

- [x] Version 1 has a verified SHA-256 and can be loaded as GLB 2.0.
- [x] The airport exporter preserves six meshes and all 604 steel placements on reimport.
- [x] The studio displays the asset at the recorded size and all seven inspection views frame the building.
- [x] The full studio verification and browser checks pass.

## Implementation steps

- [x] Search the existing datasets, model the missing landmark from public architectural references and export the exact scene geometry.
- [x] Record the version, dimensions, credits, catalog discovery and binary integrity check.
- [x] Verify instanced imports through real studio controls and record independent review.

## Outcome

The registered v1 is 273,100 bytes and contains 21,470 triangles. Its six meshes include 604 steel member placements. Seven full-resolution studio views passed silhouette and framing checks. The asset round-tripped at 262.1302 × 22.1800 × 65.3167 m and seated at the support surface in an SDK composition. All 9,884 tests, strict TypeScript, ESLint, both production builds, the bundle check, the CI browser smoke test and the full studio browser check passed. The [last review](reviews/3_implementation.md) confirmed the SDK and legacy import repairs. The local dataset is usable independently of a public Pages release.

## SFO arrivals additions

The catalog gains two versioned exports from the airport scene. Check every retained character vertex against the reduced pose atlas and each staircase tread and landing against its authored elevation. Inspect both exports through the studio importer and retain the source blobs, credits and release digests in the catalog.

Both v1 GLBs passed source correspondence and seven-view studio import. The T1 export contains 1,182 triangles. The Family Traveller export contains 299 triangles and 23 animated joints. The [integration review](reviews/4_integration.md) independently measured all thirteen character samples and confirmed all five source fingerprints. All 9,903 unit tests, strict TypeScript, zero-warning ESLint, app and SDK builds, bundle checks, and both studio browser gates passed.

## Distant Family Traveller surface repair

Register a second release of the existing SFO Family Traveller derivative. Retain its source palette, original joint rig, metre scale and native idle, walking and seated animations. Check that each posed body section has closed, consistently wound surfaces, rebuild the GLB from geometry and bind data retained in this repository, and inspect the imported model from the six cardinal directions and a perspective view.

The released GLB contains one 338-triangle skin with 242 vertices and 23 joints. It reproduced byte-for-byte from the retained inputs, and all 13 native pose samples matched the airport source. Each triangle belongs to a single moving section, and every physical edge has two oppositely wound faces. The studio imported the GLB at 0.7762 × 1.7022 × 0.8099 metres and framed it from seven directions at 1280 × 960 without clipping. The original V1 GLB and metadata keep their recorded digests.

The [integration review](reviews/5_integration.md) verified historical release compatibility and SFO capability checks against a registered successor. All 10,099 tests, strict TypeScript, zero-warning ESLint, the production application and SDK builds, bundle checks and both Chrome studio gates passed.
