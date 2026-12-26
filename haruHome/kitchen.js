import { T, box, line, cyl, ball, group, mesh } from '../engine.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { pottery } from '../ceramics.js'
import { solid } from './plot.js'
import {
  beams,
  pine,
  sill,
  iron,
  linen,
  print,
  panel,
  contact,
  series,
} from './finish.js'
const { PI, sin, cos } = Math
// Enamel chips at the edges of the old cabinet doors. Tint the same
// grain with a cooler, polished steel for the lip of the sink.
const wear = print(384, 448, (a, w, h) => {
  const rand = series(497)
  const gradient = a.createLinearGradient(0, 0, 0, h)
  for (const [f, c] of [
    [0, '#947c60'],
    [0.069, '#cdbfae'],
    [0.18, '#f4ede4'],
    [0.55, '#fffbf6'],
    [0.89, '#e1d9cd'],
    [1, '#9c8564'],
  ])
    gradient.addColorStop(f, c)
  a.fillStyle = gradient
  a.fillRect(0, 0, w, h)
  for (let i = 0; i < 514; i++) {
    const x = w * rand()
    a.fillStyle = i % 2 ? '#eee3d61a' : '#46332208'
    a.fillRect(x, 0, 1, h)
  }
  for (let i = 0; i < 1800; i++) {
    const x = w * rand(),
      y = rand() ** 4 * h
    a.fillStyle = rand() > 0.8 ? '#9b591c48' : '#6d432428'
    a.fillRect(x, i % 2 ? y : h - y, rand() * 3.1, 0.25 + rand() * 3.2)
  }
  for (let j = 0; j < 4; j++) {
    a.strokeStyle = '#3c35231d'
    a.lineWidth = 2
    a.strokeRect(j * 2, j * 2, w - 4 * j, h - 4 * j)
  }
}).map
const coated = (color, shine) =>
  new T.MeshPhongMaterial({
    map: wear,
    color,
    specular: 0x7b7971,
    shininess: shine,
  })
const steel = coated(0xb0b2ad, 49)
const jade = coated(0x83a898, 29)
const cream = coated(0xe6dfc5, 34)
const oldDoor = new RoundedBoxGeometry(1, 1, 1, 1, 0.052)
const refrigerator = new RoundedBoxGeometry(1, 1, 1, 2, 0.097)

function calendar() {
  return print(384, 578, (a, w, h) => {
    a.fillStyle = '#e8e4d1'
    a.fillRect(0, 0, w, h)
    a.fillStyle = '#3f6893'
    a.fillRect(0, 0, w, 122)
    a.fillStyle = '#f9e49a'
    a.beginPath()
    a.arc(264, 74, 28, 0, 2 * PI)
    a.fill()
    for (let k = 0; k < 3; k++) {
      a.fillStyle = ['#899fb1', '#677f88', '#476455'][k]
      a.beginPath()
      a.moveTo(0, 126)
      for (let x = 0; x <= w; x++) {
        a.lineTo(
          x,
          53 + 20 * k + 18 * sin(0.027 * x + k) + 6 * sin(0.071 * x - 2 * k),
        )
      }
      a.lineTo(w, 127)
      a.fill()
    }
    a.fillStyle = '#843823'
    a.font = 'bold 94px "Noto Serif CJK JP",serif'
    a.fillText('八', 23, 222)
    a.font = '42px serif'
    a.fillText('月', 123, 220)
    a.font = '26px serif'
    a.fillStyle = '#35523e'
    a.fillText('葉月', 259, 212)
    a.textAlign = 'center'
    for (let i = 0; i < 7; i++) {
      a.fillStyle = i === 0 ? '#a84130' : i === 6 ? '#285284' : '#3a352e'
      a.fillText('日月火水木金土'[i], 35 + i * 52, 276)
    }
    a.font = '29px serif'
    for (let d = 1; d <= 31; d++) {
      const col = (d + 3) % 7,
        row = Math.floor((d + 3) / 7)
      a.fillStyle = col === 0 ? '#a84130' : col === 6 ? '#285284' : '#3a352e'
      a.fillText('' + d, 35 + col * 52, 322 + row * 53)
    }
    a.strokeStyle = '#ad352a'
    a.lineWidth = 3
    a.beginPath()
    a.ellipse(35 + 4 * 52, 414, 22, 24, 0.3, 0, 2 * PI)
    a.stroke()
  })
}

