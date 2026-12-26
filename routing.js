import { streetSections, ground, nearest } from './terrain.js'
import { paddyLevel } from './irrigation.js'
import { hunter, tracks, huntSite } from './hunt/site.js'
import {
  collides,
  houses,
  intersects,
  roadMargin,
  overlaps,
  carBlocked,
  vehicleBody,
} from './collision.js'
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
function push(heap, node) {
  let k = heap.length
  while (k > 0) {
    let i = (k - 1) >> 1
    if (heap[i].score <= node.score) break
    heap[k] = heap[i]
    k = i
  }
  heap[k] = node
}
function pop(heap) {
  let top = heap[0],
    end = heap.pop(),
    k = 0
  if (heap.length) {
    while (k * 2 + 1 < heap.length) {
      let i = k * 2 + 1
      if (i + 1 < heap.length && heap[i + 1].score < heap[i].score) i++
      if (heap[i].score >= end.score) break
      heap[k] = heap[i]
      k = i
    }
    heap[k] = end
  }
  return top
}
const dirs = [
  [0, 1],
  [0, -1],
  [-1, 0],
  [1, 0],
  [1, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
]
// Test the edge too. Diagonal corners of rotated houses can cut a passable
// grid step in half, especially at the south footbridge.
export function path(from, to, budget = 38000, body = null, overland = false) {
  const heap = [],
    best = new Map(),
    closed = new Set(),
    costs = new Map()
  const first = { x: from.x, z: from.z, d: 0 }
  // Short links from a side alley to a road need to fit the same tight
  // corners as the pedestrian, even away from the mapped bridge decks.
  const alley = overland && distance(from, to) < 54
  const blocked = (x, z, r) => {
    if (alley) r = Math.min(r, 0.36)
    return collides(x, z, r) || (body && overlaps(x, z, body, r))
  }
  function visit(parent, x, z) {
    const k = x * 5000 + z,
      step = Math.sqrt((x - parent.x) ** 2 + (z - parent.z) ** 2)
    if (
      !step ||
      closed.has(k) ||
      best.get(k) <= parent.d + step ||
      costs.get(k) === Infinity
    )
      return
    if (!costs.has(k)) {
      if (blocked(x, z, 0.451)) {
        costs.set(k, Infinity)
        return
      }
      const edge = roadMargin(x, z)
      const cost =
        edge > 0.57
          ? 1
          : edge > -0.1
            ? 1.19
            : overland
              ? 1.39
              : 2.6 + Math.min(1.8, -edge * 0.39)
      costs.set(k, cost)
    }
    const d = parent.d + step * costs.get(k)
    if (best.get(k) <= d) return
    const n = Math.ceil(step / (alley ? 0.09 : 0.24))
    for (let i = 1; i < n; i++) {
      const u = i / n
      if (
        blocked(
          parent.x + (x - parent.x) * u,
          parent.z + (z - parent.z) * u,
          parent === first ? 0.333 : 0.426,
        )
      )
        return
    }
    best.set(k, d)
    push(heap, {
      x,
      z,
      d,
      parent,
      score: d + distance({ x, z }, to) * (overland ? 1.48 : 1.17),
    })
  }
  function neighbours(parent) {
    // A one-metre grid can miss the whole centre strip of a 1.6 m
    // footbridge between two railings. Refine locally, then rejoin the
    // original integer nodes just beyond the abutments.
    const margin = roadMargin(parent.x, parent.z, true)
    // A remote field pin may be hundreds of metres from the nearest road.
    // Use longer strides on this final hill walk, still checking every edge.
    const unit =
      alley || (margin > -1.64 && margin < 1.12)
        ? 0.5
        : overland &&
            distance(parent, to) > 6 &&
            roadMargin(parent.x, parent.z) < -2
          ? 2
          : 1
    const u = Math.round(parent.x / unit) * unit,
      v = Math.round(parent.z / unit) * unit
    if (parent.x !== u || parent.z !== v) visit(parent, u, v)
    for (const [a, b] of dirs) visit(parent, u + unit * a, v + unit * b)
  }
  neighbours(first)
  while (heap.length && budget-- > 0) {
    const parent = pop(heap)
    const key = parent.x * 5000 + parent.z
    if (parent.d > best.get(key)) continue
    // On a winding road a weighted heuristic can keep reopening the same
    // cells for tiny cost improvements. Settle each cell once so a long
    // walk does not spend its whole search budget on one bend.
    closed.add(key)
    if (distance(parent, to) < 1.65) {
      const out = []
      for (let n = parent; n.parent; n = n.parent) out.push({ x: n.x, z: n.z })
      return out.reverse()
    }
    neighbours(parent)
  }
  return []
}

// Outside the small pedestrian search area, follow shared OSM road vertices.
// Sample the spaces in between as well: the long straight between two rice
// fields can have a junction or the player's marker halfway along it.
const networks = []
function roads(driving) {
  const junctions = new Map(),
    nodes = []
  const add = (x, z) => {
    const n = { x, z, links: [], w: 0 }
    nodes.push(n)
    return n
  }
  for (const [, points, kind, w, , , bridge] of streetSections) {
    if (
      driving &&
      (w < 3 ||
        kind === 'steps' ||
        kind === 'track' ||
        kind === 'footway' ||
        kind === 'path')
    )
      continue
    const bias = driving ? (kind === 'service' ? 1.27 : w < 5 ? 1.058 : 1) : 1
    let last
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [X, Z] = points[i]
      const dx = X - x,
        dz = Z - z,
        d = Math.hypot(dx, dz)
      if (d < 0.01) continue
      const count = Math.ceil(d / (driving ? 2.36 : 3.15))
      for (let j = last ? 1 : 0; j <= count; j++) {
        const end = j === 0 || j === count
        const a = j === count ? X : x + (dx * j) / count,
          b = j === count ? Z : z + (dz * j) / count
        if (a < -789 || a > 589 || b < -1389 || b > 589) {
          last = null
          continue
        }
        const key = end ? a + ' ' + b : null
        let node = end && junctions.get(key)
        if (!node) {
          node = add(a, b)
          if (end) junctions.set(key, node)
        }
        if (w > node.w) {
          node.w = w
          node.nx = dz / d
          node.nz = -dx / d
        }
        node.bridge ||= bridge
        if (last && last !== node) {
          const link = { a: last, b: node, bias }
          last.links.push({ to: node, link })
          node.links.push({ to: last, link })
        }
        last = node
      }
    }
  }
  return nodes
}

