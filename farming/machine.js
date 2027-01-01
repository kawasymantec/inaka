import { T, shadow } from '../engine.js'
import { fieldMachine, hideParkedMachine } from '../farmMachines.js'
import { operator } from './operator.js'

// Forward is local +Z. Speeds are signed metres/second, steering is the
// equivalent front wheel angle in radians, and the origin sits on the bed.
export function createMachine(kind, barn, young = false, hairpin = -1) {
  const drive = fieldMachine(kind, barn)
  const { g, wheels, rotor, hitch, rack, claws, steer } = drive
  const driver = operator(g, kind, steer, young, hairpin)
  const restore = hideParkedMachine(kind, barn)
  const tractor = kind === 'tractor',
    walking = kind === 'cultivator'
  const wheelbase = tractor ? 1.667 : 1.153
  const axle = walking ? 0.171 : tractor ? -0.773 : -0.411
  const { cos, sin, abs, atan, tan, exp, max, PI } = Math
  for (const [wheel, r] of wheels) {
    shadow(g, r * 0.961, r * 1.13, wheel.position.x, wheel.position.z)
    wheel.rotation.order = 'YXZ'
  }
  shadow(
    g,
    walking ? 1.22 : 2.11,
    walking ? 1.54 : tractor ? 5.38 : 3.36,
    0,
    walking ? -0.031 : tractor ? -0.36 : 0,
  )
  if (walking) shadow(g, 0.86, 1.041, 0, -1.61)
  let t = 0,
    load = 0,
    rpm = 0,
    turn = 0,
    phase = 0,
    disposed = false
  function animate(dt, speed, steering, working) {
    if (disposed) return
    t += dt
    const step = speed * dt
    const motion = 1 - exp(-dt * 8)
    load += (Number(Boolean(working)) - load) * (1 - exp(-dt * 6))
    turn += (T.MathUtils.clamp(steering, -0.74, 0.74) - turn) * motion
    const angle = -0.715 * turn
    if (steer) steer.rotation.z = angle
    const k = tan(turn) / wheelbase
    for (const [wheel, r, front] of wheels) {
      // Ackermann steering and different rotation rates on inner/outer tyres.
      const ratio = max(0.18, 1 - k * wheel.position.x)
      const yaw = front ? atan(((wheel.position.z - axle) * k) / ratio) : 0
      wheel.rotation.y = yaw
      wheel.rotation.x =
        (wheel.rotation.x + (step * ratio) / (r * cos(yaw))) % (2 * PI)
    }
    if (rotor) {
      rpm += ((working ? 8.41 + abs(speed) * 2.32 : 0) - rpm) * motion
      rotor.rotation.x = (rotor.rotation.x + dt * rpm) % (2 * PI)
      if (tractor) hitch.rotation.x = 0.211 - 0.254 * load
      else rotor.position.y = 0.223 - 0.087 * load
    }
    if (rack) {
      phase += (step * load * 2 * PI) / 0.324
      hitch.position.y = 0.102 - 0.212 * load
      rack.position.x = 0.082 * sin(phase / 11)
      for (const [i, claw] of claws.entries()) {
        const a = phase + (i % 2) * PI
        claw.rotation.x = -0.424 * load + 0.414 * load * cos(a)
        claw.position.z = -1.466 + 0.042 * load * sin(a)
      }
    }
    driver.pose(dt, t, speed, turn, angle, load)
  }
  animate(0, 0, 0, false)
  return {
    g,
    animate,
    seat: driver.seat,
    dispose() {
      if (disposed) return
      disposed = true
      driver.release()
      drive.release()
      restore()
    },
  }
}
