// Low-entry utility bicycle. Metres, front towards -Z, right pedal at +X.
// All moving groups are referenced to the same crank, grips and hub centres
// that the rider and the tyre contact calculation use.
import { T, group, mesh, ball, line, cyl, box, bake } from './engine.js'

const { PI, sin, cos } = Math
export const tyre = 0.3235,
  hub = 0.528,
  tread = 0.0195
export const crankY = 0.291,
  crankZ = 0.062,
  crankArm = 0.154
export const gripX = 0.224,
  gripY = 0.982,
  gripZ = -0.311
export const headY = 0.706,
  headZ = -0.397
export const steeringAxis = new T.Vector3(0, 1, 0.305).normalize()
const maroon = 0x772e30,
  faded = 0x904640,
  stripe = 0xc09c6a
const steel = 0x92938a,
  rim = 0xc5c3b7,
  dark = 0x4a4943,
  rust = 0x754936
const rubber = 0x242321,
  brown = 0x45322c,
  wire = 0x66605a
const sides = [-1, 1]
const trim = new T.MeshPhongMaterial({
  vertexColors: true,
  specular: 0x252422,
  shininess: 23,
})
const dull = new T.MeshLambertMaterial({ vertexColors: true })

// A small tile stores abrasion, bare metal and oxide. Sample it in local
// metres so the same pits look the same size on a bolt and on a mudguard.
function enamel() {
  let seed = 1927107
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const n = 256,
    pixels = new Uint8Array(n * n * 4)
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = 211 + 44 * rand()
    pixels[i + 3] = 255
  }
  for (let i = 0; i < 506; i++) {
    const x = n * rand(),
      y = n * rand(),
      s = rand() ** 5 * 5.2 + 0.45,
      chip = i % 5 === 0
    const dx = rand() - 0.5,
      dy = rand() - 0.5
    for (let j = -9; j <= 9; j++)
      for (let k = -9; k <= 9; k++) {
        const along = j * dx + k * dy,
          across = j * dy - k * dx
        const d = chip ? Math.hypot(along * 1.7, across * 10) : Math.hypot(j, k)
        const w = Math.min(1, 1.32 * rand() + 0.61 - d / s)
        if (w <= 0) continue
        const o =
          4 * ((Math.floor(x + j) & 255) + ((Math.floor(y + k) & 255) << 8))
        pixels[o + 1] = Math.max(pixels[o + 1], 255 * w)
        pixels[o + 2] = chip ? rand() * 81 : 143 + 112 * rand()
      }
  }
  const map = new T.DataTexture(pixels, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  const material = new T.MeshPhongMaterial({
    map,
    vertexColors: true,
    specular: 0x58564f,
    shininess: 36,
  })
  material.onBeforeCompile = (s) => {
    const varying = 'varying vec3 wearPoint,wearAxis;\n'
    s.vertexShader =
      varying +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      wearPoint=position*3.86;
      wearAxis=normal*normal;
    `,
      )
    s.fragmentShader =
      varying +
      s.fragmentShader
        .replace('#include <map_fragment>', '')
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 w=wearAxis*wearAxis;
      w/=max(.0001,w.x+w.y+w.z);
      vec3 wear=texture2D(map,wearPoint.yz).rgb*w.x+texture2D(map,wearPoint.zx).rgb*w.y+texture2D(map,wearPoint.xy).rgb*w.z;
      vec3 scratch=mix(vec3(.41,.359,.253),vec3(.125,.039,.019),smoothstep(.15,.67,wear.b));
      diffuseColor.rgb=mix(diffuseColor.rgb,scratch,wear.g)*wear.r;
    `,
        )
        .replace(
          '#include <specularmap_fragment>',
          `
      #include <specularmap_fragment>
      specularStrength*=wear.r*(1.-wear.g*.77);
    `,
        )
  }
  return material
}
const paint = enamel()
function join(g, mat = paint, cast = true) {
  const obj = bake(g, cast)
  obj.material = mat
  if (!cast) obj.layers.set(1)
  return obj
}
function rod(g, c, x, y, z, r, len, n = 10) {
  const o = cyl(g, c, x, y, z, r, len, r, n)
  o.rotation.z = PI * 0.5
  return o
}
function tube(g, c, r, points, n = 12, sides = r > 0.01 ? 9 : 5) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  mesh(g, new T.TubeGeometry(curve, n, r, sides), c, 0, 0, 0)
}
function hoop(g, c, x, y, z, r, w, n = 48, t = 6) {
  const o = mesh(g, new T.TorusGeometry(r, w, t, n), c, x, y, z)
  o.rotation.y = PI * 0.5
}
function wheel(g, z, front) {
  const carrier = group(g, 0, tyre, z)
  carrier.name = front ? 'front wheel' : 'rear wheel'
  const y = tyre - tread
  hoop(carrier, rubber, 0, 0, 0, y, tread, 56, 10)
  hoop(carrier, steel, 0, 0, 0, 0.2845, 0.0087)
  for (const s of sides) {
    hoop(carrier, 0x79746b, s * 0.0177, 0, 0, 0.298, 0.0018, 48, 4)
    hoop(carrier, rim, s * 0.0071, 0, 0, 0.2865, 0.0024, 48, 4)
    rod(carrier, rim, s * 0.034, 0, 0, 0.033, 0.006)
  }
  rod(carrier, wire, 0, 0, 0, front ? 0.019 : 0.031, 0.103)
  if (!front) rod(carrier, dark, -0.048, 0, 0, 0.055, 0.018, 16)
  join(carrier, trim)
  const spokes = group(carrier)
  for (let i = 0; i < 36; i++) {
    const a = (i * PI) / 18,
      b = a + (i % 4 < 2 ? 0.81 : -0.81)
    line(
      spokes,
      i % 5 ? steel : rust,
      [i % 2 ? 0.035 : -0.035, 0.031 * cos(b), 0.031 * sin(b)],
      [0, 0.282 * cos(a), 0.282 * sin(a)],
      0.00104,
      4,
    )
  }
  line(spokes, dark, [0, 0.282, 0], [0, 0.249, 0], 0.0037, 6)
  const reflect = group(spokes, 0, -0.08, front ? -0.203 : 0.203)
  reflect.rotation.x = front ? -0.335 : 0.335
  box(reflect, dark, 0, 0, 0, 0.009, 0.067, 0.024)
  box(reflect, 0xbc731f, 0, 0, 0, 0.011, 0.061, 0.019)
  join(spokes, dull, false)
  return carrier
}

