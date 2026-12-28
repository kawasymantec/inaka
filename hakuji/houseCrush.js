import { MathUtils, Vector3 } from 'three'
import { claw, plant } from './beastIK.js'

const { smoothstep: ease, lerp, clamp } = MathUtils
const { sin, cos, PI } = Math

// Cut 8. The first strike breaks the tiles. The second impact is the
// frame of the house bottoming out under the weight of the shoulder.
export const impact = {
  swing: 0.88,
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
  const plantLeft = plant(left, body)
  const plantRight = plant(right, body)
  // The left elbow trails behind the hand, clear of the gable.
  const pole = new Vector3()
  const strike = claw(left, body, torso, pole)
  const balance = claw(right, body, torso)
  const { ridge, z } = house
  const x = house.x - house.w / 2
  const contactX = x + 1.73
  const startX = 1.5,
    startZ = -2.922
  const yaw = 1.09
  // The lowest point on the palm pad in wrist coordinates is (0,-.641,.219).
  const palmX = contactX - 0.219 * sin(yaw)
  const palmZ = z - 0.219 * cos(yaw)

  return (t, dt) => {
    const age = t - impact.tile
    const ground = t - impact.ground
    const load = ease(t, 0, 0.23) * (1 - ease(t, 0.23, 0.61))
    const lift = ease(t, 0.21, 0.85)
    const swing = clamp((t - impact.swing) / (impact.tile - impact.swing), 0, 1)
    const high = lift * (1 - swing * swing)
    const drive = clamp(age / (impact.ground - impact.tile), 0, 1)
    const crush = drive * (0.52 + 0.48 * drive)
    const drop = ease(t, 0.94, 1.81)
    const recover = ease(t, 1.98, 3.15)
    const crouch = drop - recover
    const withdraw = ease(t, 2.07, 3.13)
    const press = ease(t, 0.77, 1.34) - recover
    const hit = sin(PI * ease(ground, 0, 0.26))
    const turn = ease(t, 0, 0.64) - ease(t, 2.04, 3.1)
    const dx = -0.17 * load + 0.16 * press + 0.26 * crouch
    root.position.set(startX + dx, 0, startZ)
    monster.update(dt, { action: 'roar', progress: 0.28 * high })
    body.position.y =
      3.89 - 0.245 * load + 0.115 * high - 0.99 * crouch - 0.113 * hit
    body.rotation.z = 0.04 * load - 0.17 * crouch
    torso.rotation.set(
      0.079 * load - 0.17 * high + 0.204 * crouch,
      0.01 + 0.034 * turn - 0.078 * high,
      0.11 * high - 0.191 * crouch - 0.055 * hit,
    )
    neck.rotation.set(
      0.116 * turn - 0.14 * crouch,
      0.142 + 0.62 * turn,
      0.08 * crouch,
    )
    skull.rotation.set(
      0.26 + 0.04 * high - 0.21 * crouch - 0.24 * recover,
      0.27 * turn,
      0.115 * crouch,
    )
    jaw.rotation.x += 0.106 * sin(PI * swing) - 0.21 * crouch
    plantLeft(1.87 - dx, 0.8644, -0.09, 0.23)
    plantRight(-1.95 - dx, 0.83, -0.09, -0.11)
    balance(
      -3.56 - 0.7 * high - 0.49 * press,
      2.05 + 0.64 * high - 0.56 * crouch,
      2.24 - 1.02 * high + 0.45 * crouch,
      -0.19,
      -0.08,
      0.08,
    )
    for (const [i, bone] of tail.entries()) {
      bone.rotation.y -= (0.12 * high - 0.083 * crouch) * (1 - i * 0.088)
      bone.rotation.x += i === 0 ? 0.16 * crouch : 0.022 * crouch
    }
    // Open the palm above the ridge. Keep the heel of the hand planted as
    // the fingers spread across the near slope, then peel it off the rubble.
    const ceiling = lerp(ridge, impact.rubble, crush)
    const over = ease(t, 0.19, 0.94)
    const level = ease(t, 0.35, 1.18)
    const wristX =
      lerp(5.18, palmX, over) + 0.25 * sin(PI * over) - 2.28 * withdraw
    const wristZ = lerp(1, palmZ, ease(t, 0.25, 1.06)) + 4.58 * withdraw
    const wristY =
      ceiling +
      0.641 +
      4.13 * high +
      0.13 * (1 - lift) -
      0.16 * load +
      2.43 * withdraw
    // Sweep the elbow out in an arc as the palm rolls over. A linear
    // elbow target here would cross the upper arm and flip its bend.
    const roll = ease(t, 0.06, 0.78) - ease(t, 2.05, 3.12)
    pole.set(
      -0.17 + 0.44 * roll + 0.6 * sin(PI * roll),
      -cos(2.48 * roll),
      -0.27 - 0.82 * roll,
    )
    strike(
      wristX - root.position.x,
      wristY,
      wristZ - startZ,
      0.24 + (yaw - 0.24) * ease(t, 0.3, 1.08) - 0.86 * withdraw,
      -1.17 * (1 - level) - 0.24 * withdraw,
      0,
    )
    const open = ease(t, 0.15, 1.15) - ease(t, 2.04, 2.82)
    for (const [i, digit] of left.digits.entries())
      digit.rotation.set(
        -(0.73 + 0.04 * crush) * open + (0.1 + 0.04 * i) * withdraw,
        (i - 1.5) * 0.17 * open,
        0,
      )
    left.thumb.rotation.set(-0.51 * open, 0, -0.49 * open)
    arena.debris(house, crush, ceiling)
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

    const portrait = 1 - ease(camera.aspect, 0.53, 1.05)
    const pan = ease(t, 0.24, 1.22)
    const follow = ease(t, 1.13, 1.96)
    look(
      7.78 + 3.33 * pan - 1.45 * portrait,
      3.91 + 1.56 * pan + 0.57 * follow,
      11 - 2.16 * pan + 1.42 * portrait,
      4.98 + 0.74 * pan - 0.4 * portrait - 0.99 * recover,
      4.85 +
        1.51 * lift -
        1.51 * ease(t, 0.93, 1.42) -
        1.85 * follow +
        1.62 * recover,
      z + 1.12,
      47.5 + 2.7 * lift - 6 * follow,
    )
    shake(age, 0.108)
    shake(ground, 0.258)
  }
}
