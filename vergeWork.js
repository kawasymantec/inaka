// The bend immediately west of the little bridge on 陶祖通り坂.
// Distances are metres. The verge and its fittings are scenic placements.
import {
  T,
  pi,
  ground,
  place,
  group,
  box,
  cyl,
  mesh,
  texture,
  bake,
} from './engine.js'
import { block } from './collision.js'
import { bindReflection } from './reflections.js'

const { sin, cos, max, min } = Math
const mirrorX = 147.2

function roadsideMirror() {
  const x = mirrorX,
    z = 88.44
  const pole = place(x, z, 3.04)
  const orange = 0xc55719,
    rim = 0xe66f25,
    zinc = 0x767872
  cyl(pole, 0x727268, 0, 0.044, 0, 0.128, 0.225, 0.147)
  cyl(pole, 0x464640, 0, 0.158, 0, 0.075, 0.021)
  cyl(pole, orange, 0, 1.448, 0, 0.051, 2.595, 0.057)
  for (const y of [0.66, 0.86, 1.06]) {
    cyl(pole, 0x302d26, 0, y, 0, 0.057, 0.098)
    cyl(pole, 0xe4e1c3, 0, y + 0.094, 0, 0.057, 0.09)
  }
  const plate = texture(96, 344, (c, w, h) => {
    c.fillStyle = '#e9e7d7'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#b63012'
    c.beginPath()
    c.moveTo(48, 20)
    c.lineTo(89, 91)
    c.lineTo(7, 91)
    c.fill()
    c.textAlign = 'center'
    c.font = 'bold 78px "Noto Sans CJK JP",sans-serif'
    c.fillText('注', 48, 178)
    c.fillText('意', 48, 266)
    c.fillStyle = '#393b36'
    c.font = 'bold 17px "Noto Sans CJK JP",sans-serif'
    c.fillText('伊万里市', 48, 327)
  })
  for (const y of [1.42, 1.919, 2.52, 2.691]) {
    cyl(pole, zinc, 0, y, 0, 0.059, 0.032)
    box(pole, zinc, 0, y, 0.051, 0.09, 0.042, 0.071)
  }
  box(pole, zinc, 0, 1.67, 0.091, 0.18, 0.64, 0.018)
  mesh(
    pole,
    new T.PlaneGeometry(0.176, 0.633),
    new T.MeshLambertMaterial({ map: plate }),
    0,
    1.67,
    0.101,
  )
  const head = group(pole, 0, 2.61, 0.192)
  head.rotation.x = 0.18
  const disk = (c, z, r, d, back = r, n = 32) => {
    cyl(head, c, 0, 0, z, r, d, back, n).rotation.x = pi / 2
  }
  disk(zinc, -0.091, 0.135, 0.056, 0.124, 16)
  disk(orange, -0.02, 0.397, 0.116, 0.348)
  disk(rim, 0.035, 0.4, 0.028)
  disk(0x302e29, 0.046, 0.38, 0.019)
  // Use the existing reflection probe. A spherical cap gives the convex
  // sweep across the glass without a second render of the village.
  const glass = new T.MeshLambertMaterial({ color: 0x485152 })
  glass.userData.reflects = true
  glass.onBeforeCompile = (shader) => {
    bindReflection(shader)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 nMirror=inverseTransformDirection(normal,viewMatrix);
      vec3 inRay=normalize((vec4(-vViewPosition,0.)*viewMatrix).xyz);
      outgoingLight=.09*outgoingLight+vec3(.845,.88,.89)*landscape(reflect(inRay,nMirror),length(vViewPosition));
      #include <opaque_fragment>
    `,
    )
  }
  const lens = new T.SphereGeometry(0.94, 36, 8, 0, 2 * pi, 0, 0.401)
  lens.rotateX(pi / 2)
  mesh(head, lens, glass, 0, 0, -0.808)
  // A folded lip shields the top of the mirror from the afternoon sun.
  const hood = new T.CylinderGeometry(
    0.406,
    0.395,
    0.188,
    20,
    1,
    true,
    -1.16,
    2.32,
  )
  hood.rotateX(-pi / 2)
  mesh(head, hood, orange, 0, 0, 0.086)
  mesh(head, hood.clone().scale(-0.994, 0.994, 1), 0x85350f, 0, 0, 0.086)
  for (let i = 0; i < 6; i++) {
    const theta = ((0.5 + i) * pi) / 3
    cyl(
      head,
      zinc,
      0.387 * sin(theta),
      0.387 * cos(theta),
      0.052,
      0.008,
      0.01,
      0.008,
      6,
    ).rotation.x = pi / 2
  }
  bake(pole)
  block(x, z, 0.128, 0.128, false, 0, 3)
  return pole
}

// A single indexed mesh contains all three swaths. Each vertex knows its
// own landing point on the sloped bank and when the sickle passes its stem.
// The shadow pass follows exactly the same fall and breeze as the leaves.
function foliage(time, cut) {
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  const depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    side: T.DoubleSide,
  })
  const bend = (shader) => {
    shader.uniforms.vergeTime = time
    shader.uniforms.swath = cut
    shader.vertexShader =
      `attribute vec4 landing;
      uniform float vergeTime,swath;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float swept=clamp((swath-landing.w)*1.33,0.,1.);
      float angle=swept*swept*(1.51-.51*swept)*1.5707963;
      float lift=max(0.,position.y-.092);
      float wind=sin(position.x*1.06+.44*position.z-1.86*vergeTime);
      float flick=sin(position.x*3.32-position.z*4.14-3.44*vergeTime);
      transformed.xz+=lift*lift*vec2(.011+.036*wind+.01*flick,.019*wind-.008*flick);
      transformed.xz=mix(transformed.xz,landing.xz,sin(angle));
      transformed.y=mix(landing.y,position.y,cos(angle));
    `,
      )
  }
  depth.onBeforeCompile = bend
  material.onBeforeCompile = (shader) => {
    bend(shader)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
      #include <normal_fragment_begin>
      // Thin blades transmit some of the light striking their reverse.
      normal=normalize(.58*normal+mat3(viewMatrix)*vec3(0.,.82,0.));
    `,
    )
  }
  return { material, depth }
}

