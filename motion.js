// Haru's skeleton is measured in the original character sheet units.
// Foot contacts and root motion live in metres, in the same space as the road.
import { T, ball, group, cyl, bake, shadow } from './engine.js'
import { footLevel as footing, fordDepth } from './wading.js'
const { min, max, hypot, sin, cos, abs, PI, atan2, acos, exp, sqrt } = Math
const clamp = (x, a = 0, b = 1) => min(b, max(a, x))
const lerp = (a, b, t) => a + (b - a) * t
const damp = (a, b, n, dt) => lerp(a, b, 1 - exp(-dt * n))
const angle = (a) => atan2(sin(a), cos(a))
function smooth(i, j, x) {
  const t = clamp((x - i) / (j - i))
  return t * t * (3 - 2 * t)
}
const windowed = (a, b, c, d, x) => smooth(a, b, x) * (1 - smooth(c, d, x))
const sides = [-1, 1]
const Y = new T.Vector3(0, 1, 0)
const footAngle = new T.Euler(),
  orientation = new T.Quaternion()
const walkStep = 0.506,
  runStep = 0.741
export const walkingSpeed = 1.23,
  runningSpeed = 2.69,
  teaSpeed = 3.38
const jumpStart = 0.188,
  airTime = 0.402,
  jumpEnd = jumpStart + airTime
