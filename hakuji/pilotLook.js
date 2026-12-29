import { MathUtils } from 'three'
const { clamp, euclideanModulo } = MathUtils

// Cockpit yaw is about the horizon, even while leaning down to a switch.
// Do not accumulate roll, or wind up a large pitch offset at the poles.
export function lookAround(camera, yaw, pitch) {
  const r = camera.rotation.reorder('YXZ')
  r.set(clamp(r.x + pitch, -1.54, 1.54), r.y + yaw, r.z, 'YXZ')
  camera.updateMatrixWorld()
}

export function pilotLook(surface, reset, { forward } = {}) {
  const token = new AbortController()
  const on = (el, key, fn, capture = false) =>
    el.addEventListener(key, fn, { signal: token.signal, capture })
  const held = new Set()
  let x = 0,
    y = 0,
    drag,
    enabled = true,
    suppress = false
  function stop() {
    held.clear()
    if (drag && surface.hasPointerCapture(drag.id))
      surface.releasePointerCapture(drag.id)
    drag = null
  }
  function home() {
    stop()
    x = y = 0
  }
  function rotate(dx, dy) {
    x = euclideanModulo(x + dx + Math.PI, 2 * Math.PI) - Math.PI
    y = clamp(y + dy, -2.4, 2.4)
  }
  const paused = () => !enabled || document.body.classList.contains('hj-paused')
  on(reset, 'click', home)
  on(surface, 'pointerdown', (e) => {
    if (paused() || !e.isPrimary || e.button !== 0 || drag) return
    suppress = false
    const button = e.target.closest('button')
    if (button && !button.matches('.hj-contact')) return
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      lever: button && forward,
    }
    if (!button) surface.setPointerCapture(e.pointerId)
  })
  on(surface, 'pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId || paused()) return
    const dx = drag.x - e.clientX,
      dy = drag.y - e.clientY
    if (!suppress) {
      if (dx * dx + dy * dy < 36) return
      if (drag.lever && !(dy > 0 && dy > Math.abs(dx))) drag.lever = null
      suppress = true
      surface.setPointerCapture(e.pointerId)
    }
    if (drag.lever) {
      if (dy > Math.min(44, innerHeight * 0.07)) {
        const push = drag.lever
        stop()
        push()
      }
      return
    }
    rotate(dx * 0.007, dy * 0.0054)
    drag.x = e.clientX
    drag.y = e.clientY
  })
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on(surface, event, (e) => {
      if (event === 'lostpointercapture' && e.target !== surface) return
      if (drag?.id === e.pointerId) drag = null
    })
  // A finger may begin a pan on a small switch. Ignore the click synthesized
  // by mobile browsers when the pan ends above that same switch.
  on(
    surface,
    'click',
    (e) => {
      if (suppress && e.detail && e.target.closest('.hj-contact')) {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
    },
    true,
  )
  on(window, 'blur', stop)
  on(window, 'keydown', (e) => {
    if (paused() || e.altKey || e.metaKey || e.ctrlKey) return
    if (e.code === 'KeyR') home()
    else if (e.code.startsWith('Arrow')) {
      e.preventDefault()
      held.add(e.code)
    }
  })
  on(window, 'keyup', (e) => held.delete(e.code))
  return {
    stop,
    home,
    get x() {
      return x
    },
    get y() {
      return y
    },
    get dragging() {
      return !!drag
    },
    enable(on) {
      if (enabled !== on) home()
      enabled = on
      reset.hidden = !on
    },
    update(dt, neutral = 0) {
      const axis = (a, b) =>
        Number(held.has('Arrow' + a)) - Number(held.has('Arrow' + b))
      if (held.size)
        rotate(axis('Left', 'Right') * 2.2 * dt, axis('Up', 'Down') * 1.65 * dt)
      y = clamp(y, -1.54 - neutral, 1.54 - neutral)
    },
    apply(camera) {
      lookAround(camera, x, y)
    },
    dispose() {
      stop()
      token.abort()
    },
  }
}
