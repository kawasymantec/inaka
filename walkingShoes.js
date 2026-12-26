import { T, mesh, texture } from './engine.js'

// One shared, unwrapped upper. The seam runs down the back of the heel.
function leather(c, w, h) {
  const shade = c.createLinearGradient(0, 0, 0, 256)
  for (const [stop, color] of [
    [0, '#19191d'],
    [0.13, '#332f31'],
    [0.2, '#514a46'],
    [0.3, '#383335'],
    [0.54, '#423b38'],
    [0.69, '#39332e'],
    [0.74, '#1b1817'],
    [0.77, '#544c44'],
    [0.8, '#35312e'],
    [0.87, '#292725'],
    [0.9, '#191819'],
    [1, '#222124'],
  ])
    shade.addColorStop(stop, color)
  c.fillStyle = shade
  c.fillRect(0, 0, w, h)
  function seam(path, color, thickness, stitch = false) {
    c.strokeStyle = color
    c.lineWidth = thickness
    c.setLineDash(stitch ? [3.3, 2.1] : [])
    c.stroke(path)
  }
  for (const sign of [-1, 1]) {
    c.save()
    c.translate(w / 2, 0)
    c.scale(sign, 1)
    // Recessed elastic gusset, with a turned edge on either side.
    const insert = new Path2D(
      'M52 56 Q92 100 107 142 Q111 147 118 139 L89 56 Z',
    )
    c.fillStyle = '#282628'
    c.fill(insert)
    c.save()
    c.clip(insert)
    for (let y = 52; y < 155; y += 3)
      seam(new Path2D(`M45 ${y + 15} l75 -23`), '#423d3b', 1.3)
    c.restore()
    seam(insert, '#201d1c', 3)
    seam(insert, '#887667', 1, true)
    // Toe apron and stitched heel reinforcement.
    for (const d of [
      'M-1 115 C63 114 67 158 128 180',
      'M255 115 Q186 102 143 184',
      'M246 60 L243 185',
      'M-1 187 H256',
    ]) {
      const line = new Path2D(d)
      seam(line, '#272321', 3)
      seam(line, '#a3917b', 1.2, true)
    }
    c.restore()
  }
  // A separate UV island on the underside puts rubber treads across
  // the width of the sole without adding raised blocks to its profile.
  c.fillStyle = '#19181a'
  c.fillRect(0, 260, w, h - 260)
  for (let i = 0; i < 23; i++)
    seam(new Path2D(`M${13 + i * 22} 263 l13 55 -13 59`), '#2c2a29', 17)
  for (const y of [296, 341]) seam(new Path2D(`M0 ${y}h512`), '#161517', 4)
  // Lightly worn grain, independent of the town's random sequence.
  const pixels = c.getImageData(0, 0, w, h)
  let seed = 41
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const grain = (seed >>> 28) - 7
    for (let j = i; j < i + 3; j++) pixels.data[j] += grain
  }
  c.putImageData(pixels, 0, 0)
}

// Pixel row, half width, front, back, side height, toe lift, heel lift.
// Follow the cuff from inside, roll over the padded collar, then sweep
// down the instep. Upper and outsole share their boundary vertices.
// prettier-ignore
const rows = [
  [0, 13, -13, 19, 5],
  [27, 18, -18, 25, 15, 3, 3],
  [38, 19.8, -20, 27, 18, 3, 3],
  [46, 21, -22, 28, 18.5, 3, 3],
  [55, 22, -23, 29, 17.6, 3, 3],
  [61, 22.3, -24, 30, 15.4, 3, 3],
  [66, 22, -25, 30, 14, 3, 3],
  [76, 21.8, -27, 30.6, 13, 3, 3],
  [94, 21.7, -37, 31.6, 9, 2.4, 2.2],
  [109, 21.3, -48, 32, 5, 1.7, 1.5],
  [119, 21.5, -53, 32.2, 3.2, 1.6, 1.2],
  [124, 21.5, -55, 32.3, 2.5, 1.5, 1.2],
  [136, 21.9, -58.3, 32.5, .8, 1.2, 1],
  [151, 22.2, -60.4, 32.7, -2.3, 1.9, .7],
  [169, 22.4, -61.3, 33, -5.6, 2.1, .9],
  [183, 22.2, -61.5, 33, -7.6, 2.1, 1.3],
  [188, 22.1, -61.6, 33, -8.8, 2.3, 1.5],
  [194, 23.3, -62.4, 34.6, -9.2, 2.3, 1.4],
  [199, 23.9, -63, 35, -10.1, 2.5, 1.4],
  [211, 24, -63, 35, -12.8, 2.6, 1],
  [219, 23.9, -63, 35, -13.7, 2.4, 1.65],
  [225, 23.3, -63, 35, -14.1, 2.3, 1.9],
  [231, 23.5, -63, 35],
  [243, 22.8, -63, 35],
  [255, 21.8, -63, 35],
]

const shapes = {}
let material
function shoeGeometry(side) {
  const n = 32
  const positions = [],
    uv = [],
    indices = []
  for (const [
    i,
    [row, width, toe, heel, h, up = 0, back = 0],
  ] of rows.entries()) {
    for (let j = 0; j <= n; j++) {
      const a = ((2 * j) / n - 1) * Math.PI
      const c = Math.cos(a),
        s = Math.sin(a)
      const z = (heel + toe - (heel - toe) * c) / 2
      const x =
        width * s * (1 + 0.06 * c + 0.17 * c * c) -
        side * 2.4 * Math.max(0, c) ** 3
      // The same rolling contact ellipse as the older pose in motion.js.
      const y =
        h == null
          ? -13 -
            (row === 231 ? 2 : row === 243 ? 5.2 : 6) * Math.abs(s) +
            (255 - row) * 0.027 * c * c
          : h + up * Math.max(0, c) ** 2 + back * Math.min(0, c) ** 2
      const k = positions.length / 3
      positions.push(x, y, z)
      uv.push(j / n, 1 - row / 384)
      if (i && j) indices.push(k - n - 2, k - n - 1, k - 1, k - n - 1, k, k - 1)
    }
  }
  // Pair opposite points on the sole so its bottom rolls with the foot.
  const bottom = positions.length / 3
  for (let j = bottom - n - 1; j < bottom - 1; j++) {
    const [x, y, z] = positions.slice(j * 3, j * 3 + 3)
    positions.push(x, y, z)
    uv.push(0.5 + (z + 14) / 101, (64 + 2.2 * x) / 384)
  }
  for (let j = 0; j < n / 2; j++) {
    const left = bottom + j,
      right = j ? bottom + n - j : bottom
    if (j) indices.push(left, left + 1, right)
    if (j + 1 < n / 2) indices.push(right, left + 1, bottom + n - j - 1)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  // Join the lighting across the split UVs on the back of the heel.
  const normal = shape.attributes.normal
  const sum = new T.Vector3(),
    other = new T.Vector3()
  for (let i = 0; i < bottom; i += n + 1) {
    sum
      .fromBufferAttribute(normal, i)
      .add(other.fromBufferAttribute(normal, i + n))
      .normalize()
    normal.setXYZ(i, sum.x, sum.y, sum.z)
    normal.setXYZ(i + n, sum.x, sum.y, sum.z)
  }
  return shape
}

export function walkingShoe(foot, side) {
  material ??= new T.MeshPhongMaterial({
    map: texture(512, 384, leather),
    shininess: 21,
    specular: 0x11100e,
  })
  const shape = (shapes[side] ??= shoeGeometry(side))
  mesh(foot, shape, material, 0, 0, 0).name = 'walking-shoe'
  return foot
}
