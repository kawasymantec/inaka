import { group, PI, tau } from './modelParts.js'
import { armourer } from './modelCeramics.js'
const white = 0xfffefd,
  pearl = 0xf3f1ed,
  joint = 0x191b25,
  steel = 0x373b45,
  voidBlack = 0x090b10,
  chrome = 0x787b83,
  bronze = 0xae7641
const light = -0xffeb80,
  amber = -0xff8718,
  X = [PI / 2, 0, 0],
  Z = [0, 0, PI / 2]
const { cos, sin, abs, max } = Math
const sides = [-1, 1]
const f = (x) => Math.max(0, Math.min(1, x))

function helmet({ head, plates, ball, box, cylinder, shell, block }) {
  ball(head, voidBlack, 0, -0.04, 0, 0.855, 0.767, 0.861)
  // Copper optical housing sits in a narrow recess under the peak.
  shell(
    head,
    joint,
    0,
    0,
    0,
    [
      [-0.276, 0.815, 0.812],
      [0.102, 0.873, 0.879],
      [0.2, 0.836, 0.814],
    ],
    0,
  )
  const crown = (a) => {
    const brow = 1 - f((abs(a) - 0.979) / 0.27)
    return [
      [-0.063 + 0.186 * brow, 0.925, 0.964, 0.017],
      [0.24, 0.899, 0.906, 0.017],
      [0.448, 0.798, 0.811],
      [0.632, 0.616, 0.616],
      [0.773, 0.381, 0.38],
      [0.842, 0.162, 0.162],
      [0.86, 0.047, 0.047],
    ]
  }
  plates(
    head,
    crown,
    [-PI, -2.351, -1.325, -1.106, -0.418, 0.418, 1.106, 1.325, 2.351, PI],
    {
      wall: 0.04,
      bevel: 0.011,
      segs: 6,
    },
  )
  cylinder(head, pearl, 0, 0.848, 0, 0.111, 0.024, 0.122, null, 18)
  // Each end of the lower guard stops short of the temple sockets.
  plates(
    head,
    (a) => {
      const chin = 1 - f((abs(a) - 0.242) / 0.201),
        edge = f((abs(a) - 1.07) / 0.22)
      return [
        [-0.505 - 0.25 * chin + 0.079 * edge, 0.832, 0.872, 0.041],
        [-0.337, 0.883, 0.941, 0.053],
        [-0.147 - 0.03 * edge, 0.89, 0.967, 0.041],
      ]
    },
    [-1.313, -0.758, -0.353, 0.353, 0.758, 1.313],
    { wall: 0.092, bevel: 0.016, segs: 4 },
  )
  for (const [extent, y, d, c] of [
    [1.148, 0.147, 0.878, voidBlack],
    [1.044, 0.125, 0.892, 0x8e4116],
    [0.999, 0.087, 0.898, amber],
    [0.893, 0.065, 0.911, -0xffb11c],
    [0.698, 0.041, 0.918, light],
  ]) {
    shell(
      head,
      c,
      0,
      0,
      0.024,
      [
        [-y - 0.026, d, d],
        [y - 0.026, d, d],
      ],
      0,
      -extent,
      2 * extent,
      30,
    )
  }
  for (let j = -12; j < 13; j++) {
    const a = j * 0.075
    box(
      head,
      amber,
      0.922 * sin(a),
      -0.025,
      0.024 + 0.922 * cos(a),
      0.003,
      0.158,
      0.003,
    )
  }
  for (const s of sides) {
    cylinder(head, steel, s * 0.828, -0.156, -0.157, 0.26, 0.079, 0.26, Z, 10)
    cylinder(head, joint, s * 0.872, -0.156, -0.157, 0.221, 0.049, 0.221, Z, 10)
    cylinder(head, chrome, s * 0.904, -0.156, -0.157, 0.097, 0.017, 0.097, Z, 6)
    block(head, joint, s * 0.546, -0.376, -0.603, 0.25, 0.538, 0.209, 0.03, [
      -0.1,
      -s * 0.52,
      s * 0.14,
    ])
  }
  plates(
    head,
    [
      [-0.51, 0.736, 0.767],
      [-0.423, 0.827, 0.83],
      [-0.138, 0.868, 0.873],
    ],
    [1.985, 2.759, 3.532, 4.3],
    { color: pearl, bevel: 0.019 },
  )
}

