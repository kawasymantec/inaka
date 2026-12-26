import test from 'node:test'
import assert from 'node:assert/strict'
import {
  advance,
  apply,
  count,
  growthTime,
  readGardens,
  recommend,
  target,
} from './rules.js'

test('normalizes four independent patches and clears invalid timers', () => {
  const values = readGardens([
    {
      cells: [null, 1, 4, 8, 4, 5],
      age: [1, 2, 4, 6, Infinity, 0],
      harvests: -4,
    },
    { cells: [4], age: [999], harvests: 2 },
  ])
  assert.equal(values.length, 4)
  assert.deepEqual(values[0], {
    cells: [0, 1, 4, 0, 4, 5],
    age: [0, 0, 4, 0, 0, 0],
    harvests: 0,
  })
  assert.equal(values[1].age[0], growthTime(0))
  assert.equal(values[1].harvests, 2)
  assert.equal(advance(values[1], 0), true)
  assert.equal(values[1].cells[0], 5)
  assert.notEqual(values[2].cells, values[3].cells)
  assert.deepEqual(readGardens(2), readGardens())
})

test('only the right implement advances a cell and only the sixth crop pays', () => {
  let gardens = readGardens()
  let payouts = 0
  for (let round = 1; round <= 3; round++) {
    for (const id of ['sickle', 'hoe', 'plant', 'can', 'pick']) {
      for (let i = 0; i < count; i++) {
        const state = gardens[0]
        assert.equal(recommend(state), id)
        assert.equal(apply(state, i, 'wrong'), false)
        if (id === 'pick') {
          if (!i) {
            assert.equal(apply(state, i, id), false)
            assert.equal(advance(state, 3), false)
            assert.equal(state.age[i], 3)
            assert.equal(advance(state, 7), true)
          }
        }
        if (apply(state, i, id) === 'harvest') payouts++
        assert.equal(apply(state, i, id), false)
        assert.equal(
          payouts,
          round - 1 + Number(id === 'pick' && i === count - 1),
        )
        gardens = readGardens(JSON.parse(JSON.stringify(gardens)))
      }
    }
    assert.equal(gardens[0].harvests, round)
    assert.deepEqual(gardens[0].cells, Array(count).fill(0))
  }
})

test('within reach, pick a cell facing the camera and ignore those behind', () => {
  const state = readGardens()[0]
  const cells = [
    { x: 0, z: 0.45, i: 0 },
    { x: 0.22, z: -0.47, i: 1 },
    { x: 0, z: -1, i: 2 },
    { x: 1, z: 0, i: 3 },
  ]
  const origin = { x: 0, z: 0 }
  const facing = (angle) => target(cells, state, 'sickle', origin, angle)?.i
  assert.equal(facing(0), 1)
  state.cells[1] = 1
  assert.equal(facing(0), 2)
  assert.equal(facing(Math.PI), 0)
  assert.equal(facing(-Math.PI / 2), 3)
  assert.equal(facing(Math.PI / 2), undefined)
  assert.equal(target(cells, state, 'sickle', { x: 0, z: 3 }, 0), undefined)
})
