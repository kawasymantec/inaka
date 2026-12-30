import * as T from 'three'

// Mirror and shadow cameras need objects outside the main frustum. Only use
// horizontal distance here. A cable run and all the posts of a rail keep
// their original, shared cutoff point so they do not disappear piecemeal.
export function streetInstances(scene) {
  const batches = new Map()
  function add(model, transform, tile) {
    let batch = batches.get(model)
    if (!batch) {
      batch = { tiles: [], matrices: [] }
      batches.set(model, batch)
    }
    const { tiles, matrices } = batch
    let entry = tiles.at(-1)
    if (entry?.tile !== tile) {
      entry = { tile, start: matrices.length, end: 0, visible: false }
      tiles.push(entry)
    }
    transform.toArray(matrices, matrices.length)
    entry.end = matrices.length
  }
  function finish() {
    const groups = []
    for (const [model, { tiles, matrices }] of batches) {
      const source = new Float32Array(matrices)
      const mesh = new T.InstancedMesh(
        model.geometry,
        model.material,
        source.length / 16,
      )
      mesh.name = model.name
      mesh.castShadow = model.castShadow
      mesh.receiveShadow = model.receiveShadow
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.count = 0
      mesh.visible = false
      scene.add(mesh)
      groups.push({ tiles, source, mesh })
    }
    batches.clear()
    // Called on a 4 m movement in world.cull. Upload only when a whole span
    // enters or leaves the radius. Reuse the same GPU buffer on every trip.
    return (x, z) => {
      for (const { tiles, source, mesh } of groups) {
        let changed = false
        for (const entry of tiles) {
          const [u, v, radius, inner = 0] = entry.tile
          const d2 = (x - u) ** 2 + (z - v) ** 2
          const visible = d2 < radius ** 2 && d2 >= inner ** 2
          if (visible !== entry.visible) {
            entry.visible = visible
            changed = true
          }
        }
        if (!changed) continue
        const attr = mesh.instanceMatrix
        let used = 0
        for (const { visible, start, end } of tiles) {
          if (!visible) continue
          attr.array.set(source.subarray(start, end), used)
          used += end - start
        }
        mesh.count = used / 16
        mesh.visible = used > 0
        if (used) {
          mesh.computeBoundingSphere()
          attr.clearUpdateRanges()
          attr.addUpdateRange(0, used)
          attr.needsUpdate = true
        }
      }
    }
  }
  return { add, finish }
}
