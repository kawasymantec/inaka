// The terrain still draws a continuous slope beneath the stone. Expose the
// same individual treads to foot placement without importing the renderer.
export const flights = []

export function layStairs(path, ground, terrace) {
  flights.length = 0
  let y = ground(...path[0]) + 0.058
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1]
    const [X, Z] = path[i]
    const length = Math.hypot(X - x, Z - z)
    const s = (X - x) / length,
      c = (Z - z) / length
    const top = i === path.length - 1 ? terrace : ground(X, Z)
    const at = (v, u = 0) => [x + c * u + s * v, z - s * u + c * v]
    const start = i === 1 ? 3.18 : 0.66
    const end = length - (i === 1 ? 1.47 : 0.64)
    const n = Math.round((top - y) / 0.157)
    const rise = (top - y) / n
    const rests = length > 16 ? 2 : length > 10 ? 1 : 0
    const run = (end - start - rests * 0.93) / n
    const treads = []
    let v = start
    for (let j = 0; j < n; j++) {
      const a = Math.floor((j * (rests + 1)) / n)
      const rest = Math.floor(((j + 1) * (rests + 1)) / n) > a && j + 1 < n
      const d = run + (rest ? 0.93 : 0)
      treads.push({ v, d, y: y + (j + 1) * rise })
      v += d
    }
    flights.push({ x, z, s, c, length, at, start, end, treads, y, top, rise })
    y = top
  }
}

export function stairLevel(f, v, blend) {
  for (const t of f.treads) {
    if (v >= t.v + blend / 2) continue
    return t.y - f.rise * Math.max(0, Math.min(1, (t.v - v) / blend + 0.5))
  }
  return f.top
}

export function shrineFooting(x, z) {
  // On the inside of a sharp turn the next riser begins over the edge of
  // the landing. The upper flight always owns this small overlap.
  for (let i = flights.length - 1; i >= 0; i--) {
    const f = flights[i]
    const dx = x - f.x,
      dz = z - f.z
    const v = dx * f.s + dz * f.c
    if (
      v < -0.42 ||
      v > f.length + 0.42 ||
      Math.abs(dx * f.c - dz * f.s) > 0.88
    )
      continue
    if (f === flights[0] && v < f.start - 0.2) continue
    return stairLevel(f, v, 0.086)
  }
}
