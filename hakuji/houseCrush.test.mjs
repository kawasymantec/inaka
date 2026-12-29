import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createArena } from './arena.js'
import { createBeast } from './modelBeast.js'
import { arrival } from './fieldNews.js'
import { impact, march } from './houseCrush.js'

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
    play(n, t, t / (n === 7 ? march.entrance : march.pass), 0.01)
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

test('ヨイバミは家に目をやらず、左右交互に接地して一定の歩調で通過する', (t) => {
  const { monster, house, frame } = makeShot(t)
  const { leftFoot, rightFoot, head } = monster.anchors
  const planted = [null, null],
    steps = []
  const bounds = new T.Box3(),
    gaze = new T.Vector3()
  let last = -Infinity
  for (let i = -70; i <= Math.round(march.pass * 100); i++) {
    const time = i / 100
    if (time < 0) frame(march.entrance + time, 7)
    else frame(time)
    const z = world(head).z
    assert.ok(z > last, '顔は倒壊中も前進を続ける')
    last = z
    head.getWorldDirection(gaze)
    assert.ok(
      gaze.z > 0.996 && Math.abs(gaze.x) < 0.01,
      '上体を傾けても正面を見据える',
    )
    assert.ok(
      Math.abs(monster.root.position.z - march.z - march.speed * time) < 0.001,
    )
    for (const [j, foot] of [leftFoot, rightFoot].entries()) {
      bounds.setFromObject(foot, true)
      assert.ok(bounds.min.y >= -0.001, '足裏は地面に潜らない')
      assert.ok(bounds.max.x < house.x - house.w / 2 - 0.6, '足は壁の外')
      const pos = world(foot)
      if (bounds.min.y > 0.001) planted[j] = null
      else if (planted[j])
        assert.ok(planted[j].distanceTo(pos) < 0.006, '接地した足が滑らない')
      else {
        planted[j] = pos
        if (time > 0) steps.push([j, time])
      }
    }
    assert.ok(planted.some(Boolean), '常に片足以上で支える')
  }
  assert.deepEqual(
    steps.map(([j]) => j),
    [1, 0, 1],
  )
  steps.forEach(([, time], i) =>
    assert.ok(Math.abs(time - march.first - i * march.step) < 0.015),
  )
  assert.ok(last > house.z + 2, '家の横を通り過ぎる')
  frame(0, 9)
  assert.ok(
    Math.abs(world(head).z - last) < 0.02,
    '無線に切り替わっても後退しない',
  )
})

test('歩行中の左手が棟に触れて初めて家が崩れ、指を離しても前進する', (t) => {
  const { monster, house, frame, ridge } = makeShot(t)
  const { leftHand } = monster.anchors
  const { arm, fore, wrist, digits } = monster.rig.limbs.find(
    (l) => l.wrist === leftHand.parent,
  )
  const lengths = [fore.position.length(), wrist.position.length()]
  frame(march.entrance, 7)
  const initial = world(wrist)
  frame(0)
  assert.ok(
    world(wrist).distanceTo(initial) < 0.001,
    '登場カットの腕の位置を引き継ぐ',
  )
  const bounds = new T.Box3()
  let prior = house.ridge,
    lastHeight = initial.y
  for (let i = 0; i <= Math.round(march.pass * 100); i++) {
    const time = i / 100
    frame(time)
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
      assert.ok(world(wrist).y <= lastHeight + 0.001, '腕を振りかぶらない')
      lastHeight = world(wrist).y
    } else if (time <= impact.ground) {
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
      assert.ok(digits[3].rotation.y - digits[0].rotation.y > 0.39)
      assert.ok(height <= prior + 0.001)
      if (time === impact.timber)
        assert.ok(ridge(3) > height + 0.5, '奥の屋根は遅れて崩れる')
      if (time === impact.ground) {
        assert.ok(Math.abs(height - impact.rubble) < 0.001)
        assert.ok(
          world(arm).y < 5.7 && world(monster.rig.body).y > 3.4,
          '肩だけで押し抜く',
        )
      }
    }
    prior = height
  }
  assert.ok(
    bounds.min.y > 0.74 && world(wrist).z > house.z + 3,
    '瓦礫に左手を残さない',
  )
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
