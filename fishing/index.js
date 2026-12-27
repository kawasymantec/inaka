import { recordCatch, species } from './record.js'
import { fishingRound, low, high } from './rules.js'
import { wetStep } from '../ripples.js'
import { streamRod } from './rod.js'
import './fishing.css'

const losses = {
  early: ['早合わせ', 'ウキが水の下に沈むまで待とう。'],
  late: ['餌を取られた', 'ウキが沈んだ瞬間に合わせよう。'],
  snap: ['糸が切れた', '強く引かれたら、巻く手を離そう。'],
  slack: ['針が外れた', '糸が緩む前に、もう一度巻こう。'],
}
const cm = (mm) => (mm / 10).toFixed(1) + ' cm'
function hud(book, spot) {
  const root = document.createElement('section')
  root.id = 'fishing'
  root.tabIndex = -1
  root.setAttribute('aria-label', '川釣り')
  root.innerHTML = `
    <div class="fl-top">
      <div><div class="fl-label">${spot.narrow ? '小川の瀬' : '川の流れ'}　${spot.speed.toFixed(1)} m/s</div>
      <div class="fl-title">川釣り <small id="fish-total"></small></div></div>
      <button id="fish-exit">竿をしまう <kbd>Esc</kbd></button>
    </div>
    <div class="fl-bite">今だ、合わせよう！<div><i></i></div></div>
    <div class="fl-bottom">
      <div class="fl-guide">
        <b id="fish-status" aria-live="polite"></b>
        <span id="fish-hint"></span>
        <div class="fl-meter">
          <div class="fl-caption"><span>緩い</span><strong>糸の張り</strong><span>強い</span></div>
          <div class="fl-tension"><i></i></div>
          <div class="fl-progress"><i></i></div>
          <div class="fl-caption"><span>引き寄せ</span><strong id="fish-remaining"></strong></div>
        </div>
        <div class="fl-record"></div>
      </div>
      <button id="fish-action"><span></span><kbd>Space</kbd></button>
    </div>`
  document.body.append(root)
  root.focus({ preventScroll: true })
  const find = (selector) => root.querySelector(selector)
  const status = find('#fish-status'),
    hint = find('#fish-hint'),
    records = find('.fl-record')
  const button = find('#fish-action'),
    text = find('#fish-action span')
  const remaining = find('#fish-remaining'),
    tension = find('.fl-tension i')
  const progress = find('.fl-progress i'),
    bite = find('.fl-bite i')
  function display(r) {
    const { phase, paid } = r
    root.dataset.phase = phase
    root.classList.remove('fl-warn')
    find('#fish-total').textContent = '通算 ' + book.count + ' 匹'
    if (phase === 'landed' || phase === 'ready') {
      records.replaceChildren()
      for (const fish of species) {
        const mark = document.createElement('span')
        const n = book.best[fish.id]
        mark.textContent = fish.name + '\n' + (n ? cm(n) : '―')
        records.append(mark)
      }
    }
    button.setAttribute('aria-disabled', String(phase === 'cast'))
    const line = {
      ready: [
        '投げる',
        'ウキが沈んだら合わせよう',
        '魚がかかったら、押して巻く。糸が張ったら離そう。',
      ],
      cast: ['投げる', '水面を見よう', '赤いウキが目印。'],
      wait: ['合わせる', 'ウキが沈むまで待とう', '小さな揺れはまだ様子見。'],
      bite: ['合わせる', 'ウキが沈んだ！', 'すぐに合わせよう。'],
      fight: ['巻く', '押して巻く、離して緩める', '白い針を緑の帯に保とう。'],
      lost: ['もう一投', ...(losses[r.reason] || [])],
      landed: [
        'もう一投',
        r.fish?.name + '　' + cm(r.length),
        (paid?.win ? '新記録　' : '') + '釣果の謝礼　＋' + paid?.yen + '円',
      ],
    }[phase]
    text.textContent = line[0]
    status.textContent = line[1]
    hint.textContent = line[2]
  }
  function update(r, held) {
    button.classList.toggle('fl-held', held)
    if (r.phase === 'fight') {
      tension.style.left = r.tension * 100 + '%'
      progress.style.transform = 'scaleX(' + r.progress + ')'
      const amount = Math.floor(r.progress * 100) + '%'
      if (remaining.textContent !== amount) remaining.textContent = amount
      const warning =
        r.tension > high ? '手を離す' : r.tension < low ? '巻こう' : ''
      root.classList.toggle('fl-warn', !!warning)
      const line = warning
        ? warning +
          '　' +
          (r.tension > high ? '糸が切れそう' : '糸が緩んでいる')
        : '白い針を緑の帯に保とう。'
      if (hint.textContent !== line) hint.textContent = line
    } else if (r.phase === 'bite') {
      bite.style.transform = 'scaleX(' + Math.max(0, 1 - r.age / r.window) + ')'
    }
  }
  return { root, button, leave: find('#fish-exit'), display, update }
}

