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
import { gauge } from './instruments.js'
const { PI, sin, cos } = Math
const { smoothstep } = T.MathUtils
const shaft = [0, 0, PI / 2]
function headset(k, a) {
  const { block, cylinder, wire, ball } = k
  const g = a.face
  for (const s of sides) {
    cylinder(g, rubber, 0.083 * s, -0.02, 0, 0.05, 0.036, 0.05, shaft, 20)
    cylinder(g, steel, 0.104 * s, -0.02, 0, 0.044, 0.027, 0.044, shaft, 20)
    cylinder(g, brass, 0.118 * s, -0.02, 0, 0.032, 0.006, 0.032, shaft, 20)
    cylinder(g, rubber, 0.123 * s, -0.02, 0, 0.028, 0.005, 0.028, shaft, 20)
    block(g, blue, 0.127 * s, -0.02, 0.003, 0.004, 0.005, 0.019)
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
  const { root, character, box, block, light, wire, label } = k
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
      wire(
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
  for (const s of sides) {
    wire(
      root,
      silver,
      [
        [s * 0.41, 1, 0.6],
        [s * 0.391, 1.242, 0.57],
        [s * 0.291, 1.285, 0.517],
      ],
      0.009,
    )
    k.ball(root, rubber, s * 0.291, 1.285, 0.517, 0.032, 0.021, 0.024)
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
    const timer = n === 31 ? t : t + 5.5
    crt.draw(timer - (alarm ? 5.5 : 0), alarm)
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
    a.root.rotation.y = alarm ? PI : -0.11
    if (n === 31) {
      frame(
        [-1.62 + 3.05 * u, 1.11 + 0.846 * u, 2.86 - 0.766 * u],
        [0.23 - 0.47 * u, 1.42 + 0.09 * u, -0.831],
        44 - 7 * u,
      )
    } else if (alarm) {
      a.root.position.x = -0.306
      a.pose(t, { lean: 0.087 * u, nod: 0.12 * u, yaw: 0.18 - 0.25 * u })
      a.reach('left', 0.12, a.eyes - 0.029, 0.017, 1 - smoothstep(t, 0.13, 1.7))
      frame(
        [0.168 + 0.123 * u, a.eyes + 0.09 + 0.127 * u, 0.74 - 1.445 * u],
        [-0.099 - 0.055 * u, 1.72, -1.67],
        41 + 20 * u,
      )
    } else {
      const touch = smoothstep(t, 0.038, 0.64)
      a.pose(t, {
        talk: t > 0.35 && t < d - 0.263,
        lean: 0.045 + 0.016 * sin(t * 4),
        nod: -0.16 + 0.171 * touch - 0.075 * sin(t * 4.4),
        yaw: -0.33 + 0.39 * touch + 0.154 * sin(t * 1.83),
      })
      a.reach('left', 0.132, a.eyes - 0.046, 0.065, touch)
      a.reach('right', -0.21, 1.058, 0.423)
      frame(
        [0.74 - 0.533 * u, a.eyes - 0.078 + 0.059 * u, 1.145 - 0.441 * u],
        [0.05, a.eyes - 0.126 + 0.082 * u, 0.061],
        31 - 3 * u,
      )
    }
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
  const radio = group(root)
  block(radio, rubber, 0, 0, 0, 0.072, 0.188, 0.064)
  block(radio, steel, 0, 0.037, 0.036, 0.064, 0.085, 0.013)
  for (let j = 0; j < 9; j++)
    box(radio, rubber, 0, 0.018 + 0.0065 * j, 0.044, 0.054, 0.004, 0.006)
  cylinder(radio, rubber, 0.024, 0.161, 0, 0.004, 0.147, 0.007)
  box(radio, hot, -0.018, 0.077, 0.045, 0.017, 0.004, 0.002)
  const points = []
  for (let i = 0; i < 139; i++)
    points.push([0.015 * cos(i), -0.091 - 0.003 * i, 0.015 * sin(i)])
  wire(radio, rubber, points, 0.004)
  const lamp = light(0xff9f3d, -0.39, h, 0.41, 0.47, 1.46)
  light(0x30abff, 0.381, h - 0.025, -0.35, 0.91, 1.87)
  return (t, d, frame) => {
    const up = smoothstep(t, 0.031, 1.31),
      call = smoothstep(t, 0.28, 1.026)
    a.pose(t, {
      talk: t > 0.38 && t < d - 0.18,
      lean: 0.112 - 0.08 * up,
      yaw: -0.24 + 0.433 * up,
      nod: -0.389 + 0.41 * up + 0.036 * sin(t * 7),
    })
    a.reach('right', -0.257, h - 0.518, 0.39)
    a.reach(
      'left',
      0.208 - 0.055 * call,
      h - 0.443 + 0.336 * call,
      0.33 - 0.18 * call,
    )
    a.hand('left').getWorldPosition(radio.position)
    radio.rotation.z = 0.191 * call
    needles.forEach(
      (n, i) =>
        (n.rotation.z =
          0.86 -
          0.028 * sin(t * 25 + i) -
          1.46 * smoothstep(t, i * 0.25, 1.1 + i * 0.25)),
    )
    lamp.intensity = 0.487 - 0.19 * up
    frame(
      [-0.161 + 0.64 * up, h - 0.219 + 0.177 * up, 1.14 - 0.367 * up],
      [-0.32 + 0.389 * up, h - 0.321 + 0.22 * up, 0.524 - 0.453 * up],
      31 + 4 * up,
    )
  }
}
function armor(k) {
  const { root, character, box, block, cylinder, emit, wire, light } = k
  const a = character('kiyoshi', 0, 0, 0, 0.68),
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
  block(meter, rubber, -0.012, -0.065, 0, 0.066, 0.112, 0.054, [0, 0, -0.17])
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
      [0, -0.116, 0],
      [0.02, -0.234, 0.024],
      [0.09, -0.537, 0.012],
      [-0.16, -0.704, 0.161],
    ],
    0.006,
  )
  const glow = light(0x42fbd3, 0.302, y + 0.015, 0.32, 0, 0.46)
  light(0xffd595, -0.34, h + 0.26, 0.31, 0.46, 1)
  const goal = new T.Vector3()
  return (t, d, frame) => {
    const test = smoothstep(t, 0, 0.928),
      up = smoothstep(t, 1.02, 2.38)
    a.pose(t, {
      lean: 0.061 * test,
      yaw: 0.314 - 0.26 * up,
      nod: -0.28 + 0.24 * up + 0.039 * sin(7 * t),
      talk: t > 0.31 && t < d - 0.2,
    })
    meter.position.set(0.131 + 0.108 * test, y - 0.068 + 0.068 * test, 0.356)
    meter.rotation.z = -0.197 + 0.197 * test
    ok.visible = t > 1.21
    glow.intensity = ok.visible ? 0.022 + 0.003 * sin(t * 19) : 0
    a.root.worldToLocal(meter.localToWorld(goal.set(-0.015, -0.081, 0)))
    a.reach('left', goal.x, goal.y, goal.z)
    frame(
      [-0.007 - 0.29 * up, y - 0.065 + 0.123 * up, 0.937 + 0.115 * up],
      [0.234 - 0.099 * up, y + 0.024 + 0.054 * up, 0.309 - 0.17 * up],
      27 + 3 * up,
    )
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
  const pivot = group(root, 0, 0.86, 0.414)
  for (const s of sides) {
    cylinder(pivot, rubber, 0.16 * s, 0, 0, 0.075, 0.126, 0.075, shaft)
    cylinder(pivot, silver, 0.16 * s, 0.154, 0, 0.019, 0.341)
    cylinder(pivot, 0x9f3218, 0.16 * s, 0.334, 0, 0.033, 0.209, 0.033, shaft)
    for (let j = 0; j < 9; j++)
      cylinder(
        pivot,
        rubber,
        s * (0.102 + 0.014 * j),
        0.334,
        0,
        0.034,
        0.007,
        0.034,
        shaft,
      )
  }
  cylinder(pivot, brass, 0, 0.334, 0, 0.021, 0.59, 0.021, shaft)
  const beacon = group(root, -0.51, h + 0.18, -0.38)
  cylinder(beacon, steel, 0, -0.149, 0, 0.107, 0.092)
  cylinder(beacon, 0xa62a17, 0, -0.007, 0, 0.081, 0.191, 0.082)
  block(beacon, red, 0, 0, 0.069, 0.114, 0.159, 0.035)
  const flash = light(0xff270b, -0.43, h + 0.196, -0.21, 0.08, 1.86)
  light(0xffd197, 0.07, h - 0.176, 0.58, 0.39, 1.56)
  return (t, d, frame) => {
    crt.draw(t)
    const pull = smoothstep(t, 0.46, 1.436),
      snap = 0.041 * sin(25 * t) * sin(PI * pull)
    const angle = 0.49 - 0.97 * pull + snap
    pivot.rotation.x = angle
    a.pose(t, {
      talk: t > 0.18 && t < d - 0.24,
      lean: 0.261 - 0.251 * pull,
      roll: -0.051 * sin(pull * PI),
      yaw: 0.127 * sin(t * 2.31),
      nod: -0.307 + 0.329 * pull,
    })
    for (const s of sides)
      a.reach(
        s > 0 ? 'left' : 'right',
        s * 0.16,
        0.86 + 0.334 * cos(angle),
        0.414 + 0.334 * sin(angle),
      )
    beacon.rotation.y = Math.max(0, t - 0.823) * 11
    flash.intensity = 0.09 + pull * (0.584 + 0.55 * cos(beacon.rotation.y))
    frame(
      [0.324 - (0.393 * t) / d, 0.959 + 0.139 * pull, 1.279 - 0.143 * pull],
      [0, h - 0.281 + 0.167 * pull, 0.144],
      39 - 7 * pull,
    )
  }
}
function pilot(k) {
  const { root, character, block, box, cylinder, light, wire } = k
  const a = character('haru'),
    h = a.eyes
  block(root, rubber, 0, h - 0.31, -0.31, 0.796, 1.28, 0.261)
  for (let j = 0; j < 9; j++)
    block(root, 0x213953, 0, h - 0.775 + 0.112 * j, -0.164, 0.583, 0.116, 0.081)
  for (const s of sides) {
    const rib = group(root, s * 0.352, h - 0.168, -0.118)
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
    const g = group(root, s * 0.238, h - 0.441, 0.468)
    cylinder(g, steel, 0, -0.21, 0, 0.041, 0.32)
    cylinder(g, rubber, 0, 0, 0, 0.05, 0.222, 0.047)
    block(g, steel, 0, 0.103, 0, 0.113, 0.088, 0.108)
    cylinder(g, red, 0, 0.153, 0, 0.029, 0.024)
    for (let i = 0; i < 6; i++)
      cylinder(g, brass, 0, -0.143 - 0.026 * i, 0, 0.062, 0.013)
  }
  light(0x67e7ff, 0.21, h - 0.216, 0.504, 0.138, 1.51)
  light(0xff8622, -0.34, h + 0.011, 0.169, 0.232, 1.139)
  return (t, d, frame) => {
    const up = smoothstep(t, 0, 1.446),
      u = t / d
    const rumble = sin(69 * t) * 0.002 * (1 - up)
    a.pose(t, {
      lean: 0.21 - 0.286 * up,
      nod: -0.238 + 0.306 * up + 0.047 * sin(5 * t),
      talk: t > 0.28 && t < d - 0.177,
      yaw: 0.09 * sin(3 * t),
      roll: 0.017 * sin(t * 4),
      smile: smoothstep(t, 0.76, 2.25),
    })
    for (const s of sides)
      a.reach(s > 0 ? 'left' : 'right', s * 0.238, h - 0.441, 0.468)
    frame(
      [0.076 - 0.09 * u, h - 0.336 + 0.299 * up + rumble, 1.338 - 0.656 * u],
      [0, h - 0.219 + 0.177 * up, 0.131],
      29 - 0.5 * u,
    )
  }
}
export function station(id) {
  const kit = setTools(true, id === 34)
  kit.background()
  const act = { 31: command, 33: pressure, 34: armor, 35: lock, 36: pilot }[id](
    kit,
  )
  kit.done()
  return { root: kit.root, act }
}
