# Review 0: implementation

## Target

Repository `3d-maker`, Milestone 2 branch `perf/m2-game-batching-spatial` (base `0a66c5c`, final verified commit on branch after review fixes). Scope: `src/models/optimize-game.ts`, `src/models/optimize-materials.ts`, `src/models/optimize-skin.ts`, `src/models/merge-static.ts`, `src/matrix-utils.ts`, `src/capabilities/spatial-derive.ts`, `src/models/capabilities.ts`, `src/sdk.ts`, `src/studio/main.ts`, `src/models/optimize-game.test.ts`, and `public/llms.txt`.

## Reviewers and coverage

- Independent read-only code reviewer (`ebfd7765-ddd1-44d3-8c9a-67e756cf967a`, role `M2 Optimizer Code Reviewer`): adversarial lens across draw-call batching, skeletal accessory skinning, material downgrade and deduplication, node/animation protection, GPU resource disposal, spatial metadata caching, matrix predicates, and SDK/studio integration. Full read access to all Milestone 2 files and repository callers; also completed a focused re-verification pass after all fixes landed.

## Reports

### M2 Optimizer Code Reviewer (initial pass)

Adversarial review of Milestone 2 in `/Users/yanfengliu/worktrees/3d-maker-opt-m2` (`perf/m2-game-batching-spatial`).

#### High

1. **Duplicate `Suit.material` entries double triangles, groups, and draw calls (z-fighting)** — `src/models/optimize-skin.ts:85-98, 180-193`
   - **Root cause:** `optimizeForGame` runs `optimizeMaterials` before `mergeSkinnedAccessories` (`optimize-game.ts:378-386`). Whenever `optimizeMaterials` deduplicates two slots on `suit.material` (e.g. `[matA, matB]` -> `[matA, matA]`), `matOrder = [...suitMats]` retains duplicate references while `indicesByMat` merges all indices under one `Map` key. The emit loop (`180-193`) iterates `matOrder` with duplicates, sizing `flatIndices` to 2x (or Nx) the indices, writing every triangle of `matA` multiple times, adding overlapping geometry groups, and re-adding duplicate material slots.
   - **Fix:** Deduplicate `matOrder` via `const matOrder: T.Material[] = [...new Set(suitMats)];` while keeping `suitMats` indexed by `grp.materialIndex` when reading `suitGeo.groups`.

2. **Wrong skinning space when bones are posed, `bindMatrix !== I`, or `bindMode === DetachedBindMode`** — `src/models/optimize-skin.ts:54-56, 74-75, 144-163`
   - **Root cause:** `rel = invSuit * node.matrixWorld` assumes `suit.bindMatrix` is identity, `bindMode` is `AttachedBindMode`, and every bone is currently in exact bind pose (`bone.matrixWorld * boneInverses[k] === suit.matrixWorld`). While that holds on freshly built unposed procedural characters (even with non-uniform `root.scale`), calling `optimizeForGame` on any posed character or imported GLB with non-identity `bindMatrix` or `DetachedBindMode` double-applies bone poses or puts accessories in the wrong space.
   - **Fix:** Derive the exact bind-space matrix per bone from Three.js's skinning equation (`v_world = M_suit * bindMatrixInverse * M_bone * boneInv * bindMatrix * v_geo`):
     - `AttachedBindMode`: `rel = invBind * boneInv^-1 * bone.matrixWorld^-1 * node.matrixWorld`.
     - `DetachedBindMode`: `rel = invBind * boneInv^-1 * bone.matrixWorld^-1 * bindMatrix * invSuit * node.matrixWorld`.
     Guard against singular matrices before inverting.

