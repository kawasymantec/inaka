import { hairMotion } from './ponytail.js'
import {
  T,
  contactShade,
  pi,
  box,
  group,
  place,
  mesh,
  ball,
  cyl,
  line,
  bake,
  photo,
  texture,
} from './engine.js'
import { skirtMotion } from './schoolSkirt.js'
import { roadLevel } from './wading.js'
import { bindReflection, darkGlass } from './reflections.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const { sin, cos, abs, min, max, sqrt } = Math
const sides = [-1, 1]
const white = 0xc8c6bd,
  iron = 0x6f6b63,
  rubber = 0x232326
const X = 0.897,
  Z = 0.95
const round = (parent, c, x, y, z, w, h, d, r = 0.017) =>
  mesh(parent, new RoundedBoxGeometry(w, h, d, 1, r), c, x, y, z)

// Coordinates are in the 820-unit atlas grid, independent of image resolution.
// The four glass openings, wheel arches and undercarriage are actual openings
// in the bodywork. Only the surrounding painted steel uses the photo.
function panels(parent, material) {
  const points = [],
    uv = [],
    faces = []
  function panel(...row) {
    const i = points.length / 3
    faces.push(i, i + 1, i + 2)
    if (row.length === 4) faces.push(i, i + 2, i + 3)
    for (const [x, y, z, u = 0, v = 0] of row) {
      points.push(x, y, z)
      uv.push(u / 820, 1 - v / 820)
    }
  }
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    const part = mesh(parent, geo, material, 0, 0, 0)
    if (material.transparent) {
      part.castShadow = false
      part.receiveShadow = false
      part.renderOrder = 1
    }
    return part
  }
  return { panel, finish }
}

