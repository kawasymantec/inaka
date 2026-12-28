import { T, scene, camera, ground } from '../engine.js'
import { deck, eyeHeight, huntSite } from './site.js'
import { clamp, createRound, ease, entryTime, points } from './rules.js'
import { createBoar } from './boar.js'
import { createBirds, undergrowth } from './hollow.js'
import { createViewModel } from './view.js'
import { instruments } from './instruments.js'

const { sin, cos, PI, atan, min, max } = Math
// One reusable set of scene resources. Re-entering the lookout never creates
// another WebGL context, texture atlas or set of cached shaders.
let stage
function lookout() {
  const root = new T.Group()
  return {
    root,
    wind: undergrowth(root),
    boar: createBoar(root),
    birds: createBirds(root),
    rifle: createViewModel(root),
  }
}

function foley(sound) {
  let last = 0,
    stamp = 0,
    step = 0
  return (r, ending) => {
    const t = r.time
    if (!ending) {
      for (const mark of [0.77, 1.02, 1.32]) {
        if (t >= mark && last < mark) {
          sound.hit(1620, 0.27, 0.18)
          sound.tone(1540, 0.18, 0.062, 2240)
        }
      }
      const n = Math.floor(r.animal.walk / 0.43)
      if (n > step) {
        sound.hit(470, 0.32, 0.14)
        step = n
      }
      if (r.animal.stop > 0.75 && Math.floor(t * 2) !== Math.floor(last * 2)) {
        sound.hit(180, 0.24, 0.17)
        sound.tone(114, 0.21, 0.052, 73)
      }
      last = t
    } else {
      const fired = r.outcome.reason === 'hit' || r.outcome.reason === 'miss'
      if (fired && !stamp) {
        sound.hit(3490, 0.31, 0.72)
        sound.hit(820, 0.61, 0.85)
        sound.tone(156, 0.32, 0.38, 51)
      }
      if (fired && stamp < 0.16 && ending >= 0.16) sound.hit(647, 0.75, 0.6)
      if (fired && stamp < 0.41 && ending >= 0.41) sound.hit(493, 0.84, 0.25)
      if (stamp < 0.65 && ending >= 0.65) sound.hit(285, 0.46, 0.26)
      if (
        !r.outcome.success &&
        Math.floor(ending * 6) > Math.floor(stamp * 6)
      ) {
        sound.hit(419, 0.25, 0.23 * clamp(1 - ending * 0.5))
        sound.hit(1760, 0.34, 0.14 * clamp(1 - ending * 0.5))
      }
      stamp = ending
    }
  }
}

