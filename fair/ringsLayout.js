// Metres. The positive z axis points away from the player across the counter.
export const tau = Math.PI * 2
export const lip = 0.226
export const radius = 0.0645
export const tube = 0.0068
export const size = 1000
export const gain = size / 800
export const minZ = -0.316
export const maxZ = 0.9
export const rearZ = 0.62
export const travel = 0.09

export function layout() {
  // x, z, points, glaze, mouth radius
  return [
    [-0.363, rearZ, 30, 'pine', 0.023],
    [0, rearZ, 50, 'gold', 0.03],
    [0.363, rearZ, 30, 'peony', 0.023],
    [-0.166, 0.287, 20, 'leaf', 0.021],
    [0.166, 0.287, 20, 'wave', 0.021],
    [-0.298, 0, 10, 'peony', 0.019],
    [0, 0, 10, 'pine', 0.019],
    [0.298, 0, 10, 'leaf', 0.019],
  ].map(([x, z, points, style, mouth], index) => ({
    x,
    z,
    origin: x,
    rear: z === rearZ,
    points,
    style,
    mouth,
    index,
    hits: 0,
  }))
}

const height = 0.98,
  distance = 1.03,
  tilt = 0.592
export const sn = Math.sin(tilt),
  cs = Math.cos(tilt),
  focal = 1120
export function project(x, y, z) {
  const down = height - y,
    forward = z + distance
  const depth = forward * cs + down * sn,
    scale = focal / depth
  return {
    x: 400 + scale * x,
    y: 384 + (down * cs - forward * sn) * scale,
    depth,
    scale,
  }
}

// A horizontal slide projects to a slightly larger displacement at the
// mouths than the feet. Use the same transform for the painted layer and
// the depth test on each row of the moving hoop.
const top = project(0, lip, rearZ),
  foot = project(0, 0, rearZ)
export const shear = (top.scale - foot.scale) / (top.y - foot.y)
export const slide = top.scale - shear * top.y
export function floorAt(y) {
  const slope = (y - 384) / focal
  const d = height / (sn + cs * slope)
  return { z: d * (cs - sn * slope) - distance, width: d / focal }
}

export const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
export function rng(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function surface(w = size, h = w) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')
}
export function oval(a, x, y, w, h, color, angle = 0) {
  a.beginPath()
  a.ellipse(x, y, w, h, angle, 0, tau)
  a.fillStyle = color
  a.fill()
}
export function stops(gradient, values) {
  for (const [t, color] of values) gradient.addColorStop(t, color)
  return gradient
}
export function glow(a, x, y, w, h, color) {
  a.save()
  a.translate(x, y)
  a.scale(w, h)
  const shade = a.createRadialGradient(0, 0, 0, 0, 0, 1)
  shade.addColorStop(0, color)
  shade.addColorStop(1, 'transparent')
  a.fillStyle = shade
  a.fillRect(-1, -1, 2, 2)
  a.restore()
}
