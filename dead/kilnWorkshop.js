import * as T from 'three'
import { batch, part, tau, surface, front, side } from './kilnStudio.js'
import { lanterns } from './kilnLight.js'

const { sin, cos, PI } = Math
const white = 0xffffff,
  wood = 0xe8cdab,
  dark = 0x58483b,
  reed = 0xb49465,
  iron = 0x534538
const flat = [-PI / 2, 0, 0]

// Spun forms share profiles. The second UV coordinate follows the glaze
// across the rolled lip instead of stretching the cobalt over the interior.
function profile(path, n = 12, amount = tau) {
  const g = new T.LatheGeometry(
    path.map(([x, y]) => new T.Vector2(x, y)),
    n,
    0,
    amount,
  )
  const uv = g.attributes.uv
  const shade = []
  for (let i = 0; i < uv.count; i++) {
    const [, , , light = 1] = path[i % path.length]
    shade.push(light)
    uv.setY(i, path[i % path.length][2])
    uv.setX(i, (uv.getX(i) * amount) / tau)
  }
  g.setAttribute('shade', new T.Float32BufferAttribute(shade, 1))
  return g
}
const jar = profile(
  [
    [0.54, 0, 0, 0.53],
    [0.59, 0.18, 0.046],
    [1, 1.37, 0.59],
    [0.98, 1.74, 0.71],
    [0.77, 2, 0.86],
    [0.42, 2.12, 0.94],
    [0.45, 2.24, 0.985],
    [0.36, 2.24, 0.998],
    [0.34, 2.03, 0.951, 0.28],
    [0.76, 1.81, 0.81, 0.18],
    [0, 1.67, 0.78, 0.036],
  ],
  14,
)
const bowlShape = [
  [0.38, 0, 0.02, 0.6],
  [0.4, 0.11, 0.07],
  [0.74, 0.3, 0.42],
  [1, 0.71, 0.95],
  [0.96, 0.73, 1],
  [0.72, 0.37, 0.64, 0.82],
  [0.37, 0.2, 0.4, 0.78],
  [0, 0.2, 0.28, 0.64],
]
const bowl = profile(bowlShape)
const halfBowl = profile(bowlShape, 8, 3.81)
const biscuit = profile([
  [0.72, 0, 0, 0.62],
  [0.92, 0.26, 0.11],
  [1, 1.23, 0.71],
  [0.64, 1.58, 0.92],
  [0.66, 1.74, 0.97],
  [0.51, 1.74, 0.93],
  [0.51, 1.36, 0.81, 0.23],
  [0, 1.3, 0.68, 0.08],
])
const saggar = profile(
  [
    [0.84, 0, 0.01, 0.63],
    [1, 0.08, 0.1],
    [1, 0.66, 0.8],
    [0.91, 0.72, 0.91],
    [0.88, 0.13, 0.2, 0.22],
    [0, 0.09, 0.1, 0.07],
  ],
  10,
)
const shard = surface(
  [
    -0.84, 0.12, -0.39, 0.14, 0.29, 0.63, 0.86, -0.02, -0.48, -0.12, -0.12,
    -0.42,
  ],
  [0.1, 0.4, 0.3, 0.96, 0.41, 0.29, 0.25, 0.14],
  [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2],
)

export function brokenWare(b, x, z, n, r = 0.73) {
  const rng = b.rng
  for (let i = 0; i < n; i++) {
    const a = tau * rng(),
      t = Math.sqrt(rng()) * r
    const size = 0.023 + 0.096 * rng() ** 2
    b.add(
      shard,
      'ware',
      i % 3 ? white : 0xbdc4bf,
      x + sin(a) * t,
      0.008 + size * 0.25,
      z + cos(a) * t,
      size,
      size,
      size * 0.8,
      [rng() * 0.41, a, rng() * 0.28],
      null,
      0.92,
    )
  }
  if (n > 16)
    b.add(halfBowl, 'ware', 0xdfdbcf, x, 0.016, z, 0.154, 0.154, 0.154, [
      0.06,
      rng() * tau,
      0.16,
    ])
}

