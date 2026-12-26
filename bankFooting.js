// Index only stones big enough to stand on. A foot normally asks about one
// or two stones, regardless of how many kilometres of bank are in the world.
const cells = new Map()
const key = (i, j) => i * 4096 + j
const { floor, abs, max, sin, cos, tan } = Math

function insert(rock, halfX, halfZ) {
  const { x, z } = rock
  rock.halfX = halfX
  rock.halfZ = halfZ
  for (let i = floor((x - halfX) / 2); i <= floor((x + halfX) / 2); i++)
    for (let j = floor((z - halfZ) / 2); j <= floor((z + halfZ) / 2); j++) {
      const cell = key(i, j)
      let list = cells.get(cell)
      if (!list) cells.set(cell, (list = []))
      list.push(rock)
    }
}

// Individually modelled boulders use a bevelled approximation. Dimensions
// are radii, angles in radians in the same YXZ order as the rendered stone.
export function registerStone(
  x,
  y,
  z,
  w,
  h,
  d,
  angle = 0,
  tiltX = 0,
  tiltZ = 0,
  round = 0.35,
) {
  const c = cos(angle),
    s = sin(angle)
  const sx = tan(tiltZ) / cos(tiltX),
    sz = -tan(tiltX)
  insert(
    { x, y, z, w, h, d, c, s, sx, sz, round },
    abs(w * c) + abs(d * s),
    abs(w * s) + abs(d * c),
  )
}

function cap(r, x, z) {
  const u = r.c * x - r.s * z,
    v = r.s * x + r.c * z
  const a = abs(u / r.w),
    b = abs(v / r.d)
  const radius = max(a, b, (0.695 + 0.066 * r.round) * (a + b))
  if (radius > 1) return -Infinity
  const edge = max(0, 1 - (1 - radius) / (0.28 + 0.52 * r.round))
  return r.y + r.sx * u + r.sz * v + r.h * (0.94 - 0.68 * edge * edge)
}

// Keep just a reference to each instance. No additional vertex buffers for
// the stonework and no frame allocations, even when both feet are sampled.
export function registerBankStone(batch, i) {
  const m = batch.instanceMatrix.array,
    a = 16 * i
  const span = (j) =>
    1.23 * (abs(m[a + j]) + abs(m[a + j + 4]) + abs(m[a + j + 8]))
  insert({ x: m[a + 12], z: m[a + 14], batch, i }, span(0), span(2))
}

const p = new Float32Array(24 * 3)
function stoneSurface(batch, i, x, z) {
  const m = batch.instanceMatrix.array,
    k = i * 16
  const { attributes, index } = batch.geometry
  const v = attributes.position.array,
    chip = attributes.chip.array,
    info = attributes.mineral.array
  const seed = info[3 * i + 1],
    roll = info[3 * i + 2]
  // Match the weathered corners in riverStone's vertex shader before
  // projecting onto the visible facets. Local offsets preserve precision.
  for (let n = 0; n < 24; n++) {
    const j = n * 3,
      a = chip[n * 2],
      b = chip[n * 2 + 1],
      h = v[j + 1]
    const taper = 1 - abs(h) * roll * 0.246
    const X = v[j] * (taper + 0.097 * a * seed) + 0.063 * h * seed
    const Y = h + 0.071 * a * seed + 0.092 * v[j] * b
    const Z = v[j + 2] * (taper + 0.097 * b * seed) + 0.063 * h * b
    p[j] = m[k] * X + m[k + 4] * Y + m[k + 8] * Z
    p[j + 1] = m[k + 1] * X + m[k + 5] * Y + m[k + 9] * Z
    p[j + 2] = m[k + 2] * X + m[k + 6] * Y + m[k + 10] * Z
  }
  const faces = index.array
  let top = -Infinity
  for (let j = 0; j < faces.length; j += 3) {
    const a = faces[j] * 3,
      b = faces[j + 1] * 3,
      c = faces[j + 2] * 3
    const dx = x - p[a],
      dz = z - p[a + 2]
    const ux = p[b] - p[a],
      uz = p[b + 2] - p[a + 2]
    const vx = p[c] - p[a],
      vz = p[c + 2] - p[a + 2]
    const area = ux * vz - uz * vx
    if (area >= 0) continue
    const u = dx * vz - dz * vx,
      v = ux * dz - uz * dx
    if (u <= 0 && v <= 0 && u + v >= area) {
      top = max(
        top,
        p[a + 1] +
          ((p[b + 1] - p[a + 1]) * u + (p[c + 1] - p[a + 1]) * v) / area,
      )
    }
  }
  return m[k + 13] + top
}

export function stoneTop(x, z) {
  const list = cells.get(key(floor(x / 2), floor(z / 2)))
  let y = -Infinity
  if (list)
    for (const rock of list) {
      const dx = x - rock.x,
        dz = z - rock.z
      if (abs(dx) > rock.halfX || abs(dz) > rock.halfZ) continue
      y = max(
        y,
        rock.batch
          ? stoneSurface(rock.batch, rock.i, dx, dz)
          : cap(rock, dx, dz),
      )
    }
  return y
}
