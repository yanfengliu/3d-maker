import * as T from 'three';
import { splitTrackTargetAndProperty } from '../capabilities/compose-scope';
import { readCapabilities, type AssetCapabilities } from '../capabilities/schema';
import {
  disposeUnusedGeometries,
  hasMorphTargets,
  materialUsesTextures,
  optimizeMaterials,
} from './optimize-materials';
import { mergeSkinnedAccessories, removeMeshPreservingChildren } from './optimize-skin';

export interface OptimizeForGameOptions {
  /** Batch rigid sibling meshes sharing a material inside each static/articulated frame into indexed meshes. Default true. */
  batchStatic?: boolean;
  /** Fold rigid bone-child accessories on rigged characters into the single `Suit` SkinnedMesh. Default true. */
  mergeCharacterAccessories?: boolean;
  /** Replace MeshPhysicalMaterial instances without clearcoat/transmission/sheen/iridescence with MeshStandardMaterial. Default true. */
  downgradeUncoatedPhysical?: boolean;
  /** Deduplicate textureless standard/physical materials with identical PBR values. Default true. */
  deduplicateMaterials?: boolean;
  /** Additional node names or UUIDs that must remain distinct transform frames. */
  preserveNames?: ReadonlySet<string>;
}

export interface OptimizeForGameReport {
  beforeDrawCalls: number;
  afterDrawCalls: number;
  batchedMeshes: number;
  skinnedAccessoriesMerged: number;
  downgradedMaterials: number;
  deduplicatedMaterials: number;
}

function countDrawCalls(root: T.Object3D): number {
  let count = 0;
  root.traverse(node => {
    if (!node.userData.studioOverlay && node instanceof T.Mesh) count++;
  });
  return count;
}

function addScopedName(out: Set<string>, prefix: string, name: string | undefined): void {
  if (!name) return;
  out.add(name);
  if (prefix && !name.startsWith(prefix)) out.add(`${prefix}${name}`);
}

function collectCapabilitiesProtected(caps: AssetCapabilities, prefix: string, out: Set<string>): void {
  for (const p of caps.riggedParts) addScopedName(out, prefix, p.name);
  for (const p of caps.detachableParts) addScopedName(out, prefix, p.name);
  for (const c of caps.colliders ?? []) addScopedName(out, prefix, c.node);
  for (const child of caps.children ?? []) {
    addScopedName(out, prefix, child.id);
    addScopedName(out, prefix, child.slotNode);
    addScopedName(out, prefix, child.mount.attachNode);
    const childPrefix = child.nodePrefix
      ? (prefix && !child.nodePrefix.startsWith(prefix) ? `${prefix}${child.nodePrefix}` : child.nodePrefix)
      : `${prefix}${child.id}__`;
    collectCapabilitiesProtected(child.capabilities, childPrefix, out);
  }
}

function collectProtectedIds(root: T.Object3D, extra?: ReadonlySet<string>): Set<string> {
  const ids = new Set<string>(extra ?? []);
  const knownNodeIds = new Set<string>();
  root.traverse(node => {
    if (node.name) knownNodeIds.add(node.name);
    knownNodeIds.add(node.uuid);
  });

  const caps = readCapabilities(root);
  if (caps) collectCapabilitiesProtected(caps, '', ids);

  for (const clip of root.animations) {
    for (const track of clip.tracks) {
      const split = splitTrackTargetAndProperty(track.name, knownNodeIds);
      const targetPart = split?.targetPart ?? '';
      if (!targetPart) continue;
      ids.add(targetPart);
      for (const seg of targetPart.split(/[/:]/)) {
        if (seg) ids.add(seg);
      }
    }
  }
  return ids;
}

function isProtectedNode(node: T.Object3D, protectedIds: ReadonlySet<string>): boolean {
  if (
    node.userData.preserveStatic ||
    node.userData.studioOverlay ||
    node.userData.compositeSlot ||
    node.userData.compositeChild
  ) {
    return true;
  }
  if (node.userData.s3dJoint || (node.userData as { s3d_joint?: unknown }).s3d_joint) return true;
  if (node instanceof T.Bone || node instanceof T.SkinnedMesh || node instanceof T.InstancedMesh) return true;
  return (Boolean(node.name) && protectedIds.has(node.name)) || protectedIds.has(node.uuid);
}

function pruneEmptyGroups(node: T.Object3D, protectedIds: ReadonlySet<string>): void {
  for (const child of [...node.children]) {
    pruneEmptyGroups(child, protectedIds);
    if (child instanceof T.Group && child.children.length === 0 && !isProtectedNode(child, protectedIds)) {
      node.remove(child);
    }
  }
}

interface BatchBucket {
  material: T.Material;
  castShadow: boolean;
  receiveShadow: boolean;
  keepUv: boolean;
  hasColor: boolean;
  colorItemSize: number;
  meshes: T.Mesh[];
}

