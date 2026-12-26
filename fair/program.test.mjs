import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readProgress, storeProgress, key } from '../progress.js'
import {
  readFair,
  enterRound,
  choosePin,
  charges,
  games,
  countStamps,
  stampPrize,
} from './program.js'

test('old saves retain story and money, invalid fair data cannot grant items', () => {
  let text = '{"step":4,"money":10400,"extras":["夏の草刈り"]}'
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem(k) {
        assert.equal(k, key)
        return text
      },
      setItem(k, s) {
        assert.equal(k, key)
        text = s
      },
    },
    configurable: true,
  })
  const read = () => readProgress(6, ['夏の草刈り'])
  try {
    const previous = read()
    assert.deepEqual(previous.extras, ['夏の草刈り'])
    assert.equal(previous.step, 4)
    assert.equal(previous.money, 10400)
    assert.deepEqual(previous.fair, readFair())
    for (const bad of [
      0,
      '',
      null,
      { tickets: -2, pin: 0, pins: [1, 'yes'], best: [-4, 1.1, null, '0'] },
    ]) {
      text = JSON.stringify({ ...previous, fair: bad })
      assert.deepEqual(read(), previous)
    }
    previous.fair.tickets = 14
    choosePin(previous.fair, 5)
    enterRound(previous, 2).finish(90)
    assert.ok(storeProgress(previous))
    assert.deepEqual(read(), previous)
    text = '{'
    assert.equal(read().money, 3000)
  } finally {
    delete globalThis.localStorage
  }
})
test('a round charges and awards exactly once, including interruptions', () => {
  const save = { money: 0, fair: readFair() }
  for (const [i, game] of games.entries()) {
    save.money = game.fee - 1
    const before = structuredClone(save)
    assert.equal(enterRound(save, i), null)
    const demo = enterRound(save, i, true)
    assert.equal(demo.finish(9999).practice, true)
    assert.deepEqual(save, before)
    save.money = game.fee
    const a = enterRound(save, i)
    assert.equal(save.money, 0)
    assert.equal(a.finish(-7), null)
    a.fail()
    a.fail()
    assert.equal(save.money, game.fee)
    assert.equal(a.finish(9999), null)
    const b = enterRound(save, i)
    b.cancel()
    b.fail()
    assert.equal(b.finish(9999), null)
    assert.equal(save.money, 0)
    assert.deepEqual(save.fair, readFair())
    for (const [tier, score] of [0, ...game.threshold].entries()) {
      save.money = game.fee
      save.fair = readFair()
      const r = enterRound(save, i)
      const result = r.finish(score)
      assert.equal(result.tier, tier)
      r.fail()
      assert.equal(r.finish(score), null)
      assert.equal(save.money, [0, 0, game.fee, game.fee + 200][tier])
      assert.equal(save.fair.tickets, [1, 2, 3, 5][tier])
      assert.equal(save.fair.best[i], score)
      assert.equal(countStamps(save.fair), 1)
    }
    save.fair = readFair()
  }
})
test('the four-stall prize is paid once and a worse score preserves the record', () => {
  const save = { money: 3000, fair: readFair() }
  let balance = save.money
  for (const i of [2, 0, 2, 3, 0, 1, 1, 2]) {
    const firstSet = countStamps(save.fair) === 3 && i === 1
    const score = save.fair.best[i] === -1 ? 10 : 0
    const result = enterRound(save, i).finish(score)
    assert.equal(result.bonus, firstSet ? stampPrize : 0)
    balance += result.bonus - games[i].fee
    assert.equal(save.money, balance)
    assert.equal(save.fair.best[i], 10)
  }
  assert.equal(
    save.money,
    3000 -
      games.reduce((sum, g) => sum + 2 * g.fee, 0) +
      games[3].fee -
      games[2].fee +
      1200,
  )
})
test('each accessory costs tickets only the first time', () => {
  const state = readFair()
  for (const i of [null, -2, 0.5, 6, NaN]) assert.ok(!choosePin(state, i))
  for (const [i, price] of charges.entries()) {
    state.tickets = price - 1
    assert.ok(!choosePin(state, i))
    assert.equal(state.pin, -1)
    state.tickets++
    assert.ok(choosePin(state, i))
    assert.equal(state.pin, i)
    assert.ok(choosePin(state, -1))
    assert.ok(choosePin(state, i))
    assert.equal(state.tickets, 0)
    assert.ok(choosePin(state, -1))
  }
})
test('four different first prizes earn the master tickets exactly once across sessions', () => {
  const save = { money: 8000, fair: readFair() }
  for (let i = 0; i < games.length; i++) {
    const below = enterRound(save, i).finish(games[i].threshold[2] - 1)
    assert.equal(below.tier, 2)
    assert.equal(below.master, 0)
  }
  let tickets = 12
  for (const [turn, booth] of [2, 0, 3, 2, 1, 0, 1, 2, 3].entries()) {
    const attempt = enterRound(save, booth)
    const result = attempt.finish(games[booth].threshold[2])
    assert.equal(result.master, turn === 4 ? 8 : 0)
    tickets += 5 + (turn === 4 ? 8 : 0)
    assert.equal(save.fair.tickets, tickets)
    assert.equal(result.bonus, 0)
    assert.equal(attempt.finish(9999), null)
    save.fair = readFair(JSON.parse(JSON.stringify(save.fair)))
  }
})
