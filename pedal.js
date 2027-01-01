// The step-through is independent of the truck. Distances are metres,
// inclines are sampled under both wheels, and steering is a wheel angle.
import { grannyBike } from './grannyBike.js'
import { carBlocked, intersects, overlaps } from './collision.js'
import { ground, shopAt } from './terrain.js'
import { bicycleSound, bicycleDrive } from './sound.js'

const { sin, cos, tan, exp, sign, abs, hypot, min, max } = Math
const clamp = (n, a, b) => max(a, min(n, b))
const start = { x: 79.28, z: 58.58, yaw: -0.058 }
import { bikeSite } from './sights.js'

export function pedal(hero, crowd, notify) {
  const model = grannyBike(hero)
  const bike = model.g
  const p = bike.position
  const player = hero.g.position
  let riding = false,
    changing = null,
    speed = 0,
    steer = 0,
    impact = 0,
    bellWait = 0
  let body
  function at(x, z, a) {
    return { x, z, s: sin(a), c: cos(a), w: 0.301, d: 0.88 }
  }
  function locate() {
    body = at(p.x, p.z, bike.rotation.y)
    bikeSite.x = p.x
    bikeSite.z = p.z
    bikeSite.yaw = bike.rotation.y
    bikeSite.hidden = riding
  }
  function distance() {
    return hypot(player.x - p.x, player.z - p.z)
  }
  function reset() {
    riding = false
    changing = null
    p.set(start.x, ground(start.x, start.z), start.z)
    bike.rotation.y = start.yaw
    speed = steer = 0
    model.park()
    bicycleDrive(0)
    locate()
  }
  reset()
  function clear(x, z) {
    return (
      crowd.canStand(x, z, 0.337) &&
      !shopAt(x, z, 0.1) &&
      abs(ground(x, z) - p.y) < 0.48
    )
  }
  function landing() {
    const { c, s } = body
    const side = (player.x - p.x) * c - (player.z - p.z) * s < 0 ? -1 : 1
    for (const hand of riding ? [-1, 1] : [side, -side]) {
      for (const v of [0.035, 0.255, -0.235, 0.36]) {
        const x = p.x + hand * 0.548 * c + v * s,
          z = p.z - hand * 0.548 * s + v * c
        if (!clear(x, z)) continue
        // Do not mount through a wall or through the bike. When
        // approaching the front wheel, allow walking around its tip.
        let free = true
        if (!riding)
          for (let i = 1; i < 11; i++) {
            const a = player.x + ((x - player.x) * i) / 11,
              b = player.z + ((z - player.z) * i) / 11
            if (!clear(a, b) || overlaps(a, b, body, -0.047)) {
              free = false
              break
            }
          }
        if (free) return { x, z, hand }
      }
    }
  }
  function startRide() {
    if (changing) return false
    if (riding && abs(speed) > 0.77) {
      notify('ブレーキで止まってから降りよう')
      return false
    }
    const place = landing()
    if (!place) {
      notify(riding ? '道の少し広いところで降りよう' : '自転車の横から乗ろう')
      return false
    }
    speed = 0
    steer = 0
    changing = model.transfer(!riding, place.hand, place)
    bicycleDrive(0)
    bicycleSound('stand')
    return true
  }
  function step(dt, x, z, boost, brake) {
    bellWait = max(0, bellWait - dt)
    impact = max(0, impact - dt)
    if (changing) {
      if (!changing(dt)) return false
      riding = !riding
      changing = null
      if (riding) model.ride(dt, 0, 0, 0, false, false, false)
      locate()
      return true
    }
    if (!riding) return false
    const a = bike.rotation.y
    const sinA = sin(a),
      cosA = cos(a)
    const slope =
      ground(p.x - 0.5 * sinA, p.z - 0.5 * cosA) -
      ground(p.x + 0.5 * sinA, p.z + 0.5 * cosA)
    const power = z < -0.13 && !brake
    const back = z > 0.13 && !brake
    const top = boost ? 7.32 : 5.42
    if (
      brake ||
      (!power && !back) ||
      (back && speed > 0.01) ||
      (power && speed < -0.01)
    ) {
      const friction = brake
        ? 5.24
        : back || power
          ? 3.38
          : 0.37 + speed * speed * 0.017
      speed =
        sign(speed) *
        max(
          0,
          abs(speed) - max(0.19, friction + 2.86 * slope * sign(speed)) * dt,
        )
    } else if (power) {
      const acceleration =
        (boost ? 3.45 : 2.33) * -z * clamp(1.26 - speed / top, 0.42, 1)
      const resistance =
        4.47 * clamp(slope, -0.21, 0.26) + speed * speed * 0.013
      speed = clamp(
        speed + dt * (acceleration - resistance),
        0,
        max(top, speed - 0.96 * dt),
      )
    } else speed = max(-0.86, speed - dt * z * 1.75)
    const angle = -x * clamp(0.782 - 0.072 * abs(speed), 0.23, 0.59)
    steer += (angle - steer) * (1 - exp(-dt * 9.4))
    // Approximate the path of the rear hub first; the front hub steers
    // around it. This also works when shuffling backwards with a foot down.
    const turn = (speed * tan(steer) * dt) / 1.056
    const heading = a + turn,
      mid = a + 0.5 * turn
    const X = p.x - sin(mid) * speed * dt - 0.528 * (sin(heading) - sinA)
    const Z = p.z - cos(mid) * speed * dt - 0.528 * (cos(heading) - cosA)
    const next = at(X, Z, heading)
    if (
      carBlocked(next) ||
      intersects(next, crowd.parked()) ||
      shopAt(X, Z, 0.07) ||
      abs(ground(X, Z) - ground(p.x, p.z)) >
        hypot(X - p.x, Z - p.z) * 0.57 + 0.012 ||
      crowd.hitCar(next, speed)
    ) {
      if (abs(speed) > 1.52 && impact <= 0) {
        bicycleSound('stand')
        impact = 0.7
      }
      speed = 0
    } else {
      p.x = X
      p.z = Z
      bike.rotation.y = heading
      locate()
    }
    model.ride(dt, speed * dt, speed, steer, power, boost, brake)
    bicycleDrive(speed, power)
    return false
  }
  function ring() {
    if (!riding || bellWait > 0) return
    bellWait = 0.77
    bicycleSound('bell')
    crowd.horn(body)
  }
  function stop() {
    if (!riding && !changing) return
    const target = landing()
    if (target) {
      player.x = target.x
      player.z = target.z
    }
    speed = 0
    changing = null
    riding = false
    model.park()
    bicycleDrive(0)
    locate()
  }
  return {
    model,
    get riding() {
      return riding
    },
    get changing() {
      return !!changing
    },
    get active() {
      return riding || !!changing
    },
    get speed() {
      return speed
    },
    get body() {
      return body
    },
    get yaw() {
      return bike.rotation.y
    },
    get position() {
      return p
    },
    near: () => distance() < 2.27,
    distance,
    step,
    startRide,
    ring,
    stop,
    reset,
    blocks(x, z, r) {
      return !riding && !changing && overlaps(x, z, body, r)
    },
    onCamera(view) {
      bike.visible = hypot(view.x - p.x, view.z - p.z) < 92
    },
  }
}
