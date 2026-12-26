import { T, group, mesh, box, cyl, line, pi } from '../engine.js'
import { layout } from './ringsLayout.js'
import { ink, board } from './stallsLabels.js'
const deck = 0.948,
  white = 0xfffaee,
  brass = 0xba8648,
  steel = 0xb4b3a6,
  iron = 0x352e2e
const panel = new T.PlaneGeometry()
function price(g, x, type) {
  const sign = board(g, x, deck + 0.123, 1.317, 0.765, 0.209, type)
  sign.rotation.x = -0.173
  for (const u of [-0.26, 0.26]) {
    box(g, 0x54361c, x + u, deck + 0.011, 1.259, 0.038, 0.022, 0.155)
    box(
      g,
      0x875332,
      x + u,
      deck + 0.067,
      1.24,
      0.025,
      0.137,
      0.021,
    ).rotation.x = 0.724
  }
}
function rack(g, y) {
  ink(box(g, white, 0, y - 0.028, -0.941, 3.861, 0.056, 0.344), 'wood')
  for (const s of [-1, 1]) {
    box(g, 0x573621, s * 1.78, y - 0.129, -1.105, 0.038, 0.15, 0.044)
    box(
      g,
      0x765339,
      s * 1.78,
      y - 0.105,
      -0.996,
      0.032,
      0.029,
      0.23,
    ).rotation.x = -0.43
  }
}
const narrow = [
  [0, 0],
  [0.63, 0],
  [0.66, 0.06],
  [0.79, 0.085],
  [0.98, 0.27],
  [1, 0.45],
  [0.96, 0.55],
  [0.72, 0.638],
  [0.42, 0.712],
  [0.308, 0.819],
  [0.343, 0.943],
  [0.43, 0.984],
  [0.34, 1],
  [0.273, 0.985],
  [0.28, 0.926],
]
const broad = [
  [0, 0],
  [0.6, 0],
  [0.65, 0.058],
  [0.804, 0.14],
  [1, 0.435],
  [0.94, 0.666],
  [0.779, 0.779],
  [0.444, 0.874],
  [0.393, 0.947],
  [0.514, 0.987],
  [0.494, 1],
  [0.33, 0.993],
  [0.327, 0.936],
]
const doll = [
  [0, 0],
  [0.68, 0],
  [0.84, 0.09],
  [0.948, 0.27],
  [1, 0.46],
  [0.95, 0.63],
  [0.82, 0.83],
  [0.55, 0.93],
  [0.264, 0.982],
  [0.09, 0.997],
  [0, 1],
]
function turn(shape) {
  const geom = new T.LatheGeometry(
    shape.map((p) => new T.Vector2(...p)),
    14,
  )
  // Retain the label's physical height, rather than stretching a motif
  // over the narrow steps where the inside of the lip turns back down.
  const { position, uv } = geom.attributes
  for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i))
  return geom
}
const shapes = { jar: turn(broad), vase: turn(narrow), daruma: turn(doll) }
function vessel(g, x, y, z, r, h, style, angle = 0) {
  const o = ink(
    mesh(
      g,
      shapes[style] ?? (style === 'gold' ? shapes.jar : shapes.vase),
      white,
      x,
      y,
      z,
      r,
      h,
      r,
    ),
    style,
  )
  o.rotation.y = pi + angle
  if (style !== 'daruma')
    cyl(g, 0x172540, x, y + h * 0.961, z, r * 0.312, 0.003, r * 0.316, 10)
}
function packet(g, x, y, z, key, h = 0.218, angle = 0) {
  const obj = group(g, x, y, z, angle)
  const paper =
    key === 'pear' ? 0xd79737 : key === 'jelly' ? 0x25335b : 0x82382a
  const w = h * 0.815,
    d = h * 0.485
  box(obj, paper, 0, h * 0.5, 0, w, h, d)
  box(obj, 0xc99351, 0, h * 0.91, 0, w + 0.002, 0.007, d + 0.002)
  ink(mesh(obj, panel, white, 0, h * 0.5, d / 2 + 0.001, w, h), key)
}
const canLabel = new T.CylinderGeometry(1, 1, 1, 14, 1, true)
function can(g, x, y, z, key, h = 0.191) {
  const r = h * (key === 'tea' ? 0.34 : 0.389)
  ink(mesh(g, canLabel, white, x, y + h * 0.5, z, r, h, r), key).rotation.y = pi
  for (const v of [y + 0.005, y + h - 0.005])
    cyl(g, steel, x, v, z, r + 0.003, 0.01, r + 0.003, 12)
  cyl(g, 0x756656, x, y + h + 0.001, z, r * 0.89, 0.003, r * 0.89, 12)
}
function fox(g, x, y, z) {
  const face = new T.PlaneGeometry(0.215, 0.286, 8, 3)
  const p = face.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.059 - 4.91 * p.getX(i) ** 2)
  face.computeVertexNormals()
  box(g, 0x7b4424, x, y + 0.014, z, 0.156, 0.028, 0.087)
  cyl(g, 0x331609, x, y + 0.086, z, 0.011, 0.154)
  ink(mesh(g, face, white, x, y + 0.159, z), 'fox')
}

