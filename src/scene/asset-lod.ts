import * as T from 'three';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import type { AssetLodTierSpec } from '../capabilities/lod-schema';
import { bakeObjectToUnifiedGeometry, measureObjectGeometryStats } from './geometry-normalize';
import { isBatchedMeshNode, isInstancedMeshNode } from './geometry-stats';
import { simplifyGeometry } from './simplify';
import { distanceForProjectedError } from './sse';
import { estimateSymmetricSurfaceError } from './surface-error';

export interface LodRecipeSource {
  recipe: Record<string, unknown>;
  buildRecipe: (recipe: Record<string, unknown>) => T.Group;
}

export interface AssetLodOptions {
  /** Target triangle ratio for LOD1 relative to LOD0. Default `0.35`. */
  lod1Ratio?: number;
  /** Maximum acceptable triangle ratio for semantic standard LOD1 before running QEM simplification. Default `0.50`. */
  lod1MaxRatio?: number;
  /** Target triangle ratio for LOD2 relative to LOD0. Default `0.14`. */
  lod2Ratio?: number;
  /** Minimum triangle floor per simplified mesh so coarse silhouettes stay intact. Default `12`. */
  minTriangles?: number;
  /** Build an ultra-coarse indexed shadow proxy geometry from LOD2. Default `true`. */
  includeShadowProxy?: boolean;
  /** Maximum triangles for the optional shadow proxy geometry. Default `160`. */
  shadowMaxTriangles?: number;
  /** Optional optimizer hook (for example `optimizeForGame`) invoked on LOD0 and procedural LOD1. */
  optimizeObject?: (group: T.Group) => void;
  /** Stamp `extras.formFoundry.lods` onto LOD0 and `THREE.LOD` root when a Form Foundry manifest exists. Default `true`. */
  writeManifest?: boolean;
}

export interface ThreeLodOptions {
  /** Reference vertical viewport height in pixels used to derive default distance thresholds. Default `1080`. */
  viewportHeightPx?: number;
  /** Reference perspective vertical FOV in degrees used to derive default distance thresholds. Default `45`. */
  fovDeg?: number;
  /** Maximum acceptable screen-space geometric error in pixels. Default `1.5`. */
  maxErrorPx?: number;
}

export interface AssetLodTier {
  level: number;
  label: string;
  object: T.Group;
  spec: AssetLodTierSpec;
}

export interface AssetLodBundle {
  tiers: AssetLodTier[];
  specs: AssetLodTierSpec[];
  boundingBox: T.Box3;
  boundingSphere: T.Sphere;
  shadowProxy: T.BufferGeometry | null;
  /** Wrap all generated tiers into a ready-to-add `THREE.LOD` with SSE-derived switching distances. */
  toThreeLod: (options?: ThreeLodOptions) => T.LOD;
  /** Dispose all geometries, materials, and instanced buffers owned by the bundle tiers and shadow proxy. */
  dispose: () => void;
}

function isRecipeSource(value: T.Object3D | LodRecipeSource): value is LodRecipeSource {
  return !(value instanceof T.Object3D);
}

function findManifestHost(root: T.Object3D): { host: T.Object3D; manifest: Record<string, unknown> } | null {
  let cur: T.Object3D = root;
  for (;;) {
    const raw: unknown = cur.userData.formFoundry;
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      return { host: cur, manifest: raw as Record<string, unknown> };
    }
    const only: T.Object3D | undefined = cur.children.length === 1 ? cur.children[0] : undefined;
    if (!only || only.userData.compositeSlot) break;
    cur = only;
  }
  return null;
}

