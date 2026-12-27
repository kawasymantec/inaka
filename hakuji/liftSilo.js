import { riceMaterial } from './arena.js'
import { openSky } from './finishes.js'
import * as T from 'three'
import { group } from './modelParts.js'
const { PI, sin, cos } = Math
const { lerp, smoothstep } = T.MathUtils
const sides = [-1, 1]
const deck = 0x515c69,
  black = 0x1c2431,
  brass = 0xc78b38,
  amber = -0xffaa43

// Each moving panel carries the crop and water together. The gap below
// is cut into the same field and sky used by the playable battle.
export function doors({ root, arena, box, lamp, random }) {
  const topPlane = new T.PlaneGeometry()
  const leaves = []
  for (const k of sides) {
    const g = group(root)
    leaves.push(g)
    box(g, black, k * 2.5, -0.364, 0, 5, 0.57, 9.98)
    const top = new T.Mesh(topPlane, arena.water)
    top.receiveShadow = true
    top.rotation.x = -PI / 2
    top.scale.set(5, 10, 1)
    top.position.set(k * 2.5, 0, 0)
    g.add(top)
    box(g, deck, k * 0.152, -0.236, 0, 0.303, 0.37, 10)
    box(g, black, k * 0.048, -0.014, 0, 0.082, 0.026, 10)
    box(g, -0xacefff, k * 0.012, 0.04, 0, 0.024, 0.022, 10)
    for (let i = 0; i < 11; i++) {
      const z = i * 0.9 - 4.5
      box(g, deck, k * 0.182, -0.384, z, 0.434, 0.678, 0.12)
      box(g, brass, k * 0.278, -0.067, z, 0.354, 0.037, 0.121)
      box(g, amber, k * 0.152, -0.318, z + 0.44, 0.324, 0.13, 0.424)
      lamp(g, 0.014 * k, 0.067, z, 0.151, 0.194, 0x53ceff)
    }
    const positions = [],
      colors = [],
      indices = []
    for (let j = 0; j < 13; j++)
      for (let i = 0; i < 26; i++) {
        const x = k * (j * 0.38 + 0.431 + random() * 0.052),
          z = i * 0.38 - 4.84 + random() * 0.078
        const h = 0.91 + random() * 0.25
        for (let b = 0; b < 7; b++) {
          const a = (b * PI * 2) / 7
          const u = 0.017 * sin(a),
            v = 0.017 * cos(a),
            y = (0.42 + random() * 0.285) * h
          const start = positions.length / 3
          const value = random() * 0.12
          for (let n = 0; n <= 3; n++) {
            const t = n / 3,
              bend = t * t * (b + 1) * 1.13,
              width = (1 - t) * 0.7 + 0.3,
              rise = y * t
            const cx = x - v * bend,
              cz = z + u * bend
            for (const dir of sides) {
              positions.push(cx + dir * u * width, rise, cz + dir * v * width)
              const glow = 0.21 + t * 0.79 + dir * 0.089
              colors.push(
                (0.25 + value) * glow,
                (0.343 + value) * glow,
                0.049 * glow,
              )
            }
            const q = start + 2 * n
            if (n) indices.push(q - 2, q - 1, q, q, q - 1, q + 1)
          }
        }
      }
    const grass = new T.BufferGeometry()
    grass.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    grass.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    grass.setIndex(indices)
    const plants = new T.Mesh(
      grass,
      riceMaterial(grass, null, arena.sky.material.uniforms),
    )
    plants.receiveShadow = true
    g.add(plants)
  }
  const seam = group(root)
  for (let j = 0; j < 13; j++)
    lamp(seam, 0, 0.044, 0.7 * j - 4, 1, 0.09, 0x55c9ff)
  return (t) => {
    const open = smoothstep(t, 1.77, 3.94) * (1 - smoothstep(t, 7.55, 8.54))
    for (const [i, k] of sides.entries())
      leaves[i].position.set(k * open * 5.09, open * 0.089, 0)
    seam.visible = t < 1.83
  }
}

