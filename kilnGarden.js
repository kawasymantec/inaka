// The turn in the kiln street. Reuse the forest atlas and verge grass, with
// the near leaves, seed heads and trailing stems modelled on both sides.
import { T, ground, group, mesh, photo, scene } from './engine.js'
import { plantRoom } from './planting.js'
import { solar } from './vista.js'

const { sin, cos, PI } = Math

// Build one indexed surface per foliage sampler across both sides of the road.
function foliage(g, name) {
  const pos = [],
    uv = [],
    rgb = [],
    ids = []
  function point(x, y, z, u, v, tint, f) {
    pos.push(x, y, z)
    if (name) uv.push(Math.round(u * 65535), Math.round(v * 65535))
    rgb.push(tint.r * f, tint.g * f, tint.b * f)
    return pos.length / 3 - 1
  }
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    if (name) geo.setAttribute('uv', new T.Uint16BufferAttribute(uv, 2, true))
    const tint = Uint8Array.from(rgb, (f) => Math.min(255, Math.round(f * 255)))
    geo.setAttribute('color', new T.BufferAttribute(tint, 3, true))
    geo.setIndex(ids)
    geo.computeVertexNormals()
    const normal = Int16Array.from(geo.attributes.normal.array, (n) =>
      Math.round(n * 32767),
    )
    geo.setAttribute('normal', new T.BufferAttribute(normal, 3, true))
    const m = name ? photo(name) : new T.MeshLambertMaterial()
    m.vertexColors = true
    m.side = T.DoubleSide
    if (name) {
      m.alphaTest = 0.46
      m.alphaToCoverage = true
      m.onBeforeCompile = (shader) => {
        shader.uniforms.drift = solar.drift
        shader.uniforms.showers = solar.showers
        shader.vertexShader =
          'uniform float drift,showers;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
          #include <begin_vertex>
          float phase=drift*298.+dot(position.xz,vec2(.81,.48));
          transformed.x+=(.009+.014*showers)*sin(phase+.57*sin(phase*2.1)+position.y);`,
          )
        // Use a shared overhead component for the sprays. This softens seams
        // between neighbouring leaves regardless of which way we approach.
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <normal_fragment_begin>',
          `
          #include <normal_fragment_begin>
          normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.)+.455*normal);
          diffuseColor.rgb*=mix(vec3(.27,.38,.31),vec3(1.),smoothstep(.42,.93,diffuseColor.a));`,
        )
      }
    }
    const o = mesh(g, geo, m, 0, 0, 0)
    o.name = 'Kiln garden ' + (name || 'leaves')
    o.castShadow = name === 'canopy'
    o.layers.set(1)
    return o
  }
  return { point, ids, finish, pos }
}

export function kilnGarden() {
  const g = group(scene)
  g.userData.tile = [93, 205, 93]
  // Independent of the seed used by the rest of the village.
  let seed = 816
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const crowns = foliage(g, 'canopy'),
    grass = foliage(g, 'flower2'),
    grassRows = [],
    leaves = foliage(g)
  // Curl and taper panels towards a real branch junction. Only use the
  // leafy upper sections of the two broadleaf atlas cells, never the trunk.
  function spray([x, y, z], w, h, kind, color) {
    const tuft = kind === 2,
      layer = tuft ? grass : crowns
    const tint = new T.Color(color),
      a = rnd() * PI * 2
    for (let p = 0; p < 3; p++) {
      const r = a + p * 2.0944,
        c = cos(r),
        s = sin(r),
        flip = rnd() < 0.5
      const width = w * (0.9 + 0.18 * rnd()),
        height = h * (0.92 + 0.16 * rnd())
      for (let j = 0; j <= 3; j++)
        for (let i = 0; i <= 4; i++) {
          const u = i / 4,
            v = j / 3,
            edge = Math.abs(u - 0.5)
          const reach =
            width *
            (tuft
              ? 0.2 * sin(v * 2.49) + 0.153 * v - 0.72 * edge * edge
              : 0.155 + 0.176 * sin(PI * v) - 0.175 * v - 0.423 * edge * edge)
          const across =
            width *
            (u - 0.5) *
            (tuft ? 0.69 + v * 0.37 : 0.62 + 0.44 * sin(v * 2.61))
          const rise =
            height *
            (v - (tuft ? 0.09 : 0.27) - edge * edge * 0.41 + 0.057 * rnd())
          const U = flip ? 1 - u : u
          const k = layer.point(
            x + c * across + s * reach,
            y + rise,
            z - s * across + c * reach,
            tuft ? U : (8 + 613 * U) / 1254,
            tuft ? v : ((kind ? 8 : 633) + 610 * (0.247 + 0.753 * v)) / 1254,
            tint,
            0.53 + 0.61 * v,
          )
          if (i && j) layer.ids.push(k - 6, k - 5, k - 1, k - 5, k, k - 1)
        }
    }
  }
  function tuft(x, z, w) {
    // Include the outer corners of all three curved sprays and their
    // maximum wind excursion. The two shops above the kiln share a
    // narrow, sloping alley with this hand-planted garden.
    w = Math.min(w, (plantRoom(x, z) - 0.032) / 0.633)
    if (w > 0.065) {
      grassRows.push([x, z, w, w * 0.57])
      spray([x, ground(x, z), z], w, w * 0.57, 2, 0xb4bc92)
    }
  }
  // Hollow, tapered stems are part of the same batch as the folded leaves.
  // All open ends are buried in another branch, the ground or a crown.
  function stem(a, b, radius, color, n = 4, taper = 0.81) {
    const tint = new T.Color(color)
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const u = new T.Vector3(0, 0, 1)
    if (Math.abs(axis.z) > 0.9) u.set(1, 0, 0)
    u.cross(axis).normalize().multiplyScalar(radius)
    const v = new T.Vector3().crossVectors(axis, u)
    for (let j = 0; j < n; j++) {
      const angle = (j * 2 * PI) / n
      const d = u
        .clone()
        .multiplyScalar(cos(angle))
        .addScaledVector(v, sin(angle))
      const k = leaves.point(
        a[0] + d.x,
        a[1] + d.y,
        a[2] + d.z,
        0,
        0,
        tint,
        0.7,
      )
      leaves.point(
        b[0] + d.x * taper,
        b[1] + d.y * taper,
        b[2] + d.z * taper,
        0,
        0,
        tint,
        1,
      )
      const next = j === n - 1 ? k - 2 * j : k + 2
      leaves.ids.push(k, next, k + 1, k + 1, next, next + 1)
    }
  }
  function tree(x, z, h, r, turn, kind, depth = 1, lean = 0) {
    const firstBranch = leaves.pos.length,
      firstCrown = crowns.pos.length
    const root = ground(x, z)
    let trunk = [x, root - 0.09, z]
    const bark = 0x574431
    for (let j = 0; j < 7; j++) {
      const a = turn + 2.397 * j,
        t = j / 6
      const bendX = lean * (0.22 + 0.78 * t)
      const u = x + bendX + r * 0.134 * sin(turn + j * 1.2),
        v = z + bendX * 0.318 + r * 0.089 * cos(turn + j * 1.52)
      const joint = [u, root + h * (0.332 + 0.55 * t), v]
      stem(trunk, joint, r * (0.068 - 0.042 * t), bark, 7)
      const length = r * (0.67 - 0.51 * t * t) * (0.79 + 0.34 * rnd())
      const bend = [
        u + cos(a) * length * 0.62,
        joint[1] + h * 0.036,
        v + sin(a) * length * 0.62,
      ]
      const end = [
        u + cos(a + 0.25) * length,
        joint[1] + h * (0.06 + 0.03 * rnd()),
        v + sin(a + 0.25) * length,
      ]
      stem(joint, bend, r * (0.034 - 0.02 * t), bark, 5, 0.68)
      stem(bend, end, r * (0.022 - 0.011 * t), bark, 5, 0.52)
      const width = r * (1.09 + 0.33 * rnd())
      spray(
        end,
        width,
        width * (kind ? 0.57 : 0.49),
        kind,
        kind ? 0xcadaad : 0xe9ffd8,
      )
      trunk = joint
    }
    // The gardener has pruned the two sides facing the buildings. Compress
    // branches and crowns together along the line of the narrow planting bed.
    for (const [p, start] of [
      [leaves.pos, firstBranch],
      [crowns.pos, firstCrown],
    ]) {
      for (let i = start; i < p.length; i += 3) {
        const axis = z + (p[i] - x) * (lean ? 0.318 : 0.128)
        p[i + 2] = axis + (p[i + 2] - axis) * depth
      }
    }
    tuft(x - 0.1, z, 0.62 * r)
    tuft(x + 0.13, z + 0.17, 0.42 * r)
  }

  // Four triangles per leaf, folded along the midrib. Pale tips catch
  // light above the dark kiln brick, with darker new growth underneath.
  const sage = [0x33572b, 0x7c9349, 0xabb56b, 0x5d8038, 0x53652a].map(
    (c) => new T.Color(c),
  )
  const scarlet = [0xd72615, 0xf84522, 0xe7290c].map((c) => new T.Color(c))
  function leaf([x, y, z], a, length, rise, breadth, tint) {
    const c = cos(a),
      s = sin(a)
    const k = leaves.point(x, y, z, 0, 0, tint, 0.34)
    for (const side of [-1, 1])
      leaves.point(
        x + c * length * 0.48 + s * side * breadth,
        y + rise * 0.53,
        z + s * length * 0.48 - c * side * breadth,
        0,
        0,
        tint,
        side === 1 ? 0.87 : 0.62,
      )
    leaves.point(
      x + c * length * 0.48,
      y + rise * 0.57 + breadth * 0.57,
      z + s * length * 0.48,
      0,
      0,
      tint,
      1.13,
    )
    leaves.point(x + c * length, y + rise, z + s * length, 0, 0, tint, 0.98)
    leaves.ids.push(
      k,
      k + 1,
      k + 3,
      k,
      k + 3,
      k + 2,
      k + 1,
      k + 4,
      k + 3,
      k + 3,
      k + 4,
      k + 2,
    )
  }

  // Match the stepped sill heights in wallBetween, with each root inside
  // the property and the leaf tips outside the carriageway.
  function sill(x, z, X, Z, h) {
    const len = Math.hypot(X - x, Z - z),
      count = Math.ceil(len / 2.71),
      step = len / count
    const c = (X - x) / len,
      s = (Z - z) / len
    const heights = Array.from({ length: count }, (_, i) => {
      const mid = (i + 0.5) * step
      return ground(x + c * mid, z + s * mid) + h
    })
    return (t, offset, y) => {
      return [
        x + c * t + s * offset,
        heights[Math.floor(t / step)] + y,
        z + s * t - c * offset,
      ]
    }
  }
  const brick = sill(95.15, 188.39, 92.94, 194.61, 1.035)
  const plaster = sill(89.05, 206.63, 87.98, 210.02, 1.33)
  function trail(at, t, length) {
    spray(
      at(t, 0.09, 0.224),
      0.397 + 0.091 * rnd(),
      0.297 + 0.073 * rnd(),
      1,
      0xdfd2a8,
    )
    let prev = at(t, -0.27, 0.04)
    for (let j = 0; j < 4 + length; j++) {
      const p = at(
        t + 0.039 * sin(j * 0.85 + t),
        j === 0 ? -0.06 : j === 1 ? 0.14 : 0.301 + 0.012 * sin(j),
        j < 3 ? 0.237 : 0.14 - (j - 3) * 0.074,
      )
      stem(prev, p, 0.006, 0x536234)
      for (let k = 0; k < 3; k++) {
        const a = k * 2.09 + 1.31 * j + rnd()
        leaf(
          p,
          a,
          0.083 + 0.072 * rnd(),
          0.038 - 0.136 * rnd(),
          0.042 + 0.023 * rnd(),
          sage[Math.floor(5 * rnd())],
        )
      }
      prev = p
    }
  }
  tree(87.23, 203.98, 6.85, 1.34, -0.2, 0, 0.38, -0.57)
  tree(86.67, 207.55, 2.83, 0.96, 1.78, 1)
  for (const [t, w, k] of [
    [0.73, 0.86, 0],
    [1.46, 1.04, 0],
    [1.95, 0.64, 1],
    [3.74, 0.96, 0],
    [4.43, 1.24, 1],
    [5.19, 1.03, 0],
    [5.94, 0.77, 1],
  ]) {
    // Prune both ends of the wall, where it skirts a window. Allow
    // the leafy crown to extend across its coping on the street side.
    const root = brick(t, -0.036, 0.121)
    const width = Math.min(w, (plantRoom(root[0], root[2]) - 0.04) / 0.641)
    spray(root, width, w * 0.68, k, k ? 0xe2da99 : 0xe8f5be)
  }
  for (const [at, t, n] of [
    [brick, 1.16, 5],
    [brick, 1.35, 7],
    [brick, 1.52, 2],
    [brick, 3.86, 2],
    [brick, 4.12, 6],
    [brick, 4.33, 4],
    [brick, 4.51, 1],
    [brick, 5.71, 3],
    [plaster, 0.71, 6],
    [plaster, 0.92, 4],
    [plaster, 1.24, 2],
    [plaster, 2.93, 4],
    [plaster, 3.11, 2],
  ]) {
    trail(at, t, n)
  }
  for (const [at, t, w] of [
    [brick, 0.18, 0.33],
    [brick, 0.51, 0.21],
    [brick, 2.18, 0.38],
    [brick, 4.71, 0.42],
    [brick, 4.99, 0.28],
    [brick, 6.21, 0.43],
    [plaster, 0.12, 0.52],
    [plaster, 0.48, 0.33],
    [plaster, 3.08, 0.464],
    [plaster, 3.38, 0.47],
  ]) {
    const [x, , z] = at(t, 0.224, 0)
    tuft(x, z, w)
  }

  // The planter by the plaster shop faces the other way. Set the soil
  // inside a thin rim and vary the height of individual salvia spikes.
  const boxAt = sill(95.453, 206.38, 95.21, 207.66, 0.43)
  const length = Math.hypot(0.243, 1.28)
  const earth = new T.Color(0x392e20)
  for (const t of [0.043, length - 0.043])
    for (const d of [-0.184, 0.184]) {
      leaves.point(...boxAt(t, d, 0.031), 0, 0, earth, 1)
    }
  const base = leaves.pos.length / 3 - 4
  leaves.ids.push(base, base + 1, base + 2, base + 1, base + 3, base + 2)
  for (let i = 0; i < 24; i++) {
    const t = 0.079 + (length - 0.16) * (i / 24 + 0.03 * rnd())
    const h = 0.21 + 0.29 * rnd(),
      [x, y, z] = boxAt(t, (rnd() - 0.5) * 0.241, 0.03)
    const dx = (rnd() - 0.5) * 0.128,
      dz = (rnd() - 0.5) * 0.124
    const at = (k) => [x + dx * k, y + h * k, z + dz * k]
    stem(at(0), at(0.98), 0.004, 0x5b672b)
    for (let j = 0; j < 10; j++)
      leaf(
        at(0.054 * j + 0.02),
        j * 2.4 + i,
        0.137 - 0.006 * j,
        0.065 * rnd() - 0.023,
        0.038,
        sage[(i + j) % 4],
      )
    for (let j = 0; j < 12; j++)
      leaf(
        at(0.59 + 0.034 * j),
        j * 2.4 + i,
        0.056 - 0.0024 * j,
        0.052,
        0.022,
        scarlet[(i + j) % 3],
      )
  }
  // Planted pockets at each edge of the sloping alley between workshops.
  tree(99.74, 203.74, 2.33, 0.718, 2.82, 1, 0.68)
  tree(97.92, 205.07, 1.68, 0.505, 1.37, 0, 0.59)
  for (const [x, z, w] of [
    [100.57, 203.54, 0.69],
    [101.24, 203.71, 0.73],
    [98.41, 205.37, 0.74],
    [99.05, 205.54, 0.62],
    [99.61, 205.49, 0.77],
  ]) {
    spray([x, ground(x, z) + w * 0.12, z], w, w * 0.71, 0, 0xe8eac6)
    tuft(x - 0.21, z - 0.083, w * 0.55)
  }
  tuft(99.69, 203.47, 0.64)
  tuft(97.42, 205.36, 0.48)
  // The stepped garden wall below the first side lane is lined with
  // clipped shrubs, a tall garden tree at the gate, and cedar tips behind.
  for (const [x, z, h, r] of [
    [125.91, 132.91, 3.375, 1.4],
    [124.72, 135.88, 3.91, 1.31],
    [122.926, 139.84, 2.895, 1.529],
    [121.77, 142.71, 3.224, 1.421],
    [119.787, 146.49, 5.854, 1.128],
    [117.691, 151.23, 3.493, 1.317],
    [118.84, 156.48, 4.155, 1.27],
    [115.36, 138.61, 2.476, 1.28],
    [112.46, 143.01, 3.133, 1.091],
  ])
    tree(x, z, h, r, z * 0.97, 1, 0.72)
  for (let j = 0; j < 23; j++) {
    const z = 134.55 + j * 0.68
    if (z > 144.1 && z < 147) continue
    const x = 120.7 - (z - 135.1) * 0.449 + 3.86
    spray(
      [x, ground(x, z) + 1.608 + rnd() * 0.38, z],
      1.42,
      1.093,
      j % 2,
      0xe0f5ad,
    )
  }
  crowns.finish()
  grass.finish().userData.grassRows = grassRows
  leaves.finish()
}
