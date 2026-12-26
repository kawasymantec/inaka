// The same designs follow the vessel around its outside and reappear in
// the well. Work in a small local rectangle to keep the brush weight
// consistent as the circumference and usable height change.
import {
  width,
  row,
  circle,
  leaf,
  blossom,
  vine,
  wave,
} from './porcelainStudio.js'

const pi = Math.PI
function hue(pattern, form) {
  // Vary the grounds and the depth of the underglaze between kilns.
  const [body, line, wash, trim] = [
    ['#fcf9ec', '#18396c', '#6797bc', '#ac722d'],
    ['#ecf5f3', '#153a68', '#5087aa', '#b9883c'],
    ['#f6f3e5', '#1d355c', '#40788f', '#b28336'],
  ][form]
  const p = {
    body,
    line,
    wash,
    trim,
    light: '#fffcef',
    petal: '#d74228',
    heart: '#8a221d',
    green: '#367260',
  }
  switch (pattern) {
    case '唐草':
    case '青海波':
      return {
        ...p,
        petal: wash,
        heart: line,
        green: wash,
        trim: form === 0 ? line : trim,
      }
    case '竹':
      return {
        ...p,
        wash: form === 1 ? '#286657' : '#436888',
        green: form === 1 ? '#72916c' : '#658fb1',
      }
    case '菊':
      return {
        ...p,
        petal: ['#c84a2d', '#f3d69b', '#f7ebcc'][form],
        heart: line,
      }
    case '朝顔':
      return {
        ...p,
        petal: ['#5476b7', '#7655a1', '#3456a6'][form],
        heart: '#93afde',
      }
    case '桜':
      return { ...p, petal: '#f2b1aa', heart: '#a24358', green: '#7b8970' }
    case '梅':
      return {
        ...p,
        petal: ['#b2292b', '#d84339', '#b5233f'][form],
        heart: '#802132',
        green: '#365967',
      }
    case '紅葉':
      return {
        ...p,
        petal: ['#c94f23', '#a93625', '#cc3727'][form],
        heart: '#7c261a',
      }
    case '千鳥':
      return form === 2
        ? { ...p, body: '#b5d8d2', line: '#17485e', wash: '#6eaaa2' }
        : p
    case '蛍':
      return {
        ...p,
        body: ['#163453', '#174858', '#1b395f'][form],
        line: '#c9ded9',
        wash: '#568dab',
        trim: '#ecc67b',
        green: '#6da399',
        petal: '#ffe9ab',
      }
    default:
      return p
  }
}

function place(c, x, y, a, s, draw) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(s, s)
  draw()
  c.restore()
}
function stroke(c, d, ink, w = 1.45, fill) {
  const path = new Path2D(d)
  if (fill) {
    c.fillStyle = fill
    c.fill(path)
  }
  if (ink) {
    c.strokeStyle = ink
    c.lineWidth = w
    c.stroke(path)
  }
}
function shade(c, from, to, size) {
  const wash = c.createLinearGradient(0, 0, 0, -size)
  wash.addColorStop(0, from)
  wash.addColorStop(1, to)
  return wash
}
function ripple(c, p, x, y, s) {
  place(c, x, y, 0, s, () => {
    stroke(c, 'M-50 3 Q-18 -8 27 -4 Q48 -1 17 4 Q-3 8 -21 7', p.wash, 1.25)
    stroke(c, 'M-20 2 Q3 -1 9 0 M44 -2 Q67 1 37 7', p.wash, 0.8)
  })
}

