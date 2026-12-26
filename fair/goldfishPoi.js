import {
  tau,
  clamp,
  smooth,
  sheet,
  sequence,
  oval,
  arc,
  stops,
  bead,
} from './goldfishPaint.js'
import { drawFish } from './goldfishShoal.js'

const { sin, cos, PI } = Math
export const radius = 61
export const bowl = { x: 52, y: 746 }
let art
// A wet sheet parts along its fibres. A broad, folded flap is held by the
// glued rim. Only the narrow tongues at the edge unravel into fine hairs.
function raggedEdge(rand) {
  const path = new Path2D()
  const fringe = new Path2D()
  const flap = new Path2D()
  const points = [
    [49, 6],
    [46, 12],
    [50, 18],
    [37, 21],
    [42, 28],
    [31, 28],
    [18, 43],
    [13, 46],
    [11, 33],
    [2, 36],
    [-4, 28],
    [-8, 42],
    [-19, 49],
    [-26, 47],
    [-25, 41],
    [-31, 34],
    [-33, 22],
    [-49, 24],
    [-44, 18],
    [-38, 16],
    [-47, 10],
    [-54, 9],
    [-51, 4],
    [-46, -5],
    [-44, -11],
    [-49, -21],
    [-40, -16],
    [-42, -27],
    [-30, -35],
    [-19, -31],
    [-16, -48],
    [-12, -43],
    [-4, -50],
    [3, -50],
    [16, -44],
    [24, -43],
    [24, -37],
    [15, -31],
    [11, -24],
    [21, -23],
    [14, -16],
    [31, -14],
    [40, -2],
  ]
  path.moveTo(...points[0])
  points.forEach(([x, y], i) => {
    const [u, v] = points[(i + 1) % points.length]
    const n = Math.ceil(Math.hypot(u - x, v - y) / 0.7)
    for (let j = 1; j <= n; j++) {
      const a = x + ((u - x) * j) / n + (rand() - 0.5) * 1.84,
        b = y + ((v - y) * j) / n + (rand() - 0.5) * 1.8
      path.lineTo(a, b)
      if (rand() < 0.21) {
        fringe.moveTo(a, b)
        fringe.lineTo(a * 0.92 + rand() * 1.36, b * 0.92 + rand())
      }
    }
  })
  path.closePath()
  flap.moveTo(50, -18)
  flap.lineTo(31, -31)
  flap.quadraticCurveTo(32, -23, 21, -23)
  flap.lineTo(14, -16)
  flap.bezierCurveTo(22, -17, 37, -6, 42, 0)
  flap.quadraticCurveTo(44, -4, 50, -18)
  return { path, fringe, flap }
}
function build() {
  const rnd = sequence(962324)
  const g = sheet(288)
  const paper = sheet(288)
  paper.translate(144, 144)
  paper.scale(2, 2)
  oval(
    paper,
    stops(paper.createLinearGradient(-42, -56, 17, 58), [
      [0, '#fffef4'],
      [0.54, '#ece8d9'],
      [1, '#dbcdbf'],
    ]),
    0,
    0,
    60,
  )
  paper.clip()
  // Short, randomly oriented kozo fibres catch light while the paper is dry.
  for (let i = 0; i < 4200; i++) {
    const x = rnd() * 120 - 60,
      y = rnd() * 120 - 60,
      r = tau * rnd(),
      l = 1 + rnd() * 11
    paper.strokeStyle = i % 2 ? '#ac806535' : '#fffffd93'
    paper.lineWidth = 0.1 + 0.6 * rnd()
    paper.beginPath()
    paper.moveTo(x, y)
    paper.quadraticCurveTo(
      x + 0.4 * l * cos(r + 0.23),
      y + 0.4 * l * sin(r + 0.23),
      x + l * cos(r),
      y + l * sin(r),
    )
    paper.stroke()
  }
  g.translate(144, 144)
  g.scale(2, 2)
  arc(g, '#550b07', 9.2, 0, 1, 61)
  const red = stops(g.createLinearGradient(-43, -52, 51, 59), [
    [0, '#f25135'],
    [0.29, '#ba2116'],
    [0.51, '#dc3322'],
    [0.76, '#aa1309'],
    [1, '#ff5b2b'],
  ])
  arc(g, red, 8, 0, 0, 61)
  arc(g, '#ff896076', 2, 0, 0, 62.72)
  arc(g, '#9c120f', 1, 0, 0, 57.64)
  arc(g, '#ff8867', 0.95, 0, 0, 59.408)
  arc(g, '#fefbe3df', 1.27, 0, 0, 63.6, 2.121, 3.82)
  arc(g, '#ffc6a27e', 0.87, 0, 0, 59.03, -1.52, -0.58)
  arc(g, '#ffbc9069', 1.32, 0, 0, 63.1, 0.23, 1.16)
  for (let i = 0; i < 73; i++) {
    const r = rnd() * tau
    arc(
      g,
      '#ffede053',
      rnd() * 0.81 + 0.16,
      0,
      0,
      59 + 4 * rnd(),
      r,
      r + rnd() * 0.059,
    )
  }
  const handle = sheet(400, 74)
  handle.scale(2, 2)
  handle.translate(0, 18.5)
  handle.beginPath()
  handle.moveTo(3, -13.6)
  handle.bezierCurveTo(11, -13, 17, -8.8, 31, -8.8)
  handle.lineTo(174, -10.52)
  handle.bezierCurveTo(192, -11.85, 192, 11.85, 174, 10.52)
  handle.lineTo(31, 8.8)
  handle.bezierCurveTo(17, 8.8, 11, 13, 3, 13.6)
  handle.closePath()
  handle.fillStyle = stops(handle.createLinearGradient(0, -10, 0, 10), [
    [0, '#7c1910'],
    [0.08, '#fca76a'],
    [0.196, '#ff5a2a'],
    [0.33, '#ce3018'],
    [0.62, '#c6220f'],
    [0.92, '#911612'],
    [1, '#580f0f'],
  ])
  handle.fill()
  handle.lineWidth = 1.51
  handle.strokeStyle = '#870f13'
  handle.stroke()
  for (let j = 0; j < 5; j++) {
    handle.fillStyle = j === 0 ? '#ffc18dce' : '#510d0e4a'
    handle.fillRect(7, -7.6 + j * 3.77, 153, 0.626)
  }
  for (let j = 0; j < 23; j++) {
    handle.fillStyle = '#6b241652'
    handle.fillRect(53 + j * 3.32, -8.3, 1.28, 16.6)
    handle.fillStyle = '#ffbb9679'
    handle.fillRect(52.152 + j * 3.32, -8.3, 0.576, 16.6)
  }
  oval(handle, '#83130f', 11, 0, 4.59)
  oval(handle, '#d22311', 11, -0.74, 3.91)
  arc(handle, '#fca071c2', 0.78, 11, -0.74, 3.35, 3.62, 5.41)
  oval(handle, '#7a1106', 174, 0.21, 6.23)
  oval(handle, '#ea552b', 174, 0.89, 5.06)
  handle.globalCompositeOperation = 'destination-out'
  oval(handle, '#111', 174, 0, 3.87)
  const rain = sheet(288)
  rain.translate(144, 144)
  rain.scale(2, 2)
  for (let i = 0; i < 19; i++) {
    const a = 2.4 * i,
      rad = 62 - 3.17 * cos(i * 4)
    bead(rain, rad * cos(a), rad * sin(a), 1.66 + 0.84 * sin(i * 9.74), a)
  }
  return {
    ring: g.canvas,
    handle: handle.canvas,
    paper: paper.canvas,
    basin: dish(),
    rain: rain.canvas,
    ...raggedEdge(rnd),
  }
}

