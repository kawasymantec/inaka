// Player-controlled step-through. The caller owns x, z and heading. The
// axle pair finds its own grade, independently of the third-person camera.
import { T, scene, group, ground } from './engine.js'
import {
  grannyFrame,
  tyre,
  tread,
  hub,
  headY,
  headZ,
  steeringAxis,
  crankY,
  crankZ,
  crankArm,
} from './grannyFrame.js'
import { grannySeat } from './grannySeat.js'
import { grannyLighting } from './grannyLighting.js'

const { PI, sin, cos, hypot, atan2, abs, exp } = Math
const { clamp, smoothstep } = T.MathUtils
const circle = 2 * PI
const xAxis = new T.Vector3(1, 0, 0)
export function grannyBike(hero) {
  const g = group(scene)
  g.name = 'Old step-through'
  const frame = grannyFrame(g)
  const { body, front, rear, steeringJoint, pedals, axle, contacts, kick } =
    frame
  const rider = grannySeat(hero, g, frame)
  const phase = {
    phase: -1.54,
    roll: 0,
    clock: 0,
    steer: 0,
    drive: 0,
    standing: 0,
    brake: 0,
    back: 0,
    stop: 1,
  }
  let active = false,
    side = -1,
    bank = 0
  const normal = new T.Vector3(),
    point = new T.Vector3()
  const steering = new T.Vector3(0, headY, headZ),
    axis = new T.Vector3(),
    forward = new T.Vector3()
  let c, s
  function height(x, z) {
    return ground(g.position.x + c * x + s * z, g.position.z + c * z - s * x)
  }
  const lighting = grannyLighting(g, frame, height)
  function contact(i) {
    // Project the road normal onto each rim plane. Under steering the axis
    // is no longer parallel to the rear axle, particularly in a bank.
    const wheel = i ? front : rear
    point.copy(wheel.position)
    axis.copy(xAxis)
    if (i) {
      point
        .sub(steering)
        .applyQuaternion(steeringJoint.quaternion)
        .add(steering)
      axis.applyQuaternion(steeringJoint.quaternion)
    }
    point.applyQuaternion(body.quaternion)
    axis.applyQuaternion(body.quaternion)
    forward.copy(normal).addScaledVector(axis, -normal.dot(axis)).normalize()
    point.addScaledVector(forward, tread - tyre).addScaledVector(normal, -tread)
    const y = height(point.x, point.z) + 0.016
    contacts[i].copy(point)
    return y - point.y
  }
  function align(lean, prop) {
    c = cos(g.rotation.y)
    s = sin(g.rotation.y)
    steeringJoint.quaternion.setFromAxisAngle(steeringAxis, phase.steer)
    let pitch = atan2(height(0, -hub) - height(0, hub), hub * 2)
    for (let pass = 0; pass < 2; pass++) {
      body.rotation.set(pitch, 0, lean, 'YXZ')
      normal.set(0, cos(pitch), sin(pitch))
      const back = contact(0),
        front = contact(1)
      pitch += atan2(front - back, hub * 2)
      const y = 0.5 * (back + front)
      g.position.y = y
    }
    kick.rotation.x = -1.26 * (1 - prop)
    kick.rotation.z = 0.34 * (1 - prop)
    kick.scale.y = 1
    if (prop > 0.75) {
      point
        .set(-0.128, -0.293, 0.046)
        .applyQuaternion(kick.quaternion)
        .add(kick.position)
        .applyQuaternion(body.quaternion)
      const extra = g.position.y + point.y - height(point.x, point.z)
      kick.scale.y +=
        clamp(extra / 0.29, -0.21, 0.26) * smoothstep(prop, 0.75, 1)
    }
  }
  function crank() {
    const a = phase.phase
    axle.rotation.x = -a
    for (let i = 0; i < 2; i++) {
      const k = 2 * i - 1
      pedals[i].position.y = crankY + crankArm * k * cos(a)
      pedals[i].position.z = crankZ - crankArm * k * sin(a)
      pedals[i].rotation.x = -0.044 + k * (0.106 * cos(a) - 0.073 * sin(a))
    }
    rear.rotation.x = front.rotation.x = phase.roll
  }
  function stow(f) {
    phase.steer = f * 0.169
    bank = f * 0.168
    align(bank, f)
    crank()
  }
  function park() {
    if (active) rider.release()
    active = false
    phase.stop = 1
    phase.back = phase.drive = phase.standing = phase.brake = 0
    stow(1)
    lighting(false, phase.steer, 0)
  }
  function ride(dt, distance, speed, steer, power, boost, brake) {
    const blend = active ? 1 - exp(-dt * 11) : 1
    active = true
    const push = power && !brake && speed > 0.05
    const pedal = push ? 1 : 0
    phase.clock += dt
    phase.steer = clamp(steer, -0.61, 0.61)
    phase.roll = (phase.roll - distance / tyre) % circle
    phase.back += (smoothstep(-speed, 0, 0.55) - phase.back) * blend
    phase.stop += (1 - smoothstep(speed, 0.16, 1.02) - phase.stop) * blend
    phase.drive += (pedal - phase.drive) * blend
    phase.brake += (Number(!!brake) - phase.brake) * blend
    phase.standing +=
      ((push && boost ? smoothstep(speed, 1.24, 3.6) : 0) - phase.standing) *
      blend
    // A 32/16 freewheel turns once per two rotations of the rear wheel.
    // Coast at speed with the pedals where the last stroke ended.
    if (distance > 0)
      phase.phase =
        (phase.phase + (distance / (2 * tyre)) * phase.drive) % circle
    const load = sin(phase.phase) * phase.standing
    const desired =
      clamp((phase.steer * speed * speed) / 10.5, -0.237, 0.237) + 0.033 * load
    bank += (desired - bank) * (1 - exp(-dt * 7.9))
    align(bank, 0)
    crank()
    rider.pose(phase, 1, side)
    lighting(true, phase.steer, speed)
  }
  function transfer(on, direction, landing) {
    side = direction > 0 ? 1 : -1
    const c = cos(g.rotation.y),
      s = sin(g.rotation.y)
    const spot = landing
      ? { x: landing.x, z: landing.z }
      : {
          x: g.position.x + side * 0.52 * c + 0.02 * s,
          z: g.position.z + 0.02 * c - side * 0.52 * s,
        }
    const p = hero.g.position
    let elapsed = 0,
      finished = false
    let approach = on
    let settle = on
      ? 0
      : Math.max(1 - phase.stop, abs(phase.steer), phase.standing, phase.back) >
          0.08
        ? 0.34
        : 0
    if (on && !hero.motion.settled) hero.motion.reset(false)
    const duration = on ? 1.79 : 1.74
    const walk = (dx, dz) => {
      p.x += dx
      p.z += dz
    }
    return (dt) => {
      if (finished) return true
      if (dt <= 0) return false
      if (settle > 0) {
        settle -= dt
        ride(dt, 0, 0, phase.steer * exp(-dt * 13), false, false, false)
        return false
      }
      if (approach) {
        const dx = spot.x - p.x,
          dz = spot.z - p.z,
          d = hypot(dx, dz)
        const delta = g.rotation.y - hero.g.rotation.y
        const turn = atan2(sin(delta), cos(delta))
        if (d > 0.055 && elapsed < 2.3) {
          const v = Math.min(1.22 / d, 8)
          hero.motion.move(dt, dx * v, dz * v, 0, walk)
          hero.motion.update(dt, 0, null, false)
          elapsed += dt
          return false
        }
        if (abs(turn) > 0.04) {
          hero.motion.move(dt, -s * 0.09, -c * 0.09, 0, () => {})
          hero.motion.update(dt, 0, null, false)
          return false
        }
        // Even with no approach steps, release the hand from the waist
        // before the rider takes over the handlebars.
        if (hero.motion.settled > 0) {
          hero.motion.move(dt, 0, 0, 0, () => {})
          hero.motion.update(dt, 0, null, false)
          return false
        }
        elapsed = 0
        approach = false
      }
      elapsed += dt
      const u = Math.min(1, elapsed / duration)
      const progress = on ? u : 1 - u
      active = true
      phase.clock += dt
      phase.drive = phase.standing = phase.back = phase.brake = 0
      phase.stop = 1
      stow(1 - smoothstep(progress, 0.222, 0.491))
      rider.pose(phase, progress, side, spot)
      lighting(true, phase.steer, 0)
      if (u < 1) return false
      if (!on) park()
      finished = true
      return true
    }
  }
  park()
  return { g, park, ride, transfer }
}
