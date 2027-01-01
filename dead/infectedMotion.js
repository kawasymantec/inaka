import * as T from 'three'
import {
  PELVIS,
  SPINE,
  NECK,
  HEAD,
  JAW,
  BELL,
  CHARM,
  arm,
  leg,
  JOINTS,
  sin,
  cos,
  PI,
  max,
  min,
  abs,
  mix,
  clamp,
  smooth,
} from './infectedGeometry.js'

const { hypot, acos, atan2 } = Math
const fade = (a, b, c, d, t) => smooth(a, b, t) * smooth(d, c, t)
const tau = PI * 2
const rigid = new T.Matrix4(),
  euler = new T.Euler(),
  offset = new T.Vector3()
const bones = Array.from({ length: JOINTS }, () => new T.Matrix4())

// All transforms are from the common bind pose to the current pose. This
// avoids a skeleton hierarchy, a bone texture and a draw call per villager.
function rotate(i, parent, x, y, z, pitch, yaw = 0, roll = 0) {
  euler.set(pitch, yaw, roll, 'YXZ')
  const m = bones[i]
  m.makeRotationFromEuler(euler)
  offset.set(-x, -y, -z).applyMatrix4(m)
  m.setPosition(x + offset.x, y + offset.y, z + offset.z)
  m.premultiply(parent === null ? rigid : bones[parent])
}

const shoulder = new T.Vector3(),
  wristTarget = new T.Vector3(),
  elbowTarget = new T.Vector3()
const dir = new T.Vector3(),
  pole = new T.Vector3(),
  basisX = new T.Vector3(),
  basisY = new T.Vector3(),
  basisZ = new T.Vector3()

function aimLink(i, from, to, s, roll, bindY) {
  basisY.subVectors(from, to).normalize()
  basisX.set(1 - roll, roll * s, 0)
  basisZ.crossVectors(basisX, basisY).normalize()
  basisX.crossVectors(basisY, basisZ).normalize()
  const m = bones[i].makeBasis(basisX, basisY, basisZ)
  offset
    .set(-s * 0.183, -bindY, 0)
    .applyMatrix4(m)
    .add(from)
  m.setPosition(offset)
}

// Pull the body by alternate hands. Each wrist is planted before the torso
// catches up. Two-link IK keeps the forearms clear of the terrain when the
// crawler bites or drags itself up an incline.
function crawlArms(a, size, s, cycle, walking, strike, lay, ground) {
  const A = arm(s)
  shoulder.set(s * 0.183, 1.378, 0).applyMatrix4(bones[SPINE])
  const w = cycle + (s === 1 ? PI : 0)
  const lift = max(0, sin(w)) * walking
  const travel =
    (1 - lay) * (0.16 * walking * cos(w) + 0.11 * strike - 0.046 * s)
  const lateral = s * (0.247 + 0.034 * lift + 0.17 * lay)
  const forward = shoulder.z + 0.204 + travel
  let floor = ground ? groundOffset(a, size, ground, lateral, forward) : 0
  wristTarget.set(lateral, 0.047 + floor + 0.083 * lift * (1 - lay), forward)
  dir.subVectors(wristTarget, shoulder)
  const distance = min(0.531, max(0.103, dir.length()))
  dir.normalize()
  wristTarget.copy(shoulder).addScaledVector(dir, distance)
  const reach = (0.292 ** 2 - 0.242 ** 2 + distance ** 2) / (2 * distance)
  const bend = Math.sqrt(0.292 ** 2 - reach ** 2)
  pole
    .set(0.831 * s, 0.26, -0.431)
    .projectOnPlane(dir)
    .normalize()
  elbowTarget
    .copy(shoulder)
    .addScaledVector(dir, reach)
    .addScaledVector(pole, bend)
  aimLink(A, shoulder, elbowTarget, s, 0.21, 1.378)
  aimLink(A + 1, elbowTarget, wristTarget, s, 0.78, 1.086)
  dir.set(
    wristTarget.x + s * 0.018,
    wristTarget.y + 0.009 + 0.031 * lift,
    wristTarget.z + 0.23,
  )
  aimLink(A + 2, wristTarget, dir, s, 1, 0.844)
  rotate(A + 3, A + 2, s * 0.183, 0.747, 0, 0, 0, -s * (0.114 + 0.223 * lift))
}

