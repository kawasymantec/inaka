// All drawing is in the 800 mm square of the tank. The small, private
// textures are prepared once and never attached to the page.
export const tau = Math.PI * 2
export const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
export const smooth = (x) => {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}
export function sequence(s) {
  return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296
}
export function sheet(w, h = w, read = false) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d', { willReadFrequently: read })
}
export function oval(g, color, x, y, w, h = w, angle = 0) {
  g.fillStyle = color
  g.beginPath()
  g.ellipse(x, y, w, h, angle, 0, tau)
  g.fill()
}
export function arc(g, color, width, x, y, radius, from = 0, to = tau) {
  g.strokeStyle = color
  g.lineWidth = width
  g.beginPath()
  g.arc(x, y, radius, from, to)
  g.stroke()
}
export function stops(gradient, colors) {
  for (const [t, color] of colors) gradient.addColorStop(t, color)
  return gradient
}
export function bead(g, x, y, r, angle = 0) {
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  g.scale(r, r * 0.9)
  oval(g, '#02061653', 0.14, 0.23, 0.96)
  oval(
    g,
    stops(g.createRadialGradient(0.11, 0.32, 0.04, 0, 0, 1), [
      [0, '#d8f1f7b0'],
      [0.47, '#bceafa5c'],
      [0.84, '#17334ea1'],
      [1, '#cbf2ffbb'],
    ]),
    0,
    0,
    1,
  )
  oval(g, '#ffffffde', -0.35, -0.54, 0.36, 0.15, -0.46)
  oval(g, '#ffffffbc', 0.48, 0.49, 0.14, 0.09)
  g.restore()
}
