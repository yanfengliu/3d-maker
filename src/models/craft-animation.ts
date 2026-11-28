import * as T from 'three'
import { listMimicFollowers } from '../capabilities/rig-math'
import { createAssetController, inspectAsset } from '../capabilities/runtime'
import { isAxisAlignedMatrix } from '../matrix-utils'

export interface AnimationDetachment {
  kind: 'floating-clip' | 'lost-anchor-clip' | 'floating-rig' | 'lost-anchor-rig'
  source: string
  node: string
  at: number
  gap: number
  meshes: string[]
}

interface MeshEntry {
  obj: T.Mesh
  name: string
  box: T.Box3
  restBox: T.Box3
  invWorld: T.Matrix4
  restInvWorld: T.Matrix4
  sx: number; sy: number; sz: number
  restSx: number; restSy: number; restSz: number
}

const TOUCH_EPS = 0.04
const ANCHOR_GAP_LIMIT = 0.06
const GROUND_FLOAT_EPS = 0.04
const tmpCol = new T.Vector3()
const tmpToDst = new T.Matrix4()
const tmpBox = new T.Box3()

function isVisibleInTree(obj: T.Object3D): boolean {
  for (let cur: T.Object3D | null = obj; cur; cur = cur.parent) if (!cur.visible) return false
  return true
}

function hasSkinnedMesh(root: T.Object3D): boolean {
  let found = false
  root.traverse(obj => { if (obj instanceof T.SkinnedMesh) found = true })
  return found
}

function isDescendant(obj: T.Object3D, ancestor: T.Object3D): boolean {
  for (let cur: T.Object3D | null = obj; cur; cur = cur.parent) if (cur === ancestor) return true
  return false
}

function computeMeshWorldBox(mesh: T.Mesh, target: T.Box3): void {
  const geo = mesh.geometry
  if (!geo.boundingBox) geo.computeBoundingBox()
  if (geo.boundingBox && isAxisAlignedMatrix(mesh.matrixWorld)) {
    target.copy(geo.boundingBox).applyMatrix4(mesh.matrixWorld)
    return
  }
  target.setFromObject(mesh)
}

function refreshEntry(entry: MeshEntry): void {
  computeMeshWorldBox(entry.obj, entry.box)
  entry.invWorld.copy(entry.obj.matrixWorld).invert()
  entry.sx = tmpCol.setFromMatrixColumn(entry.obj.matrixWorld, 0).length() || 1
  entry.sy = tmpCol.setFromMatrixColumn(entry.obj.matrixWorld, 1).length() || 1
  entry.sz = tmpCol.setFromMatrixColumn(entry.obj.matrixWorld, 2).length() || 1
}

function collectRigidMeshes(root: T.Object3D): MeshEntry[] {
  root.updateMatrixWorld(true)
  const out: MeshEntry[] = []
  let idx = 0
  root.traverse(obj => {
    if (!(obj instanceof T.Mesh) || obj instanceof T.SkinnedMesh || !isVisibleInTree(obj)) return
    const typed = obj as T.Mesh
    const box = new T.Box3()
    computeMeshWorldBox(typed, box)
    if (box.isEmpty()) return
    const invWorld = typed.matrixWorld.clone().invert()
    const sx = tmpCol.setFromMatrixColumn(typed.matrixWorld, 0).length() || 1
    const sy = tmpCol.setFromMatrixColumn(typed.matrixWorld, 1).length() || 1
    const sz = tmpCol.setFromMatrixColumn(typed.matrixWorld, 2).length() || 1
    const parentName = typed.parent?.name ? `${typed.parent.name}/` : ''
    const label = `${parentName}${typed.name || `Mesh#${String(idx++)}`}`
    out.push({
      obj: typed, name: label, box, restBox: box.clone(),
      invWorld, restInvWorld: invWorld.clone(),
      sx, sy, sz, restSx: sx, restSy: sy, restSz: sz,
    })
  })
  return out
}

function boxesTouch(a: T.Box3, b: T.Box3, eps: number): boolean {
  return a.min.x - eps <= b.max.x && a.max.x + eps >= b.min.x
    && a.min.y - eps <= b.max.y && a.max.y + eps >= b.min.y
    && a.min.z - eps <= b.max.z && a.max.z + eps >= b.min.z
}

function boxGap(a: T.Box3, b: T.Box3): number {
  const dx = Math.max(0, a.min.x - b.max.x, b.min.x - a.max.x)
  const dy = Math.max(0, a.min.y - b.max.y, b.min.y - a.max.y)
  const dz = Math.max(0, a.min.z - b.max.z, b.min.z - a.max.z)
  return Math.hypot(dx, dy, dz)
}

