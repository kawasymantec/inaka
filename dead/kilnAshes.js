import * as T from 'three'
import { batch, part, surface, tau } from './kilnStudio.js'
import { brokenWare } from './kilnWorkshop.js'

const { sin, cos, PI } = Math
const bone = 0xc7b796,
  worn = 0x907f68,
  charcoal = 0x1e1814,
  tooth = 0xd9c8a6
const pale = 0xf9f4dd
const ash = 0xaca49c

// Compact reusable rings for the limbs. The heads are broader than the shafts,
// and their warm, stained tips are partially buried in the ash.
function contour(rows, n) {
  const position = [],
    uv = [],
    indices = [],
    shade = []
  for (let j = 0; j < rows.length; j++) {
    const [y, rx, rz, z = 0, dark = 1] = rows[j]
    for (let i = 0; i < n; i++) {
      const a = tau * (i / n + 0.5)
      position.push(sin(a) * rx, y, cos(a) * rz + z)
      uv.push(i / n, j / (rows.length - 1))
      shade.push(dark)
      if (j) {
        const q = j * n + i,
          v = j * n + ((i + 1) % n)
        indices.push(q - n, v - n, q, v - n, v, q)
      }
    }
  }
  return surface(position, uv, indices, shade)
}
const limb = contour(
  [
    [-0.548, 0.01, 0.01, 0, 0.57],
    [-0.47, 1.56, 1.41, 0, 0.91],
    [-0.33, 0.79, 0.91],
    [0.275, 0.82, 0.99, 0.14],
    [0.47, 1.66, 1.4, 0, 0.87],
    [0.555, 0.01, 0.01, 0, 0.73],
  ],
  7,
)
const cranium = contour(
  [
    [-0.084, 0.006, 0.008, 0.019, 0.41],
    [-0.064, 0.041, 0.051, 0.031, 0.67],
    [-0.047, 0.053, 0.078, 0.012],
    [-0.033, 0.067, 0.079, 0.004],
    [-0.009, 0.06, 0.073, -0.005, 0.68],
    [0.008, 0.066, 0.086, -0.004, 0.88],
    [0.021, 0.073, 0.099, -0.004],
    [0.044, 0.075, 0.096, -0.01],
    [0.076, 0.06, 0.08, -0.017],
    [0.094, 0.041, 0.051, -0.02],
    [0.102, 0.002, 0.003, -0.021],
  ],
  18,
)
const pelvis = contour(
  [
    [-0.06, 0.031, 0.049],
    [0, 0.133, 0.088],
    [0.052, 0.153, 0.097],
    [0.077, 0.073, 0.088],
    [0.069, 0.03, 0.057],
  ],
  11,
)
const orbit = contour(
  [
    [-1, 0.04, 0.02],
    [-0.87, 0.58, 0.58],
    [0, 1, 1],
    [0.83, 0.71, 0.71],
    [1, 0.02, 0.02],
  ],
  9,
)
const jaw = contour(
  [
    [-0.02, 0.019, 0.022, 0.009, 0.74],
    [-0.014, 0.033, 0.025, 0.007],
    [0.004, 0.038, 0.031],
    [0.017, 0.039, 0.027],
    [0.008, 0.023, 0.015],
  ],
  10,
)
const splinter = surface(
  [
    -0.063, 0, 0.008, 0.029, -0.031, 0.016, 0.057, 0.043, 0.006, 0.034, 0.105,
    -0.015, -0.044, 0.077, 0.003, 0, 0.037, 0.018,
  ],
  [
    0.031, 0.06, 0.239, 0.12, 0.277, 0.47, 0.188, 0.89, 0.04, 0.676, 0.138,
    0.42,
  ],
  [
    0, 1, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 0, 5, 5, 1, 0, 5, 2, 1, 5, 3, 2, 5,
    4, 3, 5, 0, 4,
  ],
)