function clearCentre(link, driving) {
  return (link.open ??= driving
    ? driveable(link.a, link.b)
    : clearWalk(link.a, link.b))
}
function narrow(n) {
  return (n.pinched ??= n.links.some(({ link }) => !clearCentre(link, true)))
}
// Only open extra lanes if a wall or railing is near this part of a bend.
// On open stretches use the centreline and no extra search states.
const maxOffset = 1.42
function lanes(n, driving) {
  if (n.lanes) return n.lanes
  n.lanes = [n]
  n.origin = n
  n.offset = 0
  if (driving && (narrow(n) || n.links.some(({ to }) => narrow(to)))) {
    const limit = Math.min(maxOffset, n.w * 0.5 - 0.73)
    for (const scale of [-0.33, 0.33, -0.67, 0.67, -1, 1]) {
      const offset = limit * scale
      const x = n.x + offset * n.nx,
        z = n.z + offset * n.nz
      if (!collides(x, z, 0.773)) n.lanes.push({ x, z, origin: n, offset })
    }
  }
  return n.lanes
}

function driveable(a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    d = Math.hypot(dx, dz)
  if (d < 0.05) return true
  const n = Math.ceil(d / 0.39)
  let y = ground(a.x, a.z)
  for (let i = 1; i <= n; i++) {
    const next = ground(a.x + (dx * i) / n, a.z + (dz * i) / n)
    if (Math.abs(next - y) > (0.443 * d) / n) return false
    y = next
  }
  // Sweep the full truck rectangle along the road. Keep its half-diagonal
  // below 3 metres, the padding on each collision index cell.
  const body = vehicleBody(a.x, a.z, Math.atan2(dx, dz))
  const count = Math.ceil(d / 2.39)
  body.d += d / (2 * count)
  for (let i = 0; i < count; i++) {
    body.x = a.x + (dx * (i + 0.5)) / count
    body.z = a.z + (dz * (i + 0.5)) / count
    if (carBlocked(body)) return false
  }
  return true
}
function clearWalk(a, b, body, dry = false) {
  const n = Math.ceil(distance(a, b) / 0.18)
  for (let i = dry ? 0 : 1; i <= n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n,
      z = a.z + ((b.z - a.z) * i) / n
    // The walker and half a step fit a 0.42 m radius. Since a flooded
    // cell is a full metre across, the four corners catch diagonal cuts too.
    if (
      dry &&
      (paddyLevel(x - 0.42, z - 0.42) !== undefined ||
        paddyLevel(x + 0.42, z - 0.42) !== undefined ||
        paddyLevel(x - 0.42, z + 0.42) !== undefined ||
        paddyLevel(x + 0.42, z + 0.42) !== undefined)
    )
      return false
    if (collides(x, z, 0.353) || (body && overlaps(x, z, body, 0.35)))
      return false
  }
  return true
}

