import test from 'node:test'
import assert from 'node:assert/strict'
import {
  readTale,
  study,
  collect,
  chooseRoute,
  advance,
  hang,
  resetEvening,
  ready,
  isYoung,
  canSwitchAge,
  looksYoung,
  lockedHour,
} from './chronicle.js'
import { recordHunt } from '../hunt/record.js'

test('each route is gated by three distinct motifs, mountain trip optional', () => {
  let s = readTale()
  assert.equal(chooseRoute(s, 'time', '楓'), false)
  assert.equal(study(s, '千鳥'), true)
  assert.equal(collect(s, '千鳥'), true)
  assert.equal(s.focus, '')
  assert.equal(collect(s, '千鳥'), false)
  assert.equal(collect(s, '山桜'), false)
  for (const m of ['楓', '蓮']) assert.equal(collect(s, m), true)
  assert.equal(chooseRoute(s, 'time', '山桜'), false)
  assert.equal(chooseRoute(s, 'time', '蓮'), true)
  assert.equal(lockedHour(s), 1087)
  assert.equal(chooseRoute(s, 'hearth', '楓'), false)
  assert.equal(advance(s, 'time', 2), false)
  assert.equal(advance(s, 'night', 1), false)
  for (let i = 1; i <= 5; i++) {
    assert.equal(advance(s, 'time', i), true)
    s = readTale(JSON.parse(JSON.stringify(s)), 5)
    assert.equal(isYoung(s), i < 5)
    assert.equal(ready(s), i === 5)
    assert.equal(advance(s, 'time', i), false)
  }
  assert.equal(hang(s), true)
  assert.equal(s.display, '蓮')
  assert.equal(s.gold, false)
  assert.equal(lockedHour(s), 0)
  s = readTale(s, 6)
  for (const route of ['night', 'hearth', 'hearth']) {
    resetEvening(s)
    s.hunt.stage = 4
    recordHunt({ tale: s }, { success: true, score: 200 })
    assert.equal(chooseRoute(s, route, '山桜'), true)
    for (let i = 1; i <= (route === 'night' ? 4 : 1); i++)
      assert.equal(advance(s, route, i), true)
    assert.equal(hang(s), false)
    assert.equal(s.display, '山桜')
    assert.equal(s.gold, true)
  }
  assert.deepEqual(s.endings, ['time', 'night', 'hearth'])
  assert.equal(s.hunt.best, 200)
})

test('SF ending unlocks a saved appearance without changing story clues', () => {
  const old = { motifs: ['楓', '千鳥', '蓮'], endings: ['time'], hung: true }
  const cleared = readTale(old, 6)
  assert.ok(canSwitchAge(cleared))
  assert.equal(looksYoung(cleared), false)
  for (const endings of [[], ['night', 'hearth']]) {
    const s = readTale({ ...old, endings, freeYoung: true }, 6)
    assert.equal(canSwitchAge(s), false)
    assert.equal(s.freeYoung, false)
  }
  assert.equal(readTale({ ...old, freeYoung: 'yes' }, 6).freeYoung, false)
  const young = readTale({ ...old, freeYoung: true }, 6)
  assert.ok(looksYoung(young))
  assert.equal(isYoung(young), false)
  assert.ok(chooseRoute(young, 'night', '千鳥'))
  assert.ok(canSwitchAge(young))
  assert.ok(looksYoung(readTale(young, 5)))
})

test('SF replay temporarily overrides the saved choice, including on reload', () => {
  for (const freeYoung of [true, false]) {
    let s = readTale(
      { motifs: ['楓', '千鳥', '蓮'], endings: ['time'], freeYoung },
      6,
    )
    assert.ok(chooseRoute(s, 'time', '千鳥'))
    for (let stage = 0; stage <= 5; stage++) {
      if (stage) assert.ok(advance(s, 'time', stage))
      s = readTale(s, 5)
      assert.equal(canSwitchAge(s), false)
      assert.equal(looksYoung(s), stage > 0 && stage < 5)
      const abandoned = structuredClone(s)
      resetEvening(abandoned)
      assert.equal(looksYoung(abandoned), freeYoung)
    }
    assert.equal(hang(s), false)
    assert.equal(looksYoung(s), freeYoung)
    assert.ok(canSwitchAge(s))
  }
})

