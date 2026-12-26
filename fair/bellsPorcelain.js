import { tau, random, sheet, oval, path, line, linear } from './bellsInk.js'

const { sin, cos, asin, sqrt, max, min, abs, exp } = Math
const gold = '#eba949',
  blue = '#193f85',
  white = '#fffaf0'
const bodies = ['#faf4e8', '#fff2da', '#7ac9ba', '#143471']
const rings = ['#123579', '#ab2514', '#155957', '#030e39']
export const motifs = ['波千鳥', '紅椿', '青竹', '月夜']

// Draw the four painted surfaces flat, then wrap them around the curved
// body. The rear and front edges of the mouth are rendered separately.
function painting(id, rand) {
  const g = sheet(270, 146)
  g.fillStyle = bodies[id]
  g.fillRect(0, 0, 270, 146)
  const stroke = (d, c, w) => line(g, d, c, w)
  const shape = (d, c, s, w) => path(g, d, c, s, w)
  const dot = (x, y, r, c) => oval(g, x, y, r, r, c)
  function leaf(x, y, s, a, c, v) {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.scale(s, s)
    shape('M0 0 Q-15 -15 2 -44 Q22 -17 0 0', c, v, 1.18)
    stroke(
      'M0 0 Q4 -24 2 -41 M2 -8 l-6 -8 M3 -16 l-7 -9 M3 -24 l-5 -7 M2 -9 l7 -9 M3 -17 l5 -8',
      v,
      0.67,
    )
    g.restore()
  }
  function plover(x, y, s, a) {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.scale(s, s)
    shape(
      'M-31 -14 Q-10 -14 0 -5 Q8 -17 35 -16 Q19 -9 13 1 L22 4 L12 6 Q6 15 -7 3 Q-17 12 -28 10 L-17 -1 Z',
      blue,
    )
    stroke('M-13 -6 L0 0 Q11 -10 20 -11', white, 1)
    dot(8, 1, 2, white)
    dot(8, 1, 1, blue)
    g.restore()
  }
  function camellia(x, y, r) {
    g.save()
    g.translate(x, y)
    g.scale(r, r)
    for (let k = 0; k < 9; k++) {
      const a = (tau * k) / 5 + 0.2,
        s = k > 4 ? 0.55 : 1
      g.save()
      g.rotate(a + (k > 4 ? 0.63 : 0))
      g.scale(s, s)
      shape(
        'M0 1 Q-28 -7 -20 -25 Q-19 -41 -2 -37 Q4 -43 16 -35 C34 -24 17 -5 0 1',
        linear(
          g,
          0,
          -39,
          0,
          0,
          [0, '#ff4928'],
          [0.52, '#d72217'],
          [1, '#801324'],
        ),
        gold,
        1.47,
      )
      for (let j = -2; j <= 2; j++)
        stroke('M0 0 Q' + j * 7 + ' -11 ' + j * 5 + ' -29', '#b51019', 0.65)
      g.restore()
    }
    for (let j = 0; j < 27; j++) {
      const a = (j * tau) / 27,
        r = 4 + rand() * 9
      stroke('M0 0 L' + r * cos(a) + ' ' + r * sin(a), white, 0.92)
      dot(r * cos(a), r * sin(a), 1.3, gold)
    }
    g.restore()
  }
  if (id === 0) {
    for (let j = 0; j < 5; j++)
      for (let i = -1; i < 8; i++) {
        const x = 44 * i + (j % 2) * 22,
          y = 95 + j * 13 + 11 * sin(i * 0.77)
        for (let n = 0; n < 6; n++) {
          const curve = new Path2D()
          curve.arc(x, y, 27 - n * 4, Math.PI, tau)
          shape(
            curve,
            n ? null : j % 2 ? '#123270' : '#2253a0',
            n % 2 ? white : '#a9cce8',
            n === 0 ? 3 : 1.4,
          )
        }
      }
    plover(131, 50, 1.01, -0.32)
    plover(75, 66, 0.72, 0.32)
    plover(193, 38, 0.72, 0.09)
    for (let i = 0; i < 64; i++) {
      const x = rand() * 267
      dot(
        x,
        74 + 11 * sin(x / 27) - rand() * 12,
        rand() * 1.67 + 0.26,
        i % 5 ? blue : gold,
      )
    }
  } else if (id === 1) {
    stroke('M33 125 Q56 84 122 82 T215 23', '#594225', 4)
    stroke('M33 124 Q56 83 122 81 T215 22', gold, 1.19)
    for (const [x, y, a, s] of [
      [86, 91, -1.15, 0.99],
      [89, 86, -0.4, 1.24],
      [113, 84, 3.5, 0.95],
      [147, 77, 0.06, 1.23],
      [151, 81, 2.31, 1.15],
      [170, 70, 1.18, 1.21],
      [193, 56, 0.08, 0.71],
      [133, 62, -0.83, 1.45],
      [52, 105, 3.1, 0.64],
    ]) {
      leaf(x, y, s, a, '#165640', gold)
    }
    camellia(192, 49, 0.53)
    camellia(71, 91, 0.64)
    camellia(129, 70, 1.11)
    for (let j = 0; j < 63; j++)
      dot(40 + rand() * 191, 18 + rand() * 107, 0.4 + rand(), gold)
  } else if (id === 2) {
    for (const [x, a, r] of [
      [196, 0.31, 5],
      [71, -0.19, 6],
      [116, 0.11, 7],
    ]) {
      g.save()
      g.translate(x, 65)
      g.rotate(a)
      for (let i = -2; i < 2; i++) {
        const y = i * 45 + 6
        g.fillStyle = linear(
          g,
          -r,
          0,
          r,
          0,
          [0, '#11393e'],
          [0.5, '#327969'],
          [0.84, '#3f8a73'],
          [1, '#215644'],
        )
        g.fillRect(-r, y, 2 * r, 43)
        oval(g, 0, y + 42, r + 2, 1.9, '#113d3a')
        stroke('M' + -r + ' ' + (y + 41) + ' q6 -3 ' + r * 2 + ' 0', gold, 0.98)
      }
      g.restore()
    }
    for (let i = 0; i < 6; i++) {
      const x = [117, 116, 174, 77, 61, 191][i],
        y = [69, 113, 74, 96, 44, 122][i]
      g.save()
      g.translate(x, y)
      g.rotate([-0.26, -0.11, -0.73, -2.6, -0.5, -0.88][i])
      stroke('M0 0 Q22 -23 55 -29', '#183d36', 1.6)
      for (let j = 0; j < 7; j++) {
        const t = 0.23 + j * 0.13
        g.save()
        g.translate(54 * t, -42 * t + 14 * t * t)
        g.rotate(j % 2 ? -0.2 + 3.23 * t : 0.14 + 2.16 * t)
        g.scale(0.62 + rand() * 0.72, 0.68 + rand() * 0.57)
        shape(
          'M0 0 Q-8 -21 2 -51 Q6 -24 0 0',
          j % 3 === 1 ? '#396a55' : '#0a3e36',
        )
        stroke('M0 0 Q-3 -19 2 -50', j % 2 ? gold : '#79a67c', 0.69)
        g.restore()
      }
      g.restore()
    }
  } else {
    dot(118, 61, 29, '#f4c269')
    dot(129, 54, 27, bodies[3])
    for (let i = 0; i < 149; i++) {
      const x = rand() * 266,
        y = rand() * 126
      dot(x, y, 0.23 + 1.55 * rand() ** 3, i % 5 ? gold : white)
    }
    for (let i = 0; i < 19; i++) {
      const x = rand() * 263,
        y = rand() * 72 + 30
      shape(
        'M' + x + ' ' + y + ' q0 5 4 5 q-4 0 -4 5 q0 -5 -4 -5 q4 0 4 -5',
        white,
      )
    }
    for (let i = 0; i < 34; i++) {
      const x = 41 + rand() * 183,
        y = 111 - 41 * rand()
      shape(
        'M' +
          x +
          ' 143 Q' +
          (x + 6) +
          ' ' +
          y +
          ' ' +
          (x + 49) +
          ' ' +
          (y - 9) +
          ' Q' +
          (x + 16) +
          ' ' +
          y +
          ' ' +
          x +
          ' 143',
        i % 3 ? gold : '#4781a8',
      )
      if (i % 4 === 0)
        for (let j = 0; j < 5; j++)
          oval(g, x + 34 + j * 4, y - 8, 0.97, 5, white, 0.71)
    }
  }
  for (const [y, h, c] of [
    [1, 8, rings[id]],
    [9, 2, gold],
    [13, 1.5, rings[id]],
    [126, 1.41, rings[id]],
    [129, 1.6, gold],
    [133, 9, rings[id]],
    [142, 4, gold],
  ]) {
    g.fillStyle = c
    g.fillRect(0, y, 270, h)
  }
  for (let i = 0; i < 40; i++) dot(2 + i * 7, 137, 1.19, white)
  return g.getImageData(0, 0, 540, 292).data
}

