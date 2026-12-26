import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readHunt, recordHunt } from './record.js'
import { readProgress, storeProgress } from '../progress.js'

test('old or malformed data never unlocks an invalid trail', () => {
  for (const raw of [
    null,
    [],
    { stage: -1, best: 301, rewarded: 'yes' },
    { stage: 5, best: -1 },
    { stage: 2.5, best: 3.2 },
  ]) {
    assert.deepEqual(readHunt(raw), { stage: 0, best: 0, rewarded: false })
  }
})
test('practice, premature claims and escapes do not grant a fragment', () => {
  const save = { tale: { hunt: readHunt(), motifs: ['楓'] } }
  const round = { success: true, score: 220, practice: false }
  assert.equal(recordHunt(save, round), false)
  save.tale.hunt.stage = 4
  assert.equal(recordHunt(save, { ...round, practice: true }), false)
  assert.equal(recordHunt(save, { ...round, success: false }), false)
  assert.deepEqual(save.tale, {
    hunt: { stage: 4, best: 0, rewarded: false },
    motifs: ['楓'],
  })
})
test('only one 山桜 can be claimed, while a later high score is recorded', () => {
  const save = {
    step: 3,
    money: 4750,
    tale: { hunt: readHunt({ stage: 4 }), motifs: ['楓'], west: 2 },
  }
  const round = { success: true, score: 220, practice: false }
  assert.equal(recordHunt(save, round), true)
  assert.equal(recordHunt(save, { ...round, score: 300 }), false)
  assert.equal(recordHunt(save, round), false)
  assert.deepEqual(save, {
    step: 3,
    money: 4750,
    tale: {
      hunt: { stage: 4, best: 300, rewarded: true },
      motifs: ['楓', '山桜'],
      west: 2,
    },
  })
})
test('reload retains each stop, one reward, and the original chapter', () => {
  let state = JSON.stringify({ step: 2, money: 2150 })
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: () => state,
        setItem: (_, data) => {
          state = data
        },
      },
    })
    const read = () => readProgress(6, [])
    const save = read()
    assert.deepEqual(save.tale.hunt, readHunt())
    for (let i = 1; i < 5; i++) {
      save.tale.hunt.stage = i
      assert.equal(storeProgress(save), true)
      assert.equal(read().tale.hunt.stage, i)
    }
    const round = { success: true, score: 300, practice: false }
    assert.equal(recordHunt(save, round), true)
    storeProgress(save)
    const latest = read()
    assert.equal(recordHunt(latest, round), false)
    assert.equal(latest.tale.motifs.filter((m) => m === '山桜').length, 1)
    assert.equal(latest.money, 2150)
    assert.equal(latest.step, 2)
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  }
})
