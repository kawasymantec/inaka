// A small timber hall, not a rebuilt magistrate's house. Weathered board
// sides, lattice glass, white gable, two tiers of tile and a hood over the
// explanation panel are visible in the 2017 and 2025 views. Dimensions,
// rear elevation, framing behind the eaves and colours are inferred.
import { T, group, mesh, box, line, bake, photo, texture } from './engine.js'
import { darkGlass } from './reflections.js'
import { shadeGround } from './groundShade.js'

const { sin, PI, abs } = Math
const signs = [-1, 1]
const beam = 0x705743,
  soot = 0x3b312b,
  rim = 0x534a40,
  tile = 0x494b48
const panels = [0x937561, 0x917461, 0x79604d, 0x866853, 0x836956, 0x8e725b]

// Bake first to retain one draw per surface. Project UVs in the local frame:
// boards have grain along the long axis, cut stone has a consistent scale on
// all sides. Use the existing scans for a soft grain, not as painted doors.
export function finishSurface(parts, wood = false) {
  const axes = []
  if (wood) {
    let end = 0
    parts.traverse((o) => {
      if (!o.isMesh || o.material.userData.reflects || o.material.map) return
      const { x, y, z } = o.scale
      const axis = new T.Vector3(
        +(x >= y && x >= z),
        +(y > x && y >= z),
        +(z > x && z > y),
      )
      axis.applyQuaternion(o.quaternion)
      end += o.geometry.attributes.position.count
      const a = abs(axis.x),
        b = abs(axis.y),
        c = abs(axis.z)
      axes.push([end, a > b && a > c ? 0 : b > c ? 1 : 2])
    })
  }
  const surface = bake(parts)
  if (!surface) return
  const m = (surface.material = photo(wood ? 'm2' : 'land0'))
  m.vertexColors = true
  m.bumpMap = m.map
  m.bumpScale = wood ? 0.00053 : 0.00183
  m.customProgramCacheKey = () => (wood ? 'kiyo-cedar' : 'kiyo-grit')
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      wood
        ? `
      vec3 fibre=texture2D(map,vMapUv).rgb*vec3(9.6,15.2,19.3);
      diffuseColor.rgb*=clamp(.505+.462*fibre,.524,1.48);
    `
        : `
      vec3 grit=texture2D(map,vMapUv).rgb;
      float weathering=texture2D(map,vMapUv.yx*.467+vec2(.316,.751)).g;
      vec3 mottled=diffuseColor.rgb*clamp(grit*vec3(6.2,6.8,7.5)+.219,.31,1.74);
      diffuseColor.rgb=mix(mottled,mottled*vec3(.39,.53,.214),1.-smoothstep(.056,.114,weathering+grit.g*.152));
    `,
    )
  }
  if (!wood) shadeGround(m)
  const { position: p, normal: n } = surface.geometry.attributes
  const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
  let part = 0
  for (let i = 0; i < p.count; i++) {
    const x = abs(n.getX(i)),
      y = abs(n.getY(i)),
      z = abs(n.getZ(i)),
      face = x > y && x > z ? 0 : y > z ? 1 : 2
    if (wood) {
      if (i >= axes[part][0]) part++
      const axis = axes[part][1]
      const v = axis === face ? (face + 1) % 3 : axis
      uv.setXY(
        i,
        p.getComponent(i, 3 - face - v) * 0.468 + ((part * 0.582) % 1),
        p.getComponent(i, v) * 0.529 + ((part * 0.273) % 1),
      )
    } else {
      uv.setXY(
        i,
        p.getComponent(i, face === 0 ? 2 : 0) * 0.92,
        p.getComponent(i, face === 1 ? 2 : 1) * 0.92,
      )
    }
  }
  surface.geometry.setAttribute('uv', uv)
}

