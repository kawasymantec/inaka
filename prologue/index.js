import { T, camera, renderer } from '../engine.js'
import { weather } from '../shower.js'
import { solar } from '../vista.js'
import { chimeShot } from './chime.js'
import { wishShot } from './wish.js'
import { village } from './village.js'
import { duration, cues, cutAt, firstVisit } from './cuts.js'
import './opening.css'

function presentation() {
  const root = document.createElement('section')
  root.id = 'prologue'
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-label', '序章　風鈴まつりの朝')
  root.tabIndex = -1
  root.innerHTML = `
    <div class="opening-title">佐賀県　伊万里市<strong>大川内山</strong><small>二〇二六年　夏</small></div>
    <p class="opening-line" role="status" aria-live="polite"></p>
    <div class="opening-film"></div>
    <div class="opening-controls">
      <button type="button" data-opening="audio" aria-label="音声" title="音声を切り替える（M）">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9l5 0 6-5v16l-6-5H3Z" fill="currentColor"/>
        <path class="playing" d="M17 8q4 4 0 8m2-11q7 7 0 14"/><path class="muted" d="M17 9l5 6m0-6-5 6"/></svg>
        <span></span>
      </button>
      <button type="button" data-opening="skip" title="物語を始める（Esc）">スキップ
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l10 7-10 7Z" fill="currentColor"/><path d="M19 5v14"/></svg>
      </button>
    </div>`
  document.body.append(root)
  const $ = (s) => root.querySelector(s)
  const title = $('.opening-title'),
    line = $('.opening-line'),
    film = $('.opening-film')
  const audio = $('[data-opening=audio]'),
    skip = $('[data-opening=skip]')
  const text = audio.querySelector('span')
  function draw(cut) {
    if (root.dataset.shot !== cut.id) root.dataset.shot = cut.id
    film.style.opacity = cut.shade
    title.style.opacity = cut.title
    title.hidden = cut.id !== 'street'
    if (line.textContent !== cut.subtitle) line.textContent = cut.subtitle
    line.style.opacity = cut.opacity
    root.style.setProperty('--bars', cut.bars)
  }
  function label(on) {
    audio.setAttribute('aria-pressed', String(on))
    text.textContent = on ? '音声あり' : '音を出す'
  }
  return { root, draw, audio, skip, label }
}

function storage() {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function createPrologue({
  hero,
  car,
  cargo,
  local,
  wheel,
  sound,
  render,
  enter,
  leave,
  key,
}) {
  const world = village({
    camera,
    hero,
    car,
    cargo,
    local,
    wheel,
    sound,
    render,
  })
  let ui, replay, enabled, elapsed, last, cue, detail, first
  let checked = false
  const initialCamera = new T.PerspectiveCamera()
  const insertCamera = new T.PerspectiveCamera()
  const inserts = { bell: chimeShot, paper: wishShot }
  function release() {
    detail?.shot.dispose()
    detail = null
  }
  function end() {
    if (!ui) return
    release()
    sound.silence()
    removeEventListener('keydown', keyboard, true)
    ui.root.remove()
    ui = null
    camera.copy(initialCamera)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    document.body.classList.remove('in-prologue')
    leave(first)
  }
  function warm() {
    sound.warmLine('haru-wish')
    sound.warmLine('gen')
    sound.fairAmbience()
    sound.cascade(Infinity, 0)
    sound.bicycleDrive(0)
    sound.rev(-1)
  }
  function toggle() {
    if (!ui) return
    if (enabled || sound.muted) document.getElementById('sound').click()
    else {
      sound.unlock()
      sound.chime(0.43)
    }
    enabled = !sound.muted
    if (enabled) warm()
    ui.label(enabled)
  }
  function keyboard(e) {
    if (!ui || e.altKey || e.ctrlKey || e.metaKey) return
    e.stopPropagation()
    if (e.key === 'Tab') {
      e.preventDefault()
      const back =
        document.activeElement === ui.skip ||
        (document.activeElement === ui.root && !e.shiftKey)
      ;(back ? ui.audio : ui.skip).focus()
      return
    }
    if (e.target.tagName === 'BUTTON' && ['Enter', 'Space'].includes(e.code))
      return
    e.preventDefault()
    if (e.repeat) return
    if (e.code === 'KeyM') toggle()
    if (['Escape', 'Enter', 'Space'].includes(e.code)) end()
  }
  function play(automatic = false) {
    if (ui || document.hidden) return false
    first = automatic && firstVisit(key, '', storage())
    replay = !first
    enter()
    initialCamera.copy(camera)
    document.body.classList.add('in-prologue')
    ui = presentation()
    addEventListener('keydown', keyboard, true)
    ui.audio.onclick = toggle
    ui.skip.onclick = end
    ui.root.focus({ preventScroll: true })
    enabled = sound.audible()
    if (enabled) warm()
    ui.label(enabled)
    world.reset()
    last = undefined
    elapsed = cue = 0
    return true
  }
  function auto() {
    if (checked || document.hidden) return false
    checked = true
    return firstVisit(key, location.hash, storage()) && play(true)
  }
  function visibility() {
    if (!ui) return
    last = undefined
    if (!document.hidden && enabled) sound.unlock()
  }
  function audio(cut) {
    if (enabled)
      sound.environment(
        elapsed,
        cut.id === 'mill' ? 2 : 31,
        0,
        cut.id === 'paper' ? 0.76 : 0.26,
      )
    while (cue < cues.length && elapsed >= cues[cue].at) {
      const event = cues[cue++]
      if (!enabled) continue
      if (event.line)
        sound.line(event.line, event.line === 'gen' ? local.g : 'haru')
      if (event.bell) sound.chime(event.bell, event.pan)
      if (event.rustle) sound.fairSound('paper', event.rustle, 0.91)
    }
  }
  function expose(cut) {
    if (detail?.id !== cut.id) release()
    if (inserts[cut.id]) {
      if (!detail) {
        const scene = new T.Scene()
        const shot = inserts[cut.id]({ camera: insertCamera, scene })
        detail = { id: cut.id, shot, scene }
      }
      detail.shot.frame(cut.seconds, innerWidth, innerHeight)
      renderer.render(detail.scene, insertCamera)
      return
    }
    // The preview is always a sunny morning. Keep the player's actual rain,
    // wet road and time untouched, including after a skip on this very frame.
    const { rain, wet } = weather
    const showers = solar.showers.value
    try {
      weather.rain = weather.wet = solar.showers.value = 0
      world.frame(cut, elapsed, enabled)
    } finally {
      weather.rain = rain
      weather.wet = wet
      solar.showers.value = showers
    }
  }
  function frame(now) {
    if (!ui || document.hidden) return
    elapsed += last === undefined ? 0 : Math.max(0, (now - last) * 0.001)
    last = now
    if (elapsed >= duration) return end()
    const cut = cutAt(elapsed, replay)
    const changed = ui.root.dataset.shot !== cut.id
    ui.draw(cut)
    try {
      expose(cut)
      audio(cut)
      // Shader compilation on a cut can consume an entire second on a phone.
      // Start this shot's clock once its first rendered frame is ready.
      if (changed) last = undefined
    } catch (error) {
      console.error(error)
      end()
    }
  }
  return {
    play: () => play(false),
    auto,
    frame,
    visibility,
    get active() {
      return !!ui
    },
  }
}
