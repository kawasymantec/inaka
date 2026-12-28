import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createArena } from './arena.js'
import { createBeast } from './modelBeast.js'
import { arrival } from './fieldNews.js'
import { impact } from './houseCrush.js'

function makeShot(t) {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const scene = new T.Scene()
  const arena = createArena(scene, { news: true })
  const monster = createBeast()
  const house = arena.homes.find((h) => h.id === '10,-5')
  const blocks = scene.children.find((o) => o.geometry?.getAttribute('surface'))
  const play = arrival({
    scene,
    arena,
    monster,
    camera: new T.PerspectiveCamera(45, 390 / 844),
    tmp: new T.Vector3(),
    fx: { plume() {}, burst() {} },
    look() {},
    shake() {},
    bloom() {},
  })
  const frame = (t, n = 8) => {
    play(n, t, t / (n === 7 ? 3.61 : 3.17), 0.01)
    monster.root.updateMatrixWorld(true)
  }
  const tile = new T.Matrix4()
  const ridge = (part = 1) => {
    blocks.getMatrixAt(house.end - part, tile)
    return tile.elements[13] + tile.elements[5] * 0.5
  }
  return { monster, house, frame, ridge }
}
const world = (o) => o.getWorldPosition(new T.Vector3())

test('ヨイバミは両足を踏ん張り、開いた左手で棟に触れてから肩と腰を落として押し潰す', (t) => {
  const { monster, house, frame, ridge } = makeShot(t)
  const { leftFoot, rightFoot, leftHand } = monster.anchors
  const { arm, fore, wrist, digits } = monster.rig.limbs.find(
    (l) => l.wrist === leftHand.parent,
  )
  const lengths = [fore.position.length(), wrist.position.length()]
  frame(3.61, 7)
  const initial = world(wrist)
  frame(0)
  assert.ok(
    world(wrist).distanceTo(initial) < 0.35,
    '登場カットの左手の構えを引き継ぐ',
  )
  const feet = [leftFoot, rightFoot].map(world)
  const bounds = new T.Box3()
  let prior = house.ridge
  for (let i = 0; i <= 317; i++) {
    const time = i / 100
    frame(time)
    for (const [j, foot] of [leftFoot, rightFoot].entries()) {
      assert.ok(world(foot).distanceTo(feet[j]) < 0.001, '足を滑らせない')
      bounds.setFromObject(foot, true)
      assert.ok(Math.abs(bounds.min.y) < 0.001, '足裏は地面の高さ')
      assert.ok(bounds.max.x < house.x - house.w / 2 - 0.86, '足は軒の外')
    }
    assert.ok(Math.abs(world(arm).distanceTo(world(fore)) - lengths[0]) < 0.001)
    assert.ok(
      Math.abs(world(fore).distanceTo(world(wrist)) - lengths[1]) < 0.001,
    )
    assert.ok(
      wrist.quaternion.angleTo(new T.Quaternion()) < 1.32,
      '手首をねじらない',
    )
    const height = ridge()
    const hand = bounds.setFromObject(wrist, true)
    if (time < impact.tile) {
      assert.ok(
        Math.abs(height - house.ridge) < 0.001,
        '衝突前は瓦を動かさない',
      )
      if (hand.min.z < house.z + house.d / 2 + 0.76)
        assert.ok(hand.min.y > height, '指先が屋根を通り抜けない')
      if (time === impact.swing)
        assert.ok(hand.min.y > height + 3.4, '振り上げた手を見せる')
    } else if (time <= 2.06) {
      // Compare the actual palm mesh and ridge cap, not the two IK targets.
      assert.ok(
        Math.abs(hand.min.y - height) < 0.001,
        '押している間は左手を棟から離さない',
      )
      const pad = wrist.localToWorld(new T.Vector3(0, -0.641, 0.219))
      assert.ok(
        Math.abs(pad.z - house.z) < 0.001 && Math.abs(pad.y - height) < 0.001,
      )
      assert.ok(Math.abs(pad.x - house.x + house.w / 3) < house.w / 6)
      assert.ok(digits[3].rotation.y - digits[0].rotation.y > 0.42)
      assert.ok(height <= prior + 0.001)
      if (time === impact.timber)
        assert.ok(ridge(3) > height + 0.5, '奥の屋根は遅れて崩れる')
      if (time === impact.ground) {
        assert.ok(Math.abs(height - impact.rubble) < 0.001)
        assert.ok(world(arm).y < 4.6 && world(monster.rig.body).y < 3)
      }
    }
    prior = height
  }
  assert.ok(bounds.min.y > 2, '瓦礫から手を引き抜く')
  assert.ok(prior < 0.7)
})

test('襲来の途中で次のカットへ進んでも家は倒壊し、手指は元に戻る', (t) => {
  const { monster, frame, ridge } = makeShot(t)
  frame(1.37)
  assert.ok(ridge() > 3)
  frame(0, 9)
  assert.ok(Math.abs(ridge() - impact.rubble) < 0.001)
  for (const { digits, thumb } of monster.rig.limbs)
    for (const finger of [...digits, thumb])
      assert.ok(finger.quaternion.equals(new T.Quaternion()))
})
