// Painted labels and glazes are wrapped around a hand-turned profile. The
// same profile is used when a cork grazes a neck, a lid or a curved shoulder.
import {
  pi,
  tau,
  box,
  oval,
  path,
  line,
  ring,
  fade,
  glow,
  halo,
  text,
  paint,
  grain,
  crest,
  sans,
} from './shootingPaint.js'
const { sin, cos, asin, hypot, sqrt, abs, min, max, pow } = Math
const bone = '#fff2cf',
  indigo = '#0c3570',
  gold = '#deb35d',
  red = '#ad1d11'
const clamp = (x) => max(0, min(1, x))

function vertical(g, s, x, y, size, step, color, face) {
  for (const glyph of s) {
    text(g, glyph, x, y, size, color, size, face)
    y += step
  }
}
function waves(g, y, color, span = 34, n = 6) {
  g.strokeStyle = color
  g.lineWidth = 1.9
  for (let i = 0; i < n; i++) {
    const v = y + span * 0.44 * i
    for (let j = -1; j <= 200 / span + 1; j++) {
      const u = span * (j + 0.5 * (i % 2))
      for (let k = 0; k < 4; k++) {
        g.beginPath()
        g.arc(u, v, max(1, span * (0.56 - 0.12 * k)), pi, 2 * pi)
        g.stroke()
      }
    }
  }
}
// Kinpaku, cobalt waves, paired stems and hand painted plum blossom.
function glaze(g, white) {
  const color = white ? indigo : '#f3e1bd',
    base = white ? '#f0efdf' : '#173974'
  box(g, 0, 0, 200, 260, base)
  for (const [y, width] of [
    [4, 5],
    [11, 2],
    [38, 3],
    [43, 1],
    [90, 1],
    [211, 1],
    [220, 4],
    [245, 3],
  ]) {
    box(g, 0, y, 200, width, color)
  }
  for (let i = 0; i < 28; i++) {
    const u = i * 7.5
    oval(g, u, 24, 1.6, 8, color)
    oval(g, u, 233, 1.8, 9, color, -0.27)
  }
  box(g, 0, 49, 200, 36, white ? '#193668' : '#b13319')
  waves(g, 62, '#f9e3b0', 24, 3)
  g.save()
  g.translate(0, -9)
  line(g, color, 4, 24, 221, 33, 189, 56, 167, 68, 141, 103, 129, 134, 98)
  line(g, color, 2, 55, 168, 91, 160, 121, 166, 155, 138)
  line(g, color, 2, 68, 141, 64, 121, 50, 108)
  for (const [u, v, r] of [
    [44, 172, 12],
    [84, 134, 14],
    [67, 117, 8],
    [102, 165, 9],
    [127, 119, 12],
    [150, 143, 11],
    [37, 206, 7],
  ]) {
    for (const d of [-1, 1])
      oval(g, u + 11 * d, v + 12, 13, 3, d === 1 ? color : '#518372', -0.87 * d)
    crest(g, u, v, r, color, gold)
    crest(g, u, v, r * 0.78, white ? '#c72f14' : '#fff3ce', gold)
    ring(g, u, v, r * 0.28, 0.94, white ? bone : red)
  }
  g.restore()
  if (!white) waves(g, 195, gold, 32, 2)
  else {
    for (let i = 0; i < 5; i++)
      line(
        g,
        '#375c8e',
        1.5,
        58 - i * 7,
        199 + i * 1.8,
        113,
        201 + i * 2,
        153,
        195 + i * 2.5,
      )
  }
  for (const y of [1, 89, 215, 252]) box(g, 0, y, 200, 2.6, gold)
}

