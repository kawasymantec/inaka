import { T, mesh, box } from './engine.js'

// Keep the opening empty. A pane a few millimetres in front of a solid
// rectangle competes with it for the same depth value from across a field.
// The four front rails and outer returns share one indexed mesh. The frame
// still bakes into the house with 24 vertices, like the former solid box.
const indices = []
for (let i = 0; i < 4; i++) {
  const j = (i + 1) % 4
  indices.push(i, j, j + 4, i, j + 4, i + 4)
  const k = 8 + 4 * i
  indices.push(k, k + 2, k + 1, k, k + 3, k + 2)
}
const normals = [0, -1, 0, 1, 0, 0, 0, 1, 0, -1, 0, 0]
const normal = new T.Float32BufferAttribute(
  Array.from({ length: 24 }, (_, i) =>
    i < 8
      ? [0, 0, 1]
      : normals.slice(
          3 * Math.floor((i - 8) / 4),
          3 * Math.floor((i - 8) / 4) + 3,
        ),
  ).flat(),
  3,
)
const index = new T.Uint16BufferAttribute(indices, 1)
export function windowFrame(parent, mat, x, y, z, w, h, side, rail, depth) {
  const a = w * 0.5,
    b = h * 0.5,
    c = a + side,
    d = b + rail,
    f = depth * 0.5
  // Preserve the mapped plaster's metre scale on each of the four returns.
  if (mat.isMaterial) {
    for (const s of [-1, 1]) {
      box(parent, mat, x + s * (a + side * 0.5), y, z, side, 2 * d, depth)
      box(parent, mat, x, y + s * (b + rail * 0.5), z, w, rail, depth)
    }
    return
  }
  const geo = new T.BufferGeometry()
  const corners = [
    [-c, -d],
    [c, -d],
    [c, d],
    [-c, d],
  ]
  const p = [
    -c,
    -d,
    f,
    c,
    -d,
    f,
    c,
    d,
    f,
    -c,
    d,
    f,
    -a,
    -b,
    f,
    a,
    -b,
    f,
    a,
    b,
    f,
    -a,
    b,
    f,
  ]
  for (let i = 0; i < 4; i++) {
    const u = corners[i],
      v = corners[(i + 1) % 4]
    p.push(...u, f, ...v, f, ...v, -f, ...u, -f)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('normal', normal)
  geo.setIndex(index)
  mesh(parent, geo, mat, x, y, z)
}
