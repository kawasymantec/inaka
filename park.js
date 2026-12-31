// The three landmarks sit on very different slopes. All geometry is laid out
// in metres relative to its own base, including fixtures and camera solids.
import {
  T,
  pi,
  group,
  place,
  mesh,
  box,
  cyl,
  line,
  sign,
  bake,
  ground,
  photo,
  texture,
  cladding,
} from './engine.js'
import { block, overhang, roadMargin, riverMargin } from './collision.js'
import { nearest } from './terrain.js'
import { registerRoofShade, shadeGround } from './groundShade.js'
import { plantRoom } from './planting.js'
import { registerGardenTree } from './nearTrees.js'
import { readStream } from './riverSurface.js'
import { darkGlass, glassFront } from './reflections.js'
import { pottery } from './ceramics.js'

const { sin, cos, hypot, min, max } = Math
const sides = [-1, 1]
let seed = 197307
const rand = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const beam = 0x47342a,
  iron = 0x302c27
const bark = cladding('m2', 1.17, 2.39, 0x928b81)
const pine = new T.MeshLambertMaterial({ map: bark.map, color: 0xe1c7a8 })
pine.onBeforeCompile = bark.onBeforeCompile
const stone = cladding('m0', 1.97, 1.84, 0x928e82)
const tile = cladding('m1', 1.72, 1.23, 0xa5aaab)
const aged = cladding('land1', 1.39, 1.12, 0xb6b1a1)
const slab = photo('land0', 1, 1, 0x9b9ba0)
slab.side = T.DoubleSide
const plane = new T.PlaneGeometry()

function site(x, z, r = 0) {
  const c = cos(r),
    s = sin(r),
    g = place(x, z, r)
  const at = (u, v) => [x + u * c + v * s, z + v * c - u * s]
  const height = (u, v) => ground(...at(u, v)) - g.position.y
  const solid = (u, v, w, d, h, house = false) =>
    block(...at(u, v), w, d, house, r, h)
  const canopy = (u, v, w, d, low, high) =>
    overhang(...at(u, v), w, d, r, g.position.y + low, g.position.y + high)
  g.userData.tile = [x, z, 121]
  return { g, at, height, solid, canopy }
}
function plank(g, mat, a, b, w, d = w) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b)
  const o = box(
    g,
    mat,
    ...start.clone().lerp(end, 0.5),
    w,
    start.distanceTo(end),
    d,
  )
  o.quaternion.setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    end.sub(start).normalize(),
  )
  return o
}
function face(g, mat, corners, w, d) {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute(corners.flat(), 3),
  )
  const tri = corners.length === 3
  geometry.setAttribute(
    'uv',
    new T.Float32BufferAttribute(
      tri ? [0, 0, w, 0, w * 0.5, d] : [0, 0, w, 0, 0, d, w, d],
      2,
    ),
  )
  geometry.setIndex(tri ? [0, 2, 1] : [0, 2, 1, 2, 3, 1])
  geometry.computeVertexNormals()
  return mesh(g, geometry, mat, 0, 0, 0)
}

// A lime and fireclay skin with an uneven, soot-darkened rim. Using the same
// coordinates for the front and arch prevents stretching across the curves.
function surface(col) {
  const m = new T.MeshLambertMaterial({ map: slab.map, color: col })
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 pointInStone;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        [
          '#include <begin_vertex>',
          'vec4 pos=vec4(position,1.);',
          '#ifdef USE_INSTANCING',
          'pos=instanceMatrix*pos;',
          '#endif',
          'pointInStone=(modelMatrix*pos).xyz;',
        ].join('\n'),
      )
    shader.fragmentShader =
      'varying vec3 pointInStone;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        [
          'vec2 ab=vec2(pointInStone.x+pointInStone.y*.43,pointInStone.z+pointInStone.y*.93);',
          'vec3 coarse=texture2D(map,ab*.49).rgb;',
          'vec3 grain=texture2D(map,ab.yx*1.47).rgb;',
          'diffuseColor.rgb*=.43+1.47*coarse+.65*grain;',
        ].join('\n'),
      )
  }
  return m
}
const clay = surface(0xbdb6a7)
const clayBlocks = [
  surface(0xbcb3a0),
  surface(0xb7af9e),
  surface(0xb0a793),
  surface(0xc7bba3),
]
const fired = surface(0x806a53)
const rock = surface(0x726f65)
const granite = surface(0xb6b5b3)
const char = surface(0x392e29)
const bronze = surface(0x5b493d)

function vault(rise) {
  const shape = new T.Shape()
  shape.moveTo(-0.5, -0.41)
  shape.lineTo(0.5, -0.41)
  shape.lineTo(0.5, 1 - rise)
  shape.bezierCurveTo(
    0.47,
    1 + rise * 0.31,
    -0.47,
    1 + rise * 0.31,
    -0.5,
    1 - rise,
  )
  return new T.ExtrudeGeometry(shape, {
    depth: 1,
    steps: 1,
    curveSegments: 16,
    bevelThickness: 0.017,
    bevelSize: 0.013,
    bevelSegments: 2,
  })
}
const chamber = vault(0.29),
  opening = vault(0.27)