function strut(g, tint, x1, y1, x2, y2, z, w, d) {
  const o = box(
    g,
    tint,
    (x1 + x2) / 2,
    (y1 + y2) / 2,
    z,
    Math.hypot(x2 - x1, y2 - y1),
    w,
    d,
  )
  o.rotation.z = Math.atan2(y2 - y1, x2 - x1)
  return o
}
function roofs(root, wood, trim, detail) {
  const pos = [],
    uv = [],
    ids = [],
    rgb = []
  // A separate return skirt beneath the long upper gable. Course pitch
  // around 24 cm, with a slight lift at each corner of the hip.
  function panel(side, sideways, upper) {
    const cols = 12,
      rows = upper ? 6 : 3
    const span = sideways ? 2.83 : 2.43
    const low = upper ? 3.088 : 2.397
    for (let j = 0; j <= rows; j++) {
      const v = j / rows
      const along = upper ? 3.175 : span + 0.546 - 1.15 * v
      const reach = upper
        ? 2.456 * (1 - v)
        : (sideways ? 2.976 : 3.376) - 1.15 * v
      for (let i = 0; i <= cols; i++) {
        const s = (i * 2) / cols - 1
        const h =
          low +
          (upper ? 1.11 : 0.476) * v -
          0.041 * sin(PI * v) +
          0.046 * s ** 6
        const k = pos.length / 3
        const a = s * along,
          b = side * reach
        pos.push(sideways ? b : a, h, sideways ? a : b)
        uv.push(
          ((sideways ? -1 : 1) * side * a) / 1.76 + 0.49,
          v * (upper ? 1.243 : 0.585) + 0.016,
        )
        const tint =
          (upper ? 1 : 0.66 + 0.34 * (1 - v)) *
          (1.01 + 0.07 * sin(i * 3 + j * 0.8))
        rgb.push(tint * 0.89, tint * 0.88, tint * 0.85)
        if (i && j) {
          const q = k - cols - 2
          if (sideways ? side === -1 : side === 1)
            ids.push(q, q + 1, k, q, k, k - 1)
          else ids.push(q, k, q + 1, q, k - 1, k)
        }
      }
    }
    const len = upper ? 6.35 : (span + 0.546) * 2,
      reach = upper ? 2.456 : sideways ? 2.976 : 3.376
    // Deep, dark fascia and the projecting semi-cylindrical rolls of the
    // eaves. The upper ridge and the four corner hips have their own caps.
    const edge = group(
      trim,
      sideways ? reach * side : 0,
      low,
      sideways ? 0 : reach * side,
      (sideways ? PI / 2 : 0) + (side < 0 ? PI : 0),
    )
    box(edge, soot, 0, -0.101, -0.083, len, 0.147, 0.144)
    box(edge, 0x6e6555, 0, -0.069, -0.017, len + 0.018, 0.049, 0.031)
    const rolls = group(
      detail,
      edge.position.x,
      edge.position.y,
      edge.position.z,
      edge.rotation.y,
    )
    const count = Math.round(len / 0.238)
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count - 0.5
      const x = u * len,
        y = 0.046 * (2 * u) ** 6
      box(rolls, tile, x, y - 0.022, -0.04, len / count - 0.003, 0.046, 0.163)
      line(
        rolls,
        i % 3 ? 0x515352 : 0x454643,
        [x, y + 0.078, -0.21],
        [x, y, 0.093],
        0.056,
        7,
      )
      line(rolls, 0x333632, [x, y, 0.086], [x, y, 0.096], 0.039, 7)
    }
  }
  for (let s of signs) {
    panel(s, true, true)
    panel(s, true, false)
    panel(s, false, false)
    // The top of the white gable closes against the slope, including the
    // low infill at the junction of the lower roof.
    const front = s * 2.614
    const gable = new T.Shape()
    gable.moveTo(-2.261, 3.057)
    gable.lineTo(0, 4.119)
    gable.lineTo(2.261, 3.057)
    gable.closePath()
    const plaster = new T.ExtrudeGeometry(gable, {
      depth: 0.131,
      bevelEnabled: false,
    })
    mesh(trim, plaster, 0xccc4ac, 0, 0, front - 0.0655)
    box(wood, beam, 0, 3.056, front + s * 0.103, 4.243, 0.132, 0.155)
    box(wood, soot, 0, 2.865, front + s * 0.022, 4.171, 0.249, 0.141)
    box(wood, rim, 0, 3.599, front + s * 0.115, 0.153, 1.108, 0.154)
    for (let k of signs) {
      const a = k * 2.474
      strut(wood, rim, 0, 4.101, a, 3.015, s * 3.122, 0.15, 0.161)
      strut(wood, 0x302d2b, 0, 4.21, a, 3.093, s * 3.197, 0.092, 0.066)
      strut(wood, beam, 0, 4.12, a, 3.032, s * 2.713, 0.151, 0.118)
      box(wood, beam, k * 0.985, 3.361, s * 2.727, 0.102, 0.601, 0.116)
      line(
        trim,
        tile,
        [k * 1.86, 2.862, s * 2.26],
        [k * 2.998, 2.464, s * 3.397],
        0.079,
        9,
      )
      // End of the shallow wing roof, over the central sliding doors.
      if (s === 1)
        strut(
          wood,
          0x665244,
          k * 0.87,
          2.21,
          k * 1.313,
          2.035,
          2.793,
          0.112,
          0.133,
        )
    }
    box(trim, 0x464442, 0, 4.292, s * 3.174, 0.353, 0.261, 0.116)
    line(
      trim,
      0x64635c,
      [0, 4.309, s * 3.216],
      [0, 4.309, s * 3.294],
      0.129,
      10,
    )
    line(
      trim,
      0x343737,
      [0, 4.309, s * 3.294],
      [0, 4.309, s * 3.306],
      0.081,
      10,
    )
    for (let i = -8; i <= 8; i++) {
      box(
        wood,
        rim,
        s * 2.349,
        2.438,
        i * 0.344,
        1.231,
        0.089,
        0.077,
      ).rotation.z = -s * 0.369
      if (abs(i) < 8)
        box(
          wood,
          rim,
          i * 0.337,
          2.438,
          s * 2.759,
          0.076,
          0.089,
          1.236,
        ).rotation.x = s * 0.37
      box(
        wood,
        soot,
        s * 2.16,
        3.101,
        i * 0.36,
        0.721,
        0.101,
        0.094,
      ).rotation.z = -s * 0.422
    }
    box(trim, 0x393331, s * 1.205, 3.492, 0, 2.659, 0.107, 6.29).rotation.z =
      -s * 0.422
    box(trim, 0x3b3229, s * 2.378, 2.524, 0, 1.273, 0.089, 5.12).rotation.z =
      -s * 0.385
    box(trim, 0x44382d, 0, 2.524, s * 2.778, 5.714, 0.089, 1.274).rotation.x =
      s * 0.385
  }
  box(trim, 0x31322f, 0, 4.203, 0, 0.26, 0.127, 6.53)
  for (let k = 0; k < 3; k++)
    box(
      trim,
      k % 2 ? 0x434445 : 0x565656,
      0,
      4.172 + k * 0.052,
      0,
      0.295 - k * 0.02,
      0.034,
      6.44,
    )
  line(trim, tile, [0, 4.33, 3.248], [0, 4.33, -3.248], 0.093, 10)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(ids)
  g.computeVertexNormals()
  const m = photo('m1')
  m.vertexColors = true
  m.bumpMap = m.map
  m.bumpScale = 0.0057
  mesh(root, g, m, 0, 0, 0)
}