function rack(b, x, z, width, rows, broken = false) {
  for (const s of [-1, 1]) {
    const dx = x + s * width * 0.475
    for (const side of [-1, 1])
      b.box(
        'wood',
        wood,
        dx,
        1.27,
        z + side * 0.294,
        0.083,
        2.62,
        0.08,
        [0, 0, 0.013 * s],
        1.3,
      )
    for (let k = 0; k < rows; k++) {
      b.box(
        'wood',
        white,
        dx,
        0.26 + k * 0.595,
        z,
        0.104,
        0.069,
        0.82,
        null,
        1.63,
      )
      b.disk(
        'metal',
        iron,
        dx,
        0.26 + k * 0.595,
        z + 0.418,
        0.024,
        0.033,
        front,
        6,
      )
    }
    b.beam(
      'wood',
      wood,
      [dx, 0.36, z - 0.31],
      [x + s * 0.17, 2.37, z - 0.31],
      0.063,
      0.058,
    )
  }
  for (let k = 0; k < rows; k++) {
    const y = 0.332 + k * 0.595
    const slant = broken && k === rows - 1
    for (const s of [-1, 1])
      b.box(
        'wood',
        white,
        x,
        y - (slant ? 0.24 : 0),
        z + 0.138 * s,
        width,
        0.067,
        0.26,
        [0, 0, slant ? 0.21 : 0],
        1.41,
      )
    if (slant) continue
    let u = -width * 0.435 + 0.154
    while (u < width * 0.43) {
      const r = 0.108 + 0.093 * b.rng()
      const roll = b.rng()
      const X = x + u,
        Y = y + 0.034,
        Z = z + 0.08 * (b.rng() - 0.5)
      if (roll < 0.31) {
        const g = roll < 0.16 ? jar : biscuit
        b.add(
          g,
          roll < 0.16 ? 'ware' : 'plain',
          roll < 0.16 ? white : 0x996149,
          X,
          Y,
          Z,
          r,
          r,
          r,
          [0, b.rng() * tau, 0],
          null,
          0.74,
        )
      } else {
        const count = 1 + Math.floor(b.rng() * 3)
        const isBox = roll < 0.72
        for (let i = 0; i < count; i++) {
          b.add(
            isBox ? saggar : bowl,
            isBox ? 'plain' : 'ware',
            isBox ? (i % 2 ? 0xad9575 : 0x705b47) : 0xd8d9cf,
            X,
            Y + i * r * (isBox ? 0.72 : 0.25),
            Z,
            r,
            r,
            r,
            [0, b.rng() * tau, 0],
            null,
            0.76,
          )
        }
      }
      u += r + 0.218 + 0.19 * b.rng() + (roll > 0.91 ? 0.24 : 0)
    }
  }
}

