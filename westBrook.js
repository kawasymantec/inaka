// In the shaded reach beside the western footpath, the outside of each bend
// scours a little more deeply. A few stones project into the current and
// catch a fan of smaller gravel in their lee. Keep the ford at z=72 open.
import { T, scene } from './engine.js'
import { roadMargin } from './collision.js'
import { readStream } from './riverSurface.js'
import { plantRoom } from './planting.js'
const { sin, cos, abs, atan2, hypot, min, max } = Math

// A crown of arching fronds. Each leaf has separate pinnae, so it retains
// the characteristic broken outline looking along or down the water.
function tuftShape(rand, grass) {
  const p = [],
    colors = [],
    index = []
  const green = new T.Color()
  function vertex(x, y, z, light) {
    p.push(x, y, z)
    colors.push(green.r * light, green.g * light, green.b * light)
    return p.length / 3 - 1
  }
  // Slender bent blades on exposed banks. An arc and a tapered point
  // give a soft silhouette with fewer triangles than the tall sedges.
  if (grass)
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + rand() * 0.48,
        dx = sin(a),
        dz = cos(a)
      const reach = 0.131 + 0.379 * rand(),
        h = 0.31 + 0.53 * rand()
      const width = 0.008 + 0.01 * rand()
      green.setHex([0x879642, 0x718b35, 0x899d48, 0x618732, 0xa1a457][i % 5])
      const edge = (f, y, w, q) =>
        vertex(dx * f + dz * w, y, dz * f - dx * w, q)
      const w = width * 0.7,
        r = reach * 0.072
      const k = edge(r, -0.05, -w, 0.21)
      edge(r, -0.054, w, 0.27)
      const arc = (f) =>
        h * f * (1.684 - 0.63 * f - 2.55 * max(0, reach - 0.13) * f * f)
      const bend = 0.041 * cos(i * 1.38)
      for (let j = 1; j <= 2; j++) {
        const t = j / 3,
          R = reach * t * (0.42 + 0.58 * t),
          y = arc(t)
        const thick = width * (1.26 - 0.69 * t)
        edge(R, y, bend * t * t - thick, 0.31 + 0.85 * t)
        edge(R, y + 0.013, bend * t * t + thick, 0.39 + 1.09 * t)
      }
      edge(reach, arc(1), bend, 0.96 + rand() * 0.24)
      index.push(
        k,
        k + 1,
        k + 2,
        k + 1,
        k + 3,
        k + 2,
        k + 2,
        k + 3,
        k + 4,
        k + 3,
        k + 5,
        k + 4,
        k + 4,
        k + 5,
        k + 6,
      )
    }
  else
    for (let i = 0; i < 4; i++) {
      const a = i * 2.4 + rand() * 0.37,
        dx = sin(a),
        dz = cos(a)
      const reach = 0.26 + 0.237 * rand(),
        rise = 0.32 + 0.23 * rand()
      const arc = 0.78 + 0.28 * rand()
      const h = (t) => t * rise * (2.89 - 2.04 * arc * t) - 0.048
      const r = (t) => reach * t * (0.53 + 0.47 * t)
      green.setHex([0x7e903d, 0x657737, 0x759a51, 0x516637][i])
      for (let j = 0; j <= 7; j++) {
        const t = j / 7
        const u = r(t),
          v = h(t),
          w = 0.005 * (1.24 - t)
        const stem = vertex(dx * u - dz * w, v, dz * u + dx * w, 0.47 + t)
        vertex(dx * u + dz * w, v, dz * u - dx * w, 0.64 + t)
        if (j) index.push(stem - 2, stem, stem - 1, stem - 1, stem, stem + 1)
        if (j < 2) continue
        for (const s of [-1, 1]) {
          const length = 0.092 * (1.08 - t * 0.67) * (0.76 + 0.36 * rand())
          const f = t - 0.067,
            mid = u + length * 0.61,
            b = length * s
          const k = vertex(dx * r(f), h(f), dz * r(f), 0.32 + t * 0.52)
          vertex(
            dx * mid + dz * b,
            v - length * (0.13 + 0.33 * rand()),
            dz * mid - dx * b,
            0.52 + 0.92 * t,
          )
          vertex(
            dx * (u - 0.009) + dz * b * 0.51,
            v - 0.014,
            dz * (u - 0.009) - dx * b * 0.51,
            0.49 + 0.51 * t,
          )
          index.push(k, stem, k + 2, k + 2, stem, k + 1)
        }
      }
    }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.setIndex(index)
  shape.computeVertexNormals()
  return shape
}

