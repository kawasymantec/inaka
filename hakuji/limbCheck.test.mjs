import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createLimbCheck } from './limbCheck.js'

test('給電後に右脚の排気から左手の開閉へ切り替わり、どの画角でも指先までフレームに収まる', () => {
  const atlas = new T.Texture()
  let releases = 0
  atlas.addEventListener('dispose', () => releases++)
  const { scene, camera, frame, dispose } = createLimbCheck(atlas)
  const right = scene.getObjectByName('白磁一号／右足')
  const point = new T.Vector3()
  // Observe the real rendered joints and exhaust. State changes alone
  // would not catch a hidden exhaust effect or a frozen fist.
  const sample = (time, aspect) => {
    frame(time, aspect)
    scene.updateMatrixWorld()
    let leg = false,
      jets = 0,
      folded = 0
    const knuckles = []
    scene.traverseVisible((node) => {
      if (node === right) leg = true
      if (node.isInstancedMesh) jets += node.count
      // Three rigid segments on each of four fingers. Only the two
      // distal segments bend inwards through more than a right angle together.
      if (
        time >= 2.3 &&
        node.isGroup &&
        node.position.y < 0 &&
        node.position.x === 0 &&
        node.position.z === 0 &&
        node.children.some((o) => o.isMesh)
      ) {
        if (node.rotation.z < -1.3) folded++
        if (node.children.every((o) => !o.isGroup)) knuckles.push(node)
      }
    })
    for (const joint of knuckles) {
      for (const child of joint.children) {
        const vertices = child.geometry.attributes.position
        for (let i = 0; i < vertices.count; i++) {
          point
            .fromBufferAttribute(vertices, i)
            .applyMatrix4(child.matrixWorld)
            .project(camera)
          assert.ok(
            Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) <
              1,
          )
        }
      }
    }
    return { leg, jets, folded, joints: knuckles.length }
  }
  for (const aspect of [390 / 844, 1, 16 / 9]) {
    assert.equal(sample(0.2, aspect).jets, 0)
    const burst = sample(0.82, aspect)
    assert.ok(burst.leg && burst.jets > 0)
    const fist = sample(2.56, aspect)
    assert.ok(!fist.leg && fist.jets === 0 && fist.folded === 8)
    const open = sample(3.93, aspect)
    assert.ok(open.joints >= 5)
    assert.equal(open.joints, fist.joints)
    assert.equal(open.folded, 0)
    assert.deepEqual(sample(5.38, aspect), fist)
  }
  dispose()
  assert.equal(scene.children.length, 0)
  assert.equal(releases, 0)
  atlas.dispose()
})
