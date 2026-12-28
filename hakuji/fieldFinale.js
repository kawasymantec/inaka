import { Vector3, MathUtils } from 'three'
import { clash, crossfire, front, pressure } from './crossfire.js'
import { beam } from './fieldGate.js'
import { fracture, wave, sheath, splinters, plasma } from './victoryFX.js'
import { doors, pit, spray } from './liftSilo.js'
import { rig, random } from './modelParts.js'
const { sin, cos, PI, max, exp } = Math,
  { smoothstep: S, clamp } = MathUtils
const blue = [0x32c3ff, 0x083047, 0x587a8b, 0xa7e4ff]
const steel = [0xfff7df, 0x564337, 0x284156, 0x273348]
const rock = [0x724634, 0x5a5148, 0x706550, 0x333334]

// Each edge breaks away as one piece. A rim light, guide stripe and
// octahedral node stay attached to it until the plasma dissipates.
function rupture(gate) {
  const parts = gate.root.children.map((o) => ({
    o,
    p: o.position.clone(),
    r: o.rotation.clone(),
  }))
  return (t) => {
    parts.forEach(({ o, p, r }, i) => {
      if (i < 2 || i >= 26) {
        o.scale.setScalar(1 - S(t, 0, 0.57))
        o.visible = t < 0.57
        return
      }
      const k = Math.floor((i - 2) / 3),
        a = (k * PI) / 4
      const d = max(0, t - 0.032 * ((3 * k) % 7))
      o.position.set(
        p.x + d * (17 * sin(a) + 3 * cos(a)),
        p.y + d * (16 * cos(a) + 7 - 10 * d),
        p.z + d * (7 + 5 * sin(k * 7)),
      )
      o.rotation.set(
        r.x + d * cos(k) * 3,
        r.y + d * sin(k) * 2,
        r.z + d * (2 - k * 0.61),
      )
      o.scale.setScalar(1 - S(d, 0.48, 1.94))
      o.visible = d < 1.94
    })
  }
}
function riceDoors(scene, arena) {
  const deck = rig(null, '水田・格納庫上扉')
  scene.add(deck.root)
  deck.root.position.z = 20
  const rng = random(232),
    args = { ...deck, lamp: () => {}, arena, random: rng }
  const leaves = doors(args),
    braces = pit(args),
    water = spray(deck.root, rng)
  deck.done()
  braces(5)
  return (t) => {
    const clock = 3.94 - 2.17 * clamp((t - 0.28) / 2.57, 0, 1)
    leaves(clock)
    water(clock, t)
  }
}