// Generate original lettering on a pale ceramic insert. No photographic
// panel or transcription of the visitors' leaflet is included.
function plaque(root, wood) {
  const x = -1.438,
    y = 1.473,
    z = 2.68
  box(wood, 0x372f28, x, y + 0.026, z, 0.426, 0.532, 0.063)
  for (const s of signs) {
    box(wood, 0x433934, x + s * 0.193, y, z + 0.05, 0.034, 0.462, 0.046)
    box(wood, rim, x, y + s * 0.206, z + 0.05, 0.393, 0.036, 0.046)
    strut(
      wood,
      0x352f27,
      x,
      y + 0.372,
      x + s * 0.253,
      y + 0.241,
      z + 0.035,
      0.043,
      0.154,
    )
  }
  const map = texture(384, 432, (a, w, h) => {
    a.fillStyle = '#e3e0cd'
    a.fillRect(0, 0, w, h)
    a.textBaseline = 'middle'
    a.textAlign = 'center'
    const copy = [
      '清正公堂　由来',
      '加藤清正公を祀る',
      '小さなお堂です。',
      '大川内山の陶工が',
      '信仰を寄せた地に',
      '今も大イチョウが',
      'そびえています。',
    ]
    copy.forEach((col, i) => {
      const x = i ? 345 - i * 49 : 342
      a.font = (i ? 33 : 41) + 'px "Noto Serif CJK JP",serif'
      a.fillStyle = i ? '#374562' : '#172741'
      Array.from(col).forEach((ch, j) =>
        a.fillText(ch, x, (i ? 64 : 42) + j * (i ? 42 : 47)),
      )
    })
    a.strokeStyle = '#777469'
    a.lineWidth = 8
    a.strokeRect(2, 2, w - 4, h - 4)
  })
  const panel = mesh(
    root,
    new T.PlaneGeometry(0.362, 0.389),
    new T.MeshLambertMaterial({ map }),
    x,
    y,
    z + 0.044,
  )
  panel.castShadow = false
  panel.layers.set(1)
}

