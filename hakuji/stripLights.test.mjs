import test from 'node:test'
import assert from 'node:assert/strict'
import { AdditiveBlending, Quaternion, Vector3 } from 'three'
import { rig, group } from './modelParts.js'
import { withStripLights } from './stripLights.js'
import { releaseSet } from './releaseSet.js'

test('黄と水色の誘導灯は可動部ごとにひとまとめにし、塗装や他色のランプを光らせない', () => {
  const { root, box, done } = withStripLights(rig(null, '試験'))
  const hatch = group(root)
  for (const tint of [0xffc955, -0xff3030, -0xffffff, -0x32ef62])
    box(root, tint, 0, 0, 0, 1, 0.1, 0.04)
  box(hatch, -0xffbf44, 0, 0, 0, 2, 0.1, 0.04, [0, 0, Math.PI / 2])
  const quarter = new Quaternion().setFromAxisAngle(
    new Vector3(0, 1, 0),
    Math.PI / 2,
  )
  box(hatch, -0x45caff, 0, 0, 0, 0.08, 0.08, 14, quarter)
  done()
  const batches = []
  root.traverse((node) => {
    if (node.material?.blending === AdditiveBlending) batches.push(node)
  })
  assert.equal(batches.length, 1)
  const [glow] = batches
  assert.equal(glow.parent, hatch)
  assert.ok(glow.material.depthTest && !glow.material.depthWrite)
  const { lamp, halfAxis } = glow.geometry.attributes
  assert.equal(lamp.count, 8)
  assert.equal(lamp.getX(0), 1)
  assert.equal(lamp.getX(4), 0)
  assert.equal(halfAxis.getY(0), 1)
  assert.equal(halfAxis.getX(4), 7)
  const freed = []
  for (const target of [glow.geometry, glow.material])
    target.addEventListener('dispose', () => freed.push(target))
  releaseSet(root)
  assert.equal(freed.length, 2)
})