function dish() {
  // Blue underglaze on a small Imari porcelain bowl.
  const g = sheet(632),
    rand = sequence(7231)
  g.translate(316, 316)
  g.scale(2, 2)
  g.save()
  g.shadowColor = '#000a13dd'
  g.shadowBlur = 36
  g.shadowOffsetX = 14
  g.shadowOffsetY = 24
  oval(g, '#625343', 1, 3, 115)
  g.restore()
  oval(
    g,
    stops(g.createRadialGradient(9, 5, 17, 0, 0, 115), [
      [0, '#d8dcd2'],
      [0.44, '#c0cecb'],
      [0.74, '#88a6b2'],
      [0.866, '#6f8ba6'],
      [0.94, '#bfcbc7'],
      [0.98, '#edeadf'],
      [1, '#927966'],
    ]),
    0,
    0,
    115,
  )
  for (const [w, h] of [
    [24, 1],
    [29, 0.54],
    [72, 0.75],
    [75, 1.22],
    [102, 0.94],
    [113, 1.19],
  ])
    arc(g, '#153a70b9', h, 0, 0, w)
  for (let k = 0; k < 40; k++) {
    const r = (k * tau) / 40
    g.save()
    g.rotate(r)
    for (const side of [-1, 1]) {
      oval(g, '#234a83ab', side * 3.14, -87, 2.45, 7.62, -side * 0.4)
      oval(g, '#23446cc3', side * 4.55, -96, 1.41, 1.63)
    }
    oval(g, '#20457cbb', 0, -93.68, 1.71, 5.84)
    g.restore()
  }
  for (let k = 0; k < 8; k++) {
    g.rotate(tau / 8)
    oval(g, '#2f537d91', 0, -11, 3.47, 9, 0.143)
  }
  oval(g, '#0f3f78ba', 0, 0, 3.57)
  for (let i = 0; i < 78; i++) {
    const a = rand() * tau,
      r = 106 + rand() * 5
    oval(g, '#2733514a', cos(a) * r, sin(a) * r, rand() * 0.64)
  }
  oval(
    g,
    stops(g.createRadialGradient(-17, 24, 15, 1, 1, 107), [
      [0, '#e3f7ff29'],
      [0.42, '#7eb1c21f'],
      [0.76, '#16405539'],
      [0.94, '#153c5570'],
      [1, '#01172d3b'],
    ]),
    0,
    0,
    101,
  )
  arc(g, '#12446b5f', 1.56, 0, 0, 100)
  return g.canvas
}
export function drawBowl(g, held, t, splash) {
  art ??= build()
  g.save()
  g.translate(bowl.x, bowl.y)
  g.drawImage(art.basin, -158, -158, 316, 316)
  g.beginPath()
  g.arc(0, 0, 100, 0, tau)
  g.clip()
  for (const f of held) {
    const a = f.swimAngle
    const x = cos(a) * f.orbit,
      y = sin(a) * f.orbit
    const angle = a + f.dir * PI * 0.5 - 0.21 * f.dir
    drawFish(g, f, x + 5, y + 7, angle, 0.94, true)
    drawFish(g, f, x, y, angle, 0.94)
  }
  if (splash < 0.6) {
    g.globalAlpha = 1 - splash / 0.6
    arc(g, '#f5f6ed', 1.862, 18, -13, 4 + 106 * splash)
    arc(g, '#cce9f4cc', 1.32, 18, -13, 10 + 116 * splash)
    g.globalAlpha = 1
  }
  oval(g, '#e2f3ff19', 0, 0, 102)
  g.save()
  g.translate(-26, -77 + 3.16 * sin(t * 1.31))
  g.rotate(0.51)
  oval(g, '#fffff64a', 0, 0, 83, 13)
  oval(g, '#fffffa45', -22, 11 + 1.47 * sin(t * 4.1), 73, 4)
  g.restore()
  arc(g, '#e8feffbd', 1.81, 0, 0, 98, 0.15, 0.96)
  arc(g, '#f1f4eab5', 2.02, 0, 0, 99, 2.69, 4.54)
  arc(g, '#f3fffd89', 1.07, 0, 0, 95 + sin(t * 3), 3.6, 5.17)
  g.restore()
  arc(g, '#fffdf1c4', 2.51, bowl.x, bowl.y, 111, 3.884, 5.7)
  arc(g, '#fffdf19f', 1.49, bowl.x, bowl.y, 108, 5.78, 6.325)
  bead(g, 129, 668, 3.55)
  bead(g, 138, 678, 1.88)
  bead(g, 140.1, 680.1, 0.781)
}

