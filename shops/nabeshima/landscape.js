import {
  blue,
  dark,
  azure,
  pale,
  red,
  gold,
  tau,
  ink,
  dot,
  radial,
  place,
  chrys,
  sprig,
  petal,
} from './brush.js'

function petals(c, x, y, r, n, tint, tone, line) {
  place(c, x, y, 0.2)
  for (let i = 0; i < n; i++) {
    c.rotate(tau / n)
    petal(c, r + 1.3 * Math.sin(i * 8), 0.939, tint, line, 1.2)
    ink(c, 'M0 0V-' + r * 0.77, line, 1.27)
  }
  dot(c, 0, 0, r * 0.166, tone, line, 1.1)
  for (let i = 0; i < 9; i++) {
    c.rotate(tau / 9)
    dot(c, 0, r * 0.23, r * 0.045, tone, line, 0.44)
  }
  c.restore()
}
function branch(c, x, y, a, h, length, tint, shrub = false) {
  place(c, x, y, a)
  const p = new Path2D()
  p.moveTo(0, 0)
  p.quadraticCurveTo(length * 0.4, -h * 1.51, length, -h * 0.96)
  ink(c, p, blue, shrub ? 2.5 : 1.33)
  const total = Math.max(5, Math.round(Math.hypot(h, length) / 22))
  for (let i = 1; i <= total; i++) {
    const t = i / total,
      xx = length * (t * 0.8 + 0.2 * t * t),
      yy = -h * t * (3.02 - 2.06 * t)
    let angle = Math.atan2(length * (0.8 + 0.4 * t), h * (3.02 - 4.12 * t))
    for (let m of [-1, 1]) {
      let k = shrub ? 1 : 0.75
      sprig(
        c,
        xx,
        yy,
        m * 1.056 + angle,
        (30 + 8 * Math.sin(7 * i)) * k,
        (15 + 5 * Math.cos(i * 4.1)) * k,
        i % 4 ? tint : azure,
        blue,
        pale,
        m * 0.55,
      )
    }
    if (i % 4 === 1 && !shrub) petals(c, xx, yy, 13, 5, '#658dc1', pale, blue)
    else if (shrub && i % 4 === 0)
      petals(c, xx, yy, 24, 5, '#6087ae', pale, blue)
  }
  c.restore()
}
function plumes(c, x, y, r, w, tint) {
  const p = new Path2D()
  p.moveTo(x, y)
  p.quadraticCurveTo(x + w * 0.48, y - 1.38 * r, x + w, y - 0.91 * r)
  ink(c, p, blue, 1.16)
  for (let i = 0; i < 21; i++) {
    const t = 0.63 + (0.37 * i) / 20,
      h = y - 2.76 * r * t + 1.85 * r * t * t,
      b = x + w * (0.96 * t + 0.04 * t * t)
    const j = new Path2D()
    j.moveTo(b, h)
    j.quadraticCurveTo(
      b + w * 0.024,
      h - 4,
      b + w * 0.041,
      h - 19 * Math.sin(t * 57),
    )
    ink(c, j, tint, 1.13)
  }
}
export function rock(c) {
  for (let [x, y, a, h, w] of [
    [3, 82, -0.15, 252, 306],
    [-12, 58, 0.06, 162, 221],
    [-22, 94, -0.2, 210, -317],
    [-38, 109, -0.18, 130, -294],
    [52, 99, 0.2, 162, 271],
    [90, 95, 0.27, 78, 225],
    [-12, 150, -0.36, 160, -274],
    [-73, 206, -0.5, 66, -138],
  ])
    branch(c, x, y, a, h, w, '#294975', true)
  const rock =
    'M-275 313 Q-227 254 -159 256 Q-37 300 -74 151 Q-133 47 -26 19 Q59 -21 70 93 Q73 148 136 123 Q187 97 190 157 Q252 205 176 263 Q119 317 249 324 L147 416 H-216Z'
  const p = ink(
    c,
    rock,
    blue,
    1,
    radial(c, 330, '#284c7c', '#5479aa', '#d6dbd5'),
  )
  c.save()
  c.clip(p)
  for (let i = 0; i < 11; i++) {
    place(c, 8 * i, 23 * i, 0, 1 - i * 0.059)
    const g = c.createLinearGradient(-93, -70, 97, 26)
    g.addColorStop(0, '#1a3f6d')
    g.addColorStop(0.55, '#bdd0d6')
    g.addColorStop(1, '#385884')
    ink(c, rock, g, 20)
    ink(c, rock, pale, 1.7)
    ink(
      c,
      'M-110 200 Q-68 191 -112 103 Q-121 61 -41 28 Q64 -22 65 93 Q84 153 138 123 Q198 105 189 161',
      blue,
      3.1,
    )
    c.restore()
  }
  c.restore()
}
function meadow(c, tint, accent) {
  for (let i = -2; i <= 2; i++) {
    branch(
      c,
      41 * i,
      17 * i,
      0.24 * i,
      151 + 50 * Math.sin(i * 7),
      40 * i,
      tint,
    )
    plumes(
      c,
      30 * i,
      0,
      139 + 55 * Math.cos(i * 6.91),
      110 * (i % 2 ? -1 : 1),
      '#8a8f95',
    )
    for (let n = 0; n < 5; n++) {
      place(c, 48 * i, 0, n * 0.59 - 1.6, 0.84)
      ink(c, 'M0 0Q0 -101 60 -145Q1 -100 0 0', azure, 1.2, '#90adc1')
      c.restore()
    }
  }
  for (let i = 0; i < 7; i++)
    chrys(
      c,
      -130 + 43 * i,
      -72 + 40 * Math.sin(i * 18),
      20,
      i % 2 ? '#f5c066' : '#7eafc0',
      i % 2 ? accent : tint,
      i % 2 ? red : blue,
      gold,
      12,
    )
}
export function clouds(c) {
  place(c, -292, 42, 0.1, 0.931)
  meadow(c, '#8fbacc', '#e6762f')
  c.restore()
  const g = c.createLinearGradient(-342, 0, 322, 0)
  g.addColorStop(0, '#829fc2')
  g.addColorStop(0.29, '#a9c0d3')
  g.addColorStop(0.52, '#527eac')
  g.addColorStop(1, '#7e9eb4')
  ink(
    c,
    'M-372 31H-81Q-41 31 -41 58Q-41 84 -81 84H-188Q-231 84 -231 104Q-231 124 -188 124H372V190H-372Z',
    blue,
    1.7,
    g,
  )
  place(c, 49, 365, -0.21, 0.89, 0.693)
  meadow(c, '#6299b4', '#a82e1a')
  c.restore()
}
export function autumn(c) {
  for (let i of [0, 1]) {
    place(c, 129 - i * 281, 113 + i * 153, -0.014, (i ? -0.81 : 1) * 0.81, 0.81)
    for (let j = 0; j < 6; j++) {
      const p = new Path2D()
      p.ellipse(j * 9 - 33, j * 9, 274 - i * 39, 14, 0.026, 0, tau)
      ink(c, p, null, 0, '#6b88a231')
    }
    for (let j = 0; j < 8; j++) {
      const x = 34 * j - 105,
        y = Math.cos(8 * j) * 26,
        h = 216 + 126 * Math.cos(8.89 * j),
        w = 146 * Math.sin(j * 29) + 10
      branch(c, x, y, 0.18, h, w, j % 2 ? '#284a75' : '#466894')
      plumes(c, x + 14, y, h, w + 158, '#6080a3')
      for (let k = 0; k < 95; k++) {
        let a = k * 2.395,
          r = 3.91 * Math.sqrt(k)
        let u = x + w + Math.cos(a) * r - 0.18 * h,
          v = y - 0.97 * h + Math.sin(a) * r
        dot(c, u, v, 4.3, azure, dark, 1.5)
        ink(c, 'M' + u + ' ' + v + 'l2 -5', pale, 1.4)
      }
    }
    c.restore()
  }
}
