import { T, scene, camera, sun } from '../engine.js'
import { weather } from '../shower.js'
import { solar } from '../vista.js'
import { person } from '../people.js'
import { express } from '../heads.js'
import { footLevel } from '../wading.js'
import { walkingSpeed, runningSpeed } from '../motion.js'
import { setSchoolDays } from '../schoolDays.js'
import './portrait.css'

// A moving portrait in the stone lane, using the playable model. Keep the
// actor separate from Haru's inventory, vehicle, time and story checkpoint.
const { sin, cos, atan2, hypot, exp, PI, min, max } = Math
const { clamp, lerp } = T.MathUtils
const heading = atan2(11.8, -29.7)
const x0 = 102.76,
  z0 = 177.14
const dx = -sin(heading),
  dz = -cos(heading)
const modes = ['立つ', '歩く', '走る']

function controls() {
  const root = document.createElement('section')
  root.id = 'portrait'
  root.setAttribute('aria-label', 'ハルの二つの夏')
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.tabIndex = -1
  root.innerHTML = `
   <div class="negative">
     <div class="portrait-caption">
       <small aria-live="polite"></small>
       <div class="portrait-age"><span>ハル</span>
         <div role="group" aria-label="年齢を切り替える">
           <button type="button" data-age="17">17歳</button>
           <button type="button" data-age="77">77歳</button>
         </div>
       </div>
     </div>
     <button type="button" data-view="close">本編へ <svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button>
   </div>
   <div class="camera-strip">
     <span class="portrait-tip">左右にドラッグで回転　・　タップで表示切替</span>
     <div class="portrait-buttons">
       <button type="button" data-view="size" title="顔と全身を切り替える（V）"></button>
       <button type="button" data-view="hand" title="腰に添えた右手を見る（B）" aria-pressed="false">手元</button>
       <div role="group" aria-label="動作">${modes.map((label, i) => '<button type="button" data-walk="' + i + '">' + label + '</button>').join('')}</div>
       <button type="button" data-view="turn" title="視点を反転する（R）">後ろ</button>
     </div>
   </div>`
  document.body.append(root)
  root.focus({ preventScroll: true })
  return root
}

