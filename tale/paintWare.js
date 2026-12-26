import { bellInk } from './bellPorcelain.js'
import {
  sheet,
  random,
  oval,
  linear,
  line,
  path,
  grain,
  tau,
} from '../fair/bellsInk.js'
import { clamp, radius, tilt } from './paintRules.js'

const { sin, cos, abs, sqrt, exp, min, max, PI } = Math
function smooth(n) {
  n = clamp(n)
  return n * n * (3 - 2 * n)
}
function att(x, s) {
  return exp(-(x * x) / (s * s))
}
function texture(motif, gold) {
  const src = sheet(1800, 600, 1)
  bellInk(src, motif, gold)
  return src.getImageData(0, 0, 1800, 600).data
}
// Orthographic projection of the same throwing profile and UVs used on the
// hanging bell. Cache the surface normals, window reflections and pinholes
// in the finished layers so the moving brush costs only a few canvas blits.
export function porcelain(motif, gold, scale) {
  const src = texture(motif, false),
    gilded = gold ? texture(motif, true) : src
  const w = 208 * scale,
    h = 212 * scale
  const n = gold ? 5 : 4,
    rand = random(4827)
  const sheets = Array.from({ length: n }, () => sheet(w, h, 1))
  const layers = sheets.map((c) => c.createImageData(w, h))
  const colors = layers.map((a) => a.data)
  // The spin view changes only the azimuth of the design. Light catches
  // the same position in the glaze while the image passes underneath.
  const uv = new Int32Array(w * h)
  const light = new Float32Array(w * h)
  const shineAt = new Float32Array(w * h)
  const dims = Array.from({ length: 197 * scale * 2 + 1 }, (_, k) => {
    const y = k / (scale * 2),
      r = radius(y)
    const slope = (radius(min(196.6, y + 1)) - radius(max(0, y - 1))) * 0.5
    const normal = 1 / sqrt(1 + slope * slope)
    return { y, r, slope, normal }
  })
  for (let i = 0; i < w; i++) {
    const x = (i + 0.5) / scale - 104
    let previous = -1
    // Follow each profile column from the crown to the front lip.
    for (let k = 0; k <= 197 * scale * 2; k++) {
      const { y, r, slope, normal } = dims[k]
      if (abs(x) > r || !r) continue
      const q = x / r,
        z = sqrt(1 - q * q)
      const j = Math.round((y + r * z * tilt) * scale)
      if (j === previous || j >= h) continue
      const nx = q * normal,
        ny = -slope * normal,
        nz = z * normal
      const dot = -0.57 * nx - 0.59 * ny + 0.57 * nz
      const edge = 1 - clamp(nz - ny * tilt)
      const illumination =
        0.71 + 0.301 * max(0, dot) + 0.053 * max(0, ny) + 0.083 * edge ** 4
      const dx = 2 * nx * nz,
        dy = 2 * ny * nz - tilt
      const u = dx + 0.68 + 0.037 * sin(y * 0.041),
        v = dy + 0.27
      const pane = att(u, 0.231) * att(v, 0.56)
      const window =
        pane *
        (0.22 + 0.78 * smooth((0.143 - abs(u)) / 0.034)) *
        (0.38 + 0.62 * smooth((abs(u + 0.033) - 0.006) / 0.015)) *
        (0.57 + 0.43 * smooth((abs(v + 0.095) - 0.026) / 0.048))
      const edgeLight = att(dx - 0.827, 0.14) * att(dy + 0.36, 0.7)
      const shine =
        window * 49 +
        edgeLight * 18 +
        42 * edge ** 4 +
        att(dy + 0.31, 0.051) * att(dx + 0.56, 0.33) * 49
      const fleck = (rand() + rand() - 1) * 6.2
      const t = 3 * (600 + (300 * Math.asin(q)) / PI)
      const at =
        4 * (Math.min(599, Math.floor(y * 3)) * 1800 + (Math.floor(t) % 1800))
      const red = src[at] - src[at + 2] > 22
      const tint = clamp(1 - min(src[at], src[at + 1], src[at + 2]) / 219)
      const detail = Math.max(
        abs(src[at] - src[at - 4]),
        abs(src[at] - src[at + 4]),
        abs(src[at + 2] - src[at + 7202] || 0),
        abs(src[at] - src[at - 7200] || 0),
      )
      const outline = smooth((detail - 11) / 53) * 0.64
      const band = y < 42 || y > 163
      const second = motif === '蓮' ? abs(q) < 0.514 && y < 121 : red
      for (
        let row = previous >= 0 ? min(j, previous + 1) : j;
        row <= j;
        row++
      ) {
        const idx = row * w + i,
          p = idx * 4
        uv[idx] = at
        light[idx] = illumination
        shineAt[idx] = shine + fleck
        for (let id = 0; id < n; id++) {
          const a = colors[id]
          a[p + 3] = 255
          const clay = id === 4 ? gilded : src
          let strength =
            id >= 3 || band
              ? 1
              : id === 0
                ? 0.045
                : id === 1 || second
                  ? outline + 0.098
                  : 1
          if (id === 0 && band && y > 162 && y < 175) strength = 0.55
          for (let ch = 0; ch < 3; ch++) {
            const base = ch === 0 ? 247 : ch === 1 ? 246 : 236
            let paint = base + (clay[at + ch] - base) * strength
            if (id === 1 && !band && tint > 0.06 && red)
              paint =
                base - tint * strength * (ch === 0 ? 204 : ch === 1 ? 183 : 140)
            const gloss =
              shine *
              (id === 4 && clay[at] > 155 && clay[at + 2] < 128 ? 1.8 : 0.65)
            a[p + ch] =
              paint * illumination +
              gloss +
              fleck +
              (ch === 0 ? 3 : ch === 2 ? edgeLight * 7 : -1)
          }
        }
      }
      previous = j
    }
  }
  sheets.forEach((c, i) => c.putImageData(layers[i], 0, 0))
  const view = sheets.at(-1),
    last = layers.at(-1),
    rgba = last.data
  let previous = 0
  function turn(angle) {
    const delta = Math.round(((angle % tau) * 1800) / tau)
    if (previous === delta) return
    previous = delta
    for (let j = 0; j < uv.length; j++) {
      const at = uv[j]
      if (!at) continue
      // The design repeats after 600 texels. Keep samples on this row.
      const row = at - (at % 7200)
      const base = row + ((at - row + delta * 4 + 7200) % 7200)
      const d = j * 4,
        L = light[j],
        shine =
          shineAt[j] *
          (gold && gilded[base] > 155 && gilded[base + 2] < 128 ? 1.8 : 0.65)
      rgba[d] = gilded[base] * L + shine + 3
      rgba[d + 1] = gilded[base + 1] * L + shine - 1
      rgba[d + 2] = gilded[base + 2] * L + shine
    }
    view.putImageData(last, 0, 0)
  }
  return { layers: sheets.map((c) => c.canvas), turn }
}

