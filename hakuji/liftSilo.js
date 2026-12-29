import { openSky } from './finishes.js'
import * as T from 'three'
import { group } from './modelParts.js'
import {
  shaftDepth,
  ascent,
  fieldEnd,
  ignition,
  impact,
  overhead,
  paddy,
  release,
  shutters,
  unsealTime,
  sealTime,
  surfaceTime,
  carriageHeight,
} from './launchMotion.js'
const { PI, sin, cos } = Math
const { lerp, smoothstep } = T.MathUtils
const sides = [-1, 1]
const deck = 0x515c69,
  steel = 0x939ca9,
  black = 0x1c2431,
  brass = 0xc78b38,
  amber = -0xffaa43

// All leaves are built along local X. Turning the whole cassette also
// turns its split line, slide rails, seals, hazard paint and edge lamps.
function bulkheads({ root, box, cylinder }) {
  const pairs = shutters.map(({ axis, y }, index) => {
    const frame = group(root, 0, y, 0)
    frame.name = '発進口／第' + (index + 1) + '隔壁'
    if (axis === 'z') frame.rotation.y = -PI / 2
    const light = index === 1 ? -0x6bd9ff : amber
    const face = [0x606c76, 0x374b62, 0x48535f][index]
    return sides.map((k) => {
      // A pocket at each end, with the bright leading edge still visible
      // when the doors are locked back. Keep the central 9 m clear.
      box(frame, black, 4.92 * k, 0, 0, 0.2, 0.8, 10)
      for (const s of sides) {
        box(frame, steel, 4.78 * k, 0.34 * s, 0, 0.32, 0.1, 9.76)
        box(frame, black, 2.43 * k, 0, s * 4.94, 4.86, 0.72, 0.29)
        box(frame, deck, 2.43 * k, 0.33, s * 4.77, 4.86, 0.087, 0.18)
        box(frame, light, 2.43 * k, 0.38, s * 4.77, 3.88, 0.018, 0.059)
      }
      const leaf = group(frame)
      box(leaf, 0x101924, 2.5 * k, -0.041, 0, 5, 0.446, 9.53)
      // Raised armour panels, dark seal, recessed actuator covers.
      box(leaf, deck, 0.21 * k, 0.012, 0, 0.39, 0.492, 9.52)
      box(leaf, light, 0.127 * k, 0.26, 0, 0.061, 0.021, 9.18)
      for (const s of sides) {
        box(leaf, steel, 0.327 * k, 0.27, s * 2.38, 0.068, 0.038, 4.61)
        box(leaf, brass, 2.69 * k, 0.219, s * 4.44, 4.47, 0.06, 0.187)
        for (let j = 0; j < 3; j++) {
          const z = s * (0.715 + 1.423 * j)
          box(leaf, face, 2.74 * k, 0.2, z, 4.59, 0.086, 1.377)
          box(leaf, black, 3.44 * k, 0.249, z, 2.31, 0.025, 0.94)
          box(leaf, deck, 3.44 * k, 0.257, z, 2.14, 0.028, 0.78)
          for (const x of [0.65, 2.06, 4.72])
            cylinder(
              leaf,
              steel,
              x * k,
              0.245,
              z + s * 0.51,
              0.052,
              0.041,
              0.052,
              null,
              6,
            )
          for (let i = 0; i < 3; i++)
            box(
              leaf,
              0x18222c,
              (3.89 + 0.183 * i) * k,
              0.276,
              z,
              0.096,
              0.018,
              0.62,
            )
          box(leaf, light, 0.005 * k, -0.037, z, 0.01, 0.102, 0.84)
        }
        // Double chevrons point away from the centre in the direction of travel.
        for (const x of [0.98, 1.55]) {
          const rot = [0, -k * s * 0.56, 0]
          box(leaf, black, x * k, 0.252, s * 0.57, 0.348, 0.035, 1.448, rot)
          box(leaf, brass, x * k, 0.274, s * 0.57, 0.211, 0.022, 1.36, rot)
        }
        for (let i = 0; i < 6; i++)
          box(
            leaf,
            brass,
            0.763 * k,
            0.252,
            s * (1.81 + 0.414 * i),
            0.55,
            0.022,
            0.177,
            [0, -0.53 * k * s, 0],
          )
      }
      // One, two, three illuminated indices distinguish successive decks.
      for (let j = 0; j <= index; j++)
        box(leaf, light, k * (2.9 + j * 0.295), 0.279, 0, 0.141, 0.033, 1.44)
      return leaf
    })
  })
  return (time) => {
    shutters.forEach(({ open, close }, i) => {
      const travel =
        4.65 *
        (smoothstep(time, open, open + unsealTime) -
          smoothstep(time, close, close + sealTime))
      pairs[i][0].position.x = -travel
      pairs[i][1].position.x = travel
    })
  }
}

