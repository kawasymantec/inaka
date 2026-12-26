// Coordinates in the 800-unit tank. The handle follows the finger. Keeping
// the offset constant for a drag also avoids a jump at the screen edge.
export function touchGrip(aim, rect, viewportHeight) {
  const distance = 61 + (34 * 800) / rect.width
  const side = viewportHeight - rect.bottom < 46
  if (side) aim.x -= distance
  else aim.y -= distance
  return side ? 0 : Math.PI / 2
}

export const wait = 0.3
export const speedLimit = 178
export const setBonus = 300

export function collect(colors, type) {
  const next = colors | (1 << type)
  return { colors: next, bonus: next === 15 && colors !== 15 ? setBonus : 0 }
}

export function target(fish, poi, elapsed, radius) {
  if (elapsed + 1e-7 < wait || poi.speed > speedLimit) return null
  let best = null,
    closest = Infinity
  for (const a of fish) {
    if (a.flee > 0) continue
    const x = a.x - poi.x,
      y = a.y - poi.y,
      d = Math.hypot(x, y)
    if (d > radius - 18 * a.size || d > closest) continue
    const dx = a.size * Math.cos(a.r),
      dy = a.size * Math.sin(a.r)
    const head = Math.hypot(x + 29 * dx, y + 29 * dy)
    const body = Math.hypot(x - 20 * dx, y - 20 * dy)
    if (Math.max(head, body) > radius - 4) continue
    best = a
    closest = d
  }
  return best
}

export function startle(fish, p) {
  let scared = false
  for (const a of fish) {
    if (
      a.kind < 6 ||
      Math.hypot(a.x - p.x, a.y - p.y) >= (a.kind === 8 ? 41 : 32)
    )
      continue
    a.dash = 0.78
    a.flee = 0.67
    scared = true
  }
  return scared
}