export function workbench() {
  const w = 1260,
    h = 890,
    c = sheet(w, h, 1),
    rand = random(316)
  c.fillStyle = linear(
    c,
    0,
    0,
    w,
    h,
    [0, '#b47f55'],
    [0.46, '#87472e'],
    [1, '#512918'],
  )
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 4400; i++) {
    const start = rand() * w - 300,
      y = rand() * h,
      l = 71 + rand() ** 3 * 730
    c.beginPath()
    for (let x = start; x < start + l; x += 10) {
      const knot =
        55 * att(x - 942, 175) * att(y - 300, 80) * Math.tanh((y - 300) / 21)
      c.lineTo(x, y + 6 * sin(y * 0.015 + x * 0.011) + knot + rand() * 0.6)
    }
    c.strokeStyle = i % 4 ? '#421b0f48' : '#ffcf9143'
    c.lineWidth = 0.31 + rand() ** 4 * 2.7
    c.stroke()
  }
  for (let i = 0; i < 39; i++) {
    oval(
      c,
      942 + rand() * 12,
      300,
      95 - i * 2,
      35 - i * 0.8,
      i % 2 ? '#40190447' : '#91543670',
      -0.025,
    )
  }
  for (let i = 0; i < 14500; i++)
    oval(
      c,
      w * rand(),
      h * rand(),
      rand() ** 3 * 14,
      0.58 * rand() + 0.15,
      i % 3 ? '#37150a61' : '#f8cc9236',
    )
  for (const y of [212, 708]) {
    c.fillStyle = linear(
      c,
      0,
      y - 3,
      0,
      y + 4,
      [0, '#43231516'],
      [0.27, '#2b1009bb'],
      [0.73, '#2e100dde'],
      [0.79, '#edb36983'],
      [1, '#3d180824'],
    )
    c.fillRect(0, y - 3, w, 7)
  }
  // Sun entering through a sliding paper door, softened by the eaves.
  c.save()
  c.rotate(-0.5)
  for (let x = -395; x < 1200; x += 239) {
    c.fillStyle = linear(
      c,
      x,
      0,
      x + 105,
      0,
      [0, '#2b130600'],
      [0.23, '#2a120937'],
      [0.6, '#1c100737'],
      [1, '#31161000'],
    )
    c.fillRect(x, 50, 106, 1650)
  }
  c.restore()
  grain(c, 19)
  return c.canvas
}

