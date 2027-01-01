const codes = {
  KeyE: 'use',
  Enter: 'use',
  KeyQ: 'attack',
  KeyX: 'aim',
  KeyR: 'load',
  KeyM: 'map',
  KeyJ: 'book',
  Tab: 'bag',
  KeyI: 'bag',
  KeyH: 'heal',
  KeyF: 'lamp',
  KeyC: 'cycle',
  KeyB: 'shelter',
  KeyG: 'fireworks',
  Escape: 'pause',
  KeyP: 'pause',
  Space: 'jump',
  ShiftLeft: 'run',
  ShiftRight: 'run',
}
export function controls(g, root) {
  const held = new Set(),
    touch = new Map(),
    keys = new Set(),
    controller = new AbortController()
  const signal = controller.signal
  const stick = root.querySelector('.dn-stick'),
    nub = stick.firstElementChild
  let axisX = 0,
    axisZ = 0,
    look = 10,
    gesture = null
  function bind(target, name, f) {
    target.addEventListener(name, f, { signal })
  }
  function play(action) {
    if (g.movieName) {
      if (action === 'skip' || action === 'pause') g.film.finish()
      return
    }
    if (action === 'pause') {
      if (g.panel) g.ui.back()
      else g.show('pause')
      return
    }
    if (g.panel) {
      if (action === g.panel) g.ui.back()
      return
    }
    if (g.waiting > 0) {
      g.waiting = 0
      g.notice('待機をやめた')
      return
    }
    if (action === 'attack') {
      if (g.s.riding) g.transport.ring()
      else g.combat.press()
    } else if (action === 'use') g.campaign.action()
    else if (action === 'aim') g.combat.changeAim()
    else if (action === 'load') g.combat.load()
    else if (action === 'jump' && !g.s.riding && g.s.stamina >= 9) {
      g.hero.motion.jump()
      g.s.stamina -= 9
    } else if (action === 'shelter' && g.inside && g.canBoard(g.inside))
      g.show('shelter')
    else if (action === 'heal') g.campaign.useKit('kit')
    else if (action === 'lamp') {
      if (!g.s.light) g.campaign.useKit('torch')
      else {
        g.s.torch = !g.s.torch
        g.sound.pulse(547, 0.107, 0.21, 72, 0, true)
      }
    } else if (action === 'fireworks') g.divert()
    else if (action === 'cycle') g.ui.cycle()
    else if (['bag', 'book', 'map', 'pause'].includes(action)) g.show(action)
  }
  function lift(action) {
    held.delete(action)
    if (action === 'attack') g.combat.release()
    if (action === 'move') {
      axisX = axisZ = 0
      nub.style.transform = 'translate(-50%, -50%)'
    }
    root.querySelector('[data-play="' + action + '"]')?.classList.remove('down')
  }
  function release() {
    keys.clear()
    touch.clear()
    for (const k of held) lift(k)
    lift('move')
    g.combat.release()
  }
  function drag(t, e) {
    if (t.action === 'move') {
      const b = stick.getBoundingClientRect(),
        r = b.width * 0.335
      const dx = e.clientX - (b.left + b.width * 0.5),
        dy = e.clientY - (b.top + b.height * 0.5)
      const n = Math.max(r, Math.hypot(dx, dy))
      axisX = dx / n
      axisZ = dy / n
      nub.style.transform =
        'translate(calc(-50% + ' +
        axisX * r +
        'px),calc(-50% + ' +
        axisZ * r +
        'px))'
    } else if (t.action === 'look') {
      const dx = e.clientX - t.x,
        dy = e.clientY - t.y
      const speed =
        (g.aim ? 0.00188 : 0.00473) * (e.pointerType === 'mouse' ? 0.92 : 1.27)
      g.look(-dx * speed, dy * speed)
      look = 0
    }
    t.x = e.clientX
    t.y = e.clientY
  }
  bind(window, 'keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey || e.repeat) return
    if (
      g.panel &&
      e.code !== 'Escape' &&
      e.code !== 'KeyM' &&
      e.code !== 'Tab' &&
      e.code !== 'KeyJ' &&
      e.code !== 'KeyI'
    )
      return
    if (g.movieName && ['Space', 'Enter', 'Escape', 'KeyE'].includes(e.code)) {
      e.preventDefault()
      play('skip')
      return
    }
    keys.add(e.code)
    if (e.code.startsWith('Digit') && !g.panel)
      g.ui.shortcut(Number(e.code.slice(5)))
    const act = codes[e.code]
    if (act) {
      held.add(act)
      e.preventDefault()
      play(act)
    }
  })
  bind(window, 'keyup', (e) => {
    keys.delete(e.code)
    if (codes[e.code]) lift(codes[e.code])
  })
  bind(root, 'contextmenu', (e) => e.preventDefault())
  // WebKit may dispatch the synthetic click to a menu newly revealed under
  // the same finger. Consume just that click, never the next deliberate tap.
  bind(
    root,
    'click',
    (e) => {
      if (!gesture || !e.isTrusted || !e.detail) return
      if (Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) < 18) {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
      gesture = null
    },
    true,
  )
  bind(root, 'pointerdown', (e) => {
    gesture = null
    if (e.pointerType === 'mouse' && e.button === 1) return
    if (e.target.closest('[data-ui="exit"]')) return
    g.sound.start()
    if (g.panel || g.movieName) return
    const b = e.target.closest('[data-play]')
    const action = b?.dataset.play || (e.button === 2 ? 'aim' : 'look')
    if (action === 'look' && e.pointerType === 'mouse' && e.button === 0) {
      if (g.aim || e.shiftKey) {
        held.add('attack')
        play('attack')
      }
    }
    e.preventDefault()
    const t = { action, x: e.clientX, y: e.clientY }
    touch.set(e.pointerId, t)
    held.add(action)
    b?.classList.add('down')
    try {
      root.setPointerCapture(e.pointerId)
    } catch {}
    if (action === 'move') drag(t, e)
    else if (action !== 'look') {
      play(action)
      if (g.panel || g.movieName) gesture = { x: e.clientX, y: e.clientY }
    }
  })
  bind(root, 'pointermove', (e) => {
    const t = touch.get(e.pointerId)
    if (t && !g.panel && !g.movieName) drag(t, e)
  })
  const up = (e) => {
    const t = touch.get(e.pointerId)
    if (!t) return
    if (t.action === 'look' && e.pointerType === 'mouse') lift('attack')
    lift(t.action)
    touch.delete(e.pointerId)
  }
  for (const ev of ['pointercancel', 'pointerup', 'lostpointercapture'])
    bind(root, ev, up)
  function blur() {
    release()
    if (!g.panel && !g.movieName) {
      g.save()
      g.show('pause')
    }
  }
  bind(window, 'blur', blur)
  bind(document, 'visibilitychange', () => {
    if (document.hidden) blur()
  })
  return {
    release,
    play,
    held,
    dispose() {
      release()
      controller.abort()
    },
    get still() {
      return look
    },
    poll(dt) {
      const key = (k) => +keys.has(k)
      const h = key('ArrowLeft') - key('ArrowRight'),
        v = key('ArrowDown') - key('ArrowUp')
      if (h || v) {
        g.look(h * dt * (g.aim ? 1.223 : 2.35), v * dt * 1.3)
        look = 0
      } else look += dt
      return {
        x: key('KeyD') - key('KeyA') + axisX,
        z: key('KeyS') - key('KeyW') + axisZ,
        fast: held.has('run'),
        jump: held.has('jump'),
      }
    },
  }
}
