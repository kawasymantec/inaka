import { rounds, directions, names, flow, hint } from './irrigationRules.js'
import {
  landscape,
  centres,
  fields,
  side,
  channels,
  numbers,
  volumes,
} from './irrigationMap.js'
import { lotus } from './irrigationReveal.js'
import { line, oval, sans } from '../fair/bellsInk.js'
import './irrigate.css'

const icon = {
  back: 'M15 5l-7 7 7 7',
  undo: 'M4 4v7h7M4 11C9 -1 24 7 19 16Q17 21 10 20',
  lamp: 'M9 17Q9 15 7 13a7 7 0 1 1 10 0q-2 2-2 4ZM10 21h4',
  left: 'M12 3v6L4 17m0-7v7h7',
  divide: 'M12 2v7L3 18m0-6v6h5M12 9l9 9m0-6v6h-5',
  right: 'M12 3v6l8 8m0-7v7h-7',
  next: 'M4 12h16m-6-6 6 6-6 6',
}
const svg = (key) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icon[key]}"/></svg>`
const position = ([x, y]) =>
  `left:${(x * 100) / side}%;top:${(y * 100) / side}%`
const instructions = [
  '金の門を押して、左・半分ずつ・右に切り替えよう。下の石は半分ずつ。田の数字は 水量 / 目標。',
  '石の下に、もう二つの金の門。今度は合流した水も振り分けられる。',
]
const fieldText = (diff) =>
  !diff ? 'ぴったり' : diff > 0 ? diff + ' 多い' : -diff + ' 足りない'
function drawWater(g, routes, amounts) {
  g.save()
  g.lineCap = g.lineJoin = 'round'
  for (const [i, d] of routes.entries()) {
    if (!amounts[i]) continue
    line(g, d, '#1a5064', 19)
    line(g, d, '#3896ab', 12 + Math.min(5, amounts[i]))
    line(g, d, '#74c5ce', 6)
  }
  // The number goes in the middle of every stream, including a dry one.
  // Distinct dark and light inks keep this readable without relying on hue.
  g.font = 'bold 27px ' + sans
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (const [i, [x, y]] of numbers.entries()) {
    const n = amounts[i],
      w = n < 10 ? 22 : 28
    oval(g, x, y + 3, w + 1, 22, '#251d1191')
    oval(g, x, y, w + 1, 21, '#eed8ac')
    oval(g, x, y, w - 1, 19, !n ? '#72543a' : i < 3 ? '#163045' : '#155367')
    g.fillStyle = !n ? '#ecd6b5' : '#fffcea'
    g.fillText(n, x, y + 1)
  }
  g.restore()
}

