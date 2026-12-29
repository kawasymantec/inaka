import * as T from 'three'
import { buildPod } from './pod.js'
import { pilotLook } from './pilotLook.js'
import { createFlightDeck } from './visor.js'
import { createVisorView } from './visorView.js'
import {
  ascent,
  ignition,
  overhead,
  release,
  shaftDepth,
} from './launchMotion.js'

const { clamp, smoothstep, lerp } = T.MathUtils
const strokeTime = 1.35

// The two manual operations share the actual cockpit, including the
// pilot's arms. The background is the current hangar or silo in this shot.
export function launchControls({
  host,
  session,
  mecha,
  beast,
  scene,
  transfer,
  sfx,
}) {
  const control = transfer ? 'advance' : 'launch'
  const pod = session?.pod ?? buildPod()
  const deck = createFlightDeck(host, 'up', pod)
  const feed = createVisorView({ mode: 'up', mecha, scene, beast })
  const camera = feed.camera
  const point = new T.Vector3()
  const locator = transfer ? pod.advanceTarget : pod.launchTarget
  const ui = document.createElement('div')
  ui.className = 'hj-pilot online hj-sortie'
  ui.innerHTML = `<div class="hj-bank"><span>HAKUJI 01</span><strong>${transfer ? 'PATH CLEAR' : 'LAUNCH GO'}</strong></div>
    <div class="hj-read" aria-live="polite"><p>${transfer ? '右のレバーを前に倒す' : '左の発進ボタンを押す'}</p>
    <div class="hj-instruct">${transfer ? 'レバーを上へスワイプ・タップ' : '橙色のボタンをタップ'}　／　E</div></div>
    <div class="hj-controls"><button class="hj-reset" type="button">視点を戻す</button></div>
    <button class="hj-contact" type="button" data-key="${control}" aria-keyshortcuts="E" aria-label="${transfer ? 'レバーを前に倒す' : '白磁一号、発進'}"></button>`
  host.append(ui)
  const button = ui.querySelector('.hj-contact')
  const look = pilotLook(ui, ui.querySelector('.hj-reset'), {
    forward: transfer ? activate : null,
  })
  const cancel = new AbortController()
  let clock = 0,
    travel = 0,
    pressing = false,
    holding = false
  function activate() {
    if (!holding || pressing || document.body.classList.contains('hj-paused'))
      return
    pressing = true
    button.hidden = true
    ui.querySelector('.hj-read').hidden = true
  }
  button.addEventListener('click', activate)
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        e.code !== 'KeyE' ||
        !holding ||
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey
      )
        return
      e.preventDefault()
      activate()
    },
    { signal: cancel.signal },
  )
  function visible(on, manual = false) {
    ui.hidden = !on
    look.enable(on)
    ui.querySelector('.hj-bank').hidden = !manual
    ui.querySelector('.hj-read').hidden = !manual || pressing
    button.hidden = !manual || pressing
    // Leave the articulated arms in view when looking down. Never look at
    // the inside of the helmet or clip the shell when looking backwards.
    mecha.anchors.head.visible = !on
    if (!on) deck.frame({ active: false })
  }
  function place() {
    locator.getWorldPosition(point)
    const size = innerHeight / (2 * Math.tan((pod.camera.fov * Math.PI) / 360))
    const radius = clamp(
      (0.066 * size) / point.distanceTo(pod.camera.position),
      29,
      87,
    )
    point.project(pod.camera)
    button.hidden =
      point.z < 0 ||
      point.z > 1 ||
      Math.max(Math.abs(point.x), Math.abs(point.y)) > 0.97
    if (button.hidden) return
    button.style.width = button.style.height = radius * 2 + 'px'
    button.style.left = 50 + 50 * point.x + '%'
    button.style.top = 50 - 50 * point.y + '%'
  }
  function manual(dt) {
    if (!holding) {
      holding = true
      visible(true, true)
    }
    const was = travel
    clock += dt
    if (pressing) travel += dt
    const cue = (t) => was < t && travel >= t
    if (cue(transfer ? 0.19 : 0.25))
      sfx(transfer ? 'lock' : 'switch', 0.85, transfer ? 0.22 : -0.24)
    if (cue(transfer ? 0.7 : 0.8))
      sfx(transfer ? 'servo' : 'sync', 1.24, transfer ? 0.19 : -0.21)
    if (cue(1.04)) sfx(transfer ? 'strain' : 'lock', 0.71)
    const aspect = innerWidth / innerHeight
    const lean =
      smoothstep(clock, 0, 0.66) * (1 - smoothstep(travel, 0.94, strokeTime))
    const side = transfer ? 1 : -1
    const eye = pod.camera
    eye.position.set(
      side * 0.07 * lean,
      lerp(0.07, -0.11, lean),
      lerp(0.43, 0.05, lean),
    )
    eye.aspect = aspect
    eye.fov = lerp(
      aspect < 0.95 ? 91 : 64,
      clamp((2 * Math.atan(0.329 / aspect) * 180) / Math.PI, 46, 95),
      lean,
    )
    eye.updateProjectionMatrix()
    eye.lookAt(
      lean * side * 0.173,
      lerp(0.106, transfer ? -0.413 : -0.446, lean),
      lerp(-1, -0.35, lean),
    )
    look.update(dt, eye.rotation.reorder('YXZ').x)
    look.apply(eye)
    pod.drive({
      stage: 5,
      age: 4,
      time: clock,
      action: control,
      travel: clamp(travel / strokeTime, 0, 1),
    })
    pod.scene.background = null
    mecha.anchors.head.localToWorld(camera.position.set(0, 0.028, 1.11))
    camera.rotation.set(
      clamp(eye.rotation.x - 0.14, -1.54, 1.54),
      eye.rotation.y + (transfer ? Math.PI : 0),
      0,
      'YXZ',
    )
    camera.aspect = aspect
    camera.fov = eye.fov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if (!pressing) place()
    deck.frame({ active: false })
    if (travel < strokeTime) return false
    holding = false
    visible(false)
    return true
  }
  function live(time, dt) {
    const onboard = transfer
      ? time >= 8.95 && time < 10.85
      : (time >= ignition - 0.21 && time < ignition + 1.81) ||
        (time >= release - 0.79 && time < overhead)
    if (onboard === ui.hidden) visible(onboard)
    if (!onboard) return false
    const aspect = innerWidth / innerHeight
    if (transfer) {
      mecha.anchors.head.localToWorld(camera.position.set(0, 0.1, 1.2))
      camera.rotation.set(-0.27, Math.PI, 0, 'YXZ')
      camera.aspect = aspect
      camera.fov = aspect < 0.95 ? 90 : 64
      camera.updateProjectionMatrix()
    } else feed.frame({ lift: time, aspect })
    look.update(dt, camera.rotation.x)
    look.apply(camera)
    const { height, speed } = ascent(time)
    const target =
      !transfer && time > release + 0.43
        ? beast.anchors.core.getWorldPosition(point)
        : null
    deck.frame({
      camera,
      clock: time,
      lookX: look.x,
      lookY: look.y,
      speed: transfer ? 1.95 / 1.1 : speed,
      depth: transfer ? shaftDepth : Math.max(0, -height),
      target,
      distance: target?.distanceTo(camera.position),
    })
    return true
  }
  visible(false)
  return {
    camera,
    deck,
    manual,
    live,
    pause: look.stop,
    dispose() {
      look.dispose()
      cancel.abort()
      ui.remove()
      deck.dispose()
      if (!session?.pod) pod.dispose()
    },
  }
}
