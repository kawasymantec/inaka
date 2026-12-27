// The cut below ground uses the actual forearm, articulated claws and ring.
// Only the camera mask changes: the field floor cannot occlude the vault.
import * as T from 'three'
import { group, rig, random, V, PI } from './modelParts.js'
import { vaultShell } from './vault.js'
import { fieldFX, lightBloom } from './fieldFX.js'
import { theft as cue } from './battleRules.js'

const { sin, cos, abs, exp, sqrt, max } = Math
const { smoothstep: S, lerp, clamp } = T.MathUtils
const size = 0.089,
  low = -1.43,
  below = 2
const seat = new V(0, -1.8, 0.9),
  up = new V(0, 1, 0)
const debris = [0x837870, 0x484751, 0x41465a, 0x6c6863]

function breach(parent) {
  const { root, box, rod, cylinder, done } = rig(null, '地下保管庫／崩れた天井')
  const rng = random(574)
  parent.add(root)
  cylinder(root, 0x080a12, 0, 0, 0, 1.9, 0.11, 1.9, null, 20)
  for (let i = 0; i < 39; i++) {
    const a = (i * 2 * PI) / 39,
      r = 1.72 + 0.27 * rng(),
      w = 0.22 + 0.36 * rng()
    box(
      root,
      debris[i % 4],
      sin(a) * r,
      0.04,
      cos(a) * r,
      w,
      0.27 + 0.28 * rng(),
      0.85 * rng() + 0.36,
      [rng() * 0.72, a, rng() * 0.51],
    )
    if (i % 5 === 0)
      rod(
        root,
        0x68574c,
        [1.8 * sin(a), 0.08, 1.8 * cos(a)],
        [1.5 * sin(a + 0.23), 0.46 + rng() * 0.57, 1.45 * cos(a + 0.23)],
        0.047,
      )
  }
  done()
  root.visible = false
  return root
}

