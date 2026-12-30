// Small road fittings, kept on one shared local atlas. Each piece is draped
// over the road profile rather than balanced on a single tangent plane.
import {
  T,
  pi,
  texture,
  mesh,
  scene,
  ground,
  place,
  group,
  cyl,
  line,
  box,
  bake,
} from './engine.js'
import { streetSections, mainRoad, shopAt } from './terrain.js'
import { roadMargin, riverMargin, collides, block } from './collision.js'
import { darkGlass } from './reflections.js'
import { wetStone } from './landscape.js'
import { shadeGround } from './groundShade.js'

const metal = texture(1024, 1024, (a, w, h) => {
  let seed = 382816
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function circle(r, col, l) {
    a.beginPath()
    a.arc(0, 0, r, 0, pi * 2)
    if (l) {
      a.lineWidth = l
      a.strokeStyle = col
      a.stroke()
    } else {
      a.fillStyle = col
      a.fill()
    }
  }
  function raised(x, y, w, h) {
    a.fillStyle = '#111718'
    a.fillRect(x - 1, y + 1, w + 2, h + 2)
    a.fillStyle = '#999b91'
    a.fillRect(x, y, w, h)
    a.fillStyle = '#494a45'
    a.fillRect(x, y + 2, w, h - 2)
  }
  // Recessed stormwater cover with concentric cast-iron ribs.
  a.save()
  a.translate(256, 256)
  circle(248, '#33312d')
  circle(241, '#737166')
  circle(239, '#2f312d')
  for (let r of [229, 216, 194, 70, 54]) {
    circle(r, '#101110', 8)
    circle(r + 3, '#888379', 2)
  }
  for (let ring = 0; ring < 6; ring++) {
    const r = 79 + ring * 20,
      n = Math.round(r * 0.31)
    a.rotate(0.12 * ring)
    for (let i = 0; i < n; i++) {
      a.rotate((2 * pi) / n)
      raised(-6.2, r, 12, 12)
    }
  }
  a.fillStyle = '#8f8c7e'
  a.font = 'bold 37px "Noto Serif CJK JP",serif'
  a.textAlign = 'center'
  a.textBaseline = 'middle'
  a.fillText('雨水', 0, 1)
  for (let k = 0; k < 4; k++) {
    a.rotate(pi * 0.5)
    a.fillStyle = '#0b0e0d'
    a.fillRect(-15, 198, 30, 10)
  }
  a.restore()
  // Steel trench grate, with narrow crossbars and weathered concrete frame.
  a.fillStyle = '#625e53'
  a.fillRect(512, 0, 512, 512)
  a.fillStyle = '#171817'
  a.fillRect(521, 10, 494, 492)
  for (let i = 0; i < 18; i++) raised(526, 15 + i * 28, 482, 12)
  for (let i = 0; i < 6; i++) raised(528 + i * 94, 17, 8, 476)
  for (let i of [523, 994]) raised(i, 9, 17, 494)
  // Rough concrete channel and an aged, painted asphalt edge stripe.
  a.fillStyle = '#908d82'
  a.fillRect(0, 512, w, 256)
  for (let i = 0; i < 8; i++) {
    a.fillStyle = '#69685f'
    a.fillRect(3 + i * 128, 512, 4, 256)
    a.fillStyle = '#ada999'
    a.fillRect(7 + i * 128, 513, 3, 254)
  }
  for (let i of [519, 757]) {
    a.fillStyle = '#504f45'
    a.fillRect(0, i, w, 7)
  }
  a.fillStyle = '#dcd9ca'
  a.fillRect(0, 768, w, 256)
  a.globalCompositeOperation = 'source-atop'
  for (let i = 0; i < 172000; i++) {
    a.fillStyle = rand() < 0.32 ? '#e0d7be35' : '#2f231b38'
    const y = rand() * h
    a.fillRect(rand() * w, y, rand() * 3.5, rand() * 6)
  }
  for (let i = 0; i < 13500; i++) {
    a.fillStyle = '#423f343b'
    const pos = rand()
    a.fillRect(
      rand() * w,
      768 + 256 * pos,
      0.5 + rand() * 5.4,
      2 + rand() * 14 + Math.abs(pos - 0.5) * 8,
    )
  }
})
const decals = new T.MeshLambertMaterial({
  map: metal,
  alphaTest: 0.28,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -2,
})
decals.onBeforeCompile = wetStone
shadeGround(decals)
const lid = [1, 1, 510, 510],
  grate = [513, 1, 510, 510],
  channel = [0, 515, 1024, 250],
  paint = [0, 772, 1024, 247]