function daruma(g) {
  box(g, 0, 0, 200, 260, '#c52410')
  const ink = '#1c0e08'
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9
    oval(g, 100 + cos(a) * 91, 137 + sin(a) * 122, 15, 4.5, gold, a - 0.42)
  }
  oval(g, 100, 96, 77, 76, '#76240e')
  oval(g, 100, 94, 76, 76, gold)
  oval(
    g,
    100,
    93,
    72,
    72,
    fade(g, 100, 22, 100, 158, '#c38641', '#ffe7af', '#f4d6a2'),
  )
  for (const d of [-1, 1]) {
    g.save()
    g.translate(100, 92)
    g.scale(d, 1)
    for (let k = 0; k < 5; k++) {
      g.strokeStyle = ink
      g.lineWidth = 3.2
      g.beginPath()
      g.moveTo(8, -13 - k * 1.4)
      g.bezierCurveTo(13, -46 - k, 37, -39 - k, 51, -27 - k * 3)
      g.stroke()
      g.beginPath()
      g.moveTo(3, 30)
      g.bezierCurveTo(25, 16 - k, 42, 45 - k * 3, 59, 3 + k)
      g.stroke()
    }
    oval(g, 24, -6, 20, 21, ink, 0.18)
    oval(g, 24, -6, 17.8, 18.6, '#ffffe4', 0.18)
    oval(g, 22, -5, 11.7, 13, '#180c08')
    oval(g, 19, -9, 2, 2, '#ffffff')
    line(g, '#6a2b16', 2, 5, -5, 10, 12, 7, 17)
    for (let j = 0; j < 7; j++) {
      const s = j * 2.49
      line(g, ink, 2.8, 9 + s, 42, 4 + s * 0.85, 50, 7 + s * 2, 70 - j * 2)
      line(g, gold, 3, 42 + s, 97, 44 + s, 120, 40 + s, 139)
    }
    g.restore()
  }
  oval(g, 100, 124, 10, 3, '#8e2612')
  text(g, '福', 100, 204, 56, '#6a1d0f', 67)
  text(g, '福', 98, 202, 56, '#f3c961', 67)
}

