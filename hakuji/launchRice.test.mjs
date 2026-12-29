import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createArena } from './arena.js'
import { doors } from './liftSilo.js'
import { rig } from './modelParts.js'
import { createFieldFilm } from './fieldFilm.js'
import {
  paddy,
  launchEnd,
  fieldEnd,
  shutters,
  release,
  sealTime,
  unsealTime,
} from './launchMotion.js'

test('発進田の列が端まで続き、ハッチと水と根元が一緒に動く', (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const scene = new T.Scene()
  const arena = createArena(scene, { launch: true, storm: 1 })
  const frame = rig(null, '発進田')
  frame.root.position.z = 20
  scene.add(frame.root)
  const open = doors({ ...frame, arena, lamp() {} })
  const leaves = []
  scene.traverse((o) => {
    if (o.name === '発進ハッチ／稲株') leaves.push(o)
  })
  assert.equal(leaves.length, 2)
  const m = new T.Matrix4()
  const rows = new Set()
  const around = scene.getObjectByName('発進田／稲株')
  for (const bed of [around, ...leaves]) {
    assert.equal(bed.count, bed.instanceMatrix.count)
    assert.ok(bed.receiveShadow)
    assert.equal(bed.material, around.material)
    for (let i = 0; i < bed.count; i++) {
      bed.getMatrixAt(i, m)
      const x = m.elements[12],
        z = m.elements[14] - (bed === around ? 20 : 0)
      assert.ok(Math.abs(x) < 10.4 && z + 20 < 28.69)
      assert.equal(Math.abs(x) < 5 && Math.abs(z) < 5, bed !== around)
      const id = Math.floor(x * 3) + ',' + Math.floor(z * 3.6)
      assert.ok(!rows.has(id))
      rows.add(id)
    }
  }
  assert.equal(rows.size, 62 * 77)
  for (const time of [
    0,
    paddy.down,
    2.4,
    fieldEnd,
    release,
    paddy.shut,
    launchEnd,
  ]) {
    open(time)
    for (const bed of leaves) {
      const water = bed.parent.children.find((o) => o.material === arena.water)
      assert.ok(water)
      assert.equal(water.position.y, 0)
      assert.equal(Math.abs(bed.parent.position.x), arena.travel.value)
      const lowered = time >= paddy.down && time <= paddy.shut
      assert.equal(bed.parent.position.y + 0, lowered ? -paddy.depth : 0)
      if (time <= paddy.down || time >= paddy.shut) {
        assert.equal(arena.travel.value, 0)
        assert.ok(bed.parent.visible)
      }
      if (time === fieldEnd || time === release)
        assert.ok(arena.travel.value >= 5)
    }
  }
  assert.equal(arena.travel.value, 0)
  assert.equal(arena.seamLight.value, 0)
})

test('三層の隔壁は上から前後、左右、前後に開き、白磁の通過後に下から閉じる', () => {
  const frame = rig(null, '発進口')
  const arena = {
    water: new T.MeshBasicMaterial(),
    plant() {},
    travel: {},
    seamLight: {},
  }
  const move = doors({ ...frame, arena, lamp() {} })
  frame.done()
  const gates = [1, 2, 3].map((i) =>
    frame.root.getObjectByName('発進口／第' + i + '隔壁'),
  )
  const v = new T.Vector3()
  const bounds = gates.map((g) => new T.Box3().setFromObject(g, true))
  move(paddy.down)
  const tray = frame.root.getObjectByName('発進口／水田左')
  assert.ok(bounds[0].max.y < new T.Box3().setFromObject(tray, true).min.y)
  for (let i = 1; i < bounds.length; i++)
    assert.ok(
      bounds[i - 1].min.y - bounds[i].max.y >= 10,
      '枠を含めた隔壁の間に10m以上の空間を確保',
    )
  const passage = new T.Raycaster(
    new T.Vector3(0.3, 1, 0.3),
    new T.Vector3(0, -1, 0),
  )
  function check(time, expected) {
    move(time)
    frame.root.updateMatrixWorld(true)
    const offsets = gates.map((g, i) => {
      const [a, b] = g.children
      a.getWorldPosition(v)
      const [x, z] = [v.x, v.z]
      b.getWorldPosition(v)
      assert.ok(Math.abs(x + v.x) < 1e-6 && Math.abs(z + v.z) < 1e-6)
      assert.ok(Math.abs(i === 1 ? v.z : v.x) < 1e-6)
      const shift = i === 1 ? v.x : v.z
      assert.ok(Math.abs(shift - expected[i] * 4.65) < 1e-6)
      return shift
    })
    const blocked = passage.intersectObjects(gates, true)
    assert.equal(
      blocked.length === 0,
      offsets.every((x) => x > 0.31),
    )
  }
  check(paddy.open, [0, 0, 0])
  for (const [i, { open, close }] of shutters.entries()) {
    const pose = gates.map((_, j) => (j < i ? 1 : j === i ? 0.5 : 0))
    check(open + unsealTime / 2, pose)
    check(close + sealTime / 2, pose)
  }
  check(fieldEnd, [1, 1, 1])
  check(release + 1, [1, 1, 1])
  check(paddy.return, [0, 0, 0])
  check(launchEnd, [0, 0, 0])
})

test('勝利演出中に発進口が再び開かず、水田のクローズアップにも稲が残る', (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const { scene, frame } = createFieldFilm({ name: 'win' })
  const beds = scene.getObjectsByProperty('name', '発進ハッチ／稲株')
  assert.equal(beds.length, 2)
  const pos = new T.Vector3()
  for (const [n, at] of [
    [62, 1],
    [63, 2],
    [64, 3],
    [65, 0],
    [65, 2.3],
    [65, 4.4],
  ]) {
    frame(n, at, 4.4, 0.016)
    for (const bed of beds) {
      bed.getWorldPosition(pos)
      assert.deepEqual(pos.toArray(), [0, 0, 20])
      assert.ok(bed.visible && bed.parent.visible)
    }
  }
})
