import test from 'node:test'
import assert from 'node:assert/strict'
import { createCombat, gateSeconds } from './battleRules.js'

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
    tick(4)
    assert.equal(sim.phase, 3)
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
