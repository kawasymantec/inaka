import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  kilnSites as s,
  kilnBlocked as blocked,
  sections,
} from './kilnSpace.js'

test('every prompt has space for Haru and a clear approach from the trail', () => {
  for (const [name, p] of Object.entries(s)) {
    if (name === 'seal') continue // crest is a target on the moving wall
    const opened = Number(name === 'ashes')
    assert.ok(!blocked(p.x, p.z, 0.36, opened), name)
    for (let i = 0; i <= 200; i++) {
      const t = i / 200
      assert.ok(
        !blocked(0, s.entry.z + t * (p.z - s.entry.z), 0.31, opened),
        name,
      )
      assert.ok(!blocked(p.x * t, p.z, 0.31, opened), name)
    }
  }
})
test('the stone and side walls stop projectiles before and during the lift', () => {
  assert.ok(!blocked(s.seal.x, s.seal.z, 0.02, 0))
  for (const x of [-9, -3, -1.75, -1, 0, 1.75, 4, 9]) {
    assert.ok(blocked(x, -9.8, 0.02, 0))
    assert.ok(blocked(x, -10.5, 0.02, 0.8))
    if (Math.abs(x) >= 1.75) assert.ok(blocked(x, -10.5, 0.02, 1))
  }
  for (const [z, w] of sections) assert.ok(blocked(w, z, 0.02, 1))
  assert.ok(blocked(1.5, -9.63, 0.3, 1))
  assert.ok(!blocked(1.4, -9.63, 0.3, 1))
})

test('the player, camera and a projectile collide with all solid props', () => {
  const props = [
    [-3.32, 27],
    [3, 26.14],
    [3, 29.54],
    [2.22, 14.41],
    [-1.63, 35.43],
    [-2.15, 12.8],
    [-1.63, 37.68],
    [-8, 3.86],
    [9, 1],
    [-6.52, 7.81],
    [6.81, 8.4],
    [4.55, -8.77],
    [2.09, -9.39],
    [0, -17.17],
  ]
  for (const [x, z] of props)
    for (const radius of [0, 0.119, 0.282]) {
      assert.ok(blocked(x, z, radius, 1), [x, z, radius].join(', '))
    }
})
test('the keeper has a clear line into the arena, and both flanks are walkable', () => {
  for (let i = 0; i <= 100; i++) {
    const t = i / 100
    assert.ok(
      !blocked(s.keeper.x * (1 - t), s.keeper.z * (1 - t) + 1.3 * t, 0.72),
    )
    for (const x of [-4, 0, 4]) assert.ok(!blocked(x, 5 - 12 * t, 0.72))
  }
  assert.ok(blocked(0, -10.48, 0.282, 0.829))
  assert.ok(!blocked(0, -10.48, 0.282, 0.83))
})
