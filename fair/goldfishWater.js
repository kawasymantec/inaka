import {
  tau,
  clamp,
  sheet,
  sequence,
  oval,
  arc,
  bead,
  stops,
} from './goldfishPaint.js'

const { sin, cos, abs, floor } = Math
function basin() {
  const g = sheet(968),
    rand = sequence(84533)
  g.scale(968 / 800, 968 / 800)
  const light = stops(g.createRadialGradient(425, 355, 31, 418, 411, 535), [
    [0, '#115881'],
    [0.41, '#0b507e'],
    [0.78, '#093563'],
    [1, '#031632'],
  ])
  g.fillStyle = light
  g.fillRect(0, 0, 800, 800)
  for (let i = 0; i < 236; i++) {
    const x = rand() * 800,
      y = rand() * 800,
      r = 65 + 94 * rand()
    const wash = g.createRadialGradient(x, y, 0, x, y, r)
    wash.addColorStop(0, rand() < 0.45 ? '#78eff317' : '#05192f22')
    wash.addColorStop(1, '#05192f00')
    oval(g, wash, x, y, r)
  }
  // Moulded bottom ridges, faint scuffing from the scoops, a few grains
  // of sediment and reflected light on the folds of the blue liner.
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 9; k++) {
      const a = 40 + k * 2.9
      g.strokeStyle = k === 0 ? '#000a23a9' : k % 2 ? '#010f2424' : '#82cdf321'
      g.lineWidth = k === 0 ? 4 : 1.36
      g.beginPath()
      g.moveTo(38, a)
      g.lineTo(758, a)
      g.stroke()
    }
    const grad = stops(g.createLinearGradient(0, 14, 0, 119), [
      [0, '#001125fb'],
      [0.23, '#01152cbf'],
      [0.39, '#01122661'],
      [1, '#00102700'],
    ])
    g.fillStyle = grad
    g.fillRect(0, 0, 800, 119)
    for (let k = 0; k < 133; k++) {
      const v = rand() * 800,
        h = 48 + rand() * 49
      g.fillStyle = rand() < 0.5 ? '#031e331a' : '#4087a016'
      g.beginPath()
      g.moveTo(v - 7, 22)
      g.lineTo(v + 16 + 6 * rand(), 22)
      g.quadraticCurveTo(v + 11, h - 8, v - 15 + 26 * rand(), h)
      g.fill()
    }
    g.translate(800, 0)
    g.rotate(Math.PI / 2)
  }
  for (let i = 0; i < 680; i++) {
    const x = rand() * 800,
      y = rand() * 800
    if (i < 300) {
      g.strokeStyle = rand() < 0.7 ? '#b1d5dc12' : '#0522371e'
      g.lineWidth = 0.27 + rand()
      g.beginPath()
      g.arc(x, y, 25 + rand() * 168, i, i + 0.072 + rand() * 0.58)
      g.stroke()
    }
    oval(
      g,
      rand() < 0.42 ? '#70a5a96a' : '#040f24a8',
      x,
      y,
      0.18 + rand() * 1.3,
      0.25 + rand(),
      rand() * tau,
    )
  }
  // A resilient group of tiny bubbles gathers at the aerator.
  for (let i = 0; i < 106; i++) {
    const x = 715 + rand() * 39,
      y = 77 + rand() * 42
    oval(g, '#0714236a', x + 2, y + 4, rand() * 2.4)
  }
  g.save()
  g.translate(717, 98)
  g.rotate(0.62)
  g.lineWidth = 9
  g.strokeStyle = '#01192ab8'
  g.beginPath()
  g.moveTo(0, 0)
  g.quadraticCurveTo(-22, -61, 46, -158)
  g.stroke()
  g.lineWidth = 6
  g.strokeStyle = '#80999f96'
  g.stroke()
  g.lineWidth = 1.28
  g.strokeStyle = '#e9f8fd98'
  g.stroke()
  g.fillStyle = stops(g.createLinearGradient(-15, 0, 15, 0), [
    [0, '#062238'],
    [0.42, '#59798a'],
    [1, '#062039'],
  ])
  g.beginPath()
  g.roundRect(-13, -12, 26, 37, 6)
  g.fill()
  g.restore()
  return g.canvas
}
function rim() {
  const g = sheet(1040),
    rand = sequence(42352)
  g.scale(1.3, 1.3)
  const line = (inset, width, color, r = 41) => {
    g.lineWidth = width
    g.strokeStyle = color
    g.beginPath()
    g.roundRect(inset, inset, 800 - inset * 2, 800 - inset * 2, r)
    g.stroke()
  }
  // Shaded stainless edge, compressed vinyl edging and a narrow meniscus.
  line(2, 45, '#1d272c', 60)
  line(14.46, 21, '#0a324f', 50)
  line(24, 3.8, '#03203b')
  line(26.7, 1.62, '#7293a3ba')
  line(27.86, 0.63, '#e9ffff8e')
  line(21, 3.3, '#287498')
  line(18.6, 1, '#72a2b8')
  line(14.27, 7, '#092c43')
  line(
    7.9,
    9.4,
    stops(g.createLinearGradient(27, 42, 680, 755), [
      [0, '#a3aaa7'],
      [0.115, '#505e5c'],
      [0.31, '#a8b3b6'],
      [0.43, '#d9d8cb'],
      [0.56, '#78838a'],
      [0.81, '#505961'],
      [1, '#c4c7c4'],
    ]),
    56,
  )
  line(6.773, 1.056, '#f4faffcc', 56)
  line(9.9, 2.1, '#293236cc', 54)
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 181; j++) {
      const x = 49 + rand() * 702,
        y = 3 + rand() * 21
      g.fillStyle = j % 3 === 0 ? '#0a0e1b46' : '#f7faff42'
      g.fillRect(x, y, rand() * 17, 0.12 + rand() * 0.62)
      if (j < 22) bead(g, x, y, 0.57 + rand() * 2.59, rand() * 0.78)
      if (j < 34) {
        const u = x + rand() * 5.7,
          v = 28 + rand() ** 3 * 8,
          r = 0.72 + rand() ** 2 * 2.4
        arc(g, '#bcf9ff9a', 0.49, u, v, r)
        oval(
          g,
          '#d6fbfcbd',
          u - r * 0.36,
          v - r * 0.39,
          r * 0.46,
          r * 0.21,
          -0.66,
        )
      }
    }
    for (const x of [139, 615]) {
      g.fillStyle = '#00172ebe'
      g.fillRect(x - 6, 0, 24, 35)
      g.fillStyle = stops(g.createLinearGradient(0, 1, 0, 32), [
        [0, '#8e918f'],
        [0.12, '#ecefe5'],
        [0.27, '#526774'],
        [0.56, '#c4cccc'],
        [0.75, '#30393f'],
        [1, '#aeb3af'],
      ])
      g.fillRect(x - 7.76, 0, 19.4, 30)
      g.fillStyle = '#030a1682'
      g.fillRect(x + 9.5, 0, 2, 30)
      oval(g, '#595f60', x + 2, 17.84, 4.34)
      oval(g, '#a4a8a4', x + 2, 17.24, 3.47)
      g.fillStyle = '#313c41'
      g.fillRect(x - 1.424, 17.1, 7, 0.957)
    }
    g.translate(800, 0)
    g.rotate(Math.PI / 2)
  }
  return g.canvas
}