export function drawPoi(g, p, shadow = false, grip = false) {
  art ??= build()
  const { x, y, dip, wet, wear, tear, angle, h } = p
  const drop = 1 - dip
  const lift = h * 0.19 + drop * 7.4
  g.save()
  g.translate(x + (shadow ? 4 + lift : 0), y + (shadow ? 8 + lift : 0))
  g.scale(1, clamp(1 - 0.16 * drop - (0.128 * h) / 104, 0.52, 1))
  g.rotate(angle)
  if (shadow) {
    g.globalAlpha *= 0.22 + 0.24 * dip
    g.strokeStyle = '#001525'
    g.lineWidth = 17
    g.beginPath()
    g.moveTo(61, 0)
    g.lineTo(240, 0)
    g.lineCap = 'round'
    g.stroke()
    oval(g, '#001424', 0, 0, 65)
    g.restore()
    return
  }
  if (grip) {
    g.drawImage(art.handle, 70, 0, 330, 74, 92, -18.5, 165, 37)
    oval(g, '#f3fffe8d', 92, -0.7, 0.94, 8.62)
    g.restore()
    return
  }
  if (wet && dip > 0.13)
    g.drawImage(art.handle, 0, 0, 70, 74, 57, -18.5, 35, 37)
  else g.drawImage(art.handle, 57, -18.5, 200, 37)
  const wetness = clamp(0.13 * dip + 1.74 * wear)
  const hole =
    smooth((wear - 0.782) / 0.23) * 0.158 + smooth(tear / 0.254) * 0.842
  g.save()
  if (hole > 0.0001) {
    const mask = new Path2D()
    mask.arc(0, 0, 60, 0, tau)
    mask.addPath(art.path, new DOMMatrix().scaleSelf(hole))
    g.clip(mask, 'evenodd')
  }
  g.globalAlpha *= p.intro ? 0.94 : (0.84 - 0.409 * wetness) * (1 - 0.154 * dip)
  g.drawImage(art.paper, -72, -72, 144, 144)
  g.globalAlpha = 1
  if (wetness) {
    // A lopsided advancing tide mark as capillary action soaks the paper.
    const d = 14 + wetness * 50
    g.globalAlpha = (1 - 0.31 * dip) * (0.12 + 0.17 * wetness)
    const stain = stops(g.createRadialGradient(9, 6, 4, 9, 6, 67), [
      [0, '#bdb69900'],
      [clamp((55 - d) / 67, 0.03, 0.99), '#ede9d16b'],
      [0.92, '#595343'],
      [1, '#dbc5a6'],
    ])
    oval(g, stain, 0, 0, 63)
    g.globalAlpha = 0.37
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4
      g.beginPath()
      g.moveTo(60 * cos(a), 60 * sin(a))
      for (let h = 0; h < 10; h++) {
        const w = 58 - h * 2.46 * smooth((wear - 0.34) / 0.672)
        const u = a + sin(h * 4 + k) * 0.036
        g.lineTo(w * cos(u), w * sin(u))
      }
      g.strokeStyle = '#69543c'
      g.lineWidth = 0.67
      g.stroke()
    }
  }
  g.restore()
  if (hole > 0.04) {
    g.save()
    g.scale(hole, hole)
    g.lineWidth = 3.14
    g.strokeStyle = '#66595143'
    g.stroke(art.path)
    g.lineWidth = 1.17
    g.strokeStyle = '#fff8dcba'
    g.stroke(art.path)
    g.lineWidth = 0.42
    g.stroke(art.fringe)
    g.fillStyle = stops(g.createLinearGradient(20, -26, 43, -11), [
      [0, '#e9e0c397'],
      [0.52, '#afa799a9'],
      [0.83, '#fff9e7a8'],
      [1, '#574c4066'],
    ])
    g.fill(art.flap)
    g.restore()
  }
  g.drawImage(art.ring, -72, -72, 144, 144)
  if (wet || wear) {
    g.globalAlpha = clamp(2.7 * wear + 0.45 * dip)
    g.drawImage(art.rain, -72, -72, 144, 144)
  }
  g.restore()
}
