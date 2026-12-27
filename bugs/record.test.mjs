import assert from 'node:assert/strict'
import test from 'node:test'
import { collect, readBugs, species } from './record.js'
import { reachable } from './range.js'

test('a reach cannot take a distant bug or one behind the player', () => {
  assert.ok(reachable(2.25, 1, 0))
  assert.ok(!reachable(2.251, 1, 0))
  assert.ok(!reachable(1.1, -1, 0))
  assert.ok(!reachable(1.1, 0.965, 0.26))
  assert.ok(reachable(1.6, 0.99, 0.14))
  assert.ok(!reachable(2.2, 0.99, 0.14))
})

test('first discoveries pay once, and the final discovery has one bonus', () => {
  const save = { money: 0, bugs: readBugs() }
  for (let i = 0; i < species.length; i++) {
    const { id, min, max } = species[i]
    const result = collect(save, i, min)
    assert.equal(result.yen, i === 3 ? 600 : 100)
    save.bugs = readBugs(JSON.parse(JSON.stringify(save.bugs)))
    const retry = collect(save, i, max)
    assert.equal(retry.yen, 0)
    assert.ok(retry.record)
    assert.equal(collect(save, i, min).record, false)
    assert.deepEqual(save.bugs[id], { count: 3, best: max })
  }
  assert.equal(save.money, 900)
})

test('empty, legacy or damaged saves only keep valid observations', () => {
  assert.deepEqual(readBugs(), {})
  assert.deepEqual(
    readBugs({
      unknown: { count: 2, best: 43 },
      beetle: { count: -1, best: 60 },
      cicada: { count: 0, best: 55 },
      swallowtail: { count: 1, best: 515 },
      skimmer: { count: 2, best: 73 },
    }),
    { skimmer: { count: 2, best: 73 } },
  )
})
