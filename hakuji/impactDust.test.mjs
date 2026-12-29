import test from 'node:test'
import assert from 'node:assert/strict'
import { Color, Matrix4, Scene, Vector3 } from 'three'
import { impactDust } from './impactDust.js'

test('投げの土煙は接地から広がり、土塊が落ちてから薄れる。停止や再生で軌道は変わらない', () => {
  const scene = new Scene()
  const draw = impactDust(scene)
  const [root] = scene.children
  const [haze, clods] = root.children
  const origin = new Vector3(-13, 0, 19)
  const yaw = 0.75
  function positions(mesh) {
    const matrix = new Matrix4()
    const color = new Color()
    return Array.from({ length: mesh.count }, (_, index) => {
      mesh.getMatrixAt(index, matrix)
      mesh.getColorAt(index, color)
      assert.ok(matrix.elements.every(Number.isFinite))
      const { x, y, z } = new Vector3().setFromMatrixPosition(matrix)
      assert.ok(y >= 0)
      return { x, y, z, color: color.toArray() }
    })
  }
  draw(-0.01)
  assert.equal(root.visible, false)
  draw(0, origin, yaw)
  assert.ok(root.visible && root.position.equals(origin))
  assert.equal(root.rotation.y, yaw)
  assert.ok(haze.count > 0 && positions(haze).every(({ x }) => x <= 0))
  draw(0.61, origin, yaw)
  const cloud = positions(haze)
  const mud = positions(clods)
  assert.ok(cloud.some(({ x, y }) => x > 6 && y < 1))
  assert.ok(cloud.some(({ x, y }) => x < -2 && y > 1.4))
  assert.ok(mud.some(({ y }) => y > 2))
  draw(2.1, origin, yaw)
  assert.ok(!clods.visible && haze.visible)
  assert.ok(haze.count < cloud.length)
  draw(2.8)
  assert.equal(root.visible, false)
  draw(0.61, origin, yaw)
  assert.deepEqual(positions(haze), cloud)
  assert.deepEqual(positions(clods), mud)
})
