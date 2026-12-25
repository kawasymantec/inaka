// The valley is in metres. A barn swallow spans about 33 cm and a
// white-tailed skimmer about 84 mm with the wings extended.
import { T, scene, camera, ground } from './engine.js'

const { sin, cos, atan2, PI, min, max, abs } = Math
const tau = 2 * PI
const clamp = (x, l = 0, h = 1) => min(h, max(l, x))
const smooth = (a, b, x) => {
  const u = clamp((x - a) / (b - a))
  return u * u * (3 - 2 * u)
}
const sides = [-1, 1]

// Tiny articulated silhouettes. Rings describe the body from bill to rump,
// strips the two edges of each wing. Keep the two tail streamers separate.
function model() {
  const points = [],
    indices = [],
    paint = []
  const vertex = (x, y, z, c, joint = 0, alpha = 1) => {
    const i = points.length
    points.push({ x, y, z, joint })
    const col = new T.Color(c)
    paint.push(col.r, col.g, col.b, alpha)
    return i
  }
  function skin(rings, n = 7) {
    let last
    for (const [z, w, h, y, top, ventral = top] of rings) {
      const row = []
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n
        row.push(
          vertex(sin(a) * w, y + cos(a) * h, z, cos(a) < -0.08 ? ventral : top),
        )
      }
      if (last)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          indices.push(last[i], last[j], row[i], row[i], last[j], row[j])
        }
      last = row
    }
  }
  function strip(rows, joint, alpha = 1) {
    for (const s of sides) {
      let last
      for (const [x, lead, back, y, tint, opacity = alpha] of rows) {
        const a = vertex(s * x, y, lead, tint, joint, opacity)
        const b = vertex(s * x, y, back, tint, joint, opacity)
        if (last !== undefined) indices.push(last, a, b, last, b, last + 1)
        last = a
      }
    }
  }
  return { points, indices, paint, skin, strip }
}
function swallow() {
  const b = model()
  const blue = 0x202e3e,
    buff = 0xe4ded1,
    ink = 0x161c25,
    russet = 0x943f28
  b.skin(
    [
      [-0.074, 0.001, 0.001, 0.006, ink],
      [-0.062, 0.008, 0.005, 0.006, ink],
      [-0.055, 0.011, 0.011, 0.006, blue, russet],
      [-0.044, 0.014, 0.013, 0.006, blue, russet],
      [-0.032, 0.015, 0.015, 0.001, ink],
      [-0.016, 0.018, 0.017, 0, blue, buff],
      [0.006, 0.016, 0.014, 0, blue, buff],
      [0.029, 0.011, 0.009, 0.001, blue, buff],
      [0.043, 0.005, 0.003, 0.002, ink],
    ],
    9,
  )
  b.strip(
    [
      [0.006, -0.034, 0.024, 0.004, blue],
      [0.043, -0.042, 0.021, 0.012, blue],
      [0.076, -0.044, 0.012, 0.013, 0x1c2837],
      [0.094, -0.038, 0.017, 0.011, 0x222b3b],
      [0.116, -0.026, 0.018, 0.009, 0x222a37],
      [0.138, -0.011, 0.019, 0.006, 0x1c242f],
      [0.15, 0.001, 0.019, 0.004, ink],
      [0.162, 0.014, 0.021, 0.001, 0x121923],
      [0.167, 0.022, 0.024, 0, ink],
    ],
    1,
  )
  b.strip(
    [
      [0, 0.029, 0.061, 0.001, ink],
      [0.011, 0.032, 0.068, 0, blue],
      [0.029, 0.061, 0.098, 0, ink],
      [0.035, 0.101, 0.115, 0.001, ink],
    ],
    2,
  )
  return b
}

