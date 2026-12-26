import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createScore,
  notes,
  echoSite,
  bearing,
  sightline,
  range,
  lob,
  struck,
} from './echoRules.js'

function advance(score, seconds) {
  const events = []
  for (let i = 0; i < Math.round(seconds * 30); i++) {
    const event = score.tick(1 / 30)
    if (event !== undefined) events.push(event)
  }
  return events
}

test('each note can be selected from the story position, with a separate splash zone', () => {
  for (const [i, n] of notes.entries()) {
    const a = bearing(echoSite, n)
    const selected = sightline(echoSite, a)
    assert.equal(selected.i, i)
    assert.equal(range(echoSite, selected), 0)
    assert.equal(struck(n), i)
    const { flight, d } = lob(echoSite, selected)
    assert.ok(flight > 0.75 && flight < 1.7)
    assert.ok(Math.abs(echoSite.x - Math.sin(a) * d - n.x) < 1e-6)
    assert.ok(Math.abs(echoSite.z - Math.cos(a) * d - n.z) < 1e-6)
    assert.ok(lob({ y: 169 }, selected).flight > flight)
  }
  assert.equal(struck(echoSite), -1)
  assert.equal(sightline(echoSite, echoSite.yaw + Math.PI), null)
  assert.equal(range(echoSite, { d: 11 }), 1)
  assert.equal(range(echoSite, { d: 1 }), -1)
})

test('the same demonstration can be heard again without losing progress', () => {
  for (const seed of [0, 0.25, 0.5, 0.75]) {
    const score = createScore(() => seed)
    const [a, b, c] = score.pattern
    assert.equal(new Set(score.pattern).size, 3)
    assert.equal(score.accept(a), false)
    assert.deepEqual(advance(score, 4), score.pattern)
    assert.equal(score.accept(a), true)
    assert.equal(score.revealed(0), true)
    assert.equal(score.revealed(1), false)
    score.replay()
    assert.equal(score.accept(b), false)
    assert.deepEqual(advance(score, 4), score.pattern)
    assert.equal(score.count, 1)
    assert.equal(score.accept(b), true)
    assert.equal(score.accept(c), true)
    assert.equal(score.accept(c), false)
    assert.deepEqual(advance(score, 3), ['finish'])
    assert.deepEqual(advance(score, 4), [])
  }
})

test('wrong tones restart the guide, a miss into open water does not', () => {
  const score = createScore(() => 0.1)
  for (let n = 0; n < 2; n++) {
    assert.deepEqual(advance(score, 5), score.pattern)
    assert.equal(score.accept(-1), false)
    assert.equal(score.accept(score.pattern[0]), true)
    assert.equal(score.accept(score.pattern[2]), true)
    assert.equal(score.count, 0)
    assert.equal(score.miss, true)
  }
  assert.deepEqual(advance(score, 5), score.pattern)
  assert.equal(score.attempts, 3)
  assert.equal(score.revealed(2), true)
})
