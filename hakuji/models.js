import { group, rig, porcelain, clamp, PI } from './modelParts.js'
import { Quaternion, Euler, Vector3 } from 'three'
import { chassis } from './modelShell.js'
import { kiln, discharge, emplace } from './kiln.js'
import { armourer } from './modelCeramics.js'
export { createBeast } from './modelBeast.js'
const pearl = 0xf4f2ed,
  charcoal = 0x22242c,
  dark = 0x0b0d14,
  gunmetal = 0x383b49,
  silver = 0x757f92,
  brass = 0xbc8c50
const X = [PI / 2, 0, 0],
  Z = [0, 0, PI / 2]
const { sin, cos, abs, max } = Math
const plates = [-PI, -2.08, -1.11, -0.409, 0.409, 1.11, 2.08, PI]
const sides = [-1, 1]

function armAssembly(ctx, s, articulated = false) {
  const { chest, block, glaze, ball, rod, cylinder, hinge, anchors } = ctx
  const arm = group(chest, s * 2.156, 3.22)
  const shoulder = group(arm)
  // The underside of the cap curls round the rubber joint but arches
  // over the moving upper arm. Keep both faces of the branch in view.
  ball(arm, dark, 0, -0.039, 0, 1.039, 1.012, 1.111)
  hinge(arm, 0, 1.629, 0.818)
  const profile = (a) => {
    const edge = Math.pow(abs(sin(a)), 1.736)
    return [
      [-0.732 + 0.449 * edge, 1.248, 1.227],
      [-0.556 + 0.382 * edge, 1.289, 1.262],
      [0.022 + 0.139 * edge, 1.315, 1.313],
      [0.437, 1.247, 1.239],
      [0.774, 1.07, 1.079],
      [1.04, 0.78, 0.812],
      [1.204, 0.421, 0.489],
      [1.273, 0.113, 0.176],
    ]
  }
  for (const z of sides) {
    const start = (z > 0 ? -PI / 2 : PI / 2) + 0.64 * s
    glaze(shoulder, profile, {
      atlas: 2,
      start: start + 0.012,
      sweep: PI - 0.024,
      segs: 21,
      wall: 0.143,
      bevel: 0.036,
      u0: z * s < 0 ? 0 : 1,
      u1: z * s < 0 ? 1 : 0,
    })
    glaze(
      shoulder,
      (a) => {
        const edge = Math.pow(abs(sin(a)), 1.736)
        return [
          [-0.792 + 0.448 * edge, 1.19, 1.167],
          [-0.754 + 0.448 * edge, 1.199, 1.188],
          [-0.726 + 0.453 * edge, 1.187, 1.17],
        ]
      },
      {
        atlas: 0,
        color: dark,
        start,
        sweep: PI,
        segs: 15,
        wall: 0.16,
        bevel: 0.009,
      },
    )
  }
  cylinder(shoulder, pearl, 0, 1.24, 0, 0.2, 0.058, 0.299, null, 10)
  // Exposed core, telescoping pistons and tapered upper arm greaves.
  cylinder(arm, charcoal, 0, -1.207, 0, 0.58, 1.652, 0.511, null, 12)
  for (const z of sides) {
    rod(
      arm,
      silver,
      [s * 0.591, -0.693, z * 0.252],
      [s * 0.462, -1.992, z * 0.253],
      0.084,
    )
    rod(
      arm,
      dark,
      [s * 0.591, -0.629, z * 0.252],
      [s * 0.549, -1.061, z * 0.252],
      0.132,
    )
    rod(
      arm,
      brass,
      [s * 0.545, -1.017, z * 0.258],
      [s * 0.54, -1.087, z * 0.258],
      0.13,
    )
  }
  ctx.plates(
    arm,
    (a) => {
      const gap = clamp((abs(cos(a)) - 0.31) / 0.52)
      return [
        [-1.742 + 0.24 * gap, 0.619, 0.626],
        [-1.174, 0.65, 0.669],
        [-0.928 - 0.14 * gap, 0.675, 0.679],
      ]
    },
    plates,
    { segs: 3, faceted: true, bevel: 0.014 },
  )
  const fore = group(arm, 0, -1.998)
  hinge(fore, 0, 1.036, 0.491)
  cylinder(fore, dark, 0, -1.012, 0, 0.469, 1.708, 0.44)
  for (const q of [-0.32, -1.87])
    cylinder(fore, gunmetal, 0, q, 0, 0.621, 0.174, 0.595, null, 18)
  // Wide flared gauntlets. Repeated twice around the cuff, continuous
  // across tile joins, so the seigaiha is legible in chase view as well.
  for (let j = 0; j < 2; j++) {
    const from = j * PI
    for (let k = 0; k < 3; k++)
      glaze(
        fore,
        (a) => {
          const gap = clamp((abs(cos(a)) - 0.66) * 3)
          return [
            [-1.942 + 0.041 * gap, 0.654, 0.629],
            [-1.781, 0.703, 0.696],
            [-1.236, 0.783, 0.802],
            [-0.857, 0.813, 0.812],
            [-0.297 - 0.155 * gap, 0.768, 0.783],
          ]
        },
        {
          start: from + (k * PI) / 3 + 0.006,
          sweep: PI / 3 - 0.012,
          segs: 5,
          wall: 0.098,
          atlas: 3,
          rotated: true,
          u0: k / 3,
          u1: (k + 1) / 3,
          v0: 0.269,
          v1: 0.822,
        },
      )
  }
  cylinder(fore, charcoal, 0, -1.982, 0, 0.432, 0.255, 0.392)
  cylinder(fore, silver, 0, -2.023, 0, 0.424, 0.076, 0.424, null, 16)
  anchors[s > 0 ? 'leftForearm' : 'rightForearm'] = fore
  const fist = group(fore, 0, -2.063)
  anchors[s > 0 ? 'leftHand' : 'rightHand'] = group(fist, 0, -1.003, 0)
  block(fist, dark, 0.023 * s, -0.357, 0, 0.782, 0.666, 0.849, 0.139)
  block(fist, gunmetal, 0.329 * s, -0.395, 0, 0.221, 0.454, 0.921, 0.086, [
    0,
    0,
    0.026 * s,
  ])
  if (articulated) return { arm, shoulder, fore, fist }
  for (let j = 0; j < 4; j++) {
    const z = (j - 1.5) * 0.247,
      reach = 1 - 0.063 * abs(j - 1.44)
    block(
      fist,
      j % 2 ? gunmetal : 0x444957,
      0.336 * s,
      -0.675 * reach,
      z,
      0.321,
      0.473,
      0.221,
      0.05,
      [0, 0, -s * 0.29],
    )
    block(
      fist,
      gunmetal,
      0.121 * s,
      -0.922 * reach,
      z,
      0.436,
      0.277,
      0.214,
      0.052,
      [0, 0, -s * 0.132],
    )
    block(
      fist,
      charcoal,
      -0.214 * s,
      -0.838 * reach,
      z,
      0.273,
      0.308,
      0.221,
      0.039,
      [0, 0, s * 0.39],
    )
    cylinder(
      fist,
      dark,
      0.304 * s,
      -0.787 * reach,
      z,
      0.117,
      0.237,
      0.117,
      X,
      10,
    )
    block(
      fist,
      pearl,
      0.429 * s,
      -0.363,
      z,
      0.12,
      0.346,
      0.223,
      0.029,
      [0, 0, 0.121 * s],
      1,
    )
  }
  block(fist, charcoal, -0.418 * s, -0.357, 0.312, 0.318, 0.472, 0.301, 0.061, [
    0.312,
    0.304 * s,
    0.525 * s,
  ])
  block(fist, gunmetal, -0.461 * s, -0.614, 0.161, 0.287, 0.361, 0.284, 0.063, [
    0.731,
    0.227 * s,
    -0.13 * s,
  ])
  return { arm, shoulder, fore, fist }
}

