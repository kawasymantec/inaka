import {
  dist,
  clamp,
  angle,
  heading,
  pos,
  mutants,
  purgeSites,
  nightStory,
} from './records.js'
import { random } from './ledger.js'
import {
  shuttle,
  arrived,
  blocked,
  offset,
  nearPoint,
  above,
  vehicleBox,
  interior,
  barrierAt,
} from './places.js'
import { path } from '../routing.js'
import { overlaps, collides, roadMargin } from '../collision.js'
import { fordDepth, footLevel } from '../wading.js'
import { kilnBlocked } from './kilnSpace.js'
const { sin, cos, PI, min, max, abs, hypot } = Math
export const size = (a) =>
  a.type === 'keeper' ? 0.69 : a.type === 'brute' ? 0.4 : 0.257
export function phase(a, name, span = 1) {
  a.phase = name
  a.progress = 0
  a.span = span
  a.speed = 0
  if (!['walk', 'chase'].includes(name)) a.route = null
}
export function occluded(s, x, y, z, r = 0.06, shootingOut = null) {
  if (s.zone === 'kiln') return kilnBlocked(x, z, r, s.door)
  if (arrived(s) && overlaps(x, z, shuttle, r) && y < above(shuttle) + 2.34)
    return true
  if (collides(x, z, r, true, y) || footLevel(x, z) > y + r) return true
  if (
    s.barricades.some(
      (b) =>
        b.hp > 0 && b !== shootingOut && y < b.y + 2.08 && overlaps(x, z, b, r),
    )
  )
    return true
  for (const v of s.cars) {
    if (v.id === s.riding || Math.abs(v.x - x) > 3.3 || Math.abs(v.z - z) > 3.3)
      continue
    if (
      overlaps(x, z, vehicleBox(v), r) &&
      above(v) + (v.id === 'bike' ? 0.91 : v.id === 'combine' ? 2.73 : 1.64) > y
    )
      return true
  }
  return false
}
export function unobstructed(s, a, b, eye = 1.08, shootingOut = false) {
  const d = dist(a, b),
    n = Math.ceil(d / 0.337)
  if (d < 0.22) return true
  const y = (a.y ?? footLevel(a.x, a.z)) + eye
  const y2 = (b.y ?? footLevel(b.x, b.z)) + eye
  for (let i = 1; i < n; i++) {
    const t = i / n,
      x = a.x + (b.x - a.x) * t,
      z = a.z + (b.z - a.z) * t
    if (occluded(s, x, y + (y2 - y) * t, z, 0.06, shootingOut)) return false
  }
  return true
}
// Position an enemy at its feet. The cast id, costume and phase survive a save.
export function monster(
  s,
  p,
  type,
  variant = Math.floor(random(s) * 24),
  chase = false,
) {
  const boss = type === 'keeper',
    hp = mutants[type][1] * (s.hard ? 1.21 : 1)
  const a = {
    id: s.next++,
    type,
    variant,
    ...pos(p),
    y: s.zone === 'kiln' ? 0 : above(p),
    yaw: chase ? heading(s.player, p) : random(s) * PI * 2,
    speed: 0,
    hp,
    maxHp: hp,
    hit: 0,
    target: chase ? pos(s.player) : null,
    hunt: chase ? 16 : 0,
    alert: 0,
    again: 0,
    nextTurn: 0,
    dx: 0,
    dz: 0,
    weak: false,
    weakTime: 0,
  }
  phase(a, boss ? 'howl' : 'idle', boss ? 2.75 : random(s) * 2 + 0.35)
  s.enemies.push(a)
  return a
}
export function createHorde(g) {
  const { s, p, sites, sound } = g
  let spawnAt = 0,
    routeWait = 0,
    sightClock = 0,
    stepClock = 0,
    localAlarm = 0
  const under = () => s.zone === 'kiln'
  function noise(at, radius, decoy = 0) {
    if (radius < 1) return
    if (decoy > 0) s.lure = { ...pos(at), radius, until: s.time + decoy }
    if (dist(at, p) < 1) g.loud = max(g.loud, min(1, radius / 32))
    for (const a of s.enemies) {
      if (a.hp <= 0 || a.type === 'keeper') continue
      if (
        dist(a, at) > radius ||
        (!decoy && a.lured > s.time && dist(a, at) > 2)
      )
        continue
      if (decoy) {
        a.lured = s.time + decoy
        a.sees = false
        a.route = null
        if (a.phase === 'howl' || a.phase === 'attack') phase(a, 'idle', 0.22)
      }
      a.target = pos(at)
      a.hunt = max(a.hunt, min(16, 2 + radius * 0.22))
      a.nextTurn = 0
    }
    if (
      !decoy &&
      radius > 33 &&
      s.time > localAlarm &&
      nightStory(s) &&
      !under() &&
      !s.flags.broken
    ) {
      localAlarm = s.time + 9
      add(2, at, null, 15, 23)
    }
  }
  function chosen(d) {
    const n = random(s),
      t = s.minute
    if (d && fordDepth(d.x, d.z) > 0.088) return 'drowned'
    return n < 0.095 && t >= 1320
      ? 'screamer'
      : n < 0.175 && t >= 1320
        ? 'brute'
        : n < 0.225
          ? 'crawler'
          : n < (t >= 1440 ? 0.51 : 0.38) && (s.hard || t >= 1260)
            ? 'runner'
            : n > 0.92 && t >= 1560
              ? 'chime'
              : 'walker'
  }
  function free(q, r = 0.32) {
    return (
      !blocked(s, q.x, q.z, r) &&
      !s.enemies.some((a) => a.hp > 0 && dist(q, a) < r + 0.53) &&
      !s.crew.some((n) => !under() && dist(n, q) < 0.65)
    )
  }
  function add(
    count,
    at = p,
    type = null,
    inner = 14,
    outer = 30,
    hunt = true,
    tag = '',
  ) {
    let born = 0
    if (s.flags.broken) return born
    // Limit reinforcements separately from silhouettes still falling or fading.
    // At dawn the living can finally gain ground even after an alarm.
    if (nightStory(s) && !under()) {
      const limit = Math.min(
        39,
        Math.round(
          (s.minute >= 1740 ? 11 : s.minute >= 1440 ? 20 : 17) * s.pressure,
        ),
      )
      const alive = s.enemies.reduce((n, a) => n + (a.hp > 0 ? 1 : 0), 0)
      count = min(count, limit - alive)
    }
    for (let i = 0; i < count && s.enemies.length < 51; i++) {
      const base = g.yaw + 2 * PI * random(s)
      for (let attempt = 0; attempt < 18; attempt++) {
        const dir = base + attempt * 2.4,
          q = offset(at, inner + (outer - inner) * random(s), dir)
        const boss = type === 'keeper'
        if (
          dist(q, p) < (under() ? 3 : Math.min(inner - 1, 7)) ||
          !free(q, boss ? 0.72 : 0.34)
        )
          continue
        if (!under()) {
          if (abs(above(q) - above(at)) > dist(q, at) * 0.53 + 1.25) continue
          // Prefer streets, leave room for the occasional ambush in grass.
          if (attempt < 5 && random(s) < 0.57 && roadMargin(q.x, q.z) < -0.75)
            continue
        }
        const a = monster(s, q, type || chosen(q), undefined, hunt)
        if (tag) a.wave = tag
        if (hunt) {
          a.target = pos(at)
          a.hunt = tag ? 999 : 16
        }
        if (!hunt) {
          a.yaw = dir + random(s) * 2 - 1
          a.progress = random(s)
        }
        born++
        break
      }
    }
    return born
  }
  function hurt(
    a,
    damage,
    dx = 0,
    dz = 0,
    force = 1,
    head = false,
    source = '',
  ) {
    if (a.hp <= 0 || s.flags.broken) return false
    const boss = a.type === 'keeper'
    const actual =
      damage *
      (boss && !a.weak ? (source === 'hammer' ? 0.75 : 0.37) : 1) *
      (head ? 1.84 : 1)
    if (
      boss &&
      !a.weak &&
      s.zone === 'kiln' &&
      s.time > (s.cooldowns.tip || 0)
    ) {
      g.say('ハル', '石壁の前で二つ返せば、あいつは耳ば塞ぐ！', 3.5)
      s.cooldowns.tip = s.time + 16
    }
    a.hp = max(0, a.hp - actual)
    a.hit = 1
    g.marker = 0.22
    g.critical = head
    const len = hypot(dx, dz) || 1
    g.fx.spray(
      a.x,
      a.y + (head ? 1.51 : 0.96) * mutants[a.type][6],
      a.z,
      dx / len,
      dz / len,
      boss ? 'ember' : 'rust',
      head ? 13 : 7,
    )
    if (!a.hp) {
      if (head) s.headshots++
      s.kills++
      phase(a, 'fall', boss ? 2.83 : 0.91)
      a.dx = (dx / len) * 1.8 * force
      a.dz = (dz / len) * 1.8 * force
      a.yaw = Math.atan2(-dx, -dz)
      sound.play(
        boss ? 'keeper' : 'pain',
        0.79,
        0,
        boss ? 0.69 : 0.79 + random(s) * 0.4,
      )
      if (boss) {
        g.shake = 0.49
        if (under()) {
          s.flags.keeper = true
          s.fight = false
          s.target = 'wall'
          for (const minion of s.enemies)
            if (minion.hp > 0) {
              phase(minion, 'fall')
              minion.hp = 0
            }
          g.say('ハル', 'もう、隠さんでよか。あの石札を砕こう。', 4.3)
        }
      } else if (random(s) < (nightStory(s) ? 0.23 : 0.43)) {
        const id = [
          'kit',
          'shells',
          'wood',
          'rounds',
          'stone',
          'serum',
          'torch',
        ][Math.floor(random(s) * 7)]
        s.drops.push({
          ...pos(a),
          cache: true,
          id: s.next++,
          below: under(),
          goods: { [id]: ['rounds', 'shells'].includes(id) ? 5 : 1 },
        })
      }
    } else {
      a.hunt = 15
      a.target = pos(p)
      a.lured = 0
      if (!boss && (a.type !== 'brute' || actual > 56 || force > 1.38)) {
        phase(a, 'stun', clamp(0.28 + force * 0.27, 0.28, 0.94))
        a.dx = (dx / len) * force * 4.7
        a.dz = (dz / len) * force * 4.7
      }
    }
    return true
  }
  function attackPlayer(dmg, source, infect = true) {
    if (g.invulnerable > 0 || s.hp <= 0 || s.flags.broken) return
    if (s.riding && s.riding !== 'bike') {
      const v = s.cars.find((c) => c.id === s.riding)
      if (v?.hp > 0) {
        v.hp = max(0, v.hp - dmg * 0.72)
        g.invulnerable = 0.46
        g.shake = 0.32
        sound.play('crush', 0.91)
        return
      }
    }
    const scale = nightStory(s) ? (s.hard ? 1.4 : 0.92) : 0.91
    s.hp = max(0, s.hp - dmg * scale)
    g.invulnerable = 1.13
    g.hit = 1
    g.shake = 0.43
    sound.play('hurt')
    if (infect && s.infection && (s.hard || random(s) < 0.31)) {
      if (!s.poison) g.notice('感染した　血清で治療できる', 3.1)
      s.poison = min(100, s.poison + 7 + random(s) * 7)
    }
    if (source) {
      g.from = heading(p, source)
      g.pushed = 0.176
    }
  }
  function staggerMove(a, dx, dz, r) {
    if (!blocked(s, a.x + dx, a.z + dz, r)) {
      a.x += dx
      a.z += dz
      return true
    }
    if (abs(dx) > 0.0001 && !blocked(s, a.x + dx, a.z, r)) {
      a.x += dx
      return true
    }
    if (abs(dz) > 0.0001 && !blocked(s, a.x, a.z + dz, r)) {
      a.z += dz
      return true
    }
    return false
  }
  // Pathfinding runs on a coarse outdoor grid. Aim through the doorway in
  // two stages so that a pursuer on the wrong side doesn't walk into a wall.
  function approach(a, target) {
    const f = g.inside
    if (!f || under() || dist(p, target) > 1.05 || interior(a) === f)
      return target
    const u = (a.x - f.x) * f.c - (a.z - f.z) * f.s,
      v = (a.x - f.x) * f.s + (a.z - f.z) * f.c
    const z = abs(u) > 0.46 || v > 1.78 ? 1.21 : -0.53
    if (abs(u) < 0.45 && v < 0.5 && v >= 0) a.route = null
    return { x: f.x + f.s * z, z: f.z + f.c * z }
  }
  function pursue(a, target, speed, dt) {
    target = approach(a, target)
    const r = size(a),
      d = dist(a, target)
    if (d < 0.12) {
      a.speed = 0
      return
    }
    let dir = heading(target, a)
    const straight = dir
    if (a.route?.length) {
      if (dist(a, a.route[0]) < 0.46) a.route.shift()
      if (a.route.length) dir = heading(a.route[0], a)
    }
    let dx = sin(dir),
      dz = cos(dir)
    const ahead = min(0.63, d)
    if (blocked(s, a.x + dx * ahead, a.z + dz * ahead, r)) {
      if (a.hunt > 0 && a.nextTurn <= s.time && routeWait <= 0 && !under()) {
        a.nextTurn = s.time + 1.72
        routeWait = 0.19
        const route = path(a, target, 172, null, true)
        a.route = route.length ? route : null
      }
      for (const bias of [0.64, -0.64, 1.16, -1.16, 1.64, -1.64, 2.06, -2.06]) {
        const tryDir = straight + bias * (a.id % 2 ? -1 : 1)
        if (
          !blocked(s, a.x + sin(tryDir) * ahead, a.z + cos(tryDir) * ahead, r)
        ) {
          dir = tryDir
          dx = sin(dir)
          dz = cos(dir)
          break
        }
      }
    }
    let sx = 0,
      sz = 0
    for (const b of s.enemies) {
      if (b === a || b.hp <= 0 || abs(b.x - a.x) > 1.4 || abs(b.z - a.z) > 1.4)
        continue
      const l = dist(b, a),
        touch = r + size(b) + 0.1
      if (l < touch && l > 0.0001) {
        const w = ((touch - l) / l) * 2.5
        sx += (a.x - b.x) * w
        sz += (a.z - b.z) * w
      }
    }
    a.yaw += angle(dir - a.yaw) * min(1, dt * 6)
    a.speed = speed
    if (!staggerMove(a, (dx * speed + sx) * dt, (dz * speed + sz) * dt, r)) {
      a.speed = 0
      a.route = null
      if (a.hunt <= 0) phase(a, 'idle', 1)
    }
  }
  function detect(a, d) {
    if (a.type === 'keeper') return true
    if (!s.hard && nightStory(s) && s.time < 18 && d > 4.2 && !a.hunt)
      return false
    const near = s.torch && s.light > 0 ? 15 : s.minute < 1170 ? 11 : 7
    if (d > near || (d > 3.1 && abs(angle(heading(p, a) - a.yaw)) > 1.29))
      return false
    if (abs(p.y - a.y) > d * 0.68 + 1.55) return false
    return unobstructed(s, a, p)
  }
  function tell(a, d) {
    if (a.alert > s.time || d > 15) return
    if (a.type === 'screamer' && (s.cooldowns.scream || 0) < s.time) {
      s.cooldowns.scream = s.time + (s.hard ? 6 : 14)
      a.alert = s.time + 17
      phase(a, 'howl', 2.9)
      sound.play('screamer')
      g.notice('呼び女が叫んだ　群れが集まる', 2.5)
      noise(a, 32)
      add(s.hard ? 3 : 2, p, 'runner', 14, 23, true, a.wave)
    }
  }
  function keeper(a, d, dt) {
    if (a.weak) {
      a.yaw += angle(heading(p, a) - a.yaw) * min(1, dt * 1.6)
      return true
    }
    if (a.skill === 'charge' && a.rush > 0) {
      a.rush -= dt
      const x = a.x + sin(a.yaw) * dt * 6,
        z = a.z + cos(a.yaw) * dt * 6
      if (blocked(s, x, z, size(a))) {
        a.weak = true
        a.weakTime = 2.82
        a.rush = 0
        phase(a, 'stun', 2.82)
        sound.play('crush')
        g.shake = 0.36
      } else {
        a.speed = 6
        a.x = x
        a.z = z
        if (d < 1.55) attackPlayer(29, a)
      }
      return true
    }
    if (a.phase === 'howl' && a.progress >= 1) {
      if (a.skill === 'charge') {
        a.rush = 1.53
        phase(a, 'chase')
        return true
      }
      if (a.skill === 'quake') {
        g.shake = 0.31
        for (let i = 0; i < 7; i++)
          s.rocks.push({
            ...offset(p, i === 0 ? 0 : 1.78 + random(s) * 4, random(s) * 6.28),
            after: 1.46 + 0.143 * i,
          })
        sound.play('thunder', 0.63)
      }
      if (a.skill === 'summon') add(2, p, 'crawler', 3.7, 7.85, true, a.wave)
      a.skill = null
    }
    if (
      a.phase !== 'attack' &&
      a.phase !== 'howl' &&
      a.again < s.time &&
      d < 16
    ) {
      a.pattern = ((a.pattern || 0) + 1) % 3
      a.skill = ['summon', 'charge', 'quake'][a.pattern]
      a.again = s.time + (a.hp < a.maxHp * 0.5 ? 6.6 : 8.6)
      a.yaw = heading(p, a)
      phase(a, 'howl', 1.7)
      sound.play('keeper', 0.92)
      g.notice(
        [
          '窯守が仲間を呼んだ',
          '突進が来る　横にかわせ',
          under()
            ? '天井が崩れる　赤い輪から離れろ'
            : '瓦礫が降る　赤い輪から離れろ',
        ][a.pattern],
        1.67,
      )
      if (a.pattern === 0) g.flicker = 0.89
      return true
    }
    return false
  }
  function step(a, dt, check) {
    const d = dist(a, p),
      boss = a.type === 'keeper'
    if (boss) {
      a.weakTime -= dt
      a.weak = a.weakTime > 0
    }
    a.hit = max(0, a.hit - dt * 4.5)
    const before = a.progress
    a.progress = min(1, a.progress + dt / a.span)
    if (abs(a.dx) + abs(a.dz) > 0.05) {
      staggerMove(a, a.dx * dt, a.dz * dt, size(a))
      const k = Math.exp(-6 * dt)
      a.dx *= k
      a.dz *= k
    }
    if (a.hp <= 0) {
      if (a.phase === 'fall' && a.progress === 1)
        phase(a, 'dead', boss ? 30 : 6.3)
      return
    }
    if (a.phase === 'stun' || a.phase === 'rise' || a.phase === 'knock') {
      if (a.progress < 1) return
      phase(a, 'idle', 0.22)
    }
    if (boss && keeper(a, d, dt)) return
    if (a.phase === 'howl') {
      if (a.progress < 1) return
      phase(a, 'idle', 0.36)
    }
    const stats = mutants[a.type],
      reach = stats[4] + (s.riding && s.riding !== 'bike' ? 1.28 : 0)
    if (a.phase === 'attack') {
      if (before < 0.6 && a.progress >= 0.6) {
        const b = s.barricades.find(
          (v) => !under() && v.hp > 0 && dist(v, a) < 1.48,
        )
        if (b) {
          b.hp -= stats[3]
          sound.play('knock', 0.8, 0, 0.69)
          if (b.hp <= 0) {
            sound.play('crush')
            g.notice('戸口が破られた！', 2.78)
            g.fx.spray(b.x, b.y + 1, b.z, 0, 1, 'wood', 18)
            g.waiting = 0
          }
        } else if (
          d <= reach + 0.18 &&
          abs(p.y - a.y) < 1.52 &&
          abs(angle(heading(p, a) - a.yaw)) < (boss ? 1.95 : 1.28) &&
          unobstructed(s, a, p)
        )
          attackPlayer(stats[3], a)
      }
      if (a.progress >= 1) {
        phase(a, 'idle', 0.15)
        a.recover = s.time + (boss ? 0.84 : 0.48)
      }
      return
    }
    const lured = a.lured > s.time && d > 0.69
    if (check && !lured) {
      a.sees = detect(a, d)
      if (a.sees) a.hunt = 7.7
    }
    if (lured && s.lure && dist(a, s.lure) < 1.19) {
      phase(a, 'idle', 0.5)
      a.hunt = 0.41
      return
    }
    a.hunt = max(0, a.hunt - dt)
    if (!lured && (a.sees || boss || a.wave || d < 1.46)) {
      a.target = pos(p)
      a.hunt = max(a.hunt, 2.5)
      if (d < 12) tell(a, d)
      if (a.phase === 'howl') return
    }
    const barrier =
      !under() &&
      a.hunt > 0 &&
      s.barricades.find((b) => b.hp > 0 && dist(a, b) < 1.24)
    if (
      !lured &&
      (barrier ||
        (d < reach - 0.09 && abs(a.y - p.y) < 1.45 && unobstructed(s, a, p)))
    ) {
      a.yaw = heading(barrier || p, a)
      a.speed = 0
      if (!(a.recover > s.time)) {
        phase(a, 'attack', stats[5])
        if (boss) sound.pulse(121, 0.52, 0.58)
      }
      return
    }
    if (a.hunt > 0 && a.target) {
      if (dist(a, a.target) < 0.34) {
        a.hunt = 0
        phase(a, 'idle', 0.8)
        return
      }
      if (a.phase !== 'chase') phase(a, 'chase')
      const wade =
        under() || a.type === 'drowned' || !fordDepth(a.x, a.z) ? 1 : 0.58
      pursue(
        a,
        a.target,
        stats[2] * wade * (s.hard ? 1.16 : 1) * (1 + ((a.id % 9) - 4) * 0.027),
        dt,
      )
    } else {
      if (a.phase === 'chase' || a.progress >= 1) {
        if (a.phase === 'walk') phase(a, 'idle', 1.5 + random(s) * 3.47)
        else {
          phase(a, 'walk', 1.6 + random(s) * 2.6)
          a.target = offset(a, 4.71, a.yaw + PI + random(s) * 3.5 - 1.75)
        }
      }
      if (a.phase === 'walk' && a.target) pursue(a, a.target, 0.39, dt)
    }
  }
  function resupply(goods) {
    // Put the next wave's resources within reach even inside a barricade.
    s.drops.push({ id: s.next++, ...pos(p), goods, cache: true })
    g.notice('補給箱が届いた　足元を調べよう', 3)
  }
  function challenge() {
    if (s.mode === 'purge') {
      if (s.activeWave) {
        if (!s.enemies.some((a) => a.hp > 0 && a.wave)) {
          s.cleared.push(s.activeWave)
          s.activeWave = null
          s.target = purgeSites.find((k) => !s.cleared.includes(k))
          if (s.cleared.length === purgeSites.length) s.flags.secure = true
          else {
            resupply({ kit: 1, shells: 7, rounds: 6, serum: 1 })
            g.notice('一帯を制圧した　足元に補給箱が届いた', 3.4)
          }
        }
        return
      }
      const site = purgeSites.find(
        (k) => !s.cleared.includes(k) && dist(p, sites[k]) < 13,
      )
      if (site) {
        s.activeWave = site
        s.wave++
        for (const a of s.enemies)
          if (a.hp > 0 && dist(p, a) < 18) {
            a.wave = site
            a.target = pos(p)
            a.hunt = 99
          }
        if (s.wave === 5) add(1, p, 'keeper', 5, 10, true, site)
        add(5 + s.wave * 2, p, null, 6, 14, true, site)
        g.notice(sites[site].name + '　群れを一掃する', 3.5)
      }
      return
    }
    if (s.activeWave && !s.enemies.some((a) => a.hp > 0 && a.wave)) {
      s.activeWave = null
      s.waveAt = s.time + 12
      if (s.mode === 'siege' && s.wave >= 8) {
        s.flags.secure = true
        return
      }
      resupply({
        kit: 1,
        shells: 6,
        rounds: 5,
        wood: 2,
        ...(s.wave % 3 === 0 ? { serum: 1 } : {}),
      })
      g.notice('第' + s.wave + '波を撃退　補給物資が届いた', 3)
    }
    if (!s.activeWave && s.time >= s.waveAt) {
      s.activeWave = 'wave'
      s.wave++
      const at = s.mode === 'siege' ? sites.home : p
      if (s.wave % 8 === 0) add(1, at, 'keeper', 7, 12, true, 'wave')
      add(
        min(3 + 2 * s.wave, 28),
        at,
        s.wave < 2 ? 'walker' : null,
        7,
        16,
        true,
        'wave',
      )
      g.notice('第' + s.wave + '波　襲撃', 2)
      sound.play('swarm', 0.87)
    }
  }
  function update(dt) {
    routeWait -= dt
    sightClock -= dt
    stepClock -= dt
    const check = sightClock <= 0
    if (check) sightClock = 0.18
    if (!nightStory(s)) challenge()
    s.rocks ??= []
    for (const o of s.rocks) {
      if ((o.after -= dt) > 0) continue
      if (dist(p, o) < 1.15) attackPlayer(15, o, false)
      sound.play('crush', 0.34)
      g.fx.spray(o.x, under() ? 0.14 : above(o), o.z, 0, 0, 'wood', 8)
    }
    if (s.rocks.length) s.rocks = s.rocks.filter((o) => o.after > 0)
    let nearest = null,
      threat = 0
    if (s.lure && s.lure.until <= s.time) s.lure = null
    for (const a of s.enemies) {
      step(a, dt, check)
      if (a.speed > 0 || a.hp <= 0 || a.phase === 'stun')
        a.y = under() ? 0 : above(a)
      if (a.hp <= 0) continue
      const d = dist(a, p)
      if (!nearest || d < nearest.d)
        nearest = { d, type: a.type, pan: -Math.sin(heading(p, a) - g.yaw), a }
      if (a.hunt > 0 || d < 3) threat += clamp(1 - d / 17) * 0.35
    }
    g.nearest = nearest
    g.threat = clamp(threat)
    if (stepClock > 0) return
    stepClock = 0.4
    // Cap random drops without removing the permanent stashes.
    if (s.drops.length > 96) {
      const old = new Set(
        s.drops.filter((q) => q.cache).slice(0, s.drops.length - 96),
      )
      s.drops = s.drops.filter((q) => !old.has(q))
    }
    s.enemies = s.enemies.filter((a) => {
      if (a.phase === 'dead' && a.progress === 1) return false
      if (a.wave && a.hp > 0) {
        if ((a.stuckAt || 0) < s.time) {
          const distance = dist(a, p)
          const b = barrierAt(s, g.inside)
          const stalled =
            a.last &&
            dist(a.last, a) < 1.2 &&
            !(a.lured > s.time) &&
            !a.weak &&
            a.phase !== 'attack'
          if (
            !under() &&
            (distance > 42 ||
              (stalled &&
                (!unobstructed(s, a, p, 1.08, b) ||
                  distance > mutants[a.type][4] + 0.64)))
          ) {
            // When a lane is cut off, re-enter from beyond the player’s
            // sight line. The wooden shutters are penetrable from inside.
            const front = g.inside
              ? {
                  x: g.inside.x + g.inside.s * 1.7,
                  z: g.inside.z + g.inside.c * 1.7,
                }
              : p
            const q = nearPoint(
              front,
              (q) =>
                !interior(q) && free(q, size(a)) && unobstructed(s, q, front),
              8.3,
              18,
              random(s) * PI * 2,
              0.94,
            )
            if (q)
              Object.assign(a, q, {
                y: above(q),
                hunt: 99,
                target: pos(p),
                route: null,
              })
          }
          a.last = pos(a)
          a.stuckAt = s.time + 7.4
        }
        return true
      }
      return under() || dist(p, a) < 78
    })
    if (!s.flags.broken && nightStory(s) && !under() && spawnAt < s.time) {
      const desired = Math.round(
        (s.minute >= 1740
          ? 8
          : s.minute >= 1680
            ? 16
            : s.minute >= 1440
              ? 15
              : s.minute >= 1260
                ? 14
                : 10) * s.pressure,
      )
      if (s.enemies.length < desired)
        add(min(3, desired - s.enemies.length), p, null, 19, 46, false)
      spawnAt = s.time + 1.67
    }
  }
  return { update, noise, add, hurt, attackPlayer, free }
}
