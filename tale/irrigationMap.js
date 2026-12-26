// Watercolour survey of the valley. The still wash is painted once, separate
// from the moving streams so changing one sluice never redraws the landscape.
import {
  sheet,
  random,
  oval,
  path,
  line,
  linear,
  halo,
  grain,
} from '../fair/bellsInk.js'

const { sin, cos, PI } = Math
export const centres = [
  [136, 197],
  [360, 197],
  [584, 197],
  [248, 398],
  [472, 398],
]
export const fields = ['西の田', '中の田', '東の田']
export const side = 720

// In supply, upper outlet, lower inlet, lower outlet order. The path's
// direction matters as the white flecks travel along it toward the fields.
const inlets = centres.map(([x, y], i) => `M${x} ${i < 3 ? 110 : 296}V${y}`)
const upper = [
  'M136 197Q57 243 54 291L48 462Q49 500 93 548',
  'M136 197Q178 292 248 296',
  'M360 197Q316 292 248 296',
  'M360 197Q408 292 472 296',
  'M584 197Q527 292 472 296',
  'M584 197Q663 243 666 291L672 462Q671 500 627 548',
]
const lower = [
  'M248 398Q176 438 157 546',
  'M248 398Q302 429 320 546',
  'M472 398Q418 429 400 546',
  'M472 398Q544 438 563 546',
]
export const channels = [...inlets, ...upper, ...lower]
export const numbers = [
  [136, 121],
  [360, 121],
  [584, 121],
  [248, 321],
  [472, 321],
  [51, 356],
  [183, 263],
  [312, 263],
  [408, 263],
  [534, 263],
  [669, 356],
  [184, 464],
  [297, 464],
  [423, 464],
  [536, 464],
]
export function volumes(round, stream) {
  return [
    ...round.supply,
    ...stream.lower,
    ...stream.upstream,
    ...stream.downstream,
  ]
}
function terrain(g, r) {
  g.fillStyle = linear(
    g,
    0,
    0,
    0,
    719,
    [0, '#79a9b5'],
    [0.12, '#e9d8ac'],
    [0.21, '#9b9953'],
    [0.38, '#b1ac65'],
    [0.78, '#d1b878'],
    [1, '#777541'],
  )
  g.fillRect(0, 0, 720, 720)
  for (let n = 0; n < 750; n++) {
    const x = r() * 720,
      y = 134 + r() * 586
    oval(
      g,
      x,
      y,
      4 + r() * 50,
      4 + r() * 19,
      ['#3b532619', '#eae68e4c', '#86471c12', '#5a761b19'][n % 4],
      0.23 * sin(x),
    )
  }
  // Spires of rock, softer and lighter across the early morning haze.
  const ridges = [
    [37, 10, 55, 28, 34, 8, 24, 3, 16, 28, 42, 64, 47, 56, 38, 14, 36, 26, 49],
    [
      11, 35, 39, 53, 49, 61, 47, 42, 21, 47, 50, 73, 92, 65, 51, 53, 69, 29,
      18,
    ],
    [
      22, 31, 55, 79, 69, 77, 69, 62, 73, 76, 84, 95, 96, 94, 85, 60, 64, 47,
      52,
    ],
  ]
  for (const [j, h] of ridges.entries()) {
    const base = linear(
      g,
      0,
      0,
      0,
      104,
      [0, ['#697f7e', '#365758', '#213e33'][j]],
      [1, ['#d8d4b3', '#9cafa1', '#728553'][j]],
    )
    let top = h[0]
    for (let x = 0; x <= 720; x += 2) {
      const i = Math.floor(x / 40),
        m = x / 40 - i
      top +=
        (h[i] * (1 - m) + (h[i + 1] ?? h[i]) * m - top) * 0.51 + (r() - 0.5) * 4
      const y = top - r() * 4
      g.fillStyle = base
      g.fillRect(x, y, 2, 117 - y)
      for (let k = 0; k < 4; k++) {
        const p = y + r() * (108 - y)
        oval(
          g,
          x,
          p,
          r() * 3,
          r() * 5,
          ['#ecd38039', '#123b3c4d', '#33512633'][k % 3],
        )
      }
    }
  }
  halo(g, 464, 31, 154, '#ffedc3a1')
  oval(g, 464, 31, 17, 17, '#fff0c5d1')
  for (let n = 0; n < 54; n++)
    oval(
      g,
      350 + r() * 369,
      r() * 49,
      23 * r() + 5,
      0.5 + r() * 1.7,
      '#fff0ce32',
    )
  for (let x = 0; x < 720; x += 7) {
    const y = 108 + r() * 6,
      h = 7 + r() * 31 * (0.18 + Math.abs(x - 420) / 410)
    path(g, `M${x - 8} ${y}l8 ${-h} 7 ${h}Z`, r() > 0.5 ? '#285644' : '#446338')
  }
  const river = 'M-34 109 C166 134 230 94 398 109 S631 132 764 100'
  line(g, river, '#485b30', 41)
  line(g, river, '#695739', 29)
  line(g, river, '#84aeaf', 23)
  for (let i = 0; i < 300; i++) {
    const x = 720 * r(),
      y = 114 + sin(x / 78) * 6 + (r() - 0.5) * 12
    oval(g, x, y, 9 * r(), 0.4 + r(), r() > 0.5 ? '#ddf5df91' : '#346b793b')
  }
  for (let j = 0; j < 4; j++) {
    const x = 19 + 40 * j,
      y = 103 + 3 * sin(j),
      w = 24 + 20 * r()
    g.fillStyle = '#f1dfba'
    g.fillRect(x - w * 0.32, y - 14, w * 0.68, 16)
    g.fillStyle = '#4a3b2c'
    g.fillRect(x - 2, y - 12, 8, 14)
    if (j === 1) g.fillRect(x - 11, y - 42, 6, 34)
    path(
      g,
      `M${x - w * 0.56} ${y - 11}l${w * 0.27} -12h${w * 0.47}l${w * 0.27} 11q${-w * 0.43} 3 ${-w} 1z`,
      '#363e3a',
    )
  }
}
function tree(g, x, y, size, r) {
  oval(
    g,
    x + size * 0.35,
    y + size * 0.32,
    size * 0.95,
    size * 0.76,
    '#34381548',
    0.25,
  )
  for (let i = 0; i < 65; i++) {
    const rad = Math.sqrt(r()) * size * 0.77,
      angle = r() * PI * 2
    const dx = cos(angle) * rad,
      dy = sin(angle) * rad
    const c = (dx * 0.55 + dy * 0.86) / size + r() * 0.99
    const color =
      c > 0.9
        ? '#334227'
        : c > 0.62
          ? '#485c29'
          : c > 0.28
            ? '#59732d'
            : c > -0.12
              ? '#7f8d32'
              : '#adb448'
    oval(
      g,
      x + dx,
      y + dy,
      size * (0.1 + r() * 0.21),
      size * (0.14 + r() * 0.21),
      color,
    )
    oval(g, x + dx - 2, y + dy - 4, size * 0.1, size * 0.06, '#d0ca693f')
  }
}
function paddies(g, r) {
  for (let j = 0; j < 3; j++) {
    const x = 19 + j * 233,
      y = 531
    g.save()
    g.translate(x, y)
    const shape = new Path2D(
      'M8 1 L190 0 Q210 0 212 20 L211 136 Q210 158 196 160 L16 164 Q1 164 0 147 L-1 17Q0 0 8 1Z',
    )
    line(g, shape, '#695224', 18)
    line(g, shape, '#b39154', 13)
    line(g, shape, '#ceb174', 7)
    path(
      g,
      shape,
      linear(
        g,
        0,
        -4,
        48,
        167,
        [0, '#345740'],
        [0.3, '#5d9894'],
        [0.61, '#b4d4b1'],
        [1, '#4c7668'],
      ),
    )
    g.clip(shape)
    for (let i = 0; i < 430; i++)
      oval(g, r() * 220, r() * 165, 1 + r() * 9, r() * 0.9, '#ffffd385')
    for (let a = 0; a < 10; a++)
      for (let b = 0; b < 12; b++) {
        const px = 7 + b * 18 + 2 * r() + 5 * sin(a * 0.17),
          py = a * 17 + 5 + 3 * r()
        oval(g, px + 4, py + 2, 10, 3, '#183b2382')
        for (let i = -3; i <= 3; i++) {
          const dx = i * (r() + 1.85),
            dy = -5 - 15 * r()
          const blade = `M${px} ${py}q${dx * 0.4} ${dy * 0.95} ${dx} ${dy}`
          line(g, blade, i % 2 ? '#285424' : '#3c731c', 2.8)
          line(g, blade, i % 2 ? '#a6b336' : '#c0ca59', 0.8)
        }
      }
    g.restore()
  }
}
function banks(g, r) {
  for (const [color, width] of [
    ['#444122', 38],
    ['#846534', 35],
    ['#d2b476', 30],
    ['#846537', 24],
    ['#59492c', 18],
  ]) {
    for (const d of channels) line(g, d, color, width)
  }

  for (let i = 0; i < 42; i++) {
    const x = i % 2 ? 50 : 670,
      y = 289 + Math.floor(i / 2) * 10
    const dx = i % 4 > 1 ? 15 : -15
    oval(g, x + dx, y, r() * 4 + 2, r() * 5 + 3, '#403d25aa')
    oval(
      g,
      x + dx - 1,
      y - 2,
      r() * 4 + 2,
      r() * 4 + 3,
      r() > 0.5 ? '#958364' : '#c5b285',
    )
  }
}
function barn(g, x, y, w) {
  g.save()
  g.translate(x, y)
  g.rotate(0.11)
  g.scale(w / 126, w / 126)
  path(g, 'M-45 -33L73 -19L78 34L-37 40Z', '#41372365')
  g.fillStyle = '#d5bf8e'
  g.fillRect(-51, -20, 101, 54)
  g.fillStyle = '#4a3223'
  for (let x = -43; x < 44; x += 9) g.fillRect(x, 18, 4, 15)
  path(g, 'M-67 -29L61 -29L61 29L-67 29Z', '#53595a', '#282f2a', 3)
  path(g, 'M-67 -29L61 -29L43 0L-49 0Z', '#8c9892')
  for (let i = -64; i < 60; i += 4) {
    const dx = i < -48 ? -48 - i : i > 43 ? 43 - i : 0
    line(g, `M${i} -29l${dx} 29l${-dx} 29`, '#252a27c9', 1.8)
  }
  line(g, 'M-50 0H43', '#343531', 5)
  line(g, 'M-50 -1H43', '#bab596', 2)
  g.restore()
}
export function landscape() {
  const g = sheet(side, side, 1.5)
  const r = random(2016)
  terrain(g, r)
  const lane = 'M-10 460 Q176 460 200 361 T340 303 C478 328 431 498 709 523'
  line(g, lane, '#60462a63', 27)
  line(g, lane, '#d9b976', 22)
  line(g, lane, '#fde6a665', 15)
  for (let j = 0; j < 3700; j++) {
    const x = r() * 720,
      y = 132 + r() * 570
    line(
      g,
      `M${x} ${y}l${r() * 4 - 3} ${-r() * 6}`,
      r() > 0.5 ? '#85753166' : '#ebe29a98',
      1 + r() * 1.6,
    )
  }
  for (let i = 0; i < 48; i++) {
    const x = [
      r() * 60,
      244 + r() * 60 - 30,
      470 + r() * 60 - 30,
      675 + r() * 48,
    ][i % 4]
    tree(g, x, 139 + r() * 76, 9 + r() * 17, r)
  }
  for (const [x, y] of [
    [110, 402],
    [607, 403],
    [335, 364],
  ]) {
    for (let i = 0; i < 7; i++)
      tree(g, x + r() * 62 - 31, y + r() * 73 - 36, r() * 19 + 7, r)
  }
  barn(g, 109, 390, 78)
  barn(g, 348, 375, 61)
  barn(g, 619, 414, 76)
  paddies(g, r)
  banks(g, r)
  for (let i = 0; i < 3; i++) {
    const x = 120 + i * 222
    for (let j = 0; j < 37; j++) {
      const y = 543 + r() * 16,
        dx = r() * 50 - 25
      oval(g, x + dx, y, r() * 8, 0.5 + r(), '#d0e0c875')
    }
  }
  grain(g, 32)
  return g.canvas
}
