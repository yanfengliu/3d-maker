# Form Foundry local rules

Repository-specific rules that complement the fleet constitution in `AGENTS.md`.

## Model versions and replacements

Give new models, variations and dataset releases their own version or ID. Keep alternatives that serve different purposes, including seasons, attachments, silhouettes and performance tiers.

- An older version may be removed when a newer version is strictly better for every supported use, with at least one demonstrated improvement and no regression or side effect. Compare the versions where they are used. Check applicable appearance, animation, rig and attachment contracts, saved scenes and links, collision geometry, size and rendering cost. Keep both when a tradeoff or unverified use remains.
- Record a retirement in `src/data/model-replacements.json`. Under `variations`, use the original `template@variation` as the key. Under `siteAssets`, use `asset/version`. Each record names its `successor`, the demonstrated `improvement`, and the repository-relative `evidence` file containing the comparison and compatibility checks. Remove the old implementation or binary while retaining its historical fingerprint. Saved recipes and studio links resolve retired procedural IDs to their live successors. For a published GLB, verify existing consumers, file URLs and any pinned digests remain compatible or have been migrated before removing the old release.
- Lock new procedural variations with `npm run variations:lock`. The verification gate compares live assets and retired fingerprints to the base and per-pack locks and reachable Git history. Keep locked hashes and release metadata pins intact. For an in-place defect repair, use `npm run variations:lock -- --repair <template@variation> --reason "<bug fix explanation>"` so the exact hash transition and reason remain recorded.

## Deterministic craft checks and six-angle visual inspection

Search original models, PolyFork assets and existing variations first. Reuse a fitting asset. A new model or variation needs a specific unmet visual, spatial or behavioral requirement. Before creating it, study the closest actual PolyFork model. Use the [authoring skill](../../.agents/skills/author-3d-model/SKILL.md) to inspect its rendered shape and GLB construction, and record which observations guide the original. When there is no exact counterpart, study the nearest comparable subject or construction.

Every procedural model and variation is checked first by enforceable deterministic tests (`src/models/craft-invariants.test.ts`, run inside `npm run verify`) and then visually inspected across all six cardinal directions (`Front`, `Back`, `Left`, `Right`, `Top`, `Bottom`) plus the `3/4` view before locking variations or shipping.

- **Never weaken or bypass `src/models/craft-invariants.test.ts`.** It enforces zero unintended floating components, zero exposed coplanar Z-fighting pairs across all models, watertight 6-direction coverage and zero `DoubleSide` meshes, grounding bounds (`-0.025 <= minY <= 0.08`), detachable-part structural integrity, and PBR material hygiene. Only genuinely levitating fantasy elements may be added to `INTENTIONAL_FLOATING_KEYS` with a documented comment.
- **Run `npm run inspect:model -- <template-id>`** (adding `--variation <id>` for non-default variations, or `--glb <path>` when studying imported/PolyFork reference GLBs) after `npm run build`. Raw PNG captures and `metrics.json` stay under ignored `output/inspect/`.
- **Inspect all six full-resolution PNGs directly** for silhouette, proportions, tonal harmony, clearance aesthetics, and 360-degree craft that automated geometry invariants cannot measure. See [model craft guidelines](../design/model-craft.md).