function bench(root, m, lights) {
  const desk = part(root, '煤けた陶板', -3.49, 0, 27, PI * 0.5)
  const b = batch(desk, m, lights, 774)
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) {
      b.box(
        'wood',
        white,
        s * 1.46,
        0.411,
        0.346 * q,
        0.13,
        0.821,
        0.111,
        [0, 0, s * 0.04],
        1.62,
      )
      b.beam(
        'wood',
        white,
        [s * 1.46, 0.45, 0.346 * q],
        [s * 1.02, 0.821, 0.346 * q],
        0.061,
        0.082,
        1.41,
      )
    }
    b.box('wood', white, 0, 0.73, 0.389 * s, 3.341, 0.143, 0.082, null, 1.72)
    b.box('wood', white, s * 1.46, 0.288, 0, 0.133, 0.122, 0.951, null, 1.85)
  }
  b.box('wood', white, 0, 0.33, 0, 3.3, 0.113, 0.099, null, 1.82)
  for (let i = 0; i < 4; i++)
    b.box(
      'wood',
      white,
      0,
      0.849,
      (i - 1.5) * 0.265,
      3.52,
      0.095,
      0.26,
      [0, 0, 0],
      1.82 + b.rng() * 0.31,
    )
  // Soot-blackened tile and inkstone. Its orientation matches the
  // approach point in the passage, not the camera.
  b.box('plain', 0x684832, 0, 0.92, 0.144, 0.65, 0.043, 0.466)
  b.box('plain', 0xa58d6a, 0, 0.942, 0.144, 0.641, 0.013, 0.452)
  b.sheet('book', white, 0, 0.95, 0.144, 0.637, 0.451, flat, 0.49)
  for (let j = 0; j < 7; j++)
    b.stone(
      'plain',
      0x604f3d,
      -0.322,
      0.932,
      -0.028 + j * 0.051,
      0.006,
      0.012,
      0.01,
    )
  b.box(
    'metal',
    0x392e2b,
    0.537,
    0.925,
    0.133,
    0.203,
    0.049,
    0.297,
    [0, 0.22, 0],
  )
  b.ball('metal', 0x16120f, 0.526, 0.953, 0.092, 0.071, 0.009, 0.094)
  for (const j of [0, 1]) {
    const x = 0.433 + j * 0.069
    b.rod('plain', reed, [x, 0.964, 0.367], [x + 0.105, 0.964, 0.051], 0.009, 8)
    b.rod(
      'plain',
      0x261311,
      [x + 0.105, 0.964, 0.051],
      [x + 0.124, 0.963, 0.006],
      0.011,
      7,
    )
  }
  for (const i of [-1, 1]) {
    b.add(
      bowl,
      'ware',
      white,
      i * 1.084,
      0.896,
      0.23,
      0.167,
      0.167,
      0.167,
      [0, b.rng() * 6.1, 0],
      null,
      0.84,
    )
    b.add(
      i === 1 ? jar : biscuit,
      i === 1 ? 'ware' : 'plain',
      i === 1 ? 0xd0c8af : 0x964c2d,
      i * 1.36,
      0.896,
      -0.11,
      0.227,
      0.227,
      0.227,
    )
    b.add(
      biscuit,
      'plain',
      0xbb8c62,
      i * 0.855,
      0.896,
      -0.214,
      0.132,
      0.132,
      0.132,
    )
    for (let j = 0; j < 8; j++) {
      const x = i * (0.855 + 0.04 * b.rng())
      b.rod(
        'wood',
        white,
        [x, 1.011, -0.22],
        [
          x + b.rng() * 0.31 - 0.145,
          1.29 + b.rng() * 0.23,
          -0.19 + b.rng() * 0.21 - 0.1,
        ],
        0.009,
        5,
        2.3,
      )
    }
  }
  b.add(
    halfBowl,
    'ware',
    0xd0c7b3,
    -0.604,
    0.902,
    0.105,
    0.147,
    0.147,
    0.147,
    [0.13, -1.11, 0],
  )
  b.sheet(
    'order',
    0xd5b785,
    -1.29,
    0.654,
    0.437,
    0.184,
    0.393,
    [0, -0.044, 0.11],
  )
  // Overturned seat. Keep the legs behind the edge of the table.
  b.disk('wood', white, -0.94, 0.279, 0.144, 0.28, 0.066, [1.4, 0, 0], 14, 2)
  for (let j = 0; j < 3; j++) {
    const a = 0.53 + (j * tau) / 3
    b.rod(
      'wood',
      white,
      [-0.94 + 0.19 * sin(a), 0.289 + 0.19 * cos(a), 0.145],
      [-0.94 + 0.22 * sin(a), 0.232 + 0.194 * cos(a), 0.487],
      0.043,
      7,
      1.7,
    )
  }
  b.finish()
}

