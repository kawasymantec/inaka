import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { deckLights } from './floodlights.js'
import { group } from './modelParts.js'

const { sin, cos, PI } = Math
const { lerp, smoothstep } = T.MathUtils
const side = [-1, 1],
  amber = -0xffbf6b,
  ice = -0x8bfaff,
  warning = -0xff3c22
const steel = 0x718193,
  black = 0x131c27,
  cast = 0x293748,
  stripe = 0xf2b444
const home = 17.1,
  track = 5.18,
  start = 76,
  door = 15

// The table side of the tatami stays put while the two central mats open.
function shaft({ root, box, rod, cylinder, lamp }) {
  const floor = group(root, 0, home, start)
  for (const k of side) box(floor, 0x774f35, 0, -0.105, k * 2.97, 7, 0.2, 2.5)
  const leaves = []
  const mat = (g, x, z, w, d) => {
    box(g, 0xb49d6b, x, -0.08, z, w, 0.16, d)
    for (const k of side)
      box(g, 0x443f36, x + k * (w / 2 - 0.032), 0.001, z, 0.054, 0.007, d)
    for (let i = 1; i < d / 0.017; i++)
      box(
        g,
        0x9a8057,
        x,
        0.001,
        z - d / 2 + 0.017 * i,
        w - 0.132,
        0.002,
        0.0035,
      )
  }
  for (const k of side) {
    mat(floor, 1.66 * k, 0, 1.96, 3.45)
    mat(floor, 0, 1.21 * k, 1.35, 1.04)
    const leaf = group(floor)
    leaves.push(leaf)
    mat(leaf, 0.34 * k, 0, 0.68, 1.36)
    leaf.position.y = -0.008
    for (let h = 0; h < 2; h++) {
      const z = h === 0 ? start + 0.93 : start - 0.93
      box(root, black, k * 0.84, 11.6, z, 0.25, 10.67, 0.22)
      rod(root, steel, [k * 0.732, 6.4, z], [k * 0.732, home, z], 0.041)
    }
    box(root, cast, k * 1.011, 11.65, start, 0.145, 10.6, 2.05)
    box(root, black, 0, 11.65, start + 1.05 * k, 2.1, 10.6, 0.1)
    for (let i = 0; i < 9; i++) {
      const y = home - 1.1 - i * 1.12
      box(root, cast, 0, y, start + k * 0.92, 1.9, 0.1, 0.081)
      box(root, steel, k * 0.908, y, start, 0.06, 0.124, 1.8)
      box(root, ice, k * 0.866, y, start, 0.055, 0.055, 0.43)
      box(root, ice, 0, y, start + k * 0.844, 0.43, 0.055, 0.055)
      lamp(root, 0, y, start + k * 0.829, 0.95, 0.58, 0x1abfff)
    }
  }
  // Shoji and glow above the top hatch.
  box(floor, -0xffd8aa, 0, 3, 0, 8, 0.1, 6)
  box(floor, 0x582d1e, 0, 0.32, -1.064, 1.5, 0.082, 0.757)
  box(floor, 0x875133, 0, 0.366, -1.064, 1.479, 0.015, 0.735)
  cylinder(floor, 0x46332a, 0.236, 0.38, -0.889, 0.101, 0.02, 0.101, null, 20)
  cylinder(floor, 0xc68939, 0.236, 0.452, -0.889, 0.046, 0.13, 0.039, null, 24)
  cylinder(floor, 0xffeed1, 0.236, 0.52, -0.889, 0.05, 0.009, 0.05, null, 24)
  cylinder(floor, 0x935025, 0.236, 0.525, -0.889, 0.043, 0.006, 0.042, null, 24)
  for (const k of side)
    for (const j of side)
      box(
        floor,
        0x523326,
        k * 0.63,
        0.155,
        -1.064 + j * 0.292,
        0.081,
        0.31,
        0.072,
      )
  return (t) => {
    for (const [i, k] of side.entries())
      leaves[i].position.x =
        k * 0.692 * (smoothstep(t, 0, 0.57) - smoothstep(t, 1.76, 2.23))
    floor.visible = t < 2.6
  }
}

function sled(props) {
  const { root, hero, pilot, box, cylinder, rod, emit, ball, lamp } = props
  const g = group(root)
  const sitter = pilot(g, hero)
  const pad = new RoundedBoxGeometry(0.715, 0.108, 0.72, 4, 0.053)
  emit(g, pad, 0x29406a, 0, 0.065, 0)
  box(g, black, 0, -0.028, 0, 0.759, 0.066, 0.763)
  box(g, steel, 0, 0.001, 0, 0.787, 0.026, 0.79)
  box(g, cast, 0, -0.069, 0, 0.606, 0.067, 0.729)
  box(g, black, 0, -0.108, 0, 0.494, 0.014, 0.54)
  box(g, cast, 0, -0.12, 0, 0.34, 0.027, 0.42)
  for (const k of side) {
    box(g, steel, 0, -0.129, k * 0.211, 0.443, 0.012, 0.036)
    box(g, ice, 0, -0.14, k * 0.211, 0.16, 0.017, 0.018)
  }
  for (const k of side)
    for (let j = -8; j <= 8; j++)
      box(g, 0x445981, k * 0.35, 0.073, j * 0.038, 0.008, 0.019, 0.01)
  const belt = []
  for (const k of side) {
    box(g, steel, k * 0.346, -0.044, 0, 0.071, 0.08, 0.8)
    box(g, ice, k * 0.346, -0.091, 0, 0.021, 0.016, 0.646)
    box(g, ice, k * 0.292, -0.039, 0.39, 0.083, 0.018, 0.018)
    box(g, black, k * 0.393, -0.038, 0, 0.03, 0.053, 0.557)
    for (let i = 0; i < 5; i++)
      box(
        g,
        stripe,
        k * 0.412,
        -0.038,
        (i - 2) * 0.101,
        0.009,
        0.047,
        0.053,
        [0.44, 0, 0],
      )
    for (const j of side) {
      ball(g, 0x203864, 0.333 * k, 0.068, 0.333 * j, 0.041)
      for (let i = -2; i <= 2; i++)
        rod(
          g,
          0x293e68,
          [0.333 * k, 0.075, 0.333 * j],
          [k * 0.384 + i * 0.007, 0.021, 0.394 * j],
          0.004,
          0.007,
        )
    }
    lamp(g, k * 0.346, -0.099, 0.024, 0.692, 0.151, 0x00cfff, 0.92)
    const rail = group(g, k * 0.318, 0.356, 0)
    belt.push(rail)
    cylinder(g, cast, k * 0.321, 0.176, 0, 0.022, 0.352)
    cylinder(g, steel, k * 0.321, 0.318, 0, 0.032, 0.081)
    let last
    for (let i = 0; i <= 16; i++) {
      const a = (i * PI) / 16
      const v = [k * 0.317 * (sin(a) - 1), -0.041 * cos(a), -0.328 * cos(a)]
      if (last) rod(rail, 0xb5b5b7, last, v, 0.016, 0.016, 10)
      last = v
    }
    box(rail, steel, -0.293 * k, -0.042, -0.326, 0.048, 0.064, 0.043)
    box(rail, black, -0.294 * k, -0.042, -0.349, 0.045, 0.039, 0.009)
    for (let i = -1; i <= 1; i++)
      box(
        rail,
        stripe,
        -0.294 * k + i * 0.014,
        -0.042,
        -0.355,
        0.007,
        0.035,
        0.004,
        [0, 0, 0.28],
      )
  }
  return {
    g,
    pose(t) {
      sitter(t)
      const loosen = 1 - smoothstep(t, 2.48, 3.14)
      for (const [i, k] of side.entries())
        belt[i].rotation.y = -k * 0.62 * loosen
    },
  }
}