function tea(g) {
  box(g, 0, 0, 200, 260, '#135541')
  for (const y of [7, 12, 41, 46, 214, 246, 251]) box(g, 0, y, 200, 1.9, gold)
  for (let i = 0; i < 50; i++) {
    const x = 100 + sin(i * 5) * 75,
      y = 104 + 79 * sin(i * 17)
    oval(g, x, y, 21, 4.8, i % 2 ? '#a8bc61' : '#b89546', i * 1.1)
  }
  waves(g, 223, '#c8a052', 26, 3)
  box(g, 68, 34, 64, 176, '#dfb55f')
  box(g, 71, 38, 58, 168, '#f8e8c0')
  vertical(g, '上煎茶', 100, 70, 43, 46, '#153326')
  box(g, 109, 180, 14, 18, '#ab2718')
  text(g, '茶', 116, 189, 11, bone)
}
function mandarin(g) {
  box(g, 0, 0, 200, 260, '#f7a210')
  for (let j = 0; j < 33; j++) {
    const a = (j / 33) * tau
    path(
      g,
      '#faca31',
      100,
      85,
      100 + 245 * cos(a),
      85 + 245 * sin(a),
      100 + 245 * cos(a + 0.09),
      85 + 245 * sin(a + 0.09),
    )
  }
  box(g, 0, 26, 200, 74, '#cf3a15')
  text(g, 'みかん', 100, 64, 46, bone, 142, sans)
  for (const x of [82, 130]) {
    oval(g, x, 157 + x * 0.1, 45, 46, '#c06611')
    oval(g, x, 154 + x * 0.1, 42, 43, '#ffefb9')
    for (let i = 0; i < 9; i++) {
      const theta = (tau * i) / 9
      g.beginPath()
      g.moveTo(x, 154 + x * 0.1)
      g.arc(x, 154 + x * 0.1, 39, theta, theta + 0.64)
      g.closePath()
      g.fillStyle = '#fa7d0c'
      g.fill()
    }
    oval(g, x + 20, 131, 25, 6, '#31603c', -0.7)
  }
  box(g, 0, 222, 200, 21, '#c4370e')
  text(g, '果汁入り', 100, 232, 14, bone, 113, sans)
}
function soda(g) {
  box(g, 0, 0, 200, 260, '#47b9cd')
  box(g, 0, 21, 200, 143, '#0d508a')
  for (let i = 0; i < 76; i++) {
    const a = i * 2.37
    ring(
      g,
      100 + 86 * sin(a),
      127 + cos(12 * a) * 118,
      3 + 2 * sin(a * 0.83),
      1,
      '#dff9f68a',
    )
  }
  line(g, '#eee8d6', 8, 0, 143, 70, 155, 165, 128, 200, 117)
  g.save()
  g.rotate(-0.12)
  text(g, 'サイダー', 90, 102, 46, '#ffffff', 150, sans)
  g.restore()
  crest(g, 100, 191, 19, bone, '#b53b19')
  text(g, '炭酸飲料', 100, 229, 19, indigo, 110)
}
function biscuit(g) {
  box(g, 0, 0, 200, 260, '#bd2415')
  for (let i = 0; i < 8; i++) box(g, i * 29 - 4, 0, 6, 260, '#fff5db19')
  for (const y of [7, 13, 218, 237, 244]) box(g, 0, y, 200, 2, gold)
  for (let j = 0; j < 15; j++) {
    const a = j * 3.52
    oval(g, 96 + 60 * cos(a), 159 + 41 * sin(a), 16, 8, '#301e0e', a)
    oval(
      g,
      95 + 60 * cos(a),
      156 + 41 * sin(a),
      15,
      7,
      j % 3 ? '#d78b33' : '#ffca6e',
      a,
    )
  }
  text(g, '手焼き', 98, 35, 17, gold, 86)
  text(g, 'あられ', 100, 81, 47, bone, 144)
  crest(g, 100, 151, 28, bone, '#d68b28')
}
function ramune(g) {
  box(
    g,
    0,
    0,
    200,
    262,
    fade(
      g,
      0,
      0,
      0,
      260,
      '#55c6cf',
      '#295766',
      '#40a9ae',
      '#c7f5eb',
      '#46a6b2',
      '#307c8d',
    ),
  )
  for (let i = 0; i < 7; i++) box(g, i * 29, 132, 1, 110, '#eeffff44')
  box(g, 0, 135, 200, 81, '#f8eac5')
  box(g, 0, 140, 200, 3, '#8e2515')
  box(g, 0, 210, 200, 3, '#8e2515')
  text(g, '涼', 100, 171, 63, '#0a6083', 83)
  text(g, 'ラムネ', 100, 198, 17, '#17285e', 90, sans)
}
function chestnut(g, x, y, r) {
  const c = glow(
    g,
    x - r * 0.34,
    y - r * 0.3,
    r * 1.13,
    '#ffca55',
    '#b05518',
    '#602208',
  )
  oval(g, x, y, r, r * 0.83, c)
  path(
    g,
    c,
    x - r * 0.91,
    y - r * 0.34,
    x - 0.1 * r,
    y - r * 1.09,
    x + r * 0.78,
    y - r * 0.47,
  )
  oval(g, x, y + r * 0.6, r * 0.715, r * 0.26, '#cb8c49')
  oval(g, x - r * 0.33, y - r * 0.36, r * 0.25, r * 0.09, '#ffec8eb5', -0.6)
}
function printBox(g, kind) {
  const pear = kind === 'pear',
    water = kind === 'jelly'
  const tint = pear ? '#edb543' : water ? '#19365d' : '#6d2117'
  box(g, 0, 0, 200, 260, tint)
  if (water) {
    waves(g, 12, '#c8ba83', 36, 18)
    for (const d of [1, -1]) {
      g.save()
      g.translate(100, 127)
      g.scale(d, d)
      oval(g, 49, 39, 15, 65, '#cf4d1d', 0.39)
      path(g, '#c84722', 67, -20, 79, -52, 69, -62, 62, -33, 42, -51, 45, -22)
      oval(g, 33, 79, 3, 4, '#241810')
      g.restore()
    }
    box(g, 73, 25, 54, 210, bone)
    vertical(g, '水ようかん', 100, 54, 37, 36, '#193558')
  } else if (pear) {
    for (let i = 0; i < 10; i++) {
      const x = i * 22
      line(g, '#f8d572', 1, x, 0, x, 260)
    }
    for (const [x, y, r] of [
      [34, 54, 52],
      [156, 216, 62],
    ]) {
      oval(
        g,
        x,
        y,
        r,
        r * 0.927,
        glow(g, x - 13, y - 17, r * 1.29, '#fff390', '#e4a230', '#a95314'),
      )
      for (let i = 0; i < 152; i++) {
        const a = i * 2.41,
          d = r * sqrt(i / 180)
        oval(g, x + d * cos(a), y + d * sin(a), 0.8, 1.2, '#ab651977')
      }
      line(g, '#6c3911', 4, x, y - r * 0.83, x + 13, y - r - 22)
      oval(g, x - 29, y - r * 0.89, 38, 10, '#3f6b30', 0.61)
    }
    box(g, 80, 27, 53, 207, '#fff3c9')
    vertical(g, '梨もなか', 107, 54, 44, 49, '#4c2d14')
    vertical(g, '伊万里', 155, 44, 21, 22, '#442e16')
    box(g, 49, 184, 20, 26, '#ad2a0e')
    text(g, '梨', 59, 196, 17, bone)
  } else {
    for (let i = 0; i < 48; i++) {
      const x = 109 + 99 * sin(i * 7.14),
        y = 129 + 128 * cos(i * 3.34)
      crest(g, x, y, 7, '#be752b', '#6b200e')
    }
    oval(g, 100, 120, 92, 100, '#e8b85a')
    oval(g, 100, 120, 86, 94, '#f4db9a')
    chestnut(g, 133, 164, 38)
    chestnut(g, 76, 155, 43)
    text(g, '栗饅頭', 99, 82, 45, '#551811', 149)
    text(g, '六個入', 100, 233, 15, bone)
  }
  for (let y of [4, 10, 250, 256]) box(g, 3, y, 194, 2.3, '#ffe1a376')
  box(g, 4, 3, 2.4, 254, '#fff6ce94')
  box(g, 194, 3, 2.5, 254, '#502509ab')
}

