import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3, Box3, Raycaster } from 'three'
import { createMecha } from './models.js'
import { cabin } from './sphereBay.js'
import { releaseSet } from './releaseSet.js'

test('球面モニターは胴体内に収まり、隔壁と曲面装甲の順に閉じる', (t) => {
  const suit = createMecha(null)
  t.after(() => releaseSet(suit.root))
  const center = new Vector3(0, cabin.y, 0)
  const ray = new Raycaster(new Vector3(), new Vector3(0, 0, -1))
  const meshes = []
  function pose(hatch) {
    suit.update(0.05, { hatch, action: 'standby' })
    suit.root.updateMatrixWorld(true)
    meshes.length = 0
    suit.root.traverseVisible((n) => {
      if (n.isMesh) meshes.push(n)
    })
  }
  const front = (x, y) => {
    ray.ray.origin.set(x, cabin.y + y, 3)
    return ray.intersectObjects(meshes, false)[0].point.z
  }
  pose(1)
  const screen = suit.anchors.backdrop
  const v = new Vector3()
  screen.traverse((n) => {
    if (!n.isMesh) return
    const attr = n.geometry.attributes.position
    for (let i = 0; i < attr.count; i++) {
      v.fromBufferAttribute(attr, i).applyMatrix4(n.matrixWorld)
      assert.ok(Math.abs(v.distanceTo(center) - cabin.radius) < 1e-5)
    }
  })
  // The full-depth bowl is visible from the open hatch, including the
  // sides of the opening. Check actual mesh intersections, not metadata.
  for (const x of [-0.38, 0, 0.38])
    for (const y of [-0.4, 0, 0.4]) {
      const z = front(x, y)
      assert.ok(z < 0 && Math.abs(Math.hypot(x, y, z) - cabin.radius) < 0.018)
    }
  pose(0.8)
  assert.ok(front(0, 0.4) > 0.89 && front(0, -0.4) < 0)
  pose(0.5)
  assert.ok(front(0, -0.4) > 0.89 && front(0, 0) < 1)
  pose(0)
  const inside = new Raycaster(new Vector3(), new Vector3(0, 0, 1))
  for (const side of ['＋', '−']) {
    const door = suit.root.getObjectByName('白磁一号／外装' + side)
    const b = new Box3().setFromObject(door, true)
    assert.ok(b.max.z > 1.445 && b.max.z <= 1.51 && b.min.z > 0.99)
    // Look out through each curved lining, then back at the porcelain.
    // At the hinge the arc recedes by about 10 cm. A flat backing plate
    // would either miss the edges or leave a large cavity at the centre.
    const panels = door.children
    assert.equal(panels.length, 3)
    let previous = 0
    for (const panel of panels) {
      const { min, max } = new Box3().setFromObject(panel, true)
      assert.ok(min.y > previous + 0.03, '内張りが隣の段にまたがらない')
      previous = max.y
      for (const u of [0.13, 0.5, 0.87]) {
        const y = min.y + u * (max.y - min.y)
        let center
        for (const d of [0.12, 0.33, 0.51]) {
          const x = side === '＋' ? d : -d
          inside.ray.origin.set(x, y, 1)
          ray.ray.origin.set(x, y, 3)
          const inner = inside.intersectObject(panel)[0].point.z
          const outer = ray.intersectObject(panel)[0].point.z
          assert.ok(outer - inner > 0.072 && outer - inner < 0.16)
          if (d === 0.12) center = inner
          if (d === 0.51) assert.ok(inner < center - 0.06)
        }
      }
    }
  }
  assert.ok(front(0, 0) > 1, '閉鎖後の中央に隙間が空かない')
  for (const y of [-0.35, 0, 0.35]) {
    let z = front(0.05, y)
    for (const x of [0.3, 0.5, 0.77, 0.86]) {
      const depth = front(x, y)
      assert.ok(depth < z && z - depth < 0.33, '左右の装甲は胴体の曲面に沿う')
      z = depth
    }
  }
})
