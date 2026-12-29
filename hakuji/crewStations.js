import * as T from 'three'
import {
  setTools,
  blue,
  hot,
  red,
  rubber,
  steel,
  brass,
  silver,
  sides,
} from './crewProps.js'
import { commandBridge, commCheck, dispatch, seated } from './bridge.js'
import { group } from './modelParts.js'
import { ejectionSeat, lapCloth } from './ejectionSeat.js'
const { PI, sin, cos } = Math
const { smoothstep } = T.MathUtils
const shaft = [0, 0, PI / 2]
const X = new T.Vector3(1, 0, 0),
  Y = new T.Vector3(0, 1, 0)
function headset(k, a) {
  const { block, cylinder, wire, ball } = k
  const g = a.face
  for (const s of sides) {
    cylinder(g, rubber, 0.083 * s, -0.02, 0, 0.05, 0.036, 0.05, shaft, 20)
    cylinder(g, steel, 0.104 * s, -0.02, 0, 0.044, 0.027, 0.044, shaft, 20)
    cylinder(g, brass, 0.118 * s, -0.02, 0, 0.032, 0.006, 0.032, shaft, 20)
    cylinder(g, rubber, 0.124 * s, -0.02, 0, 0.034, 0.008, 0.034, shaft, 20)
    block(g, blue, 0.118 * s, -0.02, 0.038, 0.005, 0.005, 0.006)
    block(g, rubber, 0.109 * s, 0.043, 0, 0.013, 0.061, 0.023)
    for (const z of [-0.009, 0.009])
      wire(
        g,
        silver,
        [
          [0, 0.116, z],
          [s * 0.073, 0.112, z],
          [s * 0.102, 0.084, z],
          [s * 0.109, 0.049, z],
        ],
        0.0036,
      )
  }
  block(g, rubber, 0, 0.114, 0, 0.12, 0.024, 0.038)
  wire(
    g,
    steel,
    [
      [-0.121, -0.032, 0],
      [-0.115, -0.071, 0.058],
      [-0.069, -0.088, 0.125],
      [-0.022, -0.082, 0.129],
    ],
    0.005,
  )
  ball(g, rubber, -0.024, -0.082, 0.129, 0.029, 0.014, 0.015)
}
function command(k, radar) {
  const { root, box, block, label } = k
  const a = seated(k, 'fumi')
  headset(k, a)
  block(root, rubber, 0, 0.51, 0.769, 1.14, 0.9, 0.25)
  box(root, steel, 0, 0.93, 0.68, 1.23, 0.12, 0.51)
  // The forward scopes and the command repeater use one live video feed.
  const console = group(root, 0, 1.047, 0.69)
  console.rotation.set(-1.015, PI, 0, 'YXZ')
  block(console, rubber, 0, 0, 0, 1.12, 0.422, 0.094)
  box(console, steel, 0, 0, 0.046, 0.613, 0.395, 0.018)
  k.plane(console, radar, 0, 0, 0.056, 0.572, 0.358).name = '指揮席レーダー'
  for (const s of sides) {
    for (let j = 0; j < 5; j++) {
      const y = 0.142 - j * 0.071
      box(console, steel, s * 0.43, y, 0.054, 0.184, 0.058, 0.034)
      box(console, j % 3 ? blue : hot, s * 0.386, y, 0.073, 0.06, 0.016, 0.005)
      box(console, rubber, s * 0.474, y, 0.068, 0.067, 0.036, 0.031)
    }
  }
  label(root, 0, 0.78, 0.898, 0.59, '作戦指揮')
  // Headset provides the microphone. Keep the edge of the desk clear of
  // switches for the operator to rest a palm on while receiving the call.
  block(root, steel, 0, 0.968, 0.4, 1.14, 0.083, 0.135)
  block(root, rubber, 0, 1.014, 0.397, 1.12, 0.025, 0.128)
  // Recessed communication lamps on the side of the command chair.
  const lamps = commCheck.map((_, i) => {
    const x = 0.304,
      y = 1.418 - i * 0.063
    box(root, steel, x, y, -0.22, 0.128, 0.061, 0.164)
    box(root, rubber, x, y, -0.13, 0.111, 0.047, 0.025)
    const led = group(root, x, y, -0.113)
    box(led, blue, 0, 0, 0, 0.079, 0.024, 0.015)
    k.glow(led, 0, 0, 0.012, 0.27, 0.155, 0x2ccfff, 0.55)
    return led
  })
  block(root, steel, 0.304, 1.014, -0.229, 0.086, 0.387, 0.104)
  const ear = new T.Vector3(),
    turn = new T.Quaternion(),
    headTurn = new T.Quaternion(),
    rest = new T.Quaternion().setFromAxisAngle(Y, 0.185)
  function listen(f) {
    // Track the actual cup, including the motion of the head and torso.
    // The elbow leads outwards while the palm rises away from the face.
    a.root.worldToLocal(a.face.localToWorld(ear.set(0.128, -0.021, 0.002)))
    a.root
      .getWorldQuaternion(turn)
      .invert()
      .multiply(a.face.getWorldQuaternion(headTurn))
    // Fingers start forward and roll over the cup as the elbow lifts.
    turn.multiply(headTurn.setFromAxisAngle(X, 1.16 - 2.1 * f))
    const arc = sin(PI * f)
    a.reach(
      'left',
      0.222 * (1 - f) + ear.x * f + 0.067 * arc,
      1.04 * (1 - f) + ear.y * f,
      0.335 * (1 - f) + ear.z * f + 0.062 * arc,
      1,
      'ear',
      undefined,
      turn,
    )
  }
  return (t, d, frame, n, clock, speaking, accent) => {
    const u = t / d
    const order = n === 39
    const clear = n === 40
    const confirm = clear
      ? smoothstep(t, dispatch.cleared - 0.32, dispatch.cleared) -
        smoothstep(t, dispatch.cleared, dispatch.cleared + 0.42)
      : 0
    const touch = clear
      ? 1 - smoothstep(t, 1.04, 1.98)
      : n === 81
        ? 1 - smoothstep(t, 0.46, 1.81)
        : n === 31
          ? 0
          : smoothstep(t, 0.05, 0.93)
    const answer = smoothstep(t, 1.11, 1.98) - smoothstep(t, 3.15, 4.53)
    a.pose(clock, {
      talk:
        speaking && t > 0.21 && t < (order ? dispatch.reply - 0.18 : d - 0.63),
      lean: 0.062 - 0.041 * touch + 0.02 * answer + 0.049 * confirm,
      nod: clear
        ? -0.18 + 0.23 * smoothstep(t, 0.28, 1.08) - 0.197 * confirm
        : n === 81
          ? 0.11 + 0.11 * u
          : -0.13 * (1 - touch) + 0.037 * sin(clock * 4.4) + 0.047 * answer,
      yaw: clear
        ? -0.32 + 0.39 * smoothstep(t, 0.61, 1.53)
        : n === 31
          ? -0.26 * cos(u * PI * 2)
          : -0.24 + 0.38 * touch + 0.126 * answer,
    })
    lamps.forEach((led, i) => {
      const on =
        n === 81
          ? t < 0.4 + i * 0.41
          : n > 32 || (n === 32 && t >= commCheck[i])
      led.scale.x = on ? 1 : 0.03
    })
    if (accent) {
      // The four returning channels light the earpiece in succession.
      const links =
        n > 32 ? commCheck.length : commCheck.filter((at) => t >= at).length
      const since = links ? t - commCheck[links - 1] : 0
      root.localToWorld(accent.position.set(0.298, 1.46 - 0.051 * links, 0.002))
      accent.color.setHex(clear && t >= dispatch.cleared ? 0x61ffbc : 0x42caff)
      accent.distance = 0.81
      accent.decay = 2
      accent.intensity = links
        ? 0.052 + links * 0.014 + 0.057 * Math.exp(-9 * Math.max(0, since))
        : 0
    }
    listen(touch)
    a.reach('right', -0.209, 1.027, 0.367, 1, 'rest', undefined, rest)
    if (order) {
      const move = t / dispatch.reply
      frame(
        [0.82 - 0.29 * move, a.eyes - 0.06, 0.832 + 0.032 * move],
        [0.042, a.eyes - 0.05, 0.048],
        33 - 2 * move,
      )
      return a.face
    }
    if (clear) {
      frame(
        [-0.624 + 0.395 * u, a.eyes + 0.098 - 0.181 * u, 1.03 - 0.35 * u],
        [0.021, a.eyes - 0.024, 0.074],
        33 - 4 * u,
      )
      return a.face
    }
    frame(
      [0.72 - 0.419 * u, a.eyes + 0.057 - 0.061 * u, 1.54 - 0.692 * u],
      [0.038, a.eyes - 0.124 + 0.089 * u, 0.087],
      39 - 8 * u,
    )
    return a.face
  }
}
// Both side desks use the same recessed controls. Their outboard angles
// follow the forward radar screens. Positive local X is the left hand.
function systems(k, engine, pad) {
  const { root, box, block } = k
  const a = seated(k, engine ? 'gen' : 'kiyoshi')
  headset(k, a)
  const h = a.eyes,
    s = engine ? 1 : -1
  const key = group(pad, -s * 0.217, -0.196, 0.06)
  block(key, steel, 0, 0, 0, 0.078, 0.074, 0.044)
  box(key, hot, 0, 0, 0.023, 0.058, 0.052, 0.003)
  key.name = '点検キー'
  const ready = group(pad, 0, -0.084, 0.046)
  for (let i = 0; i < 7; i++)
    box(ready, engine ? blue : -0x5bffb3, 0, i * 0.042, 0, 0.072, 0.025, 0.007)
  const button = k.glow(key, 0, 0, 0.028, 0.208, 0.175, 0xff951d, 0.45)
  const strip = k.glow(
    ready,
    0,
    0.116,
    0.008,
    0.287,
    0.51,
    engine ? 0x25cfff : 0x18ff99,
    0,
  )
  const point = new T.Vector3(),
    press = new T.Quaternion(),
    rest = new T.Quaternion().setFromAxisAngle(X, -0.36)
  // The wrist rests on the lower lip of the panel while the other hand
  // confirms the subsystem check. Both contacts follow the inclined desk.
  block(root, rubber, 0, 0.931, 0.368, 1.48, 0.088, 0.129)
  return (t, d, frame, n, clock, speaking, accent) => {
    const release = engine && n === 38
    const acknowledge = release ? dispatch.key : engine ? 0.71 : 0.94
    const push =
      smoothstep(t, acknowledge - 0.087, acknowledge) -
      smoothstep(t, acknowledge + 0.05, acknowledge + 0.19)
    const tap =
      smoothstep(t, release ? 0.72 : 0.02, acknowledge - 0.077) -
      smoothstep(t, acknowledge + 0.14, acknowledge + 0.62)
    const done = smoothstep(
      t,
      acknowledge,
      release ? dispatch.unlocked : engine ? 1.42 : 1.21,
    )
    const look = smoothstep(t, acknowledge + 0.173, acknowledge + 1.09)
    const turn = clock - (engine ? 0 : 0.36)
    const listen = release
      ? 1 - smoothstep(t, 0.26, 0.85)
      : n === 31
        ? smoothstep(turn, 2.82, 4.24) - smoothstep(turn, 5.68, 6.35)
        : 0
    a.pose(clock, {
      talk: speaking && t > 0.34 && t < d - 0.63,
      lean: 0.084 + 0.042 * tap - 0.055 * look,
      yaw: s * (0.128 + 0.246 * look + (release ? 0.33 : 0.773) * listen),
      nod: -0.492 + 0.498 * listen + 0.527 * look + 0.022 * sin(clock * 5.4),
    })
    key.position.z = 0.06 - 0.013 * push
    ready.scale.y = 0.02 + done * 0.98
    button.opacity = 0.42 + 0.54 * push
    strip.opacity = 0.46 * done
    if (accent) {
      // The local offset follows the actual spring-loaded key, including
      // its travel, so the flash catches the finger and the steel bezel.
      key.localToWorld(accent.position.set(s * 0.034, 0.044, 0.089))
      accent.color.setHex(release && done === 1 ? 0x61ffbc : 0xff971d)
      accent.distance = 0.43
      accent.decay = 2
      accent.intensity = 0.018 + 0.051 * push + 0.005 * tap
    }
    press.setFromAxisAngle(X, 0.165 + 0.188 * tap)
    a.root.worldToLocal(key.localToWorld(point.set(0, 0, 0.0266)))
    a.reach(
      engine ? 'left' : 'right',
      point.x + s * (1 - tap) * 0.026,
      point.y + (1 - tap) * 0.029,
      point.z - (1 - tap) * 0.062,
      1,
      'point',
      undefined,
      press,
    )
    a.reach(
      engine ? 'right' : 'left',
      -s * 0.248,
      0.979,
      0.355,
      1,
      'rest',
      undefined,
      rest,
    )
    if (release) {
      if (t < 0.85)
        frame(
          [0.784, h + 0.038, 0.841 - 0.15 * t],
          [0.04, h - 0.047, 0.066],
          31,
        )
      else
        frame(
          [0.573 - 0.046 * t, 1.428, 0.105 + 0.051 * t],
          [0.217, 1.034, 0.513],
          30 - 3 * t,
        )
      return a.face
    }
    // Begin on the recessed key. Cut up to the speaker before the call sign appears.
    if ((n === 33 && t < 0.91) || (n === 34 && t < 1.066)) {
      frame(
        [s * (0.654 - 0.104 * t), 1.49, -0.044 + 0.09 * t],
        [s * 0.224, 1.034, 0.541],
        41 - t * 5,
      )
      return a.face
    }
    const lift = smoothstep(t, 0.9, 2.39)
    frame(
      [
        s * (0.536 - 0.224 * lift),
        h + 0.112 - 0.098 * lift,
        1.163 - 0.292 * lift,
      ],
      [
        -s * (0.072 - 0.018 * lift),
        h - 0.097 + 0.046 * lift,
        0.178 - 0.076 * lift,
      ],
      37 - 3 * lift,
    )
    return a.face
  }
}
function lock(k) {
  const { root, block, cylinder, label } = k
  const a = seated(k, 'sayo')
  const h = a.eyes
  block(root, steel, 0, 0.39, 0.744, 0.787, 0.79, 0.206)
  block(root, steel, 0, 0.786, 0.552, 0.787, 0.08, 0.583)
  label(root, 0, 0.671, 0.851, 0.43, '第一水田　管制')
  // Leave 110 mm of uninterrupted rubber under each hand. The two
  // uprights meet the crossbar beyond the little fingers, not in the grip.
  const height = 0.856,
    distance = 0.392,
    length = 0.282,
    span = 0.147
  const pivot = group(root, 0, height, distance)
  pivot.name = '第一水田・開放レバー'
  const point = new T.Vector3(),
    wrap = new T.Quaternion()
  for (const s of sides) {
    cylinder(pivot, rubber, 0.253 * s, 0, 0, 0.065, 0.085, 0.065, shaft)
    cylinder(pivot, silver, 0.253 * s, length * 0.5, 0, 0.015, length + 0.014)
    cylinder(pivot, 0x9f3218, 0.253 * s, length, 0, 0.029, 0.061, 0.029, shaft)
    cylinder(pivot, rubber, span * s, length, 0, 0.019, 0.111, 0.019, shaft, 24)
    for (const edge of sides) {
      const x = s * (span + 0.06 * edge)
      cylinder(pivot, 0x9f3218, x, length, 0, 0.022, 0.008, 0.022, shaft)
      cylinder(
        pivot,
        brass,
        x + 0.006 * s * edge,
        length,
        0,
        0.021,
        0.004,
        0.021,
        shaft,
      )
    }
  }
  cylinder(pivot, brass, 0, length, 0, 0.013, 0.59, 0.013, shaft)
  // A low warning beacon sits below Sayo's line of sight to both scopes.
  const mast = h - 0.408
  cylinder(root, steel, -1.051, mast * 0.5, 0.832, 0.034, mast + 0.04)
  const beacon = group(root, -1.051, mast + 0.18, 0.832)
  cylinder(beacon, steel, 0, -0.149, 0, 0.107, 0.092)
  cylinder(beacon, 0xa62a17, 0, -0.007, 0, 0.081, 0.191, 0.082)
  block(beacon, red, 0, 0, 0.069, 0.114, 0.159, 0.035)
  const flash = k.glow(beacon, 0, 0, 0.091, 0.79, 0.69, 0xff3212, 0.5)
  return (t, d, frame, n, clock, speaking, accent, relay) => {
    const scan =
      n === 31
        ? smoothstep(clock, 2.62, 3.87) - smoothstep(clock, 5.99, 6.72)
        : 0
    // Sayo grips the bar on standby. Wait for the command after Hakuji
    // reaches the platform before pulling, even if earlier cuts were skipped.
    const opening = n === 39
    const stroke = opening
      ? t - dispatch.pull
      : n >= 40 || relay != null
        ? 2
        : -1
    const pull = smoothstep(stroke, 0, dispatch.detent - dispatch.pull)
    const brace =
      smoothstep(stroke, -0.43, 0.02) - smoothstep(stroke, 0.05, 0.65)
    const rebound =
      smoothstep(stroke, 0.96, 1.08) - smoothstep(stroke, 1.08, 1.31)
    const look = opening
      ? smoothstep(stroke, 0.35, 1.25)
      : smoothstep(t, 0.78, 1.68)
    pivot.rotation.x = 0.445 - 0.864 * pull - 0.018 * rebound
    a.pose(clock, {
      talk:
        speaking &&
        t > (opening ? dispatch.reply + 0.06 : 0.18) &&
        t < d - 0.65,
      lean:
        0.174 -
        0.097 * scan +
        0.047 * brace -
        0.161 * smoothstep(stroke, 0.08, 1.2),
      roll: -0.022 * sin(pull * PI),
      yaw: -0.066 + 0.13 * look,
      nod: -0.368 + 0.447 * scan + 0.375 * look - 0.041 * rebound,
    })
    // The wrist turns with the pull on the round bar.
    wrap.setFromAxisAngle(X, -0.512 - 0.526 * pull)
    for (const s of sides) {
      a.root.worldToLocal(pivot.localToWorld(point.set(span * s, length, 0)))
      a.reach(
        s > 0 ? 'left' : 'right',
        point.x,
        point.y,
        point.z,
        1,
        'bar',
        undefined,
        wrap,
      )
    }
    const rotating = opening || n === 81
    beacon.rotation.y = rotating
      ? Math.max(0, opening ? stroke : clock) * 11
      : 0
    const sweep = rotating
      ? pull * (0.5 + 0.5 * cos(beacon.rotation.y - 2.14))
      : 0
    flash.opacity = rotating ? 0.4 + 0.48 * pull : 0.1
    if (accent) {
      beacon.localToWorld(accent.position.set(0, 0, 0.16))
      accent.color.setHex(0xff3b16)
      accent.distance = 2.32
      accent.decay = 1.64
      accent.intensity = 0.51 + 2.21 * sweep
    }
    if (opening) {
      frame(
        [-0.878 + 0.225 * pull, 1.225 + 0.104 * pull, 0.916 + 0.256 * pull],
        [0.01, 1.169 + 0.06 * pull, 0.284 - 0.135 * pull],
        37 - 5 * pull,
      )
      return a.face
    }
    frame(
      [0.39 - (0.433 * t) / d, 1.276 + 0.096 * pull, 1.387 - 0.112 * pull],
      [0, h - 0.181 + 0.068 * pull, 0.188],
      35 - 4 * pull,
    )
    return a.face
  }
}
function pilot(k, final = false) {
  const { root, character, block, box, cylinder, light, wire } = k
  const a = character('haru')
  const { legs, knees, feet, apron } = a.parts
  const drape = lapCloth(apron, a.trunk, legs[0])
  // The local apron copy is deformed in the seated pose only.
  apron.userData.crewCast = false
  apron.material = apron.material.clone()
  apron.material.map = apron.material.map.clone()
  apron.material.map.needsUpdate = true
  // Continue in the strapped-in pose from the lift. The controls and
  // harness occupy the same space as the seat, in metres above the pan.
  const seat = ejectionSeat(k)
  seat.root.position.y = 0.65
  seat.frame(1)
  const hip =
    0.098 + seat.root.position.y - legs[0].position.y * a.pivot.scale.y
  const h = a.eyes + hip
  const x = 0.306,
    y = seat.root.position.y + 0.394,
    z = 0.359
  for (const s of sides) {
    const rib = group(root, s * 0.461, h - 0.168, -0.237)
    rib.rotation.z = s * 0.172
    block(rib, steel, 0, 0, 0, 0.134, 0.97, 0.311)
    block(rib, rubber, 0, 0, 0.117, 0.126, 0.91, 0.133)
    for (let i = 0; i < 7; i++)
      box(
        rib,
        i % 3 === 1 ? hot : blue,
        0,
        0.243 - i * 0.065,
        0.188,
        0.084,
        0.018,
        0.008,
      )
    cylinder(root, brass, s * 0.452, h - 0.034, -0.245, 0.057, 1.436)
    wire(
      root,
      silver,
      [
        [s * 0.397, h - 0.415, -0.231],
        [s * 0.572, h + 0.327, -0.293],
        [0.18 * s, h + 0.462, -0.098],
        [0, h + 0.492, -0.104],
      ],
      0.032,
    )
    const g = group(root, s * x, y, z)
    cylinder(g, steel, 0, -0.196, 0, 0.021, 0.247)
    cylinder(g, rubber, 0, 0, 0, 0.019, 0.144, 0.019, null, 24)
    block(g, steel, 0, 0.096, 0, 0.068, 0.044, 0.069)
    cylinder(g, red, 0, 0.124, 0, 0.016, 0.012)
    for (let i = 0; i < 5; i++)
      cylinder(g, brass, 0, -0.09 - 0.019 * i, 0, 0.029, 0.009)
    block(g, steel, 0, -0.204, 0, 0.092, 0.07, 0.095)
  }
  light(0x67e7ff, 0.21, h - 0.216, 0.504, 0.138, 1.51)
  light(0xff8622, -0.34, h + 0.011, 0.169, 0.232, 1.139)
  const glow = final ? light(0xffb45e, 0.11, h - 0.06, 0.47, 0, 1.28) : null
  return (t, d, frame) => {
    const up = smoothstep(t, 0.09, 1.32),
      u = t / d
    const rumble = sin(69 * t) * 0.002 * (1 - up)
    const drive = final ? smoothstep(t, 0.17, 0.74) : 0
    const bow = 0.027 + 0.013 * up - 0.076 * drive
    a.pose(t, {
      lean: -0.1 - bow,
      nod: final
        ? -0.14 + 0.23 * drive
        : -0.223 + 0.229 * up + 0.027 * sin(5 * t),
      talk: final ? t > 0.19 : t > 0.32 && t < d - 0.68,
      shout: final
        ? smoothstep(t, 0.146, 0.27) *
          (0.58 + 0.32 * sin(30 * t) + 0.34 * drive)
        : undefined,
      yaw: 0.079 * sin(2.2 * t),
      roll: 0.01 * sin(t * 4),
      smile: final ? 0 : smoothstep(t, 0.76, 2.25),
    })
    a.pivot.position.y = hip
    for (const [i, s] of sides.entries()) {
      legs[i].rotation.set(1.547, 0.025 * s, 0)
      knees[i].rotation.x = -1.626
      feet[i].rotation.set(0.036, s * 0.037, 0)
      a.reach(s < 0 ? 'left' : 'right', -s * x, y, z, 1, 'grip')
    }
    drape(a.trunk.rotation.x)
    if (final) {
      glow.intensity = 0.14 + 0.58 * drive
      const face = a.face.getWorldPosition(new T.Vector3())
      frame(
        [
          0.32 - 0.27 * drive,
          face.y - 0.09 + 0.074 * drive,
          0.72 - 0.191 * drive,
        ],
        [0, face.y - 0.055, 0.08],
        33 - 3 * drive,
      )
      return
    }
    frame(
      [0.123 - 0.14 * u, h - 0.215 + 0.177 * up + rumble, 1.603 - 0.853 * u],
      [0, h - 0.163 + 0.117 * up, 0.075],
      29 + 1.4 * u,
    )
    return a.face
  }
}
export function station(id, terrain) {
  if (id === 31)
    return commandBridge(
      {
        32: command,
        33: (k, pad) => systems(k, true, pad),
        34: (k, pad) => systems(k, false, pad),
        35: lock,
      },
      terrain,
    )
  const kit = setTools()
  kit.background()
  const act = pilot(kit, id === 37)
  kit.done()
  return { root: kit.root, act }
}
