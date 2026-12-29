import * as T from 'three'
import { buildPod } from './pod.js'
import { pilotLook } from './pilotLook.js'
import { createBootDisplay } from './bootDisplay.js'
import { createLimbCheck } from './limbCheck.js'
import { createFlightDeck } from './visor.js'
import { createVisorView } from './visorView.js'
import { limbNames } from './flightDeck.js'

// Logical stages shared by the cockpit, the moving pilot and the visor.
const tags = {
  radio: 'COMMS',
  power: 'MASTER POWER',
  auth: 'PILOT ID',
  log: 'SELF TEST',
  boot: 'SYSTEM READY',
  switches: 'LIMB POWER',
  inspect: 'MOTION CHECK',
  ready: 'LIVE',
}
const voices = { radio: 'intro', power: 'power' }
const { clamp, lerp } = T.MathUtils
const palmTime = 1.65,
  keyTime = 0.65
const authTime = 1.85,
  logTime = 3.4,
  bootTime = 1.54
const inspection = [
  [0.31, 'strain', 0.65, 0.22],
  [0.48, 'hiss', 1.5, 0.24],
  [0.73, 'rumble', 0.45],
  [1.68, 'lock', 0.62, 0.2],
  [2.81, 'servo', 1.04, -0.2],
  [3.68, 'rattle', 0.48, -0.2],
  [4.47, 'strain', 1.08, -0.19],
  [4.94, 'lock', 1.04, -0.16],
  [5, 'armor', 0.73, -0.18],
]
export function createCockpit({ host, sound, fx, finish, session }) {
  const pod = session?.pod ?? buildPod()
  const { camera, scene, marks, toggles } = pod
  const display = createBootDisplay(scene)
  const check = createLimbCheck(pod.map)
  const feed = createVisorView({ mode: 'cockpit', map: pod.map })
  const deck = createFlightDeck(host, 'cockpit', pod)
  const off = new T.Color(0x02060c)
  const ui = document.createElement('div')
  ui.className = 'hj-pilot'
  ui.innerHTML = `<div class="hj-bank"><span>HAKUJI 01</span><strong></strong></div>
  <div class="hj-read" aria-live="polite"><p></p><div class="hj-instruct"></div><div class="hj-progress"></div></div>
  <div class="hj-controls"><button class="hj-call" type="button">聞き直す</button><button type="button" class="hj-reset">視点を戻す</button></div>`
  host.append(ui)
  const el = (s) => ui.querySelector(s)
  const instruct = el('.hj-instruct'),
    line = el('p')
  const call = el('.hj-call'),
    center = el('.hj-reset')
  const token = new AbortController()
  const on = (elem, type, fn) =>
    elem.addEventListener(type, fn, { signal: token.signal })
  let mode,
    stage,
    elapsed,
    time = 0,
    powerAge = 0,
    mask = 0
  const look = pilotLook(ui, center)
  let press = null,
    done = false
  // A quick sequence of distinct taps is accepted in order. The hand can
  // only move one lever at a time. A second tap never cancels an ON state.
  const queue = []
  const target = new T.Vector3(),
    eye = new T.Vector3(),
    offset = new T.Vector3()
  const focus = new T.Vector3(),
    point = new T.Vector3()
  const locators = [marks[1], ...toggles]
  const keys = ['主電源・手のひら認証', ...limbNames].map((label, i) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'hj-contact'
    button.dataset.key = String(i)
    button.setAttribute('aria-label', label)
    if (i > 0 && i < 5) button.setAttribute('role', 'switch')
    button.hidden = true
    on(button, 'click', () => act(i))
    ui.append(button)
    return button
  })
  function speak() {
    if (voices[mode]) sound.line('fumi-' + voices[mode], 'fumi')
  }
  function prompt(main = '', hint = '') {
    line.textContent = main
    instruct.textContent = hint
    el('.hj-read').hidden = !(main || hint)
  }
  function progress() {
    const count = limbNames.filter((_, i) => mask & (1 << i)).length
    prompt(
      count === 4 ? '四肢への給電完了' : '両腕・両脚のスイッチをすべて入れる',
      count === 4
        ? '基本動作チェックを開始'
        : 'タップ または 1〜4　　' + count + ' / 4',
    )
    ui.style.setProperty('--hj-load', count * 25 + '%')
    ui.dataset.power = String(mask)
    for (let i = 0; i < 4; i++)
      keys[i + 1].setAttribute('aria-checked', String(!!(mask & (1 << i))))
  }
  function enter(next, n) {
    mode = ui.dataset.mode = next
    stage = n
    ui.dataset.step = String(stage)
    elapsed = 0
    el('strong').textContent = tags[mode]
    call.hidden = !voices[mode]
    look.enable(mode !== 'inspect')
    ui.classList.toggle('online', n >= 2 && mode !== 'inspect')
    prompt()
    switch (mode) {
      case 'radio':
        prompt(
          'フミ「ハル、聞こえとる？　こっちで順に言うけんね」',
          'スワイプ・ドラッグ・矢印キーで見回す',
        )
        sound.warmLine('fumi-power')
        break
      case 'power':
        prompt(
          'フミ「左の青い主電源、押して」',
          '手形をタップして生体認証　／　E',
        )
        break
      case 'auth':
        fx.play('power', 0.78)
        break
      case 'log':
        fx.play('static', 0.56)
        break
      case 'boot':
        fx.play('start', 0.74)
        break
      case 'switches':
        progress()
        break
      case 'inspect':
        fx.ambience('bay')
        el('strong').textContent = 'R LEG   /   VENT'
        break
      case 'ready':
        fx.ambience('cockpit')
        fx.play('sync', 0.92)
        prompt('ハル「白磁一号、目ぇ覚ましたばい！」')
        break
    }
    speak()
  }
  function start(i) {
    sound.silence()
    press = { i, age: 0, duration: i === 0 ? palmTime : keyTime }
    if (i === 0) prompt('主電源　手のひらを照合中')
    call.hidden = true
  }
  function act(i) {
    if (done || look.dragging || document.body.classList.contains('hj-paused'))
      return
    if (mode === 'switches' && i > 0 && i < 5) {
      if (mask & (1 << (i - 1)) || press?.i === i || queue.includes(i)) return
      if (press) queue.push(i)
      else start(i)
    } else if (!press && mode === 'power' && i === 0) start(i)
  }
  function moveHand(dt) {
    const { i, age, duration } = press
    press.age += dt
    const cue = (s) => age < s && press.age >= s
    if (i === 0) {
      if (cue(0.37)) fx.play('click', 0.9, -0.27)
      if (cue(0.54)) fx.play('sync', 0.73, -0.22)
    } else if (cue(0.32)) {
      mask |= 1 << (i - 1)
      progress()
      fx.play('switch', 1.27, i % 2 ? -0.19 : 0.19)
      if (mask === 15) fx.play('lock', 0.89)
    }
    if (press.age < duration) return
    press = null
    if (i === 0) enter('auth', 2)
    else if (mask === 15) enter('inspect', 2)
    else if (queue.length) start(queue.shift())
  }
  function advance(dt) {
    const before = elapsed
    elapsed += dt
    if (stage === 2) powerAge += dt
    const cue = (s) => before < s && elapsed >= s
    if (press) return moveHand(dt)
    switch (mode) {
      case 'radio':
        if (elapsed >= 4.02) enter('power', 1)
        break
      case 'auth':
        if (cue(0.62)) fx.play('sync', 1.0)
        if (elapsed >= authTime) enter('log', 2)
        break
      case 'log':
        if (cue(1.25) || cue(2.28)) fx.play('static', 0.38)
        if (cue(3.1)) fx.play('sync', 0.72)
        if (elapsed >= logTime) enter('boot', 2)
        break
      case 'boot':
        if (elapsed >= bootTime) enter('switches', 2)
        break
      case 'inspect':
        for (const [s, id, value, pan] of inspection)
          if (cue(s)) fx.play(id, value, pan)
        if (cue(2.3)) el('strong').textContent = 'L HAND   /   GRIP'
        if (elapsed >= 5.8) enter('ready', 5)
        break
      case 'ready':
        if (cue(2.75)) fx.play('lock', 0.92)
        if (elapsed >= 3.02) {
          done = true
          finish()
        }
    }
  }
  on(window, 'keydown', (e) => {
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.repeat ||
      document.body.classList.contains('hj-paused')
    )
      return
    if (e.code === 'KeyE' && mode === 'power') {
      e.preventDefault()
      act(0)
    }
    if (mode === 'switches' && /^(Digit|Numpad)[1-4]$/.test(e.code)) {
      e.preventDefault()
      act(Number(e.code.at(-1)))
    }
  })
  on(call, 'click', () => {
    if (!stage) elapsed = 0
    speak()
  })
  function aimAtControls(dt, aspect) {
    const k = dt === 0 ? 1 : 1 - Math.exp(-dt * 8)
    const portrait = aspect < 0.95
    const bank = mode === 'switches' || mode === 'power' ? 1 : 0
    const side = stage === 1 ? -1 : 0
    target.set(
      side * 0.36 * bank,
      lerp(portrait ? 0.197 : 0.079, -0.384, bank),
      lerp(-1, -0.618, bank),
    )
    offset.set(
      side * 0.088 * bank,
      lerp(0.07, -0.034, bank),
      lerp(0.43, -0.057, bank),
    )
    eye.lerp(offset, k)
    camera.position.copy(eye)
    camera.position.y += 0.002 * Math.sin(1.97 * time)
    focus.lerp(target, k)
    camera.aspect = aspect
    const narrow = (2 * Math.atan(0.295 / aspect) * 180) / Math.PI
    const wanted = lerp(portrait ? 90 : 63, clamp(narrow, 45, 85), bank)
    camera.fov = lerp(camera.fov, wanted, k)
    camera.updateProjectionMatrix()
    camera.lookAt(focus)
    const age = powerAge - authTime
    display.frame({ camera, mode, age, aspect, mask })
    look.update(dt, camera.rotation.reorder('YXZ').x)
    look.apply(camera)
  }
  function projectKeys() {
    // Project the real contact points, including the travel of each toggle.
    // Use DOM controls for keyboard focus and a finger-sized minimum tap area.
    const size =
      innerHeight / (2 * Math.tan(T.MathUtils.degToRad(camera.fov * 0.5)))
    for (const [i, button] of keys.entries()) {
      const active =
        (mode === 'power' && i === 0 && !press) ||
        (mode === 'switches' && i > 0 && i < 5)
      if (!active) {
        button.hidden = true
        continue
      }
      locators[i].getWorldPosition(point)
      const px = size / point.distanceTo(eye)
      point.project(camera)
      const shown =
        point.z >= 0 &&
        point.z <= 1 &&
        Math.abs(point.x) < 0.99 &&
        Math.abs(point.y) < 0.99
      button.hidden = !shown
      if (!shown) continue
      const toggle = i > 0 && i < 5
      const square = Math.max(44, px * (toggle ? 0.148 : 0.161))
      button.style.width = square + 'px'
      button.style.height = Math.max(44, px * (toggle ? 0.154 : 0.224)) + 'px'
      button.style.left = 50 + 50 * point.x + '%'
      button.style.top =
        (0.5 - point.y * 0.5) * innerHeight -
        (toggle && !(mask & (1 << (i - 1))) ? 0.055 * px : 0) +
        'px'
      if (toggle) {
        const disabled =
          !!(mask & (1 << (i - 1))) || press?.i === i || queue.includes(i)
        if (button.disabled !== disabled) button.disabled = disabled
      }
    }
  }
  function frame(dt) {
    if (done) return
    time += dt
    advance(dt)
    if (done) return
    const aspect = innerWidth / innerHeight
    const live = stage >= 4
    const outside = mode === 'inspect'
    const lit = stage >= 2
    if (outside) check.frame(elapsed, aspect)
    aimAtControls(dt, aspect)
    pod.drive(
      stage,
      stage === 2 ? powerAge : elapsed,
      press ? press.age / press.duration : 0,
      time,
      !!press,
      mask,
      (press?.i ?? 0) - 1,
    )
    scene.background = lit ? null : off
    if (lit && !outside) {
      const { x, y } = camera.rotation
      feed.frame({
        elapsed: powerAge,
        clock: time,
        aspect,
        lookX: y,
        lookY: x - 0.11,
        fov: camera.fov,
      })
    }
    const rim = point.set(0, -0.114, -0.92).project(camera)
    deck.frame({
      camera: feed.camera,
      stage,
      clock: time,
      elapsed,
      active: live,
      top: clamp((1 - rim.y) * 0.5, 0.36, 0.72),
    })
    projectKeys()
  }
  function view() {
    if (mode === 'inspect') return check
    return stage >= 2 ? feed : pod
  }
  enter('radio', 0)
  frame(0)
  return {
    get scene() {
      return view().scene
    },
    get camera() {
      return view().camera
    },
    get overlay() {
      return stage >= 2 && mode !== 'inspect' ? deck : null
    },
    get step() {
      return stage
    },
    update: frame,
    pause: look.stop,
    dispose() {
      done = true
      look.dispose()
      sound.silence()
      token.abort()
      ui.remove()
      check.dispose()
      display.dispose()
      feed.dispose()
      deck.dispose()
      if (!session?.pod) pod.dispose()
    },
  }
}