function fish(c, p) {
  // Dilute the vermilion towards the ends of the forked tail.
  stroke(
    c,
    'M10 -3 C33 -5 44 -34 76 -17 C52 -12 54 12 18 5 C60 10 44 23 69 35 C37 42 32 11 10 5Z',
    p.petal,
    1,
    p.petal + '58',
  )
  for (const a of [
    'M14 0 C46 -6 45 -23 68 -18',
    'M14 0 C45 1 49 -12 58 -13',
    'M14 1 C41 10 36 25 61 33',
    'M14 4 Q32 11 43 29',
  ])
    stroke(c, a, p.petal + 'bb', 0.96)
  stroke(
    c,
    'M-37 10 C-27 29 -13 29 -5 30 Q-10 11 -18 6 M-19 -12 Q-9 -45 17 -30 L1 -9',
    p.petal,
    0.95,
    p.petal + '8e',
  )
  stroke(
    c,
    'M-53 0 C-49 -23 -24 -24 -10 -15 C3 -6 11 -6 21 -4 Q15 0 19 6 C-6 4 -4 20 -28 18 Q-48 17 -53 0Z',
    p.heart,
    1.15,
    shade(c, p.petal, p.heart, 34),
  )
  stroke(c, 'M-39 14 Q-24 1 -36 -15 M-32 15 Q-5 13 4 3', p.body, 1.3)
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 4 - j * 0.57; i++) {
      const x = -22 + 5.6 * j,
        y = -10 + 5.8 * i + (j % 2) * 2.9 + j * 1.15
      stroke(c, `M${x} ${y} q6 3 0 6`, '#fff3d5ae', 0.87)
    }
  circle(c, -44, -5, 4.57, p.light)
  circle(c, -44, -5, 3, p.line)
  circle(c, -45, -6, 1.1, p.light)
}
function goldfish(c, p, i) {
  ripple(c, p, 31, -41, 0.94)
  ripple(c, p, -59, 41, 0.74)
  for (const [x, y, r] of [
    [-47, -4, 3.4],
    [-56, -13, 4.5],
    [-51, -22, 1.8],
  ]) {
    circle(c, x, y, r, p.wash)
    circle(c, x + 0.4, y + 0.34, r * 0.68, p.body)
  }
  place(c, 5, 3, i % 2 ? 0.32 : -0.48, 0.9, () => fish(c, p))
  // Waterweed at alternating ends of the current.
  place(c, 65, 53, 0.38, 0.8, () => {
    stroke(c, 'M-18 9 Q8 -28 -3 -64', p.green, 1.4)
    for (let k = 0; k < 5; k++) {
      const x = -12 + k * 2.9,
        y = 1 - 12 * k
      place(c, x, y, k % 2 ? 0.77 : -0.93, 0.67, () =>
        stroke(
          c,
          'M0 0 C-14 -10 0 -31 4 -32 Q6 -8 0 0',
          p.green,
          1.1,
          p.green + 'ad',
        ),
      )
    }
  })
}

function sprig(c, p) {
  stroke(
    c,
    'M-90 57 C-83 -17 -59 -7 -40 -53 Q-32 -64 -22 -66 M-70 3 Q-45 -23 -14 -18 M-68 0 Q-71 -35 -61 -49',
    p.line,
    1.4,
  )
  for (const [x, y, a] of [
    [-30, -63, 0.37],
    [-38, -53, -0.09],
    [-63, -44, -1.52],
    [-61, -47, -0.8],
    [-12, -18, 0.55],
    [-19, -18, 1.07],
    [-1, 28, 1.05],
    [23, 8, 0.26],
    [29, -14, -0.7],
  ]) {
    place(c, x, y, a, 1, () => {
      stroke(
        c,
        'M0 0 Q34 -22 61 -4 Q42 -8 29 -3 Q13 4 0 0Z',
        p.line,
        0.8,
        shade(c, p.green, p.wash, 12),
      )
      stroke(c, 'M0 0 Q12 -6 25 -7', p.body, 0.74)
    })
  }
  for (let i = 0; i < 4; i++) {
    place(c, 3.1 * i, 72 - i * 44, 0.09, 1, () => {
      stroke(
        c,
        'M-6 0 Q-3 -27 -5 -42 L6 -42 Q3 -20 6 0Z',
        p.line,
        1.25,
        p.wash + 'cb',
      )
      stroke(c, 'M-8 0 Q-1 2 9 -1 M-7 -3 L-10 -7 M7 -3 L10 -5', p.line, 2.15)
      stroke(c, 'M2 -5 Q-1 -21 1 -40', p.body, 1.8)
    })
  }
  stroke(c, 'M4 26 Q36 9 42 -33 M7 27 L42 21', p.line, 1.42)
}

