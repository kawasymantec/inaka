import * as T from 'three'
import * as audio from '../sound.js'
import { createMachine } from '../farming/machine.js'
import { bake, group, box } from '../engine.js'
import { overlaps } from '../collision.js'
import { above, escapeFrom, clearRoad, vehicleBox } from './places.js'
import { vehicles, angle, dist, clamp } from './records.js'
const { cos, sin, abs, max, min, PI } = Math
// A cutter bar, reel, side tracks and grain hopper fitted around the original
// powered running gear. The reel and operator remain articulated.
function harvester(v) {
  const shell = group(v.g),
    reel = group(v.g, 0, 0.676, 1.93)
  const red = 0x952f1d,
    cream = 0xdad1b8,
    black = 0x262723,
    amber = 0xb68732
  for (const side of [-1, 1]) {
    box(shell, black, side * 0.867, 0.317, 0, 0.398, 0.55, 2.89)
    for (let i = -9; i <= 9; i++)
      box(shell, 0x171c1a, side * 0.867, 0.089, i * 0.156, 0.418, 0.102, 0.041)
    box(shell, cream, side * 0.812, 0.98, -0.64, 0.53, 0.67, 1.94)
    box(shell, red, side * 0.812, 1.291, -0.64, 0.58, 0.136, 2.02)
    box(shell, black, side * 1.083, 1.012, -0.72, 0.029, 0.21, 0.85)
    for (let i = -5; i <= 5; i++)
      box(
        shell,
        0x757568,
        side * 1.102,
        1.012,
        -0.72 + i * 0.075,
        0.031,
        0.17,
        0.016,
      )
    box(shell, red, side * 1.168, 0.43, 1.83, 0.155, 0.62, 1.26).rotation.x =
      0.34
    box(shell, cream, side * 0.8, 1.935, -1.26, 0.044, 1.66, 0.044)
    box(shell, 0x1f2524, side * 1.151, 0.68, 1.925, 0.041, 0.073, 1.01)
    for (let i = 0; i < 3; i++)
      box(reel, black, side * 1.132, 0, 0, 0.063, 0.994, 0.039).rotation.x =
        (i * PI) / 3
  }
  box(shell, 0xbab9ad, 0, 1.33, -1.508, 1.9, 1.378, 0.64)
  box(shell, cream, 0, 1.96, -1.507, 1.993, 0.193, 0.77)
  box(shell, red, 0, 2.738, -0.74, 1.85, 0.104, 1.68)
  box(shell, black, 0, 0.23, 1.83, 2.34, 0.15, 1.34)
  for (let i = -14; i <= 14; i++)
    box(shell, 0x696a65, i * 0.081, 0.243, 2.44, 0.038, 0.041, 0.352)
  for (let i = 0; i < 6; i++) {
    const arm = group(reel)
    arm.rotation.x = (i * PI) / 3
    box(arm, amber, 0, 0.496, 0, 2.28, 0.053, 0.075)
    for (let j = -7; j <= 7; j++)
      box(arm, black, j * 0.145, 0.535, 0.079, 0.013, 0.019, 0.17)
  }
  v.attachments = [bake(shell), bake(reel)]
  return reel
}
export function createTransport(g) {
  const { s, p, hero, car, bicycle, scene, sound } = g
  const rigs = new Map()
  let motor = 0,
    steer = 0,
    brake = false,
    horn = 0,
    impact = 0,
    fast = false,
    ride = 0
  function setup(v) {
    if (rigs.has(v.id)) return rigs.get(v.id)
    const m = createMachine('tractor', v.id === 'tractor' ? 1 : 0)
    if (v.id === 'combine') m.reel = harvester(m)
    m.seat.visible = false
    rigs.set(v.id, m)
    scene.add(m.g)
    return m
  }
  function place(dt = 0) {
    const outdoor = s.zone === 'village'
    for (const v of s.cars) {
      const active = s.riding === v.id
      const truck = v.id === 'truck',
        bike = v.id === 'bike',
        close = dist(v, p) < 80
      if (!(bike || truck || rigs.has(v.id)) && (!outdoor || !close)) continue
      const rig = truck || bike ? null : setup(v)
      const o = truck ? car : bike ? bicycle.model.g : rig.g
      o.visible = outdoor && close
      if (!o.visible) continue
      o.position.x = v.x
      o.position.z = v.z
      o.rotation.y = v.yaw
      if (truck) {
        car.rig.ground()
        car.rig.roll(active ? motor * dt : 0, active ? steer : 0)
        car.rig.occupant(hero, active, 1, motor, brake, s.time)
      } else if (bike) {
        if (active)
          bicycle.model.ride(
            dt,
            motor * dt,
            motor,
            steer,
            ride > 0,
            fast,
            brake,
          )
        else bicycle.model.park()
      } else {
        o.rotation.order = 'YXZ'
        o.rotation.y = v.yaw + PI
        o.position.y = above(v)
        rig.seat.visible = active
        if (active) {
          rig.animate(dt, motor, steer, !brake)
          if (rig.reel) rig.reel.rotation.x += dt * (2.81 + abs(motor))
        }
      }
    }
  }
  function enter(v) {
    if (!v || !v.hp) {
      g.notice('故障中　道具袋から修理できる')
      return
    }
    if (!s.pack.fuel && v.id !== 'bike') {
      g.notice('燃料がない')
      return
    }
    g.combat.clear()
    g.input.release()
    s.riding = v.id
    hero.g.visible = v.id === 'bike'
    g.yaw = v.yaw
    g.pitch = v.id === 'combine' ? 0.39 : 0.243
    motor = steer = 0
    fast = false
    brake = false
    p.set(v.x, above(v), v.z)
    if (v.id === 'bike') audio.bicycleSound('stand')
    else audio.door(true)
    g.notice(
      vehicles[v.id][0] +
        '　前後で加速・後退　' +
        (v.id === 'bike' ? 'ベルで誘う' : '警笛で誘う'),
    )
    place(0.015)
  }
  function leave() {
    const v = current()
    if (!v) return
    const q = escapeFrom(s, v)
    if (!q) {
      g.notice('降りられる場所がない')
      return
    }
    if (abs(motor) > 2.65 && v.hp > 0) {
      g.notice('減速してから降りよう')
      return
    }
    if (v.id === 'bike') bicycle.model.park()
    else audio.door(false)
    s.riding = ''
    hero.g.visible = true
    p.set(q.x, above(q), q.z)
    hero.g.rotation.y = v.yaw
    hero.motion.reset()
    g.input.release()
    g.invulnerable = 1.27
    motor = 0
    place()
    audio.rev(-1)
    audio.bicycleDrive(0, false)
  }
  function current() {
    return s.cars.find((v) => v.id === s.riding)
  }
  function ring() {
    if (horn > 0) return
    if (s.riding === 'bike') audio.bicycleSound('bell')
    else {
      sound.pulse(416, 0.78, 0.52, 401)
      sound.pulse(327, 0.82, 0.43, 301)
    }
    horn = 1.2
    g.horde.noise(p, s.riding === 'bike' ? 25 : 68)
  }
  function update(dt, x, z, boost, stop) {
    horn -= dt
    impact -= dt
    const v = current()
    if (!v) return
    fast = boost
    brake = stop || !v.hp
    const [, top, noise, , fuel] = vehicles[v.id]
    const bike = !fuel,
      truck = v.id === 'truck'
    if (!bike && !s.pack.fuel) brake = true
    ride = -z
    const target = brake
      ? 0
      : ride * (ride < 0 ? top * 0.39 : top * (fast ? 1.13 : 0.851))
    const accel =
      (brake || target * motor < 0 ? 11 : bike ? 3.7 : truck ? 5.2 : 2.76) * dt
    motor += clamp(target - motor, -accel, accel)
    steer +=
      (-x * clamp(0.63 - 0.032 * abs(motor), 0.276, 0.61) - steer) *
      (1 - Math.exp(-9 * dt))
    const mid =
      v.yaw + ((motor * Math.tan(steer) * dt) / (bike ? 1.08 : 2.1)) * 0.5
    const n = {
      ...v,
      x: v.x - sin(mid) * motor * dt,
      z: v.z - cos(mid) * motor * dt,
      yaw: 2 * mid - v.yaw,
    }
    if (
      !clearRoad(n, s.cars, s) ||
      abs(above(n) - above(v)) > abs(motor * dt) * 0.58 + 0.033 ||
      s.barricades.some((b) => b.hp > 0 && dist(n, b) < 1.54)
    ) {
      if (abs(motor) > 1.7 && impact <= 0) {
        v.hp = max(0, v.hp - abs(motor) * 0.68)
        g.shake = 0.37
        sound.play('crush', 0.92)
        impact = 0.74
      }
      motor = 0
    } else {
      Object.assign(v, n)
      p.set(v.x, above(v), v.z)
      if (g.input.still > 0.98)
        g.yaw += angle(v.yaw - g.yaw) * min(1, dt * 3.54)
    }
    const b = vehicleBox(v)
    for (const a of s.enemies) {
      if (
        !a.hp ||
        abs(a.y - p.y) > 1.5 ||
        a.ram > s.time ||
        !overlaps(a.x, a.z, b, 0.26)
      )
        continue
      if (bike) {
        if (abs(motor) > 2.42) {
          motor *= 0.45
          g.horde.attackPlayer(8, a, false)
        }
        a.ram = s.time + 1
      } else if (
        abs(motor) > 1.3 ||
        (v.id === 'combine' && v.hp > 0 && s.pack.fuel > 0)
      ) {
        g.horde.hurt(
          a,
          (v.id === 'combine' ? 188 : truck ? 16 : 26) * max(1, abs(motor)),
          a.x - p.x,
          a.z - p.z,
          1.4,
          false,
          v.id,
        )
        g.shake = 0.18
        v.hp = max(0, v.hp - (truck ? 3.4 : 0.96))
        motor *= 0.93
        sound.play('crush', 0.48)
        a.ram = s.time + 0.57
      }
    }
    if (!bike) {
      s.pack.fuel = max(
        0,
        s.pack.fuel - dt * (0.085 + abs(motor) * 0.023) * fuel,
      )
      audio.rev(v.hp && s.pack.fuel ? abs(motor) : -1)
    } else audio.bicycleDrive(motor, ride > 0)
    if (s.time > (s.cooldowns.engine || 0)) {
      if (bike || (v.hp > 0 && s.pack.fuel))
        g.horde.noise(p, noise * (0.54 + abs(motor) / top))
      s.cooldowns.engine = s.time + 0.65
    }
  }
  function dispose() {
    bicycle.model.park()
    for (const v of rigs.values()) {
      v.g.removeFromParent()
      for (const m of v.attachments || []) m.geometry.dispose()
      v.dispose()
    }
    rigs.clear()
    car.rig.occupant(hero, false, 0, 0, false, s.time)
    car.rig.roll(0, 0)
    audio.rev(-1)
    audio.bicycleDrive(0, false)
  }
  return {
    place,
    enter,
    leave,
    current,
    ring,
    update,
    dispose,
    stop() {
      motor = steer = 0
    },
    get speed() {
      return motor
    },
  }
}