function carton(g, w, h, kind, left) {
  // A top flap and a narrow folded side are visible from the counter.
  const edge = left ? 1 : -1,
    x = left ? 0 : 9,
    tw = w - 9
  const color =
    kind === 'pear' ? '#c17920' : kind === 'jelly' ? '#153454' : '#802119'
  g.save()
  g.translate(x, 6)
  path(g, color, 0, 0, 9 * edge, -6, tw + 9 * edge, -6, tw, 0)
  path(g, '#fff3b64b', 0, 0, 9 * edge, -6, tw + 9 * edge, -6, tw, 0)
  const r = left ? tw : 0
  path(g, color, r, 0, r + 9 * edge, -6, r + 9 * edge, h - 17, r, h - 6)
  path(g, '#15090886', r, 0, r + 9 * edge, -6, r + 9 * edge, h - 17, r, h - 6)
  line(g, '#e6a46877', 1, r, 2, r + 8 * edge, -4, r + 8 * edge, h - 18)
  line(g, '#140708', 0.63, 1, -0.2, tw - 1, -0.2)
  g.save()
  g.scale(tw / 200, (h - 6) / 260)
  printBox(g, kind)
  g.restore()
  box(
    g,
    0,
    0,
    tw,
    h - 6,
    fade(g, 0, 0, tw, h - 6, '#fff6ac32', '#fff1e400', '#1d060134'),
  )
  box(
    g,
    0,
    0,
    tw,
    h - 6,
    fade(g, 0, 0, tw, 0, '#270e0b59', '#ffebcf14', '#ffebcf00', '#12050838'),
  )
  box(g, 0, 0, tw, 1.25, '#ffecafcc')
  g.restore()
}

