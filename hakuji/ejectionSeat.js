import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { group } from './modelParts.js'

// Keep the loose cloth in contact with the lap throughout the change from
// kneeling to sitting. The walking rig may already have deformed its own copy.
export function lapCloth(apron, trunk, thigh) {
  const { smoothstep } = T.MathUtils,
    { sin } = Math
  const geometry = apron.geometry.clone()
  apron.geometry = geometry
  const dest = geometry.attributes.position
  const rest = dest.clone()
  const hip = thigh.position.y - trunk.position.y
  return (bow) => {
    const angle = thigh.rotation.x
    const c = Math.cos(angle),
      s = sin(angle)
    const cb = Math.cos(bow),
      sb = sin(bow)
    for (let i = 0; i < rest.count; i++) {
      const y = rest.getY(i)
      if (y >= 34) continue
      const x = rest.getX(i),
        z = rest.getZ(i)
      const f = (34 - y) / 200
      const drape = smoothstep(f, 0, 0.215)
      const hem = smoothstep(f, 0.85, 1)
      const side = smoothstep(Math.abs(x), 52, 100)
      const reach = 48 + f * 132
      const radius = 59 - 16 * f - 23 * side - 10 * hem + 2 * sin(x * 0.16)
      const up = hip + s * radius - c * reach
      const front = -c * radius - s * reach
      dest.setXYZ(
        i,
        x,
        y + drape * (cb * up + sb * front - y),
        z + drape * (cb * front - sb * up - z),
      )
    }
    dest.needsUpdate = true
    geometry.computeVertexNormals()
  }
}