// The crosshead at eye level is the last part of the hydraulic
// hoist visible before the machine reaches daylight.
export function crosshead({ box, cylinder }, root) {
  const dark = 0x141a25
  for (const k of sides) {
    const x = k * 1.12
    box(root, dark, x, -4.44, -4.779, 2.21, 3.456, 0.19)
    box(root, deck, x, -4.49, -4.641, 2.1, 3.23, 0.126)
    box(root, black, x, -4.49, -4.567, 1.938, 2.37, 0.094)
    for (let j = 0; j < 8; j++) {
      box(
        root,
        dark,
        x,
        -5.44 + j * 0.261,
        -4.478,
        1.863,
        0.213,
        0.057,
        [0.44, 0, 0],
      )
      box(
        root,
        j === 2 || j === 6 ? -0xff9a37 : deck,
        x,
        -5.415 + j * 0.261,
        -4.451,
        1.723,
        0.029,
        0.087,
        [0.41, 0, 0],
      )
    }
    for (let j = 0; j < 3; j++) {
      box(
        root,
        brass,
        k * 0.194,
        -5.13 + j * 0.486,
        -4.401,
        0.418,
        0.188,
        0.064,
        [0, 0, k * 0.54],
      )
      box(
        root,
        amber,
        k * 0.192,
        -5.087 + j * 0.486,
        -4.368,
        0.391,
        0.036,
        0.021,
        [0, 0, k * 0.54],
      )
    }
    for (let i = 0; i < 3; i++) {
      const p = k * (2.57 + i * 0.263)
      cylinder(
        root,
        i === 1 ? 0x9fc2db : deck,
        p,
        -4.59,
        -4.63,
        0.109,
        8.72,
        0.114,
      )
      for (let j = 0; j < 4; j++)
        cylinder(root, dark, p, -6.96 + j * 1.818, -4.63, 0.139, 0.11, 0.139)
    }
    box(root, black, k * 2.262, -4.37, -4.348, 0.182, 8.43, 0.324)
    box(root, -0x81e5ff, k * 2.262, -4.29, -4.178, 0.043, 7.93, 0.016)
    for (let j = 0; j < 10; j++) {
      const h = -8.11 + j * 0.862
      box(root, deck, k * 2.673, h, -4.398, 0.61, 0.101, 0.151)
      box(root, amber, k * 2.709, h, -4.31, 0.48, 0.036, 0.043)
    }
  }
  for (let j = 0; j < 11; j++) {
    box(
      root,
      brass,
      (j - 5) * 0.399,
      -1.21,
      -4.87,
      0.211,
      0.433,
      0.141,
      [0, 0, 0.522],
    )
  }
}
export function pit({ root, box, rod, cylinder, lamp }) {
  crosshead({ box, cylinder }, root)
  const braces = []
  box(root, black, 0, -14.39, 0, 10.3, 0.56, 10.3)
  for (let j = 0; j < 4; j++) {
    const g = group(root)
    g.rotation.y = (j * PI) / 2
    box(g, black, 0, -7.21, -5.18, 10.2, 14.4, 0.34)
    for (const k of sides) {
      box(g, deck, 3.73 * k, -7.21, -4.86, 0.351, 14.4, 0.378)
      cylinder(g, 0xacbac4, 3.73 * k, -7.21, -4.6, 0.093, 14.42)
      for (let h = 0; h < 6; h++) {
        const y = -2.375 * h - 0.82
        if (k > 0) box(g, deck, 0, y, -4.961, 9.91, 0.203, 0.173)
        box(g, amber, k * 2.02, y, -4.838, 1.27, 0.123, 0.074)
        box(g, black, k * 3.72, y, -4.71, 0.646, 0.306, 0.647)
        box(g, brass, k * 3.72, y, -4.37, 0.576, 0.221, 0.05)
        lamp(g, k * 2.02, y, -4.66, 1.92, 0.91, 0xff9a39, 0.68)
      }
      box(g, deck, k * 4.11, -13.92, 0, 0.207, 0.166, 8.32)
      box(g, amber, k * 4.11, -13.827, 0, 0.057, 0.072, 8.19)
    }
  }
  for (const k of sides) {
    const g = group(root, 0, -14, 0)
    braces.push(g)
    cylinder(g, deck, k * 2.47, 0.927, 0, 0.328, 1.93)
    for (const h of [0.69, 1.69]) {
      box(g, black, k * 2.47, h, 0, 0.624, 0.45, 1.91)
      box(g, deck, k * 1.9, h, -0.937, 1.671, 0.422, 0.384)
      for (let j = 0; j < 4; j++)
        box(
          g,
          0xe8aa29,
          k * (1.312 + j * 0.35),
          h,
          -1.142,
          0.182,
          0.431,
          0.06,
          [0, 0, -0.447],
        )
    }
    for (let i = 0; i < 7; i++)
      rod(
        root,
        deck,
        [k * 0.4, -14.1, i * 0.4 - 1.2],
        [k * 4.1, -14.1, i * 0.4 - 1.2],
        0.032,
      )
  }
  return (t) => {
    for (const [i, k] of sides.entries()) {
      braces[i].position.x = k * 1.79 * smoothstep(t, 4.08, 4.72)
      braces[i].position.y = -14 - 0.83 * smoothstep(t, 4.67, 5.22)
    }
  }
}

