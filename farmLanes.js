// Local cross-section of the farm spur below the Kurokamiyama park road.
// At the entrance the two OSM widths all but touch. Averaging two independent
// benches rolls the uphill white line down the cut and tips the truck sideways.
// Keep a single crown at the fork, then let a narrow retaining face grow as
// the lower road moves away. Only this short cut needs sub-metre sampling.
const { floor, ceil, min, max, round, hypot } = Math
const ease = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v))
const clip = (v) => min(1, max(0, v))

export function farmCut(roads, dem, base) {
  const highway = roads.find((row) => row[0] === 420909935)
  const spur = roads.find((row) => row[0] === 1219538160)
  const junction = roads.find((row) => row[0] === 1219538241)
  if (!highway || !spur || !junction || junction[1].length < 3) return
  const [x, z] = junction[1][0]
  const index = highway[1].findIndex(([a, b]) => a === x && b === z)
  if (index < 1 || spur[1].length < 3) return
  const [X, Z] = highway[1][index - 1]
  const length = hypot(X - x, Z - z)
  const dx = (X - x) / length,
    dz = (Z - z) / length
  function local([u, v]) {
    return [(u - x) * dx + (v - z) * dz, (v - z) * dx - (u - x) * dz]
  }
  const [start, bend, end] = spur[1].map(local)
  const upstream = local(junction[1][2])
  const at = (t, a, b) => a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0])
  const early = -17,
    late = end[0] + 2,
    reach = end[1] + 3
  const lip = highway[3] * 0.5 + 0.107
  const inset = spur[3] * 0.5 - 0.041
  const top = (t, u) => dem(x + t * dx - u * dz, z + t * dz + u * dx)
  const left = floor((x + dx * early - dz * reach) / 4) * 4
  const right = ceil((x + dx * late) / 4) * 4
  const near = floor((z + dz * early) / 4) * 4
  const far = ceil((z + dz * late + dx * reach) / 4) * 4
  const stride = (right - left) * 4 + 1
  const correction = new Int16Array(stride * ((far - near) * 4 + 1))
  const blocks = new Set()
  for (let j = near * 4; j <= far * 4; j++)
    for (let i = left * 4; i <= right * 4; i++) {
      const a = i * 0.25,
        b = j * 0.25
      const t = (a - x) * dx + (b - z) * dz,
        u = (b - z) * dx - (a - x) * dz
      if (t <= early || t >= late || u <= 0.25) continue
      const lane =
        t < start[0]
          ? at(t, upstream, start)
          : t < bend[0]
            ? at(t, start, bend)
            : at(min(t, end[0]), bend, end)
      const approach = ease((4 - t) / 6)
      const fade =
        ease((t - early) / 13) *
        ease((late - t) / 4.6) *
        ease((u - 0.25) / 1.7) *
        ease((lane + inset + 1.405 + approach * 0.71 - u) / 1.28)
      if (!fade) continue
      // The carriageway and both painted edges stay on a 2.3% crossfall.
      // At the lower corner the lane peels off towards the rice plots.
      const crown = top(t, 0)
      const drop = max(0.012, lane - inset - lip)
      const upper = crown - 0.023 * min(lip, u)
      const lower =
        max(top(t, lane), crown - 0.023 * lane - 1.51 * drop) -
        0.026 * (u - lane)
      const bench = upper + (lower - upper) * clip((u - lip) / drop)
      const mm = round((bench - base(a, b)) * fade * 1000)
      if (!mm) continue
      correction[(j - near * 4) * stride + i - left * 4] = mm
      // Flag both tiles when the sample lies on the shared perimeter.
      for (let m = (i - 1) >> 4; m <= i >> 4; m++)
        for (let n = (j - 1) >> 4; n <= j >> 4; n++) blocks.add(m * 1000 + n)
    }
  return {
    step(a, b) {
      return a >= left &&
        a <= right &&
        b >= near &&
        b <= far &&
        blocks.has(floor(a * 0.25) * 1000 + floor(b * 0.25))
        ? 0.25
        : 1
    },
    offset(a, b) {
      if (a <= left || a >= right || b <= near || b >= far) return 0
      const s = (a - left) * 4,
        t = (b - near) * 4
      const i = floor(s),
        j = floor(t),
        u = s - i,
        v = t - j,
        k = j * stride + i
      return (
        0.001 *
        (u + v <= 1
          ? correction[k] * (1 - u - v) +
            correction[k + 1] * u +
            correction[k + stride] * v
          : correction[k + stride + 1] * (u + v - 1) +
            correction[k + stride] * (1 - u) +
            correction[k + 1] * (1 - v))
      )
    },
  }
}