function trunk(ctx) {
  const {
    chest,
    pelvis,
    cylinder,
    shell,
    box,
    ball,
    block,
    rod,
    glaze,
    plates,
  } = ctx
  helmet(ctx)
  // A dark gimballed neck runs behind the disconnected ceramic jaw.
  cylinder(chest, voidBlack, 0, 4.237, 0.131, 0.684, 0.799, 0.704, null, 18)
  for (let j = 0; j < 3; j++)
    cylinder(
      chest,
      j === 1 ? steel : joint,
      0,
      4.08 + j * 0.154,
      0.145,
      0.711,
      0.112,
      0.698,
      null,
      16,
    )
  for (let j = 0; j < 13; j++) {
    const a = (j * tau) / 13
    box(
      chest,
      joint,
      0.71 * sin(a),
      4.277,
      0.147 + 0.711 * cos(a),
      0.086,
      0.467,
      0.087,
      [0, a, 0],
    )
  }
  cylinder(chest, joint, 0, 3.236, 0, 1.1, 1.606, 1.23, null, 12)
  ball(chest, voidBlack, 0, 3.233, 0.043, 1.758, 0.811, 1.184)
  cylinder(chest, steel, 0, 3.205, 0, 0.688, 4.168, 0.695, Z, 16)
  // Back armour follows C042. Exposed central spine, paired segment locks
  // and articulated wing-like scapulae instead of a bolt-on backpack.
  const shoulderBlades = (a) => {
    const e = abs(a - PI),
      cut = f((e - 0.46) / 0.215)
    return [
      [2.53 - 0.306 * cut, 1.566, 1.157],
      [2.663 - 0.245 * cut, 1.704, 1.284],
      [3.058 - 0.075 * cut, 1.842, 1.4],
      [3.522, 1.775, 1.26],
      [3.85, 1.438, 1.025],
      [3.995, 1.17, 0.917],
    ]
  }
  plates(
    chest,
    shoulderBlades,
    [1.49, 1.974, 2.395, 2.755, 3.091, 3.192, 3.529, 3.889, 4.31, 4.794],
    { segs: 3, wall: 0.106, faceted: true },
  )
  plates(
    chest,
    [
      [3.533, 1.701, 1.273],
      [3.964, 1.367, 1.023],
      [4.121, 0.885, 0.866],
    ],
    [1.928, 2.535, 2.923, 3.36, 3.74, 4.356],
    { segs: 4, faceted: true },
  )
  // Each side of the servo cavity reveals a nested runner.
  // Leave an actual through-opening for the chair. Curved ribs cradle
  // the back of the pressure bulkhead instead of crossing the cabin.
  shell(
    chest,
    steel,
    0,
    0,
    -0.283,
    [
      [0.54, 0.85],
      [2.51, 1.06],
    ],
    0,
    PI * 0.51,
    PI * 0.98,
    14,
  )
  for (let j = 0; j < 4; j++) {
    const y = 0.665 + 0.396 * j
    shell(
      chest,
      voidBlack,
      0,
      0,
      -0.103,
      [
        [y - 0.176, 0.842 + j * 0.049],
        [y + 0.176, 0.863 + j * 0.046],
      ],
      0,
      PI * 0.51,
      PI * 0.98,
      12,
    )
    block(
      chest,
      steel,
      0,
      y,
      -1.024 - j * 0.066,
      0.812,
      0.33,
      0.335,
      0.041,
      [-0.106, 0, 0],
    )
    if (j === 1 || j === 2)
      block(
        chest,
        white,
        0,
        y,
        -1.225 - j * 0.074,
        0.718,
        0.362,
        0.225,
        0.047,
        [-0.136, 0, 0],
        1,
      )
  }
  // The helmet and cut-away lower chest guard make a stepped silhouette.
  for (const s of sides) {
    for (let j = 0; j < 3; j++) {
      const x = 0.558 + j * 0.186
      rod(
        chest,
        j === 0 ? chrome : steel,
        [s * x, 0.697, -0.666],
        [s * (x + 0.185), 2.645, -0.908 + j * 0.153],
        0.086,
      )
      rod(
        chest,
        voidBlack,
        [s * (x + 0.111), 1.701, -0.806 + j * 0.077],
        [s * (x + 0.185), 2.645, -0.908 + j * 0.153],
        0.131,
      )
    }
    for (let j = 0; j < 2; j++)
      block(
        chest,
        steel,
        0.796 * s,
        2.182 + j * 0.128,
        -1.025,
        0.276,
        0.071,
        0.276,
        0.018,
        [0.391, 0.2 * s, 0],
      )
    for (let j = 0; j < 2; j++)
      block(
        chest,
        j ? bronze : steel,
        s * 0.327,
        3.34 + j * 0.192,
        -1.341 + j * 0.08,
        0.132,
        0.064,
        0.086,
        0.012,
        [0.306, 0, 0],
      )
    block(
      chest,
      joint,
      s * 0.058,
      3.7,
      -1.129,
      0.078,
      0.609,
      0.13,
      0.019,
      [-0.65, 0, 0],
    )
    // Upper shoulder bridge, piston and locking indicators.
    cylinder(chest, voidBlack, s * 1.743, 3.221, 0, 0.839, 0.476, 0.839, Z, 20)
    cylinder(chest, steel, s * 1.874, 3.221, 0, 0.864, 0.113, 0.864, Z, 20)
    rod(
      chest,
      chrome,
      [s * 1.147, 3.483, 0.779],
      [s * 2.447, 3.693, 0.628],
      0.116,
    )
    rod(
      chest,
      steel,
      [s * 1.144, 3.483, 0.778],
      [s * 1.687, 3.564, 0.703],
      0.169,
    )
    block(chest, steel, s * 1.562, 3.646, 0.681, 0.258, 0.244, 0.286, 0.029)
    box(chest, amber, s * 1.572, 3.643, 0.834, 0.126, 0.056, 0.015)
  }
  // The chamber is covered by sliding fan plates when the kiln is idle.
  const furnace = group(chest, 0, 2.971, 1.487)
  for (const [i, c] of [
    steel,
    bronze,
    voidBlack,
    chrome,
    joint,
    voidBlack,
  ].entries()) {
    const r = 0.566 - 0.028 * i
    cylinder(chest, c, 0, 2.971, 1.063 + i * 0.058, r, 0.196, r, X, 32)
  }
  cylinder(furnace, amber, 0, 0, 0, 0.414, 0.083, 0.414, X, 24)
  cylinder(furnace, light, 0, 0, 0.049, 0.352, 0.038, 0.352, X, 24)
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8
    box(
      chest,
      i % 2 ? chrome : bronze,
      sin(a) * 0.555,
      2.971 + cos(a) * 0.495,
      1.263,
      0.066,
      0.132,
      0.112,
      [0, 0, -a],
    )
    box(
      furnace,
      amber,
      sin(a) * 0.513,
      cos(a) * 0.513,
      -0.037,
      0.086,
      0.131,
      0.073,
      [0, 0, -a],
    )
  }
  // Boarding trunk stays open at the front. Glazed wedges and dark seams
  // travel with each leaf and conceal the track in the combat stance.
  const trunk = group(chest)
  const backdrop = group(trunk, 0, 0.13, -1.508)
  // An instrument bulkhead sits in front of the spine. The dark collar
  // surrounds a recessed display and lit guide rails for Haru's seat.
  block(backdrop, steel, 0, 1.312, 0.855, 1.468, 1.408, 0.097, 0.033)
  block(backdrop, voidBlack, 0, 1.42, 0.931, 0.988, 0.719, 0.077, 0.034)
  box(backdrop, -0x12324b, 0, 1.425, 0.973, 0.868, 0.602, 0.009)
  for (let j = 0; j < 3; j++) {
    const r = 0.131 + 0.039 * j
    emitRing(j === 1 ? -0x58cdda : -0x33779c, r)
  }
  function emitRing(c, radius) {
    for (let j = 0; j < 16; j++) {
      const a = (j * PI) / 8
      box(
        backdrop,
        c,
        sin(a) * radius,
        1.425 + cos(a) * radius,
        0.989,
        radius * 0.334,
        0.012,
        0.012,
        [0, 0, -a],
      )
    }
  }
  for (const s of sides) {
    box(backdrop, chrome, s * 0.563, 1.323, 0.921, 0.079, 1.1, 0.063)
    box(backdrop, -0xffd396, s * 0.563, 1.419, 0.957, 0.034, 0.712, 0.029)
    box(backdrop, -0xffb251, s * 0.594, 1.071, 1.012, 0.059, 0.061, 0.241)
    for (let j = 0; j < 6; j++) {
      box(
        backdrop,
        j === 3 ? light : amber,
        s * 0.336,
        1.266 + j * 0.063,
        0.989,
        0.094,
        0.018,
        0.02,
      )
      box(
        backdrop,
        j === 0 ? amber : -0x79d8f0,
        s * (0.05 + 0.07 * j),
        0.937,
        0.928,
        0.041,
        0.046,
        0.049,
      )
    }
  }
  // Clear height = 1.70 m, sill is 0.69 m above the torso pivot (5.10 m).
  box(trunk, steel, 0, 0.622, 0.422, 1.591, 0.102, 2.038)
  box(trunk, steel, 0, 2.489, 0.422, 1.66, 0.094, 2.038)
  for (let j = 0; j < 6; j++) {
    const z = -0.363 + 0.297 * j
    box(trunk, bronze, 0, 2.438, z, 1.414, 0.034, 0.185)
    box(trunk, -0xfff8bd, 0, 2.409, z, 1.077, 0.026, 0.099)
    for (const s of sides) {
      box(trunk, joint, s * 0.829, 1.528, z, 0.18, 1.73, 0.293)
      box(trunk, chrome, s * 0.742, 1.539, z, 0.063, 1.68, 0.072)
      box(trunk, amber, s * 0.713, 2.06, z, 0.03, 0.212, 0.057)
      box(trunk, light, s * 0.712, 0.817, z, 0.043, 0.144, 0.047)
      box(trunk, chrome, s * 0.701, 1.202, z, 0.025, 0.419, 0.038)
    }
  }
  for (const s of sides) {
    box(trunk, bronze, s * 0.71, 1.044, 0.35, 0.039, 0.041, 1.708)
    box(trunk, light, s * 0.52, 0.681, 0.467, 0.076, 0.018, 1.908)
    box(trunk, -0xffae46, s * 0.736, 1.544, 1.272, 0.053, 1.68, 0.056)
    block(chest, steel, s * 0.819, 1.534, 0.014, 0.249, 1.711, 1.014, 0.073)
  }
  // Waist belt with a central falling keystone and two floating hip flanges.
  cylinder(pelvis, voidBlack, 0, 0.01, -0.034, 1.059, 0.488, 1.249, null, 14)
  ball(pelvis, joint, 0, -0.069, 0, 1.334, 0.332, 0.969)
  plates(
    pelvis,
    (a) => {
      const b = max(0, cos(a)),
        e = max(0, -cos(a)),
        low = f((b - 0.565) / 0.327)
      return [
        [-0.123 - 0.21 * low - 0.096 * e, 1.399, 1.081],
        [0.046 - 0.101 * b, 1.548, 1.141],
        [0.296 - 0.116 * b, 1.261, 0.981],
      ]
    },
    [-PI, -2.203, -1.476, -0.811, -0.352, 0.352, 0.811, 1.476, 2.203, PI],
    { segs: 4, faceted: true },
  )
  plates(
    pelvis,
    (a) => {
      const notch = f((abs(a - PI) - 0.22) / 0.123)
      return [
        [-1.044 + 0.377 * notch, 1.722, 1.31],
        [-0.421 + 0.106 * notch, 1.687, 1.203],
        [0.135, 1.434, 1.057],
      ]
    },
    [2.544, 2.92, 3.36, 3.739],
    { segs: 4, faceted: true },
  )
  glaze(
    pelvis,
    [
      [-0.897, 0.776, 1.202],
      [-0.493, 0.906, 1.279],
      [0.127, 0.954, 1.166],
    ],
    { start: -0.297, sweep: 0.594, segs: 3, wall: 0.114, faceted: true },
  )
  return { furnace, trunk, backdrop }
}

