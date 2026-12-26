// The small wheels belong to the hanging panel at the mill. Haru follows
// the two brushstrokes in silence. The bells only sound back in the plaza.
import { edge, picture } from './pairInk.js'
import {
  createPair,
  names,
  advanceAngle,
  glyph,
  period,
  route,
  through,
} from './pairRules.js'
import './pair.css'

const guide = [
  ['一　絵付け', '二枚の絵を回し、梅の枝をつなぐ。二人の署名を下に。'],
  ['二　割印', '青い縁を回し、中央に「ひのえうま」の二文字を合わせる。'],
  ['三　筆の跡', '梅の幹から花へ、金の点をたどる。指でなぞるか、順に押そう。'],
  [
    '丙午　1966 ― 2026',
    '左のハルが先、右のフミがあと。広場の風鈴で、二人の音をつなごう。',
  ],
]
const keyHelp = [
  '左の絵  A・D　　右の絵  ←・→　　手がかり  H',
  '左の縁  A・D　　右の縁  ←・→　　手がかり  H',
  '金の点を 1 〜 5 の順に　　手がかり  H',
  'Enter で進む',
]
const linework =
  'M139 384 C234 292 240 292 296 263 C368 228 412 269 474 270 L540 270 L606 270 Q640 269 685 254 L728 236 L758 230 Q792 204 856 186 L886 164 L928 133'
const arrows = [
  '<path d="M10 4L4 10l6 6M5 10h10a7 7 0 010 14h-4"/>',
  '<path d="M18 4l6 6-6 6M23 10H13a7 7 0 000 14h4"/>',
]
function surface(root) {
  root.className = 'pair'
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-labelledby', 'pair-title')
  root.setAttribute('aria-describedby', 'pair-clue')
  root.tabIndex = -1
  root.innerHTML = `
    <div class="pair-frame">
      <div class="pair-head">
        <button data-do="close"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M16 5l-8 7 8 7"/></svg>中断</button>
        <div><small>水車小屋　昭和四十一年　夏</small><h2 id="pair-title">ひと枝の梅</h2></div>
        <button data-do="hint" aria-pressed="false">手がかり</button>
      </div>
      <div class="pair-stage">
        <div class="pair-board">
          <div class="pair-dish" data-side="0"></div><div class="pair-dish" data-side="1"></div>
          <svg class="pair-route" viewBox="0 0 1080 540" aria-hidden="true">
            <path class="pair-seam" d="M473 271 Q540 269 607 271"/>
            <path class="pair-seam-light" d="M473 271 Q540 269 607 271"/>
            <path class="pair-path" d="${linework}" pathLength="100"/>
          </svg>
          <div class="pair-clasp" aria-hidden="true"><b></b><b></b></div>
          <div class="pair-trace">
          ${route.map(([x, y], i) => `<button data-point="${i}" aria-label="${['梅の根元', '左の枝', '丙午の印', '右の枝', '梅の花'][i]}" style="left:${x / 10.8}%;top:${y / 5.4}%"><i></i></button>`).join('')}
          </div>
        </div>
      </div>
      <div class="pair-controls">
        ${names
          .map(
            (name, i) => `<div class="pair-control">
          <button data-turn="${2 * i}" aria-label="${name}の皿を反時計回りに回す"><svg viewBox="0 0 28 28" aria-hidden="true">${arrows[0]}</svg></button>
          <span>${name}<small></small></span>
          <button data-turn="${2 * i + 1}" aria-label="${name}の皿を時計回りに回す"><svg viewBox="0 0 28 28" aria-hidden="true">${arrows[1]}</svg></button>
        </div>`,
          )
          .join('')}
      </div>
      <div class="pair-note" aria-live="polite"><b></b><span id="pair-clue"></span></div>
      <button class="pair-next" data-do="finish">鳴らし方を覚えた</button>
      <div class="pair-keys"></div>
    </div>
  `
}