// The original green surface mask uses the same value for the whole width
// of tracks and footpaths. Recover the actual width and wheel alignment
// from the centreline. Keep the existing pavement where a road is tagged.
const cell = (x, z) => floor(x / 4) * 1000 + floor(z / 4)
// Built once alongside the road masks. Share it with the sparse strands
// of grass in the centre of each unsealed lane, never on a crossing.
let lanes
export function trackAt(x, z, out) {
  const row = lanes?.get(cell(x, z))
  if (!row) return false
  let best = 0
  for (const p of row) {
    const u = x - p.x,
      v = z - p.z,
      t = u * p.dx + v * p.dz,
      across = u * p.dz - v * p.dx
    const over = max(0, -t, t - p.length)
    const margin = p.r - Math.sqrt(across * across + over * over)
    if (p.paved) {
      if (margin > -0.214) return false
    } else if (margin > best) {
      best = margin
      out.across = across
      out.margin = margin
    }
  }
  return best > 0
}

export function tracks(roads) {
  const grid = (lanes = new Map())
  // Insert the narrow lanes first. Only keep crossing or adjoining roads
  // in cells where we may need to suppress blades in a wheel track.
  for (const track of [true, false])
    for (const [, path, kind, width, , surface, bridge] of roads) {
      if ((kind === 'track' && !bridge) !== track) continue
      const paved = !track || ['paved', 'asphalt', 'concrete'].includes(surface)
      const r = width * 0.5
      for (let i = 1; i < path.length; i++) {
        const [x, z] = path[i - 1],
          [X, Z] = path[i]
        const length = hypot(X - x, Z - z)
        if (!length) continue
        const dx = (X - x) / length,
          dz = (Z - z) / length
        const part = { x, z, dx, dz, length, r, paved, track }
        // Walk the line, rather than filling its entire bounding rectangle.
        const n = ceil(length / 1.5)
        for (let j = 0; j <= n; j++) {
          const u = x + ((X - x) * j) / n,
            v = z + ((Z - z) * j) / n
          const reach = r + (track ? 2.57 : 1.05)
          for (let a = floor((u - reach) / 4); a <= floor((u + reach) / 4); a++)
            for (
              let b = floor((v - reach) / 4);
              b <= floor((v + reach) / 4);
              b++
            ) {
              const k = a * 1000 + b
              let row = grid.get(k)
              if (!row) {
                if (!track) continue
                grid.set(k, (row = []))
              }
              if (row.at(-1) !== part) row.push(part)
            }
        }
      }
    }
  return {
    refined: (x, z) => grid.has(cell(x, z)),
    // Two signed bytes per vertex, only on tiles with an agricultural track.
    // X is distance across the wheel tracks, Y is the margin to their verge,
    // biased by 1.75 m. A negative second component means sealed pavement.
    markers(pos) {
      let result
      for (let i = 0, k = 0; i < pos.length; i += 3, k += 2) {
        const x = pos[i],
          z = pos[i + 2],
          row = grid.get(cell(x, z))
        if (!row) continue
        let best = -1.75
        for (const p of row) {
          if (!p.track) break
          const a = x - p.x,
            b = z - p.z,
            along = a * p.dx + b * p.dz,
            across = a * p.dz - b * p.dx
          const over = max(0, -along, along - p.length)
          const margin = p.r - Math.sqrt(across * across + over * over)
          if (margin <= best) continue
          best = margin
          if (!result) result = new Int8Array((pos.length / 3) * 2)
          result[k] = round(min(127, max(-127, across * 32)))
          result[k + 1] =
            min(127, round((margin + 1.75) * 32)) * (p.paved ? -1 : 1)
        }
      }
      return result
    },
  }
}

export const trackShader = `
    // A farm lane has two compacted gravel runs about 1.3 m apart. Grass
    // survives between them and creeps in at the softer shoulders.
    float verge=abs(laneTrace.y)-1.75;
    float farm=smoothstep(-1.63,-.92,verge)*(1.-smoothstep(.48,.89,street));
    if(farm>.001){
      float inside=smoothstep(-.39,.13,verge+.22*(fine-.48));
      float sealed=step(laneTrace.y,0.);
      float wheel=abs(abs(laneTrace.x)-.64-.106*(macro-.5)-.07*(fine-.5));
      float rut=1.-smoothstep(.093,.325,wheel);
      float path=mix(.245+.31*fine,.975,rut);
      vec3 gravel=mix(asphalt*vec3(1.26,1.085,.879),curb*vec3(.858,.771,.676),.29);
      vec3 track=mix(grass,gravel,path)*(.927+.11*macro);
      track*=1.-.08*(1.-smoothstep(.014,.048,abs(wheel-.143)));
      track=mix(track,asphalt,sealed);
      base=mix(base,mix(grass,track,inside),farm);
      street=mix(street,inside*mix(.18+.127*rut,1.,sealed),farm);
    }
`
