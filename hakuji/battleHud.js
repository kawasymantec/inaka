import {
  attackKeys,
  gateSeconds,
  theft,
  cannon,
  takedown,
} from './battleRules.js'
import { supportLine, support, chargePercent } from './support.js'
import './battle.css'

function instructions(s, near) {
  const t = s.elapsed
  switch (s.mode) {
    case 'rise':
      if (t < takedown.brace - takedown.rise) return ''
      return 'フミ「背中ば見て！　まだ来るよ！」'
    case 'gate':
      if (t < theft.below) return 'フミ「ハル、足元！　そこは……」'
      if (t < theft.lift) return 'サヨ「地下保管庫に、手が……！」'
      if (t < theft.release) return 'サヨ「いかん、装置ば取られた！」'
      return 'フミ「開き切る前に、あいつごとゲートを撃つよ！」'
    case 'allies':
      return supportLine(t)
    case 'aim':
      return s.lock > 0 ? 'そのまま照準を維持' : 'ヨイバミと転送門を同時に狙う'
    case 'fire':
      return 'ハル「みんな、よう頑張ったねぇ……」'
    case 'firing':
      return 'ハル「あとは、うちに任せんしゃい！！」'
    case 'broken':
      return '白磁一号　機体大破'
    case 'timeout':
      return '転送門　全開'
    case 'throw':
      return t < takedown.impact ? '投げ飛ばす！' : ''
  }
  if (s.ready)
    return s.phase === 1
      ? near
        ? 'ひるんだ！　今すぐ投げる'
        : '近づいて投げる'
      : '今だ！　支援要請で砲台を展開'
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
    : 'ひるませて支援を要請する'
}

// Both sights use the short edge of the screen as their unit. The fixed
// ring is exactly the radius accepted by the simulation for a dual lock.
const sight = `
  <div class="hk-aim">
    <div class="hk-lock" role="status" data-ui="lockState"></div>
    <svg class="hk-target" viewBox="-50 -50 100 100" aria-hidden="true">
      <path d="M-25 -45H-40L-45 -40V-25 M25 -45H40L45 -40V-25
        M-25 45H-40L-45 40V25 M25 45H40L45 40V25"/>
      <circle r="33" opacity=".85" stroke-width="1.2"/>
      <circle r="33" pathLength="100" stroke-dasharray="100" transform="rotate(-90)"
         stroke-width="4" data-ui="lockArc"/>
    </svg>
    <svg class="hk-reticle" viewBox="-50 -50 100 100" aria-hidden="true" data-ui="reticle">
      <circle r="24" stroke-width="2.5"/>
      <circle r="3" fill="currentColor"/>
      <path d="M-47 0H-13 M47 0H13 M0 -47V-13 M0 47V13" stroke-width="4"/>
    </svg>
  </div>`