// An open gate is not a public shortcut. Check the full width of an
// additional driveway link against the maximum garden setbacks in
// propertyPlots.js (2.76 m to either side, 2.60 behind, 5.31 in front).
function crossesGarden(a, b) {
  const length = distance(a, b)
  const strip = {
    x: (a.x + b.x) * 0.5,
    z: (a.z + b.z) * 0.5,
    c: (b.z - a.z) / length,
    s: (b.x - a.x) / length,
    w: 0.35,
    d: length * 0.5 + 0.35,
  }
  for (const h of houses) {
    const reach = h.w + h.d + strip.d + 6.5
    if (Math.abs(strip.x - h.x) > reach || Math.abs(strip.z - h.z) > reach)
      continue
    const lot = {
      ...h,
      x: h.x + 1.36 * h.s,
      z: h.z + 1.36 * h.c,
      w: h.w + 2.76,
      d: h.d + 3.96,
    }
    if (intersects(strip, lot)) return true
  }
  return false
}

// A short piece of a mapped centreline can run into a railing or the
// corner of a house. Rejoin the same footpath on its far side, keeping
// each step so the parked vehicle can still block the detour.
function footDetour(a, b) {
  let prior = a
  for (let j = 0; j < 7; j++) {
    if (!collides(b.x, b.z, 0.451) && distance(a, b) > 1.7) {
      const steps = path(a, b, 1500)
      if (!steps.length || !clearWalk(steps.at(-1), b)) return
      let next = lanes(b, false)[0]
      for (let i = steps.length - 1; i >= 0; i--) {
        const p = steps[i]
        p.adjacent = [{ to: next, cost: distance(p, next) }]
        next = p
      }
      return { to: next, cost: distance(a, next) }
    }
    if (b.links.length !== 2) return
    const onward = b.links[0].to === prior ? b.links[1].to : b.links[0].to
    prior = b
    b = onward
  }
}

// Cache only fixed geometry. The parked truck may have moved since the
// previous walking route was drawn, so it is checked separately.
function neighbours(a, driving) {
  if (a.adjacent) return a.adjacent
  const list = (a.adjacent = [])
  for (const { to, link } of a.origin.links) {
    for (const b of lanes(to, driving)) {
      if (
        Math.abs(b.offset - a.offset) > 1.01 &&
        a.origin.nx * to.nx + a.origin.nz * to.nz > 0.9
      )
        continue
      const ok =
        !a.offset && !b.offset
          ? clearCentre(link, driving)
          : b.adjacent
            ? b.adjacent.some((e) => e.to === a)
            : driveable(a, b)
      if (!ok) {
        if (!driving) {
          const leg = footDetour(a, b)
          if (leg) list.push(leg)
        }
        continue
      }
      const d = distance(a, b)
      list.push({
        to: b,
        cost:
          d * link.bias +
          0.39 * Math.abs(b.offset) +
          0.81 * Math.abs(b.offset - a.offset),
      })
    }
  }
  return list
}

// Check the space alongside both doors, using the actual boarding clearance.
// Keep the stop off bridge decks where a door can swing through a railing.
function canStop(a, b) {
  if (b.origin.bridge || roadMargin(b.x, b.z, true) > -1.89) return false
  return !!doorExit(a, b)
}

function doorExit(a, b) {
  const d = distance(a, b) || 1
  const c = (b.z - a.z) / d,
    s = (b.x - a.x) / d
  for (const side of [-1, 1]) {
    const free = (x, z, r) =>
      !collides(b.x + side * x * c + s * z, b.z - side * x * s + c * z, r)
    if (
      free(1.325, 0.167, 0.33) &&
      free(1.096, 0.618, 0.15) &&
      free(1.43, 0.794, 0.15) &&
      free(1.738, 0.955, 0.15)
    )
      return {
        x: b.x + side * 1.325 * c + s * 0.167,
        z: b.z - side * 1.325 * s + c * 0.167,
      }
  }
  return null
}

