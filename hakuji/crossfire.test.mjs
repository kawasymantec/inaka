import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture, TextureLoader, Vector3 } from 'three'
import { clash } from './crossfire.js'
import { createFieldFilm } from './fieldFilm.js'

test('両方の光線が同じ点でぶつかり、押し込まれた白磁一号が押し返して転送門を撃ち抜く', (t) => {
  t.mock.method(TextureLoader.prototype, 'load', () => new Texture())
  const { scene, camera, frame } = createFieldFilm({ name: 'win' })
  const blue = scene.getObjectByName('ヨイバミ／最後の光線')
  const mouth = blue.getObjectByName('ヨイバミ／光線の起点')
  const collision = blue.getObjectByName('光線の衝突点')
  const beast = scene.getObjectByName('彗星獣ヨイバミ')
  const ray = (root) =>
    root.children.find(
      (o) =>
        o.children[0]?.geometry?.type === 'CylinderGeometry' &&
        o.children.length === 4,
    )
  const cold = ray(blue)
  const hot = ray(scene)
  const tip = (o, sign) => o.localToWorld(new Vector3(0, sign * 0.5, 0))
  const same = (p, q) => assert.ok(p.distanceTo(q) < 1e-5)
  const draw = (sec) => frame(62, sec, clash.end, 1 / 60)
  draw(0)
  assert.ok(hot.visible && !cold.visible)
  draw(0.45)
  assert.ok(cold.visible && !collision.visible)
  for (const aspect of [16 / 9, 1, 0.45]) {
    camera.aspect = aspect
    const positions = []
    for (const sec of [1.06, 1.8, 3.5, 4.5, 6.03, 6.53, 7.43]) {
      draw(sec)
      assert.ok(
        hot.visible && blue.visible && cold.visible && collision.visible,
      )
      same(tip(cold, -1), mouth.position)
      same(tip(cold, 1), collision.position)
      same(tip(hot, 1), collision.position)
      camera.updateMatrixWorld()
      const point = collision.position.clone().project(camera)
      assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1)
      positions.push(collision.position.z)
    }
    assert.ok(positions[1] < positions[2] && positions[2] < positions[3])
    assert.ok(
      positions[3] > 5 &&
        positions[3] > positions[4] &&
        positions[4] > positions[5] &&
        positions[6] < 0,
    )
  }
  draw(clash.breach)
  assert.ok(!blue.visible && beast.visible && hot.visible)
  draw(clash.gate)
  same(tip(hot, 1), new Vector3(0, 9.2, -24))
  draw(clash.end - 0.01)
  assert.ok(!beast.visible && hot.visible)
  frame(63, 1.72, 5.4, 1 / 60)
  assert.ok(!blue.visible && !hot.visible)
  draw(3)
  frame(63, 0.01, 5.4, 1 / 60)
  assert.ok(!blue.visible && !beast.visible && hot.visible)
})
