import * as T from 'three'
import { listMimicFollowers } from '../capabilities/rig-math'
import { createAssetController, inspectAsset } from '../capabilities/runtime'
import { isAxisAlignedMatrix } from '../matrix-utils'

export interface MidMotionSolidCollision {
  kind: 'clip-collision' | 'rig-collision'
  source: string
  part: string
  at: number
  meshA: string
  meshB: string
  overlapDelta: number
  deltaContainment: number
}

interface RigidSolid {
  obj: T.Mesh
  label: string
  localBox: T.Box3
  tris: Float32Array
  vol: number
  restBox: T.Box3
  restInv: T.Matrix4
  box: T.Box3
  inv: T.Matrix4
}

const SAMPLE_GRID = 4
const SAMPLES = SAMPLE_GRID * SAMPLE_GRID * SAMPLE_GRID
const MIN_MESH_VOL = 0.0025
const MIN_OVERLAP_DELTA = 0.002
const MIN_DELTA_CONTAINMENT = 0.32
const RX = 0.713
const RY = 0.517
const RZ = 0.473

const tmpA = new T.Vector3()
const tmpB = new T.Vector3()
const tmpC = new T.Vector3()
const tmpLp = new T.Vector3()
const tmpPt = new T.Vector3()
const tmpCross = new T.Vector3()

function isVisibleInTree(obj: T.Object3D): boolean {
  let cur: T.Object3D | null = obj
  while (cur) {
    if (!cur.visible) return false
    cur = cur.parent
  }
  return true
}

function hasSkinnedMesh(root: T.Object3D): boolean {
  let found = false
  root.traverse(obj => {
    if (obj instanceof T.SkinnedMesh) found = true
  })
  return found
}

function isOpaqueMaterial(material: unknown): boolean {
  const mats: unknown[] = Array.isArray(material) ? material : [material]
  return mats.length > 0 && mats.every(
    mat => mat instanceof T.Material && !mat.transparent && mat.opacity >= 0.99,
  )
}

function extractFlatTriangles(geo: T.BufferGeometry): Float32Array {
  const pos = geo.getAttribute('position') as T.BufferAttribute | undefined
  if (!pos || pos.count < 3) return new Float32Array(0)
  const idx = geo.index
  const tris = Math.floor((idx ? idx.count : pos.count) / 3)
  const out = new Float32Array(tris * 9)
  for (let t = 0; t < tris; t++) {
    const i0 = idx ? idx.getX(t * 3) : t * 3
    const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1
    const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2
    const o = t * 9
    out[o] = pos.getX(i0); out[o + 1] = pos.getY(i0); out[o + 2] = pos.getZ(i0)
    out[o + 3] = pos.getX(i1); out[o + 4] = pos.getY(i1); out[o + 5] = pos.getZ(i1)
    out[o + 6] = pos.getX(i2); out[o + 7] = pos.getY(i2); out[o + 8] = pos.getZ(i2)
  }
  return out
}

function signedMeshVolume(tris: Float32Array, matrixWorld: T.Matrix4): number {
  let volume6 = 0
  for (let o = 0; o < tris.length; o += 9) {
    tmpA.set(tris[o] ?? 0, tris[o + 1] ?? 0, tris[o + 2] ?? 0).applyMatrix4(matrixWorld)
    tmpB.set(tris[o + 3] ?? 0, tris[o + 4] ?? 0, tris[o + 5] ?? 0).applyMatrix4(matrixWorld)
    tmpC.set(tris[o + 6] ?? 0, tris[o + 7] ?? 0, tris[o + 8] ?? 0).applyMatrix4(matrixWorld)
    tmpCross.crossVectors(tmpB, tmpC)
    volume6 += tmpA.dot(tmpCross)
  }
  return Math.abs(volume6) / 6
}

