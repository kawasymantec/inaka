// Measure intervals between completed game frames. The simulation clock
// is capped on slow devices and the renderer also draws reflection passes.
const key = 'inaka-fps-v1'
export function createFpsMeter(display, host = window) {
  let enabled = false,
    start,
    frames = 0
  try {
    enabled = host.localStorage.getItem(key) === '1'
  } catch {}
  function label() {
    return 'FPS表示　' + (enabled ? 'オン' : 'オフ')
  }
  function reset() {
    if (start === undefined) return
    start = undefined
    frames = 0
    display.hidden = true
  }
  function toggle() {
    enabled = !enabled
    reset()
    try {
      host.localStorage.setItem(key, enabled ? '1' : '0')
    } catch {}
    return label()
  }
  function frame() {
    if (!enabled) return
    const now = host.performance.now()
    if (start === undefined) {
      start = now
      display.textContent = '— FPS'
      display.hidden = false
      return
    }
    frames++
    const elapsed = now - start
    if (elapsed < 750) return
    const rate = (1000 * frames) / elapsed
    display.textContent = rate.toFixed(rate < 10 ? 1 : 0) + ' FPS'
    start = now
    frames = 0
  }
  return { label, toggle, frame, reset }
}