function glazing() {
  // Reuse the street's moving local probe. A weak green tint and the
  // grazing-angle reflection leave the opposite window and driver visible.
  const pane = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    depthWrite: false,
  })
  pane.userData.reflects = true
  pane.onBeforeCompile = (shader) => {
    bindReflection(shader)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 I=normalize(-(vec4(vViewPosition,0.)*viewMatrix).xyz);
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      float f=pow(1.-clamp(abs(dot(N,I)),0.,1.),3.);
      outgoingLight=landscape(reflect(I,N),length(vViewPosition))*vec3(.72,.848,.88)+vec3(.006,.011,.012);
      diffuseColor.a=(.242+.666*f)*(gl_FrontFacing?1.:.43);
      #include <opaque_fragment>
    `,
    )
  }
  return pane
}

// Each horizontal section has two outside vertices and two on the seal.
// Keep the gasket, sash and pane on the same hinge when the door swings out.
function windowFrame(parent, sheet, pane, rows, point, reverse = false) {
  const glass = panels(parent, pane)
  let last,
    open = false
  for (const [v, L, R] of rows) {
    const frame = [point(0, v, -1), point(L, v), point(R, v), point(0, v, 1)]
    if (last) {
      const edge = (i) => [last[i], last[i + 1], frame[i + 1], frame[i]]
      sheet.panel(...edge(0))
      sheet.panel(...edge(2))
      if (L === undefined || !open) sheet.panel(...edge(1))
      else glass.panel(...(reverse ? edge(1).reverse() : edge(1)))
      if (L !== undefined) {
        if (open) {
          for (const i of [1, 2])
            line(
              parent,
              rubber,
              last[i].slice(0, 3),
              frame[i].slice(0, 3),
              0.013,
              6,
            )
        } else
          line(
            parent,
            rubber,
            frame[1].slice(0, 3),
            frame[2].slice(0, 3),
            0.015,
            6,
          )
      } else if (open)
        line(parent, rubber, last[1].slice(0, 3), last[2].slice(0, 3), 0.016, 6)
    }
    open = L !== undefined
    last = frame
  }
  glass.finish()
}

function cab(parent, sheet, pane) {
  function front(u, v, edge) {
    const a = (v - 19) / 133,
      w = 0.673 + 0.115 * a,
      l = 81 - 36 * a,
      r = 327 + 34 * a
    u = edge === -1 ? l : edge === 1 ? r : (u ?? (l + r) * 0.5)
    return [
      w * ((2 * (u - l)) / (r - l) - 1),
      1.8 - 0.63 * a,
      -1.13 - 0.585 * a,
      u,
      v,
    ]
  }
  windowFrame(
    parent,
    sheet,
    pane,
    [
      [19],
      [28, 97, 310],
      [30, 89, 318],
      [37, 83, 324],
      [51, 78, 329],
      [129, 56, 350],
      [140, 55, 350],
      [145, 60, 346],
      [152],
    ],
    front,
  )
  function rear(u, v, edge) {
    const a = (v - 18) / 115,
      w = 0.67 + 0.12 * a,
      l = 500 - 30 * a,
      r = 731 + 23 * a
    u = edge === -1 ? l : edge === 1 ? r : (u ?? (l + r) * 0.5)
    return [
      w * ((2 * (u - l)) / (r - l) - 1),
      1.8 - 0.63 * a,
      -0.39 + 0.04 * a,
      u,
      v,
    ]
  }
  windowFrame(
    parent,
    sheet,
    pane,
    [
      [18],
      [33, 533, 695],
      [35, 524, 704],
      [41, 518, 710],
      [52, 516, 713],
      [94, 509, 720],
      [102, 511, 718],
      [108, 518, 711],
      [133],
    ],
    rear,
    true,
  )
  function band(top, low) {
    const edge = ([w, y, z, l, r, v], s) => [s * w, y, z, s < 0 ? l : r, v]
    sheet.panel(edge(top, -1), edge(top, 1), edge(low, 1), edge(low, -1))
  }
  const waist = [0.788, 1.17, -1.715, 45, 361, 152]
  const hood = [0.806, 0.992, -1.747, 36, 371, 194]
  const grille = [0.81, 0.72, -1.749, 34, 371, 260]
  band(waist, hood)
  band(hood, grille)
  band(grille, [0.81, 0.32, -1.756, 37, 369, 344])
  band([0.79, 1.17, -0.35, 470, 754, 133], [0.807, 0.69, -0.34, 464, 764, 232])
  round(parent, white, 0, 1.789, -0.76, 1.361, 0.082, 0.793, 0.032)
  box(parent, 0x858074, 0, 1.748, -0.762, 1.25, 0.024, 0.644)
  for (const s of sides) {
    // Slim pillars and weather strips, two stamped rain gutters.
    line(
      parent,
      white,
      [0.753 * s, 1.149, -1.678],
      [0.649 * s, 1.77, -1.139],
      0.039,
    )
    line(
      parent,
      white,
      [0.743 * s, 1.13, -0.409],
      [0.649 * s, 1.779, -0.415],
      0.052,
    )
    box(parent, 0x343333, 0.687 * s, 1.437, -0.44, 0.068, 0.07, 0.04)
    line(
      parent,
      white,
      [0.681 * s, 1.788, -1.151],
      [0.681 * s, 1.788, -0.37],
      0.016,
    )
    box(parent, white, s * 0.754, 0.891, -0.398, 0.088, 0.57, 0.098)
    // Two parallel wipers are anchored to the scuttle, outside the glass.
    const base = s < 0 ? -0.516 : 0.02
    line(
      parent,
      0x252323,
      [base, 1.165, -1.735],
      [base + 0.31, 1.229, -1.684],
      0.009,
    )
    line(
      parent,
      0x1b1c1e,
      [base + 0.075, 1.227, -1.674],
      [base + 0.556, 1.227, -1.674],
      0.011,
    )
    line(
      parent,
      0x565458,
      [base + 0.12, 1.24, -1.667],
      [base + 0.53, 1.24, -1.667],
      0.004,
    )
    ball(parent, 0x252223, base, 1.165, -1.734, 0.022)
    box(parent, iron, s * 0.2, 1.727, -0.854, 0.323, 0.015, 0.196)
    // The headboard is welded outside the rear window, clear of the seat.
    box(parent, white, s * 0.238, 1.481, -0.316, 0.041, 0.597, 0.034)
    box(
      parent,
      white,
      s * 0.68,
      1.475,
      -0.314,
      0.039,
      0.592,
      0.047,
    ).rotation.z = 0.12 * s
    for (const y of [1.199, 1.742])
      ball(parent, iron, s * 0.238, y, -0.294, 0.011, 0.011, 0.005)
  }
  box(parent, white, 0, 1.762, -0.321, 1.362, 0.053, 0.055)
  box(parent, white, 0, 1.18, -0.303, 1.491, 0.047, 0.048)
  // Steering column, instrument binnacle and rear-view mirror.
  line(parent, 0x151619, [0, 1.739, -1.131], [0, 1.626, -1.108], 0.012)
  round(parent, 0x1a1b1d, 0, 1.632, -1.104, 0.237, 0.072, 0.026, 0.012)
  round(parent, 0x353637, 0, 1.027, -1.511, 1.467, 0.222, 0.305, 0.045)
  round(parent, 0x242525, 0.366, 1.126, -1.504, 0.41, 0.119, 0.22, 0.042)
  line(parent, 0x242428, [0.366, 1.122, -1.298], [0.366, 1.033, -1.455], 0.046)
  box(parent, 0x252223, 0, 0.598, -1.077, 1.48, 0.136, 1.268)
  for (const s of sides) {
    round(parent, 0x43423f, s * 0.37, 0.708, -0.814, 0.58, 0.114, 0.607, 0.047)
    round(
      parent,
      0x403e3b,
      s * 0.37,
      0.967,
      -0.551,
      0.566,
      0.592,
      0.127,
      0.055,
    ).rotation.x = 0.135
    for (const d of sides)
      cyl(parent, iron, s * 0.37 + d * 0.094, 1.264, -0.532, 0.011, 0.183)
    round(parent, 0x48473f, s * 0.37, 1.303, -0.52, 0.299, 0.151, 0.115, 0.044)
  }
}

function door(parent, paint, pane, s) {
  const hinge = group(parent, 0.788 * s, 0, -1.66)
  const leaf = group(hinge, -0.788 * s, 0, 1.66)
  const sheet = panels(leaf, paint)
  function side(u, v, edge) {
    const a = (v - 426) / 146,
      l = 177 - 128 * a,
      r = 321 + 8 * a,
      w = 0.673 + 0.115 * a
    u = edge === -1 ? l : edge === 1 ? r : (u ?? (l + r) * 0.5)
    return [
      w * s,
      1.8 - 0.63 * a,
      -1.13 - 0.585 * a + ((0.74 + 0.625 * a) * (u - l)) / (r - l),
      u,
      v,
    ]
  }
  windowFrame(
    leaf,
    sheet,
    pane,
    [
      [426],
      [446, 194, 280],
      [448, 181, 287],
      [455, 169, 290],
      [482, 146, 290],
      [529, 110, 289],
      [541, 101, 286],
      [545, 100, 167],
      [556, 95, 135],
      [560, 100, 126],
      [572],
    ],
    side,
    s < 0,
  )
  sheet.panel(
    side(0, 572, -1),
    side(0, 572, 1),
    [0.813 * s, 0.72, -0.35, 330, 668],
    [0.81 * s, 0.72, -1.749, 26, 668],
  )
  sheet.finish()
  round(leaf, 0x464846, s * 0.737, 0.935, -1.033, 0.089, 0.426, 1.3, 0.017)
  round(leaf, 0x303337, s * 0.675, 1.01, -0.915, 0.076, 0.083, 0.461)
  round(leaf, 0x292b2a, s * 0.808, 1.099, -0.571, 0.034, 0.053, 0.163, 0.012)
  ball(leaf, iron, s * 0.814, 0.997, -0.526, 0.011, 0.021, 0.019)
  line(
    leaf,
    0x4a4740,
    [0.822 * s, 0.729, -0.443],
    [0.797 * s, 1.172, -0.449],
    0.004,
  )
  line(
    leaf,
    0x4a4740,
    [0.797 * s, 1.172, -0.449],
    [0.674 * s, 1.782, -0.449],
    0.004,
  )
  // Stalk, folding joint, moulded black housing and its recessed mirror.
  ball(leaf, 0x333231, s * 0.801, 1.221, -1.418, 0.035, 0.054, 0.051)
  line(
    leaf,
    0x28292a,
    [0.798 * s, 1.21, -1.43],
    [0.959 * s, 1.211, -1.423],
    0.018,
  )
  line(
    leaf,
    0x28292a,
    [0.952 * s, 1.201, -1.423],
    [0.952 * s, 1.285, -1.423],
    0.017,
  )
  const mirror = group(leaf, s * 0.952, 1.316, -1.419, -s * 0.168)
  round(mirror, 0x28292a, 0, 0, 0, 0.158, 0.221, 0.072, 0.026)
  round(mirror, darkGlass, 0, 0, 0.035, 0.132, 0.194, 0.009, 0.005)
  bake(leaf)
  return hinge
}

// Folded lips, hinges, chains and corrugations cast shadows onto the
// photographic drop sides. The top of the ribs stays below the cargo.
function bed(parent, sheet) {
  const face = (z, w, top, bottom, l, r, u, v) => {
    sheet.panel(
      [-w, top, z, l, u],
      [w, top, z, r, u],
      [w, bottom, z, r, v],
      [-w, bottom, z, l, v],
    )
  }
  face(1.76, 0.826, 1.1, 0.702, 425, 802, 167, 255)
  face(1.76, 0.808, 0.702, 0.48, 431, 798, 255, 301)
  face(1.688, 0.76, 1.068, 0.744, 793, 441, 187, 253)
  box(parent, 0x56534e, 0, 0.664, 0.69, 1.56, 0.152, 2.014)
  const contour = [
    [-0.5, 0.741],
    [-0.31, 0.741],
    [-0.218, 0.764],
    [0.218, 0.764],
    [0.31, 0.741],
    [0.5, 0.741],
  ]
  for (let j = -5; j <= 5; j++) {
    const at = (i, z) => {
      const [off, y] = contour[i]
      const x = (j + off) * 0.14
      return [x, y, z, z > 0 ? 786 : 407, 614 + 13 * sin(7.87 * j) + off * 13]
    }
    for (let i = 0; i < contour.length - 1; i++)
      sheet.panel(
        at(i, -0.334),
        at(i, 1.699),
        at(i + 1, 1.699),
        at(i + 1, -0.334),
      )
  }
  for (const s of sides) {
    const side = (x, top, low, v, w) => {
      const point = (z, y, u, t) => [x * s, y, z, u, t]
      sheet.panel(
        point(-0.35, top, 336, v),
        point(1.76, top, 801, v),
        point(1.76, low, 801, w),
        point(-0.35, low, 336, w),
      )
    }
    side(0.806, 1.1, 0.67, 579, 671)
    side(0.766, 1.068, 0.736, 593, 659)
    box(parent, 0x938e83, s * 0.785, 0.885, 0.71, 0.035, 0.359, 2.071)
    box(parent, white, s * 0.792, 1.089, 0.706, 0.068, 0.038, 2.12)
    box(parent, 0x8b887d, s * 0.784, 0.68, 0.713, 0.069, 0.046, 2.113)
    line(
      parent,
      0x726f67,
      [0.773 * s, 1.065, -0.328],
      [0.773 * s, 1.065, 1.693],
      0.006,
    )
    for (const z of [-0.159, 0.476, 1.021, 1.578]) {
      line(
        parent,
        0x858074,
        [0.806 * s, 1.044, z],
        [0.812 * s, 0.956, z],
        0.008,
      )
      line(
        parent,
        0x858074,
        [0.812 * s, 0.956, z],
        [0.819 * s, 0.976, z],
        0.008,
      )
    }
    for (const z of [-0.185, 0.453, 1.09, 1.584]) {
      box(parent, 0xb8b3a6, s * 0.813, 0.681, z, 0.021, 0.092, 0.065)
      line(
        parent,
        0x979082,
        [s * 0.812, 0.663, z - 0.047],
        [s * 0.812, 0.663, z + 0.047],
        0.014,
      )
    }
    // Tailgate latches and their return hooks.
    box(parent, white, s * 0.776, 0.877, 1.716, 0.074, 0.432, 0.062)
    box(parent, 0x514f4b, s * 0.742, 1.01, 1.765, 0.13, 0.033, 0.013)
    line(
      parent,
      iron,
      [s * 0.747, 1.012, 1.763],
      [s * 0.599, 1.012, 1.763],
      0.014,
    )
    line(
      parent,
      iron,
      [s * 0.662, 1.015, 1.765],
      [s * 0.662, 0.896, 1.765],
      0.011,
    )
    ball(parent, 0x979182, s * 0.726, 1.008, 1.771, 0.017, 0.016, 0.006)
    line(
      parent,
      iron,
      [s * 0.812, 1.022, -0.333],
      [s * 0.812, 1.022, -0.152],
      0.014,
    )
    box(parent, 0x7b7569, s * 0.782, 0.862, -0.332, 0.044, 0.38, 0.052)
  }
  box(parent, white, 0, 1.091, 1.727, 1.63, 0.035, 0.074)
  box(parent, 0x595853, 0, 0.902, 1.719, 1.62, 0.368, 0.027)
  box(parent, 0x54514b, 0, 0.568, 1.684, 1.595, 0.179, 0.145)
  for (const x of [-0.49, 0, 0.49]) {
    box(parent, 0xbcb7aa, x, 0.687, 1.754, 0.074, 0.131, 0.023)
    line(
      parent,
      0x8e887e,
      [x - 0.053, 0.653, 1.763],
      [x + 0.053, 0.653, 1.763],
      0.016,
    )
  }
}

function chassis(parent, sheet) {
  box(parent, 0x282628, 0, 0.481, -1.031, 1.107, 0.244, 1.341)
  line(parent, 0x302c2a, [-0.72, 0.316, 1.071], [0.72, 0.316, 1.071], 0.047)
  ball(parent, 0x302d29, 0, 0.313, 1.078, 0.137, 0.116, 0.108)
  line(parent, 0x34312e, [0, 0.36, -0.236], [0, 0.316, 1.065], 0.048)
  // Exhaust silencer with a recessed black outlet.
  line(parent, 0x5b5851, [0.474, 0.39, 0.515], [0.474, 0.39, 1.165], 0.071)
  line(parent, iron, [0.474, 0.387, 1.072], [0.492, 0.356, 1.751], 0.026, 10)
  line(
    parent,
    0x141416,
    [0.492, 0.356, 1.749],
    [0.492, 0.356, 1.755],
    0.021,
    10,
  )
  for (const s of sides) {
    box(parent, 0x363334, s * 0.476, 0.481, 0.604, 0.101, 0.186, 2.19)
    box(parent, 0x2d2c2a, s * 0.518, 0.393, 1.086, 0.068, 0.031, 0.907)
    for (const j of [-1, 1])
      line(
        parent,
        0x282726,
        [s * 0.518, 0.357, 1.071],
        [s * 0.518, 0.421, 1.071 + j * 0.473],
        0.017,
        5,
      )
    for (const z of [-0.312, 0.49, 1.606])
      box(parent, 0x504d47, s * 0.596, 0.584, z, 0.382, 0.066, 0.053)
    // Fuel tank / battery enclosure and its steel straps.
    round(parent, 0x343434, s * 0.625, 0.474, 0.289, 0.218, 0.267, 0.421, 0.031)
    for (const a of [0.151, 0.414])
      box(parent, 0x524f49, s * 0.734, 0.473, a, 0.009, 0.25, 0.029)
    cyl(parent, 0x68655d, s * 0.697, 0.628, 0.25, 0.036, 0.034)
    box(
      parent,
      rubber,
      s * 0.689,
      0.341,
      1.458,
      0.226,
      0.395,
      0.024,
    ).rotation.x = -0.08
    box(parent, iron, s * 0.689, 0.465, 1.478, 0.214, 0.029, 0.025)
    box(parent, 0x504e48, s * 0.676, 0.474, 1.634, 0.138, 0.124, 0.08)
    box(parent, white, s * 0.68, 0.431, 1.654, 0.19, 0.093, 0.041)
    box(parent, 0x872e22, s * 0.68, 0.433, 1.681, 0.155, 0.059, 0.013)
    const x = s * 0.812
    const side = (a, b, u, v) => {
      sheet.panel(
        [x, 0.72, a, u, 668],
        [x, 0.72, b, v, 668],
        [x, 0.32, b, v, 744],
        [x, 0.32, a, u, 744],
      )
    }
    side(-1.756, -1.323, 25, 75)
    side(-0.583, -0.35, 291, 330)
    box(parent, 0x252725, s * 0.735, 0.713, -1.054, 0.097, 0.078, 1.377)
    box(parent, 0x494846, s * 0.72, 0.513, -1.54, 0.169, 0.388, 0.419)
    box(parent, white, s * 0.75, 0.527, -0.464, 0.11, 0.384, 0.221)
    // Rolled wheel-arch lip and dark inner liner, clear of steering travel.
    for (const z of [-0.953, 1.071]) {
      const x = z < 0 ? 0.811 : 0.778
      const at = (a, w, r) => [s * w, 0.31 + r * sin(a), z + r * cos(a)]
      for (let i = 0; i < 16; i++) {
        const a = (i * pi) / 16,
          b = ((i + 1) * pi) / 16
        const A = at(a, x, 0.37),
          B = at(b, x, 0.37)
        if (z < 0) {
          const strip = ([X, Y, Z]) => [
            X,
            Y,
            Z,
            192 + (Z - z) * 69,
            647 - (Y - 0.31) * 18,
          ]
          sheet.panel(
            strip(A),
            strip(B),
            strip([B[0], 0.724, B[2]]),
            strip([A[0], 0.724, A[2]]),
          )
        }
        if (z < 0 || (i >= 2 && i < 14)) line(parent, white, A, B, 0.015, 6)
        if (i > 1 && i < 14) {
          const mid = (a + b) * 0.5
          box(
            parent,
            0x232222,
            ...at(mid, 0.638, 0.377),
            0.249,
            0.041,
            0.086,
          ).rotation.x = pi / 2 - mid
        }
      }
    }
    // The rear mudguard is carried by the bed, not by the axle.
    for (const n of [-1, 1])
      box(
        parent,
        white,
        s * 0.697,
        0.583,
        1.071 + n * 0.339,
        0.192,
        0.178,
        0.05,
      ).rotation.x = -0.307 * n
  }
}

function wheelModel(paint) {
  const tire = new T.Group(),
    shell = panels(tire, paint)
  const profile = [
    [0.079, 0.001],
    [0.079, 0.046],
    [0.055, 0.092],
    [0.059, 0.118],
    [0.077, 0.14],
    [0.078, 0.177],
    [0.07, 0.19],
    [0.076, 0.233],
    [0.072, 0.269],
    [0.063, 0.292],
    [0.054, 0.302],
  ]
  // Turn the photographed tyre sidewall and dished steel rim as one surface.
  const point = ([x, r], a) => [
    x,
    r * cos(a),
    r * sin(a),
    199.9 + 212 * r * sin(a),
    755.15 - 212 * r * cos(a),
  ]
  for (let i = 0; i < 36; i++) {
    const a = (i * pi) / 18,
      b = ((i + 1) * pi) / 18
    for (let j = 1; j < profile.length; j++) {
      const p = profile[j - 1],
        q = profile[j]
      shell.panel(point(p, a), point(q, a), point(q, b), point(p, b))
    }
  }
  shell.finish()
  cyl(tire, 0x212122, -0.009, 0, 0, 0.303, 0.126, 0.303, 36).rotation.z = pi / 2
  for (const x of [-0.039, 0.002, 0.041])
    cyl(tire, 0x292928, x, 0, 0, 0.305, 0.031, 0.305, 36).rotation.z = pi / 2
  for (let i = 0; i < 4; i++) {
    const a = (i * pi) / 2
    cyl(
      tire,
      0x91887d,
      0.074,
      0.074 * cos(a),
      0.074 * sin(a),
      0.011,
      0.014,
      0.011,
      6,
    ).rotation.z = pi / 2
  }
  cyl(tire, 0x383530, 0.078, 0, 0, 0.037, 0.018, 0.037, 12).rotation.z = pi / 2
  cyl(tire, 0x252325, 0.088, 0, 0, 0.029, 0.003).rotation.z = pi / 2
  bake(tire)
  return tire
}

// A private light commercial vehicle, 330 × 165 mm. Both ends carry the
// same registration. The surrounds and the two fixings are part of the mesh.
function registration(parent) {
  const map = texture(512, 256, (a, w, h) => {
    const yellow = a.createLinearGradient(0, 0, 0, h)
    yellow.addColorStop(0, '#d5a831')
    yellow.addColorStop(0.3, '#f6c836')
    yellow.addColorStop(1, '#e6ae26')
    a.fillStyle = yellow
    a.fillRect(0, 0, w, h)
    a.strokeStyle = '#a17b31'
    a.lineWidth = 5
    a.beginPath()
    a.roundRect(6, 6, w - 12, h - 12, 17)
    a.stroke()
    a.textAlign = 'center'
    a.textBaseline = 'middle'
    a.fillStyle = '#29291f'
    a.font = 'bold 63px "Noto Sans CJK JP",sans-serif'
    a.fillText('佐賀 480', 256, 54, 241)
    a.font = 'bold 69px "Noto Sans CJK JP",sans-serif'
    a.fillText('は', 60, 164)
    a.font = 'bold 167px "DejaVu Sans",sans-serif'
    for (let j = 0; j < 3; j++) a.fillText('7', 249 + j * 99, 177, 85)
    a.beginPath()
    a.arc(149, 167, 14, 0, 2 * pi)
    a.fill()
  })
  const plate = new T.MeshPhongMaterial({
    map,
    specular: 0x21201c,
    shininess: 48,
  })
  for (const s of sides) {
    const face = group(
      parent,
      0,
      s > 0 ? 0.477 : 0.42,
      s * (s > 0 ? 1.77 : 1.766),
      s > 0 ? 0 : pi,
    )
    round(face, 0x403d34, 0, 0, -0.013, 0.39, 0.181, 0.024, 0.009)
    mesh(face, new T.PlaneGeometry(0.37, 0.167), plate, 0, 0, 0.001)
    for (const side of sides)
      cyl(
        face,
        0x87857b,
        0.125 * side,
        0.051,
        0.004,
        0.007,
        0.005,
        0.007,
        8,
      ).rotation.x = pi / 2
  }
}
function lamps(parent, paint) {
  function lens(color) {
    const surface = new T.MeshPhongMaterial({
      map: paint.map,
      side: T.DoubleSide,
      specular: 0x595654,
      shininess: 92,
      emissive: color,
      emissiveIntensity: 0,
    })
    const batch = panels(parent, surface)
    // Keep the ridges of the old glass visible over the hot filament.
    const island = new T.Vector4()
    surface.onBeforeCompile = (shader) => {
      shader.uniforms.lensIsland = { value: island }
      shader.fragmentShader =
        'uniform vec4 lensIsland;\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
          vec2 p=(vec2(vMapUv.x,1.-vMapUv.y)*820.-lensIsland.xy)*lensIsland.zw;
          float d=dot(p,p);
          float strength=.111+.589*exp(-2.47*d)+.44*exp(-16.*d);
          totalEmissiveRadiance*=strength*(.937+.063*sin(p.x*32.));
        `,
        )
    }
    return {
      surface,
      finish: batch.finish,
      pane(s, z, left, right, bottom, top, u, v, w, h) {
        island.set((u + w) * 0.5, (v + h) * 0.5, 2 / (w - u), 2 / (h - v))
        batch.panel(
          [s * left, top, z, u, v],
          [s * right, top, z, w, v],
          [s * right, bottom, z, w, h],
          [s * left, bottom, z, u, h],
        )
      },
    }
  }
  const head = lens(0xffe7ac),
    tail = lens(0xff381b),
    reverse = lens(0xffeed5),
    amber = lens(0xf58417)
  for (const s of sides) {
    round(parent, 0x2a2724, s * 0.606, 0.551, 1.752, 0.374, 0.17, 0.035, 0.013)
    amber.pane(s, 1.771, 0.686, 0.781, 0.494, 0.614, 459, 275, 439, 298)
    tail.pane(s, 1.772, 0.518, 0.681, 0.494, 0.614, 496, 275, 461, 298)
    reverse.pane(s, 1.771, 0.431, 0.511, 0.494, 0.614, 516, 275, 500, 298)
    round(parent, 0x292724, s * 0.625, 0.841, -1.75, 0.367, 0.218, 0.027, 0.013)
    head.pane(s, -1.766, 0.467, 0.709, 0.754, 0.935, 55, 210, 104, 250)
    amber.pane(s, -1.765, 0.731, 0.801, 0.747, 0.941, 34, 209, 48, 253)
  }
  for (const lens of [head, tail, reverse, amber]) lens.finish()
  return (moving, night, speed, brake) => {
    const dusk = moving ? T.MathUtils.smoothstep(night, 0.39, 0.917) : 0
    head.surface.emissiveIntensity = dusk * 0.632
    amber.surface.emissiveIntensity = dusk * 0.105
    reverse.surface.emissiveIntensity = moving && speed < -0.08 ? 0.432 : 0
    tail.surface.emissiveIntensity = moving && brake ? 0.772 : dusk * 0.163
    return dusk
  }
}