function bird(c, p, x, y, a, s) {
  place(c, x, y, a, s, () => {
    stroke(c, 'M-34 -3 L-53 0 L-33 3Z', p.line, 1, p.trim)
    stroke(c, 'M-18 1 Q-26 -24 -18 -34 Q-1 -30 9 -3', p.line, 1.4, p.wash)
    stroke(
      c,
      'M-38 -2 Q-34 -17 -17 -10 L-7 -5 C2 -6 10 -32 31 -30 Q27 -6 16 2 L40 8 Q37 15 32 19 L10 11 Q-3 20 -26 12 Q-35 9 -38 -2Z',
      p.line,
      1.35,
      p.line,
    )
    stroke(c, 'M-35 1 Q-9 3 -4 13 Q-26 17 -35 1', null, 0, p.light)
    stroke(c, 'M8 2 Q15 -3 24 -20 M13 4 Q17 2 21 -8', p.body, 1.1)
    circle(c, -28, -5, 2.1, p.body)
  })
}
function plovers(c, p) {
  bird(c, p, -31, -22, -0.09, 1.04)
  bird(c, p, 42, 13, 0.28, 0.72)
  ripple(c, p, -50, 29, 0.89)
  ripple(c, p, 43, 49, 0.99)
  stroke(c, 'M22 -36 Q44 -54 78 -44 M36 -38 Q50 -45 66 -42', p.wash, 1.01)
}
function light(c, p, x, y, r) {
  const halo = c.createRadialGradient(x, y, 0, x, y, r * 4.86)
  halo.addColorStop(0, '#f3df71b8')
  halo.addColorStop(1, '#debc5300')
  circle(c, x, y, r * 4.86, halo)
  circle(c, x, y, r, p.trim)
  circle(c, x + 0.23, y - 0.66, r * 0.74, p.petal)
}
function fireflies(c, p, i) {
  ripple(c, p, 50, 43, 0.93)
  for (const [x, y, a, s] of [
    [-68, 72, -0.55, 0.81],
    [-66, 73, 0.52, 1],
    [-51, 76, 0.1, 0.72],
    [-51, 78, 1.09, 0.62],
    [88, 77, -0.48, 0.49],
  ]) {
    place(c, x, y, a, s, () => {
      stroke(
        c,
        'M-4 0 Q-14 -85 13 -132 Q-4 -58 4 0',
        p.green,
        1.2,
        shade(c, p.wash, p.green, 102),
      )
      stroke(c, 'M0 -4 Q-5 -46 4 -102', p.line, 1.01)
    })
  }
  light(c, p, 31, -37, 6.31)
  light(c, p, -5, 10, 3.55)
  if (i % 2 === 0) light(c, p, 71, -11, 2.82)
}

function maple(c, p, x, y, a, s, iron) {
  place(c, x, y, a, s, () => {
    stroke(c, 'M0 -2 Q0 17 -16 30', p.heart, 1.47)
    for (let i = -3; i <= 3; i++) {
      const size = 1.1 - 0.044 * i * i
      place(c, 0, 0, i * 0.73, size, () => {
        stroke(
          c,
          'M0 4 L-14 -9 L-11 -11 L-17 -21 L-13 -20 L-17 -29 L-12 -26 L-13 -36 L-9 -32 L0 -58 L9 -32 L13 -36 L12 -26 L17 -28 L14 -19 L18 -22 L12 -11 L15 -10 Z',
          p.heart,
          0.77,
          shade(c, iron ? p.trim : p.petal, iron ? p.petal : p.heart, 56),
        )
        stroke(c, 'M0 3 L0 -44 M0 -12 L-9 -23 M0 -19 L8 -29', p.body, 1.01)
      })
    }
  })
}
function autumn(c, p) {
  ripple(c, p, 41, 29, 1.21)
  ripple(c, p, -55, 55, 0.8)
  maple(c, p, 38, 18, 1, 0.95, false)
  maple(c, p, -44, -14, -0.48, 0.77, true)
  maple(c, p, -30, 42, -1.29, 0.41, false)
}

