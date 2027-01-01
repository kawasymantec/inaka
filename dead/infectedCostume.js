// Lantern festival costumes, in portrait-atlas coordinates. Keep the
// embroidery, seams, apron ties and dirt following their individual folds.
import {
  PELVIS,
  SPINE,
  NECK,
  HEAD,
  BELL,
  CHARM,
  arm,
  leg,
  CLOTH,
  SKIN,
  STEEL,
  BLUE,
  GLAZE,
  SEAL,
  sin,
  cos,
  PI,
  min,
  max,
  abs,
  sqrt,
  mix,
  weighted,
  smooth,
  white,
  colors,
  atlas,
  builder,
} from './infectedGeometry.js'

// Shoulder to belt, left sleeve, leg and shoe reference points.
const cuts = [
  [
    [189, 194, 461, 90],
    [87, 246, 44, 397, 32],
    [108, 252, 822, 995, 32],
    [105, 256, 1007, 1060],
    1,
  ],
  [
    [548, 211, 453, 74],
    [462, 267, 405, 502, 26],
    [507, 579, 863, 962, 22],
    [507, 579, 1020, 1063],
    0.845,
  ],
  [
    [913, 178, 489, 96],
    [795, 234, 774, 405, 30],
    [853, 976, 529, 878, 38],
    [829, 982, 890, 1060],
    1.12,
  ],
  [
    [1278, 221, 461, 78],
    [1180, 269, 1161, 392, 25],
    [1203, 1342, 710, 985, 31],
    [1191, 1343, 996, 1061],
    0.905,
  ],
  [
    [194, 185, 532, 89],
    [89, 226, 58, 409, 32],
    [126, 244, 590, 856, 36],
    [115, 249, 867, 1052],
    0.973,
  ],
  [
    [548, 220, 532, 83],
    [452, 251, 436, 355, 20],
    [508, 586, 562, 950, 25],
    [470, 598, 974, 1045],
    0.915,
  ],
  [
    [893, 179, 477, 92],
    [787, 251, 762, 382, 28],
    [849, 939, 481, 982, 31],
    [828, 959, 994, 1051],
    1.055,
  ],
  [
    [1260, 178, 512, 92],
    [1158, 238, 1107, 468, 29],
    [1184, 1316, 598, 798, 30],
    [1186, 1320, 972, 1052],
    1.019,
  ],
  [
    [323, 329, 657, 126],
    [170, 382, 102, 512, 41],
    [161, 462, 718, 1158, 40],
    [162, 465, 1158, 1354],
    1.37,
  ],
]
const skinMap = (a, b, r, u, v) => [183 + a * 95, 1620 + v * 374]
const glazeMap = (a, b, r, u, v) => [758 + a * 131, 1601 + v * 232]
const porcelain = (a, b, c, u, v) => [753 + 117 * a, 1734 - b * 116]
const paint = [0.91, 0.86, 0.82]
const steel = [0.127, 0.124, 0.118]
const skinTint = [0.973, 1.026, 1.018]
// Separate swatch for the opening shot. Use cylindrical cloth coordinates
// across the shoulders and skirt so the weave stays constant at an angle.
const chrysanthemum = (u, v) => [966 + 528 * u, 1593 + 335 * v]
const obi = (u, v) => [966 + 528 * u, 1939 + 102 * v]
const templeFold = (a, v) =>
  0.003 * cos(19 * a + v * 1.836) + 0.002 * sin(33 * a + v * 2.1)
function sash(g) {
  const rings = [
    [1.169, 0.142, 0.104],
    [1.155, 0.159, 0.119],
    [1.138, 0.16, 0.12],
    [1.112, 0.158, 0.119],
    [1.073, 0.159, 0.118],
    [1.058, 0.16, 0.122],
    [1.046, 0.16, 0.121],
    [1.023, 0.164, 0.123],
    [0.986, 0.17, 0.128],
    [0.979, 0.166, 0.124],
    [0.967, 0.144, 0.103],
  ]
  g.loft(
    g.high ? 24 : g.far ? 8 : 11,
    rings.length,
    (a, b, r, u, v, j, ang) => {
      const [y, w, d] = rings[r]
      const elevation = 0.007 * sin(2 * ang + 0.447) + 0.0024 * cos(7 * ang)
      const wr = 0.002 * cos(11 * ang + v * 2)
      const bone = weighted(PELVIS, SPINE, smooth(1.015, 1.241, y))
      const tex = obi(0.5 + (ang / PI) * 0.496, v)
      g.point(
        (w + wr) * a,
        y + elevation,
        0.011 + (d + wr) * b,
        bone,
        tex,
        1.211 + wr * 34,
        8,
      )
    },
  )
  if (g.high) {
    const knot = weighted(PELVIS, SPINE, 0.17)
    g.ball(
      knot,
      [0, 1.066, 0.137],
      [0.032, 0.015, 0.007],
      (a, b) => obi(0.505 + a * 0.046, 0.488 - 0.112 * b),
      1.197,
      8,
      10,
      6,
    )
    for (const s of [-1, 1]) {
      const path = []
      for (let j = 0; j < 19; j++) {
        const a = (s * PI * j) / 18
        const x = sin(a) * 0.162,
          z = cos(a) * 0.124 + 0.011
        path.push([x, 1.067 + 0.006 * sin(a * 2 + 0.447), z, 0.0042])
      }
      g.wire(knot, path, colors.blond, 8, 5)
      g.ball(
        knot,
        [s * 0.065, 1.057, -0.134],
        [0.086, 0.069, 0.052],
        (a, b) => obi(0.212 + 0.125 * a, 0.5 + 0.386 * b),
        0.96,
        8,
        8,
        6,
      )
    }
  }
}
function charm(g) {
  // The same three hand-painted lines as the chimes in the opening.
  // Subtle facets catch the stall light even when the body stands still.
  const neck = [-0.121, 1.064, 0.1]
  const [x, y, z] = neck
  g.wire(
    CHARM,
    [
      neck.concat(0.004),
      [x - 0.005, 1.028, z + 0.041, 0.003],
      [x, 0.997, z + 0.052, 0.002],
    ],
    colors.wine,
    8,
    5,
  )
  const shell = [
    [0.019, 0.003],
    [0.015, 0.018],
    [0.003, 0.03],
    [-0.009, 0.033],
    [-0.014, 0.033],
    [-0.017, 0.033],
    [-0.021, 0.033],
    [-0.024, 0.033],
    [-0.028, 0.033],
    [-0.032, 0.032],
    [-0.036, 0.034],
    [-0.041, 0.035],
    [-0.041, 0.03],
    [-0.016, 0.029],
    [0.004, 0.016],
  ]
  g.loft(g.high ? 18 : 9, shell.length, (a, b, r) => {
    const [y, w] = shell[r]
    const dye =
      r >= 3 && r < 10 && r % 2 ? colors.cobalt : [0.798, 0.811, 0.764]
    g.point(x + a * w, 0.978 + y, 0.146 + b * w, CHARM, white, dye, GLAZE)
  })
  g.ball(
    CHARM,
    [x, 0.931, 0.146],
    [0.007, 0.009, 0.007],
    white,
    colors.brass,
    STEEL,
  )
  g.wire(
    CHARM,
    [
      [x, 0.931, 0.146, 0.0018],
      [x - 0.011, 0.898, 0.181, 0.0014],
    ],
    colors.wine,
  )
  g.strip(3, 8, (u, v) => {
    const X = x + (u - 0.5) * 0.034 - 0.011 - 0.004 * v
    const Y = 0.899 - 0.141 * v
    const Z = 0.178 + 0.044 * v + 0.013 * sin(7 * v) + 0.004 * u
    const l = CHARM
    g.point(X, Y, Z, l, [1552 + 79 * u, 1788 + 225 * v], 1.143, 8)
  })
}