export function victory({
  scene,
  camera,
  mecha,
  monster,
  gate,
  arena,
  tmp,
  look,
  shake,
  fx,
  bloom,
}) {
  const muzzle = new Vector3(),
    target = new Vector3(0, 9.2, -24),
    tip = new Vector3()
  const hit = new Vector3(),
    jaws = new Vector3()
  const counter = crossfire(scene),
    laser = beam(scene, 0xffae49),
    rays = sheath(scene),
    shards = splinters(scene),
    core = plasma(scene)
  const heat = fracture(monster),
    shock = wave(scene),
    echo = wave(scene)
  const tide = wave(scene, true),
    split = rupture(gate),
    cover = riceDoors(scene, arena)
  const farms = arena.homes.filter(
    (b) => b.age >= 0 || b.z === -5 || b.z === 22 || b.z === 24,
  )
  const { torso, neck, skull, jaw, limbs } = monster.rig
  gate.root.position.copy(target)
  mecha.root.position.set(0, 0, 12)
  mecha.root.rotation.y = PI
  return (n, t, u, dt) => {
    const shot = n === 62,
      fire = n === 63,
      restore = n === 64
    const narrow = S(0.99 - camera.aspect, 0, 0.49)
    for (const b of farms) {
      const distance = Math.hypot(b.x, b.z - target.z)
      const arrive = Math.min(3.02, 0.48 + distance / 24)
      if (restore) arena.restore(b, clamp((t - arrive) / 1.33, 0, 1))
      else arena.debris(b, shot || fire ? 1 : 0)
    }
    cover(n === 65 ? t : 0)
    mecha.root.visible = shot || fire
    monster.root.visible = shot && t < clash.pierce + 1.07
    if (!shot) counter()
    gate.root.visible = shot || (fire && t < 3.8)
    core()
    tide()
    shock()
    echo()
    if (shot || fire) {
      const clock = shot ? t : clash.end + t
      const contact = clock - clash.contact,
        breach = clock - clash.breach,
        pierce = clock - clash.pierce,
        gateHit = clock - clash.gate
      const release = S(gateHit, 1, 2.4)
      const push = pressure(clock)
      const surge = S(clock, clash.counter, 6.21) * (1 - S(clock, 7.23, 8.63))
      mecha.update(dt, {
        action: 'shoot',
        progress: 1,
        aim: target,
        sustain: clock,
        // Recoil shifts the upper body. The planted feet and the gun's
        // world-space aim stay fixed as Haru leans back into the shot.
        pitch: -0.183 * push + 0.072 * surge,
        load: 0.123 * push + 0.079 * surge,
        release,
      })
      mecha.anchors.gun.getWorldPosition(muzzle)
      gate.animate({ time: clock + 2, gate: 1, mode: 'fight' })
      gate.root.rotation.z = 0
      split(fire ? t - 1.35 : -1)
      if (shot) {
        const power = S(t, 0, clash.spit) * (1 - S(breach, -0.08, 0.44))
        const recoil = S(pierce, -0.04, 0.41)
        const jolt = breach > 0 ? sin(21 * breach) * exp(-5 * breach) : 0
        const strain = S(t, 5.83, 7.93)
        monster.root.position.set(0, 0.42 * recoil, -4 - 2.1 * recoil)
        monster.update(dt, {
          action: 'charge',
          progress: power,
          phase: 3,
          crystals: 0,
        })
        torso.rotation.x +=
          0.054 * push - 0.084 * strain - 0.062 * jolt - 0.12 * recoil
        neck.rotation.y *= 0.16
        skull.rotation.y *= 0.17
        skull.rotation.x += 0.13 * S(t, 0, clash.spit) - 0.13 * strain
        jaw.rotation.x += 0.129 * power + 0.14 * strain + 0.037 * jolt
        for (const { s, arm, fore } of limbs) {
          arm.rotation.z += s * (0.32 * power + 0.22 * strain)
          arm.rotation.x -= 0.36 * power + 0.14 * strain
          fore.rotation.x -= 0.18 * push
        }
        monster.anchors.jaw.getWorldPosition(jaws)
        // Project the jaw onto Haru's fixed line of fire. The opposing ray
        // starts inside the moving mouth and meets the orange ray here.
        hit
          .copy(muzzle)
          .lerp(target, (muzzle.z - jaws.z) / (muzzle.z - target.z))
        heat(pierce + 2.74, hit)
        tip.copy(muzzle).lerp(hit, front(t))
        counter(t, jaws, tip)
        if (pierce > 0)
          tip.lerp(target, clamp(pierce / (clash.gate - clash.pierce), 0, 1))
      } else tip.copy(target)
      const width =
        (0.67 +
          0.024 * sin(clock * 39) -
          0.255 * push +
          0.33 * surge +
          0.384 * S(breach, -0.35, 0.19)) *
        (1 - S(gateHit, 0.79, 1.06))
      laser(muzzle, tip, width)
      rays(muzzle, tip, width, clock)
      if (shot) {
        const blast = max(0, contact),
          crack = max(0, pierce)
        const flash =
          exp(-7 * Math.abs(contact)) +
          exp(-5 * Math.abs(breach)) +
          exp(-7 * Math.abs(pierce))
        const flare = 0.51 + 0.62 * flash + 0.16 * surge
        const size = 4.1 + 11 * flash + 1.64 * push
        const cold = t < clash.counter
        bloom(tip, size, cold ? 0x85dfff : 0xffb956, 48 + 134 * flare, flare)
        core(tip, (0.62 + 0.62 * flare) * S(t, 0.43, 0.68), clock, 1.22)
        shock(
          tip,
          blast * 11,
          (1 - S(blast, 0.12, 0.87)) * 0.97,
          0x98f9ff,
          0,
          -0.13,
        )
        if (t > clash.counter && t < clash.counter + 0.84)
          shock(
            muzzle,
            (t - clash.counter) * 13,
            1 - S(t, 6.08, 6.44),
            0xffb449,
            0,
            0.18,
          )
        echo(
          hit,
          crack * 21,
          (1 - S(crack, 0.11, 0.76)) * 0.76,
          0xffcc80,
          0,
          0.15,
        )
        shards(hit, breach, 'hot')
        fx.burst(breach, hit.x, hit.y, -1.63, 0.66, blue, 0x51d6ff)
        fx.burst(pierce, 0, 7, -5, 1.57, rock)
        fx.plume(pierce, 0, 6, -5, 1.66, true)
        for (const side of [-1, 1]) {
          fx.plume(t - 3.14, 1.48 * side, 0.05, 12, 0.78, false, true)
          fx.burst(t - 5.69, 1.48 * side, 0.05, 12, 0.53, rock)
        }
        if (t < 1.1) {
          const f = S(t, 0, 1.14)
          look(
            7.74 + 2.33 * f,
            5.83 - 0.65 * f,
            2.2 + 1.22 * f,
            0,
            6.32,
            -1.6 + (2.16 + 0.32 * narrow) * f,
            38 + 4.82 * f,
            0.89,
          )
          camera.rotateZ(-0.08 + 0.13 * f)
          shake(contact, 0.2)
        } else if (t < 4.18 || (t >= 6.13 && t < 8.17)) {
          // Both sources and the collision stay visible while the line
          // moves first towards Haru and then back towards the beast.
          const f = S(t, 1.1, 4.18)
          const reverse = S(t, 6.13, 8.17)
          look(
            16.7 - 1.85 * f + 10.8 * narrow,
            6.37 - 3.4 * f + 6.2 * reverse,
            0.45 + 6.32 * f - 5.3 * reverse,
            0,
            5.37,
            3.44 + 0.93 * f - 1.33 * reverse,
            54 + 3 * f,
            0.9,
          )
          camera.rotateZ(-0.05 + 0.097 * f - 0.106 * reverse)
          shake(t - 3.14, 0.086)
          shake(breach, 0.23)
        } else if (t < 6.13) {
          const f = S(t, 4.18, 5.59)
          const widen = 1 - S(camera.aspect, 0.95, 1.62)
          const pull = S(t, clash.counter, 6.19)
          look(
            6.93 - 1.44 * f + 3.16 * widen + narrow + 2.08 * pull,
            5.63 - 1.21 * f,
            5.12 + 0.64 * f,
            0,
            6.39,
            9.08 + 0.44 * f - 0.41 * widen - 1.95 * pull,
            48 + 3 * f,
            1,
          )
          camera.rotateZ(0.11 - 0.23 * f)
          shake(t - clash.counter, 0.23)
        } else if (t < 10.04) {
          const f = S(t, 8.17, 9.92)
          look(
            5.62 + 2.82 * f + 2.1 * narrow,
            7.57 + 1.48 * f,
            2.33 - 4.66 * f,
            0,
            7.03 - 0.43 * f,
            -2.83 - 2.53 * f + 1.61 * narrow * f,
            36 + 7 * f,
            1,
          )
          camera.rotateZ(0.112 - 0.218 * f)
          shake(pierce, 0.256)
        } else {
          const f = S(t, 10.04, clash.end)
          look(
            11.7 - 5.43 * f,
            10.8 - 3.69 * f,
            -7.54 - 4.56 * f,
            0,
            8.11 + 0.93 * f,
            -10.34 - 13.66 * f,
            53 + 9 * f,
            0.95,
          )
          camera.rotateZ(-0.083 * (1 - f))
          shake(pierce, 0.29)
          shake(gateHit, 0.32)
        }
        if (gateHit >= 0) {
          fx.burst(gateHit, 0, 9.2, -23.8, 1.05, blue, 0x8affe6)
          echo(target, gateHit * 16, 0.86, 0xffdfc6)
        }
      } else {
        const burst = t - 1.72,
          blast = max(0, burst)
        const squeeze = S(t, 0.24, 1.45)
        const k = 1 - 0.46 * squeeze + 0.89 * S(t, 1.48, 1.9)
        gate.root.scale.multiplyScalar(k)
        gate.root.rotation.z = 0.14 * squeeze + 0.11 * S(t, 1.35, 1.72)
        const light = exp(-Math.abs(burst) * 3.4)
        const charge = light * (burst < 0 ? 0.38 : 1)
        shards(target, burst, 'gate')
        const pulse = S(t, 0.52, 1.35)
        core(
          target,
          (2.32 - 1.75 * squeeze) * pulse + 13.8 * (1 - exp(-5.61 * blast)),
          clock,
          (1 - S(blast, 0.35, 1.14)) * (0.65 * pulse + 0.82 * light),
        )
        fx.burst(gateHit, 0, 9.2, -23.8, 1.05, blue, 0x8affe6)
        fx.burst(t - 1.35, 0, 9, -23, 1.91, blue, 0x8affff)
        fx.burst(burst, 0, 9, -23, 1.97, steel)
        fx.plume(burst, 0, 6, -22, 2.79, true)
        fx.plume(burst, 0, 1.2, -21, 1.97, false, true)
        shock(target, blast * 31, (1 - S(blast, 0.09, 1.24)) * 0.83, 0x90eaff)
        echo(
          tmp.copy(target).setZ(-23.48),
          (1 - squeeze) * 7.67,
          0.82,
          0xffca89,
        )
        if (burst > 0)
          echo(
            tmp.set(0, 0.93, -24),
            blast * 38,
            0.8 * (1 - S(blast, 0.17, 1.39)),
            0xffdb9a,
            -PI / 2,
          )
        bloom(
          tmp.copy(target).setZ(-22.54),
          7 + 74 * charge,
          0xffd694,
          3650 * charge,
          0.74 * (1 - S(t, 0.41, 1.28)) + 1.81 * charge,
        )
        if (t < 1.72) {
          look(
            4.71 - 2.22 * squeeze,
            8.63 + 1.93 * squeeze,
            -6.2 - 4.13 * squeeze,
            0,
            9.2,
            -24,
            61 - 18 * squeeze,
            0.98,
          )
          camera.rotateZ(-0.037 + 0.23 * squeeze)
          shake(t - 1.35, 0.31)
        } else {
          // Pull back onto the machine as the gate falls apart. Let the
          // ash drift for a full beat after the metal and light have gone.
          const f = 1 - exp(-1.23 * blast)
          look(
            8.04 + 1.9 * f - narrow * (2.92 + 1.87 * f),
            2.57 + 1.84 * f,
            20.78 + 4.71 * f + 3.23 * narrow,
            2.55,
            7.38 + 1.48 * f,
            -7,
            50 - 4 * f,
            0.91,
          )
          shake(burst, 0.66)
        }
      }
    } else {
      laser()
      rays()
      if (restore) {
        const age = max(0, t - 0.48)
        const radius = 24 * age
        tide(
          tmp.set(0, 0.84, target.z),
          radius / 0.885,
          1 - S(t, 2.56, 3.42),
          0x79f5ff,
          -PI / 2,
        )
        const gather = 2.57 - t
        shards(tmp.set(10, 1, -5), t - 0.75, 'restore')
        fx.burst(gather, 10, 1.5, -5, 0.62, rock, 0x82f2ff)
        const sweep = S(t, 0.09, 2.73)
        look(
          3.82 + 4.18 * sweep,
          6.46 - 3.44 * sweep,
          4.26 + 2.11 * sweep,
          8 + 2 * sweep,
          1.48 + 0.68 * sweep,
          -7.2 + 2.2 * sweep,
          55 - 12 * sweep,
          0.97,
        )
        const flare = S(t, 0.36, 1.43) * (1 - S(t, 2.15, 2.94))
        bloom(
          tmp.set(10, 0.64 + 3.28 * S(t, 1.36, 2.37), -3),
          12,
          0x93f7ff,
          71 * flare,
          flare * 0.81,
        )
      } else {
        shards(tmp, -1)
        const f = S(t, 0, 3.96)
        look(
          5.2 - 3.73 * f,
          17.2 - 10.1 * f,
          27.7 + 1.16 * f,
          0,
          -0.44 + 0.46 * f,
          20,
          48 - 6 * f,
          0.96,
        )
        fx.burst((t - 2.84) * 1.23, 0, 0.19, 20, 0.24, blue, 0xccf3ff)
        bloom(tmp.set(0, -1.2, 20), 8, 0x42baff, 54 * (1 - S(t, 1.48, 2.83)))
        shake(t - 2.85, 0.071)
        const ripple = max(0, t - 2.84)
        shock(
          tmp.set(0, 0.054, 20),
          ripple * 3.17,
          0.87 * (1 - S(ripple, 0.11, 0.86)),
          0xc2f9ff,
          -PI / 2,
        )
        echo(
          tmp.set(0.21, 0.053, 21.61),
          max(0, t - 3.8) * 1.86,
          0.32 * (1 - S(t, 3.86, 4.31)),
          0xa7ddff,
          -PI / 2,
        )
      }
    }
  }
}

