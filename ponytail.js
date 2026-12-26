import { fringe } from './fringe.js'
import { T, group, mesh } from './engine.js'

// A handful of overlapping locks form the silhouette, with fibres sampled
// along the grain from Haru's own portrait. Dimensions are in head space,
// 100 units from chin to crown. Keep the elastic fixed to the skull.
const { PI, sin, cos, exp, abs, hypot, min, max } = Math
const { clamp, smoothstep } = T.MathUtils
const tau = 2 * PI
const v3 = (...a) => new T.Vector3(...a)
const tie = [0, 77.6, 35.6]
const arc = [
  [0, 0, -3.2],
  [0.24, 1.1, 4.45],
  [0.68, -1.65, 11.48],
  [0.04, -10.1, 15.92],
  [-0.83, -26.96, 17.75],
  [-0.35, -43.17, 18.8],
  [0.74, -60.32, 19.62],
  [0.18, -76.28, 17.85],
  [-1.37, -88.83, 14.04],
  [-2.08, -94.15, 10.4],
]
const profile = [3.3, 4.8, 7.8, 9.84, 11.15, 10.86, 10.27, 8.74, 4.93, 0.1]
function along(values, r) {
  const q = clamp(r, 0, 0.999999) * (values.length - 1)
  const i = Math.floor(q),
    u = q - i
  const a = values[max(i - 1, 0)],
    b = values[i],
    c = values[i + 1],
    d = values[min(i + 2, values.length - 1)]
  return (
    b +
    0.5 *
      u *
      (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
  )
}

function tresses() {
  const pos = [],
    uv = [],
    shades = [],
    faces = []
  const right = [],
    lift = [],
    fan = [],
    curl = []
  const guide = new T.CatmullRomCurve3(
    arc.map((p) => v3(...p)),
    false,
    'catmullrom',
    0.53,
  )
  function lock(n, segments, rings, offset, start, span, size, fall) {
    const first = pos.length / 3
    const uPhase = n * 2.39996
    for (let j = 0; j <= rings; j++) {
      const q = j / rings
      const f = start + q * span
      const p = guide.getPoint(f)
      const v = guide.getTangent(f)
      const axis = v3(1, 0, 0)
      const cross = axis.clone().cross(v).normalize()
      axis.crossVectors(v, cross).normalize()
      const width = along(profile, f)
      const twist = uPhase + 0.427 * sin(f * 5.3 + n * 0.731) + 0.42 * f
      const taper = 1 - smoothstep(q, fall, 1)
      const ripple = 0.14 * sin(8 * f + n * 4.12) + 0.1 * sin(11 * f + 3 * n)
      const loose = offset * (0.09 + 0.91 * smoothstep(f, 0.083, 0.367))
      const side = cos(twist) * width * loose
      const depth = sin(twist) * width * loose * 0.764
      const radius = max(0.022, width * size * taper)
      const shade =
        (n ? 0.89 + 0.21 * sin(n * 33.29) : 0.89) *
        (0.69 + 0.31 * smoothstep(q, 0, 0.22))
      // Neither the elastic nor the fibres inside it should slide on a turn.
      const w = f * f * (1.3 - 0.3 * f) * smoothstep(f, 0.074, 0.17)
      const end = smoothstep(f, 0.46, 1)
      for (let i = 0; i < segments; i++) {
        const a = (tau * i) / segments
        const groove =
          1 + 0.034 * sin(7 * a + 4 * f) + 0.022 * sin(13 * a - 3 * f)
        const x = side + radius * cos(a) * groove
        const z = depth + radius * sin(a) * groove * (n ? 0.695 : 0.774)
        const point = p
          .clone()
          .addScaledVector(axis, x + ripple)
          .addScaledVector(cross, z)
        pos.push(...point.toArray())
        right.push(w * 34, 0, -1.42 * w)
        lift.push(0, w * (15 + 3 * sin(uPhase)), w * 34.9)
        // The free half trails the bend in the main lock on each footfall.
        curl.push(0, end * (1.9 + 0.65 * sin(uPhase)), end * 14)
        fan.push(
          3.34 * w * cos(twist),
          w * (1.3 * sin(twist) + 0.7),
          2.69 * w * sin(twist),
        )
        const reach = 31 + 24 * smoothstep(f, 0.12, 0.42)
        const u =
          1814 +
          reach * (n ? 0.356 * sin(n * 7.19) + 0.57 * cos(a) : cos(a)) +
          0.94 * sin(5 * f + uPhase)
        uv.push(u / 2172, 1 - (248 + f * 421) / 724)
        shades.push(shade, shade, shade)
        if (j) {
          const b = first + (j - 1) * segments + i,
            c = first + (j - 1) * segments + ((i + 1) % segments)
          faces.push(b, c, b + segments, c, c + segments, b + segments)
        }
      }
    }
  }
  lock(0, 32, 32, 0, 0, 0.966, 0.874, 0.84)
  for (let n = 1; n <= 12; n++)
    lock(
      n,
      11,
      27,
      0.641 + 0.122 * sin(3.3 * n),
      0.037,
      0.861 + 0.081 * (0.5 + 0.5 * cos(5.9 * n)),
      0.32 + 0.111 * cos(5.18 * n),
      0.739 + 0.1 * cos(1.22 * n),
    )
  for (let n = 13; n <= 30; n++)
    lock(
      n,
      5,
      20,
      1.039 + 0.108 * sin(n * 5.1),
      0.057,
      0.773 + 0.16 * (0.5 + 0.5 * cos(1.93 * n)),
      n % 4 ? 0.014 : 0.043,
      0.677 + 0.08 * sin(n),
    )
  const geo = new T.BufferGeometry()
  for (const [name, array, n] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['color', shades, 3],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(array, n))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  geo.morphTargetsRelative = true
  geo.morphAttributes.position = [right, lift, fan, curl].map(
    (a) => new T.Float32BufferAttribute(a, 3),
  )
  return geo
}
let hairShape
export function attachPonytail(parent, atlas, portrait) {
  const holder = group(parent, ...tie)
  holder.name = 'school-pony'
  const mat = new T.MeshPhongMaterial({
    map: atlas,
    vertexColors: true,
    shininess: 21,
    specular: 0x171415,
    side: T.DoubleSide,
  })
  const tail = mesh(holder, (hairShape ??= tresses()), mat, 0, 0, 0)
  tail.name = 'pony-locks'
  const near = parent.getObjectByName('portrait').levels[0].object
  const tips = mat.clone()
  tips.transparent = true
  tips.forceSinglePass = true
  tips.depthWrite = false
  const fringeMesh = mesh(
    near,
    fringe(portrait),
    tips,
    0,
    -1.12,
    0.02,
    0.01,
    0.01,
    0.01,
  )
  fringeMesh.name = 'fringe'
  fringeMesh.castShadow = false
  const band = new T.TorusGeometry(5.19, 1.084, 10, 36)
  const elastic = new T.MeshPhongMaterial({
    color: 0x1d294a,
    specular: 0x171b20,
    shininess: 19,
  })
  for (let i = 0; i < 2; i++) {
    const loop = mesh(
      holder,
      band,
      elastic,
      0,
      0.41 + i * 0.14,
      -0.52 + 1.46 * i,
    )
    loop.rotation.x = -0.28 + 0.121 * i
    loop.scale.x = 1.12
  }
  return hairMotion(tail)
}

// Damped angular response in head space. A change of direction leads at
// the knot. The ends lag, then settle. Reset on a cut or a map teleport.
export function hairMotion(tail, seat = false) {
  const front = tail.parent.parent.getObjectByName('fringe')
  const origin = v3(),
    forward = v3(),
    last = v3(),
    velocity = v3(),
    previous = v3()
  let swish = 0,
    rebound = 0,
    bend = 0,
    bendSpeed = 0,
    curl = 0,
    flutter = 0
  let at = -1,
    angle = 0,
    side = 0,
    sideSpeed = 0,
    lift = 0,
    liftSpeed = 0,
    spread = 0
  return (head, t) => {
    head.updateWorldMatrix(true, false)
    forward.set(0, 0, 1).transformDirection(head.matrixWorld)
    origin.setFromMatrixPosition(head.matrixWorld)
    const yaw = Math.atan2(forward.x, forward.z)
    const dt = t - at
    if (dt === 0) return
    const rot = Math.atan2(sin(yaw - angle), cos(yaw - angle))
    if (
      at < 0 ||
      dt < 0 ||
      dt > 0.225 ||
      origin.distanceToSquared(last) > 1.5 ||
      abs(rot) > 2.4
    ) {
      swish = rebound = side = sideSpeed = lift = liftSpeed = spread = 0
      bend = bendSpeed = curl = flutter = 0
      previous.set(0, 0, 0)
    } else {
      // The world samples hair before the next motion step, the portrait
      // after it. Use the actual span of the sampled head displacement.
      const run = seat ? 0 : (head.userData.runBounce ?? 0)
      const elapsed = (!seat && head.userData.runDelta) || dt
      velocity.subVectors(origin, last).multiplyScalar(1 / elapsed)
      const rate = clamp(rot / elapsed, -6.5, 6.5)
      const speed = hypot(velocity.x, velocity.z)
      const right =
        (velocity.x - previous.x) * cos(yaw) -
        (velocity.z - previous.z) * sin(yaw)
      const shock = clamp((velocity.y - previous.y) / elapsed, -13, 11)
      // Follow her actual push-off and landing, including changes of pace.
      // The short fringe settles before the free ends of the ponytail.
      const impulse = run * (head.userData.runRebound ?? 0)
      const roll = head.rotation.z
      const lean = clamp(
        -rate * 0.167 - roll * 1.88 - right * 0.198 + 0.018 * sin(2.02 * t),
        -0.99,
        0.99,
      )
      const airflow = seat ? 0.03 : min(0.54, 0.079 * speed ** 1.26)
      const out = clamp(
        airflow +
          forward.y * 1.64 +
          0.017 * shock * (1 - run) +
          0.12 * run + // Keep the returning tip clear of her sailor collar.
          0.041 * abs(rate) +
          0.014 * sin(t * 1.73),
        -0.14,
        0.95,
      )
      const steps = Math.ceil(elapsed * 120),
        h = elapsed / steps
      for (let i = 0; i < steps; i++) {
        rebound += h * (351 * (lean - swish) - 20.6 * rebound)
        swish += h * rebound
        sideSpeed += h * (98 * (lean - side) - 12.6 * sideSpeed)
        side += sideSpeed * h
        liftSpeed += h * (147 * (out - lift) - 14.95 * liftSpeed)
        lift += liftSpeed * h
        flutter += h * 34 * (impulse - flutter)
        bendSpeed += h * (624 * (impulse - bend) - 28 * bendSpeed)
        bend += h * bendSpeed
        curl += h * 18 * (bend - curl)
      }
      spread +=
        (min(0.92, abs(sideSpeed) * 0.071 + abs(liftSpeed) * 0.083 + airflow) -
          spread) *
        (1 - exp(-elapsed * 7))
      previous.copy(velocity)
    }
    at = t
    angle = yaw
    last.copy(origin)
    tail.morphTargetInfluences[0] = clamp(side, -1.13, 1.13)
    tail.morphTargetInfluences[1] = clamp(
      lift + 0.145 * bend,
      -0.13,
      seat ? 0.21 : 1,
    )
    tail.morphTargetInfluences[2] = spread
    tail.morphTargetInfluences[3] = clamp(curl, -0.85, 0.85)
    front.morphTargetInfluences[0] = clamp(swish + 0.105 * sin(4 * t), -1, 1)
    front.morphTargetInfluences[1] = clamp(
      lift * 0.62 + spread * 0.28 + 0.068 * sin(4.81 * t) + 0.19 * flutter,
      -0.095,
      0.83,
    )
  }
}
