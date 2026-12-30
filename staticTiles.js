import * as T from 'three'

// These cells only own leaf meshes with frozen world transforms. Three
// normally descends into invisible tiles on every matrix update, even
// between the mirror, shadow and main passes of the same frame.
class StaticCell extends T.Object3D {
  constructor(x, z) {
    super()
    this.x = x
    this.z = z
    this.radius = 0
    this.visible = false
    this.matrixAutoUpdate = this.matrixWorldAutoUpdate = false
  }

  updateMatrixWorld() {}

  insert(o) {
    const [x, z, radius] = o.userData.tile
    this.radius = Math.max(
      this.radius,
      Math.hypot(x - this.x, z - this.z) + radius,
    )
    o.visible = false
    this.add(o)
  }

  focus(x, z) {
    const inside = (x - this.x) ** 2 + (z - this.z) ** 2 < this.radius ** 2
    if (!inside && !this.visible) return
    this.visible = inside
    for (const o of this.children) {
      const [u, v, r] = o.userData.tile
      o.visible = inside && (x - u) ** 2 + (z - v) ** 2 < r * r
    }
  }
}

// The world root is identity. Keep long-range terrain, paired river beds,
// dynamic objects and LOD hierarchies attached directly to the scene.
export function staticTiles(scene) {
  const cells = new Map()
  const size = 96
  for (const o of scene.children.slice()) {
    const tile = o.userData.tile
    if (
      !tile ||
      tile[2] > 180 ||
      !o.isMesh ||
      o.children.length ||
      o.matrixAutoUpdate ||
      o.matrixWorldAutoUpdate
    )
      continue
    const a = Math.floor(tile[0] / size)
    const b = Math.floor(tile[1] / size)
    const key = a + ',' + b
    let cell = cells.get(key)
    if (!cell) {
      cell = new StaticCell((a + 0.5) * size, (b + 0.5) * size)
      scene.add(cell)
      cells.set(key, cell)
    }
    cell.insert(o)
  }
  return [...cells.values()]
}