function fox(g, w, h) {
  g.save()
  g.scale(w / 184, h / 252)
  g.translate(92, 0)
  // Painted festival mask. The straps and tassels lie clear of the cheeks.
  for (const side of [-1, 1]) {
    g.save()
    g.scale(side, 1)
    line(g, '#5d0b09', 5, 67, 122, 85, 131, 85, 162)
    line(g, '#ef6f40', 1.3, 68, 121, 85, 130, 84, 160)
    oval(g, 85, 160, 6, 7, glow(g, 82, 159, 9, '#fff4b6', '#cb8c30', '#54280c'))
    for (let j = 0; j < 10; j++)
      line(
        g,
        j % 3 ? '#ac2011' : '#e34525',
        1.8,
        85 + j * 0.3 - 1,
        167,
        78 + j * 1.4,
        219 + 4 * sin(j),
      )
    g.restore()
  }
  function outline() {
    g.beginPath()
    g.moveTo(0, 44)
    g.bezierCurveTo(15, 44, 27, 46, 33, 41)
    g.quadraticCurveTo(67, 1, 79, 3)
    g.quadraticCurveTo(92, 12, 69, 89)
    g.bezierCurveTo(83, 134, 60, 166, 44, 186)
    g.bezierCurveTo(30, 205, 21, 239, 0, 240)
    g.bezierCurveTo(-21, 239, -30, 205, -44, 186)
    g.bezierCurveTo(-60, 166, -83, 134, -69, 89)
    g.quadraticCurveTo(-92, 12, -79, 3)
    g.quadraticCurveTo(-67, 1, -33, 41)
    g.bezierCurveTo(-27, 46, -15, 44, 0, 44)
    g.closePath()
  }
  g.lineCap = 'round'
  outline()
  g.fillStyle = glow(g, -17, 88, 148, '#fffff2', '#fffae5', '#c4a677')
  g.fill()
  g.strokeStyle = '#d7ab61'
  g.lineWidth = 2
  g.stroke()
  g.save()
  g.clip()
  for (const d of [1, -1]) {
    g.save()
    g.scale(d, 1)
    const ruby = fade(
      g,
      0,
      15,
      0,
      205,
      '#7b0d08',
      '#da3f21',
      '#9e160e',
      '#7b0f09',
    )
    halo(g, 45, 125, 52, 84, d < 0 ? '#896147ad' : '#76442ee0', 0.45)
    halo(g, 42, 151, 33, 49, d < 0 ? '#fffdebfc' : '#fff9d7b0', 0.61)
    g.fillStyle = ruby
    g.beginPath()
    g.moveTo(39, 50)
    g.quadraticCurveTo(51, 29, 74, 13)
    g.quadraticCurveTo(79, 41, 62, 78)
    g.quadraticCurveTo(59, 65, 39, 50)
    g.fill()
    path(g, '#611807', 53, 47, 71, 23, 62, 62)
    path(g, gold, 59, 50, 69, 33, 63, 55)
    // Slotted black eyes beneath two raised, flame-coloured ridges.
    g.beginPath()
    g.moveTo(11, 130)
    g.bezierCurveTo(18, 105, 46, 118, 61, 97)
    g.bezierCurveTo(48, 128, 29, 138, 11, 130)
    g.fillStyle = '#180e10'
    g.fill()
    g.lineWidth = 2
    g.strokeStyle = '#927351'
    g.stroke()
    g.beginPath()
    g.moveTo(17, 133)
    g.quadraticCurveTo(47, 142, 61, 110)
    g.strokeStyle = '#f9d6a2'
    g.lineWidth = 3
    g.stroke()
    g.beginPath()
    g.moveTo(12, 125)
    g.bezierCurveTo(23, 95, 51, 106, 62, 80)
    g.bezierCurveTo(56, 116, 25, 104, 12, 125)
    g.fillStyle = ruby
    g.fill()
    path(g, ruby, 4, 72, 12, 57, 18, 73, 11, 106)
    oval(g, 36, 82, 9, 4.4, ruby, -0.74)
    oval(g, 36, 82, 5, 1.4, '#f8c57c', -0.74)
    for (let j = 0; j < 3; j++) {
      const y = 134 + 14 * j
      path(
        g,
        j === 1 ? gold : ruby,
        67 - 4 * j,
        y - 10,
        71 - 4 * j,
        y - 4,
        32 - j * 4,
        y + 18,
      )
    }
    halo(g, 19, 175, 18, 53, '#41221380', 0.21)
    g.restore()
  }
  halo(g, 0, 151, 18, 71, '#fffde9e8')
  halo(g, -6, 157, 5, 52, '#fffdfdec')
  oval(g, 0, 193, 23, 17, glow(g, -4, 187, 31, '#f9ede0', '#d9b698', '#95765a'))
  path(g, '#271412', -15, 182, 0, 178, 15, 182, 6, 193, -6, 193)
  line(g, '#674433', 2.4, -8, 182, 3, 181)
  line(g, '#391814', 1.92, 0, 191, 0, 201)
  g.beginPath()
  g.moveTo(-25, 196)
  g.quadraticCurveTo(-11, 207, 0, 201)
  g.quadraticCurveTo(11, 207, 25, 196)
  g.quadraticCurveTo(0, 227, -25, 196)
  g.fillStyle = '#811b12'
  g.fill()
  oval(g, 0, 206, 11.6, 2, '#321819')
  oval(g, -21, 58, 8, 2.6, '#ffffffb2', -0.24)
  box(
    g,
    -91,
    0,
    181,
    244,
    fade(g, -82, 0, 82, 0, '#b26f332b', '#ffdf9d05', '#00081800', '#00041339'),
  )
  g.restore()
  g.restore()
}

