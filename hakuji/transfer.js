// The launch shaft adjoins the hangar. Use floor coordinates throughout
// the approach, including the feet and their shadows, then let the silo
// take over from the stationary, interlocked carriage.
import * as T from 'three'
import { group } from './modelParts.js'
import { deckLights } from './floodlights.js'
import { shaftDepth } from './launchMotion.js'
import { pit } from './liftSilo.js'

const { PI, sin, cos } = Math
const { clamp, smoothstep, lerp } = T.MathUtils
const sides = [-1, 1]
const graphite = 0x121a24,
  deck = 0x344253,
  steel = 0x798591,
  brass = 0xefab37,
  amber = -0xffb347,
  ice = -0x93e5ff,
  danger = -0xff361b
const platform = 9.75,
  threshold = 5.2,
  floor = 0.063

export const transferEnd = 16.25

// The railings telescope with the two leaves of the maintenance bridge.
// Amber kick plates and red marker lamps trace their motion even head-on.
function gantry({ root, lamp, box, cylinder, rod }) {
  const leaves = []
  for (const k of sides) {
    const sections = []
    // Three nested trays run on staggered tracks. The handrails pass
    // beside one another and the outer section slots over the inner deck.
    for (let j = 0; j < 3; j++) {
      const g = group(root, 0, 4.65 + j * 0.073, 2.61)
      if (!j) g.name = '白磁一号／作業橋' + (k < 0 ? '右' : '左')
      sections.push(g)
      const width = 1.396 + j * 0.198
      box(g, graphite, k * 0.953, -0.027, 0, 1.89, 0.052, width)
      for (let i = 0; i < 10; i++)
        box(
          g,
          steel,
          k * (0.094 + 0.188 * i),
          -0.009,
          0,
          0.113,
          0.033,
          width - 0.084,
        )
      for (const n of sides) {
        const z = width * 0.5 * n
        for (const y of [-0.443, -0.102])
          box(g, deck, k * 0.947, y, z, 1.891, 0.087, 0.079)
        for (const y of [0.123, 0.58, 1.014])
          rod(
            g,
            brass,
            [k * 0.042, y, z],
            [k * 1.883, y, z],
            y < 0.2 ? 0.044 : 0.027,
          )
        for (let i = 0; i < 4; i++) {
          const x = k * (0.079 + i * 0.465)
          if (i % 2 === 0) {
            box(g, brass, x, 0.451, z, 0.048, 1.12, 0.056)
            box(g, graphite, x, -0.148, z, 0.124, 0.532, 0.088)
            box(g, amber, x, -0.201, z + n * 0.051, 0.074, 0.215, 0.012)
          }
          box(g, steel, x + k * 0.225, -0.274, z, 0.572, 0.052, 0.062, [
            0,
            0,
            k * (i % 2 ? 0.62 : -0.62),
          ])
        }
      }
    }
    const nose = sections[0]
    box(nose, graphite, k * 0.079, -0.227, 0, 0.137, 0.455, 1.48)
    for (let i = 0; i < 5; i++)
      box(
        nose,
        brass,
        k * 0.01,
        -0.227,
        -0.521 + i * 0.26,
        0.017,
        0.427,
        0.122,
        [0.42, 0, 0],
      )
    cylinder(nose, graphite, k * 0.115, 1.04, 0.695, 0.097, 0.105)
    cylinder(nose, danger, k * 0.115, 1.173, 0.695, 0.069, 0.166, 0.086)
    const beacon = lamp(nose, k * 0.115, 1.187, 0.695, 2, 2, 0xff2208, 0.96)
    leaves.push({ sections, k, beacon })
  }
  return (t, pulse) => {
    const withdraw = smoothstep(t, 2.94, 5.53)
    for (const { sections, k, beacon } of leaves) {
      for (let j = 0; j < sections.length; j++)
        sections[j].position.x =
          k * lerp(1.884 * j, 5.326 + 0.063 * j, withdraw)
      beacon.scale.setScalar(1.02 + pulse * 2.95)
    }
  }
}