function torso(g, i) {
  const [[cx, ty, by, tw], , , , scale] = cuts[i]
  const boss = i === 8,
    female = i === 1 || i === 3 || i === 5
  // A continuous sloping trapezius, rounded deltoid and box pleats at the
  // underarm. The upper shirt stops at its own hem, over the trouser yoke.
  const low = i === 4 || i === 5 ? 0.904 : 0.976
  const stations = [
    [1.467, 0.054, 0.05, 0, 1],
    [1.443, 0.085, 0.067, 0.057, 1],
    [1.419, 0.139, 0.084, 0.136, 1],
    [1.397, 0.176, 0.089, 0.184, 1],
    [1.368, 0.186, 0.103, 0.235, 1],
    [1.297, 0.171, 0.113, 0.337, 1],
    [1.242, 0.165, 0.112, 0.473, 0.942],
    [1.155, 0.15, 0.104, 0.636, 0.62],
    [1.116, 0.148, 0.102, 0.713, 0.418],
    [1.086, 0.146, 0.103, 0.78, 0.23],
    [1.05, 0.157, 0.111, 0.847, 0.128],
    [1.018, 0.158, 0.115, 0.931, 0.018],
    [low + 0.013, 0.163, 0.117, 0.977, 0],
    [low, 0.16, 0.116, 1, 0],
    [low - 0.007, 0.133, 0.094, 0.992, 0],
  ]
  const sample = g.high
    ? stations
    : g.far
      ? [0, 3, 7, 12].map((k) => stations[k])
      : [0, 2, 4, 6, 8, 10, 12, 14].map((k) => stations[k])
  const ws = female ? 0.976 : scale
  g.loft(
    g.high ? 24 : g.far ? 8 : 12,
    sample.length,
    (a, b, k, u, v, j, ang) => {
      const [y, w, d, t, r] = sample[k]
      const f = max(0, b)
      const shape = y > 1.15 ? mix(scale, ws, smooth(1.28, 1.15, y)) : ws
      const x = a * w * shape
      const wr = g.high
        ? 0.0034 * (sin(ang * 9 + t * 2) + cos(ang * 14 + t * 8) * 0.46)
        : 0
      const bx = x + a * wr
      const z =
        b * (d * (boss ? 1.19 : female ? 0.949 : 1) + wr) +
        0.006 * f +
        0.005 * t
      const above = smooth(1.47, 1.385, y)
      const texY = mix(ty, by, t)
      const shirt = atlas(i, cx + tw * a * (0.496 + 0.489 * above), texY)
      const back = atlas(
        i,
        cx + tw * (0.548 + a * 0.311),
        ty + (by - ty) * (0.323 + 0.624 * t),
      )
      if (i === 1) {
        const roll = templeFold(ang, t)
        // Recess the centre beneath the triangular insert at the throat.
        const inset = smooth(0.7, 1, b) * smooth(1.338, 1.405, y) * 0.059
        const tex = chrysanthemum(u, 0.12 + 0.789 * t)
        g.point(
          bx + a * roll,
          y,
          z + b * roll - inset,
          weighted(PELVIS, SPINE, r),
          tex,
          1.067 + t * 0.133 + roll * 25,
          8,
        )
        return
      }
      const skin =
        !boss &&
        b > 0.42 &&
        t < (i === 2 ? 0.235 : i === 5 ? 0.142 : 0.193) &&
        abs(a) < 0.38
      g.point(
        bx,
        y + (g.high ? 0.002 * sin(ang * 5 + t) : 0),
        z,
        weighted(PELVIS, SPINE, r),
        shirt,
        0.929 + 0.226 * above,
        skin ? SKIN : CLOTH,
        [...back, smooth(0.017, -0.323, b)],
      )
    },
  )
  // The crotch is part of the trouser pattern, below a separate waistband.
  const seat = [
    [1.016, 0.137, 0.078],
    [0.969, 0.158, 0.105],
    [0.917, 0.168, 0.105],
    [0.859, 0.166, 0.093],
    [0.811, 0.128, 0.082],
    [0.794, 0.057, 0.067],
    [0.785, 0.008, 0.013],
  ]
  const [lx, rx, y0, y1, w] = cuts[i][2]
  const pants = g.high ? seat : [seat[0], seat[2], seat[4], seat[6]]
  g.loft(g.high ? 15 : g.far ? 6 : 8, pants.length, (a, b, k, u, v) => {
    const [y, r, d] = pants[k]
    const x = r * a * (boss ? 1.26 : female ? 0.94 : 1)
    const z = b * d * (boss ? 1.187 : female ? 0.887 : 1)
    const paired = i === 2 || i === 6 || i === 7
    const tx = paired
      ? (lx + rx) * 0.5 + a * r * (i === 7 ? 474 : 386)
      : lx + a * w * 0.81
    const ty = y0 + 11 + (0.997 - y) * (i === 2 ? 349 : 266)
    const tex =
      i === 1 ? atlas(i, 541 + 58 * a, 471 + v * 96) : atlas(i, tx, ty)
    g.point(x, y, z, PELVIS, tex, 0.917)
  })
  const neck = boss ? 0.078 : female ? 0.049 : 0.057
  const under = [
    [1.603, 0.68, HEAD],
    [1.551, 0.86, weighted(NECK, HEAD, 0.745)],
    [1.502, 0.92, NECK],
    [1.456, 1.03, weighted(SPINE, NECK, 0.32)],
    [1.419, 1.29, SPINE],
    [1.392, 1.46, SPINE],
  ]
  g.loft(g.high ? 11 : g.far ? 5 : 6, under.length, (a, b, k, u, v) => {
    const [y, w, bone] = under[k]
    g.point(
      a * neck * w,
      y,
      neck * w * b - 0.013,
      bone,
      [117 + a * 77, 1640 + v * 275],
      0.91,
      SKIN,
    )
  })
  if (!g.far && (i === 0 || i === 1 || i === 4 || i === 7 || boss)) lapels(g, i)
  if (i === 1) {
    if (!g.far) {
      const neckY = [
        [1.487, 0.049, 0.038],
        [1.457, 0.054, 0.056],
        [1.421, 0.053, 0.084],
        [1.397, 0.047, 0.101],
        [1.368, 0.031, 0.111],
        [1.338, 0.014, 0.117],
        [1.322, 0.001, 0.117],
      ]
      g.strip(10, neckY.length - 1, (u, v, j, r) => {
        const [y, width, depth] = neckY[r]
        const a = u * 2 - 1
        const tint = [0.89, 0.869, 0.842]
        g.point(
          width * a,
          y,
          depth - 0.015 * a * a,
          weighted(SPINE, NECK, smooth(1.411, 1.497, y)),
          [121 + a * 67, 1689 + 171 * v],
          tint,
          SKIN,
        )
      })
    }
    sash(g)
    if (g.high) charm(g)
  }
}
function lapels(g, i) {
  const kimono = i === 1 || i === 0 || i === 8
  const [cx, ty, by, tw] = cuts[i][0]
  // Left-over-right summer collar with a separate cotton lining.
  for (const s of [-1, 1]) {
    const close = kimono ? s > 0 : 0.0
    const fold = [
      [0.049, 1.456, -0.038],
      [0.066, 1.454, 0.022],
      [0.067, 1.419, 0.082],
      [0.054, 1.391, 0.099],
      [0.036, 1.345, 0.116],
      [kimono ? 0.011 : 0.074, 1.298, 0.12],
      [
        kimono ? (close ? -0.013 : 0.0) : 0.077,
        kimono ? (close ? 1.251 : 1.288) : 1.197,
        0.119,
      ],
      [
        kimono ? (close ? -0.068 : 0.0) : 0.082,
        kimono ? (close ? 1.138 : 1.269) : 1.164,
        0.112,
      ],
    ]
    g.strip(
      g.high ? 6 : 3,
      fold.length - 1,
      (u, v, j, r) => {
        const [x, y, z] = fold[r]
        const w = i === 1 ? 0.051 : kimono ? 0.037 : i === 4 ? 0.054 : 0.039
        const ridge = 0.005 * sin(u * PI)
        const extra = i === 8 ? 0.019 : i === 1 ? 0.006 : 0.002
        const X = s * (x + w * (u - 0.5)),
          Y = y + (u - 0.5) * 0.018
        const tex = atlas(
          i,
          cx + s * (0.31 + 0.19 * u) * tw,
          mix(ty + 0.15 * (by - ty), by - 25, v),
        )
        const cloth = i === 4 ? [1.22, 1.02, 0.88] : 1.121
        const tint = i === 7 ? colors.black : cloth
        g.point(
          X,
          Y,
          z + ridge + extra + (close ? 0.004 : 0),
          weighted(PELVIS, SPINE, smooth(1.012, 1.217, y)),
          i === 7
            ? white
            : i === 1
              ? chrysanthemum(
                  s > 0 ? 0.507 + 0.076 * u : 0.193 + 0.071 * u,
                  0.038 + 0.471 * v,
                )
              : tex,
          tint,
          i === 1 ? 8 : 0,
        )
      },
      s < 0,
    )
    if (g.high && kimono)
      g.wire(
        SPINE,
        fold.map(([x, y, z], j) => [
          s * (x - (i === 1 ? 0.024 : 0.017)),
          y - 0.008,
          z + (i === 8 ? 0.025 : close ? 0.009 : 0.004),
          j === fold.length - 1 ? 0.0005 : 0.0021,
          weighted(PELVIS, SPINE, smooth(1.012, 1.217, y)),
        ]),
        i === 1 ? colors.light : colors.black,
        CLOTH,
        4,
      )
  }
}

