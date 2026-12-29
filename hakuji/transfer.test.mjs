import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3, Raycaster } from 'three'
import { createLift } from './lift.js'
import { transferEnd } from './liftRoute.js'

function setup(t, mode) {
  Object.assign(globalThis, { innerWidth: 390, innerHeight: 844 })
  const clip = createLift({ mode, finish() {} })
  t.after(() => {
    clip.dispose()
    delete globalThis.innerWidth
    delete globalThis.innerHeight
  })
  const pair = (label, suffix = '') =>
    ['右', '左'].map((s) =>
      clip.scene.getObjectByName('白磁一号／' + label + s + suffix),
    )
  const frame = (time) => {
    clip.preview(time)
    clip.scene.updateMatrixWorld(true)
  }
  return { clip, pair, frame }
}

test('搭乗中は肩の拘束を外さない', (t) => {
  const { pair, frame } = setup(t, 'down')
  const clamps = pair('肩部拘束具')
  for (const time of [12.5, 13.4, 15, 16.6, 19.5, 21.43]) {
    frame(time)
    for (const clamp of clamps) {
      assert.ok(Math.abs(clamp.position.x) < 1e-6)
      assert.equal(clamp.parent.position.y, 7.714)
    }
  }
})

test('肩を解除してから作業橋を引き、六歩で射出台に移動してから脚と隔壁をロック', (t) => {
  const { clip, pair, frame } = setup(t, 'transfer')
  const clamps = pair('肩部拘束具'),
    bridge = pair('作業橋'),
    gate = pair('後部隔壁')
  const feet = pair('', '足'),
    boots = pair('足部拘束具')
  const bolts = pair('隔壁錠'),
    lights = pair('隔壁確認灯')
  const platform = clip.scene.getObjectByName('白磁一号／射出台')
  const world = (o) => o.getWorldPosition(new Vector3())
  const clear = (parts, x) => parts.every((o) => Math.abs(o.position.x) > x)
  const closed = (parts) => parts.every((o) => Math.abs(o.position.x) < 1e-6)
  frame(0)
  assert.ok(closed(clamps) && closed(bridge) && closed(gate))
  frame(2.64)
  assert.ok(
    clear(clamps, 0.55) && clamps.every((o) => o.parent.position.y > 8.8),
  )
  assert.ok(closed(bridge) && closed(gate))
  frame(4)
  assert.ok(clear(bridge, 1) && clear(gate, 0.1))
  frame(6.5)
  assert.ok(clear(bridge, 5) && clear(gate, 4.25))
  assert.ok(feet.every((o) => Math.abs(world(o).z) < 1e-6))
  const deck = world(platform)
  assert.ok(Math.abs(deck.z - 9.75) < 0.001)
  // A transverse stop rail in the closed shaft used to protrude through
  // an otherwise flat threshold. Check the actual passage, not its datum.
  const path = clip.scene.getObjectByName('白磁一号／射出設備')
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 0.4)
  const meshes = []
  path.traverseVisible((n) => {
    if (n.isMesh && n.material.vertexColors) meshes.push(n)
  })
  for (const foot of feet) {
    const x = world(foot).x
    for (let i = 0; i < 48; i++) {
      ray.ray.origin.set(x, deck.y + 0.3, 4.5 + i * 0.05)
      const hit = ray.intersectObjects(meshes, false)[0]
      assert.ok(
        hit && Math.abs(hit.point.y - deck.y) < 0.011,
        '通路に足を遮る突起がない',
      )
    }
  }
  const planted = feet.map(world),
    steps = []
  const bounds = new Box3()
  for (let i = 650; i <= 1325; i++) {
    frame(i / 100)
    assert.ok(clear(gate, 4.25) && clear(bridge, 5))
    assert.ok(clear(boots, 1.3), '脚部拘束具は両足が揃うまで待つ')
    for (const [j, foot] of feet.entries()) {
      const height = bounds.setFromObject(foot, true).min.y - deck.y
      assert.ok(height > -1e-5, '靴底が床を突き抜けない')
      if (height > 1e-5) planted[j] = null
      else if (planted[j])
        assert.ok(
          planted[j].distanceTo(world(foot)) < 0.001,
          '接地中は足が滑らない',
        )
      else {
        planted[j] = world(foot)
        steps.push([j, i])
      }
    }
    assert.ok(planted.some(Boolean), '常に片足以上が接地')
  }
  assert.deepEqual(steps, [
    [0, 775],
    [1, 885],
    [0, 995],
    [1, 1105],
    [0, 1215],
    [1, 1325],
  ])
  assert.ok(feet.every((o) => Math.abs(world(o).z - deck.z) < 0.001))
  frame(13.93)
  assert.ok(closed(boots) && clear(gate, 4.25))
  frame(14.94)
  assert.ok(clear(gate, 1.2) && gate.every((o) => Math.abs(o.position.x) < 3))
  frame(15.71)
  assert.ok(closed(gate) && lights.every((o) => !o.visible))
  const ready = bolts.map(world)
  frame(transferEnd)
  assert.ok(lights.every((o) => o.visible))
  for (const [j, bolt] of bolts.entries())
    assert.ok(
      world(bolt).distanceTo(ready[j]) > 0.9,
      '閉鎖後にロックボルトが動く',
    )
  frame(0)
  assert.ok(
    closed(clamps) &&
      closed(bridge) &&
      closed(gate) &&
      lights.every((o) => !o.visible),
  )
})