function tunnel({ root, box, rod, lamp }) {
  const g = group(root, 0, track - 0.14, 0)
  // Segmented ribs meet a shallow planar floor. Streaks are physical
  // light battens spaced down the barrel, never a scrolling texture.
  for (let j = 0; j < 16; j++) {
    const a = (2 * PI * j) / 16,
      c = cos(a),
      s = sin(a)
    const rib = group(g, -2.35 * s, 1.28 + 2.35 * c, 0)
    rib.rotation.z = a
    box(rib, black, 0, 0, 45, 0.981, 0.11, 63)
    for (let i = 0; i < 22; i++) {
      const z = door + i * 2.85
      box(rib, cast, 0, -0.131, z, 0.954, 0.207, 0.128)
      if (j % 2 === 0) {
        box(rib, steel, 0.21, -0.119, z, 0.099, 0.205, 0.28)
        box(rib, j % 4 ? amber : ice, 0, -0.127, z + 1.44, 0.132, 0.042, 1.26)
        box(rib, cast, -0.16, -0.088, z + 1.44, 0.051, 0.067, 2.29)
      }
    }
    if (j % 4 === 0) {
      rod(rib, 0x94382a, [0.321, -0.189, 15], [0.321, -0.189, 76], 0.04)
      rod(rib, steel, [0.426, -0.205, 15], [0.426, -0.205, 76], 0.033)
      rod(rib, cast, [-0.34, -0.154, 15], [-0.34, -0.154, 76], 0.079)
      for (let n = 0; n < 20; n++) {
        const z = 16 + n * 3
        box(rib, steel, 0.362, -0.19, z, 0.188, 0.157, 0.082)
        box(rib, cast, -0.38, -0.159, z, 0.2, 0.224, 0.15)
        box(rib, amber, -0.39, -0.28, z, 0.076, 0.035, 0.114)
      }
    }
  }
  box(g, black, 0, -0.12, 45.5, 4, 0.21, 63)
  for (const k of side) {
    box(g, steel, k * 0.326, -0.045, 45, 0.107, 0.088, 64)
    box(g, cast, k * 1.584, 0.077, 45, 0.84, 0.108, 64)
    for (let j = 0; j < 56; j++) {
      const z = 15 + j * 1.1
      box(g, steel, k * 0.773, 0.001, z, 0.363, 0.011, 0.988)
      box(g, black, k * 0.77, 0.013, z, 0.158, 0.022, 0.793)
    }
    box(g, ice, k * 0.23, -0.007, 45, 0.03, 0.018, 64)
    box(g, cast, k * 0.79, -0.022, 45, 0.38, 0.04, 64)
    box(g, ice, k * 1.055, -0.007, 45, 0.023, 0.018, 64)
    for (let i = 0; i < 34; i++) {
      box(g, steel, k * 1.48, 0.01, 15 + i * 1.82, 0.614, 0.04, 0.083)
      box(g, amber, k * 1.73, 0.04, 15 + i * 1.82, 0.067, 0.019, 0.074)
    }
  }
  const gate = group(root, 0, track - 0.15, door)
  const leaves = []
  for (const k of side) {
    const p = group(gate)
    leaves.push(p)
    box(p, cast, k * 1.19, 1.83, 0, 2.38, 3.75, 0.42)
    for (let i = 0; i < 5; i++) {
      box(p, steel, k * 0.992, 0.357 + i * 0.747, 0.214, 1.902, 0.7, 0.085)
      box(p, cast, k * 0.993, 0.357 + i * 0.747, 0.257, 1.811, 0.65, 0.044)
      box(p, black, k * 0.966, 0.32 + i * 0.747, 0.292, 1.14, 0.032, 0.01)
      box(p, stripe, k * 0.178, 0.334 + i * 0.747, 0.304, 0.131, 0.449, 0.014, [
        0,
        0,
        -k * 0.438,
      ])
    }
    box(gate, black, k * 1.886, 1.85, 0.451, 0.303, 3.76, 0.346)
    box(gate, steel, k * 1.864, 1.85, 0.637, 0.118, 3.72, 0.05)
    for (let h = 0; h < 3; h++) {
      box(gate, warning, k * 1.862, 0.43 + h * 1.31, 0.714, 0.117, 0.237, 0.129)
      lamp(gate, k * 1.862, 0.43 + h * 1.31, 0.88, 0.891, 0.91, 0xff4717, 1)
    }
    box(gate, ice, k * 1.26, 3.452, 0.61, 0.829, 0.041, 0.051)
  }
  box(gate, cast, 0, 3.979, 0.343, 4.24, 1.05, 0.572)
  return (t) => {
    for (const [i, k] of side.entries())
      leaves[i].position.x = k * 2.467 * smoothstep(t, 7.04, 7.86)
    g.visible = t >= 2.47 && t < 8
    gate.visible = t >= 3 && t < 8
  }
}

