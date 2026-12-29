import { Euler, MathUtils, Quaternion, Vector3 } from 'three'
import { claw, plant } from './beastIK.js'

const { smoothstep: ease, lerp, clamp } = MathUtils
const { sin, cos, PI } = Math

// Cut 8 starts mid-stride. Use the same clock for the walk out of the
// crater, the footfalls on either side of the house and the sound cues.
export const march = {
  entrance: 3.61,
  pass: 3.17,
  step: 1,
  first: 0.59,
  speed: 1.86,
  x: 1.95,
  z: -9.7,
}

export const impact = {
  tile: 1.24,
  timber: 1.41,
  ground: 1.72,
  rubble: 0.613,
}

export function houseCrush(
  { monster, arena, camera, fx, look, shake },
  house,
  cart,
) {
  const { root, rig } = monster
  const { body, torso, neck, skull, jaw, limbs, tail } = rig
  const left = limbs.find((l) => l.s === 1)
  const right = limbs.find((l) => l.s === -1)
  const feet = limbs.map((limb) => ({
    s: limb.s,
    plantFoot: plant(limb, body),
  }))
  const pole = new Vector3()
  const palm = claw(left, body, torso, pole)
  const balance = claw(right, body, torso)
  const { ridge, z } = house
  const x = house.x - house.w / 2
  const contactX = x + 0.79
  const yaw = 0.55
  // The lowest point on the palm pad in wrist coordinates is (0,-.641,.219).
  const palmX = contactX - 0.219 * sin(yaw)
  const palmZ = z - 0.219 * cos(yaw)
  const { first, step, speed } = march
  const gaze = new Quaternion(),
    angles = new Euler()
  const joints = [
    left.arm,
    left.fore,
    left.wrist,
    right.arm,
    right.fore,
    right.wrist,
  ]
  const roarPose = joints.map(() => new Quaternion())

  return (t, dt, passing = false) => {
    const phase = (t - first) / step
    const weight = -sin(PI * (phase - 0.08))
    const bob = cos(2 * PI * phase)
    const swing = cos(PI * (phase - 0.04))
    const press =
      ease(t, impact.tile - 0.07, impact.ground + 0.02) -
      ease(t, impact.ground + 0.07, impact.ground + 0.6)
    const roarTime = ease(t + march.entrance, 0.71, 2.93)
    const roar = sin(PI * roarTime)
    monster.update(dt, { action: 'roar', progress: roarTime })
    root.position.set(march.x + 0.22 * weight, 0, march.z + speed * t)
    body.position.y = 3.76 - 0.099 * bob - 0.182 * press
    body.rotation.z = -0.047 * weight - 0.038 * press
    torso.rotation.set(
      0.043 - 0.23 * roar + 0.073 * press,
      -0.101 * swing,
      0.03 * weight - 0.122 * press,
    )
    for (const { s, plantFoot } of feet) {
      // The foot stays on its world-space footprint until toe-off. The
      // other leg passes it in the air, with a short double support phase.
      const cycle = MathUtils.euclideanModulo(phase - (s > 0 ? 1 : 0), 2)
      const air = ease(cycle, 1.16, 2)
      const lift = sin(air * PI)
      const stride = (0.58 - cycle + 2 * air) * speed * step
      plantFoot(
        s * (1.82 + 0.091 * lift) - 0.22 * weight,
        (s > 0 ? 0.8644 : 0.83) + 0.69 * lift,
        stride - 0.167,
        s > 0 ? 0.23 : -0.11,
        0.25 * sin(air * 2 * PI),
      )
    }

    // Counter the shoulder swing at the neck. Keep looking up the valley
    // even while the left shoulder yields under the weight of the arm.
    gaze.setFromEuler(angles.set(0.005 - 0.36 * roar + 0.014 * bob, 0, 0))
    neck.quaternion
      .copy(body.quaternion)
      .multiply(torso.quaternion)
      .invert()
      .multiply(gaze)
    skull.rotation.set(0.028 - 0.17 * roar, 0, 0.018 * weight)
    jaw.rotation.x -= 0.158 * roarTime
    for (const [i, bone] of tail.entries()) {
      bone.rotation.y -= 0.074 * sin(PI * phase - i * 0.56)
      bone.rotation.x += i === 0 ? 0.061 * press : 0.007 * press
    }
    // Let the arm already raised in the entrance fall straight into the
    // next walking swing. No fresh wind-up or pause above the building.
    const blend = ease(t, -1.91, -0.87)
    if (blend < 1) {
      for (const { s, arm, fore } of limbs) {
        arm.rotation.z += s * 0.062
        if (s > 0) {
          arm.rotation.x -= 0.566
          fore.rotation.x -= 0.561
        }
      }
      if (blend === 0) return
      joints.forEach((joint, i) => roarPose[i].copy(joint.quaternion))
    }
    balance(
      -3.48 - 0.21 * press,
      2.24 - 0.079 * bob - 0.197 * swing + 0.15 * press,
      2.04 - 1.02 * swing,
      -0.18,
      -0.086,
      0.02,
    )
    const over = ease(t, -1.48, impact.tile)
    const release = ease(t, impact.ground, 2.89)
    const free = ease(t, impact.ground + 0.04, impact.ground + 0.75)
    const drive = clamp((t - impact.tile) / (impact.ground - impact.tile), 0, 1)
    const crush = drive * (0.52 + 0.48 * drive)
    const ceiling = lerp(ridge, impact.rubble, crush)
    const roll = over - release
    const wristX = lerp(3.27, palmX - root.position.x, roll)
    const wristZ = lerp(
      palmZ - root.position.z + 0.91 * Math.min(0, t - impact.tile),
      2.1 + 1.18 * swing,
      release,
    )
    const wristY = lerp(
      ceiling + 0.641 + 0.74 * Math.max(0, impact.tile - t) + 0.67 * (1 - over),
      2.26 + 0.12 * swing,
      free,
    )
    pole.set(0.93 - 0.49 * roll, -0.53 + 1.27 * roll, -1)
    palm(
      wristX,
      wristY,
      wristZ,
      lerp(0.19, yaw, roll),
      -0.62 * (1 - over) - 0.19 * free,
      0,
    )
    if (blend < 1)
      joints.forEach((joint, i) =>
        joint.quaternion.slerp(roarPose[i], 1 - blend),
      )
    const open = ease(t, -1.14, 1.04) - free
    for (const [i, digit] of left.digits.entries())
      digit.rotation.set(
        -(0.73 + 0.04 * crush) * open + (0.1 + 0.04 * i) * release,
        (i - 1.5) * 0.135 * open,
        0,
      )
    left.thumb.rotation.set(-0.51 * open, 0, -0.49 * open)
    if (!passing) return
    arena.debris(house, crush, ceiling)
    const age = t - impact.tile
    const ground = t - impact.ground
    fx.burst(
      age,
      contactX,
      ridge - 0.054,
      z,
      0.89,
      [0x514d5d, 0x383a45, 0x656167, 0x926856],
      0x9e7040,
    )
    fx.burst(
      t - impact.timber,
      x + 3.13,
      2.52,
      z + 2.52,
      0.9,
      [0x514d5d, 0x926856, 0x382f23, 0x9499a0],
      0x785a46,
    )
    fx.plume(age, contactX, 2.71, z + 0.48, 0.71, false, true)
    fx.plume(t - impact.timber, x + 4.33, 1.38, z + 2.4, 1.03, false, true)
    fx.plume(ground + 0.1, x + 2.67, 0, z + 1.12, 1.35, false, true)
    const h = clamp(ground / 0.5, 0, 1)
    cart.position.set(
      10.86 + 0.72 * h,
      0.149 + 1.91 * h * (1 - h),
      0.87 + 0.33 * h,
    )
    cart.rotation.set(
      0.185 * sin(2 * PI * h),
      -0.682 - 0.286 * h,
      -0.322 * sin(PI * h),
    )

    // Track the passing face and let the falling roof leave the frame.
    const portrait = 1 - ease(camera.aspect, 0.53, 1.05)
    const follow = ease(t, 1.61, march.pass)
    look(
      5.9 + 1.29 * t - 0.77 * portrait,
      3.58 + 1.07 * ease(t, 0, 1.43) - 1.52 * follow,
      10.61 - 1.08 * t + 1.46 * portrait,
      5.2 - 0.16 * portrait - 2.35 * follow,
      4.37 - 0.72 * ease(t, 1.22, 1.78) + 0.57 * follow,
      z + 1.7 * follow,
      43.4 + 2.1 * follow + 1.81 * portrait,
    )
    for (let i = 0; i < 3; i++) shake(t - first - i * step, 0.052)
    shake(age, 0.108)
    shake(ground, 0.23)
  }
}
