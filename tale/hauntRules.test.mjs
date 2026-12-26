import assert from 'node:assert/strict'
import test from 'node:test'
import {
  hauntSites,
  lampPositions,
  blueBell,
  wrongWay,
  lane,
  steps,
  heading,
  createHauntRules,
} from './hauntRules.js'

function play(i) {
  const milestones = [],
    sounds = []
  const game = createHauntRules((next) => {
    milestones.push(next)
    i = next
  })
  let t = 0
  function advance(seconds, p = hauntSites[i], yaw = p?.yaw, active = true) {
    const frames = Math.round(seconds * 30)
    for (let j = 0; j < frames; j++) {
      t += 1 / 30
      game.update(p, yaw, t, i, active)
      for (const c of game.cue) sounds.push(c.name)
    }
  }
  return { game, sounds, milestones, advance }
}

test('the voice leads to wet steps that carry on after Haru stops', () => {
  const { game, milestones, advance, sounds } = play(0)
  advance(0.5)
  assert.equal(game.action, '耳を澄ます')
  assert.ok(game.interact())
  assert.ok(!game.interact())
  advance(0.22, hauntSites[0])
  assert.match(game.message, /先に行っとき/)
  assert.equal(game.action, '')
  for (const p of steps.slice(0, 11)) advance(0.44, p, 0.65)
  assert.equal(game.action, '')
  const count = sounds.length
  advance(1.28)
  assert.ok(sounds.length >= count + 1)
  assert.ok(game.interact())
  assert.deepEqual(milestones, [1, 2])
})

test('each wrong shadow can be checked without losing progress', () => {
  const { game, milestones, advance } = play(2)
  advance(0.4)
  assert.equal(game.action, '')
  for (const [i, p] of lampPositions.entries()) {
    if (i === wrongWay) continue
    advance(0.2, p, 0.42)
    assert.match(game.action, new RegExp(p.mark))
    assert.ok(game.interact())
    assert.ok(!milestones.length)
    advance(0.31, p, 0.42)
    assert.match(game.message, /影/)
  }
  advance(0.2, lampPositions[wrongWay], 0.15)
  assert.ok(game.interact())
  assert.deepEqual(milestones, [3])
})

test('the chime waits for a still player and for two distinct sounds before the turn', () => {
  const { advance, game, sounds, milestones } = play(3)
  const p = hauntSites[3],
    away = heading(p, lane),
    towards = heading(p, blueBell)
  advance(5, p, away)
  assert.equal(game.phase, 0)
  advance(1.4, p, towards)
  assert.equal(game.phase, 1)
  advance(20, p, towards, false)
  assert.equal(game.phase, 1)
  assert.equal(game.action, '')
  advance(0.32, p, towards)
  advance(0.46, p, away)
  assert.equal(game.phase, 0)
  advance(4, p, towards)
  assert.deepEqual(sounds, ['bell', 'bell', 'bell'])
  assert.equal(game.phase, 2)
  advance(1.76, p, towards)
  assert.equal(game.action, '')
  advance(0.8, p, away)
  assert.equal(game.phase, 3)
  assert.equal(game.action, '')
  advance(2, p, away)
  assert.ok(game.interact())
  assert.equal(game.phase, 4)
  advance(1, p, away)
  assert.equal(milestones.length, 0)
  advance(3, p, away)
  assert.deepEqual(milestones, [4])
})

test('the sighting can be interrupted and revisited without a stale prompt', () => {
  const { advance, game } = play(3)
  const p = hauntSites[3]
  advance(7, p, heading(p, blueBell))
  advance(3, p, heading(p, lane))
  assert.ok(game.action)
  advance(0.3, hauntSites[1], 0.08)
  assert.equal(game.phase, 0)
  assert.equal(game.action, '')
  advance(2, p, heading(p, blueBell))
  assert.equal(game.phase, 1)
})

test('every new stage is independently playable after reloading the game', () => {
  for (const [i, p] of hauntSites.entries()) {
    const { advance, game, milestones } = play(i)
    advance(3.4, p, p.yaw, false)
    assert.equal(game.action, '')
    advance(7, p, p.yaw)
    if (i === 2) advance(0.1, lampPositions[wrongWay], 0.46)
    if (i === 3) advance(3, p, heading(p, lane))
    assert.ok(game.action)
    assert.ok(game.interact())
    assert.equal(game.interact(), false)
    if (i === 3) advance(3.5, p, heading(p, lane))
    assert.deepEqual(milestones, [i + 1])
  }
})