function roadRoute(p, target, driving, job, body) {
  const graph = (networks[+driving] ??= roads(driving))
  const stop = driving && job < 0
  const near = [],
    best = new Map(),
    heap = []
  // Prefer a few extra bends by car to dropping the player a street away.
  const footPenalty = driving ? 27 : 4.5,
    estimate = 1.11
  let start = Infinity,
    end = Infinity
  for (const a of graph) {
    const r = (a.x - p.x) ** 2 + (a.z - p.z) ** 2
    start = Math.min(start, r)
    if (!stop || !a.bridge)
      end = Math.min(end, (a.x - target.x) ** 2 + (a.z - target.z) ** 2)
  }
  start = Math.sqrt(start)
  end = Math.sqrt(end)
  for (const a of graph)
    if ((a.x - p.x) ** 2 + (a.z - p.z) ** 2 < (start + 9) ** 2)
      near.push(...lanes(a, driving))
  near.sort((a, b) => distance(p, a) - distance(p, b))
  const offer = (a, d, parent) => {
    if (d >= (best.get(a) ?? Infinity)) return
    best.set(a, d)
    const gap = distance(a, target)
    push(heap, { a, d, gap, parent, score: d + gap * estimate })
  }
  // Start by joining the road from a driveway or parking spot. Do not snap
  // straight through a wall or over the river to an adjacent bank.
  // At a farm gate all four nearest nodes can belong to a path running
  // parallel to the main road. Let the walker reach the second road too.
  const driveway = !driving && start >= 6 && start <= 16
  let joinedStreet = false
  for (const a of near) {
    const extra = driveway && heap.length >= 4
    const connected = driving ? driveable(p, a) : clearWalk(p, a, body, extra)
    if (!connected || (extra && crossesGarden(p, a))) continue
    offer(a, distance(p, a) * 1.37, null)
    // The four nearest nodes can all be the same isolated strip of pavement
    // beside a wider bridge. Try to join the adjacent street as well.
    if (a.origin.w >= 3) joinedStreet = true
    if (
      heap.length >= 4 &&
      (driving ||
        heap.length >= 12 ||
        (!driveway && (joinedStreet || start > 6)))
    )
      break
  }
  let prefix = []
  if (!heap.length && !driving && near.length) {
    for (const a of near.slice(0, 3)) {
      prefix = path(p, a, 4000, body, true)
      if (prefix.length && clearWalk(prefix.at(-1), a, body)) {
        offer(a, prefix.length, null)
        break
      }
    }
  }
  const minGap = Math.max(0, end - maxOffset)
  let finish,
    score = Infinity
  while (heap.length) {
    const here = pop(heap)
    const { a, d, gap, parent } = here
    if (d > best.get(a)) continue
    if (here.score + (footPenalty - estimate) * minGap > score) break
    // Keep a fallback stop on the connected component the truck can
    // reach. Only test every doorway once we are near the destination.
    const value = d + gap * footPenalty
    const candidate = gap < end + 14 || !finish || gap < finish.gap - 4
    if (value < score && (!stop || (candidate && canStop(parent?.a ?? p, a)))) {
      score = value
      finish = here
      if (gap < end + (stop ? 1.08 : 0.26)) break
    }
    for (const { to, cost } of neighbours(a, driving)) {
      if (body && distance(a, body) < 7 && !clearWalk(a, to, body)) continue
      offer(to, d + cost, here)
    }
  }
  if (!finish) return []
  const route = []
  for (let n = finish; n; n = n.parent) route.push({ x: n.a.x, z: n.a.z })
  route.reverse()
  if (!driving) {
    // Regularly spaced points let the HUD consume the route even on a
    // long open approach across a field, without running another search.
    if (!prefix.length) prefix = straight(p, route[0])
    const last = route.at(-1)
    if (distance(last, target) > 1.65) {
      if (clearWalk(last, target, body))
        route.push(...straight(last, target), { x: target.x, z: target.z })
      else route.push(...path(last, target, 7000, body, true))
    }
  }
  return prefix.concat(route)
}

function straight(a, b) {
  const line = [],
    n = Math.ceil(distance(a, b) / 3.4)
  for (let i = 1; i < n; i++)
    line.push({
      x: a.x + ((b.x - a.x) * i) / n,
      z: a.z + ((b.z - a.z) * i) / n,
    })
  return line
}

// The 1.6 m mountain footpath loops back towards the road. The road point
// nearest the lookout leaves another 270 m on foot just to reach the turn.
const huntPins = [hunter, ...tracks, huntSite]
const ridge = streetSections.find(([id]) => id === 1219538282)?.[1]
// Stay on road 162566143, leaving the mouth of each footpath clear.
const east = { x: -487.6, z: -136.65 },
  west = { x: -706.17, z: -151.1 }
const lengthFrom = (p, line) =>
  line.reduce((sum, q, i) => sum + distance(i ? line[i - 1] : p, q), 0)

