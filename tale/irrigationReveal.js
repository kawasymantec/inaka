import {
  random,
  oval,
  path,
  line,
  linear,
  halo,
  grain,
} from '../fair/bellsInk.js'

// A fragment of a Nabeshima plate. The cobalt wash bleeds along the outside
// of each petal, leaving the white porcelain visible in the middle.
export function lotus(g) {
  const r = random(235)
  g.save()
  g.translate(360, 360)
  g.rotate(-0.113)
  const piece = new Path2D(
    'M-230 -159Q-65 -304 152 -225L166 -192 149 -128 187 -92 180 -65 220 7 199 54 211 134 159 157 151 178 45 192 22 213 -17 204 -57 221 -141 194 -164 139 -162 84 -207 23 -188 -25 -217 -88 -214 -106Z',
  )
  g.save()
  g.shadowColor = '#051c1ea8'
  g.shadowBlur = 56
  g.shadowOffsetY = 36
  g.translate(0, 19)
  path(g, piece, '#545e56', '#101d19', 3)
  g.restore()
  for (let y = 16; y > 0; y -= 2) {
    g.save()
    g.translate(0, y)
    path(g, piece, y < 6 ? '#bdac8a' : '#867b5c', '#564e39', 1)
    g.restore()
  }
  path(
    g,
    piece,
    linear(
      g,
      -103,
      -166,
      99,
      181,
      [0, '#fffbe6'],
      [0.2, '#d8e4d8'],
      [0.44, '#edead9'],
      [0.9, '#abc7c9'],
      [1, '#e3e7db'],
    ),
    '#beb497',
    3,
  )
  g.clip(piece)
  for (let i = 0; i < 82; i++) {
    const x = r() * 540 - 270,
      y = r() * 540 - 270
    line(
      g,
      `M${x} ${y}l${r() * 26} ${r() * 42 - 21}l${r() * 41} ${r() * 32 - 16}`,
      '#5d6a6920',
      1,
    )
  }
  for (const [i, w] of [5, 2, 17, 3, 5].entries()) {
    line(
      g,
      `M-265 ${-166 + i * 12}Q-58 ${-315 + i * 13} 201 ${-231 + i * 12}`,
      i === 2 ? '#174673ae' : '#11396d',
      w,
    )
  }
  for (let k = -6; k <= 6; k++) {
    const x = k * 31,
      y = -226 + 0.0012 * (x - 25) ** 2
    oval(g, x, y, 5, 4, '#eaf2e1', 0.0024 * x)
  }
  const ink = '#153f77'
  line(g, 'M-11 232C-52 134 57 77 3 20', ink, 7)
  line(g, 'M36 248C-51 112 2 121 -117 110', ink, 4)
  line(g, 'M4 223Q50 143 83 95', ink, 4)
  path(
    g,
    'M40 151C66 108 97 16 158 60C206 96 165 161 125 154C85 146 99 97 40 151Z',
    '#3474a3a1',
    ink,
    5,
  )
  for (let i = 0; i < 12; i++) {
    const a = i * 0.51
    line(
      g,
      `M112 94Q${104 + 32 * Math.cos(a)} ${102 + 38 * Math.sin(a)} ${110 + 56 * Math.cos(a)} ${98 + 43 * Math.sin(a)}`,
      '#154b81b9',
      2,
    )
  }
  path(
    g,
    'M-110 122 C-227 72 -149 24 -84 67 C-51 87 -30 114 -89 112L-48 150Q-66 178 -110 122Z',
    '#2b5995ae',
    ink,
    5,
  )
  for (let i = 0; i < 10; i++) {
    line(
      g,
      `M-100 99Q-115 ${62 + 7 * i} ${-121 - 32 * Math.cos(i * 0.35)} ${55 + i * 10}`,
      '#203d7ba5',
      2,
    )
  }
  for (let i = -3; i <= 3; i++) {
    g.save()
    g.translate(0, 26)
    g.rotate(0.385 * i)
    const petal =
      'M0 0Q-65 -61 -22 -112Q0 -141 0 -159Q12 -135 26 -116Q72 -50 0 0Z'
    path(
      g,
      petal,
      linear(
        g,
        0,
        -155,
        0,
        0,
        [0, '#235394'],
        [0.21, '#698eae'],
        [0.58, '#d4e0df'],
        [0.9, '#3266a0'],
        [1, '#143775'],
      ),
      ink,
      4,
    )
    for (let j = -3; j <= 3; j++) {
      line(g, `M0 -11Q${j * 16} -68 ${j * 2} -139`, '#173d797c', 1 + r())
    }
    g.restore()
  }
  oval(g, 0, 0, 39, 16, '#e5e3cb')
  for (let i = 0; i < 13; i++) oval(g, -30 + i * 5, r() * 11 - 5, 2, 3, ink)
  for (const j of [-1, 1]) {
    g.save()
    g.scale(j, 1)
    path(g, 'M5 27Q-5 -6 59 -8Q116 -7 132 -21Q83 65 5 27Z', '#b3cbd2', ink, 4)
    for (let i = 0; i < 7; i++) {
      line(
        g,
        `M11 22Q${36 + i * 3} ${-25 + i * 8} 118 -11`,
        '#1e4c86a1',
        1.6 + r(),
      )
    }
    g.restore()
  }
  for (let i = 0; i < 1100; i++)
    oval(
      g,
      r() * 520 - 260,
      r() * 520 - 260,
      0.3 + r() * 0.8,
      0.3 + r() * 0.9,
      r() > 0.3 ? '#00090722' : '#fffef1b2',
    )
  halo(g, -85, -116, 114, '#fffce454')
  for (const [x, y, size] of [
    [54, 79, 13],
    [-152, 51, 10],
    [-129, -133, 4],
    [126, -52, 18],
    [103, -26, 6],
    [29, 95, 5],
  ]) {
    oval(g, x + 2, y + 5, size, size * 0.94, '#11234563')
    oval(
      g,
      x,
      y,
      size,
      size * 0.94,
      linear(
        g,
        x,
        y - size,
        x,
        y + size,
        [0, '#a4c8d394'],
        [0.35, '#3b648267'],
        [1, '#f4fff0d9'],
      ),
    )
    oval(
      g,
      x - size * 0.35,
      y - size * 0.48,
      size * 0.25,
      size * 0.13,
      '#fffff6',
      -0.43,
    )
  }
  grain(g, 20)
  g.restore()
}
