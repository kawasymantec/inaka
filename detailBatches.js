// Close-up details use an immutable list in street order and one smaller
// InstancedMesh. Its draw buffer only has to hold the densest camera cell.
import * as T from 'three'

const cell = 8
const grid = (x) => Math.floor(x / cell)

// A camera can see an instance only from within this square (the distance
// test below also checks height). Count the coverage of each square with
// four corner updates and a 2D prefix sum, then discard the construction grid.
function capacity(centers, range, bounds) {
  const count = centers.length / 4
  if (count < 8) return count
  const reach = bounds.radius + range + 1
  const left = grid(bounds.center.x - reach)
  const top = grid(bounds.center.z - reach)
  const stride = Math.ceil((2 * reach) / cell) + 2
  const counts = new Int32Array(stride * stride)
  for (let k = 0; k < centers.length; k += 4) {
    const x = centers[k],
      z = centers[k + 2]
    const r = range + centers[k + 3] + 0.001
    const x0 = grid(x - r) - left,
      x1 = grid(x + r) - left + 1
    const z0 = (grid(z - r) - top) * stride
    const z1 = (grid(z + r) - top + 1) * stride
    counts[z0 + x0]++
    counts[z0 + x1]--
    counts[z1 + x0]--
    counts[z1 + x1]++
  }
  let peak = 0
  for (let i = 0; i < counts.length; i += stride) {
    let row = 0
    for (let j = i; j < i + stride; j++) {
      row += counts[j]
      counts[j] = row + (i ? counts[j - stride] : 0)
      peak = Math.max(peak, counts[j])
    }
  }
  return peak
}

// Reserve the densest cell at the longest lens. This keeps the candidate
// list valid when zooming in place, without resizing GPU buffers.
export function detailBatch(list, range, searchRange = range) {
  const { geometry, material } = list[0]
  if (!geometry.boundingSphere) geometry.computeBoundingSphere()
  // Most hardware, tiles and boards have a centred geometry. Their world
  // position is already in centers. Turned pottery can be off centre.
  const centered = geometry.boundingSphere.center.lengthSq() === 0
  const stride = centered ? 9 : 12
  const source = new Float32Array(list.length * stride)
  const centers = new Float32Array(list.length * 4)
  const model = new T.Matrix4(),
    sphere = new T.Sphere(),
    bounds = new T.Sphere()
  // Round to the same floats used by InstancedMesh.getMatrixAt before
  // building the full bounding sphere, including currently hidden instances.
  const m = new Float32Array(16)
  for (let i = 0; i < list.length; i++) {
    list[i].matrixWorld.toArray(m)
    model.fromArray(m)
    sphere.copy(geometry.boundingSphere).applyMatrix4(model)
    bounds.union(sphere)
    sphere.center.toArray(centers, i * 4)
    centers[i * 4 + 3] = sphere.radius
    // All props have affine transforms. Omit the fixed last row (0,0,0,1).
    for (let j = 0, p = i * stride; j < (centered ? 12 : 16); j += 4) {
      source[p++] = m[j]
      source[p++] = m[j + 1]
      source[p++] = m[j + 2]
    }
  }
  const limit = capacity(centers, searchRange, bounds)
  const object = new T.InstancedMesh(geometry, material, limit)
  object.count = 0
  object.visible = false
  object.boundingSphere = bounds
  object.instanceMatrix.setUsage(T.DynamicDrawUsage)
  object.receiveShadow = list[0].receiveShadow
  object.layers.set(1)
  const Index = list.length < 65536 ? Uint16Array : Uint32Array
  return {
    object,
    source,
    stride,
    centers,
    range,
    searchRange,
    nearby: limit < list.length ? new Index(limit) : null,
    active: new Index(limit),
    x: Infinity,
    z: Infinity,
    count: list.length,
  }
}

// Keep just the current cell's list, in source order. Rotation and movement
// inside that cell never require a scan of the other end of the village.
function candidates(batch, eye) {
  const x = grid(eye.x) * cell,
    z = grid(eye.z) * cell
  if (batch.x === x && batch.z === z) return
  batch.x = x
  batch.z = z
  const { centers, searchRange, nearby } = batch
  let n = 0
  for (let k = 0; k < centers.length; k += 4) {
    const cx = centers[k],
      cz = centers[k + 2]
    const r = searchRange + centers[k + 3] + 0.001
    if (cx + r < x || cx - r >= x + cell || cz + r < z || cz - r >= z + cell)
      continue
    nearby[n++] = k / 4
  }
  batch.count = n
}

export function showDetails(batch, eye, frustum) {
  const { object, range, centers, source, stride, nearby, active } = batch
  const sphere = object.boundingSphere
  object.count = 0
  object.visible = false
  if (
    (eye.x - sphere.center.x) ** 2 + (eye.z - sphere.center.z) ** 2 >
    (sphere.radius + range) ** 2
  )
    return
  // Skip the whole cluster behind the camera before refreshing its spatial
  // index. Include the eye-motion margin of every possible source sphere.
  const reach = sphere.radius + 0.26 + 0.045 * (range + sphere.radius)
  for (const plane of frustum.planes)
    if (plane.distanceToPoint(sphere.center) < -reach) return
  if (nearby) candidates(batch, eye)
  const attr = object.instanceMatrix
  let n = 0,
    first = Infinity,
    changed = 0
  loop: for (let i = 0; i < batch.count; i++) {
    const id = nearby ? nearby[i] : i
    if (batch.hidden?.[id]) continue
    const k = id * 4
    const cx = centers[k],
      cy = centers[k + 1],
      cz = centers[k + 2]
    const r = centers[k + 3]
    const sq = (eye.x - cx) ** 2 + (eye.z - cz) ** 2 + (eye.y - cy) ** 2
    if (sq > (range + r) * (range + r)) continue
    // Allow the camera to move 15 cm and turn 1.5 degrees between updates.
    const margin = r + 0.26 + 0.045 * Math.sqrt(sq)
    for (const p of frustum.planes) {
      if (
        cx * p.normal.x + cy * p.normal.y + cz * p.normal.z + p.constant <
        -margin
      )
        continue loop
    }
    // InstancedMesh initializes each slot to identity, so the affine row
    // already has the right values. Zero in active denotes an unused slot.
    if (active[n] !== id + 1) {
      if (!changed) first = n * 16
      active[n] = id + 1
      let p = id * stride
      for (let j = 0; j < 12; j += 4) {
        const dst = n * 16 + j
        attr.array[dst] = source[p++]
        attr.array[dst + 1] = source[p++]
        attr.array[dst + 2] = source[p++]
      }
      const dst = n * 16 + 12
      attr.array[dst] = stride === 9 ? cx : source[p]
      attr.array[dst + 1] = stride === 9 ? cy : source[p + 1]
      attr.array[dst + 2] = stride === 9 ? cz : source[p + 2]
      changed = (n + 1) * 16
    }
    n++
  }
  object.count = n
  object.visible = n > 0
  if (changed) {
    // A previous change may not have reached the GPU if the tile was hidden.
    const pending = attr.updateRanges[0]
    if (pending) {
      first = Math.min(first, pending.start)
      changed = Math.max(changed, pending.start + pending.count)
    }
    attr.clearUpdateRanges()
    attr.addUpdateRange(first, changed - first)
    attr.needsUpdate = true
  }
}
