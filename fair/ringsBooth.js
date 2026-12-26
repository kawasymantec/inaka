import {
  surface,
  project,
  floorAt,
  gain,
  size,
  tau,
  rng,
  oval,
  stops,
  glow,
  minZ,
  maxZ,
  rearZ,
} from './ringsLayout.js'

const { sin, cos, pow, abs, min, max, PI } = Math
const mincho = '"Yu Mincho", "Hiragino Mincho ProN","Noto Serif CJK JP",serif'
const top = project(0, 0, maxZ).y
const halfWidth = 0.588

function lantern(a, x, y, r) {
  a.save()
  a.translate(x, y)
  a.scale(r, r)
  glow(a, 0, 0, 2, 2, '#ff71288f')
  a.fillStyle = '#21120f'
  a.fillRect(-0.055, -2, 0.11, 1.1)
  a.fillRect(-0.59, -1.49, 1.18, 0.32)
  oval(a, 0, -1.192, 0.58, 0.088, '#48260e')
  const light = stops(
    a.createRadialGradient(-0.18, -0.15, 0.09, 0.01, 0, 1.29),
    [
      [0, '#ffe8ab'],
      [0.38, '#ff9b4a'],
      [0.73, '#d6461e'],
      [1, '#650f0a'],
    ],
  )
  oval(a, 0, 0, 1, 1.39, light)
  for (let n = -22; n <= 22; n++) {
    const v = n * 0.056,
      w = Math.sqrt(1 - (v / 1.39) ** 2)
    a.beginPath()
    a.moveTo(-w, v)
    a.quadraticCurveTo(0, v + 0.18 * (1 - v * 0.12), w, v)
    a.lineWidth = 0.014
    a.strokeStyle = '#74180c86'
    a.stroke()
    a.strokeStyle = '#ffd88e66'
    a.lineWidth = 0.007
    a.stroke()
  }
  a.fillStyle = '#130e0c'
  a.fillRect(-0.56, 1.162, 1.12, 0.32)
  oval(a, 0, 1.166, 0.55, 0.065, '#502311')
  oval(a, 0, 1.475, 0.56, 0.058, '#23100d')
  // Ink of the crest bleeds a little into the translucent washi.
  a.lineWidth = 0.047
  a.strokeStyle = '#2d1c18d9'
  a.beginPath()
  a.arc(0, 0, 0.67, 0, tau)
  a.stroke()
  a.scale(0.01, 0.01)
  a.font = '900 102px ' + mincho
  a.textAlign = 'center'
  a.textBaseline = 'middle'
  a.fillStyle = '#2b1a16ee'
  a.fillText('祭', 0, 5)
  a.restore()
}

function backdrop(a) {
  const shade = surface(840, 320)
  shade.translate(20, 20)
  const random = rng(517)
  shade.fillStyle = '#281813'
  shade.fillRect(-20, -20, 840, 320)
  for (let i = -1; i < 15; i++) {
    const x = i * 62
    shade.fillStyle = i % 3 ? '#3d251b' : '#482c20'
    shade.fillRect(x, 0, 59, 270)
    for (let k = 0; k < 36; k++) {
      shade.fillStyle = random() > 0.5 ? '#1e150f71' : '#aa644429'
      shade.fillRect(x + 59 * random(), 0, 0.3 + random(), 270)
    }
  }
  // A short indigo shop curtain with a resist-dyed seigaiha pattern.
  for (let i = -1; i < 5; i++) {
    const x = 400 + (i - 2) * 177,
      drop = 138 + 5 * sin(i * 1.872)
    shade.save()
    shade.translate(x, 0)
    shade.beginPath()
    shade.moveTo(-3, -20)
    shade.lineTo(177, -20)
    shade.lineTo(175, drop)
    shade.quadraticCurveTo(87, drop + 10, 2, drop)
    shade.closePath()
    shade.clip()
    shade.fillStyle = '#243650'
    shade.fill()
    for (let k = 0; k < 2; k++) {
      const y = 108 + 22 * k
      for (let j = -1; j < 5; j++) {
        for (let r = 0; r < 5; r++) {
          const px = 53 * j + 26 * (k % 2)
          oval(shade, px, y, 28 - r * 5, 28 - r * 5, '#b9b9a7')
          oval(shade, px, y, 25 - r * 5, 25 - r * 5, '#25334c')
        }
      }
    }
    shade.fillStyle = '#bcb8a6'
    for (const y of [126, 131]) shade.fillRect(0, y, 178, 2.5)
    if (i >= 0 && i < 4) {
      shade.font = 'bold 71px ' + mincho
      shade.textAlign = 'center'
      shade.fillStyle = '#f5e2be'
      shade.fillText('大川内山'[i], i === 0 ? 116 : i === 3 ? 59 : 88, 68)
    }
    for (let t = 0; t < 178; t++) {
      const v =
        0.65 * sin(t * 0.123 + i) +
        0.31 * cos(t * 0.219) +
        0.42 * sin(t * 0.054 - 2 * i)
      shade.fillStyle =
        v < 0
          ? 'rgba(8,17,29,' + -v * 0.49 + ')'
          : 'rgba(195,204,210,' + v * 0.15 + ')'
      shade.fillRect(t, -16, 1, 175)
    }
    shade.restore()
  }
  const under = stops(shade.createLinearGradient(0, 114, 0, top), [
    [0, '#140f0d00'],
    [0.39, '#140e0dbe'],
    [1, '#150d0b61'],
  ])
  shade.fillStyle = under
  shade.fillRect(0, 115, 800, 150)
  shade.fillStyle = '#130d0a'
  shade.fillRect(10, 226, 780, 13)
  shade.fillStyle = '#76452b'
  shade.fillRect(0, 238, 800, 12)
  for (const x of [55, 746]) lantern(shade, x, 73, 57)
  glow(shade, 56, 120, 205, 235, '#f5751d4f')
  glow(shade, 762, 92, 240, 210, '#ff66234a')
  // Pinpoints of reflected festival light behind the shelf.
  for (let i = 0; i < 22; i++) {
    const x = 6 + random() * 780,
      y = 182 + random() * 50
    if (x > 124 && x < 677) continue
    glow(shade, x, y, 24, 19, '#ff752142')
    oval(shade, x, y, 2 + random() * 3, 4, '#ff9f54ac')
  }
  a.save()
  a.filter = 'blur(2px)'
  a.drawImage(shade.canvas, -20, -20)
  a.restore()
}

