import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createPair, glyph, advanceAngle, route, through } from './pairRules.js'

test('one branch across the two plates, and only the split seals of 丙午', () => {
  for (let x = 0; x < 12; x++)
    for (let y = 0; y < 12; y++) {
      const pair = createPair()
      pair.turn(0, x)
      pair.turn(1, -y)
      assert.equal(pair.phase, Number(x === 3 && y === 4))
    }
  for (let x = 0; x < 10; x++)
    for (let y = 0; y < 12; y++) {
      const pair = createPair()
      pair.turn(0, -9)
      pair.turn(1, 8)
      pair.turn(0, -x)
      pair.turn(1, y)
      const read = glyph(0, pair.turns[1][0]) + glyph(1, pair.turns[1][1])
      assert.equal(pair.phase, x === 3 && y === 4 ? 2 : 1)
      assert.equal(pair.phase === 2, read === '丙午')
    }
})
test('turning past the left edge of the dial never changes direction', () => {
  for (const sign of [1, -1]) {
    const p = sign * (Math.PI - 0.021)
    assert.ok(Math.abs(advanceAngle(p, -p) - sign * 0.042) < 0.00001)
  }
})
test('tracing the branch in order accepts low-rate finger samples and taps', () => {
  const pair = createPair()
  assert.equal(pair.touch(0), false)
  pair.turn(0, 3)
  pair.turn(1, -4)
  pair.turn(0, -3)
  pair.turn(1, 4)
  assert.equal(pair.turn(0, 2), false)
  for (let i = 0; i < 5; i++) {
    assert.equal(pair.touch(i + 1), false)
    assert.equal(pair.touch(i - 1), false)
    assert.equal(through(...route[i], ...route[i], i, 40), true)
    const [x, y] = route[i]
    assert.equal(through(x - 90, y - 13, x + 65, y + 18, i, 42), true)
    assert.equal(through(x - 90, y + 90, x + 65, y + 135, i, 42), false)
    assert.equal(pair.touch(i), true)
    assert.equal(pair.count, i + 1)
  }
  assert.equal(pair.phase, 3)
  assert.equal(pair.touch(4), false)
  assert.equal(pair.turn(1, 4), false)
})
