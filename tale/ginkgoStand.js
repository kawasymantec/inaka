import {
  T,
  group,
  scene,
  box,
  mesh,
  line,
  ball,
  cyl,
  sign,
  bake,
  ground,
  texture,
  cladding,
} from '../engine.js'
import { block } from '../collision.js'
import { lectern, rail, start } from './ginkgoRules.js'
import { plaques, proof, stamp } from './ginkgoInk.js'

function image(canvas) {
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshLambertMaterial({ map })
}

function makeLectern() {
  const p = group(
    scene,
    lectern.x,
    ground(lectern.x, lectern.z),
    lectern.z,
    lectern.yaw,
  )
  const wood = cladding('boards', 1.29, 0.81, 0xb39872)
  for (const x of [-0.51, 0.51]) {
    for (const z of [-0.22, 0.22]) {
      box(p, wood, x, 0.425, z, 0.075, 1.04, 0.075)
      box(p, 0x6d6557, x, 0.016, z, 0.18, 0.185, 0.18)
    }
    box(p, 0x684636, x, 0.47, 0, 0.052, 0.056, 0.5)
  }
  box(p, wood, 0, 0.92, 0, 1.29, 0.076, 0.712)
  box(p, 0x55351f, 0, 0.779, 0.218, 1.07, 0.215, 0.048)
  sign(
    p,
    '版 木 摺 り',
    0,
    0.777,
    0.247,
    0.744,
    0.181,
    '#363f36',
    '#ffe7b4',
    false,
  )
  box(p, 0x593622, 0, 1.019, -0.238, 0.915, 0.131, 0.056)
  const top = group(p, 0, 1.062, -0.008)
  top.rotation.x = 0.247
  box(top, 0x694329, 0, 0, 0, 1.015, 0.068, 0.57)
  const art = texture(576, 320, (c, w, h) => {
    c.drawImage(proof(), 0, 0, w, h)
    stamp(c, '夏', 506, 258)
  })
  mesh(
    top,
    new T.PlaneGeometry(),
    new T.MeshLambertMaterial({ map: art }),
    0,
    0.035,
    0,
    0.94,
    0.522,
  ).rotation.x = -Math.PI / 2
  for (const s of [-1, 1]) {
    const x = 0.577 * s
    cyl(p, 0xe9d6b4, x, 1.001, 0.002, 0.04, 0.592, 0.04, 24).rotation.x =
      -Math.PI / 2
    cyl(p, 0x7d3e32, x, 1.001, 0.002, 0.041, 0.04).rotation.x = -Math.PI / 2
  }
  bake(p)
  return p
}

function makeRail() {
  const p = group(
    scene,
    rail.x,
    ground(rail.x, rail.z) + 0.009,
    rail.z,
    rail.yaw,
  )
  const wood = cladding('boards', 1.29, 0.92, 0xb39369)
  for (const x of [-0.747, 0.747]) {
    box(p, wood, x, 0.99, 0, 0.107, 1.98, 0.115)
    box(p, 0x736e61, x, 0.051, 0, 0.24, 0.153, 0.333)
    box(p, 0x493125, x, 0.713, 0, 0.132, 0.09, 0.143)
    box(p, 0x493125, x, 1.77, 0, 0.132, 0.09, 0.143)
  }
  for (let i = 0; i < 6; i++)
    box(p, wood, 0.128 * (2 * i - 5), 1.267, -0.06, 0.248, 1.189, 0.061)
  for (const y of [0.678, 1.136, 1.636, 1.836])
    box(p, 0x65462d, 0, y, 0.002, 1.677, 0.078, 0.059)
  for (const s of [-1, 1]) {
    const panel = group(p, 0, 2.025, s * 0.148)
    panel.rotation.x = s * 0.32
    box(panel, 0x42453e, 0, 0, 0, 1.986, 0.078, 0.365)
    box(panel, 0x8c633f, 0, -0.064, 0, 1.94, 0.068, 0.353)
    for (let i = -7; i <= 7; i++)
      box(panel, 0x4d5446, 0.132 * i, 0.043, 0, 0.013, 0.021, 0.345)
  }
  box(p, 0x383c38, 0, 2.087, 0, 2.017, 0.063, 0.074)
  box(p, 0x352a23, 0, 1.83, 0.056, 0.889, 0.194, 0.048)
  sign(
    p,
    '絵 馬 あ わ せ',
    0,
    1.83,
    0.082,
    0.835,
    0.147,
    '#2e453d',
    '#fff3da',
    false,
  )
  for (const y of [1.635, 1.138])
    for (const x of [-0.445, 0, 0.445]) {
      cyl(p, 0xa58954, x, y, 0.077, 0.018, 0.146).rotation.x = -Math.PI / 2
      ball(p, 0xba9c56, x, y, 0.146, 0.024, 0.024, 0.015, true)
    }
  bake(p)

  const polygon = new T.Shape()
  polygon.moveTo(-0.183, -0.416)
  polygon.lineTo(0.183, -0.416)
  polygon.lineTo(0.183, -0.108)
  polygon.lineTo(0, -0.034)
  polygon.lineTo(-0.183, -0.108)
  polygon.closePath()
  const board = new T.ExtrudeGeometry(polygon, {
    depth: 0.026,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelThickness: 0.003,
    bevelSize: 0.004,
  })
  const faces = plaques().map(image)
  const pendants = faces.map((material, i) => {
    const a = group(p, 0.445 * ((i % 3) - 1), i < 3 ? 1.635 : 1.138, 0.082)
    mesh(a, board, 0x98633e, 0, 0, 0)
    for (const side of [-1, 1])
      line(
        a,
        0x9a3525,
        [side * 0.014, 0.009, 0.047],
        [side * 0.005, -0.078, 0.038],
        0.007,
      )
    const card = mesh(
      a,
      new T.PlaneGeometry(),
      material,
      0,
      -0.225,
      0.03,
      0.366,
      0.382,
    )
    material.alphaTest = 0.51
    card.castShadow = false
    bake(a)
    return { a, card }
  })
  return {
    p,
    animate(t, won) {
      for (const [i, { a, card }] of pendants.entries()) {
        card.material = faces[won ? i : start[i]]
        a.rotation.z =
          0.024 * Math.sin(t * 1.56 + i * 2.12) + 0.012 * Math.cos(t * 3.71 + i)
        a.rotation.x = -0.052 - 0.029 * Math.cos(t * 2.6 + i)
      }
    },
  }
}

export function createStands() {
  block(lectern.x, lectern.z, 1.26, 0.684, false, lectern.yaw, 1.1)
  block(rail.x, rail.z, 1.66, 0.307, false, rail.yaw, 2.15)
  let print, rack
  return (player, stage, t) => {
    const close = (site) =>
      Math.hypot(player.x - site.x, player.z - site.z) < 58
    const east = close(rail),
      west = close(lectern)
    if (west) print ??= makeLectern()
    if (print) print.visible = west
    if (east) rack ??= makeRail()
    if (rack) rack.p.visible = east
    if (east) rack.animate(t, stage === 2)
  }
}
