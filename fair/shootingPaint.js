// Small reusable surfaces. All positions are in the booth's 800-unit frame.
export const pi = Math.PI,
  tau = 2 * pi
export const serif =
  '"Yu Mincho", "Hiragino Mincho ProN", "Noto Serif CJK JP", serif'
export const sans =
  '"Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", sans-serif'
export function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function paint(w, h, draw, scale = 2) {
  const width = Math.ceil(w * scale),
    height = Math.ceil(h * scale)
  const image =
    typeof OffscreenCanvas === 'function'
      ? new OffscreenCanvas(width, height)
      : document.createElement('canvas')
  image.width = width
  image.height = height
  const g = image.getContext('2d', { willReadFrequently: true })
  g.scale(width / w, height / h)
  draw(g)
  return image
}
export function box(g, x, y, w, h, color) {
  g.fillStyle = color
  g.fillRect(x, y, w, h)
}
export function oval(g, x, y, w, h, c, angle = 0) {
  g.fillStyle = c
  g.beginPath()
  g.ellipse(x, y, w, h, angle, 0, tau)
  g.fill()
}
export function path(g, fill, ...p) {
  g.fillStyle = fill
  g.beginPath()
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1])
  g.closePath()
  g.fill()
}
export function line(g, color, width, ...p) {
  g.lineWidth = width
  g.strokeStyle = color
  g.beginPath()
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1])
  g.stroke()
}
export function ring(g, x, y, r, width, c) {
  g.strokeStyle = c
  g.lineWidth = width
  g.beginPath()
  g.arc(x, y, r, 0, tau)
  g.stroke()
}
function stops(gradient, colors) {
  colors.forEach((entry, i) =>
    Array.isArray(entry)
      ? gradient.addColorStop(entry[0], entry[1])
      : gradient.addColorStop(i / (colors.length - 1), entry),
  )
  return gradient
}
export const fade = (g, x, y, a, b, ...c) =>
  stops(g.createLinearGradient(x, y, a, b), c)
export const glow = (g, x, y, r, ...c) =>
  stops(g.createRadialGradient(x, y, 0, x, y, r), c)
export function halo(g, x, y, w, h, color, angle = 0) {
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  g.scale(w, h)
  box(g, -1, -1, 2, 2, glow(g, 0, 0, 1, color, color.slice(0, 7) + '00'))
  g.restore()
}
export function text(g, word, x, y, size, ink, width, face = serif) {
  g.fillStyle = ink
  g.font = '900 ' + size + 'px ' + face
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(word, x, y, width ?? 1000)
}
// One small bloom used on porcelain, wrapping paper and indigo cloth.
export function crest(g, x, y, r, ink, center) {
  g.save()
  g.translate(x, y)
  for (let i = 0; i < 5; i++) {
    oval(g, 0, -0.59 * r, 0.402 * r, 0.425 * r, ink)
    g.rotate(tau / 5)
  }
  oval(g, 0, 0, 0.23 * r, 0.23 * r, center)
  g.restore()
}
// Fine speckle on the printed surfaces and scratches in the emulsion.
export function grain(g, power, seed = 157) {
  const { width: w, height: h } = g.canvas
  const image = g.getImageData(0, 0, w, h),
    data = image.data
  const gain = power / 255
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const v = ((seed >>> 24) + ((seed >> 16) & 255) - 255) * gain
    data[i] += v
    data[i + 1] += v
    data[i + 2] += v
  }
  g.putImageData(image, 0, 0)
}
// Long irregular growth rings, bent around knots rather than a repeating tile.
export function plank(g, x, y, w, h, seed, base) {
  const rand = random(seed)
  g.save()
  g.beginPath()
  g.rect(x, y, w, h)
  g.clip()
  g.translate(x, y)
  box(g, 0, 0, w, h, base)
  const knot = w * (0.12 + rand() * 0.76),
    level = h * (0.15 + rand() * 0.7)
  const dx = Math.min(w * 0.16, 52),
    dy = Math.min(h * 0.21, 5)
  for (let j = -7; j < h * 2.2 + 8; j++) {
    const py = j * 0.46
    const shade = rand()
    const c =
      shade < 0.28 ? '#2c0c0866' : shade < 0.56 ? '#0e070520' : '#ffdc9c29'
    const height = 0.2 + rand() * 0.94
    const gap = Math.max(5, w / 65)
    g.beginPath()
    for (let u = -2; u < w + gap; u += gap) {
      const bend = (py - level) / dy
      const curve = 1 / (1 + ((u - knot) / dx) ** 2 + 0.41 * bend * bend)
      const v =
        py +
        dy * bend * curve * 1.15 +
        Math.sin(u * 0.018 + seed + py * 0.1) * 0.95 +
        0.27 * rand()
      g.lineTo(u, v)
    }
    g.lineWidth = height
    g.strokeStyle = c
    g.stroke()
  }
  oval(g, knot, level, dx * 0.34, dy * 0.74, '#2c0c0854')
  oval(g, knot - dx * 0.045, level, dx * 0.23, dy * 0.53, '#160a077a')
  for (let i = 0; i < w * h * 0.018; i++) {
    const a = rand() * w,
      b = rand() * h
    box(
      g,
      a,
      b,
      0.3 + 25 * rand() ** 4,
      0.21 + rand() * 0.63,
      i % 3 ? '#1f070848' : '#fcd18d49',
    )
  }
  for (const v of [0, h - 1])
    for (let j = 0; j < w * 0.08; j++) {
      const u = rand() * w
      path(
        g,
        '#fff1b854',
        u,
        v,
        u + 5 * rand(),
        v + (v ? -1 : 1) * rand() * 2,
        u + 13 * rand(),
        v,
      )
    }
  g.restore()
}
