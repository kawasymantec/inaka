import { test } from 'node:test'
import assert from 'node:assert/strict'
import { paintWork, radius } from './paintRules.js'
function follow(w) {
  const step = w.task
  for (let i = w.progress; i < step.route.length; i += 2) {
    const r = w.trace(...step.route[i])
    if (r === 'next') return
    assert.equal(r, 'tracing')
  }
  assert.fail('Unreachable end of brushstroke')
}
for (const motif of ['楓', '千鳥', '蓮', '山桜']) {
  test(
    motif + ' has two reachable curves, colour steps and a gilt variant',
    () => {
      for (const gold of [false, true]) {
        const w = paintWork(motif, gold)
        assert.ok(w.progress > 0)
        assert.equal(w.canUndo, false)
        for (let i = 0; i < 2; i++) {
          const { route } = w.task
          assert.ok(route.length >= 52)
          for (const [x, y] of route)
            assert.ok(Math.abs(x) <= radius(y - 5) && y > 0 && y < 210)
          follow(w)
        }
        for (let i = 0; i < 2; i++) {
          assert.equal(w.task.kind, 'wash')
          assert.equal(w.choose(1 - i), 'wrong')
          assert.equal(w.press(0.4), 'pick')
          assert.equal(w.choose(i), 'loaded')
          assert.equal(w.press(1.47), 'ready')
          assert.equal(w.release(), 'next')
        }
        if (gold) {
          assert.equal(w.task.kind, 'gold')
          follow(w)
        }
        assert.equal(w.task.kind, 'done')
        w.undo()
        assert.equal(w.task.kind, gold ? 'gold' : 'wash')
      }
    },
  )
}
test('lifting or wandering off the curve keeps the last good point', () => {
  const w = paintWork('山桜', true)
  const initial = w.progress
  w.trace(...w.task.route[initial + 5])
  const current = w.progress
  assert.equal(w.trace(...w.task.route.at(-1)), 'outside')
  assert.equal(w.progress, current)
  assert.equal(w.trace(...w.task.route[initial]), 'tracing')
  assert.equal(w.progress, current)
  const restored = paintWork('山桜', true, w.snapshot())
  assert.deepEqual(restored.cursor, w.cursor)
  restored.undo()
  assert.equal(restored.progress, initial)
})
test('wash retries open a longer window, and a cancelled touch never finishes a stroke', () => {
  const w = paintWork('千鳥', false)
  w.guide(120)
  w.guide(120)
  assert.equal(w.step, 2)
  w.choose(0)
  w.press(0.3)
  assert.equal(w.release(), 'early')
  w.press(2.7)
  assert.equal(w.release(), 'late')
  assert.equal(w.misses, 2)
  assert.equal(w.press(2.65), 'ready')
  w.lift()
  assert.equal(w.release(), undefined)
  assert.equal(w.step, 2)
  w.press(3)
  assert.equal(w.release(), 'next')
  assert.equal(w.step, 3)
  assert.equal(w.selected, -1)
})
