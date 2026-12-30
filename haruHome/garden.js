import { T, mesh, line, group, box, cyl, ball, ground } from '../engine.js'
import { gardenModel, gardenAtlas } from '../gardenModels.js'
import { shadeGround } from '../groundShade.js'
import { floor, spot, solid } from './plot.js'
import { beams, stone, series } from './finish.js'

const { PI, cos, sin } = Math
function local(x, z) {
  const p = spot(x, z)
  return ground(p.x, p.z) - floor.y
}
// Follow the same surveyed grade as the avatar and its shadows.
function approach(g) {
  const p = [],
    uv = [],
    faces = []
  const n = 7
  for (let k = 0; k < n; k++) {
    const start = 0.696 + k * 0.385
    for (let i = 0; i < 2; i++) {
      const first = p.length / 3
      for (let j = 0; j < 2; j++)
        for (let t = 0; t < 3; t++) {
          const x = (i - 1) * 0.735 + t * 0.362 + 0.006
          const z = start + j * 0.372
          p.push(x, local(x, z) + 0.021, z)
          uv.push(t / 4 + 0.5 * i, 1 - (k + j) / 4)
        }
      for (let j = first; j < first + 2; j++)
        faces.push(j, j + 3, j + 1, j + 1, j + 3, j + 4)
    }
  }
  const path = new T.BufferGeometry()
  path.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  path.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  path.setIndex(faces)
  path.computeVertexNormals()
  // Keep the shared stone on the gate and walls independent of ground shade.
  const paving = stone.clone()
  paving.onBeforeCompile = stone.onBeforeCompile
  mesh(g, path, shadeGround(paving), 0, 0, 0).castShadow = false
}

function wall(g, side) {
  const x = side * 2.895,
    z = 2.563
  const gate = group(g, x, local(x, z), z)
  box(gate, stone, 0, 0.045, 0, 3.65, 0.437, 0.267)
  box(gate, 0x888777, 0, 0.262, 0, 3.687, 0.062, 0.277)
  for (const i of [-1, 0, 1]) {
    const u = i * 1.733
    box(gate, beams, u, 0.658, 0, 0.113, 0.888, 0.132)
    box(gate, 0x494240, u, 1.127, 0, 0.145, 0.063, 0.148)
  }
  for (const h of [0.381, 0.841, 1.043])
    box(gate, beams, 0, h, 0, 3.592, 0.068, 0.064)
  for (let i = -11; i <= 11; i++) {
    if (!i) continue
    box(gate, beams, i * 0.146, 0.683, 0.051, 0.079, 0.723, 0.036)
  }
  if (side === 1) {
    box(gate, 0x993b25, -1.526, 0.912, 0.146, 0.324, 0.278, 0.196)
    box(gate, 0x793426, -1.526, 1.064, 0.137, 0.362, 0.051, 0.248).rotation.x =
      0.119
    box(gate, 0x30271f, -1.526, 0.992, 0.249, 0.264, 0.031, 0.024)
    box(gate, 0xd8d1bb, -1.526, 0.899, 0.247, 0.117, 0.054, 0.009)
  }
  solid(x, z, 3.666, 0.285, 1.092)
}

function pots(g) {
  const rand = series(307)
  const leaves = new T.MeshLambertMaterial({
    map: gardenAtlas(),
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.427,
  })
  const hydrangea = gardenModel(4, true),
    grass = gardenModel(3, true)
  for (const k of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = k * (1.32 + i * 0.693)
      const z = 1.824 + 0.21 * rand()
      const h = 0.614 + rand() * 0.56
      const y = local(x, z)
      const plant = mesh(
        g,
        i % 4 === 0 ? grass : hydrangea,
        leaves,
        x,
        y + 0.127,
        z,
        0.79,
        h,
        0.715,
      )
      plant.rotation.y = PI * i * 0.739
      plant.castShadow = false
      for (let j = 0; j < 6; j++) {
        ball(
          g,
          j % 2 === 0 ? 0x827967 : 0x6c6254,
          x + (rand() - 0.5) * 0.432,
          y + 0.121,
          z + rand() * 0.235,
          0.102,
          0.067,
          0.088,
        )
      }
    }
    box(g, stone, k * 2.814, -0.23, 1.992, 3.62, 0.219, 0.738)
    box(g, 0x473522, k * 2.814, -0.108, 1.992, 3.512, 0.025, 0.644)
    solid(k * 2.814, 1.992, 3.62, 0.758, 0.612)
  }
  for (const i of [-1, 1]) {
    const x = 1.73 * i,
      z = 0.643
    const pot = group(g, x, local(x, z), z, i * PI * 0.246)
    cyl(pot, 0xa15739, 0, 0.161, 0, 0.214, 0.322, 0.142, 16)
    cyl(pot, 0x8b4b33, 0, 0.282, 0, 0.234, 0.068, 0.223, 16)
    cyl(pot, 0x3d3424, 0, 0.324, 0, 0.201, 0.015, 0.201, 16)
    mesh(
      pot,
      i === 1 ? grass : hydrangea,
      leaves,
      0,
      0.307,
      0,
      0.641,
      0.659,
      0.64,
    )
    solid(x, z, 0.431, 0.431, 0.515)
  }
}