function kickWheel(b, z, abandoned) {
  const x = 2.973
  b.disk('dust', white, x, 0.055, z, 0.638, 0.163, null, 16, 1.66)
  b.disk('wood', white, x, 0.121, z, 0.551, 0.077, null, 15, 1.85)
  b.disk('metal', dark, x, 0.424, z, 0.067, 0.603)
  b.disk('wood', white, x, 0.253, z, 0.497, 0.111, null, 18, 2.2)
  b.ring('metal', iron, x, 0.264, z, 0.491, 0.011, flat, 18, 4)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    b.disk(
      'wood',
      0xf4dfa1,
      x + sin(a) * 0.421,
      0.304,
      z + cos(a) * 0.421,
      0.024,
      0.019,
      null,
      7,
      2,
    )
  }
  b.disk('wood', white, x, 0.64, z, 0.391, 0.126, null, 19, 1.9)
  b.disk('plain', 0x76543d, x, 0.706, z, 0.37, 0.025, null, 21)
  for (const r of [0.23, 0.32])
    b.ring('plain', 0xac7a59, x, 0.714, z, r, 0.009, flat, 19, 4)
  b.add(
    abandoned ? halfBowl : biscuit,
    'plain',
    abandoned ? 0xb57858 : 0x99583b,
    x,
    0.716,
    z,
    0.186,
    0.194,
    0.184,
    [0, abandoned ? 0.77 : 1.31, 0],
  )
  for (const s of [-1, 1]) {
    b.box(
      'wood',
      white,
      x + 0.59,
      0.247,
      z + s * 0.36,
      0.138,
      0.57,
      0.182,
      null,
      2.1,
    )
    b.box(
      'wood',
      white,
      x + 0.59,
      0.528,
      z + s * 0.121,
      0.363,
      0.077,
      0.231,
      null,
      1.7,
    )
  }
  b.add(bowl, 'plain', 0x79503b, x + 0.568, 0.572, z + 0.238, 0.13, 0.13, 0.13)
  b.rod(
    'wood',
    white,
    [x + 0.57, 0.57, z - 0.44],
    [x + 0.55, 0.606, z + 0.09],
    0.018,
    8,
    2,
  )
  for (let j = 0; j < 9; j++)
    b.stone(
      'plain',
      0x9a6448,
      x + (b.rng() - 0.5) * 1.19,
      0.03,
      z + b.rng() * 0.65,
      0.088,
      0.05,
      0.09,
      [0, b.rng(), 0],
    )
}

function furniture(root, m, lights) {
  const room = part(root, '残された仕事場')
  const b = batch(room, m, lights, 27)
  for (const z of [26.14, 29.54]) kickWheel(b, z, z > 27)
  brokenWare(b, 1.83, 26.94, 23, 0.64)
  brokenWare(b, -2.78, 28.92, 28, 0.92)
  brokenWare(b, -1.41, 24.23, 12, 0.75)
  brokenWare(b, 2.87, 30.92, 11, 0.31)
  for (const s of [-1, 1]) {
    const x = s * 4.277
    for (let j = 0; j < 2; j++) {
      const shelf = part(
        room,
        '焼き物棚',
        x,
        0,
        24.78 + j * 4.216,
        (-s * PI) / 2,
      )
      const c = batch(shelf, m, lights, 73 + s * 29 + j * 43)
      rack(c, 0, 0, 2.83, 4, s === 1 && j === 0)
      c.finish()
    }
    b.add(jar, 'plain', 0x7a4b38, s * 3.983, 0, 25.274, 0.332, 0.334, 0.332)
  }
  b.finish()
  bench(root, m, lights)
}

