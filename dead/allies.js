import * as T from 'three'
import { dist, clamp, angle, heading, villagers, pos } from './records.js'
import { blocked, above, offset, nearPoint, shuttle } from './places.js'
import { rescue } from './ledger.js'
import { unobstructed } from './horde.js'
import { path } from '../routing.js'
import { supportArms } from './support.js'
const { sin, cos, min, max } = Math
export function allies(g) {
  const { actors, s, p, sites, sound } = g
  const next = new Map(),
    guns = supportArms()
  let clock = 0
  function join(id) {
    if (!rescue(s, id)) return
    const n = s.crew.find((a) => a.id === id)
    n.order = 'follow'
    n.route = []
    const def = villagers.find((a) => a[0] === id)
    if (id === 'kiyo') s.read.push('kiyo')
    if (id === 'gen')
      for (const b of s.barricades) {
        b.hp *= 2
        b.max *= 2
      }
    g.guide(true)
    g.show('meet', { id, def })
    sound.pulse(474, 0.48, 0.22, 736)
    g.save()
  }
  function send(n, order) {
    n.order = order
    n.route = null
    n.preferred = null
    if (order === 'evacuate') {
      n.way = sites.gate
      n.arrival = s.time + min(65, dist(n, sites.gate) / 2.8)
    }
  }
  function takeShelter(n, i) {
    const q = nearPoint(
      sites.gate,
      (q) => !blocked(s, q.x, q.z, 0.34),
      2.74,
      7,
      i * 2.38,
    )
    Object.assign(n, q || pos(sites.gate))
    n.order = 'safe'
  }
  function walk(n, i, dt) {
    const d = dist(n, p)
    let point = null
    if (n.order === 'evacuate') {
      if (
        d > 26 ||
        s.zone === 'kiln' ||
        n.arrival < s.time ||
        dist(n, sites.gate) < 4
      ) {
        takeShelter(n, i)
        return
      }
      point = sites.gate
    }
    if (n.order === 'follow') {
      if (s.zone === 'kiln' || s.riding || g.inside) {
        n.stride = 0
        return
      }
      const bearing = (i % 2 ? 1 : -1) * (0.46 + (i % 3) * 0.24)
      const ahead = offset(p, -1.96 - 0.45 * (i % 3), g.yaw + bearing)
      if (d > 15) {
        const q = nearPoint(
          ahead,
          (q) =>
            !blocked(s, q.x, q.z, 0.34) &&
            !s.crew.some((a) => a !== n && dist(a, q) < 0.63),
          0,
          4,
        )
        if (q) {
          Object.assign(n, q)
          n.route = null
        }
      }
      if (d > 3.73 || d < 0.71)
        point = blocked(s, ahead.x, ahead.z, 0.34) ? p : ahead
    }
    if (!point) {
      n.stride = 0
      return
    }
    if (n.route?.length && dist(n, n.route[0]) < 0.45) n.route.shift()
    const target = n.route?.[0] || point
    const h = heading(n, target),
      speed =
        n.order === 'evacuate' ? 2.6 : clamp((d - 1.15) * 1.41, 1.34, 4.42)
    n.yaw += angle(h - n.yaw) * min(1, dt * 6.3)
    n.stride = 0
    for (const a of [0, 0.62, -0.62, 1.13, -1.13]) {
      const q = offset(n, speed * dt, h + a)
      if (
        blocked(s, q.x, q.z, 0.26) ||
        s.crew.some((o) => o !== n && dist(o, q) < 0.445)
      )
        continue
      Object.assign(n, q)
      n.stride = speed
      return
    }
    if ((next.get(n.id) || 0) < s.time) {
      next.set(n.id, s.time + 2.3)
      n.route = path(n, point, 174, null, true)
    }
  }
  function assist(n, i) {
    if (
      n.order === 'help' ||
      n.order === 'safe' ||
      n.order === 'evacuate' ||
      s.riding
    )
      return
    if ((n.nextHelp || 0) > s.time) return
    const rifle = n.id === 'shu',
      cop = n.id === 'cop',
      melee = n.id === 'gen' || n.id === 'kiyo'
    if (!(rifle || cop || melee)) return
    const range = rifle ? 28 : cop ? 12 : 1.97
    let d = range,
      victim
    for (const a of s.enemies) {
      const gap = dist(n, a)
      if (a.hp > 0 && gap < d && unobstructed(s, n, a)) {
        d = gap
        victim = a
      }
    }
    if (!victim) return
    n.yaw = heading(n, victim)
    n.act = 0.54
    n.nextHelp = s.time + (rifle ? 6.63 : cop ? 5.18 : 2.37)
    const dir = new T.Vector3(victim.x, 0, victim.z)
    dir.y = victim.y + 1
    const from = new T.Vector3(n.x, above(n) + 1.36, n.z)
    g.horde.hurt(
      victim,
      rifle ? 92 : cop ? 57 : 29,
      victim.x - n.x,
      victim.z - n.z,
      1.08,
      false,
      n.id,
    )
    if (!melee) {
      n.slope = clamp(Math.atan2(dir.y - from.y, d), -0.78, 0.55)
      n.bearing = n.yaw
      from.x += 0.095 * cos(n.yaw)
      from.z -= 0.095 * sin(n.yaw)
      from.lerp(dir, min(1, 0.99 / max(0.01, d)))
      g.fx.tracer(from, dir, 0.111)
      g.fx.spray(from.x, from.y, from.z, -sin(n.yaw), -cos(n.yaw), 'fire', 4)
      sound.play(rifle ? 'rifle' : 'shotgun', 0.52, 0, 1.15)
      g.horde.noise(n, 14)
    } else sound.play('swing', 0.6)
  }
  function update(dt) {
    if (s.zone === 'kiln') return
    const check = (clock -= dt) <= 0
    if (check) clock = 0.37
    for (const [i, n] of s.crew.entries()) {
      if (n.order === 'help') {
        if (dist(n, p) < 7)
          n.yaw += angle(heading(n, p) - n.yaw) * min(1, 4 * dt)
      } else {
        walk(n, i, dt)
        n.act = max(0, (n.act || 0) - dt)
        if (check) assist(n, i)
      }
    }
  }
  function draw(movie) {
    for (const [i, actor] of actors.entries()) {
      const n = s.crew[i],
        m = actor.g
      guns.clear(actor)
      if (movie === 'evac' && n?.order === 'safe' && g.film.elapsed < 3.32) {
        const t = g.film.elapsed,
          j = s.rescued.indexOf(n.id),
          d = 4.39 + 0.74 * Math.floor(j / 2) - t * 0.43,
          u = j % 2 ? -1.04 : 0.73
        const q = g.fx.van.position
        m.visible = true
        m.position.set(
          q.x + shuttle.s * d + shuttle.c * u,
          0,
          q.z + shuttle.c * d - shuttle.s * u,
        )
        m.position.y = above(m.position)
        m.rotation.y = shuttle.yaw
        actor.animate?.(t, 0.38, t * 4.17 + i * 1.95, 0, 0, 0.1, 1)
        continue
      }
      m.visible =
        !!n &&
        s.zone === 'village' &&
        !movie &&
        !(s.riding && n.order === 'follow') &&
        dist(n, p) < 67
      if (!m.visible) continue
      const speed = n.stride || 0
      m.position.set(n.x, above(n), n.z)
      const armed =
        (n.id === 'cop' || n.id === 'shu') &&
        (n.order === 'follow' || n.order === 'stay')
      m.rotation.y =
        armed && n.act
          ? n.yaw + angle((n.bearing ?? n.yaw) - n.yaw) * clamp(n.act / 0.25)
          : n.yaw
      actor.animate?.(
        s.time,
        clamp(speed / 2.49),
        s.time * min(13, 4 + speed * 4) + i * 2,
        n.act ? 1 - n.act / 0.54 : 0,
        0,
        n.order === 'help' ? 0.29 : 0,
        1,
      )
      if (armed) guns.pose(actor, n, s.time)
    }
  }
  return { update, draw, join, send, takeShelter, dispose: guns.dispose }
}
