import { T, group, line, mesh, cyl, box, bake } from '../engine.js'
import { produce } from './plants.js'

const { PI, cos, sin } = Math
const steel = new T.MeshPhongMaterial({
  color: 0x8f928e,
  specular: 0xa9adaf,
  shininess: 28,
})
function loop(g, c, x, y, z, r, d) {
  const ring = new T.TorusGeometry(r, d, 5, 24)
  return mesh(g, ring, c, x, y, z)
}
function shaft(g, length, handle) {
  line(g, 0x9e7347, [0, 0, handle], [0, 0, -length], 0.016, 10)
  line(g, 0x705031, [0, 0, handle], [0, 0, handle - 0.044], 0.0175, 10)
  line(g, 0x504b41, [0, 0, -length + 0.076], [0, 0, -length - 0.009], 0.018, 10)
}

function sickle(g) {
  shaft(g, 0.356, 0.089)
  const shape = new T.Shape()
  shape.moveTo(0.012, -0.36)
  shape.quadraticCurveTo(-0.138, -0.443, -0.286, -0.306)
  shape.quadraticCurveTo(-0.147, -0.509, 0.018, -0.402)
  shape.lineTo(0.012, -0.36)
  const blade = new T.ExtrudeGeometry(shape, {
    depth: 0.003,
    bevelSize: 0.001,
    bevelThickness: 0.001,
    bevelSegments: 1,
    curveSegments: 12,
  })
  mesh(g, blade, steel, 0, 0, 0).rotation.x = PI / 2
  box(g, 0x615e55, 0, 0, -0.376, 0.017, 0.008, 0.062)
}

function hoe(g) {
  shaft(g, 0.853, 0.296)
  box(g, 0x514d41, 0, 0, -0.848, 0.048, 0.061, 0.051)
  const blade = group(g, 0, 0, -0.836)
  blade.rotation.x = 0.104
  box(blade, 0x535145, 0, -0.106, 0, 0.102, 0.221, 0.008)
  box(blade, steel, 0, -0.218, 0, 0.104, 0.029, 0.006)
  box(blade, 0x615c51, 0, -0.076, 0.007, 0.029, 0.164, 0.01)
}

function wateringCan(g) {
  const cyan = 0x30625f,
    rim = 0x458783,
    top = 0x517a70
  cyl(g, cyan, 0, -0.183, 0.009, 0.118, 0.187, 0.115, 20)
  for (const y of [-0.282, -0.241, -0.127, -0.091]) {
    cyl(g, rim, 0, y, 0.009, 0.12, 0.008, 0.12, 20)
  }
  cyl(g, 0x192b29, 0, -0.088, 0.009, 0.098, 0.01, 0.098, 20)
  for (const k of [-1, 1]) {
    line(g, rim, [0, -0.098, k * 0.112], [0, -0.014, k * 0.089], 0.012, 9)
  }
  line(g, cyan, [0, -0.009, 0.096], [0, -0.009, -0.096], 0.014, 10)
  loop(g, top, 0, -0.161, 0.122, 0.073, 0.011).rotation.y = PI * 0.5
  line(g, cyan, [0, -0.248, -0.081], [0, -0.093, -0.464], 0.025, 12)
  line(g, rim, [0, -0.122, -0.102], [0, -0.169, -0.258], 0.008)
  const rose = group(g, 0, -0.096, -0.469)
  rose.rotation.x = -1.19
  cyl(rose, 0x575849, 0, 0.021, 0, 0.061, 0.061, 0.027, 16)
  cyl(rose, 0xd2b778, 0, 0.054, 0, 0.061, 0.007, 0.06, 16)
  for (let j = 0; j < 16; j++) {
    const r = 0.0125 * Math.sqrt(j)
    cyl(
      rose,
      0x524636,
      r * sin(j * 2.399),
      0.058,
      r * cos(j * 2.399),
      0.0029,
      0.003,
      0.0029,
      4,
    )
  }
}

function trowel(g) {
  shaft(g, 0.128, 0.077)
  box(g, 0x474e4c, 0, 0, -0.171, 0.014, 0.014, 0.094)
  const profile = new T.Shape()
  profile.moveTo(-0.004, -0.342)
  profile.quadraticCurveTo(-0.068, -0.262, -0.027, -0.191)
  profile.lineTo(0.027, -0.191)
  profile.quadraticCurveTo(0.068, -0.262, -0.004, -0.342)
  mesh(
    g,
    new T.ExtrudeGeometry(profile, {
      depth: 0.006,
      bevelSize: 0.002,
      bevelThickness: 0.002,
      bevelSegments: 1,
      curveSegments: 5,
    }),
    steel,
    0,
    0,
    0,
  ).rotation.x = PI / 2
}
function basket(g) {
  const r = 0.171
  const wood = 0x966642
  const strap = loop(g, wood, 0, -0.169, 0, r, 0.007)
  strap.rotation.y = PI / 2
  cyl(g, 0x735333, 0, -0.311, 0, 0.121, 0.017, 0.114, 18)
  for (let i = 0; i < 21; i++) {
    const a = (i * 2 * PI) / 21
    line(
      g,
      0x8b5b2c,
      [0.109 * cos(a), -0.318, 0.109 * sin(a)],
      [r * cos(a), -0.156, r * sin(a)],
      0.007,
      5,
    )
  }
  for (let j = 0; j < 15; j++) {
    loop(
      g,
      j % 2 === 1 ? 0xa87545 : 0xb18955,
      0,
      -0.312 + j * 0.011,
      0,
      0.116 + j * 0.00397,
      0.0056,
    ).rotation.x = PI / 2
  }
  loop(g, wood, 0, -0.155, 0, r + 0.002, 0.009).rotation.x = PI / 2
}

const builders = { sickle, hoe, plant: trowel, can: wateringCan, pick: basket }
export function held(g, id) {
  const pivot = group(g)
  builders[id](pivot)
  bake(pivot)
  return pivot
}

export function contents(basket, kind) {
  const root = group(basket)
  const crop = new T.Group()
  produce(crop, kind)
  const item = bake(crop)
  const piles = []
  for (let i = 0; i < 6; i++) {
    const pile = group(
      root,
      0.074 * cos(i * 2.399),
      -0.239 + i * 0.017,
      0.068 * sin(i * 2.399),
      i * 2.399,
    )
    for (let j = 0; j < (!kind ? 4 : 1); j++) {
      const fruit = item.clone()
      fruit.position.set(
        0.022 * sin(j * 2),
        0.017 * j,
        (kind === 2 ? 0.081 : kind === 1 ? 0.047 : kind === 3 ? -0.049 : 0) +
          0.023 * cos(j * 2),
      )
      fruit.rotation.x = 1.34
      pile.add(fruit)
    }
    piles.push(pile)
  }
  return { root, piles }
}
