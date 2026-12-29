import { group, PI, tau } from './modelParts.js'
import { armourer } from './modelCeramics.js'
import { sphericalBay } from './sphereBay.js'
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
  cylinder(chest, joint, 0, 3.265, 0, 1.1, 1.548, 1.23, null, 12)
  ball(chest, voidBlack, 0, 3.27, 0.043, 1.758, 0.768, 1.184)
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
      [0.54, 0.956],
      [2.51, 1.075],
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
      -0.175,
      [
        [y - 0.176, 1.005 + j * 0.027],
        [y + 0.176, 1.025 + j * 0.024],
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
      -1.113 - j * 0.061,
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
        [s * x, 0.697, -0.783],
        [s * (x + 0.185), 2.645, -0.908 + j * 0.153],
        0.086,
      )
      rod(
        chest,
        voidBlack,
        [s * (x + 0.111), 1.701, -0.931 + j * 0.077],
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
  const { boardingBay, backdrop } = sphericalBay(ctx)
  // Keep the three porcelain courses and hinge axes of Hakuji's original
  // waist. Only the spherical pressure vessel is behind the ceramic doors.
  for (const s of sides) {
    shell(
      chest,
      joint,
      0,
      0,
      0,
      [
        [0.555, 1.226, 1.139],
        [1.492, 1.274, 1.209],
        [2.36, 1.229, 1.161],
      ],
      0,
      s > 0 ? 0.456 : -1.564,
      1.108,
      14,
    )
    box(chest, bronze, s * 0.554, 1.433, 1.101, 0.024, 1.652, 0.024)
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

  // Waist belt with a central falling keystone and two floating hip flanges.
  // The joint is annular. A solid upper cap here cuts through the lower
  // screen and the docking rails, visible when looking in at a low angle.
  shell(
    pelvis,
    voidBlack,
    0,
    0,
    -0.034,
    [
      [-0.234, 1.249],
      [0.031, 1.143],
      [0.254, 1.059],
    ],
    0,
  )
  shell(
    pelvis,
    joint,
    0,
    0,
    0,
    [
      [-0.313, 0.912, 0.714],
      [-0.069, 1.334, 0.969],
      [0.206, 1.182, 0.885],
    ],
    0,
  )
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

// The pressure door seals the cabin. Each porcelain course carries its own
// pressed alloy return, inset face, stiffening ribs and six captive bolts.
// Mirror the profile in height so glaze's rim rolls towards the porcelain,
// leaving the concave face of the metal visible from inside the open doors.
function linePanel({ glaze, cylinder, shell }, leaf, side, arc, edge) {
  const [[lo, radius, bottom], [mid, , waist], [hi, , top]] = arc
  const depth = (y) =>
    y < mid
      ? waist + ((mid - y) / (mid - lo)) * (bottom - waist)
      : waist + ((y - mid) / (hi - mid)) * (top - waist)
  function pressing(color, inset, a, b, y0, y1, wall) {
    const levels = y0 < mid && y1 > mid ? [y1, mid, y0] : [y1, y0]
    glaze(
      leaf,
      levels.map((y) => [y, radius - inset, depth(y) - inset]),
      {
        atlas: 0,
        color,
        start: side > 0 ? a : -b,
        sweep: b - a,
        segs: b - a < 0.04 ? 1 : 4,
        wall: -wall,
        bevel: -0.008,
        faceted: true,
      },
    )
  }
  pressing(0x909bad, 0.088, 0.008, edge, lo + 0.008, hi - 0.008, 0.035)
  pressing(0x464e5a, 0.105, 0.055, edge - 0.047, lo + 0.043, hi - 0.043, 0.024)
  const count = Math.round((hi - lo) / 0.23)
  for (let i = 0; i < count; i++) {
    const y = lo + ((i + 0.5) * (hi - lo)) / count
    pressing(0x777e8c, 0.134, 0.064, edge - 0.055, y - 0.026, y + 0.026, 0.036)
  }
  pressing(bronze, 0.114, 0.065, 0.081, lo + 0.05, hi - 0.05, 0.019)
  for (const a of [0.032, edge - 0.022]) {
    for (const y of [lo + 0.031, mid, hi - 0.031]) {
      const x = side * sin(a) * (radius - 0.093)
      const z = cos(a) * (depth(y) - 0.093)
      cylinder(leaf, steel, x, y, z, 0.019, 0.018, 0.019, X, 10)
      cylinder(leaf, bronze, x, y, z - 0.011, 0.012, 0.011, 0.012, X, 6)
    }
  }
  // A short tongue on the mating seam of this pair only.
  if (side > 0)
    shell(
      leaf,
      joint,
      0,
      0,
      0,
      arc.map(([y, x, z]) => [y, x, z - 0.106]),
      0,
      -0.013,
      0.026,
      1,
    )
}

function carapace(ctx, s) {
  const { chest, plates, glaze, block } = ctx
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
  // stay on the torso. Only the three pairs of waist plates pivot forward.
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
  const hinges = []
  const mount = group(chest, 0.6 * s, 0, 1.296)
  mount.name = s > 0 ? '白磁一号／外装＋' : '白磁一号／外装−'
  // Constant arc at the hinge. Split the armour into three formed bands.
  const edge = 0.438
  for (const [lo, mid, hi, z0, zm, z1] of [
    [0.55, 0.853, 1.119, 1.369, 1.415, 1.388],
    [1.152, 1.605, 1.993, 1.41, 1.503, 1.39],
    [2.026, 2.158, 2.311, 1.359, 1.396, 1.361],
  ]) {
    const hinge = group(mount)
    hinge.name = mount.name + ['下段', '中段', '上段'][hinges.length]
    hinges.push(hinge)
    const leaf = group(hinge, -0.6 * s, 0, -1.296)
    const arc = [
      [lo, 1.362, z0],
      [mid, 1.362, zm],
      [hi, 1.362, z1],
    ]
    linePanel(ctx, leaf, s, arc, edge)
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
    // The first half of the stroke opens bottom to top. Reverse it after
    // the pressure door latches, with one matched pair moving at a time.
    for (let i = 0; i < hinges.length; i++) {
      const u = f(hatch * 6 - i)
      hinges[i].rotation.y = s * 1.993 * u * u * (3 - 2 * u)
    }
    flange.position.set(s * 0.929 * charge, 0, 0.041 * charge)
    flange.rotation.y = 0.188 * charge * s
  }
  return { actuate, panel }
}
export function chassis(ctx) {
  Object.assign(ctx, armourer(ctx))
  return { ...trunk(ctx), leaves: (s) => carapace(ctx, s) }
}
