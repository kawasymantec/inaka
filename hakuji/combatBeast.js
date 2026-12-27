import { MathUtils, Quaternion, Euler, Vector3 } from 'three'
import { plant } from './stomp.js'

const { cos, sin, sqrt, max, PI } = Math
const { clamp, lerp, smoothstep: ease } = MathUtils

// Solve in the combat pivot's frame. Keep the elbow outside the breastplate
// and behind the palm, even when the claw crosses the centre of the chest.
function claw({ arm, fore, wrist, digits, thumb, s }, body, torso) {
  const a = fore.position.length(),
    b = wrist.position.length()
  const upper = fore.position.clone().normalize()
  const lower = wrist.position.clone().normalize()
  const direction = new Vector3(),
    elbow = new Vector3()
  const orientation = new Quaternion(),
    inverse = new Quaternion()
  const angles = new Euler()
  return (x, y, z, turn, pitch, curl) => {
    orientation.copy(body.quaternion).multiply(torso.quaternion)
    direction
      .set(x, y, z)
      .sub(body.position)
      .applyQuaternion(inverse.copy(orientation).invert())
      .sub(arm.position)
    const d = clamp(direction.length(), 1.67, a + b - 0.012)
    const reach = (a * a - b * b + d * d) / (2 * d)
    direction.normalize()
    elbow.set(s * 0.96, -0.138, -1).applyQuaternion(inverse)
    elbow.addScaledVector(direction, -elbow.dot(direction)).normalize()
    elbow
      .multiplyScalar(sqrt(max(0, a * a - reach * reach)))
      .addScaledVector(direction, reach)
    direction.multiplyScalar(d).sub(elbow)
    arm.quaternion.setFromUnitVectors(upper, elbow.normalize())
    direction.applyQuaternion(inverse.copy(arm.quaternion).invert())
    fore.quaternion.setFromUnitVectors(lower, direction.normalize())
    wrist.quaternion
      .copy(orientation)
      .multiply(arm.quaternion)
      .multiply(fore.quaternion)
      .invert()
      .multiply(inverse.setFromEuler(angles.set(pitch, turn, 0, 'YXZ')))
    for (const [i, digit] of digits.entries())
      digit.rotation.x = curl * (0.78 + i * 0.075)
    thumb.rotation.x = curl * 0.57
  }
}

