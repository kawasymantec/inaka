import { attackKeys, gateSeconds, theft, cannon } from './battleRules.js'
import './battle.css'

const dialogue = [
  [0, 'フミ「あと三歩、川下へ！　サヨ、頼む！」'],
  [2.2, 'サヨ「任せんしゃい！」'],
  [4.64, '清「冷却よし！」'],
  [5.8, '源「全部持ってけ！」'],
  [6.95, 'ハル「みんな、借りるよ！」'],
  [8.95, 'フミ「炉内温度、限界突破！」'],
  [10.7, '源「ハル！　機体がもたんぞ！」'],
]
function instructions(s, near) {
  const t = s.elapsed
  switch (s.mode) {
    case 'rise':
      return 'フミ「背中ば見て！　まだ来るよ！」'
    case 'gate':
      if (t < theft.below) return 'フミ「ハル、足元！　そこは……」'
      if (t < theft.lift) return 'サヨ「地下保管庫に、手が……！」'
      if (t < theft.release) return 'サヨ「いかん、装置ば取られた！」'
      return 'フミ「開き切る前に、あいつごとゲートを撃つよ！」'
    case 'allies':
      return dialogue.filter((d) => d[0] <= t).at(-1)[1]
    case 'fire':
      return 'ハル「人ん田んぼば、好き勝手に荒らしよって……」'
    case 'firing':
      return 'ハル「こん、ばかたれがああああッ！！」'
    case 'broken':
      return '白磁一号　機体大破'
    case 'timeout':
      return '転送門　全開'
    case 'throw':
      return '投げ飛ばす！'
  }
  if (s.ready)
    return s.phase === 1
      ? near
        ? 'ひるんだ！　今すぐ投げる'
        : '近づいて投げる'
      : '今だ！　連携で門の時計を止める'
  if (s.warning) return s.warning
  if (s.tipTime > 0) return s.tip
  if (s.phase === 2) {
    if (s.exposed)
      return s.behind
        ? near
          ? '背中の結晶を拳か蹴りで砕く！'
          : '近づいて結晶を叩く'
        : '横へ回り込んで背中を狙う！'
    return near ? '口が光ったら横に回避　背後へ回る' : '近づいて光線を誘う'
  }
  if (!near) return 'ヨイバミに近づく'
  return s.phase === 1
    ? '拳と蹴りでひるませ、投げる'
    : '攻撃で体勢を崩し、連携する'
}