function carapace(ctx, s) {
  const { chest, plates, glaze, block, box, cylinder } = ctx
  const panel = group(chest),
    latch = group(chest),
    flange = group(chest),
    collar = group(chest),
    seal = group(chest)
  const angles =
    s === 1 ? [0.003, 0.457, 0.963, 1.456] : [-1.456, -0.963, -0.457, -0.003]
  plates(
    panel,
    (a) => {
      const e = abs(a)
      const edge = f((e - 0.404) / 0.588)
      const peak = f((e - 0.61) / 0.277)
      return [
        [2.495 - 0.377 * peak, 1.61, 1.411],
        [2.716 - 0.034 * edge, 1.811, 1.72],
        [3.215 + 0.081 * edge, 1.888, 1.67],
        [3.389 + 0.118 * edge, 1.847, 1.535],
      ]
    },
    angles,
    { segs: 3, wall: 0.135, bevel: 0.027, faceted: true },
  )
  plates(
    panel,
    (a) => {
      const e = f((abs(a) - 0.465) / 0.298)
      return [
        [3.415 + 0.131 * e, 1.827, 1.513],
        [3.698 + 0.168 * e, 1.635, 1.313],
        [3.971 + 0.116 * e, 1.172, 0.98],
      ]
    },
    angles,
    { segs: 3, wall: 0.119, faceted: true },
  )
  // The upper lip lifts clear of the crown as the side doors retract.
  plates(
    flange,
    (a) => {
      const e = f((abs(a) - 0.27) / 0.298)
      return [
        [2.08 - 0.209 * e, 1.342, 1.223],
        [2.213 - 0.18 * e, 1.569, 1.386],
        [2.459 - 0.055 * e, 1.621, 1.429],
      ]
    },
    s > 0 ? [0.039, 0.447, 0.757] : [-0.757, -0.447, -0.039],
    { segs: 2, faceted: true },
  )
  // Stand the ceramic outer skin proud of the two sliding steel layers.
  latch.scale.z = 1.11
  latch.position.z = 0.226
  // Recessed horizontal black accordion seals, flanked by ceramic diamonds.
  plates(
    latch,
    [
      [0.432, 0.977, 0.95],
      [1.266, 1.113, 1.062],
      [2.052, 1.209, 1.052],
    ],
    s > 0 ? [0.008, 0.62, 1.266] : [-1.266, -0.62, -0.008],
    { atlas: 0, color: joint, wall: 0.159 },
  )
  glaze(
    latch,
    [
      [0.649, 0.823, 1.072],
      [1.002, 0.955, 1.151],
      [1.25, 1.015, 1.123],
    ],
    { start: s > 0 ? 0.015 : -0.414, sweep: 0.399, segs: 3, faceted: true },
  )
  plates(
    latch,
    (a) => {
      const c = f((abs(a) - 0.106) / 0.638)
      return [
        [1.337 - 0.167 * c, 1.227, 1.094],
        [1.57 - 0.031 * c, 1.306, 1.17],
        [2.012 - 0.098 * c, 1.335, 1.079],
      ]
    },
    s > 0 ? [0.024, 0.421, 0.98] : [-0.98, -0.421, -0.024],
    { segs: 3, faceted: true },
  )
  block(
    latch,
    pearl,
    1.114 * s,
    1.496,
    0.469,
    0.334,
    0.714,
    0.708,
    0.058,
    [0.197, 0.323 * s, -0.559 * s],
    1,
  )
  // Twin locking shuttles and a recessed pressure door. The staggered
  // rails slide rearward after splitting to avoid the shoulder pivots.
  block(collar, joint, s * 0.37, 1.54, 1.209, 0.737, 1.71, 0.099, 0.032)
  block(collar, chrome, s * 0.116, 1.54, 1.271, 0.194, 1.684, 0.05, 0.02)
  box(collar, bronze, s * 0.091, 1.539, 1.302, 0.106, 1.692, 0.02)
  box(collar, -0xff982d, s * 0.061, 1.539, 1.315, 0.012, 1.654, 0.008)
  for (let i = 0; i < 9; i++) {
    const y = 0.801 + i * 0.183
    block(collar, steel, s * 0.46, y, 1.271, 0.512, 0.156, 0.063, 0.021)
    box(collar, chrome, s * 0.46, y + 0.045, 1.305, 0.435, 0.016, 0.019)
    cylinder(collar, joint, s * 0.113, y, 1.318, 0.034, 0.023, 0.034, X, 8)
    cylinder(collar, chrome, s * 0.113, y, 1.334, 0.018, 0.011, 0.018, X, 6)
    box(collar, light, s * 0.273, y - 0.033, 1.306, 0.047, 0.013, 0.013)
  }
  block(seal, steel, s * 0.356, 1.536, 1.088, 0.711, 1.732, 0.116, 0.042)
  block(seal, joint, s * 0.34, 1.55, 1.15, 0.49, 1.447, 0.036, 0.019)
  for (let i = 0; i < 6; i++) {
    const y = 0.935 + i * 0.242
    box(seal, chrome, s * 0.326, y, 1.174, 0.378, 0.038, 0.015, [
      0,
      0,
      s * (i % 2 ? 0.39 : -0.39),
    ])
    box(seal, -0x6bd8ff, s * 0.609, y, 1.158, 0.024, 0.141, 0.013)
  }
  box(seal, voidBlack, s * 0.018, 1.538, 1.149, 0.034, 1.703, 0.024)
  box(seal, -0x6cddee, s * 0.062, 1.538, 1.149, 0.013, 1.584, 0.015)
  // Idle and combat omit the buried layers. They ride behind the glaze.
  function actuate(hatch, charge) {
    const outer = f(hatch / 0.67),
      mid = f((hatch - 0.14) / 0.68),
      inner = f((hatch - 0.34) / 0.66)
    latch.position.x = s * outer * 0.826
    latch.position.z = 0.226 - 0.26 * outer * outer
    latch.rotation.y = 0.267 * outer * s
    collar.visible = seal.visible = hatch > 0
    collar.position.set(s * mid * 0.819, 0, -0.131 * mid * mid)
    seal.position.set(s * inner * 0.716, 0, -0.124 * inner * inner)
    flange.position.set(
      s * (0.804 * outer + 0.929 * charge),
      0.036 * outer,
      0.041 * charge,
    )
    flange.rotation.y = 0.188 * charge * s
  }
  return { actuate, panel }
}
export function chassis(ctx) {
  Object.assign(ctx, armourer(ctx))
  return { ...trunk(ctx), leaves: (s) => carapace(ctx, s) }
}
