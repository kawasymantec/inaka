// Short openings where the mapped tributaries join a larger stream. Only
// these mouths need a gap in the existing courses of revetment.
import { riverMargin, roadMargin } from './collision.js'
import { plantRoom } from './planting.js'
import { readStream } from './riverSurface.js'

const { abs, atan2, sin, cos, hypot, min, max, PI } = Math

export function creekMouths(water) {
  const main = new Set()
  for (const [, path, w] of water)
    if (w >= 2) for (const point of path) main.add(point.join())
  const outlets = []
  for (const [, path, w] of water) {
    if (w >= 2 || !main.has(path.at(-1).join())) continue
    const [x, z] = path.at(-1)
    const [u, v] = path.at(-2)
    const d = hypot(x - u, z - v)
    if (d) outlets.push([x, z, (x - u) / d, (z - v) / d, min(12, d)])
  }
  return (x, z, radius) => {
    for (const [u, v, dx, dz, length] of outlets) {
      const a = u - x,
        b = v - z
      if (abs(a) > 14 || abs(b) > 14) continue
      const t = a * dx + b * dz
      if (t > 0 && t < length + radius && abs(a * dz - b * dx) < 0.53 + radius)
        return true
    }
    return false
  }
}

// Dimensions in metres. A one-metre stream has very little free surface.
// Find the waterline on the cut triangles, keeping the thread of current
// clear in the middle even under a bridge or in a steep turn.
export function creekBanks(water, surface, stone, tuft) {
  const flow = {},
    stream = {}
  const granite = [0xc9c2af, 0xbab7b2, 0xaaa69c, 0xdbd7c9, 0xc2b3a5, 0xd2cdbf]
  const shale = [0xbdb2a6, 0xe9deca, 0xdbccb1, 0xb4afa8, 0xe0d7c4]
  const blades = [0xeaddc1, 0xc9dbb0, 0xb6d6a0, 0xe0e6ce, 0xc3dcb3]
  let seed
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pick = (values) => values[Math.floor(values.length * rand())]

  function station(x, z, dx, dz, side, span) {
    const edge = riverMargin(x, z, flow)
    if (edge < 0.32 || flow.r >= 1 || !readStream(x, z, stream)) return
    const level = stream.level
    if (surface(x, z) >= level) return
    const nx = side * dz,
      nz = -side * dx
    const angle = atan2(dx, dz)
    let low = 0,
      high = flow.r + 0.43
    for (let j = 0; j < 6; j++) {
      const offset = (low + high) * 0.5
      const a = x + nx * offset,
        b = z + nz * offset
      const at = readStream(a, b, stream) ? stream.level : level
      if (surface(a, b) > at) high = offset
      else low = offset
    }
    const shore = (low + high) * 0.5
    if (shore < 0.24 || shore > flow.r + 0.31) return
    const patch =
      0.5 +
      0.23 * sin(x * 0.78 - z * 0.62 + side) +
      0.19 * cos(z * 0.71 + x * 0.42)
    const foot = span < 2.6
    const close = foot || roadMargin(x, z) > -5.7

    function pebble(offset, along, r, roll, flat = false) {
      const a = x + nx * offset + dx * along,
        b = z + nz * offset + dz * along
      if (roadMargin(a, b) > -r - 0.16 || riverMargin(a, b, null, true) > -r)
        return
      const wet = riverMargin(a, b, flow)
      const room = flow.r - wet - 0.19
      if (flow.r >= 1 || room < 0.07) return
      const w = min(r, room * 0.54),
        d = w * (1.04 + rand() * 0.61)
      const h = w * (flat ? 0.36 + 0.29 * rand() : 0.53 + 0.47 * rand())
      const waterY = readStream(a, b, stream) ? stream.level : level
      const y = surface(a, b)
      if (y + h < waterY - 0.027) return
      const bearing = angle + (rand() - 0.5) * roll * 2.44
      // The western bridge has steep exposed returns. Seat its larger
      // stones at the toe instead of projecting halfway up the wall.
      const toe =
        span < 1.33 && w > 0.118 && abs(a + 332) < 2.75 && abs(b - 94.17) < 4
          ? min(0.197, max(0, offset - shore - 0.054))
          : 0
      const X = a - nx * toe,
        Z = b - nz * toe
      stone(
        X,
        (toe ? surface(X, Z) : y) + h * (0.19 - 0.35 * rand()),
        Z,
        w,
        h,
        d,
        bearing,
        waterY,
        roll,
        false,
        pick(flat ? shale : granite),
      )
    }

    // A few larger, flatter retaining stones settle into the bridge
    // approaches. The rest form patchy gravel bars, never a regular wall.
    if (foot && span < 1.33)
      pebble(
        shore + 0.19 + rand() * 0.13,
        0,
        0.135 + 0.079 * rand(),
        0.24 + rand() * 0.23,
      )
    // Shingle trapped behind the larger stones around a bridge footing.
    if (span < 5.9 && patch > 0.28) {
      const saved = seed
      const size = foot ? 7 : 4
      for (let i = 0; i < size; i++)
        pebble(
          shore - 0.019 + 0.17 * rand(),
          (rand() - 0.5) * 0.49,
          0.027 + 0.061 * rand() ** 1.34,
          0.57 + 0.33 * rand(),
          true,
        )
      seed = saved
    }
    if (rand() < patch * 0.69 + (close ? 0.37 : 0.12)) {
      const scale = foot ? 1.19 : 0.95
      const r = (0.048 + 0.096 * rand() ** 1.5) * scale
      const offset = shore - 0.043 + 0.167 * rand()
      pebble(offset, 0, r, 0.69 + 0.3 * rand())
      const n = close ? 2 + Math.floor(rand() * 4) : Math.floor(rand() * 3)
      for (let j = 0; j < n; j++)
        pebble(
          offset + (rand() - 0.42) * 0.197,
          (rand() - 0.5) * 0.64,
          (0.018 + 0.045 * rand() ** 1.4) * scale,
          0.73 + rand() * 0.26,
        )
    }

    if (rand() > patch * 0.86 + (close ? 0.26 : 0.025)) return
    const size = 0.32 + 0.49 * rand()
    const reach = max(shore + 0.135 + size * 0.32, 0.83) + rand() * 0.32
    const n = rand() < (close ? 0.62 : 0.28) ? 2 : 1
    for (let j = 0; j < n; j++) {
      const w = j ? size * (0.42 + rand() * 0.34) : size,
        h = w * (0.417 + 0.235 * rand())
      const offset = reach + j * (0.18 + rand() * 0.29)
      const along = j * (rand() - 0.34) * 0.73
      const a = x + nx * offset + dx * along,
        b = z + nz * offset + dz * along
      const room = 0.55 * w + 0.045
      if (
        roadMargin(a, b) > -room - 0.16 ||
        plantRoom(a, b) < room ||
        riverMargin(a, b) > 0.08
      )
        continue
      const y = surface(a, b)
      const heading = angle - side * PI * 0.5 + (rand() - 0.5) * 2.91
      tuft(
        a,
        y,
        b,
        0.074 * rand(),
        heading,
        (rand() - 0.5) * 0.239,
        w,
        h,
        w * (0.71 + 0.3 * rand()),
        pick(blades),
      )
    }
  }

  for (const [id, path, width] of water) {
    if (width >= 2) continue
    seed = (id ^ 0x59e82311) >>> 0
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [u, v] = path[i]
      const l = hypot(u - x, v - z)
      if (l < 0.15) continue
      const dx = (u - x) / l,
        dz = (v - z) / l
      for (const side of [-1, 1]) {
        for (let t = 0.15 + 0.37 * rand(); t < l;) {
          const a = x + dx * t,
            b = z + dz * t
          const span = -roadMargin(a, b, true)
          t += span < 3.2 ? 0.285 + 0.169 * rand() : 0.674 + 0.935 * rand()
          if (
            a < -793 ||
            a > 593 ||
            b < -1393 ||
            b > 593 ||
            roadMargin(a, b) > 0.16
          )
            continue
          station(a, b, dx, dz, side, span)
        }
      }
    }
  }
}