function pine(g) {
  const x = 3.651,
    z = 1.206
  const p = group(g, x, local(x, z), z)
  const rand = series(448)
  const pos = [],
    rgb = []
  const tipColor = new T.Color(),
    dark = new T.Color(0x21371b)
  const tr = [0, 0, 0],
    knee = [0.173, 0.711, 0.064],
    tip = [-0.084, 1.415, 0.016],
    top = [0.174, 2.084, 0.054]
  line(p, 0x4e3826, tr, knee, 0.099)
  line(p, 0x503d2b, knee, tip, 0.073)
  line(p, 0x4f4330, tip, top, 0.049)
  for (let j = 0; j < 6; j++) {
    const a = j * 1.977,
      r = j === 5 ? 0.115 : 0.528 + 0.141 * rand()
    const tx = cos(a) * r,
      tz = sin(a) * r,
      ty = 0.921 + j * 0.243
    const root = j < 2 ? knee : j < 4 ? tip : top
    const mid = [0.65 * tx, ty - 0.252, 0.72 * tz]
    line(p, 0x413622, root, mid, 0.034)
    line(p, 0x51442c, mid, [tx, ty, tz], 0.021)
    // A pruned crown has flat pads, with lighter tips above the branches.
    // Short, overlapping sprays avoid the round lobes of a distant tree.
    for (let m = 0; m < 19; m++) {
      const b = m * 2.399
      const semi = 0.32 * rand() ** 0.5
      const px = tx + semi * cos(b),
        py = ty + 0.04 * rand() - 0.33 * semi,
        pz = tz + 0.766 * semi * sin(b)
      line(p, 0x483723, [tx, ty - 0.042, tz], [px, py, pz], 0.008, 5)
      for (let i = 0; i < 43; i++) {
        const v = rand() * 2 * PI
        const rad = rand() ** 0.5
        const dx = 0.126 * rad * cos(v),
          dz = 0.127 * rad * sin(v)
        const rise = 0.056 + 0.129 * (1 - rad * rad) + rand() * 0.054
        const w = 0.009 + 0.014 * rand()
        tipColor
          .setHex(i % 3 ? 0x567328 : 0x76823d)
          .multiplyScalar(0.74 + 0.54 * rand())
        const a = px + dx * 0.5,
          h = py + rise * 0.27,
          c = pz + dz * 0.5
        pos.push(
          a - w * cos(v),
          h,
          c - w * sin(v),
          a + w * cos(v),
          h,
          c + w * sin(v),
          px + dx * 1.58,
          py + rise,
          pz + dz * 1.58,
        )
        rgb.push(
          dark.r,
          dark.g,
          dark.b,
          dark.r,
          dark.g,
          dark.b,
          tipColor.r,
          tipColor.g,
          tipColor.b,
        )
      }
    }
  }
  const needles = new T.BufferGeometry()
  needles.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  needles.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  needles.computeVertexNormals()
  mesh(
    p,
    needles,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    0,
    0,
    0,
  )
  solid(x, z, 0.437, 0.456, 2.297)
}
export function courtyard(g) {
  approach(g)
  for (let i of [-1, 1]) wall(g, i)
  pots(g)
  pine(g)
}