// Late wood-fired hillside kiln. Three linked chambers climb towards the
// walled north side. Facing stones radiate from the mouths of the stoke pits.
function firebox(b, z, h) {
  const x = -8.6,
    r = 0.746
  const rows = 15
  b.box('clay', 0x866959, x - 0.891, h, z, 1.11, 2.17, 4.12, null, 1.19)
  b.box('hot', 0x471609, x - 0.278, h - 0.29, z, 0.12, 0.847, 1.42)
  b.disk('hot', 0x381309, x - 0.268, h, z, 0.746, 0.117, side, 25)
  for (let k = 0; k < 7; k++) {
    const zr = z + (k - 3) * 0.2
    b.box(
      'clay',
      0x44291a,
      x - 0.191,
      h - 0.181,
      zr,
      0.149,
      1.32,
      0.181,
      null,
      0.89,
    )
  }
  for (const s of [-1, 1]) {
    b.box(
      'clay',
      0xb88c73,
      x - 0.17,
      h + 0.05,
      s * 1.392 + z,
      1.364,
      1.94,
      1.31,
      null,
      1.58,
    )
    b.box(
      'clay',
      0x87685c,
      x - 0.37,
      h + 0.897,
      s * 0.37 + z,
      1.19,
      0.317,
      0.748,
      null,
      1.3,
    )
    for (let j = 0; j < 4; j++)
      b.box(
        'wet',
        0x827c7b,
        x + 0.273,
        h - 0.777 + j * 0.241,
        z + 0.92 * s,
        0.97,
        0.219,
        0.387,
        [0, 0.02 * s, 0],
        1.37 + b.rng() * 0.41,
      )
  }
  b.box(
    'clay',
    0x997a6d,
    x - 0.04,
    h - 0.44 - h * 0.5,
    z,
    1.411,
    h - 0.819,
    4.21,
    null,
    1.08,
  )
  b.box('wet', 0x958684, x + 0.146, h - 0.811, z, 1.56, 0.202, 2.34, null, 1.38)
  for (let i = 0; i < rows; i++) {
    const a = ((i + 0.5) * PI) / rows
    b.box(
      'dust',
      i % 3 ? 0xbda998 : 0x967d63,
      x + 0.298,
      h - 0.04 + r * 1.227 * sin(a),
      z + r * 1.227 * cos(a),
      0.944,
      0.403 + b.rng() * 0.068,
      0.177,
      [PI / 2 - a, 0, 0],
      1.24 + b.rng() * 0.61,
    )
    b.box(
      'wet',
      0x9f978c,
      x - 0.098,
      h - 0.04 + 0.789 * sin(a),
      z + 0.789 * cos(a),
      0.976,
      0.138,
      0.167,
      [PI / 2 - a, 0, 0],
      1.28,
    )
  }
  for (let j = 0; j < 56; j++) {
    const tone = [0x2d1916, 0x1e1311, 0x932408, 0xeb450f, 0xff8421][
      Math.floor(4.99 * b.rng() ** 1.34)
    ]
    const X = x + 0.054 + b.rng() * 0.58
    b.stone(
      'hot',
      tone,
      X,
      h - 0.63 + 0.162 * b.rng(),
      z + (b.rng() - 0.5) * 1.34,
      0.122,
      0.067,
      0.086,
      [0.2, b.rng(), 0],
    )
  }
  for (let j = 0; j < 6; j++) {
    const Z = z + (j - 2.5) * 0.193
    b.rod(
      'dust',
      0x3d2b21,
      [x + 0.662, h - 0.625, Z],
      [x - 0.191, h - 0.304 + b.rng() * 0.218, Z + 0.076],
      0.081,
      7,
    )
    b.disk('hot', 0x91200d, x + 0.642, h - 0.611, Z, 0.049, 0.068, side, 6)
  }
  for (const s of [-1, 1]) {
    b.rod(
      'metal',
      iron,
      [x + 0.692, h - 0.697, z + s * 0.563],
      [x + 0.592, h + 0.37, z + s * 0.532],
      0.024,
    )
    b.rod(
      'metal',
      iron,
      [x + 0.693, h - 0.254 + s * 0.129, z - 0.76],
      [x + 0.69, h - 0.254 + s * 0.129, z + 0.76],
      0.024,
    )
    b.box(
      'wood',
      wood,
      x + 0.516,
      h - 0.28,
      z + s * 1.837,
      0.241,
      2.69,
      0.194,
      [s * 0.061, 0, 0.073],
      1.63,
    )
  }
}
function climbingKiln(root, m, lights) {
  const room = part(root, '封じられた登り窯')
  const b = batch(room, m, lights, 167)
  for (let step = 0; step < 3; step++) {
    const z = 4.56 - step * 4.133
    const h = 1.11 + 0.846 * step
    firebox(b, z, h)
    b.box('clay', 0x9f7560, -8.64, h + 1.25, z, 1.234, 0.43, 4.21, null, 1.47)
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * PI) / 8
      b.box(
        'clay',
        i % 2 ? 0xc49577 : 0xb08368,
        -8.98,
        h + 1.353 + 1.011 * sin(a),
        z + 1.88 * cos(a),
        2,
        0.34 + (i % 3) * 0.08,
        0.821,
        [PI / 2 - a, 0, 0],
        1.51,
      )
    }
    for (const s of [-1, 1]) {
      b.box(
        'clay',
        0x69594f,
        -8.93,
        h + 1.421,
        z + s * 1.22,
        0.73,
        1.86,
        0.967,
        null,
        1.05,
      )
      b.box(
        'wet',
        0x9b8372,
        -8.4,
        h + 1.899,
        z + s * 1.233,
        0.167,
        0.128,
        1.07,
        null,
        1.65,
      )
    }
    b.box('dust', 0x6c6157, -8.69, h + 2.01, z, 1.162, 1.369, 2.337, null, 1.32)
    b.box('clay', 0x685349, -8.73, h + 2.1, z, 0.869, 1.29, 2.329)
    for (let i = 0; i < 5; i++)
      b.box(
        'hot',
        i === 2 ? 0x83210d : 0x361309,
        -8.048,
        h + 1.84,
        z + 0.28 * (i - 2),
        0.06,
        0.224,
        0.085,
      )
    b.box('wood', 0xd3a072, -8.011, h + 1.24, z, 0.25, 0.12, 4.34, null, 1.9)
    for (let i = 0; i < 14; i++)
      b.stone(
        'dust',
        0xb99668,
        -8.73 + 0.61 * b.rng(),
        h + 2.492 + 0.14 * b.rng(),
        z + (b.rng() - 0.5) * 2.38,
        0.45,
        0.26,
        0.517,
        [b.rng() * 0.51, b.rng() * 0.73, 0],
        1.52,
      )
  }
  // Chimney and soot-dark archstones.
  b.box('clay', 0x9f7361, -8.895, 3.63, -6.572, 1.68, 7.71, 1.58, null, 1.52)
  for (const y of [2.1, 4.14, 5.8])
    b.box('wet', 0x968269, -8.874, y, -6.572, 1.756, 0.174, 1.67, null, 1.6)
  for (const s of [-1, 1]) {
    b.beam(
      'wood',
      white,
      [-8, 0.07, 7.63 * s],
      [-8.24, 3.95, 7.69 * s],
      0.26,
      0.26,
      1.6,
    )
    for (let i = 0; i < 21; i++)
      b.stone(
        'dust',
        0x695449,
        -7.98 + 0.19 * b.rng(),
        0.19 * b.rng(),
        5.85 * s + 0.72 * b.rng(),
        0.234,
        0.148,
        0.213,
        [0, b.rng(), 0],
        1.87,
      )
  }
  brokenWare(b, -6.95, -2.21, 23, 1.3)
  brokenWare(b, -6.37, 3.11, 19, 0.882)
  brokenWare(b, -5.57, 6.033, 11, 0.836)
  for (let i = 0; i < 4; i++)
    b.add(
      biscuit,
      'relic',
      i % 2 ? 0x755146 : 0x90634a,
      -6.12 + i * 0.672,
      0,
      -8.84,
      0.312,
      0.326 + b.rng() * 0.138,
      0.314,
    )
  b.box('wood', wood, -5.14, 0.89, -9.24, 3.11, 0.149, 0.46, null, 1.77)
  for (let i = 0; i < 5; i++) {
    const X = -6.27 + i * 0.474
    b.add(
      i % 3 ? bowl : jar,
      i % 2 ? 'plain' : 'ware',
      i % 2 ? 0xaa8e6e : white,
      X,
      0.967,
      -9.222,
      0.157,
      0.154,
      0.157,
      [0, b.rng() * tau, 0],
    )
  }
  for (const x of [-6.62, -3.67])
    b.box('wood', white, x, 0.447, -9.318, 0.116, 0.892, 0.173, null, 2.3)
  b.finish()
}

