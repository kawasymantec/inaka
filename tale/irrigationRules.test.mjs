import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rounds, flow, hint } from './irrigationRules.js'

const total = (a) => a.reduce((sum, n) => sum + n, 0)
for (const [stage, round] of rounds.entries()) {
  test(round.name + ' conserves water and has a single solution', () => {
    const supply = total(round.supply)
    assert.equal(total(round.target), supply)
    assert.equal(flow(round, round.start).solved, false)
    const answers = []
    for (let k = 0; k < 3 ** round.gates; ++k) {
      const gates = round.start.map((v, i) =>
        i < round.gates ? Math.floor(k / 3 ** i) % 3 : v,
      )
      const out = flow(round, gates)
      const { upstream, lower, downstream, fields } = out
      assert.equal(total(upstream), supply)
      assert.equal(total(lower), total(downstream))
      assert.equal(total(fields), supply)
      assert.equal(total(out.balance), 0)
      assert.ok(
        [...upstream, ...downstream, ...fields].every(
          (n) => Number.isInteger(n) && n >= 0,
        ),
      )
      if (out.solved) answers.push(gates)
      assert.equal(hint(stage, gates, 0), null)
      assert.ok(hint(stage, gates, 1).line)
      assert.ok(hint(stage, gates, 2).line)
      for (let t = 0; t < 2 * round.gates; t++) {
        const next = hint(stage, gates, 3)
        if (!next) break
        assert.ok(next.index >= 0 && next.index < round.gates)
        gates[next.index] = (gates[next.index] + 1) % 3
      }
      assert.equal(flow(round, gates).solved, true)
      assert.equal(hint(stage, gates, 3), null)
    }
    assert.equal(answers.length, 1)
    assert.ok(
      answers[0].slice(0, round.gates).every((g, i) => g !== round.start[i]),
    )
  })
}
test('fixed stone forks split incoming water even with the handles absent', () => {
  const round = rounds[0]
  const f = flow(round, [1, 2, 0])
  assert.deepEqual(f.upstream, [2, 2, 0, 8, 4, 0])
  assert.deepEqual(f.lower, [2, 12])
  assert.deepEqual(f.downstream, [1, 1, 6, 6])
  assert.deepEqual(f.fields, [3, 7, 6])
  assert.deepEqual(f.balance, [0, 0, 0])
})
