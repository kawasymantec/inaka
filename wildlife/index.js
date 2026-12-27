import { T, scene, group, camera, ground } from '../engine.js'
import { collides, riverMargin, roadMargin } from '../collision.js'
import { paddyLevel } from '../irrigation.js'
import { createBoar } from '../hunt/boar.js'
import { clamp, ease } from '../hunt/rules.js'
import { wetStep } from '../ripples.js'
import { createGrazer } from './coat.js'
import { wildSites, ranges } from './sites.js'
import { trample, recover } from './trample.js'
export { wildSites }
const { sin, cos, atan2, hypot, PI, max, min } = Math
const types = {
  boar: { radius: 0.51, pace: 0.68, flight: 4.56, fright: 6.65, height: 0.54 },
  deer: { radius: 0.57, pace: 0.83, flight: 6.45, fright: 7.31, height: 0.73 },
  hare: { radius: 0.21, pace: 1.13, flight: 4.27, fright: 4.98, height: 0.16 },
}
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
function safe(id, x, z) {
  const r = types[id].radius
  return (
    roadMargin(x, z) < -0.16 &&
    riverMargin(x, z) < -r &&
    !collides(x, z, r) &&
    (id !== 'hare' || paddyLevel(x, z) === undefined) &&
    hypot(
      ground(x + 0.5, z) - ground(x - 0.5, z),
      ground(x, z + 0.5) - ground(x, z - 0.5),
    ) < 0.45
  )
}