function skimmer() {
  const b = model(),
    w = model()
  // Powder blue abdomen, dark terminal segments and a pair of green eyes.
  b.skin(
    [
      [-0.017, 0.001, 0.001, 0, 0x314749],
      [-0.015, 0.004, 0.003, 0.001, 0x497f79],
      [-0.012, 0.0046, 0.0039, 0.001, 0x436d61],
      [-0.01, 0.003, 0.003, 0, 0x172727],
      [-0.005, 0.0046, 0.0044, 0, 0x384443],
      [0.001, 0.0034, 0.0034, 0, 0x829caa],
      [0.008, 0.0026, 0.0028, 0, 0x90bfd1],
      [0.024, 0.002, 0.0021, 0, 0x7baabb],
      [0.026, 0.002, 0.002, 0, 0x2d4049],
      [0.034, 0.0016, 0.0014, -0.001, 0x15232b],
      [0.036, 0.0003, 0.0003, -0.001, 0x101516],
    ],
    6,
  )
  for (const i of [0, 1]) {
    const joint = 3 + i,
      offset = i ? 0.0086 : -0.0016
    const wing = (x, z, b, y, alpha) => [
      x,
      z + offset,
      b + offset,
      y,
      0xbdd3d5,
      alpha,
    ]
    const membrane = [
      wing(0.002, -0.005, -0.003, 0.003, 0.43),
      wing(0.013, -0.009, i ? 0.003 : -0.001, 0.0033, 0.28),
      wing(0.032, i ? -0.005 : -0.011, i ? 0.004 : -0.004, 0.002, 0.34),
      wing(0.04, i ? -0.001 : -0.009, i ? 0.003 : -0.006, 0.001, 0.37),
      wing(0.042, i ? 0.002 : -0.007, i ? 0.0024 : -0.0068, 0, 0.24),
    ]
    w.strip(membrane, joint)
    // A thin leading vein and the dark pterostigma near each wingtip.
    w.strip(
      membrane.map(([x, z, , y]) => [x, z, z + 0.00041, y, 0x372d22]),
      joint,
      0.59,
    )
    const z = i ? -0.003 : -0.01
    b.strip(
      [
        [0.032, z + offset, z + offset + 0.0013, 0.002, 0x1d3132],
        [0.038, z + offset + 0.001, z + offset + 0.002, 0.0016, 0x182626],
      ],
      joint,
    )
  }
  return [b, w]
}

// A small fixed vertex budget for each of three draws (birds, skimmers
// and their translucent membranes). Update only the visible prefix. No
// per-frame meshes, geometry allocations, texture fetches or audio sources.
function batch(rig, capacity, { detail = false, membrane = false } = {}) {
  const { points, indices, paint } = rig
  const geometry = new T.BufferGeometry()
  const position = new T.BufferAttribute(
    new Float32Array(capacity * points.length * 3),
    3,
  )
  position.setUsage(T.DynamicDrawUsage)
  const color = new Float32Array(capacity * paint.length)
  const index = new Uint16Array(capacity * indices.length)
  for (let i = 0; i < capacity; i++) {
    color.set(paint, i * paint.length)
    for (let j = 0; j < indices.length; j++)
      index[i * indices.length + j] = indices[j] + i * points.length
  }
  geometry.setAttribute('color', new T.BufferAttribute(color, 4))
  geometry.setAttribute('position', position)
  geometry.setIndex(new T.BufferAttribute(index, 1))
  const options = {
    side: T.DoubleSide,
    transparent: true,
    depthWrite: !membrane,
    vertexColors: true,
  }
  const material = membrane
    ? new T.MeshBasicMaterial(options)
    : new T.MeshLambertMaterial({ ...options, flatShading: true })
  material.forceSinglePass = true
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = membrane ? 3 : 2
  if (detail) mesh.layers.set(1)
  scene.add(mesh)
  let count = 0
  function draw() {
    const at = count++ * points.length
    for (let j = 0; j < points.length; j++) {
      let { x, y, z, joint } = points[j]
      if (joint === 1) {
        const s = x < 0 ? -1 : 1
        const span = max(0, abs(x) - 0.012)
        const wrist = max(0, span - 0.065),
          elbow = span - wrist
        x = s * (0.012 + elbow * ca + wrist * cb)
        y += elbow * sa + wrist * sb
        z += wrist * sweep
      } else if (joint === 2) {
        x *= spread
        y -= max(0, z - 0.036) * trim
      } else if (joint > 2) {
        const a = joint === 3 ? sa : sb
        y += a * abs(x)
        x *= joint === 3 ? ca : cb
      }
      position.setXYZ(
        at + j,
        origin.x + x * right.x + y * up.x - z * forward.x,
        origin.y + x * right.y + y * up.y - z * forward.y,
        origin.z + x * right.z + y * up.z - z * forward.z,
      )
    }
  }
  function commit(opacity) {
    mesh.visible = count > 0 && opacity > 0.01
    if (mesh.visible) {
      material.opacity = opacity
      geometry.setDrawRange(0, count * indices.length)
      position.clearUpdateRanges()
      position.addUpdateRange(0, count * points.length * 3)
      position.needsUpdate = true
    }
    count = 0
  }
  return { draw, commit }
}

const vector = () => new T.Vector3()
const origin = vector(),
  forward = vector(),
  up = vector(),
  right = vector()
