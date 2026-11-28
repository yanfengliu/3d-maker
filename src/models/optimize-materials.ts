import * as T from 'three';

/** Return true if a material uses any texture map slot that depends on UV or map state. */
export function materialUsesTextures(mat: T.Material): boolean {
  const s = mat as Partial<T.MeshStandardMaterial & T.MeshPhysicalMaterial>;
  return Boolean(
    s.map || s.normalMap || s.roughnessMap || s.metalnessMap || s.alphaMap || s.aoMap || s.emissiveMap ||
    s.bumpMap || s.displacementMap || s.lightMap || s.envMap ||
    s.clearcoatMap || s.clearcoatRoughnessMap || s.clearcoatNormalMap || s.transmissionMap || s.thicknessMap ||
    s.sheenColorMap || s.sheenRoughnessMap || s.iridescenceMap || s.iridescenceThicknessMap ||
    s.anisotropyMap || s.specularIntensityMap || s.specularColorMap,
  );
}

/** Return true if a MeshPhysicalMaterial has no active physical-only extensions beyond MeshStandardMaterial. */
export function isUncoatedPhysical(mat: T.MeshPhysicalMaterial): boolean {
  return (
    mat.clearcoat === 0 && mat.transmission === 0 && mat.thickness === 0 &&
    mat.sheen === 0 && mat.iridescence === 0 && mat.anisotropy === 0 && mat.dispersion === 0 &&
    Math.abs(mat.ior - 1.5) < 1e-4 &&
    Math.abs(mat.specularIntensity - 1) < 1e-4 &&
    mat.specularColor.getHex() === 0xffffff &&
    !mat.clearcoatMap && !mat.clearcoatRoughnessMap && !mat.clearcoatNormalMap &&
    !mat.transmissionMap && !mat.thicknessMap && !mat.sheenColorMap && !mat.sheenRoughnessMap &&
    !mat.iridescenceMap && !mat.iridescenceThicknessMap && !mat.anisotropyMap &&
    !mat.specularIntensityMap && !mat.specularColorMap
  );
}

/** Return true if a mesh uses morph targets (geometry or instance influences). */
export function hasMorphTargets(mesh: T.Mesh): boolean {
  if (mesh.morphTargetInfluences && mesh.morphTargetInfluences.length > 0) return true;
  return Object.keys(mesh.geometry.morphAttributes).length > 0;
}

function materialSignature(mat: T.MeshStandardMaterial): string {
  const q = (n: number) => Math.round(n * 1000);
  const phys = mat instanceof T.MeshPhysicalMaterial
    ? [
        q(mat.clearcoat), q(mat.clearcoatRoughness), q(mat.transmission), q(mat.thickness),
        q(mat.ior), mat.attenuationColor.getHexString(), Number.isFinite(mat.attenuationDistance) ? q(mat.attenuationDistance) : 'inf',
        q(mat.sheen), q(mat.sheenRoughness), mat.sheenColor.getHexString(),
        q(mat.iridescence), q(mat.iridescenceIOR), q(mat.iridescenceThicknessRange[0]), q(mat.iridescenceThicknessRange[1]),
        q(mat.anisotropy), q(mat.anisotropyRotation), q(mat.dispersion),
        q(mat.specularIntensity), mat.specularColor.getHexString(),
      ].join(',')
    : '';
  const tz = typeof mat.userData.tintZone === 'string' ? `|tz:${mat.userData.tintZone}` : '';
  const liveName = mat.name === 'Primary paint' || mat.name === 'Trim paint' ? `|n:${mat.name}` : '';
  return [
    mat.type,
    mat.color.getHexString(),
    mat.emissive.getHexString(),
    q(mat.emissiveIntensity),
    q(mat.roughness),
    q(mat.metalness),
    q(mat.opacity),
    mat.transparent ? 1 : 0,
    mat.side,
    mat.vertexColors ? 1 : 0,
    mat.flatShading ? 1 : 0,
    mat.depthWrite ? 1 : 0,
    mat.depthTest ? 1 : 0,
    q(mat.alphaTest),
    mat.polygonOffset ? 1 : 0,
    q(mat.polygonOffsetFactor),
    q(mat.polygonOffsetUnits),
    mat.blending,
    mat.toneMapped ? 1 : 0,
    mat.wireframe ? 1 : 0,
    mat.fog ? 1 : 0,
    q(mat.envMapIntensity),
    mat.colorWrite ? 1 : 0,
    mat.dithering ? 1 : 0,
    phys,
  ].join('|') + tz + liveName;
}

/** Dispose only candidate geometries that are no longer referenced anywhere in `root`. */
export function disposeUnusedGeometries(root: T.Object3D, candidates: ReadonlySet<T.BufferGeometry>): void {
  if (!candidates.size) return;
  const stillUsed = new Set<T.BufferGeometry>();
  root.traverse(node => {
    const geo = (node as { geometry?: unknown }).geometry;
    if (geo instanceof T.BufferGeometry) stillUsed.add(geo as T.BufferGeometry);
  });
  for (const geo of candidates) {
    if (!stillUsed.has(geo)) geo.dispose();
  }
}

