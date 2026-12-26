// Painted underglaze and overglaze motifs. The flat maps wrap around a
// turned profile, including a separate inside wall at the rolled mouth.
import {
  surface,
  project,
  size,
  gain,
  tau,
  lip,
  oval,
  rng,
  clamp,
} from './ringsLayout.js'

const { sin, cos, PI, max, min, pow, abs } = Math
const ink = '#14396b',
  wash = '#4f83a7',
  vermilion = '#b33121'
const straw = '#dfb760',
  leaf = '#2b7972',
  cream = '#f4f0db'
const W = 512,
  H = 264
function twig(a, x, y, angle, length, width, color) {
  a.save()
  a.translate(x, y)
  a.rotate(angle)
  a.beginPath()
  a.moveTo(0, 0)
  a.bezierCurveTo(width * 0.45, -width, length * 0.63, -width * 0.63, length, 0)
  a.bezierCurveTo(length * 0.58, width * 0.42, width * 0.55, width, 0, 0)
  a.fillStyle = color
  a.fill()
  a.lineWidth = 1.25
  a.strokeStyle = ink
  a.stroke()
  a.beginPath()
  a.moveTo(0, 0)
  a.quadraticCurveTo(length * 0.33, -width * 0.24, length * 0.88, 0)
  a.strokeStyle = '#f2f0dcba'
  a.stroke()
  a.restore()
}
function blossom(a, x, y, r, red) {
  a.save()
  a.translate(x, y)
  a.scale(r / 40, r / 40)
  for (let tier = 0; tier < 3; tier++) {
    const count = [10, 7, 5][tier]
    for (let k = 0; k < count; k++) {
      const angle = (tau * (k + 0.17 * tier)) / count
      const length = (29 - tier * 8) * (1 + 0.1 * cos(k * 2.76 + tier))
      a.save()
      a.rotate(angle)
      a.beginPath()
      a.moveTo(-3, 0)
      a.bezierCurveTo(
        -13,
        -length * 0.4,
        -19,
        -length * 1.33,
        -6,
        -length * 1.27,
      )
      a.quadraticCurveTo(-1, -length * 1.56, 4, -length * 1.24)
      a.bezierCurveTo(18, -length * 1.46, 13, -length * 0.37, 1, 0)
      a.fillStyle = (
        red ? [vermilion, '#cf4a28', '#ed7940'] : [wash, '#bacfcf', cream]
      )[tier]
      a.fill()
      a.strokeStyle = red ? '#732623' : ink
      a.lineWidth = 1.8
      a.stroke()
      for (let n = -1; n <= 1; n++) {
        a.beginPath()
        a.moveTo(0, 0)
        a.quadraticCurveTo(n * 2, -length * 0.62, n * 7, -length * 1.12)
        a.lineWidth = 1.16
        a.strokeStyle = red ? '#ffcb7ab0' : '#163e77a1'
        a.stroke()
      }
      a.restore()
    }
  }
  oval(a, 0, 0, 6, 6, straw)
  for (let k = 0; k < 7; k++)
    oval(a, 4 * cos(k * 2.4), 4 * sin(k * 2.4), 1.4, 1.4, vermilion)
  a.restore()
}
function branch(a, x, y, green) {
  a.lineCap = 'round'
  a.beginPath()
  a.moveTo(x - 64, y + 67)
  a.bezierCurveTo(x - 21, y + 12, x + 44, y + 55, x + 33, y - 70)
  a.lineWidth = 6
  a.strokeStyle = ink
  a.stroke()
  a.strokeStyle = green ? leaf : wash
  a.lineWidth = 2.5
  a.stroke()
  for (const [dx, dy, t] of [
    [-23, 34, -0.94],
    [23, 5, 2.6],
    [33, -48, 0.46],
    [32, -24, -2.7],
  ]) {
    for (let i = 0; i < 3; i++)
      twig(
        a,
        x + dx,
        y + dy,
        t + 0.48 * (i - 1),
        40 + 12 * sin(dx + i),
        9,
        green ? (i === 1 ? leaf : '#87a790') : i === 1 ? ink : wash,
      )
  }
}
function pine(a, x, y) {
  a.lineCap = 'round'
  a.beginPath()
  a.moveTo(x - 41, y + 78)
  a.bezierCurveTo(x - 21, y + 18, x + 69, y + 70, x, y - 21)
  a.lineTo(x + 32, y - 58)
  a.moveTo(x + 17, y + 37)
  a.lineTo(x - 40, y - 16)
  a.moveTo(x + 10, y - 6)
  a.lineTo(x + 52, y - 7)
  a.strokeStyle = ink
  a.lineWidth = 9
  a.stroke()
  a.lineWidth = 2.7
  a.strokeStyle = '#7395a6'
  a.stroke()
  for (const [u, v] of [
    [-43, -6],
    [24, -43],
    [53, -5],
    [5, 24],
    [-15, -21],
  ]) {
    const px = x + u,
      py = y + v
    a.lineWidth = 3
    for (let i = 0; i < 28; i++) {
      const t = PI * (i / 27 - 0.5)
      a.beginPath()
      a.moveTo(px, py)
      a.lineTo(
        px + sin(t) * (31 + 3 * sin(i)),
        py - cos(t) * (22 + 4 * cos(i * 2)),
      )
      a.strokeStyle = i % 3 ? ink : wash
      a.stroke()
    }
    a.lineWidth = 1.25
    for (let i = 1; i < 15; i++) {
      const t = PI * (i / 15 - 0.5)
      a.beginPath()
      a.moveTo(px, py)
      a.lineTo(px + sin(t) * 27, py - cos(t) * 20)
      a.strokeStyle = '#dbe7e0c9'
      a.stroke()
    }
  }
}
function enamel(style) {
  const a = surface(W, H)
  const gold = style === 'gold',
    blue = style === 'wave'
  const base = blue
    ? '#163965'
    : gold
      ? '#ebe2c4'
      : style === 'leaf'
        ? '#add4c2'
        : '#eef1e7'
  a.fillStyle = base
  a.fillRect(0, 0, W, H)
  a.save()
  a.beginPath()
  a.rect(0, 73, W, 161)
  a.clip()
  if (blue) {
    for (let j = 0; j < 10; j++)
      for (let i = -1; i < 9; i++) {
        const x = 64 * i + 32 * (j % 2),
          y = 91 + j * 18
        for (let k = 0; k < 5; k++) {
          oval(
            a,
            x,
            y,
            34 - k * 7,
            34 - k * 7,
            k === 0 && j % 4 === 0 ? straw : cream,
          )
          oval(a, x, y, 32 - k * 7, 32 - k * 7, '#143a64')
        }
      }
  }
  for (let i = 0; i < 4; i++) {
    const x = 128 * i,
      y = 145 + sin(i * 4.7) * 19
    if (style === 'pine') pine(a, x, y)
    else if (style === 'leaf') {
      branch(a, x, y, true)
      for (const [u, v] of [
        [-13, -27],
        [27, 18],
        [-53, 8],
      ]) {
        for (let k = 0; k < 5; k++)
          oval(
            a,
            x + u + sin((k * tau) / 5) * 7,
            y + v + cos((k * tau) / 5) * 7,
            6,
            7,
            cream,
          )
        oval(a, x + u, y + v, 4, 4, straw)
      }
    } else {
      if (!blue) branch(a, x, y, true)
      if (gold || blue) {
        oval(a, x, y, 48, 48, straw)
        oval(a, x, y, 45, 45, gold ? ink : cream)
      }
      blossom(a, x, y, blue ? 34 : 42, gold || (!blue && i % 3 !== 1))
      if (!blue) blossom(a, x + 51, y + 29, 17, false)
    }
  }
  a.restore()
  const pigment = gold ? vermilion : blue ? cream : ink
  if (gold) {
    a.fillStyle = vermilion
    a.fillRect(0, 15, W, 46)
    a.fillRect(0, 232, W, 20)
    a.fillStyle = straw
    a.fillRect(0, 68, W, 5)
    a.fillRect(0, 229, W, 4)
  }
  for (const [y, h] of [
    [2, 4],
    [11, 2],
    [17, 2],
    [53, 2],
    [60, 4],
    [69, 2],
    [232, 2],
    [236, 3],
    [252, 2],
  ]) {
    a.fillStyle = y === 2 && gold ? straw : pigment
    a.fillRect(0, y, W, h)
  }
  // Brush strokes at the neck and the kobachi-style foot.
  for (let x = 0; x < W; x += 16) {
    twig(a, x, 50, -1.5, 25, 5, gold ? straw : blue ? cream : wash)
    oval(a, x, 245, 5, 3.4, gold ? straw : pigment)
  }
  // On the neck and the sides of the pot a painted line is subpixel.
  // Downsample before reading the pigment there, retaining sharp glints.
  const levels = []
  let layer = a
  for (let i = 0; i < 4; i++) {
    const w = W >> i,
      h = H >> i
    if (i) {
      const next = surface(w, h)
      next.drawImage(layer.canvas, 0, 0, w, h)
      layer = next
    }
    levels.push(layer.getImageData(0, 0, w, h).data)
  }
  return levels
}

