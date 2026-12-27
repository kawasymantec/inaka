import assert from 'node:assert/strict'
import test from 'node:test'
import { storeRoofs } from './roofShade.js'

test('遠景の屋根は向きと標高を保ち、樹木の遮蔽を上書きしない', () => {
  const size = 21
  const data = new Uint8Array(size * size * 2)
  const height = (x, z) => data[2 * (x + 10 + (z + 10) * size) + 1]
  for (let i = 0; i < data.length; i += 2) data[i] = (i * 43) % 255
  const before = data.filter((_, i) => i % 2 === 0)
  // Overhang volumes in collision.js use half-extents and a rotated basis.
  const roof = {
    x: -779,
    z: -1379,
    w: 7,
    d: 3,
    c: 0,
    s: 1,
    underside: 102,
    top: 105,
  }
  storeRoofs(data, size, size, [roof])
  assert.equal(height(0, 0), 104)
  assert.equal(height(0, -3), height(0, 3))
  assert.equal(height(0, 3), 104)
  assert.equal(height(4, 0), 0)
  // The final 3 m beyond the eaves fall below ground to soften filtering.
  const edge = height(3, 0)
  assert.ok(edge < 96)
  assert.ok(height(1, 0) < height(0, 0))
  storeRoofs(data, size, size, [
    { ...roof, underside: 96, top: 99 },
    { ...roof, c: 1, s: 0, underside: undefined },
    { ...roof, c: 1, s: 0, d: 0.16 },
  ])
  assert.equal(height(0, 0), 104)
  assert.equal(height(3, 0), edge)
  assert.deepEqual(
    data.filter((_, i) => i % 2 === 0),
    before,
  )
})