// The wheels, contact shadows and headlamps all follow the same deck.
// In the truck's local frame solve for the height above each road sample.
function fitToRoad(parent, positions, clearance) {
  parent.updateMatrix()
  const m = parent.matrix.elements
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      z = positions.getZ(i)
    const h = roadLevel(
      m[12] + x * m[0] + z * m[8],
      m[14] + x * m[2] + z * m[10],
    )
    positions.setY(i, (h + clearance - m[13] - x * m[1] - z * m[9]) / m[5])
  }
  positions.needsUpdate = true
}

// One soft footprint follows the camber instead of cutting through the
// pavement as the suspension pitches. Share the existing radial texture.
function contactShadow(parent, wheels) {
  const patches = [
    new T.PlaneGeometry(3.48, 5.16, 6, 8),
    new T.PlaneGeometry(2.57, 3.91, 4, 6),
    ...wheels.map(({ x, z }) =>
      new T.PlaneGeometry(0.54, 0.724, 2, 2).translate(x, -z, 0),
    ),
  ]
  const geometry = mergeGeometries(patches).rotateX(-pi / 2)
  const footprint = mesh(parent, geometry, contactShade, 0, 0, 0)
  footprint.castShadow = footprint.receiveShadow = false
  const positions = geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  const last = new T.Vector3(Infinity, Infinity, Infinity)
  let angle
  return () => {
    if (last.equals(parent.position) && angle === parent.rotation.y) return
    last.copy(parent.position)
    angle = parent.rotation.y
    fitToRoad(parent, positions, 0.021)
  }
}

