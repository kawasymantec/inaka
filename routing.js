import { mainRoad } from './terrain.js'
import { collides } from './world.js'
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
export function path(from, to, budget = 38000) {
  let first = { x: Math.round(from.x), z: Math.round(from.z), d: 0, score: 0 }
  let heap = [first],
    best = new Map()
  while (heap.length && budget-- > 0) {
    let parent = pop(heap)
    if (distance(parent, to) < 1.4) {
      let out = []
      for (let n = parent; n.parent; n = n.parent) out.push(n)
      return out.reverse().map(({ x, z }) => ({ x, z }))
    }
    for (let [a, b] of [
      [0, 1],
      [0, -1],
      [-1, 0],
      [1, 0],
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ]) {
      let x = parent.x + a,
        z = parent.z + b,
        k = x * 5000 + z,
        d = parent.d + (a && b ? 1.414 : 1)
      if (best.has(k) && best.get(k) <= d) continue
      if (
        collides(x, z, 0.35) ||
        (a && b && collides(x - a * 0.5, z - b * 0.5, 0.36))
      )
        continue
      best.set(k, d)
      let node = { x, z, d, parent }
      node.score = d + distance(node, to) * 1.12
      push(heap, node)
    }
  }
  return []
}
let last,
  previous,
  line = []
export function guide(p, target, job) {
  if (!target || distance(p, target) < 4) return []
  if (last === target && previous && distance(previous, p) < 5) return line
  previous = { x: p.x, z: p.z }
  last = target
  if (job > 0 || distance(p, target) > 390) {
    let closest = (point) => {
      let k = 0,
        best = Infinity
      mainRoad.forEach(([x, z], i) => {
        let d = distance({ x, z }, point)
        if (d < best) {
          k = i
          best = d
        }
      })
      return k
    }
    let i = closest(p),
      j = closest(target)
    line = mainRoad
      .slice(Math.min(i, j), Math.max(i, j) + 1)
      .map(([x, z]) => ({ x, z }))
    if (i > j) line.reverse()
  } else line = path(p, target)
  return line
}
