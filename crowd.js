// Residents own a home or a short walking route. Contact moves the same
// articulated actor that conversation, navigation and the camera refer to.
import { T, ground } from './engine.js'
import { footing, shopAt } from './terrain.js'
import { collides, overlaps, vehicleBody } from './collision.js'
import * as audio from './sound.js'

const { abs, atan2, cos, sin, min, max, hypot } = Math
const wrap = (a) => atan2(sin(a), cos(a))
const length = (a, b) => hypot(b.x - a.x, b.z - a.z)
const replies = {
  bump: [
    'おっと、足元に気をつけて。',
    'あら、びっくりした。',
    'わっ、前ば見とって！',
    'おっとっと……。',
  ],
  run: ['危なかよ、ハルさん！', 'こら、走らんと！', 'うわっ、急に何すると！'],
  warn: ['おーい、こっちに人がおるよ！', 'ちょっと、待って！', 'あぶなか！'],
  horn: [
    'はいはい、今よけるけん。',
    'うわっ、びっくりした！',
    'ちょっと待ちんしゃい。',
  ],
  car: ['痛っ！　駐在さん呼ぶよ！', '危なか！　止まって！'],
  stone: ['こら、何ば投げよると！', '危なか、やめんね！'],
  rifle: ['危なか！ 銃ば下ろして！', 'ハルさん、撃ったらいかん！'],
  witness: ['ちょっと、大丈夫ね？', 'おーい、駐在さん！'],
}
export function createCrowd(people, walkers, car, alertCop) {
  const cast = people.map((actor, i) => {
    const p = actor.g.position
    const patrol = walkers.find((w) => w.actor === actor)
    return {
      i,
      actor,
      p,
      home: p.clone(),
      heading: actor.g.rotation.y,
      r: actor.kind === 'kid' ? 0.25 : 0.32,
      slope: patrol?.slope || 0,
      wander: patrol?.range || 0,
      dir: i % 2 ? 1 : -1,
      phase: i * 1.7,
      vx: 0,
      vz: 0,
      wait: 0,
      elapsed: 10,
      strength: 0,
      kind: '',
      lines: 0,
      touching: false,
      prevRun: -10,
      side: i % 2 ? 1 : -1,
    }
  })
  const caption = document.createElement('div')
  caption.id = 'reaction'
  caption.setAttribute('role', 'status')
  caption.hidden = true
  document.getElementById('hud').appendChild(caption)
  const anchor = new T.Vector3()
  let speaker = null,
    now = 0,
    stumble = 0,
    cyclist = null
  function free(x, z, r, ignore = null) {
    if (cyclist?.blocks(x, z, r)) return false
    for (const a of cast)
      if (a !== ignore && (x - a.p.x) ** 2 + (z - a.p.z) ** 2 < (a.r + r) ** 2)
        return false
    return true
  }
  function parked() {
    return vehicleBody(car.position.x, car.position.z, car.rotation.y)
  }
  function canStand(x, z, r, body = parked(), wading = false) {
    return (
      !collides(x, z, r, false, null, wading) &&
      !overlaps(x, z, body, r) &&
      free(x, z, r)
    )
  }
  function say(a, kind) {
    const lines = replies[kind]
    if (
      speaker &&
      speaker.elapsed < 0.6 &&
      ['warn', 'horn', 'witness'].includes(kind)
    )
      return
    caption.textContent = lines[(a.i + a.lines++) % lines.length]
    speaker = a
  }
  function react(a, kind, nx, nz, strength, force, quiet = false) {
    a.kind = kind
    a.elapsed = 0
    a.strength = strength
    a.wait = kind === 'car' ? 3.5 : kind === 'bump' ? 1.65 : 2.45
    a.vx = nx * force
    a.vz = nz * force
    if (!quiet) {
      say(a, kind)
      audio.contact(kind)
    }
  }
  function witness(a) {
    for (const b of cast) {
      if (a === b || length(a.p, b.p) > 8 || b.wait > 0) continue
      if (b.actor.shop && a.actor.shop !== b.actor.shop) continue
      const d = length(a.p, b.p) || 1
      react(
        b,
        'witness',
        (b.p.x - a.p.x) / d,
        (b.p.z - a.p.z) / d,
        0.43,
        1.3,
        true,
      )
    }
  }
  function walk(p, dx, dz, fast, step = null) {
    const body = parked()
    const speed = stumble > 0.19 ? 0.04 : stumble > 0 ? 0.43 : 1
    dx *= speed
    dz *= speed
    if (cyclist?.walk(p.x + dx, p.z + dz, 0.33))
      stumble = Math.max(stumble, 0.21)
    // Resolve the normal component first so a glancing contact can slide.
    for (const a of cast) {
      const d = length(p, a.p),
        clearance = 0.33 + a.r
      if (d > clearance + 0.27) continue
      const nx = (a.p.x - p.x) / (d || 1),
        nz = (a.p.z - p.z) / (d || 1)
      const into = dx * nx + dz * nz
      if (into <= 0 || hypot(a.p.x - p.x - dx, a.p.z - p.z - dz) >= clearance)
        continue
      if (!a.touching && a.elapsed > 0.52) {
        a.touching = true
        a.side = nx * dz - nz * dx < 0 ? -1 : 1
        const dodge = fast ? 1.15 : 0.69
        react(
          a,
          fast ? 'run' : 'bump',
          nx - a.side * nz * dodge,
          nz + a.side * nx * dodge,
          fast ? 1 : 0.65,
          fast ? 4.4 : 2.4,
        )
        stumble = fast ? 0.43 : 0.27
        if (fast) {
          if (now - a.prevRun < 9) {
            alertCop(1)
            witness(a)
          }
          a.prevRun = now
        }
      }
      dx -= nx * into
      dz -= nz * into
    }
    function allowed(x, z) {
      return canStand(x, z, 0.33, body, !!step) && (!step || step(p, x, z))
    }
    if (allowed(p.x + dx, p.z + dz)) {
      p.x += dx
      p.z += dz
    } else {
      if (allowed(p.x + dx, p.z)) p.x += dx
      if (allowed(p.x, p.z + dz)) p.z += dz
    }
    return speed
  }
  function hitCar(body, v) {
    if (cyclist?.hitCar(body, v)) return true
    for (const a of cast) {
      if (!overlaps(a.p.x, a.p.z, body, a.r)) continue
      const d = Math.max(0.1, length(body, a.p))
      if (!a.touching && abs(v) > 0.24) {
        const hard = abs(v) > 2.5
        a.touching = true
        const side =
          (a.p.x - body.x) * body.c - (a.p.z - body.z) * body.s < 0 ? -1 : 1
        react(
          a,
          hard ? 'car' : 'run',
          (a.p.x - body.x) / d + body.c * side,
          (a.p.z - body.z) / d - body.s * side,
          hard ? 1.34 : 0.8,
          hard ? 6.8 : 3.5,
        )
        if (hard) {
          alertCop(abs(v) > 7 ? 2 : 1)
          witness(a)
        }
      }
      return true
    }
    return false
  }
  function stone(p, vx, vz, kind = 'stone') {
    if (cyclist?.stone(p, kind)) return true
    for (const a of cast) {
      if (
        length(a.p, p) > a.r + 0.13 ||
        p.y < a.p.y ||
        p.y > a.p.y + 1.82 * a.actor.g.scale.y
      )
        continue
      const d = hypot(vx, vz) || 1
      react(a, kind, vx / d, vz / d, 1, 4.1)
      witness(a)
      return true
    }
    return false
  }
  function avoid(a, body, kind) {
    const u = (a.p.x - body.x) * body.c - (a.p.z - body.z) * body.s
    const side = u < 0 ? -1 : 1
    const f = min(8, max(2.3, (1.95 - abs(u)) * 4.9))
    const force = kind === 'horn' ? max(f, 4.5) : f
    react(a, kind, body.c * side, -body.s * side, 0.55, force)
  }
  // Bystanders turn and recoil once, even when the shot only hits scenery.
  function gunshot(p) {
    let nearest = null,
      distance = 14
    for (const a of cast) {
      const d = length(p, a.p)
      if (d > 14 || a.wait > 0 || !a.actor.g.visible) continue
      const strength = 1 - d / 20
      const force = a.actor.shop ? 0 : 1.4 * strength
      react(
        a,
        'rifle',
        (a.p.x - p.x) / (d || 1),
        (a.p.z - p.z) / (d || 1),
        strength,
        force,
        true,
      )
      if (d < distance) {
        nearest = a
        distance = d
      }
    }
    if (nearest) say(nearest, 'rifle')
  }
  function horn(body = parked()) {
    cyclist?.horn()
    for (const a of cast) {
      const d = length(a.p, body)
      if (
        a.actor.shop ||
        d > 10 ||
        a.wait > 0 ||
        (a.p.x - body.x) * body.s + (a.p.z - body.z) * body.c > 1.9
      )
        continue
      avoid(a, body, 'horn')
    }
  }
  function update(dt, p, driving, speed, bike = null, rider = false) {
    now += dt
    stumble = max(0, stumble - dt)
    const body = parked()
    for (const a of cast) {
      const q = a.p,
        d = length(p, q),
        prevX = q.x,
        prevZ = q.z
      a.elapsed += dt
      const keeper = a.actor.shop
      a.actor.g.visible = d < (keeper ? 27 : 108)
      if (keeper) {
        if (!a.actor.g.visible && !a.wait) continue
        if (a.actor.g.visible) a.actor.prepare()
      }
      if (
        d > (rider ? 1.8 : 1.15) &&
        (!driving || !overlaps(q.x, q.z, body, a.r + 0.47))
      )
        a.touching = false
      a.wait = max(0, a.wait - dt)
      if (!keeper && driving && abs(speed) > 2 && d < 10 && a.wait <= 0) {
        const u = (q.x - body.x) * body.c - (q.z - body.z) * body.s
        const v =
          -Math.sign(speed) *
          ((q.x - body.x) * body.s + (q.z - body.z) * body.c)
        if (abs(u) < 1.43 && v > 2.85 && v < 2.1 + abs(speed) * 0.5)
          avoid(a, body, 'warn')
      }
      const clear = (x, z) =>
        (!keeper ||
          (hypot(x - a.home.x, z - a.home.z) < 0.48 &&
            (keeper.floor.d <= 3 || shopAt(x, z) === keeper.floor))) &&
        !collides(x, z, a.r) &&
        !overlaps(x, z, body, a.r) &&
        (!bike || !overlaps(x, z, bike, a.r)) &&
        (driving || (x - p.x) ** 2 + (z - p.z) ** 2 > (a.r + 0.33) ** 2) &&
        free(x, z, a.r, a)
      function advance(dx, dz) {
        if (clear(q.x + dx, q.z + dz)) {
          q.x += dx
          q.z += dz
        } else {
          if (clear(q.x + dx, q.z)) q.x += dx
          if (clear(q.x, q.z + dz)) q.z += dz
        }
      }
      let facing = a.heading
      if (a.wait > 0) {
        advance(a.vx * dt, a.vz * dt)
        const k = Math.exp(-5.15 * dt)
        a.vx *= k
        a.vz *= k
      } else if (a.wander || length(q, a.home) > 0.03) {
        const tx = a.home.x + a.slope * a.dir * a.wander - q.x,
          tz = a.home.z + a.dir * a.wander - q.z
        const step = min(
          (dt * (a.wander ? 0.98 : 1.24)) / (hypot(tx, tz) || 1),
          1,
        )
        advance(tx * step, tz * step)
        if (
          a.wander &&
          (abs(tz) < 0.1 || hypot(q.x - prevX, q.z - prevZ) < 0.01 * dt)
        )
          a.dir *= -1
        facing = atan2(-tx, -tz)
      }
      const moved = hypot(q.x - prevX, q.z - prevZ)
      q.y = keeper ? footing(q.x, q.z) : ground(q.x, q.z)
      if (
        a.wait > 0 ||
        (d < (a.wander ? 1.28 : 4.7) &&
          (!keeper || keeper.floor.d <= 3 || shopAt(p.x, p.z) === keeper.floor))
      )
        facing = atan2(q.x - p.x, q.z - p.z)
      const g = a.actor.g
      g.rotation.y +=
        wrap(facing - g.rotation.y) *
        (1 - Math.exp(-dt * (a.wait > 0 ? 13 : 6.5)))
      a.phase += moved * 6.3
      const impact =
        a.strength *
        min(1, a.elapsed * 10) *
        Math.exp(-2.45 * max(0, a.elapsed - 0.22))
      const hand = a.wait > 0 ? min(1, a.wait * 3) * min(1, a.elapsed * 4) : 0
      if (a.actor.g.visible)
        a.actor.animate(
          now,
          min(0.86, (moved / dt) * 0.54),
          a.phase,
          0,
          impact,
          hand,
          a.side,
        )
      if (keeper && a.actor.g.visible && a.wait <= 0)
        a.actor.tend(now, a.phase, d)
    }
  }
  function draw(camera, hide) {
    caption.hidden = true
    if (!speaker || hide || speaker.elapsed > 2.18) return
    anchor.copy(speaker.p)
    anchor.y += 2.04 * speaker.actor.g.scale.y
    anchor.project(camera)
    if (anchor.z > 1 || anchor.z < -1 || abs(anchor.x) > 1.15 || anchor.y < -1)
      return
    caption.style.left = Math.min(76, Math.max(24, 50 + 50 * anchor.x)) + '%'
    caption.style.top = Math.max(23, Math.min(78, 50 - 50 * anchor.y)) + '%'
    caption.style.opacity = String(min(1, (2.18 - speaker.elapsed) * 3.5))
    caption.hidden = false
  }
  return {
    cast,
    canStand,
    hitCar,
    walk,
    update,
    draw,
    stone,
    gunshot,
    horn,
    parked,
    free,
    join(rider) {
      cyclist = rider
    },
    reply(state, message) {
      speaker = state
      caption.textContent = message
    },
    get stumble() {
      return stumble
    },
  }
}