function legAssembly(ctx, s) {
  const { pelvis, glaze, ball, block, rod, cylinder, hinge } = ctx
  const thigh = group(pelvis, s * 0.959, -0.028)
  ball(thigh, charcoal, 0, -0.143, 0, 0.617, 0.361, 0.698)
  cylinder(thigh, dark, 0, -1.018, 0, 0.684, 1.844, 0.61, null, 14)
  for (let j = 0; j < 3; j++)
    cylinder(
      thigh,
      gunmetal,
      0,
      -0.4 - j * 0.705,
      0,
      0.699 - j * 0.035,
      0.125,
      0.699 - j * 0.035,
      null,
      12,
    )
  ctx.plates(
    thigh,
    (a) => {
      const front = clamp((cos(a) - 0.59) / 0.317)
      const rim = clamp((abs(sin(a)) - 0.58) / 0.301)
      return [
        [-1.62 + 0.192 * front + 0.065 * rim, 0.712, 0.753],
        [-1.071, 0.803, 0.851],
        [-0.597 + 0.139 * front, 0.783, 0.796],
      ]
    },
    plates,
    { segs: 3, faceted: true, wall: 0.104 },
  )
  glaze(
    thigh,
    (a) => {
      const peak = max(0, s * sin(a))
      return [
        [-0.856 - 0.228 * peak, 0.908, 0.926],
        [-0.507, 0.887, 0.894],
        [-0.264 + 0.097 * peak, 0.794, 0.822],
      ]
    },
    {
      start: s > 0 ? 0.432 : -2.714,
      sweep: 2.282,
      segs: 9,
      wall: 0.106,
      faceted: true,
    },
  )
  const shin = group(thigh, 0, -2.107)
  hinge(shin, 0, 1.192, 0.612)
  cylinder(shin, dark, 0, -1.043, 0, 0.744, 1.797, 0.604, null, 12)
  cylinder(shin, gunmetal, 0, -1.217, 0, 0.833, 0.252, 0.751, null, 12)
  for (const q of sides) {
    const x = q * 0.562
    rod(shin, silver, [x, -0.218, -0.362], [x * 0.825, -1.866, -0.308], 0.088)
    rod(shin, gunmetal, [x, -0.227, -0.362], [x * 0.924, -0.949, -0.329], 0.124)
  }
  // The forward tongue rides above the knee pin. Behind it, the split
  // at the tendon lets the upper and lower plates pass as the knee bends.
  ctx.plates(
    shin,
    (a) => {
      const front = clamp((cos(a) - 0.479) / 0.385),
        rear = clamp((-cos(a) - 0.29) / 0.492)
      const recess = clamp((abs(sin(a)) - 0.253) / 0.251)
      return [
        [-1.111 - 0.19 * recess, 0.91, 0.944],
        [-0.842, 0.967, 1],
        [-0.451 + 0.162 * front, 0.946, 0.961],
        [-0.014 + 0.291 * front - 0.442 * rear, 0.86, 0.907],
      ]
    },
    [-PI, -2.32, -1.697, -1.071, -0.42, 0.42, 1.071, 1.697, 2.32, PI],
    { segs: 3, faceted: true },
  )
  ctx.plates(
    shin,
    (a) => {
      const recess = clamp((abs(sin(a)) - 0.253) / 0.251)
      return [
        [-1.898 + 0.131 * recess, 0.727, 0.796],
        [-1.597, 0.768, 0.847],
        [-1.161 - 0.193 * recess, 0.867, 0.897],
      ]
    },
    plates,
    { segs: 3, faceted: true },
  )
  const foot = group(shin, 0, -2.089)
  foot.name = s > 0 ? '白磁一号／左足' : '白磁一号／右足'
  cylinder(foot, dark, 0, -0.01, 0, 0.567, 0.689, 0.559)
  glaze(
    foot,
    [
      [-0.634, 0.829, 1.281, 0.289],
      [-0.561, 0.887, 1.319, 0.287],
      [-0.274, 0.847, 1.307, 0.279],
    ],
    { atlas: 0, color: charcoal, segs: 12, faceted: true },
  )
  for (let i = 0; i < 6; i++) {
    const z = -0.728 + i * 0.405
    block(
      foot,
      dark,
      0,
      -0.574,
      z,
      1.66 - 0.113 * abs(i - 2.5),
      0.18,
      0.351,
      0.037,
    )
  }
  ctx.plates(
    foot,
    (a) => {
      const x = max(0, cos(a))
      return [
        [-0.326, 0.887, 1.324, 0.273],
        [-0.128, 0.84, 1.224, 0.198],
        [0.217 - 0.147 * x, 0.666, 0.9, 0.116],
      ]
    },
    [-PI, -2.123, -1.473, -0.736, -0.237, 0.237, 0.736, 1.473, 2.123, PI],
    { segs: 2, faceted: true, wall: 0.134 },
  )
  for (let j = -2; j <= 2; j++)
    block(
      foot,
      dark,
      j * 0.26,
      -0.433,
      1.597 - 0.078 * abs(j),
      0.23,
      0.249,
      0.105,
      0.032,
      [0.07, 0.268 * j, 0],
    )
  return { thigh, shin, foot, ankle: new Vector3(), align: new Quaternion() }
}

