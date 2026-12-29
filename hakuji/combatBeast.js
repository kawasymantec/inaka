import { MathUtils, Vector3, Quaternion } from 'three'
import { claw, plant } from './beastIK.js'
import { takedown } from './battleRules.js'

const { cos, sin, max, PI } = Math
const { clamp, lerp, smoothstep: ease } = MathUtils

// Keep the open throat, hot dorsal blades and the recoil of the bellow
// together even if an update steps across the throw / recovery boundary.
export function bellow(t) {
  const { roar, end } = takedown
  return ease(t, roar - 0.18, roar + 0.15) * (1 - ease(t, end - 0.73, end))
}

// Combat takes exclusive control of the hocks, counterweight and talons.
// Restore joints absent from the film poses on the first non-combat frame.
export function combatMotion({ body, torso, neck, skull, jaw, tail, limbs }) {
  const home = new Vector3(0, 3.89, -3.15)
  const spine = new Vector3(0, 0, 1)
  const lateral = new Vector3(1, 0, 0)
  const tumble = new Quaternion()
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
    const { release, impact, unroll, brace, roar, end } = takedown
    const lift = throwing
      ? ease(thrown, 0, release + 0.1) *
        (1 - ease(thrown, impact - 0.29, impact))
      : 0
    const air = throwing
      ? ease(thrown, release - 0.044, 0.742) *
        (1 - ease(thrown, 0.756, impact - 0.07))
      : 0
    const fall = throwing ? ease(thrown, 0.868, impact) : 0
    const heave = throwing ? ease(thrown, brace, roar - 0.11) : 0
    const prone = fall * (1 - heave)
    const flank = throwing
      ? ease(thrown, 0.745, impact) * (1 - ease(thrown, unroll, brace))
      : 0
    const turnOver = 4 * flank * (1 - flank)
    const rebound = throwing ? sin(PI * ease(thrown, impact, impact + 0.35)) : 0
    const yell = throwing ? bellow(thrown) : 0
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
      0.211 * rush -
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
      0.84 * stun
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
    if (fall > 0) {
      // The left shoulder and cheek take the blow. The head rebounds,
      // waits on the ground, then leads the turn back onto both palms.
      const look = ease(thrown, brace - 0.4, brace + 0.38)
      const thrust = ease(thrown, brace, brace + 0.98)
      const tense = sin(PI * ease(thrown, brace + 0.66, roar))
      const growl = sin((thrown - roar) * 21) * yell
      body.position.x *= 1 - prone
      body.position.y = lerp(body.position.y, 1.84 + 0.097 * rebound, prone)
      body.position.y -= 0.19 * tense
      body.rotation.x = lerp(body.rotation.x, 0.033, prone)
      body.rotation.z = lerp(body.rotation.z, 0.02, prone)
      torso.rotation.x =
        lerp(
          torso.rotation.x,
          0.747 - 0.247 * thrust - 0.056 * rebound,
          prone,
        ) -
        0.214 * yell
      torso.rotation.y = lerp(torso.rotation.y, 0.09 - 0.16 * thrust, prone)
      torso.rotation.z =
        lerp(torso.rotation.z, 0.191 - 0.15 * look, prone) + 0.026 * growl
      neck.rotation.x =
        lerp(neck.rotation.x, -0.54 - 0.136 * look + 0.215 * thrust, prone) -
        0.149 * yell
      neck.rotation.y = lerp(neck.rotation.y, -0.04 + 0.136 * look, prone)
      neck.rotation.z = lerp(neck.rotation.z, 0.08, prone)
      skull.rotation.x =
        lerp(skull.rotation.x, -0.24 - 0.134 * look - 0.092 * rebound, prone) -
        0.201 * yell +
        0.026 * growl
      skull.rotation.y = lerp(skull.rotation.y, 0.03, prone)
      skull.rotation.z = lerp(skull.rotation.z, 0.14 - 0.27 * look, prone)
      jaw.rotation.x =
        lerp(jaw.rotation.x, 0.095 + 0.178 * look, prone) +
        0.521 * yell +
        0.039 * growl
      torso.rotation.z *= 1 - flank
      torso.rotation.y = lerp(torso.rotation.y, 0.036, flank)
      neck.rotation.y = lerp(neck.rotation.y, -1.045 + 0.11 * rebound, flank)
      skull.rotation.y = lerp(skull.rotation.y, -0.426, flank)
      skull.rotation.z = lerp(skull.rotation.z, 0.03, flank)
    }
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
      if (fall > 0) {
        const wave = sin(PI * ease(thrown - i * 0.047, impact, brace))
        bone.rotation.x = lerp(
          bone.rotation.x,
          i ? 0.019 : -0.259 + 0.112 * wave,
          prone,
        )
        bone.rotation.y = lerp(bone.rotation.y, 0.048 - 0.097 * wave, prone)
        bone.rotation.y = lerp(bone.rotation.y, i === 0 ? 0.224 : -0.014, flank)
      }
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
      // The legs splay in flight. Gather the hind feet under the hips
      // in sequence while both forelimbs still carry the chest.
      const stepUp = fall
        ? ease(thrown, brace + s * 0.14, brace + 0.38 + s * 0.14)
        : 0
      const sprawl = fall * (1 - stepUp)
      const knee =
        0.49 * walk * foot * foot +
        0.38 * lift +
        0.773 * air +
        0.194 * sin(PI * stepUp) +
        0.441 * leading * sin(PI * stamp)
      paw.plant(
        x -
          body.position.x +
          0.54 * s * sprawl +
          (s > 0 ? -0.594 : 0.61 - 0.44 * turnOver * flank) * flank,
        // Different basalt spurs set the actual sole on each side.
        (s > 0 ? 0.8644 : 0.83) + knee + (s > 0 ? -0.679 : 0.009) * flank,
        z + home.z - body.position.z - 0.58 * sprawl,
        s * (0.139 + 0.174 * sprawl) +
          (leading && sweep ? 0.226 * stamp * s : 0),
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
      if (fall > 0) {
        // Uncurl the talons on landing. Both hands are fixed to the soil
        // while the shoulders rise, then peel away one at a time.
        const push = ease(
          thrown,
          brace + 0.57 + s * 0.094,
          roar - 0.23 + s * 0.092,
        )
        const offset =
          s > 0 ? 0.45 * (1 - ease(thrown, impact, impact + 0.104)) : 0
        pose(fall * (1 - push), s * 4.31, 1.408 + offset, 3.15, -s * 0.13, 0, 0)
        pose(
          push * (1 - ease(thrown, end - 0.78, end)),
          s * (4.21 + 0.68 * yell),
          3.23 + 0.844 * yell,
          1.94 - yell,
          -s * 0.31,
          -0.35,
          0.533,
        )
      }
      if (s < 0) {
        pose(flank, -2.24, -3.48, 2.19, -0.22, 0.02, 0.056)
        // The trapped arm has to come out from under the shoulder before
        // its palm can take weight. Keep the elbow down during that arc.
        hx +=
          2.37 * turnOver +
          0.43 * ease(flank, 0.49, 0.67) * (1 - ease(flank, 0.944, 1))
        hy += 1.95 * turnOver
        hz += 2.07 * turnOver
      } else pose(flank, -0.53, -2.19, 1.24, -0.32, -0.128, 0.37)
      paw.claw(hx, hy, hz, yaw, pitch, curl)
    }
    if (flank > 0) {
      // Rotate the entire IK pose, including tail, around the spine.
      // The shoulder is wider than the hip, so the long axis must tilt
      // a little too. Follow the outside of the elbow as it rolls under.
      const bank = 1.486 * flank
      body.quaternion.premultiply(tumble.setFromAxisAngle(spine, bank))
      body.quaternion.premultiply(
        tumble.setFromAxisAngle(lateral, -0.143 * flank),
      )
      body.position.x -= 1.43 * flank
      body.position.y +=
        1.52 * sin(bank) +
        (0.43 + 0.91 * flank) * turnOver +
        0.195 * sin(PI * turnOver)
      body.position.y -=
        0.112 * ease(flank, 0, 0.12) * (1 - ease(flank, 0.16, 0.32))
    }
  }
  return { frame, reset }
}