function longBone(b, a, v, r, tint = bone) {
  const d = new T.Vector3(v[0] - a[0], v[1] - a[1], v[2] - a[2])
  const q = new T.Quaternion().setFromUnitVectors(
    T.Object3D.DEFAULT_UP,
    d.clone().normalize(),
  )
  b.add(
    limb,
    'relic',
    tint,
    (a[0] + v[0]) * 0.5,
    (a[1] + v[1]) * 0.5,
    (a[2] + v[2]) * 0.5,
    r,
    d.length(),
    r,
    q,
  )
}

function head(b, hero, missing) {
  b.add(cranium, 'relic', bone, 0, 0, 0)
  for (const s of [-1, 1]) {
    // Temples, orbital rims, the recess under the cheek, the nasal opening.
    b.add(
      orbit,
      'plain',
      charcoal,
      s * 0.028,
      -0.009,
      0.066,
      0.024,
      0.023,
      0.014,
      [0, s * 0.26, s * 0.14],
    )
    b.add(orbit, 'relic', bone, s * 0.027, 0.015, 0.079, 0.029, 0.008, 0.008, [
      0,
      s * 0.31,
      -s * 0.074,
    ])
    b.add(orbit, 'relic', worn, s * 0.041, -0.031, 0.066, 0.024, 0.011, 0.009, [
      0,
      s * 0.55,
      s * 0.27,
    ])
    b.add(
      orbit,
      'plain',
      0x392e24,
      s * 0.046,
      -0.055,
      0.053,
      0.013,
      0.016,
      0.008,
      [0, s * 0.83, -s * 0.17],
    )
    b.add(
      orbit,
      'plain',
      charcoal,
      s * 0.005,
      -0.038,
      0.088,
      0.006,
      0.014,
      0.004,
      [0.045, 0, s * 0.28],
    )
    for (let i = 0; i < (hero ? 4 : 3); i++) {
      b.box(
        'relic',
        i === 1 ? tooth : bone,
        s * (0.004 + 0.008 * i),
        -0.062,
        0.083 - 0.001 * i * i,
        0.0071,
        0.013,
        0.009,
        [0, s * 0.158 * i, -0.11],
      )
    }
    if (!missing)
      longBone(b, [s * 0.055, -0.043, 0.001], [s * 0.03, -0.093, 0.052], 0.0074)
  }
  if (!missing) {
    b.add(jaw, 'relic', bone, 0, -0.092, 0.05)
    for (let i = -2; i < 4; i++)
      b.box(
        'relic',
        tooth,
        0.0071 * (i - 0.5),
        -0.075,
        0.076 - 0.001 * i * i,
        0.0065,
        0.009,
        0.008,
        [0, 0.145 * i, 0],
      )
  }
  if (hero) {
    // Hairline damage in the upper orbit, almost lost in the soot.
    b.rod(
      'plain',
      0x69543c,
      [-0.023, 0.061, 0.073],
      [-0.021, 0.051, 0.079],
      0.0014,
      4,
    )
    b.rod(
      'plain',
      0x69543c,
      [-0.021, 0.051, 0.079],
      [-0.027, 0.039, 0.082],
      0.0014,
      4,
    )
  }
}

function ribs() {
  const positions = [],
    uv = [],
    indices = [],
    shade = []
  const n = 19
  for (let j = 0; j < 7; j++) {
    const rx = [0.094, 0.13, 0.148, 0.151, 0.15, 0.139, 0.123][j]
    const rz = [0.072, 0.084, 0.091, 0.102, 0.11, 0.105, 0.092][j]
    const y = 0.575 - 0.029 * j
    const cut = 0.13 + 0.062 * Math.max(0, j - 2)
    const start = positions.length / 3
    for (let i = 0; i <= n; i++) {
      const a = cut + ((tau - 2 * cut) * i) / n
      const z = 0.026 + cos(a) * rz
      const x = sin(a) * rx
      const Y = y - 0.027 * cos(a) + 0.014 * cos(2 * a)
      for (let k = 0; k < 4; k++) {
        const d = (k + 0.5) * PI * 0.5
        positions.push(
          x + 0.0071 * cos(d) * sin(a),
          Y + 0.0134 * sin(d),
          z + 0.0071 * cos(d) * cos(a),
        )
        shade.push(0.73 + 0.16 * sin(d))
        uv.push(i / n, k / 4)
        if (i) {
          const q = start + i * 4 + k,
            v = start + i * 4 + ((k + 1) % 4)
          indices.push(q - 4, q, v - 4, v - 4, q, v)
        }
      }
    }
  }
  return surface(positions, uv, indices, shade)
}
const chest = ribs()