// The advance column shares the original skeleton's mesh buffers. Offset
// position, gait, banking and landing time independently for each monster.
function column(scene, monster) {
  const bones = []
  monster.root.traverse((o) => {
    if (o.isGroup) bones.push(o)
  })
  return [-1, 1].map((s, i) => {
    const root = monster.root.clone(),
      parts = []
    root.traverse((o) => {
      if (o.isGroup) parts.push(o)
    })
    scene.add(root)
    return (active, t, x, y, z) => {
      root.visible = active
      if (!active) return
      for (let j = 1; j < parts.length; j++) {
        parts[j].position.copy(bones[j].position)
        parts[j].quaternion.copy(bones[j].quaternion)
      }
      root.scale.setScalar(0.91 + i * 0.14)
      root.position.set(x, y + 0.19 * sin(5 * t + s * 2), z)
      root.rotation.set(
        -0.14 * sin(t * 6 + i),
        -0.31 * s,
        0.09 * sin(t * 4 + 2 * i),
      )
    }
  })
}

export function invasion({
  scene,
  mecha,
  monster,
  gate,
  arena,
  tmp,
  look,
  shake,
  fx,
  bloom,
  name,
}) {
  const escort = column(scene, monster),
    flash = beam(scene, 0x2ca4ff)
  const shoulder = mecha.anchors.leftForearm.parent,
    panel = mecha.anchors.leftForearm
  const blast = new Vector3(),
    farms = arena.homes.filter((b) => b.z === -5 || b.z === 22 || b.z === 24)
  const lane = arena.homes.filter((b) => b.x > 21 && b.z >= -2 && b.z < 10)
  const broken = name === 'broken'
  return (n, t, u, dt) => {
    flash()
    const after = n >= 78,
      land = n === 79,
      over = n === 80
    panel.visible = !broken || (n === 73 && t < 0.5)
    gate.root.visible = n !== 73
    gate.root.position.set(over ? 29 : 0, after ? 18 : 10.1, after ? -16 : -11)
    gate.animate({
      time: n * 4 + t,
      gate: n === 76 && t < 0.52 ? 1 : 0,
      mode: 'fight',
    })
    const elapsed = land ? t : over ? t + 3 : t - 2.5
    for (const b of farms)
      if (b.age < 0)
        arena.debris(
          b,
          after ? S(elapsed, b.x > 0 ? 1.17 : 1.88, b.x > 0 ? 2.06 : 2.71) : 0,
        )
    for (const b of lane)
      if (b.age < 0)
        arena.debris(b, over ? S(t, b.z * 0.127, b.z * 0.127 + 0.91) : 0)
    mecha.root.visible = n !== 76 && n !== 78 && !over
    monster.root.visible = n !== 76 && n !== 77
    if (!after) for (const animate of escort) animate(false)
    if (n === 73) {
      const d = t - 0.5
      mecha.root.position.set(0, 0, -S(d, 0, 0.94) * 1.61)
      mecha.root.rotation.y = 0
      mecha.update(dt, {
        action: d < 0 ? 'guard' : 'hit',
        progress: S(d, 0, 0.99),
      })
      monster.root.position.set(1, 0, 6.89 - S(t, 0, 0.68) * 1.16)
      monster.root.rotation.y = PI
      monster.update(dt, {
        action: 'punch',
        side: 1,
        progress: S(t, -0.12, 1.11),
      })
      blast.set(2.59, 6.34, 1.9)
      fx.burst(d, blast.x, blast.y, blast.z, 1.43, steel)
      fx.plume(d, blast.x, blast.y, blast.z, 1.17, true)
      look(9 - 3.52 * u, 3.2 + 2 * u, 6.1 - 4.7 * u, 1.45, 6, 2, 52, 0.57)
      if (d > 0) bloom(blast, 21 * exp(-3 * d), 0xff9637, 413 * exp(-3 * d), 2)
      shake(d, 0.65)
    } else if (n === 75) {
      monster.root.position.set(-2, 0, -4)
      monster.root.rotation.y = -0.08
      monster.update(dt, { action: 'roar', progress: u })
      mecha.root.position.set(1, 0, 6)
      mecha.root.rotation.y = 0.17
      mecha.update(dt, {
        action: 'fall',
        progress: 0.61 + 0.39 * S(t, 0, 1.53),
        power: 1 - 0.999 * S(t, 1.23, 1.48),
      })
      mecha.anchors.head.rotation.x -= 0.69 + 0.13 * S(t, 0, 1.53)
      mecha.anchors.jaw.getWorldPosition(tmp)
      look(
        2.77 + 0.42 * u,
        1.55,
        14.67 + u,
        1.62,
        4.53 - 1.36 * S(t, 0, 1.53),
        10.5,
        48,
        0.67,
      )
      bloom(
        tmp,
        2.53 * (1 - S(t, 1.19, 1.47)),
        0xffaf31,
        6 * (1 - S(t, 1.23, 1.48)),
      )
      fx.plume(t, 3.84, 3.9, 8, 0.62, true)
      shake(t - 1.43, 0.22)
    } else if (n === 76) {
      const f = S(t, 0.4, 1.52)
      look(
        -9 + 8 * f,
        17 - 7 * f,
        1 + 12 * f,
        -6 + 6 * f,
        16 - 6 * f,
        -11,
        47,
        0.72,
      )
      const k = exp(-4 * Math.abs(t - 0.52))
      bloom(tmp.set(-5.82, 15.95, -10), 22 * k, 0x80dcff, 118 * k, 2)
      shake(t - 0.52, 0.19)
    } else if (n === 77) {
      const d = t - 0.91,
        stun = S(d, 0, 0.38)
      mecha.root.position.set(0, 0, 3 + stun * 2)
      mecha.root.rotation.y = PI
      mecha.update(dt, { action: 'guard' })
      shoulder.rotation.x = -1.79 - 0.49 * S(t, 0, 0.91) + stun * 1.65
      panel.rotation.x = -0.37
      mecha.anchors.leftHand.getWorldPosition(blast)
      const surge = exp(-3.33 * Math.abs(d))
      flash(gate.root.position, blast, d > 0 ? surge : 0.0)
      bloom(blast, 28 * surge, 0x75c9ff, 230 * surge, 1.95)
      fx.burst(d, blast.x, blast.y, blast.z, 0.7, steel, 0x6be3ff)
      look(-5 + u, 8.31 + u, 6.83 + 2 * u, -0.67, 8, -5, 66, 0.59)
      shake(d, 0.58)
    } else {
      const drop = (at, h) =>
        h * S(at, 0, 2.08) - 0.42 * sin(PI * S(-at, 0, 0.53))
      const march = over ? -2 + u * 10 : 0,
        x = over ? 29 : 0
      monster.root.position.set(
        x,
        drop(0.52 - elapsed, 13),
        -10 + S(elapsed, -1.9, 0.52) * 10 + march,
      )
      monster.root.rotation.y = 0
      monster.update(dt, {
        action: land ? 'roar' : 'idle',
        progress: u,
        speed: over ? 0.93 : 0.13,
      })
      for (let i = 0; i < 2; i++) {
        const sign = i === 0 ? 1 : -1,
          at = i === 0 ? 1.17 : 1.88
        const flight = S(elapsed, at - 2.03, at)
        escort[i](
          true,
          elapsed - at,
          x + sign * (over ? 6.82 : 2 + flight * (i === 0 ? 8 : 12)),
          drop(at - elapsed, 14),
          -15 + flight * 11 + march,
        )
      }
      mecha.root.position.set(5, 0, 10)
      mecha.root.rotation.y = 0.81
      mecha.update(dt, { action: 'fall', progress: 1, power: 0.001 })
      if (n === 78) {
        look(-2.41 + u * 3, 2.5 + u, 7 + u * 7, 0, 17 - u * 6, -14, 59, 0.52)
        bloom(tmp.set(0, 17, -13), 25, 0x529fff, 390, 0.96 + 0.42 * sin(t * 13))
      } else {
        if (land)
          look(
            -4 + u * 3,
            1.13 + u * 0.85,
            14 + u * 7,
            0,
            4 + u * 2,
            0,
            59,
            0.63,
          )
        else
          look(
            29.84 - 1.52 * u,
            1.36 + 0.19 * u,
            14 + 10 * u,
            29,
            4.62,
            1 + march,
            51,
            0.58,
          )
        for (const [at, x, z] of land
          ? [
              [0.52, 0, 0],
              [1.17, 10, -4],
              [1.88, -14, -4],
            ]
          : [
              [0.51, 30.2, 0.13],
              [1.34, 27.8, 3.2],
              [2.3, 30.2, 6.1],
            ]) {
          const d = t - at
          fx.plume(d, x, 0.2, z, land ? 1.84 : 1.25, false, true)
          fx.burst(d, x, 0.24, z, land ? 1.1 : 0.64, rock, 0xc7d3cb)
          shake(d, land ? 0.47 : 0.31)
        }
      }
    }
  }
}