// Radius of each turned object as a fraction of its widest point.
function curve(knots) {
  return (t) => {
    let i = 1
    while (i < knots.length - 1 && t > knots[i][0]) i++
    const [y0, r] = knots[i - 1],
      [y1, R] = knots[i]
    const f = clamp((t - y0) / (y1 - y0))
    return r + (R - r) * f * f * (3 - 2 * f)
  }
}
const bottle = curve([
  [0, 0.49],
  [0.09, 0.49],
  [0.11, 0.435],
  [0.26, 0.45],
  [0.344, 0.81],
  [0.38, 0.83],
  [0.464, 0.57],
  [0.528, 0.79],
  [0.62, 0.94],
  [0.94, 0.96],
  [1, 0.875],
])
const vase = curve([
  [0, 0.522],
  [0.036, 0.554],
  [0.17, 0.38],
  [0.241, 0.363],
  [0.532, 0.979],
  [0.625, 1],
  [0.772, 0.925],
  [0.94, 0.536],
  [0.98, 0.534],
  [1, 0.47],
])
const jar = curve([
  [0, 0.42],
  [0.026, 0.478],
  [0.068, 0.444],
  [0.148, 0.746],
  [0.265, 0.93],
  [0.52, 0.999],
  [0.735, 0.935],
  [0.96, 0.638],
  [1, 0.61],
])
const roundCan = (t) => (t < 0.065 || t > 0.938 ? 0.952 : 1)
const belly = (t) =>
  Math.min(
    1,
    sqrt(max(0.004, 1 - ((t - 0.55) / 0.56) ** 2)) * (0.96 + t * 0.076),
  )
const mask = (t) =>
  t < 0.17 ? 0.88 : t < 0.59 ? 0.828 : max(0.15, 0.82 - 1.49 * (t - 0.59))
const profile = {
  fox: mask,
  daruma: belly,
  jar,
  vase,
  ramune: bottle,
  tea: roundCan,
  mandarin: roundCan,
  soda: roundCan,
  biscuit: roundCan,
}
const painters = {
  tea,
  mandarin,
  soda,
  biscuit,
  ramune,
  daruma,
  vase: (g) => glaze(g, true),
  jar: (g) => glaze(g, false),
}

// The three-dimensional stand prints the same artwork on its prizes.
export function wrapper(g, kind) {
  if (kind === 'fox') fox(g, 200, 260)
  else if (painters[kind]) painters[kind](g)
  else printBox(g, kind)
}

