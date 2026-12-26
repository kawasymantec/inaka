import test from 'node:test'
import assert from 'node:assert/strict'
import { challenge } from './bellsChallenge.js'
import { random } from './bellsInk.js'
const run = (seed, practice = false) => {
  const sounds = [],
    reports = []
  const c = challenge({
    random: random(seed),
    practice,
    status: (m) => reports.push(m),
    sound: (n) => sounds.push(n),
  })
  const frames = (n, dt = 0.05) => {
    for (let i = 0; i < n; i++) c.advance(dt)
  }
  const clue = () =>
    sounds
      .splice(0)
      .filter((s) => s.startsWith('bell'))
      .map((s) => +s.at(-1) - 1)
  return { g: c, frames, clue, reports }
}
const roundLengths = [2, 3, 3, 5, 5]
test('reverse rounds and early streaks for 256 seeds', () => {
  for (let s = 0; s < 256; s++) {
    const { g, frames, clue, reports } = run(s)
    g.strike(0)
    for (let i = 0; i < 5; i++) {
      const n = roundLengths[i]
      clue()
      frames(20 + n * 17)
      const cues = clue()
      assert.equal(g.phase, 'answer')
      assert.equal(cues.length, n)
      if (i === 2 || i === 4) {
        assert.notEqual(cues[0], cues.at(-1))
        cues.reverse()
      }
      assert.ok(reports.at(-1).hint.startsWith(g.order))
      cues.forEach(g.strike)
      assert.equal(g.points, 120 + 20 * i)
      assert.equal(g.phase, 'result')
      frames(40)
    }
    assert.equal(g.score, 800)
    assert.equal(g.phase, 'done')
  }
})
test('replay, timeout, wrong answers and recovery', () => {
  for (const p of [true, false]) {
    const { g, frames, clue, reports } = run(331, p)
    g.strike(0)
    frames(54)
    const notes = clue()
    g.strike(notes[0])
    clue()
    g.listenAgain()
    assert.equal(g.phase, 'prepare')
    frames(54)
    assert.deepEqual(clue(), notes)
    assert.equal(g.cursor, 0)
    g.listenAgain()
    assert.equal(g.phase, p ? 'prepare' : 'answer')
    if (p) frames(54)
    notes.forEach(g.strike)
    assert.equal(g.points, 100)
    assert.equal(g.streak, 1)
    assert.equal(g.replay, p)
    for (let j = 1; j < 5; j++) {
      frames(40 + 20 + roundLengths[j] * 17)
      assert.equal(g.phase, 'answer')
      if (j === 1) frames(130)
      if (j === 2) g.strike(g.notes[0])
      if (j === 3) {
        frames(61)
        g.answer.forEach(g.strike)
      }
      if (j === 4) {
        g.answer.forEach(g.strike)
      }
      assert.equal(g.phase, 'result')
      assert.equal(g.points, [100, 0, 0, 100, 140][j])
    }
    frames(40)
    assert.equal(g.score, 340)
    assert.equal(g.phase, 'done')
    assert.ok(reports.some(({ hint }) => hint.startsWith('時間切れ')))
  }
})
test('a round ends even without input, at 20 through 120 fps', () => {
  for (const rate of [20, 24, 30, 60, 90, 120]) {
    const { g, frames } = run(423)
    g.strike(2)
    frames(25 * rate, 1 / rate)
    assert.equal(
      g.phase === 'answer' ||
        g.phase === 'example' ||
        g.phase === 'prepare' ||
        g.phase === 'result',
      true,
    )
    frames(37 * rate, 1 / rate)
    assert.equal(g.phase, 'done')
    assert.equal(g.score, 0)
  }
})
