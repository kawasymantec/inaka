import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { streetInstances } from './streetInstances.js'
import { staticTiles } from './staticTiles.js'

test('Cable spans, posts and pole levels keep their placement and horizontal cutoff', () => {
  const scene = new T.Scene()
  const hardware = streetInstances(scene)
  const matrix = new T.Matrix4()
  const models = ['pole', 'distant', 'wire'].map((name) => {
    const o = new T.Mesh(new T.BoxGeometry(), new T.MeshLambertMaterial())
    o.name = name
    o.castShadow = name !== 'wire'
    o.receiveShadow = true
    return o
  })
  const original = []
  function place(i, tile) {
    hardware.add(models[i], matrix, tile)
    original.push({
      model: models[i],
      tile,
      matrix: matrix.elements.map(Math.fround),
    })
  }
  for (let z = -384; z <= 384; z += 24) {
    matrix.makeRotationY(z * 0.01).setPosition(-4, 120, z)
    place(0, [-4, z, 47])
    place(1, [-4, z, 155, 47])
    const span = [-4, z + 12, 145]
    for (let k = 0; k < 4; k++) {
      matrix.makeScale(0.016, 6, 0.016).setPosition(-4, 128, z + k * 6 + 3)
      place(2, span)
    }
  }
  const focus = hardware.finish()
  assert.equal(scene.children.length, models.length)
  for (const z of [0, 46.999, 47, 143, 159, -350, -413, 862, 0]) {
    focus(-4, z)
    for (const o of scene.children) {
      const model = models.find((a) => a.name === o.name)
      assert.ok(o.isInstancedMesh)
      assert.equal(o.material, model.material)
      assert.equal(o.geometry, model.geometry)
      assert.equal(o.castShadow, model.castShadow)
      assert.equal(o.receiveShadow, model.receiveShadow)
      const wanted = original.filter(
        ({ model: m, tile: [, v, r, inner = 0] }) =>
          model === m && Math.abs(v - z) < r && Math.abs(v - z) >= inner,
      )
      assert.equal(o.visible, wanted.length > 0)
      assert.equal(o.count, wanted.length)
      for (const [i, item] of wanted.entries()) {
        o.getMatrixAt(i, matrix)
        assert.deepEqual(matrix.elements, item.matrix)
        const center = new T.Vector3().setFromMatrixPosition(matrix)
        assert.ok(o.boundingSphere.containsPoint(center))
      }
    }
    const before = scene.children.map((o) => o.instanceMatrix.version)
    focus(-4, z)
    assert.deepEqual(
      scene.children.map((o) => o.instanceMatrix.version),
      before,
    )
  }
})

test('Static cells preserve frozen poses and visibility through cell boundaries and warps', () => {
  const scene = new T.Scene()
  const shape = new T.PlaneGeometry()
  const mat = new T.MeshLambertMaterial()
  const fixed = []
  for (let i = -160; i <= 160; i++) {
    const o = new T.Mesh(shape, mat)
    o.userData.tile = [i * 5, (i % 7) * 8, 24 + (i % 4)]
    o.position.set(i * 5, i % 3, (i % 7) * 8)
    o.rotation.y = i
    o.updateMatrixWorld()
    o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false
    scene.add(o)
    fixed.push(o)
  }
  const movable = new T.Mesh(shape, mat)
  movable.userData.tile = [0, 0, 20]
  const ground = new T.Mesh(shape, mat)
  ground.userData.tile = [0, 0, 304]
  ground.matrixAutoUpdate = ground.matrixWorldAutoUpdate = false
  scene.add(movable, ground)
  const cells = staticTiles(scene)
  assert.ok(cells.length > 1 && scene.children.length < fixed.length / 3)
  assert.equal(movable.parent, scene)
  assert.equal(ground.parent, scene)
  let updates = 0
  for (const o of fixed)
    o.updateMatrixWorld = () => {
      updates++
    }
  for (const x of [0, 96, -97, 795, 5000, -734, 0]) {
    for (const cell of cells) cell.focus(x, 0)
    scene.updateMatrixWorld(true)
    const visible = new Set()
    scene.traverseVisible((o) => visible.add(o))
    for (const o of fixed) {
      const [u, v, r] = o.userData.tile
      assert.equal(visible.has(o), (u - x) ** 2 + v * v < r * r)
      assert.ok(o.matrixWorld.equals(o.matrix))
    }
  }
  assert.equal(updates, 0)
})
