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
  // The shoulder restraints stand up as the empty seat travels out. Leave
  // 1.02m between jambs and a recessed channel for each telescoping runner.
  const trunk = group(chest)
  trunk.name = '白磁一号／搭乗口'
  const backdrop = group(trunk)
  const lamps = [group(trunk), group(trunk), group(trunk)]
  const shadow = -0x03050a,
    graphite = -0x0c101a,
    lead = -0x171d27
  // Matte lining inside the unpowered cockpit. The catwalk floodlights
  // must not light the far wall through the body of the machine.
  block(backdrop, shadow, 0, 1.69, -0.44, 1.31, 1.43, 0.12, 0.024)
  box(backdrop, shadow, 0, 0.764, -0.702, 1.2, 0.43, 0.066)
  box(trunk, shadow, 0, 2.374, 0.23, 1.25, 0.128, 1.44)
  box(trunk, graphite, 0, 0.53, 0.26, 1.23, 0.114, 1.54)
  box(trunk, lead, 0, 0.624, 0.26, 0.52, 0.083, 1.54)
  for (const s of sides) {
    box(trunk, shadow, s * 0.586, 1.463, 0.209, 0.11, 1.772, 1.383)
    for (let j = 0; j < 4; j++) {
      const z = -0.23 + 0.33 * j
      box(trunk, graphite, s * 0.532, 1.367, z, 0.041, 1.52, 0.062)
      rod(trunk, lead, [s * 0.524, 2.173, z], [s * 0.34, 2.337, z], 0.024)
      rod(trunk, graphite, [s * 0.34, 2.337, z], [0, 2.337, z], 0.024)
      for (let k = 0; k < 3; k++) {
        const x = s * (0.47 - 0.038 * k)
        box(
          lamps[(j + k + (s + 1)) % 3],
          j % 2 ? amber : -0x68edfa,
          x,
          2.064 - 0.016 * (j % 2),
          z,
          0.022,
          0.012,
          0.016,
        )
      }
      box(
        lamps[(j + 1) % 3],
        j % 2 ? -0xe8512f : -0x85f8ff,
        s * 0.505,
        1.203 + j * 0.122,
        z,
        0.012,
        0.023,
        0.031,
      )
    }
    for (let j = 0; j < 2; j++) {
      rod(
        trunk,
        j ? lead : graphite,
        [0.508 * s, 1.81 + j * 0.065, -0.326],
        [0.508 * s, 1.86 + j * 0.065, 0.791],
        0.016,
      )
    }
    for (let j = 0; j < 4; j++) {
      box(
        lamps[j % 3],
        j === 0 ? -0xff5330 : -0x509cbf,
        s * (0.39 - j * 0.05),
        1.968,
        -0.366,
        0.03,
        0.015,
        0.024,
      )
    }
    block(chest, steel, s * 0.811, 1.444, 0.132, 0.429, 1.752, 1.183, 0.073)
    block(chest, joint, s * 0.77, 1.432, 0.925, 0.435, 1.76, 0.342, 0.06)
    block(chest, steel, s * 0.568, 1.432, 1.036, 0.113, 1.728, 0.171, 0.021)
    box(chest, bronze, s * 0.542, 1.433, 1.13, 0.024, 1.652, 0.024)
    box(trunk, -0xffad49, s * 0.539, 1.433, 1.145, 0.01, 0.281, 0.019)
    // The cut corners are above the folded yoke and clear of the rails.
    block(chest, steel, s * 0.466, 2.246, 1.037, 0.253, 0.085, 0.168, 0.018, [
      0,
      0,
      -s * 0.773,
    ])
    for (const y of [0.827, 1.455, 2.077]) {
      block(chest, joint, s * 0.666, y, 1.161, 0.086, 0.119, 0.266, 0.018)
      cylinder(
        chest,
        voidBlack,
        s * 0.6,
        y,
        1.296,
        0.062,
        0.231,
        0.062,
        null,
        14,
      )
      cylinder(chest, chrome, s * 0.6, y, 1.296, 0.067, 0.15, 0.067, null, 14)
      cylinder(chest, bronze, s * 0.6, y, 1.296, 0.069, 0.042, 0.069, null, 14)
    }
  }
  block(chest, steel, 0, 0.517, 1.02, 1.244, 0.146, 0.26, 0.03)
  block(chest, joint, 0, 2.383, 1.041, 1.273, 0.155, 0.212, 0.031)
  // One rigid pressure door stows above the aperture, behind the breastplate.
  // Only the lower edge passes the pilot. Neither side moves laterally.
  const shutter = group(trunk)
  shutter.name = '白磁一号／内隔壁'
  block(shutter, steel, 0, 1.44, 0.859, 1.055, 1.755, 0.074, 0.017)
  block(shutter, joint, 0, 1.448, 0.9, 0.921, 1.561, 0.023, 0.009)
  block(shutter, steel, 0, 1.448, 0.913, 0.874, 1.519, 0.017, 0.006)
  for (const s of sides) {
    box(shutter, bronze, s * 0.484, 1.435, 0.901, 0.033, 1.604, 0.01)
    for (let j = 0; j < 7; j++) {
      const y = 0.876 + j * 0.192
      box(shutter, joint, s * 0.249, y, 0.927, 0.349, 0.018, 0.012, [
        0,
        0,
        s * 0.27,
      ])
      cylinder(
        shutter,
        chrome,
        s * 0.406,
        y + 0.026,
        0.929,
        0.016,
        0.011,
        0.016,
        X,
        6,
      )
    }
  }
  cylinder(shutter, joint, 0, 1.439, 0.934, 0.134, 0.022, 0.134, X, 16)
  cylinder(shutter, bronze, 0, 1.439, 0.95, 0.095, 0.015, 0.095, X, 16)
  cylinder(shutter, steel, 0, 1.439, 0.962, 0.069, 0.014, 0.069, X, 6)
  block(shutter, chrome, 0, 0.619, 0.93, 1.045, 0.081, 0.06, 0.012)
  box(shutter, amber, 0, 0.618, 0.966, 0.868, 0.012, 0.01)
  function boardingBay(hatch, time) {
    trunk.visible = hatch > 0
    // Forty percent of the closing stroke, a brief stop, then the leaves.
    const lift = f((hatch - 0.6) / 0.4)
    shutter.position.y = 1.774 * lift * lift * (3 - 2 * lift)
    shutter.visible = lift < 1
    lamps[0].visible = sin(time * 4.8) > 0.16
    lamps[1].visible = sin(time * 6.7 + 1.62) > -0.49
    lamps[2].visible = sin(time * 3.42 + 3.51) > -0.02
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
  return { furnace, boardingBay, backdrop }
}