// Aged cedar slats in world space. Wavy earlywood, thin dark latewood,
// saw marks, knots and a warm side-light reflected across the grain.
function counter(a) {
  const first = Math.floor(top * gain),
    h = size - first
  const pixels = a.createImageData(size, h),
    data = pixels.data
  const rand = rng(71392)
  const lines = Float32Array.from({ length: 8192 }, () => rand() - 0.5)
  const wave = Float32Array.from({ length: 4096 }, (_, i) =>
    sin((tau * i) / 4096),
  )
  const grain = (n) => wave[(n * (4096 / tau)) & 4095]
  for (let j = 0; j < h; j++) {
    const { z, width } = floorAt((j + first + 0.5) / gain)
    const plank = (maxZ - z) / 0.136,
      n = Math.floor(plank)
    const knotX = sin(n * 9.685 + 0.73) * 0.52
    const knotY = 0.27 + 0.51 * abs(sin(n * 2.651))
    const step = plank - n
    const stain = 11 * cos(n * 9.437) + 9 * sin(n * 3.812)
    const rowLight = 0.85 + 0.098 * sin((z + 0.1) * 2.2)
    for (let i = 0; i < size; i++) {
      const x = ((i + 0.5) / gain - 400) * width
      const k = 4 * (j * size + i)
      const u = x * 1000,
        v = z * 1000
      const edge = halfWidth - abs(x)
      let r, g, b
      if (edge < 0 || z < minZ) {
        const t = abs(edge) * 49
        const k =
          0.61 +
          0.17 * cos(t * 2) +
          0.1 * cos(t * 3) +
          0.1 * sin(v * 0.033) +
          0.08 * rand()
        r = 149 * k
        g = 28 * k
        b = 26 * k
      } else {
        const kx = (x - knotX) * 14,
          ky = (step - knotY) * 5.7
        const d = kx * kx + ky * ky
        const bend = (7 * ky) / (0.21 + d)
        const knot = d < 0.18 ? 1 - d / 0.18 : 0
        const sweep =
          5.6 * grain(u * 0.005 + n) +
          1.3 * grain(u * 0.016 + v * 0.083) +
          1.9 * grain(u * 0.009 + v * 0.09)
        const f =
          v +
          (0.54 - abs(0.5 - step)) * 1.64 * (sweep + bend) +
          0.11 * (rand() - 0.5)
        const late = grain(f * 0.327 + 0.63 * grain(f * 0.133 + 1.57)) ** 8
        const g0 = lines[(Math.floor(f * 1.37) + 5000) & 8191]
        const small = (rand() - 0.5) * 17
        const stripe =
          8 * grain(f * 0.12 + 1.57) +
          11.4 * g0 -
          19 * late +
          4 * grain(u * 0.046 + f * 0.94)
        let value = stain + stripe + small - 48 * knot
        if (step < 0.018) value -= 96 - (51 * step) / 0.018
        else if (step < 0.028) value += 16
        else if (step > 0.976) value -= (18 * (step - 0.976)) / 0.024
        const light = rowLight - 0.26 * x * x - 0.12 * x
        const warm = 0.3 + 0.7 * (x / 0.588) ** 4
        const shade = min(1, 0.64 + edge * 16) * min(1, 0.32 + (maxZ - z) * 7.6)
        const sheen = max(0, 1 - abs(x + 0.21 + 0.17 * z) * 2.6)
        const graze = sheen * sheen * (0.6 + rand() * 0.44) * (23 + z * 19)
        r = (173 + value + 12 * warm) * light * shade + graze
        g = (116 + value * 0.87 + 2 * warm) * light * shade + graze * 0.86
        b = (69 + value * 0.66) * light * shade + graze * 0.76
      }
      data[k] = r
      data[k + 1] = g
      data[k + 2] = b
      data[k + 3] = 255
    }
  }
  a.putImageData(pixels, 0, first)
  for (const [x, z] of [
    [0.294, -0.223],
    [-0.392, 0.405],
    [0.081, 0.201],
  ]) {
    const p = project(x, 0, z)
    const r = 0.049 * p.scale
    a.beginPath()
    a.ellipse(p.x, p.y, r, r * 0.62, -x * 0.28, 0.5, 5.51)
    a.strokeStyle = '#51260c35'
    a.lineWidth = 1.5
    a.stroke()
  }
  for (let i = 0; i < 178; i++) {
    const p = project((rand() - 0.5) * 1.08, 0.001, maxZ - rand() * 1.22)
    const w = pow(rand(), 3) * 48 + 3
    a.fillStyle = rand() > 0.4 ? '#fff2c625' : '#430e071c'
    a.fillRect(p.x, p.y, w, 0.3 + rand() * 0.72)
  }
  for (let i = 0; i < 8; i++) {
    const z = maxZ - 0.136 * i - 0.067
    for (const side of [-1, 1]) {
      const c = project(side * 0.563, 0, z)
      const rad = c.scale * 0.0049
      oval(a, c.x, c.y, rad * 1.17, rad * 0.72, '#3b1b0f')
      oval(a, c.x, c.y - 0.76, rad, rad * 0.56, '#876146')
      oval(
        a,
        c.x - rad * 0.19,
        c.y - rad * 0.19,
        rad * 0.47,
        rad * 0.27,
        '#efcfa9aa',
      )
      oval(a, c.x, c.y - 0.57, rad * 0.7, rad * 0.11, '#341c0a', side * 0.35)
    }
  }
}