export function westBrook(
  water,
  surface,
  stone,
  upload,
  leavesMaterial,
  rockMaterial,
  time,
) {
  const path = water.find(([id]) => id === 1219538159)?.[1]
  if (!path) return
  let seed = 153878
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pick = (values) => values[Math.floor(rand() * values.length)]
  const pebbles = [0xf7e3c3, 0xd6c6af, 0xcac4b9, 0xdeceb6, 0xf4e8ca, 0xb8b2a3]
  // Keep the two sides of the bridge independently cullable. All stones
  // large enough to affect footing still go through the shared bank pass.
  const batch = () => {
    const halves = [[], []]
    return {
      add: (...args) => halves[args[2] < 94 ? 0 : 1].push(args),
      send: (geometry, mat = leavesMaterial) =>
        upload(halves, geometry, mat, 22, false),
    }
  }
  const gravel = batch(),
    grass = batch(),
    ferns = batch()
  const faces = [0xb1b3ab, 0xe3d9c6, 0xd1c8b6, 0xc2beb3, 0xe2decf]
  const leaves = [0xeafdcb, 0xbcd6b1, 0xf9ece0, 0xcbebae, 0xfdf1a8]
  const flow = {},
    spray = [],
    ripple = [],
    indices = []
  // Intersect both shores with the *drawn* half-metre triangles. The
  // shoreline can differ from the mapped centreline by 20 cm in a bend.
  function edge(z, side) {
    const i = path.findIndex((p, k) => k && path[k - 1][1] >= z && p[1] <= z)
    if (i < 1) return
    const [a, b] = path[i - 1],
      [u, v] = path[i]
    const l = hypot(u - a, v - b),
      dx = (u - a) / l,
      dz = (v - b) / l
    const nx = side * dz,
      nz = -side * dx,
      x = a + ((z - b) * dx) / dz
    if (roadMargin(x, z) > -0.57 || !readStream(x, z, flow)) return
    let lo = 0.14,
      hi = 0.81
    for (let k = 0; k < 6; k++) {
      const f = (lo + hi) * 0.5
      if (readStream(x + nx * f, z + nz * f, flow) && flow.level > flow.bed)
        lo = f
      else hi = f
    }
    return { x, z, dx, dz, nx, nz, shore: lo, angle: atan2(dx, dz) }
  }
  function rock(e, along, offset, r, h, d, tint, roll) {
    const { x, z, dx, dz, nx, nz, angle, shore } = e
    const f = max(0.212 + r, shore + offset)
    const a = x + dx * along + nx * f,
      b = z + dz * along + nz * f
    if (roadMargin(a, b) > -d - 0.18 || !readStream(a, b, flow)) return
    const { level, bed } = flow
    const y = bed + h * (0.14 + rand() * 0.37)
    if (y + h < level - 0.086) return
    const yaw = angle + (rand() - 0.5) * 0.937
    if (r < 0.098)
      gravel.add(
        a,
        y - 0.13 * h,
        b,
        0.31 * sin(b),
        yaw,
        0.274 * cos(a),
        r,
        h,
        d,
        tint,
        level,
        0.745,
        'brook',
      )
    else stone(a, y, b, r, h, d, yaw, level, roll, false, tint, 'brook')
  }
  function plant(e, along, f, size, isFern) {
    const { x, z, dx, dz, nx, nz, angle } = e
    const a = x + dx * along + nx * f,
      b = z + dz * along + nz * f
    const r = 0.54 * size
    if (roadMargin(a, b) > -r - 0.19 || plantRoom(a, b) < r + 0.09) return
    const y = surface(a, b)
    const append = isFern ? ferns.add : grass.add
    append(
      a,
      y,
      b,
      (rand() - 0.5) * 0.31,
      angle + rand() * 5.7,
      (rand() - 0.5) * 0.28,
      size,
      size * (isFern ? 0.65 + 0.35 * rand() : 0.31 + 0.32 * rand()),
      size * (0.74 + 0.42 * rand()),
      pick(leaves),
    )
  }
  // Thin, broken streaks run along the leading edge of a rock and curl
  // behind it. Sample both edges on the real water as the slope changes.
  function wake(e, r, d) {
    const { x, z, dx, dz, nx, nz, shore } = e
    const center = max(0.212 + r, shore - 0.065)
    const phase = rand() * 8
    for (let band = 0; band < 2; band++) {
      let previous = false
      for (let j = 0; j <= 11; j++) {
        const t = j / 11
        const along = (t * 2.76 - 0.92) * d
        const f = center - (0.78 + 0.36 * sin(t * 3.9)) * r - 0.052 * band
        const w = (band ? 0.017 : 0.038) * sin(t * 3.14)
        const k = spray.length / 3
        for (let side of [-1, 1]) {
          const a = x + dx * along + nx * (f + side * w),
            b = z + dz * along + nz * (f + side * w)
          if (!readStream(a, b, flow) || flow.level - flow.bed < 0.011) break
          spray.push(a, flow.level + 0.004, b)
          ripple.push(t, side, phase + band, band ? 0.48 : 1)
        }
        const valid = spray.length / 3 === k + 2
        if (valid && previous) indices.push(k - 2, k, k - 1, k - 1, k, k + 1)
        previous = valid
      }
    }
  }
  // Focus ledges on the two views from the bridge. Irregular gaps between
  // outcrops leave quieter water and stretches of bare soil in between.
  for (const [z, side, r] of [
    [66.1, -1, 0.24],
    [69.6, 1, 0.296],
    [74.42, -1, 0.233],
    [77.2, 1, 0.257],
    [79.88, -1, 0.332],
    [81.1, 1, 0.212],
    [82.08, 1, 0.256],
    [83.36, -1, 0.219],
    [85.05, 1, 0.293],
    [86.85, -1, 0.323],
    [87.8, -1, 0.178],
    [88.34, 1, 0.174],
    [89.31, 1, 0.279],
    [90.49, -1, 0.234],
    [97.81, 1, 0.24],
    [98.71, -1, 0.312],
    [100.42, 1, 0.27],
    [101.61, -1, 0.235],
    [103.26, 1, 0.157],
    [103.88, 1, 0.292],
    [106.43, -1, 0.246],
    [108.78, -1, 0.234],
    [110.13, 1, 0.287],
    [113.7, -1, 0.234],
    [116.86, 1, 0.298],
    [119.31, -1, 0.207],
  ]) {
    const e = edge(z, side)
    if (!e) continue
    const h = r * (0.714 + 0.348 * rand()),
      d = r * (1.04 + 0.58 * rand())
    rock(e, 0, -0.065, r, h, d, pick(faces), 0.5 + 0.49 * rand())
    for (let j = 0; j < 4; j++) {
      const w = r * (0.31 + 0.36 * rand())
      const along = (j % 2 ? 1 : -1) * (d * 0.74 + w * 0.48 + 0.18 * rand())
      rock(
        e,
        along,
        rand() * 0.18 - 0.091,
        w,
        w * (0.56 + 0.4 * rand()),
        w * 1.42,
        pick(faces),
        0.63 + 0.38 * rand(),
      )
    }
    const count = 5 + Math.floor(rand() * 10)
    for (let j = 0; j < count; j++) {
      const w = 0.028 + 0.071 * rand() ** 1.72
      const along = 0.77 * d + rand() * (0.39 + r)
      rock(
        e,
        along,
        rand() * 0.19 - 0.068,
        w,
        w * 0.63,
        w * (1.1 + 0.39 * rand()),
        pick(pebbles),
        0.87,
      )
    }
    if (r > 0.21)
      plant(e, -d * 0.6, e.shore + r * 0.66, 0.58 + 0.362 * rand(), true)
    for (let j = 0; j < 3; j++)
      plant(
        e,
        (rand() - 0.5) * 1.61,
        e.shore + 0.076 + rand() * 0.438,
        0.356 + 0.649 * rand(),
        j === 0 && r > 0.27,
      )
    if (time && r > 0.19) wake(e, r, d)
  }
  // A low fringe of rushes in the damp hollows, tapering out well below
  // the sight line. Roots use the cut bank rather than the original DEM.
  for (let side of [-1, 1])
    for (let z = 64.4; z < 120.3; z += 0.31 + rand() * 0.74) {
      if (
        abs(z - 72.12) < 1.33 ||
        sin(z * 2.19 + side * 1.3) + 0.67 * cos(z * 3.31) < -0.71
      )
        continue
      const e = edge(z, side)
      if (!e) continue
      const f = e.shore + 0.092 + 0.26 * rand()
      plant(e, 0, f, 0.26 + 0.425 * rand(), false)
      if (rand() < 0.74)
        plant(e, 0.17, f + 0.156, 0.26 + 0.65 * rand(), rand() < 0.26)
    }
  // Small shingle banks collect where the flow slows. Each tapers at
  // both ends; the outer edge sits a few centimetres under the surface.
  for (const [z, side, length] of [
    [81.3, -1, 1.03],
    [84.5, -1, 1.19],
    [86.8, 1, 1.72],
    [89, -1, 0.89],
    [90.18, 1, 1.39],
    [97.34, -1, 0.85],
    [99.59, 1, 1.14],
    [102.2, -1, 1.24],
    [106, 1, 1.05],
  ]) {
    const p = edge(z, side)
    if (!p) continue
    const count = Math.ceil(length * 5)
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count
      const e = edge(z + length * (t - 0.5), side)
      if (!e) continue
      const r = 0.066 + 0.077 * rand() * sin(t * 3.14)
      rock(
        e,
        0,
        0.021 - 0.111 * rand(),
        r,
        r * 0.74,
        r * 1.15,
        pick(r > 0.098 ? faces : pebbles),
        0.923,
      )
      for (let j = 0; j < 6; j++) {
        const w = 0.024 + 0.05 * rand()
        rock(
          e,
          (rand() - 0.5) * 0.31,
          0.145 * rand() - 0.068,
          w,
          w * 0.78,
          w * 1.31,
          pick(pebbles),
          0.91,
        )
      }
      if (i % 3 === 0)
        plant(e, 0.068, e.shore + 0.03, 0.29 + 0.17 * rand(), false)
    }
  }
  if (indices.length) whitewater(spray, ripple, indices, time)
  gravel.send(shingle(), rockMaterial)
  grass.send(tuftShape(rand, true))
  ferns.send(tuftShape(rand, false))
}