function hangar({ root, box, rod, cylinder, lamp, emit }) {
  const g = group(root),
    link = group(g, 0, 5.01, 0)
  const steelBlue = 0x4e5a6a,
    enamel = 0xe69a27,
    graphite = 0x0b121c
  const chrome = 0x9da9b8,
    weld = 0x39424d,
    amberCore = -0xffeca6
  const lamps = [],
    clamps = [],
    carriage = []
  // Keep the close-up hardware in the same metal batch as the steelwork.
  const billet = new RoundedBoxGeometry(1, 1, 1, 1, 0.09)
  function block(parent, color, x, y, z, w, h, d) {
    emit(parent, billet, color, x, y, z, w, h, d)
  }
  function beacon(x, y, z) {
    cylinder(g, graphite, x, y, z, 0.111, 0.14, 0.13, null, 8)
    cylinder(g, warning, x, y + 0.151, z, 0.072, 0.165, 0.088, null, 8)
    cylinder(g, graphite, x, y + 0.242, z, 0.052, 0.029, 0.088, null, 8)
    lamps.push(lamp(g, x, y + 0.14, z + 0.08, 0.88, 0.86, 0xff2f09, 0.9))
  }
  // Pressure doors in the ceiling and side trusses have dark recesses.
  box(g, graphite, 0, -0.22, 0, 19, 0.32, 31)
  box(g, graphite, 0, 7, -8.21, 19, 15, 0.47)
  box(g, graphite, 0, 14.8, 0, 19, 0.38, 31)
  box(g, weld, 0, -0.091, 0, 8.23, 0.195, 6.92)
  for (const k of side) {
    box(g, graphite, k * 8.93, 6.92, 0, 0.3, 15, 31)
    for (let i = 0; i < 14; i++) {
      const x = k * (0.4 + 0.28 * i)
      box(g, i % 3 ? cast : steelBlue, x, 0.014, 0, 0.263, 0.037, 6.7)
    }
    for (let i = 0; i < 18; i++) {
      const z = -3.2 + i * 0.38
      box(g, k < 0 ? enamel : stripe, k * 3.74, 0.045, z, 0.34, 0.017, 0.14, [
        0,
        0.43 * k,
        0,
      ])
    }
    // Non-slip foot recesses in the launch pallet. Shallow tracks run the
    // full length of the deck, with amber markers around the load area.
    box(g, black, k * 4.04, 0, 0, 0.08, 0.09, 7.02)
    box(g, graphite, k * 1.61, 0.028, 0.237, 1.996, 0.056, 3.117)
    box(g, black, k * 1.61, 0.032, 0.244, 1.834, 0.062, 2.837)
    for (const x of [0.447, 2.837]) {
      box(g, graphite, k * x, 0.041, 0, 0.153, 0.046, 6.721)
      box(g, steel, k * (x + 0.079), 0.053, 0, 0.023, 0.055, 6.763)
      for (let n = 0; n < 8; n++) {
        const z = n * 0.861 - 3
        box(g, weld, k * x, 0.065, z, 0.124, 0.033, 0.41)
        box(g, amber, k * x, 0.089, z, 0.059, 0.012, 0.156)
      }
    }
    for (let n = 0; n < 8; n++) {
      const x = k * (0.714 + n * 0.262)
      box(g, weld, x, 0.049, 2.469, 0.244, 0.079, 1.006)
      box(g, graphite, x, 0.088, 2.32, 0.166, 0.046, 0.411)
      box(g, enamel, x, 0.102, 2.778, 0.124, 0.014, 0.243, [0, k * 0.546, 0])
    }
    for (let j = 0; j < 11; j++) {
      const z = j * 1.764 - 7.25
      box(g, cast, k * 4.25, 14.29, z + 0.87, 8.29, 0.28, 1.6)
      box(g, weld, k * 4.25, 13.94, z, 8.53, 0.56, 0.1)
      box(g, steelBlue, k * 4.25, 13.65, z, 8.59, 0.09, 0.31)
      for (let i = 0; i < 4; i++) {
        const v = i * 1.864
        box(g, black, k * (0.91 + v), 13.937, z + 0.087, 1.49, 0.352, 0.104)
      }
      box(g, black, k * 7.948, 6.59, z, 0.36, 14.42, 0.32)
      if (j % 2 === 0) {
        box(g, steelBlue, k * 7.604, 6.59, z, 0.091, 14.42, 0.54)
        for (let f = 0; f < 4; f++) {
          const h = f * 3.43
          box(
            g,
            cast,
            k * 7.84,
            h + 1.716,
            z + 1.764,
            0.23,
            4.87,
            0.225,
            [0.787, 0, 0],
          )
          box(
            g,
            cast,
            k * 7.81,
            h + 1.716,
            z + 1.764,
            0.19,
            4.87,
            0.225,
            [-0.787, 0, 0],
          )
        }
      } else {
        const x = k * 2.54
        box(g, black, x, 13.514, z, 1.27, 0.262, 0.76)
        for (const s of side) {
          box(g, steelBlue, x + s * 0.29, 13.381, z, 0.499, 0.121, 0.618)
          box(g, -0xebf4ff, x + s * 0.29, 13.305, z, 0.364, 0.049, 0.459)
        }
        lamp(g, x, 13.24, z, 2.27, 1.72, 0xbad6ff, 0.72)
      }
    }
    // Bundled cable runs drop from the side truss to the pressure rack.
    for (let n = 0; n < 3; n++) {
      const path = new T.CatmullRomCurve3([
        new T.Vector3(k * 6.87, 13.76, -3.9 + n * 0.217),
        new T.Vector3(k * 6.87, 10.361, -3.44 + n * 0.217),
        new T.Vector3(k * 5.989, 9.703 - n * 0.23, -2.67 + n * 0.217),
        new T.Vector3(k * 4.887, 10.421 - n * 0.21, -2.02 + n * 0.217),
      ])
      const hose = new T.TubeGeometry(path, 17, n === 2 ? 0.047 : 0.069, 7)
      emit(g, hose, n === 2 ? 0x77553b : graphite, 0, 0, 0)
    }
    // Dark side louvers catch the angled cool light in short strips.
    for (let n = 0; n < 9; n++) {
      const z = -6.36 + n * 1.764
      for (let row = 0; row < 4; row++) {
        const y = 1.49 + row * 3.166
        for (let v = 0; v < 6; v++)
          box(
            g,
            graphite,
            k * 8.58,
            y + 0.256 + v * 0.414,
            z,
            0.133,
            0.486,
            1.691,
            [0, 0, k * 0.457],
          )
        box(
          g,
          n % 3 ? weld : -0xe69035,
          k * 8.42,
          y + 2.603,
          z,
          0.132,
          0.071,
          1.18,
        )
      }
    }
    // Recessed conduits on the far wall. The mobile carriage runs in front.
    for (let i = 0; i < 6; i++) {
      const x = k * (0.26 + i * 1.25)
      box(g, cast, x, 6.64, -7.66, 1.138, 13.6, 0.37)
      for (let n = 0; n < 3; n++) {
        const r = 0.086 + n * 0.034
        cylinder(
          g,
          n === 1 ? 0x653726 : steelBlue,
          x + n * 0.32 - 0.41,
          6.78,
          -7.359,
          r,
          13.49,
          r,
          null,
          8,
        )
      }
      for (let n = 0; n < 8; n++) {
        box(g, black, x, 1.28 + n * 1.66, -7.238, 1.178, 0.19, 0.293)
      }
    }
    box(g, black, k * 1.684, 6.7, -5.844, 0.31, 13.61, 0.31)
    // Raised galleries, rolled I-beams, trussed cantilevers and safety rails.
    for (let floor = 0; floor < 4; floor++) {
      const h = 1.62 + floor * 3.166
      const edge = floor % 2 ? 5.67 : 5.98
      const run = 7.84 - edge
      box(g, black, (edge + run / 2) * k, h - 0.096, 0.98, run, 0.179, 16.77)
      box(g, weld, k * edge, h - 0.19, 0.98, 0.19, 0.329, 16.83)
      for (const s of side)
        box(
          g,
          steelBlue,
          k * edge,
          h - 0.177 + s * 0.155,
          0.98,
          0.27,
          0.054,
          16.86,
        )
      for (const v of [0.09, 0.45, 0.87])
        box(
          g,
          enamel,
          k * edge,
          h + v,
          0.98,
          0.048,
          v === 0.09 ? 0.11 : 0.044,
          16.82,
        )
      for (let j = 0; j < 11; j++) {
        const z = j * 1.597 - 7.06
        box(g, stripe, k * edge, h + 0.45, z, 0.042, 0.893, 0.049)
        box(g, steelBlue, k * edge, h - 0.17, z, 0.295, 0.382, 0.15)
        if (j === 6 || j === 4) beacon(k * edge, h + 0.914, z)
        if (j % 2 === 0) {
          box(g, cast, k * (edge + 1.035), h - 1.008, z, 2.45, 0.177, 0.212, [
            0,
            0,
            -k * 0.55,
          ])
          box(
            g,
            amber,
            k * (edge - 0.119),
            h - 0.178,
            z + 0.63,
            0.053,
            0.048,
            0.39,
          )
          box(g, steelBlue, k * 7.298, h + 1.069, z, 0.591, 2.11, 1.46)
          box(g, black, k * 6.953, h + 1.12, z, 0.141, 0.81, 1.24)
          for (let n = 0; n < 4; n++)
            box(
              g,
              n === 1 ? amber : cast,
              k * 6.857,
              h + 0.875 + n * 0.151,
              z,
              0.105,
              0.063,
              0.96,
            )
        }
      }
      if (k < 0) continue
      box(g, cast, 0, h - 0.173, -6.3, 14, 0.315, 2.08)
      for (const v of [0.07, 0.41, 0.87])
        box(g, enamel, 0, h + v, -5.262, 13.55, 0.05, 0.046)
      for (let j = -5; j <= 5; j++) {
        box(g, stripe, 1.28 * j, h + 0.45, -5.223, 0.047, 0.89, 0.043)
        box(g, black, 1.28 * j, h - 0.16, -5.22, 1.12, 0.174, 0.126)
        box(
          g,
          j % 3 ? -0xf59a42 : -0xc0d8ec,
          1.28 * j,
          h - 0.149,
          -5.14,
          0.535,
          0.081,
          0.062,
        )
      }
    }
  }
  for (const k of side) {
    // High-pressure pipe rack, column lift and maintenance ladders.
    const x = k * 4.83
    box(g, graphite, x, 6.68, -2.73, 1.19, 13.78, 1.681)
    for (const s of side) {
      box(g, weld, x + s * 0.53, 6.69, -1.71, 0.193, 13.6, 0.326)
      box(g, steelBlue, x + s * 0.53, 6.69, -1.56, 0.295, 13.6, 0.091)
      box(
        g,
        steelBlue,
        x - 0.14 * k + s * 0.244,
        6.06,
        -1.51,
        0.043,
        12.1,
        0.056,
      )
      for (let i = 0; i < 16; i++)
        box(g, black, x + s * 0.53, 0.3 + i * 0.832, -1.481, 0.104, 0.164, 0.08)
    }
    for (let j = 0; j < 39; j++)
      box(g, cast, x - 0.14 * k, 0.254 + j * 0.307, -1.451, 0.53, 0.044, 0.071)
    for (let i = 0; i < 4; i++) {
      const px = k * (4.62 + i * 0.189)
      cylinder(
        g,
        i % 2 ? weld : 0x724132,
        px,
        6.73,
        -0.97,
        0.077,
        13.37,
        0.077,
        null,
        8,
      )
      for (let j = 0; j < 7; j++)
        cylinder(
          g,
          steelBlue,
          px,
          0.369 + j * 1.938,
          -0.97,
          0.097,
          0.062,
          0.097,
          null,
          8,
        )
    }
    cylinder(g, cast, x, 3.127, 0, 0.314, 6.24, 0.352, null, 16)
    cylinder(g, chrome, x, 8.77, 0, 0.216, 5.724, 0.216, null, 16)
    for (let j = 0; j < 5; j++) {
      const y = 0.671 + j * 2.726
      box(g, graphite, x, y, -0.794, 1.25, 0.38, 1.777)
      cylinder(g, weld, x, y, 0, 0.461, 0.467, 0.461, null, 12)
      for (const s of side)
        cylinder(g, steel, x, y + s * 0.19, 0, 0.478, 0.046, 0.478, null, 12)
      if (j % 2 === 0) beacon(x - k * 0.48, y + 0.241, -0.252)
    }
    // A low-level ram holds the rail shoe while a second ram locks
    // the porcelain shoulder. The silver piston slides inside its sleeve.
    for (const height of [5.021, 7.714]) {
      const base = group(g, 0, height, 0)
      const upper = height > 6
      if (!upper) base.position.z = -0.77
      block(base, cast, k * 5.136, 0, -0.222, 1.324, 1.025, 1.343)
      block(base, steelBlue, k * 5.192, -0.018, 0.431, 0.988, 0.866, 0.159)
      box(base, black, k * 5.19, 0, 0.521, 0.778, 0.73, 0.065)
      for (let j = 0; j < 3; j++)
        box(
          base,
          stripe,
          k * (4.912 + j * 0.266),
          0,
          0.572,
          0.139,
          0.718,
          0.037,
          [0, 0, k * 0.267],
        )
      for (let n = 0; n < 5; n++) {
        const r = n % 2 ? 0.335 : 0.357
        cylinder(
          base,
          n % 2 ? cast : steelBlue,
          k * (4.978 + n * 0.145),
          0,
          0.196,
          r,
          0.126,
          r,
          [0, 0, PI / 2],
          16,
        )
      }
      if (!upper) continue
      const jack = group(base)
      clamps.push(jack)
      carriage.push(base)
      const axle = (p, tint, u, r, w, z = 0.155, y = 0) =>
        cylinder(p, tint, k * u, y, z, r, w, r, [0, 0, PI / 2], 20)
      axle(base, graphite, 4.77, 0.267, 0.941)
      axle(base, steelBlue, 4.504, 0.287, 0.538)
      for (const u of [4.312, 4.612, 4.757]) axle(base, black, u, 0.301, 0.04)
      axle(base, steel, 4.234, 0.309, 0.135)
      axle(base, black, 4.157, 0.251, 0.069)
      axle(jack, chrome, 4.046, 0.167, 1.252)
      axle(base, chrome, 4.192, 0.313, 0.022)
      axle(base, 0x9b7252, 4.142, 0.254, 0.039)
      for (let b = 0; b < 7; b++) {
        const a = (b * PI) / 6
        axle(
          base,
          graphite,
          4.15,
          0.026,
          0.07,
          0.155 + 0.282 * sin(a),
          0.282 * cos(a),
        )
      }
      axle(jack, 0xb37b33, 3.683, 0.189, 0.062)
      block(jack, weld, k * 3.531, 0, 0.059, 0.351, 1.028, 0.707)
      block(jack, black, k * 3.364, 0, 0.043, 0.127, 0.801, 0.532)
      block(jack, steelBlue, k * 3.592, 0, 0.391, 0.267, 0.308, 0.15)
      for (const s of side) {
        const y = s * 0.419
        block(jack, black, k * 4.173, y, 0.077, 1.164, 0.191, 0.287)
        block(jack, steelBlue, k * 4.219, y, 0.201, 0.938, 0.143, 0.088)
        block(jack, weld, k * 3.57, y, 0.074, 0.498, 0.302, 0.849)
        block(jack, steel, k * 3.55, y, 0.483, 0.411, 0.257, 0.106)
        box(jack, chrome, k * 3.536, y + s * 0.119, 0.531, 0.292, 0.018, 0.025)
        box(jack, graphite, k * 3.55, y, 0.543, 0.254, 0.159, 0.065)
        box(jack, -0xff9c22, k * 3.55, y, 0.58, 0.188, 0.109, 0.036)
        box(jack, amberCore, k * 3.55, y, 0.607, 0.104, 0.053, 0.027)
        lamp(jack, k * 3.55, y, 0.643, 0.622, 0.407, 0xff880e, 0.75)
        for (const sign of side)
          cylinder(
            jack,
            graphite,
            k * 3.55 + sign * 0.167,
            y,
            0.534,
            0.023,
            0.042,
            0.023,
            [PI / 2, 0, 0],
            6,
          )
        for (let j = 0; j < 3; j++) {
          const r = 0.147 - 0.044 * j
          cylinder(
            base,
            [black, steelBlue, weld][j],
            4.712 * k,
            y,
            0.537 + 0.062 * j,
            r,
            0.065,
            r,
            [PI / 2, 0, 0],
            12,
          )
        }
      }
    }
    // Deck plates, guide rails and maintenance lamps along the docking track.
    box(link, steel, k * 0.428, -0.08, 8, 0.216, 0.116, 13)
    box(link, ice, k * 0.326, -0.035, 8, 0.047, 0.039, 13)
    box(link, stripe, k * 0.76, -0.067, 8, 0.065, 0.096, 13)
    for (const y of [0.17, 0.53, 0.92])
      rod(link, stripe, [k * 0.713, y, 2.1], [k * 0.713, y, 14.9], 0.022)
    for (let j = 0; j < 13; j++) {
      rod(
        link,
        steel,
        [k * 0.713, 0, j + 2.1],
        [k * 0.713, 0.93, j + 2.1],
        0.021,
      )
      box(link, cast, k * 0.618, -0.025, j + 2, 0.213, 0.107, 0.94)
      box(link, amberCore, k * 0.592, 0.034, j + 2, 0.038, 0.027, 0.594)
      box(link, weld, k * 0.105, -0.041, j + 2, 0.184, 0.108, 0.91)
    }
  }
  box(link, black, 0, -0.17, 8, 1.51, 0.225, 13)
  // One tapered cone per task light. The perpendicular skirt is
  // invisible at the edge of the beam and loses energy before the deck.
  const shafts = new T.InstancedMesh(
    new T.CylinderGeometry(0.49, 1.731, 12.67, 18, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      depthWrite: false,
      vertexShader: `
        varying vec2 shaft;
        void main() {
          vec4 v = modelViewMatrix*instanceMatrix*vec4(position,1.);
          shaft=vec2(uv.y,abs(dot(normalMatrix*normal,normalize(-v.xyz))));
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader: `
        varying vec2 shaft;
        void main() {
          float fade=shaft.x*shaft.x*.24*shaft.y;
          gl_FragColor=vec4(.45,.72,1.,fade);
        }`,
    }),
    8,
  )
  shafts.material.forceSinglePass = true
  const pose = new T.Object3D()
  for (let i = 0; i < 8; i++) {
    pose.position.set(
      i % 2 ? 2.54 : -2.54,
      6.908,
      -5.486 + 3.528 * Math.floor(i / 2),
    )
    pose.updateMatrix()
    shafts.setMatrixAt(i, pose.matrix)
  }
  g.add(shafts)
  // A soft steam plume for each pressure release. Draw all wisps in one
  // pass, with each particle turned towards the camera.
  const N = 64
  const vapor = new Uint8Array(N * N * 4)
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = i / N - 0.5,
        y = j / N - 0.5
      const eddy = sin(23 * x + 3 * cos(13 * y)) * sin(12 * y + 2 * cos(19 * x))
      const rough =
        sin(65 * y + 4 * cos(28 * x)) * cos(39 * x + 3 * cos(64 * y))
      const rim = 1 - smoothstep(Math.hypot(x, y), 0.047, 0.496)
      const alpha = rim * (0.552 + 0.271 * eddy + 0.167 * rough)
      vapor.set([213, 221, 247, 255 * alpha], (j * N + i) * 4)
    }
  const noise = new T.DataTexture(vapor, N, N)
  noise.magFilter = T.LinearFilter
  noise.needsUpdate = true
  const mist = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: noise,
      transparent: true,
      depthWrite: false,
      opacity: 0.382,
    }),
    74,
  )
  mist.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
      mvPosition.xy+=mat2(instanceMatrix[0].xy,instanceMatrix[1].xy)*position.xy;
      gl_Position=projectionMatrix*mvPosition;
    `,
    )
  }
  mist.frustumCulled = false
  g.add(mist)
  return (t) => {
    g.visible = t >= 7 && t < 15.08
    if (!g.visible) return
    link.visible = t < 8 || t >= 13.5
    const release = smoothstep(t, 12.71, 13.36)
    for (const [i, k] of side.entries()) {
      clamps[i].position.x = k * 0.59 * release
      carriage[i].position.y = 7.714 + 1.193 * smoothstep(t, 13.44, 14.29)
    }
    const pulse = 0.64 + 0.36 * cos(8.7 * t)
    for (const flare of lamps) flare.scale.set(1.25 * pulse, 1.35 * pulse, 1)
    for (let i = 0; i < mist.count; i++) {
      const k = i % 2 ? 1 : -1
      const jet = i < 20
      const a = jet
        ? Math.min(1, Math.max(0, (t - 12.61 - (i % 10) * 0.031) * 1.27))
        : (t * 0.578 + i * 0.173) % 1
      const rise = sin(a * PI)
      if (jet) {
        pose.position.set(
          k * (3.663 + a * (0.56 + 0.29 * sin(i))),
          7.49 - a * (0.592 + cos(2.4 * i) * 0.361),
          0.42 + a * 0.288,
        )
        pose.scale.setScalar((0.58 + 0.492 * a) * rise)
      } else {
        const y = i % 6 < 2 ? 4.986 : 0.19
        pose.position.set(
          k * (4.816 + sin(i * 7.44) * 0.463 - a * 0.756),
          y + a * (2.36 + 0.534 * sin(i)),
          0.54 + 1.33 * cos(i),
        )
        pose.scale.setScalar((1.725 + a * 1.451) * rise)
      }
      pose.rotation.z = i + a * k * 1.728
      pose.updateMatrix()
      mist.setMatrixAt(i, pose.matrix)
    }
    mist.instanceMatrix.needsUpdate = true
  }
}

