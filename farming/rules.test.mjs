import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  equipment,
  machineState,
  fieldState,
  drive,
  nextPass,
  progress,
  score,
  liftMark,
  inside,
  pack,
  readFarmPlot,
} from './rules.js'
for (const kind of Object.keys(equipment)) {
  test(kind + ' reaches the whole bed and records only forward work', () => {
    for (const hz of [30, 60, 120]) {
      const m = machineState(kind),
        field = fieldState(kind)
      const forward = { throttle: 1, turn: 0 }
      for (let n = 0; n < hz; n++) drive(m, field, forward, 1 / hz)
      assert.equal(field.count, 0)
      m.down = true
      for (let n = 0; n < 3 * hz; n++)
        drive(m, field, { throttle: -1, turn: 0 }, 1 / hz)
      const count = field.count
      for (let n = 0; n < 3 * hz; n++)
        drive(m, field, { throttle: -1, turn: 0 }, 1 / hz)
      assert.equal(field.count, count)
      assert.ok(inside(m))
      const time = 14 / m.unit.work + 1
      for (let p = 0; p < m.unit.tracks; p++) {
        Object.assign(m, nextPass(m, field), { speed: 0, down: true })
        for (let n = 0; n < time * hz; n++) {
          drive(m, field, forward, 1 / hz)
          if (absPass(m)) break
        }
      }
      assert.equal(progress(field), 100)
      assert.ok(score(field).quality >= 78)
      const saved = pack(field, kind === 'cultivator' ? 1 : 0)
      assert.deepEqual(readFarmPlot(saved), saved)
      assert.deepEqual(fieldState(kind, saved.marks).grid, field.grid)
    }
  })
  test(kind + ' can steer and reverse away from a field edge', () => {
    const m = machineState(kind),
      f = fieldState(kind)
    for (let n = 0; n < 800; n++)
      drive(m, f, { throttle: 1, turn: n < 18 ? 1 : 0 }, 0.025)
    assert.ok(inside(m))
    assert.ok(m.hit)
    const prev = m.u
    for (let n = 0; n < 35; n++) drive(m, f, { throttle: -1, turn: 0 }, 0.025)
    assert.equal(m.hit, false)
    assert.notEqual(m.u, prev)
  })
}
function absPass(m) {
  return Math.abs(m.v) > 5.5 + m.unit.reach
}
test('unsupported plots and invalid save data cannot be restored', () => {
  for (const bad of [
    null,
    {},
    false,
    { kind: 'planter', barn: 9 },
    { kind: 'toString', barn: 0, marks: 'a'.repeat(900) },
    { kind: 'tractor', barn: 1, marks: 'a'.repeat(901) },
    { kind: 'cultivator', barn: 3, marks: 'b'.repeat(900) },
  ])
    assert.equal(readFarmPlot(bad), null)
})
import { beginTurn } from './turns.js'
for (const kind of Object.keys(equipment)) {
  test(
    kind +
      ' can finish every strip using real three-point turns from the outer edges',
    () => {
      for (const excess of [0.08, 1.5]) {
        const m = machineState(kind),
          f = fieldState(kind),
          dt = 0.025
        m.down = true
        for (let i = 0; i < m.unit.tracks; i++) {
          for (let t = 0; t < 26; t += dt) {
            drive(m, f, { throttle: 1, turn: 0 }, dt)
            if (Math.cos(m.yaw) * m.v > 5.4 + m.unit.reach + excess) break
          }
          liftMark(m, f)
          if (i === m.unit.tracks - 1) break
          const turn = beginTurn(m)
          assert.ok(turn, JSON.stringify([kind, i, m.u, m.v, m.yaw]))
          for (let t = 0; t < 10; t += dt) {
            const finished = turn(dt)
            assert.ok(inside(m))
            if (finished) break
          }
        }
        assert.equal(progress(f), 100)
        assert.ok(
          excess < 0.2 ? score(f).quality >= 97 : score(f).quality <= 85,
        )
      }
    },
  )
}
test('lifting the implement at the bank rewards timing and cannot be repeated', () => {
  const m = machineState('tractor'),
    f = fieldState('tractor')
  const straight = { throttle: 1, turn: 0 }
  m.down = true
  assert.equal(liftMark(m, f), undefined)
  while (m.v < 5.4 + m.unit.reach + 0.02) drive(m, f, straight, 0.025)
  assert.equal(liftMark(m, f), 100)
  assert.equal(liftMark(m, f), undefined)
  assert.equal(score(f).edge, 25)
  const distance = f.travel
  for (let i = 0; i < 360; i++) drive(m, f, straight, 0.025)
  assert.equal(score(f).edge, 25)
  assert.ok(f.travel >= distance)
})
test('a reversed, lifted or empty pass cannot collect finishing points', () => {
  for (const kind of Object.keys(equipment)) {
    const m = machineState(kind),
      f = fieldState(kind)
    m.v = 5.4 + m.unit.reach
    for (const down of [false, true]) {
      m.down = down
      assert.equal(liftMark(m, f), undefined)
    }
    assert.equal(score(f).edge, 0)
  }
})
