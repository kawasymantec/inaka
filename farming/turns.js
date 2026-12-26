import { inside, lane, width, depth } from './rules.js'
const { sin, cos, abs, acos, PI, min, max, atan2 } = Math
// Three identical-curvature arcs, with the middle one driven backwards.
// A straight U turn would skip one or two strips and mow the far bank.
// Lateral displacement is R(2 - 4cos(a)) while the rear axle finishes at
// its starting depth. The driver still decides when to lift the implement.
export function headland(m) {
  const { unit, u, v, yaw } = m
  const facing = cos(yaw) < 0 ? -1 : 1
  const relative = atan2(facing * sin(yaw), facing * cos(yaw))
  const excess = facing * v - depth / 2 - unit.reach
  if (excess < -0.03 || abs(relative) > 0.38) return
  const index = Math.round((0.5 - u / width) * unit.tracks - 0.5)
  if (index < 0 || index >= unit.tracks) return
  const delta = lane(unit, index) - u
  const target = lane(unit, index + 1)
  if (abs(delta) > (width / unit.tracks) * 0.42 || index + 1 >= unit.tracks)
    return
  return { index, target, facing, excess, relative }
}
export function beginTurn(m) {
  const info = headland(m)
  if (!info) return
  const { unit } = m
  const { facing, target, relative, excess } = info
  const radius = unit.wheelbase / Math.tan(0.74)
  // Come back from the very edge before swinging the outside front tyre.
  const retreat = max(0, excess - 0.35)
  const axis = m.v - facing * (unit.axle + retreat)
  const at = m.u - unit.axle * sin(m.yaw)
  const ratio = (2 - (at - target) / radius) * 0.25
  if (abs(ratio) > 1) return
  const a = acos(ratio)
  const pace = unit.work
  const pause = 0.18
  const segments = []
  let theta = 0,
    x = at,
    z = axis + facing * retreat,
    elapsed = 0
  const start = m.yaw - relative
  function add(sign, length, angle) {
    const duration = length / pace
    segments.push({ x, z, theta, duration, angle, sign, elapsed })
    elapsed += duration + pause
    if (angle) {
      x += sign * radius * (cos(theta + angle) - cos(theta))
      z += sign * radius * facing * (sin(theta + angle) - sin(theta))
    } else z -= length * facing
    theta += angle
  }
  if (retreat > 0.02) add(-1, retreat, 0)
  add(1, a * radius, a)
  add(-1, (PI - 2 * a) * radius, PI - 2 * a)
  add(1, a * radius, a)
  // Blend a small initial approach error out on the first arc. This keeps
  // a slight correction on the stick from snapping the machine sideways.
  const offsetZ = m.v - unit.axle * cos(m.yaw) - segments[0].z
  function sample(out, t) {
    const segment =
      segments.find((p) => p.elapsed + p.duration + pause > t) ??
      segments.at(-1)
    const { x, z, theta, angle, duration, sign } = segment
    const f = min(1, (t - segment.elapsed) / duration)
    const h = theta + f * angle
    const axleX = x + sign * radius * (cos(h) - cos(theta))
    const axleZ =
      z +
      facing * (angle ? sign * radius * (sin(h) - sin(theta)) : -f * retreat)
    const corr = 1 - min(1, h / a)
    out.yaw = start - facing * h + relative * corr
    out.u = axleX + unit.axle * sin(out.yaw)
    out.v = axleZ + unit.axle * cos(out.yaw) + offsetZ * corr
    out.steer = angle ? -0.74 * sign * facing : 0
    out.speed = f < 1 ? sign * pace : 0
  }
  const check = { unit }
  for (let t = 0; t < elapsed; t += 0.036) {
    sample(check, t)
    if (!inside(check)) return
  }
  const down = m.down
  m.down = false
  m.working = false
  m.hit = false
  let clock = 0
  return (dt) => {
    clock += dt
    sample(m, clock)
    if (clock < elapsed) return false
    m.down = down
    m.steer = 0
    m.u = target
    return true
  }
}