// Recessed sill and two sliding armour slabs. The warning bands are on
// the seals, so they disappear into their pockets with the door.
function bulkhead({ root, box, lamp, cylinder }) {
  const frame = group(root, 0, 0, threshold)
  box(frame, graphite, 0, 23.35, 0, 10.58, 23.1, 0.657)
  box(frame, deck, 0, 11.89, 0, 10.62, 0.741, 1.052)
  const gates = []
  for (const k of sides) {
    for (const n of sides) {
      box(frame, deck, k * 4.978, 5.86, n * 0.655, 1.268, 11.78, 0.424)
      box(frame, steel, k * 4.5, 5.86, n * 0.87, 0.166, 11.78, 0.097)
      box(frame, graphite, k * 4.88, 5.86, n * 0.86, 0.419, 11.78, 0.126)
      for (let i = 0; i < 10; i++) {
        const h = 0.67 + 1.129 * i
        box(
          frame,
          i % 3 ? steel : amber,
          k * 4.87,
          h,
          n * 0.926,
          0.278,
          0.574,
          0.067,
        )
        box(frame, ice, k * 4.345, h, n * 0.811, 0.048, 0.871, 0.038)
      }
      box(frame, amber, k * 2.041, 11.494, n * 0.414, 3.493, 0.076, 0.095)
    }
    const g = group(frame)
    g.name = '白磁一号／後部隔壁' + (k < 0 ? '右' : '左')
    box(g, graphite, k * 2.305, 5.774, 0, 4.61, 11.54, 0.378)
    box(g, steel, k * 0.077, 5.797, 0, 0.138, 11.456, 0.563)
    box(g, graphite, k * 0.199, 5.798, 0, 0.143, 11.467, 0.638)
    for (let i = 0; i < 6; i++) {
      const y = 1.025 + i * 1.892
      box(g, deck, k * 2.475, y, 0, 4.108, 1.841, 0.433)
      box(g, 0x556475, k * 2.565, y, 0, 3.54, 1.354, 0.452)
      box(g, deck, k * 2.565, y, 0, 3.464, 1.258, 0.463)
      box(g, graphite, k * 2.565, y, 0, 3.196, 0.241, 0.479)
      box(g, 0x738293, k * 2.565, y + 0.055, 0, 2.736, 0.048, 0.5)
      for (const n of sides) {
        box(g, steel, k * 2.444, y + n * 0.779, 0, 4.187, 0.154, 0.528)
        cylinder(
          g,
          graphite,
          k * 0.581,
          y + n * 0.781,
          0,
          0.081,
          0.577,
          0.081,
          [PI / 2, 0, 0],
          6,
        )
      }
      box(g, danger, k * 0.197, y, 0, 0.056, 1.193, 0.663)
      for (let v = -2; v <= 2; v++)
        box(g, brass, k * 0.415, y + 0.371 * v, 0, 0.327, 0.144, 0.548, [
          0,
          0,
          -k * 0.62,
        ])
    }
    const beacon = lamp(g, k * 0.192, 5.408, -0.371, 3, 3, 0xff270b, 0.81)
    // Three solid locking dogs engage from alternate leaves only after
    // the door seals meet. These housings are bolted to the actual leaves.
    const bolts = group(g)
    const indicators = group(g)
    bolts.name = '白磁一号／隔壁錠' + (k < 0 ? '右' : '左')
    indicators.name = '白磁一号／隔壁確認灯' + (k < 0 ? '右' : '左')
    for (let i = 0; i < 3; i++) {
      const y = 3.46 + i * 1.892
      const drives = k === (i === 1 ? 1 : -1)
      const x = k * (drives ? 1.216 : 0.698)
      const w = drives ? 1.69 : 0.652
      box(g, graphite, x, y, -0.387, w, 0.536, 0.281)
      box(g, steel, x, y, -0.528, w - 0.045, 0.392, 0.091)
      box(g, deck, x, y, -0.571, w - 0.126, 0.335, 0.063)
      for (const n of sides) {
        const end = x + n * (w / 2 - 0.094)
        box(g, graphite, end, y, -0.603, 0.148, 0.444, 0.068)
        for (const h of [-0.143, 0.143])
          cylinder(
            g,
            steel,
            end,
            y + h,
            -0.652,
            0.046,
            0.043,
            0.046,
            [PI / 2, 0, 0],
            6,
          )
      }
      if (drives) {
        box(bolts, steel, k * 0.959, y, -0.415, 1.626, 0.253, 0.141)
        box(bolts, brass, k * 0.951, y, -0.491, 1.625, 0.137, 0.034)
        for (let j = 0; j < 6; j++)
          box(
            g,
            brass,
            k * (0.749 + j * 0.187),
            y,
            -0.609,
            0.097,
            0.306,
            0.019,
            [0, 0, -0.38 * k],
          )
      } else {
        box(g, graphite, x, y, -0.607, 0.275, 0.114, 0.032)
        box(indicators, -0x59ffd0, x, y, -0.631, 0.158, 0.047, 0.027)
      }
    }
    for (let i = 0; i < 6; i++)
      box(
        indicators,
        -0x6affde,
        k * 0.197,
        1.025 + i * 1.892,
        -0.346,
        0.065,
        1.208,
        0.038,
      )
    const ready = lamp(
      indicators,
      k * 0.207,
      5.72,
      -0.418,
      1,
      1,
      0x18ffbb,
      0.57,
    )
    gates.push({ k, g, beacon, bolts, indicators, ready })
  }
  return (t, pulse) => {
    const open = smoothstep(t, 3.64, 5.57) * (1 - smoothstep(t, 14.05, 15.7))
    for (const { g, k, beacon, bolts, indicators, ready } of gates) {
      g.position.x = k * open * 4.38
      beacon.scale.setScalar(t < 15.72 ? 1.47 + pulse * 3.41 : 0)
      bolts.position.x = k * (0.305 - 1.02 * smoothstep(t, 15.735, 16.071))
      indicators.visible = t >= 16.079
      ready.scale.setScalar(0.813 + 2.75 * (1 - smoothstep(t, 16.079, 16.55)))
    }
  }
}