// Each moving panel carries the crop and water together. The gap below
// is cut into the same field and sky used by the playable battle.
export function doors(parts) {
  const { root, arena, box, lamp } = parts
  const moveShutters = bulkheads(parts)
  const topPlane = new T.PlaneGeometry()
  const leaves = []
  const strips = []
  for (const k of sides) {
    const g = group(root)
    g.name = '発進口／水田' + (k < 0 ? '左' : '右')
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
    const strip = group(g)
    strips.push(strip)
    box(strip, -0x7ecbe3, k * 0.005, 0.002, 0, 0.009, 0.01, 10)
    for (let i = 0; i < 11; i++) {
      const z = i * 0.9 - 4.5
      box(g, deck, k * 0.182, -0.384, z, 0.434, 0.678, 0.12)
      box(g, brass, k * 0.278, -0.067, z, 0.354, 0.037, 0.121)
      box(g, amber, k * 0.152, -0.318, z + 0.44, 0.324, 0.13, 0.424)
      lamp(strip, 0.014 * k, 0.022, z, 0.143, 0.125, 0x53ceff, 0.41)
    }
    arena.plant(g, k)
  }
  return (time) => {
    moveShutters(time)
    const lowered =
      smoothstep(time, paddy.lower, paddy.down) -
      smoothstep(time, paddy.raise, paddy.flush)
    const open =
      smoothstep(time, paddy.slide, paddy.open) -
      smoothstep(time, paddy.return, paddy.shut)
    const travel = open * 5.09
    const y = -paddy.depth * lowered
    for (const [i, k] of sides.entries()) {
      leaves[i].position.set(k * travel, y, 0)
      leaves[i].visible = open < 1
    }
    arena.travel.value = travel
    // The marker belongs to the trays, never the standing water outside.
    const ignited =
      smoothstep(time, 0.27, 0.7) - smoothstep(time, paddy.raise, paddy.flush)
    for (const strip of strips) {
      strip.visible = ignited > 0
      strip.position.y = -0.047 * (1 - ignited)
    }
    arena.seamLight.value = ignited
    return y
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

export function pit({ root, box, rod, cylinder, lamp }, entry = false) {
  // The workshop's last crosshead stays at eye level at the bottom. Guide
  // rails run uninterrupted to the field. The steel frames and their marker
  // lights share two draws per wall, independent of the number of levels.
  const bay = group(root, 0, 14 - shaftDepth, 0)
  crosshead({ box, cylinder }, bay)
  const base = -shaftDepth
  const cage = group(root, 0, base, 0)
  cage.name = '白磁一号／射出台'
  const ribs = Math.floor(shaftDepth / 3.5)
  const braces = []
  box(root, black, 0, base - 0.57, 0, 10.3, 0.56, 10.3)
  // The transfer shot uses the same firing platform, but only the lowest
  // storeys and three shaft walls are in view. The gate forms its fourth wall.
  const wallHeight = entry ? 35 : shaftDepth
  const centre = base + wallHeight / 2 - 0.04
  // Each guide section terminates at a pocket. No rail crosses a shutter.
  const tracks = entry
    ? [[base, base + wallHeight]]
    : shutters.map(({ y }, i) => [
        shutters[i + 1] ? shutters[i + 1].y + 0.49 : base,
        y - 0.49,
      ])
  for (let j = 0; j < 4; j++) {
    if (entry && j === 2) continue
    const g = group(root)
    g.rotation.y = (j * PI) / 2
    box(g, 0x0a1120, 0, centre, -5.18, 10.2, wallHeight, 0.34)
    if (!entry) {
      box(g, black, 0, -0.147, -5, 10, 0.24, 0.12)
      box(g, deck, 0, -0.327, -4.994, 10, 0.13, 0.09)
      for (let i = -4; i <= 4; i++) {
        box(g, 0x384858, i, -0.625, -5.004, 0.969, 0.42, 0.063)
        box(g, i % 2 ? amber : -0xb3dfee, i, -0.592, -4.962, 0.54, 0.071, 0.03)
      }
    }
    for (const k of sides) {
      for (const [low, high] of tracks) {
        const railCentre = (high + low) / 2,
          rails = high - low
        box(g, deck, 3.73 * k, railCentre, -4.86, 0.351, rails, 0.378)
        cylinder(g, 0xacbac4, 3.73 * k, railCentre, -4.6, 0.093, rails)
        box(g, black, 2.36 * k, railCentre, -4.85, 0.44, rails, 0.29)
        box(g, -0x3487ab, 2.36 * k, railCentre, -4.69, 0.055, rails, 0.02)
      }
      const doorway = entry && ((j === 1 && k < 0) || (j === 3 && k > 0))
      for (let h = entry ? ribs - 10 : 1; h < ribs; h++) {
        const y = (-(h + 0.48) * shaftDepth) / ribs
        if (shutters.some((gate) => Math.abs(y - gate.y) < 0.86)) continue
        const gate = h % 4 === 0
        if (k > 0) box(g, deck, 0, y, -4.961, 9.91, gate ? 0.43 : 0.203, 0.173)
        const c = gate ? amber : -0x94e6ff
        box(
          g,
          c,
          k * 1.47,
          y,
          -4.838,
          gate ? 2.51 : 1.17,
          gate ? 0.19 : 0.107,
          0.074,
        )
        box(g, black, k * 3.72, y, -4.71, 0.646, 0.306, 0.647)
        box(g, gate ? brass : deck, k * 3.72, y, -4.37, 0.576, 0.221, 0.05)
        // Leave the shoulder and foot paths clear at the entrance.
        if (doorway && y - base < 11.5) continue
        // Chamfered corner struts and nested chevrons mark the direction.
        box(g, 0x283042, k * 4.129, y, -4.129, 2.31, 0.282, 0.22, [
          0,
          (k * PI) / 4,
          0,
        ])
        if (gate) {
          box(g, amber, k * 4.072, y, -4.072, 1.85, 0.079, 0.16, [
            0,
            (k * PI) / 4,
            0,
          ])
          if (shutters.some((gate) => Math.abs(y + 1.22 - gate.y) < 0.86))
            continue
          box(g, c, k * 0.32, y + 1.22, -4.94, 0.718, 0.153, 0.064, [
            0,
            0,
            -k * 0.49,
          ])
          box(g, brass, k * 0.32, y + 0.84, -4.94, 0.718, 0.094, 0.064, [
            0,
            0,
            -k * 0.49,
          ])
          if (j === 0 || h < 5)
            lamp(g, k * 1.46, y, -4.66, 2.52, 1.07, 0xff9a39, 0.58)
        }
      }
      // Opposite walls otherwise stamp duplicate coplanar rails.
      if (doorway || j > 1) continue
      box(g, deck, k * 4.11, base + 0.08, 0, 0.207, 0.166, 8.32)
      box(g, amber, k * 4.11, base + 0.173, 0, 0.057, 0.072, 8.19)
    }
  }
  box(cage, black, 0, -0.155, 0, 7.61, 0.306, 6.3)
  for (const k of sides) {
    box(cage, deck, k * 3.47, -0.111, 0, 0.373, 0.284, 6.3)
    box(cage, amber, k * 3.47, 0.028, 0, 0.091, 0.024, 5.76)
    for (const n of sides) {
      box(cage, brass, k * 3.6, -0.128, n * 3.56, 0.441, 0.28, 1.1)
      box(cage, -0xffbb51, k * 1.57, -0.0135, n * 2.84, 2.96, 0.027, 0.115)
      lamp(cage, k * 2.82, 0.14, n * 2.84, 2.7, 2.7, 0xff8234, 0.82)
    }
  }
  for (const k of sides) {
    const g = group(root, 0, base, 0)
    g.name = '白磁一号／足部拘束具' + (k > 0 ? '右' : '左')
    braces.push(g)
    // The two jaws seat against different radii: the foot projects
    // farther than the shin. Pads take up the last few centimetres.
    const axle = k * 2.824
    cylinder(g, deck, axle, 0.927, 0, 0.288, 1.93)
    for (const h of [0.69, 1.69]) {
      const z = h < 1 ? -1.894 : -1.493
      const depth = h < 1 ? 0.323 : 0.176
      box(g, black, axle, h, (z + 0.63) * 0.5, 0.564, 0.45, 0.63 - z)
      box(g, deck, k * 2.079, h, z, 1.999, 0.396, 0.344)
      box(g, 0x14171c, k * 1.649, h, z + 0.15 + depth / 2, 0.844, 0.329, depth)
      box(g, 0x172333, k * 1.896, h, z - 0.18, 1.442, 0.333, 0.037)
      for (let j = 0; j < 4; j++)
        box(
          g,
          0xe8aa29,
          k * (1.36 + j * 0.35),
          h,
          z - 0.205,
          0.164,
          0.316,
          0.022,
          [0, 0, -k * 0.447],
        )
      cylinder(g, steel, axle, h + 0.23, 0, 0.311, 0.082)
      cylinder(g, black, axle, h, z - 0.19, 0.151, 0.109, 0.166, [PI / 2, 0, 0])
      cylinder(
        g,
        steel,
        axle,
        h,
        z - 0.248,
        0.079,
        0.025,
        0.079,
        [PI / 2, 0, 0],
        6,
      )
      box(g, amber, k * 2.789, h - 0.109, z - 0.26, 0.154, 0.024, 0.022)
    }
    for (let i = 0; i < 7; i++)
      rod(
        cage,
        deck,
        [k * 0.4, -0.032, i * 0.4 - 1.2],
        [k * 3.24, -0.032, i * 0.4 - 1.2],
        0.032,
      )
  }
  return (t, height = base) => {
    cage.position.y = height
    for (const [i, k] of sides.entries()) {
      braces[i].position.x = k * 1.318 * smoothstep(t, 4.08, 4.72)
      braces[i].position.y = base - 0.83 * smoothstep(t, 4.67, 5.22)
    }
  }
}

// Hundreds of changing water paths, batched into one instanced mesh.
function spray(root, random, feet) {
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
  const marks = feet.map(() => new T.Vector3())
  return (time, t, travel, waterY) => {
    // Reuse the launch spray for the two separate impacts in the paddy.
    // Project the actual sole positions into the water tray's local frame.
    const splash = time >= impact
    const spill =
      smoothstep(time, paddy.slide, paddy.slide + 0.31) *
      (1 - smoothstep(time, paddy.open - 0.3, paddy.open + 0.23))
    rain.visible = spill > 0 || (t > 6.31 && t < 9.53)
    if (!rain.visible) return
    if (splash)
      feet.forEach((foot, i) =>
        root.worldToLocal(foot.getWorldPosition(marks[i])),
      )
    mat.opacity = splash ? 0.157 : spill ? 0.23 * spill : 0.33
    const burst = t > 6.31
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
        // Break the sheet up against the first closed shutter, not through it.
        const a = (s + time * (1.82 + 0.64 * v)) % 1
        tap.position.set(
          k * (travel - a * (0.64 + w)),
          waterY - a * a * 0.86,
          z + 0.17 * sin(7 * a),
        )
        tap.rotation.z = (-k * 0.24) / (a + 0.19)
        tap.scale.set(r, r * (1.7 + 3.4 * a), r)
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
  const flare = lamp(
    root,
    0,
    9.381 - shaftDepth,
    -1.14,
    5,
    0.319,
    0xffb639,
    0.98,
  )
  const light = new T.PointLight(0xff934a, 37, 15)
  light.position.set(1.8, -5, 16)
  scene.add(light)
  const fogColor = scene.fog.color.clone()
  const fogDensity = scene.fog.density
  const underground = new T.Color(0x08172b)
  return (time, dt) => {
    const t = surfaceTime(time)
    const { height } = ascent(time)
    const waterY = open(time)
    braces(t, carriageHeight(time, height))
    const downShaft = smoothstep(
      time,
      shutters[0].open + 0.31,
      shutters[1].open,
    )
    const inside = downShaft * (1 - smoothstep(height, -26, -5))
    scene.fog.color.lerpColors(fogColor, underground, inside)
    scene.fog.density = lerp(fogDensity, 0.015, inside)
    // The impact travels up through the knees, then the torso, while
    // the soles remain still. Recover more slowly than the initial catch.
    const age = Math.max(0, t - 8.5)
    const catchFall = 1 - Math.max(0, 1 - age / 0.37) ** 2.31
    const rebound = sin(PI * smoothstep(age, 0.82, 1.55))
    const load = catchFall * (1 - smoothstep(age, 0.37, 1.26)) - 0.081 * rebound
    const dive = sin(PI * smoothstep(age, 0, 0.57))
    const z = 20 - 8 * smoothstep(t, 6.62, 8.5)
    mecha.root.position.set(0, height, z)
    if (t > 6.28 && t < 7.52) openSky(mecha.root, smoothstep(t, 6.29, 6.94))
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
      power: 1,
    })
    water(time, t, arena.travel.value, waterY)
    beast.root.visible = t >= 6.22
    beast.update(dt, { action: 'idle' })
    flare.visible = t >= 5.34 && time < ignition
    flare.scale.y = 0.21 + 0.16 * sin(PI * smoothstep(t, 5.39, 5.91))
    const lowerView =
      downShaft * (shutters[0].y - shutters[1].y) +
      smoothstep(time, shutters[1].open + 0.31, shutters[2].open) *
        (shutters[1].y - shutters[2].y)
    light.position.y =
      time < fieldEnd
        ? 2 - lowerView
        : height + 3 + 6 * smoothstep(t, 4.84, 5.07)
    light.intensity =
      (29 +
        sin(PI * smoothstep(time - ignition, -0.43, 0.56)) * 87 +
        17 * inside * (1 + cos((height * PI) / 7))) *
      (1 - smoothstep(t, 6.29, 7.12))
    const narrow = T.MathUtils.clamp(
      (0.89 - innerWidth / innerHeight) * 2.3,
      0,
      1,
    )
    const portraitPullback = Math.max(0, 0.62 / (innerWidth / innerHeight) - 1)
    if (time < paddy.lower) {
      setCamera(
        0.034,
        0.29 + 0.38 * smoothstep(time, 0, paddy.lower),
        24.32 - time * 1.4,
        0,
        0.225,
        15,
        58,
      )
    } else if (time < paddy.open) {
      // Keep the fixed rim in frame as a height reference before sliding.
      const rise = smoothstep(time, paddy.lower, paddy.open)
      setCamera(
        4.4 - 2.8 * rise,
        7.8 + 6.8 * rise + 2.8 * narrow + 7 * portraitPullback,
        30.6 - 3.4 * rise + 1.4 * narrow + 6 * portraitPullback,
        0,
        -0.45,
        20,
        56 - 8 * rise,
      )
    } else if (time < fieldEnd) {
      // Drop through each opening, keeping the next pair facing the same
      // screen axes. When the last pair slides away we see down to the bay.
      const f = smoothstep(time, paddy.open, fieldEnd)
      const plunge = smoothstep(time, shutters[2].open + 0.33, fieldEnd)
      const eyeY =
        12.9 + 4.7 * narrow + 4.5 * portraitPullback - lowerView - 7.9 * plunge
      setCamera(
        0.25 * (1 - f),
        eyeY,
        21.56 - 1.21 * f,
        0,
        eyeY - 15,
        20,
        52 + 12 * plunge,
        -0.047 + 0.146 * f,
      )
    } else if (t < 5) {
      setCamera(
        -0.41 + 0.83 * (t - 4),
        height + 0.61,
        15.91,
        0,
        height + 1.59,
        20,
        62,
      )
    } else if (t < 6) {
      setCamera(
        0.258,
        height + 9.15,
        16.65 + 0.642 * (t - 5),
        0,
        height + 9.36,
        20,
        36,
      )
    } else if (time < release) {
      // From the lip of the shaft the tiny lamps on the helmet rise
      // through a hundred metres of alternating cyan and amber steel rings.
      const u = smoothstep(time - ignition, 1.76, 3.67)
      setCamera(
        1.42 - u * 2.41,
        -1.24,
        16.95,
        0,
        height + 8,
        20,
        55 - 27 * u,
        0.05 - 0.16 * u,
      )
    } else if (time >= overhead && time < impact) {
      // Follow the heels past the lip and look back into the closing shaft.
      const f = smoothstep(time, overhead, impact)
      setCamera(
        -0.6 - 0.36 * f,
        19.7 - 6.3 * f + 4 * narrow,
        23.4 + f * 1.3,
        0,
        -0.7,
        18.95 + 0.88 * f,
        52,
      )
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