// The four thrown bells share a shape. Solve the surface normal, view
// angle and illumination once per pixel for the whole set.
export function porcelain(scene) {
  const rand = random(458)
  const patterns = [0, 1, 2, 3].map((id) => painting(id, random(9136 + id)))
  const g = sheet(180, 148)
  const out = patterns.map(() => g.createImageData(360, 296))
  const tilt = 0.148
  for (let j = 0; j < 296; j++) {
    const y = (j + 0.5) * 0.5
    const r = 86 * sqrt(1 - ((y - 90) / 93) ** 2)
    const slope = ((90 - y) * 86 * 86) / (r * 93 * 93)
    const unit = 1 / sqrt(1 + slope * slope)
    for (let i = 0; i < 360; i++) {
      const x = (i + 0.5) * 0.5 - 90
      if (abs(x) >= r) continue
      const sy = sqrt(r * r - x * x)
      const h = y + tilt * sy
      if (h > 144) continue
      const u = (asin(x / r) / Math.PI + 0.5) * 539
      const at = 4 * ((u | 0) + 540 * ((h * 2) | 0))
      const nx = (unit * x) / r,
        ny = -slope * unit,
        nz = (unit * sy) / r
      const d = max(0, tilt * ny + 0.989 * nz)
      const a = 2 * d * nx,
        b = 2 * d * ny - tilt,
        c = 2 * d * nz - 0.989
      // Reflect the same dusk sky, lamps and roofs that frame the game.
      const column = (174 + a * 163) | 0
      const row = min(319, max(0, 153 + b * 147 - c * 9)) | 0
      const key = max(0, -0.55 * nx - 0.56 * ny + 0.57 * nz)
      const lamp = max(0, 0.84 * nx - 0.27 * ny + 0.38 * nz)
      const shade = 0.443 + 0.403 * key + 0.063 * lamp
      const fresnel = 0.043 + 0.625 * (1 - d) ** 4
      const sky = max(0, -b + 0.24)
      const panel =
        exp(-((a + 0.704 + 0.27 * b) ** 2) * 39 - (b + 0.596) ** 2 * 135) *
        max(0, c + 0.59)
      const sun =
        exp(-((a + 0.58) ** 2) * 630 - (b + 0.621) ** 2 * 519) *
        max(0, c + 0.55)
      const warm = max(0, 0.82 * a + 0.18 * b + 0.536 * c)
      const gleam =
        exp(-((a + 0.84) ** 2) * 177 - (b + 0.16) ** 2 * 52) * max(0, c + 0.36)
      const fire = warm ** 42 * 115 + warm ** 277 * 106
      const reflection =
        panel * 129 +
        sun * 169 +
        gleam * 81 +
        fresnel * (43 + sky * 86) +
        fire * 0.188
      const reflect = 0.129 + fresnel * 0.51
      const texture =
        (rand() + rand() - 1) * 7 + sin(h * 0.31 + cos(x * 0.11) * 0.47) * 1.61
      const k = 4 * (i + 360 * j)
      const fx = u - (u | 0),
        fy = h * 2 - ((h * 2) | 0)
      const p = (1 - fx) * (1 - fy),
        q = fx * (1 - fy),
        v = (1 - fx) * fy,
        w = fx * fy
      const alpha = 255 * min(1, 2 * (r - abs(x)), 2 * (144 - h))
      for (let id = 0; id < 4; id++) {
        const src = patterns[id],
          f = out[id].data
        const sample = (column + id * 17 + row * 400) * 4
        const gilt =
          src[at] > 208 &&
          src[at + 1] < 213 &&
          src[at + 1] > 131 &&
          src[at + 2] < 147
        const fleck = gilt ? max(0, 1 - abs(a + 0.5) * 2) * 47 : 0
        for (let channel = 0; channel < 3; channel++) {
          const j = at + channel
          const pigment =
            src[j] * p + src[j + 4] * q + src[j + 2160] * v + src[j + 2164] * w
          const tint =
            channel === 0
              ? lamp * 0.13
              : channel === 1
                ? 0.057
                : 0.133 - 0.127 * lamp
          const light =
            channel === 0
              ? reflection + fire
              : channel === 1
                ? reflection + fire * 0.35
                : reflection * 1.18
          f[k + channel] =
            pigment * (shade + tint) +
            light +
            texture +
            fleck +
            scene[sample + channel] * reflect
        }
        f[k + 3] = alpha
      }
    }
  }
  return out.map((image, id) => {
    g.putImageData(image, 0, 0)
    return pottery(g.canvas, id)
  })
}