/** Deep-clone an arbitrary Three.js Object3D with isolated geometries, materials, skeletons, and clips so disposing never mutates caller resources. */
function deepCloneOwned(source: T.Object3D): T.Group {
  const cloned = cloneSkeleton(source);
  const geoMap = new Map<T.BufferGeometry, T.BufferGeometry>();
  const matMap = new Map<T.Material, T.Material>();

  cloned.traverse(node => {
    if (node instanceof T.Mesh) {
      const rawGeo = node.geometry as T.BufferGeometry;
      let gCopy = geoMap.get(rawGeo);
      if (!gCopy) {
        gCopy = rawGeo.clone();
        geoMap.set(rawGeo, gCopy);
      }
      node.geometry = gCopy;
      const rawMat = node.material as T.Material | T.Material[];
      if (Array.isArray(rawMat)) {
        node.material = rawMat.map(m => {
          let mCopy = matMap.get(m);
          if (!mCopy) {
            mCopy = m.clone();
            matMap.set(m, mCopy);
          }
          return mCopy;
        });
      } else {
        let mCopy = matMap.get(rawMat);
        if (!mCopy) {
          mCopy = rawMat.clone();
          matMap.set(rawMat, mCopy);
        }
        node.material = mCopy;
      }
    }
  });

  const wrapper = new T.Group();
  wrapper.name = cloned.name;
  wrapper.userData = { ...cloned.userData };
  wrapper.animations = source.animations.map(c => c.clone());
  if (cloned.type === 'Group') {
    wrapper.position.copy(cloned.position);
    wrapper.quaternion.copy(cloned.quaternion);
    wrapper.scale.copy(cloned.scale);
    while (cloned.children.length) {
      const child = cloned.children[0];
      if (child) wrapper.add(child);
    }
  } else {
    wrapper.add(cloned);
  }
  return wrapper;
}

function disposeSubtree(root: T.Object3D): void {
  const disposables = new Set<{ dispose(): void }>();
  root.traverse(node => {
    if (isInstancedMeshNode(node) || isBatchedMeshNode(node)) {
      disposables.add(node);
    }
    if (node instanceof T.Mesh) {
      const geo: unknown = node.geometry;
      if (geo instanceof T.BufferGeometry) disposables.add(geo);
      const rawMat: unknown = node.material;
      const list = Array.isArray(rawMat) ? rawMat : [rawMat];
      for (const m of list) {
        if (m instanceof T.Material) disposables.add(m);
      }
    }
  });
  for (const d of disposables) d.dispose();
}

