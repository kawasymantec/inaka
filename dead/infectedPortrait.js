import {
  HEAD,
  JAW,
  HAIR,
  SKIN,
  EYE,
  GLAZE,
  STEEL,
  PI,
  sin,
  cos,
  min,
  max,
  abs,
  mix,
  smooth,
  weighted,
  white,
  colors,
  atlas,
  builder,
} from './infectedGeometry.js'

// Each role has a matched frontal, profile and rear study, all with the
// same lighting. Bounds are in the artist's coordinate system, pre-pack.
const studies = [
  [0, 218, -4, 379, 663, -5, 366, 1056, 51, 170, 237, 298, 43, 110],
  [0, 222, 411, 774, 647, 412, 764, 1055, 52, 579, 646, 704, 39, 106],
  [0, 224, 825, 1216, 693, 824, 1201, 1052, 51, 1015, 1077, 1135, 44, 111],
  [1, 212, -14, 355, 647, -11, 353, 1054, 49, 174, 232, 291, 38, 108],
  [1, 220, 413, 786, 676, 412, 777, 1058, 50, 586, 652, 710, 42, 112],
  [1, 220, 832, 1203, 677, 829, 1195, 1058, 54, 1009, 1087, 1134, 40, 109],
  [2, 878, -38, 393, 926, 460, 875, 872, 52, 194, 257, 307, 46, 125],
]
const { exp } = Math
const dent = (x, y) => exp(-x * x - y * y)
function chart(i, x, y) {
  return i === 2
    ? atlas(8, x, y)
    : [i * 1024 + x * (1024 / 1254), y * (1024 / 1254)]
}
const crown = 1.718,
  chin = 1.472
const shell = [
  // height from crown, temple radius, front depth, rear depth
  [0, 0.0003, 0.002, 0.002],
  [0.035, 0.043, 0.054, 0.05],
  [0.114, 0.068, 0.08, 0.084],
  [0.219, 0.081, 0.092, 0.098],
  [0.324, 0.083, 0.096, 0.104],
  [0.41, 0.082, 0.096, 0.102],
  [0.487, 0.079, 0.094, 0.096],
  [0.564, 0.078, 0.093, 0.085],
  [0.625, 0.075, 0.091, 0.071],
  [0.704, 0.071, 0.094, 0.053],
  [0.762, 0.066, 0.096, 0.035],
  [0.821, 0.063, 0.093, 0.018],
  [0.893, 0.058, 0.092, -0.001],
  [0.965, 0.036, 0.089, -0.044],
  [1, 0.003, 0.07, -0.067],
]
function skull(t) {
  for (let k = 1; k < shell.length; k++) {
    const [x, a, b, c] = shell[k - 1],
      [y, d, e, f] = shell[k]
    if (t <= y)
      return [
        mix(a, d, (t - x) / (y - x)),
        mix(b, e, (t - x) / (y - x)),
        mix(c, f, (t - x) / (y - x)),
      ]
  }
  return [0.001, 0.07, -0.067]
}