// A rolled U-section of galvanised sheet. The aft lip has been torn and
// pushed back against the stays. Even at the dent it clears the tyre.
function guard(g, z, begin, end) {
  const p = [],
    indices = []
  const profile = [
    [-0.028, 0.333],
    [-0.029, 0.341],
    [-0.024, 0.346],
    [-0.011, 0.351],
    [0.011, 0.351],
    [0.024, 0.346],
    [0.029, 0.341],
    [0.028, 0.333],
    [0.025, 0.334],
    [0.023, 0.343],
    [0, 0.348],
    [-0.023, 0.343],
    [-0.025, 0.334],
  ]
  const n = profile.length
  for (let j = 0; j <= 40; j++)
    for (let i = 0; i < n; i++) {
      const [x, r] = profile[i],
        k = p.length / 3,
        h = j * n + ((i + 1) % n)
      let angle = begin + ((end - begin) * j) / 40
      const buckling = z > 0 ? Math.exp(-(((angle - 1.18) / 0.125) ** 2)) : 0
      const split = z > 0 && j === 40 && x < -0.008
      if (split) angle -= x < -0.023 ? 0.16 : 0.044
      const radius =
        r - buckling * (0.005 - 0.13 * x) + 0.0013 * cos(34 * angle)
      p.push(
        x + 0.009 * buckling - 0.002 * sin(9 * angle),
        tyre + radius * cos(angle),
        z + radius * sin(angle),
      )
      if (j) indices.push(k - n, k, h - n, k, h, h - n)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(g, geo, steel, 0, 0, 0)
  for (const s of sides) {
    line(
      g,
      wire,
      [s * 0.054, tyre, z],
      [
        s * 0.027,
        tyre + 0.341 * cos(end - 0.247),
        z + 0.341 * sin(end - 0.247),
      ],
      0.0034,
    )
    rod(g, rust, s * 0.056, tyre, z, 0.016, 0.008, 8)
    rod(g, rim, s * 0.063, tyre, z, 0.0115, 0.013, 6)
  }
}
function saddle(g) {
  line(g, rim, [0, 0.611, 0.159], [0, 0.694, 0.183], 0.0145)
  for (const s of sides) {
    line(g, dark, [s * 0.016, 0.676, 0.183], [s * 0.026, 0.69, 0.088], 0.005)
    line(g, dark, [s * 0.016, 0.676, 0.183], [s * 0.057, 0.664, 0.264], 0.005)
    for (let i = 0; i < 5; i++)
      cyl(
        g,
        i === 1 ? rust : wire,
        s * 0.057,
        0.667 + i * 0.0067,
        0.264,
        0.018,
        0.0039,
        0.018,
        9,
      )
  }
  const seat = group(g)
  ball(seat, rubber, 0, 0.702, 0.202, 0.108, 0.029, 0.113, true)
  ball(seat, 0x4d3930, 0, 0.71, 0.207, 0.106, 0.025, 0.111, true)
  ball(seat, brown, 0, 0.711, 0.11, 0.048, 0.023, 0.09, true)
  ball(seat, 0x342720, 0, 0.701, 0.104, 0.049, 0.019, 0.089, true)
  // Black repair tape, flaking vinyl and the folded edge below the springs.
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.21) * 0.406
      ball(
        seat,
        steel,
        s * 0.104 * cos(a),
        0.699,
        0.205 + 0.108 * sin(a),
        0.0036,
        0.0035,
        0.0032,
      )
    }
  }
  ball(
    seat,
    0x211e1c,
    0.048,
    0.712,
    0.287,
    0.038,
    0.015,
    0.024,
    true,
  ).rotation.y = -0.45
  ball(seat, 0xa28c63, -0.081, 0.72, 0.257, 0.008, 0.003, 0.007)
  join(seat, trim)
}
function rack(g) {
  for (const s of sides) {
    for (const z of [0.446, 0.678])
      line(g, steel, [s * 0.055, tyre, hub], [s * 0.066, 0.701, z], 0.0055)
    tube(
      g,
      steel,
      0.0054,
      [
        [0, 0.598, 0.159],
        [s * 0.036, 0.667, 0.259],
        [s * 0.065, 0.699, 0.363],
        [s * 0.066, 0.702, 0.754],
        [s * 0.061, 0.702, 0.778],
        [0, 0.702, 0.785],
      ],
      14,
    )
    line(g, wire, [s * 0.026, 0.703, 0.354], [s * 0.026, 0.703, 0.764], 0.0042)
  }
  for (const z of [0.355, 0.528, 0.711, 0.76])
    rod(g, steel, 0, 0.701, z, 0.0045, 0.134, 6)
  box(g, wire, 0, 0.702, 0.788, 0.119, 0.058, 0.017)
  box(g, 0x811d18, 0, 0.703, 0.798, 0.107, 0.045, 0.006)
  for (let i = 0; i < 11; i++)
    box(g, 0xad3323, (i - 5) * 0.009, 0.703, 0.802, 0.003, 0.038, 0.002)
  // Sun-faded braided luggage bungee. Wrap beneath each rail, show the
  // hooks and a couple of frayed nylon strands against the red reflector.
  const ties = group(g)
  for (const s of sides) {
    const points = [
      [s * 0.055, 0.662, 0.452],
      [s * 0.072, 0.711, 0.437],
      [-s * 0.068, 0.713, 0.61],
      [-s * 0.077, 0.705, 0.622],
      [-s * 0.065, 0.693, 0.631],
      [s * 0.067, 0.691, 0.654],
      [s * 0.074, 0.702, 0.663],
      [s * 0.066, 0.717, 0.668],
      [-s * 0.053, 0.715, 0.744],
      [-s * 0.067, 0.684, 0.734],
    ]
    tube(ties, s === 1 ? 0x566c64 : 0x51665d, 0.005, points, 36)
    tube(
      ties,
      0x8e937b,
      0.0013,
      points.map(([x, y, z]) => [x, y + 0.0042, z - 0.001]),
      32,
      4,
    )
    tube(
      ties,
      wire,
      0.0029,
      [
        [-s * 0.066, 0.69, 0.729],
        [-s * 0.076, 0.688, 0.72],
        [-s * 0.074, 0.706, 0.714],
        [-s * 0.063, 0.709, 0.711],
        [-s * 0.058, 0.703, 0.711],
      ],
      9,
    )
  }
  for (let i = 0; i < 4; i++)
    line(
      ties,
      0xacaa8f,
      [0.065, 0.687, 0.729],
      [0.07 + 0.009 * sin(3 * i), 0.654 - 0.009 * cos(i), 0.728 + i * 0.003],
      0.0011,
      4,
    )
  join(ties, trim)
}
function frame(g) {
  const bb = [0, crankY, crankZ]
  rod(g, dark, ...bb, 0.033, 0.12)
  line(g, maroon, bb, [0, 0.643, 0.166], 0.017, 12)
  pipeBand(g)
  tube(
    g,
    maroon,
    0.026,
    [
      bb,
      [0, 0.286, -0.052],
      [0, 0.319, -0.119],
      [0, 0.414, -0.152],
      [0, 0.539, -0.205],
      [0, 0.621, -0.279],
      [0, 0.671, -0.365],
      [0, 0.685, -0.404],
    ],
    20,
    12,
  )
  tube(
    g,
    faded,
    0.01,
    [
      [0, 0.39, 0.092],
      [0, 0.35, 0.008],
      [0, 0.329, -0.049],
      [0, 0.343, -0.109],
    ],
    9,
    7,
  )
  for (const s of sides) {
    tube(
      g,
      stripe,
      0.0015,
      [
        [s * 0.024, 0.307, -0.108],
        [s * 0.026, 0.364, -0.139],
        [s * 0.026, 0.445, -0.163],
        [s * 0.026, 0.529, -0.199],
        [s * 0.026, 0.605, -0.259],
        [s * 0.024, 0.66, -0.347],
      ],
      11,
      4,
    )
    line(g, maroon, [s * 0.019, crankY, crankZ], [s * 0.05, tyre, hub], 0.01)
    line(g, maroon, [s * 0.012, 0.618, 0.153], [s * 0.05, tyre, hub], 0.0095)
  }
  const headAt = (y) => [0, y, headZ + (y - headY) * 0.305]
  line(g, maroon, headAt(0.609), headAt(0.806), 0.022, 12)
  for (const y of [0.613, 0.735, 0.773, 0.807])
    line(
      g,
      y > 0.7 && y < 0.8 ? stripe : steel,
      headAt(y),
      headAt(y + 0.011),
      0.0234,
      12,
    )
  // Fully enclosed chaincase, pressed edge and a chipped locking ring.
  rod(g, faded, 0.061, crankY, crankZ, 0.093, 0.031, 32)
  rod(g, maroon, 0.061, tyre, hub, 0.061, 0.031, 22)
  box(g, faded, 0.061, 0.313, 0.295, 0.03, 0.12, 0.465).rotation.x = -0.071
  hoop(g, steel, 0.078, crankY, crankZ, 0.08, 0.0025, 32, 4)
  for (const y of [0.269, 0.358])
    line(g, stripe, [0.077, y, 0.132], [0.077, y + 0.026, 0.55], 0.0022)
  for (const z of [0.168, 0.314, 0.495])
    rod(g, wire, 0.078, 0.318, z, 0.005, 0.0045, 6)
  const lock = []
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10 - 0.5) * PI
    lock.push([0.052 * sin(a), 0.596 + 0.039 * cos(a), 0.297 - 0.033 * cos(a)])
  }
  tube(g, dark, 0.011, lock, 13, 7)
  for (const s of sides) {
    line(g, dark, [s * 0.052, 0.596, 0.297], [s * 0.049, 0.529, 0.352], 0.01)
    line(g, wire, [s * 0.049, 0.532, 0.348], [s * 0.029, 0.49, 0.312], 0.007)
  }
  box(g, 0x94897d, 0.041, 0.564, 0.27, 0.018, 0.034, 0.045)
  rod(g, dark, 0.051, 0.564, 0.27, 0.008, 0.003)
  guard(g, hub, -1.33, 1.97)
  rack(g)
  saddle(g)
  box(g, rubber, 0, 0.255, 0.87, 0.049, 0.062, 0.018)
  ball(g, 0x961c15, 0, 0.259, 0.883, 0.023, 0.023, 0.009, true)
  ball(g, 0xcd4d37, 0, 0.264, 0.888, 0.016, 0.012, 0.006, true)
  box(g, 0xb6893e, 0.004, 0.35, 0.879, 0.038, 0.041, 0.003)
  for (let j = 0; j < 3; j++)
    box(g, dark, 0.004, 0.358 - j * 0.009, 0.881, 0.027, 0.003, 0.001)
  join(g)
}
function pipeBand(g) {
  for (const y of [0.517, 0.532, 0.612, 0.636]) {
    const z = 0.062 + (y - 0.291) * 0.295
    line(
      g,
      y > 0.55 ? steel : stripe,
      [0, y, z],
      [0, y + 0.008, z + 0.0024],
      0.0179,
      10,
    )
  }
}

