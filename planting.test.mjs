// node planting.test.mjs — check the footprints without a renderer.
import assert from 'node:assert/strict'
import test from 'node:test'
import { InstancedBufferAttribute, Vector3 } from 'three'
import {
  branchLimits,
  plantRoom,
  reserveGround,
  reserveHouse,
  surfaceAt,
} from './planting.js'

const up = new Vector3(0, 1, 0)
const local = (x, z, yaw) => (u, v) => {
  const p = new Vector3(u, 0, v).applyAxisAngle(up, yaw)
  return [x + p.x, z + p.z]
}
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`)

test('rotated kiln floor and projecting step across four grid cells', () => {
  // Dimensions of shop 1219537998, placing its door on a 16 m grid corner.
  const r = 0.7934,
    at = local(15.99, -16.01, r)
  reserveHouse(...at(0, -4.435), r, 8.21, 8.87)
  reserveGround(...at(0, -2.275), r, 8.21, 4.55, 'wood')
  reserveGround(...at(0, 0.375), r, 2.69, 0.75, 'stone')
  reserveGround(...at(0, 0), r, 1.8, 0.32)
  for (const u of [-1.34, 0, 1.34]) {
    for (const v of [-4.54, -0.005, 0.005, 0.74]) {
      assert.equal(plantRoom(...at(u, v)), 0)
      assert.equal(surfaceAt(...at(u, v)), v < 0 ? 'wood' : 'stone')
    }
  }
  assert.equal(surfaceAt(...at(1.35, 0.55)), undefined)
  assert.equal(plantRoom(...at(0, -8.86)), 0)
  close(plantRoom(...at(0, 0.93)), 0.18)
  close(plantRoom(...at(4.405, -9.27)), 0.5) // 30 × 40 cm past a corner
  close(plantRoom(...at(-9.025, -1)), 4.92)
})

test('barn slab and open tractor approach remain clear without pruning trees', () => {
  const r = 2.90459,
    at = local(-0.7, -149.15, r)
  reserveGround(...at(0, 0.26), r, 9.664, 8.392, 'stone')
  reserveGround(...at(0, 7.46), r, 5.38, 7.22)
  assert.equal(surfaceAt(...at(0, 4.41)), 'stone')
  assert.equal(surfaceAt(...at(0, 6)), undefined)
  assert.equal(plantRoom(...at(2.68, 10.9)), 0)
  const gap = new InstancedBufferAttribute(new Float32Array(4).fill(1), 4)
  assert.equal(branchLimits(gap, 0, ...at(0, 6), 18), Infinity)
  assert.deepEqual([...gap.array], [0, 0, 0, 0])
})

test('only branches pointing toward a rotated side window are shortened', () => {
  const r = -1.69912,
    at = local(101.65, 210.63, r)
  reserveHouse(...at(0, 0), r, 8.6, 12.13)
  const [x, z] = at(-7, 1.5)
  const gap = new InstancedBufferAttribute(new Float32Array(8).fill(7), 4)
  branchLimits(gap, 1, x, z, 12)
  assert.deepEqual([...gap.array.slice(0, 4)], [7, 7, 7, 7])
  function reach(u, v) {
    const [a, b] = at(-7 + u, 1.5 + v)
    return (a - x) * gap.getX(1) + (b - z) * gap.getY(1)
  }
  close(reach(2.7 - 0.38, 0), 1)
  close(reach(0, 3), 0)
  assert.ok(reach(-3, 0) < 0)
  branchLimits(gap, 1, x, z, 2)
  assert.deepEqual([...gap.array.slice(4)], [0, 0, 0, 0])
})

test('tall crowns see the nearest two walls and a third across a cell boundary', () => {
  const x = -64.01,
    z = -48.01
  const gap = new InstancedBufferAttribute(new Float32Array(4), 4)
  reserveHouse(x + 16, z, 0, 8, 9)
  branchLimits(gap, 0, x, z, 20)
  close(gap.getX(0) * (12 - 0.38), 1)
  reserveHouse(x, z + 8.8, 0, 8, 9)
  reserveHouse(x - 6.7, z, 0, 8, 9)
  close(branchLimits(gap, 0, x, z, 20), 12 - 0.38)
  close(gap.getX(0) * (-2.7 + 0.38), 1)
  close(gap.getY(0), 0)
  close(gap.getZ(0), 0)
  close(gap.getW(0) * (4.3 - 0.38), 1)
})
