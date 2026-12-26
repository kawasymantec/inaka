// Reuse the village camera, lighting, water, and the fully articulated actor.
// A stand-in takes Haru's short walk. The player's skeleton, carried objects,
// feet, inventory and parked vehicle have exactly the same state on return.
import { T, scene, ground } from '../engine.js'
import { person } from '../people.js'
import { express, openMouth } from '../heads.js'
import { ease } from './cuts.js'

const { sin, cos, min, max } = Math
const yaw = -2.72,
  pitch = 0.111
const tx = 84.7,
  tz = 61
const stepX = -sin(yaw),
  stepZ = -cos(yaw)
const run = 3.26
const fromX = tx - run * stepX,
  fromZ = tz - run * stepZ
const start = 1.06,
  finish = 5.01
const ramp = 0.667
// Integral of a trapezoidal velocity profile, including the short
// acceleration and the smaller steps before stopping by the truck.
function distance(t) {
  const s = finish - start
  const x = min(s, max(0, t - start))
  const edge = (v) => (v * v) / (2 * ramp)
  return (
    (run *
      (x < ramp
        ? edge(x)
        : x > s - ramp
          ? s - ramp - edge(s - x)
          : x - ramp * 0.5)) /
    (s - ramp)
  )
}

export function village({
  camera,
  hero,
  car,
  cargo,
  local,
  wheel,
  sound,
  render,
}) {
  const focus = new T.Vector3(),
    lens = new T.Vector3(),
    aim = new T.Vector3()
  const gen = new T.Vector3(85.8, ground(85.8, 69.4), 69.4)
  const truck = new T.Vector3(),
    driver = new T.Vector3()
  const pose = new T.Euler(),
    rotation = new T.Euler()
  const cast = () =>
    person(fromX, fromZ, undefined, 'haru', false, undefined, new T.Group())
  let haru, walked, angle
  function reset() {
    walked = 0
    angle = wheel.rotation.x
    if (haru) place()
  }
  function place() {
    const g = haru.g
    g.position.set(fromX, ground(fromX, fromZ), fromZ)
    g.rotation.y = yaw
    haru.motion.reset()
  }
  function walk(t, enabled) {
    if (!haru) {
      haru = cast()
      place()
    }
    const p = haru.g.position
    while (walked < t) {
      const next = min(t, walked + 0.023)
      const d = distance(next),
        dt = next - walked
      const speed = (d - distance(walked)) / dt
      haru.motion.move(dt, speed * stepX, speed * stepZ, 0, () => {
        p.x = fromX + stepX * d
        p.z = fromZ + stepZ * d
      })
      const event = haru.motion.update(dt, 0, gen)
      if (enabled && event.step && t - next < 0.13)
        sound.footfall(false, false, false, event.step.side)
      walked = next
    }
    express(haru.head, t)
    return p
  }
  function greeting(t, enabled) {
    const p = walk(t, enabled)
    const drift = ease((t - 0.23) / 5.95)
    // Keep both silhouettes in the narrower phone crop. A gradual return
    // to the wide composition also avoids a jump during device rotation.
    const wide = ease((camera.aspect - 0.52) / 0.94)
    const side = (1 - drift) * (0.08 + wide * 0.735)
    const over = 2.26 - wide * 0.54
    const length = over + drift * (3.61 * cos(pitch) - over)
    lens.set(
      p.x - stepX * length + cos(yaw) * side,
      p.y + 1.42 + drift * (1.12 + 3.61 * (sin(pitch) + 0.111) - 1.42),
      p.z - stepZ * length - sin(yaw) * side,
    )
    aim.copy(p)
    aim.y += 1.12 + 0.12 * 3.61
    focus.copy(gen)
    focus.y += 1.5
    // The first framing holds Gen beyond Haru's shoulder. End on the
    // exact field-of-view and position of the normal walking camera.
    aim.lerp(focus, (1 - drift) * (0.205 + 0.415 * wide))
    camera.position.copy(lens)
    camera.lookAt(aim)
    focus.copy(p)
    local.g.position.copy(gen)
    local.g.rotation.y = 0.2
    local.g.visible = true
    const wave = ease((t - 0.49) / 0.63) * ease((2.75 - t) / 1.18)
    local.animate(t, 0, 0)
    local.arms[1].rotation.x += 0.93 * wave
    local.arms[1].rotation.z += 0.41 * wave
    local.elbows[1].rotation.x += 1.27 * wave
    local.elbows[1].rotation.z = 0.13 * wave * sin(9.28 * t)
    openMouth(local.head, enabled ? (sound.mouth(local.g) ?? 0) : 0)
    scene.add(haru.g)
    car.position.set(88.4, 0, 64.1)
    car.rotation.y = yaw
    car.rig.ground()
  }
  function frame(cut, t, enabled) {
    const { id, seconds, progress } = cut
    const u = ease(progress)
    const portrait = camera.aspect < 0.86
    const shown = hero.g.visible,
      seen = local.g.visible
    const salute = id === 'greeting'
    const previous = wheel.rotation.x
    const carVisible = car.visible
    // The real Haru may be sitting in the cab with a delivery in the bed.
    // Hide that rig for the flashback without animating the driver's pose.
    let seated = car.rig.driverHead
    while (seated && seated.parent !== car) seated = seated.parent
    const tilt = local.elbows[1].rotation.z
    const boarded = seated?.visible
    const loaded = cargo.visible
    let minute = 466
    if (salute) {
      truck.copy(car.position)
      pose.copy(car.rotation)
      driver.copy(local.g.position)
      rotation.copy(local.g.rotation)
    }
    hero.g.visible = false
    cargo.visible = false
    if (seated) seated.visible = false
    try {
      wheel.rotation.x = angle + t * wheel.userData.omega
      if (id === 'street') {
        const x = 102.76 - 0.17 * u,
          z = 177.14 + 0.47 * u
        camera.position.set(x, ground(x, z) + 1.59 + 0.168 * u, z)
        camera.rotation.set(
          0.119 + 0.051 * (1 - u),
          -3.5076 + 0.027 * (u - 0.5),
          0,
          'YXZ',
        )
        focus.copy(camera.position)
      } else if (id === 'mill') {
        const p = wheel.position
        // Across the race, low over the near bank, with the timber mill
        // on the left and the paddles catching the morning light.
        const pull = portrait ? 1.235 : 1
        camera.position.set(
          p.x + pull * (5.47 - 0.51 * u),
          p.y + 1.57 - 0.41 * u,
          p.z + pull * (5.13 + 0.26 * u),
        )
        camera.lookAt(p.x - (portrait ? 0.38 : 2.05), p.y - 0.088, p.z - 0.34)
        focus.copy(p)
        minute = 511
      } else {
        greeting(seconds, enabled)
        minute = 570
      }
      render({ focus, minute, time: t })
    } finally {
      wheel.rotation.x = previous
      hero.g.visible = shown
      car.visible = carVisible
      cargo.visible = loaded
      if (seated) seated.visible = boarded
      if (salute) {
        haru?.g.removeFromParent()
        local.g.position.copy(driver)
        local.g.rotation.copy(rotation)
        local.g.visible = seen
        local.elbows[1].rotation.z = tilt
        openMouth(local.head, 0)
        car.position.copy(truck)
        car.rotation.copy(pose)
        car.rig.ground()
        car.position.copy(truck)
        car.rotation.copy(pose)
      }
    }
  }
  return { frame, reset }
}