// Subtle dipped beams on the first few metres of road. The shared grade
// lookup keeps this patch on the asphalt when the truck crests a hill.
// No additional light or shadow pass is needed.
function lowBeams(parent) {
  const map = texture(128, 256, (a) => {
    a.scale(1, 2.43)
    for (const s of sides) {
      const x = 64 + s * 21
      const bloom = a.createRadialGradient(x, 62, 1, x, 62, 42)
      bloom.addColorStop(0, 'rgba(255,227,174,.91)')
      bloom.addColorStop(0.61, 'rgba(246,217,159,.38)')
      bloom.addColorStop(1, 'rgba(245,212,154,0)')
      a.fillStyle = bloom
      a.fillRect(0, 0, 128, 107)
    }
  })
  const geometry = new T.PlaneGeometry(3.88, 5.36, 6, 8)
  geometry.rotateX(-pi / 2)
  geometry.translate(0, 0, -4.35)
  const strip = mesh(
    parent,
    geometry,
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    0,
    0,
    0,
  )
  strip.visible = strip.castShadow = strip.receiveShadow = false
  strip.layers.set(1)
  const v = geometry.attributes.position
  return (dusk) => {
    strip.visible = dusk > 0.008
    if (!strip.visible) return
    strip.material.opacity = 0.123 * dusk
    fitToRoad(parent, v, 0.034)
  }
}