export function brush(dark = false) {
  const c = sheet(238, 36, 3),
    rand = random(777)
  c.translate(4, 18)
  const shaft = linear(
    c,
    0,
    -6.5,
    0,
    6.5,
    [0, '#492305'],
    [0.25, '#b47f40'],
    [0.38, '#efd696'],
    [0.56, '#98703d'],
    [1, '#3a1c11'],
  )
  c.fillStyle = shaft
  c.fillRect(23, -6, 208, 12)
  for (let i = 0; i < 170; i++)
    line(
      c,
      'M' + (rand() * 192 + 24) + ' ' + (rand() * 11 - 5.5) + 'h' + rand() * 37,
      i % 4 ? '#4e241e66' : '#fdd4876f',
      0.14 + rand() * 0.34,
    )
  c.fillStyle = linear(
    c,
    0,
    -6,
    0,
    6,
    [0, '#130f10'],
    [0.29, '#302827'],
    [0.38, '#807061'],
    [0.45, '#4e4138'],
    [1, '#151516'],
  )
  c.fillRect(19, -6.45, 19, 12.9)
  c.fillRect(171, -6.1, 25, 12.2)
  for (let x of [21, 22, 35, 36, 173, 192])
    line(c, 'M' + x + ' -6v12', '#bc955e', 0.61)
  const hair = linear(
    c,
    0,
    0,
    20,
    0,
    [0, dark ? '#122242' : '#562116'],
    [0.33, '#2d1e16'],
    [0.76, '#9b7655'],
    [1, '#edded1'],
  )
  path(c, 'M0 0 Q6 -5 13 -5L19 -5L19 5Q12 7 6 3Z', hair, '#371f17', 0.23)
  for (let i = 0; i < 44; i++) {
    const v = rand() * 9.8 - 4.9
    line(
      c,
      'M19 ' + v + ' Q10 ' + v * 1.5 + ' 0 0',
      i % 3 ? '#180e0974' : '#ffdda078',
      0.16,
    )
  }
  return c.canvas
}

export function paintDish(color) {
  const c = sheet(64, 64, 2),
    rand = random(213)
  const disk = (r, ...stops) => {
    const g = c.createRadialGradient(25, 21, 2, 32, 32, r)
    for (let [t, v] of stops) g.addColorStop(t, v)
    oval(c, 32, 32, r, r, g)
  }
  disk(
    31,
    [0, '#fff'],
    [0.82, '#ecf2ea'],
    [0.88, '#bccdd0'],
    [0.96, '#7a969d'],
    [1, '#465558'],
  )
  disk(28, [0, '#b4c3ba'], [0.77, '#dcdad0'], [0.94, '#fffffa'], [1, '#234469'])
  disk(23, [0, '#65737c'], [0.74, '#e0e3d3'], [1, '#a7b7bc'])
  oval(c, 32, 33, 19, 18, color)
  for (let j = 0; j < 235; j++) {
    const a = rand() * tau,
      r = 18 + rand() * 4
    oval(c, 32 + r * cos(a), 33 + r * sin(a), rand(), rand() * 1.55, color, a)
  }
  disk(18, [0, '#fff3df11'], [0.65, '#01010336'], [1, '#05061193'])
  line(c, 'M18 27Q21 20 31 19', '#e1eafa80', 1.5)
  line(c, 'M20 23L25 20', '#fcfafacf', 1.02)
  line(c, 'M32 19L34 19', '#e9f7ffbd', 1.26)
  return c.canvas
}