function textile(b, s, short) {
  const positions = [],
    uv = [],
    indices = [],
    shade = []
  const n = 7
  for (let i = 0; i < 9; i++) {
    const t = i / 8
    const y = 0.64 - 0.43 * t
    const fray = i === 8 ? 0.04 : 0
    for (let j = 0; j <= n; j++) {
      const u = j / n
      const a = u * 2.15 + 0.69 - 0.4 * t + (short ? 0.38 : 0)
      const x = s * (0.187 + 0.056 * t - 0.043 * cos(t * PI * 2)) * sin(a)
      const z = 0.016 + 0.142 * cos(a) + 0.037 * t + 0.025 * sin(a * 12 + t * 6)
      const Y = y + 0.052 * (1 - u) - 0.046 * sin(u * PI) - 0.064 * cos(a)
      const split = u > 0.2 && u < 0.6 ? fray * 2.26 : fray
      positions.push(x, Y - b.rng() * split, z)
      uv.push(0.06 + 0.9 * u, 1 - t)
      shade.push((0.7 + 0.31 * b.rng()) * (1 - 0.49 * t))
      if (i && j) {
        const q = i * (n + 1) + j
        if (s < 0)
          indices.push(q - n - 2, q - 1, q - n - 1, q - 1, q, q - n - 1)
        else indices.push(q - n - 2, q - n - 1, q - 1, q - n - 1, q, q - 1)
      }
    }
  }
  b.add(
    surface(positions, uv, indices, shade),
    'cloth',
    s < 0 ? 0xb9cedb : pale,
    0,
    0,
    0,
    1,
    1,
    1,
    null,
    null,
    1.35,
  )
}

function offering(b) {
  // The left thumb braces the back. Four curled fingers clasp a shard of
  // blue and white underglaze, the last work he held.
  b.local(-0.046, 0.374, 0.336, [0.03, -0.217, -0.43], () => {
    b.add(
      splinter,
      'ware',
      pale,
      0,
      0.005,
      0,
      1.1,
      1.33,
      1.11,
      null,
      null,
      0.87,
    )
    longBone(b, [-0.046, -0.033, -0.016], [-0.028, -0.027, -0.004], 0.011)
    longBone(b, [-0.038, -0.021, -0.027], [0.016, -0.01, -0.011], 0.0097)
    longBone(b, [0.016, -0.01, -0.011], [0.021, 0.038, -0.015], 0.008)
    longBone(b, [0.021, 0.038, -0.015], [0.036, 0.041, -0.006], 0.006)
    for (let i = 0; i < 4; i++) {
      const x = -0.048 + 0.0154 * i
      longBone(b, [-0.037, -0.027, -0.019], [x, -0.024, 0.013], 0.0067)
      longBone(b, [x, -0.024, 0.013], [x + 0.006, 0.003, 0.023], 0.0063)
      longBone(
        b,
        [x + 0.006, 0.003, 0.023],
        [x + 0.012, 0.018 + 0.012 * sin(i), 0.024],
        0.005,
      )
    }
  })
}