const releaseAt = 0.309
export function createMotion(actor) {
  const {
    g,
    pivot,
    head,
    trunk,
    legs,
    knees,
    feet,
    arms,
    elbows,
    hands,
    apron,
    knot,
    shade,
  } = actor
  const scale = pivot.scale.y,
    L = 150 * scale,
    M = 140 * scale
  const p = g.position
  // These objects follow the palms, including shoulder and forearm rotation.
  // Small contact shadows stay under the planted shoe, even if the hip
  // swings or the character is standing in shade on a steep street.
  const prints = sides.map(() => {
    const pad = group(g)
    const patch = shadow(pad, 0.263, 0.389, 0, -0.031)
    patch.position.y = 0
    patch.layers.set(1)
    return pad
  })
  const palm = group(hands[1], -9, -30, -6)
  const rock = ball(palm, 0x5a5952, -5, -2, -11, 22, 19, 24)
  const flask = group(trunk)
  cyl(flask, 0xb87329, 0, 9, 0, 14, 62)
  cyl(flask, 0xe2cf92, 0, 8, 0, 14.5, 35)
  cyl(flask, 0xbb8947, 0, 45, 0, 7, 13, 14)
  cyl(flask, 0xd8dccb, 0, 55, 0, 8, 9)
  bake(flask)
  flask.visible = rock.visible = false
  const contacts = sides.map((side) => ({
    side,
    x: p.x,
    z: p.z,
    yaw: 0,
    tilt: 0,
    roll: 0,
    age: 1,
    flight: 0,
    up: 0,
  }))
  const attr = apron.geometry.attributes.position,
    source = attr.array.slice()
  let next = 0,
    prevPeriod = 0,
    wait = 0,
    stride = 0,
    run = 0,
    hipAngle = 0,
    lat = 0,
    weight = 0,
    height = 0.703
  let vx = 0,
    vz = 0,
    v = 0,
    heading = 0,
    turn = 0,
    turnRate = 0,
    clock = 0,
    still = 0
  let jump = 10,
    cast = 10,
    aim = 0,
    hold = 0,
    gesture = '',
    actionTime = 10,
    actionWeight = 0
  let lastX = NaN,
    lastZ = NaN,
    lastHeight = 0,
    lean = 0,
    look = 0,
    gaze = 0,
    apronSwing = 0
  let stepSound = false,
    impact = 0,
    shove = 0,
    sideHit = 1
  let wading = 0,
    lifting = 0,
    carrying = 0,
    withBoard = false
  let mount = 0,
    mountSide = 1,
    reachDoor = 0
  const events = { step: false, stone: false, landing: false, takeoff: false }
  function place(f, forward = 0) {
    const h = g.rotation.y
    f.x = p.x + f.side * 0.095 * cos(h) - sin(h) * forward
    f.z = p.z - f.side * 0.095 * sin(h) - cos(h) * forward
    f.yaw = h - f.side * 0.066
    f.flight = f.up = f.tilt = 0
    f.age = 1
  }
  function reset() {
    heading = g.rotation.y
    for (const f of contacts) place(f, 0.012 * f.side)
    lastX = p.x
    lastZ = p.z
    lastHeight = footing(p.x, p.z)
    stepSound = false
    prevPeriod =
      wait =
      stride =
      run =
      lat =
      weight =
      vx =
      vz =
      v =
      turn =
      turnRate =
      still =
      lean =
      look =
      gaze =
        0
    jump = cast = actionTime = 10
    wading = lifting = mount = reachDoor = actionWeight = impact = shove = 0
    height = 0.703
    hipAngle = 0
    gesture = ''
    next = 0
  }
  // Rotate with smaller adjusting steps. Stop before changing direction on
  // a tight U-turn. Keep some weight moving through a shallow bend.
  function move(dt, x, z, stumble, advance) {
    if (!(hypot(p.x - lastX, p.z - lastZ) < 1)) reset()
    const input = hypot(x, z)
    if (input > 0.04) {
      heading = atan2(-x, -z)
      still = 0
    } else still += dt
    if (cast < 0.48) heading = aim
    const delta = angle(heading - g.rotation.y)
    const rate = clamp(delta * 12, -6.4, 6.4)
    turnRate = damp(turnRate, rate, 20, dt)
    let step = clamp(turnRate * dt, -abs(delta), abs(delta))
    if (step * delta < 0) step = 0
    g.rotation.y += step
    turn = damp(turn, step / dt, 8, dt)
    const factor =
      (1 - smooth(0.47, 2.41, abs(delta)) * 0.914) *
      (1 - 0.47 * windowed(0, 0.074, 0.31, 0.51, cast))
    const acc = input > 0.04 ? 17 : 22
    vx = damp(vx, x * factor, acc, dt)
    vz = damp(vz, z * factor, acc, dt)
    if (input < 0.04 && hypot(vx, vz) < 0.017) vx = vz = 0
    if (vx || vz) advance(vx * dt, vz * dt)
    if (stumble > 0.12) {
      vx *= 0.52
      vz *= 0.52
    }
  }
  function jumpNow() {
    if (jump < jumpEnd + 0.27 || cast < 0.4 || mount) return
    jump = 0
  }
  function throwNow(direction) {
    if (cast < 0.8 || mount) return false
    cast = 0
    aim = direction
    heading = direction
    return true
  }
  function act(name, target) {
    gesture = name
    actionTime = 0
    actionWeight = 0
    if (target) heading = atan2(p.x - target.x, p.z - target.z)
  }
  function board(amount, side, hand) {
    mount = amount
    mountSide = side
    reachDoor = hand
  }
  function launch(f, duration, span, adjust) {
    f.startX = f.x
    f.startZ = f.z
    f.startYaw = f.yaw
    f.time = 0
    f.flight = duration
    f.span = span
    f.adjust = adjust
    f.fromTilt = f.tilt
    f.clearance = adjust ? 0.035 : 0.053 + run * 0.106 + wading * 0.086
  }
  function feetPlan(dt, h, dx, dz, moving, speed, air, landing) {
    const pace = smooth(1.38, 2.65, speed)
    const period = clamp(
      lerp(walkStep, runStep, pace) / max(0.18, speed),
      0.232,
      0.468,
    )
    const duration = period * lerp(0.81, 1.093, pace)
    // Retiming the unfinished arc prevents a long lunge at the first dash.
    if (prevPeriod && period < prevPeriod && speed > 1.04) {
      const ratio = period / prevPeriod
      if (wait > 0) wait *= ratio
      for (const f of contacts)
        if (f.flight) {
          f.flight *= ratio
          f.time *= ratio
          f.span *= ratio
        }
    }
    prevPeriod = period
    const radius = lerp(0.094, 0.067, run)
    const stepping = (moving && speed > 0.26) || abs(turn) > 0.41
    let worst = 0.128,
      adjust = -1
    wait -= dt
    for (let i = 0; i < 2; i++) {
      const f = contacts[i]
      const x = p.x + cos(h) * f.side * radius,
        z = p.z - sin(h) * f.side * radius
      const error = hypot(x - f.x, z - f.z) + abs(angle(f.yaw - h)) * 0.069
      if (error > worst && !f.flight) {
        worst = error
        adjust = i
      }
    }
    // If a speed change outpaced the cadence, lift the rear heel before
    // stretching the knee. A single long planted step can otherwise drag.
    const trailing = contacts[next]
    const behind = sin(h) * (trailing.x - p.x) + cos(h) * (trailing.z - p.z)
    if (stepping && !trailing.flight && behind > 0.316 && speed > 1.28)
      wait = min(wait, 0)
    const canStep = jump > jumpEnd + 0.126 && mount < 0.12
    if (stepping && wait <= 0 && canStep) {
      const starting = contacts.every((f) => !f.flight && f.age > 0.24)
      const i = next
      const turning = speed < 0.45 && abs(turn) > 0.48
      const periodNow = turning ? 0.216 : starting ? min(period, 0.293) : period
      if (!contacts[i].flight) {
        launch(
          contacts[i],
          turning ? 0.164 : starting ? min(duration, 0.236) : duration,
          turning ? 0.074 : starting ? 0.174 : (2 * period - duration) * 0.485,
          turning,
        )
        wait = periodNow + clamp(wait, -dt * 0.76, 0)
        next = 1 - i
      }
    } else if (
      !stepping &&
      canStep &&
      adjust >= 0 &&
      !contacts.some((f) => f.flight) &&
      wait < 0.13
    ) {
      launch(contacts[adjust], 0.225, 0, true)
      wait = 0.252
      next = 1 - adjust
    }
    let support = 0
    for (const f of contacts) {
      f.age += dt
      if (air || landing || mount > 0.01) {
        place(f, 0.024 * f.side)
      } else if (f.flight) {
        f.time += dt
        const u = clamp(f.time / f.flight)
        const remain = f.flight * (1 - u)
        const n = remain + min(0.29 / max(speed, 0.1), f.span)
        const a = h + clamp(turn * remain, -0.48, 0.48)
        const weight = smooth(0, 1, u)
        const lead = stepping ? 0.011 : 0
        const x = p.x + cos(a) * f.side * radius + sin(a) * lead + dx * n
        const z = p.z - sin(a) * f.side * radius + cos(a) * lead + dz * n
        // Hold the toe during push-off, clear the ground and roll onto the
        // other heel. Never change a planted foot to follow the hip.
        f.x = lerp(f.startX, x, weight)
        f.z = lerp(f.startZ, z, weight)
        const along = sin(h) * (f.x - p.x) + cos(h) * (f.z - p.z)
        const correction = along - clamp(along, -0.296, 0.358)
        f.x -= sin(h) * correction
        f.z -= cos(h) * correction
        f.yaw = f.startYaw + angle(a - f.side * 0.065 - f.startYaw) * weight
        f.up = f.clearance * sin(u * PI) ** 1.54 * (1.15 - 0.33 * u)
        f.tilt =
          lerp(f.fromTilt, 0, smooth(0, 0.42, u)) +
          (f.adjust
            ? 0
            : -(0.285 + run * 0.63) * windowed(0, 0.23, 0.32, 0.75, u) +
              (0.114 + 0.024 * run) * smooth(0.53, 0.934, u))
        if (u >= 1) {
          f.age = 0
          f.flight = 0
          f.up = 0
          f.atStrike = f.tilt
          if (speed > 0.21) stepSound = f
        }
      } else {
        f.up = 0
        f.tilt = (f.atStrike || 0) * (1 - smooth(0, 0.105, f.age))
        if (stepping && speed > 0.36) {
          const rear = sin(h) * (f.x - p.x) + cos(h) * (f.z - p.z)
          f.tilt -= (0.43 + 0.27 * run) * smooth(0.149, 0.386, rear)
        }
        support += f.side * (1 - smooth(0, 0.56, f.age) * 0.33)
      }
    }
    weight = damp(weight, support, 11, dt)
  }
  // Project each sole onto its own small patch of road. Pitch about the
  // heel at touchdown, about the toe at push-off, with ankle roll on banks.
  function ankle(f, h, pelvisX, pelvisZ, groundY, air) {
    const cx = cos(f.yaw),
      sz = sin(f.yaw)
    const front = footing(f.x - 0.113 * sz, f.z - 0.113 * cx)
    const back = footing(f.x + 0.058 * sz, f.z + 0.058 * cx)
    const right = footing(f.x + 0.048 * cx, f.z - 0.048 * sz)
    const left = footing(f.x - 0.048 * cx, f.z + 0.048 * sz)
    f.pitch = clamp(atan2(front - back, 0.171), -0.49, 0.49) + f.tilt
    f.roll = clamp(atan2(right - left, 0.096), -0.48, 0.48)
    const C = cos(f.tilt),
      S = sin(f.tilt)
    const rise = (13 * C - 14 * S + hypot(6 * C, 49 * S)) * scale
    const floor = clamp(footing(f.x, f.z) - groundY, -0.23, 0.23)
    f.y = floor + rise + f.up + 0.004
    const print = prints[f.side > 0 ? 1 : 0]
    print.visible = mount < 0.33 && f.up + lifting < 0.081
    if (print.visible) {
      const a = g.rotation.y,
        X = f.x - p.x,
        Z = f.z - p.z
      print.position.set(
        X * cos(a) - Z * sin(a),
        0.009 + floor - lifting - 0.447 * mount,
        X * sin(a) + Z * cos(a),
      )
      print.rotation.set(f.pitch - f.tilt, f.yaw - a, f.roll, 'YXZ')
      print.scale.setScalar(1 - 0.87 * smooth(0, 0.082, f.up + lifting))
    }
    const x = f.x - pelvisX,
      z = f.z - pelvisZ
    f.lateral = x * cos(h) - z * sin(h) - f.side * 40 * scale
    f.depth = x * sin(h) + z * cos(h)
    if (air) {
      f.y += air * (f.side < 0 ? 0.063 : 0.115)
      f.depth += air * (f.side < 0 ? 0.113 : -0.086)
      f.pitch -= air * (f.side < 0 ? 0.46 : 0.122)
    }
    if (mount > 0) {
      f.depth -= mount * (f.side === mountSide ? 0.24 : 0.1)
      f.y += mount * (f.side === mountSide ? 0.265 : 0.11)
    }
    return (
      f.y +
      sqrt(max(0.21, (L + M - 0.0018) ** 2 - f.depth ** 2 - f.lateral ** 2))
    )
  }
  function legIK(i, f, h) {
    const hip = legs[i],
      knee = knees[i]
    const drop = max(0.03, height - f.y)
    const side = hypot(drop, f.lateral)
    const d = clamp(hypot(side, f.depth), 0.105, L + M - 0.0003)
    const flex = acos(clamp((d * d - L * L - M * M) / (2 * L * M), -1, 1))
    const pitch =
      atan2(-f.depth, side) + atan2(M * sin(flex), L + M * cos(flex))
    const bank = atan2(f.lateral, drop)
    hip.rotation.set(pitch, 0, bank, 'ZXY')
    knee.rotation.x = -flex
    // Undo both joint rotations before applying the world-space ankle frame.
    orientation
      .setFromAxisAngle(Y, h)
      .multiply(hip.quaternion)
      .multiply(knee.quaternion)
      .invert()
    footAngle.set(f.pitch, f.yaw, f.roll, 'YXZ')
    feet[i].quaternion.setFromEuler(footAngle).premultiply(orientation)
  }
  const contact = new T.Vector3(),
    thighPoint = new T.Vector3()
  const thighs = legs.map(() => ({
    q: new T.Quaternion(),
    origin: new T.Vector3(),
    normal: new T.Vector3(),
    axis: new T.Vector3(),
    bend: 0,
  }))
  function cloth(dt) {
    // Follow the leading thigh and let the loose cotton lag after turning.
    // Transform the thighs into the apron frame before moving each hem vertex.
    const left = sin(legs[0].rotation.x),
      right = sin(legs[1].rotation.x)
    apronSwing = damp(apronSwing, clamp(turn * 0.048, -0.195, 0.195), 7, dt)
    const { x: bow, y: twist } = trunk.rotation
    const c = cos(twist),
      s = sin(twist),
      up = cos(bow),
      forward = sin(bow)
    for (let i = 0; i < 2; i++) {
      const { q, origin, normal, axis } = thighs[i]
      const leg = legs[i]
      thighs[i].bend = max(0, min(leg.rotation.x, -knees[i].rotation.x))
      q.copy(leg.quaternion).invert()
      origin.subVectors(trunk.position, leg.position).applyQuaternion(q)
      q.multiply(trunk.quaternion)
      normal.set(0, 0, -1).applyQuaternion(q.invert())
      axis.set(0, -1, 0).applyQuaternion(q)
      q.invert()
    }
    for (let i = 0; i < attr.count / 2; i++) {
      const j = i * 3
      const x = source[j],
        y = source[j + 1],
        z = source[j + 2]
      const blend = smooth(-47, 47, x)
      const upper = smooth(-9, -58, y)
      const knee = lerp(left, right, blend)
      const u = clamp((-y - 9) / 157)
      const push = max(0, knee) * max(0, -y - 28)
      const pull = push * (0.85 + 0.207 * smooth(89, 25, abs(x))) + 9 * upper
      const flutter =
        (sin(0.163 * x + 0.8 * u) + 0.52 * cos(0.316 * x + 0.032 * y)) * 2.3 +
        u * 2.9 * sin(clock * 6 + 0.043 * x)
      const depth =
        z -
        pull * upper +
        flutter * upper +
        smooth(0.58, 0.96, u) * smooth(0.61, 1, knee) * 19
      const fall =
        y + upper * max(0, -y - 28) * (1 - sqrt(max(0.08, 1 - knee * knee)))
      contact.set(
        x + u * apronSwing * 61 + upper * ((c - 1) * x - s * depth),
        lerp(y, fall * up + depth * forward, upper),
        lerp(z, x * s + depth * c - fall * forward, upper),
      )
      // The cotton rides up over a raised knee. Constrain in each thigh's
      // own frame so the cloth can slide upward when a step is near vertical.
      for (const { q, origin, normal, axis, bend } of thighs) {
        const p = thighPoint.copy(contact).applyQuaternion(q).add(origin)
        const r = abs(p.x)
        if (r >= 59 || p.y > 58) continue
        const kneeRadius = 49
        const rise = (kneeRadius - 41) * smooth(128, 169, -p.y)
        const pad =
          (55 - clamp(-p.y * 0.096, 0, 14) + rise) *
          sqrt(max(0.07, 1 - (r / 55) ** 2))
        const lift =
          max(0, p.z + pad) *
          smooth(59, 42, r) *
          smooth(58, 24, p.y) *
          smooth(260, 177, -p.y)
        contact.addScaledVector(normal, lift)
        // Past the kneecap the hem falls back towards the ground.
        if (bend && p.y < -150) {
          const distance = -150 - p.y
          const arc = min(distance / kneeRadius, bend)
          const tail = distance - arc * kneeRadius
          const weight = smooth(59, 32, r)
          contact.addScaledVector(
            normal,
            (kneeRadius * (cos(arc) - 1) - tail * sin(arc)) * weight,
          )
          contact.addScaledVector(
            axis,
            (kneeRadius * sin(arc) + tail * cos(arc) - distance) * weight,
          )
        }
      }
      attr.setXYZ(i, contact.x, contact.y, contact.z)
    }
    // Carry a little tension across the loose lower edge, between knees.
    const edge = attr.array
    const lastY = (attr.count / 2 - 1) * 3 + 1
    for (let j = lastY - 3; source[j - 3] === source[lastY]; j -= 3) {
      for (let k = j; k <= j + 1; k++)
        edge[k] = edge[k] * 0.55 + (edge[k - 3] + edge[k + 3]) * 0.225
    }
    apron.geometry.computeVertexNormals()
    for (const a of [attr, apron.geometry.attributes.normal]) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, (a.count / 2) * 3)
      a.needsUpdate = true
    }
    knot.rotation.set(
      -bow * 0.81 + 0.057 * stride,
      0.3 * apronSwing,
      0.052 * stride - apronSwing * 0.58,
    )
  }
  // Two-link arm IK in the ribcage frame. Turn each elbow slightly
  // outwards, leaving the other hand free to steady the body.
  const elbowPole = new T.Vector3(0.51, -0.89, -0.237)
  const down = new T.Vector3(0, -1, 0)
  const axis = new T.Vector3(),
    grip = new T.Vector3()
  const leftGrip = new T.Vector3(7, -30, -6)
  let boardTarget = null
  function guideHand(target, blend, index = 1, wrist = false) {
    const upper = arms[index],
      fore = elbows[index],
      hand = hands[index]
    elbowPole.x = index === 1 ? 0.51 : -0.51
    const goal = target.clone().sub(upper.position)
    const lower = wrist
      ? hand.position.clone()
      : (index === 1 ? palm.position : leftGrip)
          .clone()
          .applyQuaternion(hand.quaternion)
          .add(hand.position)
    const a = -fore.position.y,
      b = lower.length(),
      d = clamp(goal.length(), abs(a - b) + 0.5, a + b - 0.5)
    goal.normalize()
    const projection = (d * d + a * a - b * b) / (2 * d)
    const offset = sqrt(max(0, a * a - projection * projection))
    const bend = elbowPole
      .clone()
      .addScaledVector(goal, -elbowPole.dot(goal))
      .normalize()
    const hinge = goal
      .clone()
      .multiplyScalar(projection)
      .addScaledVector(bend, offset)
    const dest = goal.multiplyScalar(d).sub(hinge)
    const root = new T.Quaternion().setFromUnitVectors(down, hinge.normalize())
    const smoothElbow = dest.applyQuaternion(root.clone().invert()).normalize()
    upper.quaternion.slerp(root, blend)
    fore.quaternion.slerp(
      new T.Quaternion().setFromUnitVectors(lower.normalize(), smoothElbow),
      blend,
    )
  }
  // Both wrists meet in front of the chest. Solve the two forearms first,
  // then set the palms in the ribcage frame so the fingers stay together
  // as Haru bows. Use the same reach limits as the ordinary grasp.
  const joined = new T.Quaternion().setFromAxisAngle(
    new T.Vector3(1, 0, 0),
    2.963,
  )
  function foldHands(amount) {
    for (let i = 0; i < 2; i++) {
      const side = sides[i]
      grip.set(side * 10.4, 124, -106)
      // Find the final local rotations, then blend each in joint space.
      const a = arms[i].quaternion.clone()
      const b = elbows[i].quaternion.clone()
      guideHand(grip, 1, i, true)
      const q = arms[i].quaternion.clone().multiply(elbows[i].quaternion)
      hands[i].quaternion.slerp(q.invert().multiply(joined), amount)
      arms[i].quaternion.slerp(a, 1 - amount)
      elbows[i].quaternion.slerp(b, 1 - amount)
    }
  }
  function handAction(drink, pet) {
    if (flask.visible) {
      head.updateMatrix()
      const tilt = windowed(0.41, 0.91, 1.39, 1.86, actionTime)
      axis.set(-0.197, 0.99 - tilt * 0.716, 0.11 + 0.78 * tilt).normalize()
      grip.set(0, 30, -50).applyMatrix4(head.matrix).addScaledVector(axis, -63)
      grip.x += 14
      guideHand(grip, drink)
      // Reconstruct the actual palm transform, including the wrist, while
      // approaching the mouth or lowering the bottle after a sip.
      grip.copy(palm.position)
      for (const joint of [hands[1], elbows[1], arms[1]])
        grip.applyQuaternion(joint.quaternion).add(joint.position)
      flask.position.copy(grip)
      flask.position.x -= 14
      flask.quaternion.setFromUnitVectors(Y, axis)
    } else if (pet > 0.001) {
      const target = grip.set(68, -115, -282)
      target.applyQuaternion(trunk.quaternion.clone().invert())
      guideHand(target, pet)
    }
  }
  function update(dt, stumble, focus) {
    if (!(hypot(p.x - lastX, p.z - lastZ) < 1)) reset()
    clock += dt
    stepSound = false
    events.landing = jump < jumpEnd && jump + dt >= jumpEnd
    events.takeoff = jump < jumpStart && jump + dt >= jumpStart
    events.stone = cast < releaseAt && cast + dt >= releaseAt
    jump += dt
    cast += dt
    actionTime += dt
    if (stumble > hold + 0.012) {
      shove = stumble > 0.31 ? 1 : 0.6
      sideHit = contacts[0].flight ? 1 : -1
    }
    hold = stumble
    impact = damp(impact, shove, 20, dt)
    shove *= exp(-6.8 * dt)
    const h = g.rotation.y,
      groundY = footing(p.x, p.z)
    const dx = (p.x - lastX) / dt,
      dz = (p.z - lastZ) / dt,
      speed = hypot(dx, dz)
    lastX = p.x
    lastZ = p.z
    const slope = clamp(
      (groundY - lastHeight) / max(speed * dt, 0.012),
      -0.36,
      0.36,
    )
    lastHeight = groundY
    v = damp(v, speed, 18, dt)
    run = damp(run, smooth(1.46, 2.58, v), 10, dt)
    wading = damp(wading, smooth(0.015, 0.35, fordDepth(p.x, p.z)), 10, dt)
    const moving = v > 0.145
    const drive = smooth(0.1, walkingSpeed, v)
    lean = damp(lean, drive * (0.045 + 0.088 * run + 0.31 * slope), 6, dt)
    const q = clamp((jump - jumpStart) / airTime)
    const air = 4 * q * (1 - q)
    lifting = air * 0.203
    const crouch =
      0.093 * windowed(0, 0.108, 0.117, jumpStart, jump) +
      0.097 *
        windowed(
          jumpEnd - 0.05,
          jumpEnd + 0.088,
          jumpEnd + 0.112,
          jumpEnd + 0.364,
          jump,
        )
    const prepare = windowed(0, 0.128, 0.136, 0.244, jump)
    const swing = windowed(0.118, 0.277, 0.355, 0.613, jump)
    const balance = windowed(0.356, 0.544, 0.677, 0.922, jump)
    p.y = groundY + lifting + 0.447 * mount
    const incline = atan2(
      footing(p.x - 0.21 * sin(h), p.z - 0.21 * cos(h)) -
        footing(p.x + 0.21 * sin(h), p.z + 0.21 * cos(h)),
      0.42,
    )
    const cross = atan2(
      footing(p.x + 0.28 * cos(h), p.z - 0.28 * sin(h)) -
        footing(p.x - 0.28 * cos(h), p.z + 0.28 * sin(h)),
      0.56,
    )
    shade.position.y = 0.017 - lifting - 0.447 * mount
    shade.rotation.set(-PI / 2 + incline, 0, cross, 'ZXY')
    shade.visible = mount < 0.4
    const wind = windowed(0, 0.169, 0.203, 0.33, cast)
    const flick = windowed(0.182, 0.325, 0.368, 0.666, cast)
    const reach = windowed(0.244, 0.385, 0.442, 0.738, cast)
    rock.visible = cast < releaseAt
    actionWeight = damp(
      actionWeight,
      speed > 0.54 || actionTime > 2.65 ? 0 : 1,
      11,
      dt,
    )
    if (
      (gesture === 'pray' || gesture === 'bow') &&
      (speed > 0.54 || air || cast < 0.9 || mount || impact > 0.2)
    )
      actionTime = 3
    const folded =
      gesture === 'pray'
        ? actionWeight * windowed(0.22, 0.91, 1.9, 2.57, actionTime)
        : 0
    const bow =
      gesture === 'bow'
        ? actionWeight * windowed(0.24, 1.09, 1.4, 2.37, actionTime)
        : gesture === 'pray'
          ? 0.56 * actionWeight * windowed(0.73, 1.25, 1.54, 2.17, actionTime)
          : 0
    const greeting =
      gesture === 'talk'
        ? actionWeight * windowed(0.09, 0.34, 0.48, 0.937, actionTime)
        : 0
    carrying = damp(carrying, withBoard ? 1 : 0, 10, dt)
    const posting =
      gesture === 'post'
        ? actionWeight * windowed(0.38, 0.97, 1.35, 1.79, actionTime)
        : 0
    const sweep =
      gesture === 'cut'
        ? actionWeight * windowed(0.36, 0.73, 1.224, 1.922, actionTime)
        : 0
    const stroke = sweep * (smooth(0.71, 1.18, actionTime) * 2 - 1)
    const pet =
      gesture === 'feed'
        ? actionWeight * windowed(0, 0.59, 1.4, 2.04, actionTime)
        : 0
    const drink =
      gesture === 'tea'
        ? actionWeight * windowed(0.07, 0.655, 1.58, 2.05, actionTime)
        : 0
    flask.visible =
      gesture === 'tea' && actionWeight > 0.29 && actionTime < 2.09
    const rest =
      windowed(4, 6, 9, 10.7, still % 17) *
      (1 - actionWeight) *
      (1 - smooth(0.04, 0.65, mount))
    const breathing = sin(clock * 1.79 + 0.25 * sin(clock * 0.91))
    feetPlan(dt, h, dx, dz, moving, speed, air, events.landing)
    const spread =
      sin(h) * (contacts[0].x - contacts[1].x) +
      cos(h) * (contacts[0].z - contacts[1].z)
    stride = damp(stride, clamp(spread * 1.61, -1, 1), 16, dt)
    hipAngle = damp(
      hipAngle,
      clamp(spread * 0.238, -0.168, 0.168) - 0.057 * wind + 0.085 * reach,
      15,
      dt,
    )
    const pelvic = h + hipAngle
    lat = damp(
      lat,
      0.021 * weight +
        0.012 * sin(clock * 0.89) * (1 - drive) -
        0.012 * rest +
        0.028 * impact * sideHit +
        0.022 * wind -
        0.018 * reach,
      10,
      dt,
    )
    const sink =
      crouch +
      0.034 * posting +
      0.221 * sweep +
      pet * 0.207 +
      0.062 * impact +
      0.04 * wind +
      0.027 * reach +
      0.016 * drink
    const sit = mount * 0.14
    pivot.position.x = lat
    pivot.position.z =
      0.011 + sink * 0.47 - 0.033 * reach + 0.048 * wind + 0.082 * mount
    const x = p.x + cos(h) * lat + sin(h) * pivot.position.z,
      z = p.z - sin(h) * lat + cos(h) * pivot.position.z
    const boundA = ankle(contacts[0], pelvic, x, z, groundY, air)
    const boundB = ankle(contacts[1], pelvic, x, z, groundY, air)
    const bound = min(boundA, boundB)
    const neutral = 0.702 - 0.022 * drive - 0.019 * run + 0.004 * breathing
    const target = min(bound, neutral - sink - sit + 0.011 * air)
    // Smooth weight transfer without allowing either sole to sink into the slope.
    height = min(bound, damp(height, target, target < height ? 32 : 18, dt))
    pivot.position.y = height - legs[0].position.y * scale
    pivot.rotation.y = hipAngle
    for (let i = 0; i < 2; i++) legIK(i, contacts[i], pelvic)
    const bend =
      -0.23 * posting -
      0.51 * sweep +
      0.009 * breathing +
      0.014 * rest -
      0.137 -
      lean * 0.79 -
      0.19 * impact -
      0.229 * greeting -
      0.415 * bow -
      0.528 * pet -
      0.22 * prepare -
      0.168 * balance -
      0.129 * wind -
      0.212 * reach -
      0.21 * mount
    const twist =
      0.239 * stroke -
      0.187 * posting -
      hipAngle * 1.57 +
      clamp(turn * 0.036, -0.19, 0.19) -
      0.56 * wind +
      0.46 * reach +
      0.23 * sideHit * impact +
      0.22 * pet
    trunk.rotation.set(
      bend,
      twist,
      0.023 * weight -
        0.042 * rest +
        0.119 * impact * sideHit +
        0.033 * stride +
        0.07 * wind -
        0.1 * pet,
      'YXZ',
    )
    // Glance first, then turn the shoulders. Keep an older woman's measured
    // forward inclination without forcing the eyes to stare at the ground.
    let neck = clamp(angle(heading - h) * 0.67 + 0.037 * turn, -0.63, 0.63)
    let pitch =
      0.02 -
      0.2 * sweep -
      0.075 * drive -
      0.048 * rest +
      0.06 * run +
      0.093 * drink -
      0.162 * pet -
      0.145 * wading
    if (focus && speed < 0.39 && still > 0.23) {
      const d = hypot(p.x - focus.x, p.z - focus.z)
      const a = angle(atan2(p.x - focus.x, p.z - focus.z) - h)
      if (abs(a) < 1.78 && d < 3.65) {
        neck = clamp(a, -0.61, 0.61)
        pitch += clamp(
          atan2(focus.y - (groundY + 1.38), max(0.41, d)),
          -0.395,
          0.221,
        )
      }
    }
    look = damp(look, neck + 0.06 * sin(clock * 1.39) + rest * 0.26, 8, dt)
    gaze = damp(gaze, pitch + 0.018 * sin(clock * 1.7), 7, dt)
    head.rotation.set(
      gaze -
        0.7 * bend -
        0.18 -
        0.362 * bow -
        0.135 * greeting +
        0.079 * impact +
        0.138 * drink,
      look - (hipAngle + twist) * 0.75,
      -0.021 * weight + 0.028 * sin(clock * 0.87),
      'YXZ',
    )
    for (let i = 0; i < 2; i++) {
      const side = sides[i],
        arm = arms[i],
        elbow = elbows[i]
      const lead = -side * stride
      const swingA = lead * (0.293 + 0.171 * run)
      let shoulder = -0.143 - 0.124 * run + swingA + 0.026 * breathing
      let away =
        0.154 +
        0.055 * drive +
        0.073 * run +
        impact * 0.58 +
        0.186 * balance +
        0.29 * wading
      let flex =
        0.404 +
        0.182 * drive +
        0.682 * run +
        0.118 * lead +
        impact * 0.385 +
        0.16 * wading
      let pivotY = side * 0.099
      shoulder +=
        -0.355 * prepare +
        0.697 * swing +
        0.32 * balance +
        0.894 * impact +
        0.213 * air * side
      if (i === 1) {
        shoulder +=
          -0.82 * wind +
          2.109 * flick +
          0.373 * reach +
          0.683 * pet +
          0.75 * drink
        away += 0.99 * wind + 0.26 * flick - 0.154 * reach + 0.268 * mount
        flex +=
          1.39 * wind +
          0.364 * flick -
          0.27 * reach +
          0.071 * pet +
          1.57 * drink
        pivotY += 0.38 * reach + 0.13 * drink + 0.54 * stroke
        shoulder += 0.62 * sweep
        flex -= 0.091 * sweep
        away += 0.04 * sweep
      } else {
        shoulder += 0.768 * wind - 0.38 * flick + 0.438 * pet - 0.37 * rest
        flex += 0.383 * wind + 0.613 * rest + 0.68 * pet
        away += 0.079 * wind + 0.096 * rest + 0.114 * pet
        shoulder =
          lerp(shoulder, 0.018, carrying * 0.84) +
          0.796 * posting +
          0.44 * sweep
        flex =
          lerp(flex, 0.517, carrying * 0.8) + 0.587 * posting + 0.721 * sweep
        away += 0.089 * carrying - 0.18 * posting + 0.114 * sweep
        pivotY -= 0.42 * posting
      }
      // The sleeves hang from the shoulders as the body tips forward.
      // Let both hands slide down towards the fronts of the thighs.
      shoulder += 0.46 * bow
      flex -= 0.096 * bow
      away -= 0.055 * bow
      if (side === mountSide) shoulder += mount * 1.45 + reachDoor * 1.57
      else shoulder += mount * 0.62
      arm.rotation.set(shoulder, pivotY, side * away, 'YZX')
      elbow.rotation.set(
        flex,
        side * 0.047,
        -side * (0.088 + 0.15 * run + 0.168 * pet + 0.322 * drink),
      )
      hands[i].rotation.set(
        -0.113 +
          0.056 * lead +
          0.25 * run +
          0.12 * impact +
          (i === 1 ? -0.74 * flick : 0),
        side * 0.07,
        -side * 0.097,
      )
    }
    handAction(drink, pet)
    if (folded > 0.001) foldHands(folded)
    if (posting > 0.001 && boardTarget) {
      trunk.worldToLocal(grip.copy(boardTarget))
      guideHand(grip, windowed(0.58, 0.993, 1.435, 1.786, actionTime), 0)
    }
    if (sweep > 0.001) {
      g.localToWorld(grip.set(0.161 - 0.14 * stroke, 0.306, -0.361))
      guideHand(trunk.worldToLocal(grip), sweep)
    }
    cloth(dt)
    events.step = !air && jump > jumpEnd + 0.1 && stepSound
    return events
  }
  return {
    move,
    update,
    reset,
    contacts,
    jump: jumpNow,
    cast: throwNow,
    act,
    board,
    carry(value, target = null) {
      withBoard = value
      boardTarget = target
    },
    stoneOrigin() {
      return palm.getWorldPosition(new T.Vector3())
    },
    get drinkGap() {
      const lip = flask.localToWorld(new T.Vector3(0, 59, 0))
      const mouth = head.localToWorld(new T.Vector3(0, 30, -50))
      return lip.distanceTo(mouth)
    },
    get lift() {
      return lifting
    },
    get praying() {
      return (gesture === 'bow' || gesture === 'pray') && actionTime < 2.59
    },
    get busy() {
      return cast < 0.78 || jump < 0.87 || mount > 0
    },
    get casting() {
      return windowed(0.025, 0.351, 1.14, 1.87, cast)
    },
    get angle() {
      return aim
    },
  }
}
