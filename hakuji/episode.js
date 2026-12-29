import { warmValley } from './arena.js'
import { drawStage } from './visor.js'
import { createWeight } from './weight.js'
import { warmCast } from './crewCast.js'
import { createReel, reels } from './shots.js'
import { createLift } from './lift.js'
import { createCockpit } from './cockpit.js'
import { createBattle } from './battle.js'
import { enterRoom } from './room.js'
import './episode.css'
export { prepareEpisode } from './preload.js'

const next = {
  news: 'seat',
  seat: 'sit',
  sit: 'button',
  button: 'down',
  down: 'cockpit',
  cockpit: 'team',
  team: 'transfer',
  transfer: 'openField',
  openField: 'up',
  up: 'fight',
  win: 'victory',
  broken: 'defeat',
  timeout: 'defeat',
}

export function playEpisode({
  hero,
  camera,
  renderer,
  render,
  sound,
  score,
  exit,
  session,
}) {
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
 <small class="hj-music"></small>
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
  const fx = session?.fx ?? sound.machinery(createWeight)
  const sfx = fx.play
  if (!session) fx.warm()
  let phase = '',
    stage = null,
    paused = false,
    dead = false
  const props = {
    session,
    valley: session?.valley ?? warmValley(),
    // Damage belongs to this episode only, including the first house
    // under the beast's left hand if the introduction was skipped.
    damaged: new Set(['10,-5']),
    host,
    hero,
    renderer,
    camera,
    render,
    sound,
    score,
    fx,
    caption,
    sfx,
  }
  function dispose() {
    if (dead) return
    dead = true
    token.abort()
    sound.silence()
    score.dispose()
    document.body.classList.remove('hj-playing', 'hj-paused')
    root.remove()
    stage?.dispose()
    if (session) session.dispose()
    else fx.dispose()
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
    if (name === 'news') {
      score.play('news')
    } else if (name === 'seat') {
      // Also covers skipping the entire newsreel before the landing.
      score.play('invasion')
      score.prepare('launch')
    } else if (name === 'sit') {
      // The walk to the cushion is the last live village shot until the ending.
      session?.releaseVillage?.()
    } else if (name === 'team') score.prepare('fight')
    else if (name === 'fight') score.play('fight')
    else if (['win', 'broken', 'timeout'].includes(name)) score.play(null)
    fx.ambience(
      {
        down: 'bay',
        cockpit: 'cockpit',
        team: 'base',
        transfer: 'bay',
        openField: 'base',
        up: 'bay',
        fight: 'fight',
        win: 'storm',
        broken: 'storm',
        timeout: 'storm',
      }[name] ?? null,
    )
    const finish = (result) => {
      if (!dead && name === phase) show(result || next[name])
    }
    const args = { ...props, finish }
    skip.hidden = !(
      (reels[name] && name !== 'sit') ||
      name === 'down' ||
      name === 'transfer' ||
      name === 'up'
    )
    if (reels[name]) stage = createReel({ ...args, name })
    else if (name === 'victory' || name === 'defeat')
      stage = ending(name === 'victory')
    else if (name === 'seat' || name === 'button')
      stage = enterRoom({ ...args, button: name === 'button' })
    else if (name === 'down' || name === 'up' || name === 'transfer') {
      if (name === 'down') sound.warmLine('fumi-intro')
      if (name === 'down' && session?.down) {
        stage = session.down
        session.down = null
        stage.enter(args)
      } else
        stage = createLift({
          ...args,
          mode: name,
          clearance: (ready) =>
            createReel({ ...args, name: 'clearance', finish: ready }),
        })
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
      score.pause()
      fx.stop()
      stage?.pause?.()
      $('.hj-music').textContent = score.title
        ? '音楽　魔王魂　「' + score.title + '」'
        : ''
      $('#hjAudio').textContent = sound.muted ? '音を出す' : '消音にする'
      $('#hjResume').focus({ preventScroll: true })
    } else {
      sound.unlock()
      score.resume()
      fx.resume()
      root.focus({ preventScroll: true })
    }
  }
  function leap() {
    if (paused || skip.hidden) return
    // Cut off the old shot's tail, including its convolver and any queued
    // room reflections. Normal cuts let the decay continue across shots.
    fx.stop()
    if (phase === 'fight') {
      fx.resume('fight')
      stage.skipSupport()
      skip.hidden = true
      return
    }
    fx.resume(null)
    if (phase === 'transfer' || phase === 'up') {
      if (stage.canSkip) stage.skip()
      if (stage?.canSkip === false) skip.hidden = true
      return
    }
    show(next[phase])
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
    try {
      session?.warmNext?.(phase)
    } catch (error) {
      console.error(error)
      close('error')
      return
    }
    now.update(dt)
    if (!dead) score.duck(Boolean(sound.currentSpeaker()), stage?.command)
    if (
      stage === now &&
      (phase === 'fight' || phase === 'transfer' || phase === 'up') &&
      skip.hidden === now.canSkip
    )
      skip.hidden = !now.canSkip
    if (stage === now && stage?.scene) drawStage(renderer, stage)
  }
  try {
    if (!session) warmCast('presenter', 'haru', 'sayo')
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