function buildBucketedTierGroup(
  source: T.Object3D,
  label: string,
  targetRatio: number,
  minTriangles: number,
  collapseAllToOpaque: boolean,
  flatShading: boolean,
): { group: T.Group; errorMeters: number } {
  const baked = bakeObjectToUnifiedGeometry(source, {
    rootRelative: true,
    ignoreRootVisibility: true,
    collapseAllToOpaque,
  });
  const group = new T.Group();
  group.name = label;
  let maxError = 0;

  const emitBucket = (
    geo: T.BufferGeometry | null,
    name: string,
    mat: T.Material,
    bucketMinTris: number,
  ): void => {
    if (!geo) return;
    const idx = geo.getIndex();
    const pos = geo.getAttribute('position') as T.BufferAttribute | undefined;
    const tris = Math.floor((idx ? idx.count : (pos?.count ?? 0)) / 3);
    if (tris <= 0) {
      geo.dispose();
      return;
    }
    const targetTris = Math.max(bucketMinTris, Math.floor(tris * targetRatio));
    const simplified = simplifyGeometry(geo, {
      targetTriangles: targetTris,
      minTriangles: bucketMinTris,
      flatShading,
    });
    geo.dispose();
    if (simplified.errorMeters > maxError) maxError = simplified.errorMeters;
    const mesh = new T.Mesh(simplified.geometry, mat);
    mesh.name = name;
    mesh.castShadow = !collapseAllToOpaque;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  if (baked.opaque) {
    const mat = flatShading
      ? new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
      : new T.MeshStandardMaterial({
          vertexColors: true,
          roughness: baked.avgRoughness,
          metalness: baked.avgMetalness,
        });
    emitBucket(baked.opaque, `${label}_Opaque`, mat, minTriangles);
  }
  if (baked.emissive) {
    const mat = new T.MeshBasicMaterial({ vertexColors: true });
    emitBucket(baked.emissive, `${label}_Emissive`, mat, Math.min(8, minTriangles));
  }
  if (baked.transparent) {
    const mat = new T.MeshStandardMaterial({
      vertexColors: true,
      transparent: true,
      opacity: baked.transparentOpacity,
      roughness: 0.2,
      metalness: 0.05,
      depthWrite: false,
    });
    emitBucket(baked.transparent, `${label}_Transparent`, mat, Math.min(8, minTriangles));
  }

  return { group, errorMeters: maxError };
}

function simplifyObjectStaticMeshesInPlace(root: T.Object3D, targetRatio: number, minTriangles: number): number {
  let maxError = 0;
  root.traverse(node => {
    if (node.userData.studioOverlay || !(node instanceof T.Mesh) || node instanceof T.SkinnedMesh || node instanceof T.InstancedMesh) {
      return;
    }
    const geo = node.geometry as T.BufferGeometry | undefined;
    const pos = geo?.getAttribute('position') as T.BufferAttribute | undefined;
    if (!geo || !pos || pos.count < 3) return;
    const idx = geo.getIndex();
    const tris = Math.floor((idx ? idx.count : pos.count) / 3);
    if (tris <= minTriangles) return;
    const targetTris = Math.max(minTriangles, Math.floor(tris * targetRatio));
    if (targetTris >= tris) return;
    const simplified = simplifyGeometry(geo, {
      targetTriangles: targetTris,
      minTriangles,
    });
    if (simplified.outputTriangles < tris) {
      node.geometry = simplified.geometry;
      geo.dispose();
      if (simplified.errorMeters > maxError) maxError = simplified.errorMeters;
    } else {
      simplified.geometry.dispose();
    }
  });
  return maxError;
}

/**
 * Generate a deterministic 3-tier LOD bundle (`LOD0`, `LOD1`, `LOD2`) plus optional coarse shadow proxy
 * from either a Form Foundry recipe (using semantic `hd` -> `standard` -> coarse proxy) or any Three.js Object3D.
 */
export function buildAssetLodBundle(
  source: T.Object3D | LodRecipeSource,
  options: AssetLodOptions = {},
): AssetLodBundle {
  const lod1Ratio = Math.max(0.08, Math.min(0.85, options.lod1Ratio ?? 0.35));
  const lod1MaxRatio = Math.max(lod1Ratio, Math.min(0.95, options.lod1MaxRatio ?? 0.50));
  const lod2Ratio = Math.max(0.03, Math.min(lod1Ratio, options.lod2Ratio ?? 0.14));
  const minTriangles = Math.max(4, Math.floor(options.minTriangles ?? 12));
  const includeShadowProxy = options.includeShadowProxy ?? true;
  const shadowMaxTriangles = Math.max(12, Math.floor(options.shadowMaxTriangles ?? 160));
  const optimizeObject = options.optimizeObject;
  const writeManifest = options.writeManifest ?? true;

  let lod0Group: T.Group;
  let lod1Group: T.Group;
  let lod1Error = 0;

  if (isRecipeSource(source)) {
    const baseRecipe = source.recipe;
    lod0Group = source.buildRecipe({ ...baseRecipe, quality: 'hd', detail: true });
    if (optimizeObject) optimizeObject(lod0Group);
    lod0Group.name = 'LOD0';

    lod1Group = source.buildRecipe({ ...baseRecipe, quality: 'standard', detail: false });
    if (optimizeObject) optimizeObject(lod1Group);
    lod1Group.name = 'LOD1';

    const s0 = measureObjectGeometryStats(lod0Group);
    const s1 = measureObjectGeometryStats(lod1Group);
    const desiredLod1Max = Math.max(minTriangles * 2, Math.floor(s0.triangles * lod1MaxRatio));
    if (s1.triangles > desiredLod1Max && s0.triangles > minTriangles * 2) {
      const shrink = Math.max(0.15, (s0.triangles * lod1Ratio) / Math.max(1, s1.triangles));
      lod1Error = simplifyObjectStaticMeshesInPlace(lod1Group, shrink, minTriangles);
    }
  } else {
    lod0Group = deepCloneOwned(source);
    lod0Group.name = 'LOD0';
    if (optimizeObject) optimizeObject(lod0Group);

    const built1 = buildBucketedTierGroup(lod0Group, 'LOD1', lod1Ratio, minTriangles, false, false);
    lod1Group = built1.group;
    lod1Error = built1.errorMeters;
  }

  const stats0 = measureObjectGeometryStats(lod0Group);
  const stats1 = measureObjectGeometryStats(lod1Group);
  const radius = Math.max(1e-4, stats0.boundingSphere.radius);

  const lod2Source = stats1.triangles > 0 && stats1.triangles < stats0.triangles ? lod1Group : lod0Group;
  const lod2SourceTris = lod2Source === lod1Group ? stats1.triangles : stats0.triangles;
  const effectiveLod2Ratio = lod2SourceTris > 0
    ? Math.max(0.03, Math.min(0.9, (stats0.triangles * lod2Ratio) / lod2SourceTris))
    : lod2Ratio;
  const built2 = buildBucketedTierGroup(lod2Source, 'LOD2', effectiveLod2Ratio, minTriangles, true, true);
  const lod2Group = built2.group;
  const stats2 = measureObjectGeometryStats(lod2Group);

  // Measure real symmetric Hausdorff surface deviation between LOD0 and LOD1/LOD2 (catches omitted semantic parts).
  const baked0 = bakeObjectToUnifiedGeometry(lod0Group, { rootRelative: true, ignoreRootVisibility: true, collapseAllToOpaque: true });
  const baked1 = bakeObjectToUnifiedGeometry(lod1Group, { rootRelative: true, ignoreRootVisibility: true, collapseAllToOpaque: true });
  const baked2 = bakeObjectToUnifiedGeometry(lod2Group, { rootRelative: true, ignoreRootVisibility: true, collapseAllToOpaque: true });
  const surfErr1 = estimateSymmetricSurfaceError(baked0.opaque, baked1.opaque, 96);
  const surfErr2 = estimateSymmetricSurfaceError(baked0.opaque, baked2.opaque, 96);
  baked0.opaque?.dispose();
  baked1.opaque?.dispose();

  const err1 = Math.max(lod1Error, surfErr1, radius * 0.012);
  const err2 = Math.max(built2.errorMeters, surfErr2, err1 * 1.5, radius * 0.045);

  const spec0: AssetLodTierSpec = {
    level: 0,
    label: 'lod0',
    triangles: stats0.triangles,
    vertices: stats0.vertices,
    drawCalls: stats0.drawCalls,
    boundingRadius: radius,
    errorMeters: 0,
    node: lod0Group.name,
  };
  const spec1: AssetLodTierSpec = {
    level: 1,
    label: 'lod1',
    triangles: stats1.triangles,
    vertices: stats1.vertices,
    drawCalls: stats1.drawCalls,
    boundingRadius: Math.max(radius, stats1.boundingSphere.radius),
    errorMeters: Number(err1.toFixed(5)),
    node: lod1Group.name,
  };
  const spec2: AssetLodTierSpec = {
    level: 2,
    label: 'lod2',
    triangles: stats2.triangles,
    vertices: stats2.vertices,
    drawCalls: stats2.drawCalls,
    boundingRadius: Math.max(radius, stats2.boundingSphere.radius),
    errorMeters: Number(err2.toFixed(5)),
    node: lod2Group.name,
  };

  const specs = [spec0, spec1, spec2];
  const tiers: AssetLodTier[] = [
    { level: 0, label: 'lod0', object: lod0Group, spec: spec0 },
    { level: 1, label: 'lod1', object: lod1Group, spec: spec1 },
    { level: 2, label: 'lod2', object: lod2Group, spec: spec2 },
  ];

  let shadowProxy: T.BufferGeometry | null = null;
  if (includeShadowProxy && baked2.opaque) {
    const idx = baked2.opaque.getIndex();
    const pos = baked2.opaque.getAttribute('position') as T.BufferAttribute | undefined;
    const tris = Math.floor((idx ? idx.count : (pos?.count ?? 0)) / 3);
    if (tris > shadowMaxTriangles) {
      const res = simplifyGeometry(baked2.opaque, {
        targetTriangles: shadowMaxTriangles,
        minTriangles: Math.min(minTriangles, shadowMaxTriangles),
        flatShading: true,
      });
      baked2.opaque.dispose();
      shadowProxy = res.geometry;
    } else {
      shadowProxy = baked2.opaque;
    }
  } else {
    baked2.opaque?.dispose();
  }

  if (writeManifest) {
    const found = findManifestHost(lod0Group);
    if (found) {
      found.host.userData.formFoundry = structuredClone({ ...found.manifest, lods: specs });
    }
  }

  let lodBuildCount = 0;
  const toThreeLod = (lodOpts: ThreeLodOptions = {}): T.LOD => {
    const viewportHeightPx = lodOpts.viewportHeightPx ?? 1080;
    const fovDeg = lodOpts.fovDeg ?? 45;
    const maxErrorPx = lodOpts.maxErrorPx ?? 1.5;
    const refProjScale = viewportHeightPx / (2 * Math.tan(T.MathUtils.degToRad(fovDeg) * 0.5));
    const lod = new T.LOD();
    const found = findManifestHost(lod0Group);
    const baseName = typeof found?.manifest.name === 'string' && found.manifest.name ? found.manifest.name : 'Asset';
    lod.name = `${baseName}_LOD`;
    // Avoid stealing children if toThreeLod() is invoked more than once on the same bundle.
    const reuseDirect = lodBuildCount === 0 && !lod0Group.parent && !lod1Group.parent && !lod2Group.parent;
    lodBuildCount++;
    const g0 = reuseDirect ? lod0Group : cloneSkeleton(lod0Group);
    const g1 = reuseDirect ? lod1Group : cloneSkeleton(lod1Group);
    const g2 = reuseDirect ? lod2Group : cloneSkeleton(lod2Group);
    lod.addLevel(g0, 0);
    lod.addLevel(g1, distanceForProjectedError(spec1.errorMeters, maxErrorPx, refProjScale));
    lod.addLevel(g2, distanceForProjectedError(spec2.errorMeters, maxErrorPx, refProjScale));
    if (writeManifest && found) lod.userData.formFoundry = structuredClone({ ...found.manifest, lods: specs });
    return lod;
  };

  const dispose = (): void => {
    for (const tier of tiers) disposeSubtree(tier.object);
    shadowProxy?.dispose();
  };

  return {
    tiers,
    specs,
    boundingBox: stats0.boundingBox.clone(),
    boundingSphere: stats0.boundingSphere.clone(),
    shadowProxy,
    toThreeLod,
    dispose,
  };
}

/** Build a ready-to-render `THREE.LOD` alongside its full `AssetLodBundle` metadata and shadow proxy. */
export function createAssetLodFromObject(
  source: T.Object3D | LodRecipeSource,
  options: AssetLodOptions & ThreeLodOptions = {},
): { lod: T.LOD; bundle: AssetLodBundle } {
  const bundle = buildAssetLodBundle(source, options);
  const lod = bundle.toThreeLod(options);
  return { lod, bundle };
}