function stamens(c, p, count, reach) {
  circle(c, 0, 0, reach * 0.35, p.trim)
  for (let i = 0; i < count; i++) {
    c.rotate((2 * pi) / count)
    const length = reach * (1 + 0.26 * Math.sin(i * 2.89))
    stroke(c, `M0 0 Q-1 -4 0 -${length}`, p.light, 1.09)
    circle(c, 0, -length, 1.66, p.trim)
  }
}
function flower(c, p, kind, x, y, s, a) {
  place(c, x, y, a, s, () => {
    const camellia = kind === '椿'
    const cherry = kind === '桜'
    const count = camellia ? 7 : 5
    const d = camellia
      ? 'M-3 -1 C-30 -21 -32 -45 -16 -48 Q-2 -55 11 -48 C32 -41 25 -12 -3 -1Z'
      : cherry
        ? 'M0 1 C-26 -11 -34 -40 -8 -51 L0 -41 L6 -52 C34 -49 25 -12 0 1Z'
        : 'M0 1 C-40 -18 -20 -50 0 -47 C31 -48 31 -10 0 1Z'
    for (let i = 0; i < count; i++) {
      c.rotate((2 * pi) / count)
      const t = 1 + 0.072 * Math.sin(i * 4.29)
      place(c, 0, 0, 0, t, () => {
        stroke(
          c,
          d,
          camellia ? p.body : p.heart,
          1.21,
          shade(c, p.heart, p.petal, 44),
        )
        for (let j = -2; j <= 2; j++) {
          stroke(
            c,
            `M${j} -4 Q${j * 2} -20 ${j * 5.46} -${25 + 5 * Math.sin(j + i)}`,
            p.light + '99',
            0.82,
          )
        }
      })
    }
    if (camellia) {
      for (let j = 0; j < 4; j++) {
        c.rotate(pi * 0.5)
        stroke(
          c,
          'M0 0 Q-22 -23 -7 -30 Q11 -37 15 -26 Q20 -10 0 0',
          p.body,
          1.22,
          shade(c, p.heart, p.petal, 29),
        )
      }
    }
    stamens(c, p, camellia ? 19 : 11, camellia ? 16 : 12)
  })
}
function branch(c, p, kind) {
  const camellia = kind === '椿'
  stroke(
    c,
    'M-99 44 Q-50 6 -32 8 Q-4 12 31 -32 L49 -59 L29 -38 Q-14 8 -35 3 Q-58 0 -99 40Z',
    p.line,
    0.9,
    p.line,
  )
  stroke(
    c,
    'M-57 16 Q-73 -3 -68 -21 L-76 -42 M-41 5 Q-51 -5 -34 -33 M14 -16 Q56 -22 89 -1 M8 -10 Q21 22 45 38',
    p.line,
    1.8,
  )
  const green = { ...p, wash: p.green }
  for (const [x, y, a] of [
    [-70, -13, -1.67],
    [-68, -11, -0.59],
    [-43, 7, 2.51],
    [14, -16, -1.56],
    [16, -11, 1.06],
    [51, -18, -0.55],
    [27, 23, 1.4],
  ]) {
    leaf(c, green, x, y, a, camellia ? 1.13 : 0.78)
  }
  flower(c, p, kind, -15, -7, camellia ? 1.12 : 0.9, 0.39)
  if (!camellia) flower(c, p, kind, -62, 24, 0.52, -0.26)
  flower(c, p, kind, 49, -25, 0.48, 0.58)
  if (kind === '桜') {
    for (const [x, y, a] of [
      [78, 14, 1.9],
      [37, 46, -1.53],
      [69, 46, 0.5],
    ]) {
      place(c, x, y, a, 0.56, () =>
        stroke(
          c,
          'M0 0 Q-26 -35 -4 -34 L0 -29 L5 -35 Q25 -30 0 0',
          p.heart,
          1.18,
          p.petal,
        ),
      )
    }
  } else {
    place(c, 57, 27, -0.92, 0.91, () => {
      stroke(
        c,
        'M0 3 C-22 -7 -10 -32 2 -30 C14 -29 20 -3 0 3Z',
        p.heart,
        1.32,
        shade(c, p.heart, p.petal, 18),
      )
      stroke(
        c,
        'M0 7 Q-12 4 -14 -13 L-1 -2 L13 -11 Q8 5 0 7Z',
        p.line,
        0.95,
        p.green,
      )
    })
  }
}

