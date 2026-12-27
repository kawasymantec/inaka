import { blocks, collides, roadMargin, rainStop } from '../collision.js'
import { waterAt } from '../ripples.js'
import { footLevel } from '../wading.js'
import { ground } from '../terrain.js'

const { sin, cos, hypot, floor } = Math
const hash = (x, z) => {
  const n = sin(x * 5.8 + z * 7.13) * 43758
  return n - floor(n)
}
const cell = (x, z) => floor(x / 16) * 1000 + floor(z / 16)

// Close to public landmarks, keep one approachable insect even if a
// neighbouring patch would have otherwise occupied this grid cell.
export function habitat() {
  const trees = new Map()
  for (const tree of blocks) {
    if (tree.height !== 1.9 || tree.w !== tree.d || tree.house || tree.w > 0.28)
      continue
    const key = cell(tree.x, tree.z)
    if (!trees.has(key)) trees.set(key, [])
    trees.get(key).push(tree)
  }
  return function sites(player) {
    const group = []
    function add(kind, x, y, z, angle = 0) {
      const d = hypot(x - player.x, z - player.z)
      if (d > 23 || group.some((b) => hypot(b.x - x, b.z - z) < 3.8)) return
      if (collides(x, z, 0.035, true, y) || rainStop(x, z, y) > y) return
      group.push({
        kind,
        x,
        y,
        z,
        angle,
        d,
        seed: hash(x, z) * 6.28,
        key: kind + '-' + x + '-' + z,
      })
    }
    function flight(x, z, kind, offset) {
      if (hypot(x - player.x, z - player.z) > 23) return
      const level = waterAt(x, z)
      // Do not fly through the bank or settle behind a window.
      if (level === undefined && kind === undefined && roadMargin(x, z) > 1.1)
        return
      const y = Math.max(footLevel(x, z), level ?? -Infinity)
      if (rainStop(x, z, y) > y) return
      add(
        kind ?? (level !== undefined ? 1 : 0),
        x,
        y + (offset ?? 1 + hash(x, z) * 0.51),
        z,
      )
    }
    flight(69.16, 21.38, 1, 1.57)
    flight(85.43, 62.62, 0, 1.07)
    flight(-330.95, 87, 1, 1.3)
    const center = cell(player.x, player.z)
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const list = trees.get(center + i * 1000 + j)
        if (!list) continue
        for (const { x, z, w } of list) {
          if (hypot(x - player.x, z - player.z) > 23) continue
          const h = hash(x, z)
          const close = x === 61 && z === 58,
            paddy = x === 53 && z === -56
          const kind = close ? 2 : paddy ? 3 : h > 0.61 ? 3 : 2
          const angle = close || paddy ? Math.PI : h * 6.28
          const r = w * 1.21 + 0.053
          add(
            kind,
            x + r * sin(angle),
            ground(x, z) + (kind === 2 ? 1.52 : 0.81) + 0.29 * h,
            z + r * cos(angle),
            angle,
          )
        }
      }
    // A stable lattice with position jitter. Re-entering the net mode does
    // not create another bug at Haru's feet.
    for (let x = floor((player.x - 23) / 6); x <= (player.x + 23) / 6; x++)
      for (let z = floor((player.z - 23) / 6); z <= (player.z + 23) / 6; z++) {
        const n = hash(x + 2, z)
        if (n < 0.53) continue
        flight(x * 6 + 4 * hash(z, x + 3), z * 6 + 4 * hash(x, z + 2))
      }
    return group.sort((a, b) => a.d - b.d)
  }
}

export function seen(eye, point, distance) {
  for (let k = 0.13; k < distance - 0.12; k += 0.185) {
    const f = k / distance
    const x = eye.x + (point.x - eye.x) * f,
      z = eye.z + (point.z - eye.z) * f,
      y = eye.y + (point.y - eye.y) * f
    if (footLevel(x, z) > y || collides(x, z, 0.025, true, y)) return false
  }
  return true
}