function sink(g) {
  const bays = group(g, -3.876, 0, -4.125, PI / 2)
  contact(bays, 0, 0, 0, 3.112, 0.921)
  box(bays, 0x454337, 0, 0.407, 0, 2.807, 0.814, 0.571)
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.55
    mesh(bays, oldDoor, jade, x, 0.456, 0.291, 0.539, 0.682, 0.066)
    for (const k of [-1, 1])
      box(bays, 0x5e655c, x + k * 0.084, 0.728, 0.336, 0.021, 0.018, 0.039)
    box(bays, steel, x, 0.727, 0.348, 0.194, 0.026, 0.057)
  }
  box(bays, steel, 0, 0.838, 0, 2.852, 0.061, 0.692)
  for (let i = 0; i < 10; i++)
    box(bays, 0xbebfb6, -0.88 - i * 0.052, 0.869, -0.023, 0.014, 0.007, 0.446)
  box(bays, steel, 0, 0.921, -0.328, 2.85, 0.178, 0.074)
  box(bays, 0x5b605f, -0.397, 0.873, 0, 0.785, 0.012, 0.462)
  box(bays, 0x2d342e, -0.398, 0.883, 0, 0.692, 0.012, 0.381)
  for (const k of [-1, 1]) {
    box(bays, 0xe3ddd1, -0.397 + k * 0.392, 0.883, 0, 0.018, 0.027, 0.477)
    box(bays, 0xe3ddd1, -0.397, 0.883, k * 0.234, 0.809, 0.027, 0.019)
  }
  line(bays, 0xb4b4ab, [-0.419, 0.882, -0.282], [-0.419, 1.121, -0.282], 0.021)
  line(bays, 0xb4b4ab, [-0.419, 1.119, -0.282], [-0.419, 1.147, -0.042], 0.019)
  cyl(bays, 0x85877f, -0.419, 1.111, -0.04, 0.022, 0.072)
  for (const k of [-1, 1]) {
    cyl(bays, steel, -0.419 + k * 0.154, 0.929, -0.261, 0.027, 0.112)
    cyl(
      bays,
      k > 0 ? 0x82372d : 0x44657e,
      -0.419 + k * 0.154,
      0.993,
      -0.261,
      0.052,
      0.031,
    )
  }
  box(bays, 0xd5d2bf, 0.742, 0.937, 0.018, 1.115, 0.133, 0.512)
  for (let i = 0; i < 2; i++) {
    const x = 0.484 + 0.533 * i
    cyl(bays, iron, x, 1.007, 0.025, 0.159, 0.032, 0.159, 15)
    cyl(bays, iron, x, 0.937, 0.299, 0.047, 0.035).rotation.x = PI / 2
  }
  const kettle = group(bays, 0.487, 1.024, 0.027)
  cyl(kettle, 0x923a24, 0, 0.073, 0, 0.119, 0.146, 0.112, 20)
  line(kettle, 0x9a3c25, [-0.085, 0.066, 0], [-0.203, 0.156, 0], 0.024)
  cyl(kettle, iron, 0, 0.154, 0, 0.111, 0.023, 0.11, 20)
  ball(kettle, iron, 0, 0.191, 0, 0.034, 0.034, 0.045, true)
  const arc = new T.TorusGeometry(0.114, 0.011, 6, 16, PI)
  mesh(kettle, arc, iron, 0, 0.122, 0)
  pottery(bays, -1.11, 0.87, 0.046, 'bowl', 0.141, 3)
  pottery(bays, -1.183, 0.87, -0.192, 'cup', 0.097, 1)
  solid(-3.876, -4.125, 0.729, 2.843, 1.164)
}