function projectedLocalTouch(src: MeshEntry, dst: MeshEntry, eps: number): boolean {
  const sBox = src.obj.geometry.boundingBox
  const dBox = dst.obj.geometry.boundingBox
  if (!sBox || !dBox) return true
  tmpToDst.multiplyMatrices(dst.invWorld, src.obj.matrixWorld)
  tmpBox.copy(sBox).applyMatrix4(tmpToDst)
  return tmpBox.min.x - eps / dst.sx <= dBox.max.x && tmpBox.max.x + eps / dst.sx >= dBox.min.x
    && tmpBox.min.y - eps / dst.sy <= dBox.max.y && tmpBox.max.y + eps / dst.sy >= dBox.min.y
    && tmpBox.min.z - eps / dst.sz <= dBox.max.z && tmpBox.max.z + eps / dst.sz >= dBox.min.z
}

function localBoxesTouch(a: MeshEntry, b: MeshEntry, eps: number): boolean {
  return boxesTouch(a.box, b.box, eps) && projectedLocalTouch(a, b, eps) && projectedLocalTouch(b, a, eps)
}

function findRoot(parent: Int32Array, i: number): number {
  let cur = i
  while (parent[cur] !== cur) {
    const next = parent[cur]
    if (next === undefined) break
    cur = next
  }
  for (let walk = i; walk !== cur;) {
    const next = parent[walk]
    parent[walk] = cur
    if (next === undefined) break
    walk = next
  }
  return cur
}

function unionRoots(parent: Int32Array, i: number, j: number): void {
  const ra = findRoot(parent, i), rb = findRoot(parent, j)
  if (ra !== rb) parent[ra] = rb
}

function extractFloating(filtered: readonly MeshEntry[], parent: Int32Array, overallMinY: number): string[][] {
  const comps = new Map<number, MeshEntry[]>()
  for (let i = 0; i < filtered.length; i++) {
    const rec = filtered[i]
    if (!rec) continue
    const r = findRoot(parent, i)
    const list = comps.get(r)
    if (list) list.push(rec)
    else comps.set(r, [rec])
  }
  if (comps.size <= 1) return []
  let bestRoot = -1, bestCount = -1
  for (const [rootId, list] of comps) {
    if (list.length > bestCount) { bestCount = list.length; bestRoot = rootId }
  }
  const floating: string[][] = []
  for (const [rootId, list] of comps) {
    if (rootId === bestRoot) continue
    let minY = Infinity
    for (const rec of list) if (rec.box.min.y < minY) minY = rec.box.min.y
    if (minY > overallMinY + GROUND_FLOAT_EPS) floating.push(list.map(r => r.name))
  }
  return floating
}

function buildRestTouchTable(recs: readonly MeshEntry[]): Uint8Array {
  const n = recs.length
  const table = new Uint8Array(n * n)
  for (let i = 0; i < n; i++) {
    const a = recs[i]
    if (!a) continue
    for (let j = i + 1; j < n; j++) {
      const b = recs[j]
      if (b && localBoxesTouch(a, b, TOUCH_EPS)) { table[i * n + j] = 1; table[j * n + i] = 1 }
    }
  }
  return table
}

function collectFloatingObjsAtRest(recs: readonly MeshEntry[], restTouch: Uint8Array): Set<T.Object3D> {
  const n = recs.length
  if (n <= 1) return new Set()
  const parent = new Int32Array(n)
  for (let i = 0; i < n; i++) parent[i] = i
  let minY = Infinity
  for (let i = 0; i < n; i++) {
    const a = recs[i]
    if (!a) continue
    if (a.box.min.y < minY) minY = a.box.min.y
    for (let j = i + 1; j < n; j++) if (restTouch[i * n + j]) unionRoots(parent, i, j)
  }
  const names = new Set(extractFloating(recs, parent, minY).flat())
  const objs = new Set<T.Object3D>()
  for (const r of recs) if (names.has(r.name)) objs.add(r.obj)
  return objs
}

interface IncrementalFloatContext {
  filtered: readonly MeshEntry[]
  movingIndices: readonly number[]
  baseParent: Int32Array
  workParent: Int32Array
  stationaryMinY: number
}