function stamp(data, row) {
  let k = row * JOINTS * 12
  for (const m of bones) {
    const e = m.elements
    for (let i = 0; i < 3; i++) {
      data[k++] = e[i]
      data[k++] = e[4 + i]
      data[k++] = e[8 + i]
      data[k++] = e[12 + i]
    }
  }
}
function groundOffset(a, size, ground, x, z) {
  const c = cos(a.yaw),
    s = sin(a.yaw)
  const y = ground(a.x + size * (x * c + z * s), a.z + size * (z * c - x * s))
  return Number.isFinite(y) ? max(-0.155, min(0.155, (y - a.y) / size)) : 0
}
export function actorScale(a) {
  const type = a.type
  if (type === 'keeper') return 1.53
  if (type === 'brute') return 1.211
  const variant = a.variant ?? 0
  return (
    (variant === 3 || variant === 1 ? 0.965 : 1.01) + 0.026 * sin(a.id * 21.44)
  )
}

// State stores travel, not elapsed time, so the feet slow down on a turn.
// The stance side travels backwards at the actor's actual linear velocity.
export function animate(a, state, t, dt, ground, data, row) {
  const { id, type, phase, variant = 0 } = a
  const q = a.progress ?? 0
  const size = actorScale(a)
  const keeper = type === 'keeper',
    brute = type === 'brute'
  const crawl = type === 'crawler',
    runner = type === 'runner',
    drowned = type === 'drowned'
  const chime = type === 'chime',
    shriek = type === 'screamer'
  const idle = phase === 'idle',
    move = phase === 'walk' || phase === 'chase'
  const seed = id * 6.731 + variant * 3.011,
    hand = sin(51.779 * seed) < 0 ? -1 : 1
  const speed = (move ? a.speed : 0) || 0
  const pace = smooth(1.48, 3.06, speed / size)
  const stride = mix(0.558, 1.86, pace) + 0.304 * smooth(0.2, 1.25, speed)
  const step = (state.step += min(
    0.55,
    ((((dt || 0) * speed) / size) * 2) / stride,
  ))
  const walking = (state.walk = mix(
    state.walk,
    clamp(speed * 2.7),
    clamp((dt || 0) * 14),
  ))
  const running = walking * pace
  const cycle = step * PI
  const shuffle = sin(cycle) * walking
  const lower = sin(t * 1.71 + seed),
    wobble = cos(t * 2.37 + seed * 0.83)
  const spasm = pow8(sin(t * 2.6 + seed * 0.72)) * sin(t * 13.72 + seed)
  const advance = phase === 'chase' ? 1 : 0
  const strike = phase === 'attack' ? fade(0.26, 0.596, 0.64, 1, q) : 0
  const wind = phase === 'attack' ? fade(0, 0.239, 0.314, 0.59, q) : 0
  const hit = a.hit || 0
  const recoil = hit * (1 - hit) * 4
  const knocked = phase === 'stun' && !a.weak ? fade(0, 0.156, 0.56, 1, q) : 0
  // The door shot maps 2.66 seconds to progress. Sound starts at 0.54s
  // after the cut, 0.44s after this pose begins, then repeats every 590ms.
  const tap = phase === 'knock' ? q * 2.66 : -1
  const knock =
    tap > 0
      ? max(
          ...[0.44, 1.03, 1.62].map((beat) =>
            fade(beat - 0.259, beat, beat + 0.023, beat + 0.208, tap),
          ),
        )
      : 0
  const raised = tap >= 0 ? fade(-0.06, 0.215, 1.886, 2.53, tap) : 0
  const howl = phase === 'howl' ? fade(0, 0.29, 0.72, 1, q) : 0
  const quake = keeper && a.skill === 'quake' && phase === 'howl'
  const slam = quake ? fade(0.656, 0.874, 0.906, 1.165, q) : 0
  const raise = quake ? fade(0.04, 0.5, 0.674, 0.857, q) : 0
  const coil =
    keeper && a.skill === 'charge' && phase === 'howl'
      ? smooth(0.17, 0.84, q)
      : 0
  const rush = keeper && speed > 4
  const weak = keeper && a.weak ? fade(0, 0.18, 0.81, 1, q) : 0
  const scream = phase === 'howl' && !quake && a.skill !== 'charge' ? howl : 0
  const call = shriek ? scream : 0
  const summon = keeper ? scream : 0
  const stroke = brute || keeper ? 1 : runner ? 0.21 : 0.047
  const heavy = stroke * strike
  const rushLean = runner ? 0.146 * strike : 0
  const shamble = walking * (1 - pace) * (0.032 + 0.023 * sin(seed))
  const limpStep = shamble * max(0, -shuffle * hand)
  const gurgle = drowned ? 0.087 * sin(t * 3.799 + seed) : 0
  const rock = shriek ? 0.112 * sin(t * 1.32 + seed) : gurgle
  const fall =
    phase === 'dead' ? 1 : phase === 'fall' ? q : phase === 'rise' ? 1 - q : 0
  const lay = smooth(0.186, 0.786, fall)

  const sprawl = smooth(0.526, 0.902, fall)
  const buckle = fade(0.018, 0.422, 0.48, 0.758, fall)
  const bounce = fade(0.706, 0.802, 0.832, 0.954, fall)
  const limp = fade(0.025, 0.201, 0.247, 0.391, fall)
  const live = 1 - smooth(0.41, 0.89, fall)
  const lean =
    (keeper
      ? 0.171
      : brute
        ? 0.216
        : runner
          ? 0.329
          : shriek
            ? 0.081
            : drowned
              ? 0.333
              : 0.211) +
    advance * 0.096 +
    running * 0.081 +
    rock
  const headTilt =
    (0.057 + 0.085 * cos(seed) + wobble * 0.062 + spasm * 0.098) * hand
  const hipsX =
    live *
      (0.034 * shuffle +
        0.012 * lower +
        0.058 * strike * hand -
        0.032 * wind * hand +
        hand * limpStep) +
    hand * 0.082 * lay
  let height =
    0.87 -
    0.032 -
    0.008 * lower -
    0.027 * walking -
    0.014 * sin(cycle * 2) * walking +
    running * 0.045 * cos(cycle * 2) -
    0.042 * wind -
    0.055 * strike -
    0.034 * knocked -
    0.123 * weak -
    0.312 * slam -
    0.119 * coil -
    0.24 * buckle -
    limpStep -
    0.047 * heavy -
    0.033 * rushLean
  let hipsZ =
    0.053 * advance +
    (keeper ? 0.335 : 0.226) * strike +
    0.053 * knock -
    0.074 * wind -
    0.08 * weak -
    0.104 * coil +
    0.05 * slam
  let heel = 0.0,
    restPitch = 0
  if (crawl) {
    height = 0.169 + 0.018 * abs(shuffle) + 0.031 * wind
    hipsZ = -0.358 + 0.302 * strike - 0.048 * wind + 0.023 * shuffle
    restPitch = 1.269 + 0.026 * cos(cycle * 2) * walking
  }
  const lowerBody = (crawl ? 1.532 : -1.57) * lay
  const pelvisRoll = live * ((crawl ? 0.047 : 0.022) * shuffle + 0.021 * lower)
  const floor = keeper ? 0.161 : brute ? 0.121 : crawl ? 0.143 : 0.115
  height = mix(height, floor, lay) + bounce * 0.035
  if (ground && fall > 0.52) {
    const axle = groundOffset(a, size, ground, 0, crawl ? 0.5 : -0.62)
    heel = (crawl ? 1 : -1) * Math.atan(axle / 0.62) * lay
  }
  const pelvisX = mix(restPitch, lowerBody, lay) - heel
  rigid.makeTranslation(hipsX, height - 0.87, mix(hipsZ, 0, lay))
  rotate(
    PELVIS,
    null,
    0,
    0.87,
    0,
    pelvisX,
    live * ((crawl ? -0.026 : -0.079) * shuffle + 0.054 * wind * hand) +
      hand * 0.02 * lay,
    live * pelvisRoll + hand * (0.191 * buckle + 0.054 * lay),
  )

  const twist =
    0.091 * shuffle +
    0.053 * lower +
    hand *
      (0.343 * wind -
        0.331 * strike +
        0.127 * knocked +
        stroke * 0.231 * (wind - strike)) -
    0.16 * knock * hand
  let pitch =
    lean +
    0.041 * wobble +
    0.033 * shuffle +
    0.034 * spasm +
    0.31 * strike -
    0.243 * wind +
    0.093 * knock -
    0.2 * recoil +
    0.225 * knocked -
    0.32 * scream +
    0.08 * weak +
    0.342 * coil +
    0.846 * slam +
    0.134 * heavy +
    limpStep +
    rushLean
  if (crawl) pitch = 0.051 + 0.143 * strike - 0.061 * wind + 0.042 * lower
  pitch = live * pitch + 0.209 * buckle - 0.182 * limp + 0.041 * lay
  rotate(
    SPINE,
    PELVIS,
    0,
    0.963,
    0,
    pitch,
    live * twist,
    live *
      (0.054 * shuffle +
        0.032 * lower +
        0.101 * strike * hand -
        0.132 * recoil * hand) +
      0.107 * buckle * hand,
  )
  const chinUp =
    0.059 * advance +
    0.096 * running +
    0.156 * scream +
    0.133 * strike +
    0.2 * recoil +
    0.129 * knocked +
    0.249 * weak +
    0.184 * slam
  const neck =
    (crawl ? -0.42 : -0.115 * advance) + 0.049 * lower - 0.28 * chinUp
  rotate(
    NECK,
    SPINE,
    0,
    1.416,
    -0.009,
    neck * live - 0.016 * lay,
    live * headTilt * 0.39,
    live * headTilt * 0.4,
  )
  rotate(
    HEAD,
    NECK,
    0,
    1.539,
    0.006,
    live *
      ((crawl ? -0.663 : 0.031) -
        chinUp +
        0.049 * wobble +
        0.048 * spasm +
        0.224 * knocked +
        0.171 * recoil +
        0.077 * coil +
        0.058 * sin(t * 21) * call -
        0.086 * raise -
        0.11 * rushLean) +
      0.169 * lay +
      0.053 * bounce,
    live *
      (0.136 * (idle ? 1 : 0.4) * wobble -
        twist * 0.68 +
        0.293 * recoil * hand +
        0.066 * spasm) +
      hand * 0.716 * lay,
    live * (headTilt * 0.79 + 0.208 * hand * hit) + hand * 0.16 * lay,
  )
  rotate(
    JAW,
    HEAD,
    0,
    1.564,
    0.003,
    live *
      (0.013 +
        0.046 * abs(spasm) +
        0.046 * abs(lower) +
        0.099 * advance +
        0.241 * strike +
        0.052 * wind +
        0.301 * scream +
        0.152 * knocked +
        0.112 * recoil +
        0.087 * weak +
        0.069 * call +
        0.127 * slam +
        0.061 * gurgle),
  )
  rotate(
    BELL,
    SPINE,
    0,
    1.488,
    -0.163,
    -0.53 * pitch + live * (0.17 * walking * sin(cycle + 0.66) - 0.153 * knock),
    0,
    live * (0.098 * lower + 0.237 * shuffle),
  )

  rotate(
    CHARM,
    PELVIS,
    -0.121,
    1.064,
    0.101,
    -0.059 -
      live * (0.059 * lower + 0.312 * walking * abs(shuffle) + 0.246 * strike),
    0,
    live * (0.09 * wobble + 0.221 * shuffle),
  )
  for (const s of [-1, 1]) {
    const lead = s === hand,
      legId = leg(s),
      armId = arm(s)
    const phaseStep = step + (s > 0 ? 1 : 0)
    const phase01 = (phaseStep * 0.5) % 1
    const swing = phase01 < 0.5 ? 0 : sin((phase01 - 0.5) * tau)
    const side = s * 0.096
    let delta
    // Stance foot traverses front to back at constant speed.
    if (phase01 < 0.5) delta = walking * stride * (0.24 - phase01)
    else delta = walking * stride * (-0.26 + 0.5 * smooth(0.5, 1, phase01))
    const footZ =
      delta +
      0.052 * hand * s +
      strike * (lead ? (keeper ? 0.339 : 0.201) : keeper ? 0.019 : -0.083) +
      0.028 * shift(id, s) +
      0.05 * slam
    const footY =
      walking * (0.063 + pace * 0.184 - 0.023 * (lead ? 1 : 0)) * swing
    const slope =
      ground && !crawl && !lay ? groundOffset(a, size, ground, side, footZ) : 0
    const lift = height - 0.08 - slope - footY
    const stepZ = footZ - hipsZ
    const bend = acos(clamp(hypot(lift, stepZ) / 0.79))
    let thigh = -atan2(stepZ, lift) - bend
    let knee = 2 * bend
    let ankle =
      -thigh -
      knee +
      (0.124 + pace * 0.423) * swing -
      0.167 * walking * max(0, cos(phase01 * tau))
    if (crawl) {
      thigh = 0.175 - 0.049 * s * shuffle
      knee = 0.107 + 0.139 * s * shuffle
      ankle = 0.989 + 0.074 * wobble * live
    }
    rotate(
      legId,
      PELVIS,
      side,
      0.87,
      0,
      mix(
        thigh,
        crawl ? -0.106 : keeper ? -0.097 : -0.158 + 0.014 * hand * s,
        sprawl,
      ),
      s * (0.046 + 0.084 * lay),
      s * (keeper ? 0.142 : 0.046) +
        s * 0.152 * lay -
        pelvisRoll -
        0.51 * hipsX +
        s * (0.197 * slam + 0.151 * coil),
    )
    rotate(
      legId + 1,
      legId,
      side,
      0.471,
      0.008,
      mix(knee, crawl ? 0.168 : 0.321 - 0.023 * hand * s, sprawl),
      0,
      0,
    )
    rotate(
      legId + 2,
      legId + 1,
      side,
      0.08,
      0,
      mix(ankle, crawl ? 1.184 : 0.163, sprawl),
      s * (0.099 + 0.231 * lay),
      0,
    )

    if (crawl) {
      crawlArms(a, size, s, cycle, walking, strike, lay, ground)
      continue
    }
    const reach = lead ? 0.279 : 0.027
    const idleReach = 0.178 + 0.119 * wobble + reach * 0.64
    const forward = 0.631 + (shriek ? 0.07 : 0) + (brute || keeper ? -0.124 : 0)
    const walkReach = forward + 0.248 * shuffle * s + reach
    let armX = -mix(idleReach, walkReach, walking) - pitch * 0.731
    let armY = s * (0.021 + 0.128 * wobble)
    let armZ = s * (0.129 + 0.043 * lower + 0.067 * s * shuffle)
    let elbow = -0.238 - 0.216 * reach + 0.119 * wobble
    let wrist = 0.34 + 0.121 * lower,
      fingers = 0.286 + 0.143 * wobble
    if (running) {
      armX = mix(armX, -0.349 + 0.698 * shuffle * s - pitch * 0.819, running)
      elbow = mix(elbow, -1.151 + 0.259 * shuffle * s, running)
      wrist = mix(wrist, 0.156, running)
    }
    {
      if (chime) {
        armX -= lead ? 0.29 : 0.116
        elbow -= 0.229
      }
      if (drowned) {
        armX -= lead ? 0.326 : 0.034
        armZ += s * (0.129 + 0.096 * wobble)
        wrist += 0.273
        elbow -= 0.15 * lower
      }
      if (shriek) {
        armX += 0.094 * wobble
        armZ += s * 0.106
        wrist += 0.079
      }
      if (chime && raised) {
        armZ += s * 0.029
      }
      if (keeper || brute) {
        armZ += s * (keeper ? 0.224 : 0.142)
        elbow -= 0.184
      }
      armX = mix(
        armX,
        lead ? 0.479 - 1.124 * stroke : -1.63 + 0.421 * stroke,
        wind,
      )
      armZ += s * wind * (lead ? 0.858 + 0.262 * stroke : 0.116)
      elbow = mix(elbow, lead ? -1.24 : -0.36, wind)
      armX = mix(
        armX,
        -1.746 - pitch * 0.53 - 0.076 * heavy,
        strike * (lead ? 1 : brute || keeper ? 0.519 : 0.858),
      )
      armY = mix(armY, -s * (lead ? 0.012 + 0.116 * stroke : 0.14), strike)
      armZ = mix(armZ, s * (lead ? 0.081 : 0.391), strike)
      elbow = mix(elbow, -0.118, strike * (lead ? 1 : 0.83))
      wrist = mix(wrist, 0.074, strike)
      if (raised && lead) {
        armX = mix(armX, -1.061 - 0.597 * knock, raised)
        armZ = mix(armZ, s * 0.123, raised)
        armY = mix(armY, s * 0.109, raised)
        elbow = mix(elbow, -1.562 + 1.246 * knock, raised)
        wrist = mix(wrist, -0.117 - 0.063 * knock, raised)
        fingers = mix(fingers, 1.18, raised)
      }
      armX = mix(armX, -1.754 - 0.275 * summon + 0.126 * s * call, scream)
      armZ = mix(armZ, s * (1.017 + 0.184 * call - 0.281 * summon), scream)
      elbow = mix(
        elbow,
        -0.478 - 0.725 * call + 0.066 * sin(31 * t) * call,
        scream,
      )
      armX = mix(armX, lead ? 0.482 : -1.073, coil)
      armZ += s * 0.31 * coil
      if (rush) armX = -1.296 + s * 0.297 * shuffle
      armX = mix(armX, -2.682, raise)
      elbow = mix(elbow, -0.451, raise)
      armX = mix(armX, -1.19, slam)
      elbow = mix(elbow, -0.104, slam)
      if (weak) {
        armX = mix(armX, -1.077, weak)
        armY = mix(armY, -s * 0.702, weak)
        armZ = mix(armZ, s * 0.61, weak)
        elbow = mix(elbow, -2.381, weak)
        wrist = mix(wrist, -0.391, weak)
      }
    }
    const loose = 0.054 * spasm + 0.024 * s * wobble
    const deadPose = sprawl
    const flop = smooth(0.159, 0.773, fall)
    rotate(
      armId,
      SPINE,
      s * 0.183,
      1.378,
      0,
      mix(
        armX + loose + 0.36 * knocked - 0.5 * recoil,
        0.239 + 0.093 * s * hand,
        flop,
      ),
      mix(armY, 0.008 * hand, flop),
      mix(armZ + recoil * 0.23 * s, s * (0.954 + 0.317 * s * hand), flop),
    )
    rotate(
      armId + 1,
      armId,
      s * 0.183,
      1.086,
      0,
      mix(
        elbow - 0.367 * recoil - 0.441 * knocked,
        -0.161 - 0.073 * hand * s,
        deadPose,
      ),
      0.108 * s * live,
      0,
    )
    rotate(
      armId + 2,
      armId + 1,
      s * 0.183,
      0.844,
      0,
      mix(wrist + 0.138 * spasm, 0.123, deadPose),
      0.054 * lower * live,
      s * (0.16 + 0.126 * lower * live),
    )
    rotate(
      armId + 3,
      armId + 2,
      s * 0.183,
      0.747,
      0,
      live * 0.097 * spasm,
      0.124 * s,
      s * mix(-fingers - 0.189 * strike - 0.38 * raise, -0.222, sprawl),
    )
  }
  stamp(data, row)
}
function shift(id, s) {
  return sin(id * 7.112 + s * 1.377)
}
function pow8(n) {
  const t = n * n * n * n
  return t * t
}
