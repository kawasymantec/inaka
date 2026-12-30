// Narrow worn stone walks from domestic thresholds to the verge. Clip to
// both halves of each land cell so the surface follows changes of grade
// exactly and never needs a floating slab, step or new collision plane.
import { T, scene, cladding } from './engine.js'
import { shadeGround } from './groundShade.js'
import { ground } from './terrain.js'
import { measureWalk } from './propertyPlots.js'
import { reserveGround } from './planting.js'
const { min, max, floor, ceil } = Math

function clip(poly, axis, limit, sign) {
  const out = []
  let p = poly.at(-1)
  for (const q of poly) {
    const a = (p[axis] - limit) * sign,
      b = (q[axis] - limit) * sign
    if (a > 0 !== b > 0) {
      const t = a / (a - b)
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])
    }
    if (b <= 0) out.push(q)
    p = q
  }
  return out
}

export function paveEntrances(runs) {
  const tiles = new Map()
  for (const { entry, id } of runs) {
    if (!entry) continue
    const { x, z, c, s } = entry
    const { along, w, start, end } = measureWalk(id, entry)
    if (end < 1.46) continue
    // Allow for the Float32 positions at the edge of the 2 km map.
    const tolerance = 0.0002
    reserveGround(
      ...along(0, (start + end) * 0.5),
      Math.atan2(s, c),
      2 * w + tolerance,
      end - start + tolerance,
      'stone',
    )
    const local = (u, v) => [
      (u - x) * c - (v - z) * s,
      (u - x) * s + (v - z) * c,
    ]
    const key = floor(x / 92) * 1000 + floor(z / 92)
    if (!tiles.has(key)) tiles.set(key, { pos: [], uv: [], color: [], idx: [] })
    const { pos, uv, color, idx } = tiles.get(key)
    const [X, Z] = along(0, end),
      offset = ((id * 17) % 31) / 31
    function face(poly) {
      for (const k of [0, 1]) {
        poly = clip(poly, k, k ? start : -w, -1)
        poly = clip(poly, k, k ? end : w, 1)
        if (poly.length < 3) return
      }
      const first = pos.length / 3
      for (const [u, v] of poly) {
        const [a, b] = along(u, v)
        const shade =
          (1.04 + 0.25 * offset) *
          (1 - 0.19 * (u / w) ** 6) *
          (1 - 0.26 * max(0, 1.4 - v))
        pos.push(a, ground(a, b) + 0.009, b)
        color.push(shade, shade * 0.995, shade * 0.983)
        uv.push(0.5 + u / 2.263, v / 1.48 + offset)
      }
      for (let i = 2; i < poly.length; i++)
        idx.push(first, first + i - 1, first + i)
    }
    for (let a = floor(min(x, X) - w); a < ceil(max(x, X) + w); a++) {
      for (let b = floor(min(z, Z) - w); b < ceil(max(z, Z) + w); b++) {
        const p = local(a, b + 1),
          q = local(a + 1, b)
        face([local(a, b), p, q])
        face([p, local(a + 1, b + 1), q])
      }
    }
  }
  const mat = new T.MeshLambertMaterial({
    map: cladding('land1', 1, 1).map,
    vertexColors: true,
  })
  shadeGround(mat)
  for (const { pos, uv, color, idx } of tiles.values()) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    const { center, radius } = g.boundingSphere
    const mesh = new T.Mesh(g, mat)
    mesh.receiveShadow = true
    mesh.layers.set(1)
    mesh.userData.tile = [center.x, center.z, radius + 56]
    mesh.userData.paving = true
    scene.add(mesh)
  }
}