// A walnut butt with a narrow wrist, spring chamber, sights, trigger guard
// and a brass collar around the muzzle. It rests on two padded blocks.
const outline = new T.Shape()
outline.moveTo(-0.529, 0.067)
outline.lineTo(-0.51, -0.067)
outline.lineTo(-0.293, -0.023)
outline.quadraticCurveTo(-0.231, 0.029, -0.175, -0.009)
outline.lineTo(0.208, -0.009)
outline.lineTo(0.222, 0.03)
outline.lineTo(-0.231, 0.041)
outline.lineTo(-0.323, 0.065)
outline.closePath()
const stock = new T.ExtrudeGeometry(outline, {
  depth: 0.057,
  steps: 1,
  bevelEnabled: false,
  curveSegments: 4,
})
const walnut = stock.attributes.position
for (let i = 0; i < walnut.count; i++)
  stock.attributes.uv.setXY(
    i,
    (walnut.getX(i) + 0.54) * 1.22,
    0.51 + walnut.getY(i) * 6.3,
  )
const guard = new T.TorusGeometry(0.032, 0.004, 4, 14)
function rifle(g, x, z, angle) {
  const a = group(g, x, deck + 0.11, z, angle)
  ink(mesh(a, stock, 0xd49e76, 0, 0, -0.029), 'wood')
  box(a, iron, -0.521, 0, 0, 0.012, 0.137, 0.061).rotation.z = -0.143
  line(a, iron, [-0.11, 0.042, 0], [0.582, 0.042, 0], 0.019, 12)
  line(a, 0x444046, [-0.143, 0.042, 0], [0.105, 0.042, 0], 0.033, 12)
  for (const dx of [-0.13, 0.095, 0.2, 0.536, 0.57]) {
    const r = dx < 0.161 ? 0.035 : 0.023
    line(a, brass, [dx - 0.006, 0.042, 0], [dx + 0.006, 0.042, 0], r, 12)
  }
  box(a, iron, 0.52, 0.068, 0, 0.024, 0.023, 0.014)
  box(a, brass, 0.52, 0.08, 0, 0.013, 0.006, 0.012)
  box(a, iron, 0.07, 0.086, 0, 0.028, 0.021, 0.037)
  mesh(a, guard, iron, -0.117, -0.023, 0, 1.4, 1, 0.83)
  line(a, iron, [-0.108, -0.004, 0], [-0.129, -0.033, 0], 0.007, 6)
  for (const [px, h] of [
    [-0.388, 0.065],
    [0.142, 0.1],
  ]) {
    ink(box(a, white, px, -0.11 + h * 0.5, 0, 0.095, h, 0.154), 'wood')
    box(a, 0x353b31, px, -0.11 + h - 0.002, 0, 0.099, 0.012, 0.157)
  }
}

