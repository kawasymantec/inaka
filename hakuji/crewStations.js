import * as T from 'three'
import {
  setTools,
  radarSet,
  blue,
  hot,
  red,
  rubber,
  steel,
  brass,
  silver,
  sides,
  front,
} from './crewProps.js'
import { group } from './modelParts.js'
import { ejectionSeat, lapCloth } from './ejectionSeat.js'
import { gauge } from './instruments.js'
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
function command(k) {
  const { root, character, box, block, light, label } = k
  const a = character('fumi')
  headset(k, a)
  const crt = radarSet(k),
    panels = []
  const centre = crt.panel(root, 0, 1.73, -1.78, 2.12, 1.325)
  panels.push(centre)
  label(root, 0, 2.63, -1.75, 0.96, '災害対策本部　０１')
  for (const s of sides) {
    for (let i = 0; i < 3; i++)
      panels.push(
        crt.panel(
          root,
          s * 1.81,
          0.945 + i * 0.637,
          -1.62,
          0.873,
          0.519,
          -s * 0.38,
        ),
      )
    for (let i = 0; i < 2; i++) {
      const bay = group(root, s * 1.43, 0, -0.46 + i * 1.53)
      bay.rotation.y = -s * 0.76
      block(bay, 0x21303a, 0, 0.455, 0.09, 1.4, 0.91, 0.75)
      box(bay, steel, 0, 0.861, 0.13, 1.443, 0.107, 0.886)
      k.console(bay, 0, 1.051, 0.263, 1.139, 0.46).rotation.x = -1.12
      for (const j of sides)
        panels.push(crt.panel(bay, j * 0.338, 1.454, -0.057, 0.542, 0.38))
      label(bay, 0, 0.86, 0.579, 0.329, '発進管制')
      k.wire(
        bay,
        rubber,
        [
          [-0.44, 0.83, 0.46],
          [-0.32, 0.35, 0.531],
          [-0.22, 0.109, 0.48],
          [0.18, 0.016, 0.44],
          [0.45, 0.01, 0.74],
        ],
        0.016,
      )
    }
  }
  block(root, rubber, 0, 0.513, 0.695, 1.18, 0.88, 0.49)
  k.console(root, 0, 0.95, 0.73, 1.11, 0.51).rotation.x = -1.27
  // Headset provides the microphone. Keep the edge of the desk clear of
  // switches for the operator to rest a palm on while receiving the call.
  block(root, steel, 0, 0.968, 0.4, 1.14, 0.083, 0.135)
  block(root, rubber, 0, 1.014, 0.397, 1.12, 0.025, 0.128)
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
      0.271 * (1 - f) + ear.x * f + 0.067 * arc,
      1.06 * (1 - f) + ear.y * f,
      0.297 * (1 - f) + ear.z * f + 0.062 * arc,
      1,
      'ear',
      undefined,
      turn,
    )
  }
  const lamp = light(0x44c4ff, 0.43, 1.43, 0.51, 0.14, 1.8)
  const glow = light(0xff7530, -0.45, 1.74, -0.52, 0.63, 2.6)
  const connected = []
  for (let i = 0; i < 4; i++) {
    const diode = group(root, 0.737, 1.18 + i * 0.129, -0.42)
    connected.push(diode)
    box(root, steel, 0.737, 1.18 + i * 0.129, -0.49, 0.348, 0.103, 0.12)
    box(diode, blue, 0, 0, 0, 0.28, 0.049, 0.02)
  }
  return (t, d, frame, n) => {
    const u = t / d,
      alarm = n === 81
    const timer = n === 31 ? t : t + 6.72
    crt.draw(alarm ? t : timer, alarm)
    for (const [i, m] of panels.entries()) {
      const start = 0.34 + ((i * 13 + 5) % 15) * 0.179
      m.material.color.setScalar(
        0.005 +
          smoothstep(timer, start, start + 0.09) *
            (0.97 + 0.03 * sin(timer * 34 + i)),
      )
    }
    connected.forEach(
      (g, i) =>
        (g.visible = alarm
          ? t < 0.4 + i * 0.41
          : n === 32 && t > [1.2, 1.47, 1.73, 2.07][i]),
    )
    lamp.intensity =
      n === 31 ? 0.69 * smoothstep(t, 0.2, 2.5) : 0.13 + 0.019 * sin(t * 17)
    glow.intensity = alarm ? 0.4 + 0.29 * sin(t * 17) : 0.4
    a.root.visible = n !== 31
    a.root.rotation.y = alarm ? PI : 0
    a.root.position.x = alarm ? -0.306 : 0
    if (n === 31) {
      frame(
        [-1.62 + 3.05 * u, 1.11 + 0.846 * u, 2.86 - 0.766 * u],
        [0.23 - 0.47 * u, 1.42 + 0.09 * u, -0.831],
        44 - 7 * u,
      )
    } else if (alarm) {
      a.pose(t, {
        lean: 0.073 * u,
        nod: 0.09 + 0.09 * u,
        yaw: -0.18 + 0.14 * u,
        talk: t > 0.12 && t < d - 0.65,
      })
      listen(1 - smoothstep(t, 0.46, 1.81))
      frame(
        [0.168 + 0.123 * u, a.eyes + 0.09 + 0.127 * u, 0.74 - 1.445 * u],
        [-0.099 - 0.055 * u, 1.72, -1.67],
        41 + 20 * u,
      )
    } else {
      const touch = smoothstep(t, 0.05, 0.93)
      const answer = smoothstep(t, 1.11, 1.98) - smoothstep(t, 3.15, 4.53)
      a.pose(t, {
        talk: t > 0.35 && t < d - 0.65,
        lean: 0.062 - 0.041 * touch + 0.02 * answer,
        nod: -0.26 * (1 - touch) + 0.037 * sin(t * 4.4) + 0.047 * answer,
        yaw: -0.24 + 0.38 * touch + 0.126 * answer,
      })
      listen(touch)
      a.reach('right', -0.209, 1.027, 0.367, 1, 'rest', undefined, rest)
      frame(
        [0.73 - 0.391 * u, a.eyes + 0.057 - 0.061 * u, 1.289 - 0.441 * u],
        [0.046, a.eyes - 0.124 + 0.089 * u, 0.087],
        34 - 5 * u,
      )
    }
    return a.face
  }
}
function pressure(k) {
  const { root, character, box, block, cylinder, rod, wire, light, label } = k
  const a = character('gen'),
    h = a.eyes
  const desk = group(root, -0.328, h - 0.333, 0.494)
  desk.rotation.set(-0.25, 0.194, 0)
  block(desk, rubber, 0, 0, 0, 0.553, 0.309, 0.126)
  block(desk, steel, 0, 0, 0.074, 0.524, 0.289, 0.057)
  label(desk, 0, -0.101, 0.105, 0.21, '脚部油圧')
  const needles = []
  const map = gauge()
  // Reuse the cockpit dial engravings, with hydraulic pressure units.
  const g = map.image.getContext('2d')
  g.resetTransform()
  g.textBaseline = 'alphabetic'
  const ink = g.createRadialGradient(184, 218, 50, 192, 192, 200)
  ink.addColorStop(0, '#ffe4a8')
  ink.addColorStop(0.75, '#edc782')
  ink.addColorStop(1, '#573d25')
  g.fillStyle = ink
  g.fillRect(166, 141, 52, 51)
  g.fillStyle = '#473621'
  g.font = 'bold 30px serif'
  g.textAlign = 'center'
  g.fillText('MPa', 192, 178)
  for (const s of sides) {
    const x = 0.123 * s
    cylinder(desk, brass, x, 0.023, 0.11, 0.11, 0.022, 0.11, front, 40)
    const dial = new T.Mesh(
      new T.CircleGeometry(0.098, 40),
      new T.MeshBasicMaterial({ map }),
    )
    dial.position.set(x, 0.023, 0.122)
    desk.add(dial)
    const spindle = group(desk, x, -0.001, 0.123)
    box(spindle, 0x9e2112, 0, 0.05, 0, 0.006, 0.101, 0.003)
    cylinder(spindle, rubber, 0, 0, 0.002, 0.012, 0.008, 0.012, front)
    needles.push(spindle)
    rod(
      root,
      steel,
      [-0.32 + s * 0.13, 0, 0.405],
      [-0.32 + s * 0.13, h - 0.258, 0.405],
      0.037,
    )
  }
  for (const s of sides)
    for (let i = 0; i < 3; i++) {
      const x = s * (0.6 + i * 0.32)
      cylinder(root, i === 0 ? 0x96391e : steel, x, 1.25, -0.54, 0.111, 3.5)
      for (let j = 0; j < 5; j++)
        cylinder(root, brass, x, j * 0.44 + 0.42, -0.54, 0.144, 0.071)
    }
  k.console(root, 0.09, 1.37, -1.21)
  // The push-to-talk handle is separate from the speaker and aerial.
  const radio = group(root)
  cylinder(radio, rubber, 0, 0, 0, 0.019, 0.132, 0.019, null, 24)
  for (const s of sides)
    cylinder(radio, steel, 0, 0.067 * s, 0, 0.023, 0.008, 0.023)
  block(radio, rubber, 0, 0.107, 0, 0.062, 0.084, 0.049)
  block(radio, steel, 0, 0.114, 0.025, 0.05, 0.047, 0.007)
  for (let j = 0; j < 6; j++)
    box(radio, rubber, 0, 0.098 + 0.0065 * j, 0.029, 0.045, 0.003, 0.004)
  cylinder(radio, rubber, 0.021, 0.206, 0, 0.003, 0.121, 0.005)
  box(radio, hot, -0.012, 0.08, 0.024, 0.012, 0.004, 0.004)
  const points = []
  for (let i = 0; i < 139; i++)
    points.push([0.009 * cos(i), -0.069 - 0.0027 * i, 0.009 * sin(i)])
  wire(radio, rubber, points, 0.0028)
  const mic = new T.Vector3()
  const lamp = light(0xff9f3d, -0.39, h, 0.41, 0.47, 1.46)
  light(0x30abff, 0.381, h - 0.025, -0.35, 0.91, 1.87)
  return (t, d, frame) => {
    const up = smoothstep(t, 0.08, 1.35),
      call = smoothstep(t, 0.21, 1.13),
      settle = smoothstep(t, 2.6, 3)
    a.pose(t, {
      talk: t > 0.46 && t < d - 0.65,
      lean: 0.12 - 0.089 * up,
      yaw: -0.48 + 0.63 * up,
      nod: -0.353 + 0.326 * up + 0.024 * sin(t * 6),
    })
    // Keep the aerial clear of the temple and speak into the upper grille,
    // rather than pressing the body of the radio into the ear.
    a.root.worldToLocal(a.face.localToWorld(mic.set(0.119, -0.161, 0.245)))
    const arc = sin(PI * call)
    radio.rotation.set(
      -0.236 - 0.571 * call,
      -0.187 - 0.394 * call,
      0.02 * call,
    )
    a.reach(
      'left',
      0.198 * (1 - call) + mic.x * call + 0.038 * arc,
      (h - 0.46) * (1 - call) + mic.y * call - 0.037 * settle,
      0.295 * (1 - call) + mic.z * call + 0.111 * arc,
      1,
      'grip',
      0.019,
      radio.quaternion,
    )
    a.hand('left').getWorldPosition(radio.position)
    needles.forEach(
      (n, i) =>
        (n.rotation.z =
          0.86 -
          0.028 * sin(t * 25 + i) -
          1.46 * smoothstep(t, i * 0.25, 1.1 + i * 0.25)),
    )
    lamp.intensity = 0.487 - 0.19 * up
    frame(
      [-0.161 + 0.762 * up, h - 0.219 + 0.202 * up, 1.18 - 0.282 * up],
      [-0.32 + 0.398 * up, h - 0.321 + 0.167 * up, 0.524 - 0.395 * up],
      32 + 7 * up,
    )
    return a.face
  }
}
function armor(k) {
  const { root, character, box, block, cylinder, emit, wire, light } = k
  const a = character('kiyoshi', -0.031, 0, 0.067, 0.81),
    h = a.eyes
  const y = h - 0.136
  emit(
    root,
    new T.SphereGeometry(0.96, 54, 38),
    0xffffff,
    1.337,
    y,
    0.266,
    1,
    1.226,
    1,
    [0, 1.6, 0],
    3,
  )
  for (const s of sides) {
    const x = 1.34 + s * 0.348
    cylinder(root, steel, x, 0.7, 0.266, 0.31, 1.19, 0.276)
    box(root, brass, x, 0.97, 0.576, 0.213, 0.144, 0.113)
    cylinder(root, brass, 1.337, y + s * 0.78, 0.266, 0.74, 0.034, 0.74)
  }
  k.console(root, -0.439, h, -1.22)
  const meter = group(root)
  block(meter, steel, 0, 0, 0, 0.156, 0.095, 0.063)
  cylinder(meter, rubber, -0.016, -0.101, 0, 0.019, 0.132, 0.019, null, 24)
  for (const y of [-0.054, -0.168])
    cylinder(meter, brass, -0.016, y, 0, 0.023, 0.008, 0.023)
  cylinder(meter, brass, 0.094, 0, 0, 0.025, 0.05, 0.025, shaft)
  cylinder(meter, silver, 0.131, 0, 0, 0.014, 0.037, 0.014, shaft)
  box(meter, rubber, -0.016, 0.002, 0.034, 0.09, 0.056, 0.009)
  const ok = group(meter)
  for (let i = 0; i < 5; i++)
    box(ok, -0x8aff8d, -0.046 + 0.015 * i, 0, 0.041, 0.009, 0.03, 0.003)
  wire(
    meter,
    rubber,
    [
      [-0.016, -0.168, 0],
      [0.02, -0.234, 0.024],
      [0.09, -0.537, 0.012],
      [-0.16, -0.704, 0.161],
    ],
    0.006,
  )
  const glow = light(0x42fbd3, 0.302, y + 0.015, 0.32, 0, 0.46)
  light(0xffd595, -0.34, h + 0.26, 0.31, 0.46, 1)
  const goal = new T.Vector3(),
    axis = new T.Quaternion(),
    wrist = new T.Quaternion().setFromAxisAngle(Y, -0.27)
  const tip = 0.1495,
    contact = new T.Vector3()
  return (t, d, frame) => {
    const test = smoothstep(t, 0.08, 1.03),
      up = smoothstep(t, 1.46, 2.38)
    a.pose(t, {
      lean: 0.016 + 0.039 * test,
      yaw: 0.212 - 0.364 * up,
      nod: -0.272 + 0.236 * up + 0.019 * sin(6 * t),
      talk: t > 0.31 && t < d - 0.65,
    })
    // Place the tip on the ellipsoid, then solve back to the grip. The
    // probe follows the surface normal and the hand stays below the housing.
    const z = 0.381
    const nx = Math.sqrt(0.96 ** 2 - (z - 0.266) ** 2)
    meter.rotation.set(0, Math.atan2(z - 0.266, nx), -0.197 * (1 - test), 'YXZ')
    meter.position.set(
      1.337 - nx - 0.064 * (1 - test),
      y - 0.108 * (1 - test),
      z,
    )
    meter.position.sub(contact.set(tip, 0, 0).applyQuaternion(meter.quaternion))
    ok.visible = t > 1.21
    glow.intensity = ok.visible ? 0.022 + 0.003 * sin(t * 19) : 0
    a.root.worldToLocal(meter.localToWorld(goal.set(-0.016, -0.109, 0)))
    axis
      .copy(a.root.quaternion)
      .invert()
      .multiply(meter.quaternion)
      .multiply(wrist)
    a.reach('left', goal.x, goal.y, goal.z, 1, 'grip', 0.019, axis)
    frame(
      [-0.038 - 0.139 * up, y + 0.053 + 0.062 * up, 1.121 + 0.065 * up],
      [0.186 - 0.025 * up, y - 0.019 + 0.056 * up, 0.299 - 0.084 * up],
      31 + 2 * up,
    )
    return a.face
  }
}
function lock(k) {
  const { root, character, block, box, cylinder, light, label } = k
  const a = character('sayo')
  const h = a.eyes
  const crt = radarSet(k)
  crt.panel(root, 0.099, h, -1.411, 1.273, 0.8)
  for (const s of sides) {
    k.console(root, s * 0.727, h, -0.63).rotation.y = -s * 0.49
    cylinder(root, brass, s * 0.412, 1.11, -0.22, 0.047, 2.24)
  }
  block(root, steel, 0, 0.41, 0.424, 0.787, 0.82, 0.415)
  label(root, 0, 0.742, 0.638, 0.43, '水門操作　第一')
  // Leave 110 mm of uninterrupted rubber under each hand. The two
  // uprights meet the crossbar beyond the little fingers, not in the grip.
  const height = 0.856,
    distance = 0.392,
    length = 0.282,
    span = 0.147
  const pivot = group(root, 0, height, distance)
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
  const beacon = group(root, -0.51, h + 0.18, -0.38)
  cylinder(beacon, steel, 0, -0.149, 0, 0.107, 0.092)
  cylinder(beacon, 0xa62a17, 0, -0.007, 0, 0.081, 0.191, 0.082)
  block(beacon, red, 0, 0, 0.069, 0.114, 0.159, 0.035)
  const flash = light(0xff270b, -0.43, h + 0.196, -0.21, 0.08, 1.86)
  light(0xffd197, 0.07, h - 0.176, 0.58, 0.39, 1.56)
  return (t, d, frame) => {
    crt.draw(t)
    const pull = smoothstep(t, 0.43, 1.45)
    const brace = smoothstep(t, 0, 0.45) - smoothstep(t, 0.48, 1.08)
    const rebound = smoothstep(t, 1.39, 1.51) - smoothstep(t, 1.51, 1.74)
    pivot.rotation.x = 0.445 - 0.864 * pull - 0.018 * rebound
    a.pose(t, {
      talk: t > 0.18 && t < d - 0.65,
      lean: 0.174 + 0.047 * brace - 0.161 * smoothstep(t, 0.51, 1.63),
      roll: -0.022 * sin(pull * PI),
      yaw: -0.066 + 0.13 * smoothstep(t, 1.07, 1.68),
      nod: -0.368 + 0.375 * smoothstep(t, 0.78, 1.68) - 0.041 * rebound,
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
    beacon.rotation.y = Math.max(0, t - 0.823) * 11
    flash.intensity = 0.09 + pull * (0.584 + 0.55 * cos(beacon.rotation.y))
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
export function station(id) {
  const kit = setTools(true, id === 34)
  kit.background()
  const act = {
    31: command,
    33: pressure,
    34: armor,
    35: lock,
    36: pilot,
    37: (k) => pilot(k, true),
  }[id](kit)
  kit.done()
  return { root: kit.root, act }
}