3. **Incomplete node protection flattens composite child rigs/detachables, dotted/hierarchical/UUID animation tracks, `collider.node`, and bone-child `s3d_joint`s** — `src/models/optimize-game.ts:35-61`, `src/models/optimize-skin.ts:43-65`
   - **Root cause:**
     - `collectProtectedNames` (`optimize-game.ts:41-44`) only adds `c.id` and `c.slotNode` for top-level `caps.children`. It never recurses into `c.capabilities.riggedParts`, `c.capabilities.detachableParts`, `c.capabilities.colliders[].node`, `c.mount.attachNode`, or nested `c.capabilities.children` (with `c.nodePrefix`), nor does `isProtectedNode` protect `userData.compositeSlot` / `userData.compositeChild`. Running `optimizeForGame` on any composite asset merges child rigged/detachable parts into `Slot_<id>`.
     - Animation track parsing (`optimize-game.ts:46-52`) uses `track.name.indexOf('.')`, which fails on dotted node names (`Wheel.001.quaternion` -> `'Wheel'`) and hierarchical paths (`Armature/DoorPivot.quaternion` -> `'Armature/DoorPivot'`), and `isProtectedNode` (`:60`) never checks `protectedNames.has(node.uuid)` for UUID-targeted tracks (produced by `GLTFLoader` and `export.ts`).
     - `optimize-skin.ts:60-65` omits `node.userData.s3dJoint || node.userData.s3d_joint` (unlike `optimize-game.ts:58`), folding Sand3D bone-child joints into the parent bone on un-annotated GLBs.
   - **Fix:** Reuse `splitTrackTargetAndProperty` (splitting path segments on `[/:]`) and collect both names and UUIDs (checking `node.uuid` in `isProtectedNode`); recursively protect `caps.children` (applying `nodePrefix`, `mount.attachNode`, `colliders[].node`, `compositeSlot`/`compositeChild`); add the `s3dJoint`/`s3d_joint` check to `optimize-skin.ts:visitBoneTree`.

4. **Unconditional `.dispose()` on shared geometries and skipped-node materials can dispose live GPU resources** — `src/models/optimize-game.ts:163-180, 285-286`, `src/models/optimize-skin.ts:176-177, 202`, `src/models/merge-static.ts:430`
   - **Root cause:**
     - `batchRigidFrame` (`optimize-game.ts:286`), `mergeSkinnedAccessories` (`optimize-skin.ts:177, 202`), and `mergeStaticParts` (`merge-static.ts:430`) immediately call `.dispose()` on merged geometries. If any surviving mesh in `root` (e.g., a protected rigged/detachable mesh, `InstancedMesh`, singleton unbatched mesh, or multi-material mesh — common in glTF/GLB where multiple nodes share one primitive `BufferGeometry`) references the same `BufferGeometry`, its GPU buffers are disposed out from under it.
     - `optimizeMaterials` (`optimize-game.ts:164, 180`) skips `studioOverlay` meshes and non-`Mesh` renderables (`Line`, `Points`, `Sprite`) during replacement, then unconditionally disposes everything in `disposed`; any material shared with a skipped node is disposed while still referenced.
   - **Fix:** Accumulate candidate disposed geometries/materials in a `Set`, then after mutations finish, traverse all remaining nodes in `root` (including overlays and non-`Mesh` objects) to collect still-referenced instances and only dispose those not in `stillUsed`.

5. **Hidden unprotected ancestors (`visible === false`) have visible descendants hoisted into visible batched/skinned meshes** — `src/models/optimize-game.ts:349-358`, `src/models/optimize-skin.ts:58-80`
   - **Root cause:** `batchRigidHierarchy`'s `visit` checks `node.visible` only on the leaf mesh (`:350`) and still recurses into children of unprotected `Group`/`Mesh` nodes with `visible === false` while keeping the visible `activeFrame`. Those children get detached from the hidden parent and merged into a visible `Batched_*` mesh. `mergeSkinnedAccessories`'s `visitBoneTree` (`:68, 79`) has the identical issue for invisible intermediate groups/meshes under a bone.
   - **Fix:** In `batchRigidHierarchy`, skip recursing into unprotected `!node.visible` subtrees (or isolate them under their own frame `nextFrame = node` so batched output stays hidden); in `optimize-skin.ts`, treat `!node.visible` as blocked in `visitBoneTree`.