// Only rent detailed rigs for residents of the region around the player.
// Off-screen herds keep a cheap movement state, not separate scene graphs.
export function createWildlife() {
  const root = group(scene)
  root.name = '山の動物'
  const herd = [],
    pool = [],
    frustum = new T.Frustum(),
    matrix = new T.Matrix4(),
    bounds = new T.Sphere()
  const ray = new T.Raycaster(),
    intersections = []
  let seed = 42911
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function rent(a) {
    const kind = a.id === 'deer' && !a.lead ? 'doe' : a.id
    let slot = pool.find((slot) => slot.kind === kind && !slot.busy)
    if (!slot) {
      const rig =
        a.id === 'boar' ? createBoar(root) : createGrazer(root, a.id, a.lead)
      slot = { kind, rig }
      rig.base.name = 'wild-' + a.id
      pool.push(slot)
    }
    slot.busy = true
    a.slot = slot
    a.draw = 0
  }
  function release(a) {
    if (!a.slot) return
    a.slot.rig.base.visible = false
    a.slot.busy = false
    a.slot = null
  }
  function reset(a) {
    a.x = a.home.x
    a.z = a.home.z
    a.yaw = a.home.yaw
    a.walk = a.speed = a.alarm = a.alert = a.down = a.trail = a.respawn = 0
    a.feed = a.id === 'hare' ? 0.27 : 0.51
    a.timer = 5.21 + rnd() * 4
    a.tx = a.x
    a.tz = a.z
  }
  function add(id, x, z, yaw, lead) {
    if (!safe(id, x, z)) return
    const a = {
      id,
      lead,
      home: { x, z, yaw },
      type: types[id],
      phase: rnd() * 17,
    }
    reset(a)
    herd.push(a)
  }
  for (const [id, x, z, yaw] of ranges) {
    add(id, x, z, yaw, true)
    if (id !== 'boar') {
      for (let i = 0; i < 9; i++) {
        const theta = yaw + 0.76 * i
        const X = x + cos(theta) * 3.38,
          Z = z - sin(theta) * 3.38
        if (safe(id, X, Z)) {
          add(id, X, Z, yaw + PI - 0.34, false)
          break
        }
      }
    }
  }

  function clearPath(a, x, z) {
    const n = Math.ceil(distance(a, { x, z }) / 0.48)
    for (let i = 1; i <= n; i++) {
      const f = i / n
      if (!safe(a.id, a.x + (x - a.x) * f, a.z + (z - a.z) * f)) return false
    }
    return true
  }
  function goal(a) {
    const panic = a.alarm > 0
    // Check the whole path, including the narrow lip of a roadside ditch.
    const raid = !panic && a.id !== 'hare' && rnd() < 0.64
    const phi = panic ? atan2(a.oz - a.z, a.x - a.ox) : rnd() * PI * 2
    for (let i = 0; i < 14; i++) {
      const angle = phi + (i % 2 ? 1 : -1) * (0.29 * rnd() + i * 0.251)
      const d = panic ? max(1.4, 6.9 - i * 0.41) : 1.3 + rnd() * 2.66
      const x = (panic ? a : a.home).x + d * cos(angle)
      const z = (panic ? a : a.home).z - d * sin(angle)
      if (raid && i < 9 && paddyLevel(x, z) === undefined) continue
      if (distance(a, { x, z }) < 0.62 || !clearPath(a, x, z)) continue
      if (herd.some((b) => a !== b && hypot(b.tx - x, b.tz - z) < 1.6)) continue
      a.tx = x
      a.tz = z
      a.timer = 0
      return
    }
    a.tx = a.x
    a.tz = a.z
    a.timer = 0.43 + rnd() * 0.6
  }
  function flee(a, origin, seconds) {
    a.alarm = seconds
    a.ox = origin.x
    a.oz = origin.z
    a.alert = 1
    goal(a)
  }
  function move(a, dt, t, player, d) {
    const { id, type } = a
    a.alarm = max(0, a.alarm - dt)
    a.timer = max(0, a.timer - dt)
    if (d < type.fright && a.alarm < 0.66) flee(a, player, 2.39)
    const wary = a.alarm > 0 || d < type.fright + 4.85
    const curiosity = 0.5 + 0.5 * sin(t * 0.93 + a.phase)
    const scanning =
      a.alarm > 0
        ? 1
        : wary
          ? 0.35 + 0.58 * curiosity
          : 0.51 * ease((curiosity - 0.86) / 0.14)
    a.alert += (scanning - a.alert) * min(1, dt * 4.9)
    const gap = hypot(a.tx - a.x, a.tz - a.z)
    if (!a.timer && gap < 0.05) {
      goal(a)
      return
    }
    if (gap > 0.047) {
      const target = atan2(a.z - a.tz, a.tx - a.x)
      const turn = atan2(sin(target - a.yaw), cos(target - a.yaw))
      const rate = dt * (a.alarm ? 10 : 3.72)
      a.yaw += clamp(turn, -rate, rate)
      const v = (a.alarm ? type.flight : type.pace) * max(0, cos(turn))
      a.speed += clamp(v - a.speed, -dt * 12, dt * 16)
      const step = min(gap, a.speed * dt)
      a.x += ((a.tx - a.x) * step) / gap
      a.z += ((a.tz - a.z) * step) / gap
      a.walk += step
      if (step >= gap - 0.047) {
        a.timer = a.alarm ? 0 : 3 + rnd() * 5
        a.speed = 0
      }
    }
    const graze = a.timer ? 0.948 + 0.05 * sin(t * 3.77 + a.phase) : 0
    a.feed += (graze * (1 - a.alert) - a.feed) * min(1, dt * 4.1)
    if (id === 'hare' || d > 50) return
    a.trail -= dt
    if (a.trail > 0) return
    a.trail = 0.295
    const wet = paddyLevel(a.x, a.z)
    if (wet === undefined) return
    if (wet > ground(a.x, a.z) && a.speed > 0.16) wetStep(a, t, 0.35)
    trample(a.x, a.z, id === 'boar' ? 0.85 : 0.61, id === 'boar' ? 1.44 : 1.02)
    if (a.feed > 0.41)
      trample(a.x + 0.73 * cos(a.yaw), a.z - 0.73 * sin(a.yaw), 0.65, 1.08)
  }
  function pose(a, time) {
    const { rig } = a.slot
    const fall = a.down ? ease(a.down / 0.48) : 0
    const h = time + a.phase
    if (a.id === 'boar') {
      rig.animate(
        {
          speed: a.speed,
          walk: a.walk,
          stop: a.feed,
          sniff: 0.19 * (1 + sin(h * 2.3)),
        },
        1,
        h,
        a.alert,
        fall,
        a,
      )
    } else rig.animate(a, h, fall)
    const fade = a.down ? 1 - ease((a.down - 0.86) / 0.42) : 1
    rig.base.scale.setScalar(fade * (a.lead ? 1 : 0.914))
    rig.base.updateMatrixWorld(true)
  }
  function update(dt, t, player) {
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    )
    for (const a of herd) {
      const d = distance(a, player)
      if (a.respawn > 0) {
        a.respawn -= dt
        if (a.respawn <= 0) reset(a)
        continue
      }
      if (a.down) {
        a.down += dt
        if (a.down >= 1.28) {
          a.respawn = 75 + rnd() * 34
          release(a)
          continue
        }
      }
      if (d > 94) {
        release(a)
        continue
      }
      if (!a.down) move(a, dt, t, player, d)
      bounds.center.set(a.x, ground(a.x, a.z) + a.type.height, a.z)
      bounds.radius = a.id === 'hare' ? 0.81 : 1.72
      const visible = d < 14 || frustum.intersectsSphere(bounds)
      if (!visible) {
        if (a.slot) a.slot.rig.base.visible = false
        continue
      }
      if (!a.slot) rent(a)
      a.draw -= dt
      if (a.draw <= 0 || !a.slot.rig.base.visible) {
        a.slot.rig.base.visible = true
        pose(a, t)
        a.draw = a.down || d < 29 ? 0 : d < 49 ? 1 / 24 : 1 / 12
      }
    }
    recover(dt, player)
  }
  function hit(origin, direction, maxDistance = 108) {
    if (!root.visible) return null
    ray.set(origin, direction)
    ray.near = 0.05
    ray.far = maxDistance
    let result = null
    for (const a of herd) {
      if (!a.slot || a.down || a.respawn) continue
      const base = a.slot.rig.base
      if (!base.visible || ray.ray.distanceSqToPoint(base.position) > 4)
        continue
      intersections.length = 0
      base.traverseVisible((o) => {
        if (o.isMesh && o.material.depthWrite)
          ray.intersectObject(o, false, intersections)
      })
      if (intersections.length) {
        ray.far = intersections[0].distance
        result = { distance: ray.far, animal: a }
      }
    }
    return result
  }
  function shot(origin, result) {
    const a = result?.animal
    const landed = a && !a.down && !a.respawn
    if (landed) {
      a.down = 0.001
      a.speed = 0
    }
    for (const b of herd) {
      if (b.down || b.respawn) continue
      const nearby = landed && distance(a, b) < 22
      if (nearby || distance(origin, b) < 42) flee(b, nearby ? a : origin, 3.4)
    }
    if (!landed) return
    const { id, animal: name, yen } = wildSites.find((s) => s.id === a.id)
    return { id, name, yen }
  }
  return { root, update, hit, shot }
}