function pointInsideLocalMesh(
  worldPt: T.Vector3,
  invMatrix: T.Matrix4,
  solid: RigidSolid,
): boolean {
  tmpLp.copy(worldPt).applyMatrix4(invMatrix)
  const lb = solid.localBox
  if (
    tmpLp.x < lb.min.x - 1e-5 || tmpLp.x > lb.max.x + 1e-5
    || tmpLp.y < lb.min.y - 1e-5 || tmpLp.y > lb.max.y + 1e-5
    || tmpLp.z < lb.min.z - 1e-5 || tmpLp.z > lb.max.z + 1e-5
  ) {
    return false
  }
  const px = tmpLp.x, py = tmpLp.y, pz = tmpLp.z
  const tris = solid.tris
  let hits = 0
  for (let o = 0; o < tris.length; o += 9) {
    const ax = tris[o] ?? 0, ay = tris[o + 1] ?? 0, az = tris[o + 2] ?? 0
    const e1x = (tris[o + 3] ?? 0) - ax, e1y = (tris[o + 4] ?? 0) - ay, e1z = (tris[o + 5] ?? 0) - az
    const e2x = (tris[o + 6] ?? 0) - ax, e2y = (tris[o + 7] ?? 0) - ay, e2z = (tris[o + 8] ?? 0) - az
    const hx = RY * e2z - RZ * e2y
    const hy = RZ * e2x - RX * e2z
    const hz = RX * e2y - RY * e2x
    const det = e1x * hx + e1y * hy + e1z * hz
    if (Math.abs(det) < 1e-8) continue
    const f = 1 / det
    const sx = px - ax, sy = py - ay, sz = pz - az
    const u = f * (sx * hx + sy * hy + sz * hz)
    if (u < 0 || u > 1) continue
    const qx = sy * e1z - sz * e1y
    const qy = sz * e1x - sx * e1z
    const qz = sx * e1y - sy * e1x
    const v = f * (RX * qx + RY * qy + RZ * qz)
    if (v < 0 || u + v > 1) continue
    if (f * (e2x * qx + e2y * qy + e2z * qz) > 1e-5) hits++
  }
  return (hits & 1) === 1
}

function overlapVolume(
  boxA: T.Box3,
  invA: T.Matrix4,
  solidA: RigidSolid,
  boxB: T.Box3,
  invB: T.Matrix4,
  solidB: RigidSolid,
  minVol: number,
  minBoxGate: number,
): number {
  const ix0 = Math.max(boxA.min.x, boxB.min.x)
  const ix1 = Math.min(boxA.max.x, boxB.max.x)
  const iy0 = Math.max(boxA.min.y, boxB.min.y)
  const iy1 = Math.min(boxA.max.y, boxB.max.y)
  const iz0 = Math.max(boxA.min.z, boxB.min.z)
  const iz1 = Math.min(boxA.max.z, boxB.max.z)
  if (ix1 <= ix0 || iy1 <= iy0 || iz1 <= iz0) return 0
  const ivBox = (ix1 - ix0) * (iy1 - iy0) * (iz1 - iz0)
  if (ivBox < minBoxGate) return 0
  let insideBoth = 0
  for (let gx = 0; gx < SAMPLE_GRID; gx++) {
    const sx = ix0 + ((ix1 - ix0) * (gx + 0.5)) / SAMPLE_GRID
    for (let gy = 0; gy < SAMPLE_GRID; gy++) {
      const sy = iy0 + ((iy1 - iy0) * (gy + 0.5)) / SAMPLE_GRID
      for (let gz = 0; gz < SAMPLE_GRID; gz++) {
        const sz = iz0 + ((iz1 - iz0) * (gz + 0.5)) / SAMPLE_GRID
        tmpPt.set(sx, sy, sz)
        if (
          pointInsideLocalMesh(tmpPt, invA, solidA)
          && pointInsideLocalMesh(tmpPt, invB, solidB)
        ) {
          insideBoth++
        }
      }
    }
  }
  return Math.min(minVol, (insideBoth / SAMPLES) * ivBox)
}

function computeSolidBox(mesh: T.Mesh, localBox: T.Box3, target: T.Box3): void {
  if (isAxisAlignedMatrix(mesh.matrixWorld)) {
    target.copy(localBox).applyMatrix4(mesh.matrixWorld)
    return
  }
  target.setFromObject(mesh)
}

function collectSolids(root: T.Object3D): RigidSolid[] {
  root.updateMatrixWorld(true)
  const solids: RigidSolid[] = []
  let idx = 0
  root.traverse(obj => {
    if (!(obj instanceof T.Mesh) || obj instanceof T.SkinnedMesh || !isVisibleInTree(obj)) return
    const mesh = obj as T.Mesh
    if (!isOpaqueMaterial(mesh.material)) return
    const geo = mesh.geometry
    const tris = extractFlatTriangles(geo)
    if (!tris.length) return
    const vol = signedMeshVolume(tris, mesh.matrixWorld)
    if (vol < MIN_MESH_VOL) return
    if (!geo.boundingBox) geo.computeBoundingBox()
    const localBox = geo.boundingBox ? geo.boundingBox.clone() : new T.Box3().setFromObject(mesh)
    const restBox = new T.Box3()
    computeSolidBox(mesh, localBox, restBox)
    if (restBox.isEmpty()) return
    const restInv = mesh.matrixWorld.clone().invert()
    const parentName = mesh.parent?.name ? `${mesh.parent.name}/` : ''
    const label = `${parentName}${mesh.name || `Mesh#${String(idx)}`}`
    idx++
    solids.push({
      obj: mesh,
      label,
      localBox,
      tris,
      vol,
      restBox,
      restInv,
      box: restBox.clone(),
      inv: restInv.clone(),
    })
  })
  return solids
}

