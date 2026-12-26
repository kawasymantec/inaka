// Metres and seconds. +Z is forward and +X is the driver's left. Steering
// is measured at the front wheel, motion is integrated at the rear axle.
export const equipment = {
  tractor: {
    name: 'トラクター',
    task: '耕す',
    tool: 'ロータリー',
    tracks: 4,
    width: 1.84,
    reach: 1.96,
    front: 1.65,
    back: 2.58,
    half: 0.95,
    axle: 0.773,
    wheelbase: 1.667,
    work: 2.18,
    max: 3.44,
    pace: 2.04,
  },
  planter: {
    name: '田植機',
    task: '植える',
    tool: '植付部',
    tracks: 5,
    width: 1.65,
    reach: 1.65,
    front: 1.33,
    back: 1.74,
    half: 0.97,
    axle: 0.411,
    wheelbase: 1.153,
    work: 1.52,
    max: 2.69,
    pace: 1.39,
  },
  cultivator: {
    name: '小型耕うん機',
    task: '耕す',
    tool: '耕うん爪',
    tracks: 10,
    width: 0.74,
    reach: 0.4,
    front: 0.66,
    back: 1.97,
    half: 0.45,
    axle: 0,
    wheelbase: 0.61,
    work: 1.01,
    max: 1.42,
    pace: 0.96,
  },
}
export const width = 7.2,
  depth = 10.8,
  columns = 60,
  rows = 90,
  pitch = width / columns
const { sin, cos, abs, min, max, PI, floor, ceil, round } = Math
export const clamp = (x, a, b) => max(a, min(x, b))
export const lane = (unit, i) => width * (0.5 - (i + 0.5) / unit.tracks)
const cells = columns * rows
const bytes = ceil(cells / 8)
export const goal = 85

export function readFarmPlot(value) {
  if (!value || typeof value !== 'object') return null
  const { kind, barn, marks } = value
  if (
    !Number.isInteger(barn) ||
    barn < 0 ||
    barn > 3 ||
    typeof kind !== 'string' ||
    !Object.hasOwn(equipment, kind)
  )
    return null
  if (kind !== 'tractor' && (barn === 0 || barn === 3) !== (kind === 'planter'))
    return null
  if (
    typeof marks !== 'string' ||
    marks.length !== (bytes / 3) * 4 ||
    !/^[a-zA-Z0-9+/]+$/.test(marks)
  )
    return null
  return { kind, barn, marks }
}
export function pack(field, barn) {
  let data = ''
  for (let i = 0; i < cells; i += 8) {
    let bits = 0
    for (let j = 0; j < 8; j++) if (field.grid[i + j]) bits |= 1 << j
    data += String.fromCharCode(bits)
  }
  return { barn, kind: field.kind, marks: btoa(data) }
}
export function fieldState(kind, marks) {
  const grid = new Uint8Array(cells)
  let count = 0
  if (marks) {
    const data = atob(marks)
    for (let i = 0; i < cells; i++) {
      grid[i] = (data.charCodeAt(i >> 3) >> (i & 7)) & 1
      count += grid[i]
    }
  }
  return {
    kind,
    grid,
    count,
    edges: new Int8Array(equipment[kind].tracks).fill(-1),
    steady: 0,
    straight: 0,
    travel: 0,
    seconds: 0,
    bumps: 0,
    dirty: true,
  }
}
export const progress = (field) => floor((field.count * 100) / cells)

// The mark is made as the implement reaches the end of a pass, including
// the implement lift at the start of a three-point turn. A late lift scrapes
// the bank, an early lift leaves a bare strip. A second trip does not erase it.
export function endDistance(m) {
  const dir = cos(m.yaw) < 0 ? -1 : 1
  return depth / 2 - dir * cutter(m).v
}
export function liftMark(m, field) {
  if (!m.down || m.hit || abs(sin(m.yaw)) > 0.38) return
  const d = endDistance(m)
  if (d > 0.57) return
  const n = m.unit.tracks
  const i = floor((0.5 - cutter(m).u / width) * n)
  if (i < 0 || i >= n || field.edges[i] !== -1) return
  const stride = columns / n
  let done = 0
  for (let j = 0; j < rows; j++)
    for (let k = 0; k < stride; k++)
      done += field.grid[(j + 1) * columns - (i + 1) * stride + k]
  if (done < 0.68 * rows * stride) return
  field.edges[i] = round(100 * clamp(1.22 - abs(d + 0.075) / 0.52, 0, 1))
  return field.edges[i]
}
export function score(field) {
  const unit = equipment[field.kind]
  const coverage = progress(field)
  const optimum = (field.count * pitch * pitch) / (width / unit.tracks)
  const efficiency = round(100 * min(1, optimum / max(0.1, field.travel)))
  const alignment = round((100 * field.straight) / max(1, field.count))
  const pace = round((100 * field.steady) / max(1, field.count))
  const edge = round(
    field.edges.reduce((sum, x) => sum + max(x, 0), 0) / unit.tracks,
  )
  return {
    coverage,
    efficiency,
    alignment,
    edge,
    pace,
    seconds: ceil(field.seconds),
    quality: max(
      0,
      round(
        0.43 * coverage +
          0.14 * efficiency +
          0.14 * alignment +
          0.13 * pace +
          0.16 * edge,
      ) - min(12, field.bumps * 2),
    ),
  }
}

