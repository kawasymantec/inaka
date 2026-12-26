import {
  tau,
  clamp,
  smooth,
  sequence,
  sheet,
  oval,
  arc,
  stops,
} from './goldfishPaint.js'

// Wakin have a narrow tail stock, a pair of mobile gill covers and a long
// divided tail. Measure from the lips (+32) along the spine to the fork (-66).
const { cos, sin, abs, exp, atan2, sqrt, PI } = Math
const pigments = [
  [
    [199, 33, 6],
    [255, 105, 17],
  ],
  [
    [221, 48, 8],
    [255, 139, 29],
  ],
  [
    [195, 21, 3],
    [242, 63, 5],
  ],
  [
    [211, 26, 7],
    [255, 93, 14],
  ],
  [
    [215, 37, 8],
    [254, 102, 27],
  ],
  [
    [179, 20, 8],
    [251, 73, 20],
  ],
  [
    [18, 16, 20],
    [82, 63, 53],
  ],
  [
    [26, 22, 22],
    [97, 65, 38],
  ],
  [
    [215, 100, 3],
    [255, 194, 39],
  ],
]
export const species = [
  { name: '和金', points: 100 },
  { name: '更紗', points: 140 },
  { name: '黒出目金', points: 180 },
  { name: '黄金', points: 200 },
]
export const variety = (kind) =>
  kind < 3 ? 0 : kind < 6 ? 1 : kind < 8 ? 2 : 3

