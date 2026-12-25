import { T, ground, pi, cyl, box, bake } from './engine.js'
import { person } from './people.js'

// The adults tending the stands stay inside the counters. The people strolling
// out front are the same collidable residents encountered during the walk.
function merchants() {
  const results = []
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const x = 52 + (7 + j * 4.4) * s,
        heading = -s * 0.18
      const kind = s === 1 ? j : 2 - j
      const u = [0.28, -0.24, -0.36][kind],
        v = 0.035
      const role = (
        s === 1 ? ['vendor', 'man', 'potter'] : ['man', 'elder', 'vendor']
      )[j]
      const actor = person(
        x + Math.cos(heading) * u + Math.sin(heading) * v,
        -14 + Math.cos(heading) * v - Math.sin(heading) * u,
        [0x546279, 0x476d6b, 0xd8cfbf][j],
        role,
      )
      actor.g.position.y = ground(x, -14) + 0.016
      actor.g.rotation.y = pi + heading
      actor.g.visible = false
      if (kind === 2) {
        cyl(actor.head, 0xe9e3d6, 0, 39, 0, 21.4, 8, 22, 15).scale.z *= 1.1
        box(actor.head, 0xe9e3d6, 16, 30, 19, 9, 19, 4).rotation.z = 0.41
        bake(actor.head, false)
      }
      results.push({ actor, kind, heading, phase: results.length * 2.37 })
    }
  return results
}
export function fair(crowd, kid, potter, widow, walkers) {
  const stalls = merchants()
  const group = [
    [kid, 46.66, -8.35, 50.66, -8.93, -0.296],
    [potter, 46.14, -7.25, 49.87, -8.27, 0.184],
    [widow, 59.4, -10.4, 58.83, -10.69, -0.377],
    [walkers[3].actor, 58.2, -6.33, 55.37, -7.435, 0.55],
    [walkers[4].actor, 43.98, -10.72, 45.18, -10.961, -0.2],
    [walkers[5].actor, 62.66, -10.27, 63.52, -10.89, -0.286],
  ].map(([actor, x, z, X, Z, r]) => {
    const a = crowd.cast.find((m) => m.actor === actor)
    return {
      a,
      x,
      z,
      X,
      Z,
      r,
      home: a.home.clone(),
      direction: a.heading,
      walk: a.wander,
    }
  })
  let joined = false
  function gather(walk) {
    if (joined) return
    joined = true
    for (const { a, x, z, X, Z, r } of group) {
      for (const offset of [0, 0.81, -0.81, 1.5, -1.5, 2.34, -2.34]) {
        const u = walk ? x : X,
          v = (walk ? z : Z) + offset
        if (!crowd.canStand(u, v, a.r) || !crowd.canStand(X, Z + offset, a.r))
          continue
        a.home.set(X, ground(X, Z + offset), Z + offset)
        a.p.set(u, ground(u, v), v)
        a.actor.g.rotation.y = walk ? Math.atan2(u - X, v - Z - offset) : r
        a.heading = r
        a.wander = a.wait = 0
        break
      }
    }
  }
  function act(t, p, complete, minute) {
    if (complete && !joined && minute >= 1080) gather(false)
    if (joined && minute < 1030) {
      for (const { a, home, direction, walk } of group) {
        a.home.copy(home)
        a.heading = direction
        a.wander = walk
        a.p.copy(home)
      }
      joined = false
    }
    for (const { actor: a, kind: k, phase: b, heading: r } of stalls) {
      const d = a.g.position.distanceToSquared(p)
      a.g.visible = d < 48 * 48
      if (!a.g.visible) continue
      const work = Math.sin(t * 1.8 + b),
        arm = Math.sin(3.4 * t + b)
      a.animate(t, 0, 0)
      a.g.rotation.y = pi + r + 0.17 * work
      a.head.rotation.y = 0.32 * Math.sin(0.714 * t + b)
      a.head.rotation.x = -0.24 - 0.138 * Math.sin(1.1 * t + b)
      a.trunk.rotation.x = -0.135 - 0.057 * work
      a.arms[1].rotation.set(0.71 + 0.24 * work, -0.1, 0.26 + 0.114 * arm)
      a.elbows[1].rotation.x = k === 2 ? 0.95 + 0.18 * arm : 0.76 + 0.41 * work
      a.arms[0].rotation.set(0.34 - 0.17 * work, 0.16, -0.28)
      a.elbows[0].rotation.x = 0.875 + 0.16 * arm
    }
  }
  return { act, gather }
}
