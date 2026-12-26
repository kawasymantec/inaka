// OSM bridge ways may bend mid-span. Intersect the two parallel offsets
// at each corner (a miter) so the same cross section can be used for the
// deck, parapets and collision boxes, with no overlap on the inside bend.
export function bridgeFrames(path) {
  const frames = []
  let previous
  for (const [x, z] of path) {
    const a = frames.at(-1)
    if (!a) {
      frames.push({ x, z, nx: 0, nz: 0, d: 0 })
      continue
    }
    const dx = x - a.x,
      dz = z - a.z
    const length = Math.hypot(dx, dz)
    if (length < 1e-6) continue
    const nx = dz / length,
      nz = -dx / length
    if (previous) {
      const k = Math.max(0.5, 1 + previous.nx * nx + previous.nz * nz)
      a.nx = (previous.nx + nx) / k
      a.nz = (previous.nz + nz) / k
    } else {
      a.nx = nx
      a.nz = nz
    }
    previous = { nx, nz }
    frames.push({ x, z, nx, nz, d: a.d + length })
  }
  return frames
}

export function railSegments(frames, width) {
  const segments = []
  for (const side of [-1, 1]) {
    const u = side * width * 0.5
    let previous
    for (const [i, { x, z, nx, nz }] of frames.entries()) {
      const point = { x: x + nx * u, z: z + nz * u }
      if (previous) {
        const dx = point.x - previous.x,
          dz = point.z - previous.z
        const length = Math.hypot(dx, dz)
        if (length > 1e-5)
          segments.push({
            start: previous,
            end: point,
            side,
            length,
            angle: Math.atan2(dx, dz),
            first: i === 1,
            last: i === frames.length - 1,
          })
      }
      previous = point
    }
  }
  return segments
}

// At a T junction, the mapped end of a bridge is often the centre of
// the joining street. Stop each parapet at that street's shoulder. Keep
// the slab (and the dry crossing underneath a turn) all the way to the node.
export function endAtShoulder(segment, path, ways) {
  const { first, last, angle, length } = segment
  const dx = Math.sin(angle),
    dz = Math.cos(angle)
  function setback(end, point, sign) {
    const [X, Z] = end
    let amount = 0
    for (const [, line, kind, width, , , bridge] of ways) {
      if (bridge || kind === 'steps' || kind === 'path' || kind === 'footway')
        continue
      for (let i = 0; i < line.length; i++) {
        if (
          Math.abs(line[i][0] - X) > 0.001 ||
          Math.abs(line[i][1] - Z) > 0.001
        )
          continue
        for (const other of [line[i - 1], line[i + 1]]) {
          if (!other) continue
          const a = other[0] - X,
            b = other[1] - Z,
            n = Math.hypot(a, b)
          if (!n) continue
          const x = a / n,
            z = b / n
          // An approach aligned with this span continues between the
          // rails. Only remove a length for a street crossing the parapet.
          const cross = sign * (dx * z - dz * x)
          if (Math.abs(cross) < 0.55) continue
          const u = point.x - X,
            v = point.z - Z
          const edge = Math.sign(cross) * (width * 0.5 + 0.137)
          const d = (edge - (u * z - v * x)) / cross
          const along = x * (u + d * dx * sign) + z * (v + d * dz * sign)
          // A loaded farm truck turns with a long nose. At a narrow
          // crossing the first upright must clear the swept corner too.
          if (d > 0.05 && along > -0.16 && along < n + 0.2)
            amount = Math.max(amount, d, width < 3.2 ? 2.81 : 0)
          else if (
            d > 0 &&
            along > -2.65 &&
            Math.abs(cross) > 0.82 &&
            Math.hypot(u, v) < 1.44
          )
            amount = Math.max(amount, 1.36)
        }
      }
    }
    return Math.min(length * 0.43, amount)
  }
  const a = first ? setback(path[0], segment.start, 1) : 0
  const b = last ? setback(path.at(-1), segment.end, -1) : 0
  if (!a && !b) return segment
  const start = { x: segment.start.x + dx * a, z: segment.start.z + dz * a }
  const end = { x: segment.end.x - dx * b, z: segment.end.z - dz * b }
  return { ...segment, start, end, length: length - a - b }
}