const before = vector(),
  after = vector()
let ca, sa, cb, sb, sweep, spread, trim
function frame(bank, a, b) {
  right.set(-forward.z, 0, forward.x).normalize().applyAxisAngle(forward, bank)
  up.crossVectors(right, forward)
  ca = cos(a)
  sa = sin(a)
  cb = cos(b)
  sb = sin(b)
}

// Closed routes go from overhead wires and trees to open reaches of the
// river and back. The last coordinate is height above the local terrain.
const flights = [
  [
    [89, 70, 3.9],
    [86.3, 64, 2.95],
    [82.5, 52, 4.8],
    [79, 39, 6.2],
    [76.3, 31, 4.63],
    [72, 26.2, 3.54],
    [65.9, 24.2, 1.19],
    [54.5, 28, 1.67],
    [44.2, 33.7, 4.1],
    [46, 38, 9.2],
    [60, 44, 11.3],
    [77, 54, 12.5],
    [95, 68, 11.8],
    [100, 79, 8.9],
    [96.5, 82, 5.72],
  ],
  [
    [99, 9, 2.4],
    [91, 13, 1.82],
    [79, 20, 4.47],
    [70, 24.35, 3.23],
    [63, 26, 1.12],
    [57, 27, 1.35],
    [47, 23, 7.8],
    [53, 13, 10.1],
    [69, 8, 6.87],
    [84, -4, 9.42],
    [97, -15, 10.3],
    [106, -9, 5.02],
    [105, 2, 3.9],
  ],
  [
    [57.1, 188, 2.38],
    [57.1, 182, 1.47],
    [62, 162, 1.28],
    [65.4, 138, 3.08],
    [68, 131, 6.87],
    [72, 133, 9.74],
    [71, 143, 11.6],
    [65, 158, 10.84],
    [59.7, 184, 6.372],
    [55.3, 196, 4.04],
    [51, 209, 1.32],
    [47, 222, 2.85],
    [42, 227, 5.67],
    [39, 221, 8],
    [46, 210, 11.26],
    [54, 198, 5.1],
  ],
  [
    [48.6, 248, 3.4],
    [46, 253, 1.524],
    [44, 263, 1.84],
    [38, 274, 1.337],
    [23, 282, 2.2],
    [15, 283, 5.2],
    [14.7, 277, 7.11],
    [26, 272, 10.523],
    [38, 263, 9.2],
    [41, 249, 7.32],
    [44, 243, 6],
  ],
  [
    [91, -48, 3.6],
    [86.5, -64, 1.56],
    [88, -84, 3.3],
    [86, -105, 1.04],
    [74, -119, 5.371],
    [66, -110, 8.412],
    [76, -87, 10.35],
    [85, -59, 9.2],
    [83, -46, 7.8],
    [88, -42, 6.27],
  ],
  [
    [-27, -195, 3.52],
    [-39, -207, 2.338],
    [-55, -220, 2.13],
    [-61, -216, 5.64],
    [-53, -203, 7.28],
    [-57, -188, 3.24],
    [-34, -192, 3.06],
    [-20, -196, 2.91],
    [-7, -207, 3.58],
    [-12, -214, 5.88],
    [-20, -208, 5.21],
  ],
  [
    [-198, -364, 2.26],
    [-188, -358, 1.716],
    [-175, -343, 2.43],
    [-181, -331, 6.928],
    [-207, -349, 2.71],
    [-213, -365, 0.964],
    [-211, -380, 2.74],
    [-202, -381, 3.136],
  ],
  [
    [-224, -553, 2.32],
    [-221, -564, 4.82],
    [-225, -580, 10.228],
    [-240, -577, 13.42],
    [-257, -567, 11.628],
    [-251, -552, 4.136],
    [-239, -543, 1.63],
    [-226, -539, 1.7],
    [-221, -544, 3.47],
  ],
  [
    [-350, -846, 1.462],
    [-348, -835, 1.512],
    [-343, -835, 2.62],
    [-334, -846, 3.5],
    [-327, -863, 7.57],
    [-339, -861, 2.13],
    [-353, -867, 3.27],
    [-360, -861, 5.12],
  ],
  [
    [-385, -991, 2.36],
    [-392, -1001, 1.52],
    [-401, -998, 4.7],
    [-396, -979, 4.76],
    [-391, -970, 3.59],
    [-377, -979, 1.58],
    [-372, -991, 6.34],
    [-377, -995, 5.33],
  ],
  [
    [-386, -1151, 1.798],
    [-378, -1165, 2.412],
    [-383, -1172, 3.65],
    [-393, -1163, 5.04],
    [-400, -1148, 4.9],
    [-391, -1124, 2.3],
    [-381, -1126, 2.71],
    [-379, -1136, 3.62],
  ],
]
function flight(points, i) {
  const curve = new T.CatmullRomCurve3(
    points.map(([x, z, h]) => new T.Vector3(x, ground(x, z) + h, z)),
    true,
  )
  const box = new T.Box3().setFromPoints(curve.points).expandByScalar(68)
  // Plan airspeed once. Slow before a tight bend, limit lateral load
  // through it, then build speed again on the way out.
  curve.arcLengthDivisions = 512
  const length = curve.getLength(),
    n = Math.ceil(length / 0.53),
    step = length / n
  const pace = 8.19 + 1.28 * cos(i * 4.43)
  const times = new Float32Array(n + 1),
    speed = new Float32Array(n)
  for (let j = 0; j < n; j++) {
    curve.getPointAt(j / n, origin)
    curve
      .getPointAt(((j + n - 1) % n) / n, before)
      .sub(origin)
      .normalize()
    curve
      .getPointAt(((j + 1) % n) / n, after)
      .sub(origin)
      .normalize()
    const bend = before.add(after).length() / step
    speed[j] = min(pace - 0.98 * after.y, Math.sqrt(14.7 / max(0.01, bend)))
  }
  for (const sign of sides) {
    for (let j = 0; j < 2 * n; j++) {
      const here = (2 * n + j * sign) % n,
        prev = (here - sign + n) % n
      speed[here] = min(speed[here], Math.sqrt(speed[prev] ** 2 + 11 * step))
    }
  }
  for (let j = 0; j < n; j++)
    times[j + 1] = times[j] + (2 * step) / (speed[j] + speed[(j + 1) % n])
  return { curve, length, box, phase: i * 2.718, times, n }
}
function swoop(b, t, p) {
  const { curve, length, phase, times, n } = b
  if (!b.box.containsPoint(p)) return false
  const clock =
    (t +
      phase +
      0.084 * sin(1.31 * t + phase) +
      0.027 * sin(2.68 * t + phase)) %
    times[n]
  let j = 0,
    end = n
  while (end - j > 1) {
    const m = (end + j) >> 1
    if (times[m] <= clock) j = m
    else end = m
  }
  const dt = times[end] - times[j]
  const u = (j + (clock - times[j]) / dt) / n
  curve.getPointAt(u, origin)
  if (origin.distanceToSquared(p) > 62 ** 2) return false
  const delta = 1.132 / length
  curve
    .getPointAt((u + 1 - delta) % 1, before)
    .sub(origin)
    .negate()
    .normalize()
  curve
    .getPointAt((u + delta) % 1, after)
    .sub(origin)
    .normalize()
  forward.addVectors(before, after).normalize()
  right.set(-forward.z, 0, forward.x).normalize()
  // Bank into the turn. A shallow glide gives way to a short burst of
  // quick strokes during climb-out. The wrist trails the shoulder.
  const speed =
    (length / (n * dt)) *
    (1 + 0.11 * cos(1.31 * t + phase) + 0.072 * cos(2.68 * t + phase))
  const bank = clamp(
    atan2((after.dot(right) - before.dot(right)) * speed ** 2, 1.132 * 9.81),
    -1.19,
    1.19,
  )
  const beat = tau * (t * 6.49 + 0.138 * sin(t * 2.87 + phase)) + phase
  const power = smooth(
    -0.27,
    0.54,
    cos(3.017 * t + phase) + forward.y * 2.42 + 0.43 * abs(bank),
  )
  const shoulder = 0.026 + power * 0.836 * sin(beat)
  const wrist =
    -0.058 + power * (0.97 * sin(beat - 0.57) - 0.351 * max(0, cos(beat)))
  // Vary each pass even on a familiar hunting circuit. Give a passer-by
  // a little more room on the low sweeps through the fields.
  const near = 1 - smooth(1, 5, origin.distanceTo(p))
  origin.y +=
    0.152 * sin(0.91 * t + phase) -
    0.009 * power * sin(beat - 0.15) +
    near * 1.086
  sweep = power * 0.217 * (1 + cos(beat))
  spread = 0.823 + abs(bank) * 0.54 + power * 0.116
  trim = forward.y * 0.227 + power * 0.061 * sin(beat - 0.78)
  frame(bank, shoulder, wrist)
  return true
}