// Shared with the contact test for a falling hoop. Coordinates are in metres.
function profile(b) {
  const m = b.mouth
  const shape = [
    [0.041, 0],
    [0.043, 0.001],
    [0.043, 0.009],
    [0.042, 0.012],
    [0.049, 0.016],
    [0.054, 0.024],
    [0.059, 0.036],
    [0.064, 0.054],
    [0.068, 0.074],
    [0.07, 0.091],
    [0.07, 0.106],
    [0.068, 0.12],
    [0.064, 0.133],
    [0.057, 0.144],
    [0.048, 0.154],
    [0.036, 0.163],
    [0.026, 0.17],
    [m * 0.74, 0.18],
    [m * 0.71, 0.19],
    [m * 0.78, 0.205],
    [m * 0.92, 0.213],
    [m, 0.218],
    [m, 0.223],
    [m * 0.96, 0.2255],
    [m * 0.87, lip],
    [m * 0.79, 0.225],
    [m * 0.76, 0.222],
    [m * 0.76, 0.218],
    [m * 0.6, 0.208],
    [m * 0.5, 0.186],
    [0, 0.184],
  ]
  if (b.style === 'pine') {
    for (let i = 4; i <= 11; i++) shape[i][0] += 0.009 * sin((PI * (i - 4)) / 7)
    shape[15][0] = 0.032
    shape[16][0] = m * 0.96
  } else if (b.style === 'leaf' || b.style === 'gold') {
    for (let i = 5; i <= 9; i++) shape[i][0] = 0.06 + 0.0017 * (i - 5)
    shape[11][0] = 0.07
    shape[12][0] = 0.067
  }
  return shape
}