function lattice(wood, center, width, height, base, z, count) {
  const y = base + height / 2
  for (let k = 0; k <= count; k++) {
    const end = k === 0 || k === count
    box(
      wood,
      end ? beam : panels[k % 5],
      center + width * (k / count - 0.5),
      y,
      z,
      end ? 0.057 : 0.022,
      height,
      0.045,
    )
  }
  for (let k = 0; k <= 7; k++)
    box(
      wood,
      k % 3 ? panels[k % 5] : beam,
      center,
      base + (height * k) / 7,
      z + 0.011,
      width,
      k === 0 || k === 7 ? 0.067 : 0.021,
      0.038,
    )
}

export function buildHall(root, rock, detail) {
  const wood = group(root),
    trim = group(root)
  // Stone sill blocks and a short, solid doorstep.
  box(rock, 0x626052, 0, 0.089, 0, 4.317, 0.298, 5.263)
  box(rock, 0x777262, 0, 0.086, 2.84, 1.96, 0.236, 0.544)
  box(rock, 0x898371, 0, 0.036, 3.18, 2.094, 0.122, 0.288)
  box(wood, soot, 0, 0.293, 0, 4.322, 0.162, 5.239)
  box(wood, 0x3c3026, 0, 2.471, 0, 4.241, 0.812, 5.223)
  // Opaque glazing with the same sky, ridge and village probe as the glass
  // on the street. The wooden lattice stands proud of it on both sides.
  box(root, darkGlass, 0, 1.403, 2.556, 4.166, 1.396, 0.036)
  for (let side of signs) {
    const x = side * 2.096
    for (let i = 0; i < 28; i++) {
      const z = -2.511 + i * 0.186
      box(wood, panels[(i * 2 + side + 1) % 5], x, 1.28, z, 0.113, 1.991, 0.183)
    }
    box(wood, rim, x, 0.377, 0, 0.161, 0.134, 5.338)
    box(wood, rim, x, 2.302, 0, 0.182, 0.21, 5.728)
    box(wood, soot, side * 1.95, 2.874, 0, 0.125, 0.424, 5.146)
    for (let j = -2; j <= 2; j++) {
      const z = j * 1.289
      box(rock, 0x8c897a, x, 0.134, z, 0.309, 0.318, 0.316)
      box(wood, beam, x, 1.323, z, 0.182, 2.122, 0.175)
    }
    const sideWindow = group(wood, x, 0, 1.876, (side * PI) / 2)
    const glass = group(root, x, 0, 1.876, (side * PI) / 2)
    box(glass, darkGlass, 0, 1.474, 0.065, 0.929, 1.345, 0.047)
    lattice(sideWindow, 0, 0.921, 1.35, 0.802, 0.104, 5)
    box(wood, beam, 0, 2.228, side * 2.636, 4.68, 0.195, 0.204)
    box(wood, beam, side * 1.005, 1.22, 2.636, 0.129, 2.078, 0.119)
    for (let k = 0; k < 2; k++) {
      const u = side * (0.497 + k * 1.062),
        w = k ? 1.018 : 0.978,
        z = k ? 2.596 : 2.613
      lattice(wood, u, w, 1.36, 0.76, z, 5)
      for (let j = -2; j <= 2; j++)
        box(
          wood,
          panels[j + 2],
          u + (j * w) / 5,
          0.534,
          z - 0.025,
          w * 0.2 - 0.003,
          0.412,
          0.059,
        )
      box(wood, rim, u, 0.711, z + 0.008, w, 0.079, 0.086)
      box(wood, rim, u, 0.368, z + 0.008, w, 0.081, 0.076)
    }
    // Iron catches, copper straps and pins, exposed rafters.
    box(trim, 0x2e2b23, side * 0.101, 1.151, 2.654, 0.084, 0.151, 0.021)
    line(
      trim,
      0x3f3529,
      [side * 0.103, 1.109, 2.69],
      [side * 0.103, 1.194, 2.69],
      0.011,
    )
    for (const h of [0.721, 2.159])
      for (let j = 0; j < 3; j++)
        box(
          trim,
          0x47413b,
          side * (0.081 + j * 0.941),
          h,
          2.674,
          0.059,
          0.047,
          0.014,
        )
  }
  for (let i = 0; i < 23; i++)
    box(
      wood,
      panels[i % 5],
      (i - 11) * 0.183,
      1.231,
      -2.536,
      0.18,
      1.886,
      0.124,
    )
  box(wood, 0x453a32, 0, 1.218, 2.636, 0.062, 1.942, 0.056)
  box(wood, beam, 0, 0.287, 2.641, 4.378, 0.121, 0.202)
  plaque(root, wood)
  roofs(root, wood, trim, detail)
  bake(detail, false).layers.set(1)
  finishSurface(wood, true)
  bake(trim)
}
