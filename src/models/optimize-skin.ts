import * as T from 'three';
import { readCapabilities } from '../capabilities/schema';
import { disposeUnusedGeometries, hasMorphTargets, materialUsesTextures } from './optimize-materials';

export function removeMeshPreservingChildren(mesh: T.Mesh): void {
  const parent = mesh.parent;
  if (!parent) return;
  if (mesh.children.length > 0) {
    const holder = new T.Group();
    holder.name = mesh.name;
    holder.userData = { ...mesh.userData };
    if (!mesh.matrixAutoUpdate) {
      holder.matrixAutoUpdate = false;
      holder.matrix.copy(mesh.matrix);
      holder.matrixWorld.copy(mesh.matrixWorld);
    } else {
      holder.position.copy(mesh.position);
      holder.quaternion.copy(mesh.quaternion);
      holder.scale.copy(mesh.scale);
    }
    for (const child of [...mesh.children]) holder.add(child);
    parent.add(holder);
  }
  parent.remove(mesh);
}

/**
 * Compute inverse of the effective world-from-geometry skinning transform for a single bone.
 * In Three.js SkinnedMesh (both AttachedBindMode and DetachedBindMode):
 *   v_world = suit.matrixWorld * suit.bindMatrixInverse * bone.matrixWorld * boneInverse * suit.bindMatrix * v_geo
 */
function buildInvSkinMatrix(suit: T.SkinnedMesh, boneIndex: number): T.Matrix4 | null {
  const bone = suit.skeleton.bones[boneIndex];
  const boneInv = suit.skeleton.boneInverses[boneIndex];
  if (!bone || !boneInv) return null;
  const skinMat = new T.Matrix4()
    .copy(suit.matrixWorld)
    .multiply(suit.bindMatrixInverse)
    .multiply(bone.matrixWorld)
    .multiply(boneInv)
    .multiply(suit.bindMatrix);
  if (Math.abs(skinMat.determinant()) < 1e-12) return null;
  return skinMat.invert();
}

/**
 * Fold rigid bone-child accessory meshes on rigged characters into the single `Suit` SkinnedMesh,
 * binding each accessory's vertices to its nearest skeleton bone with weight 1.
 */