// The bank above the pool is seen only in reflection. Keep a strip of sky
// between the dark zelkova leaves and the underside of the stall awning.
function reflectedSky(size) {
  const g = sheet(size, size, true),
    rand = sequence(76612)
  g.scale(size / 886, size / 886)
  g.translate(43, 43)
  g.fillStyle = stops(g.createLinearGradient(76, 107, 674, 576), [
    [0, '#c1c6c0'],
    [0.53, '#88bad3'],
    [1, '#6195bb'],
  ])
  g.fillRect(-45, -45, 890, 890)
  for (let i = 0; i < 88; i++) {
    const x = 100 + rand() * 500,
      y = 94 + rand() * 330,
      r = 13 + rand() * 106
    const shade = g.createRadialGradient(x, y, 0, x, y, r)
    shade.addColorStop(0, '#fffff84f')
    shade.addColorStop(1, '#ffffff00')
    oval(g, shade, x, y, r)
  }
  function branch(x, y, angle, r, d) {
    const u = x + cos(angle) * r,
      v = y + sin(angle) * r
    if (d > 0) {
      g.strokeStyle = d > 4 ? '#141b21' : '#273537'
      g.lineWidth = 1.1 + r * 0.07
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(u, v)
      g.stroke()
      for (let i = 0; i < 2; i++)
        branch(
          u,
          v,
          angle + (i ? 1 : -1) * (0.19 + rand() * 0.69),
          r * (0.63 + 0.21 * rand()),
          d - 1,
        )
    }
    if (d > 2) return
    for (let i = 0; i < 36; i++) {
      const a = rand() * tau,
        l = rand() * 34
      oval(
        g,
        ['#27363a', '#192827', '#213336', '#1c302c', '#374334', '#566349'][
          floor(rand() * 6)
        ],
        u + l * cos(a),
        v + l * sin(a),
        5 + rand() * 7,
        3 + rand() * 4,
        a * 0.7,
      )
    }
  }
  branch(27, 887, -1.49, 112, 6)
  branch(866, 532, -2.26, 113, 6)
  branch(868, 693, -2.87, 119, 6)
  g.save()
  g.translate(398, 138)
  g.rotate(-0.347)
  g.fillStyle = '#191d25'
  g.fillRect(-630, -500, 1250, 476)
  for (let k = -6; k < 6; k++) {
    g.fillStyle = k % 2 ? '#cfbd9e' : '#913120'
    g.fillRect(k * 106, -400, 106, 303)
  }
  g.fillStyle = '#43382f'
  g.fillRect(-500, -47, 1100, 36)
  g.fillStyle = '#746454'
  g.fillRect(-500, -35, 1100, 6)
  for (let j = 0; j < 2; j++) {
    g.strokeStyle = '#303239cf'
    g.lineWidth = j ? 1.56 : 3.4
    g.beginPath()
    g.moveTo(-640, -78 + j * 14)
    g.quadraticCurveTo(-224, 99 + j * 24, 530, -65 + j * 9)
    g.stroke()
  }
  g.restore()
  // Warm paper lanterns under the eaves. Their ribs and cables fragment
  // into streaks in the moving surface, leaving the red fish legible.
  for (const [x, y, w, h] of [
    [122, 124, 55, 71],
    [328, 52, 39, 52],
  ]) {
    g.fillStyle = '#2e2523'
    g.fillRect(x - 2, -80, 4, y + h)
    const lamp = stops(g.createLinearGradient(x - w, y, x + w, y), [
      [0, '#841f15'],
      [0.23, '#ee5423'],
      [0.62, '#ffd188'],
      [1, '#a92518'],
    ])
    oval(g, lamp, x, y, w, h)
    for (let j = -8; j <= 8; j++) {
      const f = j / 9,
        r = w * Math.sqrt(1 - f * f)
      g.fillStyle = '#a037205f'
      g.fillRect(x - r, y + f * h, 2 * r, 1.47)
    }
    g.fillStyle = '#1a1614'
    g.fillRect(x - w * 0.43, y + h * 0.866, w * 0.86, 12)
  }
  return g.getImageData(0, 0, size, size).data
}
const N = 336,
  pad = 18,
  span = N + pad * 2