function carapace(ctx, s) {
  const { chest, plates, glaze, block, box, cylinder } = ctx
  const panel = group(chest),
    flange = group(chest)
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
  // The kiln's lower lip remains shut during boarding. The side cheeks
  // stay on the torso. Only the two narrow porcelain doors pivot forward.
  plates(
    flange,
    [
      [2.321, 1.401, 1.192],
      [2.384, 1.548, 1.342],
      [2.471, 1.611, 1.411],
    ],
    s > 0 ? [0.007, 0.447, 0.757] : [-0.757, -0.447, -0.007],
    { segs: 3, faceted: true },
  )
  const hinge = group(chest, 0.6 * s, 0, 1.296)
  hinge.name = s > 0 ? '白磁一号／外装＋' : '白磁一号／外装−'
  const leaf = group(hinge, -0.6 * s, 0, -1.296)
  // Inner ribbing and a gasket around the exposed reverse of each door.
  block(leaf, joint, 0.302 * s, 1.439, 1.246, 0.584, 1.755, 0.103, 0.023)
  block(leaf, steel, 0.305 * s, 1.451, 1.191, 0.473, 1.547, 0.028, 0.012)
  block(leaf, voidBlack, 0.31 * s, 1.446, 1.167, 0.401, 1.42, 0.022, 0.009)
  for (let i = 0; i < 7; i++) {
    const y = 0.851 + 0.197 * i
    block(leaf, steel, 0.305 * s, y, 1.144, 0.368, 0.119, 0.04, 0.012, [
      0,
      0,
      s * 0.14,
    ])
    box(leaf, chrome, 0.304 * s, y + 0.023, 1.121, 0.303, 0.014, 0.009, [
      0,
      0,
      s * 0.14,
    ])
    cylinder(leaf, bronze, s * 0.053, y, 1.189, 0.017, 0.019, 0.017, X, 8)
  }
  box(leaf, bronze, 0.083 * s, 1.446, 1.162, 0.024, 1.592, 0.04)
  for (const y of [0.776, 1.334, 1.961]) {
    box(leaf, amber, 0.083 * s, y, 1.139, 0.013, 0.084, 0.009)
  }
  // Constant arc at the hinge. Split the armour into three formed bands.
  const edge = 0.438
  for (const [lo, mid, hi, z0, zm, z1] of [
    [0.55, 0.853, 1.119, 1.369, 1.415, 1.388],
    [1.152, 1.605, 1.993, 1.41, 1.503, 1.39],
    [2.026, 2.158, 2.311, 1.359, 1.396, 1.361],
  ]) {
    const arc = [
      [lo, 1.362, z0],
      [mid, 1.362, zm],
      [hi, 1.362, z1],
    ]
    glaze(leaf, arc, {
      start: s > 0 ? 0.008 : -edge,
      sweep: edge - 0.008,
      segs: 4,
      wall: 0.083,
      bevel: 0.018,
      faceted: true,
    })
    glaze(
      chest,
      arc.map(([y, x, z]) => [y, x, z - 0.125]),
      {
        start: s > 0 ? edge + 0.071 : -1.112,
        sweep: 1.112 - edge - 0.071,
        segs: 4,
        wall: 0.103,
        bevel: 0.019,
        faceted: true,
      },
    )
  }
  block(
    chest,
    pearl,
    1.18 * s,
    1.467,
    0.397,
    0.296,
    0.814,
    0.628,
    0.058,
    [0.197, 0.323 * s, -0.39 * s],
    1,
  )
  function actuate(hatch, charge) {
    const outer = f(hatch / 0.49)
    hinge.rotation.y = s * 1.993 * outer * outer * (3 - 2 * outer)
    flange.position.set(s * 0.929 * charge, 0, 0.041 * charge)
    flange.rotation.y = 0.188 * charge * s
  }
  return { actuate, panel }
}
export function chassis(ctx) {
  Object.assign(ctx, armourer(ctx))
  return { ...trunk(ctx), leaves: (s) => carapace(ctx, s) }
}
