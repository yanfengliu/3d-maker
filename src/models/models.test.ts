import * as T from 'three'
import { afterAll, describe, expect, it } from 'vitest'
import { characterRig } from '../animation/rig'
import { inspectAsset } from '../capabilities/runtime'
import { listVariations } from '../data/recipe'
import { fastWorldBounds } from '../matrix-utils'
import { extraAssets } from './collections'
import { expansionMetaById } from './expansion/meta'
import { getExpansionAsset } from './expansion/registry'
import { buildModel } from './index'
import { DEFAULT_VARIATION_ID, findVariation } from './variations'

type PaintedMesh = T.Mesh<T.BufferGeometry, T.MeshStandardMaterial | T.MeshStandardMaterial[]>

function meshes(root: T.Object3D) {
  const result: PaintedMesh[] = []
  root.traverse(part => { if (part instanceof T.Mesh) result.push(part as PaintedMesh) })
  return result
}

function triangles(model: T.Group) {
  return meshes(model).reduce((sum, mesh) => {
    const count = mesh.geometry.index?.count ?? mesh.geometry.getAttribute('position').count
    return sum + count / 3
  }, 0)
}

const allModelVariants = listVariations()

describe('legacy omitted-quality recipe compatibility', () => {
  it('treats omitted quality identically to standard across core starters and every catalog category', () => {
    const seenCategories = new Set<string>()
    const sample = allModelVariants.filter((entry, idx) => {
      if (idx < 6) return true
      if (!seenCategories.has(entry.category)) {
        seenCategories.add(entry.category)
        return true
      }
      return false
    })
    expect(sample.length).toBeGreaterThanOrEqual(8)
    for (const { recipe } of sample) {
      const legacy = { ...recipe }
      delete legacy.quality
      expect(triangles(buildModel(legacy))).toBe(triangles(buildModel({ ...recipe, quality: 'standard' })))
    }
  })
})

