import {
  equipment,
  goal,
  width,
  depth,
  columns,
  rows,
  progress,
  endDistance,
} from './rules.js'
import './hud.css'

const keys = {
  KeyW: 'ahead',
  KeyS: 'back',
  KeyA: 'left',
  KeyD: 'right',
  ArrowUp: 'ahead',
  ArrowDown: 'back',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ShiftLeft: 'fast',
  ShiftRight: 'fast',
}
const actions = {
  Escape: 'pause',
  Space: 'lower',
  KeyE: 'turn',
  KeyC: 'view',
  Enter: 'deliver',
}
const arrows = {
  left: 'M16 4l-8 8 8 8',
  right: 'M8 4l8 8-8 8',
  ahead: 'M4 16l8-8 8 8',
  back: 'M4 8l8 8 8-8',
  pause: 'M8 5v14M16 5v14',
  view: 'M2 12q10-14 20 0Q12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
}
const icon = (k) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${arrows[k]}"/></svg>`
const control = (action, label, c = '') =>
  `<button type="button" class="${c}" data-farm="${action}">${label}</button>`
const pad = (key, label) =>
  `<button type="button" data-drive="${key}" aria-label="${label}">${arrows[key] ? icon(key) : label}</button>`
function drawMap(g, m, field) {
  const w = 100,
    h = 164
  g.save()
  g.scale(2, 2)
  g.clearRect(0, 0, w, h)
  g.translate(w * 0.5, h * 0.5)
  g.fillStyle = '#071816c9'
  g.fillRect(-50, -82, 100, 164)
  g.scale(-7, -7)
  g.fillStyle = '#c2a377'
  g.fillRect(-width / 2, -depth / 2, width, depth)
  g.fillStyle = m.kind === 'planter' ? '#468188' : '#95633a'
  g.fillRect(-width / 2 + 0.06, -depth / 2 + 0.06, width - 0.12, depth - 0.12)
  g.fillStyle = m.kind === 'planter' ? '#b5db62' : '#42291f'
  const marks = field.grid
  const cell = width / columns
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      if (!marks[j * columns + i]) continue
      let from = i
      while (i + 1 < columns && marks[j * columns + i + 1]) i++
      g.fillRect(
        -width / 2 + from * cell,
        -depth / 2 + j * cell,
        cell * (i - from + 1),
        cell + 0.07,
      )
    }
  }
  g.strokeStyle = '#fff5ce75'
  g.lineWidth = 0.098
  g.setLineDash([0.39, 0.4])
  g.beginPath()
  for (let i = 1; i < m.unit.tracks; i++) {
    const u = width * (i / m.unit.tracks - 0.5)
    g.moveTo(u, -depth / 2)
    g.lineTo(u, depth / 2)
  }
  g.stroke()
  g.setLineDash([])
  g.translate(m.u, m.v)
  g.rotate(-m.yaw)
  g.fillStyle = m.down ? '#ffce51' : 'white'
  g.fillRect(-m.unit.width * 0.5, -m.unit.reach - 0.08, m.unit.width, 0.3)
  g.fillStyle = '#fffcea'
  g.strokeStyle = '#142018'
  g.lineWidth = 0.16
  g.beginPath()
  g.moveTo(0, 1.1)
  g.lineTo(-0.8, -0.71)
  g.lineTo(0, -0.42)
  g.lineTo(0.8, -0.71)
  g.closePath()
  g.fill()
  g.stroke()
  g.restore()
}
export function farmHud(item, plot, dispatch) {
  const unit = equipment[item.kind]
  const root = document.createElement('div')
  root.className = 'fieldwork'
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-label', unit.name + 'の作業')
  root.innerHTML = `<div class="fw-telemetry">
    <div class="fw-meter"><div><b>${unit.name}</b><strong></strong></div>
      <div class="fw-track"><i></i></div>
      <div class="fw-gauges"><span></span><em></em></div>
    </div>
    <div class="fw-top">
      <button data-farm="view" aria-label="視点を切り替える">${icon('view')}</button>
      <button data-farm="pause" aria-label="一時停止">${icon('pause')}</button>
    </div>
    <canvas class="fw-map" width="200" height="328" aria-label="作業済みの区画と現在地"></canvas>
    <div class="fw-prompt"></div>
    <div class="fw-directions">${pad('left', '左へ')}${pad('right', '右へ')}</div>
    <div class="fw-pedals">${pad('ahead', '前進')}${pad('back', '後退')}</div>
    <div class="fw-toggle">${pad('fast', '高速')}${control('lower', '下ろす')}</div>
    <div class="fw-turn">${control('turn', '切り返す', 'fw-gold')}${control('deliver', '作業完了', 'fw-gold')}</div>
    <div class="fw-shortcuts">W S　前後　 A D　旋回　 Space　作業機　 E　切り返し　 C　視点　 Esc　休憩</div>
  </div>
  <div class="fw-mask"><div class="fw-panel"></div></div>`
  document.body.append(root)
  const find = (s) => root.querySelector(s)
  const button = (k) => find('[data-farm=' + k + ']')
  const held = new Set(),
    touches = new Map()
  const listen = new AbortController()
  const options = { signal: listen.signal }
  function clear() {
    held.clear()
    touches.clear()
  }
  const panel = find('.fw-panel')
  let notice,
    until = 0
  function show(p, practice, result) {
    clear()
    until = 0
    root.dataset.farmView = p
    if (p === 'work') {
      root.tabIndex = -1
      root.focus({ preventScroll: true })
      return
    }
    const place =
      plot.name +
      (item.kind === 'planter'
        ? 'の実習田'
        : plot.name.endsWith('畑')
          ? ''
          : 'の畑')
    const title =
      p === 'intro' ? unit.name : p === 'done' ? '今日の出来ばえ' : 'ひと休み'
    const primary = (id, text) => control(id, text, 'fw-gold')
    let body = ''
    if (p === 'intro') {
      const goalText =
        item.kind === 'planter'
          ? '実習田に早苗を植えよう。すでに育った青田には入らずにね。'
          : item.kind === 'tractor'
            ? 'ロータリーで土を起こし、次の作付けに備えよう。'
            : 'ハンドルを握って畝に沿って歩き、土を細かくほぐそう。'
      body = `<p>${goalText} 作業率 ${goal}％から報告できる。</p>
        <div class="fw-guide"><b>一</b>作業機を下ろして前進。後退時は休止。<b>二</b>畦ぎわで止まり「切り返す」。<b>三</b>畦まで残り0 mで作業機を上げると高得点。</div>
        <small>幅 ${unit.width.toFixed(2)} m　目安 ${unit.tracks} 列　時間制限なし</small>
        <div>${primary('start', '借りて始める')}${control('practice', '練習')}</div>
        ${control('exit', '納屋に戻る', 'fw-text')}`
    } else if (p === 'pause') {
      body = `<p>畑の外で後退して向きを変えられる。畝が見づらい時は、目のボタンで上から見てみよう。</p>
      <small>${practice ? '練習では何度でも列を選び直せます。' : '列に戻すと仕上がりから２点減点。中断時は報酬なし。'}</small>
      <div>${primary('resume', '続ける')}${control('align', '列に戻す')}</div>
      <div>${control('restart', '最初から')}${control('exit', '納屋に戻る')}</div>`
    } else {
      const {
        coverage,
        seconds,
        quality,
        alignment,
        efficiency,
        pace,
        edge,
        money,
      } = result
      body = `<strong>${quality}<small> 点</small></strong>
        <div class="fw-totals">作業率 <b>${coverage}%</b> まっすぐ <b>${alignment}%</b>
        効率 <b>${efficiency}%</b> 適速 <b>${pace}%</b>
        畦ぎわ <b>${edge}%</b></div>
        <p>${Math.floor(seconds / 60)}分${seconds % 60}秒　${practice ? '練習 ・ 報酬なし' : '謝礼　￥' + Number(money || 0).toLocaleString('ja-JP')}</p>
        <div>${primary('exit', '納屋に戻る')}${control('restart', practice ? '本番へ' : 'もう一度')}</div>`
    }
    panel.innerHTML = `<small>${place}${practice ? '　・　練習' : ''}</small><h2>${title}</h2>${body}`
    panel.querySelector('button').focus({ preventScroll: true })
  }
  root.addEventListener(
    'click',
    (e) => {
      const action = e.target.closest('button')?.dataset.farm
      if (action) dispatch(action)
    },
    options,
  )
  root.addEventListener(
    'pointerdown',
    (e) => {
      const b = e.target.closest('button[data-drive]')
      if (!b || e.button !== 0) return
      e.preventDefault()
      touches.set(e.pointerId, b.dataset.drive)
      b.setPointerCapture(e.pointerId)
    },
    options,
  )
  for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture'])
    root.addEventListener(evt, (e) => touches.delete(e.pointerId), options)
  root.addEventListener('contextmenu', (e) => e.preventDefault(), options)
  function keyboard(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    e.stopPropagation()
    const work = root.dataset.farmView === 'work'
    if (!work && e.key === 'Tab') {
      const list = [...panel.querySelectorAll('button')]
      const i = list.indexOf(document.activeElement)
      e.preventDefault()
      list[(i + list.length + (e.shiftKey ? -1 : 1)) % list.length].focus()
      return
    }
    if (e.code === 'Escape') {
      e.preventDefault()
      if (!e.repeat) dispatch('pause')
      return
    }
    if (!work) {
      if (root.dataset.farmView === 'pause' && e.code === 'KeyR' && !e.repeat)
        dispatch('align')
      return
    }
    const code = e.code
    e.preventDefault()
    if (keys[code]) held.add(code)
    if (actions[code] && !e.repeat) dispatch(actions[code])
  }
  window.addEventListener('keydown', keyboard, { ...options, capture: true })
  window.addEventListener('keyup', (e) => held.delete(e.code), options)
  window.addEventListener(
    'blur',
    () => {
      clear()
      if (root.dataset.farmView === 'work') dispatch('pause')
    },
    options,
  )
  const down = (k) => {
    for (const id of held) if (keys[id] === k) return true
    for (const id of touches.values()) if (id === k) return true
    return false
  }
  const map = find('canvas').getContext('2d')
  const keysOnScreen = [...root.querySelectorAll('[data-drive]')]
  const input = {}
  return {
    feedback(mark) {
      notice = mark > 93 ? '畦ぎわ　ぴったり！' : '畦ぎわ　' + mark + '％'
      until = performance.now() + 1180
    },
    show,
    clear,
    read() {
      input.throttle = Number(down('ahead')) - Number(down('back'))
      input.turn = Number(down('left')) - Number(down('right'))
      input.fast = down('fast')
      return input
    },
    draw(m, field, practice, turning, atEnd) {
      if (root.dataset.farmView !== 'work') return
      const percent = progress(field),
        ok = percent >= goal
      const moving = Math.abs(m.speed) > 0.05
      const raised = !m.down
      const over = m.speed > unit.work + 0.09
      const end = endDistance(m)
      const aiming =
        !raised &&
        !turning &&
        !m.hit &&
        Math.abs(Math.sin(m.yaw)) < 0.38 &&
        end < 2.91 &&
        end > -0.7
      const stop = end - Math.max(0, m.speed) ** 2 / (2.8 * unit.max)
      const brake = m.speed > 0.31 && stop < 0.48 && end > -0.16
      const aim = brake
        ? '前進を離そう　残り ' + Math.max(0, end).toFixed(1) + ' m'
        : end > 0.03
          ? '畦まで　' + end.toFixed(1) + ' m'
          : end >= -0.19
            ? 'ぴったり！　' + (atEnd ? '切り返そう' : '作業機を上げよう')
            : '畦を ' + (-end).toFixed(1) + ' m 通過'
      const text =
        until > performance.now()
          ? notice
          : aiming
            ? aim
            : turning
              ? '切り返し中'
              : atEnd
                ? '列の端に届いた。切り返せます'
                : m.hit
                  ? '畦の端です。反対方向へ動かそう'
                  : ok
                    ? percent === 100
                      ? '全面終わり。作業完了で報告'
                      : '報告できます。残りを仕上げてもOK'
                    : raised
                      ? '「下ろす」で作業開始'
                      : m.speed < -0.05
                        ? '後退中は作業休止'
                        : over
                          ? '速すぎます。高速を離そう'
                          : end < 0
                            ? '空いている列を狙おう'
                            : !moving
                              ? '前進で' + unit.task + '　目標 ' + goal + '％'
                              : ''
      const update = (el, t) => {
        if (el.textContent !== t) el.textContent = t
      }
      update(find('.fw-prompt'), text)
      find('.fw-prompt').classList.toggle('fw-brake', aiming && brake)
      update(find('.fw-meter strong'), percent + '％')
      update(
        find('.fw-gauges span'),
        (Math.abs(m.speed) * 3.6).toFixed(1) + ' km/h',
      )
      update(
        find('.fw-gauges em'),
        (practice ? '練習 ・ ' : '') +
          (turning
            ? '旋回中'
            : raised
              ? '上げ'
              : m.working
                ? unit.task
                : '待機'),
      )
      find('.fw-track i').style.width = percent + '%'
      update(button('lower'), m.down ? '上げる' : '下ろす')
      button('lower').classList.toggle('fw-gold', m.down)
      button('lower').disabled = turning
      button('turn').hidden = !atEnd || turning
      button('deliver').hidden = !ok || turning
      update(button('turn'), '切り返す')
      for (const b of keysOnScreen)
        b.classList.toggle('fw-held', down(b.dataset.drive))
      drawMap(map, m, field)
    },
    close() {
      listen.abort()
      root.remove()
    },
  }
}
