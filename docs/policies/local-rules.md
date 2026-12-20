# Form Foundry local rules

Repository-specific rules that complement the fleet constitution in `AGENTS.md`.

## Model versions and replacements

Give new models, variations, and dataset releases their own version or ID. Keep alternatives that serve different purposes, including seasons, attachments, silhouettes, and performance tiers.

- An older version may be removed when a newer version is strictly better for every supported use, with at least one demonstrated improvement and no regression or side effect. Compare appearance, animation, rig and attachment contracts, saved scenes and links, collision geometry, size, and rendering cost; keep both when a tradeoff or unverified use remains.
- Record retirements in `src/data/model-replacements.json` (`template@variation` under `variations`; `asset/version` under `siteAssets`) with `successor`, `improvement`, and a repository-relative `evidence` file. Remove the old implementation or binary while keeping its historical fingerprint and ensuring saved recipes, studio links, and pinned digests resolve cleanly.
- Lock new procedural variations with `npm run variations:lock`, keeping locked hashes and release pins intact. For an in-place defect repair, run `npm run variations:lock -- --repair <template@variation> --reason "<explanation>"` so the hash transition stays recorded.

## Authoring judgment and six-angle visual inspection

Search originals, PolyFork assets, and existing variations first; reuse a fitting asset and author new geometry only for a concrete unmet visual, spatial, or behavioral requirement. Before authoring, inspect the closest actual PolyFork GLB from multiple angles (or nearest comparable construction) and record guiding observations in an ignored brief under `output/briefs/<slug>/`.

- Choose the right lane: Three.js TypeScript for skinned humanoids, runtime-parametric templates (`Recipe.params`), and live overlays; offline Sand3D Python to GLB with `s3d.facets(8..12)` (never CAD `auto`) and `colors="vertex"` for CAD mechanisms or organic foliage.
- Structure builders Plan -> Details -> Parts (top-level table of contents first, pass key dimensions down, ~15 literals per part) and anchor mounts/joints via `bboxFrame`, `placeOnFrame`, and `createHingeOnFrame` so pivots and trim never drift across parameter extremes.
- Close every shell (`FrontSide`), inset recessed panels >= 0.01 m to avoid coplanar faces, use single extruded chevrons for gable bargeboards, and seat tilted props on solid wedge cleats.
- Compress static sub-meshes with `mergeStaticParts()` (preserving `userData.tintZone` for live primary/accent colors) and give `quality: 'hd'` genuine silhouette craft (>= 2x standard triangles without exceeding ~12k).
- Compose multi-piece assemblies via `composeAsset()` instead of flattening meshes, declare `mount.coupling` (`weld`, `surface`, or `joint`), and pass `validateComposite()`.
- Never weaken or bypass `src/models/craft-invariants.test.ts`; only genuinely levitating fantasy elements belong in `INTENTIONAL_FLOATING_KEYS` with a documented comment.
- After `npm run build`, run `npm run inspect:model -- <template-id>` (with `--variation <id>` or `--glb <path>` as needed) and inspect all seven full-resolution PNGs directly; follow [model craft guidelines](../design/model-craft.md).
- Never trust only your own eyes right after authoring: run an isolated read-only visual judge on the brief, reference render, `metrics.json`, and all seven PNGs until approved.