#### Medium

6. **Incomplete PBR/texture checks corrupt physical, textured, and custom-state materials** — `src/models/optimize-game.ts:63-103, 117-148`, `src/models/optimize-skin.ts:71-73`
   - **Root cause:**
     - `materialSignature` (`optimize-game.ts:84`) only hashes `clearcoat`/`clearcoatRoughness` for `MeshPhysicalMaterial`, omitting `transmission`, `thickness`, `ior`, `attenuationColor`, `attenuationDistance`, `sheen*`, `iridescence*`, `anisotropy*`, `dispersion`, and `specular*`. Two textureless physical materials (e.g. transmissive glass vs opaque clearcoated glass with the same color/roughness) collide and merge, silently stripping transmission/sheen/iridescence. Standard render-state flags (`polygonOffset*`, `blending`, `toneMapped`, `wireframe`, `fog`, `envMapIntensity`, `colorWrite`, `dithering`) are also omitted.
     - `materialUsesTextures` (`:63-70`) omits `bumpMap`, `displacementMap`, `lightMap`, `envMap`, `specularIntensityMap`, and `specularColorMap` (causing textured materials to be deduplicated against textureless ones and stripped of UVs in `batchRigidHierarchy:321`).
     - `isUncoatedPhysical` (`:72-80`) omits `ior !== 1.5`, `specularIntensity !== 1`, non-white `specularColor`, and `specular*Map`, and `downgrade` (`:120-142`) drops `bumpMap`/`bumpScale`, `displacementMap*`, `lightMap*`, `envMap*`, `normalScale`/`normalMapType`, `aoMapIntensity`, `polygonOffset*`, `blending`, `toneMapped`, `wireframe`, `fog`, `dithering`, `colorWrite`.
     - `mergeSkinnedAccessories` (`optimize-skin.ts:73`) only checks `!std.map`, so accessories using `normalMap`/`roughnessMap`/`emissiveMap`/`alphaMap` etc. without `map` get folded into UV-less `Suit` and lose their UVs.
   - **Fix:** Expand `materialUsesTextures` (and reuse it in `optimize-skin.ts`), include all physical & render-state properties in `materialSignature` (or skip deduplicating non-default `MeshPhysicalMaterial`s), guard `ior`/`specular*` in `isUncoatedPhysical`, and copy the remaining standard properties on downgrade.

7. **Morph-target meshes, `matrixAutoUpdate === false` parent meshes, and decal-host child ordering** — `src/models/optimize-game.ts:303, 350`, `src/models/optimize-skin.ts:7-15, 67`
   - **Root cause:**
     - Neither `batchRigidHierarchy` nor `mergeSkinnedAccessories` skips meshes with `morphTargetInfluences?.length` or non-empty `geo.morphAttributes`; batching/merging silently destroys morph targets on GLB meshes.
     - `removeMeshPreservingChildren` (`optimize-skin.ts:7-15`) copies `position`/`quaternion`/`scale` onto `holder`, losing the transform if the removed mesh had `matrixAutoUpdate === false` (custom/sheared `matrix`), and drops `mesh.userData`.
     - `batchRigidFrame` removes static meshes from `root` and appends `Batched_*` at the end of `root.children` (`:303`). On any model with `decals` and a rigged/detachable child directly under `root`, `root.children[0]` shifts from the static geometry to that rigged/detachable node, causing `runtime.ts:289` (`rebuildDecalOverlays`) to attach decals onto the moving/hideable part.
   - **Fix:** Skip meshes with morph targets in both passes; in `removeMeshPreservingChildren`, copy `matrix` and `matrixAutoUpdate = false` when `!mesh.matrixAutoUpdate`; consider inserting `batched` at the front of `frame.children` (or hardening `rebuildDecalOverlays` against picking rigged/detachable children).

#### Low / Notes