export function battleHud(host, sim, orbit, switchView, recenter) {
  const root = document.createElement('div')
  root.className = 'hk-duel'
  root.innerHTML =
    '<button class="hk-recenter" hidden type="button" aria-keyshortcuts="R">視点を戻す</button>' +
    '<button class="hk-view" type="button" aria-keyshortcuts="V"><span>操縦席</span><kbd>V</kbd></button>' +
    '<div class="hk-readout">' +
    '<div class="hk-health"><div><strong>白磁一号</strong><span data-ui="hp"></span><i><b data-ui="life"></b></i></div>' +
    '<div><strong>ヨイバミ</strong><span data-ui="p"></span><i><b data-ui="bar"></b></i></div></div>' +
    '<div class="hk-meter"><strong data-ui="meter"></strong><span data-ui="gauge"></span></div></div>' +
    sight +
    '<div class="hk-order">' +
    '<section class="hk-energy" data-ui="energy" hidden><strong>ENERGY</strong>' +
    '<i><b data-ui="power"></b></i><strong data-ui="charge"></strong></section>' +
    '<span data-ui="title"></span><div data-ui="line"></div>' +
    '<small class="hk-aim-guide">中央の円をタップ、または矢印キーで狙う</small>' +
    '<small class="hk-desktop">WASD 移動　／　ドラッグ・矢印 視点</small></div>' +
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
  const reset = q('.hk-recenter')
  function home() {
    recenter()
    reset.hidden = true
    drag = null
  }
  function turn(dx, dy) {
    orbit(dx, dy)
    reset.hidden = !root.classList.contains('hk-cockpit')
  }
  reset.addEventListener('click', home)
  root.style.setProperty(
    '--hk-target',
    (support.tolerance / 0.33) * 100 + 'vmin',
  )
  function toggleView() {
    if (sim.mode !== 'fight' || document.body.classList.contains('hj-paused'))
      return
    const cockpit = switchView()
    text(view.firstChild, cockpit ? '外部視点' : '操縦席')
    root.classList.toggle('hk-cockpit', cockpit)
    reset.hidden = true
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
  function steer(dt) {
    // Stop each axis on the centre line until the key is released so the
    // player can align one axis at a time, including at low frame rates.
    const travel = (offset, positive, negative) => {
      const direction =
        Number(positive.some((key) => held.has(key))) -
        Number(negative.some((key) => held.has(key)))
      const delta = Math.sign(direction) * dt * 0.52
      if (offset * delta < 0 && Math.abs(delta) >= Math.abs(offset)) {
        for (const key of direction > 0 ? positive : negative) held.delete(key)
        return -offset
      }
      return delta
    }
    sim.aim(
      travel(sim.aimX, ['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']),
      travel(sim.aimY, ['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']),
    )
  }
  function key(e, down) {
    if (
      document.body.classList.contains('hj-paused') ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey
    )
      return
    if (e.code === 'KeyR' && down && !e.repeat && sim.mode === 'fight')
      return home()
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
      if (e.repeat && sim.mode === 'aim') return
      held.add(e.code)
      // A short tap can begin and end between render frames.
      if (sim.mode === 'aim' && !act) steer(1 / 30)
      if (act && !e.repeat) queue.add(act)
    } else held.delete(e.code)
  }
  window.addEventListener('keydown', (e) => key(e, true), opts)
  window.addEventListener('keyup', (e) => key(e, false), opts)
  window.addEventListener('blur', pause, opts)
  const move = (e) => {
    if (sim.mode === 'aim' && drag?.id === e.pointerId) {
      const r = root.getBoundingClientRect()
      const edge = Math.min(r.width, r.height)
      sim.aim(
        (e.clientX - r.left - r.width / 2) / edge - sim.aimX,
        (e.clientY - r.top - r.height / 2) / edge - sim.aimY,
      )
    } else if (e.pointerId === stickId) {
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
      turn((drag.x - e.clientX) * 0.007, (drag.y - e.clientY) * 0.055)
      drag.x = e.clientX
      drag.y = e.clientY
    }
  }
  root.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    const act = e.target.closest('[data-act]')
    e.preventDefault()
    if (reset.contains(e.target)) return home()
    if (view.contains(e.target)) return toggleView()
    if (act) {
      queue.add(act.dataset.act)
      return
    }
    if (sim.mode === 'aim') {
      if (drag) return
      root.setPointerCapture(e.pointerId)
      drag = { id: e.pointerId }
      return move(e)
    }
    if (sim.mode !== 'fight') return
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
    if (sim.mode === 'aim') {
      if (x || z || dx || dy) steer(dt)
    } else if (dx || dy) turn(dx * dt * 1.57, dy * dt * 13)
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
    if (root.dataset.mode !== s.mode) {
      if (['allies', 'aim', 'fire'].includes(s.mode)) pause()
      root.dataset.mode = s.mode
    }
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
    const aiming = s.mode === 'aim',
      locked = s.mode === 'fire',
      assisting = s.mode === 'allies'
    ui.energy.hidden = !(
      aiming ||
      locked ||
      (assisting && s.elapsed >= support.charge)
    )
    if (!ui.energy.hidden) {
      const energy = assisting ? chargePercent(s.elapsed) : 100
      text(ui.charge, energy + '%')
      ui.power.style.transform = 'scaleX(' + energy / 100 + ')'
      ui.energy.classList.toggle('hk-full', energy === 100)
    }
    if (aiming || locked) {
      text(
        ui.lockState,
        locked
          ? 'DOUBLE TARGET LOCKED'
          : s.lock > 0
            ? 'TRACKING'
            : 'ALIGN SIGHT',
      )
      ui.reticle.style.transform = locked
        ? ''
        : `translate(${100 * s.aimX}vmin, ${100 * s.aimY}vmin)`
      ui.lockArc.style.strokeDashoffset = 100 - 100 * s.lock
    }
    text(
      ui.title,
      aiming || locked || s.mode === 'firing'
        ? '有田・伊万里　超高温焼成砲'
        : assisting
          ? '大川内山　／　総攻撃'
          : s.mode === 'fight'
            ? ['第一水田', '川沿い', '地下保管庫'][s.phase - 1] +
              '　／　' +
              Math.round(
                Math.hypot(s.enemy.x - s.player.x, s.enemy.z - s.player.z),
              ) +
              ' m'
            : '',
    )
    const line = instructions(s, near)
    order.hidden =
      (!line && (s.mode === 'throw' || s.mode === 'rise')) ||
      (s.mode === 'firing' &&
        (s.elapsed < cannon.pilot + 0.12 || s.elapsed > cannon.blast + 0.83)) ||
      (assisting && !line && ui.energy.hidden)
    text(ui.line, line || '')
    ui.line.classList.toggle('hk-risk', !!s.warning && s.mode === 'fight')
    special.classList.toggle('hk-lit', s.ready || locked)
    text(
      special.firstChild,
      locked ? '発射' : s.phase >= 2 ? '支援要請' : '投げ',
    )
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
