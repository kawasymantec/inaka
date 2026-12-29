import { PerspectiveCamera, Vector3 } from 'three'
import { takedown } from './battleRules.js'
import { smooth } from './support.js'

const { sin, cos, exp, abs, max, hypot } = Math
const { release, impact, unroll, brace, roar, end } = takedown
const arc = 0.19
const flankView = 0.72

// Keep the crash in frame from the side of the landing point, even when
// Haru throws the beast back towards the centre from the edge of the arena.
export function throwShot(homes, reduced) {
  const lens = new PerspectiveCamera(47, 1, 0.12, 340)
  const target = new Vector3()
  let placement
  function clearAngle({ x, z, yaw }, radius, player) {
    let best = -Infinity,
      angle
    // Frame the eye and the raised claws together. Check the approach and the
    // orbit towards the head so that a roof cannot hide the recovery.
    for (const offset of [
      flankView,
      0.51,
      0.91,
      1.12,
      1.39,
      -0.5,
      -0.85,
      -1.18,
      -1.42,
    ]) {
      const a = yaw + offset
      let clearance = 7
      function avoid(b, radiusOfBody, dx, dz, range) {
        const px = b.x - x,
          pz = b.z - z
        const u = Math.min(range, max(0, dx * px + dz * pz))
        clearance = Math.min(
          clearance,
          hypot(px - u * dx, pz - u * dz) - radiusOfBody,
        )
      }
      for (const u of [0, 0.5, 1]) {
        const angle = a + Math.sign(offset) * arc * u
        const dx = sin(angle),
          dz = cos(angle)
        const range = radius + (u === 0 ? 3.86 : 0)
        for (const h of homes)
          if (h.age < 0) avoid(h, hypot(h.w, h.d) * 0.5, dx, dz, range)
        avoid(player, 3.2, dx, dz, range)
      }
      const score =
        Math.min(2, clearance) -
        abs(abs(offset) - flankView) -
        (offset < 0 ? 1.2 : 0)
      if (score > best) {
        best = score
        angle = a
      }
    }
    return angle
  }
  return function frame(t, sim, chase) {
    if (t === undefined || t < release + 0.42 || t >= end) return null
    const { landing, enemy, player } = sim
    const aspect = chase.aspect
    const phone = smooth(0.99 - aspect, 0, 0.54)
    const distance = 16.7 + 5.9 * phone
    if (placement?.landing !== landing)
      placement = { landing, angle: clearAngle(landing, distance, player) }
    const lift = smooth(t, brace, roar)
    const age = t - impact
    const drop = smooth(t, release + 0.4, impact)
    const onSide = drop * (1 - smooth(t, unroll, brace))
    const rise = smooth(t, brace - 0.17, roar + 0.28)
    const radius = distance + 3.86 * (1 - drop) - 0.64 * rise
    const angle =
      placement.angle + Math.sign(placement.angle - landing.yaw) * arc * rise
    lens.aspect = aspect
    lens.fov = 48 + 19 * phone
    lens.layers.mask = chase.layers.mask
    lens.updateProjectionMatrix()
    lens.position.set(
      landing.x + radius * sin(angle),
      3.65 + 2.4 * phone + 1.76 * (1 - drop) + 2.62 * onSide - 1.41 * rise,
      landing.z + radius * cos(angle),
    )
    // The shoulder hits first. The smaller, slower wave follows the hip.
    const impulse = (delay, rate, decay) => {
      const s = max(0, age - delay)
      return sin(s * rate) * exp(-decay * s)
    }
    const kick = reduced
      ? 0
      : impulse(0, 36, 5.3) + 0.52 * impulse(0.126, 20, 3.4)
    const lateral = reduced ? 0 : impulse(0.035, 26, 4.35)
    lens.position.y += 0.44 * kick
    target.set(
      enemy.x,
      3.91 + 1.08 * enemy.y + 1.11 * lift - 0.68 * onSide,
      enemy.z,
    )
    target.x += sin(landing.yaw) * (0.83 + lift - 0.68 * onSide)
    target.z += cos(landing.yaw) * (0.83 + lift - 0.68 * onSide)
    lens.lookAt(target)
    lens.rotateZ(-0.031 * lateral)
    lens.rotateX(-0.042 * kick)
    lens.rotateY(0.017 * lateral)
    return lens
  }
}
