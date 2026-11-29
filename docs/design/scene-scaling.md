# Scalable Three.js Scene Rendering: Multi-LOD, `BatchedMesh`, Spatial SSE Culling, and HLOD

Form Foundry ships a zero-dependency Three.js scene-scaling runtime in `dist/sdk/scene.js` (also re-exported from `dist/studio-sdk.js`, while `dist/sdk/core.js` stays dedicated to core asset creation/control without scene-scaling weight) that works equally with Form Foundry procedural recipes, exported GLBs, and arbitrary Three.js game scenes (such as large airports, cities, or interior campuses).

## Architecture

1. **Deterministic QEM Simplification (`simplifyGeometry`)**: Garland-Heckbert quadric error metric edge collapse with spatial welding, area-weighted plane quadrics, open-boundary plane locks, vertex-color seam preservation, link-condition non-manifold guards, normal-flip rejection, and conservative geometric surface error measurement (`errorMeters`). Always emits compact indexed `BufferGeometry`.
2. **Semantic + Generic Multi-LOD Generation (`buildAssetLod` / `createAssetLod` / `buildAssetLodBundle`)**:
   - For Form Foundry recipes: `LOD0` uses `quality: 'hd', detail: true` + `optimizeForGame()`; `LOD1` uses semantic `quality: 'standard', detail: false` (dropping procedural secondary parts first, then applying QEM if still above budget); `LOD2` bakes a single flat-shaded vertex-colored matte proxy; and `shadowProxy` builds a coarse shadow-casting geometry.
   - For arbitrary Three.js `Object3D`s or GLBs: builds unified bucketed `LOD0` / `LOD1` / `LOD2` tiers + `shadowProxy` directly via QEM.
   - Writes versioned `extras.formFoundry.lods` metadata (`AssetLodTierSpec[]`) and preserves it through GLB export (`exportGLB({ includeLods: true })`) and re-import.
3. **Nanite-Inspired Screen-Space Error (`sse.ts`)**: Replaces brittle meter cutoffs with projected screen diameter and projected geometric error in pixels (`computeProjectionScale`, `computeProjectedPixels`, `computeProjectedErrorPx`, `selectLodLevel`, `shouldCastShadow`), with symmetric hysteresis deadbands and sub-pixel small-feature culling.
4. **Unified Multi-LOD `BatchedMesh` Packing (`SceneBatchManager`)**: Packs arbitrary distinct assets and all of their LOD tiers into shared vertex-colored `THREE.BatchedMesh` buckets (opaque, lazy emissive, lazy transparent, plus an optional coarse shadow-proxy bucket) with automatic buffer growth, O(1) per-instance `setGeometryIdAt` LOD swapping, per-instance tinting, and front-to-back opaque Early-Z sorting.
5. **Spatial Tile Culling & Semantic Zones (`SpatialHashGrid`)**: 2D XZ spatial hash grid with tight per-cell 3D AABBs for fast frustum tile culling, radius queries, and O(1) semantic zone occlusion toggles (`setZoneVisible('terminal-interior', false)`).
6. **Hierarchical LOD (`buildHlodCluster`) & Unified Controller (`SceneLodController`)**: Merges distant static clusters into a single simplified proxy mesh, collapses member objects in O(1) when projected cluster error fits within budget, performs O(visible) per-frame state diffing, gates shadow casters by projected pixel size, and exposes `shouldUpdateDynamic(handle, frameIndex)` to throttle distant animated entities.

## Quick Game Integration (`dist/sdk/scene.js`)

```js
import * as THREE from 'three';
import {
  SceneBatchManager,
  SceneLodController,
  buildAssetLodBundle,
  buildHlodCluster,
} from './sdk/scene.js';

const batch = new SceneBatchManager({ useShadowProxy: true });
const lod = new SceneLodController({ batchManager: batch, cellSize: 64 });
scene.add(batch.group, lod.hlodGroup);

const bundle = buildAssetLodBundle(myBuildingGroup);
batch.registerAsset('hangar', bundle);
bundle.dispose();

const handle = lod.addBatchedInstance('hangar', matrix, { zone: 'airside' });

// Inside requestAnimationFrame:
const stats = lod.update(camera, renderer.domElement.clientHeight);
```

## Runtime Notes and Contracts

- **Mirrored placements**: `THREE.BatchedMesh` selects front-face winding once per bucket and does not support negative-determinant per-instance matrices; `SceneBatchManager` throws a `RangeError` if given a mirrored matrix. Bake mirrored variants before registration (or let `buildHlodCluster` bake mirrored member matrices, which automatically reverses winding).
- **Shadows**: Per-instance shadow gating (`castShadow`, `shadowMinPx`) and low-poly shadow proxies require `useShadowProxy: true` with `PCFShadowMap` / `PCFSoftShadowMap` (under `VSMShadowMap`, Three.js also submits `receiveShadow` buckets to the shadow pass). With `useShadowProxy: false`, the opaque bucket casts shadows as a whole for all visible opaque instances. Main-camera frustum culling hides off-screen instances; keep `castShadow` beacons or tall sun-facing landmarks in separate always-active casters if their shadows must extend far onto the screen from behind the camera.
- **GLB `lods` manifest**: `exportGLB({ includeLods: true })` computes fresh `extras.formFoundry.lods` tiers from the exported mesh geometry (omitting `node` when only LOD0 geometry is serialized in the GLB). Re-exporting a scaled/edited asset without `includeLods` drops stale cached `lods` specs if the bounding radius drifted by more than 2%.
