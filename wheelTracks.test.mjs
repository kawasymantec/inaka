import assert from 'node:assert/strict'
import { wheelTracks } from './wheelTracks.js'

// Test the actual two-channel texture rather than a second pressure model.
for (const angle of [0, 0.146, 1.05, Math.PI / 2, Math.PI, -2.71]) {
  const { texture, area, update } = wheelTracks()
  const { data, width } = texture.image
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const at = (u, v) => ({
    x: -265.55 + u * c + v * s,
    z: -315.18 + v * c - u * s,
    c,
    s,
  })
  function read(u, v) {
    const p = at(u, v)
    const i = Math.floor((p.x - area.x) * area.z * width)
    const j = Math.floor((p.z - area.y) * area.z * width)
    assert.ok(i >= 0 && i < width && j >= 0 && j < width)
    const k = 2 * (i + j * width)
    return Math.max(data[k], data[k + 1])
  }
  update(0, at(0, 0))
  const first = texture.version
  update(0.3, at(0, 0))
  assert.equal(first, texture.version)
  assert.equal(read(0, 0), 205)
  for (const u of [-0.648, 0.648]) {
    assert.equal(read(u, -0.905), 255)
    assert.equal(read(u, 1.017), 255)
  }
  // Maximum distance between renders on a slow device. Force several
  // texture shifts and check that neither reversing nor turning the
  // corner of the grid can open a gap between the tyre stamps.
  for (let j = 1; j <= 4; j++) update(0.3 + j * 0.14, at(0, -j * 2.38))
  for (let v = -9; v < 0; v += 0.063) {
    for (const u of [-0.648, 0.648]) assert.ok(read(u, v) > 195)
    assert.equal(read(1.2, v), 0)
  }
  update(1.35, at(0, -9.52))
  assert.equal(read(0, -6), 0)
  assert.ok(read(0.648, -6) > 170)
  update(4, at(0, -9.52))
  assert.equal(read(0.648, -6), 0)
  assert.equal(read(0.648, -9.52 + 1.017), 255)
  update(4.14, at(0, -7.14))
  assert.ok(read(0.648, -9.51) > 226)
  update(4.17, at(0, 2))
  assert.equal(read(0.648, -7.14), 0, 'teleport must not leave a track')
  update(4.5, null)
  update(7.6, null)
  assert.equal(area.w, 0)
  assert.ok(data.every((x) => x === 0))
}
console.log('Tyres, undercarriage, reversing, grid shifts and recovery passed')