function remains(b, hero, style, lean, roll) {
  const rng = b.rng
  const nod = hero ? 0.336 : 0.15 + 0.79 * rng()
  const tilt = hero ? -0.097 : (rng() - 0.5) * 0.72
  b.add(pelvis, 'relic', worn, 0, 0.157, 0)
  b.local(0, 0.167, 0, [lean, 0, roll], () =>
    b.local(0, -0.167, 0, [0, 0, 0], () => {
      b.add(chest, 'relic', bone, 0, 0, 0)
      longBone(b, [0, 0.152, 0], [0, 0.631, -0.041], 0.025, worn)
      longBone(b, [0, 0.598, -0.034], [0, 0.728, 0.051], 0.0161)
      longBone(b, [0, 0.59, 0.088], [0, 0.436, 0.123], 0.0114)
      for (let i = 0; i < 9; i++) {
        const y = 0.217 + i * 0.041
        b.add(orbit, 'relic', bone, 0, y, -0.066 * y, 0.038, 0.014, 0.034)
      }
      b.local(
        0,
        0.758,
        0.047 + 0.055 * nod,
        [nod, hero ? 0.19 : (rng() - 0.5) * 1.34, tilt],
        () => head(b, hero, style === 4),
      )
      for (const s of [-1, 1]) {
        const shoulder = [s * 0.167, 0.586, 0]
        longBone(b, [s * 0.019, 0.586, 0.086], shoulder, 0.0098)
        const elbow = [
          s * (0.212 + rng() * 0.057),
          0.306,
          0.076 + 0.043 * rng(),
        ]
        longBone(b, shoulder, elbow, 0.0134)
        const hold = hero && s < 0
        const wrist = hold
          ? [-0.084, 0.358, 0.314]
          : [s * (0.174 + 0.119 * rng()), 0.057, 0.229 + 0.114 * rng()]
        for (let i = 0; i < 2; i++)
          longBone(
            b,
            [elbow[0] + i * 0.018 * s, elbow[1], elbow[2]],
            [wrist[0] + i * 0.018 * s, wrist[1], wrist[2]],
            0.0097,
          )
        if (hold) offering(b)
        else {
          const [x, y, z] = wrist
          for (let j = 0; j < 4; j++) {
            const X = x + s * 0.026 - j * 0.012
            b.rod('plain', worn, [x, y, z], [X, 0.039, z + 0.063], 0.005, 4)
            b.rod(
              'plain',
              bone,
              [X, 0.039, z + 0.063],
              [X + 0.011, 0.022, z + 0.107],
              0.0045,
              4,
            )
          }
        }
        if (s === 1 || hero || style % 2) textile(b, s, !hero && s === 1)
      }
    }),
  )
  for (const s of [-1, 1]) {
    const high = hero ? s > 0 : style % 3 === (s === 1 ? 2 : 1)
    const hip = [s * 0.114, 0.139, 0.038]
    const knee = [
      s * (0.165 + 0.064 * rng()),
      high ? 0.382 : 0.095,
      0.417 + rng() * 0.063,
    ]
    const heel = [s * (0.107 + 0.141 * rng()), 0.044, high ? 0.761 : 0.93]
    longBone(b, hip, knee, 0.0201)
    longBone(b, knee, heel, 0.016)
    longBone(
      b,
      [knee[0] + s * 0.027, knee[1], knee[2]],
      [heel[0] + s * 0.022, 0.045, heel[2]],
      0.0081,
    )
    b.add(
      orbit,
      'relic',
      bone,
      knee[0],
      knee[1] + 0.014,
      knee[2] + 0.021,
      0.022,
      0.031,
      0.017,
    )
    b.add(
      orbit,
      'relic',
      worn,
      heel[0],
      0.052,
      heel[2] + 0.034,
      0.028,
      0.039,
      0.062,
    )
    for (let j = 0; j < 4; j++) {
      const X = heel[0] + s * (j - 1.5) * 0.011
      b.rod(
        'relic',
        worn,
        [X, 0.047, heel[2] + 0.058],
        [X + s * 0.024, 0.021, heel[2] + 0.146 - 0.009 * j],
        0.006,
        4,
      )
    }
  }
  b.ball(
    'cloth',
    0x9e8b6b,
    0.015,
    0.177,
    0.063,
    0.187,
    0.076,
    0.153,
    [0, 0, 0.056],
  )
  // Collapsed lap cloth with a worn seam and frayed edge.
  const folds = [],
    uv = [],
    indices = [],
    dirt = []
  const count = 12
  for (let i = 0; i <= 5; i++)
    for (let j = 0; j <= count; j++) {
      const t = i / 5,
        s = (2 * j) / count - 1
      const x = s * (0.147 + 0.15 * t)
      const y =
        0.244 - 0.179 * t - 0.032 * s * s + 0.017 * sin(j * 1.83 + t * 4.5)
      const Z =
        0.161 + 0.256 * t - 0.058 * s * s + rng() * 0.023 * (i === 5 ? 3 : 0.15)
      folds.push(x, y, Z)
      uv.push(0.5 + s * 0.5, t)
      dirt.push(0.61 + 0.62 * rng())
      if (i && j) {
        const q = i * (count + 1) + j
        indices.push(
          q - count - 2,
          q - 1,
          q - count - 1,
          q - 1,
          q,
          q - count - 1,
        )
      }
    }
  b.add(
    surface(folds, uv, indices, dirt),
    'cloth',
    0xf2ceb2,
    0,
    0,
    0,
    1,
    1,
    1,
    null,
    null,
    1.52,
  )
  b.ball(
    'cloth',
    hero ? 0xb7503e : 0xa89984,
    0,
    0.24,
    0.024,
    0.174,
    0.031,
    0.146,
  )
}