export function mergeSkinnedAccessories(
  root: T.Object3D,
  protectedIds: ReadonlySet<string>,
  pruneEmpty: (node: T.Object3D) => void,
): number {
  const suitObj = root.getObjectByName('Suit');
  if (!(suitObj instanceof T.SkinnedMesh)) return 0;
  const suit = suitObj as T.SkinnedMesh;
  if (hasMorphTargets(suit)) return 0;
  const bones = suit.skeleton.bones;
  if (!bones.length) return 0;
  const boneIndexMap = new Map<T.Bone, number>(bones.map((b, i) => [b, i]));
  const suitGeo = suit.geometry;
  const basePos = suitGeo.getAttribute('position') as T.BufferAttribute | undefined;
  const baseNorm = suitGeo.getAttribute('normal') as T.BufferAttribute | undefined;
  const baseSkinIdx = suitGeo.getAttribute('skinIndex') as T.BufferAttribute | undefined;
  const baseSkinWgt = suitGeo.getAttribute('skinWeight') as T.BufferAttribute | undefined;
  const baseIndex = suitGeo.getIndex();
  if (!basePos || !baseNorm || !baseSkinIdx || !baseSkinWgt || !baseIndex) return 0;
  if (suitGeo.hasAttribute('color') || suitGeo.hasAttribute('uv')) return 0;

  const caps = readCapabilities(root);
  const blockIds = new Set<string>();
  if (caps) {
    for (const p of caps.riggedParts) blockIds.add(p.name);
    for (const p of caps.detachableParts) blockIds.add(p.name);
  }
  const boneIds = new Set<string>();
  for (const b of bones) {
    if (b.name) boneIds.add(b.name);
    boneIds.add(b.uuid);
  }
  for (const id of protectedIds) {
    if (!boneIds.has(id)) blockIds.add(id);
  }

  root.updateMatrixWorld(true);
  const invSkinByBone = new Map<number, T.Matrix4 | null>();
  const getInvSkin = (boneIndex: number): T.Matrix4 | null => {
    if (invSkinByBone.has(boneIndex)) return invSkinByBone.get(boneIndex) ?? null;
    const mat = buildInvSkinMatrix(suit, boneIndex);
    invSkinByBone.set(boneIndex, mat);
    return mat;
  };

  const accessories: { mesh: T.Mesh; boneIndex: number; mat: T.Material; rel: T.Matrix4; flip: boolean }[] = [];

  const visitBoneTree = (node: T.Object3D, activeBone: number, blocked: boolean): void => {
    const nextBone = node instanceof T.Bone ? (boneIndexMap.get(node as T.Bone) ?? activeBone) : activeBone;
    const isBlocked =
      blocked ||
      !node.visible ||
      Boolean(node.userData.studioOverlay) ||
      Boolean(node.userData.preserveStatic) ||
      Boolean(node.userData.compositeSlot) ||
      Boolean(node.userData.compositeChild) ||
      Boolean(node.userData.s3dJoint || (node.userData as { s3d_joint?: unknown }).s3d_joint) ||
      Boolean(node.name && blockIds.has(node.name)) ||
      blockIds.has(node.uuid);
    if (isBlocked) return;

    if (node instanceof T.Mesh && !(node instanceof T.SkinnedMesh) && !(node instanceof T.InstancedMesh)) {
      const typed = node as T.Mesh;
      if (
        nextBone >= 0 &&
        !Array.isArray(typed.material) &&
        !hasMorphTargets(typed) &&
        typed.castShadow === suit.castShadow &&
        typed.receiveShadow === suit.receiveShadow
      ) {
        const geo = typed.geometry;
        const pos = geo.getAttribute('position') as T.BufferAttribute | undefined;
        const mat = typed.material;
        const std = mat as Partial<T.MeshStandardMaterial>;
        const invSkin = getInvSkin(nextBone);
        if (invSkin && pos && pos.count >= 3 && !geo.hasAttribute('color') && !materialUsesTextures(mat) && !std.vertexColors) {
          const rel = new T.Matrix4().multiplyMatrices(invSkin, typed.matrixWorld);
          if (Math.abs(rel.determinant()) >= 1e-12) {
            accessories.push({ mesh: typed, boneIndex: nextBone, mat, rel, flip: rel.determinant() < 0 });
          }
        }
      }
    }
    for (const child of [...node.children]) visitBoneTree(child, nextBone, false);
  };

  for (const child of [...suit.children]) visitBoneTree(child, -1, false);
  if (!accessories.length) return 0;

  const suitMats = Array.isArray(suit.material) ? [...suit.material] : [suit.material];
  // Deduplicate matOrder when optimizeMaterials collapsed two Suit material slots to one instance.
  const matOrder: T.Material[] = [...new Set(suitMats)];
  const indicesByMat = new Map<T.Material, number[]>(matOrder.map(m => [m, []]));

  const suitGroups = suitGeo.groups.length
    ? suitGeo.groups
    : [{ start: 0, count: baseIndex.count, materialIndex: 0 }];
  for (const grp of suitGroups) {
    const mat = suitMats[grp.materialIndex ?? 0];
    if (!mat) continue;
    const bucket = indicesByMat.get(mat);
    if (!bucket) continue;
    for (let i = grp.start; i < grp.start + grp.count; i++) bucket.push(baseIndex.getX(i));
  }

  let extraVerts = 0;
  for (const acc of accessories) {
    const geo = acc.mesh.geometry;
    if (!geo.hasAttribute('normal')) geo.computeVertexNormals();
    extraVerts += (geo.getAttribute('position') as T.BufferAttribute).count;
    if (!indicesByMat.has(acc.mat)) {
      matOrder.push(acc.mat);
      indicesByMat.set(acc.mat, []);
    }
  }

  const totalVerts = basePos.count + extraVerts;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const skinIndices = new Uint16Array(totalVerts * 4);
  const skinWeights = new Float32Array(totalVerts * 4);

  for (let i = 0; i < basePos.count; i++) {
    positions[i * 3] = basePos.getX(i);
    positions[i * 3 + 1] = basePos.getY(i);
    positions[i * 3 + 2] = basePos.getZ(i);
    normals[i * 3] = baseNorm.getX(i);
    normals[i * 3 + 1] = baseNorm.getY(i);
    normals[i * 3 + 2] = baseNorm.getZ(i);
    skinIndices[i * 4] = baseSkinIdx.getX(i);
    skinIndices[i * 4 + 1] = baseSkinIdx.getY(i);
    skinIndices[i * 4 + 2] = baseSkinIdx.getZ(i);
    skinIndices[i * 4 + 3] = baseSkinIdx.getW(i);
    skinWeights[i * 4] = baseSkinWgt.getX(i);
    skinWeights[i * 4 + 1] = baseSkinWgt.getY(i);
    skinWeights[i * 4 + 2] = baseSkinWgt.getZ(i);
    skinWeights[i * 4 + 3] = baseSkinWgt.getW(i);
  }

  const v = new T.Vector3();
  const n = new T.Vector3();
  const normalMat = new T.Matrix3();
  const candidateDisposed = new Set<T.BufferGeometry>([suitGeo]);
  let vertBase = basePos.count;

  for (const acc of accessories) {
    const geo = acc.mesh.geometry;
    const pos = geo.getAttribute('position') as T.BufferAttribute;
    const norm = geo.getAttribute('normal') as T.BufferAttribute | undefined;
    const idx = geo.getIndex();
    normalMat.getNormalMatrix(acc.rel);

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(acc.rel);
      const o = (vertBase + i) * 3;
      positions[o] = v.x;
      positions[o + 1] = v.y;
      positions[o + 2] = v.z;
      if (norm) {
        n.fromBufferAttribute(norm, i).applyMatrix3(normalMat).normalize();
        normals[o] = n.x;
        normals[o + 1] = n.y;
        normals[o + 2] = n.z;
      } else {
        normals[o + 1] = 1;
      }
      const s = (vertBase + i) * 4;
      skinIndices[s] = acc.boneIndex;
      skinWeights[s] = 1;
    }

    const bucket = indicesByMat.get(acc.mat);
    if (bucket) {
      const tris = Math.floor((idx ? idx.count : pos.count) / 3);
      for (let t = 0; t < tris; t++) {
        const i0 = idx ? idx.getX(t * 3) : t * 3;
        const i1 = idx ? idx.getX(t * 3 + (acc.flip ? 2 : 1)) : t * 3 + (acc.flip ? 2 : 1);
        const i2 = idx ? idx.getX(t * 3 + (acc.flip ? 1 : 2)) : t * 3 + (acc.flip ? 1 : 2);
        bucket.push(vertBase + i0, vertBase + i1, vertBase + i2);
      }
    }
    vertBase += pos.count;
    removeMeshPreservingChildren(acc.mesh);
    candidateDisposed.add(geo);
  }

  let totalIndices = 0;
  for (const mat of matOrder) totalIndices += indicesByMat.get(mat)?.length ?? 0;
  const flatIndices = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);
  const nextGeo = new T.BufferGeometry();
  const nextMats: T.Material[] = [];
  let cursor = 0;
  for (const mat of matOrder) {
    const list = indicesByMat.get(mat);
    if (!list || !list.length) continue;
    const start = cursor;
    for (let i = 0; i < list.length; i++) flatIndices[cursor++] = list[i] ?? 0;
    nextGeo.addGroup(start, list.length, nextMats.length);
    nextMats.push(mat);
  }
  nextGeo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  nextGeo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  nextGeo.setAttribute('skinIndex', new T.Uint16BufferAttribute(skinIndices, 4));
  nextGeo.setAttribute('skinWeight', new T.Float32BufferAttribute(skinWeights, 4));
  nextGeo.setIndex(new T.BufferAttribute(flatIndices, 1));
  nextGeo.computeBoundingBox();
  nextGeo.computeBoundingSphere();

  suit.geometry = nextGeo;
  suit.material = nextMats;
  suit.computeBoundingBox();
  suit.computeBoundingSphere();
  pruneEmpty(suit);
  disposeUnusedGeometries(root, candidateDisposed);
  root.updateMatrixWorld(true);
  return accessories.length;
}