// Each Sarasa pattern is a different arrangement of red islands over silver.
const islands = [
  [
    [0.08, 0.05, 0.195, 1.3],
    [0.46, -0.56, 0.18, 0.96],
    [0.84, 0.5, 0.14, 0.71],
  ],
  [
    [0.2, -0.58, 0.2, 0.84],
    [0.35, 0.43, 0.14, 0.67],
    [0.76, 0.16, 0.183, 1.35],
  ],
  [
    [0.1, 0.64, 0.19, 0.88],
    [0.41, -0.04, 0.134, 1.17],
    [0.65, 0.59, 0.126, 0.62],
    [0.94, -0.54, 0.12, 0.72],
  ],
]
function silver(kind, t, v) {
  if (kind < 3 || kind > 5) return 0
  let edge = 9
  for (const [x, y, w, h] of islands[kind - 3])
    edge = Math.min(edge, ((t - x) / w) ** 2 + ((v - y) / h) ** 2)
  return smooth(
    (edge -
      0.84 +
      0.161 * sin(t * 62 + v * 6) +
      0.108 * sin(v * 17 - t * 53) +
      0.064 * sin(v * 37 + t * 128)) *
      3.69,
  )
}
function fishSkin(kind) {
  const g = sheet(296, 144)
  const { width: w, height: h } = g.canvas
  const picture = g.createImageData(w, h)
  const rand = sequence(7823 + kind * 723)
  const dark = variety(kind) === 2
  const profile = dark ? 14.18 : 11.89 + 1.29 * rand()
  const [red, light] = pigments[kind]
  // Curved rows of overlapping metallic scales. The lips and opercula are
  // smooth and the tiny scale highlights diminish towards the tail.
  for (let x = 0; x < w; x++) {
    const t = (32 - (x - w * 0.5) / 4) / 65
    if (t <= 0 || t >= 1) continue
    const thickness =
      profile *
      (Math.sqrt(1 - (1 - Math.min(t / 0.338, 1)) ** 2) *
        (1 - 0.82 * smooth((t - 0.284) / 0.729)) +
        0.029 * (1 - t))
    const hs = smooth((t - 0.23) / 0.111) * (1 - 0.56 * smooth((t - 0.8) / 0.2))
    for (let y = 0; y < h; y++) {
      const z = (y - h * 0.5) / 4
      const v = z / thickness
      if (abs(v) > 1) continue
      const k = 4 * (y * w + x)
      const flank = abs(v)
      const up = sqrt(1 - v * v)
      const mix = silver(kind, t, v)
      const line = Math.asin(v) * 3.13
      const band = Math.round(line),
        dy = line - band
      const cell =
        t * (22 + kind * 0.264) +
        0.5 * (band & 1) -
        0.47 * dy * dy +
        0.286 * flank
      const u = cell - Math.floor(cell)
      const phase = sin(123.34 * Math.floor(cell) + band * 8.172 + kind * 0.352)
      const glint =
        (exp(-((u - 0.876) ** 2 * 131)) * 0.56 + 0.26 * (1 - dy * dy * 3)) *
        (1 + 0.517 * phase)
      const scale = hs * (glint * 33 - 32 * exp(-u * u * 120) + 12 * phase)
      const warm = clamp(
        0.14 +
          flank * 0.91 +
          0.142 * sin(t * 11 + kind) +
          0.3 * smooth((t - 0.78) * 4.3),
      )
      const damp = dark ? 0.714 : 0.941
      const shine =
        0.86 + 0.206 * up - 0.34 * v * v - 0.098 * v + 0.05 * sin(t * 9)
      const spec =
        exp(-((v + 0.36) ** 2 * 37)) *
        (0.24 + 0.51 * hs + 0.29 * sin(t * 7 + kind))
      const pearl =
        exp(-((v + 0.67) ** 2 * 96)) * (0.34 + 0.22 * sin(t * 42 + kind))
      const core = exp(-v * v * 216) * hs
      const milt =
        damp * (scale + (rand() - 0.5) * 14) +
        spec * 61 +
        pearl * 39 +
        core * (dark ? 17 : -11)
      const lip = 1 - smooth((t - 0.015) / 0.053)
      for (let j = 0; j < 3; j++) {
        const base = red[j] + (light[j] - red[j]) * warm
        const hue = base + ([246, 238, 214][j] - base) * mix
        picture.data[k + j] =
          hue * shine +
          milt * (dark ? 1 : j === 0 ? 0.72 : 1) +
          lip * [12, 57, 38][j] +
          (j === 2 ? 8 : 0)
      }
      picture.data[k + 3] =
        255 * clamp((1 - flank) * thickness * 4) * smooth((1 - t) * 68)
    }
  }
  g.putImageData(picture, 0, 0)
  g.translate(w * 0.5, h * 0.5)
  g.scale(4, 4)
  // The eyes sit on the sides of the skull, with a pinprick of sky on the
  // cornea and a slim bronze limbus. Black moors have a more protruding lens.
  for (const side of [-1, 1]) {
    g.save()
    g.scale(1, side)
    const eye = dark ? 2.86 : 1.91
    const x = dark ? 21.8 : 22.2,
      y = profile * (dark ? 0.893 : 0.781)
    g.strokeStyle = '#3c110c80'
    g.lineWidth = 0.52
    g.beginPath()
    g.moveTo(20, 0.83)
    g.bezierCurveTo(12.52, 2.488, 11.075, 7.95, 15.67, profile - 0.5)
    g.stroke()
    g.translate(0.82, 0)
    g.strokeStyle = '#fff4cf93'
    g.lineWidth = 0.56
    g.stroke()
    oval(g, '#3814108f', x - 0.7, y, eye * 1.53, eye * 1.27, -0.23)
    oval(g, dark ? '#33251e' : '#df9a50', x, y, eye * 1.26, eye)
    oval(g, '#191513', x + 0.17, y + 0.13, eye * 0.944, eye * 0.807)
    oval(g, '#070910', x + 0.07, y - 0.134, eye * 0.816, eye * 0.611)
    oval(g, '#e6f9ffed', x + 0.59, y - 0.48, eye * 0.265, eye * 0.14, -0.51)
    oval(g, '#521704a1', 27.54, 3.69, 0.54, 0.332, -0.97)
    arc(g, '#ffddd081', 0.295, 27.5, 3.72, 0.77, 0.13, 1.87)
    g.restore()
  }
  oval(g, dark ? '#906b59' : '#ff9766', 31.32, 0, 0.83, 3.18)
  oval(g, '#360d108e', 31.99, 0, 0.437, 2.41)
  return g.canvas
}
function fin(kind, tail) {
  const dark = variety(kind) === 2,
    white = variety(kind) === 1
  const g = sheet(188, 172)
  const tone = dark
    ? '#1d2023'
    : white
      ? '#eff2db'
      : kind === 8
        ? '#ffb620'
        : '#f95010'
  const vein = dark
    ? '#73655d'
    : white
      ? '#fcffef'
      : kind === 8
        ? '#ffe783'
        : '#ffb35b'
  const rand = sequence(7128 + kind * 79 + (tail ? 11 : 0))
  g.translate(172, 86)
  g.scale(4, 4)
  g.rotate(tail ? 0 : -0.24)
  for (const j of tail ? [1, -1] : [1]) {
    g.save()
    g.scale(1, j)
    const tip = tail ? -33 - rand() * 5 : -19
    const wide = tail ? 13.42 + rand() * 3.74 : 10.29
    g.beginPath()
    g.moveTo(1, -2.7)
    if (tail) {
      g.bezierCurveTo(-10, -1.31, tip * 0.72, -2.61, tip * 0.59, -0.2)
      g.bezierCurveTo(
        tip * 0.84,
        wide * 0.27,
        tip * 0.95,
        wide * 0.231,
        tip,
        wide,
      )
      g.bezierCurveTo(tip * 0.78, wide * 0.63, -12, wide * 1.01, -3, 4.26)
    } else {
      g.bezierCurveTo(-5, 0.1, -12, 1.91, -17, 1.62)
      g.bezierCurveTo(-18.28, 4, -15.33, 9, -12.94, 10.34)
      g.bezierCurveTo(-7.1, 9, -3.39, 5, -1, 3.35)
    }
    g.lineTo(1, 2.52)
    g.closePath()
    const wash = stops(g.createLinearGradient(0, 0, tip, 0), [
      [0, tone + 'f1'],
      [0.31, tone + 'b6'],
      [0.63, tone + '9c'],
      [1, vein + '69'],
    ])
    g.fillStyle = wash
    g.fill()
    g.strokeStyle = tone + '9c'
    g.lineWidth = 0.29
    g.stroke()
    g.clip()
    for (let i = 0; i < 23; i++) {
      const a = i / 22
      g.beginPath()
      g.moveTo(0, a * 4 - 0.9)
      g.bezierCurveTo(
        -11,
        a * 4.3,
        -17,
        wide * (a * 0.76 - 0.023),
        tip - 0.5,
        wide * (a ** 1.16 * 1.19 - 0.07),
      )
      g.strokeStyle = (i % 3 === 1 ? tone : vein) + (i % 2 ? '84' : 'a8')
      g.lineWidth = 0.12 + 0.185 * rand()
      g.stroke()
    }
    if (white && tail) {
      oval(g, '#ec420e7e', -16, j > 0 ? 5.84 : 1, 9.62, 3.4, -0.29)
      oval(g, '#e54a206e', -24, 11.7, 9, 2.6, -0.49)
    }
    g.restore()
  }
  return g.canvas
}
function paintFish(kind) {
  const body = fishSkin(kind)
  const shadow = sheet(152, 68)
  const g = shadow
  g.translate(92, 34)
  g.shadowColor = '#030e19'
  g.shadowBlur = 5.4
  g.fillStyle = '#02131d'
  g.beginPath()
  g.moveTo(-33, 0)
  g.bezierCurveTo(13, -23, 31, -11, 32, 0)
  g.bezierCurveTo(30, 14, 13, 18, -33, 0)
  g.fill()
  return {
    body,
    tail: fin(kind, true),
    fan: fin(kind, false),
    shadow: shadow.canvas,
  }
}
const skins = []
export function drawFish(
  g,
  f,
  x,
  y,
  r,
  scale = 1,
  shade = false,
  lifted = false,
) {
  const model = (skins[f.kind] ??= paintFish(f.kind))
  const pulse = sin(f.phase)
  const flex = 0.12 + 0.123 * f.effort
  const swing = flex * pulse + 0.23 * f.curve
  g.save()
  g.translate(x, y)
  g.rotate(r + 0.043 * pulse * f.effort)
  g.scale(scale * f.size, scale * f.size)
  if (shade) {
    g.globalAlpha *= 0.31
    g.drawImage(model.shadow, -92, -34)
    g.restore()
    return
  }
  for (const side of [1, -1]) {
    g.save()
    g.globalAlpha *= 0.842
    g.translate(13, side * 7.61)
    g.scale(1, side)
    g.rotate(-0.27 - 0.29 * sin(f.phase * 0.7 + 0.41 * side))
    g.drawImage(model.fan, -43, -21.5, 47, 43)
    g.restore()
    g.save()
    g.globalAlpha *= 0.63
    g.translate(-9, side * 6)
    g.rotate(-0.287 * side)
    g.scale(0.628, side * 0.565)
    g.drawImage(model.fan, -43, -21.5, 47, 43)
    g.restore()
  }
  g.save()
  g.translate(-11, 0)
  g.rotate(swing)
  g.save()
  g.translate(-19, 0)
  g.rotate(0.42 * sin(f.phase - 0.97) * (0.49 + f.effort) + 0.228 * f.curve)
  g.scale(1, 0.721 + 0.24 * abs(cos(f.phase - 0.4)) + 0.17 * f.effort)
  g.drawImage(model.tail, -43, -21.5, 47, 43)
  g.restore()
  // The rear and the shoulder overlap by a few scales at the bend.
  g.drawImage(model.body, 0, 0, 118, 144, -26, -18, 29.5, 36)
  g.restore()
  g.drawImage(model.body, 104, 0, 192, 144, -11, -18, 48, 36)
  const dark = variety(f.kind) === 2
  const top = 1.71 * sin(f.phase - 0.413) + 1.15 * f.curve
  g.fillStyle = dark ? '#08080bb5' : '#7e261157'
  g.strokeStyle = dark ? '#776454ab' : '#ffb66995'
  g.lineWidth = 0.53
  g.beginPath()
  g.moveTo(10.125, 0)
  g.quadraticCurveTo(-3, top, -24, top * 1.522)
  g.quadraticCurveTo(-18, top - 2.87, -11, -0.6)
  g.quadraticCurveTo(1, -1.8, 10.125, 0)
  g.fill()
  g.stroke()
  // A broken streak follows the curved back, not the direction of travel.
  const glare = sin(f.phase * 0.76 + r * 0.932)
  g.globalAlpha *= 0.34 + 0.18 * glare + (lifted ? 0.21 : 0)
  oval(g, '#fffbc7', 7, -3.41 + glare, 4.9, 0.69, 0.041)
  oval(g, '#fff7d4', 19.13, -3.64 + glare, 2.19, 0.79, 0.07)
  oval(g, '#fff6cd', -4.56, -3.61 + glare, 4.04, 0.435, swing * 0.3)
  g.restore()
}