function steeringWheel(parent) {
  const post = group(parent, 0.366, 1.122, -1.298)
  post.rotation.x = -0.418
  const wheel = group(post)
  mesh(wheel, new T.TorusGeometry(0.166, 0.016, 7, 32), 0x242323, 0, 0, 0)
  round(wheel, 0x2c2b28, 0, -0.009, 0, 0.163, 0.071, 0.044, 0.019)
  for (const s of sides)
    box(wheel, 0x302e2b, 0.116 * s, 0, 0, 0.086, 0.03, 0.02)
  line(wheel, 0x272726, [0, -0.03, 0], [0, -0.155, 0], 0.014)
  bake(wheel)
  return wheel
}

// Use the protagonist's actual head, hands, clothes and shoes. Only poses
// change here. Geometry and textures stay shared, and her walking rig is
// never reparented or modified.
function seatedDriver(parent, hero) {
  const seated = hero.pivot.clone(),
    map = new Map()
  function pair(a, b) {
    map.set(a, b)
    a.children.forEach((o, i) => pair(o, b.children[i]))
  }
  pair(hero.pivot, seated)
  const scale = hero.pivot.scale.y
  const trunk = map.get(hero.trunk),
    head = map.get(hero.head)
  const pony = hero.young && head.getObjectByName('pony-locks')
  const swayHair = pony ? hairMotion(pony, true) : null
  const bendNeck = hero.young ? hero.school.driverNeck(head) : null
  seated.rotation.set(0, 0, 0)
  const hipHeight = 0.889,
    seatDepth = 0.772
  seated.position.set(
    0.366 * X,
    hipHeight - trunk.position.y * scale,
    -seatDepth * Z,
  )
  // The loose apron and hand-held props belong to the standing rig.
  map.get(hero.apron).removeFromParent()
  map.get(hero.knot).removeFromParent()
  const joints = [head, ...hero.arms.map((arm) => map.get(arm))]
  for (const o of [...trunk.children])
    if (o.isGroup && !joints.includes(o)) o.removeFromParent()
  const limbs = sides.map((s, i) => {
    const leg = map.get(hero.legs[i]),
      knee = map.get(hero.knees[i])
    const hand = map.get(hero.hands[i])
    for (const item of [...hand.children])
      if (item.isGroup) item.removeFromParent()
    leg.rotation.set(1.466, 0, s * 0.051)
    knee.rotation.set(-1.202, 0, 0)
    map.get(hero.feet[i]).rotation.set(-0.411, -s * 0.086, 0)
    hand.rotation.set(0.158, -s * 0.072, -s * 0.054)
    return { s, arm: map.get(hero.arms[i]), elbow: map.get(hero.elbows[i]) }
  })
  if (hero.young) {
    // Never deform the cloth on the standing avatar through a shared
    // geometry. The driver's hip and knee angles remain fixed in the cab.
    const skirt = map.get(hero.school.skirt)
    skirt.geometry = skirt.geometry.clone()
    const fit = skirtMotion(skirt, {
      trunk,
      legs: hero.legs.map((o) => map.get(o)),
      knees: hero.knees.map((o) => map.get(o)),
    })
    trunk.rotation.x = -0.181
    fit()
  }
  // The sash runs from the pillar over her right shoulder to the buckle.
  const belt = panels(
    seated,
    new T.MeshLambertMaterial({ color: 0x343333, side: T.DoubleSide }),
  )
  let last
  for (const [x, y, z, angle] of [
    [0.617, 1.431, -0.416, 0],
    [0.494, 1.303, -0.778, -0.11],
    [0.46, 1.27, -0.915, -0.49],
    [0.362, 1.132, -0.937, -0.632],
    [0.211, 0.934, -0.893, -0.655],
    [0.143, 0.847, -0.79, -0.682],
  ]) {
    const edge = sides.map((s) => [
      (x + 0.021 * s * cos(angle) - seated.position.x) / scale,
      (y + 0.021 * s * sin(angle) - seated.position.y) / scale,
      (z - seated.position.z) / scale,
    ])
    if (last) belt.panel(last[0], last[1], edge[1], edge[0])
    last = edge
  }
  belt.finish()
  parent.add(seated)
  const inverse = new T.Quaternion(),
    temp = new T.Quaternion()
  const down = new T.Vector3(0, -1, 0),
    target = new T.Vector3(),
    pole = new T.Vector3()
  const elbowAt = new T.Vector3(),
    reach = new T.Vector3()
  // Solve both wrists against the rotating rim in the ribcage frame.
  // Bend the elbows outward and down rather than sliding along the spoke.
  function grip({ arm, elbow, s }, turn) {
    const a = turn + (s < 0 ? pi - 0.347 : 0.347)
    target.set(
      0.166 * cos(a) * X,
      1.122 + 0.166 * sin(a) * cos(0.418) - hipHeight,
      (-1.298 + seatDepth - 0.166 * sin(a) * sin(0.418)) * Z,
    )
    target
      .multiplyScalar(1 / scale)
      .applyQuaternion(inverse)
      .sub(arm.position)
    const L = 110,
      M = 105,
      d = min(L + M - 0.06, target.length())
    const along = (L * L - M * M + d * d) / (2 * d)
    reach.copy(target).normalize()
    pole.set(s * 0.51, -1, 0.192)
    pole.addScaledVector(reach, -pole.dot(reach)).normalize()
    elbowAt
      .copy(reach)
      .multiplyScalar(along)
      .addScaledVector(pole, sqrt(max(0, L * L - along * along)))
    arm.quaternion.setFromUnitVectors(down, elbowAt.normalize())
    target.addScaledVector(elbowAt, -L).normalize()
    temp.copy(arm.quaternion).invert()
    elbow.quaternion.setFromUnitVectors(down, target).premultiply(temp)
  }
  return {
    seated,
    head,
    pose(t, turn, speed, braking, look = 0) {
      const sway = sin(1.68 * t),
        brake = braking ? min(1, abs(speed) / 7) : 0
      trunk.rotation.set(
        -0.181 + 0.009 * sway - 0.061 * brake,
        0.049 * turn,
        -0.048 * turn,
        'YXZ',
      )
      head.rotation.set(
        0.131 - 0.008 * sway,
        0.86 * look +
          0.293 * turn +
          0.036 * sin(t * 1.217) +
          (speed < -0.25 ? 0.39 : 0),
        0.017 * turn,
        'YXZ',
      )
      swayHair?.(head, t)
      bendNeck?.()
      inverse.copy(trunk.quaternion).invert()
      for (const arm of limbs) grip(arm, turn)
    },
  }
}