function jointAssembly(cylinder) {
  return function hinge(g, y, w, r) {
    cylinder(g, charcoal, 0, y, 0, r, w, r, Z, 14)
    for (const s of sides)
      for (const [k, [mat, scale]] of [
        [dark, 0.874],
        [gunmetal, 0.643],
        [charcoal, 0.474],
        [silver, 0.21],
      ].entries()) {
        cylinder(
          g,
          mat,
          (w / 2 + 0.029 * k) * s,
          y,
          0,
          scale * r,
          0.045,
          scale * r,
          Z,
          k === 3 ? 6 : 12,
        )
      }
  }
}

// Attach only the parts seen by the forward cameras. The interior and
// exterior reuse a single porcelain map while the pre-flight check runs.
export function inspectionArms(ctx) {
  const chest = group(ctx.root, 0, 4.41)
  const body = {
    ...ctx,
    chest,
    anchors: {},
    hinge: jointAssembly(ctx.cylinder),
    ...armourer(ctx),
  }
  return sides.map((s) => ({ s, ...armAssembly(body, s) }))
}

// The exterior diagnostic cameras see only the right greave and the left
// gauntlet. They share the standard wrist, with moving finger joints fitted
// separately so combat can still batch the whole closed hand in one draw.
export function inspectionLimbs(ctx) {
  const body = {
    ...ctx,
    chest: group(ctx.root, 0, 4.41),
    pelvis: group(ctx.root, 0, 4.888),
    anchors: {},
    hinge: jointAssembly(ctx.cylinder),
    ...armourer(ctx),
  }
  return {
    right: legAssembly(body, -1),
    left: armAssembly(body, 1, true),
  }
}

