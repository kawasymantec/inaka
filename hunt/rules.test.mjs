import test from 'node:test'
import assert from 'node:assert/strict'
import { createRound, watchTime } from './rules.js'
import { clearing, huntSite, deck } from './site.js'

function step(r, seconds, { fps = 60, hold = false, travel = 0 } = {}) {
  for (let i = 0; i < Math.round(seconds * fps); i++)
    r.tick(1 / fps, hold, travel / fps)
}

test('the watch position and the route use the same metre-scale axes', () => {
  assert.deepEqual(clearing(0, 0), { x: huntSite.x, z: huntSite.z })
  const line = clearing(-0.45, 24.4)
  assert.ok(
    Math.abs(Math.hypot(line.x - deck.x, line.z - deck.z) - 22) < 0.000001,
  )
})

test('the boar always crosses the hollow with four quiet opportunities', () => {
  for (let seed = 0; seed < 30; seed++) {
    const r = createRound(() => seed / 30)
    assert.equal(r.fire(true, true), false)
    let last = 0,
      stops = 0,
      waiting = false
    while (!r.outcome) {
      r.tick(0.05, false, 0.001)
      const a = r.animal
      assert.ok(a.walk + 1e-9 >= last)
      assert.ok(a.depth > 22 && a.depth < 27)
      last = a.walk
      const pause = a.stop > 0.75
      if (!waiting && pause) stops++
      waiting = pause
    }
    assert.equal(stops, 4)
    assert.equal(r.time, watchTime)
    assert.equal(r.outcome.reason, 'timeout')
  }
})

test('wind makes fast movement riskier, concentration eventually needs rest', () => {
  const quiet = createRound(() => 0),
    fast = createRound(() => 0)
  step(quiet, 7, { travel: 0.03 })
  step(fast, 7, { travel: 1 })
  assert.equal(fast.outcome.reason, 'escaped')
  assert.ok(quiet.alert < 0.5)
  step(quiet, 1, { hold: true })
  assert.equal(quiet.focus, 1)
  step(quiet, 3, { hold: true })
  assert.ok(quiet.exhausted)
  step(quiet, 4)
  assert.equal(quiet.exhausted, false)
  assert.ok(quiet.energy > 0.65)
})

test('each attempt has a single shot, even with overlapping inputs', () => {
  for (const fps of [10, 30, 60, 120]) {
    for (const hit of [false, true]) {
      const r = createRound(() => 0.78)
      step(r, 6, { fps })
      step(r, 1, { fps, hold: true })
      assert.equal(r.fire(false, hit), false)
      assert.equal(r.fire(true, hit), true)
      assert.equal(r.fire(true, !hit), false)
      step(r, 2, { fps })
      assert.deepEqual(r.outcome, {
        reason: hit ? 'hit' : 'miss',
        success: hit,
        score: hit ? 300 : 0,
      })
    }
  }
})
