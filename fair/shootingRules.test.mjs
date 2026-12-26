import test from 'node:test'
import assert from 'node:assert/strict'
import {
  rack,
  charged,
  chainWindow,
  center,
  contact,
  createTags,
  flightTime,
} from './shootingRules.js'
import { random } from './shootingPaint.js'

const prizes = () =>
  rack.flatMap((row, i) => row.map(([kind]) => ({ kind, row: i })))

test('a quick tap reaches the lowest shelf, a held shot can lead a moving target', () => {
  assert.deepEqual(
    [0, 1, 2].map((row) => charged(row, 0)),
    [false, false, true],
  )
  assert.deepEqual(
    [0, 1, 2].map((row) => charged(row, 0.3)),
    [false, true, true],
  )
  assert.ok(charged(0, 0.6))
  const p = {
    row: 0,
    base: 400,
    y: 163,
    w: 96,
    h: 126,
    kind: 'fox',
    radius: () => 0.82,
  }
  const end = flightTime(p.y)
  const shot = { x: center(p, end), y: p.y, end }
  assert.equal(contact([p], { ...shot, weak: true }), null)
  assert.equal(contact([p], { ...shot, x: center(p, 0) }), null)
  assert.equal(contact([p], { ...shot, y: 105 }), null)
  assert.ok(contact([p], shot).core)
  assert.equal(contact([p], { ...shot, x: shot.x + 26 }).core, false)
  p.fall = true
  assert.equal(contact([p], shot), null)
})

test('every random order offers all five bonuses and the same maximum score', () => {
  for (let seed = 0; seed < 100; seed++) {
    const tags = createTags(prizes(), random(seed * 4595781))
    let score = 0
    for (let i = 0; i < 5; i++) {
      const p = tags.target
      assert.ok(p && !p.fall)
      p.fall = true
      const bonus = tags.advance(p, i * 4, i * 4 + 0.25)
      assert.equal(bonus, 100 + i * 50)
      score += 350 - p.row * 100 + bonus
    }
    assert.equal(tags.target, null)
    assert.equal(score, 2350)
  }
})

test('the chain counts the release, not the following flight, and resets on a miss or timeout', () => {
  const tags = createTags(prizes(), () => 0)
  assert.equal(tags.advance(tags.target, 0, 0.25), 100)
  assert.equal(tags.remaining(0.25), chainWindow)
  assert.equal(tags.advance(tags.target, 4.25, 4.53), 150)
  assert.equal(tags.bonus, 200)
  assert.equal(tags.advance(null, 5, 5.2), 0)
  assert.equal(tags.bonus, 100)
  assert.equal(tags.advance(tags.target, 6, 6.25), 100)
  assert.equal(tags.expire(10.251), true)
  assert.equal(tags.bonus, 100)
  assert.equal(tags.advance(tags.target, 11, 11.25), 100)
  const another = createTags(prizes(), () => 0)
  assert.equal(another.advance(another.target, 11, 11.25), 100)
  assert.equal(another.advance(another.target, 16, 16.25), 100)
})

test('even after all targets on the upper shelf are down the bonus can still be earned', () => {
  const all = prizes()
  const tags = createTags(all, () => 0)
  for (const p of all.filter((p) => p.row === 0)) {
    p.fall = true
    tags.advance(p, 0, 0.2)
    assert.ok(tags.target && !tags.target.fall)
  }
  assert.equal(tags.target.row, 1)
})