function hab({ root, box, cylinder, rod, lamp, emit }) {
  // Cut away the starboard skin for the profile camera. All coordinates
  // are in the docking cradle's frame; Haru faces -Z and the lens is at +X.
  const g = group(root),
    grips = group(g),
    shutters = [],
    panels = []
  const graphite = 0x0c121b,
    gun = 0x303445,
    alloy = 0x595b60,
    bronze = 0x83542c
  const copper = 0x963523,
    gold = -0xff9b24,
    hot = -0xffd57a,
    blue = -0x48dfff
  function pad(p, c, x, y, z, w, h, d, r = 0.012, angles = null) {
    emit(
      p,
      new RoundedBoxGeometry(
        w,
        h,
        d,
        1,
        Math.min(r, w * 0.45, h * 0.45, d * 0.45),
      ),
      c,
      x,
      y,
      z,
      1,
      1,
      1,
      angles,
    )
  }
  function bolt(p, x, y, z, r = 0.012) {
    cylinder(p, black, x, y, z, r * 1.56, 0.013, r * 1.56, [0, 0, PI / 2], 12)
    cylinder(p, steel, x + 0.009, y, z, r, 0.011, r, [0, 0, PI / 2], 6)
  }
  function hose(p, c, points, r) {
    const path = new T.CatmullRomCurve3(
      points.map((pt) => new T.Vector3(...pt)),
    )
    emit(
      p,
      new T.TubeGeometry(path, points.length * 3, r, 9, false),
      c,
      0,
      0,
      0,
    )
  }
  // The glass panels have a dark neutral base, so the strip lights and
  // service lights reflected across them leave a clear silhouette.
  function texture(width, height, paint) {
    if (typeof document === 'undefined') return null
    const el = document.createElement('canvas')
    el.width = width
    el.height = height
    paint(el.getContext('2d'), width, height)
    const map = new T.CanvasTexture(el)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
  }
  function glass(parent, map, x, y, z, w, h) {
    const face = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map }),
    )
    face.position.set(x, y, z)
    face.rotation.y = PI / 2
    parent.add(face)
    return face
  }
  const dusk = texture(768, 448, (p, w, h) => {
    const grad = p.createLinearGradient(0, 0, 0, h)
    for (const [t, col] of [
      [0, '#050811'],
      [0.43, '#102a3b'],
      [0.7, '#0c2131'],
      [1, '#090e18'],
    ])
      grad.addColorStop(t, col)
    p.fillStyle = grad
    p.fillRect(0, 0, w, h)
    for (let j = 0; j < 130; j++) {
      const x = (j * 167.131) % w,
        y = 35 + ((j * 78.421) % 352)
      p.fillStyle = j % 5 ? '#85c6f812' : '#46ccff53'
      p.fillRect(x, y, 1 + (j % 4), 2 + (j % 5))
    }
    for (let j = 0; j < 9; j++) {
      p.fillStyle = '#020a1666'
      p.fillRect(j * 91, 0, j % 3 ? 4 : 15, h)
      p.fillStyle = '#31596b88'
      p.fillRect(j * 91, 0, 1, h)
    }
    for (let j of [56, 232, 385]) {
      p.fillStyle = '#070d19'
      p.fillRect(0, j, w, 6)
      p.fillStyle = '#34516b'
      p.fillRect(0, j + 6, w, 1)
    }
    p.transform(1, 0, -0.205, 1, 0, 0)
    for (let j of [63, 127, 396, 577, 695]) {
      p.fillStyle = '#61c2fa0d'
      p.fillRect(j, 0, 32, h)
      p.fillStyle = '#b6e9fc09'
      p.fillRect(j + 11, 0, 29, h)
      p.fillStyle = '#e4f7ff1c'
      p.fillRect(j, 0, 1, h)
    }
  })
  // Two live displays share a single drawing of the alignment target and
  // its bus telemetry. Use a genuine emissive face recessed behind the bezel.
  const display = texture(512, 320, (p, w, h) => {
    const bg = p.createLinearGradient(0, 0, w, h)
    bg.addColorStop(0, '#012639')
    bg.addColorStop(0.45, '#017898')
    bg.addColorStop(1, '#012339')
    p.fillStyle = bg
    p.fillRect(0, 0, w, h)
    p.strokeStyle = '#56d5ec54'
    p.lineWidth = 1
    for (let j = 0; j < 20; j++) p.strokeRect(24 * j, 0, 24, h)
    for (let j = 0; j < 14; j++) p.strokeRect(0, 24 * j, w, 24)
    p.fillStyle = '#b3f9ff'
    p.font = 'bold 20px monospace'
    p.fillText('H-01   /   CRADLE SYNC', 21, 29)
    p.fillText('PWR', 383, 27)
    p.fillRect(8, 37, 496, 3)
    p.fillRect(8, 286, 496, 3)
    p.strokeStyle = '#89faff'
    p.lineWidth = 3
    p.strokeRect(18, 49, 107, 225)
    p.strokeRect(362, 49, 132, 225)
    for (let i = 0; i < 3; i++) {
      p.beginPath()
      p.arc(243, 160, 32 + i * 25, 0, PI * 2)
      p.stroke()
      p.strokeRect(229 - i * 21, 108 - i * 6, 28 + i * 42, 104 + i * 12)
    }
    p.fillRect(241, 58, 4, 204)
    p.fillRect(136, 158, 214, 4)
    for (let i = 0; i < 15; i++) {
      p.fillRect(33, 63 + i * 14, 47 + 29 * cos(i * 1.17), 5)
      p.fillRect(372, 68 + i * 13, 106, 2)
    }
    for (let i = 0; i < 10; i++)
      p.fillRect(
        378 + i * 10,
        264 - (62 + 46 * sin(i * 0.92)),
        6,
        62 + 46 * sin(i * 0.92),
      )
    p.fillStyle = '#e1ffff'
    for (let i = 0; i < 42; i++) p.fillRect(19 + 11 * i, 298, 7, i % 3 ? 8 : 15)
  })
  box(g, graphite, -0.72, 0.63, 0, 0.062, 1.84, 2.27)
  glass(g, dusk, -0.684, 0.796, 0, 1.85, 1.047)
  for (const k of side) {
    const sash = group(g)
    shutters.push(sash)
    pad(sash, black, -0.646, 0.754, k * 0.36, 0.058, 0.893, 0.716)
    glass(sash, dusk, -0.615, 0.754, k * 0.36, 0.711, 0.866)
    box(sash, gun, -0.609, 0.754, k * 0.013, 0.022, 0.91, 0.024)
    box(sash, alloy, -0.595, 0.757, k * 0.013, 0.01, 0.85, 0.007)
    for (const y of [0.367, 1.13]) {
      pad(sash, gun, -0.588, y, 0.066 * k, 0.035, 0.112, 0.151)
      box(sash, gold, -0.563, y, 0.064 * k, 0.011, 0.017, 0.078)
    }
  }
  // Broad octagonal window surround. Alternating ribs and recesses catch
  // the overhead amber light. The lower lip doubles as a service channel.
  for (const y of [0.295, 1.223]) {
    pad(g, graphite, -0.546, y, 0, 0.229, 0.179, 1.39)
    pad(g, gun, -0.431, y, 0, 0.078, 0.107, 1.196)
    box(g, alloy, -0.389, y + 0.032, 0, 0.011, 0.008, 1.16)
    box(g, black, -0.392, y, 0, 0.019, 0.038, 1.13)
    for (let j = -3; j <= 3; j++) {
      const z = j * 0.149
      box(g, j ? gold : blue, -0.371, y, z, 0.014, 0.012, 0.076)
      bolt(g, -0.388, y - 0.027, z - 0.065, 0.008)
    }
  }
  box(g, graphite, -0.568, 0.093, 0, 0.14, 0.41, 1.48)
  box(g, blue, -0.485, 0.212, 0, 0.016, 0.011, 1.16)
  // Overhead work lamp, with stepped reflector and nested warm tubes.
  box(g, black, 0, 1.501, 0, 2.19, 0.29, 2.52)
  for (let j = 0; j < 3; j++) {
    const x = -0.451 + j * 0.414
    pad(g, gun, x, 1.299, 0, 0.396, 0.136, 1.078, 0.026)
    pad(g, black, x, 1.229, 0, 0.327, 0.071, 0.833)

    pad(g, bronze, x, 1.194, 0, 0.237, 0.034, 0.651)
    pad(g, black, x, 1.184, 0, 0.211, 0.035, 0.619)
    for (let i = -1; i <= 1; i++) {
      box(g, gold, x + i * 0.054, 1.166, 0, 0.041, 0.011, 0.562)
      box(g, -0xffedb3, x + i * 0.054, 1.159, 0, 0.023, 0.007, 0.527)
    }
    for (const s of side) {
      pad(g, cast, x, 1.18, s * 0.384, 0.256, 0.083, 0.094)
      for (let j = -2; j <= 2; j++)
        box(g, graphite, x + 0.043 * j, 1.135, s * 0.384, 0.016, 0.009, 0.053)
      box(g, gold, x + 0.114, 1.163, s * 0.381, 0.005, 0.021, 0.066)
    }
    box(g, gold, x + 0.111, 1.182, 0, 0.016, 0.019, 0.544)
    lamp(g, x + 0.178, 1.119, 0, 1.1, 0.273, 0xff9b32, 0.77)
  }
  box(g, black, 0, -0.241, 0, 2.08, 0.179, 2.53)
  pad(g, gun, 0, -0.086, 0, 1.042, 0.146, 1.162, 0.052)
  pad(g, graphite, 0, -0.008, 0, 0.917, 0.068, 0.932, 0.029)
  pad(g, gun, 0.453, 0.011, 0, 0.104, 0.159, 0.984, 0.022)
  pad(g, black, 0.502, 0.021, 0, 0.039, 0.092, 0.515)
  pad(g, alloy, 0.518, 0.017, 0, 0.018, 0.047, 0.226)
  box(g, graphite, 0.532, 0.022, 0, 0.012, 0.018, 0.186)
  for (const k of side) {
    const z = k * 0.954
    box(g, graphite, 0, 0.524, z, 2.14, 1.828, 0.102)
    const canted = group(g, -0.572, 0.813, k * 0.652)
    canted.rotation.x = -k * 0.342
    pad(canted, black, 0, 0, 0, 0.207, 0.823, 0.174)
    pad(canted, alloy, 0.085, 0, 0, 0.079, 0.838, 0.132)
    pad(canted, gun, 0.117, 0, 0, 0.052, 0.821, 0.102)
    box(canted, bronze, 0.143, 0, -k * 0.042, 0.012, 0.786, 0.012)
    for (let j = -2; j <= 2; j++) bolt(canted, 0.149, j * 0.163, 0, 0.009)
    // Radiator rods and copper coolant return pipes along both sidewalls.
    for (let j = 0; j < 4; j++) {
      const x = -0.45 + j * 0.243
      const d = k * (0.805 + j * 0.019)
      hose(
        g,
        j % 2 ? copper : cast,
        [
          [x, -0.166, d],
          [x, 0.143, d],
          [x + 0.02, 0.233, d],
          [x + 0.113, 0.285, d],
          [x + 0.139, 0.428, d],
          [x + 0.139, 0.879, d],
          [x + 0.113, 1.019, d],
          [x + 0.014, 1.134, d],
          [x, 1.386, d],
        ],
        j % 2 ? 0.029 : 0.042,
      )
      for (const y of [0.054, 0.174, 1.196]) {
        cylinder(g, black, x, y, d, 0.054, 0.069, 0.054, null, 14)
        cylinder(g, steel, x, y + 0.008, d, 0.055, 0.019, 0.055, null, 14)
      }
      pad(g, gun, x - 0.052, 0.581, 0.929 * k, 0.185, 0.702, 0.162)
    }
    for (let j = 0; j < 3; j++) {
      const x = -0.498 + j * 0.424
      pad(g, gun, x, 0.579, 0.916 * k, 0.206, 1.439, 0.183, 0.024)
      pad(g, alloy, x + 0.106, 0.234, 0.901 * k, 0.038, 0.613, 0.195)
      pad(g, graphite, x + 0.129, 0.234, 0.9 * k, 0.035, 0.512, 0.139)
      for (let n = 0; n < 5; n++)
        box(g, cast, x + 0.149, 0.128 + 0.064 * n, 0.9 * k, 0.019, 0.029, 0.117)
      const arch = group(g, x, 1.114, k * 0.717)
      arch.rotation.x = -k * 0.836
      pad(arch, gun, 0, 0, 0, 0.357, 0.643, 0.168)

      pad(arch, bronze, 0, 0, -k * 0.089, 0.263, 0.367, 0.054)
      pad(arch, black, 0, 0, -k * 0.118, 0.224, 0.316, 0.038)
      for (let n = -1; n <= 1; n++) {
        box(
          arch,
          j === 0 ? blue : gold,
          0.055 * n,
          0,
          -k * 0.139,
          0.043,
          0.253,
          0.012,
        )
        box(
          arch,
          j === 0 ? ice : hot,
          0.055 * n,
          0,
          -k * 0.15,
          0.026,
          0.226,
          0.009,
        )
      }
      for (const m of side) {
        pad(arch, cast, 0, m * 0.235, -k * 0.085, 0.265, 0.086, 0.039)
        box(arch, black, 0, m * 0.235, -k * 0.108, 0.228, 0.055, 0.006)
        box(arch, alloy, 0, m * 0.235, -k * 0.11, 0.188, 0.018, 0.008)
      }
      lamp(
        arch,
        0.119,
        0,
        -k * 0.184,
        0.659,
        0.594,
        j === 0 ? 0x0093ff : 0xff971f,
        0.95,
      )
    }
    // Tilted navigation panels in armoured pods with separate function keys.
    const pod = group(g, -0.116, 0.553, k * 0.762)
    pod.rotation.y = k * 1.119
    pod.rotation.z = 0.287
    pad(pod, black, -0.057, -0.061, 0, 0.184, 0.556, 0.49, 0.033)
    pad(pod, alloy, 0.021, 0.007, 0, 0.114, 0.393, 0.48)
    pad(pod, graphite, 0.076, 0.037, 0, 0.055, 0.303, 0.439)
    pad(pod, cast, 0.098, 0.034, 0, 0.031, 0.267, 0.403)
    pad(pod, black, 0.113, 0.034, 0, 0.021, 0.249, 0.385)
    panels.push(glass(pod, display, 0.126, 0.034, 0, 0.366, 0.228))
    lamp(pod, 0.169, 0.029, 0, 0.636, 0.538, 0x00baff, 0.615)
    for (let i = -3; i <= 3; i++) {
      const d = i * 0.056
      pad(pod, black, 0.096, -0.136, d, 0.072, 0.053, 0.049, 0.006)
      box(
        pod,
        i === 0 ? ice : i % 2 ? gold : hot,
        0.136,
        -0.137,
        d,
        0.014,
        0.025,
        0.037,
      )
      box(pod, gold, 0.145, -0.133, d, 0.007, 0.018, 0.006)
      box(pod, graphite, 0.081, -0.242, d, 0.029, 0.043, 0.041)
      box(pod, amber, 0.102, -0.242, d, 0.019, 0.022, 0.025)
    }
    for (const d of side)
      for (const u of side)
        bolt(pod, 0.099, 0.031 + u * 0.141, d * 0.216, 0.008)
    pad(pod, bronze, 0.035, -0.196, 0, 0.124, 0.047, 0.427)
    box(pod, hot, 0.108, -0.196, 0, 0.022, 0.019, 0.391)
    pad(pod, black, 0.001, -0.446, 0, 0.233, 0.396, 0.457)
    for (let j = 0; j < 3; j++) {
      const d = k * (j * 0.078 - 0.072)
      hose(
        pod,
        j === 1 ? copper : alloy,
        [
          [0.13, -0.722, d],
          [0.13, -0.379, d],
          [0.118, -0.325, d],
          [0.072, -0.266, d],
        ],
        0.023,
      )
      cylinder(pod, black, 0.131, -0.427, d, 0.034, 0.041)
    }

    lamp(pod, 0.151, -0.186, 0, 0.68, 0.321, 0xff890b, 0.69)
    // Foreground elbows and the clamped outer hydraulic lines.
    const conduit = group(g, 0.252, 0.609, k * 0.846)
    pad(conduit, black, 0, -0.05, 0, 0.18, 0.794, 0.152, 0.026)
    pad(conduit, cast, 0.108, -0.05, 0, 0.076, 0.743, 0.121)
    for (let j = 0; j < 6; j++)
      box(conduit, graphite, 0.159, -0.283 + 0.03 * j, 0, 0.01, 0.019, 0.108)
    for (const y of [0.018, 0.228]) {
      pad(conduit, bronze, 0.152, y, 0, 0.085, 0.111, 0.116)
      pad(conduit, graphite, 0.188, y, 0, 0.028, 0.088, 0.102)
      box(conduit, gold, 0.205, y, 0, 0.013, 0.053, 0.079)
      box(conduit, hot, 0.214, y, 0, 0.01, 0.025, 0.056)
      lamp(conduit, 0.244, y, 0, 0.348, 0.287, 0xff8d29, 0.648)
    }
    const q = k * 0.793
    hose(
      g,
      copper,
      [
        [0.279, -0.21, q],
        [0.324, 0.108, q],
        [0.332, 0.286, q],
        [0.394, 0.387, q],
        [0.47, 0.429, q],
        [0.57, 0.626, q],
        [0.57, 0.856, q],
        [0.486, 1.013, q],
        [0.422, 1.134, q],
      ],
      0.033,
    )
    for (const y of [0.731, 0.798])
      cylinder(g, black, 0.567, y, q, 0.047, 0.026, 0.047, null, 16)
    for (const v of [0.16, 0.252]) {
      pad(g, gun, 0.328, v, q, 0.098, 0.044, 0.102)
      bolt(g, 0.377, v, q, 0.008)
    }
    for (const y of [0.109, 1.066]) {
      rod(g, bronze, [-0.545, y, 0.892 * k], [0.562, y, 0.892 * k], 0.026)
      rod(
        g,
        steel,
        [-0.545, y + 0.057, 0.892 * k],
        [0.562, y + 0.057, 0.892 * k],
        0.011,
      )
    }
    // Seat restraint sockets, servo pivots and extending manual grips.
    pad(g, gun, 0.436, 0.038, k * 0.387, 0.137, 0.171, 0.289)
    pad(g, black, 0.427, 0.127, k * 0.386, 0.119, 0.012, 0.221, 0.004)
    pad(g, black, 0.511, 0.027, k * 0.391, 0.026, 0.088, 0.208)
    pad(g, gold, 0.523, 0.037, k * 0.391, 0.021, 0.043, 0.166)
    box(g, hot, 0.536, 0.041, k * 0.391, 0.014, 0.018, 0.146)
    lamp(g, 0.551, 0.03, k * 0.39, 0.37, 0.206, 0xff890a, 0.632)
    bolt(g, 0.526, -0.038, k * 0.376)
    box(g, gold, 0.427, 0.135, k * 0.386, 0.061, 0.006, 0.149)
    box(g, hot, 0.428, 0.139, k * 0.387, 0.029, 0.003, 0.128)
    lamp(g, 0.485, 0.142, k * 0.387, 0.313, 0.142, 0xff981a, 0.61)
    const pin = (parent, x, y, z, r) => {
      cylinder(parent, graphite, x, y, z, r, 0.101, r, [0, 0, PI / 2], 20)
      cylinder(
        parent,
        alloy,
        x + 0.054,
        y,
        z,
        r * 0.826,
        0.022,
        r * 0.826,
        [0, 0, PI / 2],
        16,
      )
      bolt(parent, x + 0.069, y, z, r * 0.417)
    }
    const x = k * 0.306
    pad(g, graphite, x, 0.052, 0.014, 0.166, 0.163, 0.181)
    pad(g, gun, x, 0.105, 0.014, 0.149, 0.133, 0.124)
    pin(g, x, 0.156, 0.011, 0.053)
    rod(
      grips,
      black,
      [x, 0.121, 0.013],
      [k * 0.236, 0.298, -0.192],
      0.052,
      0.042,
    )
    rod(
      grips,
      alloy,
      [x + 0.032, 0.124, 0.013],
      [k * 0.236 + 0.032, 0.299, -0.192],
      0.031,
      0.027,
    )
    pin(grips, k * 0.236, 0.301, -0.192, 0.043)
    const a = new T.Vector3(k * 0.236, 0.301, -0.192),
      b = new T.Vector3(k * 0.185, 0.477, -0.292)
    const ring = (lo, hi, r, c) =>
      rod(
        grips,
        c,
        a.clone().lerp(b, lo).toArray(),
        a.clone().lerp(b, hi).toArray(),
        r,
        r,
        16,
      )
    ring(0.11, 1, 0.029, black)
    ring(0.168, 0.241, 0.036, alloy)
    for (let i = 0; i < 5; i++)
      ring(0.278 + i * 0.112, 0.358 + i * 0.112, 0.032, graphite)
    ring(0.812, 0.91, 0.035, bronze)
    ring(0.91, 0.963, 0.035, hot)
    ring(0.963, 1.025, 0.032, black)
  }
  return (t) => {
    g.visible = t >= 15
    if (!g.visible) return
    grips.position.y = -0.46 + 0.46 * smoothstep(t, 15, 15.83)
    for (const [i, k] of side.entries()) {
      shutters[i].position.z = k * 0.697 * (1 - smoothstep(t, 15.42, 16.48))
      panels[i].material.color.setScalar(
        0.11 + 0.89 * smoothstep(t, 15.12 + i * 0.12, 15.65 + i * 0.12),
      )
    }
  }
}

