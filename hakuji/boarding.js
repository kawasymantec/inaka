import { MathUtils } from 'three'
import { group } from './modelParts.js'
import { ejectionSeat } from './ejectionSeat.js'

const { smoothstep, lerp } = MathUtils
const { sin, cos, exp, PI } = Math
export const drop = 14.78,
  touchdown = 16.59,
  seal = 19.32,
  innerLock = 20.14,
  pairStroke = 0.44,
  closed = 21.68,
  docked = 22.12

// One continuous stunt. The cushion is arrested at the overhead transfer
// cradle. The pilot and seat have separate world transforms until touchdown.
export function boarding(
  { root, box, rod, cylinder, lamp, setCamera, ...rest },
  sled,
) {
  const seat = ejectionSeat({ root, box, rod, lamp, cylinder, ...rest })
  const track = group(root),
    dock = group(root),
    rail = group(root)
  track.name = '白磁一号／座席台車'
  rail.name = '白磁一号／伸縮軌条'
  const dark = 0x172130,
    steel = 0x586a81,
    edge = 0xabb9cc,
    brass = 0xe9ac45
  const top = 11.31,
    bottom = 5.57,
    home = 0.05,
    front = 3.68
  dock.position.set(0, top, front)
  const runners = [],
    stops = []
  for (const k of [-1, 1]) {
    // Brake jaws, transverse pair of guides, and the gantry it arrived on.
    const stop = group(dock, 0, 0, k * 0.48)
    const guide = group(dock)
    stops.push([stop, guide, k])
    box(stop, dark, 0, -0.135, 0, 5.52, 0.139, 0.114)
    box(stop, steel, 0, -0.071, 0, 5.5, 0.055, 0.125)
    rod(stop, edge, [-2.74, -0.031, 0], [2.74, -0.031, 0], 0.021)
    for (let j = -8; j <= 8; j++)
      box(
        stop,
        brass,
        j * 0.31,
        -0.125,
        0.062,
        0.12,
        0.097,
        0.006,
        [0, 0, 0.38],
      )
    const x = k * 0.593
    box(guide, dark, x, -0.135, 5.68, 0.244, 0.32, 10.64)
    box(guide, steel, x, -0.01, 5.68, 0.268, 0.078, 10.64)
    box(guide, edge, x, 0.057, 5.68, 0.093, 0.04, 10.65)
    box(dock, steel, k * 2.33, 0.963, 0, 0.22, 2.41, 1.34)
    box(dock, dark, k * 1.65, 1.99, 0, 3.31, 0.28, 0.94)
    box(dock, -0x9bdfff, k * 1.65, 1.83, 0, 2.51, 0.043, 0.081)
    for (let j = 0; j < 6; j++) {
      box(dock, dark, k * 2.17, 0.14 + j * 0.252, 0, 0.15, 0.183, 0.91)
      box(dock, -0xf7993c, k * 2.085, 0.14 + j * 0.252, 0, 0.033, 0.057, 0.62)
    }
    for (let j = 0; j < 4; j++) {
      const a = group(rail, k * (0.17 + 0.018 * j), 5.25 - 0.026 * j, 0)
      runners.push([a, j])
      box(a, dark, 0, 0, 0, 0.096, 0.105, 1.235)
      box(a, steel, 0, 0.041, 0, 0.103, 0.031, 1.22)
      box(a, edge, 0, -0.056, 0, 0.105, 0.012, 1.16)
      box(a, -0x80eaff, k * 0.049, 0, 0, 0.005, 0.009, 0.88)
      cylinder(a, steel, 0, 0, 0.54, 0.047, 0.111, 0.047, [0, 0, PI * 0.5])
      for (let q = 0; q < 4; q++)
        box(
          a,
          brass,
          k * 0.049,
          -0.006,
          0.306 - q * 0.108,
          0.01,
          0.047,
          0.052,
          [0.47, 0, 0],
        )
    }
    box(track, steel, k * 0.148, -0.274, -0.126, 0.114, 0.105, 0.425)
    for (const z of [-0.257, -0.015]) {
      cylinder(track, edge, k * 0.154, -0.199, z, 0.029, 0.19)
      cylinder(track, dark, k * 0.154, -0.223, z, 0.047, 0.105)
      cylinder(track, brass, k * 0.154, -0.181, z, 0.051, 0.025)
    }
  }
  const sprays = Array.from({ length: 18 }, (_, i) =>
    lamp(root, 0, 0, 0, 1, 1, 0xd2efff, 0.16),
  )
  return (t, light, fill) => {
    const active = t >= 13.5
    dock.visible = active
    seat.root.visible = track.visible = rail.visible = t >= 8.05 && t < closed
    const arrived = smoothstep(t, 13.13, 14.09)
    const glide = front + 3.36 * (1 - arrived)
    const u = MathUtils.clamp((t - drop) / (touchdown - drop), 0, 1)
    const impact = Math.max(0, t - touchdown)
    const spring = impact < 0.76 ? sin(impact * 16) * exp(-impact * 6.9) : 0
    const z = lerp(
      home,
      front,
      smoothstep(t, 10.12, 11.91) * (1 - smoothstep(t, 17.52, 19.24)),
    )
    const y = bottom - 0.205 * spring
    track.position.set(0, bottom, z)
    seat.root.position.set(0, y, z)
    // Inside the spherical shell the restraints and the console are always
    // locked. Unfold outside, then deploy the panels after both shoes land.
    const stowed = 1 - smoothstep(t, 11.51, 12.38)
    seat.frame(
      stowed + smoothstep(t, 16.81, 17.45),
      Math.max(0, spring),
      stowed + smoothstep(t, 16.77, 17.56),
    )
    // Nested sliding rails each telescope into the section before them.
    const extended = smoothstep(z, home, 1.25)
    for (const [part, j] of runners) {
      part.position.z = -0.043 + (z - home) * (1 - j * 0.25) - 0.312 * extended
      part.scale.z = lerp(0.64, 1, extended)
    }
    const cloudAge = (t - touchdown) / 0.68
    sprays.forEach((s, i) => {
      const f = cloudAge - i * 0.01
      s.visible = f > 0 && f < 1
      if (!s.visible) return
      s.position.set(
        (i % 2 ? 1 : -1) * (0.34 + f * (0.64 + 0.26 * sin(i))),
        bottom - 0.22 + f * f * 0.53,
        front + 0.22 * cos(i),
      )
      s.scale.setScalar(sin(f * PI) * 0.71)
    })
    if (!active) return
    // The guides slide completely clear before her feet pass the opening.
    for (const [stop, guide, k] of stops) {
      const open = smoothstep(t, drop - 0.07, drop + 0.21)
      stop.position.x = -3.75 * open
      guide.position.x = k * 1.52 * smoothstep(t, 14.06, 14.51)
    }
    sled.g.rotation.y = PI
    sled.g.position.set(
      -1.51 * smoothstep(t, drop - 0.11, drop + 0.14),
      top,
      glide,
    )
    sled.g.visible = t < 15.56
    sled.riding.rotation.y = PI
    const py = y + (top - bottom) * (1 - u * u)
    sled.riding.position.set(0, py, t < drop ? glide : z)
    sled.riding.visible = t < closed
    light.position.set(-0.94, py + 1.29, sled.riding.position.z + 1.0)
    const outside = smoothstep(z, 0.26, 1.79)
    light.intensity =
      (5.1 + 1.2 * sin(t * 5)) *
      (1 - smoothstep(t, seal, closed)) *
      (0.028 + 0.972 * outside)
    light.distance = 3.4
    fill.position.set(1.17, py + 0.63, sled.riding.position.z + 0.29)
    fill.intensity = 0.17 + 2.81 * outside
    const kick = 0.078 * spring
    if (t < drop - 0.23) {
      setCamera(
        0.78 + 0.51 * arrived,
        top + 0.93,
        front + 3.89 - arrived * 2,
        0,
        top + 0.51,
        glide,
        45,
        0.022,
      )
    } else if (t < 15.34) {
      const v = t - drop
      setCamera(
        1.18 + v * 0.41,
        py + 0.43 - v * 0.57,
        front + 1.38,
        0,
        py + 0.41,
        front,
        53,
        0.08 - v * 0.09,
      )
    } else if (t < 16.24) {
      // Track the unfolding knees in profile, exposing the seat beneath.
      setCamera(
        2.28 + 0.49 * u,
        py + 0.028,
        front + 0.44 - u * 0.25,
        0,
        py + 0.28 - 0.38 * u,
        front,
        39 + 12 * u,
        0.046 - u * 0.097,
      )
    } else if (t < 17.64) {
      const a = smoothstep(t, 16.24, 17.69)
      const narrow = 1 - smoothstep(innerWidth / innerHeight, 0.43, 0.66)
      setCamera(
        1.92 - 0.74 * a,
        bottom + 0.83 - 0.22 * a + kick,
        front + 1.73 - 0.13 * a,
        0,
        bottom + 0.291 + Math.max(0, py - bottom) * 0.73 + kick,
        front + 0.108 * narrow,
        52 - 4.9 * a + 7.5 * narrow,
        -kick * 0.42,
      )
    } else if (t < 18.86) {
      const a = smoothstep(t, 17.64, 18.86)
      setCamera(
        -3.04 + 0.89 * a,
        5.77 + 0.54 * a,
        5.08 - 0.76 * a,
        0,
        y + 0.29,
        z - 0.39,
        49 - a * 8,
        0.035 - a * 0.051,
      )
    } else {
      const a = smoothstep(t, 18.86, docked)
      // Leave the tips of both fully spread panels in frame on tall phones.
      const narrow = 1 - smoothstep(innerWidth / innerHeight, 0.42, 0.65)
      const jolt = (time, force) => {
        const r = Math.max(0, t - time)
        return force * sin(r * 34) * exp(-r * 8)
      }
      const j =
        jolt(innerLock, 0.019) +
        jolt(closed - 2 * pairStroke, 0.025) +
        jolt(closed - pairStroke, 0.034) +
        jolt(closed, 0.052)
      setCamera(
        0.29 - a * 0.6,
        5.83 - 0.62 * a + j,
        4.17 + 1.62 * a,
        0,
        5.92 + 0.34 * a,
        1.12,
        44 + 4 * a + 12 * narrow * (1 - a),
        0.37 * j,
      )
    }
  }
}
