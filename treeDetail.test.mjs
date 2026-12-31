import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  crownLimit,
  shadowLimit,
  crownReach,
  selectTrees,
  treeRadii,
} from './treeDetail.js'

test('a full stand changes detail continuously and never exceeds either budget', () => {
  const grove = Array.from({ length: 81 }, (_, i) => ({
    x: 2 * (i % 9) - 8,
    z: 2 * Math.floor(i / 9) - 8,
  }))
  let previous
  for (let i = -500; i <= 500; i++) {
    selectTrees(grove, i * 0.04, 0)
    const { z: range, w: shadow } = treeRadii.value
    assert.ok(shadow <= range && range <= crownReach)
    assert.ok(grove.filter((t) => t.d < range).length <= crownLimit)
    assert.ok(grove.filter((t) => t.d < shadow).length <= shadowLimit)
    assert.ok(grove.every((t, j) => !j || grove[j - 1].d <= t.d))
    if (previous) {
      // Crossing a cell, or exchanging two equally near trees, should
      // never move either fade boundary faster than the viewer.
      assert.ok(Math.abs(previous.range - range) <= 0.040001)
      assert.ok(Math.abs(previous.shadow - shadow) <= 0.040001)
    }
    previous = { range, shadow }
  }
  assert.equal(grove.length, 81)
})

test('the cached group can promote a previously distant tree without a new spatial query', () => {
  const trees = Array.from({ length: 11 }, (_, i) => ({ x: i - 5, z: 0 }))
  const edge = trees.at(-1)
  selectTrees(trees, -0.2, 0)
  assert.ok(edge.d > treeRadii.value.z)
  selectTrees(trees, 0.2, 0)
  assert.ok(edge.d < treeRadii.value.z)
  selectTrees([], 71, 259)
  assert.deepEqual(treeRadii.value.toArray(), [71, 259, 14, 12.75])
})