function interior(parent) {
  const shell = group(parent)
  const { root, jaws } = vaultShell(shell, true)
  root.scale.set(0.14, 0.145, 0.14)
  const { root: trim, box, rod, done } = rig(null, '白磁一号／装置固定台')
  shell.add(trim)
  // A recess behind the broken ceiling gives the incoming arm a silhouette.
  box(trim, -0x748db1, 0, 6, 0.3, 15, 0.12, 18)
  box(trim, 0x292e3d, 0, 2.27, -1, 13, 6, 0.47)
  box(trim, 0x212934, 0, 2.51, 3.83, 11, 0.36, 3.18)
  const rnd = random(43)
  for (let i = 0; i < 26; i++) {
    const x = i * 0.22 - 2.75
    box(
      trim,
      debris[i % 4],
      x,
      2.35 + rnd() * 0.17,
      -0.53,
      0.26 + rnd() * 0.25,
      rnd() * 0.52 + 0.49,
      0.47 + rnd() * 0.37,
      [rnd() * 0.56, 0.24, rnd() - 0.5],
    )
  }
  for (const s of [-1, 1]) {
    box(trim, 0x252937, s * 3.21, 2, 0, 1.42, 7, 14)
    box(trim, 0x242533, s * 2.34, 1.28, 1.1, 1.12, 0.32, 10, [0, 0, s * 0.87])
    box(trim, 0x545669, s * 1.96, 1.12, 0.27, 0.22, 0.15, 6, [0, 0, s * 0.87])
    box(trim, 0x161c25, s * 1.87, 1.39, 0, 0.18, 0.54, 6, [0, 0, s * 0.87])
    for (let i = 0; i < 15; i++) {
      const z = i * 0.22 - 0.81
      box(
        trim,
        debris[i % 4],
        s * (1.93 + rnd() * 0.23),
        1.87 + rnd() * 0.4,
        z,
        0.83,
        0.69,
        0.28 + rnd() * 0.26,
        [rnd() * 0.5, 0.45, s * (rnd() * 0.4 + 0.7)],
      )
      if (i % 2 === 0)
        box(trim, 0x4a4f5a, s * 1.87, 1.37, z, 0.53, 0.31, 0.13, [
          0,
          0,
          s * 0.87,
        ])
    }
    box(trim, 0x596070, s * 2.3, 0.45, 0, 0.54, 1.24, 10)
    for (let i = 0; i < 8; i++) {
      rod(
        trim,
        0x615749,
        [s * 1.9, 1.76, i * 0.26],
        [s * (1.39 + rnd() * 0.25), 1.7 + rnd() * 0.27, i * 0.26 - 0.18],
        0.034,
      )
      box(trim, 0x384352, s * 2.03, 0.74, i * 0.42, 0.4, 0.54, 0.17, [
        0,
        0,
        s * 0.28,
      ])
    }
  }
  box(trim, 0x17212f, 0, -1.64, 0, 1.86, 0.91, 1.12)
  box(trim, 0x5d6a79, 0, -1.19, 0, 1.54, 0.16, 0.91)
  for (let i = -3; i <= 3; i++) {
    box(
      trim,
      0xd09d58,
      0.19 * i,
      -1.35,
      0.566,
      0.079,
      0.19,
      0.015,
      [0, 0, 0.41],
    )
    box(trim, -0x5edffa, 0.19 * i, -1.176, 0.477, 0.116, 0.032, 0.028)
  }
  for (let s of [-1, 1]) {
    rod(trim, 0x7b644e, [s * 0.59, -1.72, 0.69], [s * 0.66, -1.25, 0.32], 0.064)
    for (let i = 0; i < 5; i++) {
      const z = 0.39 * i - 0.49
      rod(
        trim,
        0x554a42,
        [s * 1.76, 2.04, z],
        [s * (1.26 + 0.21 * sin(i * 14)), 1.93 + 0.17 * cos(i * 17), z + 0.24],
        0.023,
      )
    }
    box(trim, -0xff7644, s * 1.76, 1.14, 0.38, 0.031, 0.41, 0.056, [
      0,
      0,
      s * 0.73,
    ])
  }
  done()
  const fill = new T.DirectionalLight(0xffcd9a, 1.82)
  fill.position.set(1, 2, 4)
  const light = new T.PointLight(0x8db9ff, 6, 7)
  light.position.set(-0.24, 1.99, 1.54)
  const beacon = new T.PointLight(0xff6327, 2, 5)
  beacon.position.set(1.32, 0.43, 0.81)
  shell.add(
    fill,
    new T.HemisphereLight(0xb2cbff, 0x334d73, 1.22),
    light,
    beacon,
  )
  const fx = fieldFX(shell)
  shell.traverse((o) => {
    o.layers.set(below)
    o.castShadow = false
  })
  shell.visible = false
  return {
    shell,
    frame(t) {
      const release = S(t, cue.lift - 0.24, cue.lift + 0.2)
      jaws.forEach((o, i) => {
        o.position.y = -4.95 + 4.98 * release + (i === 4 ? 1.86 : 0)
      })
      beacon.intensity = 1.68 + 1.26 * sin(11 * t)
      fx.clear()
      fx.burst(t - cue.below, 0, 2.4, 0.4, 0.224, debris)
      for (const s of [-1, 1])
        fx.burst(t - cue.lift, 1.04 * s, 0.12, 0.21, 0.24, debris, 0x61dfff)
      fx.flush()
    },
  }
}

// Solve each chain in the monster's frame. Swing the elbow out while
// reaching and tuck it under the shoulder as the claw heaves the load.
function chain(parent, upper, lower, end, goal, pole, mix) {
  const a = lower.position.length(),
    b = end.position.length()
  const start = upper.position.clone().applyQuaternion(parent)
  const axis = goal.clone().sub(start)
  const length = clamp(axis.length(), abs(a - b) + 0.01, a + b - 0.01)
  axis.normalize()
  pole.addScaledVector(axis, -axis.dot(pole)).normalize()
  const u = (a * a - b * b + length * length) / (2 * length)
  const elbow = axis
    .clone()
    .multiplyScalar(u)
    .addScaledVector(pole, sqrt(max(0, a * a - u * u)))
  const q = parent.clone().invert()
  const arm = new T.Quaternion().setFromUnitVectors(
    lower.position.clone().normalize(),
    elbow.clone().normalize().applyQuaternion(q),
  )
  upper.quaternion.slerp(arm, mix)
  const fore = axis
    .multiplyScalar(length)
    .sub(elbow)
    .normalize()
    .applyQuaternion(q)
    .applyQuaternion(arm.invert())
  lower.quaternion.slerp(
    new T.Quaternion().setFromUnitVectors(
      end.position.clone().normalize(),
      fore,
    ),
    mix,
  )
  return parent.clone().multiply(upper.quaternion).multiply(lower.quaternion)
}