function batchRigidFrame(
  frame: T.Object3D,
  buckets: readonly BatchBucket[],
  invFrame: T.Matrix4,
  candidateDisposed: Set<T.BufferGeometry>,
): number {
  const v = new T.Vector3();
  const n = new T.Vector3();
  const rel = new T.Matrix4();
  const normalMat = new T.Matrix3();
  let mergedCount = 0;
  let seq = 0;
  const createdMeshes: T.Mesh[] = [];

  for (const bucket of buckets) {
    if (bucket.meshes.length < 2) continue;
    let totalVerts = 0;
    let totalIndices = 0;
    const parts: { mesh: T.Mesh; geo: T.BufferGeometry; rel: T.Matrix4; flip: boolean; vertCount: number; triCount: number }[] = [];

    for (const mesh of bucket.meshes) {
      const geo = mesh.geometry;
      const pos = geo.getAttribute('position') as T.BufferAttribute | undefined;
      if (!pos || pos.count < 3) continue;
      if (!geo.hasAttribute('normal')) geo.computeVertexNormals();
      const idx = geo.getIndex();
      const triCount = Math.floor((idx ? idx.count : pos.count) / 3);
      if (triCount <= 0) continue;
      rel.multiplyMatrices(invFrame, mesh.matrixWorld);
      parts.push({ mesh, geo, rel: rel.clone(), flip: rel.determinant() < 0, vertCount: pos.count, triCount });
      totalVerts += pos.count;
      totalIndices += triCount * 3;
    }
    if (parts.length < 2) continue;

    const positions = new Float32Array(totalVerts * 3);
    const normals = new Float32Array(totalVerts * 3);
    const uvs = bucket.keepUv ? new Float32Array(totalVerts * 2) : null;
    const colors = bucket.hasColor ? new Float32Array(totalVerts * bucket.colorItemSize) : null;
    const indices = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

    let vertBase = 0;
    let idxCursor = 0;
    for (const part of parts) {
      const pos = part.geo.getAttribute('position') as T.BufferAttribute;
      const norm = part.geo.getAttribute('normal') as T.BufferAttribute | undefined;
      const uv = uvs ? (part.geo.getAttribute('uv') as T.BufferAttribute | undefined) : undefined;
      const col = colors ? (part.geo.getAttribute('color') as T.BufferAttribute | undefined) : undefined;
      const idx = part.geo.getIndex();
      normalMat.getNormalMatrix(part.rel);

      for (let i = 0; i < part.vertCount; i++) {
        const vi = vertBase + i;
        v.fromBufferAttribute(pos, i).applyMatrix4(part.rel);
        positions[vi * 3] = v.x;
        positions[vi * 3 + 1] = v.y;
        positions[vi * 3 + 2] = v.z;
        if (norm) {
          n.fromBufferAttribute(norm, i).applyMatrix3(normalMat).normalize();
          normals[vi * 3] = n.x;
          normals[vi * 3 + 1] = n.y;
          normals[vi * 3 + 2] = n.z;
        } else {
          normals[vi * 3 + 1] = 1;
        }
        if (uvs && uv) {
          uvs[vi * 2] = uv.getX(i);
          uvs[vi * 2 + 1] = uv.getY(i);
        }
        if (colors && col) {
          const cs = bucket.colorItemSize;
          colors[vi * cs] = col.getX(i);
          colors[vi * cs + 1] = col.getY(i);
          colors[vi * cs + 2] = col.getZ(i);
          if (cs === 4) colors[vi * cs + 3] = col.getW(i);
        }
      }

      for (let t = 0; t < part.triCount; t++) {
        const i0 = idx ? idx.getX(t * 3) : t * 3;
        const i1 = idx ? idx.getX(t * 3 + (part.flip ? 2 : 1)) : t * 3 + (part.flip ? 2 : 1);
        const i2 = idx ? idx.getX(t * 3 + (part.flip ? 1 : 2)) : t * 3 + (part.flip ? 1 : 2);
        indices[idxCursor++] = vertBase + i0;
        indices[idxCursor++] = vertBase + i1;
        indices[idxCursor++] = vertBase + i2;
      }

      vertBase += part.vertCount;
      removeMeshPreservingChildren(part.mesh);
      candidateDisposed.add(part.geo);
      mergedCount++;
    }

    const batchedGeo = new T.BufferGeometry();
    batchedGeo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    batchedGeo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    if (uvs) batchedGeo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    if (colors) batchedGeo.setAttribute('color', new T.Float32BufferAttribute(colors, bucket.colorItemSize));
    batchedGeo.setIndex(new T.BufferAttribute(indices, 1));
    batchedGeo.computeBoundingBox();
    batchedGeo.computeBoundingSphere();

    const batched = new T.Mesh(batchedGeo, bucket.material);
    batched.name = `Batched_${bucket.material.name || String(++seq)}`;
    batched.castShadow = bucket.castShadow;
    batched.receiveShadow = bucket.receiveShadow;
    createdMeshes.push(batched);
  }

  // Insert batched static meshes at the front of frame.children so static geometry stays before
  // rigged/detachable direct children (preserving root.children[0] static host for decal overlays).
  for (let i = createdMeshes.length - 1; i >= 0; i--) {
    const batched = createdMeshes[i];
    if (!batched) continue;
    frame.add(batched);
    frame.children.pop();
    frame.children.unshift(batched);
  }
  return mergedCount;
}