function pottery(body, id) {
  const g = sheet(190, 176)
  g.translate(95, 15)
  // Mouth and shaded interior, followed by the curving front wall.
  const lip = linear(
    g,
    -70,
    143,
    70,
    143,
    [0, '#6f451b'],
    [0.23, '#ffa353'],
    [0.36, '#ffe59d'],
    [0.57, '#8f551e'],
    [0.81, '#ffb158'],
    [1, '#442818'],
  )
  oval(g, 0, 144, 70.4, 11.18, lip)
  oval(
    g,
    0,
    144,
    69.2,
    10.25,
    linear(
      g,
      -70,
      144,
      70,
      144,
      [0, '#473842'],
      [0.38, bodies[id]],
      [0.82, '#a56d46'],
      [1, '#473832'],
    ),
  )
  oval(
    g,
    0,
    143,
    65.4,
    8.91,
    linear(
      g,
      0,
      132,
      0,
      153,
      [0, '#00000a'],
      [0.4, '#0f0912'],
      [0.77, '#302738'],
      [1, '#7b6350'],
    ),
  )
  g.drawImage(body, -90, 0, 180, 148)
  const cap = linear(
    g,
    -22,
    0,
    22,
    0,
    [0, '#846539'],
    [0.17, '#7e6235'],
    [0.32, '#fff2bd'],
    [0.53, '#9b6c2c'],
    [0.79, '#311d14'],
    [0.99, '#eab65c'],
  )
  oval(g, 0, 1, 21, 3, cap)
  oval(g, 0, -2, 13, 5, rings[id])
  oval(g, 0, -3, 7, 2, '#0b1024')
  return g.canvas
}
