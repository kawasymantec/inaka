import assert from 'node:assert/strict'
import test from 'node:test'
import { collection, readCollection, purchase } from './catalog.js'
import { readProgress, storeProgress } from '../progress.js'

test('each workshop has its own pot, seller and story', () => {
  assert.equal(collection.length, 35)
  for (const field of ['id', 'name', 'shop', 'story', 'product'])
    assert.equal(new Set(collection.map((a) => a[field])).size, 35, field)
  assert.equal(new Set(collection.map((a) => a.pattern)).size, 12)
  assert.equal(new Set(collection.map((a) => a.form)).size, 3)
})
test('only affordable first purchases are charged, with tickets at each milestone', () => {
  const total = collection.reduce((n, a) => n + a.price, 0)
  const save = { money: total, pots: [], fair: { tickets: 0 } }
  assert.equal(purchase(save, -1), null)
  for (const item of collection) {
    const expected =
      [2, 5, 8, 15][[3, 12, 24, 35].indexOf(item.number + 1)] ?? 0
    const old = save.money
    assert.deepEqual(purchase(save, item.id), {
      tickets: expected,
      count: item.number + 1,
    })
    assert.equal(purchase(save, item.id), null)
    assert.equal(save.money, old - item.price)
  }
  assert.equal(save.money, 0)
  assert.equal(save.fair.tickets, 30)
  save.pots = []
  assert.equal(purchase(save, collection[0].id), null)
  assert.equal(save.money, 0)
})
test('loading a collection preserves order and filters missing and duplicate lots', () => {
  const [a, b] = collection
  assert.deepEqual(readCollection([]), [])
  assert.deepEqual(readCollection({ length: 5 }), [])
  assert.deepEqual(readCollection([b.id, b.id, a.id, null, 3, '', 1e70]), [
    b.id,
    a.id,
  ])
})
test('reload an old festival save and keep both the old data and a new purchase', () => {
  let data = JSON.stringify({
    step: 6,
    money: 2470,
    fair: { tickets: 5 },
    extras: ['回覧板の行方'],
  })
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => data,
      setItem: (k, v) => {
        data = v
      },
    },
  })
  try {
    const load = () => readProgress(6, ['回覧板の行方'])
    const s = load()
    assert.deepEqual(s.pots, [])
    purchase(s, collection[1].id)
    assert.ok(storeProgress(s))
    const check = load()
    assert.equal(check.step, 6)
    assert.equal(check.money, 2470 - collection[1].price)
    assert.equal(check.fair.tickets, 5)
    assert.deepEqual(check.pots, [collection[1].id])
    assert.deepEqual(check.extras, ['回覧板の行方'])
  } finally {
    if (descriptor)
      Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  }
})