function batchRigidHierarchy(root: T.Object3D, protectedIds: ReadonlySet<string>): number {
  root.updateMatrixWorld(true);
  const frameBuckets = new Map<T.Object3D, Map<string, BatchBucket>>();
  const materialIds = new Map<T.Material, number>();
  let nextMatId = 1;

  const getBucket = (frame: T.Object3D, mesh: T.Mesh, mat: T.Material): BatchBucket => {
    let mid = materialIds.get(mat);
    if (mid === undefined) {
      mid = nextMatId++;
      materialIds.set(mat, mid);
    }
    const geo = mesh.geometry;
    const keepUv = materialUsesTextures(mat) && geo.hasAttribute('uv');
    const colAttr = geo.hasAttribute('color') ? (geo.getAttribute('color') as T.BufferAttribute) : undefined;
    const hasColor = Boolean(colAttr);
    const colorItemSize = colAttr ? colAttr.itemSize : 0;
    const key = `${String(mid)}|${mesh.castShadow ? '1' : '0'}|${mesh.receiveShadow ? '1' : '0'}|${keepUv ? '1' : '0'}|${hasColor ? String(colorItemSize) : '0'}`;
    let byKey = frameBuckets.get(frame);
    if (!byKey) {
      byKey = new Map<string, BatchBucket>();
      frameBuckets.set(frame, byKey);
    }
    let bucket = byKey.get(key);
    if (!bucket) {
      bucket = { material: mat, castShadow: mesh.castShadow, receiveShadow: mesh.receiveShadow, keepUv, hasColor, colorItemSize, meshes: [] };
      byKey.set(key, bucket);
    }
    return bucket;
  };

  const visit = (node: T.Object3D, activeFrame: T.Object3D): void => {
    if (node.userData.studioOverlay) return;
    if (node instanceof T.InstancedMesh) return;
    if (node instanceof T.SkinnedMesh) {
      if (!node.visible) return;
      for (const child of [...node.children]) visit(child, node);
      return;
    }
    const protectedSelf = node !== root && isProtectedNode(node, protectedIds);
    // Never hoist visible children out from under a hidden ancestor.
    if (!node.visible) {
      if (protectedSelf) {
        for (const child of [...node.children]) visit(child, node);
      }
      return;
    }
    const nextFrame = protectedSelf ? node : activeFrame;

    if (node instanceof T.Mesh) {
      const typed = node as T.Mesh;
      if (!protectedSelf && !Array.isArray(typed.material) && !hasMorphTargets(typed)) {
        getBucket(activeFrame, typed, typed.material).meshes.push(typed);
      }
      for (const child of [...node.children]) visit(child, nextFrame);
      return;
    }

    for (const child of [...node.children]) visit(child, nextFrame);
  };

  visit(root, root);
  const candidateDisposed = new Set<T.BufferGeometry>();
  let totalMerged = 0;
  for (const [frame, byKey] of frameBuckets) {
    if (Math.abs(frame.matrixWorld.determinant()) < 1e-12) continue;
    const invFrame = frame.matrixWorld.clone().invert();
    totalMerged += batchRigidFrame(frame, [...byKey.values()], invFrame, candidateDisposed);
  }
  pruneEmptyGroups(root, protectedIds);
  disposeUnusedGeometries(root, candidateDisposed);
  root.updateMatrixWorld(true);
  return totalMerged;
}

/**
 * Reduce WebGL draw calls and shader cost on any built procedural model or imported GLB
 * while preserving rigged/animated/detachable subtrees, live materials, and capabilities.
 */
export function optimizeForGame(root: T.Group, options: OptimizeForGameOptions = {}): OptimizeForGameReport {
  const beforeDrawCalls = countDrawCalls(root);
  const protectedIds = collectProtectedIds(root, options.preserveNames);

  const matStats = optimizeMaterials(
    root,
    options.downgradeUncoatedPhysical !== false,
    options.deduplicateMaterials !== false,
  );
  const skinnedAccessoriesMerged =
    options.mergeCharacterAccessories !== false
      ? mergeSkinnedAccessories(root, protectedIds, node => { pruneEmptyGroups(node, protectedIds); })
      : 0;
  const batchedMeshes = options.batchStatic !== false ? batchRigidHierarchy(root, protectedIds) : 0;

  return {
    beforeDrawCalls,
    afterDrawCalls: countDrawCalls(root),
    batchedMeshes,
    skinnedAccessoriesMerged,
    downgradedMaterials: matStats.downgraded,
    deduplicatedMaterials: matStats.deduplicated,
  };
}