function updateMovingSolids(
  movingRoots: readonly T.Object3D[],
  solids: readonly RigidSolid[],
  movingIndices: readonly number[],
): void {
  for (const mr of movingRoots) mr.updateMatrixWorld(true)
  for (const idx of movingIndices) {
    const s = solids[idx]
    if (!s) continue
    computeSolidBox(s.obj, s.localBox, s.box)
    s.inv.copy(s.obj.matrixWorld).invert()
  }
}

function resetMovingSolids(solids: readonly RigidSolid[], movingIndices: readonly number[]): void {
  for (const idx of movingIndices) {
    const s = solids[idx]
    if (!s) continue
    s.box.copy(s.restBox)
    s.inv.copy(s.restInv)
  }
}

function snapshotTransforms(root: T.Object3D): Map<T.Object3D, { p: T.Vector3; q: T.Quaternion; s: T.Vector3 }> {
  const snap = new Map<T.Object3D, { p: T.Vector3; q: T.Quaternion; s: T.Vector3 }>()
  root.traverse(obj => {
    snap.set(obj, { p: obj.position.clone(), q: obj.quaternion.clone(), s: obj.scale.clone() })
  })
  return snap
}

function restoreTransforms(
  root: T.Object3D,
  snap: ReadonlyMap<T.Object3D, { p: T.Vector3; q: T.Quaternion; s: T.Vector3 }>,
): void {
  for (const [obj, tr] of snap) {
    obj.position.copy(tr.p)
    obj.quaternion.copy(tr.q)
    obj.scale.copy(tr.s)
  }
  root.updateMatrixWorld(true)
}

function resolveOwner(obj: T.Object3D, targets: ReadonlySet<string>): string | null {
  let cur: T.Object3D | null = obj
  while (cur) {
    if (cur.name && targets.has(cur.name)) return cur.name
    cur = cur.parent
  }
  return null
}

function scanPose(
  solids: readonly RigidSolid[],
  owners: readonly (string | null)[],
  movingIndices: readonly number[],
  restOvCache: Map<string, number>,
  kind: MidMotionSolidCollision['kind'],
  source: string,
  at: number,
  currentWorst: MidMotionSolidCollision | null,
): MidMotionSolidCollision | null {
  let worst = currentWorst
  const n = solids.length
  for (const i of movingIndices) {
    const a = solids[i]
    const oa = owners[i]
    if (!a || !oa) continue
    for (let j = 0; j < n; j++) {
      const b = solids[j]
      const ob = owners[j]
      if (!b || oa === ob) continue
      // Avoid testing moving-vs-moving pairs twice.
      if (ob !== null && j < i) continue
      const minVol = Math.min(a.vol, b.vol)
      const gate = Math.max(MIN_OVERLAP_DELTA, minVol * MIN_DELTA_CONTAINMENT)
      const ov = overlapVolume(a.box, a.inv, a, b.box, b.inv, b, minVol, gate)
      if (ov < gate) continue

      const lo = i < j ? i : j
      const hi = i < j ? j : i
      const key = `${String(lo)}:${String(hi)}`
      let restOv = restOvCache.get(key)
      if (restOv === undefined) {
        restOv = overlapVolume(a.restBox, a.restInv, a, b.restBox, b.restInv, b, minVol, 1e-6)
        restOvCache.set(key, restOv)
      }
      const delta = ov - restOv
      const frac = delta / Math.max(1e-6, minVol)
      if (delta < MIN_OVERLAP_DELTA || frac < MIN_DELTA_CONTAINMENT) continue
      if (!worst || frac > worst.deltaContainment || (frac === worst.deltaContainment && delta > worst.overlapDelta)) {
        const first = i < j ? a : b
        const second = i < j ? b : a
        worst = {
          kind,
          source,
          part: oa,
          at: Math.round(at * 100) / 100,
          meshA: first.label,
          meshB: second.label,
          overlapDelta: Math.round(delta * 10000) / 10000,
          deltaContainment: Math.round(frac * 1000) / 1000,
        }
      }
    }
  }
  return worst
}