function label(a, b) {
  const z = b.z - (b.z === 0 ? 0.104 : 0.125)
  const p = project(b.x, 0, z)
  const w = p.scale * 0.108,
    h = w * 0.38
  const ink = b.points === 50 ? '#9b2817' : '#301c13'
  a.save()
  a.translate(p.x, p.y)
  a.rotate(-0.023 * sin(b.index * 2.45 + 1))
  a.fillStyle = '#36170765'
  a.fillRect(-w * 0.5 + 1, -h * 0.5 + 2, w, h)
  a.fillStyle = stops(a.createLinearGradient(0, -h * 0.5, 0, h * 0.5), [
    [0, '#cdaa72'],
    [0.07, '#fff1cb'],
    [0.88, '#f5dbab'],
    [1, '#b58d63'],
  ])
  a.fillRect(-w * 0.5, -h * 0.5, w, h)
  a.strokeStyle = b.points === 50 ? '#9d291ea1' : '#81573485'
  a.lineWidth = 1
  a.strokeRect(-w * 0.47, -h * 0.43, w * 0.94, h * 0.86)
  a.fillStyle = ink
  a.scale(1, 0.86)
  a.textBaseline = 'middle'
  a.textAlign = 'center'
  a.font = 'bold ' + h + 'px ' + mincho
  a.fillText(b.points, -0.102 * w, h * 0.072)
  a.font = 'bold ' + h * 0.62 + 'px ' + mincho
  a.fillText('点', 0.235 * w, h * 0.098)
  a.restore()
}