test('a fourth motif found after choosing a design belongs to the next bell', () => {
  for (const painted of [false, true]) {
    let s = readTale({ motifs: ['楓', '千鳥', '蓮'] }, 5)
    assert.ok(chooseRoute(s, 'hearth', '千鳥'))
    if (painted) assert.ok(advance(s, 'hearth', 1))
    s.hunt.stage = 4
    assert.ok(recordHunt({ tale: s }, { success: true, score: 214 }))
    s = readTale(JSON.parse(JSON.stringify(s)), 5)
    assert.equal(s.motifs.length, 4)
    assert.equal(s.selectedGold, false)
    if (!painted) assert.ok(advance(s, 'hearth', 1))
    assert.ok(hang(s))
    s = readTale(s, 6)
    assert.equal(s.display, '千鳥')
    assert.equal(s.gold, false)

    // Revisiting the kiln must not repaint the bell still hanging at the gate.
    resetEvening(s)
    assert.ok(chooseRoute(s, 'time', '楓'))
    assert.ok(advance(s, 'time', 1))
    s = readTale(s, 5)
    assert.ok(isYoung(s))
    assert.equal(s.selectedGold, true)
    assert.equal(s.display, '千鳥')
    assert.equal(s.gold, false)
    resetEvening(s)
    assert.equal(s.selectedGold, false)
    assert.ok(chooseRoute(s, 'hearth', '山桜'))
    assert.ok(advance(s, 'hearth', 1))
    assert.equal(hang(s), false)
    assert.equal(s.display, '山桜')
    assert.equal(s.gold, true)
  }
})

test('old saves infer the finish of a pending design from available motifs', () => {
  const raw = {
    motifs: ['楓', '蓮', '千鳥'],
    route: 'night',
    stage: 4,
    selected: '蓮',
  }
  assert.equal(readTale(raw, 5).selectedGold, false)
  assert.equal(readTale({ ...raw, selectedGold: true }, 5).selectedGold, false)
  raw.motifs.push('山桜')
  assert.equal(readTale({ ...raw, selectedGold: 'yes' }, 5).selectedGold, false)
  const s = readTale(raw, 5)
  assert.equal(s.selectedGold, true)
  assert.ok(hang(s))
  assert.equal(s.gold, true)
  assert.equal(s.selectedGold, false)
})

test('completed saves, unclaimed final rewards and corrupt saves', () => {
  const done = readTale(undefined, 6)
  assert.equal(done.hung, true)
  assert.equal(done.legacy, false)
  const old = readTale(undefined, 5)
  assert.equal(ready(old), true)
  assert.equal(ready(readTale(old, 5)), true)
  assert.equal(hang(old), true)
  assert.equal(hang(old), false)
  const past = readTale(undefined, 5)
  study(past, '楓')
  assert.equal(ready(past), false)
  const invalid = readTale(
    {
      motifs: ['楓', '楓', 0, '<script>'],
      selected: '楓',
      route: 'time',
      stage: 2,
      east: 2,
      north: 2,
      focus: '未知',
    },
    5,
  )
  assert.deepEqual(invalid.motifs, ['楓'])
  assert.equal(invalid.north, 0)
  assert.equal(invalid.route, '')
  assert.equal(invalid.focus, '')
  assert.equal(isYoung(invalid), false)
  for (const value of [null, [], {}, 'time', true, 3, NaN]) {
    const state = readTale(
      { motifs: value, route: value, stage: value, hunt: value },
      5,
    )
    assert.equal(ready(state), false)
    assert.equal(isYoung(state), false)
  }
})
