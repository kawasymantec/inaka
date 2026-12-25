// OSM waterways run from source to mouth. Use that order even where a
// bridge or an isolated high DEM sample would send a particle upstream.
// All arms meeting at an OSM node share its level and downstream tangent.
const { max, min, hypot, ceil, sqrt, floor } = Math
const lerp = (a, b, k) => a + (b - a) * k
const smooth = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k))

const fromSlope = (slope) => 0.43 + min(0.65, 1.42 * sqrt(max(0, slope)))

export function watercourses(ways, elevation) {
  const nodes = new Map(),
    reaches = []
  function node(x, z) {
    const id = x + ',' + z
    if (!nodes.has(id))
      nodes.set(id, { x, z, incoming: [], level: elevation(x, z) - 0.83 })
    return nodes.get(id)
  }
  for (const [id, path, width] of ways) {
    if (width < 2) continue
    let a = node(...path[0])
    for (let i = 1; i < path.length; i++) {
      const b = node(...path[i])
      const dx = b.x - a.x,
        dz = b.z - a.z,
        length = hypot(dx, dz)
      if (length < 0.001) continue
      const n = ceil(length / 1.5),
        step = length / n
      const level = new Float64Array(n + 1)
      for (let j = 1; j < n; j++)
        level[j] = elevation(a.x + (dx * j) / n, a.z + (dz * j) / n) - 0.83
      const edge = {
        id,
        x: a.x,
        z: a.z,
        dx,
        dz,
        inv: 1 / (length * length),
        r: width * 0.5,
        a,
        b,
        length,
        ex: dx / length,
        ez: dz / length,
        level,
        step,
        n,
      }
      a.out = edge
      b.incoming.push(edge)
      reaches.push(edge)
      a = b
    }
  }
  // Limit the surface from above while travelling downhill. Work from
  // both headwaters before continuing below a confluence. Do not modify
  // the DEM used by feet, bridge decks, roads or retaining walls.
  function grade(v) {
    if (v.graded) return
    v.graded = true
    for (const { a, n, level, step } of v.incoming) {
      grade(a)
      level[0] = a.level
      for (let j = 1; j < n; j++)
        level[j] = min(level[j], level[j - 1] - 0.002 * step)
      v.level = min(v.level, level[n - 1] - 0.002 * step)
    }
    for (const edge of v.incoming) edge.level[edge.n] = v.level
    // Look along both sides of a corner. At a fork, narrow tributaries
    // turn toward the common outlet instead of flowing across the channel.
    let x = 0,
      z = 0
    for (const e of v.incoming) {
      x += e.ex * e.r
      z += e.ez * e.r
    }
    if (v.out) {
      const w = v.out.r * (v.incoming.length > 1 ? 2.75 : 1)
      x += v.out.ex * w
      z += v.out.ez * w
    }
    const length = hypot(x, z) || 1
    v.dx = x / length
    v.dz = z / length
  }
  for (const v of nodes.values()) grade(v)
  // Now both sides of each vertex are graded. Use a single velocity
  // there even if a faster upstream tributary feeds a shallow channel.
  for (const v of nodes.values()) {
    const e = v.out ?? v.incoming[0]
    if (!e) continue
    const n = min(3, e.n)
    const slope = v.out
      ? (v.level - e.level[n]) / (n * e.step)
      : (e.level[e.n - n] - v.level) / (n * e.step)
    v.speed = fromSlope(slope)
  }
  return reaches
}

// Blend over a short reach on either side of each bend. On the inside of
// a bend two segments can project to quite different distances from the
// common vertex. The world position of that corner is the same on both.
export function channelAt(out, e, t, x, z, margin) {
  const { level, n, a, b, ex, ez } = e
  const k = t * n,
    i = min(n - 1, floor(k))
  out.level = lerp(level[i], level[i + 1], k - i)
  out.x = e.x + t * e.dx
  out.z = e.z + t * e.dz
  out.r = e.r
  const across = e.r - margin
  const curve = min(e.length * 0.5, 1.85 + e.r * 1.29)
  const u = smooth(1 - (t * e.length) / curve)
  const v = smooth(1 - ((1 - t) * e.length) / curve)
  let dx = ex + (a.dx - ex) * u + (b.dx - ex) * v
  let dz = ez + (a.dz - ez) * u + (b.dz - ez) * v
  // Both branches of a confluence meet the same sloping surface.
  // This also avoids a one-triangle crest on either bank of the seam.
  const lo = max(0, i - 2),
    hi = min(n, i + 3)
  const slope = (level[lo] - level[hi]) / ((hi - lo) * e.step)
  let speed = fromSlope(slope)
  speed += (a.speed - speed) * u + (b.speed - speed) * v
  const gate = a.incoming.length > 1 ? a : b.incoming.length > 1 ? b : null
  if (gate) {
    const u = x - gate.x,
      v = z - gate.z
    const radius = min(e.length * 0.95, (gate.out?.r ?? e.r) * 1.42)
    const weight = 1 - smooth((hypot(u, v) - radius * 0.41) / (radius * 0.59))
    const plane = gate.level - 0.002 * (u * gate.dx + v * gate.dz)
    out.level = lerp(out.level, plane, weight)
    speed = lerp(speed, gate.speed, weight)
    dx = lerp(dx, gate.dx, weight)
    dz = lerp(dz, gate.dz, weight)
  }
  // Bank-parallel shear is slower in the shallows. Keep current speed
  // separate from the unit direction used to align the mill and masonry.
  const bank = smooth(across / max(0.1, e.r))
  out.speed = speed * (1 - 0.63 * bank)
  const inv = 1 / (sqrt(dx * dx + dz * dz) || 1)
  out.dx = dx * inv
  out.dz = dz * inv
}
