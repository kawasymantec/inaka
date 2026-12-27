import { camera, scene, T } from '../engine.js'
import { collides } from '../collision.js'
import { footLevel } from '../wading.js'
import { makeControls } from './controls.js'
import { habitat, seen } from './field.js'
import { makeNet, insectPool } from './model.js'
import { collect, species } from './record.js'
import { reachable } from './range.js'

const { sin, cos, min, max, hypot, exp } = Math
const cycle = 0.69,
  contact = 0.174

export function createBugHunt({
  player,
  hero,
  save,
  sound,
  persist,
  exit,
  release,
}) {
  const world = new T.Group(),
    handle = new T.Group()
  const focus = new T.Vector3(),
    previous = new T.Vector3(),
    sight = new T.Vector3()
  const model = insectPool(),
    rest = new Map(),
    slots = [],
    specimens = []
  let find,
    net,
    ui,
    before,
    spots = [],
    elapsed = 0,
    lastX,
    lastZ,
    walk = 0,
    clock = 0,
    news = 0
  let exhibit = null,
    hit = null,
    target = null,
    age = cycle,
    pending = null
  function equip() {
    if (before) return
    find ??= habitat()
    net ??= makeNet(handle)
    before = {
      position: camera.position.clone(),
      rotation: camera.rotation.clone(),
      visible: hero.g.visible,
    }
    previous.copy(player)
    lastX = Infinity
    age = cycle
    target = pending = hit = exhibit = null
    news = walk = 0
    hero.g.visible = false
    scene.add(world, handle)
    ui = makeControls({ swing, exit, book: save.bugs, release })
    document.body.append(ui.root)
    sound.hit(1070, 0.17, 0.13)
    refresh()
  }
  function holster() {
    if (!before) return
    ui.remove()
    if (pending) pending.pending = false
    if (exhibit) exhibit.o.visible = false
    scene.remove(world, handle)
    hero.g.visible = before.visible
    camera.position.copy(before.position)
    camera.rotation.copy(before.rotation)
    camera.updateMatrixWorld()
    before = null
  }
  function announce(title, info = '') {
    news = info ? 2.45 : 1.3
    ui.announce(title, info)
  }
  function refresh() {
    lastX = player.x
    lastZ = player.z
    for (const [key, until] of rest) if (until <= elapsed) rest.delete(key)
    const active = new Set()
    spots = []
    const sites = find(player)
      .filter((site) => !rest.has(site.key))
      .slice(0, 9)
    const keep = new Set(sites.map((site) => site.key))
    for (const site of sites) {
      let item = slots.find((b) => b.key === site.key && b.o.visible && !b.away)
      if (!item) {
        item = slots.find(
          (b) => b.kind === site.kind && !active.has(b) && !keep.has(b.key),
        )
        if (!item) {
          item = { ...model(site.kind), kind: site.kind }
          slots.push(item)
          world.add(item.o)
        }
        const kind = species[site.kind]
        const mm = kind.min + Math.round((kind.max - kind.min) * Math.random())
        Object.assign(item, site, { mm, away: 0 })
        // A modest enlargement of the live silhouette keeps 5 cm insects
        // discernible in grass at phone resolution. The guide uses real mm.
        item.o.scale.setScalar(mm * 0.001 * (site.kind < 2 ? 1.62 : 1.76))
      }
      active.add(item)
      spots.push(item)
    }
    for (const b of slots) {
      b.o.visible = active.has(b)
      if (!b.o.visible) b.key = null
    }
  }
  function move(b, dt) {
    const { x, y, z, seed, kind, o } = b
    if (!o.visible) return
    if (b.away > 0) {
      b.away += dt
      const u = b.away
      o.position.x += dt * 2.1 * sin(seed)
      o.position.y += dt * (2.5 + 1.1 * u)
      o.position.z += dt * 2.1 * cos(seed)
      if (u > 0.85) o.visible = false
      b.flap(3 * clock)
      return
    }
    if (kind >= 2) {
      o.position.set(x, y + 0.009 * sin(1.31 * clock + seed), z)
      o.rotation.set(
        Math.PI / 2,
        b.angle,
        0.08 * sin(seed + clock * 0.71),
        'YXZ',
      )
    } else {
      const t = clock + seed
      const drift =
        kind === 1 ? 0.176 * sin(1.48 * t) ** 7 : 0.34 * sin(1.3 * t)
      const u = x + drift,
        v = z + (kind === 1 ? 0.097 : 0.173) * cos(t * 1.9)
      const dy = (kind === 1 ? 0.055 : 0.087) * sin(2.4 * t)
      if (
        collides(u, v, 0.035, true, y + dy) ||
        footLevel(u, v) > y + dy - 0.08
      )
        o.position.set(x, y, z)
      else o.position.set(u, y + dy, v)
      o.rotation.set(
        -0.23 + 0.24 * cos(t * 3.5),
        seed + 0.85 * cos(2.24 * t),
        0.33 * sin(2.15 * t),
      )
    }
    b.flap(clock + seed)
  }
  function flee(b) {
    b.away = 0.001
    rest.set(b.key, elapsed + 8)
  }
  function swing() {
    if (!before || ui.open || age < cycle || exhibit) return false
    age = 0
    news = 0
    pending = hit
    if (pending) pending.pending = true
    sound.hit(1440, 0.38, 0.28)
    return true
  }
  function strike() {
    const b = pending
    pending = null
    if (b) b.pending = false
    if (
      !b ||
      !b.o.visible ||
      b.away ||
      camera.position.distanceTo(b.o.position) > 2.52
    ) {
      if (
        target &&
        target.o.visible &&
        !target.away &&
        camera.position.distanceTo(target.o.position) < 2.58
      ) {
        flee(target)
        announce('逃げられた！')
      } else announce('もう少し近づこう')
      return
    }
    b.o.visible = false
    rest.set(b.key, elapsed + 42)
    exhibit = specimens[b.kind] ??= model(b.kind)
    exhibit.o.visible = true
    handle.add(exhibit.o)
    const { fresh, complete, record, yen } = collect(save, b.kind, b.mm)
    persist()
    const msg = complete
      ? '全４種を採集！'
      : fresh
        ? '図鑑に登録'
        : record
          ? '最大記録を更新'
          : '採集　' + save.bugs[species[b.kind].id].count + ' 匹'
    announce(
      species[b.kind].name + '　' + b.mm + ' mm',
      msg + (yen ? '　＋' + yen + '円' : ''),
    )
    sound.chime(fresh ? 1.07 : 0.81)
  }
  function step(dt, t) {
    if (!before || ui.open) return
    elapsed += dt
    clock = t
    const pace =
      hypot(previous.x - player.x, previous.z - player.z) / max(0.0001, dt)
    walk += (min(1, pace * 0.59) - walk) * (1 - exp(-dt * 7))
    previous.copy(player)
    news -= dt
    const last = age
    age = min(cycle, age + dt)
    if (last < contact && age >= contact) strike()
    if (
      !pending &&
      (hypot(player.x - lastX, player.z - lastZ) > 2.1 || floorTick(dt))
    )
      refresh()
    for (const b of spots) {
      move(b, dt)
      if (!b.o.visible || b.away || b.pending) continue
      const d = hypot(player.x - b.o.position.x, player.z - b.o.position.z)
      if ((pace > 2.01 && d < 3.6) || (b.kind < 2 && d < 0.86)) {
        flee(b)
        if (news <= 0) announce('そっと歩いて近づこう')
      }
    }
  }
  function floorTick(dt) {
    return Math.floor(elapsed / 2) !== Math.floor((elapsed - dt) / 2)
  }
  function frame(yaw, pitch) {
    if (!before) return player
    camera.position.copy(player)
    camera.position.y +=
      (hero.young ? 1.43 : 1.35) + walk * 0.013 * sin(clock * 10)
    camera.rotation.set(-pitch, yaw, 0, 'YXZ')
    camera.updateMatrixWorld()
    hero.g.visible = false
    const wave =
      age < contact
        ? T.MathUtils.smoothstep(age, 0, contact)
        : 1 - T.MathUtils.smoothstep(age, contact, cycle)
    handle.position.copy(camera.position)
    handle.quaternion.copy(camera.quaternion)
    net(clock, wave, walk * sin(9 * clock), camera.aspect)
    if (exhibit) {
      if (news > 0) {
        // Turn the spread wings towards Haru for the field notebook.
        const v =
          T.MathUtils.smoothstep(2.45 - news, 0, 0.41) *
          T.MathUtils.smoothstep(news, 0, 0.26)
        exhibit.o.position.set(0, 0.011 + 0.006 * sin(clock * 3), -0.414)
        exhibit.o.rotation.set(
          Math.PI / 2 - 0.15 + 0.13 * sin(clock * 3),
          0.2 * cos(clock * 2),
          0.16,
        )
        exhibit.o.scale.setScalar(v * Math.min(0.163, 0.221 * camera.aspect))
        exhibit.flap(clock, true)
        ui.update('虫図鑑で採集記録を見よう', '', null, false, true, true, true)
        return player
      }
      exhibit.o.visible = false
      exhibit = null
    }
    if (ui.open) return player
    const eye = camera.position
    camera.getWorldDirection(sight)
    hit = target = null
    let best = Infinity,
      distance,
      visible = false
    for (const b of spots) {
      if (!b.o.visible || b.away) continue
      const p = b.o.position
      const d = focus.subVectors(p, eye).length()
      const dot = sight.dot(focus) / d
      const error = Math.sqrt(max(0, 1 - dot * dot))
      focus.copy(p).project(camera)
      const inView =
        dot > 0 && Math.abs(focus.x) < 0.8 && Math.abs(focus.y) < 0.66
      const ok = reachable(d, dot, error)
      const score = ok ? error : inView ? d + 1 + 5 * error : d + 23
      if (score >= best || !seen(eye, p, d)) continue
      best = score
      distance = d
      target = b
      visible = inView
      hit = ok ? b : null
    }
    let hint = '川辺や草むら、木の幹を探そう',
      lock = '',
      where = null
    if (target) {
      focus.copy(target.o.position).project(camera)
      if (visible) {
        lock = species[target.kind].name + '　' + distance.toFixed(1) + ' m'
        if (news <= 0) where = focus
        hint = hit
          ? '今だ、網を振ろう！'
          : distance > 2.25
            ? 'そっと歩いて近づこう'
            : '虫を中央の輪に合わせよう'
      } else {
        const p = target.o.position
        const side = cos(yaw) * (p.x - eye.x) - sin(yaw) * (p.z - eye.z)
        const way = side < 0 ? '左へ' : '右へ'
        hint =
          (Math.abs(focus.y) > 0.66 && focus.z < 1 && Math.abs(focus.x) < 0.8
            ? focus.y > 0
              ? '上へ'
              : '下へ'
            : way) +
          '　近くに虫がいる　' +
          Math.ceil(distance) +
          ' m'
      }
    }
    ui.update(hint, lock, where, !!hit, age < cycle, news > 0)
    return player
  }
  return { equip, holster, step, frame, swing }
}
