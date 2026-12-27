import { Vector3, MathUtils } from 'three'
import { beam } from './fieldGate.js'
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
    const clock = 3.94 - 2.17 * clamp((t - 0.08) / 2.24, 0, 1)
    leaves(clock)
    water(clock, t)
  }
}

export function victory({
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
}) {
  const muzzle = new Vector3(),
    target = new Vector3(0, 9.2, -24),
    tip = new Vector3()
  gate.root.position.copy(target)
  const laser = beam(scene, 0xffae49),
    split = rupture(gate),
    cover = riceDoors(scene, arena)
  const farms = arena.homes.filter((b) => b.z === -5 || b.z === 22)
  return (n, t, u, dt) => {
    const shot = n === 62,
      fire = n === 63,
      restore = n === 64
    mecha.root.visible = monster.root.visible = gate.root.visible = shot || fire
    const fall = shot ? t - 0.85 : t + 1.15
    const wave = shot ? t - 1.49 : t + 0.51
    for (const b of farms) {
      const delay = b.x === 10 ? 0 : 0.39
      arena.debris(
        b,
        shot || fire ? 1 : restore ? 1 - S(t, delay, 2.21 + delay * 0.4) : 0,
      )
    }
    cover(n === 65 ? t : 0)
    if (shot || fire) {
      mecha.root.position.set(0, 0, 12)
      mecha.root.rotation.y = PI
      mecha.update(dt, {
        action: 'shoot',
        progress: shot ? 0.53 : 0.53 + 0.47 * S(t, 0, 1.1),
      })
      monster.root.position.set(0, 0, -4 - S(fall, 0, 1) * 2.3)
      monster.update(dt, {
        action: fall > 0 ? 'fall' : 'roar',
        progress: S(fall, 0, 1.45),
      })
      gate.animate({ time: wave + 2, gate: 1, mode: 'fight' })
      split(fire ? t - 0.17 : -1)
      mecha.anchors.gun.getWorldPosition(muzzle)
      tip.copy(muzzle).lerp(target, clamp((wave + 1.18) / 1.18, 0, 1))
      const width = shot ? S(t, 0.29, 0.41) : 1 - S(t, 0.03, 0.44)
      laser(muzzle, tip, width * (0.69 + 0.065 * sin(wave * 72)))
      fx.burst(fall, 0, 7.4, -4, 1.44, rock)
      fx.plume(fall, 0, 6, -4, 1.34, true)
      fx.burst(wave, 0, 9, -23, 2.32, blue, 0x8affff)
      if (shot) {
        const f = S(t, 0.12, 1.88)
        look(
          18 - 3 * f,
          3.3 + 4 * f,
          17 - 22 * f,
          0,
          6.8,
          10 - 29 * f,
          49,
          0.68,
        )
        bloom(tip, 14 + 9 * width, 0xffb35e, 270 * width, 1.68)
        shake(t - 0.31, 0.29)
        shake(fall, 0.54)
        shake(wave, 0.45)
      } else {
        const d = t - 0.17
        const flare = exp(-Math.abs(d) * 4) + 1.2 * exp(-Math.abs(t - 0.58) * 5)
        fx.burst(d - 0.23, 0, 8, -22, 2.3, steel)
        fx.plume(d, 0, 6, -21, 4.23, true)
        fx.plume(t - 0.56, 0, 1, -19, 5, false, true)
        look(-6 - 3 * u, 1.27 + 4 * u, 21 + 5 * u, -2, 7 + 3 * u, -17, 52, 0.69)
        bloom(
          tmp.set(0, 9, -19),
          12 + flare * 102,
          0xffd591,
          flare * 3900,
          flare * 2.6,
        )
        shake(d, 0.55)
        shake(t - 0.58, 1.04)
      }
    } else {
      laser()
      if (restore) {
        const d = 2.18 - t
        fx.burst(d, 10, 1.5, -5, 0.83, rock, 0x82f2ff)
        fx.plume(d, 10, 0.36, -4, 1.24, false, true)
        look(
          2 + 7 * u,
          2.8 + 2.66 * u,
          2.76 + 2.4 * u,
          10,
          1.76 + u,
          -5,
          53,
          0.87,
        )
        bloom(
          tmp.set(10, 1.3 + S(t, 0, 2) * 3, -2),
          9,
          0x98ffff,
          48,
          1 - S(t, 1.54, 2.27),
        )
        shake(t - 2.18, 0.071)
      } else {
        look(4.7 - 3.8 * u, 17.4 - 7 * u, 28 + 4 * u, 0, -0.44, 20, 48, 0.86)
        fx.plume(t - 2.28, 0, 0.23, 20, 0.94, false, true)
        bloom(tmp.set(0, -1.2, 20), 8, 0x42baff, 54 * (1 - S(t, 1.48, 2.32)))
        shake(t - 2.32, 0.163)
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
      arena.debris(
        b,
        after ? S(elapsed, b.x > 0 ? 1.17 : 1.88, b.x > 0 ? 2.06 : 2.71) : 0,
      )
    for (const b of lane)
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