// Both the visible crosshair and the hit test use the camera of the last
// displayed frame. An input during a slow frame cannot shoot the next pose.
export function openHunt({
  practice = false,
  exit,
  sound,
  finish,
  hero,
  draw,
  random = Math.random,
}) {
  const { root, boar, birds, rifle, wind } = (stage ??= lookout())
  const r = createRound(random),
    ui = instruments(practice),
    play = foley(sound)
  const controller = new AbortController(),
    keys = new Set(),
    fingers = new Set()
  const on = (target, type, callback) =>
    target.addEventListener(type, callback, { signal: controller.signal })
  const before = {
    position: camera.position.clone(),
    quaternion: camera.quaternion.clone(),
    fov: camera.fov,
    zoom: camera.zoom,
    visible: hero.visible,
  }
  const ray = new T.Raycaster(),
    cross = new T.Vector2(),
    center = new T.Vector3()
  const origin = ground(huntSite.x, huntSite.z)
  const eye = new T.Vector3(deck.x, origin + eyeHeight, deck.z)
  const desired = new T.Vector2(0, 0.163),
    aim = desired.clone()
  let raf = 0,
    previous = 0,
    elapsed = 0,
    ending = 0,
    raise = 0,
    finalRaise = 0,
    zoomed = false,
    view = false,
    zoom = 1,
    paused = false,
    disposed = false,
    drag,
    grace = 0,
    shot = false
  scene.add(root)
  hero.visible = false
  camera.zoom = 1

  function clear() {
    keys.clear()
    fingers.clear()
    drag = undefined
    grace = 0
  }
  function dispose() {
    if (disposed) return
    disposed = true
    controller.abort()
    cancelAnimationFrame(raf)
    scene.remove(root)
    ui.root.remove()
    hero.visible = before.visible
    camera.position.copy(before.position)
    camera.quaternion.copy(before.quaternion)
    camera.fov = before.fov
    camera.zoom = before.zoom
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function pause(on) {
    if (disposed || r.outcome || on === paused) return
    paused = on
    clear()
    ui.pause(on)
    previous = 0
    if (paused) cancelAnimationFrame(raf)
    else raf = requestAnimationFrame(frame)
  }
  function command(name) {
    if (disposed || r.outcome) return
    if (name !== 'sound') sound.unlock()
    if (name === 'quit') {
      dispose()
      exit()
      return
    }
    if (name === 'resume' || name === 'close') return pause(!paused)
    if (paused) return
    if (name === 'sound') sound.toggle()
    if (name === 'zoom') {
      zoomed = !zoomed
      sound.hit(1080, 0.132, 0.12)
    }
    if (name === 'shoot') {
      if (!r.emerged) ui.cue('鳥を見送って、獲物を待とう', r.time)
      else if (!zoomed || raise < 1) ui.cue('望遠で姿を確かめよう', r.time)
      else if (!view) ui.cue('獲物を見失った。広角に戻そう', r.time)
      else {
        ray.setFromCamera(cross, camera)
        shot = r.fire(
          view,
          ray.intersectObjects(boar.targets, false).length > 0,
        )
      }
    }
  }
  function move(dx, dy) {
    desired.set(
      clamp(desired.x + dx, -0.425, 0.425),
      clamp(desired.y + dy, 0.027, 0.34),
    )
  }
  function shift(x, y) {
    const scale = (2 * zoom) / innerHeight
    move(atan(x * scale), atan(y * scale))
  }
  on(ui.root, 'contextmenu', (e) => e.preventDefault())
  on(ui.root, 'pointerdown', (e) => {
    if (e.button !== 0 || r.outcome) return
    const button = e.target.closest('button')
    if (button) {
      // iOS does not dispatch a click for the second finger in a two-thumb
      // gesture. Sample the sight when that finger meets the fire control.
      if (button.dataset.act === 'shoot' && !paused) {
        e.preventDefault()
        command('shoot')
        return
      }
      if (button.dataset.act === 'focus' && !paused) {
        e.preventDefault()
        button.setPointerCapture(e.pointerId)
        fingers.add(e.pointerId)
      }
      return
    }
    if (paused || drag) return
    e.preventDefault()
    ui.root.setPointerCapture(e.pointerId)
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      travel: 0,
      time: e.timeStamp,
    }
  })
  on(ui.root, 'pointermove', (e) => {
    if (drag?.id !== e.pointerId || paused || r.outcome) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    drag.x = e.clientX
    drag.y = e.clientY
    drag.travel += Math.hypot(dx, dy)
    shift(dx, dy)
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on(ui.root, type, (e) => {
      if (fingers.delete(e.pointerId) && type === 'pointerup') grace = 0.42
      if (drag?.id !== e.pointerId) return
      // A single tap recentres on the tapped terrain point. Never snap to,
      // track or fire at an animal merely because the player touched it.
      if (
        type === 'pointerup' &&
        drag.travel < 4 &&
        e.timeStamp - drag.time < 420
      )
        shift(e.clientX - innerWidth * 0.5, e.clientY - innerHeight * 0.5)
      drag = undefined
    })
  on(ui.root, 'click', (e) => {
    const button = e.target.closest('button')
    if (!button) return
    if (button.dataset.act === 'shoot' && e.detail) return
    if (button.dataset.act === 'focus') {
      if (!e.detail) grace = 1.25
      ui.root.focus({ preventScroll: true })
      return
    }
    command(button.dataset.act)
    if (!paused && !disposed) ui.root.focus({ preventScroll: true })
  })
  const bindings = {
    KeyZ: 'zoom',
    Space: 'shoot',
    Escape: 'close',
    KeyM: 'sound',
  }
  on(window, 'keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    if (e.code === 'Tab' || e.code === 'Enter') return
    if (paused && e.code !== 'Escape') return
    e.preventDefault()
    if (e.repeat || r.outcome) return
    keys.add(e.code)
    if (bindings[e.code]) command(bindings[e.code])
  })
  on(window, 'keyup', (e) => {
    if (keys.delete(e.code) && e.code.startsWith('Shift')) grace = 0.42
  })
  on(window, 'blur', () => pause(true))
  on(document, 'visibilitychange', () => {
    if (document.hidden) pause(true)
  })
  on(window, 'resize', clear)

  function advance(dt) {
    if (r.outcome) {
      if (!ending) finalRaise = raise
      ending += dt
      return
    }
    const key = (a, b) => Number(keys.has(a) || keys.has(b))
    const speed = (0.345 - 0.244 * ease(raise)) * dt
    move(
      speed * (key('ArrowRight', 'KeyD') - key('ArrowLeft', 'KeyA')),
      speed * (key('ArrowDown', 'KeyS') - key('ArrowUp', 'KeyW')),
    )
    const alpha = 1 - Math.exp(-dt * 17),
      travel = aim.distanceTo(desired) * alpha
    aim.lerp(desired, alpha)
    grace = max(0, grace - dt)
    const hold = fingers.size || key('ShiftLeft', 'ShiftRight') || grace > 0
    r.tick(dt, hold, travel)
    raise = clamp(raise + dt * (zoomed ? 2.75 : -3.25))
  }

  function pose() {
    const animal = r.animal,
      success = r.outcome?.success
    const fall = success ? ease((ending - 0.16) / 0.69) : 0
    if (r.outcome && !success) {
      const dash = (ending - 0.14) * ease(ending / 0.42) * 4.28
      animal.side += dash * r.direction
      animal.walk += dash
      animal.speed = 4.28
      animal.sniff = 0
      animal.stop = 0
    }
    boar.base.visible = r.time > entryTime
    boar.animate(animal, r.direction, elapsed, r.alert, fall)
    birds(elapsed, r.direction, animal.depth)
    center.copy(boar.base.position)
    center.y += 0.47
    const kick = shot ? Math.exp(-ending * 9) * sin(ending * 31) : 0
    if (ending) raise = finalRaise * (1 - ease((ending - 0.22) / 0.91))
    const lens = ease(raise)
    const wide = max(0.253, 0.449 / camera.aspect)
    const full = 0.091 / min(camera.aspect, 1)
    zoom = wide + (full - wide) * lens
    const drift = (1 - r.focus * 0.93) * (0.0021 + lens * 0.0102)
    const sway =
      sin(elapsed * 2.12) * drift + 0.0018 * r.wind.side * (1 - r.focus)
    const lift = cos(elapsed * 2.64) * drift + 0.025 * kick
    camera.position.copy(eye)
    camera.fov = (atan(zoom) * 360) / PI
    camera.rotation.set(-aim.y + lift, huntSite.yaw - aim.x + sway, 0, 'YXZ')
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    boar.base.updateMatrixWorld(true)
    center.project(camera)
    view =
      Math.hypot(center.x * camera.aspect, center.y) <
      0.88 * min(camera.aspect, 1)
    wind(elapsed, r.wind, animal)
    rifle(elapsed, zoom, raise, kick, r.focus)
    ui.update(r, {
      raise,
      zoomed,
      elapsed,
      ending,
      shot,
      view,
      quiet: sound.muted,
      settled: raise === 1 && zoomed,
    })
    play(r, ending)
    draw(elapsed)
  }
  function frame(now) {
    if (disposed || paused) return
    const dt = previous ? clamp((now - previous) * 0.001, 0, 0.1) : 0
    previous = now
    elapsed += dt
    advance(dt)
    if (ending > 2.43) {
      dispose()
      finish({
        ...r.outcome,
        practice,
        points: r.outcome.success ? points(r) : null,
      })
      return
    }
    pose()
    raf = requestAnimationFrame(frame)
  }
  try {
    pose()
    raf = requestAnimationFrame(frame)
  } catch (error) {
    dispose()
    throw error
  }
  return { dispose }
}