8. **`spatialCacheKey` (`src/models/capabilities.ts:67-75`) audit:**
   - Verified `deriveSpatialMetadata` (`src/capabilities/spatial-derive.ts`) is invariant to `recipe.scale` and `recipe.proportion` because all four stages compute `invRoot * node.matrixWorld` (or `invNode * child.matrixWorld`), which algebraically cancels `root.scale`, while `capabilities.dimensions` is still recomputed fresh on every call and cache entries are `structuredClone`d on both store and load.
   - Minor edge cases: `paramPart` joins `${k}=${String(v)}` with `&` without escaping delimiters or distinguishing types (e.g. `1` vs `'1'`), and `recipe.variation === ''` hashes differently from `undefined`/`'default'`. Using `JSON.stringify` for sorted param entries and `recipe.variation || DEFAULT_VARIATION_ID` eliminates delimiter/type collisions. Also note exported `attachOriginalCapabilities` caches globally by `recipe` alone, so any test passing a synthetic `root` with a real template ID would collide with/poison the cache.

9. **`isAxisAlignedMatrix` (`src/matrix-utils.ts:4-16`) rank-deficient matrix edge case:**
   - Checking only "at most one non-zero entry per column" returns `true` for singular/collapsed matrices where two columns share the same non-zero row (e.g. `[[1, 1, 0], [0, 0, 0], [0, 0, 1]]`), causing `boundingBox.applyMatrix4(rel)` in `spatial-derive.ts:104, 174` to overestimate the box. Tracking a 3-bit `usedRows` mask makes the predicate exact for all matrices.

