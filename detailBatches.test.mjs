// Compare each packed draw with a full scan of the original world matrices.
import assert from 'node:assert/strict'
import * as T from 'three'
import { detailBatch, showDetails } from './detailBatches.js'

const camera = new T.PerspectiveCamera(60, 1.6, 0.05, 200)
const material = new T.MeshLambertMaterial()
const range = 10.5
let views = 0
for (const [side, offset] of [
  [2, 0],
  [6, 0],
  [6, 0.75],
]) {
  const geometry = new T.BoxGeometry(0.5, 0.6, 0.4).translate(offset, offset, 0)
  geometry.computeBoundingSphere()
  const list = Array.from({ length: side ** 2 }, (_, i) => {
    // Interleave distant props so sorting by cell would change draw order.
    const index = (13 * i) % side ** 2
    const x = (index % side) - side / 2
    const z = Math.floor(index / side) - side / 2
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x * 8, 1, z * 8)
    mesh.rotation.y = i * 0.41
    mesh.scale.set(1.2, 0.7, 1)
    mesh.updateMatrixWorld()
    return mesh
  })
  const full = new T.InstancedMesh(geometry, material, list.length)
  list.forEach((mesh, i) => full.setMatrixAt(i, mesh.matrixWorld))
  full.computeBoundingSphere()
  const batch = detailBatch(list, range)
  const attr = batch.object.instanceMatrix
  assert.deepEqual(batch.object.boundingSphere, full.boundingSphere)
  // The small group fits intact. At most four rows and columns overlap
  // a single 8 m cell in the larger grid, even with the displaced centre.
  assert.equal(attr.count, Math.min(16, list.length))
  const gpu = attr.array.slice()
  for (const edge of [-16, -8, 0, 8, 96, -8])
    for (const delta of [-1e-6, 0, 1e-6])
      for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        camera.position.set(edge + delta, 1, -8 - delta)
        camera.rotation.y = yaw
        camera.updateMatrixWorld()
        const clip = new T.Matrix4().multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        )
        const frustum = new T.Frustum().setFromProjectionMatrix(clip)
        const expected = []
        for (let i = 0; i < full.count; i++) {
          const m = new T.Matrix4()
          full.getMatrixAt(i, m)
          const s = geometry.boundingSphere.clone().applyMatrix4(m)
          const distance = camera.position.distanceTo(s.center)
          if (distance > range + s.radius) continue
          s.radius += 0.26 + 0.045 * distance
          if (frustum.intersectsSphere(s)) expected.push(...m.elements)
        }
        showDetails(batch, camera.position, frustum)
        assert.ok(batch.count <= attr.count, 'candidate list exceeds capacity')
        assert.equal(batch.object.count, expected.length / 16)
        assert.equal(batch.object.visible, expected.length > 0)
        assert.deepEqual([...attr.array.subarray(0, expected.length)], expected)
        // Hidden tiles can miss an upload. Later updates must retain the
        // pending range until the renderer consumes it.
        if (++views % 3 === 0) continue
        for (const { start, count } of attr.updateRanges) {
          assert.ok(start + count <= gpu.length)
          gpu.set(attr.array.subarray(start, start + count), start)
        }
        attr.clearUpdateRanges()
        assert.deepEqual([...gpu.subarray(0, expected.length)], expected)
      }
}
console.log('Detail views checked', views)

// A zoom change must neither overflow a small instancing buffer nor reuse
// the short lens's candidate list when the eye stays inside the same cell.
{
  const geometry = new T.BoxGeometry(0.4, 0.6, 0.4)
  const list = Array.from({ length: 120 }, (_, i) => ({
    geometry,
    material,
    matrixWorld: new T.Matrix4().makeTranslation(1, 1, -i),
  }))
  const batch = detailBatch(list, 6, 20)
  camera.position.set(1, 1, 0)
  camera.rotation.y = 0
  camera.updateMatrixWorld()
  const clip = new T.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  )
  const frustum = new T.Frustum().setFromProjectionMatrix(clip)
  for (const range of [6, 20, 11, 6, 20]) {
    batch.range = range
    showDetails(batch, camera.position, frustum)
    assert.equal(batch.object.count, range + 1)
    assert.ok(batch.object.count <= batch.object.instanceMatrix.count)
  }
}

// Clear a single source slot of a compacted display. An unmoved camera
// must lose exactly that cup or shadow, even when the view is saturated.
// Turning away and returning must not put the missing piece back.
{
  const geometry = new T.BoxGeometry(0.26, 0.17, 0.26)
  const list = Array.from({ length: 64 }, (_, i) => ({
    geometry,
    material,
    matrixWorld: new T.Matrix4().makeTranslation(
      i < 5 ? 0 : i * 3,
      1,
      -2 - i * 0.32,
    ),
  }))
  const batch = detailBatch(list, 8)
  batch.hidden = new Uint8Array(list.length)
  const frustum = new T.Frustum()
  function visible(x) {
    camera.position.set(x, 1, 0)
    camera.rotation.y = 0
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    )
    showDetails(batch, camera.position, frustum)
    return [...batch.active.slice(0, batch.object.count)]
  }
  assert.deepEqual(visible(0), [1, 2, 3, 4, 5])
  batch.hidden[1] = 1
  batch.object.instanceMatrix.clearUpdateRanges()
  assert.deepEqual(visible(0), [1, 3, 4, 5])
  assert.deepEqual(batch.object.instanceMatrix.updateRanges, [
    { start: 16, count: 48 },
  ])
  visible(36)
  assert.deepEqual(visible(0), [1, 3, 4, 5])
  batch.hidden[1] = 0
  assert.deepEqual(visible(0), [1, 2, 3, 4, 5])
}
