// The batteries track the same combatants that move on the simulation clock.
// Projectiles detach at the barrel tip, including when a slow frame steps
// across a launch. Each flight ends at the joint the volley is aimed at.
import * as T from 'three'
import { beam, mesh } from './fieldGate.js'
import { rig, group, V, PI } from './modelParts.js'
import { sites, support, smooth, volleys, pushback } from './support.js'

const { sin, cos, min, max } = Math
const shell = [0x575765, 0x965931, 0x5a4640, 0x9b9ca1]
const colors = [0xff992c, 0x66fff4, 0xffc077]
const up = new V(0, 1, 0)
const counter = new V(sites[0].x, sites[0].y + 4, sites[0].z)

// The flash grows from the mouth of a barrel, along its local +Z axis.
function muzzleFlash(tip, id) {
  const flash = group(tip)
  flash.visible = false
  const tongue = new T.ConeGeometry(0.56, 1.78, 16, 1, true)
  tongue.translate(0, 0.89, 0).rotateX(PI / 2)
  const diffuse = mesh(flash, tongue, colors[id], 0.42)
  const core = mesh(flash, tongue, id === 1 ? 0xdfffff : 0xffefb6, 0.86)
  core.scale.set(0.63, 0.63, 0.86)
  if (id !== 2) {
    for (let j = 0; j < 7; j++) {
      const spike = mesh(flash, tongue, colors[id], 0.47)
      const k = (2 * PI * j) / 7
      spike.rotation.set(0.49 * sin(k), 0.49 * cos(k), 0)
      spike.scale.set(0.37, 0.37, 0.64 + 0.22 * cos(j * 5))
    }
  }
  diffuse.scale.set(1.2, 1.2, 1.37)
  return flash
}

function rocket() {
  const { root, cylinder, box, done } = rig(null, 'サヨ／誘導弾')
  cylinder(root, 0xc4c4ad, 0, 0, 0, 0.156, 1.57, 0.167)
  cylinder(root, 0xa23a25, 0, 0.98, 0, 0.026, 0.4, 0.156)
  for (const k of [-1, 1]) {
    box(root, 0x444955, k * 0.22, -0.56, 0, 0.26, 0.54, 0.032, [
      0,
      0,
      -k * 0.28,
    ])
    box(root, 0x444955, 0, -0.56, k * 0.22, 0.032, 0.54, 0.26, [k * 0.28, 0, 0])
  }
  cylinder(root, -0xffffb9, 0, -1.4, 0, 0.14, 1.36, 0.02)
  done()
  return root
}

function round(scene, id) {
  const obj =
    id === 2 ? rocket() : mesh(scene, new T.SphereGeometry(1, 16, 8), 0xfff7ca)
  if (id !== 2) obj.scale.set(0.24, id === 0 ? 0.89 : 1.84, 0.24)
  scene.add(obj)
  obj.visible = false
  return obj
}