function shooting(g) {
  rack(g, 1.581)
  const levels = [1.228, 1.581, 1.932]
  for (const [i, key] of ['low', 'mid', 'high'].entries())
    board(g, -1.53, levels[i] - 0.036, -0.75, 0.178, 0.074, key)
  for (const [x, kind] of [
    [-1.63, 'daruma'],
    [-1.099, 'jar'],
    [-0.467, 'mask'],
    [0.18, 'vase'],
    [0.796, 'daruma'],
    [1.337, 'mask'],
    [1.718, 'jar'],
  ]) {
    if (kind === 'mask') fox(g, x, 1.932, -0.941)
    else
      vessel(
        g,
        x,
        1.932,
        -0.947,
        0.128,
        kind === 'daruma' ? 0.249 : 0.335,
        kind,
        x * 0.088,
      )
  }
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * 0.389
    if (i % 2)
      can(g, x, 1.581, -0.918, ['tea', 'mandarin', 'biscuit'][i % 3], 0.198)
    else
      packet(
        g,
        x,
        1.581,
        -0.94,
        ['nuts', 'jelly', 'pear'][i % 3],
        0.235,
        0.104 * Math.sin(i),
      )
    if (i % 3 === 1) vessel(g, x, 1.228, -0.948, 0.088, 0.253, 'vase')
    else if (i % 3 === 2)
      packet(g, x, 1.228, -0.928, i % 2 ? 'pear' : 'nuts', 0.226)
    else can(g, x, 1.228, -0.942, i % 2 ? 'soda' : 'tea', 0.2)
  }
  board(g, 0, 2.453, -1.109, 0.917, 0.208, 'cork')
  box(g, 0x212c38, -0.487, deck + 0.002, 0.906, 2.935, 0.005, 0.776)
  for (const z of [0.536, 1.272])
    box(g, 0xae8d54, -0.487, deck + 0.005, z, 2.935, 0.002, 0.009)
  rifle(g, -1.168, 0.913, -0.326)
  rifle(g, 0.26, 0.949, -0.42)
  for (let i = 0; i < 2; i++) {
    const x = -0.815 + i * 1.455,
      z = 0.738
    box(g, 0x906230, x, deck + 0.011, z, 0.346, 0.022, 0.186)
    box(g, 0x442716, x, deck + 0.022, z, 0.329, 0.009, 0.17)
    for (const s of [-1, 1]) {
      box(g, brass, x, deck + 0.029, z + s * 0.088, 0.352, 0.02, 0.009)
      box(g, brass, x + s * 0.171, deck + 0.029, z, 0.009, 0.02, 0.167)
    }
    for (let j = 0; j < 10; j++) {
      const t = cyl(
        g,
        j % 3 ? 0xf8cd91 : 0xc38149,
        x - 0.12 + 0.058 * (j % 5),
        deck + 0.048,
        z + (j < 5 ? -0.036 : 0.036),
        0.019,
        0.047,
        0.016,
        7,
      )
      if (j % 3) t.rotation.x = pi * 0.5
      t.rotation.y = j * 0.38
    }
  }
  packet(g, 1.225, deck, 0.776, 'pear', 0.262, -0.15)
  vessel(g, 1.754, deck, 0.963, 0.118, 0.262, 'daruma', -0.145)
  can(g, 1.491, deck, 0.771, 'soda')
  price(g, 1.226, 'shoot')
}

const loop = new T.TorusGeometry(1, 0.109, 5, 24)
function hoop(g, x, y, z, r, tilt = -pi / 2, turn = 0) {
  const o = ink(mesh(g, loop, white, x, y, z, r, r, r), 'rope')
  o.rotation.set(tilt, turn, x * 0.5 + z, 'YXZ')
  return o
}
function rings(g) {
  // Two small levels are stepped up to keep the back bottles visible.
  const stains = [0x811f14, 0xa1331c, 0x94261a]
  for (let i = 0; i < 3; i++) {
    const z = 1.12 - i * 0.281,
      w = 2.22,
      h = 0.079 + i * 0.105
    box(g, stains[i], -0.145, deck + h * 0.5, z, w, h, 0.281)
    box(g, brass, -0.145, deck + h - 0.015, z + 0.139, w, 0.006, 0.005)
    for (const side of [-1, 1])
      ink(
        box(
          g,
          white,
          -0.145 + side * (w * 0.5 + 0.02),
          deck + h * 0.5 + 0.0035,
          z,
          0.042,
          h + 0.007,
          0.289,
        ),
        'wood',
      )
  }
  for (const { x, z, points, mouth, index } of layout()) {
    const x0 = x * 2.13 - 0.145,
      k = z === 0 ? 0 : z < 0.5 ? 1 : 2
    const y = deck + 0.079 + k * 0.105,
      z0 = 1.12 - k * 0.281
    const style = [
      'pine',
      'gold',
      'peony',
      'leaf',
      'jar',
      'peony',
      'pine',
      'leaf',
    ][index]
    vessel(
      g,
      x0,
      y,
      z0,
      0.079 + mouth * 0.5,
      0.219 + mouth * 1.89,
      style,
      x * 0.7,
    )
    board(g, x0, y - 0.036, z0 + 0.149, 0.135, 0.057, 'p' + points)
    if (index === 5 || index === 1) hoop(g, x0, y + 0.014, z0, 0.111)
  }
  // Reserve hoops, with two hung from the side rather than on the counter.
  for (const x of [-1.65, 1.728]) {
    const y = deck + 0.023
    ink(box(g, white, x, y - 0.011, 0.82, 0.326, 0.023, 0.33), 'wood')
    cyl(g, 0x805123, x, y + 0.131, 0.82, 0.016, 0.26)
    for (let i = 0; i < 5; i++)
      hoop(g, x + 0.013 * Math.sin(i * 2.6), y + 0.012 + i * 0.025, 0.82, 0.105)
    const side = Math.sign(x)
    line(
      g,
      brass,
      [side * 1.96, 1.67, -0.592],
      [side * 1.797, 1.67, -0.592],
      0.013,
    )
    for (let i = 0; i < 3; i++)
      hoop(g, side * (1.835 + i * 0.029), 1.545, -0.592, 0.122, 0.066, pi * 0.5)
  }
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.457
    vessel(
      g,
      x,
      1.932,
      -0.949,
      0.093,
      0.255 + (i % 3) * 0.028,
      ['vase', 'peony', 'pine', 'leaf'][i % 4],
      i * 0.37,
    )
    if (i % 3 === 0) packet(g, x, 1.228, -0.971, i % 2 ? 'jelly' : 'pear')
    else
      vessel(
        g,
        x,
        1.228,
        -0.954,
        0.104,
        0.295,
        i % 2 ? 'leaf' : 'jar',
        -x * 0.94,
      )
  }
  for (const x of [-1.58, -0.996, 0.917, 1.481]) {
    line(g, brass, [x, 1.818, -1.14], [x, 1.818, -1.009], 0.014)
    for (let j = 0; j < 2; j++)
      hoop(g, x, 1.699, -1.081 + j * 0.028, 0.121, 0.085, j * 0.1)
  }
  price(g, 1.461, 'rings')
}

