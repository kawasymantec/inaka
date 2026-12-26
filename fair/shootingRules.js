// Positions within the shooting gallery's 800-unit frame. The two rails
// run in opposite directions; the lowest shelf is always stationary.
export const shelves = [241, 431, 625]
export const rack = [
  [
    ['daruma', 190, 94, 97],
    ['fox', 400, 96, 126],
    ['jar', 610, 85, 120],
  ],
  [
    ['tea', 145, 75, 115],
    ['ramune', 272, 64, 127],
    ['nuts', 400, 102, 118],
    ['vase', 529, 85, 118],
    ['mandarin', 655, 72, 111],
  ],
  [
    ['pear', 147, 108, 116],
    ['biscuit', 317, 98, 120],
    ['jelly', 480, 114, 118],
    ['soda', 653, 96, 112],
  ],
]
export const force = [0.6, 0.3, 0]
export const chainWindow = 4
const flight = [0.28, 0.225, 0.13]
export const rowAt = (y) => (y < 288 ? 0 : y < 483 ? 1 : 2)
export const flightTime = (y) => flight[rowAt(y)]
export const charged = (row, elapsed) => elapsed + 1e-8 >= force[row]
export function center(p, time) {
  if (p.row === 0) return p.base + 84 * Math.sin(time * 3.6)
  if (p.row === 1) return p.base - 46 * Math.sin(time * 3.2)
  return p.base
}
export function velocity(p, time) {
  if (p.row === 0) return 84 * 3.6 * Math.cos(time * 3.6)
  if (p.row === 1) return -46 * 3.2 * Math.cos(time * 3.2)
  return 0
}

// The same moving silhouette is used for mouse, finger and keyboard. Test
// the rail at the exact time of impact, regardless of the frame interval.
export function contact(items, { x, y, end, weak }) {
  if (weak) return null
  for (const p of items) {
    if (p.fall) continue
    const cx = center(p, end),
      dx = x - cx,
      dy = y - p.y
    const level = dy / p.h + 0.5
    if (
      level < -0.023 ||
      level > 1.023 ||
      Math.abs(dx) > p.w * 0.5 * p.radius(Math.max(0, Math.min(1, level))) + 3
    )
      continue
    // A shot between the ears passes above the fox's forehead.
    if (
      p.kind === 'fox' &&
      level < 0.173 &&
      Math.abs(dx) < p.w * (0.349 - 1.7 * level)
    )
      continue
    return { item: p, cx, dx, core: Math.hypot(dx / p.w, dy / p.h) < 0.18 }
  }
  return null
}

// Every perfect run offers the same 2350 points. Start in the middle and
// draw remaining rows without replacement so the required order changes.
export function createTags(items, random) {
  const rows = [0, 1, 0, 2]
  let marked,
    streak = 0,
    until = 0
  function choose(row) {
    const left = items.filter((p) => !p.fall)
    const options = left.filter((p) => p.row === row && p !== marked)
    // A player can spend all three high shots before that row comes up.
    const pool = options.length ? options : left.filter((p) => p !== marked)
    marked = pool[Math.floor(random() * pool.length)]
  }
  choose(1)
  return {
    get target() {
      return marked
    },
    get bonus() {
      return 100 + 50 * streak
    },
    get streak() {
      return streak
    },
    // The clock runs from an impact to the next trigger release, never
    // charging the player for the following flight or a game pause.
    remaining(time) {
      return streak ? Math.max(0, until - time) : 0
    },
    expire(time) {
      if (!streak || time <= until + 1e-8) return false
      streak = 0
      return true
    },
    advance(hit, start, end) {
      this.expire(start)
      const bonus = hit && hit === marked ? this.bonus : 0
      streak = bonus ? streak + 1 : 0
      until = end + chainWindow
      if (rows.length)
        choose(rows.splice(Math.floor(random() * rows.length), 1)[0])
      else marked = null
      return bonus
    },
  }
}