function base(a, b) {
  const p = project(b.x, 0, b.z),
    r = p.scale * 0.081
  const f = 0.98 / Math.hypot(0.98, b.z + 1.03)
  const angle = -b.x * 0.26
  a.save()
  a.translate(p.x, p.y)
  a.rotate(angle)
  a.scale(1, f)
  // A soft cast shadow with a tighter contact at the indigo felt mat.
  a.save()
  a.translate(r * 0.64, r * 0.41)
  a.rotate(0.53)
  glow(a, 0, 0, r * 2.48, r * 1.5, '#21100b9f')
  glow(a, 0, 0, r * 1.59, r * 0.91, '#180d0b84')
  a.restore()
  glow(a, 0, 0, r * 1.57, r * 1.61, '#27120eeb')
  oval(a, 1, 3, r, r, '#130f0c')
  oval(a, 0, 0, r, r, b.points === 50 ? '#711e13' : '#232d3b')
  const glaze = b.points === 50 ? '#dfae62' : '#bca984'
  a.lineWidth = 1.35
  a.strokeStyle = glaze
  a.beginPath()
  a.arc(0, 0, r * 0.931, 0, tau)
  a.stroke()
  a.setLineDash([3, 3.6])
  a.strokeStyle = '#dcceaa83'
  a.beginPath()
  a.arc(0, 0, r * 0.87, 0, tau)
  a.stroke()
  glow(a, 0, 0, r, r, '#0b0b0bee')
  a.restore()
}

// Keep the rear felt mats and scoring cards on a single sliding tray. The
// brass runner underneath stays fixed to the old cedar counter.
export function tray(items) {
  const a = surface(size, 500)
  a.scale(gain, gain)
  const back = project(0.466, 0, rearZ + 0.105)
  const front = project(0.466, 0, rearZ - 0.172)
  const x = 800 - front.x
  const foot = front.y
  a.save()
  a.shadowColor = '#190806b0'
  a.shadowOffsetY = 6
  a.shadowBlur = 11
  a.fillStyle = '#331409'
  a.fillRect(x, foot - 12, 800 - 2 * x, 23)
  a.restore()
  a.fillStyle = stops(a.createLinearGradient(0, foot, 0, foot + 10), [
    [0, '#401a0c'],
    [0.2, '#863816'],
    [0.8, '#55200c'],
    [1, '#2e130c'],
  ])
  a.fillRect(x, foot - 2, 800 - 2 * x, 12)
  a.beginPath()
  a.moveTo(800 - back.x, back.y)
  a.lineTo(back.x, back.y)
  a.lineTo(front.x, foot)
  a.lineTo(x, foot)
  a.closePath()
  a.fillStyle = stops(a.createLinearGradient(0, back.y, 0, foot), [
    [0, '#724423'],
    [0.07, '#925329'],
    [0.79, '#bd7840'],
    [1, '#955027'],
  ])
  a.fill()
  a.strokeStyle = '#53230e'
  a.lineWidth = 2
  a.stroke()
  const rand = rng(912)
  a.save()
  a.clip()
  for (let i = 0; i < 490; i++) {
    a.fillStyle = i % 2 ? '#431b0c20' : '#ffd69a18'
    a.fillRect(
      64 + rand() * 650,
      back.y + rand() * (foot - back.y),
      rand() * 310,
      rand() * 1.65,
    )
  }
  a.restore()
  a.fillStyle = '#e9b86c'
  a.fillRect(x, foot - 2, 800 - 2 * x, 1.75)
  for (const end of [x + 12, front.x - 12]) {
    a.fillStyle = '#b4874b'
    a.fillRect(end - 11, foot - 3, 22, 12)
    oval(a, end, foot + 3, 2.7, 2.7, '#55331b')
    oval(a, end, foot + 2.4, 1.8, 1.8, '#f3dfab')
  }
  for (const b of items) if (b.rear) base(a, b)
  for (const b of items) if (b.rear) label(a, b)
  return a.canvas
}

export function booth(items) {
  const a = surface()
  a.scale(gain, gain)
  backdrop(a)
  counter(a)
  for (const z of [rearZ + 0.08, rearZ - 0.09]) {
    const p = project(0.567, 0, z)
    a.fillStyle = '#2a1208'
    a.fillRect(800 - p.x, p.y - 4, p.x * 2 - 800, 10)
    a.fillStyle = '#bb874b'
    a.fillRect(800 - p.x, p.y - 3, p.x * 2 - 800, 4)
    a.fillStyle = '#efd28e'
    a.fillRect(800 - p.x, p.y - 2, p.x * 2 - 800, 1)
  }
  for (const b of items) if (!b.rear) base(a, b)
  for (const b of items) if (!b.rear) label(a, b)
  // The end of the shelf falls into the side curtains' shadow.
  a.fillStyle = stops(a.createLinearGradient(0, 0, 800, 0), [
    [0, '#1b0b085f'],
    [0.16, '#1b0b0800'],
    [0.82, '#1b0b0800'],
    [1, '#180a0748'],
  ])
  a.fillRect(0, 0, 800, 800)
  return a
}
