import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createArena } from './arena.js'
import { createBeast } from './modelBeast.js'
import { stomp } from './stomp.js'

test('ヨイバミは軸足を固定し家の外で膝を上げ、棟に接してから踏み潰す', (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const scene = new T.Scene()
  const arena = createArena(scene)
  const monster = createBeast()
  const house = arena.homes.find((h) => h.x === 10 && h.z === -5)
  const blocks = scene.children.find(
    (o) => o.isInstancedMesh && o.geometry.type === 'BoxGeometry',
  )
  const step = stomp(
    {
      arena,
      monster,
      camera: new T.PerspectiveCamera(45, 0.5),
      fx: { plume() {}, burst() {} },
      look() {},
      shake() {},
    },
    house,
    new T.Group(),
  )
  const { leftFoot, rightFoot } = monster.anchors
  const lowerLeg = leftFoot.position.clone()
  const support = new T.Vector3()
  const sole = new T.Box3()
  const tile = new T.Matrix4()
  let prior = house.ridge
  for (let i = 0; i <= 200; i++) {
    step(i / 100, 0.01)
    monster.root.updateMatrixWorld(true)
    if (!i) rightFoot.getWorldPosition(support)
    assert.ok(
      support.distanceTo(rightFoot.getWorldPosition(new T.Vector3())) < 0.001,
    )
    assert.ok(leftFoot.position.equals(lowerLeg), '脚を引き伸ばさない')
    sole.setFromObject(leftFoot, true)
    // The final part is the ceramic ridge cap. Read its actual transformed
    // height from the instanced house, independent of the motion curves.
    blocks.getMatrixAt(house.end - 1, tile)
    const height = tile.elements[13] + tile.elements[5] * 0.5
    if (i < 112) {
      assert.ok(
        Math.abs(height - house.ridge) < 0.001,
        '衝突前は瓦を動かさない',
      )
      if (sole.max.x > house.x - house.w / 2 - 0.86) {
        assert.ok(sole.min.y >= height - 0.001, '屋根をすり抜けない')
      }
      if (i === 95) {
        assert.ok(sole.min.y > height + 0.95)
        assert.ok(sole.max.x > house.x - house.w / 2 + 1)
      }
    } else {
      assert.ok(
        Math.abs(sole.min.y - height) < 0.001,
        '崩れる棟に足裏を合わせる',
      )
      assert.ok(height <= prior + 0.001, '踏んだ後に瓦が浮かない')
      prior = height
    }
  }
  assert.ok(prior < 0.7)
})