export function createBarrage({ scene, arena, monster, haru, fx, glow, sfx }) {
  const returnBeam = beam(scene, 0x4791ff)
  const point = new V(),
    next = new V(),
    tangent = new V(),
    jaw = new V(),
    end = new V(),
    target = new V()
  const models = [round(scene, 0), round(scene, 1), round(scene, 2)]
  const shots = volleys.map(([id, tube, at, travel]) => {
    const body = models[id].clone()
    scene.add(body)
    return {
      id,
      tube,
      at,
      travel,
      body,
      smear: beam(scene, colors[id]),
      from: new V(),
      to: new V(),
      live: false,
    }
  })
  for (const o of models) scene.remove(o)
  const muzzle = arena.batteries.map((post, id) =>
    post.muzzles.map((tip) => muzzleFlash(tip, id)),
  )
  const events = [
    [0.3, 'armor', 0.68],
    [1.91, 'switch', 0.67],
    [4.7, 'alarm', 0.57],
    [5.37, 'lock', 0.9],
    [5.98, 'slide', 1.12, -0.36],
    [6.69, 'rattle', 0.93, -0.25],
    [7.08, 'engine', 0.87],
    [8.56, 'seal', 0.68],
    [9.5, 'slide', 0.92, 0.48],
    [10.46, 'servo', 1.1, 0.45],
    [11.6, 'slide', 1, -0.4],
    [12.18, 'servo', 1.08],
    [13.63, 'lock', 1.07, -0.34],
    [15.99, 'snarl', 0.64],
    [18.63, 'wound', 0.65],
    [22.68, 'servo', 0.81],
    [23.16, 'lock', 0.95],
    [23.81, 'lock', 0.95],
    [24.48, 'snarl', 0.94],
    [25.1, 'focus', 0.78],
    [support.returnFire, 'laser', 1.04, -0.33],
    [support.disabled, 'wreck', 0.89, -0.28],
    [27.81, 'splinter', 0.74],
    [29.52, 'static', 0.92],
    [30.12, 'engine', 0.8],
    [31.34, 'hiss', 0.83],
    [33.92, 'wound', 0.73],
    [34.61, 'seal', 0.74],
    [35.57, 'power', 0.79],
    [support.full, 'sync', 1.05],
  ]
  for (const [id, tube, at, d] of volleys) {
    const pan = [-0.48, 0.48, -0.26][id]
    if (id === 0)
      events.push([at, 'gun', 0.58, pan], [at + 0.12, 'rattle', 0.7, pan])
    if (id === 1) events.push([at, 'laser', 0.73, pan])
    if (id === 2)
      events.push([at, tube % 5 ? 'swipe' : 'jet', tube % 5 ? 0.49 : 0.65, pan])
    events.push([
      at + d,
      id === 2 ? 'hit' : 'shock',
      id === 2 ? 0.54 : 0.76,
      -pan * 0.48,
    ])
  }
  events.sort(([a], [b]) => a - b)
  let cursor = 0
  function sample(q, u, v) {
    v.lerpVectors(q.from, q.to, u)
    if (q.id === 2) {
      const arc = 4 * u * (1 - u)
      v.y += arc * (10.2 + (q.tube % 4) * 1.7)
      v.x += arc * (q.tube % 2 ? -1 : 1) * (1.36 + (q.tube % 3) * 1.2)
    }
    return v
  }
  function flight(q, t) {
    const { id, tube, at, travel, body, smear } = q
    const a = t - at,
      u = a / travel
    if (a < 0 || a > travel + 3.6) return
    const tip = arena.batteries[id].muzzles[tube]
    const flash = muzzle[id][tube]
    if (!q.live) {
      tip.getWorldPosition(q.from)
      const dest = pushback(at + travel)
      q.to.set(
        dest.x +
          (id === 0 ? -1.45 : id === 1 ? 1.49 : (tube % 2 ? 1 : -1) * 1.19),
        id === 2 ? 5.29 + (tube % 3) * 0.55 : 5.75 + 0.6 * (tube % 2),
        dest.z + (id === 2 ? 1.85 : 0.53),
      )
      q.live = true
    }
    const intensity = 1 - smooth(a, 0, id === 2 ? 0.2 : 0.28)
    flash.visible = intensity > 0
    if (intensity > 0) {
      const radius = (id === 0 ? 1.22 : id === 1 ? 0.95 : 0.42) * intensity
      flash.scale.set(radius, radius, 1.1 * radius)
      flash.rotation.z = t * 49
      glow(
        q.from,
        9 * intensity,
        colors[id],
        (id === 2 ? 68 : 214) * intensity,
        0.87,
      )
    }
    if (id === 0) fx.plume(a, q.from.x, q.from.y, q.from.z, 0.57, false)
    body.visible = u < 1
    smear()
    if (u < 1) {
      sample(q, u, body.position)
      sample(q, u + 0.003, next)
      tangent.subVectors(next, body.position).normalize()
      body.quaternion.setFromUnitVectors(up, tangent)
      const tail = id === 2 ? 0.085 : id === 0 ? 0.17 : 0.36
      smear(
        sample(q, max(0, u - tail), point),
        body.position,
        id === 1 ? 0.31 : id === 2 ? 0.089 : 0.168,
      )
    }
    if (id === 2 && u < 1.55) {
      for (let i = 1; i <= 64; i++) {
        const d = u - i * 0.0075
        if (d > 0 && d < 1) fx.exhaust(sample(q, d, point), i, tube)
      }
    }
    const age = a - travel
    if (age >= 0) {
      const { x, y, z } = q.to
      fx.burst(age, x, y, z, id === 2 ? 0.53 : 0.79, shell, colors[id])
      fx.plume(age, x, y, z, id === 2 ? 0.53 : 0.84, true)
      const f = 1 - smooth(age, 0.01, 0.4)
      if (f > 0) glow(q.to, 11 * f, colors[id], 206 * f, 1.18)
    }
  }
  function run(t) {
    while (cursor < events.length && events[cursor][0] <= t) {
      const [, name, level, pan] = events[cursor++]
      sfx(name, level, pan)
    }
    fx.clear()
    glow(null, 0)
    monster.anchors.core.getWorldPosition(target)
    for (const [i, post] of arena.batteries.entries()) {
      const site = sites[i]
      let kick = 0
      for (const [id, , at] of volleys)
        if (i === id && t >= at) {
          const a = t - at
          kick = max(kick, smooth(a, 0, 0.065) * (1 - smooth(a, 0.065, 0.39)))
        }
      const open = max(0, min(1, (t - site.start) / site.duration))
      post.update(
        open,
        target,
        kick,
        i === 0 ? smooth(t, support.disabled, 28.6) : 0,
        t,
      )
      const age = t - site.start
      if (age > 0 && age < 2.19) {
        for (const s of [-1, 1]) {
          point.set(s * 4, 0.29, 4.3)
          post.root.localToWorld(point)
          fx.plume(age - 0.34, point.x, point.y, point.z, 0.38, false, true)
        }
      }
    }
    for (const q of shots) flight(q, t)
    returnBeam()
    if (t > 25.2 && t < 28.12) {
      monster.anchors.jaw.getWorldPosition(jaw)
      const f =
        smooth(t, 25.2, support.returnFire) * (1 - smooth(t, 27.65, 28.12))
      glow(jaw, 6 * f, 0x32caff, 114 * f, 0.8)
      if (t >= support.returnFire) {
        end.lerpVectors(
          jaw,
          counter,
          min(
            1,
            (t - support.returnFire) / (support.disabled - support.returnFire),
          ),
        )
        returnBeam(jaw, end, 0.49 * f)
      }
    }
    if (t >= support.disabled) {
      const age = t - support.disabled
      const { x, y, z } = counter
      fx.burst(age, x, y, z, 1.25, shell)
      fx.plume(age, x, y, z, 1.35, true)
      if (age < 0.58)
        glow(
          counter,
          18 * (1 - smooth(age, 0.04, 0.58)),
          0xff963a,
          376 * (1 - smooth(age, 0.04, 0.58)),
          1.12,
        )
      if (age > 0.72) fx.plume((age - 0.72) % 3.9, x, y, z, 0.76)
    }
    if (t > 22.57 && t < 25) {
      haru.anchors.feet.forEach((foot, i) => {
        foot.localToWorld(point.set(0, -0.58, -1.17))
        fx.burst(t - 23.16 - 0.65 * i, point.x, 0.05, point.z, 0.49, shell)
      })
    }
    fx.flush()
  }
  function clear() {
    // A skip may land here mid-salvo. Resolve the final pose and discard
    // all attached flashes and free-flying projectiles in one frame.
    monster.anchors.core.getWorldPosition(target)
    for (const [i, post] of arena.batteries.entries()) {
      post.update(1, target, 0, i === 0 ? 1 : 0, support.end)
      for (const flash of muzzle[i]) flash.visible = false
    }
    for (const q of shots) {
      q.body.visible = false
      q.smear()
    }
    fx.clear()
    glow(null, 0)
    fx.flush()
    returnBeam()
  }
  return { run, clear }
}