export function battleHud(host, sim, orbit, switchView) {
  const root = document.createElement('div')
  root.className = 'hk-duel'
  root.innerHTML =
    '<button class="hk-view" type="button" aria-keyshortcuts="V"><span>操縦席</span><kbd>V</kbd></button>' +
    '<div class="hk-readout">' +
    '<div class="hk-health"><div><strong>白磁一号</strong><span data-ui="hp"></span><i><b data-ui="life"></b></i></div>' +
    '<div><strong>ヨイバミ</strong><span data-ui="p"></span><i><b data-ui="bar"></b></i></div></div>' +
    '<div class="hk-meter"><strong data-ui="meter"></strong><span data-ui="gauge"></span></div></div>' +
    '<div class="hk-order"><span data-ui="title"></span><div data-ui="line"></div><small class="hk-desktop">WASD 移動　／　ドラッグ・矢印 視点</small></div>' +
    '<div class="hk-stick" role="group" aria-label="移動"><i></i></div>' +
    '<div class="hk-pad">' +
    ['dodge', 'punch', 'kick', 'special']
      .map(
        (act, i) =>
          '<button type="button" data-act="' +
          act +
          '"><b>' +
          ['回避', '拳', '蹴り', '投げ'][i] +
          '</b><small>' +
          ['Space', 'J', 'K', 'E'][i] +
          '</small></button>',
      )
      .join('') +
    '</div><div class="hk-flash"></div>'
  host.append(root)
  const q = (sel) => root.querySelector(sel)
  const ui = Object.fromEntries(
    [...root.querySelectorAll('[data-ui]')].map((v) => [v.dataset.ui, v]),
  )
  const text = (el, s) => {
    if (el.textContent !== s) el.textContent = s
  }
  const stick = q('.hk-stick'),
    thumb = q('.hk-stick i'),
    special = q('[data-act=special]'),
    dodge = q('[data-act=dodge]')
  const view = q('.hk-view')
  function toggleView() {
    if (sim.mode !== 'fight' || document.body.classList.contains('hj-paused'))
      return
    const cockpit = switchView()
    text(view.firstChild, cockpit ? '外部視点' : '操縦席')
    root.classList.toggle('hk-cockpit', cockpit)
    drag = null
  }
  // A second thumb can switch the camera while the first holds the stick.
  // Reserve synthesized clicks for keyboard and assistive activation.
  view.addEventListener('click', (e) => {
    if (!e.detail) toggleView()
  })
  const stickPos = { x: 0, z: 0 }
  const queue = new Set(),
    held = new Set(),
    cancel = new AbortController(),
    opts = { signal: cancel.signal }
  let drag = null,
    stickId = null,
    flash = 0
  function pause() {
    queue.clear()
    held.clear()
    drag = stickId = null
    stickPos.x = stickPos.z = 0
    thumb.style.transform = ''
  }
  function key(e, down) {
    if (
      document.body.classList.contains('hj-paused') ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey
    )
      return
    if (e.code === 'KeyV') {
      e.preventDefault()
      if (down && !e.repeat) toggleView()
      return
    }
    if (e.code === 'Space' && e.target === view) return
    const act = attackKeys[e.code]
    if (
      !act &&
      ![
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
      ].includes(e.code)
    )
      return
    e.preventDefault()
    if (down) {
      held.add(e.code)
      if (act && !e.repeat) queue.add(act)
    } else held.delete(e.code)
  }
  window.addEventListener('keydown', (e) => key(e, true), opts)
  window.addEventListener('keyup', (e) => key(e, false), opts)
  window.addEventListener('blur', pause, opts)
  const move = (e) => {
    if (e.pointerId === stickId) {
      const r = stick.getBoundingClientRect(),
        d = r.width * 0.38
      const x = (e.clientX - r.x - r.width * 0.5) / d,
        z = -(e.clientY - r.y - r.height * 0.5) / d
      const length = Math.max(1, Math.hypot(x, z))
      stickPos.x = x / length
      stickPos.z = z / length
      thumb.style.transform =
        'translate(' + stickPos.x * d + 'px,' + -stickPos.z * d + 'px)'
    } else if (drag?.id === e.pointerId) {
      orbit((drag.x - e.clientX) * 0.007, (drag.y - e.clientY) * 0.055)
      drag.x = e.clientX
      drag.y = e.clientY
    }
  }
  root.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    const act = e.target.closest('[data-act]')
    e.preventDefault()
    if (view.contains(e.target)) return toggleView()
    if (act) {
      queue.add(act.dataset.act)
      return
    }
    root.setPointerCapture(e.pointerId)
    if (e.target.closest('.hk-stick')) {
      stickId = e.pointerId
      move(e)
    } else drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  })
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    root.addEventListener(ev, (e) => {
      if (e.pointerId === stickId) {
        stickId = null
        stickPos.x = stickPos.z = 0
        thumb.style.transform = ''
      }
      if (e.pointerId === drag?.id) drag = null
    })
  root.addEventListener('pointermove', move)
  root.addEventListener('contextmenu', (e) => e.preventDefault())
  for (const el of root.querySelectorAll('[data-act]'))
    el.addEventListener('click', (e) => {
      if (!e.detail) queue.add(el.dataset.act)
    })
  function read(dt) {
    const axis = (a, b) => Number(held.has(a)) - Number(held.has(b))
    const x = axis('KeyD', 'KeyA') + stickPos.x,
      z = axis('KeyW', 'KeyS') + stickPos.z
    const dx = axis('ArrowLeft', 'ArrowRight'),
      dy = axis('ArrowUp', 'ArrowDown')
    if (dx || dy) orbit(dx * dt * 1.57, dy * dt * 8)
    for (const act of queue) sim.press(act, x)
    queue.clear()
    return { x, z }
  }
  function pulse(strength) {
    flash = Math.max(flash, strength)
  }
  const flashEl = q('.hk-flash'),
    order = q('.hk-order')
  const reduced = globalThis.matchMedia?.(
    '(prefers-reduced-motion: reduce)',
  ).matches
  function draw(dt) {
    const s = sim
    if (root.dataset.mode !== s.mode) root.dataset.mode = s.mode
    if (root.dataset.phase !== String(s.phase)) root.dataset.phase = s.phase
    const near =
      Math.hypot(s.enemy.x - s.player.x, s.enemy.z - s.player.z) <= 8.8
    text(ui.hp, s.hp + '%')
    text(ui.p, '第' + ['一', '二', '三'][s.phase - 1] + '形態')
    ui.life.style.transform = 'scaleX(' + s.hp / 100 + ')'
    ui.bar.style.transform = 'scaleX(' + s.boss / 100 + ')'
    let label = '体勢',
      gauge = Math.round(s.stagger) + '%'
    if (s.phase === 2) {
      label = '背中の結晶'
      gauge = '◆'.repeat(s.crystals) + '◇'.repeat(3 - s.crystals)
    }
    if (s.phase === 3) {
      const n = Math.floor(((gateSeconds - s.gate) / gateSeconds) * 8)
      label = '転送門'
      gauge =
        '▰'.repeat(n) + '▱'.repeat(8 - n) + '　' + Math.ceil(s.gate) + '秒'
    }
    text(ui.meter, label)
    text(ui.gauge, gauge)
    const charging = ['fire', 'firing'].includes(s.mode)
    text(
      ui.title,
      charging
        ? '有田・伊万里　超高温焼成砲'
        : s.mode === 'allies'
          ? '対怪獣特別防衛隊　／　連携'
          : s.mode === 'fight'
            ? ['第一水田', '川沿い', '地下保管庫'][s.phase - 1] +
              '　／　' +
              Math.round(
                Math.hypot(s.enemy.x - s.player.x, s.enemy.z - s.player.z),
              ) +
              ' m'
            : '',
    )
    order.hidden =
      (s.mode === 'firing' &&
        (s.elapsed < cannon.pilot + 0.12 || s.elapsed > cannon.blast + 0.83)) ||
      (s.mode === 'allies' && s.elapsed > 12.23)
    text(ui.line, instructions(s, near))
    ui.line.classList.toggle('hk-risk', !!s.warning && s.mode === 'fight')
    special.classList.toggle('hk-lit', s.ready || charging)
    text(special.firstChild, charging ? '発射' : s.phase >= 2 ? '連携' : '投げ')
    dodge.style.opacity = s.dodge > 0 ? '.4' : '1'
    flash = Math.max(0, flash - dt * 1.4)
    if (s.mode === 'firing') {
      const age = s.elapsed - cannon.blast
      flash = age < 0 ? 0 : (reduced ? 0.09 : 0.44) * Math.exp(-age * 14)
    }
    flashEl.style.opacity = String(flash)
  }
  return {
    draw,
    read,
    pulse,
    pause,
    dispose() {
      cancel.abort()
      root.remove()
    },
  }
}