export function restingPlace(root, m, lights) {
  const chamber = part(root, '十七人の跡')
  const b = batch(chamber, m, lights, 4448)
  const sites = []
  function lay(x, z, yaw, hero = false) {
    sites.push([x, 0.85, z])
    const style = Math.floor(b.rng() * 5)
    const fallen = !hero && sites.length % 4 === 1
    const lean = hero ? -0.02 : fallen ? 1.068 : -0.25 + b.rng() * 0.38
    const roll = hero ? 0 : fallen ? -0.036 : 0.52 * (b.rng() - 0.5)
    const yawTurn = hero ? 0 : yaw + 0.22 * (b.rng() - 0.5)
    b.local(x, 0, z, [0, yawTurn, 0], () => {
      b.box(
        'wood',
        0x89745f,
        0.01,
        0.006,
        0.329,
        0.651,
        0.021,
        1.282,
        [0, 0, 0],
        1.14,
      )
      for (let j = 0; j < 3; j++)
        b.stone(
          'dust',
          ash,
          (j - 1) * 0.179,
          0.043,
          -0.077,
          0.178,
          0.151,
          0.171,
          [0, b.rng(), 0],
          1.2,
        )
      for (let i = 0; i < 12; i++) {
        const a = (b.rng() - 0.5) * 0.81,
          Z = b.rng() * 1.18
        b.stone(
          'dust',
          ash,
          a,
          0.004,
          Z,
          0.079,
          0.052,
          0.061,
          [0.14, b.rng(), 0],
          1.34,
        )
      }
      b.local(
        0,
        0.021,
        0,
        [0, 0, 0],
        () => remains(b, hero, style, lean, roll),
        hero ? 1 : 0.93 + b.rng() * 0.11,
      )
    })
  }
  // Seven along the back and five on each side. Keep the aisle empty.
  for (let j = -3; j <= 3; j++)
    lay(
      j * 0.833,
      j === 0 ? -17.46 : -17.68 - b.rng() * 0.271,
      -j * 0.044,
      j === 0,
    )
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      lay(s * (3.37 + 0.13 * b.rng()), -16.12 + i * 0.896, -s * PI * 0.5)
    b.box(
      'dust',
      0xe5ddd8,
      s * 1.21,
      1.24,
      -18.364,
      1.58,
      1.42,
      0.461,
      [0, 0, -0.071 * s],
      1.36,
    )
    b.sheet('marks', 0x9e8873, s * 1.21, 1.24, -18.126, 1.48, 1.29, [
      0,
      0,
      -0.071 * s,
    ])
    b.box(
      'wood',
      0xccaf8c,
      s * 3.036,
      1.231,
      -17.974,
      0.236,
      2.69,
      0.223,
      [0, 0, -s * 0.127],
      1.35,
    )
    b.beam(
      'wood',
      pale,
      [s * 3.113, 1.64, -17.978],
      [s * 2.144, 2.59, -17.97],
      0.119,
      0.141,
      1.41,
    )
    for (let j = 0; j < 31; j++)
      b.stone(
        'dust',
        0xad9d86,
        s * (3.62 + b.rng() * 0.44),
        0.055 + b.rng() * 0.137,
        -12.4 - b.rng() * 5.91,
        0.28,
        0.37,
        0.269,
        [0, b.rng() * PI, b.rng()],
        1.22,
      )
  }
  b.box(
    'wood',
    pale,
    0.04,
    2.62,
    -17.942,
    7.92,
    0.236,
    0.262,
    [0, 0, 0.049],
    1.47,
  )
  for (let j = 0; j < 37; j++)
    b.stone(
      'dust',
      0xab9583,
      b.rng() * 6.64 - 3.32,
      0.063 + b.rng() * 0.19,
      -18.251,
      0.264,
      0.33,
      0.233,
      [0, b.rng(), b.rng()],
      1.49,
    )
  brokenWare(b, -0.516, -16.327, 26, 0.531)
  brokenWare(b, 1.71, -13.13, 12, 0.543)
  // A mantle of ash has built up around the planks.
  for (let i = 0; i < 150; i++) {
    const x = b.rng() * 7.2 - 3.6
    const z =
      Math.abs(x) > 2.47 ? -12.17 - b.rng() * 5.97 : -16.17 - b.rng() * 1.82
    const r = 0.049 + 0.178 * b.rng()
    b.stone(
      'dust',
      ash,
      x,
      -0.015 + b.rng() * 0.022,
      z,
      r,
      0.026 + 0.034 * b.rng(),
      r * 0.971,
      [0.019, b.rng(), 0.033],
      1.87,
    )
  }
  b.finish()
  return { chamber, sites }
}

