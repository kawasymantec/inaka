// Graphics options are independent of story progress. Apply changes just
// before the next frame so that the paused background stays intact.
const key = 'inaka-picture-v1'
const labels = ['自動', '画質優先', '軽量']
let choice = 0
try {
  const stored = Number(localStorage.getItem(key))
  if (labels[stored]) choice = stored
} catch {}
let slow = 0,
  fast = 0,
  pending = false
export function pictureLabel() {
  return '画質　' + labels[choice]
}
export function nextPicture() {
  choice = (choice + 1) % labels.length
  pending = true
  slow = fast = 0
  try {
    localStorage.setItem(key, String(choice))
  } catch {}
}
export function maxRatio() {
  const cap = [2650000, 3900000, 790000][choice]
  const max = [
    Math.min(devicePixelRatio, 1.6),
    Math.min(2, Math.max(1.25, devicePixelRatio)),
    Math.min(0.86, devicePixelRatio),
  ][choice]
  return Math.min(max, Math.sqrt(cap / Math.max(1, innerWidth * innerHeight)))
}
export function economical(renderer) {
  return choice === 2 || (choice === 0 && renderer.getPixelRatio() < 0.8)
}
export function tune(renderer, dt) {
  const ratio = renderer.getPixelRatio()
  const limit = maxRatio()
  let next = ratio
  if (pending) {
    next = limit
    pending = false
  } else if (choice === 0) {
    slow = dt > 0.046 ? slow + 1 : Math.max(0, slow - 2)
    fast = dt < 0.024 ? fast + 1 : Math.max(0, fast - 9)
    if (slow >= 18) {
      next = Math.min(limit, Math.max(0.68, ratio * 0.81))
      slow = 0
    }
    if (fast > 310) {
      next = Math.min(limit, ratio * 1.1)
      fast = 0
    }
  }
  if (Math.abs(next - ratio) > 0.012) renderer.setPixelRatio(next)
}
