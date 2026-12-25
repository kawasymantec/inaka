import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {
  T,
  group,
  mesh,
  box,
  cyl,
  line,
  ball,
  texture,
  bake,
} from './engine.js'

const { PI, sin, cos } = Math
const dark = 0x393834,
  iron = 0x565956,
  zinc = 0x989892,
  wood = 0x876444
const natural = 0xb99567,
  bottle = 0x385444,
  cream = 0xc4c3b7,
  scarlet = 0xa7361e
const rounded = new RoundedBoxGeometry(0.724, 0.154, 0.443, 1, 0.065)
const hose = new T.TorusGeometry(0.291, 0.016, 5, 23)
const labelCells = [
  [0, 0, 512, 120],
  [0, 120, 512, 128],
  [512, 0, 240, 322],
  [0, 248, 512, 159],
  [0, 407, 226, 94],
  [226, 407, 250, 94],
]
let print
function stamps(ctx) {
  for (let i = 0; i < labelCells.length; i++) {
    const [x, y, w, h] = labelCells[i]
    const ink = [
      '#a62918',
      '#304d39',
      '#3d4440',
      '#46452f',
      '#453029',
      '#e6d2a7',
    ][i]
    ctx.fillStyle = [
      '#e1ddcd',
      '#e1dec3',
      '#eeebde',
      '#e9d4a9',
      '#e2b759',
      '#265342',
    ][i]
    ctx.fillRect(x, y, w, h)
    ctx.fillStyle = ctx.strokeStyle = ink
    ctx.lineWidth = 5
    ctx.strokeRect(x + 9, y + 9, w - 18, h - 18)
    const text = (s, size, cy) => {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = 'bold ' + size + 'px "Noto Sans CJK JP", sans-serif'
      ctx.fillText(s, x + w * 0.5, y + h * cy, w - 32)
    }
    if (i === 2) {
      ctx.fillStyle = '#ac412a'
      text('八 月', 57, 0.2)
      ctx.fillStyle = ink
      for (let k = 0; k < 7; k++) {
        const xo = x + 36 + k * 28
        for (let j = 0; j < 5; j++) {
          const n = j * 7 + k + 1
          if (n > 31) continue
          ctx.fillStyle = k === 0 ? '#b32817' : ink
          ctx.font = 'bold 19px sans-serif'
          ctx.fillText('' + n, xo, y + 127 + j * 33)
        }
      }
    } else if (i === 1) {
      text('水稲用　化成肥料', 53, 0.391)
      text('正味 20 kg', 34, 0.751)
    } else if (i === 3) {
      text('農機具　始業点検', 49, 0.335)
      text('油量・冷却水・ブレーキ', 36, 0.741)
    } else
      text(
        ['火 気 厳 禁', '', '', '', '軽　油', '共同出荷'][i],
        i === 0 ? 84 : 51,
        0.53,
      )
  }
}
function stamp(g, cell, x, y, z, w, h, turn = 0, tilt = 0) {
  const shape = new T.PlaneGeometry(),
    uv = shape.attributes.uv
  const [a, b, c, d] = labelCells[cell]
  for (let i = 0; i < uv.count; i++)
    uv.setXY(
      i,
      (a + 3 + uv.getX(i) * (c - 6)) / 768,
      1 - (b + 3 + (1 - uv.getY(i)) * (d - 6)) / 512,
    )
  const o = mesh(g, shape, 0xffffff, x, y, z, w, h)
  o.rotation.set(tilt, turn, 0, 'YXZ')
}
function bench(g, timber, labels, b, support) {
  const z = 0.61 - b
  support(-0.385, z, 2.87, 0.81, 1.11)
  box(timber, 0xebd2ad, -0.385, 0.846, z, 2.837, 0.096, 0.748)
  for (const x of [-1.656, 0.891]) {
    for (const k of [-1, 1])
      box(timber, 0xd5baa5, x, 0.411, z + k * 0.279, 0.1, 0.825, 0.096)
    box(timber, 0xc5a984, x, 0.321, z, 0.084, 0.1, 0.67)
  }
  box(timber, 0xa6a390, -0.411, 0.334, z, 2.528, 0.06, 0.525)
  // Blue vice clamped to the lip. A sliding crossbar threads the screw.
  const blue = 0x3a5760
  cyl(g, iron, -1.368, 0.927, z + 0.232, 0.141, 0.063)
  box(g, blue, -1.368, 1.004, z + 0.228, 0.152, 0.168, 0.379)
  for (const s of [-1, 1]) {
    box(g, blue, -1.368, 1.053, z + 0.227 + s * 0.135, 0.199, 0.159, 0.073)
    box(g, zinc, -1.368, 1.13, z + 0.227 + s * 0.126, 0.197, 0.024, 0.052)
  }
  line(g, iron, [-1.368, 0.998, z + 0.115], [-1.368, 0.998, z + 0.542], 0.029)
  line(g, zinc, [-1.41, 0.888, z + 0.53], [-1.276, 1.241, z + 0.53], 0.011)
  // Peg rail, spanners and a tin of long tools.
  box(timber, 0xeadcc5, -0.408, 1.676, -b + 0.167, 2.96, 0.194, 0.09)
  for (let i = 0; i < 7; i++) {
    const x = -1.437 + 0.15 * i,
      y = 1.682
    line(g, iron, [x, y, -b + 0.205], [x, y, -b + 0.297], 0.013)
    const s = group(g, x, y, -b + 0.248)
    s.rotation.z = 0.103 * sin(5 * i)
    const h = 0.223 + i * 0.039
    box(s, zinc, 0, -h * 0.5, 0, 0.029, h, 0.013)
    cyl(s, dark, 0, 0, 0, 0.035, 0.021, 0.035, 8).rotation.x = PI / 2
    for (const k of [-1, 1])
      box(s, zinc, k * 0.021, -h, 0, 0.021, 0.052, 0.015).rotation.z = k * 0.195
  }
  stamp(labels, 2, 0.521, 1.393, -b + 0.22, 0.348, 0.471)
  stamp(labels, 3, -0.009, 1.373, -b + 0.197, 0.491, 0.151)
  box(g, 0x4a615d, 0.3, 0.397, z, 0.709, 0.077, 0.392)
  box(g, 0x4a615d, 0.3, 0.527, z, 0.685, 0.204, 0.362)
  box(g, iron, 0.299, 0.669, z, 0.262, 0.063, 0.041)
  for (const x of [0.126, 0.481])
    box(g, zinc, x, 0.496, z + 0.19, 0.057, 0.11, 0.03)
  cyl(g, 0x71624c, 0.728, 0.998, z, 0.087, 0.215, 0.082, 13)
  for (let k = 0; k < 5; k++) {
    const x = 0.721 + 0.06 * sin(k),
      dx = 0.162 * sin(7 * k)
    line(
      g,
      k % 2 ? iron : wood,
      [x, 0.934, z],
      [x + dx, 1.306 + 0.027 * sin(4 * k), z + 0.053 * cos(k)],
      0.011,
    )
  }
  for (let i = 0; i < 3; i++) {
    const x = -0.79 + i * 0.192
    cyl(g, [bottle, 0x878475, 0x906135][i], x, 1.003, z - 0.13, 0.069, 0.214)
    cyl(g, cream, x, 1.037, z - 0.13, 0.07, 0.059)
    cyl(g, dark, x, 1.132, z - 0.13, 0.044, 0.051)
  }
}
function bins(g, labels, x, z, n, r, tint) {
  for (let j = 0; j < n; j++) {
    const a = group(g, x, 0.019 + j * 0.324, z, r)
    box(a, tint, 0, 0.019, 0, 0.608, 0.038, 0.403)
    for (const k of [-1, 1]) {
      for (const h of [0.112, 0.232, 0.292]) {
        box(a, tint, 0, h, k * 0.198, 0.616, 0.069, 0.023)
        box(a, tint, k * 0.292, h, 0, 0.025, 0.068, 0.39)
      }
      for (let i = -3; i <= 3; i++)
        box(a, tint, 0.094 * i, 0.153, k * 0.192, 0.031, 0.268, 0.042)
      for (let i = -1; i <= 1; i++)
        box(a, tint, k * 0.29, 0.153, 0.107 * i, 0.023, 0.268, 0.043)
    }
  }
  if (!r) stamp(labels, 5, x, 0.252 + (n - 1) * 0.324, z + 0.217, 0.217, 0.082)
}
function sacks(g, timber, labels, x, z) {
  for (let k = -1; k <= 1; k++)
    box(timber, 0xb99e7a, x + k * 0.354, 0.078, z, 0.094, 0.114, 0.645)
  for (let k = -2; k <= 2; k++)
    box(timber, 0xb6ad9b, x, 0.138, z + k * 0.119, 0.894, 0.038, 0.107)
  for (let j = 0; j < 4; j++) {
    const t = 0.063 * sin(4.1 * j),
      u = x + 0.025 * cos(3 * j),
      y = 0.231 + j * 0.146
    mesh(g, rounded, j % 2 ? 0xc6bfa4 : 0xd6d1bb, u, y, z).rotation.y = t
    stamp(labels, 1, u + sin(t) * 0.227, y, z + cos(t) * 0.227, 0.383, 0.091, t)
  }
  stamp(labels, 1, x, 0.756, z, 0.483, 0.117, 0, -PI / 2)
}
function oilCan(g, labels, x, z) {
  box(g, scarlet, x, 0.224, z, 0.325, 0.407, 0.196)
  for (const k of [-1, 1]) {
    box(g, 0x722213, x, 0.224, z + k * 0.101, 0.287, 0.032, 0.017).rotation.z =
      0.722
    box(g, scarlet, x + k * 0.082, 0.466, z, 0.038, 0.124, 0.059)
  }
  box(g, scarlet, x, 0.507, z, 0.206, 0.043, 0.059)
  cyl(g, blackCap, x - 0.11, 0.439, z + 0.034, 0.039, 0.052)
  stamp(labels, 4, x, 0.324, z + 0.115, 0.108, 0.046)
}
const blackCap = 0x28252a
export function stockBarn(close, timber, support, w, d, h, i) {
  const a = w * 0.5,
    b = d * 0.5
  const goods = group(close),
    labels = group(close)
  bench(goods, timber, labels, b, support)
  const stockZ = 0.589 - b
  sacks(goods, timber, labels, 1.753, stockZ)
  bins(
    goods,
    labels,
    2.748,
    stockZ,
    i % 2 ? 3 : 4,
    0,
    i === 2 ? 0x4e704d : 0xc36e1d,
  )
  support(2.177, stockZ, 1.921, 0.797, 1.163)
  const color = i % 2 ? 0x345a64 : 0x66614d
  // Spare oil, cans, a coiled garden hose and a long-handled hoe.
  cyl(goods, color, -2.418, 0.469, stockZ, 0.321, 0.915, 0.321, 18)
  for (const y of [0.033, 0.306, 0.621, 0.912])
    cyl(goods, iron, -2.418, y, stockZ, 0.335, 0.042, 0.335, 18)
  cyl(goods, zinc, -2.243, 0.932, stockZ, 0.045, 0.041)
  oilCan(goods, labels, -2.966, stockZ + 0.128)
  oilCan(goods, labels, -2.541, stockZ + 0.455)
  stamp(labels, 0, -2.418, 0.734, stockZ + 0.329, 0.32, 0.079)
  support(-2.632, stockZ + 0.091, 1.141, 1.097, 0.931)
  for (let k = 0; k < 5; k++)
    mesh(
      goods,
      hose,
      k % 2 ? 0x285946 : 0x346b54,
      -a + 0.173 + k * 0.022,
      1.373,
      0.62,
      0.961,
      1,
      1,
    ).rotation.y = PI / 2
  line(goods, iron, [-a, 1.676, 0.623], [-a + 0.312, 1.676, 0.623], 0.025)
  line(
    goods,
    bottle,
    [-a + 0.227, 1.379, 0.91],
    [-a + 0.241, 0.371, 0.823],
    0.016,
  )
  box(timber, 0xc5ab8e, -a + 0.068, 1.596, -1.169, 0.117, 0.157, 1.701)
  for (let k = 0; k < 3; k++) {
    const z = -1.47 + 0.492 * k
    for (const edge of [-1, 1])
      box(
        goods,
        iron,
        -a + 0.178,
        1.541,
        z - 0.181 + edge * 0.044,
        0.209,
        0.028,
        0.018,
      )
    line(
      goods,
      natural,
      [-a + 0.42, 0.127, z],
      [-a + 0.174, 1.852, z - 0.216],
      0.019,
    )
    if (k === 1)
      box(goods, iron, -a + 0.404, 0.126, z, 0.058, 0.221, 0.203).rotation.z =
        -0.35
    else {
      box(goods, dark, -a + 0.441, 0.173, z, 0.068, 0.043, 0.346)
      for (let j = -4; j <= 4; j++)
        box(goods, iron, -a + 0.412, 0.102, z + j * 0.039, 0.021, 0.141, 0.019)
    }
  }
  support(-a + 0.261, -0.834, 0.511, 1.92, 1.71)
  const ladder = group(goods, a - 0.57, 0.017, -1.694)
  ladder.rotation.z = -0.153
  for (const side of [-1, 1]) {
    box(ladder, zinc, 0, 1.419, side * 0.219, 0.084, 2.838, 0.045)
    box(ladder, dark, 0, 0.029, side * 0.219, 0.096, 0.063, 0.059)
  }
  for (let j = 1; j <= 9; j++)
    box(ladder, 0x8e8981, 0, j * 0.282, 0, 0.08, 0.032, 0.408)
  support(a - 0.31, -1.682, 0.633, 0.527, 2.636)
  // Old lighting and surface mounted wiring along the collar beams.
  for (const z of [0, b * 0.5]) {
    box(goods, iron, 0, h - 0.284, z, 1.32, 0.061, 0.153)
    for (const side of [-1, 1])
      line(
        goods,
        cream,
        [-0.61, h - 0.334, z + side * 0.043],
        [0.61, h - 0.334, z + side * 0.043],
        0.022,
      )
  }
  box(goods, 0x939485, -a + 0.181, 1.605, b - 0.135, 0.202, 0.392, 0.174)
  line(
    goods,
    iron,
    [-a + 0.124, 1.651, b - 0.16],
    [-a + 0.124, h - 0.15, b - 0.16],
    0.017,
  )
  box(goods, zinc, -a + 0.291, 1.631, b - 0.135, 0.039, 0.146, 0.089)
  const body = bake(goods)
  goods.clear()
  goods.add(body)
  const o = bake(labels, false)
  print ??= new T.MeshLambertMaterial({
    vertexColors: true,
    map: texture(768, 512, stamps),
  })
  o.material = print
}