export function openIrrigation({ close, finish, sound }) {
  const root = document.createElement('div')
  root.className = 'waterkeeper'
  root.tabIndex = -1
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-label', '水番のからくり')
  root.innerHTML = `<div class="wk-sheet">
    <div class="wk-top">
      <button type="button" data-do="back">${svg('back')} 納屋に戻る</button>
      <span class="wk-stage"></span>
    </div>
    <div class="wk-title">
      <h2>水番のからくり</h2><span class="wk-stamp">北田</span>
    </div>
    <div class="wk-figure">
      <canvas width="1080" height="1080" aria-hidden="true"></canvas>
      <canvas width="720" height="720" aria-hidden="true"></canvas>
      <div class="wk-gates">${centres.map((p, i) => `<button type="button" style="${position(p)}" data-gate="${i}"></button>`).join('')}</div>
      <div class="wk-fields" aria-live="polite" aria-atomic="true">${fields.map((name, i) => `<div style="${position([124 + i * 233, 617])}"><b>${name}</b><em></em><small></small></div>`).join('')}</div>
    </div>
    <div class="wk-book">
      <div class="wk-ledger" aria-hidden="true"></div>
      <div class="wk-note" role="status" aria-atomic="true">
        <strong></strong><span></span>
      </div>
      <div class="wk-keys">
        <button type="button" data-do="undo">${svg('undo')} 一手戻す</button>
        <button type="button" data-do="reset">やり直す</button>
        <button type="button" data-do="hint">${svg('lamp')}<span></span></button>
        <button type="button" data-do="next"><span></span>${svg('next')}</button>
      </div>
      <small class="wk-shortcuts">数字キーで門を回す　 Z で一手戻す　 H でヒント</small>
    </div>
  </div>`
  const oldFocus = document.activeElement
  document.body.append(root)
  root.focus({ preventScroll: true })
  const find = (s) => root.querySelector(s)
  const key = (name) => find('[data-do="' + name + '"]')
  const buttons = [...root.querySelectorAll('[data-gate]')]
  const plots = [...root.querySelectorAll('.wk-fields > div')]
  const [board, glints] = root.querySelectorAll('canvas')
  const routes = channels.map((d) => new Path2D(d))
  const wash = landscape()
  const g = board.getContext('2d')
  g.scale(board.width / side, board.height / side)
  const glint = glints.getContext('2d')
  const ctrl = new AbortController()
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let stage = 0,
    round = rounds[0],
    gates = round.start.slice(),
    result,
    amounts,
    selected = 0
  let undo = [],
    level = 0,
    found = false,
    frame = 0,
    previous = -Infinity
  function ripples(now) {
    if (motion.matches || found || ctrl.signal.aborted) return
    frame = requestAnimationFrame(ripples)
    if (now - previous < 54) return
    previous = now
    glint.clearRect(0, 0, side, side)
    glint.setLineDash([7, 29, 4, 38])
    for (const [i, volume] of amounts.entries()) {
      if (!volume) continue
      glint.lineDashOffset = -(
        i * 13 +
        now * (0.047 + Math.min(9, volume) * 0.003)
      )
      line(glint, routes[i], '#eefffeae', 3)
    }
    // Never let a highlight run across a printed figure.
    for (const [x, y] of numbers) glint.clearRect(x - 28, y - 22, 56, 44)
    glint.setLineDash([])
    for (const [i, water] of result.fields.entries()) {
      if (!water) continue
      const t = (now * 0.00064 + 0.26 * i) % 1
      const x = 124 + 233 * i
      glint.beginPath()
      glint.ellipse(x, 551, 9 + 79 * t, 4 + 11 * t, 0, 0, Math.PI * 2)
      glint.strokeStyle = 'rgba(235,255,241,' + 0.88 * (1 - t) + ')'
      glint.lineWidth = 3
      glint.stroke()
      if (!result.balance[i]) {
        const p = 28 + 233 * i + 170 * t
        oval(glint, p, 542 + 8 * Math.sin(t * 8), 15, 2, '#fffac5ce')
      }
    }
  }
  function status(title, detail) {
    find('.wk-note strong').textContent = title
    find('.wk-note span').textContent = detail
  }
  function ledger(i) {
    selected = i
    const source = amounts[i]
    const outlet = 5 + 2 * i
    const left = amounts[outlet],
      right = amounts[outlet + 1]
    find('.wk-ledger').innerHTML =
      '<b>' +
      names[i] +
      '　水量 ' +
      source +
      '</b><span>' +
      svg('left') +
      '左へ ' +
      left +
      '</span><span>' +
      svg('right') +
      '右へ ' +
      right +
      '</span>'
  }
  function render() {
    result = flow(round, gates)
    const solved = result.solved
    const help = !solved && hint(stage, gates, level)
    g.drawImage(wash, 0, 0, side, side)
    amounts = volumes(round, result)
    drawWater(g, routes, amounts)
    glint.clearRect(0, 0, side, side)
    for (const [i, diff] of result.balance.entries()) {
      const amount = Math.min(1, Math.abs(diff) / round.target[i])
      g.fillStyle = !diff
        ? '#f7e46322'
        : diff > 0
          ? 'rgba(45,120,165,' + 0.36 * amount + ')'
          : 'rgba(110,67,26,' + 0.59 * amount + ')'
      g.fillRect(21 + 233 * i, 534, 206, 151)
    }
    ledger(help?.index ?? selected)
    root.dataset.stage = stage + 1
    root.dataset.done = solved
    find('.wk-stage').textContent = round.name + '　' + (stage + 1) + ' / 2'
    buttons.forEach((b, i) => {
      const stone = i >= round.gates
      const v = stone ? 1 : gates[i]
      b.disabled = solved || stone
      b.classList.toggle('wk-stone', stone)
      b.classList.toggle('wk-guided', help?.index === i)
      b.setAttribute(
        'aria-label',
        names[i] +
          '、' +
          directions[v] +
          '、水量' +
          amounts[i] +
          '、左へ' +
          amounts[5 + 2 * i] +
          '、右へ' +
          amounts[6 + 2 * i] +
          (stone ? '、固定' : ''),
      )
      b.innerHTML =
        svg(['left', 'divide', 'right'][v]) +
        (stone ? '' : `<span>${i + 1}</span>`)
    })
    plots.forEach((elm, i) => {
      const n = result.fields[i],
        goal = round.target[i],
        diff = result.balance[i]
      elm.querySelector('em').innerHTML = n + '<i>/</i>' + goal
      elm.querySelector('small').textContent = fieldText(diff)
      elm.dataset.fill = diff === 0 ? 'ok' : diff > 0 ? 'high' : 'low'
    })
    if (solved) {
      if (!stage)
        status(
          '一番水が行き渡った',
          '「まだ水の音がするねえ」　石の下で、古い仕掛けが動きだした。',
        )
      else
        status(
          '三枚の田が、青く光る',
          '水が澄むと、畦の下できらりと何かが光った。',
        )
    } else if (help)
      status(
        ['', '水番の覚え書き　一', '水番の覚え書き　二', '次に回す門'][level],
        help.line,
      )
    else status('三枚の田を目標の水量に', instructions[stage])
    key('hint').querySelector('span').textContent = [
      'ヒント',
      '次のヒント',
      '一手ずつ',
      '説明に戻る',
    ][level]
    key('undo').disabled = key('reset').disabled = !undo.length
    key('next').querySelector('span').textContent = stage
      ? '畦を調べる'
      : '二番水へ'
    if (solved) {
      sound?.chime?.(0.66)
      key('next').focus({ preventScroll: true })
    }
  }
  function turn(i) {
    if (result.solved || i < 0 || i >= round.gates) return
    selected = i
    undo.push(i)
    gates[i] = (gates[i] + 1) % 3
    sound?.fairSound?.('hit', 0.52, 0.67 + i * 0.047)
    sound?.wade?.(0.35, (centres[i][0] - 360) / 320)
    render()
  }
  function leave(ok) {
    if (ctrl.signal.aborted) return
    ctrl.abort()
    cancelAnimationFrame(frame)
    root.remove()
    oldFocus?.focus?.({ preventScroll: true })
    if (ok) finish()
    else close()
  }
  function reveal() {
    found = true
    root.dataset.found = 'true'
    cancelAnimationFrame(frame)
    glint.clearRect(0, 0, side, side)
    g.drawImage(wash, 0, 0, side, side)
    g.fillStyle = '#0a353dbd'
    g.fillRect(0, 0, side, side)
    lotus(g)
    find('.wk-stage').textContent = '水番の手がかり'
    status(
      '蓮の染付',
      '「泥を流したら、ほら、青い蓮の花たい」　古い器のかけらが、水口に引っかかっている。',
    )
    key('next').querySelector('span').textContent = 'かけらを拾う'
    sound?.fairSound?.('ceramic', 0.79, 0.92)
  }
  function act(command) {
    if (command === 'back') return leave(false)
    if (result.solved) {
      if (command !== 'next') return
      if (found) return leave(true)
      if (stage) return reveal()
      stage = 1
      round = rounds[stage]
      buttons[0].disabled = false
      buttons[0].focus({ preventScroll: true })
      command = 'reset'
    }
    if (command === 'undo' && undo.length) {
      const i = undo.pop()
      selected = i
      gates[i] = (gates[i] + 2) % 3
    } else if (command === 'reset') {
      undo = []
      selected = 0
      gates = round.start.slice()
      level = 0
    } else if (command === 'hint') level = (level + 1) % 4
    else return
    sound?.fairSound?.('paper', 0.38)
    render()
  }
  function keyboard(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    e.stopPropagation()
    if (e.key === 'Tab') {
      const list = [...root.querySelectorAll('button:enabled')].filter(
        (el) => el.offsetWidth,
      )
      const index = list.indexOf(document.activeElement)
      if (index === -1 || index === (e.shiftKey ? 0 : list.length - 1)) {
        e.preventDefault()
        list[e.shiftKey ? list.length - 1 : 0].focus()
      }
      return
    }
    if (e.repeat) {
      e.preventDefault()
      return
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      return act('back')
    }
    if (/^[1-5]$/.test(e.key)) {
      const i = Number(e.key) - 1
      if (!buttons[i].disabled) buttons[i].focus({ preventScroll: true })
      turn(i)
    } else if (e.code === 'KeyZ') act('undo')
    else if (e.code === 'KeyH') act('hint')
    else if (e.code === 'KeyR') act('reset')
    else if (e.key.startsWith('Arrow') && !result.solved) {
      const i = buttons.indexOf(document.activeElement)
      const dir = ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1
      buttons[i < 0 ? 0 : (i + round.gates + dir) % round.gates].focus()
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (e.target.tagName === 'BUTTON') return
      if (result.solved) act('next')
      else buttons[0].focus()
    } else return
    e.preventDefault()
  }
  root.addEventListener(
    'click',
    (e) => {
      const button = e.target.closest('button')
      if (!button || button.disabled) return
      if (button.dataset.gate != null) turn(Number(button.dataset.gate))
      else act(button.dataset.do)
    },
    { signal: ctrl.signal },
  )
  root.addEventListener(
    'focusin',
    (e) => {
      if (e.target.dataset.gate != null) ledger(Number(e.target.dataset.gate))
    },
    { signal: ctrl.signal },
  )
  window.addEventListener('keydown', keyboard, {
    capture: true,
    signal: ctrl.signal,
  })
  motion.addEventListener(
    'change',
    () => {
      cancelAnimationFrame(frame)
      glint.clearRect(0, 0, side, side)
      if (!found && !motion.matches) frame = requestAnimationFrame(ripples)
    },
    { signal: ctrl.signal },
  )
  render()
  frame = requestAnimationFrame(ripples)
}