function icebox(g) {
  const p = group(g, -3.841, 0, -6.092, PI / 2)
  contact(p, 0, 0, 0, 0.961, 0.864)
  box(p, iron, 0, 0.081, 0, 0.59, 0.154, 0.493)
  mesh(p, refrigerator, cream, 0, 0.838, 0, 0.711, 1.553, 0.62)
  for (const [y, h] of [
    [0.601, 1.064],
    [1.379, 0.458],
  ]) {
    mesh(p, oldDoor, cream, 0, y, 0.331, 0.699, h, 0.071)
    for (const k of [-1, 1]) {
      box(p, iron, -0.283, y + 0.164 * k, 0.391, 0.039, 0.032, 0.057)
    }
    box(p, 0x7e7b6e, -0.283, y, 0.414, 0.048, 0.377, 0.041)
  }
  for (let i = 0; i < 4; i++)
    box(p, iron, 0, 0.138 + i * 0.028, 0.37, 0.621, 0.008, 0.016)
  const note = print(256, 192, (a, w, h) => {
    a.fillStyle = '#f2e6cc'
    a.fillRect(0, 0, w, h)
    a.font = '27px "Yu Mincho","Noto Serif CJK JP",serif'
    a.fillStyle = '#413e3b'
    a.fillText('買いもの', 54, 59)
    a.fillText('・麦茶　・お塩', 24, 111)
    a.fillText('・蚊とり線香', 24, 154)
  })
  panel(p, note, 0.07, 0.899, 0.376, 0.218, 0.164).rotation.z = 0.127
  cyl(p, 0x8a3624, 0.012, 0.972, 0.381, 0.02, 0.021).rotation.x = PI / 2
  box(p, 0x455e5a, 0.18, 1.506, 0.371, 0.144, 0.036, 0.013)
  box(p, 0x60574a, 0, 1.66, 0, 0.52, 0.089, 0.445)
  solid(-3.841, -6.092, 0.811, 0.721, 1.898)
}
function cupboard(g) {
  const p = group(g, -1.889, 0, -7.247)
  contact(p, 0, 0, 0, 2.87, 0.801)
  box(p, beams, 0, 0.939, 0, 2.564, 1.876, 0.545)
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.837
    box(p, linen, x, 1.015, 0.268, 0.811, 1.602, 0.046)
    cyl(p, iron, x - 0.287, 0.918, 0.301, 0.047, 0.032).rotation.x = PI / 2
    for (let j = 0; j < 4; j++)
      box(p, pine, x, 0.228 + j * 0.524, 0.306, 0.814, 0.023, 0.023)
  }
  box(p, sill, 0, 1.895, 0, 2.684, 0.083, 0.617)
  box(p, 0x775639, 0.534, 2.049, -0.039, 0.682, 0.225, 0.442)
  box(p, 0x68492d, 0.534, 2.16, -0.039, 0.691, 0.045, 0.453)
  box(p, 0x71583a, -0.345, 2.093, 0.032, 0.632, 0.29, 0.417)
  box(p, 0x9b835a, -0.345, 2.238, 0.032, 0.658, 0.037, 0.441)
  solid(-1.889, -7.247, 2.562, 0.628, 2.367)
}
function vestibule(g) {
  const shoe = group(g, -1.792, 0, -0.346, PI)
  contact(shoe, 0, 0, 0, 1.816, 0.699)
  box(shoe, beams, 0, 0.411, 0, 1.551, 0.82, 0.411)
  for (const k of [-1, 1]) {
    box(shoe, sill, k * 0.371, 0.464, 0.211, 0.72, 0.597, 0.031)
    for (let i = -3; i <= 3; i++)
      box(shoe, beams, k * 0.371 + i * 0.091, 0.459, 0.241, 0.035, 0.595, 0.031)
    box(shoe, iron, k * 0.08, 0.477, 0.267, 0.026, 0.084, 0.036)
  }
  box(shoe, pine, 0, 0.836, 0, 1.623, 0.064, 0.496)
  pottery(shoe, -0.436, 0.869, 0.02, 'vase', 0.312, 0)
  for (let k = 0; k < 4; k++) {
    const x = -0.436 + 0.136 * cos(k * 2.4),
      y = 1.312 + 0.062 * sin(k)
    line(shoe, 0x50663d, [-0.436, 1.113, 0.022], [x, y, 0.019], 0.005)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      ball(
        shoe,
        0xc9aa40,
        x + 0.042 * cos(a),
        y + 0.042 * sin(a),
        0.018,
        0.045,
        0.016,
        0.023,
        true,
      ).rotation.z = a
    }
    ball(shoe, 0x735026, x, y, 0.035, 0.024, 0.024, 0.018, true)
  }
  for (const k of [-1, 1]) {
    const slipper = group(shoe, 0.286 + k * 0.071, 0, 0.498, -0.17)
    ball(slipper, 0x694735, 0, 0.025, 0, 0.057, 0.024, 0.137, true)
    ball(slipper, 0xa19177, 0, 0.044, -0.053, 0.059, 0.046, 0.082, true)
  }
  solid(-1.792, -0.346, 1.586, 0.473, 1.231)
}
export function kitchen(g) {
  box(g, beams, -3.931, 2.29, -4.891, 0.531, 0.494, 1.162)
  box(g, cream, -3.79, 1.898, -4.891, 0.81, 0.137, 1.257)
  box(g, iron, -3.793, 1.817, -4.891, 0.688, 0.035, 1.107)
  for (let i = 0; i < 5; i++)
    box(g, 0x938f84, -3.498 - 0.098 * i, 1.795, -4.891, 0.037, 0.018, 0.968)
  // A striped towel, hanging loosely from the left cabinet.
  line(g, 0x959b95, [-3.468, 0.693, -3.601], [-3.468, 0.693, -3.205], 0.009)
  const towel = group(g, -3.439, 0.512, -3.4)
  towel.rotation.x = 0.062
  box(towel, 0xe8dbbc, 0, 0, 0, 0.024, 0.354, 0.264)
  for (let j = 0; j < 3; j++)
    box(towel, 0x356173, 0.013, -0.11 - 0.021 * j, 0, 0.004, 0.008, 0.264)
  sink(g)
  icebox(g)
  cupboard(g)
  vestibule(g)
  panel(g, calendar(), -0.132, 1.529, -7.577, 0.401, 0.612)
  box(g, 0x3f3a30, -0.132, 1.839, -7.561, 0.409, 0.012, 0.017)
  box(g, beams, -0.51, 1.295, -7.554, 0.12, 2.595, 0.129)
  for (const k of [-1, 1])
    box(g, beams, k * 4.185, 1.298, -5.631, 0.106, 2.59, 0.126)
}