export function streetDetails() {
  const tiles = new Map()
  function patch(x, z, dir, width, length, pattern, dy = 0.012, n = 4, m = 1) {
    const k = Math.floor(x / 76) * 1000 + Math.floor(z / 76)
    if (!tiles.has(k)) tiles.set(k, { pos: [], uv: [], index: [] })
    const { pos, uv, index } = tiles.get(k)
    const s = Math.sin(dir),
      c = Math.cos(dir)
    const [sx, sy, sw, sh] = pattern
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const dx = (j / m - 0.5) * width,
          dz = (i / n - 0.5) * length
        const u = x + c * dx + s * dz,
          v = z - s * dx + c * dz
        const f = pos.length / 3
        pos.push(u, ground(u, v) + dy, v)
        uv.push((sx + (sw * i) / n) / 1024, 1 - (sy + (sh * j) / m) / 1024)
        if (i && j) index.push(f - m - 2, f - 1, f - m - 1, f - m - 1, f - 1, f)
      }
  }
  function lane(path, width, asphalt, tags) {
    let along = 0,
      nextLid = asphalt ? 28 : 9,
      nextGrate = [6, 12],
      number = 0
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [X, Z] = path[i]
      const r = Math.atan2(X - x, Z - z),
        len = Math.hypot(X - x, Z - z)
      if (!len || len > 150 || z < -1380 || (asphalt && z > 11)) continue
      const c = Math.cos(r),
        s = Math.sin(r)
      const painted = tags.lane_markings !== 'no'
      // Mark a lane divider only with affirmative mapping. A wide
      // unmarked two-way carriageway is common on this road.
      if (painted && tags.lane_markings === 'yes' && tags.lanes > 1) {
        for (let k = 1; k < tags.lanes; k++) {
          const offset = (k / tags.lanes - 0.5) * width
          for (let t = 2; t + 1.52 < len; t += 6) {
            patch(
              x + s * t + c * offset,
              z + c * t - s * offset,
              r,
              0.107,
              3,
              paint,
              0.018,
              12,
            )
          }
        }
      }
      while (nextLid < along + len) {
        const t = nextLid - along
        const side = number % 2 === 1 ? -1 : 1
        number++
        const u = x + t * s + side * c * (asphalt ? 1.44 : 0.8),
          v = z + t * c - side * s * (asphalt ? 1.44 : 0.8)
        if (roadMargin(u, v, true) < -0.76 && riverMargin(u, v) < -0.48)
          patch(u, v, r, 0.683, 0.683, lid, 0.014, 4, 4)
        nextLid += (asphalt ? 56 : 27) + 4 * Math.sin(number * 13.87)
      }
      if (asphalt && !painted) {
        along += len
        continue
      }
      for (let side of [-1, 1]) {
        const n = Math.ceil(len / (asphalt ? 2.45 : 3.72))
        const offset = side * (width * 0.5 - (asphalt ? 0.4 : 0.188))
        for (let k = 0; k < n; k++) {
          const t = ((k + 0.5) * len) / n
          const u = x + t * s + offset * c,
            v = z + t * c - offset * s
          const over = roadMargin(u, v, true) > -0.3
          if (!asphalt && (roadMargin(u, v) > 0.63 || shopAt(u, v, 0.6)))
            continue
          if (asphalt && v > 9.8) continue
          patch(
            u,
            v,
            r,
            asphalt ? 0.123 : 0.353,
            len / n + 0.019,
            asphalt ? paint : channel,
            over ? 0.048 : 0.014,
            Math.ceil(len / n / 0.38),
          )
        }
        const j = side > 0 ? 1 : 0
        while (nextGrate[j] < along + len) {
          const t = nextGrate[j] - along
          const u = x + t * s + offset * c,
            v = z + t * c - offset * s
          if (
            roadMargin(u, v, true) < -0.4 &&
            roadMargin(u, v) < 0.63 &&
            !shopAt(u, v, 0.85) &&
            !asphalt
          )
            patch(u, v, r, 0.346, 0.61, grate, 0.022, 4, 2)
          nextGrate[j] += 11.85 + Math.sin(nextGrate[j] * 12.3)
        }
      }
      along += len
    }
  }
  for (const [, p, kind, w, , surface, bridge, tags] of streetSections) {
    if (surface === 'sett' || surface === 'paving_stones')
      lane(p.slice().reverse(), w, false, tags)
    else if (kind === 'secondary' && !bridge)
      lane(p.slice().reverse(), w, true, tags)
  }
  // Flush kerb at the two walkways. Follow the same bearing as the OSM deck.
  for (let side of [-1, 1]) {
    const r = Math.atan2(0.7, 11.9)
    for (let j = -2; j <= 2; j++) {
      const x = 77.95 + side * 3.796 * Math.cos(r) + j * 2.392 * Math.sin(r)
      const z = 22.65 - side * 3.796 * Math.sin(r) + j * 2.392 * Math.cos(r)
      patch(x, z, r, 0.146, 2.394, channel, 0.047, 10)
    }
  }
  for (const { pos, uv, index } of tiles.values()) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(index)
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    const circle = geo.boundingSphere
    const o = mesh(scene, geo, decals, 0, 0, 0)
    o.castShadow = false
    o.layers.set(1)
    o.userData.tile = [circle.center.x, circle.center.z, circle.radius + 82]
  }
}

