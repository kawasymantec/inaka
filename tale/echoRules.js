import { fallsPoint } from '../fallsProfile.js'

const { hypot, atan2, abs, sin, cos, min, max } = Math
const tones = [
  // Stay clear of the boulders at (4.69,1.49) and (5.871,-.991).
  [4.54, -0.99, '波', '#225ba8', 'bell1'],
  [5.01, 0.12, '山', '#277059', 'bell3'],
  [5.42, 1.21, '月', '#b34e32', 'bell4'],
]
export const notes = tones.map(([d, u, name, color, cue]) => ({
  ...fallsPoint(d, u),
  name,
  color,
  cue,
}))
const here = fallsPoint(10.15, 2.17)
export const bearing = (p, q) => atan2(p.x - q.x, p.z - q.z)
export const distance = (p, q) => hypot(p.x - q.x, p.z - q.z)
export const echoSite = {
  x: here.x,
  z: here.z,
  yaw: bearing(here, notes[1]),
  pitch: -0.068,
  kind: 'echo',
  name: '二段滝の音探し',
  note: '浅瀬の白磁に水しぶきを当て、三つの音をたどる',
}

// Resolve the nearest sight line, not the next correct note. The player
// still has to move within throwing distance and face the right target.
export function sightline(player, yaw) {
  let chosen = null,
    error = Infinity
  for (const [i, n] of notes.entries()) {
    const a = bearing(player, n),
      d = distance(player, n)
    const angle = abs(atan2(sin(a - yaw), cos(a - yaw)))
    if (angle > max(0.051, min(0.115, 0.397 / d)) || angle >= error) continue
    error = angle
    chosen = { i, a, d }
  }
  return chosen
}
export function range(player, target) {
  const d = target?.d ?? distance(player, notes[1])
  return d > 8.5 ? 1 : d < 2.25 ? -1 : 0
}
export function struck(p) {
  let best = 0.536,
    index = -1
  for (const [i, n] of notes.entries()) {
    const d = distance(p, n)
    if (d < best) {
      best = d
      index = i
    }
  }
  return index
}

// The normal flat toss collides with the bank of the lower pool. A higher
// arc clears it, including from the shallower gravel shelf and the channel.
export function lob(player, selected) {
  const { a, d } = selected
  const low = max(0, min(0.258, (169.92 - (player.y ?? 170)) * 0.29))
  return { a, d, flight: min(1.45, 0.793 + 0.057 * d + low) }
}

export function createScore(random = Math.random) {
  const patterns = [
    [1, 0, 2],
    [2, 0, 1],
    [0, 2, 1],
    [1, 2, 0],
  ]
  const pattern = patterns[Math.floor(random() * patterns.length)]
  let count = 0,
    attempts = 1,
    demo = 0,
    wait = 0.5,
    final = false,
    miss = false
  return {
    pattern,
    get count() {
      return count
    },
    get attempts() {
      return attempts
    },
    get demo() {
      return demo >= 0
    },
    get miss() {
      return miss
    },
    get won() {
      return count === pattern.length
    },
    revealed(i) {
      return this.demo || attempts > 2 || i < count
    },
    replay() {
      if (this.won) return
      demo = 0
      wait = 0.35
      miss = false
    },
    // Never collapse two notes into one frame when a phone is busy.
    tick(dt) {
      wait -= dt
      if (wait > 0) return
      if (this.won) {
        if (!final) {
          final = true
          return 'finish'
        }
      } else if (demo >= 0) {
        miss = false
        if (demo === pattern.length) {
          demo = -1
          return
        }
        wait = 1.02
        return pattern[demo++]
      }
    },
    accept(i) {
      if (this.won || this.demo || i < 0) return false
      if (i === pattern[count]) {
        count++
        wait = 1.08
      } else {
        miss = true
        count = 0
        attempts++
        demo = 0
        wait = 1.45
      }
      return true
    },
  }
}