// Rasterize the stationary and travelling rows separately, just once. Their
// depths remain available for hoops flying behind the lips of the vessels.
export function vessels(items) {
  const front = surface(),
    // The nearest edge of a dropped hoop on the travelling tray projects
    // to y=396. Leave room for its shadow and skip the unused lower half.
    rear = surface(size, 420 * gain),
    pixels = front.createImageData(size, size),
    data = pixels.data
  const depth = new Float32Array(size * size)
  depth.fill(Infinity)
  const backDepth = depth.slice(0, size * rear.canvas.height)
  const maps = new Map()
  const grain = rng(31)
  let map, zBuffer
  function triangle(p, q, r) {
    const det = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
    if (abs(det) < 1e-6) return
    const x0 = Math.floor(min(p.x, q.x, r.x)),
      x1 = Math.ceil(max(p.x, q.x, r.x))
    const y0 = Math.floor(min(p.y, q.y, r.y)),
      y1 = Math.ceil(max(p.y, q.y, r.y))
    const ax = (r.y - p.y) / det,
      ay = (p.x - r.x) / det
    const bx = (p.y - q.y) / det,
      by = (q.x - p.x) / det
    const scale = max(
      abs(ax * (q.u - p.u) + bx * (r.u - p.u)),
      abs(ay * (q.u - p.u) + by * (r.u - p.u)),
      abs(ax * (q.v - p.v) + bx * (r.v - p.v)),
      abs(ay * (q.v - p.v) + by * (r.v - p.v)),
    )
    const mip = scale > 8 ? 3 : scale > 4 ? 2 : scale > 1.95 ? 1 : 0
    const texture = map[mip]
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - p.x,
          dy = y + 0.5 - p.y
        const u = dx * ax + dy * ay,
          v = dx * bx + dy * by,
          w = 1 - u - v
        if (u < 0 || v < 0 || w < 0) continue
        const at = y * size + x,
          d = p.d * w + q.d * u + r.d * v
        if (zBuffer[at] <= d) continue
        zBuffer[at] = d
        const tx = (p.u * w + q.u * u + r.u * v) | 0,
          ty = (p.v * w + q.v * u + r.v * v) | 0
        const i = 4 * ((ty >> mip) * (W >> mip) + ((tx & (W - 1)) >> mip)),
          j = at * 4
        const k = grain() * 4 - 2
        data[j] =
          texture[i] * (p.red * w + q.red * u + r.red * v) +
          p.hot * w +
          q.hot * u +
          r.hot * v +
          k
        data[j + 1] =
          texture[i + 1] * (p.green * w + q.green * u + r.green * v) +
          p.hotG * w +
          q.hotG * u +
          r.hotG * v +
          k
        data[j + 2] =
          texture[i + 2] * (p.blue * w + q.blue * u + r.blue * v) +
          p.hotB * w +
          q.hotB * u +
          r.hotB * v +
          k
        data[j + 3] = 255
      }
  }
  function vertex(b, j, points, s) {
    const [rr, y] = points[j],
      theta = tau * (s - 0.5)
    const [ar, ah] = points[max(0, j - 1)],
      [br, bh] = points[min(points.length - 1, j + 1)]
    const l = Math.hypot(bh - ah, ar - br)
    const nx = (sin(theta) * (bh - ah)) / l,
      nz = (-cos(theta) * (bh - ah)) / l,
      ny = (ar - br) / l
    const x = b.x + sin(theta) * rr,
      z = b.z - cos(theta) * rr
    const screen = project(x, y, z)
    const eye = Math.hypot(x, 0.98 - y, z + 1.03)
    const vx = -x / eye,
      vy = (0.98 - y) / eye,
      vz = -(z + 1.03) / eye
    const facing = max(0, nx * vx + ny * vy + nz * vz)
    const rx = 2 * nx * facing - vx,
      ry = 2 * ny * facing - vy,
      rz = 2 * nz * facing - vz
    const inner = j >= 25
    const ambient = inner ? 0 : 0.35 + 0.65 * clamp(y / 0.037, 0, 1)
    const sun = max(0, -0.68 * nx + 0.67 * ny - 0.3 * nz)
    const sky = max(0, 0.58 * nx + 0.45 * ny - 0.65 * nz)
    const fire = max(0, 0.81 * nx + 0.38 * ny + 0.45 * nz)
    const glow = 0.335 + 0.064 * ny + 0.06 * max(0, -nz)
    const red = ambient * (glow + 0.51 * sun + 0.19 * sky + 0.62 * fire)
    const green = ambient * (glow + 0.425 * sun + 0.22 * sky + 0.355 * fire)
    const blue = ambient * (glow + 0.31 * sun + 0.27 * sky + 0.21 * fire - 0.05)
    // A soft rectangular opening to the sky, a beam, and bare bulbs
    // reflected in the clear glaze. The reflection follows the normal.
    const window =
      rz < 0 &&
      ry > -0.15 &&
      ry < 0.78 &&
      rx > -0.92 &&
      rx < 0.72 &&
      abs(rx + 0.24) > 0.05
        ? 1
        : 0
    const fresnel = (0.062 + 0.42 * pow(1 - facing, 3)) * (0.73 + 0.27 * ny)
    const glass = inner
      ? 15 + clamp((y - 0.204) * 43, 0, 1) ** 2 * (95 + 73 * sun)
      : (7 + window * 17) * ambient + fresnel * (ry > -0.05 ? 116 : 42)
    const key = max(0, -0.56 * rx + 0.59 * ry - 0.58 * rz)
    const lamp = max(0, 0.794 * rx + 0.46 * ry + 0.396 * rz)
    const glint = inner ? 0 : pow(key, 66) * 134 + pow(lamp, 62) * 195
    const sheen = inner
      ? 0
      : pow(max(0, 0.376 * rx + 0.5 * ry - 0.78 * rz), 70) * 105
    return {
      x: screen.x * gain,
      y: screen.y * gain,
      d: screen.depth,
      u: (s + 0.017 * sin(b.index * 3.75) + 1) * W,
      v: clamp((1 - y / lip) * (H - 1), 0, H - 1),
      red,
      green,
      blue,
      hot: glass + glint + 0.89 * sheen,
      hotG: glass + glint * 0.81 + sheen,
      hotB: glass * 1.05 + glint * 0.55 + 1.02 * sheen,
    }
  }
  function draw(b) {
    if (!maps.has(b.style)) maps.set(b.style, enamel(b.style))
    map = maps.get(b.style)
    b.curve = profile(b)
    let previous
    for (let j = 0; j < b.curve.length; j++) {
      const row = []
      for (let i = 0; i <= 80; i++) {
        const p = vertex(b, j, b.curve, i / 80)
        row.push(p)
        if (j && i) {
          triangle(previous[i - 1], previous[i], p)
          triangle(previous[i - 1], row[i - 1], p)
        }
      }
      previous = row
    }
  }
  zBuffer = backDepth
  for (const b of items) if (b.rear) draw(b)
  rear.putImageData(pixels, 0, 0)
  data.fill(0)
  zBuffer = depth
  for (const b of items) if (!b.rear) draw(b)
  front.putImageData(pixels, 0, 0)
  return { a: front, depth, rear, backDepth, shift: 0 }
}
