import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createPuzzle,
  createRubbing,
  start,
  ginkgo,
  lectern,
  rail,
  votive,
} from './ginkgoRules.js'

test('the two festival displays face walkable spots away from the prayer positions', () => {
  for (const [spot, stand, x, z] of [
    [ginkgo, lectern, 115.4, 287.57],
    [votive, rail, 453.675, 393.65],
  ]) {
    const away = Math.hypot(spot.x - x, spot.z - z)
    assert.ok(3 < away && away < 4)
    const dx = spot.x - stand.x,
      dz = spot.z - stand.z
    assert.ok(Math.abs(Math.atan2(dx, dz) - spot.yaw) < 0.1)
    assert.ok(Math.hypot(dx, dz) < 2)
  }
})

test('repeating a stroke counts once, sweeping across the sheet reveals the image', () => {
  const p = createRubbing()
  assert.equal(p.fraction, 0)
  p.mark(0.5, 0.5, 0.144)
  const first = p.fraction
  for (let i = 0; i < 55; i++) p.mark(0.5, 0.5, 0.144)
  assert.ok(first > 0 && first < 0.1)
  assert.equal(p.fraction, first)
  for (let row = 0; row < 5; row++) {
    for (let x = 26; x <= 1070; x += 26)
      p.mark(x / 1080, (65 + 130 * row) / 600, 0.144)
    if (row === 1) assert.ok(p.fraction > 0.55 && p.fraction < 0.84)
  }
  assert.equal(p.fraction, 1)
})

test('changing or undoing a selection leaves all six paintings intact', () => {
  const p = createPuzzle()
  for (const i of [-1, 6, NaN, 0.5]) assert.equal(p.select(i), false)
  assert.equal(p.selected, -1)
  p.select(2)
  assert.equal(p.selected, 2)
  p.select(2)
  assert.equal(p.selected, -1)
  p.select(0)
  p.cancel()
  assert.equal(p.moves, 0)
  p.select(2)
  assert.equal(p.select(4), true)
  assert.equal(p.moves, 1)
  assert.notDeepEqual(p.pieces, start)
  p.undo()
  assert.deepEqual(p.pieces, start)
  assert.equal(p.moves, 0)
  for (const i of [0, 2, 1, 5, 2, 5, 3, 4, 4, 5]) p.select(i)
  assert.equal(p.solved, true)
  assert.equal(p.hint, null)
  assert.equal(p.select(1), false)
  p.undo()
  assert.equal(p.solved, true)
})

test('the optional hint reaches the right landscape from all 720 possible arrangements', () => {
  let count = 0
  function visit(chosen, remaining) {
    if (remaining.length)
      return remaining.forEach((i) =>
        visit(
          [...chosen, i],
          remaining.filter((v) => v !== i),
        ),
      )
    count++
    const p = createPuzzle()
    p.pieces.splice(0, 6, ...chosen)
    while (p.hint) {
      const { a, b } = p.hint
      assert.notEqual(a, b)
      p.select(a)
      p.select(b)
      assert.equal(p.pieces[a], a)
      assert.ok(p.moves <= 5)
    }
    assert.equal(p.solved, true)
  }
  visit([], start)
  assert.equal(count, 720)
})
