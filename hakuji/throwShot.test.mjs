import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { createCombat, takedown } from './battleRules.js'
import { throwShot } from './throwShot.js'

function toss() {
  const events = []
  const sim = createCombat((key) => events.push(key))
  sim.ready = true
  sim.enemy.z = sim.player.z - 7
  assert.ok(sim.press('special'))
  return { sim, events }
}

test('ヨイバミの着地は一度だけ。地面に倒れている間は攻撃を受け付けず、咆哮後に戦闘が再開する', () => {
  for (const fps of [24, 60, 120]) {
    const { sim, events } = toss()
    const { impact, brace, roar, end } = takedown
    const tickTo = (t) => {
      while (sim.time < t - 1e-8) sim.step(Math.min(1 / fps, t - sim.time))
    }
    tickTo(impact - 0.02)
    assert.equal(sim.phase, 1)
    assert.ok(sim.enemy.y > 0)
    tickTo(impact + 0.01)
    const { x, z, yaw } = sim.landing
    for (const time of [impact + 0.03, brace, roar, end - 0.01]) {
      tickTo(time)
      assert.deepEqual([sim.enemy.x, sim.enemy.y, sim.enemy.z], [x, 0, z])
      assert.ok(Math.abs(Math.sin(sim.enemy.yaw - yaw)) < 1e-6)
      assert.equal(sim.phase, 2)
      assert.equal(sim.press('kick'), false)
    }
    assert.equal(events.filter((e) => e === 'slam').length, 1)
    tickTo(end + 0.02)
    assert.equal(sim.mode, 'fight')
    assert.ok(sim.press('punch'))
  }
})

test('横・縦画面とも接地に同期してカメラが揺れ、視差効果を減らす設定では揺れを止める', () => {
  const { sim } = toss()
  for (const aspect of [16 / 9, 390 / 844]) {
    const chase = new PerspectiveCamera(54, aspect, 0.12, 340)
    const normal = throwShot([], false),
      steady = throwShot([], true)
    const { impact, brace, roar, end } = takedown
    const at = (t) => {
      const a = normal(t, sim, chase),
        b = steady(t, sim, chase)
      assert.equal(a.aspect, aspect)
      const shake = a.position.distanceTo(b.position)
      a.updateMatrixWorld()
      const foot = new Vector3(sim.enemy.x, 0, sim.enemy.z).project(a)
      assert.ok(Math.abs(foot.y) < 1 && Math.abs(foot.x) < 1)
      return shake
    }
    assert.equal(normal(0.1, sim, chase), null)
    while (sim.time < impact) sim.step(1 / 60)
    assert.equal(at(impact - 0.001), 0)
    assert.ok(at(impact + 0.04) > 0.2)
    assert.ok(at(brace) < 0.016)
    assert.ok(at(roar) < 0.001)
    assert.equal(normal(end, sim, chase), null)
  }
})
