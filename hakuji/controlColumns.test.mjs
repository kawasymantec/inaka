import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { buildPod } from './pod.js'

// Only the texture painters need a browser. Keep the real cockpit, rigid
// transforms, skin vertices and switches in this headless mechanical test.
function fixture(t) {
  const empty = () => {}
  const context = new Proxy(
    { getImageData: () => ({ data: [] }) },
    { get: (o, k) => o[k] ?? (k.startsWith('create') ? () => context : empty) },
  )
  globalThis.document = { createElement: () => ({ getContext: () => context }) }
  globalThis.Path2D = class {}
  t.after(() => {
    delete globalThis.document
    delete globalThis.Path2D
  })
  const pod = buildPod()
  t.after(() => pod.dispose())
  return pod
}

const position = (node) => node.getWorldPosition(new Vector3())
function padDistance(thumb, key) {
  const p = new Vector3()
  const local = new Matrix4().copy(key.matrixWorld).invert()
  let nearest = Infinity
  thumb.traverseVisible((o) => {
    if (!o.isMesh) return
    const vertices = o.geometry.attributes.position
    for (let i = 0; i < vertices.count; i++) {
      p.fromBufferAttribute(vertices, i)
        .applyMatrix4(o.matrixWorld)
        .applyMatrix4(local)
      if (Math.hypot(p.x, p.y) < 0.012) nearest = Math.min(nearest, p.z)
    }
  })
  return nearest
}

test('白磁一号の前進レバーと発進ボタンが独立して動き、指の腹が押し込みに追従する', (t) => {
  const pod = fixture(t)
  const get = (name) => pod.scene.getObjectByName(name)
  const lens = get('白磁一号／全天周表示灯').material.uniforms
  const guard = get('白磁一号／発進安全カバー')
  const elbow = get('hakuji-elbow-1')
  const lock = get('白磁一号／前進ロック解除')
  const { advanceTarget, launchTarget } = pod
  function frame(action, travel, stage = 5) {
    pod.drive({ stage, age: 4, time: 4, action, travel })
    pod.scene.updateMatrixWorld()
  }
  frame('advance', 0.6, 1)
  assert.equal(lens.live.value, 0)
  const start = position(advanceTarget),
    closed = position(launchTarget)
  frame('launch', 0.6, 2)
  assert.ok(lens.live.value > 0.9 && lens.lamp.value > 0.4)
  assert.equal(Math.abs(guard.rotation.y), 0)
  const length = elbow.scale.z
  const shoulder = () => elbow.localToWorld(new Vector3(0, 0, 1))
  const seated = shoulder()
  for (let i = 0; i <= 50; i++) {
    const travel = i / 50
    frame('advance', travel)
    assert.ok(Math.abs(length - elbow.scale.z) < 1e-6)
    assert.ok(shoulder().distanceTo(seated) < 1e-6)
    assert.ok(position(launchTarget).equals(closed))
    if (travel >= 0.52 && travel <= 0.75)
      assert.ok(position(advanceTarget).z < start.z - 0.1)
    if (travel >= 0.12 && travel <= 0.8)
      assert.ok(Math.abs(padDistance(get('hakuji-thumb-1'), lock)) < 0.001)
    frame('launch', travel)
    assert.ok(position(advanceTarget).equals(start))
    if (travel >= 0.2 && travel <= 0.86) assert.ok(guard.rotation.y < -1.9)
    if (travel >= 0.5 && travel <= 0.7)
      assert.ok(
        Math.abs(padDistance(get('hakuji-thumb--1'), launchTarget)) < 0.001,
      )
    if (travel >= 0.59 && travel <= 0.66)
      assert.ok(Math.abs(position(launchTarget).z - closed.z + 0.006) < 1e-6)
  }
  frame('advance', 0.6)
  pod.emergency(1, 0.34)
  pod.drive(5, 4, 1, 0, false)
  assert.ok(position(launchTarget).equals(closed))
  assert.ok(position(advanceTarget).equals(start))
  assert.equal(Math.abs(guard.rotation.y), 0)
})