function sculptFace(g, style) {
  const [
    sheet,
    cx,
    top,
    bottom,
    ear,
    sideTop,
    sideChin,
    back,
    spacing,
    eye,
    nose,
    mouth,
    lipRadius,
    width,
  ] = studies[style]
  const boss = style === 6,
    female = style === 1 || style === 3 || style === 5
  const h = bottom - top
  const yEye = (eye - top) / h,
    yLip = (mouth - top) / h,
    yTip = (nose - top) / h
  const widthScale = boss ? 1.17 : female ? 0.955 : 1
  const mx = 0.076 * widthScale
  const xEye = (spacing * mx) / width,
    xLip = (lipRadius * mx) / width
  const modelY = (t) => mix(crown, chin, t)
  const rowAt = (t) =>
    Math.min(
      bottom - 4,
      Math.max(sheet === 2 ? 3 : 2 + 418 * (style % 3), top + h * t),
    )
  const front = (x, t) => chart(sheet, cx + (x * width) / mx, rowAt(t))
  function relief(x, t) {
    const dx = abs(x) - xEye
    return (
      -0.0088 * dent(dx / 0.02, (t - yEye) / 0.053) + // orbital depression
      0.0077 * dent(dx / 0.027, (t - yEye + 0.077) / 0.051) +
      0.0052 * dent((dx - 0.012) / 0.021, (t - yEye - 0.106) / 0.075) -
      0.0062 * dent((dx - 0.014) / 0.021, (t - yLip + 0.022) / 0.095) +
      0.0135 * dent(x / 0.0118, (t - yTip + 0.101) / 0.136) + // bridge
      0.0152 * dent(x / 0.0145, (t - yTip + 0.029) / 0.047) +
      0.0063 * dent((abs(x) - 0.012) / 0.009, (t - yTip + 0.009) / 0.029) +
      0.004 * dent(x / 0.022, (t - yLip + 0.013) / 0.023) +
      0.005 * dent(x / 0.027, (t - yLip - 0.026) / 0.025) -
      0.0037 * dent(x / 0.027, (t - yLip) / 0.014) -
      0.003 * dent(x / 0.024, (t - yLip - 0.071) / 0.028)
    )
  }
  function jaw(x, z, k = 1) {
    return weighted(
      HEAD,
      JAW,
      k * smooth(0.019, 0.074, z) * smooth(xLip + 0.016, xLip - 0.003, abs(x)),
    )
  }
  function surface(a, b, t, lower) {
    const [w, f, r] = skull(t)
    const x = a * w * widthScale
    const z =
      (f - r) * 0.5 +
      (r + f) * 0.5 * b +
      (b > 0.35 ? relief(x, t) * smooth(0.35, 0.65, b) : 0)
    const joint = lower ? jaw(x, z) : HEAD
    const tz = sheet === 2 ? 0.087 : 0.099
    const sideX = Math.min(
      ear + (sheet === 2 ? 118 : 153),
      Math.max(
        ear - (sheet === 2 ? 197 : 220),
        ear - (z / tz) * (sheet === 2 ? 151 : 159),
      ),
    )
    const sideY = Math.max(
      sheet === 2 ? 487 : 3 + 418 * (style % 3),
      mix(sideTop, sideChin, t),
    )
    const rearX = back - (x * 1570) / widthScale
    const rearY = sheet === 2 ? mix(965, 1331, t) : sideY
    const proj = b < 0 ? chart(sheet, rearX, rearY) : front(x, t)
    const alt = chart(sheet, sideX, sideY)
    const cross = b < 0 ? smooth(0.86, 0.52, -b) : smooth(0.614, 0.29, b)
    const hairline = female ? 0.277 : style === 4 ? 0.196 : 0.24
    const topT =
      hairline + smooth(0.87, 0.046, b) * 0.18 + smooth(0.14, -0.72, b) * 0.28
    const hair = t < topT && style !== 4
    g.point(
      x,
      modelY(t),
      z,
      joint,
      proj,
      boss ? 1.26 : 1.21,
      hair ? HAIR : SKIN,
      [...alt, cross],
    )
  }
  for (const lower of [false, true]) {
    let rows
    if (g.high)
      rows = lower
        ? [
            yLip,
            yLip + 0.014,
            yLip + 0.038,
            yLip + 0.072,
            0.89,
            0.927,
            0.955,
            0.984,
            1,
          ]
        : [
            0.001,
            0.03,
            0.078,
            0.118,
            0.185,
            0.23,
            0.294,
            0.348,
            yEye - 0.068,
            yEye - 0.042,
            yEye - 0.022,
            yEye - 0.009,
            yEye,
            yEye + 0.014,
            yEye + 0.028,
            yEye + 0.055,
            yTip - 0.064,
            yTip - 0.035,
            yTip - 0.021,
            yTip - 0.01,
            yTip,
            yTip + 0.017,
            yTip + 0.051,
            yLip - 0.031,
            yLip - 0.015,
            yLip,
          ]
    else if (g.far) rows = lower ? [yLip, 0.974] : [0, 0.22, yEye, yLip]
    else
      rows = lower
        ? [yLip, 0.9, 0.97, 1]
        : [
            0,
            0.111,
            0.261,
            yEye - 0.069,
            yEye,
            yEye + 0.078,
            yTip - 0.024,
            yTip + 0.024,
            yLip,
          ]
    rows.sort((a, b) => a - b)
    // Densify the central face where detail matters most.
    g.loft(
      g.high ? 36 : g.far ? 8 : 12,
      rows.length,
      (a, b, r, u, v, j, ang) => {
        if (g.high) {
          const theta = ang - 0.47 * sin(ang)
          a = sin(theta)
          b = cos(theta)
        }
        surface(a, b, rows[r], lower)
      },
    )
  }
  const lipY = modelY(yLip)
  if (!g.far) {
    // Mucosa remains inside the parted lips. Two fixed strips of teeth are
    // attached to the maxilla and mandible rather than stretching on open.
    g.strip(12, 3, (u, v) => {
      const x = (u * 2 - 1) * xLip * 1.09,
        z = 0.085 - 0.014 * (x / 0.03) ** 2
      g.point(
        x,
        lipY + 0.011 - v * 0.022,
        z,
        jaw(x, z, v),
        [683 + u * 130, 1961],
        [0.66, 0.375, 0.38],
        SKIN,
      )
    })
    for (let i = 0; i < 2; i++) {
      g.strip(g.high ? 12 : 5, 1, (u, v) => {
        const x = (u * 2 - 1) * xLip * 0.83,
          z = 0.091 - 0.009 * (x / 0.03) ** 2
        const ty = i === 0 ? lipY + 0.004 - 0.012 * v : lipY + 0.005 - 0.012 * v
        g.point(
          x,
          ty,
          z,
          i ? jaw(x, z) : HEAD,
          [634 + u * 266, (i ? 1992 : 1894) + v * 35],
          0.811,
          SKIN,
        )
      })
    }
    for (const s of [-1, 1]) {
      const [w, f, r] = skull(yEye)
      const z =
        (f - r) * 0.5 +
        (r + f) * 0.5 * Math.sqrt(1 - (xEye / (widthScale * w)) ** 2) +
        relief(xEye, yEye)
      const eyeY = modelY(yEye)
      const eyeColor = boss ? [0.18, 0.63, 1] : [0.318, 0.393, 0.381]
      g.ball(
        HEAD,
        [s * xEye, eyeY, z - 0.0027],
        [0.0096, 0.0034, 0.0044],
        white,
        eyeColor,
        EYE,
        g.high ? 8 : 5,
        g.high ? 4 : 3,
      )
      if (g.high) {
        g.ball(
          HEAD,
          [s * xEye, eyeY, z + 0.0022],
          [0.0035, 0.0034, 0.0012],
          white,
          boss ? [0.12, 0.7, 1] : [0.124, 0.176, 0.151],
          EYE,
          7,
          4,
        )
        g.ball(
          HEAD,
          [s * xEye - 0.0012, eyeY + 0.0015, z + 0.0033],
          [0.00089, 0.00097, 0.00042],
          white,
          1,
          EYE,
          5,
          3,
        )
      }
      if (g.high && style !== 5 && style !== 3) {
        g.ball(
          HEAD,
          [s * mx, 1.565, 0.002],
          [0.016, 0.035, 0.016],
          (x, y, z) =>
            chart(
              sheet,
              ear - z * 1570,
              sideTop + (sideChin - sideTop) * 0.61 - y * 1200,
            ),
          1.04,
          SKIN,
          8,
          6,
        )
      }
    }
  }
  hair(g, style, widthScale, boss)
}
function hair(g, style, widthScale, boss) {
  const swept = style === 1,
    grey = style === 3,
    loose = grey || style === 5,
    long = loose
  const black = [0.021, 0.017, 0.014],
    silver = [0.529, 0.481, 0.451]
  const paint = (a, b, r, u, v) =>
    grey ? [1512 + u * 216, 1757 + v * 21] : [365 + u * 200, 1610 + v * 375]
  if (swept || boss) {
    const y = boss ? 1.692 : 1.585,
      z = boss ? -0.082 : -0.094
    g.ball(
      HEAD,
      [0.006, y, z],
      boss ? [0.061, 0.073, 0.066] : [0.059, 0.059, 0.052],
      (x, y, z, u, v) => paint(0, 0, 0, u, v),
      1.1,
      HAIR,
      g.high ? 12 : 7,
      g.high ? 8 : 4,
    )
    if (g.high)
      for (let i = 0; i < 5; i++) {
        const t = (i / 7) * PI + 0.233
        const path = []
        for (let j = 0; j <= 8; j++) {
          const a = j * 0.733 + 0.25 * cos(i)
          const r = 0.061 + 0.004 * cos(a * 3 + i * 0.55)
          path.push([
            r * cos(a) * cos(t) - 0.012,
            y + r * sin(a),
            z + r * cos(a) * sin(t),
            0.004 + 0.004 * sin(a) ** 2,
          ])
        }
        g.wire(HEAD, path, boss ? 0.89 : 1.01, HAIR, 5, paint)
      }
  }
  if (g.far) return
  if (style === 4) {
    for (const s of [-1, 1])
      for (let k = 0; k < (g.high ? 7 : 2); k++) {
        const z = -0.012 - k * 0.007
        g.wire(
          HEAD,
          [
            [s * 0.054, 1.674, z, 0.006],
            [s * 0.078, 1.658, z - 0.012, 0.004],
            [s * 0.089, 1.632, z - 0.021, 0.003],
            [s * 0.081, 1.611, z - 0.035, 0.0001],
          ],
          0.79,
          HAIR,
          4,
          (a, b, r, u, v) => [1512 + u * 202, 1757 + v * 21],
        )
      }
    return
  }
  if (long) {
    // Scalp to nape in a single thinning layer. The contour is broken up
    // by separate tapered locks; none start in the middle of the forehead.
    g.strip(g.high ? 26 : 12, g.high ? 8 : 3, (u, t, j, r) => {
      const a = mix(0.941, 5.32, u)
      const ny = 0.055 * sin(7 * a + 0.92) + 0.014 * cos(19 * a)
      const wave = 0.005 * sin(11 * a + 6 * t) + 0.003 * sin(17 * a + 3 * t)
      const width =
        0.044 + 0.057 * smooth(0, 0.39, t) - 0.016 * smooth(0.61, 1, t) + wave
      const x = sin(a) * width * widthScale
      const y = mix(1.69, grey ? 1.475 : 1.43, t) + ny * 0.25 * t
      const z = cos(a) * width * 1.24 - 0.009 * t
      const cap = grey
        ? [1508 + u * 224, 1757 + 19 * t]
        : [383 + u * 185, 1607 + 370 * t]
      g.point(x, y, z, HEAD, cap, grey ? 0.72 : 0.907, HAIR)
    })
  }
  for (const s of [-1, 1]) {
    const count = boss
      ? 13
      : long
        ? g.high
          ? 16
          : 4
        : swept
          ? g.high
            ? 8
            : 3
          : g.high
            ? 5
            : 1
    for (let i = 0; i < count; i++) {
      const f = i / count,
        a = 0.91 + 1.62 * f
      const theta = i * 18.132 + s * 3.217 + f * 8
      const n = sin(theta * 2.81) * cos(theta)
      const len = boss
        ? 0.133 * n + 0.115
        : long
          ? 0.196 + 0.061 * n
          : swept
            ? (i < 2 ? 0.193 : 0.049) + 0.041 * n
            : 0.04 + 0.025 * n
      const w =
        (boss ? 0.012 : long ? 0.011 : swept ? 0.004 : 0.008) *
        (g.high ? 1 : 1.46)
      const path = []
      for (let j = 0; j <= 6; j++) {
        const t = j / 6
        const y = 1.695 - (0.052 + len) * t
        const spread = smooth(1.691, 1.619, y)
        const rad = (0.057 + 0.029 * spread + 0.007 * n) * (long ? 1.137 : 1)
        const lateral = sin(t * 7.632 + theta) * 0.006 * spread
        const drift = boss
          ? (-0.055 + 0.036 * n) * t
          : swept && i > 1
            ? -0.073 * t
            : long
              ? (0.022 * n + 0.018) * t * t
              : -(0.046 + 0.006 * n) * t
        const x =
          s *
          widthScale *
          (rad * sin(a) + lateral + (boss ? 0.014 * sin(t * 8.32 + i) : 0))
        const z = rad * 1.248 * cos(a) + drift
        path.push([x, y, z, w * max(0.027, sin((t * 0.954 + 0.045) * PI))])
      }
      g.wire(HEAD, path, grey ? 0.71 : 1.01, HAIR, g.high ? 4 : 3, paint)
    }
    if (g.high && boss) {
      for (let j = 0; j < 14; j++) {
        const q = s * j * 2.787
        const x = s * (0.006 + 0.063 * (j / 14) + 0.011 * sin(q))
        const y = 1.694 + 0.013 * sin(q)
        g.wire(
          HEAD,
          [
            [x * 0.62, 1.648 + 0.01 * cos(q), 0.072, 0.005],
            [x, y, 0.083 + sin(q) * 0.015, 0.009],
            [x + 0.016 * s, 1.714 + 0.014 * cos(q), 0.032, 0.009],
            [x * 0.78, 1.731 + 0.021 * cos(q), -0.063, 0.007],
            [x * 0.31, 1.709, -0.081, 0.001],
          ],
          1.13,
          HAIR,
          4,
          paint,
        )
      }
      if (s > 0)
        for (let j = 0; j < 4; j++) {
          const x = 0.048 + 0.011 * j
          g.wire(
            HEAD,
            [
              [x, 1.657, 0.071, 0.003],
              [x + 0.011, 1.683, 0.084, 0.008],
              [x + 0.018, 1.705 + 0.017 * sin(j * 12.7), 0.086, 0.001],
            ],
            1,
            GLAZE,
            5,
            (a, b, r, u, v) => [762 + a * 88, 1750 + v * 92],
          )
        }
      continue
    }
    if (g.high) {
      const w = style === 2 || style === 0 ? 0.015 : 0.011
      const fringe = style === 2 || style === 0 ? 6 : 11
      for (let k = 0; k < fringe; k++) {
        const t = k / fringe,
          j = k * 8.277 + s * 0.771
        const shift = sin(j * 1.83) * cos(j)
        const width = w * (0.57 + 0.37 * sin(j * 1.531))
        const x = (0.004 + 0.061 * t) * s
        const z = 0.096 - 0.034 * t * t
        const frontStyle = style === 2 || style === 0
        const endY = frontStyle
          ? 1.656 + 0.025 * shift
          : 1.631 + 0.032 * shift - 0.018 * t
        g.wire(
          HEAD,
          [
            [x * 0.56, 1.685, 0.032, width * 0.74],
            [x * 0.76, 1.683 + 0.008 * shift, z * 0.831, width],
            [x + s * 0.006, 1.66 + 0.009 * shift, z, width * 0.674],
            [x + s * (0.018 + 0.009 * shift), endY, z - 0.012 * t, 0.00025],
          ],
          grey ? 0.77 : 1.094,
          HAIR,
          4,
          paint,
        )
      }
      // Few wet, wispy strands with fibres varying in thickness and length.
      if (swept || long || style === 2)
        for (let i = 0; i < 6; i++) {
          const m = sin(i * 4.35 + s * 0.72)
          const x = (0.017 + i * 0.011) * s,
            z = 0.094 - (0.026 * i) / 4
          const y = 1.532 + 0.013 * sin(7.21 * i) + 0.028 * s
          g.wire(
            HEAD,
            [
              [x * 0.46, 1.694, 0.048, 0.0021],
              [x * 0.68, 1.666, z + 0.013, 0.0017],
              [x, 1.636, z + 0.01, 0.00139],
              [x + s * 0.008, 1.608, z + 0.006, 0.0011],
              [x + s * (0.008 + m * 0.008), 1.577, z + 0.007, 0.0011],
              [x + s * (0.015 - m * 0.009), y, z + 0.008 * m, 0.00029],
            ],
            grey ? silver : black,
            HAIR,
            3,
          )
        }
    }
  }
}
function hat(g, role) {
  if (!role) return
  const hard = role === 2,
    police = role === 6
  const cap = hard ? [1, 0.737, 0.215] : colors.indigo
  if (hard || police) {
    const ring = hard
      ? [
          [1.745, 0.002],
          [1.736, 0.056],
          [1.712, 0.084],
          [1.674, 0.096],
          [1.649, 0.098],
          [1.646, 0.103],
          [1.633, 0.102],
          [1.63, 0.08],
        ]
      : [
          [1.742, 0.001],
          [1.735, 0.074],
          [1.724, 0.109],
          [1.703, 0.114],
          [1.683, 0.098],
          [1.671, 0.092],
          [1.644, 0.093],
          [1.642, 0.08],
        ]
    g.loft(g.high ? 24 : 10, ring.length, (a, b, k) => {
      const [y, w] = ring[k]
      let tex = hard ? atlas(2, 906 + a * 35, 17 + (1.745 - y) * 463) : white
      g.point(
        a * w,
        y + 0.009 * b,
        w * 1.16 * b,
        HEAD,
        tex,
        hard ? 1 : cap,
        STEEL,
      )
    })
    g.strip(g.high ? 18 : 8, 2, (u, v) => {
      const x = u * 2 - 1
      const z = Math.sqrt(1.06 - x * x)
      g.point(
        x * 0.098,
        (hard ? 1.65 : 1.655) - v * (hard ? 0.01 : 0.026) - x * x * 0.009,
        0.019 + (hard ? 0.095 : 0.086) * z + v * z * (hard ? 0.023 : 0.059),
        HEAD,
        hard ? atlas(2, 900 + x * 45, 65 + v * 9) : white,
        hard ? 1 : colors.black,
        STEEL,
      )
    })
    if (police) {
      g.ball(
        HEAD,
        [0, 1.691, 0.12],
        [0.018, 0.019, 0.005],
        (x, y, z) => atlas(6, 895 + x * 16, 49 - y * 15),
        1.32,
        STEEL,
      )
    } else if (g.high) {
      for (const s of [-1, 1])
        g.wire(
          HEAD,
          [
            [s * 0.021, 1.739, -0.036, 0.005],
            [s * 0.023, 1.747, 0.02, 0.005],
            [s * 0.026, 1.722, 0.079, 0.005],
            [s * 0.027, 1.686, 0.109, 0.002],
          ],
          cap,
          STEEL,
        )
    }
  } else if (role === 7) {
    g.loft(16, 4, (a, b, r) => {
      g.point(
        0.086 * a,
        1.666 - 0.011 * r + 0.005 * a,
        0.1 * b,
        HEAD,
        atlas(7, 1255 + a * 44, 66 + 5 * r),
        1,
        SKIN,
      )
    })
    g.wire(
      HEAD,
      [
        [0, 1.661, -0.113, 0.011],
        [-0.031, 1.632, -0.136, 0.009],
        [-0.061, 1.61, -0.141, 0.001],
      ],
      colors.wine,
    )
  }
}
export function portrait(style, role, lod) {
  const g = builder(lod)
  sculptFace(g, style)
  hat(g, role)
  return g.geometry()
}