export const edgeU = 6.75,
  edgeV = 11.45
export function machineState(kind) {
  const unit = equipment[kind]
  return {
    kind,
    unit,
    u: lane(unit, 0),
    v: -depth / 2 + unit.reach - 0.53,
    yaw: 0,
    steer: 0,
    speed: 0,
    down: false,
    working: false,
    hit: false,
  }
}
export function cutter(m) {
  return {
    u: m.u - m.unit.reach * sin(m.yaw),
    v: m.v - m.unit.reach * cos(m.yaw),
  }
}
export function inside(m) {
  const { half, front, back } = m.unit
  const c = cos(m.yaw),
    s = sin(m.yaw)
  for (const end of [-back, front]) {
    if (
      abs(m.u + s * end) + abs(c) * half > edgeU ||
      abs(m.v + c * end) + abs(s) * half > edgeV
    )
      return false
  }
  return true
}
function apply(field, m, distance) {
  const { unit, yaw, speed } = m
  const { u, v } = cutter(m)
  const s = sin(yaw),
    c = cos(yaw)
  const across = unit.width * 0.5
  const along = 0.104 + distance * 0.5
  const x = across * abs(c) + along * abs(s)
  const z = across * abs(s) + along * abs(c)
  if (abs(u) > width * 0.5 + x || abs(v) > depth * 0.5 + z) return
  const l = max(0, floor((u + width / 2 - x) / pitch))
  const r = min(columns - 1, floor((u + width / 2 + x) / pitch))
  const a = max(0, floor((v + depth / 2 - z) / pitch))
  const b = min(rows - 1, floor((v + depth / 2 + z) / pitch))
  field.travel += distance
  const alignment = clamp(1 - abs(s) * 2.6, 0, 1)
  const pace =
    clamp((speed / unit.pace - 0.21) * 2.3, 0, 1) *
    clamp(1.2 - (speed - unit.pace) * 1.5, 0, 1)
  for (let j = a; j <= b; j++) {
    const dz = (j + 0.5) * pitch - depth / 2 - v
    for (let i = l; i <= r; i++) {
      const k = j * columns + i
      if (field.grid[k]) continue
      const dx = (i + 0.5) * pitch - width / 2 - u
      if (abs(dx * c - dz * s) > across || abs(dx * s + dz * c) > along)
        continue
      field.grid[k] = 1
      field.count++
      field.straight += alignment
      field.steady += pace
      field.dirty = true
    }
  }
}
const approach = (v, target, d) => v + clamp(target - v, -d, d)
export function drive(m, field, input, dt) {
  const { unit } = m
  const target =
    input.throttle *
    (input.throttle < 0
      ? unit.max * 0.58
      : !m.down || input.fast
        ? unit.max
        : unit.work)
  m.speed = approach(
    m.speed,
    target,
    dt * unit.max * (target * m.speed < 0 ? 1.8 : !target ? 1.4 : 0.89),
  )
  m.steer = approach(m.steer, input.turn * 0.74, dt * (input.turn ? 2.38 : 3.4))
  m.working = m.down && m.speed > 0.055
  const step = m.speed * dt
  if (!step) return
  const u = m.u,
    v = m.v,
    yaw = m.yaw
  const dy = (step * Math.tan(m.steer)) / unit.wheelbase
  const mid = yaw + dy * 0.5
  m.yaw += dy
  m.u += sin(mid) * step + (sin(m.yaw) - sin(yaw)) * unit.axle
  m.v += cos(mid) * step + (cos(m.yaw) - cos(yaw)) * unit.axle
  if (!inside(m)) {
    m.u = u
    m.v = v
    m.yaw = yaw
    if (!m.hit && abs(m.speed) > unit.work * 0.6) field.bumps++
    m.hit = true
    m.speed = 0
    m.working = false
    return
  }
  m.hit = false
  if (m.working) {
    apply(field, m, step)
    if (endDistance(m) < -0.75) liftMark(m, field)
  }
}
// Locate the least complete pass, preferring the side closest to the driver.
// The row guide never plants or turns the implement on by itself.
export function nextPass(m, field) {
  const { unit } = m
  let target,
    cost = Infinity
  for (let i = 0; i < unit.tracks; i++) {
    const u = lane(unit, i)
    const stride = columns / unit.tracks
    let done = 0
    for (let j = 0; j < rows; j++)
      for (let k = 0; k < stride; k++)
        done += field.grid[(j + 1) * columns - (i + 1) * stride + k]
    const score = done / (rows * stride) + abs(m.u - u) * 0.012
    if (score < cost) {
      cost = score
      target = u
    }
  }
  const back = m.v > 0
  return {
    u: target,
    v: (depth * 0.5 + 0.53 - unit.reach) * (back ? 1 : -1),
    yaw: back ? PI : 0,
  }
}
