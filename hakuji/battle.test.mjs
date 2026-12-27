import test from 'node:test'
import assert from 'node:assert/strict'
import { createCombat, gateSeconds, theft, cannon } from './battleRules.js'

const harness = () => {
  const events = []
  const sim = createCombat((e) => events.push(e))
  function tick(t, x = 0, z = 0) {
    while (t > 1e-8) {
      sim.step(Math.min(1 / 60, t), { x, z })
      t -= 1 / 60
    }
  }
  function attack(action, dt = 0.66, x = 0) {
    sim.press(action, x)
    tick(dt, x)
  }
  function tutorial() {
    assert.equal(sim.press('special'), false)
    tick(0.7)
    tick(0.8, 0, 1)
    for (let i = 0; i < 4; i++) attack(i % 2 ? 'kick' : 'punch')
    assert.equal(sim.ready, true)
    attack('special', 3.91)
    assert.equal(sim.phase, 2)
    assert.ok(events.includes('slam'))
    tick(1.92, 0, 1)
    assert.equal(sim.enemy.action, 'charge')
    attack('dodge', 0.53, 1)
    tick(0.26)
    assert.equal(sim.enemy.action, 'beam')
    assert.equal(sim.behind, true)
    for (let i = 0; i < 3; i++) attack('punch', 0.61)
    assert.equal(sim.crystals, 0)
    assert.equal(events.filter((a) => a === 'crack').length, 3)
    assert.equal(sim.mode, 'gate')
    tick(theft.lift - sim.elapsed)
    assert.equal(sim.phase, 2)
    assert.equal(sim.press('punch'), false)
    tick(theft.end - sim.elapsed - 0.01)
    assert.equal(sim.phase, 3)
    assert.equal(sim.mode, 'gate')
    assert.equal(sim.gate, gateSeconds)
    tick(0.38)
    assert.equal(sim.mode, 'fight')
  }
  return { sim, tick, events, attack, tutorial }
}
test('演出中と発射待ちには転送時計が進まない。最後は自分で発射する', () => {
  const { sim, events, tutorial, attack, tick } = harness()
  tutorial()
  for (let i = 0; i < 8 && !sim.ready; i++) attack(i % 2 ? 'kick' : 'punch')
  assert.equal(sim.ready, true)
  assert.equal(sim.press('special'), true)
  assert.equal(sim.mode, 'allies')
  const time = sim.gate,
    hp = sim.hp
  assert.equal(sim.press('special'), false)
  tick(gateSeconds + 30)
  assert.equal(sim.hp, hp)
  assert.equal(sim.mode, 'fire')
  assert.equal(sim.gate, time)
  assert.equal(events.includes('win'), false)
  attack('special', 3)
  tick(12)
  assert.deepEqual(events.slice(-2), ['blast', 'win'])
})
test('機体大破は一度だけ通知', () => {
  const { sim, tick, events } = harness()
  tick(180)
  assert.equal(sim.hp, 0)
  assert.equal(sim.mode, 'done')
  assert.equal(events.filter((a) => a === 'broken').length, 1)
})
test('門の八辺が光ったら、機体が健全でも侵略が始まる', () => {
  const { sim, tutorial, tick, events } = harness()
  tutorial()
  sim.gate = 0.5
  tick(2)
  assert.ok(sim.hp > 0)
  assert.equal(sim.gate, 0)
  assert.deepEqual(events.slice(-2), ['open', 'timeout'])
})
test('光線を正面で受ける。正面からは結晶を壊せない', () => {
  const { sim, tick, attack } = harness()
  sim.phase = 2
  tick(1.3, 0, 1)
  tick(1.74)
  assert.equal(sim.enemy.action, 'beam')
  attack('punch')
  assert.equal(sim.hp, 85)
  assert.equal(sim.crystals, 3)
})
test('打撃、横薙ぎ、両腕の叩きつけ、突進はそれぞれ予告があり、一撃で二重に減らない', () => {
  const { sim, events, tick } = harness()
  const actions = []
  let last
  for (let i = 0; i < 60 * 15; i++) {
    tick(1 / 60)
    const action = sim.enemy.action
    if (action !== last && action !== 'idle') {
      assert.ok(sim.warning, action)
      actions.push(action)
    }
    last = action
  }
  assert.deepEqual(actions, ['punch', 'sweep', 'slam', 'rush'])
  assert.equal(events.filter((e) => e === 'quake').length, 1)
  assert.equal(events.filter((e) => e === 'hurt').length, 4)
  assert.equal(sim.hp, 100 - 9 - 11 - 16 - 14)
})
test('突進を見て横に回避すれば、追尾せず横を通り過ぎる', () => {
  const { sim, tick } = harness()
  tick(12.92)
  assert.equal(sim.enemy.action, 'rush')
  const { yaw, x, z } = sim.enemy,
    hp = sim.hp
  assert.ok(sim.press('dodge', 1))
  tick(0.9)
  assert.equal(sim.enemy.yaw, yaw)
  assert.ok(Math.hypot(sim.enemy.x - x, sim.enemy.z - z) > 3)
  tick(0.6)
  assert.equal(sim.hp, hp)
})
test('どこで連携しても砲撃と着弾の位置がつながり、砲声は発射直前の静寂の後、一度だけ', () => {
  for (const pos of [
    [-42, -34],
    [42, 36],
    [0, -24],
  ]) {
    const { sim, tick, events } = harness()
    sim.phase = 3
    sim.ready = true
    ;[sim.player.x, sim.player.z] = pos
    assert.ok(sim.press('special'))
    tick(14)
    assert.deepEqual(
      [sim.player.x, sim.player.z, sim.enemy.x, sim.enemy.z].map((n) => n + 0),
      [0, 12, 0, -4],
    )
    assert.ok(sim.press('special'))
    tick(cannon.blast - 0.02)
    assert.ok(!events.includes('blast'))
    tick(0.04)
    assert.equal(events.at(-1), 'blast')
    tick(cannon.end - cannon.blast)
    assert.deepEqual(events.slice(-2), ['blast', 'win'])
  }
})