/** Dispose only candidate materials that are no longer referenced by any renderable in `root`. */
export function disposeUnusedMaterials(root: T.Object3D, candidates: ReadonlySet<T.Material>): void {
  if (!candidates.size) return;
  const stillUsed = new Set<T.Material>();
  root.traverse(node => {
    const mat = (node as { material?: unknown }).material;
    if (!mat) return;
    if (Array.isArray(mat)) {
      for (const m of mat) if (m instanceof T.Material) stillUsed.add(m as T.Material);
    } else if (mat instanceof T.Material) {
      stillUsed.add(mat as T.Material);
    }
  });
  for (const mat of candidates) {
    if (!stillUsed.has(mat)) mat.dispose();
  }
}

/** Downgrade uncoated MeshPhysicalMaterials and deduplicate identical textureless standard/physical materials. */
export function optimizeMaterials(
  root: T.Object3D,
  downgrade: boolean,
  deduplicate: boolean,
): { downgraded: number; deduplicated: number } {
  const downgradedMap = new Map<T.MeshPhysicalMaterial, T.MeshStandardMaterial>();
  const canonicalBySig = new Map<string, T.MeshStandardMaterial>();
  const candidateDisposed = new Set<T.Material>();
  const uniqueDeduped = new Set<T.Material>();

  const transformMat = (mat: T.Material): T.Material => {
    let cur = mat;
    if (downgrade && cur instanceof T.MeshPhysicalMaterial && isUncoatedPhysical(cur)) {
      let replacement = downgradedMap.get(cur);
      if (!replacement) {
        replacement = new T.MeshStandardMaterial({
          name: cur.name,
          color: cur.color.clone(),
          emissive: cur.emissive.clone(),
          emissiveIntensity: cur.emissiveIntensity,
          roughness: cur.roughness,
          metalness: cur.metalness,
          opacity: cur.opacity,
          transparent: cur.transparent,
          side: cur.side,
          vertexColors: cur.vertexColors,
          flatShading: cur.flatShading,
          depthWrite: cur.depthWrite,
          depthTest: cur.depthTest,
          alphaTest: cur.alphaTest,
          polygonOffset: cur.polygonOffset,
          polygonOffsetFactor: cur.polygonOffsetFactor,
          polygonOffsetUnits: cur.polygonOffsetUnits,
          blending: cur.blending,
          toneMapped: cur.toneMapped,
          wireframe: cur.wireframe,
          fog: cur.fog,
          dithering: cur.dithering,
          colorWrite: cur.colorWrite,
          map: cur.map,
          normalMap: cur.normalMap,
          normalScale: cur.normalScale.clone(),
          normalMapType: cur.normalMapType,
          bumpMap: cur.bumpMap,
          bumpScale: cur.bumpScale,
          displacementMap: cur.displacementMap,
          displacementScale: cur.displacementScale,
          displacementBias: cur.displacementBias,
          roughnessMap: cur.roughnessMap,
          metalnessMap: cur.metalnessMap,
          alphaMap: cur.alphaMap,
          aoMap: cur.aoMap,
          aoMapIntensity: cur.aoMapIntensity,
          emissiveMap: cur.emissiveMap,
          lightMap: cur.lightMap,
          lightMapIntensity: cur.lightMapIntensity,
          envMap: cur.envMap,
          envMapIntensity: cur.envMapIntensity,
        });
        replacement.userData = { ...cur.userData };
        downgradedMap.set(cur, replacement);
        candidateDisposed.add(cur);
      }
      cur = replacement;
    }
    if (deduplicate && cur instanceof T.MeshStandardMaterial && !materialUsesTextures(cur)) {
      const sig = materialSignature(cur);
      const canonical = canonicalBySig.get(sig);
      if (!canonical) {
        canonicalBySig.set(sig, cur);
      } else if (canonical !== cur) {
        candidateDisposed.add(cur);
        uniqueDeduped.add(cur);
        cur = canonical;
      }
    }
    return cur;
  };

  root.traverse(node => {
    if (node.userData.studioOverlay || !(node instanceof T.Mesh)) return;
    const typed = node as T.Mesh;
    if (Array.isArray(typed.material)) {
      let changedCount = 0;
      const next = typed.material.map(m => {
        const swapped = transformMat(m);
        if (swapped !== m) changedCount++;
        return swapped;
      });
      if (changedCount > 0) typed.material = next;
    } else {
      const swapped = transformMat(typed.material);
      if (swapped !== typed.material) typed.material = swapped;
    }
  });

  disposeUnusedMaterials(root, candidateDisposed);
  return { downgraded: downgradedMap.size, deduplicated: uniqueDeduped.size };
}