function basket(g) {
  const wirework = group(g)
  // Horizontal courses run around the rounded corners of a tapered basket.
  // The left side is bent inwards, with one rung missing by the front lip.
  function corner(x, t, z) {
    const dent = t * t * Math.exp(-((x + 0.56) ** 2) * 5 - (z + 1) ** 2 * 3)
    return [
      x * (0.158 + t * 0.046) + dent * 0.026,
      0.733 + t * 0.237 - 0.034 * dent,
      -0.648 + z * (0.118 + t * 0.032) + dent * 0.039,
    ]
  }
  function ring(parent, t, r) {
    const coords = []
    for (let j = 0; j < 4; j++) {
      const n = j % 2 === 0 ? 7 : 4
      for (let i = 0; i <= n; i++) {
        const l = 0.9 * ((i * 2) / n - 1)
        const [x, z] =
          j === 0 ? [l, -1] : j === 1 ? [1, l] : j === 2 ? [-l, 1] : [-1, -l]
        coords.push(corner(x, t, z))
      }
    }
    coords.push(coords[0])
    tube(parent, t === 1 ? wire : dark, r, coords, 36, r > 0.003 ? 6 : 4)
  }
  ring(g, 0, 0.0043)
  ring(g, 1, 0.005)
  for (let i = 1; i < 9; i++) ring(wirework, i / 9, 0.00129)
  for (const s of sides) {
    for (let j = -8; j <= 8; j++) {
      const x = j / 9
      const f = s < 0 && j === -5 ? 0.86 : 1
      if (s < 0 && j < 1)
        tube(
          wirework,
          wire,
          0.00128,
          [corner(x, 0, s), corner(x, 0.5, s), corner(x, f, s)],
          4,
          4,
        )
      else
        line(
          wirework,
          j % 5 ? dark : rust,
          corner(x, 0, s),
          corner(x, f, s),
          0.00136,
          4,
        )
    }
    for (let j = -6; j <= 6; j++)
      line(wirework, wire, corner(s, 0, j / 7), corner(s, 1, j / 7), 0.0013, 4)
    for (const k of sides)
      line(
        g,
        wire,
        corner(s * 0.96, 0, k * 0.96),
        corner(s * 0.96, 1, k * 0.96),
        0.0031,
        6,
      )
    line(g, steel, [s * 0.057, tyre, -hub], [s * 0.125, 0.731, -0.704], 0.0056)
    line(g, wire, [s * 0.054, 0.734, -0.535], [s * 0.046, 0.87, -0.514], 0.005)
    line(g, dark, [s * 0.046, 0.87, -0.514], [0, 0.87, -0.346], 0.005)
  }
  box(g, wire, 0, 0.729, -0.648, 0.312, 0.01, 0.232)
  box(g, dark, 0, 0.803, -0.52, 0.114, 0.097, 0.012)
  for (let i = -4; i <= 4; i++)
    line(
      wirework,
      steel,
      [0.032 * i, 0.735, -0.741],
      [0.032 * i, 0.735, -0.53],
      0.0022,
      4,
    )
  // Sun-bleached plastic tape holds together two separated top wires.
  for (let j = 0; j < 6; j++) {
    const p = corner(-0.72 + j * 0.043, 1, -1)
    rod(wirework, j % 2 ? 0x917456 : 0x9e8264, ...p, 0.0067, 0.011).rotation.y =
      0.21
  }
  join(wirework, trim, false)
}
function steering(g) {
  guard(g, -hub, -0.791, 1.766)
  for (const s of sides) {
    tube(g, maroon, 0.012, [
      [s * 0.05, tyre, -hub],
      [s * 0.046, 0.423, -0.491],
      [s * 0.036, 0.582, -0.444],
      [0, 0.627, -0.42],
    ])
    line(g, wire, [s * 0.019, 0.598, -0.562], [s * 0.02, 0.614, -0.527], 0.009)
    tube(
      g,
      steel,
      0.0046,
      [
        [s * 0.021, 0.599, -0.556],
        [s * 0.049, 0.637, -0.54],
        [s * 0.039, 0.673, -0.494],
        [0, 0.676, -0.431],
      ],
      8,
    )
  }
  line(g, rim, [0, 0.803, -0.367], [0, 0.933, -0.327], 0.0136, 12)
  line(g, steel, [0, 0.923, -0.327], [0, 0.947, -0.416], 0.0137, 10)
  rod(g, steel, 0, 0.946, -0.416, 0.0194, 0.058)
  for (const s of sides) {
    tube(
      g,
      rim,
      0.011,
      [
        [0, 0.946, -0.416],
        [s * 0.088, 0.951, -0.413],
        [s * 0.139, 0.977, -0.379],
        [s * 0.154, gripY, -0.331],
        [s * 0.17, gripY, gripZ],
        [s * 0.281, gripY, gripZ],
      ],
      16,
    )
    rod(g, brown, s * gripX, gripY, gripZ, 0.0164, 0.112)
    for (const d of [-0.056, 0.056])
      rod(g, steel, s * (gripX + d), gripY, gripZ, 0.017, 0.004)
    for (let i = 0; i < 9; i++)
      rod(
        g,
        0x574334,
        s * (gripX - 0.046 + 0.0116 * i),
        gripY,
        gripZ,
        0.0172,
        0.0024,
      )
    box(g, dark, s * 0.156, gripY - 0.012, gripZ - 0.007, 0.02, 0.024, 0.034)
    tube(
      g,
      steel,
      0.0053,
      [
        [s * 0.156, gripY - 0.01, gripZ - 0.019],
        [s * 0.169, gripY - 0.016, gripZ - 0.042],
        [s * 0.186, gripY - 0.022, gripZ - 0.052],
        [s * 0.262, gripY - 0.026, gripZ - 0.046],
      ],
      9,
    )
    // Brake housings hang in two different arcs in front of the stem.
    tube(
      g,
      rubber,
      0.00245,
      [
        [s * 0.154, gripY - 0.015, gripZ - 0.03],
        [s * 0.12, 0.943, -0.421],
        [s * 0.067, 0.91, -0.489],
        [s * 0.029, 0.777, -0.413],
        [s * 0.038, 0.699, -0.452],
        [s * 0.024, 0.655, -0.512],
      ],
      15,
    )
  }
  cyl(g, rubber, -0.138, gripY + 0.013, -0.36, 0.021, 0.013)
  ball(g, 0xcfcaba, -0.138, gripY + 0.026, -0.36, 0.023, 0.016, 0.023, true)
  box(g, dark, -0.148, gripY + 0.017, -0.333, 0.014, 0.008, 0.019)
  // Dynamo lamp fixed to the left fork. Tarnish around the glass bezel.
  line(g, dark, [-0.047, 0.453, -0.486], [-0.068, 0.569, -0.681], 0.0045)
  ball(g, wire, -0.068, 0.57, -0.69, 0.044, 0.042, 0.062, true)
  ball(g, steel, -0.068, 0.57, -0.723, 0.044, 0.042, 0.031, true)
  const lens = new T.MeshPhongMaterial({
    color: 0xd1ceaf,
    emissive: 0xffd397,
    emissiveIntensity: 0,
  })
  ball(g, lens, -0.068, 0.57, -0.732, 0.039, 0.036, 0.027, true)
  box(g, 0xe3dfca, -0.067, 0.578, -0.757, 0.033, 0.011, 0.002)
  basket(g)
  join(g)
  return lens
}
function transmission(g) {
  const axle = group(g, 0, crankY, crankZ)
  rod(axle, dark, 0, 0, 0, 0.012, 0.202)
  const pedals = []
  for (const s of sides) {
    line(axle, steel, [s * 0.092, 0, 0], [s * 0.099, s * crankArm, 0], 0.0114)
    rod(axle, wire, s * 0.103, s * crankArm, 0, 0.0075, 0.052)
    rod(axle, dark, s * 0.096, 0, 0, 0.015, 0.02)
    rod(axle, rim, s * 0.109, 0, 0, 0.012, 0.009, 6)
    const part = group(g, s * 0.151, crankY, crankZ)
    part.name = 'pedal ' + s
    box(part, rubber, 0, 0, 0, 0.098, 0.018, 0.077)
    for (const k of sides) {
      box(part, 0xd08022, 0, 0, k * 0.039, 0.076, 0.011, 0.003)
      for (let i = -2; i <= 2; i++)
        box(part, dark, 0, k * 0.009, i * 0.015, 0.091, 0.005, 0.003)
    }
    join(part, trim)
    pedals.push(part)
  }
  join(axle)
  return { pedals, axle }
}
function stand(g) {
  const arm = group(g, -0.069, tyre, hub)
  line(arm, wire, [0, 0, 0], [-0.124, -0.286, 0.035], 0.0081)
  line(arm, steel, [-0.005, -0.045, 0.016], [-0.056, -0.081, 0.074], 0.0048)
  line(arm, wire, [-0.124, -0.286, 0.035], [-0.144, -0.287, 0.086], 0.0074)
  box(arm, rubber, -0.128, -0.287, 0.046, 0.025, 0.013, 0.039)
  join(arm)
  return arm
}
function farModel() {
  const g = new T.Group(),
    bb = [0, crankY, crankZ]
  line(g, maroon, bb, [0, 0.722, 0.192], 0.018, 5)
  line(g, maroon, bb, [0, 0.65, -0.411], 0.028, 5)
  line(g, maroon, bb, [0, tyre, hub], 0.017, 5)
  line(g, maroon, [0, 0.632, 0.161], [0, tyre, hub], 0.013, 5)
  line(g, maroon, [0, tyre, -hub], [0, 0.806, -0.365], 0.019, 5)
  line(g, steel, [0, 0.788, -0.372], [0, gripY, gripZ], 0.015, 5)
  rod(g, dark, 0, gripY, gripZ, 0.016, 0.57, 5)
  ball(g, brown, 0, 0.71, 0.191, 0.103, 0.03, 0.122)
  box(g, wire, 0, 0.87, -0.65, 0.367, 0.203, 0.25)
  box(g, steel, 0, 0.705, 0.55, 0.133, 0.012, 0.41)
  box(g, 0x9e1f14, 0, 0.705, 0.785, 0.103, 0.043, 0.017)
  for (const s of sides) {
    const z = s * hub
    hoop(g, rubber, 0, tyre, z, tyre - tread, tread, 24, 5)
    line(g, dark, [0, tyre, z], [0, 0.716, z], 0.011, 5)
    for (let j = 0; j < 6; j++) {
      const a = (PI * j) / 6,
        u = 0.285 * cos(a),
        v = 0.285 * sin(a)
      line(g, wire, [0, tyre - u, z - v], [0, tyre + u, z + v], 0.0016, 4)
    }
  }
  join(g, trim)
  return g
}
export function grannyFrame(g) {
  const body = group(g),
    lod = new T.LOD(),
    near = new T.Group()
  body.add(lod)
  lod.addLevel(near, 0)
  lod.addLevel(farModel(), 28, 0.08)
  const steeringJoint = group(near, 0, headY, headZ)
  const bars = group(steeringJoint, 0, -headY, -headZ)
  const lens = steering(bars)
  frame(group(near))
  const rear = wheel(near, hub, false)
  const front = wheel(bars, -hub, true)
  const contacts = sides.map(() => new T.Vector3()),
    soles = sides.map(() => new T.Vector3())
  const kick = stand(near)
  const crank = transmission(near)
  return {
    body,
    steeringJoint,
    rear,
    front,
    kick,
    lens,
    contacts,
    soles,
    ...crank,
  }
}
