import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { createLift } from './lift.js'
import { cabin } from './sphereBay.js'
import { seal, touchdown } from './boarding.js'

test('操作卓は着座後に膝上に展開し、座席・台車・レールは球内に収まる', (t) => {
  globalThis.innerWidth = 390
  globalThis.innerHeight = 844
  const clip = createLift({ mode: 'down' })
  t.after(() => {
    clip.dispose()
    delete globalThis.innerWidth
    delete globalThis.innerHeight
  })
  const part = (id) => clip.scene.getObjectByName('白磁一号／' + id)
  const seat = part('耐衝撃座席')
  const parts = [seat, part('座席台車'), part('伸縮軌条')]
  const wings = [part('可動操作卓−'), part('可動操作卓＋')]
  function at(time) {
    clip.preview(time)
    clip.camera.updateMatrixWorld()
    for (const object of parts) object.updateWorldMatrix(true, true)
  }
  // Clearance envelopes in the seat frame, taken from Haru's seated rig.
  const knees = new Box3(
    new Vector3(-0.19, -0.28, 0.22),
    new Vector3(0.19, 0.216, 0.465),
  )
  const hands = new Box3(
    new Vector3(-0.38, 0.3, -0.07),
    new Vector3(0.38, 0.46, 0.31),
  )
  const v = new Vector3()
  let gap
  for (let i = 0; i <= 60; i++) {
    at(touchdown + i / 60)
    const [left, right] = wings.map((wing) => {
      const box = new Box3().setFromObject(wing, true)
      box.translate(v.copy(seat.position).negate())
      assert.ok(!box.intersectsBox(hands))
      assert.ok(!box.intersectsBox(knees))
      return box
    })
    gap = right.min.x - left.max.x
    assert.ok(gap > 0)
    if (i === 0) assert.ok(gap > 0.5, '落下中は通り道を空ける')
  }
  assert.ok(gap < 0.012, '格納前に左右の画面を合わせる')

  // Check transformed vertices. An axis-aligned bounding box would test
  // empty corners outside the actual curved opening.
  const { y, radius, width, height, power } = cabin
  const center = new Vector3(0, y, 0)
  for (const time of [9.97, 10.63, 10.93, 18.68, 19, seal]) {
    at(time)
    for (const object of parts) {
      let edge = 0,
        reach = 0
      object.traverse((o) => {
        if (!o.isMesh) return
        const p = o.geometry.attributes.position
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
          edge = Math.max(
            edge,
            Math.abs(v.x / width) ** power +
              Math.abs((v.y - y) / height) ** power,
          )
          reach = Math.max(reach, v.distanceTo(center))
        }
      })
      assert.ok(edge < 1, object.name + ' が開口部を通過できる')
      if (time === seal || time === 9.97)
        assert.ok(reach < radius, object.name + ' が球面からはみ出さない')
    }
  }
})
