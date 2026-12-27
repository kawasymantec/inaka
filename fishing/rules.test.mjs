import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fishingRound } from './rules.js'
import { readFishing, recordCatch, species } from './record.js'

function cast(seed, speed = 0.6, narrow = false) {
  const round = fishingRound({ narrow, speed }, () => seed)
  const { state: r, step, strike } = round
  strike()
  assert.equal(r.phase, 'cast')
  while (r.phase === 'cast') step(0.02, false)
  assert.equal(r.phase, 'wait')
  return round
}

function bite(...args) {
  const round = cast(...args)
  const { state: r, step } = round
  let tapped = false
  while (r.phase === 'wait') {
    step(0.02, false)
    if (r.nibble > 0.6) tapped = true
  }
  assert.equal(tapped, true)
  assert.equal(r.phase, 'bite')
  return round
}

test('nibbles are false starts, a real bite has a limited window', () => {
  const early = cast(0.25)
  early.strike()
  assert.equal(early.state.reason, 'early')
  const late = bite(0.45)
  for (let i = 0; i < 90; i++) late.step(0.02, false)
  assert.equal(late.state.reason, 'late')
  assert.equal(late.state.phase, 'lost')
  late.strike()
  assert.equal(late.state.phase, 'cast')
})

test('holding continuously or releasing completely loses the fish', () => {
  for (const held of [true, false]) {
    for (const roll of [0.01, 0.51, 0.998]) {
      const run = bite(roll)
      run.strike()
      for (let i = 0; i < 200; i++) run.step(0.02, held)
      assert.equal(run.state.reason, held ? 'snap' : 'slack')
      const save = { money: 88, fishing: readFishing() }
      recordCatch(save, run.state)
      assert.equal(save.money, 88)
    }
  }
})

function land(roll, narrow, dt) {
  const round = bite(roll, 0.85, narrow)
  const r = round.state
  round.strike()
  let reel = true
  for (let i = 0; i < Math.ceil(24 / dt) && r.phase === 'fight'; i++) {
    if (r.tension > 0.63) reel = false
    else if (r.tension < 0.41) reel = true
    round.step(dt, reel)
  }
  assert.equal(r.phase, 'landed')
  return round
}

test('all species can be landed in a creek or the main river on a slow phone', () => {
  for (const dt of [1 / 12, 1 / 60]) {
    for (const narrow of [true, false]) {
      const caught = new Set()
      for (let i = 0; i < 50; i++)
        caught.add(land((i + 0.5) / 50, narrow, dt).state.fish.name)
      assert.deepEqual(caught, new Set(species.map((f) => f.name)))
    }
  }
})

test('one payout per cast and one personal best per species survive reload', () => {
  const save = { money: 100, fishing: readFishing() }
  const first = land(0.31, false, 0.02)
  const r = first.state
  recordCatch(save, r)
  assert.equal(save.money, 100 + r.paid.yen)
  assert.equal(r.paid.win, true)
  recordCatch(save, r)
  assert.equal(save.money, 100 + r.paid.yen)
  assert.equal(save.fishing.count, 1)
  assert.deepEqual(readFishing(save.fishing), save.fishing)
  const next = land(0.13, false, 0.02).state
  recordCatch(save, next)
  assert.equal(next.paid.win, false)
  assert.equal(save.fishing.count, 2)
  assert.equal(save.fishing.best[r.fish.id], r.length)
  first.strike()
  assert.equal(first.state.paid, null)
  assert.equal(first.state.phase, 'cast')
})

test('old and malformed progress cannot populate the record book', () => {
  const empty = { count: 0, best: {} }
  assert.deepEqual(readFishing(), empty)
  assert.deepEqual(
    readFishing({
      count: '1',
      best: { kawa: 2, oika: 220, ugui: 251.5, sake: 303 },
    }),
    empty,
  )
  assert.deepEqual(readFishing({ count: -1, best: { kawa: 118 } }), {
    count: 1,
    best: { kawa: 118 },
  })
})