let art
function makeArt() {
  const ambient = new Float32Array(256 * 256)
  for (let j = 0; j < 256; j++)
    for (let i = 0; i < 256; i++) {
      const a = (i * tau) / 256,
        b = (j * tau) / 256
      ambient[j * 256 + i] =
        0.47 * sin(a * 2 + 4 * b + 0.55 * cos(a * 5 - b)) +
        0.42 * cos(a * 4 - b * 3 + 1.4 * cos(a * 2 + b * 2)) +
        0.31 * sin(8 * b - 0.87 * cos(a * 8 + b * 6)) +
        0.19 * cos(a * 6 + b * 11 + 0.84 * sin(b * 13 - 5 * a)) +
        0.071 * sin(19 * b + 9 * a + 0.67 * cos(14 * a - b * 11))
    }
  return { floor: basin(), rim: rim(), sky: reflectedSky(span), ambient }
}
export function tank() {
  art ??= makeArt()
  const { ambient, sky } = art
  const g = sheet(N)
  const image = g.createImageData(N, N)
  const light = image.data
  let old = new Float32Array(N * N),
    current = new Float32Array(N * N)
  let ready = false,
    residual = 0,
    tick = 0
  const bubbles = []
  const rand = sequence(77262)
  for (let i = 0; i < 44; i++)
    bubbles.push({
      t: rand(),
      r: rand() * 2.9 + 0.61,
      a: rand() * tau,
      rate: 0.43 + rand() * 0.77,
    })
  // Damped, discrete shallow-water waves. Every wake, splash and rising
  // bubble drives the same field instead of a stack of widening circles.
  function disturb(x, y, force, r = 3) {
    const i = Math.round((x * N) / 800),
      j = Math.round((y * N) / 800)
    if (i < r || i >= N - r || j < r || j >= N - r) return
    const slope = force / (r * r)
    for (let u = -r; u <= r; u++)
      for (let v = -r; v <= r; v++) {
        const d = r * r - u * u - v * v
        if (d > 0) current[(j + v) * N + i + u] += d * slope
      }
  }
  function step() {
    // Leave all four edges fixed. Flattening across whole rows would
    // propagate a right-hand splash into the left edge of the next row.
    for (let row = N; row < N * (N - 1); row += N) {
      for (let i = row + 1; i < row + N - 1; i++) {
        const v = current[i]
        old[i] =
          (2 * v -
            old[i] +
            0.436 *
              (current[i - 1] +
                current[i + 1] +
                current[i - N] +
                current[i + N] -
                4 * v)) *
          0.987
      }
    }
    const tmp = current
    current = old
    old = tmp
  }
  function reflect() {
    const t = tick
    const u = (t * 19) | 0,
      v = (t * 11) | 0
    for (let j = 1; j < N - 1; j++) {
      const wind = ((j + v) & 255) << 8,
        side = ((j - u) & 255) << 8
      const high = ((2 * j + u) & 255) << 8
      for (let i = 1; i < N - 1; i++) {
        const k = j * N + i
        const a = ambient[wind + ((i + u) & 255)],
          b = ambient[side + ((i - v) & 255)]
        const dx = current[k + 1] - current[k - 1]
        const dy = current[k + N] - current[k - N]
        const chop = ambient[high + ((i - v) & 255)]
        const s =
          i +
          pad +
          clamp(1.31 * a + 1.772 * b + 1.133 * chop + dx * 15, -17, 17)
        const q =
          j +
          pad +
          clamp(3.738 * b - 0.342 * a + 2.196 * chop + dy * 17, -17, 17)
        const sample = ((q | 0) * span + (s | 0)) * 4
        const p = k * 4
        const crest = Math.min(1, 2.21 * (dx * dx + dy * dy))
        const rim = 1 - Math.min(1, Math.min(i, j, N - i, N - j) / 109)
        const glint = clamp(dx * 0.54 + dy - 0.085) * 204 + 44 * crest
        const lens = clamp(
          1 - abs(a * 0.718 + b * 0.564 + chop * 0.583) / 0.127,
        )
        const sun =
          Math.max(0, a * b - 0.88) * 16 +
          22 * lens * lens * clamp(0.17 + 0.43 * a - 0.28 * chop)
        const fx = s - (s | 0),
          fy = q - (q | 0)
        const b00 = (1 - fx) * (1 - fy),
          b10 = fx * (1 - fy),
          b01 = (1 - fx) * fy,
          b11 = fx * fy
        const next = sample + 4 * span
        for (let c = 0; c < 3; c++) {
          light[p + c] =
            sky[sample + c] * b00 +
            sky[sample + 4 + c] * b10 +
            sky[next + c] * b01 +
            sky[next + 4 + c] * b11 +
            glint +
            sun
        }
        light[p + 3] =
          28 +
          rim * 36 +
          Math.max(0, (light[p] - 180) * 0.25) +
          10 * a +
          2.06 * sun +
          crest * 108
      }
    }
    g.putImageData(image, 0, 0)
  }
  function redraw(dt) {
    for (const b of bubbles) {
      b.t += dt * b.rate
      if (b.t > 1) {
        if (b.x !== undefined) disturb(b.x, b.y, 0.34, 2)
        b.a = rand() * tau
        b.t -= 1
      }
      const r = 9 + 39 * b.t
      b.x = 716 + r * cos(b.a) + sin(tick * 6 + b.a) * 4 - 15 * b.t
      b.y = 100 + r * sin(b.a) - 4 * cos(tick * 8 + b.a)
    }
    residual += dt
    let refresh = !ready
    while (residual >= 1 / 45) {
      residual -= 1 / 45
      tick += 1 / 45
      step()
      refresh = true
    }
    if (refresh) {
      reflect()
      ready = true
    }
  }
  return {
    disturb,
    background(c, dt) {
      redraw(dt)
      c.drawImage(art.floor, 0, 0, 800, 800)
    },
    surface(c) {
      c.drawImage(g.canvas, 0, 0, 800, 800)
      for (const b of bubbles) {
        const r = b.r * (0.69 + 0.4 * b.t)
        arc(c, '#beeafb9c', 0.68, b.x, b.y, r)
        oval(
          c,
          '#efffffe3',
          b.x - 0.39 * r,
          b.y - 0.53 * r,
          0.463 * r,
          0.21 * r,
          -0.43,
        )
      }
      c.drawImage(art.rim, 0, 0, 800, 800)
    },
  }
}