// A small error in stopping position can put the truck across the nearest
// road node. Walk around it to the first point *inside* the trail instead
// of driving the search back to the highway, or straight up the hillside.
function joinTrail(p, target, body) {
  if (distance(p, body) > 6) return
  const fromEast = distance(body, east) < 12
  if (!fromEast && distance(body, west) >= 12) return
  const [x, z] = fromEast ? ridge[1] : ridge.at(-2)
  const entry = { x, z }
  const link = path(p, entry, 2200, body, true)
  if (!link.length || !clearWalk(link.at(-1), entry, body)) return
  const tail = roadRoute(entry, target, false, -1, body)
  if (tail.length && distance(tail.at(-1), target) < 1.65)
    return [...link, entry, ...tail]
}

function huntApproach(p, target, original) {
  if (!original.length) return original
  const entrance = distance(p, east) < distance(p, west) ? east : west
  const line = roadRoute(p, entrance, true, -1, null)
  if (
    !line.length ||
    distance(p, line[0]) > 4.9 ||
    distance(line.at(-1), entrance) > 2.4
  )
    return original
  const a = line.at(-2) ?? p,
    b = line.at(-1)
  const exit = doorExit(a, b)
  if (!exit || distance(a, b) < 0.05) return original
  const body = vehicleBody(b.x, b.z, Math.atan2(a.x - b.x, a.z - b.z))
  // Measure the original walk along the path, before the parked truck can
  // obstruct it and send the walker on a straight scramble up the hillside.
  const oldStop = original.at(-1)
  const before = roadRoute(oldStop, target, false, -1, null)
  const after = joinTrail(exit, target, body)
  if (!after || !before.length || distance(before.at(-1), target) >= 1.65)
    return original
  // Allow a conservative 2.5 m of driving per metre saved on foot.
  const extra = Math.max(0, lengthFrom(p, line) - lengthFrom(p, original))
  const saved = lengthFrom(oldStop, before) - lengthFrom(exit, after)
  return saved > 35 + extra / 2.5 ? line : original
}

let cached
export function dismount(target) {
  return target && target === cached?.target ? cached.stop : null
}

export function guide(p, target, job = -1, body = null) {
  if (!target) {
    cached = null
    return []
  }
  const driving = !body
  const range = distance(p, target)
  const hunt =
    job < 0 &&
    !!ridge &&
    huntPins.some(
      (q) => target.kind === q.kind && target.x === q.x && target.z === q.z,
    )
  const same =
    cached &&
    cached.job === job &&
    cached.driving === driving &&
    cached.hunt === hunt &&
    distance(target, cached.goal) < (cached.target === target ? 1.4 : 0.01) &&
    (!body ||
      (distance(body, cached.body) < 0.2 &&
        Math.abs(cached.body.c - body.c) + Math.abs(cached.body.s - body.s) <
          0.05))
  // The line already contains the remaining turns. Consume passed points
  // as the player moves. Only re-plan on a mode switch or a real deviation.
  if (same) {
    const { line, previous } = cached
    cached.target = target
    if (distance(p, previous) < 0.7) return line
    let take = 0,
      near = distance(p, previous)
    for (let i = 0; i < Math.min(line.length, 10); i++) {
      const r = distance(p, line[i])
      if (r < near) {
        take = i + 1
        near = r
      }
    }
    if (take) {
      cached.previous = line[take - 1]
      line.splice(0, take)
    }
    if (near < 4.9 && (line.length || driving || range < 4)) return line
  }
  let line = []
  // Do not send a truck that has already reached the trail back to a road.
  const arrived = driving && hunt && nearest(p.x, p.z, ridge) < 7
  if (
    !arrived &&
    (range >= 4 || (driving && roadMargin(p.x, p.z, true) > -1.89))
  ) {
    if (!driving && range <= 112) line = path(p, target, 38000, body)
    if (hunt && !driving && !line.length)
      line = joinTrail(p, target, body) ?? []
    if (!line.length) line = roadRoute(p, target, driving, job, body)
    if (hunt && driving) line = huntApproach(p, target, line)
    // A remote trail can be cut off by the map boundary. Try joining the
    // connected road network from the other end before giving up.
    if (!driving && distance(line.at(-1) ?? p, target) > 1.65) {
      const back = roadRoute(target, p, false, job, body)
      const start = back.at(-1)
      if (
        start &&
        distance(p, start) < 1.65 &&
        clearWalk(p, start, body) &&
        clearWalk(back[0], target, body)
      ) {
        line = back.reverse()
        line.push({ x: target.x, z: target.z })
      }
    }
  }
  const stop =
    driving && job < 0
      ? (line.at(-1) ?? (range < 4 || arrived ? { x: p.x, z: p.z } : null))
      : null
  cached = {
    target,
    job,
    driving,
    hunt,
    body: body && { ...body },
    line,
    stop,
    goal: { x: target.x, z: target.z },
    previous: { x: p.x, z: p.z },
  }
  return line
}
