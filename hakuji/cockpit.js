import { createFlightDeck } from './visor.js'
import { createVisorView } from './visorView.js'
import * as T from 'three'
import { buildPod } from './pod.js'

const stepNames = [
  '専用回線',
  '主電源',
  '動力接続',
  '炉点火',
  '全身診断',
  '起動完了',
]
const voices = ['intro', 'power', 'pull', 'fire', 'ready']
const prompts = [
  ['ハル、聞こえとる？　こっちで順に言うけんね', 'ドラッグで見回す'],
  ['左の青い主電源、押して', '青い四角を押す　／　E'],
  ['よし。右のレバー、手前に引いて！', '黄色い矢印を下へ引く　／　↓ 長押し'],
  ['真ん中の点火ボタン、二秒押し続けて！', '丸いボタンを２秒長押し　／　E'],
  ['全身、異常なし！', '左右の腕と前方のハッチを確認'],
  ['白磁一号、目ぇ覚ましたばい！', '発進準備完了'],
]
const { clamp, lerp } = T.MathUtils
export function createCockpit({ host, sound, fx, finish }) {
  const pod = buildPod(),
    { camera, scene, marks } = pod
  const feed = createVisorView({ mode: 'cockpit', map: pod.map })
  const off = new T.Color(0x03080f)
  const deck = createFlightDeck(host, 'cockpit', pod)
  let linked = false
  const ui = document.createElement('div')
  ui.className = 'hj-pilot'
  ui.innerHTML = `<div class="hj-bank"><span>白磁一号</span><strong></strong></div>
 <div class="hj-read">
 <p aria-live="polite"></p><div class="hj-instruct"></div><div class="hj-progress"></div></div>
 <div class="hj-controls"><button class="hj-call" type="button">聞き直す</button><button type="button" class="hj-reset">視点を戻す</button></div>`
  host.append(ui)
  const el = (s) => ui.querySelector(s)
  let stage = 0,
    elapsed = 0,
    t = 0,
    f = 0,
    lock = 0,
    input = null,
    done = false
  let lookX = 0,
    lookY = 0,
    holdStart = 0
  const target = new T.Vector3(),
    point = new T.Vector3(),
    focus = new T.Vector3(),
    offset = new T.Vector3()
  const ray = new T.Raycaster(),
    cursor = new T.Vector2()
  const eye = new T.Vector3()
  const instruct = el('.hj-instruct'),
    call = el('.hj-call'),
    center = el('.hj-reset')
  const token = new AbortController()
  const on = (elem, type, fn) =>
    elem.addEventListener(type, fn, { signal: token.signal })
  function speak() {
    if (voices[stage]) sound.line('fumi-' + voices[stage], 'fumi')
    if (voices[stage + 1]) sound.warmLine('fumi-' + voices[stage + 1])
  }
  function aim() {
    lookX = lookY = 0
  }
  function enter(n) {
    if (n > 5) {
      done = true
      finish()
      return
    }
    stage = n
    if (n === 2) fx.play('power', 0.81)
    if (n === 4) fx.play('servo', 0.78)
    if (n === 5) fx.play('servo', 0.67, -0.19)
    elapsed = f = lock = 0
    aim()
    ui.dataset.step = String(stage)
    el('strong').textContent =
      (stage >= 1 && stage <= 3 ? '0' + stage + '　' : '') + stepNames[stage]
    el('p').textContent =
      (stage === 5 ? 'ハル' : 'フミ') + '「' + prompts[stage][0] + '」'
    instruct.textContent = prompts[stage][1]
    call.hidden = stage >= 4
    call.disabled = false
    center.hidden = stage >= 4
    speak()
  }
  function reset() {
    if (!input) return
    const id = input.id
    input = null
    if (typeof id === 'number' && ui.hasPointerCapture(id))
      ui.releasePointerCapture(id)
  }
  function stop() {
    const held = input && !input.look
    reset()
    if (held && !lock) {
      f = 0
      instruct.textContent =
        stage === 2
          ? 'もう一度、黄色い矢印を下へ'
          : 'もう一度、離さずに２秒長押し'
    }
  }
  function complete() {
    if (lock || stage < 1 || stage > 3) return
    f = 1
    reset()
    sound.silence()
    fx.play(['', 'click', 'lock', 'start'][stage])
    lock = [0, 0.75, 1.4, 0.72][stage]
    instruct.textContent = [
      '',
      '通電　確認',
      '動力接続　ロック完了',
      '点火成功',
    ][stage]
    call.disabled = true
    aim()
  }
  function start(id, e) {
    if (input || lock || stage < 1 || stage > 3 || (stage === 2 && !linked))
      return
    if (stage === 1) return complete()
    input = { id, y: e?.clientY, time: performance.now() }
    holdStart = input.time
    if (e) ui.setPointerCapture(id)
    instruct.textContent = prompts[stage][1]
  }
  function release(e) {
    if (!input || input.id !== (e.pointerId ?? e.code)) return
    if (
      !input.look &&
      e.type !== 'pointercancel' &&
      (stage === 3 || input.y == null) &&
      performance.now() - holdStart >= (stage === 3 ? 2000 : 850)
    )
      return complete()
    stop()
  }
  function handheld() {
    return marks[stage]?.getWorldPosition(point)
  }
  function hit(e) {
    if (!handheld()) return false
    const r = ui.getBoundingClientRect()
    cursor.set(
      (2 * (e.clientX - r.left)) / r.width - 1,
      1 - (2 * (e.clientY - r.top)) / r.height,
    )
    ray.setFromCamera(cursor, camera)
    if (stage === 2) {
      const a = pod.lever.localToWorld(new T.Vector3(-0.105, 0, 0.169)),
        b = pod.lever.localToWorld(new T.Vector3(0.105, 0, 0.169))
      return ray.ray.distanceSqToSegment(a, b) < 0.065 ** 2
    }
    return ray.ray.distanceSqToPoint(point) < (stage === 1 ? 0.094 : 0.105) ** 2
  }
  on(ui, 'pointerdown', (e) => {
    if (
      e.target.closest('button') ||
      !e.isPrimary ||
      input ||
      e.button !== 0 ||
      lock
    )
      return
    e.preventDefault()
    if (hit(e)) {
      start(e.pointerId, e)
      return
    }
    input = { id: e.pointerId, x: e.clientX, y: e.clientY, look: true }
    ui.setPointerCapture(e.pointerId)
  })
  on(ui, 'pointermove', (e) => {
    if (!input || e.pointerId !== input.id) return
    if (input.look) {
      const dx = e.clientX - input.x,
        dy = e.clientY - input.y
      input.x = e.clientX
      input.y = e.clientY
      lookX = clamp(lookX - dx * 0.004, -1.21, 1.21)
      lookY = clamp(lookY - dy * 0.0038, -0.76, 0.69)
    } else if (stage === 2) {
      f = clamp(
        (e.clientY - input.y) /
          Math.min(205, innerHeight * 0.235, innerWidth * 0.34),
        0,
        1,
      )
      if (f >= 1) complete()
    }
  })
  on(ui, 'pointerup', release)
  for (const type of ['lostpointercapture', 'pointercancel'])
    on(ui, type, (e) => {
      if (input?.id === e.pointerId) stop()
    })
  on(ui, 'contextmenu', (e) => e.preventDefault())
  on(window, 'blur', stop)
  on(window, 'keydown', (e) => {
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.repeat ||
      document.body.classList.contains('hj-paused')
    )
      return
    if (e.code === 'KeyR') {
      aim()
      return
    }
    if (e.code === (stage === 2 ? 'ArrowDown' : 'KeyE')) {
      e.preventDefault()
      start(e.code)
    }
  })
  on(window, 'keyup', release)
  call.onclick = () => {
    if (!stage) elapsed = 0
    speak()
  }
  center.onclick = aim
  function frame(dt) {
    if (done) return
    t += dt
    const prior = elapsed
    elapsed += dt
    if (stage === 4) {
      if (prior < 0.31 && elapsed >= 0.31) fx.play('servo', 0.68, 0.4)
      if (prior < 0.91 && elapsed >= 0.91) fx.play('gate', 0.85)
      if (prior < 1.97 && elapsed >= 1.97) fx.play('rumble', 0.58)
    } else if (stage === 5 && prior < 2.75 && elapsed >= 2.75)
      fx.play('lock', 0.92)
    if (lock > 0) {
      lock -= dt
      if (lock <= 0) {
        enter(stage + 1)
        if (done) return
      }
    } else if (input && !input.look && (stage === 3 || input.y == null)) {
      const duration = stage === 3 ? 2000 : 850
      f = clamp((performance.now() - holdStart) / duration, 0, 1)
      if (f >= 1) complete()
    } else if (
      (stage === 0 && elapsed >= 4.02) ||
      (stage === 4 && elapsed > 2.72) ||
      (stage === 5 && elapsed > 3.02)
    ) {
      stop()
      enter(stage + 1)
      if (done) return
    }
    const live = stage > 2 || (stage === 2 && elapsed >= 0.61)
    if (live && !linked) fx.play('sync', 0.87)
    if (linked !== live) ui.classList.toggle('online', live)
    linked = live
    if (f > 0 && f < 1 && stage === 3)
      instruct.textContent =
        '点火まで ' +
        (Math.ceil((1 - f) * 20) / 10).toFixed(1) +
        ' 秒　押したまま'
    ui.style.setProperty(
      '--hj-load',
      stage > 3 ? '100%' : Math.round(f * 100) + '%',
    )
    const k = dt === 0 ? 1 : 1 - Math.exp(-dt * 6.55)
    const aspect = innerWidth / innerHeight,
      portrait = aspect < 0.95
    // Keep the panorama visible even while reaching for a switch. Look down
    // just enough to bring the relevant control within easy reach of a thumb.
    const a = stage === 1 ? -1 : stage === 2 ? 1 : 0
    const operate = stage >= 1 && stage <= 3
    const bank = operate
      ? stage === 2
        ? T.MathUtils.smoothstep(elapsed, 0.85, 1.59)
        : 1
      : 0
    const shift = portrait ? 0.39 : 0.24
    target.set(
      a * shift * bank,
      lerp(
        portrait ? 0.197 : 0.079,
        portrait ? -0.203 : stage === 2 ? -0.24 : -0.292,
        bank,
      ),
      -1,
    )
    offset.set(
      0.094 * a * bank,
      0.07 - bank * 0.058,
      0.43 - bank * (portrait ? 0.196 : 0.172),
    )
    eye.lerp(offset, k)
    camera.position.copy(eye)
    camera.position.y += 0.003 * Math.sin(t * 1.97)
    if (stage === 4)
      camera.position.y += 0.013 * Math.sin(t * 67) * Math.exp(-elapsed * 2)
    focus.lerp(target, k)
    camera.aspect = aspect
    const wanted = portrait ? 90 - 13 * bank : 63 - 1.5 * bank
    camera.fov = lerp(camera.fov, wanted, k)
    camera.updateProjectionMatrix()
    camera.lookAt(focus)
    camera.rotateY(lookX)
    camera.rotateX(lookY)
    camera.updateMatrixWorld()
    pod.drive(stage, elapsed, f, t, lock > 0)
    scene.background = linked ? null : off
    if (linked) feed.frame({ stage, elapsed, clock: t, lookX, lookY, aspect })
    if (stage === 2 && !lock && elapsed < 1.46) {
      instruct.textContent =
        elapsed < 0.61 ? '計器に通電中' : 'メインカメラ接続'
    } else if (stage === 2 && !lock && prior < 1.46 && elapsed >= 1.46)
      instruct.textContent = prompts[2][1]
    const rim = point.set(0, -0.114, -0.92).project(camera)
    deck.frame({
      camera: feed.camera,
      stage,
      clock: t,
      elapsed,
      load: f,
      active: linked && lookY > -0.32,
      top: clamp((1 - rim.y) * 0.5, 0.36, 0.72),
    })
    // The hint follows the switch in 3D. It never receives pointer events.
    if (operate) {
      const anchor = handheld().project(camera)
      ui.classList.toggle(
        'aiming',
        (stage !== 2 || linked) &&
          !lock &&
          !input &&
          Math.abs(anchor.x) < 0.93 &&
          Math.abs(anchor.y) < 0.93 &&
          anchor.z <= 1 &&
          anchor.z > 0,
      )
      ui.style.setProperty('--switch-x', 50 + 50 * anchor.x + '%')
      ui.style.setProperty('--switch-y', 50 - 50 * anchor.y + '%')
    } else ui.classList.remove('aiming')
  }
  enter(0)
  frame(0)
  return {
    get scene() {
      return linked ? feed.scene : scene
    },
    get camera() {
      return linked ? feed.camera : camera
    },
    get overlay() {
      return linked ? deck : null
    },
    update: frame,
    pause: stop,
    get step() {
      return stage
    },
    dispose() {
      reset()
      sound.silence()
      token.abort()
      ui.remove()
      feed.dispose()
      deck.dispose()
    },
  }
}