// Hundreds of changing water paths, batched into one instanced mesh.
export function spray(root, random, feet) {
  const N = 1576
  const mat = new T.MeshBasicMaterial({
    color: 0xcdeaff,
    transparent: true,
    depthWrite: false,
    opacity: 0.33,
    blending: T.AdditiveBlending,
  })
  const rain = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), mat, N)
  rain.frustumCulled = false
  root.add(rain)
  const drops = Array.from({ length: N }, (_, i) => ({
    k: i % 2 ? 1 : -1,
    z: random() * 9.33 - 4.66,
    s: random(),
    r: 0.007 + random() * 0.032,
    v: random(),
    w: random(),
  }))
  const tap = new T.Object3D()
  const marks = feet?.map(() => new T.Vector3())
  // During closure the hatch clock reverses while the stream keeps falling.
  return (t, flowTime = t) => {
    // Reuse the launch spray for the two separate impacts in the paddy.
    // Project the actual sole positions into the water tray's local frame.
    const splash = feet && t >= 8.5
    rain.visible = t > 1.83 && t < (splash ? 9.53 : 8.98)
    if (!rain.visible) return
    if (splash)
      feet.forEach((foot, i) =>
        root.worldToLocal(foot.getWorldPosition(marks[i])),
      )
    mat.opacity = splash ? 0.157 : 0.33
    const start = smoothstep(t, 1.77, 3.94),
      burst = t > 6.32
    const end = smoothstep(t, 7.48, 8.87)
    for (let i = 0; i < N; i++) {
      const { k, z, s, r, v, w } = drops[i]
      if (splash) {
        const mark = marks[i % 2]
        const age = t - 8.5 - 0.109 * s
        const speed = 2.76 + w * 5.36
        const h = age * (speed - 9.52 * age)
        const radius = 0.98 + age * (2.3 + 2.84 * v)
        const a = 1.35 * z
        tap.position.set(mark.x + radius * cos(a), h, mark.z + radius * sin(a))
        tap.scale.set(r, r * (1.2 + 4.9 * (1 - smoothstep(age, 0.08, 0.43))), r)
        tap.scale.multiplyScalar(smoothstep(h, 0, 0.24))
        tap.rotation.set(0.69 * sin(a), 0, -0.69 * cos(a))
      } else if (burst) {
        const a = Math.max(0, t - 6.31 - s * 0.82)
        const h = a * (6 + 10 * w) - 6.4 * a * a
        const d = (1 + v) * (1 + a * 2.561)
        tap.position.set(k * d * cos(z), h, d * sin(z) - 1.73 * a)
        tap.rotation.z = k * (a - 0.74)
        tap.scale.set(r, r * Math.max(0.25, 1 + 2 * (1 - a)), r)
      } else {
        const a = (s + flowTime * (0.94 + 0.39 * v)) % 1
        tap.position.set(
          k * (start * 4.961 - a * (2.2 + w)),
          0.014 - a * a * 14,
          z + 0.3 * sin(7 * a),
        )
        tap.rotation.z = (-k * 0.059) / (a + 0.076)
        tap.scale.set(r, r * (12 + 30 * a), r)
      }
      if (!splash) tap.scale.multiplyScalar(1 - end)
      tap.updateMatrix()
      rain.setMatrixAt(i, tap.matrix)
    }
    rain.instanceMatrix.needsUpdate = true
  }
}

