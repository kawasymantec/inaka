import * as T from 'three'
import { footLevel, fordDepth, riverStep, riverPace } from '../wading.js'
import { isolateFragile, updateFragile } from '../shatter.js'
import * as audio from '../sound.js'
import { spot, floor } from '../haruHome/plot.js'
import { group, box, bake, cachedPhoto } from '../engine.js'
import { createInfected } from './infected.js'
import { createArms, makeProp, disposeArmsProps } from './arms.js'
import { createKiln } from './kiln.js'
import { createSoundscape } from './soundscape.js'
import { atlas } from './atlas.js'
import { controls } from './input.js'
import { createHorde, monster, phase, unobstructed } from './horde.js'
import { combat } from './combat.js'
import { createTransport } from './transport.js'
import { allies } from './allies.js'
import { createScenery } from './scenery.js'
import { cinema } from './cinema.js'
import { nightView } from './look.js'
import { campaign } from './campaign.js'
import { createHUD } from './hud.js'
import {
  buildSites,
  populate,
  blocked,
  nearPoint,
  offset,
  above,
  barrierAt,
  interior,
} from './places.js'
import {
  createNight,
  loadNight,
  saveNight,
  record,
  random,
  ending,
} from './ledger.js'
import { dist, pos, clamp, nightStory, guns } from './records.js'
import './night.css'
const { cos, sin, min, max, hypot, PI } = Math
function storeActor(o) {
  const parent = o.parent,
    visible = o.visible,
    r = o.quaternion.clone(),
    p = o.position.clone(),
    scale = o.scale.clone()
  return () => {
    if (parent && o.parent !== parent) parent.add(o)
    o.visible = visible
    o.position.copy(p)
    o.quaternion.copy(r)
    o.scale.copy(scale)
  }
}
function parcel(fx) {
  const a = spot(-0.36, -3.29),
    node = group(fx.root, a.x, floor.y + 0.009, a.z, a.yaw)
  const paper = 0xb69669
  box(node, paper, 0, 0.012, 0, 0.31, 0.021, 0.355)
  for (const d of [-1, 1]) {
    box(node, 0xc2a47d, d * 0.152, 0.091, 0, 0.014, 0.161, 0.36)
    box(node, 0xb79667, 0, 0.091, d * 0.172, 0.31, 0.161, 0.014)
    box(node, 0xbf9f77, d * 0.212, 0.202, 0, 0.133, 0.013, 0.351).rotation.z =
      d * 0.457
    box(node, 0xc3a580, 0, 0.191, d * 0.226, 0.31, 0.013, 0.119).rotation.x =
      -d * 0.32
  }
  box(node, 0xe9ddc9, 0, 0.087, 0, 0.29, 0.147, 0.32)
  const mesh = bake(node)
  const o = makeProp('bell')
  o.position.set(-0.02, 0.211, 0.089)
  o.rotation.x = PI / 2
  node.userData.bell = o
  node.add(o)
  node.visible = false
  node.userData.geo = mesh.geometry
  return node
}
export function createEpisode(host) {
  const { scene, camera, hero, car, bicycle, actors, hidden } = host
  const root = document.createElement('div')
  root.id = 'dead-night'
  document.body.append(root)
  const sites = buildSites(),
    sound = createSoundscape(),
    player = hero.g.position
  const actorsRoot = new T.Group()
  let run = null,
    done = false
  const restore = [
    ...new Set(
      [
        hero.g,
        car,
        bicycle.model.g,
        ...hidden,
        ...actors.map((a) => a.g),
      ].filter(Boolean),
    ),
  ].map(storeActor)
  for (const o of hidden) if (o) o.visible = false
  const oldFlat = hero.flatGround
  const restoreGlass = isolateFragile()
  scene.add(actorsRoot)
  const art = createInfected(actorsRoot, {
    ground: (x, z) => (hero.flatGround ? 0 : footLevel(x, z)),
  })
  const arms = createArms(hero, camera, scene)
  const ready = art.ready.catch((e) =>
    console.warn('衣装を読み込めませんでした', e),
  )
  const release = () => {
    if (!run) return
    run.dispose?.()
    run = null
  }
  function dispose() {
    if (done) return
    done = true
    release()
    restoreGlass()
    sound.dispose()
    arms.dispose()
    art.dispose()
    disposeArmsProps()
    actorsRoot.removeFromParent()
    hero.flatGround = oldFlat
    for (const apply of restore) apply()
    car.rig.ground()
    bicycle.model.park()
    root.remove()
  }
  function exit() {
    dispose()
    host.leave()
  }
  function start(mode = 'title', opts = {}, skip = false) {
    const loaded = mode === 'continue' ? loadNight() : null
    if (mode === 'continue' && !loaded) return
    release()
    const title = mode === 'title'
    const s = loaded || createNight(title ? 'story' : mode, opts)
    if (!loaded) populate(s, sites)
    const g = (run = {
      ...host,
      s,
      sites,
      title,
      art,
      arms,
      sound,
      root,
      p: player,
      actorsRoot,
      exit,
      start,
      clock: 0,
      hit: 0,
      shake: 0,
      from: 0,
      pushed: 0,
      invulnerable: 2.67,
      walking: 0,
      flash: 0,
      sealFlash: 0,
      kick: 0,
      face: null,
      aim: false,
      hideHands: false,
      marker: 0,
      lightning: 0,
      waiting: 0,
      loud: 0,
      threat: 0,
      flicker: 0,
      yaw: s.player.yaw,
      pitch: s.player.pitch,
      region: 'local',
      menuId: null,
      inside: null,
      panel: '',
      movieName: '',
      say(who, text, t = 3.7) {
        g.subtitle = { who, text, t }
      },
      notice(text, t = 2.49) {
        g.toast = { text, t }
      },
      knock(place, n) {
        g.knocks = { place, n, t: 0 }
      },
      show(kind, arg) {
        g.ui.open(kind, arg)
      },
      close() {
        g.ui.close()
      },
      look(a, b) {
        g.yaw += a
        g.pitch = clamp(
          g.pitch + b,
          g.aim ? -0.96 : -0.64,
          g.aim ? 1.06 : 1.025,
        )
      },
      canBoard(f) {
        return (
          f &&
          (f.home || f.id !== undefined) &&
          dist(f, player) < 4.3 &&
          s.zone === 'village' &&
          !s.riding
        )
      },
      canTravel() {
        if (g.inside && barrierAt(s, g.inside)) return false
        if (
          s.zone !== 'village' ||
          s.mode === 'siege' ||
          s.activeWave ||
          s.fight ||
          s.time < (s.cooldowns.leave || 0) ||
          (s.riding && s.cars.find((v) => v.id === s.riding)?.hp <= 0)
        )
          return false
        return !s.enemies.some(
          (a) =>
            a.hp > 0 &&
            a.hunt > 0 &&
            dist(a, player) < (a.lured > s.time ? 1.6 : 4.5) &&
            unobstructed(s, a, player),
        )
      },
      divert() {
        if (!s.pack.cracker) {
          g.notice('花火を持っていない')
          return false
        }
        if (s.zone === 'kiln' || g.inside) {
          g.notice('花火は屋外で使う')
          return false
        }
        s.pack.cracker--
        const q = offset(player, 24, g.yaw)
        s.firework = s.time + 5.88
        s.spark = q
        g.horde.noise(q, 77, 12)
        sound.play('shotgun', 0.8)
        g.notice('花火の方へ群れが動いた')
        return true
      },
    })
    sound.pause(false)
    g.horde = createHorde(g)
    g.combat = combat(g)
    g.transport = createTransport(g)
    g.allies = allies(g)
    g.fx = createScenery(g)
    g.parcel = parcel(g.fx)
    g.film = cinema(g)
    g.movie = g.film.live
    g.view = nightView(g)
    g.campaign = campaign(g)
    g.smash = g.campaign.smash
    g.guide = g.campaign.guide
    g.map = atlas(g)
    let savedAt = 0,
      headless = false,
      drawn = false,
      endingNow = false
    function save() {
      if (title || g.movieName || endingNow || ending(s)) return
      s.player = { ...pos(player), yaw: g.yaw, pitch: g.pitch }
      const ok = saveNight(s)
      savedAt = s.time
      if (!ok && !headless) {
        headless = true
        g.notice('端末に途中経過を保存できません', 3.5)
      }
      return ok
    }
    g.save = save
    function finish(outcome) {
      if (endingNow) return
      endingNow = true
      const end = () => {
        if (done || g !== run) return
        saveNight(null)
        record(s, outcome)
        g.show('end', { outcome })
      }
      if (['turned', 'lost', 'late'].includes(outcome)) {
        if (outcome !== 'lost' && s.zone === 'kiln') changeZone('village')
        g.movie(outcome, end)
      } else end()
    }
    g.finish = finish
    function warp(q, yaw, pitch = 0.149) {
      g.combat.clear()
      const y = s.zone === 'kiln' ? 0 : above(q)
      player.set(q.x, y, q.z)
      s.player = { ...pos(q), yaw, pitch }
      g.yaw = yaw
      g.pitch = pitch
      g.aim = false
      g.face = null
      hero.g.rotation.set(0, yaw, 0)
      hero.g.visible = !s.riding || s.riding === 'bike'
      hero.motion.reset()
      hero.motion.update(0.018, 0, null, false)
      g.invulnerable = 1.16
      g.inside = hero.flatGround ? null : interior(player)
      g.view.reset()
      g.transport.place()
      camera.updateMatrixWorld()
    }
    g.warp = warp
    function changeZone(id, init = false) {
      const under = id === 'kiln'
      g.combat.clear()
      if (!init) {
        s.enemies.length = 0
        s.rocks = []
        s.lure = null
        g.knocks = g.subtitle = g.toast = g.nearest = null
        g.threat = g.loud = 0
      }
      if (under && !g.kiln) {
        g.kiln = createKiln({ cachedPhoto })
        g.kiln.ready?.catch?.((e) =>
          console.warn('裏窯の素材を読み込めませんでした', e),
        )
      }
      s.zone = id
      hero.flatGround = under
      const dest = under ? g.kiln.scene : scene
      dest.add(actorsRoot, hero.g, g.fx.root)
      arms.setScene(dest)
      g.region = 'local'
      g.flicker = 0
      audio.cascade(Infinity, 0)
    }
    g.changeZone = changeZone
    g.ui = createHUD(g)
    g.input = controls(g, root)
    changeZone(s.zone, true)
    warp(s.player, s.player.yaw, s.player.pitch)
    const play = () => {
      const door = spot(0, 0)
      if (!loaded) {
        if (nightStory(s)) {
          for (const [x, z, n, kind] of [
            [0.1, 10, 1, 'walker'],
            [-4, 6, 0, 'walker'],
            [5, 7, 4, 'walker'],
          ]) {
            const a = monster(
              s,
              nearPoint(spot(x, z), (q) => g.horde.free(q), 0, 3) || spot(x, z),
              kind,
              n,
            )
            a.yaw = door.yaw + PI
            phase(a, 'idle', 6 + random(s) * 4)
          }
        }
        if (s.mode === 'siege') warp(spot(0.21, -1.41), door.yaw + PI)
        if (s.mode === 'purge') warp(sites.lane, -0.15, 0.178)
      }
      if (!loaded && nightStory(s)) {
        g.show('brief')
        g.notice('目の前の光る箱を調べよう', 3.47)
      }
      if (!loaded && !nightStory(s)) g.show('brief')
      if (loaded) {
        g.notice('中断した場所から再開', 2.36)
        g.invulnerable = 1.8
        if (s.flags.atDoor) g.show('trap')
      }
      save()
    }
    if (title) g.show('title')
    else if (!loaded && !skip && nightStory(s)) g.movie('intro', play)
    else play()
    function walk(dt, x, z, fast) {
      const under = s.zone === 'kiln'
      const running =
        fast && s.stamina > 1 && !g.aim && !g.combat.swinging && !g.exhausted
      const speed = (g.aim ? 1.31 : running ? 3.71 : 1.74) / max(1, hypot(x, z))
      const vx = (x * cos(g.yaw) + z * sin(g.yaw)) * speed,
        vz = (-x * sin(g.yaw) + z * cos(g.yaw)) * speed
      const pace = under ? 1 : riverPace(player, vx, vz, running)
      const oldx = player.x,
        oldz = player.z
      function move(dx, dz) {
        const ok = (x, z) => {
          if (blocked(s, x, z, 0.282)) return false
          if (!under && !riverStep(player, x, z, hero.motion.lift)) return false
          for (const a of s.enemies) {
            const r =
              a.type === 'keeper' ? 0.931 : a.type === 'brute' ? 0.63 : 0.49
            if (
              a.hp > 0 &&
              hypot(x - a.x, z - a.z) < r &&
              hypot(x - a.x, z - a.z) < dist(player, a)
            )
              return false
          }
          return true
        }
        if (ok(player.x + dx, player.z + dz)) {
          player.x += dx
          player.z += dz
        } else if (ok(player.x + dx, player.z)) player.x += dx
        else if (ok(player.x, player.z + dz)) player.z += dz
      }
      const locked = g.aim || guns.includes(s.weapon) || g.combat.swinging
      const face = locked ? (g.face ?? g.yaw) : null
      if (g.pushed > 0) move(sin(g.from) * dt * 2.39, cos(g.from) * dt * 2.39)
      hero.motion.move(dt, vx * pace, vz * pace, g.hit * 0.163, move, face)
      const events = hero.motion.update(dt, g.hit * 0.163, null, false)
      const lag = hypot(player.x - oldx, player.z - oldz) / dt
      g.walking = clamp(lag / 3.16)
      if (events.step || events.landing) {
        const wet = !under && fordDepth(player.x, player.z) > 0.02
        if (wet) audio.wade(running ? 1.32 : 0.83)
        else
          audio.footfall(
            running,
            false,
            under || !!g.inside,
            events.step?.side || 1,
            events.landing,
          )
        const soundRange = wet ? 11 : running ? 12 : 3.19
        g.horde.noise(
          player,
          s.minute >= 1380 && s.minute < 1655 && !under
            ? soundRange * 0.56
            : soundRange,
        )
      }
      if (running && lag > 1.7) {
        s.stamina = max(0, s.stamina - dt * 9.28)
        if (s.stamina <= 1) g.exhausted = true
      } else if (!g.combat.swinging) {
        s.stamina = min(100, s.stamina + (lag > 0.1 ? 10.6 : 17.5) * dt)
        if (s.stamina > 17) g.exhausted = false
      }
      g.inside = under ? null : interior(player)
    }
    function step(dt) {
      s.time += dt
      for (const [k, rate] of Object.entries({
        pushed: 1,
        invulnerable: 1,
        kick: 1.13,
        hit: 1.53,
        shake: 1.56,
        flash: 1,
        sealFlash: 1.6,
        marker: 1,
        lightning: 2.29,
        flicker: 1,
        loud: 0.66,
      }))
        if (g[k] > 0) g[k] = max(0, g[k] - dt * rate)
      const { x, z, fast, jump } = g.input.poll(dt)
      if (s.riding) {
        g.transport.update(dt, x, z, fast, jump)
        g.inside = null
      } else walk(dt, x, z, fast)
      Object.assign(s.player, {
        x: player.x,
        z: player.z,
        yaw: g.yaw,
        pitch: g.pitch,
      })
      g.combat.update(dt)
      if (!g.movieName) g.horde.update(dt)
      if (!g.movieName) g.allies.update(dt)
      if (!g.movieName) g.campaign.update(dt)
      if (s.zone !== 'kiln') updateFragile(dt)
      if (s.time - savedAt > 11) save()
    }
    function update(dt, paint = true) {
      if (done || g !== run) return
      if (g.panel && g.panel !== 'title' && drawn && !g.ui.dirty) return
      if (!g.panel || g.panel === 'title') g.clock += dt
      if (g.movieName) g.film.tick(dt)
      else if (!g.panel) {
        for (let n = dt; n > 1e-7 && !g.movieName && !g.panel; n -= 0.025)
          step(min(n, 0.025))
        sound.update(dt, s.zone === 'kiln', g.threat, s.hp, g.nearest)
      }
      if (g !== run) return
      if (paint) {
        g.view.draw(dt, title)
        g.ui.draw(dt)
        drawn = true
        g.ui.dirty = false
      }
    }
    g.update = update
    g.dispose = () => {
      g.input.dispose()
      g.combat.clear()
      g.transport.dispose()
      g.allies.dispose()
      g.view.dispose()
      g.parcel.userData.geo.dispose()
      g.fx.dispose()
      scene.add(actorsRoot, hero.g)
      arms.setScene(scene)
      g.kiln?.dispose()
      g.map.dispose()
      g.ui.dispose()
      hero.flatGround = false
      for (const a of actors) a.g.visible = false
    }
    return g
  }
  try {
    start()
  } catch (e) {
    dispose()
    throw e
  }
  return {
    ready,
    dispose,
    update: (dt) => run?.update(dt),
    save: () => run?.save(),
    get paused() {
      return !!run?.panel
    },
  }
}
