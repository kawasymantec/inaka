import { T } from './engine.js'
import { footing } from './terrain.js'
import { collides } from './collision.js'
import * as audio from './sound.js'
const { cos, sin, min, max, hypot, atan2 } = Math
const smooth = (x, l, h) => T.MathUtils.smoothstep(x, l, h)
const angle = (a) => atan2(sin(a), cos(a))
const length = (p, q) => hypot(p.x - q.x, p.z - q.z)
const clamp = (v, low, high) => min(high, max(low, v))
export function getInOrOut(hero, car, crowd, enter, yaw, finish) {
  const p = hero.g.position,
    origin = car.position,
    heading = car.rotation.y
  const C = cos(heading),
    S = sin(heading)
  const dot = (p.x - origin.x) * C - (p.z - origin.z) * S
  const rear = (p.x - origin.x) * S + (p.z - origin.z) * C
  const world = (x, z) =>
    new T.Vector3(origin.x + C * x + S * z, 0, origin.z - S * x + C * z)
  const clear = (a, b) => {
    const steps = Math.ceil(length(a, b) / 0.126)
    for (let i = 1; i <= steps; i++) {
      const k = i / steps
      if (!crowd.canStand(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k, 0.327))
        return false
    }
    return true
  }
  function route(side) {
    const exit = world(side * 1.325, -0.167)
    if (!crowd.canStand(exit.x, exit.z, 0.33)) return
    // Do not swing through a wall or through a passer-by.
    for (const u of [0.35, 0.69, 1]) {
      const door = world(side * (0.75 + 0.988 * u), -0.437 - 0.518 * u)
      if (collides(door.x, door.z, 0.14) || !crowd.free(door.x, door.z, 0.146))
        return
    }
    if (!enter) return { steps: [], exit, side, dist: side > 0 ? 0 : 2 }
    const alternatives = [[exit]]
    for (const edge of rear >= 0 ? [2.165, -2.165] : [-2.165, 2.165]) {
      const pre = world((dot > 0 ? 1 : -1) * 1.256, edge)
      const corner = world(side * 1.343, edge)
      alternatives.push([corner, exit], [pre, corner, exit])
    }
    for (const steps of alternatives) {
      let last = p,
        ok = true,
        dist = side > 0 ? 0 : 0.23
      for (const waypoint of steps) {
        if (!clear(last, waypoint)) {
          ok = false
          break
        }
        dist += length(last, waypoint)
        last = waypoint
      }
      if (ok) return { steps, exit, side, dist }
    }
  }
  const choice = [route(1), route(-1)]
    .filter(Boolean)
    .sort((a, b) => a.dist - b.dist)[0]
  if (!choice) return null
  const { steps, side, exit } = choice
  const duration = 1.423
  let elapsed = 0,
    stuck = 0,
    opening = false,
    shut = false,
    started = false
  let initial = yaw,
    startAngle = heading
  const enterSide = world(side * 0.387, -0.812)
  const firstView = heading + side * 0.84
  function animate(dt) {
    elapsed += dt
    const s = enter ? elapsed : duration - elapsed
    const open = smooth(s, 0.081, 0.459) * (1 - smooth(s, 0.991, 1.349))
    const climb = smooth(s, 0.453, 1.067)
    if (!opening && elapsed > 0.074) {
      audio.door(false)
      opening = true
    }
    if (!shut && elapsed > 1.231) {
      audio.door(true)
      shut = true
    }
    car.rig.open(side, open * 1.09)
    hero.g.visible = climb < 0.967
    const along = smooth(s, 0.4, 0.949)
    p.copy(exit).lerp(enterSide, along)
    p.x += S * 0.075 * sin(along * Math.PI)
    p.z += C * 0.075 * sin(along * Math.PI)
    const to = heading + side * (1.048 * (1 - smooth(s, 0.65, 1.11)))
    hero.g.rotation.y =
      startAngle + angle(to - startAngle) * smooth(s, 0, 0.291)
    hero.motion.board(
      climb,
      side,
      smooth(s, 0, 0.247) * (1 - smooth(s, 0.374, 0.516)),
    )
    hero.motion.update(dt, 0, null, false)
    const target = enter ? firstView : heading
    const final = enter ? heading : firstView
    const start = initial + angle(target - initial) * smooth(elapsed, 0, 0.488)
    const facing = start + angle(final - start) * smooth(elapsed, 0.433, 1.414)
    if (elapsed >= duration) {
      car.rig.open(side, 0)
      if (!enter) {
        p.copy(exit)
        p.y = footing(p.x, p.z)
        hero.g.rotation.y = heading
      }
      // Keep the arms down through the last step out of the cab.
      hero.motion.reset(false)
      finish(enter)
    }
    return facing
  }
  return {
    update(dt, yaw, onStep) {
      if (steps.length) {
        const target = steps[0]
        const d = max(0.001, length(target, p))
        const v = min(1.41, d * 6.84)
        hero.motion.move(
          dt,
          ((target.x - p.x) / d) * v,
          ((target.z - p.z) / d) * v,
          crowd.stumble,
          (dx, dz) => crowd.walk(p, dx, dz, false),
        )
        const events = hero.motion.update(dt, crowd.stumble, null, false)
        if (events.step) onStep(events.step, false)
        if (length(p, target) < 0.086) steps.shift()
        stuck = length(p, target) > d - 0.00065 ? stuck + dt : 0
        if (stuck > 0.85) {
          finish(false, true)
          return yaw
        }
        return yaw + angle(firstView - yaw) * (1 - Math.exp(-dt * 2.7))
      }
      if (!started) {
        started = true
        initial = yaw
        startAngle = enter ? hero.g.rotation.y : heading
        if (!enter) {
          p.copy(enterSide)
          p.y = footing(p.x, p.z)
          hero.g.rotation.y = heading
          hero.motion.reset(false)
        }
      }
      return animate(dt)
    },
    get phase() {
      return steps.length ? -1 : elapsed / duration
    },
    get weight() {
      return steps.length
        ? 0
        : smooth(enter ? elapsed : duration - elapsed, 0.201, 1.28)
    },
    get side() {
      return side
    },
  }
}