export function createTheft({ scene, monster, gate, arena, sfx }) {
  const camera = new T.PerspectiveCamera(51, 1, 0.033, 338)
  const { root, rig: bodyRig } = monster
  const { body, torso, limbs, neck, skull, jaw } = bodyRig
  const vault = interior(root),
    hole = breach(scene)
  const fx = fieldFX(scene),
    glow = lightBloom(scene)
  glow(null, 0)
  const target = new V(),
    center = new V(),
    focus = new V(),
    gaze = new V()
  const facing = new T.Quaternion(),
    haul = new T.Quaternion()
  const liftOff = new V(),
    thrown = new T.Quaternion(),
    wide = new V()
  const handPos = new V(),
    point = new V()
  gate.root.traverse((o) => o.layers.enable(below))
  const cues = [
    [0.13, 'roar', 0.73],
    [cue.impact, 'smash', 1.2],
    [1.86, 'rumble', 0.78],
    [2.88, 'rattle', 0.41],
    [3.51, 'lock', 0.84],
    [cue.lift, 'splinter', 1.07],
    [4.31, 'servo', 0.71],
    [5.62, 'shock', 0.56],
    [6.15, 'roar', 0.76],
    [cue.release, 'gate', 1.03],
  ]
  let side,
    hand,
    index = 0,
    active = false,
    orbit = 0,
    height = 0
  // The players can trigger the cut anywhere in the valley. Choose an
  // unobstructed exterior arc once, before the actor winds up, so a roof
  // cannot suddenly push the lens in the middle of the strike.
  function chooseArc(e) {
    let best = Infinity
    for (const a of [0, 0.31, -0.31, 0.62, -0.62, 0.93, -0.93]) {
      let lift = 0
      for (const [x, z] of [
        [11, 11],
        [8, 8],
        [10, 11],
        [14, 14],
      ]) {
        const end = new V(x * side, 0, z).applyAxisAngle(up, a * side)
        for (const h of arena.homes) {
          if (h.age >= 0) continue
          for (let d = 0.36; d < 1.04; d += 0.08) {
            point
              .set(3.2 * side, 0, 1.6)
              .lerp(end, d)
              .applyAxisAngle(up, e.yaw)
            if (
              abs(point.x + e.x - h.x) < h.w * 0.5 + 1.25 &&
              abs(point.z + e.z - h.z) < h.d * 0.5 + 1.25
            )
              lift = max(lift, (h.ridge + 1.48) / d - 2.3)
          }
        }
      }
      const cost = lift + abs(a) * 3
      if (cost < best) {
        best = cost
        orbit = side * a
        height = Math.min(12, lift)
      }
    }
  }
  function begin(sim) {
    const { player: p, enemy: e } = sim
    const angle = Math.atan2(e.x - p.x, e.z - p.z)
    // Strike on the side clear of the player, even after a left dodge.
    side = sin(angle - e.yaw) >= 0 ? 1 : -1
    chooseArc(e)
    hand = limbs.find((l) => l.s === side)
    hand.fore.traverse((o) => o.layers.enable(below))
    target.set(e.x + sin(angle) * 22, 18, e.z + cos(angle) * 22)
    facing.setFromAxisAngle(up, angle + PI)
    wide
      .set(side * 9.3, 6.21, -17.2)
      .applyAxisAngle(up, angle)
      .add(new V(e.x, 0, e.z))
    for (const home of arena.homes) {
      if (home.age < 0 && Math.hypot(home.x - wide.x, home.z - wide.z) < 9.8)
        wide.y = max(wide.y, home.ridge + 2.15)
    }
    center.set(side * 3.42, low, 1.24).add(seat)
    vault.shell.position.copy(center)
    const floor = new V(3.42 * side, 0.035, 1.86).applyAxisAngle(up, e.yaw)
    hole.position.set(e.x + floor.x, 0.035, e.z + floor.z)
    active = true
  }
  function pose(t) {
    const mix = S(t, 0, 0.65) * (1 - S(t, 7.77, 9.32))
    const wind = S(t, 0.02, 0.98),
      strike = S(t, 1, 1.67)
    const squat = S(t, 0.93, 2.42) * (1 - S(t, 4.43, 6.69))
    const heave = S(t, 5.51, 6.94) * (1 - S(t, 7.37, 9.02))
    const close = S(t, cue.grip, 3.8) * (1 - S(t, 6.95, cue.release + 0.16))
    const load =
      sin(34 * t) * 0.021 * S(t, 3.7, 4.06) * (1 - S(t, cue.lift, 4.38))
    body.position.y = lerp(body.position.y, 3.89 - 1.14 * squat + load, mix)
    torso.rotation.set(
      lerp(
        torso.rotation.x,
        0.54 * squat - 0.23 * heave - 0.143 * (wind - strike) + load,
        mix,
      ),
      side * (-0.22 * squat + 0.14 * (wind - strike) - 0.1 * heave) * mix,
      side * (-0.32 * squat + 0.18 * (wind - strike) + 0.12 * heave) * mix,
    )
    neck.rotation.x += 0.24 * (wind - strike) - 0.38 * squat
    skull.rotation.y += side * (0.23 * squat + 0.21 * heave)
    jaw.rotation.x += 0.22 * heave - 0.24 * squat
    const hipQ = new T.Quaternion()
    for (const leg of limbs) {
      const { s, hip, calf, ankle } = leg
      const anchor = ankle.position
        .clone()
        .applyQuaternion(calf.quaternion)
        .add(calf.position)
        .applyQuaternion(hip.quaternion)
        .add(hip.position)
      anchor.y += 1.14 * squat - load
      const foot = hip.quaternion
        .clone()
        .multiply(calf.quaternion)
        .multiply(ankle.quaternion)
      const q = chain(
        hipQ,
        hip,
        calf,
        ankle,
        anchor,
        new V(0.25 * s, 0, 1),
        mix,
      )
      ankle.quaternion.slerp(q.invert().multiply(foot), mix)
    }
    const brace = limbs.find((l) => l !== hand)
    const press = S(t, 0.99, 1.88) * (1 - S(t, 5.89, 6.63))
    const braceQ = chain(
      torso.quaternion,
      brace.arm,
      brace.fore,
      brace.wrist,
      new V(-3.46 * side, 1.43, 1.25).sub(body.position),
      new V(-0.8 * side, 0, -1),
      press,
    )
    brace.wrist.quaternion.slerp(braceQ.invert(), press)
    handPos.set(3.42 * side, low, 1.24)
    handPos.y =
      lerp(2.74, 5.75, wind) - 5.98 * strike - 1.2 * S(t, 1.66, cue.grip)
    handPos.y +=
      2.49 * S(t, cue.lift, 5.64) +
      6.42 * S(t, 5.26, 7.12) -
      6.03 * S(t, 7.39, 8.96)
    handPos.x += side * (0.81 * (wind - strike) + 0.63 * heave)
    handPos.z += 1.37 * (wind - strike) + 1.94 * heave
    const q = chain(
      torso.quaternion,
      hand.arm,
      hand.fore,
      hand.wrist,
      handPos.clone().sub(body.position),
      new V(side * 0.84, -0.49 * heave, -1),
      mix,
    )
    haul.setFromEuler(
      new T.Euler(
        -0.26 * (wind - strike) - 0.11 * heave,
        0.3 * side * heave,
        0.16 * side * heave,
      ),
    )
    hand.wrist.quaternion.slerp(q.invert().multiply(haul), mix)
    hand.digits.forEach((digit, i) => {
      digit.rotation.set(
        -0.34 * mix + close * (i === 0 || i === 3 ? 1.3 : 1.09),
        side * (i - 1.5) * (0.17 * mix - 0.22 * close),
        0,
      )
    })
    hand.thumb.rotation.set(
      0.29 * mix + 0.32 * close,
      0,
      side * (-0.71 * mix + 1.48 * close),
    )
  }
  function frame(sim, chase) {
    if (!active) return null
    if (sim.mode !== 'gate') {
      active = false
      hand.fore.traverse((o) => o.layers.disable(below))
      for (const digit of [...hand.digits, hand.thumb])
        digit.rotation.set(0, 0, 0)
      gate.root.position.copy(target)
      gate.root.quaternion.copy(facing)
      glow(null, 0)
      fx.clear()
      fx.flush()
      return null
    }
    const t = sim.elapsed
    const underground = t >= cue.below && t < cue.surface
    const release = S(t, cue.release, 9.07),
      cut = S(t, 8.87, cue.end - 0.02)
    while (index < cues.length && t >= cues[index][0]) {
      const [at, name, volume] = cues[index++]
      sfx(name, volume)
      if (at === cue.impact) {
        arena.smash(hole.position, 6)
        // The perimeter stays flattened after the shot.
        const crops = arena.crops,
          mat = new T.Matrix4()
        for (let i = 0; i < crops.count; i++) {
          crops.getMatrixAt(i, mat)
          if (
            point.setFromMatrixPosition(mat).distanceToSquared(hole.position) <
            5.1
          ) {
            mat.elements[13] = -1.27
            crops.setMatrixAt(i, mat)
          }
        }
        crops.instanceMatrix.needsUpdate = true
      }
    }
    pose(t)
    hole.visible = t >= cue.impact
    hole.scale.setScalar(0.1 + 0.9 * S(t, cue.impact, cue.impact + 0.16))
    vault.shell.visible = underground
    if (underground) vault.frame(t)
    const ring = gate.root
    ring.visible = t >= cue.below
    if (t < cue.lift) {
      ring.position.copy(center)
      root.localToWorld(ring.position)
      ring.quaternion.copy(root.quaternion)
    } else {
      if (t <= cue.release || liftOff.lengthSq() === 0) {
        liftOff.copy(seat)
        hand.wrist.localToWorld(liftOff)
        hand.wrist.getWorldQuaternion(thrown)
      }
      ring.position.lerpVectors(liftOff, target, release)
      ring.position.y += sin(PI * release) * 6.6
      ring.quaternion.slerpQuaternions(thrown, facing, release)
    }
    ring.scale.setScalar(lerp(size, 1, S(t, 7.67, 9.28)))
    fx.clear()
    const { x, y, z } = hole.position
    for (const at of [cue.impact, 5.45]) {
      fx.burst(t - at, x, y, z, 1.36, debris)
      fx.plume(t - at, x, y, z, 1.06, false, true)
    }
    fx.flush()
    glow(
      ring.position,
      t > cue.below ? 3.7 + release * 14 : 0,
      0x59cfff,
      18 + release * 236,
      0.51,
    )
    camera.aspect = chase.aspect
    const narrow = clamp((0.96 - chase.aspect) * 2.16, 0, 1)
    const lens = (fov) => {
      camera.fov = fov + 18 * narrow
    }
    if (underground) camera.layers.set(below)
    else camera.layers.mask = chase.layers.mask
    if (t < cue.below) {
      const dive = S(t, 0.95, 1.74)
      camera.position.set(
        side * (11.1 - 3.13 * dive + narrow * 3),
        3.74 + 2.19 * dive,
        10.94 - 2.96 * dive + narrow * 3.2,
      )
      focus.set(
        side * (1.34 + 1.32 * dive),
        4.31 - 3.19 * dive,
        0.42 + 0.73 * dive,
      )
      lens(53)
    } else if (underground) {
      const pull = S(t, cue.lift, cue.surface)
      const dolly = S(t, cue.below, 3.99)
      camera.position
        .set(
          side * (-1.54 + 2.81 * dolly),
          -0.63 + 0.81 * dolly - 0.45 * pull,
          4.61 - 0.86 * dolly + narrow * 1.1 + 0.92 * pull,
        )
        .add(center)
      focus.set(0, 0.51 - 0.13 * dolly + 0.63 * pull, 0.08).add(center)
      lens(55 - 3 * dolly + 5 * pull)
    } else {
      const lift = S(t, 5.41, 6.97)
      camera.position.set(
        side * (7.79 + 2.35 * lift + 2.81 * narrow),
        2.86 - 0.56 * lift,
        8.37 + 2.82 * lift + 2.95 * narrow,
      )
      focus.set(side * (3.17 - 1.42 * lift), 1.48 + 4.85 * lift, 1.78)
      lens(46 + 5 * lift)
    }
    if (!underground) {
      camera.position.applyAxisAngle(up, orbit)
      camera.position.y += height
    }
    root.localToWorld(camera.position)
    root.localToWorld(focus)
    const jolt = (age) => (age < 0 ? 0 : sin(41 * age) * exp(-5.2 * age))
    camera.position.y +=
      0.29 * jolt(t - cue.impact) +
      0.097 * jolt(t - cue.lift) +
      0.13 * jolt(t - 5.54)
    if (t >= cue.release) {
      if (t < cue.release + 0.24) {
        focus.lerp(ring.position, 0.37 * S(t, cue.release, cue.release + 0.24))
      } else {
        camera.position.copy(wide)
        focus.copy(root.position)
        focus.y = 6.7
        focus.lerp(ring.position, 0.49 + 0.23 * narrow)
        camera.fov = 54 + 18 * narrow
      }
      chase.getWorldDirection(gaze).multiplyScalar(13).add(chase.position)
      camera.position.lerp(chase.position, cut)
      focus.lerp(gaze, cut)
      camera.fov = lerp(camera.fov, chase.fov, cut)
    }
    camera.lookAt(focus)
    camera.updateProjectionMatrix()
    return camera
  }
  return { begin, frame }
}
