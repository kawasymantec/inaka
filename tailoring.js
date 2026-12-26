// Build each moving piece in one indexed mesh. UVs are in the original
// photograph's pixels. A cut between front and back lets us select a
// different panel of cloth for the back without a hard edge in the light.
import { T, mesh } from './engine.js'

const materials = new WeakMap()
export function tailor(photo, width = 1902, height = 827) {
  const points = [],
    uvs = [],
    shades = [],
    triangles = [],
    seams = [],
    normals = []
  let dy = 0,
    scale = 1
  let material = materials.get(photo.map)
  if (!material) {
    material = new T.MeshLambertMaterial({ map: photo.map, vertexColors: true })
    materials.set(photo.map, material)
  }
  function vertex(p, [u, v, a = 1, tint]) {
    if (p.normal) normals.push([points.length / 3, p.normal])
    points.push(p[0] * scale, p[1] * scale + dy, p[2] * scale)
    uvs.push(u / width, 1 - v / height)
    if (tint) shades.push(tint.r * a, tint.g * a, tint.b * a)
    else shades.push(a, a, a)
  }
  function section(rows, project, n = 8) {
    const first = points.length / 3
    for (let back = 0; back < 2; back++) {
      for (let i = 0; i < rows.length; i++) {
        // Distance downward from pivot, half width and depth, axis, pattern.
        const row = rows[i]
        const [d, w, h, x = 0, z = 0] = row
        for (let j = 0; j <= n; j++) {
          const angle = (j / n - 0.5 + back) * Math.PI
          const s = Math.sin(angle),
            c = Math.cos(angle)
          const p = [x + w * s, -d, z - h * c]
          const k = points.length / 3
          vertex(p, project(p, row, s, c, back, i))
          if (i && j)
            triangles.push(k - n - 2, k - n - 1, k - 1, k - n - 1, k, k - 1)
        }
        if (back) {
          const a = first + (n + 1) * i,
            b = points.length / 3 - 1
          seams.push(a, b, a + n, b - n)
        }
      }
    }
    return first
  }
  function surface(rows) {
    const n = rows[0].length
    for (let i = 0; i < rows.length; i++) {
      for (let j = 0; j < n; j++) {
        const k = points.length / 3,
          p = rows[i][j]
        vertex(p.slice(0, 3), p.slice(3))
        if (i && j) triangles.push(k - n - 1, k - n, k - 1, k - n, k, k - 1)
      }
    }
  }
  function pattern() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
    geo.setIndex(triangles)
    geo.computeVertexNormals()
    const n = geo.attributes.normal,
      a = new T.Vector3(),
      b = new T.Vector3()
    for (let i = 0; i < seams.length; i += 2) {
      const j = seams[i],
        k = seams[i + 1]
      a.fromBufferAttribute(n, j).add(b.fromBufferAttribute(n, k)).normalize()
      n.setXYZ(j, a.x, a.y, a.z)
      n.setXYZ(k, a.x, a.y, a.z)
    }
    for (const [i, v] of normals) {
      a.fromArray(v).normalize()
      n.setXYZ(i, a.x, a.y, a.z)
    }
    return geo
  }
  function origin(y, size) {
    dy = y
    scale = size
  }
  return {
    material,
    section,
    surface,
    pattern,
    origin,
    finish: (parent, x = 0, y = 0, z = 0) =>
      mesh(parent, pattern(), material, x, y, z),
  }
}