export function buildRoute(p) {
  const { scene, mecha, setCamera, lamp, root } = p
  const lift = shaft(p),
    s = sled(p),
    tube = tunnel(p),
    bay = hangar(p),
    cockpit = hab(p)
  scene.background = new T.Color(0x06101d)
  scene.fog = new T.FogExp2(0x061730, 0.035)
  const key = new T.DirectionalLight(0xffeddb, 2.46)
  key.position.set(4, 7, 3)
  const rim = new T.DirectionalLight(0x7abaff, 2.8)
  rim.position.set(-4, 2, -4)
  const fill = new T.HemisphereLight(0xd7e0fa, 0x9b8391, 1.44)
  const cabin = new T.PointLight(0xffb750, 2.3, 1.78)
  scene.add(key, rim, fill, cabin)
  const crane = new T.PointLight(0xffb05e, 20, 9)
  scene.add(crane)
  crane.position.set(0, 5.64, 3.46)
  const left = new T.PointLight(0x4fbdff, 5, 3.6)
  scene.add(left)
  const flare = lamp(root, 0, 6.44, 14.7, 7, 7, 0xffe4ac, 0.87)
  const lightDeck = deckLights(p)
  const visor = lamp(mecha.anchors.jaw, 0, -0.02, 0.042, 0, 0, 0xffa123, 0.85)
  const steam = []
  for (const k of side)
    for (let j = 0; j < 14; j++) {
      const cloud = lamp(
        root,
        k * (0.62 + 2.48 * p.random()),
        -0.37,
        0.54 + p.random(),
        1,
        1,
        0xb4d8ff,
        0.103,
      )
      steam.push({ cloud, j, k })
    }
  return (t, dt) => {
    lift(t)
    tube(t)
    bay(t)
    cockpit(t)
    s.pose(t)
    const y = lerp(home, track, smoothstep(t, 0.34, 3.34))
    // Constant cruise with an eased departure.
    const u = Math.max(0, Math.min(1, (t - 3.35) / 4.65))
    const z =
      t < 13.5
        ? lerp(start, 11.5, u * u * (2 - u))
        : lerp(10.52, 0.87, smoothstep(t, 13.15, 15.12))
    s.g.position.set(0, y, z)
    s.g.visible = t < 7 || t >= 13.5
    left.position.set(-0.843, y + 0.675, z + 0.271)
    left.intensity = t > 1 && t < 7 ? 2.24 + 1.6 * cos(z * 2) : 0
    if (t >= 15) s.g.position.set(0, 0, 0)
    cabin.position.copy(s.g.position)
    cabin.position.y += 1.23
    cabin.position.z -= 0.31
    cabin.intensity = t < 2 ? 1.74 : t >= 15 ? 1 : 1.1 + 0.593 * cos(3.14 * z)
    lightDeck(t)
    const inBay = t >= 7 && t < 15
    const reveal = smoothstep(t, 8.09, 11.12)
    key.intensity = inBay ? 0.12 + 0.41 * reveal : t < 1.5 ? 3.03 : 1.93
    fill.intensity = inBay ? 0.095 + 0.22 * reveal : 1.44
    rim.intensity = inBay ? 0.32 + 0.31 * reveal : 2.8
    crane.intensity =
      (inBay ? 6.4 * smoothstep(t, 9.7, 10.78) : 10.5) *
      (1 - smoothstep(t, 13.35, 14.2))
    mecha.root.visible = t > 7.14 && t < 15
    mecha.update(dt, {
      action: 'standby',
      power: 0.04 + 0.9 * smoothstep(t, 10.69, 10.91),
      hatch: smoothstep(t, 8.12, 10.22),
    })
    // The sleeping helmet first looks down towards the boarding cradle.
    const awake = smoothstep(t, 10.69, 10.92)
    mecha.anchors.head.rotation.x = 0.34 - 0.19 * smoothstep(t, 10.9, 11.97)
    const pulse = awake * (1 - 0.71 * smoothstep(t, 10.97, 11.57))
    visor.visible = pulse > 0
    visor.scale.set(3.46 * pulse, 1.21 * pulse, 1)
    flare.visible = t >= 7 && t < 8
    flare.scale.setScalar(9 * sin(PI * Math.min(1, Math.max(0, t - 7))))
    for (const { cloud, j, k } of steam) {
      const doorShot = t < 8
      const rise = (t + 0.231 * j) % 1.55
      cloud.visible = t > 7.12 && t < 14.75
      cloud.position.y = (doorShot ? 4.93 : -0.09) + rise * 1.27
      cloud.position.z = doorShot ? 15.79 : 0.754 + 0.73 * sin(j)
      cloud.position.x = k * ((doorShot ? 2 : 4) - 0.34 * rise + 0.5 * cos(j))
      cloud.scale.setScalar(3.2 * Math.sin((PI * rise) / 1.55))
    }
    if (t < 1.5) {
      setCamera(
        0.017,
        home + 2.28 + 0.174 * t,
        start + 0.292,
        0,
        y,
        start,
        49,
        -0.018 * t,
      )
    } else if (t < 2.5) {
      setCamera(0.028, y - 0.525, start + 0.774, 0, y + 0.597, start, 71)
    } else if (t < 3.5) {
      setCamera(0.08, y + 0.496, z - 0.785, 0, y + 0.323, z, 46)
    } else if (t < 5.5) {
      const a = (t - 3.5) * 0.5
      setCamera(
        1.891,
        y + 0.46 + 0.177 * a,
        z - 0.578 + 1.215 * a,
        0,
        y + 0.501,
        z - 0.092,
        43,
        -0.049 * sin(a * PI),
      )
    } else if (t < 7) {
      const a = (t - 5.5) / 1.5
      setCamera(-0.343, y + 0.66, z + 1.446, 0, y + 0.576, z - 0.86, 55 - a * 7)
    } else if (t < 8) {
      setCamera(0.048, 5.23, 20.37 - t + 7, 0, 6.561, 15, 48)
    } else if (t < 12.5) {
      const a = (t - 8) / 4.5
      setCamera(
        -1.92 + 2.86 * a,
        0.32 + 1.3 * a,
        6.44 + 2.62 * a,
        0,
        1.83 + 4.36 * smoothstep(t, 8.07, 11.65),
        0,
        57 + 4 * a,
      )
    } else if (t < 13.5) {
      setCamera(4.65, 7.28, 3.29 - (t - 12.5), 3.19, 7.685, 0, 48)
    } else if (t < 15) {
      setCamera(0.314, y + 0.76, z + 1.57, 0, y + 0.602, z - 0.88, 56)
    } else {
      setCamera(1.331, 0.571, 0.224 - 0.12 * (t - 15), 0, 0.548, -0.08, 57)
    }
  }
}
