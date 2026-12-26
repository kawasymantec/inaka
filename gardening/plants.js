// Each cultivar shares its stem, foliage and produce geometry across the
// garden. Only their transforms change as the six independent plants grow.
import { T, group, mesh, line, ball, cyl, bake } from '../engine.js'
import { gardenAtlas, gardenModel } from '../gardenModels.js'

const { sin, cos, PI } = Math
const stem = 0x73953c
export function produce(g, kind) {
  if (!kind) {
    ball(g, 0xd54019, 0, -0.031, 0, 0.028, 0.031, 0.028, true)
    for (let i = 0; i < 5; i++) {
      const a = i * PI * 0.4
      const leaf = ball(
        g,
        0x567724,
        0.009 * sin(a),
        -0.005,
        0.009 * cos(a),
        0.003,
        0.003,
        0.011,
      )
      leaf.rotation.y = a
    }
  } else if (kind === 1) {
    ball(g, 0x371940, 0, -0.083, 0.007, 0.037, 0.072, 0.036, true).rotation.x =
      -0.15
    cyl(g, 0x482556, 0, -0.035, 0, 0.014, 0.047, 0.029)
    cyl(g, 0x442840, 0, -0.014, 0, 0.008, 0.03, 0.025, 5)
  } else if (kind === 2) {
    cyl(g, 0x397523, 0, -0.11, 0, 0.017, 0.16, 0.021, 9)
    ball(g, 0x679026, 0, -0.19, 0, 0.021, 0.019, 0.021)
    cyl(g, 0x345f28, 0, -0.016, 0, 0.008, 0.031, 0.017)
    for (let i = 0; i < 9; i++)
      ball(
        g,
        0x97a34a,
        0.019 * sin(i * 4),
        -0.051 - 0.014 * i,
        0.019 * cos(i * 4),
        0.002,
      )
  } else {
    cyl(g, 0x8bab33, 0, 0.067, 0, 0.003, 0.106, 0.017, 5)
    cyl(g, 0x628733, 0, 0.009, 0, 0.019, 0.018, 0.008, 5)
  }
}

function plant(kind, leaves) {
  const body = new T.Group(),
    fruit = new T.Group()
  const pos = [],
    uv = [],
    idx = [],
    colors = []
  const levels = [9, 7, 9, 8][kind]
  const height = [0.698, 0.552, 0.79, 0.716][kind]
  const central = (y) => [0.016 * sin(11 * y), y, 0.014 * cos(9 * y)]
  const tint = new T.Color([0x719638, 0x6e8946, 0x508438, 0x849935][kind])
  const point = (p, a, r, h = 0, side = 0) => [
    p[0] + r * cos(a) - side * sin(a),
    p[1] + h,
    p[2] + r * sin(a) + side * cos(a),
  ]
  function leaf(o, a, length, tilt, size, shade) {
    for (let j = 0; j <= 4; j++) {
      const t = j / 4
      for (let k = -1; k <= 1; k++) {
        const y = length * (t * (tilt + 0.78 * (1 - t)) + 0.076 * k * k)
        pos.push(...point(o, a, t * length, y, length * size * k))
        uv.push(0.25 + 0.246 * k, 0.505 + 0.49 * t)
        const b = shade * (0.85 + 0.26 * t)
        colors.push(tint.r * b, tint.g * b, tint.b * b)
        const i = pos.length / 3 - 1
        if (j && k > -1) idx.push(i - 4, i - 3, i - 1, i - 3, i, i - 1)
      }
    }
  }
  const base = central(0)
  let low = base
  for (let i = 0; i < levels; i++) {
    const t = i / (levels - 1)
    const y = (0.236 + 0.764 * t) * height
    const a = i * 2.3999 + kind,
      p = central(y)
    line(body, stem, low, p, 0.008 - 0.004 * t, 5)
    low = p
    const span = (0.114 + 0.035 * sin(2 * i)) * (1 - 0.43 * t)
    const tip = point(p, a, span, 0.048)
    const l = (0.209 - 0.057 * t) * (kind === 0 ? 0.74 : 1)
    line(body, stem, p, tip, 0.0037, 4)
    leaf(tip, a, l, t * 0.44 - 0.32, kind === 0 ? 0.286 : 0.46, 0.76 + 0.54 * t)
    for (const k of [-1, 1]) {
      const elbow = point(p, a, span * 0.57, 0.027)
      leaf(
        elbow,
        a + k * (kind === 3 ? 0.88 : 1.1),
        l * (kind === 3 ? 0.84 : 0.61),
        -0.23,
        0.343,
        0.81 + 0.23 * t,
      )
    }
    if (i === 1 || i === 3 || i === 5) {
      const end = point(p, a + 1.54, 0.137, 0.021)
      line(body, stem, p, end, 0.0037, 4)
      for (let j = 0; j < (kind === 0 ? 4 : 1); j++) {
        const q = point(end, a + j * 2.38, kind === 0 ? 0.035 : 0, -0.029 * j)
        if (!kind) line(fruit, stem, end, q, 0.0027, 4)
        const item = group(fruit, ...q, a)
        item.rotation.z = kind === 3 ? -0.358 : 0.21 * cos(i)
        produce(item, kind)
      }
    }
    if (i === levels - 1 || i === levels - 3) {
      const o = point(p, a + 1.3, 0.083, 0.047)
      line(body, stem, p, o, 0.0034, 4)
      for (let k = 0; k < 5; k++) {
        const angle = k * PI * 0.4
        const petal = ball(
          body,
          kind === 1 ? 0x9273ce : kind === 3 ? 0xffedb2 : 0xf7ce39,
          ...point(o, angle, 0.012),
          0.018,
          0.006,
          0.009,
        )
        petal.rotation.y = -angle
      }
      ball(body, 0xe9ab19, ...o, 0.009)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const stalk = bake(body),
    vegetables = bake(fruit)
  return function at(g) {
    g.add(stalk.clone())
    mesh(g, geo, leaves, 0, 0, 0)
    const yieldMesh = vegetables.clone()
    g.add(yieldMesh)
    return yieldMesh
  }
}

export function nursery() {
  const leaves = new T.MeshLambertMaterial({
    map: gardenAtlas(),
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.417,
  })
  const grass = gardenModel(3, true)
  const plants = []
  // One instanced clump of weeds for every cell. Cutting changes its
  // height instead of revealing a bare seam around the character.
  function weeds(parent, i) {
    const clump = new T.InstancedMesh(grass, leaves, 8)
    const obj = new T.Object3D()
    for (let j = 0; j < 8; j++) {
      const a = j * 2.399 + i,
        r = 0.11 * Math.sqrt(j)
      obj.position.set(r * cos(a), 0.008, r * sin(a))
      obj.scale.set(0.644, 0.36 + 0.111 * sin(j * 73 + i), 0.52)
      obj.rotation.y = a
      obj.updateMatrix()
      clump.setMatrixAt(j, obj.matrix)
    }
    clump.castShadow = clump.receiveShadow = true
    parent.add(clump)
    return clump
  }
  return {
    weeds,
    grow(g, kind) {
      return (plants[kind] ??= plant(kind, leaves))(g)
    },
  }
}