function catapult(p) {
  const { root, box } = p
  // Match the -Z orientation and absolute shaft coordinates of buildSilo.
  const shaft = group(root, 0, shaftDepth + floor, platform)
  shaft.rotation.y = PI
  const braces = pit({ ...p, root: shaft }, true)
  // Flush threshold between the original service deck and the carriage.
  box(root, deck, 0, floor - 0.087, 4.99, 7.55, 0.154, 3.215)
  for (const k of sides) {
    for (let i = 0; i < 14; i++)
      box(
        root,
        i % 3 ? deck : 0x445261,
        k * (0.146 + i * 0.262),
        floor - 0.026,
        4.99,
        0.244,
        0.052,
        3.219,
      )
    for (const x of [0.484, 2.919, 3.477]) {
      box(root, graphite, k * x, floor + 0.01, 5.019, 0.153, 0.036, 3.234)
      box(
        root,
        x > 3 ? amber : steel,
        k * x,
        floor + 0.029,
        5.019,
        0.051,
        0.018,
        3.234,
      )
    }
  }
  // Reverse the very same clamp stroke used upon launch. The shoes stay
  // outboard until both feet are in their final locks.
  return (t) => braces(5.22 - 1.14 * smoothstep(t, 12.95, 13.62))
}

function bootShadow(root) {
  const blob = new T.Mesh(
    new T.PlaneGeometry(3.43, 4.32),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;
    void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;
    void main(){gl_FragColor=vec4(.003,.006,.012,.94*(1.-smoothstep(.24,1.,dot(v,v))));}`,
    }),
  )
  blob.rotation.x = -PI / 2
  root.add(blob)
  return blob
}

// Fixed world-space footfalls avoid the sliding caused by moving a looping
// walk animation at the wrong speed. Half steps start and end the stride.
function approach({ mecha, root }) {
  const { head, feet, rightForearm, leftForearm } = mecha.anchors
  const chest = head.parent,
    pelvis = chest.parent
  const legs = feet.map((foot, i) => {
    const shin = foot.parent,
      thigh = shin.parent
    const a = -shin.position.y,
      b = -foot.position.y
    const fore = i ? leftForearm : rightForearm
    return {
      i,
      k: sides[i],
      fore,
      foot,
      shin,
      thigh,
      a,
      b,
      target: new T.Vector3(),
      shadow: bootShadow(root),
    }
  })
  const axis = new T.Vector3(),
    orientation = new T.Quaternion(),
    toe = new T.Euler()
  return (t, dt) => {
    const u = clamp((t - 6.65) / 1.1, 0, 6)
    const weight = smoothstep(t, 6.5, 7.19) * (1 - smoothstep(t, 12.72, 13.78))
    const stride = platform / 5
    const z =
      stride * (u < 1 ? 0.5 * u * u : u > 5 ? 5 - 0.5 * (6 - u) ** 2 : u - 0.5)
    const sway = 0.306 * weight * sin(PI * (u + 0.083))
    const swing = weight * sin(PI * (u - 0.5))
    let shock = 0
    for (let i = 1; i <= 6; i++) {
      const age = Math.max(0, t - 6.65 - i * 1.1)
      shock += sin(14 * age) * Math.exp(-age * 7.4)
    }
    mecha.root.position.set(0, 0, z)
    mecha.update(dt, { action: 'standby' })
    let height = 4.864 - 0.087 * weight
    for (const { i, k, thigh, a, b, target } of legs) {
      let mark = 0,
        lift = 0
      for (let j = i; j < 6; j += 2) {
        const p = smoothstep(u, j + 0.102, j + 1)
        mark += (j === 0 || j === 5 ? 1 : 2) * stride * p
        lift += (j === 0 || j === 5 ? 0.485 : 0.78) * sin(PI * p)
      }
      const x = k * 1.579
      const y = floor + 0.664 + lift
      target.set(x - sway - thigh.position.x, y - thigh.position.y, mark - z)
      const reach = Math.sqrt((a + b) ** 2 - target.x ** 2 - target.z ** 2)
      height = Math.min(height, target.y + reach - 0.029)
    }
    height -= 0.14 * Math.max(0, shock)
    pelvis.position.set(sway, height, 0)
    chest.rotation.set(
      0.069 * weight + 0.037 * shock,
      0.112 * swing,
      -0.064 * sway,
    )
    head.rotation.set(
      0.085 - chest.rotation.x * 0.81 - 0.082 * smoothstep(t, 12.95, 13.86),
      -chest.rotation.y * 0.93,
      -chest.rotation.z,
    )
    for (const { k, fore, foot, shin, thigh, a, b, target, shadow } of legs) {
      const lift = target.y + thigh.position.y - floor - 0.664
      fore.parent.rotation.x = -k * 0.254 * swing + 0.047 * weight
      fore.rotation.x -= 0.185 * weight - 0.101 * k * swing
      shadow.position.set(k * 1.579, floor + 0.009, target.z + z + 0.271)
      shadow.scale.setScalar(1 - 0.229 * lift)
      target.y -= height
      // Two-link IK, keeping the entire sole level at contact.
      const cosine = (target.lengthSq() - a * a - b * b) / (2 * a * b)
      shin.rotation.x = Math.acos(clamp(cosine, -1, 1))
      axis
        .copy(foot.position)
        .applyQuaternion(shin.quaternion)
        .add(shin.position)
      thigh.quaternion.setFromUnitVectors(axis.normalize(), target.normalize())
      orientation.setFromEuler(
        toe.set(0.173 * lift * cos(PI * u) * -k, 0.078 * k, 0, 'YXZ'),
      )
      foot.quaternion
        .copy(thigh.quaternion)
        .multiply(shin.quaternion)
        .invert()
        .multiply(orientation)
    }
    return shock
  }
}

function cameraTrack({ setCamera, mecha }, t, shock) {
  const z = mecha.root.position.z
  const jolt = shock * 0.096
  if (t < 2.64) {
    const release = smoothstep(t, 1.3, 2.57)
    // From inside the gallery, watch the jack retract and its yoke rise.
    setCamera(
      4.43 + 0.57 * release,
      7.19 + 0.356 * release,
      3.074 - 0.18 * t,
      3.247 + 0.66 * release,
      7.702 + release * 1.003,
      0,
      46,
      -0.056,
    )
  } else if (t < 5.6) {
    const slide = smoothstep(t, 2.67, 5.56)
    // A single crane shot follows the split across the deck, revealing
    // the open blast door and the lift beyond as the two halves part.
    setCamera(
      0.17 * (slide - 1),
      11.97 - 3.05 * slide,
      1.424,
      0,
      3.83 - 0.98 * slide,
      3.13 + 5.3 * slide,
      60,
    )
  } else if (t < 6.65) {
    const ready = smoothstep(t, 5.6, 6.46)
    setCamera(
      -2.14 + 0.55 * ready,
      3.57 + 0.53 * ready,
      4.77,
      0,
      7.85 + 0.49 * ready,
      0,
      61,
    )
  } else if (t < 8.95) {
    const a = (t - 6.65) / 2.3
    setCamera(
      -2.86 + 0.97 * a,
      0.867 + 0.552 * a + jolt,
      4.947 + 1.9 * a,
      -1.47 + 2.846 * smoothstep(t, 7.74, 8.93),
      1.021 + 0.753 * a + 0.7 * jolt,
      z + 0.75,
      63,
      -0.047 * (1 - a),
    )
  } else if (t < 10.85) {
    const a = (t - 8.95) / 1.9
    setCamera(
      -1.76 + 2.815 * a,
      1.477 + 0.79 * a + jolt,
      13.69,
      0,
      4.55 + jolt * 0.4,
      z,
      59 + 15 * a,
      -0.033 * (1 - a),
    )
  } else if (t < 13.32) {
    const a = (t - 10.85) / 2.47
    setCamera(
      1.628 - 1.81 * a,
      1.73 + 1.777 * a + jolt,
      -1.477 + 2.084 * a,
      0,
      4.67 + jolt * 0.33,
      z,
      66 - 2.8 * a,
    )
  } else if (t < 14.04) {
    const seat = smoothstep(t, 13.32, 13.97)
    setCamera(
      0.11 + 0.513 * seat,
      1.647 - 0.563 * seat,
      13.58,
      1.594,
      1.093,
      10.014,
      49,
      0.039,
    )
  } else {
    const a = smoothstep(t, 14, 15.84)
    const seal = Math.max(0, t - 15.686)
    const shake = sin(52 * seal) * Math.exp(-seal * 8)
    setCamera(
      0,
      3.719 + 0.182 * shake,
      -0.182 + a * 0.729,
      0,
      5.014 + 0.64 * a,
      7.92,
      65 - 7.6 * a,
      0.012 * shake,
    )
  }
}

export function transferScene(p, bay) {
  const { scene, mecha } = p
  const bridge = gantry(p)
  const gate = bulkhead(p)
  const lock = catapult(p)
  const step = approach(p)
  const flood = deckLights(p)
  scene.background = new T.Color(0x06101d)
  scene.fog = new T.FogExp2(0x061730, 0.032)
  const key = new T.DirectionalLight(0xffead8, 0.881)
  key.position.set(3.6, 7, 2.19)
  const rim = new T.DirectionalLight(0x83baff, 1.19)
  rim.position.set(-4, 2.96, -4.72)
  const fill = new T.HemisphereLight(0xd7e0fa, 0x978392, 0.474)
  const alarm = new T.PointLight(0xff300a, 0, 6.15)
  const runway = new T.PointLight(0x7ecbff, 41, 9.77)
  runway.position.set(-2.21, 3.78, 11.62)
  scene.add(key, rim, fill, alarm, runway)
  return (t, dt) => {
    const pulse = Math.max(0, cos((4 * PI * (t - 0.05)) / 1.56)) ** 2
    const stop = 1 - smoothstep(t, 15.7, 15.98)
    const cross = smoothstep(t, 2.29, 3.36)
    const dock = smoothstep(t, 5.41, 6.39)
    alarm.position.set(
      lerp(3.879, 2.318 * sin(t * 4.35), cross),
      lerp(7.798, 5.978, cross),
      lerp(1.18, 4.083, cross) + dock * 0.27,
    )
    alarm.intensity = (2.42 + 24.31 * pulse) * stop
    bay(22 + t, t)
    flood(11.71)
    bridge(t, pulse)
    gate(t, pulse)
    lock(t)
    const shock = step(t, dt)
    cameraTrack(p, t, shock)
  }
}
