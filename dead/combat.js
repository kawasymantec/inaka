import { Vector3 } from 'three'
import {
  dist,
  clamp,
  angle,
  heading,
  gear,
  guns,
  toss,
  itemName,
  roundFor,
  mutants,
} from './records.js'
import { contains } from './ledger.js'
import { barrierAt } from './places.js'
import { unobstructed, occluded } from './horde.js'
import { footLevel } from '../wading.js'
import { fragileHit, breakFragile } from '../shatter.js'
import { kilnSites } from './kilnSpace.js'
const { sin, cos, min, max, abs } = Math

export function combat(g) {
  const { s, p, horde, sound } = g
  let attack = null,
    reload = null,
    queue = 0,
    held = false,
    click = 0,
    delay = 0
  const shots = []
  const origin = new Vector3(),
    dir = new Vector3()
  const under = () => s.zone === 'kiln'
  const gun = () => guns.includes(s.weapon)
  function equip(id) {
    if (s.riding || !contains(s, id)) return false
    if (id !== s.weapon) {
      cancel()
      s.weapon = id
      g.aim = false
      sound.pulse(820, 0.14, 0.12, 133, 0, true)
    }
    return true
  }
  function cancel() {
    attack = null
    reload = null
    held = false
    queue = 0
    g.face = null
  }
  function changeAim() {
    if (s.riding) return
    if (!(gun() || toss.includes(s.weapon))) {
      g.notice('銃・投げる道具で構えられる')
      return
    }
    g.aim = !g.aim
    if (g.aim) g.pitch = clamp(g.pitch, -0.66, 0.113)
  }
  function load() {
    if (!gun() || reload || s.riding) return
    if (s.wear[s.weapon] >= gear[s.weapon][4]) return
    if (!s.pack[roundFor(s.weapon)]) {
      g.notice('予備弾がない')
      return
    }
    if (attack && attack.t < 0.24) return
    attack = null
    g.face = null
    const count = min(
      s.pack[roundFor(s.weapon)],
      gear[s.weapon][4] - s.wear[s.weapon],
    )
    reload = { t: 0, end: 0.65 + 0.39 * count, count }
    sound.play('reload', 1, 0, 1.33 / reload.end)
    horde.noise(p, 5)
  }
  function start() {
    if (s.riding || attack || reload || delay > 0) return
    const id = s.weapon
    if (gun() && s.wear[id] === 0) {
      if (s.pack[roundFor(id)]) load()
      else if (click <= 0) {
        g.notice('弾切れ　武器を持ち替えよう')
        sound.pulse(1560, 0.084, 0.21, 210, 0, true)
        click = 0.74
      }
      return
    }
    if (!contains(s, id)) {
      equip('hands')
      return
    }
    if (id === 'saw' && s.pack.fuel < 1) {
      g.notice('燃料切れ')
      equip('hands')
      return
    }
    const melee = !gun() && !toss.includes(id)
    let yaw = g.yaw
    if (melee) {
      // Face the closest assailant in the forward arc, particularly on touch.
      let best = gear[id][1] + 0.8
      for (const a of s.enemies) {
        if (a.hp <= 0 || abs(a.y - p.y) > 1.36) continue
        const h = heading(p, a),
          d = dist(p, a),
          diff = abs(angle(h - g.yaw))
        if (d + 0.45 * diff < best && diff < 1.65 && unobstructed(s, p, a)) {
          best = d + 0.45 * diff
          yaw = h
        }
      }
    }
    const strength = s.stamina < 8 && melee ? 0.56 : 1
    if (melee)
      s.stamina = max(
        0,
        s.stamina - (id === 'hammer' ? 14 : id === 'hands' ? 5 : 7),
      )
    g.face = yaw
    attack = { id, t: 0, end: gear[id][3] / strength, yaw, strength }
    if (gun()) {
      s.wear[id]--
      shoot(id)
    } else if (melee) {
      sound.play(
        'swing',
        id === 'saw' ? 0.34 : 0.55,
        0,
        id === 'hammer' ? 0.86 : 1.24,
      )
      if (id === 'saw') sound.pulse(348, 0.32, 0.69, 143, 0, true)
    }
  }
  function shoot(id) {
    const slug = id === 'rifle'
    const radius = gear[id][1]
    const pitch = g.aim ? g.pitch : g.pitch - 0.082
    const yaw = g.yaw
    dir.set(-sin(yaw) * cos(pitch), -sin(pitch), -cos(yaw) * cos(pitch))
    origin.copy(p).y += g.aim ? 1.41 : 1.18
    sound.play(id, 1, 0, 0.974 + Math.random() * 0.056)
    g.flash = 0.13
    g.shake = slug ? 0.245 : 0.341
    horde.noise(p, gear[id][5])
    const hits = []
    for (const a of s.enemies) {
      if (a.hp <= 0) continue
      const scale = mutants[a.type][6],
        crawl = a.type === 'crawler'
      const x = a.x - p.x,
        z = a.z - p.z
      const l = -x * sin(yaw) - z * cos(yaw)
      const u = abs(x * cos(yaw) - z * sin(yaw))
      if (l < -0.14 || l > radius) continue
      const spread = slug ? (g.aim ? 0.009 : 0.039) : 0.169
      const hw = (crawl ? 0.46 : 0.283 * scale) + spread * l
      const h = origin.y - l * Math.tan(pitch) - a.y
      const eye = crawl ? 0.46 : 1.49 * scale
      const assist = (g.aim ? 0.03 : 0.55) + spread * l
      if (u > hw || h < 0.13 - assist || h > eye + 0.22 * scale + assist)
        continue
      if (
        !unobstructed(
          s,
          originAt(p, origin.y),
          originAt(a, a.y + clamp(h, 0.36, eye)),
          0,
          barrierAt(s, g.inside),
        )
      )
        continue
      const head =
        u < 0.206 * max(1, scale) + l * 0.004 && abs(h - eye) < 0.208 * scale
      hits.push({ a, l, u, hw, head })
    }
    hits.sort((a, b) => a.l - b.l)
    let length = radius
    for (const { a, l, u, hw, head } of hits) {
      const damage =
        gear[id][2] *
        (slug
          ? 1
          : clamp(1.12 - l * 0.045, 0.23, 1) * clamp(1.21 - (u / hw) * 0.51))
      horde.hurt(a, damage, dir.x, dir.z, slug ? 1 : 1.44, head, id)
      length = min(length, l)
      if (slug) break
    }
    if (!under()) {
      const frag = fragileHit(origin, dir, length)
      if (frag && unobstructed(s, origin, frag.point, 0))
        breakFragile(frag, dir.clone().multiplyScalar(42))
    }
    if (
      under() &&
      s.flags.keeper &&
      !s.flags.broken &&
      dist(p, kilnSites.wall) < 6 &&
      abs(angle(heading(p, kilnSites.seal) - yaw)) < 0.38
    )
      g.smash()
    g.fx.tracer(
      origin.clone().addScaledVector(dir, 0.75),
      origin.clone().addScaledVector(dir, length),
      0.072,
    )
    g.kick = slug ? 0.104 : 0.158
  }
  function originAt(a, y) {
    return { x: a.x, z: a.z, y }
  }
  function melee(at) {
    const { id, yaw, strength } = at
    const [, range, dmg, , , noise] = gear[id]
    const sweep = id === 'broom' || id === 'hands',
      heavy = id === 'hammer'
    let count = 0
    for (const a of s.enemies
      .filter((a) => a.hp > 0)
      .sort((a, b) => dist(p, a) - dist(p, b))) {
      const d = dist(a, p)
      if (
        d > range + (a.type === 'keeper' ? 0.43 : 0.01) ||
        abs(p.y - a.y) > 1.58
      )
        continue
      if (d > 0.45 && abs(angle(heading(p, a) - yaw)) > (sweep ? 1.38 : 0.94))
        continue
      if (!unobstructed(s, p, a)) continue
      horde.hurt(
        a,
        dmg * strength,
        a.x - p.x,
        a.z - p.z,
        (sweep ? 2.62 : heavy ? 1.83 : 0.91) * strength,
        false,
        id,
      )
      if (++count >= (sweep ? 6 : heavy ? 2 : 1)) break
    }
    if (
      under() &&
      s.flags.keeper &&
      !s.flags.broken &&
      dist(p, kilnSites.seal) < range + 1 &&
      abs(angle(heading(p, kilnSites.seal) - yaw)) < 1.3
    ) {
      g.smash()
      count++
    }
    if (!count && !under() && id !== 'hands') {
      origin.copy(p).y += 1.03
      dir.set(-sin(yaw), 0, -cos(yaw))
      const frag = fragileHit(origin, dir, range)
      if (frag && breakFragile(frag, dir.clone().multiplyScalar(5))) count++
    }
    if (count) {
      sound.play('crush', heavy ? 0.92 : 0.64, 0, 0.82 + Math.random() * 0.46)
      g.shake = heavy ? 0.245 : 0.09
    }
    if (id === 'saw') s.pack.fuel--
    horde.noise(p, noise + (count ? 4 : 0))
    if (id !== 'hands' && id !== 'saw' && count) s.wear[id]--
  }
  function lob(id) {
    const pitch = clamp(g.pitch - (g.aim ? 0.234 : 0.438), -0.97, 0.92)
    const speed = id === 'bottle' ? 11.4 : 13
    const v = new Vector3(
      -sin(g.yaw) * cos(pitch),
      -sin(pitch),
      -cos(g.yaw) * cos(pitch),
    ).multiplyScalar(speed)
    const q = g.arms.tip(new Vector3())
    if (q.distanceTo(p) > 2.2) {
      q.copy(p)
      q.y += 1.29
    }
    s.pack[id]--
    sound.play('swing', 0.27, 0, 1.55)
    shots.push({ id, q, v, t: 0, art: g.fx.prop(id) })
  }
  function fly(shot, dt) {
    const { q, v, id, art } = shot
    shot.t += dt
    v.y -= dt * 9.81
    q.addScaledVector(v, dt)
    art.position.copy(q)
    art.rotation.x += dt * 9
    const low = under() ? 0 : footLevel(q.x, q.z)
    const impact =
      q.y < low + 0.08 || shot.t > 3.42 || occluded(s, q.x, q.y, q.z, 0.07)
    if (
      !impact &&
      !s.enemies.some(
        (a) => a.hp > 0 && dist(a, q) < 0.38 && q.y > a.y && q.y < a.y + 1.8,
      )
    )
      return
    art.removeFromParent()
    if (id === 'bell') sound.play('bell')
    else sound.play(id === 'bottle' ? 'crush' : 'stone')
    g.fx.spray(q.x, q.y, q.z, v.x * 0.09, v.z * 0.09, 'glass', 9)
    if (id !== 'bell')
      for (const a of s.enemies) {
        const d = dist(q, a)
        if (d < (id === 'bottle' ? 2.83 : 0.87) && unobstructed(s, q, a))
          horde.hurt(a, gear[id][2], a.x - q.x, a.z - q.z, 1.34, false, id)
      }
    horde.noise(q, gear[id][5], id === 'bell' ? 8 : 3)
    return true
  }
  function update(dt) {
    click -= dt
    delay -= dt
    for (let i = shots.length - 1; i >= 0; i--)
      if (fly(shots[i], dt)) shots.splice(i, 1)
    if (reload && (reload.t += dt) >= reload.end) {
      reload = null
      const ammo = roundFor(s.weapon)
      const n = min(s.pack[ammo], gear[s.weapon][4] - s.wear[s.weapon])
      s.wear[s.weapon] += n
      s.pack[ammo] -= n
    }
    if (attack) {
      const prev = attack.t / attack.end
      attack.t += dt
      const n = attack.t / attack.end
      if (prev < 0.55 && n >= 0.55 && !gun())
        toss.includes(attack.id) ? lob(attack.id) : melee(attack)
      if (n >= 1) {
        attack = null
        g.face = null
        if (!contains(s, s.weapon)) {
          g.notice(
            itemName(s.weapon) +
              (toss.includes(s.weapon) ? 'を使い切った' : 'が壊れた'),
          )
          equip(contains(s, 'cane') ? 'cane' : 'hands')
        }
      }
    }
    if (!attack && (held || queue > 0)) {
      queue = 0
      start()
    }
    queue = max(0, queue - dt)
  }
  function clear() {
    for (const a of shots) a.art.removeFromParent()
    shots.length = 0
    cancel()
    g.aim = false
    g.face = null
  }
  return {
    update,
    equip,
    changeAim,
    load,
    clear,
    press() {
      held = true
      queue = 0.31
    },
    release() {
      held = false
    },
    get loadCount() {
      return reload?.count
    },
    get swinging() {
      return !!attack
    },
    get attack() {
      return attack ? attack.t / attack.end : -1
    },
    get reload() {
      return reload ? reload.t / reload.end : -1
    },
  }
}
