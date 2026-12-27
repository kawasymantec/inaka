import { createReel, reels } from './shots.js'
import { createLift } from './lift.js'
import { createCockpit } from './cockpit.js'
import { createBattle } from './battle.js'
import { enterRoom } from './room.js'
import './episode.css'

const next = {
  news: 'seat',
  seat: 'sit',
  sit: 'button',
  button: 'down',
  down: 'cockpit',
  cockpit: 'team',
  team: 'up',
  up: 'fight',
  win: 'victory',
  broken: 'defeat',
  timeout: 'defeat',
}

function soundscape(audio, fx) {
  const bank = {
    hit: [159, 0.21, 0.83, 89],
    smash: [78, 1.14, 1, 33],
    gun: [246, 0.52, 1.1, 37],
    step: [85, 0.34, 0.74, 45],
    laser: [687, 1.05, 0.42, 61],
    engine: [43, 2.55, 0.53, 152],
    hiss: [836, 0.84, 0.51, 0],
  }
  return (name) => {
    if (name === 'click' || name === 'lock') return fx.play(name)
    if (name === 'bell') return audio.chime(0.81)
    const [f, d, v, end] = bank[name] || bank.hit
    if (end) audio.tone(f, d, v * 0.63, end)
    audio.hit(f * 2.23, d, v)
  }
}
export function playEpisode({ hero, camera, renderer, render, sound, exit }) {
  const root = document.createElement('section')
  root.id = 'hakuji'
  root.tabIndex = -1
  root.setAttribute('aria-label', '特別編　決戦！大川内山')
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.innerHTML = `<div class="hj-stage"></div>
 <div class="hj-top"><button class="hj-skip">演出をスキップ</button><button class="hj-menu">一時停止</button></div>
 <div class="hj-dialogue" aria-live="polite"></div>
 <div id="hjPause" hidden><div><h2>決戦！大川内山</h2><p>中断すると、特別編を始める直前の状態に戻ります。</p>
 <button class="hj-bright" id="hjResume">続ける</button><button id="hjAudio"></button><button id="hjQuit">特別編を中断</button>
 </div></div>`
  document.body.append(root)
  root.focus({ preventScroll: true })
  document.body.classList.add('hj-playing')
  const $ = (sel) => root.querySelector(sel),
    host = $('.hj-stage'),
    overlay = $('#hjPause'),
    skip = $('.hj-skip'),
    controls = $('.hj-top')
  const token = new AbortController(),
    opts = { signal: token.signal }
  const caption = (s) => ($('.hj-dialogue').textContent = s)
  const fx = sound.machinery(),
    sfx = soundscape(sound, fx)
  fx.warm()
  let phase = '',
    stage = null,
    paused = false,
    dead = false
  const props = {
    host,
    hero,
    renderer,
    camera,
    render,
    sound,
    fx,
    caption,
    sfx,
  }
  function dispose() {
    if (dead) return
    dead = true
    token.abort()
    sound.silence()
    fx.stop()
    document.body.classList.remove('hj-playing', 'hj-paused')
    root.remove()
    stage?.dispose()
    stage = null
  }
  function close(result) {
    if (dead) return
    dispose()
    exit(result)
  }
  function ending(win) {
    controls.hidden = true
    const title = document.createElement('div')
    title.className = 'hj-end' + (win ? '' : ' defeat')
    title.textContent = win
      ? '大川内山の平和は、今日も\nおばあちゃんたちによって守られている。'
      : 'BAD END'
    host.append(title)
    let left = win ? 4 : 3
    return {
      update(dt) {
        left -= dt
        if (left <= 0) close(win ? 'win' : 'lost')
      },
      dispose() {
        title.remove()
      },
    }
  }
  function show(name) {
    if (dead) return
    stage?.dispose()
    stage = null
    host.replaceChildren()
    caption('')
    root.dataset.phase = phase = name
    const finish = (result) => {
      if (!dead && name === phase) show(result || next[name])
    }
    const args = { ...props, finish }
    skip.hidden = !(
      (reels[name] && name !== 'sit') ||
      name === 'down' ||
      name === 'up'
    )
    if (reels[name]) stage = createReel({ ...args, name })
    else if (name === 'victory' || name === 'defeat')
      stage = ending(name === 'victory')
    else if (name === 'seat' || name === 'button')
      stage = enterRoom({ ...args, button: name === 'button' })
    else if (name === 'down' || name === 'up') {
      if (name === 'down') sound.warmLine('fumi-intro')
      stage = createLift({ ...args, mode: name })
    } else if (name === 'cockpit') stage = createCockpit(args)
    else if (name === 'fight') stage = createBattle(args)
    else throw Error('Invalid scene ' + name)
  }
  function pause(on) {
    if (dead || controls.hidden || paused === on) return
    paused = on
    document.body.classList.toggle('hj-paused', on)
    overlay.hidden = !on
    host.inert = controls.inert = on
    if (on) {
      sound.silence()
      fx.stop()
      stage?.pause?.()
      $('#hjAudio').textContent = sound.muted ? '音を出す' : '消音にする'
      $('#hjResume').focus({ preventScroll: true })
    } else {
      sound.unlock()
      root.focus({ preventScroll: true })
    }
  }
  function leap() {
    if (!paused && !skip.hidden) show(next[phase])
  }
  skip.onclick = leap
  $('.hj-menu').onclick = () => pause(true)
  $('#hjQuit').onclick = () => close('quit')
  $('#hjResume').onclick = () => pause(false)
  $('#hjAudio').onclick = (e) => {
    sound.toggle()
    e.target.textContent = sound.muted ? '音を出す' : '消音にする'
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code === 'Escape') {
        e.preventDefault()
        pause(!paused)
        return
      }
      if (paused || controls.hidden) return
      if (e.target.tagName === 'BUTTON' && ['Space', 'Enter'].includes(e.code))
        return
      if (e.code === 'KeyX') {
        e.preventDefault()
        leap()
      }
      if (
        ['Enter', 'KeyE', 'Space'].includes(e.code) &&
        stage?.next &&
        phase !== 'sit'
      ) {
        e.preventDefault()
        stage.next()
      }
    },
    opts,
  )
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause(true)
    },
    opts,
  )
  window.addEventListener('blur', () => pause(true), opts)
  root.addEventListener('contextmenu', (e) => e.preventDefault(), opts)
  function update(dt) {
    if (paused || dead) return
    const now = stage
    now.update(dt)
    if (stage === now && stage?.scene)
      renderer.render(stage.scene, stage.camera)
  }
  try {
    show('news')
  } catch (e) {
    dispose()
    throw e
  }
  return {
    update,
    dispose,
    get phase() {
      return phase
    },
  }
}
