import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createArena } from './arena.js'
import { doors } from './liftSilo.js'
import { rig } from './modelParts.js'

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
  for (const time of [0, 2.4, 3.94, 8.54]) {
    open(time)
    for (const bed of leaves) {
      const water = bed.parent.children.find((o) => o.material === arena.water)
      assert.ok(water)
      assert.equal(water.position.y, 0)
      assert.equal(Math.abs(bed.parent.position.x), arena.travel.value)
    }
  }
  assert.equal(arena.travel.value, 0)
})