export function openFishing({
  spot,
  player,
  hero,
  save,
  sound,
  persist,
  exit,
}) {
  const round = fishingRound(spot)
  const r = round.state
  const rod = streamRod(player, spot, hero)
  const ui = hud(save.fishing, spot)
  const controller = new AbortController()
  const handle = (el, event, fn) =>
    el.addEventListener(event, fn, { signal: controller.signal })
  let pressed = null,
    tick = 0,
    wave = 0,
    clock = 0,
    turns = 0,
    closed = false

  function change() {
    tick = wave = 0
    if (r.phase === 'cast') sound.hit(1910, 0.316, 0.19)
    if (
      r.phase === 'wait' ||
      r.phase === 'bite' ||
      r.phase === 'fight' ||
      r.phase === 'landed'
    ) {
      const force = r.phase === 'wait' ? 0.68 : r.phase === 'bite' ? 1.3 : 0.97
      wetStep(rod.water, clock, force)
      sound.wade(force)
    }
    if (r.phase === 'bite') sound.tone(576, 0.135, 0.21, 1081)
    if (r.phase === 'lost') {
      sound.hit(1670, 0.15, 0.21)
      pressed = null
    }
    if (r.phase === 'landed') {
      recordCatch(save, r)
      persist()
      pressed = null
      sound.chime()
    }
    ui.display(r)
    ui.update(r, pressed !== null)
  }
  function press(id) {
    if (pressed !== null || closed || r.phase === 'cast') return
    pressed = id
    const previous = r.phase
    round.strike()
    if (previous !== r.phase) change()
  }
  function release() {
    pressed = null
    ui.update(r, false)
  }
  handle(ui.leave, 'click', exit)
  handle(ui.button, 'pointerdown', (e) => {
    if (e.button !== 0 || pressed !== null) return
    e.preventDefault()
    ui.button.setPointerCapture(e.pointerId)
    press(e.pointerId)
  })
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    handle(ui.button, ev, (e) => {
      if (pressed === e.pointerId) release()
    })
  // Native button activation by assistive technology.
  handle(ui.button, 'click', (e) => {
    if (!e.detail) {
      press('click')
      release()
    }
  })
  handle(window, 'keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.code === 'Escape') {
      e.preventDefault()
      if (!e.repeat) exit()
      return
    }
    if (e.code !== 'Space' && (e.code !== 'Enter' || e.target === ui.leave))
      return
    e.preventDefault()
    if (!e.repeat) press(e.code)
  })
  handle(window, 'keyup', (e) => {
    if (e.code === pressed) release()
  })
  handle(window, 'blur', release)
  ui.display(r)
  return {
    state: r,
    step(dt, time) {
      clock = time
      const last = r.phase,
        held = pressed !== null
      round.step(dt, held)
      if (last !== r.phase) change()
      if (r.phase === 'fight' && held) {
        turns += dt * (13 - 7 * r.tension)
        tick -= dt
        if (tick <= 0) {
          sound.hit(1540 + 470 * r.tension, 0.051, 0.072)
          tick = 0.083 + 0.048 * r.tension
        }
      }
      if (r.phase === 'fight' || r.phase === 'wait') {
        wave -= dt
        if (wave < 0) {
          wetStep(
            rod.water,
            time,
            r.phase === 'wait' ? 0.36 : 0.69 + 0.62 * r.pull,
          )
          wave = r.phase === 'wait' ? 0.87 : 0.38
        }
      }
      ui.update(r, pressed !== null)
    },
    frame(camera) {
      rod.frame(camera, r, clock, turns)
    },
    blur: release,
    dispose() {
      if (closed) return
      closed = true
      controller.abort()
      rod.dispose()
      ui.root.remove()
    },
  }
}