function morningGlory(c, p) {
  stroke(
    c,
    'M-98 -41 C-75 -5 -86 20 -32 3 S35 4 70 -28 C91 -54 52 -61 46 -40 C42 -23 61 -26 58 -34 M-86 -21 Q-68 -40 -33 -39 M4 -23 Q39 -11 58 28',
    p.line,
    1.49,
  )
  for (const [x, y, a] of [
    [-48, 8, 0.51],
    [-65, -4, -1.8],
    [39, -9, 1.46],
    [41, 3, -0.76],
  ]) {
    place(c, x, y, a, 0.83, () => {
      stroke(
        c,
        'M0 0 C18 -24 40 -15 42 3 Q51 -2 64 -4 Q56 14 32 22 Q15 37 0 0',
        p.line,
        1.4,
        p.green,
      )
      stroke(
        c,
        'M0 0 Q19 7 55 -1 M0 0 Q3 9 21 21 M0 0 Q15 -2 30 -10',
        p.light,
        1.12,
      )
    })
  }
  const g = c.createRadialGradient(-6, 0, 4, -6, 0, 53)
  g.addColorStop(0, p.light)
  g.addColorStop(0.36, p.heart)
  g.addColorStop(0.89, p.petal)
  g.addColorStop(1, p.line)
  place(c, -4, -6, 0.383, 1, () => {
    stroke(
      c,
      'M0 -49 Q35 -54 46 -16 Q61 14 27 40 Q-2 57 -31 40 Q-55 16 -46 -17 Q-37 -53 0 -49Z',
      p.line,
      1.3,
      g,
    )
    for (let k = 0; k < 5; k++) {
      c.rotate(pi * 0.4)
      stroke(
        c,
        'M-8 -7 Q-5 -17 0 -48 Q6 -13 8 -7 L0 1Z',
        null,
        0,
        p.light + 'd4',
      )
      for (let j = 0; j < 3; j++)
        stroke(
          c,
          `M5 -6 Q${18 + j * 3} -18 ${12 + j * 8} -${43 - j * 3}`,
          p.light + '63',
          0.65,
        )
    }
    circle(c, 0, 0, 7, p.light)
    circle(c, 0, 0, 2.71, p.trim)
  })
}

function design(c, p, pattern, i = 0) {
  switch (pattern) {
    case '金魚':
      return goldfish(c, p, i)
    case '竹':
      return sprig(c, p)
    case '朝顔':
      return morningGlory(c, p)
    case '千鳥':
      return plovers(c, p)
    case '蛍':
      return fireflies(c, p, i)
    case '紅葉':
      return autumn(c, p)
    case '椿':
    case '梅':
    case '桜':
      return branch(c, p, pattern)
    case '菊':
      return vine(c, p, 2)
    case '青海波':
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 3 - j; k++)
          wave(c, p, (-2 + j + 2 * k) * 32, (1 - j) * 26 + 20, 32)
      return
    default:
      return vine(c, p, 0)
  }
}

function exterior(c, p, pattern, shape, variant) {
  const y0 = shape === 2 ? 234 : 88
  const y1 = shape === 2 ? 668 : 623
  const h = y1 - y0
  c.save()
  c.beginPath()
  c.rect(0, y0, width, h)
  c.clip()
  if (pattern === '青海波') {
    const r = width / (shape === 0 ? 32 : 18)
    const rows = shape === 0 ? 4 : 6
    for (let j = 0; j <= rows + 1; j++)
      for (let i = -1; i <= width / (r * 2); i++) {
        c.save()
        c.translate((i * 2 + (j % 2)) * r, y0 + (j * h) / rows)
        c.scale(1, h / (rows * r))
        wave(c, p, 0, 0, r * 1.02)
        c.restore()
      }
  } else {
    // Front faces the shared U=0/1 meridian. Paint both halves of the
    // same repeat there, leaving the focal motif centred on first view.
    const count = [5, 3, 2][shape]
    for (let i = 0; i <= count; i++) {
      c.save()
      c.translate((i * width) / count, y0 + h * 0.5)
      c.scale(width / count / 200, h / 136)
      design(c, p, pattern, i % count)
      c.restore()
    }
  }
  c.restore()

  if (shape === 2) {
    for (let i = 0; i < 20; i++) {
      const x = (width * (i + 0.5)) / 20
      place(c, x, 157, -1.18, 1.74, () => {
        leaf(c, p, 0, 0, 0, 1.11)
        circle(c, -12, -8, 2.22, p.trim)
      })
    }
  }
  const rules = [
    [9, 7, p.trim],
    [37, 3, p.line],
    [y0 - 19, 5, p.line],
    [y1 + 11, 3, p.line],
    [y1 + 28, 7, p.line],
    [739, 3, p.line],
  ]
  if (variant % 2) rules.push([49, 3, p.wash], [y0 - 9, 2, p.line])
  if (variant % 3 === 0) rules.push([21, 6, p.line], [y1 + 48, 3, p.trim])
  if (variant % 3 === 1) rules.push([y1 + 46, 9, p.trim])
  for (const [y, h, color] of rules) {
    c.fillStyle = color
    c.fillRect(0, y, width, h)
  }
  const n = shape === 0 ? 78 : 52
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * width) / n
    if (variant % 2 === 0) circle(c, x, 61, shape === 0 ? 5.6 : 4, p.trim)
    else circle(c, x, y1 + 50, 4.6, p.line)
  }
  c.fillStyle = '#bfa990'
  c.fillRect(0, row - 7, width, 7)
}