// The top of a smock follows the spine and the free hem chooses a leg
// on either side, crossing the centre on a short gradient of weights.
function skirt(g, i) {
  const long = i === 1,
    boss = i === 8,
    apron = i === 0 || i === 3 || boss,
    happi = i === 7
  if (!long && !apron && !happi) return
  const wx = boss ? 0.232 : i === 1 ? 0.175 : happi ? 0.19 : 0.18
  const hem = long
    ? 0.165
    : i === 0
      ? 0.402
      : i === 3
        ? 0.521
        : boss
          ? 0.361
          : 0.686
  const ty = long ? 457 : i === 0 ? 459 : i === 3 ? 424 : boss ? 641 : 474
  const by = long ? 939 : i === 0 ? 825 : i === 3 ? 695 : boss ? 1067 : 607
  const x0 = long ? 543 : i === 0 ? 188 : i === 3 ? 1275 : boss ? 321 : 1263
  const tw = long ? 79 : i === 0 ? 109 : i === 3 ? 105 : boss ? 96 : 116
  const n = g.high ? 34 : g.far ? 8 : 12,
    m = g.high ? 11 : g.far ? 3 : 4
  const f = apron ? 1.48 : PI
  g.strip(n, m, (u, t, j, r) => {
    const a = sin((u * 2 - 1) * f),
      b = cos((u * 2 - 1) * f)
    const edge = r === m
    const y = mix(1.035, hem, t)
    const fold =
      0.006 * sin(44 * u + 2 * t) +
      0.004 * cos(73 * u - t * 2.6) +
      (long ? templeFold(u * 4 * PI, t) : 0)
    const torn =
      edge && g.high
        ? 0.022 * abs(sin(88 * u) * cos(21 * u + i)) +
          0.016 * (sin(85 * u) > 0.43 ? 1 : 0)
        : 0
    const x = a * (wx * (0.952 + t * 0.129) + fold)
    const zb = apron ? b : b * (1.48 - 0.48 * b * b)
    const z =
      zb * ((boss ? 0.164 : 0.124) + t * (long ? 0.037 : 0.042) + fold) + 0.009
    let bone = PELVIS
    const l = leg(-1),
      rgt = leg(1)
    if (y < 0.91) {
      const r = smooth(0.91, 0.642, y)
      bone = weighted(PELVIS, leg(a < 0 ? -1 : 1), r)
      if (y < 0.73 && abs(a) < 0.38)
        bone = weighted(l, rgt, smooth(-0.38, 0.38, a))
      if (y < 0.526) {
        const low = smooth(0.568, 0.39, y)
        bone = weighted(leg(a < 0 ? -1 : 1), leg(a < 0 ? -1 : 1) + 1, low)
        if (abs(a) < 0.52)
          bone = weighted(l + 1, rgt + 1, smooth(-0.52, 0.52, a))
      }
    }
    const tex = long
      ? chrysanthemum(0.015 + 0.969 * u, 0.017 + t * 0.963)
      : atlas(i, x0 + a * tw * (0.85 + t * 0.12), mix(ty, by, t))
    g.point(x, y - torn, z, bone, tex, 1.12 + fold * (long ? 14 : 8), 8)
  })
  if (g.high && apron) {
    for (let n = 0; n < 8; n++) {
      const x = sin(n * 74.412) * 0.87 * wx,
        a = x / wx,
        z = 0.011 + sqrt(1 - a * a) * 0.146
      const b = leg(a < 0 ? -1 : 1)
      g.wire(
        b,
        [
          [x, hem + 0.035, z, 0.009],
          [x + 0.012, hem - 0.021, z + 0.001, 0.006],
          [x + 0.006, hem - 0.051 - abs(0.03 * sin(n * 7)), z - 0.005, 0.0005],
        ],
        1,
        8,
        4,
        () => atlas(i, x0 + a * tw * 0.9, by - 8),
      )
    }
  }
}
function trousers(g, i, s) {
  const [, , trouser, shoe, ,] = cuts[i]
  const [lx, rx, y0, y1, w] = trouser
  const boss = i === 8,
    boots = boss || i === 2 || i === 4,
    short = i === 7
  const [cx, fx] = s < 0 ? [lx, shoe[0]] : [rx, shoe[1]]
  const L = leg(s),
    foot = L + 2
  const wide =
    i === 0
      ? 1.09
      : i === 1 || i === 5
        ? 0.82
        : i === 3
          ? 0.905
          : boss
            ? 1.29
            : 1
  const rows = [
    [0.921, 0.085, 0.097, 0],
    [0.832, 0.094, 0.099, 0],
    [0.724, 0.088, 0.098, 0],
    [0.557, 0.075, 0.082, 0.097],
    [0.508, 0.074, 0.083, 0.241],
    [0.478, 0.079, 0.081, 0.49],
    [0.438, 0.069, 0.077, 0.815],
    [0.411, 0.076, 0.077, 0.96],
    [0.363, 0.071, 0.076, 1],
    [0.302, 0.072, 0.074, 1],
    [0.265, 0.069, 0.068, 1],
    [0.22, 0.061, 0.063, 1],
    [0.197, 0.062, 0.063, 1],
    [0.156, 0.053, 0.059, 1],
    [0.121, 0.061, 0.061, 1],
    [0.104, 0.051, 0.058, 1],
    [0.073, 0.051, 0.053, 1],
  ]
  const stations = g.high
    ? rows
    : g.far
      ? [0, 2, 5, 9, 16].map((k) => rows[k])
      : [0, 1, 3, 5, 6, 8, 11, 14, 16].map((k) => rows[k])
  g.loft(
    g.high ? 11 : g.far ? 5 : 6,
    stations.length,
    (a, b, r, u, v, j, t) => {
      let [y, wr, dr, k] = stations[r]
      const boot = boots && y < 0.302,
        bare = short && y < 0.429
      const taper = bare ? 0.77 : 1
      const cuff = g.high
        ? 0.0036 * (cos(14 * y + 4 * t) + 0.66 * sin(67 * y + 3 * t))
        : 0
      const x =
        s * (0.096 - 0.011 * smooth(0.71, 0.917, y)) +
        a * (wr * wide * taper + cuff)
      const z = b * (dr * wide * taper + cuff) + 0.008
      const baseY = short ? 0.45 : boots ? 0.3 : 0.097
      const Y = mix(
        y0 + 14,
        y1 - 15,
        Math.min(1, (0.926 - y) / (0.926 - baseY)),
      )
      const tex = atlas(i, cx + w * a * 0.77, Y)
      const style = boots
        ? atlas(
            i,
            fx + 19 * a,
            mix(shoe[2] + 11, shoe[3] - 22, smooth(0.31, 0.092, y)),
          )
        : [145 + 74 * a, 1728 + 121 * b]
      const tint = bare && y < 0.197 ? [1.46, 1.36, 1.263] : 1.085 + cuff * 9
      g.point(
        x,
        y,
        z,
        weighted(L, L + 1, k),
        tex,
        tint,
        bare ? SKIN : boot ? STEEL : CLOTH,
        [...style, bare || boot ? 1 : 0],
      )
    },
  )
  const sole = i === 1 ? 0.013 : 0.023
  const slices = [
    [0.139, 0.039, 0.058, 0.0],
    [0.089, 0.052, 0.087, 0.026],
    [0.064, 0.055, 0.131, 0.058],
    [sole + 0.008, 0.057, 0.136, 0.062],
    [sole, 0.059, 0.135, 0.061],
    [0.005, 0.058, 0.134, 0.061],
    [0.002, 0.008, 0.004, 0.061],
  ]
  const shoeRows = g.high
    ? slices
    : [slices[0], slices[2], slices[4], slices[6]]
  g.loft(g.high ? 11 : g.far ? 5 : 6, shoeRows.length, (a, b, k, u, v) => {
    const [y, w, d, z] = shoeRows[k]
    const tx = fx + a * (i === 1 ? 13 : 25),
      ty = shoe[3] - 9 - (1 - v) * (i === 1 ? 23 : 37)
    const tex = atlas(i, tx, ty)
    const bottom = y <= sole
    g.point(
      s * 0.096 + a * w * (boss ? 1.21 : 1),
      y,
      z + b * d,
      foot,
      tex,
      bottom ? 0.16 : 1.057,
      STEEL,
    )
  })
  if (g.high && boots) {
    for (const y of [0.274, 0.163])
      g.loft(12, 2, (a, b, r) => {
        const w = (y > 0.2 ? 0.079 : 0.069) * wide
        g.point(
          s * 0.096 + a * w,
          y - r * 0.009,
          w * b + 0.009,
          L + 1,
          white,
          steel,
          STEEL,
        )
      })
  }
}