export function openPair({ finish, close, sound }) {
  const root = document.createElement('section')
  const game = createPair()
  const controller = new AbortController()
  const on = (el, type, fn, options) =>
    el.addEventListener(type, fn, { ...options, signal: controller.signal })
  const at = (selector) => root.querySelector(selector)
  const tick = (pitch, volume = 0.061) => {
    if (!sound?.muted) sound?.hit?.(pitch, 0.097, volume)
  }
  const previous = document.activeElement
  let drag,
    disposed = false,
    hint = false,
    message = ''
  surface(root)
  const wheels = [[], []]
  const dishes = [...root.querySelectorAll('.pair-dish')]
  const board = at('.pair-board'),
    next = at('.pair-next'),
    tip = at('[data-do="hint"]')
  const trace = at('.pair-trace')
  const points = [...trace.children]
  const arrows = [...root.querySelectorAll('[data-turn]')]
  const labels = [...root.querySelectorAll('.pair-control small')]
  const clasp = at('.pair-clasp'),
    stamps = [...clasp.children]
  for (const [i, dish] of dishes.entries()) {
    for (const [j, paint] of [picture, edge].entries()) {
      const layer = paint(i)
      layer.className = j ? 'pair-edge' : 'pair-picture'
      layer.setAttribute('aria-hidden', 'true')
      wheels[j].push(layer)
      dish.append(layer)
    }
  }
  function rotate(phase, i, amount, fast = false) {
    const layer = wheels[phase][i]
    layer.classList.toggle('pair-dragging', fast)
    layer.style.transform = 'rotate(' + amount / period(phase, i) + 'turn)'
  }
  function update() {
    const { phase, count, matched } = game
    const rolling = phase < 2
    root.dataset.phase = String(phase)
    at('.pair-note b').textContent = guide[phase][0]
    at('.pair-keys').textContent = keyHelp[phase]
    let clue = guide[phase][1]
    if (message) clue = message
    else if (hint)
      clue = (phase === 1 ? 'ひのえは「丙」、うまは「午」。' : '') + game.hint
    at('#pair-clue').textContent = clue
    next.hidden = phase !== 3
    tip.hidden = phase === 3
    tip.setAttribute('aria-pressed', String(hint))
    at('.pair-controls').hidden = !rolling
    trace.hidden = phase !== 2
    clasp.hidden = phase !== 1
    for (const [i, dish] of dishes.entries()) {
      for (const j of [0, 1]) rotate(j, i, game.turns[j][i])
      const sign = glyph(i, game.turns[1][i])
      stamps[i].textContent = sign
      stamps[i].classList.toggle('pair-ok', matched[i])
      dish.classList.toggle('pair-fit', matched[i])
      const detail =
        phase === 0 ? (matched[i] ? '署名が下' : '絵を回す') : sign + 'の印'
      labels[i].textContent = detail
      const turn = phase === 0 ? '絵' : '縁'
      arrows[i * 2].ariaLabel =
        names[i] + 'の' + turn + 'を反時計回りに回す。' + detail
      arrows[i * 2 + 1].ariaLabel =
        names[i] + 'の' + turn + 'を時計回りに回す。' + detail
    }
    at('.pair-path').style.strokeDashoffset = String(
      [100, 100, 76, 49, 23, 0][count],
    )
    for (const [i, point] of points.entries()) {
      point.classList.toggle('pair-touched', i < count)
      point.classList.toggle(
        'pair-current',
        (hint || count === 0) && i === count,
      )
      point.setAttribute('aria-pressed', String(i < count))
    }
  }
  function dispose() {
    if (disposed) return
    disposed = true
    controller.abort()
    drag = undefined
    root.remove()
    if (previous?.isConnected) previous.focus({ preventScroll: true })
  }
  function leave(done) {
    if (disposed) return
    dispose()
    if (done) finish()
    else close()
  }
  function turn(i, n) {
    if (drag || disposed) return
    const last = game.phase
    message = ''
    if (game.turn(i, n)) {
      if (last !== game.phase) {
        tick(1760, 0.114)
        hint = false
        if (document.activeElement?.hasAttribute('data-turn'))
          root.focus({ preventScroll: true })
      } else tick(880)
    }
    update()
  }
  function touch(i) {
    if (disposed || game.phase !== 2) return
    message = ''
    if (game.touch(i)) {
      tick(810 + i * 145, 0.09)
      if (game.phase === 3) hint = false
    } else if (i >= game.count) {
      message = game.count
        ? '金の線が途切れた。光った点の続きから、隣の点へ。'
        : '太い幹の根元から始めよう。'
      tick(380)
    }
    update()
    if (game.phase === 3) next.focus({ preventScroll: true })
  }
  function local(e) {
    const r = board.getBoundingClientRect()
    return [
      ((e.clientX - r.left) * 1080) / r.width,
      ((e.clientY - r.top) * 540) / r.height,
    ]
  }
  function move(e) {
    if (!drag || drag.id !== e.pointerId) return
    const [x, y] = local(e)
    if (drag.trace) {
      const r = Math.min(88, Math.max(46, 21600 / board.clientWidth))
      while (game.phase === 2 && through(drag.x, drag.y, x, y, game.count, r))
        touch(game.count)
      drag.x = x
      drag.y = y
      return
    }
    const { i, phase } = drag
    const dx = x - 270 - 540 * i,
      dy = y - 270
    const angle = Math.atan2(dy, dx)
    if (Math.hypot(dx, dy) < 33) {
      drag.angle = null
      return
    }
    if (drag.angle != null)
      drag.amount +=
        (advanceAngle(drag.angle, angle) * period(phase, i)) / (2 * Math.PI)
    drag.angle = angle
    const step = Math.round(drag.amount)
    rotate(phase, i, game.turns[phase][i] + drag.amount, true)
    if (drag.last !== step) {
      drag.last = step
      if (phase === 1) {
        const text = glyph(i, game.turns[1][i] + step)
        stamps[i].textContent = text
        stamps[i].classList.toggle('pair-ok', text === (i ? '午' : '丙'))
      }
      tick(811, 0.041)
    }
  }
  function cancel() {
    if (!drag) return
    drag = undefined
    update()
  }
  on(board, 'pointerdown', (e) => {
    if (drag || game.phase === 3 || e.button !== 0) return
    const [x, y] = local(e)
    if (game.phase === 2) {
      drag = { id: e.pointerId, trace: true, x, y, first: game.count }
    } else {
      const i = Number(x >= 540)
      const dx = x - 270 - 540 * i,
        dy = y - 270
      const d = Math.hypot(dx, dy)
      if (d > 269) return
      drag = {
        id: e.pointerId,
        phase: game.phase,
        i,
        angle: d < 33 ? null : Math.atan2(dy, dx),
        amount: 0,
        last: 0,
      }
    }
    e.preventDefault()
    board.setPointerCapture(e.pointerId)
    move(e)
  })
  on(board, 'pointermove', move)
  on(board, 'pointerup', (e) => {
    if (drag?.id !== e.pointerId) return
    const state = drag
    move(e)
    drag = undefined
    if (state.trace) {
      if (game.phase === 2 && game.count === state.first) {
        const [x, y] = local(e)
        const target = route.findIndex(
          ([u, v]) => Math.hypot(x - u, y - v) < 81,
        )
        if (target !== -1) touch(target)
      }
    } else turn(state.i, Math.round(state.amount))
  })
  for (const kind of ['pointercancel', 'lostpointercapture'])
    on(board, kind, (e) => {
      if (drag?.id === e.pointerId) cancel()
    })
  on(window, 'blur', cancel)
  on(window, 'resize', cancel)
  on(document, 'visibilitychange', cancel)
  function clue() {
    if (drag || game.phase === 3) return
    hint = !hint
    message = ''
    tick(700)
    update()
  }
  function press(b, key) {
    if (!b || disposed) return
    const { point, turn: index, do: cmd } = b.dataset
    if (cmd === 'close') leave(false)
    else if (cmd === 'finish' && game.phase === 3) leave(true)
    else if (cmd === 'hint') clue()
    else if (index !== undefined)
      turn(Math.floor(index / 2), Number(index) % 2 ? 1 : -1)
    else if (point !== undefined && key) touch(Number(point))
  }
  // Some mobile engines suppress the next click after a long captured
  // swipe. Complete a deliberate touch on the same control at touchend.
  on(
    root,
    'touchend',
    (e) => {
      const b = e.target.closest('button')
      if (
        !b ||
        b.dataset.point !== undefined ||
        !e.cancelable ||
        e.touches.length
      )
        return
      const p = e.changedTouches[0]
      if (
        document.elementFromPoint(p.clientX, p.clientY)?.closest('button') !== b
      )
        return
      e.preventDefault()
      press(b, false)
    },
    { passive: false },
  )
  on(root, 'click', (e) => press(e.target.closest('button'), !e.detail))
  on(
    window,
    'keydown',
    (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || disposed) return
      if (e.code === 'Tab') {
        const active = [...root.querySelectorAll('button')].filter(
          (b) => b.getClientRects().length,
        )
        const first = active[0],
          last = active.at(-1)
        if (
          document.activeElement === root ||
          !root.contains(document.activeElement) ||
          (e.shiftKey
            ? document.activeElement === first
            : document.activeElement === last)
        ) {
          e.preventDefault()
          ;(e.shiftKey ? last : first).focus({ preventScroll: true })
        }
        return
      }
      const n = ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].indexOf(e.code)
      const digit = /^(?:Digit|Numpad)[1-5]$/.test(e.code)
      if (
        n < 0 &&
        !digit &&
        !['Escape', 'KeyH', 'Enter', 'Space'].includes(e.code)
      )
        return
      if (
        (e.code === 'Enter' || e.code === 'Space') &&
        e.target.tagName === 'BUTTON'
      )
        return
      e.preventDefault()
      e.stopPropagation()
      if (e.repeat || drag) return
      if (e.code === 'Escape') leave(false)
      else if (e.code === 'KeyH') clue()
      else if (n >= 0 && game.phase < 2) turn(n >> 1, n % 2 ? 1 : -1)
      else if (digit && game.phase === 2) touch(Number(e.code.at(-1)) - 1)
      else if ((e.code === 'Enter' || e.code === 'Space') && game.phase === 3)
        leave(true)
    },
    { capture: true },
  )
  update()
  document.body.append(root)
  root.focus({ preventScroll: true })
  return { dispose }
}
