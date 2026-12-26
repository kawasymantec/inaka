// One input path for touch, mouse, pen and keyboard. The game clock belongs
// to the board, so hiding a tab or pausing cannot cost a shot or a question.
export function runBoard({ canvas, game, play, finish, error }) {
  const ctrl = new AbortController()
  const on = (node, type, fn) =>
    node.addEventListener(type, fn, { signal: ctrl.signal })
  let pointer = null,
    frame = 0,
    paused = true,
    previous = 0,
    held = false
  const arrows = new Set()
  const ring = game.id === 'rings'
  const aim = { x: 400, y: ring ? 690 : 400 }
  function place(e) {
    const r = canvas.getBoundingClientRect()
    aim.x = ((e.clientX - r.left) * 800) / r.width
    aim.y = ((e.clientY - r.top) * 800) / r.height
    game.grip?.(aim, e, r)
    return [aim.x, aim.y]
  }
  function cancel() {
    arrows.clear()
    const id = pointer
    pointer = null
    if (id !== null && canvas.hasPointerCapture(id))
      canvas.releasePointerCapture(id)
    if (id !== null || held) game.cancel()
    held = false
  }
  // A raised touch tool can extend past the board. Include the adjacent
  // strip at the start as well as during captured drags, never the buttons.
  const surface = game.grip ? canvas.closest('.fg-game') || canvas : canvas
  on(surface, 'pointerdown', (e) => {
    if (paused || pointer !== null || held || e.button !== 0) return
    if (e.target !== canvas) {
      if (e.pointerType !== 'touch' || e.target.closest('button')) return
      const r = canvas.getBoundingClientRect()
      if (
        e.clientY < r.top ||
        e.clientX < r.left ||
        e.clientX > r.right + 56 ||
        e.clientY > r.bottom + 56
      )
        return
    }
    e.preventDefault()
    canvas.focus({ preventScroll: true })
    pointer = e.pointerId
    canvas.setPointerCapture(pointer)
    game.down(...place(e))
  })
  on(canvas, 'pointermove', (e) => {
    if (paused || held || (pointer !== null && pointer !== e.pointerId)) return
    if (e.pointerType === 'mouse' || pointer !== null) game.move(...place(e))
  })
  on(canvas, 'pointerup', (e) => {
    if (paused || pointer !== e.pointerId) return
    pointer = null
    game.up(...place(e))
  })
  for (const event of ['pointercancel', 'lostpointercapture'])
    on(canvas, event, (e) => {
      if (pointer === e.pointerId) cancel()
    })
  on(canvas, 'contextmenu', (e) => e.preventDefault())
  function keydown(e) {
    if (paused || pointer !== null || e.metaKey || e.ctrlKey || e.altKey) return
    const key = e.code
    if (key.startsWith('Arrow')) {
      e.preventDefault()
      arrows.add(key)
      if (!e.repeat) nudge(0.011)
      return
    }
    if (e.target.tagName === 'BUTTON') return
    if (!e.repeat && game.key?.(key)) {
      e.preventDefault()
      return
    }
    if (!['Space', 'Enter'].includes(key)) return
    e.preventDefault()
    if (e.repeat || held) return
    if (ring) Object.assign(aim, { x: 400, y: 690 })
    held = key
    game.down(aim.x, aim.y)
  }
  function keyup(e) {
    arrows.delete(e.code)
    if (!paused && held === e.code) {
      held = false
      game.up(aim.x, aim.y)
    }
  }
  on(window, 'keydown', keydown)
  on(window, 'keyup', keyup)
  const dir = (k) => Number(arrows.has('Arrow' + k))
  function nudge(dt) {
    if (!arrows.size || pointer !== null) return
    const d = dt * (held ? 208 : 346)
    const move = (v, du) => Math.max(16, Math.min(784, v + du * d))
    aim.x = move(aim.x, dir('Right') - dir('Left'))
    aim.y = move(aim.y, dir('Down') - dir('Up'))
    game.move(aim.x, aim.y)
  }
  function step(now) {
    if (paused) return
    const dt = Math.min(0.05, Math.max(0, (now - previous) / 1000))
    previous = now
    try {
      nudge(dt)
      const score = play(dt)
      if (score !== undefined) {
        dispose()
        finish(score)
        return
      }
    } catch (e) {
      dispose()
      error(e)
      return
    }
    frame = requestAnimationFrame(step)
  }
  function pause() {
    if (paused) return
    paused = true
    cancelAnimationFrame(frame)
    cancel()
  }
  function resume() {
    if (!paused || ctrl.signal.aborted) return
    canvas.focus({ preventScroll: true })
    previous = performance.now()
    paused = false
    frame = requestAnimationFrame(step)
  }
  function dispose() {
    pause()
    ctrl.abort()
  }
  return { pause, resume, dispose }
}