export function buildSilo(p) {
  const { root, scene, camera, arena, mecha, beast, lamp, setCamera, random } =
    p
  root.position.z = 20
  const open = doors(p),
    braces = pit(p),
    water = spray(root, random, mecha.anchors.feet)
  scene.add(beast.root)
  beast.root.position.set(0, 0, -5)
  mecha.root.rotation.y = PI
  const flare = lamp(root, 0, -4.619, -1.14, 5, 0.319, 0xffb639, 0.98)
  const light = new T.PointLight(0xff934a, 37, 15)
  light.position.set(1.8, -5, 16)
  scene.add(light)
  return (t, dt) => {
    open(t)
    braces(t)
    const jump = Math.max(0, t - 6)
    const height =
      t < 6 ? -14 : t >= 8.5 ? 0 : -14 + 19 * jump - 5.36 * jump * jump
    // The impact travels up through the knees, then the torso, while
    // the soles remain still. Recover more slowly than the initial catch.
    const age = Math.max(0, t - 8.5)
    const catchFall = 1 - Math.max(0, 1 - age / 0.37) ** 2.31
    const rebound = sin(PI * smoothstep(age, 0.82, 1.55))
    const load = catchFall * (1 - smoothstep(age, 0.37, 1.26)) - 0.081 * rebound
    const dive = sin(PI * smoothstep(age, 0, 0.57))
    const z = 20 - 8 * smoothstep(t, 6.62, 8.5)
    mecha.root.position.set(0, height, z)
    if (t > 5.83 && t < 7.52) openSky(mecha.root, smoothstep(t, 6.29, 6.94))
    mecha.update(dt, {
      action: t < 5.91 ? 'standby' : 'launch',
      plant: smoothstep(t, 7.67, 8.46),
      brace: smoothstep(t, 7.88, 8.59) * (1 - smoothstep(age, 0.41, 1.24)),
      load,
      pitch:
        0.413 * smoothstep(age, 0, 0.448) * (1 - smoothstep(age, 0.448, 1.38)),
      guard: smoothstep(age, 0.41, 1.653),
      idleTime: t - 10.5,
      progress: smoothstep(t, 5.89, 8.91),
      power: smoothstep(t, 5.1, 5.55),
    })
    water(t)
    beast.root.visible = t >= 6.22
    beast.update(dt, { action: 'idle' })
    flare.visible = t >= 5.34 && t < 6
    flare.scale.y = 0.21 + 0.16 * sin(PI * smoothstep(t, 5.39, 5.91))
    light.position.y = -11 + 6 * smoothstep(t, 4.84, 5.07)
    light.intensity = 29 + sin(PI * smoothstep(t, 5.57, 6.56)) * 87
    const narrow = T.MathUtils.clamp(
      (0.89 - innerWidth / innerHeight) * 2.3,
      0,
      1,
    )
    if (t < 2) {
      setCamera(
        0.034,
        0.217 + smoothstep(t, 1, 2) * 0.52,
        24.32 - t * 1.4,
        0,
        0.225,
        15,
        58,
      )
    } else if (t < 4) {
      const rise = smoothstep(t, 1.82, 4)
      setCamera(
        3.2 * rise,
        7.5 + 9.54 * rise,
        25.18 + 3.73 * rise,
        0,
        -0.73,
        20,
        55,
      )
    } else if (t < 5) {
      setCamera(-0.41 + 0.83 * (t - 4), -13.39, 15.41, 0, -12.41, 20, 62)
    } else if (t < 6) {
      setCamera(0.258, -4.85, 16.65 + 0.642 * (t - 5), 0, -4.64, 20, 36)
    } else if (t < 8.5) {
      const f = smoothstep(t, 6.34, 7.83)
      setCamera(
        4.8,
        0.68 + 4.2 * f,
        9.54 - 8.41 * f,
        0,
        Math.max(0.8, height + 4.73),
        z,
        59 + 11 * narrow * smoothstep(t, 7.65, 8.45),
        0.071 * (1 - f),
      )
    } else {
      const f = smoothstep(t, 8.47, 10.43),
        jolt = 0.14 * dive * sin(t * 53)
      const eyeY = 4.44 + 1.84 * narrow,
        eyeZ = 22 + 3.4 * narrow
      setCamera(
        lerp(5.2, 7.5, f),
        eyeY - 3 * (1 - f) + jolt,
        eyeZ + 3.15 * (1 - f),
        -3.1 * narrow * (1 - f),
        5.47,
        -0.24,
        54 + 18 * narrow,
        0.04 * dive,
        true,
      )
    }
    arena.update(dt, camera)
  }
}