function verge(targets, time, cut) {
  let seed = 241238
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const site = place(targets[1].x, targets[1].z)
  const base = site.position
  const soil = (x, z) => ground(base.x + x, base.z + z) - base.y
  const pos = [],
    tint = [],
    landing = [],
    index = []
  const rgb = new T.Color()
  let release, hinge, layX, layZ, pile, front
  function vertex(x, y, z, c, light, falls = true) {
    pos.push(x, y, z)
    rgb.setHex(c)
    tint.push(rgb.r * light, rgb.g * light, rgb.b * light)
    if (falls) {
      const h = max(0, y - hinge)
      const X = x + layX * (h + 0.029),
        Z = z + layZ * (h + 0.029)
      const rest = soil(X, Z) + pile + 0.026 * h + 0.027 * sin(h * 4.2)
      landing.push(X, rest, Z, release)
    } else landing.push(x, y, z, 4)
  }
  // A folded, tapering strip with an off-centre light-catching midrib.
  function leaf(x, y, z, r, length, width, rise, sag, c, light, falls) {
    const dx = cos(r),
      dz = sin(r),
      twist = (random() - 0.5) * 1.28
    // Shorter, trampled leaves on the path side, clear of the player's feet.
    if (dz < 0) length = min(length, (z - front + 0.312) / -dz)
    for (let j = 0; j <= 4; j++) {
      const u = j / 4,
        run = length * u * (0.32 + 0.68 * u)
      const X = x + dx * run,
        Z = z + dz * run
      const Y = max(y + length * u * (rise - sag * u), soil(X, Z) + 0.031)
      const w = width * (j === 4 ? 0.016 : 0.26 + 0.74 * sin(u * pi + 0.23))
      const roll = twist * (u - 0.34)
      const k = pos.length / 3
      const strength = light * (0.72 + 0.45 * u)
      vertex(X - dz * w, Y + w * roll, Z + dx * w, c, strength * 0.82, falls)
      vertex(X, Y + w * 0.33, Z, c, strength * 1.31, falls)
      vertex(X + dz * w, Y - w * roll, Z - dx * w, c, strength, falls)
      if (j)
        index.push(
          k - 3,
          k,
          k - 2,
          k - 2,
          k,
          k + 1,
          k - 2,
          k + 1,
          k - 1,
          k - 1,
          k + 1,
          k + 2,
        )
    }
  }

  function stalk(x, z, r, height, flower) {
    const y = soil(x, z),
      s = sin(r),
      c = cos(r)
    let lean = 0.042 + random() * 0.146
    if (s < 0) lean = min(lean, (z - front + 0.225) / -s)
    const straw = random() < 0.09
    const hue = straw ? 0xa58c51 : random() < 0.56 ? 0x728438 : 0x607734
    const stem = straw ? 0xa59758 : 0x849144
    const shade = 0.72 + random() * 0.45
    const q = 0.055 + random() * 0.054
    hinge = y + q
    const radius = 0.0025 + random() * 0.0018
    // The lower section does not move. Its cut surface only becomes
    // visible after the blades part and the loose stems fall away.
    const start = pos.length / 3
    for (let j = 0; j <= 5; j++) {
      const u = max(0, (j - 2) / 3)
      const X = x + c * lean * u * u,
        Z = z + s * lean * u * u
      const Y = j === 0 ? y - 0.035 : hinge + (height - q) * u
      const w = radius * (1 - 0.58 * u)
      const k = pos.length / 3
      for (let i = 0; i < 3; i++) {
        const a = r + (i * 2 * pi) / 3
        vertex(
          X + w * cos(a),
          Y,
          Z + w * sin(a),
          j === 1 ? 0xcfbe7b : stem,
          shade * (j === 0 ? 0.28 : 0.64 + 0.43 * u),
          j >= 2,
        )
        if (j && j !== 2) {
          const a = k + i,
            b = k + ((i + 1) % 3)
          index.push(a - 3, a, b - 3, b - 3, a, b)
        }
      }
    }
    index.push(start + 3, start + 5, start + 4)
    const blades = height > 0.54 ? 5 : 3
    for (let i = 0; i < blades; i++) {
      const u = 0.04 + ((i + random() * 0.52) * 0.77) / blades
      const len = (0.144 + 0.13 * random()) * (0.62 + height * 0.59)
      leaf(
        x + c * lean * u * u,
        hinge + (height - q) * u,
        z + s * lean * u * u,
        r + pi * i + random() * 0.45,
        len,
        0.0055 + random() * 0.006,
        0.68 + random() * 0.55,
        0.82 + 0.56 * random() - 0.38 * u,
        hue,
        shade * (0.62 + 0.56 * u),
        true,
      )
    }
    if (!flower) return
    // Curved cylindrical seed heads of green foxtail. The few longer
    // bristles interrupt the outline, particularly in low summer sun.
    const length = 0.049 + 0.061 * random()
    const head = straw ? 0xc7ac69 : random() < 0.36 ? 0x9ba645 : 0xb8b85e
    const angle = 0.17 + 0.57 * random()
    const radiusHead = 0.005 + random() * 0.004
    for (let j = 0; j <= 5; j++) {
      const u = j / 5,
        a = angle + 0.82 * u
      const along = lean + length * u * sin(angle + 0.41 * u)
      const X = x + c * along,
        Y = y + height + length * u * cos(angle + 0.41 * u),
        Z = z + s * along
      const w = radiusHead * (0.26 + 0.74 * sin(pi * u))
      const k = pos.length / 3
      for (let i = 0; i < 5; i++) {
        const b = (2 * pi * i) / 5 + 0.29 * j
        const side = w * cos(b),
          tilt = w * sin(b)
        vertex(
          X + side * s + tilt * c * cos(a),
          Y - tilt * sin(a),
          Z - side * c + tilt * s * cos(a),
          head,
          shade * (0.61 + random() * 0.61),
        )
        if (j) {
          const p = k + i,
            n = k + ((i + 1) % 5)
          index.push(p - 5, p, n - 5, n - 5, p, n)
        }
      }
      if (j > 0 && j < 5)
        for (let side of [-1, 1]) {
          const n = pos.length / 3
          vertex(
            X + s * w * side * 1.7 + c * 0.005,
            Y + 0.008,
            Z - c * w * side * 1.7 + s * 0.005,
            head,
            1.18,
          )
          const a = k + (side < 0 ? 2 : 0)
          index.push(a, a + 1, n)
        }
    }
  }

  targets.forEach((p, i) => {
    // Uneven clumps along the shoulder, with the tallest shoots behind
    // the toes of the person working from the north side.
    front = p.z - base.z
    for (let j = 0; j < 17; j++) {
      const u = (j + random()) / 17
      // Keep the cutting line in front of Haru. Taper just the end of the
      // first swath and lay its clippings along the concrete mirror foot.
      const x = p.x - base.x + (u - 0.5) * 1.11 - (i === 0 ? 0.064 * u * u : 0)
      const z = front + 0.042 + (random() - 0.5) * 0.383
      const bend = 1 - T.MathUtils.smoothstep(mirrorX - base.x - x, 0.56, 1.18)
      const height = (0.69 + random() * 0.2) * (0.91 + 0.09 * sin(pi * u))
      const n = 3 + Math.floor(random() * 3)
      for (let k = 0; k < n; k++) {
        const r = random() * 2 * pi
        const heading = 0.28 + random() * 0.99
        const angle = heading + (pi * 0.5 - heading) * bend
        release = i + 0.154 * u + 0.071 * random()
        layX = 0.82 * cos(angle)
        layZ = 0.72 * sin(angle)
        pile = 0.012 + 0.052 * random()
        const tall = k === 0 || random() < 0.27
        stalk(
          x + cos(r) * 0.056,
          z + sin(r) * 0.047,
          r,
          height * (tall ? 0.83 + random() * 0.19 : 0.36 + 0.43 * random()),
          tall && random() < 0.64,
        )
      }
      // Short basal leaves and old straw remain below the sweep of the blade.
      for (let k = 0; k < 7; k++) {
        const dead = random() < 0.33
        const a = 2.4 * k + random() * 0.81
        leaf(
          x,
          soil(x, z),
          z,
          a,
          0.06 + random() * 0.124,
          dead ? 0.005 : 0.013,
          dead ? 0.39 : 0.82,
          dead ? 0.46 : 0.58,
          dead ? 0x8c7446 : 0x516632,
          0.42 + random() * 0.41,
          false,
        )
      }
    }
  })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute(
    'color',
    new T.Uint8BufferAttribute(
      tint.map((v) => min(255, Math.round(v * 255))),
      3,
      true,
    ),
  )
  geometry.setAttribute('landing', new T.Float32BufferAttribute(landing, 4))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  geometry.boundingSphere.radius += 0.7
  const { material, depth } = foliage(time, cut)
  const patch = mesh(site, geometry, material, 0, 0, 0)
  patch.customDepthMaterial = depth
  patch.layers.set(1)
  return site
}

export function createVergeWork() {
  const targets = [
    [146.4, 88.25],
    [145.3, 88.25],
    [144.2, 88.12],
  ].map(([x, z]) => ({ x, z, y: ground(x, z) + 0.5 }))
  const time = { value: 0 },
    sweep = { value: 0 }
  const pole = roadsideMirror(),
    grass = verge(targets, time, sweep)
  function update(t, focus, cut, progress) {
    const r2 = (focus.x - 145.3) ** 2 + (focus.z - 88.25) ** 2
    pole.visible = r2 < 116 * 116
    grass.visible = r2 < 42 * 42
    if (!grass.visible) return
    time.value = t
    sweep.value = cut + progress
  }
  return { targets, update }
}