function firebox(g, width, high) {
  const f = group(g, 0, 0, 0.062)
  mesh(f, opening, char, 0, 0, -0.06, width + 0.21, high + 0.11, 0.079)
  mesh(f, opening, 0x181514, 0, 0, 0.023, width, high, 0.064)
  // Hand-set arch stones and worn iron hinges around the closed firing mouth.
  for (let j = 0; j <= 10; j++) {
    const a = ((j - 5) * pi) / 11
    const o = box(
      f,
      j % 3 ? fired : char,
      sin(a) * (0.5 * width + 0.062),
      high - width * 0.5 + cos(a) * (0.5 * width + 0.062),
      0.101,
      0.147,
      0.171,
      0.124,
    )
    o.rotation.z = -a
  }
  const n = Math.ceil((high - width * 0.5) / 0.155)
  for (let s of sides)
    for (let j = 0; j < n; j++) {
      box(
        f,
        j % 4 ? fired : char,
        s * (width * 0.5 + 0.063),
        high - width * 0.5 - 0.155 * (j + 0.5),
        0.102,
        0.144,
        0.148,
        0.134,
      )
    }
  box(f, bronze, 0, 0.379, 0.11, width - 0.069, 0.865, 0.046)
  for (let y of [0.243, 0.671]) {
    box(f, iron, 0, y, 0.151, width - 0.095, 0.047, 0.03)
    for (let s of sides)
      cyl(
        f,
        0x866e4f,
        s * width * 0.31,
        y,
        0.175,
        0.017,
        0.024,
        0.017,
        7,
      ).rotation.x = pi / 2
  }
  line(f, iron, [-width * 0.2, 0.451, 0.19], [width * 0.3, 0.451, 0.19], 0.019)
  box(f, aged, 0, -0.176, 0.15, width + 0.285, 0.462, 0.51)
}
// The footpaths and the floor beneath the shelter follow the same elevation
// sampler as the character's feet. A narrow dark edge marks the paving joints.
const paving = shadeGround(photo('land1', 1, 1, 0xc3c2b2))
const sand = shadeGround(
  new T.MeshLambertMaterial({ map: slab.map, color: 0xf7e8ca }),
)
paving.vertexColors = sand.vertexColors = true
function path(g, localHeight, pathPoints, width, mat = paving) {
  const curve = new T.CatmullRomCurve3(
    pathPoints.map(([x, z]) => new T.Vector3(x, 0, z)),
  )
  const vertices = [],
    uv = [],
    indices = [],
    colors = []
  const length = curve.getLength(),
    sections = Math.ceil(length / 0.24),
    across = Math.ceil(width / 0.22)
  for (let i = 0; i <= sections; i++) {
    const t = i / sections
    const { x, z } = curve.getPointAt(t)
    const f = curve.getTangentAt(t)
    const variation = mat === paving ? 0 : sin(i * 0.398) * 0.071
    for (let j = 0; j <= across; j++) {
      const u = (j / across - 0.5) * (width + variation)
      const dx = x + f.z * u,
        dz = z - f.x * u
      const edge = min(j, across - j)
      const shade =
        (edge === 0 ? 0.492 : edge === 1 ? 0.83 : 0.907) + rand() * 0.165
      colors.push(shade, shade * 0.993, shade * 0.965)
      const k = vertices.length / 3
      vertices.push(
        dx,
        localHeight(dx, dz) + (mat === paving ? 0.023 : 0.016),
        dz,
      )
      uv.push((u + width / 2) * 0.722, length * t * 0.722)
      if (j && i)
        indices.push(
          k - across - 2,
          k - 1,
          k - across - 1,
          k - across - 1,
          k - 1,
          k,
        )
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(g, geo, mat, 0, 0, 0).castShadow = false
}
// Blunt the rock corners and vary the fracture planes without opening any
// seams between faces of the low-poly stone.
const cobble = new T.DodecahedronGeometry(1, 0)
const corners = cobble.attributes.position
for (let i = 0; i < corners.count; i++) {
  const x = corners.getX(i),
    y = corners.getY(i),
    z = corners.getZ(i)
  const r = 1 + 0.13 * sin(23 * x - 9 * y + 12 * z)
  corners.setXYZ(
    i,
    x * r + 0.105 * z,
    y * r - 0.121 * x + 0.035 * z,
    z * r - 0.072 * x,
  )
}
cobble.computeVertexNormals()
const cn = cobble.attributes.normal
for (let i = 0; i < cn.count; i++) {
  const n = new T.Vector3().fromBufferAttribute(cn, i)
  const v = new T.Vector3().fromBufferAttribute(corners, i)
  cn.setXYZ(i, ...n.lerp(v, 0.443).normalize())
}
const bedStones = [],
  parkTufts = []
function columnStone(g, x, y, z, w, h, d, mat = rock) {
  const b = mesh(g, cobble, mat, x, y, z, w * 0.546, h * 0.609, d * 0.617)
  b.rotation.set(
    (rand() - 0.5) * 0.29,
    (rand() - 0.5) * 0.35,
    (rand() - 0.5) * 0.207,
  )
  if (g.userData.tile) {
    const p = b.getWorldPosition(new T.Vector3())
    bedStones.push([p.x, p.z, max(w * 0.64, d * 0.71)])
  }
  return b
}
function flankingWall(s, points, h = 0.62) {
  const { g, height } = s
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [X, Z] = points[i]
    const length = hypot(X - x, Z - z),
      a = Math.atan2(x - X, z - Z)
    const sections = Math.ceil(length / 0.474),
      w = length / sections
    const p = group(g, x, 0, z, a)
    const at = (v) => height(x - v * sin(a), z - v * cos(a))
    for (let j = 0; j < sections; j++) {
      const t = (j + 0.5) * w,
        base = at(t)
      // Align the core with the coping. An upright core can poke through
      // each downhill edge where the kiln slope reaches a 1 in 2 grade.
      const dh = at(t + w / 2) - at(t - w / 2)
      const tilt = Math.atan2(dh, w),
        span = hypot(w, dh),
        half = (h + 0.374) * 0.5
      box(
        p,
        stone,
        0,
        base + h - 0.066 - half * cos(tilt),
        -t - half * sin(tilt),
        0.328,
        half * 2,
        span + 0.058,
      ).rotation.x = tilt
      for (let l = 0; l < 3; l++) {
        const z = -t + w * (l % 2) * 0.27
        columnStone(
          p,
          0,
          at(-z) + ((l + 0.106) * h) / 3,
          z,
          w + 0.081,
          h / 2.83,
          w * 1.125,
          l === 1 && j % 4 === 0 ? clayBlocks[2] : rock,
        )
      }
      box(
        p,
        rock,
        0,
        base + h - 0.029,
        -t,
        0.45,
        0.087,
        span + 0.006,
      ).rotation.x = tilt
    }
    const c = p.localToWorld(new T.Vector3(0, 0, -length * 0.5))
    // Mark both visible faces as one continuous, rotated low wall.
    block(c.x, c.z, 0.415, length, false, a + g.rotation.y, h + 0.12)
  }
}
function climbingKiln() {
  // The fall line at this point runs east-southeast. The kiln is stepped
  // uphill, with every chamber sunk into the surveyed terrain individually.
  const slope = site(4.3, 232.35, 1.16)
  const { g, height, solid, canopy } = slope
  path(
    g,
    height,
    [
      [0, -12.28],
      [0, 2.45],
    ],
    6.41,
    sand,
  )
  path(
    g,
    height,
    [
      [0, 2.4],
      [-1.36, 5.28],
    ],
    2.11,
  )
  flankingWall(
    slope,
    [
      [-3.24, -11.87],
      [-3.24, -2.37],
      [-3.24, 1.64],
      [-4.78, 1.64],
    ],
    0.58,
  )
  flankingWall(
    slope,
    [
      [3.24, -11.87],
      [3.24, -2.37],
      [3.24, 1.71],
      [6.8, 1.71],
    ],
    0.48,
  )
  const chambers = [2.48, 1.94, 1.97, 2.02, 2.07]
  let up = 0
  for (let j = 0; j < chambers.length; j++) {
    const d = chambers[j],
      w = j ? 3.07 + 0.13 * j : 1.97
    const y = height(0, -up)
    const h = j ? 2.05 : 1.67
    const room = group(g, 0, y, -up)
    mesh(room, chamber, clay, 0, 0, -d, w, h, d)
    solid(0, -up - d * 0.5, w + 0.06, d + 0.02, h - 0.22, true)
    for (let row = 0; row < 6; row++) {
      const count = Math.ceil(w / 0.51) + (row % 2)
      const width = w / count
      for (let k = 0; k < count; k++) {
        const y = (row + 0.5) * 0.231
        const x = ((k + 0.5) / count - 0.5) * w
        if (
          j === 0 &&
          ((Math.abs(x) < 0.506 && y < 1.142) ||
            (Math.abs(x) > 0.69 && y > 1.15))
        )
          continue
        const mat = clayBlocks[Math.floor(rand() * 4)]
        box(
          room,
          mat,
          x,
          y,
          0.027,
          width - 0.008,
          0.227,
          0.039 + rand() * 0.03,
        ).rotation.z = (rand() - 0.5) * 0.019
      }
      for (const side of sides) {
        const n = 4 + (row % 2)
        for (let k = 0; k < n; k++) {
          const x = (w * 0.5 + 0.041) * side
          const z = (-d * (k + 0.5)) / n
          const mat = clayBlocks[Math.floor(rand() * 4)]
          box(
            room,
            mat,
            x,
            (row + 0.5) * 0.225,
            z,
            0.064 + rand() * 0.037,
            0.218,
            d / n - 0.013,
          ).rotation.x = (rand() - 0.5) * 0.018
        }
      }
    }
    if (!j) {
      firebox(room, 0.77, 1.17)
      box(room, iron, 0.701, 1.025, 0.069, 0.29, 0.21, 0.077)
      sign(
        room,
        '登り窯',
        0.701,
        1.025,
        0.112,
        0.254,
        0.18,
        '#233753',
        '#ebe8dc',
        false,
      )
    } else {
      for (const s of sides) {
        const z = -up - d * 0.44
        const hatch = group(
          g,
          s * (w / 2 + 0.012),
          height(s * w * 0.5, z),
          z,
          (s * pi) / 2,
        )
        firebox(hatch, 0.592, 1.069)
        // Burn marks round the flues on the exposed joint of each vault.
        mesh(
          room,
          opening,
          char,
          s * (w * 0.31),
          1.386,
          0.059,
          0.243,
          0.351,
          0.048,
        )
        mesh(
          room,
          opening,
          0x211d1b,
          s * (w * 0.31),
          1.389,
          0.108,
          0.154,
          0.253,
          0.043,
        )
      }
    }
    if (j > 0)
      for (let s of sides) {
        for (let k = 0; k < 5; k++) {
          const x = s * (w * 0.5 + 0.031)
          const z = -up - ((k + 0.5) * d) / 5
          const b = box(
            g,
            k % 3 ? clay : clayBlocks[2],
            x,
            y + 1.369 + j * 0.056,
            z,
            0.127,
            0.163,
            d / 5 - 0.013,
          )
          b.rotation.x = (rand() - 0.5) * 0.037
        }
      }
    up += d
  }
  const flue = height(0, -up)
  box(g, clay, 0, flue + 1, -up - 0.27, 1.08, 3.6, 0.986)
  for (let i = 0; i < 3; i++)
    box(
      g,
      i === 1 ? char : fired,
      0,
      flue + 2.63 + 0.084 * i,
      -up - 0.27,
      1.15,
      0.083,
      1.05,
    )
  solid(0, -up - 0.27, 1.08, 1.04, 2.92)
  const ridge = (z) => 4.062 - 0.541 * z
  const truss = (z) => ridge(z) - 0.88
  const z0 = -up - 1.82,
    z1 = 2.27
  const eaves = 3.47
  const posts = [1.37, -1.06, -3.61, -6.04, -8.63, -11.27]
  for (let s of sides) {
    const x = s * eaves
    const edge = (z) => [x, ridge(z) - 1.03, z]
    const apex = (z) => [0, ridge(z), z]
    face(g, slab, [apex(z0), edge(z0), apex(z1), edge(z1)], 3.67, 16.01)
    plank(g, bark, edge(z0), edge(z1), 0.166, 0.171)
    plank(
      g,
      beam,
      [s * 2.8, truss(z0) - 0.081, z0],
      [s * 2.8, truss(z1) - 0.081, z1],
      0.159,
    )
    for (let j = 0; j <= 30; j++) {
      const z = z0 + ((z1 - z0) * j) / 30
      plank(
        g,
        beam,
        [0, ridge(z) - 0.111, z],
        [x, ridge(z) - 1.13, z],
        0.087,
        0.083,
      )
    }
    for (let u = 0.56; u < 3.3; u += 0.57) {
      const rail = (z) => [u * s, ridge(z) - u * 0.297 - 0.06, z]
      plank(g, beam, rail(z0), rail(z1), 0.077, 0.068)
    }
    for (let z of posts) {
      const x = s * 2.8
      const base = height(x, z),
        h = truss(z) - base
      cyl(g, bark, x, base + h * 0.5, z, 0.099, h, 0.119)
      cyl(g, granite, x, base - 0.023, z, 0.163, 0.363, 0.173, 8)
      for (let y of [0.177, 0.274, h - 0.46])
        cyl(g, iron, x, base + y, z, 0.128, 0.057, 0.128)
      line(
        g,
        beam,
        [x, truss(z) - 0.79, z],
        [x - s * 0.72, truss(z) - 0.197, z],
        0.072,
        9,
      )
      line(
        g,
        beam,
        [x, truss(z) - 0.68, z],
        [x, truss(z - 0.62) - 0.13, z - 0.62],
        0.071,
        9,
      )
      solid(x, z, 0.291, 0.291, h)
    }
  }
  for (let z of posts) {
    box(g, pine, 0, truss(z) - 0.154, z, 5.92, 0.212, 0.164)
    box(g, beam, 0, truss(z) + 0.32, z, 0.133, 0.86, 0.147)
    for (const s of sides)
      line(
        g,
        beam,
        [s * 1.224, truss(z) - 0.09, z],
        [0, ridge(z) - 0.151, z],
        0.057,
      )
  }
  plank(g, iron, [0, ridge(z0), z0], [0, ridge(z1), z1], 0.194, 0.183)
  for (let z = z0 + 0.35; z < z1 + 0.35; z += 0.7)
    canopy(0, z, eaves * 2, 0.701, ridge(z) - 1.363, ridge(z) + 0.312)

  // The camera volumes above are narrower than a shadow texel. Follow the
  // uphill run in five spans, each with its ridge along the local Z axis.
  const span = (z1 - z0) / 5
  for (let i = 0; i < 5; i++) {
    const z = z0 + (i + 0.5) * span
    const y = g.position.y + ridge(z)
    registerRoofShade(
      ...slope.at(0, z),
      span,
      eaves * 2,
      g.rotation.y + pi / 2,
      y - 1.363,
      y + 0.312,
    )
  }

  // Woven straw rope along the entrance, with individual folded paper strips.
  function point(i) {
    return [5.59 * (i - 0.5), truss(1.39) - 0.534 - 0.24 * sin(i * pi), 1.446]
  }
  for (let j = 0; j < 20; j++) {
    line(g, 0xa38e5f, point(j / 20), point((j + 1) / 20), 0.014, 5)
    if (j % 4 === 2) {
      const [x, y, z] = point(j / 20)
      for (let k = 0; k < 3; k++)
        box(
          g,
          0xe9e6d8,
          x + 0.031 * (k % 2),
          y - 0.023 - k * 0.058,
          z,
          0.054,
          0.082,
          0.009,
        ).rotation.z = k % 2 ? -0.54 : 0.54
    }
  }
  const woodpile = group(g, -2.38, height(-2.38, -0.7) + 0.067, -0.4)
  box(woodpile, stone, 0, -0.328, 0, 0.806, 0.604, 0.902)
  for (let s of sides)
    box(woodpile, beam, s * 0.277, -0.049, 0, 0.106, 0.102, 0.91)
  for (let j = 0; j < 4; j++)
    for (let i = j % 2; i < 6; i++) {
      const x = (i - (j % 2 ? 3 : 2.5)) * 0.113,
        y = 0.054 + j * 0.096
      const l = 0.64 + rand() * 0.24
      line(
        woodpile,
        i % 3 ? beam : 0x594338,
        [x, y, -l * 0.5],
        [x, y, l * 0.5],
        0.061,
        8,
      )
      cyl(
        woodpile,
        i % 2 ? 0xb89164 : 0xac845b,
        x,
        y,
        l * 0.5,
        0.051,
        0.017,
        0.051,
        8,
      ).rotation.x = pi / 2
    }
  solid(-2.38, -0.4, 0.768, 0.769, 0.41)
  bake(g)
}

// A glazed column and engraved granite lintel echo the little gate of
// Nabeshima Hanyo Park. The sign faces walkers approaching from the river.
function gate() {
  const { g, height, solid } = site(10.33, 257.64, 0.756)
  const base = max(height(-0.66, 0), height(0.55, 0))
  box(g, granite, 0.591, base + 0.696, 0, 0.408, 2.24, 0.391)
  box(g, granite, -0.24, base + 1.154, 0, 1.345, 0.274, 0.362)
  const celadon = new T.MeshPhongMaterial({
    color: 0x5c9b91,
    shininess: 71,
    specular: 0x748d89,
  })
  cyl(g, celadon, -0.67, base + 0.58, 0, 0.206, 0.92, 0.206, 24)
  cyl(g, granite, -0.67, base - 0.076, 0, 0.213, 0.463, 0.213, 24)
  for (let y of [0.154, 0.985]) {
    cyl(g, 0xe4dfd1, -0.67, base + y, 0, 0.208, 0.096, 0.208, 24)
    for (let s of sides)
      cyl(g, 0x21436a, -0.67, base + y + s * 0.03, 0, 0.209, 0.016, 0.209, 24)
  }
  sign(
    g,
    '鍋島藩窯公園',
    0.594,
    base + 1.241,
    0.197,
    0.278,
    1.045,
    '#ddd9cd',
    '#203858',
  )
  solid(0.591, 0, 0.412, 0.411, 1.89)
  solid(-0.679, 0, 0.416, 0.416, 1.39)
  solid(-0.086, 0, 0.995, 0.341, 1.35)
  bake(g)
}
function restShelter(chimes) {
  const { g, solid, canopy, height } = site(14.117, 251.458, 0.804)
  path(
    g,
    height,
    [
      [0, -1.64],
      [0, 1.84],
    ],
    4.36,
  )
  for (let x of [-1.81, 1.81])
    for (let z of [-1.277, 1.277]) {
      const floor = height(x, z)
      cyl(g, bark, x, (2.558 + floor) * 0.5, z, 0.122, 2.558 - floor, 0.133)
      cyl(g, granite, x, floor - 0.028, z, 0.158, 0.44, 0.163, 12)
      solid(x, z, 0.28, 0.28, 2.59 - floor)
    }
  const y = height(0, -1.146)
  box(g, stone, 0, y - 0.196, -1.277, 3.724, 0.487, 0.19)
  box(g, pine, 0, y + 0.82, -1.277, 3.724, 1.762, 0.13)
  box(g, 0xd5c3a6, 0, y + 0.99, -1.277, 3.51, 1.397, 0.142)
  for (let dy of [0.24, 1.53]) box(g, beam, 0, y + dy, -1.2, 3.65, 0.096, 0.125)
  for (let x of [-1.69, -0.571, 0.571, 1.69])
    box(g, beam, x, y + 0.99, -1.199, 0.085, 1.42, 0.126)
  for (let j = 0; j < 4; j++)
    box(g, pine, 0, y + 0.327, -1.065 + j * 0.14, 3.62, 0.074, 0.131)
  box(g, bark, 0, y + 0.783, -1.037, 0.996, 0.083, 0.318)
  pottery(g, 0, y + 0.827, -1.012, 'plate', 0.619, 1)
  for (let x of [-1.483, 0, 1.483])
    box(g, beam, x, y + 0.024, -0.886, 0.165, 0.561, 0.478)
  solid(0, -1.01, 3.58, 0.77, 1.95)
  // Hipped roof, board ends and ridge battens above a shaded bench.
  const span = 2.361,
    d = 1.81,
    low = 2.44,
    high = 3.379
  const pt = (x, z) => [x * span, low, z * d]
  const apex = (x) => [x * 0.552, high, 0]
  for (let s of sides) {
    face(g, slab, [pt(-1, s), pt(1, s), apex(-1), apex(1)], 4.68, 1.86)
    face(g, slab, [pt(s, -1), pt(s, 1), apex(s)], 3.62, 1.86)
    plank(g, beam, pt(-1, s), pt(1, s), 0.151)
    plank(g, beam, pt(s, -1), pt(s, 1), 0.151)
    for (let k of sides) plank(g, iron, pt(s, k), apex(s), 0.133)
    box(g, bark, 0, 2.487, s * 1.277, 4.251, 0.176, 0.142)
    box(g, bark, s * 1.81, 2.487, 0, 0.145, 0.177, 3.33)
    for (let j = -4; j <= 4; j++)
      plank(g, beam, [j * 0.507, 2.361, s * 1.78], [j * 0.112, 3.278, 0], 0.079)
  }
  plank(g, iron, apex(-1), apex(1), 0.175)
  canopy(0, 0, 4.71, 3.618, 2.26, 3.49)
  bake(g)
  chimes(g, 6, 2.26, 2.38, 1.405)
}
const parkLane = [
  [5.256, 10.918],
  [4.926, 7.24],
  [1.19, 1.29],
  [0, 0],
  [-1.49, -2.63],
  [-3.18, -7.78],
  [-7.98, -13.39],
]
function parkPaths(chimes) {
  const s = site(13, 258)
  const { g, height } = s
  path(g, height, parkLane, 1.63)
  path(
    g,
    height,
    [
      [-3.18, -7.78],
      [-1.115, -5.61],
      [2.92, -5.01],
    ],
    1.19,
  )
  flankingWall(
    s,
    [
      [-2.482, -1.685],
      [-3.696, -4.627],
      [-4.221, -7.161],
      [-7.63, -11.062],
    ],
    0.525,
  )
  flankingWall(
    s,
    [
      [4.51, 3.921],
      [2.081, -0.165],
      [0.972, -2.621],
      [0.82, -3.895],
    ],
    0.495,
  )
  gate()
  restShelter(chimes)
  const guide = site(9.81, 238.11, 0.196)
  cyl(guide.g, bark, 0, 0.788, 0, 0.084, 2.186, 0.089)
  box(guide.g, pine, 0, 1.627, 0.066, 1.18, 0.293, 0.096)
  sign(
    guide.g,
    '登り窯　↑',
    0,
    1.625,
    0.118,
    1.121,
    0.246,
    '#4c392c',
    '#f0e7d0',
    false,
  )
  guide.solid(0, 0, 0.16, 0.16, 1.91)
  bake(guide.g)
}

// Near the paths the player can walk underneath individual maple branches.
// Bend and rotate small sprays of leaves to maintain a canopy from below.
function leaves() {
  const map = texture(384, 288, (ctx, w, h) => {
    for (let j = 0; j < 75; j++) {
      const theta = rand() * pi * 2,
        q = Math.sqrt(rand())
      const x = w * 0.5 + cos(theta) * q * w * 0.367,
        y = h * 0.491 + sin(theta) * q * h * 0.345
      ctx.beginPath()
      ctx.moveTo(w * 0.5, h * 0.627)
      ctx.quadraticCurveTo(x * 0.745 + w * 0.103, h * 0.618, x, y)
      ctx.lineWidth = 2.45 - q * 1.76
      ctx.strokeStyle = '#483b21'
      ctx.stroke()
      for (let k = 0; k < 32; k++) {
        const xx = x + (rand() - 0.5) * 64,
          yy = y + (rand() - 0.5) * 52
        const a = theta + (rand() - 0.5) * 3.7
        const light = 21 + 22 * (1 - yy / h) + rand() * 16
        ctx.fillStyle = 'hsl(' + (74 + rand() * 29) + ',55%,' + light + '%)'
        ctx.beginPath()
        ctx.ellipse(xx, yy, 2.1 + rand() * 2, 4 + rand() * 4.5, a, 0, pi * 2)
        ctx.fill()
      }
    }
  })
  return new T.MeshLambertMaterial({
    map,
    color: 0xbbc9a8,
    alphaTest: 0.498,
    side: T.DoubleSide,
  })
}
const foliage = leaves()
const canopyLeaves = new T.PlaneGeometry(1, 1, 5, 3)
const loc = canopyLeaves.attributes.position
for (let i = 0; i < loc.count; i++)
  loc.setZ(i, 0.17 * cos(loc.getX(i) * 6.4) - 0.137 * cos(loc.getY(i) * 4.4))
canopyLeaves.computeVertexNormals()
function maple(x, z, h, roadEdge = -Infinity) {
  const { g, solid, height } = site(x, z, rand() * pi)
  const r = h * 0.0249
  // At the mill the two riverside maples are cut back on their west side.
  // Bend the whole branch towards the water, retaining the broad river canopy
  // but leaving a clear view down the lane from above the bed of the pickup.
  const c = cos(g.rotation.y),
    s = sin(g.rotation.y)
  function prune(p) {
    const intoRoad = roadEdge - (x + c * p[0] + s * p[2])
    const inset = max(0, intoRoad + 0.97) * 0.77
    p[0] += inset * c
    p[2] += inset * s
    return 1 - min(0.35, inset * 0.23)
  }
  solid(0, 0, r * 1.77, r * 1.77, 2.63)
  cyl(g, bark, 0, h * 0.209, 0, r * 0.68, h * 0.487, r, 9)
  for (let j = 0; j < 6; j++) {
    const a = (pi * j) / 3 + 0.3 * rand(),
      u = cos(a) * r * 2.14,
      v = sin(a) * r * 2.14
    line(g, bark, [0, 0.249, 0], [u, height(u, v) - 0.045, v], 0.49 * r, 7)
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.41
    const length = h * (0.48 - i * 0.029) * (0.91 + rand() * 0.153)
    const end = [
      length * cos(a),
      (0.474 + i * 0.05 + rand() * 0.075) * h,
      length * sin(a),
    ]
    prune(end)
    const fork = [end[0] * 0.337, h * (0.317 + i * 0.038), end[2] * 0.421]
    end[1] = max(end[1], height(end[0], end[2]) + 4.7)
    fork[1] = max(fork[1], height(fork[0], fork[2]) + 3.82)
    line(g, bark, [0, h * 0.366, 0], fork, r * (0.53 - 0.014 * i), 7)
    const elbow = [
      fork[0] * 0.43 + end[0] * 0.57 + sin(i) * 0.218,
      fork[1] * 0.57 + end[1] * 0.43 + 0.203,
      fork[2] * 0.44 + end[2] * 0.56 - cos(i) * 0.191,
    ]
    line(g, bark, fork, elbow, r * 0.41, 7)
    line(g, bark, elbow, end, r * 0.302, 6)
    for (let s of sides) {
      const u = end[0] + s * h * 0.177 * sin(a),
        v = end[2] - s * h * 0.163 * cos(a)
      const b = [u, end[1] - 0.281 + rand() * 0.542, v]
      const trim = prune(b)
      b[1] = max(b[1], height(b[0], b[2]) + 5.226)
      line(g, bark, end, b, r * 0.139, 5)
      const size = h * (0.376 + rand() * 0.123) * trim
      for (let j = 0; j < 2; j++) {
        const l = mesh(g, canopyLeaves, foliage, ...b, size, size * 0.576, 1)
        l.rotation.set(
          -0.548 - j * 0.672 + rand() * 0.34,
          a + j * 1.62,
          0.39 * (rand() - 0.5),
          'YXZ',
        )
      }
    }
  }
}
function tuft(g, mat, x, z, w, h) {
  const yaw = rand() * pi,
    lean = [0.12 * (rand() - 0.5), 0.12 * (rand() - 0.5)]
  const c = cos(g.rotation.y),
    s = sin(g.rotation.y)
  const X = g.position.x + c * x + s * z,
    Z = g.position.z - s * x + c * z
  const fit = T.MathUtils.clamp(
    (plantRoom(X, Z) - 0.038) / (0.5 * w + 0.031 * h),
    0,
    1,
  )
  if (fit >= 0.25)
    parkTufts.push({ mat, g, X, Z, w: w * fit, h: h * fit, c, s, yaw, lean })
}
// Finish after the boulders on both banks are known. The original placement
// sequence is retained, including the random draws for hidden beds. Move each
// pair together, so its near stems and distant foliage share the same soil.
function settleTufts() {
  const roots = []
  for (const { mat, g, X, Z, w, h, c, s, yaw, lean } of parkTufts) {
    for (let k = 0; k < 54; k++) {
      const distance = 0.117 * Math.sqrt(k)
      const a = yaw + k * 2.39996
      const u = distance * cos(a),
        v = distance * sin(a)
      const x = X + u,
        z = Z + v
      if (
        bedStones.some(
          ([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < (r + 0.189 * w) ** 2,
        ) ||
        roots.some(
          ([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < (0.243 * (r + w)) ** 2,
        ) ||
        plantRoom(x, z) < 0.5 * w + 0.031 * h + 0.037 ||
        roadMargin(x, z) > -0.422 ||
        nearest(x - 13, z - 258, parkLane) < 1.22
      )
        continue
      const dx = x - g.position.x,
        dz = z - g.position.z
      const y = ground(x, z) - g.position.y + 0.441 * h
      for (let i = 0; i < 2; i++) {
        const plant = mesh(
          g,
          plane,
          mat,
          c * dx - s * dz,
          y,
          s * dx + c * dz,
          w,
          h,
          1,
        )
        plant.rotation.y = yaw + i * pi * 0.5
        plant.rotation.z = lean[i]
      }
      roots.push([x, z, w])
      break
    }
  }
  parkTufts.length = bedStones.length = 0
}
// Replace just these two close tree cards behind the kiln with full trunks
// and separate branches that also read correctly from the uphill footpath.
const kilnTrees = [
  [-9, 234, 10],
  [-12, 239, 9],
]
export function isParkTree(x, z) {
  return kilnTrees.some(([u, v]) => x === u && z === v)
}
function parkPlants(treeM, shrub) {
  for (const [x, z, h, edge] of [
    [5.12, 260.02, 7.5],
    [16.77, 255.31, 6.73],
    [12.13, 246.31, 8.4],
    [0.89, 246.79, 9.27],
    [-1.29, 238.614, 8.23],
    [10.94, 231.936, 8.379],
    [6.374, 224.542, 8.91],
    [24.75, 217.57, 7.92],
    [45.415, 181.56, 7.85, 43.05],
    [42.74, 196.48, 7.482, 42.03],
  ])
    maple(x, z, h, edge)
  for (let j = 0; j < 85; j++) {
    const x = -27 + rand() * 51,
      z = 195 + rand() * 73
    if (
      roadMargin(x, z) > -2.05 ||
      (x > 18 && z > 212) ||
      (x > 6 && z > 221) ||
      (x > -14 && z > 218 && z < 260)
    )
      continue
    const h = 7 + rand() * 8
    const g = place(x, z, rand() * pi)
    const cedar = j % 3 !== 0
    registerGardenTree(x, z, h * 0.892, g.rotation.y, cedar ? 7 : 6)
    for (let k = 0; k < 2; k++)
      mesh(
        g,
        plane,
        treeM[cedar ? 1 : 0],
        0,
        h * 0.374,
        0,
        h * 1.055,
        h,
        1,
      ).rotation.y = (k * pi) / 2
    block(x, z, 0.318, 0.318, false, 0, 1.94)
  }
  const beds = [
    [9.571, 256.97, 1.114],
    [9.32, 254.957, 2.987],
    [7.686, 250.459, 1.555],
    [12.024, 249.54, 1.89],
    [16.943, 255.545, 1.449],
    [17.283, 258.033, 1.226],
    [-1.242, 235.998, 1.9],
    [1.745, 235.745, 1.658],
    [3.708, 236.919, 1.011],
    [3.967, 227.651, 1.62],
    [6.942, 228.37, 1.502],
    [10.975, 232.941, 1.11],
    [1.235, 242.957, 1.357],
    [17.894, 261.811, 1.07],
    [26.33, 220.77, 1.86],
    [44.561, 190.442, 1.366],
    [50.116, 190.485, 1.17],
    [42.427, 187.314, 1.359],
  ]
  for (const [x, z, w] of beds) {
    const { g, height } = site(x, z)
    if (z > 188 && z < 191) tuft(g, shrub[0], 0, 0, w * 0.973, w * 0.713)
    for (let j = 0; j < 10; j++) {
      let a = rand() * pi * 2,
        t = rand() * w,
        u = t * sin(a),
        v = t * cos(a),
        y = height(u, v)
      if (
        roadMargin(x + u, z + v) > -0.48 ||
        nearest(x + u - 13, z + v - 258, parkLane) < 1.22
      )
        continue
      if (j < 6)
        columnStone(g, u, y - 0.011, v, 0.39 + rand() * 0.47, 0.282, 0.459)
      const size = (0.32 + rand() * 0.68) * max(0.81, w * 0.681)
      tuft(g, shrub[j % 3 ? 2 : 0], u, v, size, size * (j % 3 ? 0.65 : 0.868))
    }
  }
}

function millHouse(chimes) {
  const { g, solid, height, canopy } = site(47.5, 187)
  g.position.y = ground(47.5, 189.61)
  const w = 5.42,
    d = 4.93,
    f = d * 0.5,
    h = 2.896,
    apex = h + 1.143
  path(
    g,
    height,
    [
      [0, f + 0.016],
      [0.106, 6.16],
    ],
    1.59,
  )
  box(g, stone, 0, -0.364, 0, w + 0.184, 1.357, d + 0.183)
  box(g, pine, 0, (h + 0.242) * 0.5, 0, w, h - 0.241, d)
  box(g, bark, 0, 0.324, 0, w + 0.094, 0.128, d + 0.098)
  // Open gables with slatted vents, deep rafters and tile courses.
  for (let s of sides) {
    let side = group(g, w * 0.5 * s, 0, 0, s * pi * 0.5)
    const gable = new T.Shape()
    gable.moveTo(-f, h - 0.089)
    gable.lineTo(0, apex - 0.085)
    gable.lineTo(f, h - 0.089)
    const geo = new T.ExtrudeGeometry(gable, {
      depth: 0.09,
      bevelEnabled: false,
    })
    mesh(side, geo, bark, 0, 0, -0.083)
    box(side, 0x231d18, 0, h + 0.267, 0.033, 1.358, 0.528, 0.039)
    for (let i = -6; i <= 6; i++)
      box(side, beam, i * 0.104, h + 0.271, 0.086, 0.049, 0.6, 0.073)
    for (let k of sides) {
      plank(
        side,
        beam,
        [0, apex - 0.162, 0.091],
        [k * f, h - 0.137, 0.091],
        0.119,
      )
      box(side, beam, k * (f - 0.054), 1.608, 0.021, 0.168, 2.81, 0.195)
    }
    const roof = group(g, 0, apex, 0, s < 0 ? pi : 0)
    const length = f + 0.693,
      rise = 1.31,
      angle = Math.atan2(rise, length)
    box(
      roof,
      tile,
      0,
      -rise * 0.5,
      length * 0.5,
      w + 1.26,
      0.154,
      hypot(length, rise),
    ).rotation.x = angle
    box(
      roof,
      beam,
      0,
      -rise * 0.5 - 0.123,
      length * 0.5,
      w + 1.18,
      0.123,
      hypot(length, rise),
    ).rotation.x = angle
    box(roof, 0x3d3d3d, 0, -rise - 0.16, length, w + 1.23, 0.089, 0.131)
    for (let i = -7; i <= 7; i++)
      box(
        roof,
        beam,
        i * 0.423,
        -rise - 0.164,
        length - 0.42,
        0.092,
        0.129,
        0.893,
      ).rotation.x = angle
    box(g, bark, 0, h - 0.08, s * f, w + 0.34, 0.189, 0.183)
    if (s === 1)
      for (let y of [0, 0.082, 0.159])
        box(
          g,
          0x46484d,
          0,
          apex + 0.079 + y,
          0,
          w + 1.287 + y,
          0.092,
          0.338 - y * 0.91,
        )
  }
  solid(0, 0, w + 0.12, d + 0.151, 4.08, true)
  canopy(0, 0, w + 1.29, d + 1.44, 2.396, apex + 0.34)

  // A recessed doorway flanked by two glazed, barred windows.
  glassFront(47.5, g.position.y + 1.583, 187 + f + 0.104, 0, w)
  for (let s of sides) {
    box(g, beam, s * 2.521, 1.57, f + 0.013, 0.146, 2.611, 0.185)
    box(g, bark, s * 1.61, 1.633, f + 0.057, 1.423, 1.497, 0.176)
    box(g, darkGlass, s * 1.61, 1.632, f + 0.163, 1.278, 1.291, 0.041)
    for (let i = -3; i <= 3; i++)
      box(g, beam, s * 1.61 + i * 0.169, 1.636, f + 0.211, 0.037, 1.327, 0.061)
    box(g, pine, s * 1.61, 0.93, f + 0.153, 1.548, 0.076, 0.358)
    for (let i = -4; i <= 4; i++)
      box(g, beam, s * 1.61 + i * 0.133, 0.646, f + 0.026, 0.039, 0.561, 0.081)
    cyl(g, iron, s * 2.652, 1.313, f + 0.213, 0.041, 2.83)
    line(
      g,
      iron,
      [s * 2.652, h - 0.179, f + 0.207],
      [s * 2.652, h - 0.152, f + 0.707],
      0.044,
    )
  }
  box(g, 0x211d19, 0, 1.239, f + 0.075, 1.443, 2.28, 0.15)
  for (let i = -5; i <= 5; i++)
    box(g, bark, i * 0.121, 1.226, f + 0.153, 0.087, 2.285, 0.066)
  for (let i of [1.753, 0.795, 0.241])
    box(g, beam, 0, i, f + 0.193, 1.335, 0.067, 0.083)
  cyl(g, 0x978473, 0.51, 1.066, f + 0.252, 0.021, 0.288)
  box(g, aged, 0, -0.176, f + 0.23, 1.574, 0.634, 0.445)
  solid(0, f + 0.153, 1.448, 0.248, 0.306)
  box(g, bark, -2.403, 1.68, f + 0.275, 0.388, 1.477, 0.108)
  sign(
    g,
    '水車小屋',
    -2.403,
    1.68,
    f + 0.337,
    0.322,
    1.39,
    '#503620',
    '#f3e9d5',
  )
  bake(g)
  chimes(g, 5, 2.767, 2.569, f + 0.628)
}
const axleHeight = 1.943
const paddleRadius = 2.114
const bladeCount = 36
// The same angle drives the wheel and the little wake at the downstream
// edge. Follow the sloping water surface so the crest stays in the stream.
function ripple(g, at, wheel, spin) {
  const edge = {}
  function water(x, z) {
    const [a, b] = at(x, z)
    if (!readStream(a, b, edge)) riverMargin(a, b, edge)
    return edge.level - g.position.y
  }
  // Find where the tip actually comes out on the downstream slope.
  let low = 0,
    high = pi * 0.5
  for (let i = 0; i < 11; i++) {
    const angle = (low + high) * 0.5
    const z = -spin * paddleRadius * sin(angle)
    if (-paddleRadius * cos(angle) < water(0, z)) low = angle
    else high = angle
  }
  const from = -spin * paddleRadius * sin(high),
    to = from - spin * 0.152
  const release = new T.Vector4(from, water(0, from), to, water(0, to))
  const map = texture(256, 512, (c, w, h) => {
    for (const [v, s] of [
      [145, 1],
      [339, 0.54],
    ]) {
      for (let i = 0; i < 1174; i++) {
        const a = rand() * 2 * pi,
          r = rand() ** 0.72
        const x = w * 0.5 + r * 101 * cos(a),
          y = v + sin(a) * (v === 145 ? 94 : 57) * r
        c.strokeStyle =
          'rgba(215,238,232,' + (0.15 + rand() * 0.79) * (1 - r * r) * s + ')'
        c.lineWidth = 1.34 + rand() * 1.61
        c.beginPath()
        c.ellipse(
          x,
          y,
          1.2 + rand() * 7,
          1.37 + rand() * 5,
          a,
          0,
          pi * (0.79 + rand()),
        )
        c.stroke()
      }
    }
  })
  const elapsed = { value: 0 }
  const foam = new T.MeshBasicMaterial({
    map,
    transparent: true,
    opacity: 0.77,
    depthWrite: false,
  })
  foam.onBeforeCompile = (shader) => {
    shader.uniforms.buckets = elapsed
    shader.fragmentShader =
      'uniform float buckets;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        [
          'vec2 q=vMapUv;',
          'float t=buckets;',
          'q.x+=.013*sin(51.*q.y+t*.38);',
          'q.y+=.021*sin(t*.41+24.*q.x)+.016*sin(t*.67+94.*q.x);',
          'diffuseColor*=texture2D(map,q);',
          'diffuseColor.a*=.73+.26*cos(t+7.3*q.y);',
        ].join('\n'),
      )
  }
  const ribbon = new T.PlaneGeometry(2.21, 4.42, 4, 12)
  const p = ribbon.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = -spin * p.getY(i)
    p.setXYZ(i, x, water(x, z) + 0.014, z)
  }
  foam.side = T.DoubleSide
  const froth = mesh(g, ribbon, foam, 0, 0, 0)
  froth.castShadow = froth.receiveShadow = false
  froth.layers.set(1)
  const sync = () => {
    // One full phase per passing paddle, measured from its tilted lip.
    elapsed.value = (spin * wheel.rotation.x - high + 0.0155) * bladeCount
  }
  froth.onBeforeRender = sync
  const drops = new T.PointsMaterial({
    size: 0.023,
    color: 0xcceee7,
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
  })
  drops.onBeforeCompile = (shader) => {
    shader.uniforms.buckets = elapsed
    shader.uniforms.exitLine = { value: release }
    shader.uniforms.bucketPeriod = {
      value:
        (2 * pi) /
        (bladeCount * Math.max(0.001, Math.abs(wheel.userData.omega))),
    }
    shader.vertexShader =
      'uniform float buckets,bucketPeriod; uniform vec4 exitLine;\n' +
      shader.vertexShader
        .replace(
          '#include <begin_vertex>',
          [
            '#include <begin_vertex>',
            'float age=fract(buckets*.159154943-.184*position.z)*bucketPeriod;',
            'float duration=.139+.16*position.y;',
            'float t=min(1.,age/duration);',
            'vec2 water=mix(exitLine.xy,exitLine.zw,t*(.53+.34*position.y));',
            'transformed.z=water.x;',
            'transformed.y=water.y+4.905*age*(duration-age);',
          ].join('\n'),
        )
        .replace(
          '#include <project_vertex>',
          // Stop rendering a drop as soon as it hits the transparent water.
          '#include <project_vertex>\nif(age>=duration)gl_Position=vec4(2.,2.,2.,1.);',
        )
  }
  const dots = new T.BufferGeometry(),
    points = []
  for (let i = 0; i < 38; i++)
    points.push((rand() - 0.5) * 1.128, 0.29 + rand() * 0.814, rand())
  dots.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  dots.boundingSphere = new T.Sphere(new T.Vector3(0, release.y, from), 1)
  const spray = new T.Points(dots, drops)
  spray.onBeforeRender = sync
  spray.layers.set(1)
  g.add(spray)
}
function millRace(shrub) {
  const x = 52.95,
    z = 189.07,
    reach = {}
  if (!readStream(x, z, reach)) {
    riverMargin(x, z, reach)
    reach.vx = reach.dx * reach.speed
    reach.vz = reach.dz * reach.speed
  }
  const r = Math.atan2(reach.vx, reach.vz)
  const direction = r > pi / 2 ? r - pi : r < -pi / 2 ? r + pi : r
  const axis = reach.level + axleHeight
  const { g, height, at, solid } = site(x, z, direction)
  g.position.y = axis
  const wheel = place(x, z, direction)
  wheel.position.y = axis
  // With the shaft along local X a positive turn drives the bottom bucket
  // towards -Z. A loaded undershot wheel moves slower than the local water.
  const flow = reach.vx * sin(direction) + reach.vz * cos(direction)
  wheel.userData.omega = (-0.74 * flow) / ((axleHeight + paddleRadius) * 0.5)
  const spin = Math.sign(wheel.userData.omega) || 1
  // Keep the horizontal shaft fixed to the banks while the buckets rotate.
  wheel.rotation.order = 'YXZ'
  for (let s of sides) {
    for (const [radius, t] of [
      [1.714, 0.071],
      [1.962, 0.048],
    ]) {
      const ring = new T.TorusGeometry(radius, t, 6, 56)
      mesh(wheel, ring, beam, s * 0.491, 0, 0).rotation.y = pi / 2
    }
    for (let j = 0; j < 12; j++) {
      const spoke = group(wheel, s * 0.469, 0, 0)
      spoke.rotation.x = (j * pi) / 6
      box(spoke, j % 2 ? 0x68442f : 0x624231, 0, 0.957, 0, 0.131, 1.931, 0.137)
      box(spoke, 0x3a3029, 0, 1.761, 0, 0.154, 0.283, 0.163)
      for (let t of [1.791, 0.34])
        cyl(
          spoke,
          0x948572,
          s * 0.086,
          t,
          0,
          0.035,
          0.053,
          0.04,
          8,
        ).rotation.z = pi / 2
      line(spoke, beam, [0, 0.664, 0], [0, 0.627, 0.366], 0.051)
    }
    cyl(wheel, 0x68412b, s * 0.476, 0, 0, 0.327, 0.205, 0.327, 24).rotation.z =
      pi / 2
    cyl(wheel, iron, s * 0.596, 0, 0, 0.227, 0.079, 0.227, 16).rotation.z =
      pi / 2
    for (let j = 0; j < 6; j++) {
      const a = (j * pi) / 3
      cyl(
        wheel,
        0x8c8172,
        s * 0.66,
        0.177 * cos(a),
        0.177 * sin(a),
        0.029,
        0.056,
        0.029,
        7,
      ).rotation.z = pi / 2
    }
  }
  for (let j = 0; j < bladeCount; j++) {
    const jg = group(wheel, 0, 0, 0)
    jg.rotation.x = (j * 2 * pi) / bladeCount
    const col = j % 3 === 0 ? 0x6b432f : j % 3 === 1 ? 0x795239 : 0x63452f
    box(jg, col, 0, 1.931, 0, 1.106, 0.36, 0.068).rotation.x = spin * 0.182
    box(jg, 0x432f25, 0, 1.817, -spin * 0.14, 1.086, 0.097, 0.289)
    for (let s of sides) {
      box(jg, beam, s * 0.524, 1.894, -spin * 0.147, 0.069, 0.287, 0.293)
      box(jg, iron, s * 0.557, 1.894, -spin * 0.154, 0.023, 0.291, 0.046)
    }
  }
  const o = bake(wheel)
  o.material = o.material.clone()
  o.material.map = pine.map
  // Retain the stained timber grain on the separate moving wheel.
  o.material.onBeforeCompile = (shader) => {
    shader.uniforms.axle = { value: axis }
    shader.vertexShader =
      'uniform float axle; varying float waterline;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nwaterline=(modelMatrix*vec4(position,1.)).y-axle;',
      )
    shader.fragmentShader =
      'varying float waterline;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor.rgb*=(.47+3.49*texture2D(map,vMapUv).rgb)*(.57+.43*smoothstep(-1.93,-1.31,waterline));',
      )
  }
  solid(0, 0, 1.2, 4.165, 3.517)
  line(g, 0x362821, [-3.641, 0, 0], [1.514, 0, 0], 0.127, 16)
  solid(-1.978, 0, 2.077, 0.257, 1.538)
  for (let s of sides) {
    const u = s * 1.191
    solid(u, 0, 0.451, 2.192, 1.65)
    for (let sign of sides) {
      const v = sign * 0.836
      const foot = s < 0 ? height(u, v) : reach.level - axis - 0.656
      box(g, stone, u, foot + 0.184, v, 0.487, 0.931, 0.46)
      plank(g, bark, [u, foot + 0.421, v], [u, -0.095, sign * 0.148], 0.213)
    }
    box(g, pine, u, -0.203, 0, 0.283, 0.206, 1.965)
    box(g, beam, u, -0.034, 0, 0.296, 0.196, 0.498)
    cyl(g, iron, u, 0, 0, 0.191, 0.409, 0.191, 14).rotation.z = pi / 2
    for (let sign of sides)
      cyl(g, bronze, u, 0, 0.213 * sign, 0.046, 0.298, 0.041, 8)
  }
  ripple(g, at, wheel, spin)
  for (let i = 0; i < 14; i++) {
    const v = -5.61 + i * 0.696
    const u = -0.866 - 0.151 * rand()
    columnStone(g, u, height(u, v) - 0.41, v, 0.598, 0.692, 0.775)
    columnStone(
      g,
      u - 0.111,
      height(u, v) - 0.058,
      v + 0.276,
      0.643,
      0.512,
      0.762,
    )
  }
  for (let i = 0; i < 38; i++) {
    const u = -1.171 - 0.462 * rand(),
      v = -5.17 + rand() * 8.64
    const [xx, zz] = at(u, v)
    if (roadMargin(xx, zz) > -0.393) continue
    const y = height(u, v),
      w = 0.31 + 0.427 * rand()
    columnStone(g, u, y - 0.13, v, w, 0.54, w * 1.12)
    if (i % 2 === 0) tuft(g, shrub[2], u, v, w, w * 0.679)
  }
  bake(g)
  return wheel
}

export function landmarks(chimes, treeM, shrub) {
  climbingKiln()
  parkPaths(chimes)
  parkPlants(treeM, shrub)
  millHouse(chimes)
  const wheel = millRace(shrub)
  settleTufts()
  for (const [x, z, h] of kilnTrees) maple(x, z, h)
  return wheel
}