export function truck() {
  const g = place(88.4, 64.1),
    shell = group(g),
    frame = group(shell)
  g.rotation.order = 'YXZ'
  shell.scale.set(X, 1, Z)
  const paint = new T.MeshStandardMaterial({
    map: photo('kei').map,
    side: T.DoubleSide,
    metalness: 0.17,
    roughness: 0.37,
  })
  const pane = glazing(),
    sheet = panels(frame, paint)
  cab(frame, sheet, pane)
  chassis(frame, sheet)
  bed(frame, sheet)
  sheet.finish()
  registration(frame)
  const illuminate = lamps(frame, paint),
    spill = lowBeams(g)
  bake(frame)
  const doors = sides.map((s) => door(shell, paint, pane, s))
  const wheelRig = wheelModel(paint)
  const steering = steeringWheel(shell)
  const wheels = []
  for (const s of sides)
    for (const z of [-0.953, 1.071]) {
      const axle = group(shell, 0.769 * s, 0.307, z)
      const hub = group(axle, -s * 0.047, 0, 0)
      hub.scale.set(1 / X, 1, 1 / Z)
      const wheel = group(hub)
      const tire = wheelRig.clone()
      tire.rotation.y = s < 0 ? pi : 0
      wheel.add(tire)
      wheels.push({
        axle,
        wheel,
        x: axle.position.x * X,
        z: z * Z,
        front: z < 0,
      })
    }
  const fitShadow = contactShadow(g, wheels)
  const drivers = []
  let driver,
    steer = 0,
    turn = 0,
    last = 0
  g.rig = {
    doors,
    schoolDays(hero) {
      if (driver) driver.seated.visible = false
      driver = drivers[+hero.young]
      if (!driver) return
      const pin = hero.head.getObjectByName('haru-hairpin')
      const old = driver.head.getObjectByName('haru-hairpin')
      if (old?.userData.hairpin !== pin?.userData.hairpin) {
        old?.removeFromParent()
        if (pin) driver.head.add(pin.clone())
      }
    },
    get driverHead() {
      return driver?.head
    },
    occupant(hero, driving, night, speed, brake, t, look) {
      const show =
        !hero.g.visible &&
        (driving || doors.some((d) => abs(d.rotation.y) > 0.001))
      if (show && !driver) driver = drivers[+hero.young] = seatedDriver(g, hero)
      if (driver) driver.seated.visible = show
      const dt = max(0, min(0.163, t - last))
      last = t
      turn += ((driving ? steer * 1.48 : 0) - turn) * (1 - Math.exp(-9 * dt))
      steering.rotation.z = turn
      if (show) driver.pose(t, turn, speed, brake, look)
      spill(illuminate(driving, night, speed, brake))
    },
    // Fit the sprung body to all four contact points. The tyres then take
    // up the residual height of a diagonal gutter or change in camber.
    ground() {
      const h = g.rotation.y,
        p = g.position,
        c = Math.cos(h),
        s = Math.sin(h)
      let height = 0,
        front = 0,
        across = 0
      for (const tire of wheels) {
        const { x, z } = tire
        const y = roadLevel(p.x + x * c + z * s, p.z + z * c - x * s)
        tire.y = y
        across += Math.sign(x) * y
        front += (tire.front ? 1 : -1) * y
        height += y
      }
      const pitch = Math.atan(front / (2 * 2.024 * 0.95))
      const roll = Math.atan(across / (4 * 0.769 * 0.897))
      g.rotation.x = pitch
      g.rotation.z = roll
      p.y = height * 0.25 + 0.059 * 0.95 * Math.sin(pitch) + 0.001
      for (const { x, z, axle, y } of wheels) {
        const current =
          p.y - z * Math.sin(pitch) + x * Math.sin(roll) * Math.cos(pitch)
        const drop = Math.min(0.112, Math.max(-0.112, y - current))
        axle.position.y = 0.305 + drop
      }
      fitShadow()
    },
    open(side, angle) {
      for (const [i, d] of doors.entries())
        d.rotation.y = (i ? 1 : -1) === side ? side * angle : 0
    },
    roll(distance, angle) {
      steer = angle
      for (const { wheel, axle, front } of wheels) {
        wheel.rotation.x -= distance / 0.305
        if (front) axle.rotation.y = angle
      }
    },
  }
  return g
}