// Small hunting territories at reed beds, the footbridge by the mill,
// hydrangeas along the kiln trail and the edges of mapped rice paddies.
const pools = [
  [81.26, 65.37, 1.03, 0.756],
  [95.97, 73.72, 1.34, 0.69],
  [70.18, 24.49, 0.228, 0.725],
  [85.61, 17.36, 0.54, 0.92],
  [43.81, 29.41, 0.47, 0.53],
  [66.75, 119.44, 0.41, 1.046],
  [55.1, 192.27, 0.33, 0.85],
  [49.84, 191.36, 0.937, 0.62],
  [51.9, 205.78, 0.241, 0.86],
  [44.72, 248.59, 0.61, 0.47],
  [11.79, 256.56, 1.086, 0.476],
  [4.29, 237.56, 0.973, 0.71],
  [86.38, 208.54, 1.315, 1.05],
  [82.41, -79.688, 0.97, 0.62],
  [-36.1, -202.91, 1.221, 0.72],
  [-191.1, -375.29, 1.27, 0.817],
  [-208.29, -375.805, 0.332, 0.82],
  [-227.91, -546.6, 1.017, 0.84],
  [-229.57, -603.86, 1.11, 0.94],
  [-301.312, -747.31, 0.962, 0.984],
  [-334.837, -850.67, 1.27, 1.17],
  [-385.8, -993.1, 1.25, 0.817],
  [-394.29, -1139.77, 1.268, 0.71],
]
function hover([x, z, h, r], i, t, p) {
  if ((p.x - x) ** 2 + (p.z - z) ** 2 > 17 ** 2) return false
  const s = 1.879 * i
  // Hold a station, turn the head into a dart, then brake and hover.
  // Variable pauses keep the insects from moving in synchrony.
  const q = t * (0.498 + 0.046 * cos(s)) + s + 0.083 * sin(1.49 * t + s)
  const cycle = Math.floor(q),
    u = q - cycle
  const v = smooth(0.11, 0.54 + 0.091 * cos(cycle * 4.8 + s), u)
  const turn = smooth(0.016, 0.229, u)
  const a = s + cycle * 2.687
  const dx = cos(a + 2.687) - cos(a),
    dz = sin(a + 2.687) - sin(a)
  const yaw = atan2(-dx, -dz) + 2.687 * (1 - turn) + 0.132 * sin(t * 4.11 + s)
  const dart = 4 * v * (1 - v)
  const dx0 = (cos(a) + dx * v) * r + 0.029 * sin(t * 5.137 + s)
  const dz0 = (sin(a) + dz * v) * r * 0.739 + 0.034 * sin(t * 4.386 + s)
  const y =
    h + 0.027 * sin(5.77 * t + s) + 0.061 * sin(q * 2.549) + 0.132 * dart
  origin.set(x + dx0, ground(x + dx0, z + dz0) + y, z + dz0)
  const near = 1 - smooth(0.62, 2.22, origin.distanceTo(p))
  if (near) {
    origin.x += near * 0.357 * sin(s)
    origin.y += near * 0.853
    origin.z += near * 0.29 * cos(s)
  }
  if (origin.distanceToSquared(camera.position) < 0.12) return false
  forward
    .set(
      -sin(yaw),
      0.043 * sin(t * 3.9 + s) + 0.18 * dart * (2 * v - 1),
      -cos(yaw),
    )
    .normalize()
  // The two wing pairs beat out of phase even when the abdomen hangs still.
  const beat = tau * (t * (34.91 + 1.59 * cos(s)) + 0.21 * sin(4 * t + s))
  frame(
    0.292 * dart * sin(a) + 0.036 * sin(6.22 * t + s),
    0.51 * sin(beat),
    0.47 * sin(beat + 1.74),
  )
  return true
}

let routes, birds, insects, wings
export function fauna(t, night, p) {
  if (!routes) {
    routes = flights.map(flight)
    birds = batch(swallow(), routes.length)
    const [thorax, membrane] = skimmer()
    insects = batch(thorax, pools.length, { detail: true })
    wings = batch(membrane, pools.length, { detail: true, membrane: true })
  }
  const day = 1 - smooth(0.41, 0.815, night),
    light = 1 - smooth(0.159, 0.495, night)
  if (day) for (const bird of routes) if (swoop(bird, t, p)) birds.draw()
  if (light)
    for (let i = 0; i < pools.length; i++) {
      if (!hover(pools[i], i, t, p)) continue
      insects.draw()
      wings.draw()
    }
  birds.commit(day)
  insects.commit(light)
  wings.commit(light)
}