export function createMecha(map = porcelain()) {
  const ctx = rig(map, '白磁一号')
  const { root, cylinder, flat, bright } = ctx
  const pelvis = group(root, 0, 4.823),
    chest = group(pelvis, 0, -0.413),
    head = group(chest, 0, 4.887, 0.129)
  pelvis.name = '白磁一号／腰部'
  head.scale.set(1.052, 1.05, 1.052)
  const anchors = {
    head,
    core: group(chest, 0, 2.98, 1.32),
    gun: group(chest, 0, 2.978, 1.66),
    hatch: group(chest, 0, 1.34, 1.25),
  }
  anchors.jaw = group(head, 0, 0, 1)
  anchors.weak = group(chest, 0, 3.051, -1.362)
  const hinge = jointAssembly(cylinder)
  Object.assign(ctx, { pelvis, chest, head, anchors, hinge })
  const { furnace, boardingBay, leaves, backdrop } = chassis(ctx)
  anchors.backdrop = backdrop
  const parts = sides.map((s) => ({
    s,
    ...leaves(s),
    ...armAssembly(ctx, s),
    ...legAssembly(ctx, s),
  }))
  ctx.done()
  anchors.feet = parts.map((part) => part.foot)
  const swing = new Quaternion(),
    goal = new Vector3(),
    toe = new Euler()
  let time = 0,
    gait = 0,
    barrel,
    stabilizers
  function update(dt, pose = {}) {
    const {
      action = 'idle',
      progress = 0,
      side = -1,
      power = 1,
      hatch = 0,
    } = pose
    const move = clamp(abs(pose.speed || 0))
    time += dt
    gait += dt * (3 + move * 3.68)
    anchors.stride = Math.floor(gait / Math.PI + 0.5)
    const t = clamp(progress),
      hit = sin(PI * t),
      osc = sin(gait) * move
    const value = (name) => (action === name ? hit : 0)
    const strike = value('punch'),
      kick = value('kick'),
      toss = value('throw'),
      hurt = value('hit'),
      dodge = value('dodge')
    const fall = action === 'fall' ? t : 0,
      launch = value('launch'),
      stun = action === 'stun' ? 0.8 : 0
    const firing = action === 'shoot'
    const loading = action === 'charge' || firing
    const shot = loading ? discharge(pose, t) : null
    const charge = action === 'charge' ? t : firing ? 1 - shot.release : 0
    const draw = shot?.draw ?? 0,
      braceFire = shot?.brace ?? 0
    const kickback = shot?.recoil ?? 0,
      shove = shot?.shove ?? 0
    const strain = shot?.strain ?? 0,
      squeeze = shot?.squeeze ?? 0
    const spreadArms = firing ? sin(PI * clamp((shot.time - 0.06) / 1.39)) : 0
    const standby = action === 'standby' || !power || hatch > 0
    // The widened stance is established in flight. Raising the fists
    // follows compression and must not pull the feet apart on the ground.
    const launching = action === 'launch'
    const combat = standby ? 0 : launching ? (pose.guard ?? 0) : 1
    const stance = launching ? (pose.plant ?? 0) : combat
    const load =
      (pose.load ?? 0) +
      0.161 * charge +
      0.43 * braceFire +
      0.129 * squeeze -
      0.179 * kickback +
      0.174 * shove +
      0.018 * strain
    const brace = pose.brace ?? 0
    const clock = shot ? shot.time : (pose.idleTime ?? time)
    const guard = combat * (1 - charge) * (1 - fall) * (1 - toss)
    const lean =
      guard * 0.101 +
      stun * 0.27 +
      move * 0.088 +
      0.237 * strike -
      0.22 * kick -
      hurt * 0.223 +
      dodge * 0.726 +
      launch * 0.091 +
      (pose.pitch ?? 0) +
      brace * 0.062 +
      0.069 * charge +
      0.118 * braceFire -
      0.341 * kickback +
      0.084 * shove +
      0.032 * squeeze +
      0.003 * strain
    const spread = 0.149 + (0.529 - 0.151 * move - 0.21 * kick) * stance
    const yaw =
      combat * 0.019 * (1 - strike) +
      0.203 * osc -
      side * (0.537 * strike - 0.178 * kick + 0.449 * dodge) +
      0.81 * toss -
      0.207 * spreadArms -
      0.04 * braceFire +
      0.033 * kickback
    chest.rotation.set(
      lean + fall * 0.984,
      yaw,
      0.092 * hurt * side + 0.292 * dodge * side + 0.043 * spreadArms,
    )
    head.rotation.set(
      -lean * 0.708 -
        0.115 * launch +
        0.184 * fall -
        0.127 * braceFire +
        0.126 * kickback,
      -yaw * 0.86 + 0.041 * sin(clock * 1.09) * combat,
      -0.108 * dodge * side,
    )
    bright.color.setScalar(0.06 + 0.94 * clamp(power))
    const heat = shot
      ? (0.63 * draw + 0.29 * shove + 0.96 * kickback) *
        (1 - 0.9 * squeeze) *
        shot.live
      : 0
    flat.emissive.setRGB(
      0.014 * charge + 0.252 * heat,
      0.057 * charge + 0.085 * heat,
      0.135 * charge - 0.074 * heat,
    )
    furnace.visible = charge > 0.02
    furnace.scale.setScalar(
      0.401 + 0.59 * charge + 0.051 * charge * sin(clock * 28),
    )
    boardingBay(clamp(hatch), time)
    let hipHeight = 0
    for (const {
      s,
      arm,
      shoulder,
      fore,
      fist,
      thigh,
      shin,
      foot,
      ankle,
      align,
      actuate,
      panel,
    } of parts) {
      const hand = s === side ? strike : 0,
        boot = s === side ? kick : 0
      const front = s < 0 ? 1 : 0
      const pull = draw * (1 - 0.23 * front)
      actuate(clamp(hatch), charge)
      panel.position.x = s * (charge * 0.929 + 0.237 * draw + 0.076 * kickback)
      panel.position.z = charge * 0.041 - 0.173 * draw
      panel.rotation.y = (0.188 * charge + 0.18 * draw) * s
      const ready = guard * (1 - hand)
      arm.rotation.set(
        -ready * (1.082 - 0.023 * front) -
          s * 0.296 * osc * (1 - strike) -
          hand * 1.739 +
          toss * (-2.1 + 0.69 * t) -
          0.612 * hurt +
          0.228 * launch -
          0.48 * brace +
          0.71 * fall +
          0.496 * pull -
          0.312 * spreadArms +
          0.175 * kickback -
          shove * (0.13 + 0.09 * front),
        -s * (0.346 * ready + 0.21 * draw) + s * hand * 0.129,
        s *
          (0.094 +
            ready * 0.197 +
            0.475 * brace +
            0.125 * hand +
            0.288 * toss +
            0.231 * hurt +
            0.293 * charge +
            0.592 * spreadArms +
            0.118 * kickback +
            0.345 * fall),
        'YXZ',
      )
      shoulder.rotation.x = -arm.rotation.x * 0.336
      fore.rotation.x =
        -0.023 -
        ready * (1.279 - 0.273 * front + 0.063 * cos(clock * 1.891 + s)) -
        0.244 * hand -
        0.513 * brace -
        0.719 * toss -
        0.191 * charge -
        0.586 * spreadArms -
        1.328 * draw -
        0.129 * shove
      fist.rotation.set(
        -0.057 * ready + 0.151 * draw,
        (0.122 + 0.44 * draw) * s,
        0.118 * ready * s,
      )
      const step = max(0, s * cos(gait)) * move
      const planted = launching || loading ? stance : guard
      const knee =
        0.179 +
        planted * 0.662 +
        0.109 * move +
        step * 0.531 +
        1.139 * dodge +
        0.604 * stun +
        2.371 * fall
      thigh.rotation.set(
        -knee / 2 +
          s * osc * 0.369 -
          boot * 1.286 +
          dodge * 0.118 -
          0.21 * fall -
          planted * s * 0.185,
        (s * 0.481 - 0.075) * stance,
        s * spread,
        'YXZ',
      )
      shin.rotation.x = knee - 0.232 * boot
      align.setFromEuler(
        toe.set(
          -boot * 1.173 - 0.18 * step,
          s * (0.078 + 0.432 * stance) - 0.075 * stance,
          0,
          'YXZ',
        ),
      )
      ankle
        .copy(foot.position)
        .applyQuaternion(shin.quaternion)
        .add(shin.position)
        .applyQuaternion(thigh.quaternion)
      if (boot < 0.6)
        hipHeight = max(hipHeight, 0.664 - thigh.position.y - ankle.y)
    }
    pelvis.position.set(
      0.13 * osc - 0.447 * kick * side + 0.487 * dodge * side + 0.097 * load,
      standby
        ? 4.823
        : hipHeight +
            0.014 * combat * sin(clock * 2.04) -
            0.07 * fall +
            0.211 * (stance - combat) -
            1.104 * load,
      -0.241 * load - 0.282 * kickback + 0.267 * shove,
    )
    if (charge > 0.28 && !stabilizers) stabilizers = emplace(ctx)
    stabilizers?.(charge)
    if (charge > 0.78 && !barrel) barrel = kiln(ctx)
    barrel?.(shot, charge, pose.aim)
    const grounded =
      launching || loading || (action === 'idle' && !move && !standby)
    for (const { thigh, shin, foot, ankle, align } of parts) {
      // Lock each sole to its own mark. Even the normal guard is staggered,
      // so a single pelvis offset would leave one heel above the ground.
      if (grounded) {
        const a = -shin.position.y,
          b = -foot.position.y
        goal.copy(ankle).sub(pelvis.position)
        goal.y = 0.664 - thigh.position.y - pelvis.position.y
        const cosine = (goal.lengthSq() - a * a - b * b) / (2 * a * b)
        shin.rotation.x = Math.acos(Math.min(1, max(-1, cosine)))
        // The first swing is in the knee plane. Rotate the entire chain to
        // meet the target without disturbing the foot's original toe angle.
        ankle
          .copy(foot.position)
          .applyQuaternion(shin.quaternion)
          .add(shin.position)
          .applyQuaternion(thigh.quaternion)
        swing.setFromUnitVectors(ankle.normalize(), goal.normalize())
        thigh.quaternion.premultiply(swing)
      }
      // Cancel the entire leg rotation before applying toe-out and pitch.
      foot.quaternion
        .copy(thigh.quaternion)
        .multiply(shin.quaternion)
        .invert()
        .multiply(align)
    }
  }
  update(0)
  return { root, anchors, update }
}