function lathe(g, w, h, kind) {
  const radius = profile[kind],
    can = radius === roundCan
  const glazed = radius === vase || radius === jar
  const label = paint(200, 260, painters[kind])
  const ink = label.getContext('2d').getImageData(0, 0, 400, 520).data
  const W = w * 2,
    H = h * 2
  const output = g.createImageData(W, H),
    dst = output.data
  for (let j = 0; j < H; j++) {
    const t = (j + 0.5) / H
    const r = radius(t) * w
    const slope = ((radius(t + 0.005) - radius(t - 0.005)) * w) / (H * 0.01)
    const norm = 1 / hypot(1, slope)
    for (let i = 0; i < W; i++) {
      const u = (i - w + 0.5) / r
      if (abs(u) > 1) continue
      const v = sqrt(1 - u * u)
      // Normal of the surface of revolution and a curved label baseline.
      const nx = u * norm,
        ny = -slope * norm,
        nz = v * norm
      const key = clamp(-0.48 * nx - 0.58 * ny + 0.66 * nz)
      const bounce = clamp(0.82 * nx - 0.39 * ny + 0.39 * nz)
      const light = 0.34 + 0.74 * key + 0.26 * bounce - 0.136 * t
      const a = clamp(0.5 + asin(u) / pi)
      const b = clamp(t + 0.036 * (0.36 - t) * v)
      const src =
        4 *
        (min(399, Math.floor(a * 400)) + 400 * min(519, Math.floor(b * 520)))
      const k = 4 * (i + j * W)
      // Two strips of canvas and bare overhead bulbs in the curved glaze.
      const strip =
        pow(clamp(1 - abs(u + 0.598) * 5), 4) * 0.25 +
        pow(clamp(1 - abs(u - 0.76) * 8), 3) * 0.18
      const edge = pow(1 - v, 3)
      const spot =
        pow(clamp(-0.35 * nx - 0.263 * ny + 0.899 * nz), 83) +
        0.72 * pow(clamp(0.54 * nx - 0.317 * ny + 0.78 * nz), 96)
      const spec =
        (can ? 1.34 : glazed ? 1 : 0.61) *
        ((0.47 + 0.53 * norm) * strip + 0.75 * spot + 0.23 * edge)
      dst[k] = ink[src] * light * 1.07 + spec * 252
      dst[k + 1] = ink[src + 1] * light + spec * 218
      dst[k + 2] = ink[src + 2] * light * 0.91 + spec * 166 + edge * 13
      dst[k + 3] = 255 * clamp((1 - abs(u)) * r + 0.39)
    }
  }
  g.putImageData(output, 0, 0)
  if (can) {
    const metal = fade(
      g,
      0,
      0,
      w,
      0,
      '#69615c',
      '#f7ead2',
      '#615348',
      '#c2b6a0',
      '#fff9db',
      '#7b7467',
      '#312a24',
    )
    for (const y of [4, h - 4]) {
      box(g, 0, y - 1.3, w, 2.7, metal)
      oval(g, w * 0.5, y + 1.21, w * 0.494, 1.9, metal)
    }
    oval(g, w * 0.5, 3.4, w * 0.498, 3.4, '#f6e1ba')
    oval(g, w * 0.5, 3.4, w * 0.473, 2.64, metal)
    line(g, '#5e5651d9', 1.23, w * 0.42, 3.3, w * 0.58, 3.9)
    if (kind === 'tea' || kind === 'biscuit') {
      box(g, 0, h * 0.16, w, 1.24, '#1a0e0be1')
      box(g, 0, h * 0.152, w, 0.9, metal)
    }
  }
  if (glazed) {
    const lip = w * radius(0) * 0.5
    oval(g, w * 0.5, 1.96, lip, 1.96, '#f4dfaa')
    oval(g, w * 0.5, 1.91, lip - 2, 1.39, '#191727')
    halo(g, w * 0.321, h * 0.391, 5.7, 8.5, '#fff7dcbb')
    oval(g, w * 0.321, h * 0.384, 1.82, 3.45, '#ffffffea', 0.33)
  }
  if (kind === 'ramune') {
    const mid = w * 0.5
    box(
      g,
      mid * 0.48,
      1,
      w * 0.52,
      10,
      fade(
        g,
        mid * 0.49,
        0,
        w * 0.764,
        0,
        '#2c2523',
        '#26a9b4',
        '#7af3f8',
        '#278496',
        '#133744',
      ),
    )
    for (let i = 0; i < 6; i++)
      box(g, mid * 0.5 + i * 5, 1, 0.74, 10, '#132735a2')
    oval(g, mid, 1, w * 0.256, 1, '#77d9e7')
    oval(
      g,
      mid * 0.98,
      h * 0.38,
      8.8,
      8.9,
      glow(
        g,
        mid - 3,
        h * 0.36,
        10,
        '#f8f4b9',
        '#8fc6be',
        '#224450',
        '#1a7a90',
      ),
    )
    oval(g, mid * 0.91, h * 0.36, 1.88, 1.67, '#fffbee')
    for (const s of [-1, 1]) {
      line(
        g,
        '#b9ffe758',
        1.4,
        mid + mid * 0.31 * s,
        13,
        mid + mid * 0.35 * s,
        h * 0.262,
        mid + mid * 0.72 * s,
        h * 0.35,
      )
      line(
        g,
        '#b5f8ff7c',
        2.4,
        mid + mid * 0.8 * s,
        h * 0.62,
        mid + mid * 0.77 * s,
        h * 0.946,
      )
    }
  }
}
const names = {
  fox: '狐面',
  daruma: 'だるま',
  vase: '染付の花瓶',
  jar: '色絵の壺',
  tea: 'お茶の缶',
  mandarin: 'みかんジュース',
  soda: 'サイダー',
  biscuit: 'あられ',
  ramune: 'ラムネ',
  pear: '梨もなか',
  jelly: '水ようかん',
  nuts: '栗饅頭',
}
export function prize(kind, w, h, index) {
  const draw = paint(w, h, (g) => {
    if (kind === 'fox') fox(g, w, h)
    else if (painters[kind]) lathe(g, w, h, kind)
    else carton(g, w, h, kind, kind !== 'nuts')
    grain(g, 13, 425 + index)
  })
  const shade = paint(
    w + 14,
    h + 14,
    (g) => {
      // Soften the shadow once in the sprite, not on every frame.
      g.filter = 'blur(2.45px)'
      g.drawImage(draw, 7, 7, w, h)
      g.filter = 'none'
      g.globalCompositeOperation = 'source-in'
      box(g, 0, 0, w + 14, h + 14, '#0e0806')
    },
    1,
  )
  return {
    kind,
    name: names[kind],
    w,
    h,
    draw,
    shade,
    radius: profile[kind] || (() => 0.96),
  }
}