// Rural side-road junctions and two exposed stretches of the riverside
// highway. These are scenic estimates, not surveyed positions of road signs.

const orange = 0xcb561b
const convex = new T.SphereGeometry(1, 28, 7, 0, 2 * pi, 0, 0.628)
convex.rotateX(pi * 0.5)
function mirror(x, z, r) {
  if (roadMargin(x, z) > -0.33 || collides(x, z, 0.42, true)) return
  const g = place(x, z, r)
  cyl(g, 0x737569, 0, 0.115, 0, 0.098, 0.24, 0.13)
  cyl(g, orange, 0, 1.35, 0, 0.048, 2.78, 0.057)
  for (let y of [0.76, 0.96, 1.16]) {
    cyl(g, 0xf2e8cc, 0, y, 0, 0.057, 0.09)
    cyl(g, 0x363735, 0, y - 0.09, 0, 0.057, 0.074)
  }
  const head = group(g, 0, 2.61, 0.155)
  head.rotation.x = 0.173
  cyl(head, 0x575654, 0, 0, -0.085, 0.198, 0.084, 0.181, 18).rotation.x =
    pi * 0.5
  cyl(head, orange, 0, 0, -0.015, 0.392, 0.108, 0.363, 32).rotation.x = pi * 0.5
  cyl(head, 0x353028, 0, 0, 0.036, 0.371, 0.02, 0.371, 32).rotation.x = pi * 0.5
  mesh(head, convex, darkGlass, 0, 0, -0.455, 0.614, 0.614, 0.614)
  const shade = new T.CylinderGeometry(
    0.401,
    0.388,
    0.191,
    18,
    1,
    true,
    -1.14,
    2.28,
  )
  const hood = new T.MeshLambertMaterial({ color: orange, side: T.DoubleSide })
  mesh(head, shade, hood, 0, 0, 0.069).rotation.x = -pi * 0.5
  bake(g)
  g.userData.tile = [x, z, 116]
  block(x, z, 0.114, 0.114, false, 0, 2.89)
}
const railSteel = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
})
function postModel(kind) {
  const g = new T.Group()
  cyl(g, 0x999a91, -0.068, 0.331, 0, 0.059, 0.849)
  for (const y of [0.546, 0.725])
    cyl(g, 0x717367, 0.072, y, 0, 0.024, 0.02, 0.025, 6).rotation.z = pi * 0.5
  if (kind) {
    cyl(g, 0xa4a49c, -0.077, 0.847, 0, 0.022, 0.265)
    cyl(g, 0xece8d4, -0.077, 0.977, 0, 0.083, 0.065)
    cyl(g, 0xd89026, -0.077, 0.977, 0, 0.085, 0.036)
  }
  if (kind === 2) {
    cyl(g, 0xd1cec3, 0.009, 0.636, 0, 0.084, 0.302, 0.082, 10)
    box(g, 0xc78c34, 0.094, 0.638, 0, 0.009, 0.129, 0.067)
  }
  const model = bake(g)
  model.name = 'Guardrail posts'
  return model
}
function rail(a, b, hardware, posts) {
  const length = Math.hypot(b.x - a.x, b.z - a.z)
  if (length < 3.4) return
  const r = Math.atan2(b.x - a.x, b.z - a.z),
    s = Math.sin(r),
    c = Math.cos(r)
  const g = place((a.x + b.x) * 0.5, (a.z + b.z) * 0.5, r)
  const tile = [g.position.x, g.position.z, 124]
  const transform = new T.Matrix4().makeRotationY(r)
  const n = Math.ceil(length / 2.17)
  const profile = [
    [0.014, 0.79],
    [0.065, 0.736],
    [0.06, 0.688],
    [0.006, 0.641],
    [0.06, 0.592],
    [0.068, 0.541],
    [0.012, 0.499],
  ]
  const col = [
    0xa8a79f, 0xdeddd6, 0xb2b5af, 0x787c74, 0xdadbd5, 0xbabcb5, 0x84857e,
  ]
  const pos = [],
    tint = [],
    tri = []
  const tone = new T.Color()
  for (let i = 0; i <= n; i++) {
    const v = (i / n - 0.5) * length
    const x = g.position.x + s * v,
      z = g.position.z + c * v
    const y = ground(x, z)
    const h = y - g.position.y
    const kind = i === 0 || i === n ? 2 : i % 5 === 0 ? 1 : 0
    hardware.add(posts[kind], transform.setPosition(x, y, z), tile)
    for (let j = 0; j < profile.length; j++) {
      const [u, height] = profile[j],
        k = pos.length / 3
      pos.push(u, h + height, v)
      tone.setHex(col[j])
      tint.push(tone.r, tone.g, tone.b)
      if (i && j) tri.push(k - 8, k - 1, k - 7, k - 7, k - 1, k)
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  shape.setIndex(tri)
  shape.computeVertexNormals()
  mesh(g, shape, railSteel, 0, 0, 0)
  block(g.position.x, g.position.z, 0.181, length + 0.1, false, r, 0.804)
  g.userData.tile = tile
}
// The service road shown on the map runs underneath the temporary stalls.
// Keep the aisle open to people approaching the square from either end.
function festivalAccess() {
  const map = texture(384, 288, (ctx, w, h) => {
    ctx.fillStyle = '#eae8da'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#1f4162'
    ctx.fillRect(6, 6, w - 12, 61)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 42px "Noto Sans CJK JP",sans-serif'
    ctx.fillStyle = '#fffbee'
    ctx.fillText('風鈴まつり', w / 2, 34)
    ctx.fillStyle = '#b02414'
    ctx.beginPath()
    ctx.arc(w / 2, 130, 52, 0, 2 * pi)
    ctx.fill()
    ctx.fillStyle = '#fffbee'
    ctx.fillRect(w / 2 - 42, 121, 84, 18)
    ctx.font = 'bold 68px "Noto Sans CJK JP",sans-serif'
    ctx.fillStyle = '#aa2117'
    ctx.fillText('車両通行止', w / 2, 230)
  })
  const sign = new T.MeshLambertMaterial({ map })
  const panel = new T.PlaneGeometry(0.88, 0.66)
  const frame = 0x777e80,
    rubber = 0x302d29
  for (const [x, z, r] of [
    [39.75, -0.15, 0.19],
    [40.16, -19.23, pi - 0.067],
  ]) {
    const g = place(x, z, r)
    function base(u, v, w, d, h) {
      const a = x + Math.cos(r) * u + Math.sin(r) * v,
        b = z - Math.sin(r) * u + Math.cos(r) * v
      block(a, b, w, d, false, r, h)
      return group(g, u, ground(a, b) - g.position.y, v)
    }
    const stand = base(-1.965, 0, 0.926, 0.492, 1.09)
    for (const side of [-1, 1]) {
      const u = 0.438 * side
      for (const v of [-0.225, 0.225]) {
        line(stand, frame, [u, 0.025, v], [u, 1.078, 0.062], 0.019)
        box(stand, rubber, u, 0.012, v, 0.063, 0.042, 0.088)
      }
      box(stand, frame, u, 0.236, 0, 0.021, 0.027, 0.382)
    }
    box(stand, frame, 0, 0.174, 0.198, 0.884, 0.028, 0.023)
    const face = group(stand, 0, 0.729, 0.14)
    face.rotation.x = -0.15
    box(face, frame, 0, 0, 0, 0.91, 0.688, 0.026)
    mesh(face, panel, sign, 0, 0, 0.015)
    for (const side of [-1, 1]) {
      const cone = base(side * 1.25, side * 0.04, 0.338, 0.338, 0.697)
      cone.rotation.y = 0.134 * side
      box(cone, rubber, 0, 0.026, 0, 0.348, 0.071, 0.348)
      const radius = (h) => 0.147 - 0.168 * h
      let y = 0.061
      for (const top of [0.235, 0.312, 0.409, 0.493, 0.58, 0.636, 0.699]) {
        const color =
          top === 0.312 || top === 0.493 || top === 0.636 ? 0xf2ecdc : 0xcc321a
        cyl(cone, color, 0, (y + top) * 0.5, 0, radius(top), top - y, radius(y))
        y = top
      }
      cyl(cone, 0x531c0d, 0, 0.7, 0, 0.021, 0.003)
    }
    bake(g)
    g.userData.tile = [x, z, 87]
  }
}
export function roadsideSafety(hardware) {
  festivalAccess()
  const posts = [0, 1, 2].map(postModel)
  for (const point of [
    [-396.9, -1110.8, -1.54],
    [-351.2, -949.7, 1.82],
    [-318.6, -824.8, -1.08],
    [-295.6, -765.8, -0.96],
    [-200.3, -481.9, -1.24],
    [-167.6, -371.8, -0.8],
    [86.2, 47.7, -0.94],
  ])
    mirror(...point)
  for (let j = 1; j < mainRoad.length; j++) {
    const [x, z] = mainRoad[j - 1],
      [X, Z] = mainRoad[j]
    if (z > -380 || z < -782) continue
    const len = Math.hypot(X - x, Z - z),
      s = (X - x) / len,
      c = (Z - z) / len
    let previous
    for (let i = 0; i <= Math.ceil(len); i++) {
      const t = Math.min(len, i)
      const u = x + t * s - 4.128 * c,
        v = z + t * c + 4.128 * s
      const d = riverMargin(u, v)
      const dry = d < -0.7 && d > -6.9 && roadMargin(u, v) < -0.226
      if (dry && !previous) previous = { x: u, z: v }
      if (previous && (!dry || i >= len)) {
        rail(
          previous,
          { x: u - (dry ? 0 : s), z: v - (dry ? 0 : c) },
          hardware,
          posts,
        )
        previous = null
      }
    }
  }
}

// Two shared concrete-pole meshes. The cable ends use each support's local
// cross-arm direction so that all three wires stay on their insulators in bends.
function poleModel(transformer) {
  const p = new T.Group()
  const steel = 0x60635d,
    porcelain = 0xe1ddd0
  cyl(p, 0x918c81, 0, 4.3, 0, 0.084, 9, 0.142)
  cyl(p, 0x635e53, 0, 0.054, 0, 0.141, 0.286, 0.15)
  box(p, 0x4b4a46, 0, 8.17, 0, 2.36, 0.088, 0.092)
  for (let side of [-1, 1]) {
    line(p, steel, [0, 7.67, 0], [side * 0.76, 8.16, 0], 0.022, 4)
    box(p, 0x373833, side * 0.108, 5.81, 0, 0.19, 0.077, 0.088)
  }
  for (let k of [-1, 0, 1]) {
    cyl(p, porcelain, k, 8.345, 0.137, 0.048, 0.27, 0.049, 7)
    box(p, steel, k, 8.183, 0.111, 0.075, 0.051, 0.212)
    for (let y of [8.292, 8.375])
      cyl(p, porcelain, k, y, 0.137, 0.068, 0.039, 0.088, 8)
  }
  if (transformer) {
    box(p, steel, -0.256, 6.48, 0, 0.987, 0.098, 0.27)
    cyl(p, 0x737772, -0.411, 6.912, 0, 0.25, 0.765)
    cyl(p, steel, -0.411, 7.312, 0, 0.282, 0.065)
    for (let side of [-1, 1]) {
      cyl(p, porcelain, -0.411, 7.404, 0.126 * side, 0.054, 0.144, 0.065, 8)
      line(
        p,
        0x282b2b,
        [-0.411, 7.47, 0.126 * side],
        [0, 7.83, 0.15 * side],
        0.013,
        4,
      )
    }
  }
  for (let y of [1.832, 2.17, 5.79, 7.65])
    cyl(p, steel, 0, y, 0, 0.151 - y * 0.006, 0.045, 0.151 - y * 0.006, 9)
  box(p, 0x344458, 0.134, 2.003, 0, 0.026, 0.215, 0.112)
  box(p, porcelain, 0.15, 2.045, 0, 0.01, 0.074, 0.083)
  if (!transformer) {
    cyl(p, 0x36332f, 0, 0.834, 0, 0.14, 0.986, 0.147)
    for (let y of [0.589, 0.848, 1.107])
      cyl(p, 0xdeaf4b, 0, y, 0, 0.151, 0.123, 0.151)
  }
  const model = bake(p)
  model.name = 'Concrete poles'
  return model
}
// Beyond the near shadow map the bands, serial plates and porcelain skirts
// cover less than a pixel. Keep the cross-arm and all four attachment points.
function distantPole(transformer) {
  const p = new T.Group()
  cyl(p, 0x918c81, 0, 4.3, 0, 0.084, 9, 0.142, 6)
  box(p, 0x4b4a46, 0, 8.17, 0.02, 2.36, 0.088, 0.205)
  for (const k of [-1, 0, 1])
    box(p, 0xe1ddd0, k, 8.345, 0.137, 0.115, 0.27, 0.115)
  if (transformer) {
    box(p, 0x60635d, -0.256, 6.48, 0, 0.987, 0.098, 0.27)
    cyl(p, 0x737772, -0.411, 6.943, 0, 0.27, 0.83, 0.25, 6)
  } else {
    cyl(p, 0x584a2d, 0, 0.834, 0, 0.15, 0.986, 0.15, 6)
  }
  const model = bake(p)
  model.name = 'Distant poles'
  return model
}
// Subpixel conductors would blink on and off as triangles move between
// samples. Expand each segment perpendicular to the eye and account for
// the fraction of a pixel it actually covers. No screen-sized AA buffer.
function cableModel() {
  const mat = new T.MeshLambertMaterial({
    color: 0x202126,
    transparent: true,
    depthWrite: false,
  })
  const viewport = new T.Vector4()
  const height = { value: 1 }
  mat.onBeforeRender = (renderer) => {
    height.value = renderer.getCurrentViewport(viewport).w
  }
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.screenHeight = height
    shader.vertexShader =
      'uniform float screenHeight; varying vec3 wireCoverage;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        transformed.x = 0.;
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(transformed, 1.);
        vec3 axis = (modelViewMatrix * instanceMatrix[1]).xyz;
        vec3 side = normalize(cross(axis, -mvPosition.xyz));
        float units = max(.001, -2.*mvPosition.z)/(projectionMatrix[1][1]*screenHeight);
        float radius = length(instanceMatrix[0].xyz)/units;
        float across = (radius+.5)*position.x;
        wireCoverage = vec3(across, radius, 1.-smoothstep(85.,112.,length(mvPosition.xyz)));
        transformedNormal = normalize(-mvPosition.xyz);
        vNormal = transformedNormal;
        mvPosition.xyz += side * across * units;
        gl_Position = projectionMatrix * mvPosition;
      `,
      )
    shader.fragmentShader =
      'varying vec3 wireCoverage;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float edge = .5-abs(wireCoverage.x);
        float cover = clamp(edge+wireCoverage.y,0.,1.) - clamp(edge-wireCoverage.y,0.,1.);
        diffuseColor.a *= cover * wireCoverage.z;
        #include <opaque_fragment>
      `,
      )
  }
  const cable = new T.Mesh(new T.PlaneGeometry(2, 1), mat)
  cable.name = 'Service wires'
  cable.receiveShadow = true
  return cable
}
export function powerLine(hardware) {
  const models = [poleModel(false), poleModel(true)]
  const far = [distantPole(false), distantPole(true)]
  const wire = cableModel()
  const transform = new T.Matrix4(),
    up = new T.Vector3(0, 1, 0)
  const mid = new T.Vector3(),
    delta = new T.Vector3(),
    scale = new T.Vector3()
  const orientation = new T.Quaternion()
  // On narrow bends a truck's nose swings past the edge of the road.
  // Leave its half-diagonal and the pole base clear of each tight apex.
  const bends = []
  for (const [, path, , width] of streetSections) {
    if (width < 2 || width > 3.5) continue
    for (let i = 1; i + 1 < path.length; i++) {
      const [x, z] = path[i]
      const a = x - path[i - 1][0],
        b = z - path[i - 1][1]
      const c = path[i + 1][0] - x,
        d = path[i + 1][1] - z
      if (a * c + b * d < 0.88 * Math.hypot(a, b) * Math.hypot(c, d))
        bends.push(path[i])
    }
  }
  let last,
    count = 0
  return (x, z, angle) => {
    const span = last ? Math.hypot(x - last.x, z - last.z) : Infinity
    if (
      span < 24 ||
      roadMargin(x, z) > -0.24 ||
      riverMargin(x, z) > -0.48 ||
      bends.some(([u, v]) => (u - x) ** 2 + (v - z) ** 2 < 2.24 ** 2) ||
      shopAt(x, z, 1.23) ||
      collides(x, z, 0.37)
    )
      return
    const type = Number(++count % 3 === 1)
    const base = ground(x, z)
    transform.makeRotationY(angle).setPosition(x, base, z)
    hardware.add(models[type], transform, [x, z, 47])
    hardware.add(far[type], transform, [x, z, 155, 47])
    block(x, z, 0.269, 0.269, false, 0, 9)
    const at = {
      x,
      z,
      y: base,
      c: Math.cos(angle),
      s: Math.sin(angle),
    }
    if (span < 57) {
      const tile = [(x + last.x) / 2, (z + last.z) / 2, 145]
      // A lower, heavier service line and the three supply wires.
      for (const [side, y, d, r] of [
        [-1, 8.458, 0.137, 0.016],
        [0, 8.458, 0.137, 0.016],
        [1, 8.458, 0.137, 0.016],
        [0.18, 5.826, 0, 0.023],
      ]) {
        const anchor = (p) =>
          new T.Vector3(
            p.x + side * p.c + d * p.s,
            p.y + y,
            p.z - side * p.s + d * p.c,
          )
        const a = anchor(last),
          b = anchor(at)
        let prev = a
        const n = Math.ceil(span / 5.5)
        for (let i = 1; i <= n; i++) {
          const t = i / n,
            next = a.clone().lerp(b, t)
          next.y -= span * (y > 6 ? 0.088 : 0.116) * t * (1 - t)
          mid.lerpVectors(prev, next, 0.5)
          delta.subVectors(next, prev)
          scale.set(r, delta.length(), r)
          orientation.setFromUnitVectors(up, delta.normalize())
          hardware.add(wire, transform.compose(mid, orientation, scale), tile)
          prev = next
        }
      }
    }
    last = at
  }
}
