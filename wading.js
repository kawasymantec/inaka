// Haru can climb down to a gravel bed. Cars, bicycles, walking routes
// and villagers keep the dry crossing rules in collision.js.
import { footing, ground } from './terrain.js'
import { roadMargin, riverMargin } from './collision.js'
import { readStream } from './riverSurface.js'
import { stoneTop } from './bankFooting.js'
import { drainDepth } from './crossingWorks.js'
const stream = {}
const { min, max, abs, hypot } = Math
function deckOffset(margin) {
  return 0.033 * min(1, max(0, 1 + margin * 0.81))
}
// Tyres follow the road and its raised deck, even where the stream bed
// runs below it. Pedestrians can also step onto rocks and raised floors.
export function roadLevel(x, z) {
  return ground(x, z) + deckOffset(roadMargin(x, z, true))
}
export function footLevel(x, z) {
  const span = roadMargin(x, z, true)
  if (span > -0.17) return footing(x, z) + deckOffset(span)
  const rock = stoneTop(x, z)
  if (
    readStream(x, z, stream) &&
    stream.depth > -1.36 &&
    roadMargin(x, z) < 0
  ) {
    return max(rock, stream.bed)
  }
  return max(rock, footing(x, z) - drainDepth(x, z))
}
export function fordDepth(x, z) {
  if (
    !readStream(x, z, stream) ||
    stream.depth < -0.01 ||
    roadMargin(x, z) > -0.001
  )
    return 0
  return max(0, stream.level - max(stream.bed, stoneTop(x, z)))
}
// Test the next support, too. The sampled profile can hide a metre-high
// retaining wall behind several small rises at simulation step length.
// Use a symmetric limit for stepping down and climbing back out.
export function riverStep(p, x, z, lift = 0) {
  if (riverMargin(x, z) < -2.45 || roadMargin(x, z, true) > 0.12) return true
  const dx = x - p.x,
    dz = z - p.z,
    len = hypot(dx, dz)
  if (len < 1e-7) return true
  const y = footLevel(p.x, p.z)
  if (abs(footLevel(x, z) - y) > 0.36 + lift) return false
  const reach = 0.18 / len
  const ahead = footLevel(x + dx * reach, z + dz * reach)
  return abs(ahead - y) < 0.52 + lift + len * 0.68
}
export function riverPace(p, vx, vz, fast) {
  const speed = hypot(vx, vz)
  if (
    speed < 0.01 ||
    riverMargin(p.x, p.z) < -2.45 ||
    roadMargin(p.x, p.z, true) > 0.25
  )
    return 1
  const depth = fordDepth(p.x, p.z)
  const f = 0.34 / speed
  const ahead = footLevel(p.x + vx * f, p.z + vz * f)
  const step = abs(ahead - footLevel(p.x, p.z))
  // Shorter strides on slippery cobbles. Water resistance increases
  // gently up to knee height, even when the run control is held.
  const cautious = min(1, max(0, (step - 0.094) * 3.2))
  const drag = min(1, depth / 0.47)
  return min(
    1 - (fast ? 0.64 : 0.415) * drag,
    1 - (fast ? 0.724 : 0.55) * cautious,
  )
}
