import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createVisorView } from './visorView.js'
import { ignition, release } from './launchMotion.js'

test('格納庫のカメラは全天周を見渡せるが、拘束解除とレバー操作までは前進しない', () => {
  const map = new T.Texture()
  let releases = 0
  map.addEventListener('dispose', () => releases++)
  const { scene, camera, frame, dispose } = createVisorView({
    mode: 'cockpit',
    map,
  })
  const direction = new T.Vector3()
  const bay = scene.getObjectByName('白磁一号／整備棟')
  const position = new T.Vector3()
  frame({ stage: 2, elapsed: 1, clock: 8, aspect: 0.48 })
  assert.ok(camera.getWorldDirection(direction).z < -0.97)
  const start = bay.getWorldPosition(position).z
  frame({
    stage: 3,
    elapsed: 2,
    clock: 10,
    aspect: 0.48,
    lookX: 0.4,
    lookY: 0.31,
  })
  camera.getWorldDirection(direction)
  assert.ok(direction.x < 0 && direction.y > 0)
  frame({ stage: 5, elapsed: 2.98, clock: 17, aspect: 1.78 })
  const relativeDistance = bay.getWorldPosition(position).z - start
  assert.ok(Math.abs(relativeDistance) < 1e-7)
  frame({ elapsed: 3.1, clock: 18, aspect: 1.78, lookX: Math.PI })
  assert.ok(camera.getWorldDirection(direction).z > 0.97)
  assert.equal(camera.aspect, 1.78)
  dispose()
  assert.equal(scene.children.length, 0)
  assert.equal(releases, 0, 'the porcelain map belongs to the cockpit')
  map.dispose()
})

test('射出時の視点は頭部に固定し、縦横とも上昇中の照準を保つ', () => {
  const scene = new T.Scene()
  const head = new T.Group(),
    jaw = new T.Group()
  scene.add(head, jaw)
  head.rotation.y = Math.PI
  jaw.position.set(0, 6.5, -2.5)
  const view = createVisorView({
    mode: 'up',
    scene,
    mecha: { anchors: { head } },
    beast: { anchors: { jaw } },
  })
  const { camera } = view
  assert.equal(view.scene, scene)
  for (const aspect of [0.48, 1.78]) {
    head.position.set(0, -100, 20)
    view.frame({ aspect, lift: ignition + 1.53 })
    assert.ok(camera.getWorldDirection(new T.Vector3()).y > 0.9)
    const sky = new T.Vector3(0, 0, 20).project(camera)
    assert.ok(Math.abs(sky.y) < 0.6, '縦坑の出口は地上へ出る前から画面内')
    for (const [h, z, t] of [
      [7, 20, release + 0.76],
      [11.7, 15.6, release + 1.6],
    ]) {
      head.position.set(0, h, z)
      view.frame({ aspect, lift: t })
      const lens = camera.position
      assert.ok(
        Math.abs(lens.z - z + 1.076) < 0.01 && Math.abs(lens.y - h) < 0.055,
      )
      const projected = jaw.position.clone().project(camera)
      assert.ok(Math.abs(projected.x) < 0.01)
      assert.ok(Math.abs((1 - projected.y) * 0.5 - 0.37) < 0.01)
    }
  }
  assert.equal(scene.children.length, 2)
})