function sleeves(g, i, s) {
  const [cx, cy, tx, ty, w] = cuts[i][1],
    scale = cuts[i][4]
  const boss = i === 8,
    short = i === 3 || i === 5 || i === 6
  const end = i === 1 ? 1.014 : short ? 1.171 : i === 7 ? 1.035 : 1.104
  const A = arm(s),
    R = A + 1,
    W = A + 2
  const x = s * 0.183
  const center =
    s * (i === 1 || i === 3 || i === 5 ? 0.163 : i === 8 ? 0.202 : 0.175)
  const t = scale * (i === 1 ? 1.03 : 0.91)
  const sleeve = [
    [1.422, 0.007, 0],
    [1.408, 0.036, 0.06],
    [1.389, 0.059, 0.122],
    [1.351, 0.071, 0.231],
    [1.319, 0.072, 0.304],
    [mix(1.31, end, 0.39), 0.071, 0.518],
    [mix(1.31, end, 0.681), 0.074, 0.693],
    [end + 0.051, 0.067, 0.799],
    [end + 0.036, 0.069, 0.832],
    [end + 0.025, 0.073, 0.897],
    [end, 0.071, 0.969],
    [end - 0.004, 0.053, 0.952],
  ]
  const armRows = g.high
    ? sleeve
    : g.far
      ? [sleeve[0], sleeve[3], sleeve[10]]
      : [0, 2, 3, 5, 7, 9, 11].map((k) => sleeve[k])
  g.loft(
    g.high ? 14 : g.far ? 5 : 7,
    armRows.length,
    (a, b, k, u, v, j, ang) => {
      const [y, d, p] = armRows[k]
      const fold = g.high
        ? 0.0041 * (cos(5 * ang + sin(y * 24)) - 0.43 * cos(11 * ang - y * 36))
        : 0
      const rr = t * d + fold
      const inset = i === 1 ? 0.018 : 0.012
      const X = center + a * rr - s * inset * smooth(1.342, 1.421, y)
      const Z = rr * 1.098 * b - 0.008 * smooth(1.309, 1.418, y)
      const texture =
        i === 1
          ? chrysanthemum(
              (s < 0 ? 0.055 : 0.546) + u * 0.402,
              0.075 + 0.751 * p,
            )
          : atlas(
              i,
              mix(cx, tx, p) + w * (a * 0.647 + 0.184),
              mix(cy + 13, ty - 8, p),
            )
      const bone =
        y > 1.315
          ? weighted(SPINE, A, smooth(1.429, 1.319, y))
          : weighted(A, R, smooth(1.162, 1.067, y) * 0.72)
      g.point(X, y, Z, bone, texture, 1.067 + 16 * fold, i === 1 ? 8 : 0)
    },
  )
  if (!g.far) {
    // Armpit gusset under the weighted sleeve when the arm is raised.
    g.ball(
      A,
      [center, 1.359, 0.001],
      [0.056 * t, 0.058, 0.055 * t],
      (x, y) =>
        i === 1
          ? chrysanthemum(0.42 + x * 0.1, 0.23 - y * 0.075)
          : atlas(i, cx + x * 16, cy + 29 - y * 18),
      0.923,
      CLOTH,
      g.high ? 7 : 4,
      g.high ? 4 : 3,
    )
    if (i === 1 || i === 7) hangingSleeve(g, s, center, A, i)
  }
  // One continuous surface from elbow through the bent wrist onto the
  // palm. Both joints share rings, keeping tendons intact during a reach.
  const limb = [
    [1.221, 0.053, 0.056, A],
    [1.134, 0.047, 0.049, A],
    [1.093, 0.047, 0.051, weighted(A, R, 0.328)],
    [1.068, 0.049, 0.05, weighted(A, R, 0.7)],
    [1.041, 0.052, 0.054, R],
    [0.993, 0.047, 0.051, R],
    [0.937, 0.038, 0.042, R],
    [0.897, 0.032, 0.036, R],
    [0.868, 0.028, 0.032, weighted(R, W, 0.098)],
    [0.848, 0.029, 0.033, weighted(R, W, 0.387)],
    [0.829, 0.03, 0.034, weighted(R, W, 0.671)],
    [0.808, 0.028, 0.041, W],
    [0.786, 0.025, 0.043, W],
    [0.766, 0.02, 0.041, W],
    [0.753, 0.017, 0.038, W],
    [0.741, 0.011, 0.033, weighted(W, W + 1, 0.189)],
  ]
  const rows = g.high
    ? limb
    : g.far
      ? [limb[0], limb[2], limb[8], [0.672, 0.02, 0.032, W]]
      : [0, 2, 4, 7, 9, 11, 14, 15].map((k) => limb[k])
  g.loft(g.high ? 11 : g.far ? 5 : 6, rows.length, (a, b, r, u, v) => {
    const [y, w, d, k] = rows[r]
    const width = mix(scale, Math.min(scale, 1.132), smooth(0.942, 0.814, y))
    const X = mix(center, s * 0.183, smooth(1.11, 0.852, y)) + a * w * width
    const tendon = 0.0014 * cos(17 * u + 4 * v) * smooth(0.988, 0.733, y)
    const skin = [133 + 83 * a + s * 46, 1612 + v * 375]
    g.point(X + a * tendon, y, b * d * width, k, skin, skinTint, SKIN)
  })
  if (g.far) return
  const finger = W + 1
  // Pairs of radial and ulnar tendons, separate finger tips and flexor.
  for (let n = 0; n < 4; n++) {
    if (!g.high && (n === 1 || n === 2)) continue
    const z = (n - 1.5) * 0.018 * min(scale, 1.132),
      tip = 0.682 + [0.017, 0.005, 0, 0.006][n]
    const w = min(scale, 1.12) * (g.high ? 0.0099 : 0.019)
    const dx = x - s * (0.003 + 0.002 * abs(n - 1))
    g.wire(
      finger,
      [
        [x, 0.763, z, w, W],
        [x, 0.741, z * 1.11, w, weighted(W, finger, 0.51)],
        [dx, 0.716, z * 1.136, w * 0.931],
        [dx - s * 0.009, tip + 0.012, z * 1.204, w * 0.778],
        [dx - s * 0.018, tip, z * 1.222, w * 0.69],
        [dx - s * 0.024, tip - 0.003, z * 1.222, 0.001],
      ],
      skinTint,
      SKIN,
      g.high ? 6 : 4,
      skinMap,
    )
    if (g.high)
      g.wire(
        W,
        [
          [x + s * 0.024, 0.817, z * 0.7, 0.001],
          [x + s * 0.024, 0.786, z, 0.002],
          [x + s * 0.016, 0.755, z, 0.001],
        ],
        paint,
        SKIN,
        3,
        skinMap,
      )
  }
  g.wire(
    W,
    [
      [x, 0.808, 0.023, 0.017],
      [x - s * 0.015, 0.79, 0.037, 0.017],
      [x - s * 0.027, 0.766, 0.049, 0.014],
      [x - s * 0.034, 0.741, 0.055, 0.01],
      [x - s * 0.039, 0.736, 0.05, 0.002],
    ],
    skinTint,
    SKIN,
    g.high ? 6 : 4,
    skinMap,
  )
}
function hangingSleeve(g, s, x, A, i) {
  // Small furisode-style drop at the back of the cuff.
  const long = i === 1
  const d = long ? 0.176 : 0.098
  g.loft(g.high ? 12 : 6, g.high ? 6 : 4, (a, b, r, u, v) => {
    const dx = (long ? 0.069 : 0.063) * a * sin(0.6 + v * 2.052)
    const fv = v * 0.9 + 0.08
    const tex = long
      ? chrysanthemum((s < 0 ? 0.134 : 0.67) + u * 0.236, 0.541 + 0.448 * fv)
      : atlas(i, 1109 + 23 * a, 384 + 69 * fv)
    const z = -0.027 + 0.056 * b - 0.039 * v + 0.011 * sin(4 * u * PI)
    const y = mix(1.117, 1.015 - d, v) + 0.024 * b
    const link = weighted(A, A + 1, smooth(1.142, 1.037, y) * 0.445)
    g.point(
      x + s * dx,
      y,
      z,
      link,
      tex,
      1.01 + 0.107 * sin(6 * PI * u),
      long ? 8 : 0,
    )
  })
}
function bellRig(g) {
  // Ribbons and the yoke each swing about the same brace on the spine.
  g.wire(
    SPINE,
    [
      [-0.16, 1.174, -0.111, 0.013],
      [-0.164, 1.493, -0.163, 0.012],
      [0.165, 1.493, -0.163, 0.012],
      [0.159, 1.174, -0.111, 0.012],
    ],
    colors.black,
    STEEL,
  )
  for (let i = -2; i <= 2; i++) {
    const x = 0.081 * i,
      y = 1.404 - 0.027 * abs(i)
    g.wire(
      BELL,
      [
        [x, 1.49, -0.163, 0.0029],
        [x, y - 0.19, -0.163, 0.002],
      ],
      colors.brass,
      STEEL,
      3,
    )
    const rows = [
      [0.024, 0.006],
      [0.021, 0.019],
      [0.012, 0.031],
      [-0.014, 0.033],
      [-0.033, 0.034],
      [-0.036, 0.027],
    ]
    g.loft(g.high ? 12 : 6, rows.length, (a, b, k) => {
      const [dy, w] = rows[k]
      const glaze = k === 3 || k === 0 ? colors.cobalt : colors.paper
      g.point(x + w * a, y + dy, -0.163 + w * b, BELL, white, glaze, GLAZE)
    })
    g.strip(2, 5, (u, v) => {
      g.point(
        x + (u - 0.5) * 0.03,
        y - 0.066 - 0.145 * v,
        -0.163 - 0.03 * sin(v * 4 + i),
        BELL,
        white,
        i % 2 ? colors.wine : colors.paper,
        GLAZE,
      )
    })
  }
}
function trimmings(g, i) {
  if (i === 5) {
    // Chipped compact camera slung around the tourist's neck.
    for (const s of [-1, 1]) {
      g.wire(
        SPINE,
        [
          [s * 0.064, 1.451, -0.043, 0.008],
          [s * 0.091, 1.404, 0.073, 0.01],
          [s * 0.082, 1.317, 0.118, 0.01],
          [s * 0.067, 1.142, 0.133, 0.009],
        ],
        colors.black,
      )
    }
    g.ball(
      SPINE,
      [0, 1.121, 0.136],
      [0.088, 0.056, 0.034],
      (a, b) => atlas(i, 552 + a * 43, 459 - b * 36),
      1,
      STEEL,
    )
    g.wire(
      SPINE,
      [
        [0, 1.121, 0.147, 0.047],
        [0, 1.121, 0.172, 0.046],
        [0, 1.121, 0.183, 0.035],
        [0, 1.121, 0.181, 0.002],
      ],
      steel,
      STEEL,
      11,
    )
    g.ball(
      SPINE,
      [0, 1.121, 0.181],
      [0.029, 0.029, 0.008],
      white,
      colors.indigo,
      GLAZE,
    )
  }
  if (i === 6 || i === 2 || i === 8) {
    const boss = i === 8,
      ws = boss ? 1.285 : 1
    for (let n = 0; n < (boss ? 4 : 1); n++) {
      const y = 0.997 + n * 0.015
      g.loft(18, 4, (a, b, k, u, v, j, t) => {
        const w = (k === 0 || k === 3 ? 1 : 1.044) * ws
        const z = b * 0.117 * w + 0.009
        const texture = boss ? atlas(i, 316 + a * 88, 611 + v * 29) : white
        g.point(
          a * 0.171 * w,
          y - v * (boss ? 0.028 : 0.049) + (boss ? 0.013 * sin(3 * t + n) : 0),
          z,
          PELVIS,
          texture,
          boss ? 1.07 : colors.black,
          STEEL,
        )
      })
    }
    if (boss) return
    for (const s of [-1, 1]) {
      g.ball(
        PELVIS,
        [s * 0.159, 0.934, 0.074],
        [0.047, 0.071, 0.048],
        (a, b) =>
          atlas(
            i,
            i === 6 ? 827 + a * 33 : 827 + a * 21,
            i === 6 ? 465 + b * 16 : 505 + b * 22,
          ),
        1,
        STEEL,
      )
    }
    g.ball(
      PELVIS,
      [0, 0.981, 0.131],
      [0.038, 0.024, 0.008],
      white,
      i === 2 ? colors.brass : steel,
      STEEL,
    )
  }
}
// Kiln shards curve around the underlying vambrace. The four open
// shearing edges form a broken profile; the polished glaze is chipped to
// the brown clay body on the exposed rim.
function shard(g, A, s, x, y, z, theta, width, height, cant, n) {
  const axis = sin(theta),
    forward = cos(theta)
  const seed = n * 17.316
  function point(t, v, thickness = 0) {
    const clamp = smooth(0, 0.136, v) * 0.18 + 0.82
    const spread = width * (1 - v * 0.26) * clamp
    const dx = spread * t,
      dy =
        height * (v - 0.44) -
        0.017 * t * t +
        0.012 * sin(seed + t * 3.57) * smooth(0.83, 0.991, v)
    const lift = 0.011 * (1 - t * t) + cant * v + thickness
    return [
      x + s * (dx * forward + lift * axis),
      y + dy,
      z + lift * forward - dx * axis,
    ]
  }
  g.strip(5, 4, (u, v) => {
    const tex = [
      618 + (0.226 + 0.17 * sin(seed) + u * 0.467) * 315,
      1600 + v * 202,
    ]
    const p = point(u * 2 - 1, v)
    g.point(p[0], p[1], p[2], A, tex, 1.04 - 0.15 * sin(v * 2 * PI), GLAZE)
  })
  const broken = []
  for (let i = 0; i <= 5; i++)
    broken.push([...point(i * 0.4 - 1, 1, 0.0017), 0.0028])
  g.wire(A, broken, [0.439, 0.387, 0.277], STEEL, 3)
  // A crack splits around a flaw and continues across the rim.
  const path = []
  for (let i = 0; i <= 5; i++)
    path.push([
      ...point(0.31 * sin(23 * i + seed), i * 0.2, 0.0039),
      i === 0 ? 0.001 : 0.00253,
    ])
  g.wire(A, path, [0.074, 0.476, 0.895], BLUE, 3)
}
function armor(g) {
  for (const s of [-1, 1]) {
    const A = arm(s)
    g.ball(
      A,
      [s * 0.218, 1.376, -0.002],
      [0.136, 0.121, 0.141],
      white,
      colors.indigo,
      GLAZE,
      14,
      9,
    )
    g.ball(
      A + 1,
      [s * 0.183, 0.941, 0.002],
      [0.08, 0.133, 0.093],
      porcelain,
      0.89,
      GLAZE,
      12,
      8,
    )
    for (let n = 0; n < 10; n++) {
      const a = (n / 10) * 2 * PI
      const x = s * (0.237 + 0.098 * sin(a)),
        z = 0.118 * cos(a)
      const h = 1.393 + 0.034 * cos(3 * a + 0.43) + 0.006 * s
      shard(
        g,
        A,
        s,
        x,
        h,
        z,
        a,
        0.061,
        0.157 + 0.062 * cos(7 * a + 0.353 * s),
        0.038 + 0.023 * sin(n),
        n,
      )
    }
    for (let n = 0; n < 4; n++) {
      const a = -0.41 + n * 0.71
      shard(
        g,
        A + 1,
        s,
        s * (0.183 + 0.067 * sin(a)),
        0.937 + 0.014 * sin(n * 5),
        0.077 * cos(a),
        a,
        0.046,
        0.168 + 0.018 * sin(n * 13),
        0.021,
        n + s,
      )
    }
    // Cord binding each bracer to the potter's rolled sleeve.
    for (const y of [1.019, 0.864])
      g.loft(16, 4, (a, b, k, u, v) => {
        const w = (y > 0.99 ? 0.087 : 0.071) + 0.004 * sin(v * PI)
        g.point(
          s * 0.183 + a * w,
          y - 0.013 * v + 0.006 * b,
          b * w * 1.05,
          A + 1,
          white,
          colors.black,
          STEEL,
        )
      })
    g.wire(
      SPINE,
      [
        [s * 0.148, 1.403, 0.068, 0.012],
        [s * 0.117, 1.315, 0.115, 0.018],
        [0, 1.174, 0.131, 0.014],
      ],
      colors.black,
      STEEL,
    )
    g.wire(
      SPINE,
      [
        [s * 0.162, 1.405, 0.074, 0.006],
        [s * 0.121, 1.315, 0.132, 0.008],
        [0, 1.174, 0.149, 0.007],
      ],
      colors.brass,
      STEEL,
    )
    if (g.high)
      for (let j = 0; j < 4; j++) {
        const z = (j - 1.5) * 0.023
        g.wire(
          A + 3,
          [
            [s * 0.186, 0.743, z, 0.013],
            [s * 0.181, 0.688, z * 1.34, 0.014],
            [s * 0.145, 0.657, z * 1.33, 0.001],
          ],
          1,
          GLAZE,
          6,
          glazeMap,
        )
      }
  }
  // The circular tablet has the same three fans as the edict on the gate.
  // Author it as a convex plate so it projects a real, moving silhouette.
  const rings = [
    [0.0001, 0.204],
    [0.062, 0.199],
    [0.119, 0.185],
    [0.123, 0.183],
    [0.129, 0.171],
    [0.128, 0.143],
    [0.104, 0.114],
  ]
  const y = 1.225
  g.loft(g.high ? 40 : 20, rings.length, (a, b, k) => {
    const [d, z] = rings[k],
      x = -a * d,
      dy = b * d
    g.point(x, y + dy, z, SPINE, [1904 + 939 * x, 1898 - 939 * dy], 1, SEAL)
  })
  for (let j = 0; j < (g.high ? 19 : 10); j++) {
    const t = j * 2.4,
      r1 = 0.126,
      r2 = 0.112 - 0.052 * abs(sin(6 * t))
    g.wire(
      SPINE,
      [
        [sin(t) * r1, y + cos(t) * r1, 0.18, 0.0025],
        [sin(t - 0.044) * 0.112, y + cos(t - 0.044) * 0.112, 0.192, 0.0013],
        [sin(t + 0.036) * 0.101, y + cos(t + 0.036) * 0.101, 0.195, 0.002],
        [sin(t - 0.049) * r2, y + cos(t - 0.049) * r2, 0.202, 0.00035],
      ],
      [0.079, 0.473, 0.891],
      BLUE,
      3,
    )
  }
}
export function chimeFrame(level) {
  const g = builder(level)
  bellRig(g)
  return g.geometry()
}
export function costume(i, level) {
  const g = builder(level)
  torso(g, i)
  skirt(g, i)
  for (const s of [-1, 1]) {
    trousers(g, i, s)
    sleeves(g, i, s)
  }
  if (g.high || (g.level === 1 && i === 5)) trimmings(g, i)
  if (i === 8) armor(g)
  return g.geometry()
}