// Metres. Origin at the top of the seat pan, +Z towards the pedals.
// Keep the upholstered surfaces out of the polished metal shader, but batch
// them by moving assembly just like the alloy rails and harness hinges.
export function ejectionSeat({ root: parent, box, cylinder, rod, emit }) {
  const root = group(parent)
  root.name = '白磁一号／耐衝撃座席'
  const { smoothstep } = T.MathUtils
  const ax = [0, 0, Math.PI / 2],
    forward = [Math.PI / 2, 0, 0]
  const titanium = 0x8b949d,
    steel = 0x465366,
    frame = 0x1e3049,
    onyx = 0x101621,
    bronze = 0x956442,
    cable = 0x903731,
    leather = 0x383338,
    graphite = 0x171925
  const amber = -0xffa438,
    aqua = -0x57eafa
  const soft = new RoundedBoxGeometry(1, 1, 1, 1, 0.173)
  const hard = new RoundedBoxGeometry(1, 1, 1, 1, 0.081)
  function block(g, color, x, y, z, w, h, d, rotation) {
    const pad = color === leather || color === graphite
    emit(
      g,
      pad ? soft : hard,
      color,
      x,
      y,
      z,
      w,
      h,
      d,
      rotation,
      pad || color === frame ? 'skin' : 0,
    )
  }
  function hose(g, color, radius, points, steps = 10) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    emit(g, new T.TubeGeometry(curve, steps, radius, 7, false), color, 0, 0, 0)
  }
  function pin(g, x, y, z, r) {
    cylinder(g, onyx, x, y, z, r, 0.014, r, forward, 12)
    cylinder(
      g,
      titanium,
      x,
      y,
      z + 0.007,
      r * 0.63,
      0.004,
      r * 0.63,
      forward,
      6,
    )
    box(g, onyx, x, y, z + 0.009, r * 0.89, 0.0018, 0.001, [0, 0, 0.54])
  }
  // Side drive bearings have an exposed six-lobed spindle and a lock ring.
  function spindle(g, k, x, y, z, r) {
    for (const [offset, width, mat, h, n] of [
      [0, 1, onyx, 0.036, 18],
      [0.018, 0.93, bronze, 0.009, 18],
      [0.027, 0.82, steel, 0.014, 18],
      [0.034, 0.58, frame, 0.005, 16],
      [0.038, 0.38, titanium, 0.008, 6],
      [0.043, 0.19, onyx, 0.004, 6],
    ])
      cylinder(g, mat, k * (x + offset), y, z, r * width, h, r * width, ax, n)
  }
  function rail(g, k, x, points, w, thick, mat) {
    for (let i = 1; i < points.length; i++) {
      const [y, z] = points[i - 1],
        [v, s] = points[i]
      block(
        g,
        mat,
        k * x,
        (y + v) * 0.5,
        (z + s) * 0.5,
        w,
        Math.hypot(v - y, s - z) + thick * 0.38,
        thick,
        [Math.atan2(s - z, v - y), 0, 0],
      )
    }
  }
  const shoulders = [],
    rests = [],
    wings = []
  const shock = group(root)
  // The saddle is pinned to a short, raked suspension post. Leave daylight
  // between the pan and the footplates when the carriage leaves the hull.
  block(shock, onyx, 0, -0.271, -0.122, 0.303, 0.08, 0.264)
  block(shock, frame, 0, -0.212, -0.069, 0.208, 0.155, 0.174, [0.59, 0, 0])
  block(shock, steel, 0, -0.249, -0.047, 0.124, 0.066, 0.12, [0.59, 0, 0])
  block(shock, onyx, 0, -0.202, -0.05, 0.597, 0.051, 0.158)
  for (const k of [-1, 1]) {
    spindle(shock, k, 0.109, -0.228, -0.09, 0.049)
    box(shock, aqua, k * 0.086, -0.265, 0.011, 0.038, 0.005, 0.004)
  }
  block(root, frame, 0, -0.098, -0.017, 0.605, 0.126, 0.514)
  block(root, onyx, 0, -0.043, 0.006, 0.539, 0.078, 0.466)
  block(root, graphite, 0, -0.036, 0.016, 0.464, 0.076, 0.406)
  // Five padded ribs taper in plan, with a rolled front edge under the knee.
  for (let i = 0; i < 5; i++)
    block(
      root,
      leather,
      0,
      -0.018,
      -0.119 + i * 0.072,
      0.411 + (0.024 * i) / 4,
      0.038,
      0.07,
    )
  block(root, graphite, 0, -0.029, 0.206, 0.447, 0.07, 0.069)
  block(root, steel, 0, -0.104, 0.228, 0.546, 0.081, 0.051)
  block(root, onyx, 0, -0.099, 0.254, 0.32, 0.056, 0.009)
  for (let i = -6; i <= 6; i++)
    box(
      root,
      steel,
      i * 0.022,
      -0.099,
      0.262,
      0.009,
      0.043,
      0.007,
      [0, 0, -0.38],
    )
  const spine = group(root, 0, 0.026, -0.196)
  spine.rotation.x = -0.079
  block(spine, onyx, 0, 0.41, -0.121, 0.49, 0.87, 0.112)
  block(spine, steel, 0, 0.421, -0.057, 0.517, 0.85, 0.062)
  block(spine, graphite, 0, 0.363, -0.011, 0.454, 0.716, 0.104)
  for (let j = 0; j < 7; j++) {
    const t = j / 6
    block(
      spine,
      leather,
      0,
      0.084 + j * 0.09,
      0.047 + 0.019 * Math.cos(t * 5),
      0.36 + 0.041 * Math.sin(t * Math.PI),
      0.088,
      0.071,
    )
  }
  block(spine, graphite, 0, 0.701, 0.044, 0.336, 0.061, 0.086)
  // Recessed head cradle with a copper perimeter and folded side wings.
  block(spine, bronze, 0, 0.81, -0.012, 0.437, 0.193, 0.162)
  block(spine, frame, 0, 0.811, 0.004, 0.427, 0.188, 0.156)
  block(spine, graphite, 0, 0.811, 0.088, 0.34, 0.179, 0.112)
  block(spine, leather, 0, 0.815, 0.128, 0.236, 0.136, 0.067)
  block(spine, onyx, 0, 0.911, 0.029, 0.292, 0.025, 0.12)
  for (let j = -3; j <= 3; j++)
    box(
      spine,
      j < 2 ? aqua : steel,
      j * 0.032,
      0.912,
      0.09,
      0.024,
      0.005,
      0.004,
    )
  for (const k of [-1, 1]) {
    const s = (x) => k * x
    for (let j = 0; j < 4; j++) {
      const x = 0.226 + 0.026 * j
      block(
        root,
        j === 0 ? graphite : frame,
        s(x),
        -0.009 - 0.023 * j,
        0.039,
        0.053,
        0.139,
        0.491 - j * 0.022,
        [0, 0, k * 0.19],
      )
    }
    // Cushion welting around the rising hip guard.
    hose(root, bronze, 0.0039, [
      [s(0.229), 0.036, -0.177],
      [s(0.244), 0.053, -0.092],
      [s(0.245), 0.041, 0.135],
      [s(0.237), 0.024, 0.253],
    ])
    for (const [x, z, c] of [
      [0.248, -0.069, frame],
      [0.222, -0.001, titanium],
      [0.188, 0.056, graphite],
    ]) {
      rail(
        spine,
        k,
        x,
        [
          [0.015, z + 0.109],
          [0.177, z + 0.043],
          [0.368, z + 0.02],
          [0.576, z + 0.05],
          [0.654, z - 0.013],
        ],
        c === graphite ? 0.093 : 0.046,
        c === graphite ? 0.092 : 0.068,
        c,
      )
    }
    block(spine, frame, s(0.214), 0.808, 0.095, 0.071, 0.204, 0.205, [
      0,
      -k * 0.24,
      0,
    ])
    block(spine, bronze, s(0.209), 0.792, 0.162, 0.059, 0.171, 0.103, [
      0,
      -k * 0.24,
      0,
    ])
    block(spine, graphite, s(0.167), 0.795, 0.144, 0.069, 0.176, 0.146, [
      0,
      -k * 0.35,
      0,
    ])
    for (let i = 0; i < 3; i++)
      box(
        spine,
        i === 0 ? amber : onyx,
        s(0.205),
        0.847 - 0.019 * i,
        0.216,
        0.032,
        0.009,
        0.008,
        [0, -k * 0.24, 0],
      )
    block(spine, frame, s(0.263), 0.426, -0.112, 0.062, 0.745, 0.088)
    cylinder(spine, titanium, s(0.298), 0.416, -0.125, 0.022, 0.78, 0.022)
    for (const y of [0.127, 0.293, 0.548, 0.746])
      cylinder(spine, bronze, s(0.298), y, -0.125, 0.032, 0.04, 0.032)
    block(spine, steel, s(0.289), 0.368, -0.045, 0.094, 0.272, 0.114)
    for (let j = 0; j < 6; j++)
      box(
        spine,
        onyx,
        s(0.338),
        0.296 + 0.025 * j,
        -0.046,
        0.004,
        0.011,
        0.086,
        [0.36, 0, 0],
      )
    hose(root, onyx, 0.022, [
      [s(0.31), 0.403, -0.228],
      [s(0.34), 0.258, -0.241],
      [s(0.354), 0.046, -0.326],
      [s(0.364), -0.128, -0.288],
      [s(0.345), -0.189, -0.072],
    ])
    hose(root, cable, 0.013, [
      [s(0.328), 0.403, -0.218],
      [s(0.36), 0.269, -0.235],
      [s(0.377), 0.046, -0.318],
      [s(0.387), -0.128, -0.282],
      [s(0.358), -0.203, -0.072],
    ])
    block(root, frame, s(0.325), -0.143, -0.044, 0.092, 0.165, 0.083)
    block(root, steel, s(0.326), 0.404, -0.235, 0.057, 0.08, 0.056)
    spindle(root, k, 0.362, -0.17, -0.044, 0.043)
    // Two independent dampers share the cross-pin through the pedestal.
    block(shock, frame, s(0.267), -0.198, -0.032, 0.116, 0.061, 0.351)
    for (const z of [-0.164, 0.106]) {
      cylinder(shock, onyx, s(0.269), -0.159, z, 0.039, 0.094, 0.043)
      cylinder(shock, bronze, s(0.269), -0.116, z, 0.044, 0.012)
      cylinder(root, titanium, s(0.269), -0.094, z, 0.027, 0.123)
    }
    // The soles follow the pan under recoil. Two short forked arms carry
    // suspended pedals, with a clear gap underneath and a rolled heel stop.
    rail(
      root,
      k,
      0.102,
      [
        [-0.101, 0.112],
        [-0.187, 0.179],
        [-0.325, 0.216],
        [-0.325, 0.353],
      ],
      0.061,
      0.036,
      steel,
    )
    rod(root, onyx, [s(0.102), -0.15, 0.092], [s(0.102), -0.306, 0.24], 0.012)
    cylinder(root, frame, s(0.103), -0.326, 0.339, 0.024, 0.127, 0.024, ax)
    spindle(root, k, 0.154, -0.326, 0.339, 0.021)
    block(root, frame, s(0.101), -0.301, 0.358, 0.146, 0.029, 0.259)
    block(root, onyx, s(0.101), -0.288, 0.358, 0.133, 0.012, 0.24)
    block(root, titanium, s(0.101), -0.272, 0.233, 0.123, 0.043, 0.008)
    for (let j = 0; j < 8; j++)
      box(root, steel, s(0.101), -0.281, 0.254 + 0.031 * j, 0.124, 0.006, 0.011)
    box(root, aqua, s(0.101), -0.299, 0.488, 0.068, 0.003, 0.002)
    // Armrest linkage with pivoting switch console and knurled thumb wheels.
    const rest = group(root, s(0.345), 0.073, -0.14)
    rests.push(rest)
    spindle(root, k, 0.369, 0.073, -0.14, 0.081)
    rail(
      rest,
      k,
      0,
      [
        [0, 0],
        [0.069, 0.069],
        [0.126, 0.247],
        [0.192, 0.293],
      ],
      0.063,
      0.048,
      titanium,
    )
    rod(rest, bronze, [0, 0.02, 0.046], [0, 0.071, 0.188], 0.024)
    rod(rest, titanium, [0, 0.071, 0.188], [0, 0.115, 0.311], 0.016)
    block(rest, onyx, 0, 0.135, 0.311, 0.067, 0.084, 0.061)
    spindle(rest, k, 0.028, 0.115, 0.311, 0.029)
    block(rest, steel, 0, 0.162, 0.208, 0.13, 0.063, 0.458)
    block(rest, graphite, 0, 0.205, 0.141, 0.136, 0.067, 0.261)
    block(rest, onyx, 0, 0.191, 0.359, 0.138, 0.105, 0.182, [-0.139, 0, 0])
    block(rest, bronze, 0, 0.197, 0.433, 0.119, 0.082, 0.031, [-0.139, 0, 0])
    block(rest, frame, 0, 0.248, 0.358, 0.124, 0.042, 0.149, [-0.139, 0, 0])
    for (let i = -1; i <= 1; i++) {
      box(
        rest,
        i ? amber : aqua,
        i * 0.029,
        0.274,
        0.395,
        0.02,
        0.006,
        0.033,
        [-0.139, 0, 0],
      )
      box(
        rest,
        onyx,
        i * 0.029,
        0.267,
        0.34,
        0.02,
        0.019,
        0.028,
        [-0.139, 0, 0],
      )
    }
    pin(rest, 0.033, 0.182, 0.448, 0.009)
    pin(rest, -0.033, 0.182, 0.448, 0.009)
    // A cantilever runs beneath the palm. Each half of the console swings
    // across the knees only after the passenger and her shoes have settled.
    rail(
      root,
      k,
      0.344,
      [
        [0.068, -0.142],
        [0.021, 0.126],
        [0.036, 0.311],
        [0.178, 0.411],
        [0.303, 0.438],
      ],
      0.062,
      0.048,
      frame,
    )
    rod(
      root,
      titanium,
      [s(0.344), 0.027, 0.155],
      [s(0.344), 0.173, 0.411],
      0.011,
    )
    hose(root, cable, 0.008, [
      [s(0.376), 0.052, -0.123],
      [s(0.383), 0.026, 0.162],
      [s(0.377), 0.049, 0.309],
      [s(0.377), 0.178, 0.411],
      [s(0.366), 0.284, 0.426],
    ])
    spindle(root, k, 0.358, 0.041, 0.305, 0.034)
    spindle(root, k, 0.354, 0.177, 0.411, 0.029)
    cylinder(root, steel, s(0.344), 0.294, 0.438, 0.038, 0.064, 0.044, null, 16)
    cylinder(root, aqua, s(0.344), 0.306, 0.438, 0.039, 0.004, 0.039, null, 16)
    const wing = group(root, s(0.347), 0.339, 0.438)
    wing.name = '白磁一号／可動操作卓' + (k > 0 ? '＋' : '−')
    wings.push(wing)
    block(wing, frame, -s(0.169), 0.003, 0, 0.346, 0.043, 0.072)
    block(wing, steel, -s(0.154), -0.022, 0, 0.222, 0.011, 0.042)
    // Low dual glass leaves. The blue arcs meet across the join at lock;
    // the pilot's side carries a second, angled status screen and soft keys.
    const panel = group(wing, 0, 0.009, 0)
    panel.rotation.x = 0.394
    for (const [offset, width, height, toe] of [
      [0.245, 0.195, 0.168, 0],
      [0.077, 0.133, 0.112, 0.285],
    ]) {
      const unit = group(panel, -s(offset), height * 0.5, toe ? -0.018 : 0)
      unit.rotation.y = toe * k
      block(unit, frame, 0, 0, 0, width, height, 0.019)
      block(unit, onyx, 0, 0.003, -0.009, width - 0.011, height - 0.016, 0.007)
      box(
        unit,
        -0x10344b,
        0,
        0.004,
        -0.013,
        width - 0.021,
        height - 0.027,
        0.002,
      )
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * width * 0.145
        box(
          unit,
          i === 2 ? aqua : -0x478baa,
          x,
          height * 0.32,
          -0.014,
          width * 0.119,
          0.004,
          0.002,
        )
        box(
          unit,
          i === 0 ? amber : -0x478baa,
          x,
          -height * 0.31,
          -0.014,
          width * 0.107,
          0.003,
          0.002,
        )
      }
      block(unit, steel, 0, 0, 0.009, width - 0.013, height - 0.015, 0.004)
      block(unit, frame, 0, 0, 0.011, width - 0.017, height - 0.02, 0.004)
      for (const side of [-1, 1]) {
        pin(unit, side * (width / 2 - 0.015), -height / 2 + 0.016, 0.01, 0.004)
      }
      if (toe) {
        box(unit, aqua, s(0.043), 0.012, 0.014, 0.005, 0.048, 0.002)
        for (let i = 0; i < 6; i++)
          box(
            unit,
            -0x73d7e3,
            (i - 2.5) * 0.013,
            -0.004,
            -0.015,
            0.007,
            0.009 + 0.011 * Math.sin(i) ** 2,
            0.001,
          )
      } else {
        for (let i = 0; i < 12; i++) {
          const a = (i - 5.5) * 0.245
          box(
            unit,
            i % 4 ? -0x376077 : aqua,
            s(0.051 * Math.cos(a) - 0.099),
            0.051 * Math.sin(a),
            0.014,
            0.003,
            0.009,
            0.002,
            [0, 0, k * a],
          )
          box(
            unit,
            i % 3 ? aqua : -0x478baa,
            0.035 * Math.cos(a * 2),
            0.035 * Math.sin(a * 2),
            -0.015,
            0.004,
            0.014,
            0.002,
            [0, 0, 2 * a],
          )
        }
      }
    }
    // Rigid curved shoulder restraint. The two halves swing independently
    // around the common pivot and straddle the neck throughout their travel.
    const yoke = group(root, s(0.163), 0.688, -0.189)
    shoulders.push(yoke)
    cylinder(root, steel, s(0.213), 0.688, -0.189, 0.06, 0.249, 0.06, ax, 16)
    spindle(root, k, 0.332, 0.688, -0.189, 0.072)
    const profile = [
      [0, 0],
      [0.026, 0.085],
      [0.014, 0.2],
      [-0.031, 0.305],
      [-0.095, 0.368],
      [-0.212, 0.405],
      [-0.311, 0.395],
      [-0.392, 0.376],
    ]
    rail(yoke, k, 0, profile, 0.072, 0.044, titanium)
    rail(
      yoke,
      k,
      0.003,
      profile.map(([y, z], j) => [
        y - (j < 4 ? 0.018 : 0.001),
        z - (j >= 4 ? 0.023 : 0.009),
      ]),
      0.085,
      0.049,
      graphite,
    )
    rail(
      yoke,
      k,
      0.012,
      profile
        .slice(2)
        .map(([y, z], j) => [
          y + (j < 2 ? 0.024 : 0.008),
          z + (j < 2 ? 0.014 : 0.023),
        ]),
      0.022,
      0.012,
      bronze,
    )
    block(yoke, frame, 0, -0.367, 0.392, 0.093, 0.111, 0.07, [0.129, 0, 0])
    block(yoke, bronze, 0, -0.367, 0.426, 0.075, 0.093, 0.02, [0.129, 0, 0])
    block(yoke, onyx, 0, -0.365, 0.438, 0.061, 0.074, 0.012, [0.129, 0, 0])
    for (let i = -1; i <= 1; i++)
      box(
        yoke,
        i === 0 ? aqua : steel,
        0,
        -0.364 + i * 0.018,
        0.446 + i * 0.002,
        0.044,
        0.007,
        0.004,
        [0.129, 0, 0],
      )
    for (const y of [-0.325, -0.408]) pin(yoke, 0, y, 0.438, 0.006)
    block(root, frame, s(0.246), -0.092, 0.253, 0.052, 0.071, 0.02)
    pin(root, s(0.246), -0.092, 0.264, 0.011)
    for (let j = 0; j < 3; j++)
      box(
        root,
        j === 1 ? onyx : amber,
        s(0.198),
        -0.111 + j * 0.018,
        0.255,
        0.037,
        0.007,
        0.004,
      )
  }
  function animate(restraint = 0, recoil = 0, deployment = restraint) {
    const t = smoothstep(restraint, 0, 1)
    for (let i = 0; i < 2; i++) {
      const k = 2 * i - 1
      const a = smoothstep(restraint, i * 0.041, 0.955 + i * 0.045)
      shoulders[i].rotation.set(
        -1.419 * (1 - a),
        k * 1.56 * (1 - a) ** 1.8,
        0,
        'YXZ',
      )
      rests[i].rotation.x = 0.43 * (1 - t)
      const swing = 1 - smoothstep(deployment, i * 0.07, 0.93 + i * 0.07)
      // Lift the inner corner before sweeping it over the pilot's knees.
      wings[i].rotation.set(
        0,
        k * 1.41 * swing,
        k * 1.021 * smoothstep(swing, 0.74, 1),
        'YZX',
      )
    }
    shock.position.y = 0.046 * T.MathUtils.clamp(recoil, 0, 1)
  }
  animate()
  return { root, frame: animate }
}
