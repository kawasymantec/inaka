import { riverMargin, collides, roadMargin } from '../collision.js'
import { readStream } from '../riverSurface.js'
import { footLevel } from '../wading.js'
import { waterAt } from '../ripples.js'

// readStream uses the actual channel mesh. Also check the highest rock,
// the bridge deck and the dry edge of a cut in the bank via waterAt.
const sample = {}
export function floatLevel(x, z) {
  if (
    !readStream(x, z, sample) ||
    sample.level - sample.bed < 0.085 ||
    sample.depth < 0.11 ||
    Math.hypot(sample.gradX, sample.gradZ) > 0.32
  )
    return
  if (waterAt(x, z) === sample.level) return sample.level
}

function visible(p, x, z, level, d) {
  const eye = p.y + 1.46
  for (let u = 0.22 / d; u < 1; u += 0.24 / d) {
    const a = p.x + (x - p.x) * u,
      b = p.z + (z - p.z) * u
    const y = eye + (level - eye) * u
    if (footLevel(a, b) > y - 0.045 || collides(a, b, 0.055, true, y))
      return false
  }
  return true
}

// Prefer a patch of open water in front, then try the sides for someone
// walking a bank. Avoid the bridge itself, even along a larger reach.
export function fishingSpot(p, yaw) {
  if (riverMargin(p.x, p.z) < -3.5) return null
  let best = null,
    score = -Infinity
  for (let i = 0; i < 24; i++) {
    const turn = ((Math.ceil(i / 2) * Math.PI) / 12) * (i % 2 ? -1 : 1)
    const a = yaw + turn,
      s = Math.sin(a),
      c = Math.cos(a)
    const aim = Math.cos(turn) * 1.45
    if (aim + 0.84 < score) continue
    for (const d of [3.8, 4.35, 3.25, 4.9, 2.7, 5.45, 2.15]) {
      const x = p.x - s * d,
        z = p.z - c * d
      const y = floatLevel(x, z)
      if (y === undefined || p.y - y > 3.6 || y - p.y > 0.87) continue
      const { vx, vz, depth } = sample
      const value =
        aim + Math.min(0.84, depth * 0.62) - Math.abs(3.8 - d) * 0.29
      if (
        value <= score ||
        roadMargin(x, z, true) > -0.48 ||
        !visible(p, x, z, y, d)
      )
        continue
      best = { x, y, z, vx, vz, yaw: a, distance: d, speed: Math.hypot(vx, vz) }
      score = value
    }
  }
  if (best) {
    const channel = {}
    riverMargin(best.x, best.z, channel)
    best.narrow = channel.r < 1
  }
  return best
}