const positions = [
  [107, 117, 0.33, 0, 1.09],
  [209, 86, 0.17, 4, 0.89],
  [386, 94, 2.24, 2, 0.939],
  [531, 123, 3.28, 1, 0.83],
  [670, 146, 2.05, 6, 0.979],
  [162, 232, -0.85, 3, 1.16],
  [262, 186, 0.27, 0, 0.76],
  [462, 228, 0.11, 8, 1.12],
  [616, 225, 2.43, 2, 1.03],
  [716, 285, 1.37, 0, 0.91],
  [88, 351, 1.78, 2, 0.85],
  [236, 347, 2.24, 1, 0.958],
  [343, 303, -0.56, 6, 1.04],
  [406, 397, -1.07, 0, 1.147],
  [551, 352, 0.013, 4, 0.936],
  [670, 423, 2.86, 3, 0.82],
  [151, 457, 0.85, 8, 0.884],
  [271, 493, -2.69, 5, 1.17],
  [486, 485, 0.51, 2, 0.832],
  [578, 466, 2.13, 1, 1.04],
  [706, 535, -1.834, 0, 0.968],
  [93, 572, -1.87, 7, 1.02],
  [358, 588, 2.41, 0, 0.902],
  [212, 641, 1.04, 1, 0.86],
  [444, 678, -1.15, 4, 1.006],
  [303, 713, 0.142, 2, 1.133],
  [558, 717, 3.06, 7, 0.812],
  [722, 648, -2.103, 5, 0.894],
]
export function shoal(rand) {
  // Retain two elusive goldfish and four black moors, but vary which
  // stream of fish they join, the initial spacing and their swim headings.
  const kinds = positions.map((p) => p[3])
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const saved = kinds[j]
    kinds[j] = kinds[i]
    kinds[i] = saved
  }
  return positions.map(([x, y, r, , size], i) => ({
    x: x + (rand() - 0.5) * 26,
    y: y + (rand() - 0.5) * 26,
    r: r + (rand() - 0.5) * 1.72,
    kind: kinds[i],
    size,
    age: i * 0.82,
    phase: rand() * tau,
    effort: 0.48,
    curve: 0,
    cruise: 29 + rand() * 37 + [0, 11, 16, 32][variety(kinds[i])],
    speed: 24 + rand() * 31 + [0, 6, 13, 27][variety(kinds[i])],
    seed: rand() * 17,
    wait: 0.72 + rand() * 4,
    dash: 0,
    flee: 0,
    at: 0.2 + rand() * 1.9,
  }))
}