describe.each(allModelVariants)('$key ($recipe.name)', ({ recipe, category, id }) => {
  let cachedNormal: T.Group | undefined
  let cachedSimple: T.Group | undefined
  let cachedStandard: T.Group | undefined
  let cachedHd: T.Group | undefined
  const getNormal = () => (cachedNormal ??= buildModel(recipe))
  const getSimple = () => (cachedSimple ??= buildModel({ ...recipe, scale: 1.25, proportion: 1.4, detail: false }))
  const getStandard = () => (cachedStandard ??= buildModel({ ...recipe, quality: 'standard', primary: '#ed5a19', accent: '#b6e623' }))
  const getHd = () => (recipe.quality === 'hd' ? getNormal() : (cachedHd ??= buildModel({ ...recipe, quality: 'hd' })))
  afterAll(() => {
    cachedNormal = undefined
    cachedSimple = undefined
    cachedStandard = undefined
    cachedHd = undefined
  })

  it('builds finite geometry that uses both requested paint colors', () => {
    const painted = getStandard()
    const colors = meshes(painted).flatMap(mesh => [mesh.material].flat().map(material => material.color.getHexString()))
    expect(colors).toEqual(expect.arrayContaining(['ed5a19', 'b6e623']))
    const hd = getNormal()
    const hdColors = meshes(hd).flatMap(mesh => [mesh.material].flat().map(material => material.color.getHexString()))
    expect(hdColors).toEqual(expect.arrayContaining([
      new T.Color(recipe.primary).getHexString(),
      new T.Color(recipe.accent).getHexString(),
    ]))
    const bounds = fastWorldBounds(hd)
    const size = bounds.getSize(new T.Vector3()).toArray()
    const scaleClass = expansionMetaById.get(recipe.template)?.scaleClass ?? 'studio'
    if (scaleClass === 'real-prop') {
      expect(size.every(v => Number.isFinite(v) && v >= 0.16 && v <= 2.2)).toBe(true)
      expect(Math.max(...size)).toBeGreaterThanOrEqual(0.34)
    } else {
      expect(size.every(v => Number.isFinite(v) && v > 0.5 && v < 5)).toBe(true)
    }
    expect(bounds.min.y).toBeGreaterThan(-0.025)
  })
  it('supports live dimensions and simplified geometry', () => {
    const normal = getNormal()
    const changed = getSimple()
    expect(changed.scale.toArray()).toEqual([1.75, 1.25, 1.25])
    function vertices(model: T.Group) {
      return meshes(model).reduce((count, mesh) => count + mesh.geometry.getAttribute('position').count, 0)
    }
    expect(vertices(changed)).toBeLessThan(vertices(normal))
    for (const clip of normal.animations) {
      for (const track of clip.tracks) {
        expect(changed.getObjectByName(T.PropertyBinding.parseTrackName(track.name).nodeName)).toBeDefined()
      }
    }
  })
  it('preserves the standard recipe format and all clip bindings across HD rebuilds', () => {
    const standard = getStandard()
    const hd = getHd()
    expect(triangles(hd)).toBeGreaterThan(triangles(standard) * 2)
    const bindings = (model: T.Group) => model.animations.map(clip => [clip.name, ...clip.tracks.map(track => track.name)])
    expect(bindings(hd)).toEqual(bindings(standard))
    for (const clip of hd.animations) {
      for (const track of clip.tracks) expect(hd.getObjectByName(T.PropertyBinding.parseTrackName(track.name).nodeName)).toBeDefined()
    }
  })
  it('plays every clip through the three.js mixer, targeting stable exportable properties', () => {
    const scene = getNormal()
    expect(scene.animations.length).toBeGreaterThan(0)
    for (const clip of scene.animations) {
      const mixer = new T.AnimationMixer(scene)
      const tracks = clip.tracks.map(track => {
        const { nodeName, propertyName } = T.PropertyBinding.parseTrackName(track.name)
        expect(['quaternion', 'position', 'scale']).toContain(propertyName)
        const node = scene.getObjectByName(nodeName)
        if (!node) throw new Error('Missing joint ' + nodeName)
        return { node, original: node.matrix.clone() }
      })
      scene.updateMatrixWorld(true)
      for (const tracked of tracks) tracked.original.copy(tracked.node.matrix)
      mixer.clipAction(clip).play()
      mixer.update(clip.duration * 0.193)
      scene.updateMatrixWorld(true)
      expect(tracks.some(({ node, original }) => !node.matrix.equals(original))).toBe(true)
      mixer.stopAllAction()
      scene.updateMatrixWorld(true)
    }
  })
  it('exposes valid capabilities whose rigged and detachable nodes exist at both detail levels', () => {
    const detailed = getNormal()
    const simple = getSimple()
    const caps = inspectAsset(detailed)
    const def = extraAssets.find(asset => asset.id === recipe.template) ?? getExpansionAsset(recipe.template)
    const variationDef = findVariation(recipe.template, recipe.variation)
    if (def) {
      const expectedRigged = [...new Set([...def.riggedParts.map(p => p.name), ...(variationDef?.riggedParts ?? []).map(p => p.name)])]
      const expectedDetachable = [...new Set([...(def.detachableParts ?? []).map(p => p.name), ...(variationDef?.detachableParts ?? []).map(p => p.name)])]
      expect(caps.riggedParts.map(p => p.name)).toEqual(expectedRigged)
      expect(caps.detachableParts.map(p => p.name)).toEqual(expectedDetachable)
      expect(caps.physics?.body).toBe(def.physicsBody)
    }
    expect(caps.source?.variation).toBe(id === DEFAULT_VARIATION_ID ? DEFAULT_VARIATION_ID : id)
    for (const part of caps.riggedParts) {
      expect(detailed.getObjectByName(part.name)).toBeDefined()
      expect(simple.getObjectByName(part.name)).toBeDefined()
    }
    for (const part of caps.detachableParts) {
      expect(detailed.getObjectByName(part.name)).toBeDefined()
      expect(simple.getObjectByName(part.name)).toBeDefined()
    }
  })
  if (category === 'Character') {
    it('deforms weighted suit vertices when the upper arm moves', () => {
      const scene = getNormal()
      expect(characterRig(scene)).not.toBeNull()
      const skin = scene.getObjectByName('Suit')
      if (!(skin instanceof T.SkinnedMesh)) throw new Error('Missing skinned suit')
      const armIndex = skin.skeleton.bones.findIndex(bone => bone.name === 'LeftArm')
      expect(armIndex).toBeGreaterThan(0)
      const geometry = skin.geometry as T.BufferGeometry
      const indices = geometry.getAttribute('skinIndex')
      const weights = geometry.getAttribute('skinWeight')
      let vertex = -1
      for (let i = 0; i < indices.count; i++) {
        // A sleeve can blend into the elbow. Exercise a vertex wholly on the upper arm.
        if (indices.getX(i) === armIndex && weights.getX(i) === 1) { vertex = i; break }
      }
      if (vertex < 0) throw new Error('Upper arm has no bound geometry')
      expect(weights.getX(vertex)).toBe(1)
      scene.updateMatrixWorld(true)
      const rest = skin.getVertexPosition(vertex, new T.Vector3())
      const bone = skin.skeleton.bones[armIndex]
      if (!bone) throw new Error('Missing upper arm')
      const prevZ = bone.rotation.z
      try {
        bone.rotation.z = 0.6
        scene.updateMatrixWorld(true)
        expect(rest.distanceTo(skin.getVertexPosition(vertex, new T.Vector3()))).toBeGreaterThan(0.01)
      } finally {
        bone.rotation.z = prevZ
        scene.updateMatrixWorld(true)
      }
    })
  }
})