function platforms(root, m, lights) {
  const hall = part(root, '窯道具', 9.44, 0, 0.22, -PI / 2)
  const b = batch(hall, m, lights, 453)
  for (const x of [-7.3, -3.6, 0, 3.6, 7.3]) {
    b.box('wood', white, x, 1.724, 0.334, 0.219, 3.449, 0.228, null, 1.66)
    for (const y of [0.14, 2.73])
      b.box('metal', iron, x, y, 0.33, 0.241, 0.112, 0.262)
    for (const s of [-1, 1])
      b.beam(
        'wood',
        wood,
        [x, 2.54, 0.41],
        [x + s * 1.01, 3.26, 0.41],
        0.105,
        0.129,
        1.74,
      )
  }
  for (let i = 0; i < 4; i++)
    b.box(
      'wood',
      wood,
      0,
      3.479,
      -0.458 + i * 0.284,
      16.44,
      0.13,
      0.279,
      null,
      1.78,
    )
  for (const z of [0.51, -0.41]) {
    b.box('wood', white, 0, 0.212, z, 16.06, 0.123, 0.121, null, 1.54)
    b.box('wood', white, 0, 3.278, z, 16.22, 0.188, 0.217, null, 1.38)
  }
  for (let k = 0; k < 3; k++) {
    const X = -4.41 + k * 4.43
    if (k === 1) {
      for (let a = 0; a < 6; a++) {
        b.rod(
          'wood',
          white,
          [X - 1 + a * 0.29, 0.27, 0.37],
          [X - 0.54 + a * 0.241, 2.58, -0.38],
          0.043,
          8,
          2.2,
        )
        b.box(
          'metal',
          iron,
          X - 0.54 + a * 0.241,
          2.44,
          -0.35,
          0.151,
          0.202,
          0.04,
          [0, 0, -0.04],
        )
      }
    } else {
      for (let j = 0; j < 7; j++) {
        const n = 2 + Math.floor(b.rng() * 5)
        const r = 0.21 + 0.033 * b.rng()
        for (let i = 0; i < n; i++)
          b.add(
            saggar,
            'plain',
            i % 2 ? 0x90755f : 0x675849,
            X - 1.34 + j * 0.475,
            0.272 + i * 0.718 * r,
            0.138,
            r,
            r,
            r,
          )
      }
    }
  }
  b.box('wood', white, 0, 0.258, 0.087, 15.63, 0.135, 1.051, null, 1.82)
  for (const x of [1.82, 2.41])
    b.beam('wood', wood, [x, 0, 0.755], [x, 4.26, -0.19], 0.069, 0.075, 1.89)
  for (let i = 0; i < 12; i++)
    b.box(
      'wood',
      white,
      2.125,
      0.184 + i * 0.335,
      0.721 - i * 0.074,
      0.758,
      0.062,
      0.065,
      null,
      1.8,
    )
  brokenWare(b, 1.87, 1.267, 25, 1.035)
  b.finish()
}

