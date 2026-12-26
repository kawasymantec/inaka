// A circular cane core wound with dyed cord, bound at three points. Shade
// short lengths in screen space and test each fibre against the pottery depth.
import {
  project,
  radius,
  tube,
  tau,
  surface,
  size,
  gain,
  clamp,
  shear,
  slide,
} from './ringsLayout.js'

const { sin, cos, min, max, sqrt, abs, ceil, floor } = Math
const slices = 88
const winding = [
  [212, 49, 21],
  [220, 135, 31],
  [23, 95, 127],
  [202, 56, 21],
  [218, 85, 15],
]
function path(ring, i) {
  const theta = (tau * i) / slices
  const x = radius * cos(theta),
    z = radius * sin(theta)
  const u = x * cos(ring.bank)
  return project(
    ring.x + u,
    ring.y + x * sin(ring.bank) + z * sin(ring.pitch),
    ring.z + z * cos(ring.pitch),
  )
}
export function hoopRenderer(ware) {
  // Reuse a small tile for just the moving hoop. Settled hoops become part
  // of the shelf and occlude later throws, including their far halves.
  const edge = 344
  const scratch = surface(edge)
  const image = scratch.createImageData(edge, edge),
    data = image.data
  const depths = new Float32Array(edge * edge)
  const rim = []
  let resting = null
  function drawHeld(a, r) {
    const { left, top, w, h } = resting
    a.drawImage(
      scratch.canvas,
      0,
      0,
      w,
      h,
      left / gain,
      top / gain + r.breathe,
      w / gain,
      h / gain,
    )
  }
  function paint(a, ring, commit = false) {
    const depth = a === ware.rear ? ware.backDepth : ware.depth
    const backHeight = ware.rear.canvas.height
    // When waiting for input, only the height of the player's hand changes.
    if (ring.rest && resting?.index === ring.index) return drawHeld(a, ring)
    resting = null
    let x0 = size,
      x1 = 0,
      y0 = size,
      y1 = 0
    for (let i = 0; i <= slices; i++) {
      const p = path(ring, i)
      p.x *= gain
      p.y *= gain
      p.r = tube * p.scale * gain
      x0 = min(x0, p.x - p.r)
      x1 = max(x1, p.x + p.r)
      y0 = min(y0, p.y - p.r)
      y1 = max(y1, p.y + p.r)
      rim[i] = p
    }
    const left = max(0, floor(x0 - 2)),
      top = max(0, floor(y0 - 2))
    const w = min(edge, size - left, ceil(x1 + 2) - left),
      h = min(edge, size - top, ceil(y1 + 2) - top)
    if (w <= 0 || h <= 0) return
    const palette = winding[ring.index]
    data.fill(0, 0, 4 * edge * h)
    depths.fill(Infinity, 0, edge * h)
    const turn = ring.spin / tau
    for (let i = 0; i < slices; i++) {
      const p = rim[i],
        q = rim[i + 1]
      const dx = q.x - p.x,
        dy = q.y - p.y,
        r = (p.r + q.r) * 0.5
      const len = 1 / max(0.0001, dx * dx + dy * dy),
        inv = 1 / r
      const x0 = max(left, floor(min(p.x, q.x) - r - 0.5)),
        x1 = min(left + w, ceil(max(p.x, q.x) + r + 0.5))
      const y0 = max(top, floor(min(p.y, q.y) - r - 0.5)),
        y1 = min(top + h, ceil(max(p.y, q.y) + r + 0.5))
      const along = sqrt(len)
      for (let y = y0; y < y1; y++) {
        const shift = Math.round((slide * gain + shear * y) * ware.shift)
        for (let x = x0; x < x1; x++) {
          const ux = x + 0.5 - p.x,
            uy = y + 0.5 - p.y
          const t = clamp((ux * dx + uy * dy) * len, 0, 1)
          const sx = (ux - t * dx) * inv,
            sy = (uy - t * dy) * inv
          const dist = sx * sx + sy * sy
          if (dist > 1 + 0.95 * inv) continue
          const f = sqrt(max(0, 1 - dist))
          const d = p.depth + (q.depth - p.depth) * t - tube * f
          const l = x - left + (y - top) * edge,
            m = x + y * size
          if (d >= depths[l] || d > depth[m] + 0.0001) continue
          if (
            !commit &&
            y < backHeight &&
            x >= shift &&
            x < size + shift &&
            d > ware.backDepth[m - shift] + 0.0001
          )
            continue
          depths[l] = d
          const edgeShade = (sy * dx - sx * dy) * along
          const u = (i + t) / slices - turn
          const k = u * 3 + 0.13
          const band = abs(k - Math.round(k))
          const linen = band < 0.068
          const relief = sin(u * tau * 132 + edgeShade * 4.4)
          const fibre = sin(edgeShade * 26 + cos(u * tau * 23) * 1.4)
          const highlight = max(0, -0.45 * sx - 0.66 * sy + 0.62 * f)
          const tint =
            0.55 + 0.52 * highlight + 0.12 * f + 0.085 * relief + 0.038 * fibre
          const shine = highlight ** 8 * (linen ? 28 : 53) + max(0, sx) * 9
          const stripe = band < 0.014 || band > 0.05
          const a0 = l * 4
          data[a0] = (linen ? (stripe ? 63 : 229) : palette[0]) * tint + shine
          data[a0 + 1] =
            (linen ? (stripe ? 36 : 192) : palette[1]) * tint + shine * 0.83
          data[a0 + 2] =
            (linen ? (stripe ? 22 : 117) : palette[2]) * tint + shine * 0.63
          data[a0 + 3] = clamp((1 - dist) * 0.5 * r + 0.52, 0, 1) * 255
          if (commit && dist < 0.99) depth[m] = d
        }
      }
    }
    scratch.putImageData(image, 0, 0, 0, 0, w, h)
    if (ring.rest) {
      resting = { left, top, w, h, index: ring.index }
      return drawHeld(a, ring)
    }
    a.save()
    if (ring.contact) {
      a.shadowColor = '#190c07ae'
      a.shadowOffsetY = 3.2
      a.shadowOffsetX = 1.4
      a.shadowBlur = 3.6
    }
    a.drawImage(
      scratch.canvas,
      0,
      0,
      w,
      h,
      left / gain,
      top / gain,
      w / gain,
      h / gain,
    )
    a.restore()
  }
  return paint
}

export function shade(a, r) {
  if (r.z < -0.37) return
  const h = max(0, r.y)
  const p = project(r.x, 0, r.z)
  a.save()
  a.beginPath()
  a.rect(0, 247, 800, 553)
  a.clip()
  a.beginPath()
  for (let i = 0; i <= 40; i++) {
    const angle = (tau * i) / 40,
      x = radius * cos(angle),
      z = radius * sin(angle)
    const y = h + x * sin(r.bank) + z * sin(r.pitch)
    const point = project(r.x + x + y * 0.39, 0, r.z + z - y * 0.25)
    a.lineTo(point.x, point.y)
  }
  const penumbra = clamp(h * 65, 1, 37)
  a.globalAlpha = 0.43 / (1 + 7 * h)
  a.strokeStyle = '#1b0b06'
  for (let j = 1; j <= 4; j++) {
    a.lineWidth = 1.77 * tube * p.scale + penumbra * j * 0.47
    a.globalAlpha = 0.21 / ((1 + 9 * h) * j ** 0.36)
    a.stroke()
  }
  a.restore()
}