export function createPortrait({ hero, render, enter, leave }) {
  let root,
    actor,
    previous,
    time,
    selected,
    wide,
    direction,
    angle,
    goal,
    pitch,
    ratio,
    handView,
    handWeight,
    savedAngle,
    savedPitch,
    drag,
    reverse
  let cameraState, shade, turn
  const point = new T.Vector3(),
    look = new T.Vector3(),
    handFocus = new T.Vector3()
  function label() {
    root.querySelector('[data-view=size]').textContent =
      wide && !handView ? '顔' : '全身'
    const hand = root.querySelector('[data-view=hand]')
    hand.hidden = !actor.young || selected !== 0
    hand.setAttribute('aria-pressed', String(handView))
    root.querySelector('small').textContent = actor.young
      ? '昭和四十一年　夏'
      : '令和八年　夏'
    root
      .querySelectorAll('[data-age]')
      .forEach((b) =>
        b.setAttribute(
          'aria-pressed',
          (b.dataset.age === '17') === actor.young,
        ),
      )
    const back = cos(goal - actor.g.rotation.y) < 0
    turn.textContent = back ? '正面' : '後ろ'
    root.querySelector('.portrait-tip').textContent = handView
      ? '左右にドラッグで手元を回転　・　タップで表示切替'
      : '左右にドラッグで回転　・　タップで表示切替'
    root
      .querySelectorAll('[data-walk]')
      .forEach((b) =>
        b.setAttribute('aria-pressed', Number(b.dataset.walk) === selected),
      )
  }
  function activate(name) {
    root.classList.remove('photo-only')
    if (name === 'close') return close()
    if (name === 'hand' && !handView) {
      if (!actor.young || selected) return
      // Returning from a close look should restore the angle the player
      // chose, including after dragging or a switch to the older character.
      savedAngle = goal
      savedPitch = pitch
      handView = wide = true
      pitch = 0
      const to = actor.g.rotation.y - 1.38
      goal += atan2(sin(to - goal), cos(to - goal))
      return label()
    }
    if (handView) {
      if (name === '0' || name === '17') return
      handView = false
      pitch = savedPitch
      if (name !== 'turn')
        goal += atan2(sin(savedAngle - goal), cos(savedAngle - goal))
      if (name === 'size' || name === 'hand') return label()
    }
    if (name === '17' || name === '77') {
      const young = name === '17'
      if (young === actor.young) return
      setSchoolDays(actor, null, young)
      // Keep the lens, heading, stride and world position fixed across
      // both ages. At rest, settle the feet before the next draw.
      if (!selected) {
        actor.motion.reset()
        for (let i = 0; i < 12; i++) actor.motion.update(1 / 60, 0)
      }
      express(actor.head, time)
    } else if (name === 'size') wide = !wide
    else if (name === 'turn') {
      const d = goal - actor.g.rotation.y
      const to = actor.g.rotation.y + (cos(d) < 0 ? 0.24 : PI - 0.17)
      goal += atan2(sin(to - goal), cos(to - goal))
    } else if (['0', '1', '2'].includes(name)) {
      selected = Number(name)
      if (selected) wide = true
    }
    label()
  }
  function key(e) {
    if (!root) return
    const name = {
      Escape: 'close',
      KeyV: 'size',
      KeyB: 'hand',
      KeyR: 'turn',
      KeyY: actor.young ? '77' : '17',
      Digit1: '0',
      Digit2: '1',
      Digit3: '2',
    }[e.code]
    if (
      name ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'KeyH'
    ) {
      e.preventDefault()
      // Do not also open Pause with the Escape that just closed this view.
      e.stopPropagation()
      if (e.code === 'KeyH') root.classList.toggle('photo-only')
      else if (name) {
        if (!e.repeat) activate(name)
      } else {
        goal = orbit(goal + (e.code === 'ArrowLeft' ? -1 : 1) * 0.235)
        label()
      }
    } else if (e.code === 'Tab') root.classList.remove('photo-only')
  }
  // Limit the detail view to the visible side of the hand. Preserve the
  // unwrapped heading so returning from a turn takes the shortest path.
  function orbit(a) {
    if (!handView) return a
    const middle = actor.g.rotation.y - 1.38
    const center = middle + 2 * PI * Math.round((goal - middle) / (2 * PI))
    return clamp(a, center - 0.7, center + 0.74)
  }
  function open() {
    if (root) return
    enter()
    cameraState = camera.clone()
    const shadow = sun.shadow
    shade = {
      left: shadow.camera.left,
      top: shadow.camera.top,
      right: shadow.camera.right,
      bottom: shadow.camera.bottom,
    }
    shade = { frame: shade, bias: shadow.bias, normal: shadow.normalBias }
    Object.assign(shadow.camera, { left: -9, right: 9, bottom: -9, top: 9 })
    shadow.camera.updateProjectionMatrix()
    shadow.normalBias = 0.0056
    shadow.bias = -0.000049
    if (!actor) {
      actor = person(x0, z0, undefined, 'haru', false, undefined, new T.Group())
    }
    setSchoolDays(actor, null, true)
    const g = actor.g
    scene.add(g)
    g.position.set(x0, footLevel(x0, z0), z0)
    g.rotation.y = heading
    actor.motion.reset()
    actor.motion.update(0.016, 0)
    direction = 1
    reverse = 0
    previous = null
    drag = null
    selected = pitch = time = 0
    const view =
      location.hash === '#haru17' &&
      new URLSearchParams(location.search).get('view')
    // Both full-length study views face Haru's right side, on the
    // same side of the lane as the hand camera.
    const offset = view === 'side' ? PI / 2 : view === 'diagonal' ? PI / 4 : 0
    handView = view === 'hand'
    handWeight = +handView
    savedAngle = heading - (offset || 0.27)
    savedPitch = 0
    wide = handView || view === 'full' || offset > 0
    ratio = +wide
    angle = goal = handView
      ? heading - 1.38
      : wide
        ? savedAngle
        : heading + 0.36
    document.body.classList.add('in-portrait')
    root = controls()
    turn = root.querySelector('[data-view=turn]')
    label()
    const on = (button) =>
      activate(button.dataset.age || button.dataset.view || button.dataset.walk)
    for (const button of root.querySelectorAll('button'))
      button.onclick = () => on(button)
    root.onpointerdown = (e) => {
      if (e.target.closest('button') || drag || e.button !== 0) return
      root.setPointerCapture(e.pointerId)
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        angle,
        pitch,
        travel: 0,
      }
    }
    root.onpointermove = (e) => {
      if (e.pointerId !== drag?.id) return
      const x = e.clientX - drag.x,
        y = e.clientY - drag.y
      drag.travel = max(drag.travel, hypot(x, y))
      if (drag.travel < 5) return
      angle = goal = orbit(
        drag.angle - (x * (handView ? 1.65 : PI)) / min(innerWidth, 620),
      )
      pitch = clamp(drag.pitch + y / min(innerHeight, 760), -0.14, 0.35)
    }
    root.onpointerup = (e) => {
      if (e.pointerId !== drag?.id) return
      if (drag.travel < 5) root.classList.toggle('photo-only')
      drag = null
    }
    root.onlostpointercapture = root.onpointercancel = () => {
      drag = null
    }
    addEventListener('keydown', key, true)
  }
  function close() {
    if (!root) return
    actor.g.removeFromParent()
    root.remove()
    root = turn = null
    removeEventListener('keydown', key, true)
    document.body.classList.remove('in-portrait')
    camera.copy(cameraState)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    Object.assign(sun.shadow.camera, shade.frame)
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias = shade.normal
    sun.shadow.bias = shade.bias
    if (location.hash === '#haru17')
      history.replaceState(null, '', location.pathname + location.search)
    leave()
  }
  function step(dt) {
    time += dt
    const g = actor.g,
      p = g.position
    const along = direction * ((p.x - x0) * dx + (p.z - z0) * dz)
    if (along > 9.7) {
      direction *= -1
      reverse = 0.52
    }
    const pace = selected === 2 ? runningSpeed : selected ? walkingSpeed : 0
    const speed = direction * (reverse > 0 ? min(pace, walkingSpeed) : pace)
    reverse = max(0, reverse - dt)
    actor.motion.move(dt, speed * dx, speed * dz, 0, (x, z) => {
      p.x += x
      p.z += z
      p.y = footLevel(p.x, p.z)
    })
    actor.motion.update(dt, 0)
    express(actor.head, time)
    ratio = lerp(ratio, +wide, 1 - exp(-8.2 * dt))
    // Wait for the standing pose if the player has only just stopped.
    const steady = handView && actor.motion.settled > 0.99
    handWeight = lerp(handWeight, +steady, 1 - exp(-10 * dt))
    if (handWeight < 0.0001) handWeight = 0
    angle = lerp(angle, goal, 1 - exp(-8 * dt))
  }
  function frame(now) {
    if (!root) return
    let dt = previous == null ? 0.016 : clamp((now - previous) * 0.001, 0, 0.14)
    previous = now
    while (dt > 1e-7) {
      const d = min(0.021, dt)
      step(d)
      dt -= d
    }
    const p = actor.g.position
    // Maintain headroom in landscape and leave room for the bottom
    // controls in a narrow portrait crop. Keep the lens on the road.
    const portrait = camera.aspect < 0.94
    const short = innerHeight < 490
    let span = lerp(
      max(portrait ? 0.79 : 0.64, 0.411 / camera.aspect),
      short ? 2.73 : innerHeight < 681 ? 2.5 : 2.33,
      ratio,
    )
    const dist = lerp(lerp(0.919, 2.13, ratio), 0.69, handWeight)
    const yaw = actor.g.rotation.y
    const y = lerp(portrait ? 1.315 : 1.383, short ? 0.679 : 0.724, ratio)
    point.set(p.x, p.y + 1.05, p.z)
    // In profile the older woman leans further forward. Centre both ages
    // on the same point, including during a stride and at the ends of the lane.
    const forward = lerp(0.095, 0.047, ratio)
    look.set(p.x - forward * sin(yaw), p.y + y, p.z - forward * cos(yaw))
    if (handWeight) {
      // Track the same side seam as the fingers, even on uneven ground.
      actor.trunk.localToWorld(handFocus.set(63, 46, 4))
      look.lerp(handFocus, handWeight)
      span = lerp(span, max(0.267, 0.223 / camera.aspect), handWeight)
    }
    camera.position.set(
      look.x - dist * sin(angle),
      lerp(p.y + lerp(1.497, 1.12, ratio), look.y + 0.073, handWeight) +
        dist * pitch,
      look.z - dist * cos(angle),
    )
    camera.lookAt(look)
    camera.fov =
      (360 / PI) * Math.atan(span / (2 * camera.position.distanceTo(look)))
    camera.updateProjectionMatrix()
    const shown = hero.g.visible
    const { rain, wet } = weather,
      showers = solar.showers.value
    hero.g.visible = false
    try {
      weather.rain = weather.wet = solar.showers.value = 0
      render({
        focus: point,
        time,
        minute: 952,
        portrait: camera.position.distanceTo(look),
      })
    } finally {
      hero.g.visible = shown
      weather.rain = rain
      weather.wet = wet
      solar.showers.value = showers
    }
    if (cos(goal - actor.g.rotation.y) < 0 !== (turn.textContent === '正面'))
      label()
  }
  return {
    open,
    close,
    frame,
    get active() {
      return !!root
    },
  }
}
