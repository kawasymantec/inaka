import test from 'node:test'
import assert from 'node:assert/strict'
import { readFarmBest, payForField, cropPrice, fee } from './earnings.js'
import { fieldState, goal, pack, progress } from './rules.js'
import { readProgress, storeProgress, key } from '../progress.js'

test('only accepted production reports can pay and improve personal records', () => {
  const save = { money: 3200, farmBest: readFarmBest() }
  const base = { kind: 'tractor', quality: 88, coverage: goal }
  for (const invalid of [
    { kind: '__proto__' },
    { kind: 'none' },
    { kind: null },
    { quality: -1 },
    { quality: 101 },
    { quality: 45.5 },
    { quality: '99' },
    { coverage: goal - 1 },
    { coverage: 100.5 },
    { coverage: null },
  ]) {
    assert.deepEqual(payForField(save, { ...base, ...invalid }), {
      money: 0,
      record: false,
    })
  }
  assert.equal(save.money, 3200)
  assert.deepEqual(save.farmBest, readFarmBest())
  assert.deepEqual(payForField(save, base), { money: 1320, record: true })
  assert.deepEqual(payForField(save, base), { money: 1320, record: false })
  assert.equal(payForField(save, { ...base, quality: 75 }).record, false)
  assert.equal(
    payForField(save, { ...base, kind: 'planter', quality: 75 }).record,
    true,
  )
  assert.deepEqual(save.farmBest, { tractor: 88, planter: 75, cultivator: 0 })
  assert.equal(save.money, 3200 + 1320 * 2 + 1230 + 1430)
})

test('a 90 point finish adds 300 yen and the six-plant harvest bonus applies once at each barn', () => {
  for (const [kind, base] of Object.entries({
    tractor: 700,
    planter: 900,
    cultivator: 1200,
  })) {
    assert.equal(fee(kind, 0), base)
    assert.equal(fee(kind, 89), base + 620)
    assert.equal(fee(kind, 90), base + 630 + 300)
    assert.equal(fee(kind, 100), base + 700 + 300)
  }
  assert.deepEqual([1, 2, 3, 1].map(cropPrice), [1300, 900, 900, 1300])
})

test('village saves upgrade old progress and round-trip machine marks, tool progress and payouts together', (t) => {
  let raw = JSON.stringify({ money: 6850, step: 2 })
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem(k) {
        assert.equal(k, key)
        return raw
      },
      setItem(k, v) {
        assert.equal(k, key)
        raw = v
      },
    },
  })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  const read = () => readProgress(6, [])
  const save = read()
  assert.deepEqual(save.farmBest, readFarmBest())
  assert.equal(save.farmPlot, null)
  assert.equal(save.gardens.length, 4)
  assert.equal(save.money, 6850)
  save.gardens[0].harvests = 2
  save.gardens[1].cells[3] = 4
  save.gardens[1].age[3] = 2.507
  const field = fieldState('cultivator')
  field.grid.fill(1, 90)
  save.farmPlot = pack(field, 2)
  payForField(save, { kind: 'cultivator', quality: 95, coverage: 98 })
  assert.ok(storeProgress(save))
  const back = read()
  assert.deepEqual(back, save)
  assert.equal(
    progress(fieldState(back.farmPlot.kind, back.farmPlot.marks)),
    98,
  )
  raw = JSON.stringify({
    ...back,
    farmBest: { tractor: 100, planter: 105, cultivator: -1 },
    farmPlot: { ...back.farmPlot, barn: 0 },
    gardens: [null],
  })
  const repaired = read()
  assert.deepEqual(repaired.farmBest, {
    tractor: 100,
    planter: 0,
    cultivator: 0,
  })
  assert.equal(repaired.farmPlot, null)
  assert.deepEqual(repaired.gardens[0].cells, [0, 0, 0, 0, 0, 0])
  assert.equal(repaired.money, back.money)
  assert.equal(repaired.step, 2)
})
