// Both plates have twelve detents in the painted centre. On the rims a
// ten-sign stem and a twelve-sign branch belong to the sexagenary cycle.
export const names = ['ハル', 'フミ']
export const signs = ['丙丁戊己庚辛壬癸甲乙', '午未申酉戌亥子丑寅卯辰巳']
const mod = (n, k) => ((n % k) + k) % k
export const period = (phase, side) => (phase === 1 ? signs[side].length : 12)
export const glyph = (side, step) => signs[side][mod(-step, signs[side].length)]
export const advanceAngle = (a, b) =>
  Math.atan2(Math.sin(b - a), Math.cos(b - a))

// Coordinates in the two-plate drawing. A hand can pass through several
// marks in one pointer frame. A tap on each mark works just as well.
export const route = [
  [139, 384],
  [296, 263],
  [540, 270],
  [760, 230],
  [928, 133],
]
export function createPair() {
  const turns = [
    [-3, 4],
    [3, -4],
  ]
  let phase = 0,
    count = 0
  const aligned = (side) => mod(turns[phase][side], period(phase, side)) === 0
  return {
    turns,
    get phase() {
      return phase
    },
    get count() {
      return count
    },
    get hint() {
      if (phase === 2)
        return count === 0
          ? '左の太い幹が始まり。金の点を、右上の花まで順になぞろう。'
          : '光っている点の隣へ。点を一つずつ押してもなぞれる。'
      if (phase > 2) return ''
      const side = aligned(0) ? 1 : 0
      const p = period(phase, side)
      const cw = mod(-turns[phase][side], p)
      return (
        (side ? '右' : '左') +
        (phase ? 'の縁' : 'の絵') +
        'を' +
        (cw > p / 2 ? '反時計回り' : '時計回り') +
        'に' +
        Math.min(cw, p - cw) +
        '目盛り。'
      )
    },
    get matched() {
      return phase < 2 ? [aligned(0), aligned(1)] : [true, true]
    },
    turn(side, amount) {
      if (
        phase > 1 ||
        ![0, 1].includes(side) ||
        !Number.isInteger(amount) ||
        !amount
      )
        return false
      turns[phase][side] += amount
      if (aligned(0) && aligned(1)) phase++
      return true
    },
    touch(i) {
      if (phase !== 2 || i !== count) return false
      if (++count === route.length) phase++
      return true
    },
  }
}

export function through(x, y, x2, y2, i, r) {
  const [px, py] = route[i]
  const dx = x2 - x,
    dy = y2 - y
  const t = Math.min(
    1,
    Math.max(0, ((px - x) * dx + (py - y) * dy) / (dx * dx + dy * dy || 1)),
  )
  return Math.hypot(x + dx * t - px, y + dy * t - py) < r
}