function buildIncrementalFloatContext(
  allRecs: readonly MeshEntry[],
  restFloatObjs: ReadonlySet<T.Object3D>,
  restTouch: Uint8Array,
  movingRoots: readonly T.Object3D[],
): IncrementalFloatContext {
  const totalN = allRecs.length
  const filtered: MeshEntry[] = []
  const origIdx: number[] = []
  const isMoving: boolean[] = []
  const movingIndices: number[] = []
  let stationaryMinY = Infinity
  for (let i = 0; i < totalN; i++) {
    const r = allRecs[i]
    if (!r || restFloatObjs.has(r.obj)) continue
    const fi = filtered.length
    filtered.push(r)
    origIdx.push(i)
    const moves = movingRoots.some(mr => isDescendant(r.obj, mr))
    isMoving.push(moves)
    if (moves) movingIndices.push(fi)
    else if (r.restBox.min.y < stationaryMinY) stationaryMinY = r.restBox.min.y
  }
  const n = filtered.length
  const baseParent = new Int32Array(n)
  for (let i = 0; i < n; i++) baseParent[i] = i
  for (let i = 0; i < n; i++) {
    if (isMoving[i]) continue
    const oi = origIdx[i] ?? 0
    for (let j = i + 1; j < n; j++) {
      if (!isMoving[j] && restTouch[oi * totalN + (origIdx[j] ?? 0)]) unionRoots(baseParent, i, j)
    }
  }
  return { filtered, movingIndices, baseParent, workParent: new Int32Array(n), stationaryMinY }
}

function findFloatingIncremental(ctx: IncrementalFloatContext): string[][] {
  const { filtered, movingIndices, baseParent, workParent } = ctx
  const n = filtered.length
  if (n <= 1) return []
  workParent.set(baseParent)
  let minY = ctx.stationaryMinY
  for (const i of movingIndices) {
    const a = filtered[i]
    if (!a) continue
    if (a.box.min.y < minY) minY = a.box.min.y
    for (let j = 0; j < n; j++) {
      const b = filtered[j]
      if (i !== j && b && localBoxesTouch(a, b, TOUCH_EPS)) unionRoots(workParent, i, j)
    }
  }
  return extractFloating(filtered, workParent, minY)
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
  movingEntries?: readonly MeshEntry[],
): void {
  for (const [obj, tr] of snap) {
    obj.position.copy(tr.p); obj.quaternion.copy(tr.q); obj.scale.copy(tr.s)
  }
  root.updateMatrixWorld(true)
  if (movingEntries) {
    for (const e of movingEntries) {
      e.box.copy(e.restBox); e.invWorld.copy(e.restInvWorld)
      e.sx = e.restSx; e.sy = e.restSy; e.sz = e.restSz
    }
  }
}

interface AnchorBinding { subEntries: readonly MeshEntry[]; extEntries: readonly MeshEntry[] }

function buildRestAnchors(
  root: T.Object3D,
  restRecs: readonly MeshEntry[],
  restTouch: Uint8Array,
  nodeNames: Iterable<string>,
): Map<string, AnchorBinding> {
  const n = restRecs.length
  const map = new Map<string, AnchorBinding>()
  for (const nodeName of nodeNames) {
    const node = root.getObjectByName(nodeName)
    if (!node || node instanceof T.Bone) continue
    const subIdx: number[] = [], extIdx: number[] = []
    for (let i = 0; i < n; i++) {
      const r = restRecs[i]
      if (!r) continue
      if (isDescendant(r.obj, node)) subIdx.push(i)
      else extIdx.push(i)
    }
    if (!subIdx.length || !extIdx.length) continue
    const anchorSet = new Set<MeshEntry>()
    for (const si of subIdx) {
      for (const ei of extIdx) {
        if (restTouch[si * n + ei]) {
          const ext = restRecs[ei]
          if (ext) anchorSet.add(ext)
        }
      }
    }
    if (anchorSet.size > 0) {
      map.set(nodeName, {
        subEntries: subIdx.map(i => restRecs[i]).filter((x): x is MeshEntry => Boolean(x)),
        extEntries: [...anchorSet],
      })
    }
  }
  return map
}

function minAnchorGap(info: AnchorBinding): number {
  let best = Infinity
  for (const s of info.subEntries) {
    for (const e of info.extEntries) {
      const g = boxGap(s.box, e.box)
      if (g < best) best = g
      if (best === 0) return 0
    }
  }
  return best
}

function collectMoving(root: T.Object3D, restRecs: readonly MeshEntry[], names: Iterable<string>) {
  const movingRoots: T.Object3D[] = []
  for (const name of names) {
    const node = root.getObjectByName(name)
    if (node) movingRoots.push(node)
  }
  const movingEntries = movingRoots.length
    ? restRecs.filter(r => movingRoots.some(mr => isDescendant(r.obj, mr)))
    : []
  return { movingRoots, movingEntries }
}

/**
 * Steps every authored AnimationClip and interactive riggedPart through its full range of motion
 * and flags any rigid component that detaches into mid-air or breaks away from its rest anchors.
 */
