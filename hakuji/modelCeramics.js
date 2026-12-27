import * as T from 'three'
import { PI, tau } from './modelParts.js'

// The fired shell has a return lip on the exposed edge, unlike a cut
// cylinder. Each vertex in a profile is [height, radius X, radius Z,
// offset Z]. The optional profile callback cuts arcs/notches at the rim.
export function armourer({ emit }) {
  function glaze(
    parent,
    profile,
    {
      atlas = 1,
      color = 0xffffff,
      start = -PI,
      sweep = tau,
      segs = 24,
      u0 = 0,
      u1 = 1,
      v0 = 0,
      v1 = 1,
      wall = 0.085,
      bevel = 0.026,
      faceted = false,
      rotated = false,
    } = {},
  ) {
    const xyz = [],
      uv = [],
      indices = [],
      tint = []
    const n = segs + 1
    const columns = Array.from({ length: n }, (_, i) => {
      const u = i / segs,
        a = start + sweep * u
      const rings = typeof profile === 'function' ? profile(a, u) : profile
      const lower = rings[0][0],
        upper = rings.at(-1)[0]
      const limits = (v, rX, rZ = rX, z = 0) => [v, rX, rZ, z]
      const bottom = limits(...rings[0]),
        top = limits(...rings.at(-1))
      // Each row stores profile values, UV height and baked occlusion.
      function edge(row, high) {
        const [y, x, d, z] = row,
          f = high ? 1 : 0,
          q = high ? -1 : 1
        return [
          [y + q * bevel, x - wall, d - wall, z, f, 0.29],
          [y, x - wall, d - wall, z, f, 0.49],
          [y, x - bevel, d - bevel, z, f, 0.68],
          [y + q * bevel, x, d, z, f, 1],
        ]
      }
      let outer = edge(bottom, false)
      for (let j = 1; j < rings.length - 1; j++) {
        const [y, x, d, z] = limits(...rings[j])
        outer.push([y, x, d, z, (y - lower) / (upper - lower), 1])
      }
      outer.push(...edge(top, true).reverse())
      return outer.map(([y, x, d, z, v, light]) => [
        Math.sin(a) * x,
        y,
        Math.cos(a) * d + z,
        u,
        v,
        light,
      ])
    })
    const rows = columns[0].length
    function append(i, j, dark = 1) {
      const [x, y, z, u, v, l] = columns[i][j]
      xyz.push(x, y, z)
      const arc = u0 + u * (u1 - u0),
        height = v0 + v * (v1 - v0)
      if (rotated) uv.push(height, start < PI ? 1.065 - arc : arc + 0.065)
      else uv.push(arc, height)
      tint.push(l * dark)
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < n; i++) {
        append(i, j)
        if (i * j) {
          const k = j * n + i
          indices.push(k - n - 1, k - n, k - 1, k - 1, k - n, k)
        }
      }
    }
    // End caps stop sunlit gaps when the breast and boarding hatch open.
    if (sweep < tau - 0.0001)
      for (const i of [0, segs]) {
        const first = xyz.length / 3
        for (let j = 0; j < rows; j++) {
          append(i, j, 0.52)
          if (j > 1) {
            if (i === 0) indices.push(first, first + j - 1, first + j)
            else indices.push(first, first + j, first + j - 1)
          }
        }
      }
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute('glint', new T.Float32BufferAttribute(tint, 1))
    g.setIndex(indices)
    if (faceted) g = g.toNonIndexed()
    g.computeVertexNormals()
    // Keep the plate's front curvature independent from the narrow bevel.
    if (!faceted) {
      const a = g.getAttribute('normal')
      for (let i = 0; i < n; i++) {
        for (const [j, near] of [
          [3, 4],
          [rows - 4, rows - 5],
        ]) {
          const k = j * n + i
          const q = near * n + i
          const x = a.getX(k) * 0.36 + a.getX(q) * 0.64,
            y = a.getY(k) * 0.36 + a.getY(q) * 0.64,
            z = a.getZ(k) * 0.36 + a.getZ(q) * 0.64
          const r = Math.hypot(x, y, z) || 1
          a.setXYZ(k, x / r, y / r, z / r)
        }
      }
    }
    emit(parent, g, color, 0, 0, 0, 1, 1, 1, null, atlas)
  }
  // Bevelled polygonal slabs. A series of octagonal sections makes the
  // knuckle, shoe, vent and armour flanges independent of their depth.
  function block(
    parent,
    c,
    x,
    y,
    z,
    w,
    h,
    d,
    b = 0.044,
    rot = null,
    atlas = 0,
  ) {
    const geo = new T.BufferGeometry(),
      p = [],
      u = [],
      ix = [],
      light = []
    const r = Math.min(b, 0.24 * Math.min(w, h, d))
    for (const [i, [q, z0]] of [
      [r, -d / 2],
      [0, -d / 2 + r],
      [0, d / 2 - r],
      [r, d / 2],
    ].entries()) {
      const a = w / 2 - q,
        b = h / 2 - q,
        t = r - q * 0.41
      for (const [j, [px, py]] of [
        [-a + t, -b],
        [a - t, -b],
        [a, -b + t],
        [a, b - t],
        [a - t, b],
        [-a + t, b],
        [-a, b - t],
        [-a, -b + t],
      ].entries()) {
        p.push(px, py, z0)
        u.push(px / w + 0.5, py / h + 0.5)
        light.push(i === 1 ? 0.761 : 1)
        if (i) {
          const k = i * 8 + j,
            n = i * 8 + ((j + 1) % 8)
          ix.push(k - 8, n - 8, k, k, n - 8, n)
        }
      }
    }
    for (let j = 2; j < 8; j++) ix.push(0, j, j - 1, 24, 24 + j - 1, 24 + j)
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(u, 2))
    geo.setAttribute('glint', new T.Float32BufferAttribute(light, 1))
    geo.setIndex(ix)
    const flat = geo.toNonIndexed()
    flat.computeVertexNormals()
    emit(parent, flat, c, x, y, z, 1, 1, 1, rot, atlas)
  }
  function plates(g, profile, angles, opts = {}) {
    for (let i = 1; i < angles.length; i++) {
      const from = angles[i - 1],
        to = angles[i]
      const span = angles.at(-1) - angles[0]
      const u = (a) => (a - angles[0]) / span
      glaze(g, profile, {
        start: from + 0.008,
        sweep: to - from - 0.016,
        segs: Math.max(2, Math.ceil((to - from) * 4)),
        u0: u(from),
        u1: u(to),
        ...opts,
      })
    }
  }
  return { glaze, plates, block }
}