// Six-sided river gravel with a dark underside embedded in the bank.
function shingle() {
  const p = [0.09, 0.87, 0.11, 0, -0.91, 0],
    chips = [0, 0.23, 0.31, -0.66],
    index = []
  for (let j = 0; j < 6; j++) {
    const a = j * 1.0472,
      k = j + 2,
      l = ((j + 1) % 6) + 2
    p.push(sin(a), 0.31 * sin(j * 2.6), cos(a) * (0.91 + 0.11 * sin(j)))
    chips.push(cos(j * 3.47), sin(j * 5.93))
    index.push(0, k, l, 1, l, k)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('chip', new T.Float32BufferAttribute(chips, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// One draw, sharing the river's clock. No flow updates or texture transfers.
function whitewater(p, uv, index, time) {
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  shape.setAttribute('rill', new T.Float32BufferAttribute(uv, 4))
  shape.setIndex(index)
  const material = new T.MeshBasicMaterial({
    color: 0xddebea,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  })
  material.forceSinglePass = true
  material.onBeforeCompile = (shader) => {
    shader.uniforms.clock = time
    shader.vertexShader =
      'attribute vec4 rill; varying vec4 wash;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nwash=rill;',
      )
    shader.fragmentShader =
      'uniform float clock; varying vec4 wash;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        float t=wash.x,side=wash.y;
        float u=27.*t+wash.z-14.*clock;
        float spray=sin(u+side*2.)+.64*cos(u*2.43-side*3.1)+.58*sin(13.1*t+wash.z);
        diffuseColor.a=.744*wash.w*(1.-side*side)*(1.-t*t)*smoothstep(-.65,1.12,spray);
      `,
      )
  }
  const mesh = new T.Mesh(shape, material)
  mesh.userData.tile = [-331.66, 92.61, 52]
  scene.add(mesh)
}
