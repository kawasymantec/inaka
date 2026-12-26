export const tau = 2 * Math.PI
export const serif =
  '"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif'
export const sans = '"Yu Gothic","Hiragino Sans","Noto Sans CJK JP",sans-serif'

export function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

export function sheet(w, h, res = 2) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(res * w)
  canvas.height = Math.round(res * h)
  const g = canvas.getContext('2d', { willReadFrequently: true })
  g.scale(res, res)
  g.lineJoin = g.lineCap = 'round'
  return g
}
export function ramp(g, stops) {
  for (const [x, c] of stops) g.addColorStop(x, c)
  return g
}
export function linear(g, x, y, u, v, ...stops) {
  return ramp(g.createLinearGradient(x, y, u, v), stops)
}
export function oval(g, x, y, w, h, c, a = 0) {
  g.fillStyle = c
  g.beginPath()
  g.ellipse(x, y, w, h, a, 0, tau)
  g.fill()
}
export function path(g, d, c, s, width = 1) {
  const a = typeof d === 'string' ? new Path2D(d) : d
  if (c) {
    g.fillStyle = c
    g.fill(a)
  }
  if (s) {
    g.strokeStyle = s
    g.lineWidth = width
    g.stroke(a)
  }
}
export function line(g, d, s, w) {
  path(g, d, null, s, w)
}
export function halo(g, x, y, r, c, mid = '#ffffff00') {
  const v = ramp(g.createRadialGradient(x, y, 0, x, y, r), [
    [0, c],
    [1, mid],
  ])
  oval(g, x, y, r, r, v)
}
// One small grain tile is enough to soften the digital gradients. Reuse
// it on the papers rather than reading the whole backdrop back per pixel.
let noise
export function grain(g, k) {
  if (!noise) {
    const n = sheet(139, 153, 1)
    const rand = random(4801)
    const d = n.createImageData(139, 153)
    for (let i = 0; i < d.data.length; i += 4) {
      const v = (rand() + rand()) * 127.5
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v
      d.data[i + 3] = 255
    }
    n.putImageData(d, 0, 0)
    noise = n.canvas
  }
  g.save()
  g.resetTransform()
  g.globalCompositeOperation = 'overlay'
  g.globalAlpha = k / 128
  g.fillStyle = g.createPattern(noise, 'repeat')
  g.fillRect(0, 0, g.canvas.width, g.canvas.height)
  g.restore()
}