// A dwindling flame sits inside each open metal hanger. Distant glow
// and sparks are animated together by the same particle draw.
function lanternFrames(root, m, lights) {
  const b = batch(part(root, '残り火'), m, lights)
  for (const [x, y, z] of lanterns) {
    const anchor = z > 10 ? 5.8 : 10.8
    b.rod('plain', 0x564538, [x, y + 0.246, z], [x, anchor, z], 0.012, 5)
    b.ring('metal', iron, x, y + 0.234, z, 0.063, 0.009, null, 11, 4)
    for (const s of [-1, 1]) {
      b.disk('metal', iron, x, y + 0.17 * s, z, 0.151, 0.031, null, 10)
      b.ring('metal', 0xa07544, x, y + 0.146 * s, z, 0.127, 0.012, flat, 11, 4)
      for (const q of [-1, 1])
        b.rod(
          'metal',
          iron,
          [x + s * 0.09, y - 0.144, z + q * 0.09],
          [x + s * 0.09, y + 0.168, z + q * 0.09],
          0.011,
          5,
        )
    }
    b.disk('metal', 0x67412c, x, y - 0.131, z, 0.11, 0.048, null, 9)
    b.ball(
      'hot',
      0xffa527,
      x,
      y - 0.032,
      z,
      0.042,
      0.101,
      0.039,
      [0.21, 0, 0.12],
    )
    b.ball('hot', 0xffed9a, x, y - 0.062, z, 0.047, 0.069, 0.043)
  }
  b.finish()
}

export function workshop(root, m, lights) {
  const racks = part(root, '棚と作業台')
  const kiln = part(root, '窯場')
  furniture(racks, m, lights)
  climbingKiln(kiln, m, lights)
  platforms(kiln, m, lights)
  lanternFrames(root, m, lights)
  return { racks, kiln }
}
