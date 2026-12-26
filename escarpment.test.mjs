import { registerHooks } from 'node:module'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cutEscarpment } from './escarpment.js'

registerHooks({
  load(url, context, next) {
    return next(
      url,
      url.endsWith('.json')
        ? { ...context, importAttributes: { type: 'json' } }
        : context,
    )
  },
})
const { ground } = await import('./terrain.js')
const { roadMargin, riverMargin } = await import('./collision.js')
function changes() {
  const samples = []
  cutEscarpment({
    ground,
    roadMargin,
    riverMargin,
    adjustGround: (x, z, offset) => samples.push([x, z, offset]),
  })
  return samples
}

test('natural ledges leave the road, the falls, watercourses and level ground intact', () => {
  const cells = changes()
  assert.ok(cells.length > 1000)
  let up = 0,
    down = 0
  for (const [x, z, offset] of cells) {
    assert.ok(Number.isFinite(offset) && Math.abs(offset) < 6)
    assert.ok(x > -121 && x < 143 && z > 454 && z < 600)
    assert.ok(roadMargin(x, z) < -2.8)
    assert.ok(riverMargin(x, z) < -3)
    assert.ok(
      Math.hypot(
        ground(x + 5, z) - ground(x - 5, z),
        ground(x, z + 5) - ground(x, z - 5),
      ) > 6.85,
    )
    if (offset > 1) up++
    if (offset < -1) down++
  }
  assert.ok(up > 10 && down > 10)
  assert.deepEqual(cells, changes())
})