export function swim(fish, dt, poi, rand, wake) {
  for (const a of fish) {
    a.age += dt
    a.wait -= dt
    a.dash = Math.max(0, a.dash - dt)
    if (a.wait <= 0) {
      a.wait = 0.68 + rand() * 5.75
      a.dash = rand() < 0.62 ? 0.22 + 0.56 * rand() : 0
      a.turn = (rand() - 0.5) * 2.7
    }
    let x = cos(a.r),
      y = sin(a.r)
    const aheadX = a.x + (0.41 * a.speed + 18) * x
    const aheadY = a.y + (0.41 * a.speed + 18) * y
    // A fish begins to bank before its head meets a wall.
    let fx = clamp((108 - aheadX) / 65) - clamp((aheadX - 692) / 65)
    let fy = clamp((108 - aheadY) / 65) - clamp((aheadY - 692) / 65)
    const bx = aheadX - 52,
      by = aheadY - 746
    const bowl = Math.max(1, Math.hypot(bx, by))
    const avoid = clamp((165 - bowl) / 66)
    fx = 4 * (fx + (avoid * bx) / bowl)
    fy = 4 * (fy + (avoid * by) / bowl)
    const wall = Math.min(1, abs(fx) + abs(fy))
    const change = sin(a.age * 1.18 + a.seed)
    let together = 0
    for (const b of fish) {
      if (a === b) continue
      const dx = a.x - b.x,
        dy = a.y - b.y
      const d = dx * dx + dy * dy
      if (d > 151 * 151) continue
      if (d < 80 * 80) {
        const l = sqrt(d) || 0.01
        const repel = clamp((73 - l) / 36) * 2.28
        fx += (repel * dx) / l
        fy += (repel * dy) / l
        together = Math.max(together, repel * 0.46)
      } else {
        fx += 0.053 * cos(b.r) + dx * 0.00018
        fy += 0.053 * sin(b.r) + dy * 0.00018
      }
    }
    const dx = a.x - poi.x,
      dy = a.y - poi.y
    const d = Math.hypot(dx, dy) || 1
    if (poi.wet && poi.speed > 222 && d < 116) {
      a.flee = 0.48
      a.dash = 0.489
    }
    if (a.flee > 0) {
      fx += (3.91 * dx) / d
      fy += (3.91 * dy) / d
      a.flee = Math.max(0, a.flee - dt)
    }
    const err = atan2(fy * x - fx * y, 1.27 + fx * x + fy * y)
    const steer = clamp(
      err * 2.18 +
        0.64 * change +
        0.274 * sin(a.age * 3.523 + a.seed) +
        (a.turn || 0) * a.dash,
      -3.617,
      3.617,
    )
    a.curve += (steer * 0.302 - a.curve) * (1 - exp(-dt * 7.8))
    a.r += a.curve * 3.3 * dt
    const drive =
      (a.cruise * (0.729 + 0.369 * sin(0.781 * a.age + a.seed)) +
        116 * a.dash +
        16 * together +
        (a.flee > 0 ? 58 : 0)) *
      (1 - 0.57 * wall)
    a.speed += (drive - a.speed) * (1 - exp(-dt * (a.flee > 0 ? 9.5 : 4.3)))
    a.effort = clamp(0.12 + a.speed / 132 + 0.15 * abs(a.curve))
    a.phase += dt * (3.61 + a.speed * 0.139 + abs(a.curve) * 3.46)
    const dist = dt * a.speed
    a.x = clamp(a.x + dist * cos(a.r), 62, 738)
    a.y = clamp(a.y + dist * sin(a.r), 62, 738)
    const r = Math.hypot(a.x - 52, a.y - 746)
    if (r < 140) {
      a.x = 52 + ((a.x - 52) * 140) / r
      a.y = 746 + ((a.y - 746) * 140) / r
    }
    a.at -= dt
    if (a.at < 0) {
      a.at = 1.03 + rand() * 2.84
      const l = a.size * 51
      wake(a.x - l * cos(a.r), a.y - l * sin(a.r), 0.31 + 0.6 * a.effort)
    }
  }
}