10. **Other minor items:**
    - `optimize-game.ts:156`: `deduplicated++` counts per mesh reference rather than per unique deduplicated material; gate with `if (!disposed.has(cur)) deduplicated++;`.
    - `optimize-game.ts:363`: Guard against singular `frame.matrixWorld` (`Math.abs(frame.matrixWorld.determinant()) < 1e-12`) before inverting, and call `root.updateMatrixWorld(true)` at the end of `batchRigidHierarchy` so newly created `Batched_*` and `holder` nodes do not have stale identity `matrixWorld`.
    - `optimize-skin.ts:68`: Folding accessories into `Suit` ignores per-accessory `castShadow`/`receiveShadow` differences (e.g., a non-shadow-casting translucent accessory on a character would inherit `Suit`'s `castShadow = true`).
    - `merge-static.ts:340-438` (`indexed: true`): Winding flip, normal transform, shader evaluation, and `Uint16`/`Uint32` threshold (`vertTotal > 65535`, max Uint16 index `<= 65534`) are sound. Minor edge case: dead/unreferenced vertices in an indexed source geometry are still copied and included in `mergedGeo.computeBoundingBox()`, unlike `indexed: false`.
    - `sdk.ts:95-108` and `studio/main.ts:155-163, 216-232`: Integration looks clean; `Primary paint`, `Trim paint`, and `tintZone` live-edit paths are preserved by `materialSignature`.

### M2 Optimizer Code Reviewer (verification pass)

Verification pass complete on `/Users/yanfengliu/worktrees/3d-maker-opt-m2`.

**Verdict: All High (1–5), Medium (6–7), and Low (8–10) findings are cleanly resolved with no new High or Medium regressions.**

Verified item by item:
- **Duplicate `Suit.material` slots (`optimize-skin.ts:139-142, 236-249`):** `matOrder = [...new Set(suitMats)]` cleanly collapses deduplicated `Suit` material slots while keeping `suitMats` indexed by `grp.materialIndex`, eliminating duplicate triangles/groups.
- **Skinning bind/pose math (`optimize-skin.ts:32-44, 124-129`):** `buildInvSkinMatrix` computes the exact inverse of `suit.matrixWorld * suit.bindMatrixInverse * bone.matrixWorld * boneInv * suit.bindMatrix` (after `root.updateMatrixWorld(true)` refreshes `suit.bindMatrixInverse`), with singular-matrix guards on both `skinMat` and `rel`, handling posed bones, non-identity `bindMatrix`, and both `AttachedBindMode` and `DetachedBindMode`.
- **Node protection (`optimize-game.ts:42-100`, `optimize-skin.ts:71-109`):** Recursive `collectCapabilitiesProtected` protects composite `children`, `nodePrefix`-scoped `riggedParts`/`detachableParts`/`colliders[].node`, and `mount.attachNode`; `collectProtectedIds` uses `splitTrackTargetAndProperty` + `[/:]` segment splitting + UUID matching; `isProtectedNode` and `visitBoneTree` both guard `compositeSlot`, `compositeChild`, `s3dJoint`/`s3d_joint`, and UUIDs.
- **Reference-safe disposal (`optimize-materials.ts:79-108`, `optimize-game.ts:312`, `optimize-skin.ts:263`, `merge-static.ts:432, 473`):** `disposeUnusedGeometries` and `disposeUnusedMaterials` traverse the entire post-mutation `root` (including overlays and non-`Mesh` renderables) before disposing candidates.
- **Hidden subtrees & morph targets (`optimize-game.ts:276-295`, `optimize-skin.ts:58, 101, 116-118`):** Unprotected `!node.visible` subtrees are never hoisted into visible frames/skins; protected hidden subtrees stay scoped to their own hidden frame; morph-target meshes are skipped in both passes; `removeMeshPreservingChildren` (`optimize-skin.ts:5-25`) preserves `userData` and `matrixAutoUpdate === false` matrices; `Batched_*` meshes are inserted at the front of `frame.children` (`optimize-game.ts:232-238`); `root.updateMatrixWorld(true)` refreshes newly created nodes.
- **Material fidelity (`optimize-materials.ts:4-77, 111-209`):** Full texture-map detection (reused in `optimize-skin.ts:125`), full `ior`/`specular*` checks in `isUncoatedPhysical`, full physical + render-state fields in `materialSignature`, full standard-property copy on downgrade, and unique `deduplicated` counting via `uniqueDeduped`.
- **Matrix / cache / line-limit checks:** `isAxisAlignedMatrix` (`src/matrix-utils.ts:8-28`) correctly rejects rank-deficient same-row column collisions via `usedRows`; `spatialCacheKey` (`src/models/capabilities.ts:67-72`) uses `JSON.stringify` on sorted param entries and `recipe.variation || DEFAULT_VARIATION_ID`; all modified/added files remain under the 500-line limit; regression tests in `src/models/optimize-game.test.ts` cover every High/Medium defect class.

One tiny optional nit (no fix required): in `optimize-game.ts:55`, if a composite child mounts via `mount.attachNode` onto a *static* (non-rigged) node inside a prefixed sibling child (`mount.parent`), `addScopedName(out, prefix, child.mount.attachNode)` uses the parent composite's `prefix` rather than the sibling host's `nodePrefix` (in practice `removeMeshPreservingChildren` still preserves the `holder` transform and name for the attached `compositeSlot`, so geometry/transforms remain intact).

## Findings and disposition

| ID | Finding | Disposition and reason | Repair or follow-up |
|---|---|---|---|
| F0 | High #1: Duplicate `Suit.material` entries after material deduplication double triangles/groups in `optimize-skin.ts` | Accepted — genuine bug causing overlapping z-fighting triangles and duplicate material slots | Fixed via `const matOrder = [...new Set(suitMats)]` in `src/models/optimize-skin.ts` + regression test in `src/models/optimize-game.test.ts`; verified by reviewer |
| F1 | High #2: Wrong skinning transform when bones are posed, `bindMatrix !== I`, or `DetachedBindMode` | Accepted — general `optimizeForGame()` callers on posed/GLB rigs would double-transform or misplace accessories | Fixed via unified `buildInvSkinMatrix` (`suit.matrixWorld * suit.bindMatrixInverse * bone.matrixWorld * boneInv * suit.bindMatrix`)^-1 with singular guard in `src/models/optimize-skin.ts` + regression test for both bind modes; verified by reviewer |
| F2 | High #3: Incomplete protection for composite children, dotted/hierarchical/UUID tracks, `collider.node`, and bone-child `s3d_joint` | Accepted — running `optimizeForGame()` on composite assets or GLBs with UUID/dotted tracks could flatten moving nodes | Fixed via recursive `collectCapabilitiesProtected`, `splitTrackTargetAndProperty` + `[/:]` segment split + UUID matching in `src/models/optimize-game.ts`, and `s3dJoint`/`s3d_joint` + UUID guards in `src/models/optimize-skin.ts` + regression test; verified by reviewer |
| F3 | High #4: Unconditional `.dispose()` on shared geometries and skipped-node materials | Accepted — GLBs or overlays sharing a geometry/material with a merged mesh would lose live GPU buffers | Fixed via `disposeUnusedGeometries` and `disposeUnusedMaterials` in `src/models/optimize-materials.ts`, wired across `optimize-game.ts`, `optimize-skin.ts`, and `merge-static.ts` + spy regression test; verified by reviewer |
| F4 | High #5: Hidden unprotected ancestors (`visible === false`) hoist visible children into visible batches/skin | Accepted — hidden subtrees must stay hidden after optimization | Fixed in `batchRigidHierarchy` (`optimize-game.ts`) and `visitBoneTree` (`optimize-skin.ts`) + regression test; verified by reviewer |
| F5 | Medium #6: Incomplete texture/physical/render-state checks during downgrade, deduplication, and accessory skinning | Accepted — distinct physical materials (e.g. transmission vs clearcoat) or bump/env/specular maps could be corrupted | Fixed in extracted `src/models/optimize-materials.ts` and shared into `optimize-skin.ts` + regression test; verified by reviewer |
| F6 | Medium #7: Morph-target meshes, `matrixAutoUpdate === false` holders, and decal-host child ordering | Accepted — GLB morph targets could be dropped and `root.children[0]` could shift to a moving part | Fixed morph-target skips, `matrixAutoUpdate` + `userData` preservation in `removeMeshPreservingChildren`, and inserting `Batched_*` at front of `frame.children` + regression test; verified by reviewer |
| F7 | Low #8: `spatialCacheKey` param delimiter/type serialization and empty-string variation normalization | Accepted — clean hardening with zero overhead | Fixed using `JSON.stringify` on sorted param entries and `recipe.variation || DEFAULT_VARIATION_ID` in `src/models/capabilities.ts`; verified by reviewer |
| F8 | Low #9: `isAxisAlignedMatrix` rank-deficient matrix edge case | Accepted — collapsed matrices with two columns on the same row could overestimate AABBs | Fixed with 3-bit `usedRows` mask in `src/matrix-utils.ts` + regression test; verified by reviewer |
| F9 | Low #10: Unique deduplication counter, singular `frame.matrixWorld` guard, post-batch `updateMatrixWorld(true)`, and shadow-flag parity on skinned accessories | Accepted — clean edge-case hardening | Fixed in `optimize-materials.ts`, `optimize-game.ts`, and `optimize-skin.ts`; verified by reviewer |

## Verification

- `npx vitest run src/models/optimize-game.test.ts` (8/8 tests, including all 606 catalog templates average `<= 12` draw calls and every F0–F6/F8 regression) passed.
- Full `npm run verify` (all 50 Vitest suites / 9,896 tests, strict TypeScript, ESLint 0 warnings, production + SDK builds, and `check:bundle`), `npm run check:studio:ci`, and full `npm run check:studio` passed.
- Visual full-resolution inspection of `output/studio/desktop.png`, `dwarven-vault-door-orbited-open.png`, `field-rover-traverse.png`, and `swimming-framed.png` confirmed clean batched rendering, shadows, and animations.

## Round outcome

Closed cleanly: all 10 findings (5 High, 2 Medium, 3 Low) fixed, covered by deterministic regression tests, and confirmed resolved on re-verification by the independent reviewer. No material findings remain for Milestone 2.