export function findAnimationDetachments(root: T.Object3D): AnimationDetachment[] {
  if (hasSkinnedMesh(root)) return []
  const snap = snapshotTransforms(root)
  const restRecs = collectRigidMeshes(root)
  if (restRecs.length <= 1) return []
  const restTouch = buildRestTouchTable(restRecs)
  const restFloatObjs = collectFloatingObjsAtRest(restRecs, restTouch)
  const issues: AnimationDetachment[] = []

  try {
    for (const clip of root.animations) {
      if (!clip.tracks.length || clip.duration <= 0) continue
      const trackNodes = new Set<string>()
      const sampleTimes = new Set<number>()
      for (let k = 1; k <= 9; k++) sampleTimes.add((k / 10) * clip.duration)
      for (const tr of clip.tracks) {
        const name = tr.name.split('.')[0]
        if (name) trackNodes.add(name)
        for (const tm of tr.times) if (tm > 1e-4 && tm < clip.duration - 1e-4) sampleTimes.add(tm)
      }
      const anchors = buildRestAnchors(root, restRecs, restTouch, trackNodes)
      const { movingRoots, movingEntries } = collectMoving(root, restRecs, trackNodes)
      const floatCtx = buildIncrementalFloatContext(restRecs, restFloatObjs, restTouch, movingRoots)
      const mixer = new T.AnimationMixer(root)
      mixer.clipAction(clip).play()
      let clipFloatFound = false
      const anchorReported = new Set<string>()
      for (const t of [...sampleTimes].sort((a, b) => a - b)) {
        mixer.setTime(t)
        for (const mr of movingRoots) mr.updateMatrixWorld(true)
        for (const entry of movingEntries) refreshEntry(entry)
        if (!clipFloatFound) {
          const fl = findFloatingIncremental(floatCtx)
          if (fl.length > 0) {
            clipFloatFound = true
            issues.push({
              kind: 'floating-clip', source: clip.name, node: fl[0]?.[0] ?? clip.name,
              at: Math.round(t * 100) / 100, gap: TOUCH_EPS, meshes: (fl[0] ?? []).slice(0, 4),
            })
          }
        }
        for (const [nodeName, info] of anchors) {
          if (anchorReported.has(nodeName)) continue
          const gap = minAnchorGap(info)
          if (gap > ANCHOR_GAP_LIMIT) {
            anchorReported.add(nodeName)
            issues.push({
              kind: 'lost-anchor-clip', source: clip.name, node: nodeName,
              at: Math.round(t * 100) / 100, gap: Math.round(gap * 1000) / 1000, meshes: [nodeName],
            })
          }
        }
      }
      mixer.stopAllAction()
      mixer.uncacheRoot(root)
      restoreTransforms(root, snap, movingEntries)
    }

    const caps = inspectAsset(root)
    if (caps.riggedParts.length > 0) {
      const rigAnchors = buildRestAnchors(root, restRecs, restTouch, caps.riggedParts.map(p => p.name))
      const ctrl = createAssetController(root)
      try {
        for (const part of caps.riggedParts) {
          if (part.mimic) continue
          const affectedNames = [part.name, ...listMimicFollowers(caps.riggedParts, part.name)]
          const { movingRoots, movingEntries } = collectMoving(root, restRecs, affectedNames)
          const floatCtx = buildIncrementalFloatContext(restRecs, restFloatObjs, restTouch, movingRoots)
          const [lo, hi] = part.range
          let rigFloatFound = false, rigAnchorFound = false
          for (const frac of [0.25, 0.5, 0.75, 1.0]) {
            const val = lo + (hi - lo) * frac
            ctrl.setPart(part.name, val)
            for (const mr of movingRoots) mr.updateMatrixWorld(true)
            for (const entry of movingEntries) refreshEntry(entry)
            if (!rigFloatFound) {
              const fl = findFloatingIncremental(floatCtx)
              if (fl.length > 0) {
                rigFloatFound = true
                issues.push({
                  kind: 'floating-rig', source: part.name, node: part.name,
                  at: Math.round(val * 100) / 100, gap: TOUCH_EPS, meshes: (fl[0] ?? []).slice(0, 4),
                })
              }
            }
            const info = rigAnchors.get(part.name)
            if (info && !rigAnchorFound) {
              const gap = minAnchorGap(info)
              if (gap > ANCHOR_GAP_LIMIT) {
                rigAnchorFound = true
                issues.push({
                  kind: 'lost-anchor-rig', source: part.name, node: part.name,
                  at: Math.round(val * 100) / 100, gap: Math.round(gap * 1000) / 1000, meshes: [part.name],
                })
              }
            }
          }
          ctrl.closePart(part.name)
          restoreTransforms(root, snap, movingEntries)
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