// A single white ember for each artisan. The bell in the finale rings at
// 6.78 s, and the seventeen lights rise only after Haru replies.
export function spirits(root, sites) {
  const coords = [],
    phases = []
  for (const [index, [x, y, z]] of sites.entries()) {
    const father = index === 3
    for (let j = 0; j < 13; j++) {
      coords.push(
        x - Math.sign(x) * 0.112,
        y - (father ? 0.444 : 0.179),
        z + (father ? 0.33 : 0.071),
      )
      phases.push(((index * 11 + 7) % 17) / 17, j / 13, father ? 0 : 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geo.setAttribute('phase', new T.Float32BufferAttribute(phases, 3))
  const age = { value: 0 }
  const mat = new T.ShaderMaterial({
    uniforms: { age },
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec3 phase;
      uniform float age;
      varying float brightness,ember;
      void main(){
        float spin=phase.x*6.283;
        float h=age-6.78-phase.x*.42*phase.z-phase.y*.372;
        float u=max(h,0.);
        vec3 p=position;
        float drift=2.*u+spin;
        p.y+=.43*u+.27*u*u;
        p.x+=u*(.11*sin(drift)-.128*p.x)+.061*phase.y*cos(phase.y*45.+drift);
        p.z+=u*.17*cos(drift)+.037*phase.y*sin(phase.y*27.-drift);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        ember=step(phase.y,.01);
        brightness=smoothstep(-.42,.33,h)*(1.-smoothstep(2.54,3.28,h));
        if(phase.z<.5)brightness+=.24*smoothstep(3.3,4.37,age)*(1.-smoothstep(6.24,7.2,age));
        brightness*=1.-.351*phase.y;
        brightness*=smoothstep(.15,.55,-eye.z);
        gl_PointSize=clamp(mix(24.,497.,ember)/max(.4,-eye.z),2.,210.);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying float brightness,ember;
      void main(){
        vec2 p=(gl_PointCoord-.5)*2.;
        float d=dot(p,p);
        float alpha=ember>.5?exp(-4.*d)*.23+exp(-35.*d)*.59+exp(-380.*d):exp(-4.2*d);
        gl_FragColor=vec4(mix(vec3(1.,.574,.21),vec3(.986,.889,.71),ember),alpha*brightness);
        #include <colorspace_fragment>
      }`,
  })
  const lights = new T.Points(geo, mat)
  lights.frustumCulled = lights.visible = false
  root.add(lights)
  return (released, dt, elapsed) => {
    age.value = released ? (elapsed ?? age.value + dt) : 0
    lights.visible = age.value > 3.12 && age.value < 11.5
  }
}