// Combat takes exclusive control of the hocks, counterweight and talons.
// Restore joints absent from the film poses on the first non-combat frame.
export function combatMotion({ body, torso, neck, skull, jaw, tail, limbs }) {
  const home = new Vector3(0, 3.89, -3.15)
  const paws = limbs.map((l) => ({
    s: l.s,
    plant: plant(l, body),
    claw: claw(l, body, torso),
  }))
  let active = false,
    walk = 0,
    strafe = 0,
    previous = 'idle',
    lastFrame = 0
  function reset() {
    if (!active) return
    active = false
    previous = 'idle'
    walk = strafe = 0
    body.position.copy(home)
    body.quaternion.identity()
    for (const { calf, digits, thumb } of limbs) {
      calf.quaternion.identity()
      for (const d of digits) d.rotation.x = 0
      thumb.rotation.x = 0
    }
  }

  function frame(p, time, pace, dt) {
    active = true
    const {
      side = -1,
      phase = 1,
      action: current = 'idle',
      progress = 0,
      thrown,
    } = p
    const throwing = thrown !== undefined
    // A combo can interrupt a raised fist or even an overhead slam. Carry
    // the actual strike into the stagger rather than snapping back to idle.
    const interrupted = current === 'stun' && progress < 0.048
    if (!interrupted) {
      previous = current
      lastFrame = progress
    }
    const action = previous,
      t = lastFrame
    const carry = interrupted ? 1 - ease(progress, 0, 0.048) : 1
    const wind = (a, b, c, d) => carry * ease(t, a, b) * (1 - ease(t, c, d))
    const punch = action === 'punch',
      sweep = action === 'sweep'
    const pull = punch
      ? wind(0.01, 0.28, 0.32, 0.454)
      : sweep
        ? wind(0, 0.28, 0.32, 0.465)
        : 0
    const cross = punch ? wind(0.295, 0.483, 0.577, 0.873) : 0
    const follow = punch ? wind(0.46, 0.65, 0.68, 0.977) : 0
    const cut = sweep ? wind(0.23, 0.436, 0.671, 0.937) : 0
    const sweepAngle = sweep ? ease(t, 0.375, 0.726) : 0
    const twist = (1 - 2 * sweepAngle) * cut
    // Lift the leading foot during the wind-up, then leave it firmly
    // planted from the first active frame through the follow-through.
    const stamp = punch || sweep ? wind(0.204, 0.417, 0.693, 0.951) : 0
    const high = action === 'slam' ? wind(0.025, 0.298, 0.334, 0.5) : 0
    const slam = action === 'slam' ? wind(0.343, 0.5, 0.623, 0.963) : 0
    const squat = action === 'rush' ? wind(0.012, 0.24, 0.31, 0.41) : 0
    const rush = action === 'rush' ? wind(0.272, 0.413, 0.681, 0.865) : 0
    const stop = action === 'rush' ? wind(0.643, 0.745, 0.772, 0.978) : 0
    const hurt = action === 'hit' ? wind(0, 0.232, 0.306, 0.98) : 0
    const stun =
      current !== 'stun'
        ? 0
        : ease(progress, 0, 0.091) *
          (throwing
            ? 1 - ease(thrown, 0.015, 0.361)
            : 1 - ease(progress, 0.88, 1))
    const lift = throwing
      ? ease(thrown, 0, 0.51) * (1 - ease(thrown, 1.085, 1.32))
      : 0
    const air = throwing
      ? ease(thrown, 0.366, 0.821) * (1 - ease(thrown, 0.948, 1.304))
      : 0
    const impact = throwing
      ? ease(thrown, 1.18, 1.319) * (1 - ease(thrown, 1.342, 1.57))
      : 0
    const charge =
      action === 'charge'
        ? carry * ease(t, 0, 0.84)
        : action === 'beam'
          ? carry * (1 - ease(t, 0, 0.11))
          : 0
    const beam = action === 'beam' ? wind(0, 0.117, 0.922, 1) : 0
    const locked = charge + beam
    const recoil = beam * (0.5 + 0.5 * cos(time * 20.3))
    const anger = phase === 3 ? 1 : 0
    const breath = sin(time * 2.26) + 0.28 * sin(time * 4.31)
    const lag = sin(time * 2.26 - 0.61)
    const scan =
      (0.072 * sin(time * 0.97) + 0.064 * sin(time * 2.63)) * (1 - locked)
    const flutter = sin(time * 12.6) * stun
    const alpha = 1 - Math.exp(-dt * 13)
    walk = lerp(walk, p.speed || 0, alpha)
    strafe = lerp(strafe, p.strafe || 0, alpha)
    const step = walk * sin(pace)
    const lead =
      0.85 * cross + 0.53 * follow + 0.77 * cut + 0.89 * rush + 0.56 * slam
    const lean =
      0.26 * slam +
      0.217 * stun +
      0.211 * rush +
      0.174 * impact -
      0.281 * high -
      0.195 * hurt -
      0.142 * charge +
      0.092 * beam
    const turn =
      side *
      (0.36 * pull -
        0.436 * cross -
        0.222 * follow +
        0.731 * twist -
        0.497 * rush +
        0.15 * hurt)
    const roll =
      side *
      (0.113 * pull -
        0.086 * cross +
        0.121 * twist -
        0.176 * rush +
        0.107 * hurt +
        0.074 * stun)
    const weight =
      0.093 * breath +
      0.173 * step -
      0.272 * walk * cos(pace) -
      side *
        (0.27 * pull -
          0.344 * stamp +
          0.214 * twist -
          0.321 * rush +
          0.251 * stun)
    const dip =
      0.093 * walk +
      0.114 * anger +
      0.264 * pull +
      0.257 * cut +
      0.334 * lead +
      0.577 * slam +
      0.42 * squat +
      0.322 * rush +
      0.391 * stop +
      0.84 * stun +
      0.961 * impact
    body.position.set(
      weight,
      3.84 + 0.054 * breath - 0.113 * walk * cos(2 * pace) - dip + 0.151 * high,
      home.z +
        0.68 * lead -
        0.295 * pull -
        0.16 * charge -
        0.224 * hurt -
        0.43 * squat,
    )
    body.rotation.set(
      -1.14 * air,
      0.228 * turn,
      0.27 * roll + 0.251 * air * side,
    )
    torso.rotation.set(
      0.027 * lag + lean + 0.051 * anger,
      0.772 * turn + 0.1 * step + 0.54 * scan,
      0.73 * roll - 0.049 * step + 0.027 * flutter,
    )
    // Eyes lead the swipe and settle on the beam axis before discharge.
    neck.rotation.set(
      -0.51 * lean - 0.107 * high + 0.238 * stun + 0.095 * stop,
      -0.55 * turn + 0.61 * scan - 0.045 * step,
      0.078 * flutter - 0.27 * roll,
    )
    skull.rotation.set(
      -0.46 * lean -
        0.061 * breath * (1 - locked) +
        0.089 * beam +
        0.231 * stun +
        0.151 * hurt -
        0.099 * charge +
        0.023 * recoil,
      -0.384 * turn + scan - 0.067 * step,
      0.078 * lag * (1 - locked) - side * 0.194 * hurt + 0.153 * air,
    )
    jaw.rotation.x =
      0.364 +
      0.068 * lag +
      0.097 * anger +
      0.31 * high +
      0.258 * cut +
      0.222 * cross +
      0.222 * rush +
      0.345 * charge +
      0.427 * beam +
      0.036 * recoil +
      0.136 * hurt -
      0.186 * stun +
      0.28 * lift
    const tailDrive =
      side * (0.167 * twist + 0.119 * pull - 0.211 * cross - 0.117 * rush)
    for (const [i, bone] of tail.entries()) {
      const ripple = time * (2.51 + anger * 0.37) - i * 0.518
      bone.rotation.set(
        (i === 0 ? -0.482 + 0.159 * dip + 1.09 * air : 0.072) +
          0.019 * sin(ripple) +
          0.032 * high,
        0.113 * cos(ripple - 0.391) +
          tailDrive * (1 - i * 0.126) +
          0.063 * step,
        0.024 * sin(ripple + 0.8),
      )
    }

    for (const paw of paws) {
      const { s } = paw
      const leading = s === side
      const foot = max(0, s * cos(pace))
      // The planted foot moves back linearly against the advance.
      // The swing leg traces an arc, reaching full extension at contact.
      const travel = s * (foot ? sin(pace) : (2 / PI) * Math.asin(sin(pace)))
      const stepIn = leading ? (punch ? 1.362 : 0.816) * stamp : 0
      const x = s * 1.936 + 0.826 * strafe * travel
      const z =
        walk *
          (1.17 + 0.649 * rush - 2.34 * squat) *
          travel *
          (1 - Math.abs(strafe)) +
        stepIn
      const knee =
        0.49 * walk * foot * foot +
        0.38 * lift +
        0.773 * air +
        0.441 * leading * sin(PI * stamp)
      paw.plant(
        x - weight,
        // Different basalt spurs set the actual sole on each side.
        (s > 0 ? 0.8644 : 0.83) + knee,
        z + home.z - body.position.z,
        s * 0.139 + (leading && sweep ? 0.226 * stamp * s : 0),
      )
      let hx = s * (3.322 + 0.196 * lag + 0.247 * walk + 0.28 * anger) + weight
      let hy =
        2.345 +
        0.146 * breath +
        0.292 * anger +
        0.519 * foot * walk +
        0.32 * s * step
      let hz = 2.146 - 0.693 * s * step - 0.06 * anger
      let yaw = -s * 0.13,
        pitch = -0.046,
        curl = 0.13 + 0.063 * lag + 0.082 * anger
      function pose(amount, px, py, pz, az, ax, fingers) {
        hx = lerp(hx, px, amount)
        hy = lerp(hy, py, amount)
        hz = lerp(hz, pz, amount)
        yaw = lerp(yaw, az, amount)
        pitch = lerp(pitch, ax, amount)
        curl = lerp(curl, fingers, amount)
      }
      if (leading) {
        pose(pull, 5.44 * s, 5.46, 0.31, -s * 0.332, -0.428, 0.423)
        pose(cross, s * 0.49, 5.4, 6.011, -s * 0.11, -0.106, 0.605)
        pose(follow, -s * 0.81, 3.176, 4.87, -s * 0.529, 0.078, 0.27)
        const arc = 1.247 * (1 - 2 * sweepAngle)
        pose(
          cut,
          s * 5.927 * sin(arc),
          3.688 + 0.418 * cos(arc),
          5.941 * cos(arc),
          s * (arc - 0.28),
          -0.114,
          0.026,
        )
      } else {
        pose(pull, 2.913 * s, 3.84, 3.152, -s * 0.37, -0.26, 0.11)
        pose(
          clamp(cross + follow + cut, 0, 1),
          s * 4.95,
          3.038,
          -0.23,
          -s * 0.174,
          -0.234,
          0.383,
        )
      }
      pose(high, 3.892 * s, 9.158, 2.733, -s * 0.218, -0.991, 0.325)
      pose(slam, 2.462 * s, 1.413, 2.846, 0, 0, 0)
      pose(squat, 4.238 * s, 1.748, 1.966, -0.14 * s, -0.037, 0.084)
      pose(
        rush,
        4.136 * s,
        3.217 + 0.768 * s * step,
        leading ? -0.801 : 1.483,
        -s * 0.19,
        -0.258,
        0.512,
      )
      pose(stop, 3.79 * s, 1.886, 2.624, -s * 0.093, -0.107, 0.148)
      pose(charge, s * 4.546, 3.97, 1.091, -s * 0.298, -0.342, 0.487)
      pose(
        beam,
        s * 3.962,
        1.837 + 0.095 * recoil,
        2.499,
        -s * 0.195,
        -0.13,
        0.237,
      )
      pose(
        hurt,
        s * 4.63,
        4.135 + 0.37 * s * side,
        1.42,
        -s * 0.245,
        -0.577,
        0.131,
      )
      pose(
        stun,
        s * 3.25,
        1.646 + 0.132 * s * side,
        2.683,
        -s * 0.165,
        -0.078,
        0.025,
      )
      pose(
        lift,
        s * (4.227 + 0.531 * air),
        4.343 + 1.526 * air,
        1.681 - 0.91 * air,
        -s * 0.154,
        -0.68,
        0.44,
      )
      pose(impact, s * 4.248, 1.679, 1.331, -s * 0.32, -0.061, 0.082)
      paw.claw(hx, hy, hz, yaw, pitch, curl)
    }
  }
  return { frame, reset }
}