const rim = new T.TorusGeometry(0.058, 0.005, 4, 22)
const paper = new T.CircleGeometry(0.057, 22)
function poi(g, x, y, z, tint, tilt = 0.2, angle = 0) {
  const a = group(g, x, y, z, angle)
  a.rotation.x = tilt
  mesh(a, rim, tint, 0, 0, 0)
  mesh(a, paper, white, 0, 0, 0)
  mesh(a, paper, 0xf5f2d9, 0, 0, 0).rotation.y = pi
  box(a, tint, 0, -0.135, 0, 0.018, 0.159, 0.008)
  box(a, white, 0, -0.184, 0.004, 0.012, 0.028, 0.002)
  return a
}
const cup = turn([
  [0, 0],
  [0.5, 0],
  [0.8, 0.269],
  [1, 0.84],
  [0.99, 1],
  [0.941, 0.991],
  [0.865, 0.75],
  [0.7, 0.267],
  [0, 0.117],
])
function bowls(g, x, y, z, n, color) {
  for (let i = 0; i < n; i++) {
    if (i === 0 || i === n - 1)
      mesh(g, cup, color, x, y + i * 0.019, z, 0.119, 0.11, 0.119)
    else cyl(g, color, x, y + i * 0.019 + 0.099, z, 0.119, 0.018, 0.113, 12)
    cyl(
      g,
      i === n - 1 ? 0x83bcd0 : 0x593220,
      x,
      y + i * 0.019 + 0.109,
      z,
      0.118,
      0.004,
      0.118,
      12,
    )
  }
}
export const pool = {
  x: -0.264,
  y: deck + 0.045,
  z: 0.879,
  w: 2.461,
  d: 0.715,
  h: 0.173,
}
function fishing(g) {
  const { x, y, z, w, d, h } = pool
  // Wooden sill and a pale blue enamel basin with a clear front window.
  ink(box(g, white, x, y - 0.025, z, w + 0.088, 0.04, d + 0.06), 'wood')
  ink(box(g, white, x, y - 0.006, z, w, 0.012, d), 'enamel')
  ink(box(g, 0xb3dce8, x, y + h * 0.5, z - d * 0.5, w, 0.209, 0.019), 'enamel')
  for (const s of [-1, 1]) {
    const edge = z + s * d * 0.5
    ink(
      box(g, white, x + s * w * 0.5, y + h * 0.5, z, 0.023, h + 0.037, d),
      'enamel',
    )
    box(g, 0x2682a6, x, y + 0.011, edge, w + 0.057, 0.029, 0.026)
    box(g, 0x2481a1, x, y + h + 0.017, edge, w + 0.058, 0.026, 0.027)
    box(g, 0x53bbe3, x, y + h + 0.035, edge, w + 0.046, 0.013, 0.039)
    box(g, 0x338fd3, x + s * w * 0.5, y + h + 0.021, z, 0.045, 0.035, d + 0.023)
    for (const f of [-1, 1])
      box(
        g,
        steel,
        x + s * w * 0.5,
        y + h * 0.5,
        z + f * d * 0.5,
        0.038,
        h + 0.029,
        0.036,
      )
  }
  for (let i = -1; i <= 1; i++)
    box(
      g,
      0x176080,
      x + i * w * 0.25,
      y + h * 0.5,
      z + d * 0.5,
      0.012,
      h,
      0.024,
    )
  // Fluted paper nets in a stand plus one left across a waiting bowl.
  cyl(g, 0x955824, 1.231, deck + 0.079, 0.725, 0.126, 0.157, 0.11, 14)
  cyl(g, 0x452515, 1.231, deck + 0.157, 0.725, 0.113, 0.004)
  const colors = [0xe13020, 0x327bc6, 0xeaba27, 0xf16343, 0x36aac5]
  for (let i = 0; i < 5; i++) {
    const dx = i - 2
    const o = poi(
      g,
      1.235 + dx * 0.104,
      deck + 0.326 - 0.014 * dx * dx,
      0.723 + (i % 2) * 0.046,
      colors[i],
      0.21,
      dx * 0.112,
    )
    o.rotation.z = -dx * 0.314
  }
  bowls(g, 1.676, deck, 0.813, 4, 0xbf3924)
  bowls(g, -1.768, deck, 1.092, 3, 0xefefde)
  bowls(g, -1.776, deck, 0.719, 1, 0xdd3721)
  poi(g, -1.809, deck + 0.122, 0.741, 0xeb3916, -pi * 0.5, 1.484)
  price(g, 1.429, 'fish')
  // Folded towels and spare pans on the rear shelves. The nets are
  // stood in buckets, leaving room for the hanging scoop and its long stem.
  for (let i = 0; i < 6; i++) {
    const tint = i % 3 === 1 ? 0xc5d5d9 : white
    const x = -0.307 + 0.012 * Math.sin(i * 4.44),
      y = 1.249 + 0.042 * i
    box(g, tint, x, y, -0.96, 0.58, 0.042, 0.304)
    for (const u of [0.202, 0.219])
      box(g, 0x205378, x + u, y, -0.806, 0.011, 0.04, 0.004)
  }
  for (const x of [-0.188, 0.181]) {
    line(g, steel, [x, 2.481, -1.14], [x, 2.481, -1.081], 0.009)
    const o = poi(g, x, 2.212, -1.086, x > 0 ? 0x1c8baa : 0xd04225, 0)
    o.scale.setScalar(1.331)
    o.rotation.z = pi
  }
  for (const x of [-1.447, 1.409]) {
    const y = x > 0 ? 1.228 : 1.932
    ink(box(g, white, x, y + 0.134, -0.948, 0.788, 0.267, 0.313), 'enamel')
    box(g, white, x, y + 0.27, -0.94, 0.803, 0.038, 0.331)
    box(g, steel, x, y + 0.222, -0.788, 0.219, 0.039, 0.032)
    box(g, 0x26495c, x, y + 0.222, -0.781, 0.128, 0.019, 0.031)
  }
  bowls(g, -0.822, 1.228, -0.965, 5, 0x94ccd9)
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.752
    if (i === 0 || i === 3) {
      for (const u of [-0.145, 0.145])
        bowls(
          g,
          x + u,
          1.228,
          -0.956,
          u > 0 ? 7 : 3,
          i === 3 ? 0xf5eacc : 0xbd362a,
        )
    }
    if (i === 2 || i === 0) continue
    cyl(g, 0x587277, x, 2.035, -0.957, 0.131, 0.206, 0.107, 12)
    cyl(g, steel, x, 2.144, -0.957, 0.137, 0.012)
    for (let j = 0; j < 3; j++) {
      const o = poi(
        g,
        x + (j - 1) * 0.094,
        2.244 + Math.sin(i + j) * 0.043,
        -0.911 + (j - 1) * 0.03,
        colors[(i + j) % 5],
        0.089,
      )
      o.rotation.z = (1 - j) * 0.238
    }
  }
}
export function games(g, kind) {
  if (kind === 3) fishing(g)
  else if (kind === 4) rings(g)
  else shooting(g)
}