/**
 * Steps every rotating AnimationClip track and every rotating riggedPart slider through
 * its range of motion and flags rigid solids that plunge deeply into another solid body.
 */
export function findMidMotionSolidCollisions(root: T.Object3D): MidMotionSolidCollision[] {
  if (hasSkinnedMesh(root)) return []
  const snap = snapshotTransforms(root)
  const solids = collectSolids(root)
  if (solids.length <= 1) return []
  const restOvCache = new Map<string, number>()
  const issues: MidMotionSolidCollision[] = []

  try {
    for (const clip of root.animations) {
      if (!clip.tracks.length || clip.duration <= 0) continue
      const rotatingTargets = new Set<string>()
      const allTrackTargets = new Set<string>()
      const sampleTimes = new Set<number>()
      for (let k = 1; k <= 9; k++) sampleTimes.add((k / 10) * clip.duration)
      for (const tr of clip.tracks) {
        const nodeName = tr.name.split('.')[0]
        if (nodeName) allTrackTargets.add(nodeName)
        if (!tr.name.includes('rotation') && !tr.name.includes('quaternion')) continue
        if (nodeName) rotatingTargets.add(nodeName)
        for (const tm of tr.times) {
          if (tm > 1e-4 && tm < clip.duration - 1e-4) sampleTimes.add(tm)
        }
      }
      if (rotatingTargets.size === 0) continue
      const owners = solids.map(s => resolveOwner(s.obj, rotatingTargets))
      const rotatingIndices: number[] = []
      const movingIndices: number[] = []
      for (let i = 0; i < solids.length; i++) {
        if (owners[i] !== null) rotatingIndices.push(i)
        const s = solids[i]
        if (s && resolveOwner(s.obj, allTrackTargets) !== null) movingIndices.push(i)
      }
      if (!rotatingIndices.length) continue
      const movingRoots: T.Object3D[] = []
      for (const name of allTrackTargets) {
        const node = root.getObjectByName(name)
        if (node) movingRoots.push(node)
      }

      let worst: MidMotionSolidCollision | null = null
      const mixer = new T.AnimationMixer(root)
      mixer.clipAction(clip).play()
      for (const t of [...sampleTimes].sort((a, b) => a - b)) {
        mixer.setTime(t)
        updateMovingSolids(movingRoots, solids, movingIndices)
        worst = scanPose(solids, owners, rotatingIndices, restOvCache, 'clip-collision', clip.name, t, worst)
      }
      mixer.stopAllAction()
      mixer.uncacheRoot(root)
      restoreTransforms(root, snap)
      resetMovingSolids(solids, movingIndices)
      if (worst) issues.push(worst)
    }

    const caps = inspectAsset(root)
    const rotatingParts = caps.riggedParts.filter(p => p.type === 'rotate' && !p.mimic)
    if (rotatingParts.length > 0) {
      const ctrl = createAssetController(root)
      try {
        for (const part of rotatingParts) {
          const targetSet = new Set([part.name])
          const affectedSet = new Set([part.name, ...listMimicFollowers(caps.riggedParts, part.name)])
          const owners = solids.map(s => resolveOwner(s.obj, targetSet))
          const rotatingIndices: number[] = []
          const movingIndices: number[] = []
          for (let i = 0; i < solids.length; i++) {
            if (owners[i] !== null) rotatingIndices.push(i)
            const s = solids[i]
            if (s && resolveOwner(s.obj, affectedSet) !== null) movingIndices.push(i)
          }
          if (!rotatingIndices.length) continue
          const movingRoots: T.Object3D[] = []
          for (const name of affectedSet) {
            const node = root.getObjectByName(name)
            if (node) movingRoots.push(node)
          }

          let worst: MidMotionSolidCollision | null = null
          const [lo, hi] = part.range
          for (const frac of [0, 0.25, 0.5, 0.75, 1]) {
            const val = lo + (hi - lo) * frac
            if (Math.abs(val) < 1e-4) continue
            ctrl.setPart(part.name, val)
            updateMovingSolids(movingRoots, solids, movingIndices)
            worst = scanPose(solids, owners, rotatingIndices, restOvCache, 'rig-collision', part.name, val, worst)
          }
          ctrl.closePart(part.name)
          restoreTransforms(root, snap)
          resetMovingSolids(solids, movingIndices)
          if (worst) issues.push(worst)
        }
      } finally {
        ctrl.dispose()
      }
    }
  } finally {
    restoreTransforms(root, snap)
  }

  return issues
}
