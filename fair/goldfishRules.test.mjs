import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sequence } from './goldfishPaint.js'
import { shoal, swim, variety } from './goldfishShoal.js'
import { touchGrip, collect, startle, target } from './goldfishRules.js'

test('all four varieties are available in every layout and the collection pays once', () => {
  let colors = 0,
    points = 0
  for (const type of [2, 3, 3, 0, 2, 1, 3, 2, 1, 0]) {
    const result = collect(colors, type)
    points += result.bonus
    colors = result.colors
  }
  assert.equal(colors, 15)
  assert.equal(points, 300)
  const patterns = new Set()
  for (let seed = 0; seed < 64; seed++) {
    const fish = shoal(sequence(seed))
    const types = fish.map((a) => variety(a.kind))
    patterns.add(types.join(''))
    assert.equal(new Set(types).size, 4)
    assert.equal(types.filter((t) => t === 3).length, 2)
    assert.ok(
      fish.every((a) => a.x >= 62 && a.x <= 738 && a.y >= 62 && a.y <= 738),
    )
  }
  assert.equal(patterns.size, 64)
})

test('lead a rare fish, submerge the paper and keep head and belly over the net', () => {
  for (const hz of [20, 30, 60, 120]) {
    const rand = sequence(69310)
    const fish = shoal(rand)
    const gold = fish.find((a) => a.kind === 8)
    const point = { x: 315, y: 191, speed: 0, wet: true }
    assert.equal(startle(fish, point), false)
    for (let frame = 0; frame < hz * 0.45; frame++)
      swim(fish, 1 / hz, point, rand, () => {})
    assert.equal(target(fish, point, 0.45, 61), gold)
    assert.equal(target(fish, point, 0.29, 61), null)
    assert.equal(target(fish, { ...point, speed: 200 }, 0.45, 61), null)
    assert.equal(target([gold], { ...point, x: gold.x - 40 }, 0.45, 61), null)
    assert.equal(startle(fish, gold), true)
    assert.equal(target(fish, point, 0.45, 61), null)
  }
})

test('the finger rests behind the rim at all four edges, in both orientations', () => {
  for (const width of [276, 300, 370, 428, 650, 828])
    for (const side of [true, false]) {
      const rect = { width, bottom: width + 10 }
      const height = rect.bottom + (side ? 10 : 65)
      const gap = 61 + (34 * 800) / width
      for (const x of [68, 400, 732])
        for (const y of [68, 400, 732]) {
          const finger = { x: x + (side ? gap : 0), y: y + (side ? 0 : gap) }
          const aim = { ...finger }
          assert.equal(touchGrip(aim, rect, height), side ? 0 : Math.PI / 2)
          assert.ok(Math.hypot(aim.x - x, aim.y - y) < 1e-6)
          assert.ok(
            ((Math.hypot(aim.x - finger.x, aim.y - finger.y) - 61) * width) /
              800 >
              33,
          )
          assert.ok(((Math.max(finger.x, finger.y) - 800) * width) / 800 < 46)
        }
    }
})