function well(c, p, pattern, shape, variant) {
  const bowl = shape === 0
  c.save()
  c.translate(row * 0.5, row * 1.5)
  c.beginPath()
  c.arc(0, 0, 378, 0, pi * 2)
  c.clip()
  const ring = (r, w, color) => {
    c.strokeStyle = color
    c.lineWidth = w
    c.beginPath()
    c.arc(0, 0, r, 0, pi * 2)
    c.stroke()
  }
  if (bowl) {
    if (pattern === '青海波') {
      for (let j = 0; j < 13; j++)
        for (let k = 0; k < 7; k++)
          wave(c, p, -392 + (k * 2 + (j % 2)) * 67, -376 + j * 68, 67)
      circle(c, 0, 0, 196, p.body)
    } else {
      const n =
        pattern === '金魚' || pattern === '蛍' || pattern === '千鳥' ? 5 : 8
      for (let i = 0; i < n; i++) {
        place(c, 0, -268, 0, 1, () => {
          c.scale(8 / n, 1.04)
          design(c, p, pattern, i)
        })
        c.rotate((2 * pi) / n)
      }
    }
    ring(192, 3.2, p.line)
    if (variant % 3) ring(182, 1.89, p.trim)
  }
  ring(372, 3, p.trim)
  ring(362, 6, p.line)
  ring(350, 2, p.line)
  if (variant % 2) {
    for (let i = 0; i < 96; i++) {
      circle(c, 0, -339, 2.2, p.trim)
      c.rotate((2 * pi) / 96)
    }
  }
  c.save()
  const scale = bowl ? 1.56 : shape === 1 ? 0.72 : 0.38
  c.scale(scale, scale)
  if (pattern === '唐草' || pattern === '菊')
    blossom(c, p, pattern === '菊' ? 2 : 0, 0, 0, 91, 0.15)
  else if (pattern === '蛍') light(c, p, 0, 0, 16)
  else if (pattern === '金魚') {
    place(c, -8, 3, -0.67, 1.17, () => fish(c, p))
    ripple(c, p, 30, -74, 0.88)
    ripple(c, p, -41, 70, 0.86)
  } else design(c, p, pattern)
  c.restore()
  c.restore()
}

export function decorate(c, item) {
  const { pattern, form } = item
  const variant = Number(String(item.id).slice(-4)) || 0
  const p = hue(pattern, form)
  c.save()
  c.lineCap = c.lineJoin = 'round'
  c.fillStyle = p.body
  c.fillRect(0, 0, width, row * 2)
  exterior(c, p, pattern, form, variant)
  well(c, p, pattern, form, variant)
  // The seal faces the viewer under a clean foot ring. A separate
  // circular atlas avoids pinching the glyphs at the centre of the base.
  c.translate(1.5 * row, 1.5 * row)
  circle(c, 0, 0, 376, '#b9a892')
  circle(c, 0, 0, 345, p.body)
  c.rotate(((variant % 7) - 3) * 0.02)
  c.lineWidth = 9
  c.strokeStyle = c.fillStyle = p.line
  c.strokeRect(-117, -117, 234, 234)
  c.lineWidth = 3
  c.strokeRect(-104, -104, 208, 208)
  c.font = 'bold 87px "Yu Mincho","Noto Serif CJK JP",serif'
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  // Keep the two-character seals legible even on the smaller cup base.
  const seal = {
    橋のたもとの店: '橋本',
    焼き上がりの店: '焼成',
    小さな窯: '小窯',
    大屋根の工房: '大屋',
    奥の窯: '奥窯',
    沢のほとりの店: '沢辺',
  }
  c.fillText(seal[item.shop] ?? item.shop.slice(0, 2), 0, -43, 183)
  c.fillText('之印', 0, 48)
  c.restore()
}
