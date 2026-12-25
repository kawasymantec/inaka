// The extract records footprints, not cadastral boundaries. Fit the garden
// returns to the intervening space after roads, trees and obstacles exist.
import { ground } from './terrain.js'
import { reserveGround } from './planting.js'
import {
  block,
  collides,
  roadMargin,
  riverMargin,
  overlaps,
} from './collision.js'
import { isPottery } from './residentialLots.js'
import { paddyLevel } from './irrigation.js'

const { min, max, abs, sin, cos, PI, hypot, ceil, round } = Math
export function gardenRandom(key) {
  let seed = Math.imul(key ^ (key >>> 12), 2654435761) >>> 0
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

// Match the level-access entrance in houses.js, including the bay change
// where the ground rises in front of the nominal door. Protect possible
// shutter bays as well: some are used as off-street parking.
function approach([id, x, z, r, width, depth, dist], excluded) {
  const c = cos(r),
    s = sin(r),
    w = width * 0.5,
    d = depth * 0.5
  const X = x + d * s,
    Z = z + d * c
  const shop = isPottery(id, X, Z, width, z)
  const farm = excluded.has(id)
  const n = max(1, round((width - 0.2) / 2.92)),
    span = (width - 0.2) / n
  const bay = (i) => span * (i - (n - 1) * 0.5)
  let i = n > 2 ? (id % (n - 1)) + 1 : id % n
  if (id === 1219537974 && n === 2) i = 1
  const level = ground(X, Z) - 0.05
  const rise = (i) =>
    abs(ground(X + c * bay(i) + s * 0.45, Z - s * bay(i) + c * 0.45) - level)
  if (rise(i) > 0.33) for (let j = 0; j < n; j++) if (rise(j) < rise(i)) i = j
  const door = bay(i)
  const access = []
  function reserve(u, half, len) {
    access.push({
      x: X + c * u + s * len * 0.5,
      z: Z - s * u + c * len * 0.5,
      c,
      s,
      w: half,
      d: len * 0.5,
    })
  }
  if (farm || shop) reserve(0, w + 1.2, farm ? 9 : 3.3)
  reserve(shop ? 0 : door, shop ? 2.52 : 1.76, max(5, min(13, dist - d + 1.1)))
  for (let j = 0; j < n; j++)
    if (!shop && j !== i && (id + j * 5) % 6 === 0 && span > 2.2)
      reserve(bay(j), 1.77, 8)
  return { id, x, z, r, w, d, s, c, shop, farm, access }
}

function residential(lot) {
  return (
    !lot.shop &&
    !lot.farm &&
    lot.w >= 2.25 &&
    lot.d >= 1.85 &&
    lot.w <= 14 &&
    lot.d <= 14
  )
}

function doorstep(lot, length) {
  const { c, s } = lot
  const gate = lot.access[0]
  return { x: gate.x - s * gate.d, z: gate.z - c * gate.d, c, s, length }
}

// Ground cover is generated before the garden walls, posts, mailboxes and
// paving. Keep the walk from every domestic door clear in that first pass,
// including unpaved or partially paved approaches. The later pass alone
// sets a stone surface, up to the first obstacle actually present.
export function measureWalk(id, entry) {
  const { x, z, c, s } = entry
  const w = 0.61 + 0.041 * (id % 5),
    start = 0.514
  const along = (a, b) => [x + c * a + s * b, z - s * a + c * b]
  let end = start,
    y = ground(...along(0, start))
  scan: for (let v = start; v < entry.length; v += 0.188) {
    for (let u of [-w, 0, w]) {
      const [a, b] = along(u, v)
      if (
        roadMargin(a, b) > -0.58 ||
        riverMargin(a, b) > -1.9 ||
        paddyLevel(a, b) !== undefined ||
        collides(a, b, 0.126) ||
        abs(ground(a, b) - y) > 0.29
      )
        break scan
    }
    end = v
    y = ground(...along(0, v))
  }
  return { along, w, start, end }
}

export function reserveEntrances(layout, excluded = new Set()) {
  for (const house of layout.houses) {
    const lot = approach(house, excluded)
    if (!residential(lot)) continue
    // Match this lot's seeded frontage while leaving fence generation alone.
    const rnd = gardenRandom(lot.id)
    rnd()
    const extra = frontSetback(lot, rnd)
    const entry = doorstep(lot, min(9.7, extra + 3.72))
    const { along, start, end, w } = measureWalk(lot.id, entry)
    if (end > start)
      reserveGround(...along(0, end * 0.5), lot.r, w * 2 + 0.06, end + 0.04)
  }
}
function frontSetback({ x, z, c, s, d }, rnd) {
  const margin = -roadMargin(x + s * d, z + c * d)
  return min(max(1.44, margin - 1.65), 2.76 + rnd() * 2.55)
}

// The adjacent footpaths of the kiln park, pear stand, mailbox, verge job
// and festival square carry visitors even in places without mapped paving.
const publicSpaces = [
  [14, 234, 0.09, 32, 41],
  [38, 173, 0, 14, 35],
  [52, -6, 0, 24, 18],
  [-210, -551, 0, 4.8, 4.1],
  [147, 87, 0, 5.3, 3.7],
  [87.64, 49.23, -1.22, 3, 2.6],
  [86, 64, -0.39, 4.55, 6],
  [90.1, 207.3, 0, 2.65, 3.8],
  [59.6, -46.5, 0, 2.4, 2.4],
  [-763.5, -714.5, 0, 3.1, 3.1],
].map(([x, z, r, w, d]) => ({ x, z, c: cos(r), s: sin(r), w, d }))

// Single spans between posts. Store absolute elevations so the drawn caps
// and the tops seen by the camera query agree on stepped plots.
function divide(run, lot, style, baseHeight) {
  const { x, z, c, s, r, length } = run
  const y = (u) => ground(x + c * u, z - s * u)
  const step = style === 'tile' ? 0.178 : 0.152
  let n = ceil(
    length / (style === 'wire' ? 2.03 : style === 'hedge' ? 2.6 : 2.47),
  )
  for (let t = 0; t < length; t += 2) {
    const rise = abs(y(min(t + 2, length)) - y(t))
    n = max(n, ceil(length * min(0.98, rise / 0.72)))
  }
  const width = length / n
  let previous
  const datum = y(0)
  run.parts = []
  for (let j = 0; j < n; j++) {
    const u = (j + 0.5) * width,
      X = x + c * u,
      Z = z - s * u
    const level = ground(X, Z),
      a = y(width * j),
      b = y(width * (j + 1))
    const ideal = baseHeight + max(a, b, level)
    const top =
      previous !== undefined && abs(previous - ideal) < 0.114
        ? previous
        : datum + baseHeight + step * round((ideal - baseHeight - datum) / step)
    const floor = min(a, b, level) - 0.49
    // Gate returns and junctions share an end post; only the rails meet it.
    const part = { u, width, top, floor, post: max(previous ?? top, top) }
    previous = top
    run.parts.push(part)
    const cover =
      style === 'tile' || style === 'brick'
        ? 0.159
        : style === 'hedge'
          ? 0.13
          : 0.038
    const height = top - level + cover
    block(X, Z, width, run.thickness, false, r, height)
  }
  // Mark the two sides of a real entrance. Do not put a pair of gateposts
  // around an interruption made by a tree or a sudden change of grade.
  function gate(u, top) {
    const X = x + u * c,
      Z = z - u * s
    const entry = lot.access.findIndex((g) => overlaps(X, Z, g, 0.8))
    if (entry < 0) return
    const floor = ground(X, Z),
      y = max(floor + 1.179, top + 0.083)
    const w =
      style === 'stone' || style === 'brick' || style === 'tile' ? 0.373 : 0.304
    block(X, Z, w + 0.046, w + 0.046, false, r, y - floor + 0.056)
    return { u, floor, y, w, entry }
  }
  if (!run.side) {
    if (!run.first) run.left = gate(0, run.parts[0].top)
    if (!run.last) run.right = gate(length, run.parts[n - 1].top)
  }
}

const styles = ['tile', 'cedar', 'stone', 'hedge', 'wire']
const thickness = {
  tile: 0.41,
  cedar: 0.2,
  stone: 0.386,
  hedge: 0.63,
  wire: 0.166,
  brick: 0.32,
}
const heights = {
  tile: 1.18,
  cedar: 1.24,
  stone: 0.6,
  hedge: 1.08,
  wire: 1.01,
  brick: 0.78,
}

export function plotEdges(layout, excluded = new Set()) {
  const lots = layout.houses.map((h) => approach(h, excluded))
  const gates = publicSpaces.concat(lots.flatMap((l) => l.access))
  const runs = []
  for (const lot of lots) {
    const { id, x, z, r, w, d, c, s } = lot
    if (!residential(lot)) continue
    const rnd = gardenRandom(id)
    const old = [0, 1, 3, 5, 6, 7].includes(id % 11)
    const kiln = z > 25 && z < 351 && x > 28 && x < 146
    let style = styles[Math.floor(rnd() * styles.length)]
    if (old && style === 'wire') style = kiln ? 'brick' : 'cedar'
    if (!old && style === 'tile') style = 'stone'
    if (kiln && style === 'wire') style = 'hedge'
    if (kiln && style === 'stone' && rnd() < 0.55) style = 'brick'
    if ([1219538111, 1219538114, 1219538085].includes(id)) style = 'tile'
    const area = hypot(w + 4, d + 6)
    const avoid = gates.filter(
      (g) => abs(g.x - x) < area + g.w + g.d && abs(g.z - z) < area + g.w + g.d,
    )
    const clear = style === 'hedge' ? 1.25 : 1.08
    // Sample a swept strip wider than the finished fence and its cap.
    // A public path or a tree can interrupt a return, including behind the
    // building. Never close the edge of a rice parcel with a solid wall.
    function free(a, b) {
      if (
        roadMargin(a, b) > -1.22 ||
        riverMargin(a, b) > -2.23 ||
        collides(a, b, clear)
      )
        return false
      for (const gate of avoid) if (overlaps(a, b, gate, 0.376)) return false
      return paddyLevel(a, b) === undefined
    }
    const front = d + frontSetback(lot, rnd)
    const rear = d + 1.39 + 1.21 * rnd()
    const left = w + 1.39 + 1.37 * rnd(),
      right = w + 1.39 + 1.37 * rnd()
    const edges = [
      [-left, front, left + right],
      [right, front, front + rear],
      [right, -rear, left + right],
      [-left, -rear, front + rear],
    ]
    const owned = []
    for (let side = 0; side < 4; side++) {
      const [u, v, len] = edges[side]
      const X = x + c * u + s * v,
        Z = z - s * u + c * v
      const rot = r + side * PI * 0.5,
        C = cos(rot),
        S = sin(rot)
      const n = ceil(len / 0.34),
        step = len / n
      let start = -1,
        py
      for (let j = 0; j <= n + 1; j++) {
        const a = X + j * step * C,
          b = Z - j * step * S
        const y = ground(a, b)
        const good =
          j <= n &&
          free(a, b) &&
          abs(
            ground(a + 0.33 * S, b + 0.33 * C) -
              ground(a - 0.33 * S, b - 0.33 * C),
          ) < 0.493 &&
          (start < 0 || abs(y - py) < step * 0.468)
        if (good) {
          if (start < 0) start = j
          py = y
        } else if (start >= 0) {
          const length = (j - 1 - start) * step
          if (
            length >=
            (side === 0 ? 1.22 : start === 0 || j === n + 1 ? 1.92 : 3.02)
          ) {
            owned.push({
              id,
              side,
              style,
              x: X + start * step * C,
              z: Z - start * step * S,
              c: C,
              s: S,
              r: rot,
              length,
              thickness: thickness[style],
              first: start === 0,
              last: j === n + 1,
            })
          }
          start = -1
        }
      }
    }
    if (!owned.length) continue
    // All the pieces of a split frontage share one walk to the entrance.
    const face = owned.find((e) => e.side === 0)
    if (face) face.entry = doorstep(lot, min(9.7, front - d + 3.72))
    const height = heights[style] + rnd() * 0.19
    for (const edge of owned) {
      const { side } = edge
      edge.joinStart =
        edge.first && owned.some((e) => e.side === (side + 3) % 4 && e.last)
      edge.joinEnd =
        edge.last && owned.some((e) => e.side === (side + 1) % 4 && e.first)
      divide(edge, lot, style, height)
      runs.push(edge)
    }
    const pair = owned
      .flatMap((e) => [e.right, e.left])
      .filter((p) => p?.entry === 0)
    if (pair.length) pair[0].mail = true
  }
  return runs
}
