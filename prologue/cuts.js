// All five shots share one clock. The bell's tongue actually meets the
// rim 0.90 and 3.70 seconds after the cut to the veranda.
export const shots = [
  { id: 'street', start: 0 },
  { id: 'bell', start: 4.04 },
  { id: 'mill', start: 9.25 },
  { id: 'paper', start: 13.26 },
  { id: 'greeting', start: 18.15 },
]
export const duration = 24.78
export const cues = [
  { at: 4.42, line: 'haru-wish' },
  { at: 4.94, bell: 0.68, pan: -0.12 },
  { at: 7.74, bell: 0.83, pan: 0.14 },
  { at: 14.15, rustle: 0.62 },
  { at: 16.34, rustle: 0.35 },
  { at: 18.54, line: 'gen' },
]
const dialogue = [
  [4.31, 8.91, '祭りの晩まで、晴れてくんしゃい。'],
  [9.66, 12.98, '風鈴まつりの朝。\n水車小屋に、みんなの願いが集まる。'],
  [14.64, 17.88, '一枚だけ、まだ墨が乾かない。'],
  [18.42, 20.99, 'おう、ハルさん。'],
  [21.53, 24.23, '今日も暑かねえ。'],
]
const unit = (n) => Math.min(1, Math.max(0, n))
export const ease = (n) => {
  const t = unit(n)
  return t * t * (3 - 2 * t)
}
export function cutAt(t, replay = false) {
  let index = shots.length - 1
  while (index > 0 && t < shots[index].start) index--
  const { id, start } = shots[index]
  const end = shots[index + 1]?.start ?? duration
  const seconds = Math.max(0, t - start),
    left = end - t
  const fadeOut = id === 'greeting' && !replay ? 1 : ease(left / 0.255)
  const caption = dialogue.find(([a, b]) => t >= a && t < b)
  const opacity = caption
    ? Math.min(ease((t - caption[0]) / 0.19), ease((caption[1] - t) / 0.21))
    : 0
  return {
    id,
    seconds,
    progress: unit(seconds / (end - start)),
    shade: 1 - Math.min(ease(seconds / (start ? 0.282 : 0.61)), fadeOut),
    title: Math.min(ease((t - 0.46) / 0.67), ease((3.68 - t) / 0.58)),
    subtitle: caption?.[2] ?? '',
    opacity,
    bars: replay ? 1 : ease((duration - t) / 1.22),
  }
}
export function firstVisit(key, hash, storage) {
  if (hash) return hash === '#prologue'
  try {
    const saved = JSON.parse(storage.getItem(key))
    return !saved || typeof saved !== 'object' || Array.isArray(saved)
  } catch {
    return true
  }
}
