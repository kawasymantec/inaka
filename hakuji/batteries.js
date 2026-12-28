// Local +Z faces the valley. The ridge, lintels, eaves and even the
// foundations are split into two rail bogies before the lift can move.
import * as T from 'three'
import { group, PI, rig, tau, V } from './modelParts.js'
import { finish, openSky } from './finishes.js'
import { volleys } from './support.js'

const { sin, cos, tan, hypot, atan2 } = Math
const { smoothstep: ease } = T.MathUtils
const sides = [-1, 1]
const steel = 0x495260,
  dark = 0x1e2430,
  black = 0x10141d
const silver = 0xb7c1c7,
  safety = 0xe1a532,
  red = 0xa32b25
const oak = 0x674539,
  beam = 0x452f29,
  tile = 0x474e60
const axial = [PI / 2, 0, 0],
  lateral = [0, 0, PI / 2]

// Raised tile joints and ridge caps give a moving silhouette
// against the sky. Both leaves share a ridge line until they separate.
function roof({ box }, g, side, eave, depth, slope) {
  const span = 5.62,
    x = (side * span) / 2
  const top = eave + depth * tan(slope)
  for (const end of sides) {
    const rot = [end * slope, 0, 0]
    const length = depth / cos(slope),
      z = (end * depth) / 2
    const y = (eave + top) / 2
    box(g, tile, x, y, z, span, 0.19, length, rot)
    box(g, beam, x, eave - 0.16, end * (depth - 0.11), span, 0.25, 0.2)
    box(g, 0x292832, x, eave - 0.05, end * depth, span, 0.13, 0.16)
    for (let i = 0; i < 20; i++) {
      const X = (side * span * (i + 0.5)) / 20
      box(
        g,
        i % 7 ? 0x686d7c : 0x737680,
        X,
        y + 0.116,
        z,
        0.089,
        0.102,
        length + 0.08,
        rot,
      )
      if (i % 2 === 0)
        box(g, oak, X, eave - 0.06, z + end * 1.62, 0.11, 0.14, 1, rot)
    }
    for (let i = 1; i < 12; i++) {
      const dist = (depth * i) / 12
      box(
        g,
        0x333948,
        x,
        top - dist * tan(slope) + 0.106,
        end * dist,
        span,
        0.046,
        0.049,
        rot,
      )
    }
    box(g, 0x86868b, side * 5.58, y, z, 0.12, 0.33, length + 0.15, rot)
  }
  box(g, 0x2d303c, x, top + 0.11, 0, span, 0.25, 0.47)
  box(g, 0x767984, x, top + 0.26, 0, span, 0.12, 0.3)
  box(g, tile, side * 5.55, top + 0.19, 0, 0.18, 0.51, 0.49)
}

// Barn doors, a kiln with a stepped brick flue and a plaster town house.
function house(r, side, kind) {
  const { box, cylinder, rod, root } = r
  const leaf = group(root),
    x = side * 2.5
  const barn = kind === 0,
    kiln = kind === 1
  const plaster = [0x906b54, 0xe2d4ba, 0xe9dfce][kind]
  const height = [4.73, 4.28, 5.06][kind]
  const slope = [0.357, 0.355, 0.328][kind]
  const halfDepth = 3.44
  const h = height + 0.31
  box(leaf, 0x777372, x, 0.26, 0, 4.996, 0.46, 7.17)
  box(leaf, plaster, x, (h + 0.43) / 2, 0, 4.98, h - 0.43, halfDepth * 2)
  // The gables become the inner walls of the opened firing bay.
  for (let i = 0; i < 15; i++) {
    const span = ((15 - i) * halfDepth) / 15
    box(
      leaf,
      plaster,
      x,
      h + (i * tan(slope) * halfDepth) / 15,
      0,
      4.978,
      0.13,
      2 * span,
    )
  }
  for (const z of [-3.35, 0, 3.35]) {
    box(leaf, beam, side * 4.95, h / 2 + 0.26, z, 0.24, h - 0.28, 0.21)
  }
  box(leaf, oak, side * 4.99, h, 0, 0.16, 0.22, 7.58)
  box(leaf, oak, side * 5.01, h + 0.55, 0, 0.17, 1.1, 0.2)
  for (const end of sides) {
    const z = end * halfDepth
    for (const y of [0.52, h - 0.44]) box(leaf, beam, x, y, z, 5, 0.21, 0.24)
    for (const off of [0.11, 2.5, 4.87])
      box(leaf, oak, side * off, h / 2 + 0.2, z, 0.18, h - 0.49, 0.28)
    for (let i = 0; i < 24; i++) {
      const tall = barn ? h - 0.92 : 0.68
      const wood = [0x684538, 0x785644, 0x5f4137, 0x62473b, 0x805c47][
        (i + kind) % 5
      ]
      box(
        leaf,
        wood,
        side * (0.106 + i * 0.208),
        0.61 + tall / 2,
        z + end * 0.035,
        0.196,
        tall,
        0.079,
      )
    }
    if (barn) {
      box(leaf, 0x33211f, x, 2.27, z + end * 0.113, 4.62, 3.4, 0.08)
      box(leaf, 0x654a3f, x, 2.26, z + end * 0.16, 4.41, 3.24, 0.068)
      for (let i = 0; i < 13; i++)
        box(
          leaf,
          oak,
          side * (0.48 + 0.336 * i),
          2.26,
          z + end * 0.207,
          0.048,
          3.23,
          0.06,
        )
      for (const j of sides)
        box(leaf, 0x95765e, x, 2.26, z + end * 0.25, 5.34, 0.17, 0.099, [
          0,
          0,
          j * 0.63,
        ])
      box(leaf, beam, x, 4.26, z + end * 0.11, 4.8, 0.22, 0.27)
      box(leaf, 0x9e9177, side * 0.41, 1.58, z + end * 0.31, 0.08, 0.52, 0.06)
    } else {
      for (const y of [1.81, kiln ? 3.67 : 4.03]) {
        const winH = y < 2 ? 1.63 : kiln ? 0.62 : 1.19
        box(leaf, beam, x, y, z + end * 0.125, 4.26, winH, 0.16)
        box(
          leaf,
          side === 1 && y < 2 ? 0xbba07d : 0x646878,
          x,
          y,
          z + end * 0.209,
          4.06,
          winH - 0.14,
          0.042,
        )
        for (let j = 0; j < 9; j++)
          box(
            leaf,
            beam,
            side * (0.49 + j * 0.501),
            y,
            z + end * 0.244,
            j % 2 ? 0.045 : 0.097,
            winH,
            0.055,
          )
        box(leaf, oak, x, y + 0.11, z + end * 0.25, 4.1, 0.053, 0.041)
        box(leaf, oak, x, y - winH * 0.5, z + end * 0.17, 4.5, 0.098, 0.42)
      }
      box(leaf, beam, x, 2.86, z + end * 0.35, 5, 0.31, 0.66)
      box(leaf, tile, side * 2.61, 3, z + end * 0.41, 5.22, 0.16, 1.21, [
        end * 0.23,
        0,
        0,
      ])
      for (let i = 0; i < 18; i++)
        box(
          leaf,
          0x686b79,
          side * (0.126 + 0.29 * i),
          3.09,
          z + end * 0.41,
          0.065,
          0.085,
          1.23,
          [end * 0.23, 0, 0],
        )
    }
  }
  roof(r, leaf, side, height, 4.22, slope)
  // The gutters, porch and veranda move with each half. Keep the
  // centre line unobstructed all the way down to the stone sill.
  const pipe = side * 4.88
  rod(
    leaf,
    0x4a4142,
    [pipe, height - 0.12, 4.18],
    [pipe, height - 0.4, 3.68],
    0.069,
  )
  cylinder(leaf, 0x464041, pipe, height / 2 - 0.15, 3.68, 0.065, height - 0.46)
  for (const y of [0.61, 2.17, 3.65])
    box(leaf, steel, pipe, y, 3.62, 0.18, 0.089, 0.25)
  if (barn) {
    for (const y of [1.02, 3.53]) {
      box(leaf, dark, side * 4.47, y, 3.733, 0.64, 0.116, 0.048)
      cylinder(leaf, steel, side * 4.71, y, 3.74, 0.067, 0.33)
    }
  } else if (kiln) {
    const pot = side * 4.13
    box(leaf, 0x807465, pot, 0.22, 4.42, 1.36, 0.41, 1.04)
    cylinder(leaf, 0xdcdacb, pot, 0.72, 4.47, 0.406, 0.6, 0.24, null, 16)
    cylinder(leaf, 0xe3decf, pot, 1.143, 4.47, 0.162, 0.258, 0.41, null, 16)
    for (const y of [0.95, 1.025])
      cylinder(leaf, 0x263568, pot, y, 4.47, 0.412, 0.051, 0.41, null, 16)
    cylinder(leaf, 0x324269, pot, 1.314, 4.47, 0.196, 0.116, 0.17, null, 16)
    cylinder(leaf, 0x21202d, pot, 1.38, 4.47, 0.139, 0.024, 0.133, null, 16)
    for (let i = 0; i < 4; i++) {
      const X = side * (0.36 + i * 0.632)
      box(leaf, 0x22405e, X, 2.406, 4.37, 0.594, 0.753, 0.058)
      if (i === 1) {
        cylinder(leaf, 0xece3d6, X, 2.43, 4.408, 0.196, 0.022, 0.196, axial, 16)
        cylinder(leaf, 0x244263, X, 2.43, 4.431, 0.136, 0.023, 0.136, axial, 16)
      }
    }
    box(leaf, oak, side * 1.36, 2.775, 4.354, 2.7, 0.08, 0.19)
  } else {
    box(leaf, beam, x, 3.34, 3.94, 4.96, 0.15, 0.97)
    box(leaf, oak, x, 4.02, 4.27, 4.96, 0.084, 0.15)
    for (let i = 0; i < 22; i++)
      box(leaf, oak, side * (0.176 + i * 0.22), 3.69, 4.27, 0.058, 0.664, 0.064)
    for (let i = 0; i < 5; i++)
      box(leaf, oak, x, 0.49, 3.61 + i * 0.235, 4.97, 0.119, 0.222)
  }
  if (kiln && side > 0) {
    for (let i = 0; i < 8; i++) {
      const w = 1.34 - 0.057 * i
      box(
        leaf,
        i % 2 ? 0xa25a43 : 0xae634b,
        3.7,
        5.75 + i * 0.47,
        -1.7,
        w,
        0.49,
        w,
      )
      box(leaf, beam, 3.7, 5.93 + i * 0.47, -1.7, w + 0.04, 0.06, w + 0.04)
    }
    box(leaf, 0x733833, 3.7, 9.53, -1.7, 1.11, 0.24, 1.11)
    box(leaf, 0x201e26, 3.7, 9.66, -1.7, 0.78, 0.06, 0.78)
  }
  // Revealed inner face with trusswork, docking teeth and a lamp.
  const inside = group(leaf)
  box(inside, dark, 0, h / 2, 0, 0.11, h, 6.76)
  for (const sign of sides) {
    box(inside, steel, -side * 0.06, h / 2, sign * 1.67, 0.13, 0.16, 5.28, [
      sign * 0.91,
      0,
      0,
    ])
    for (let i = 0; i < 6; i++) {
      box(inside, 0x8c919c, 0, 0.8 + i * 0.65, sign * 3.26, 0.35, 0.22, 0.28)
      box(
        inside,
        i % 2 ? black : safety,
        -side * 0.19,
        0.8 + i * 0.65,
        sign * 3.26,
        0.066,
        0.22,
        0.27,
      )
    }
  }
  const lamp = group(inside)
  box(inside, steel, -side * 0.12, h - 0.5, 3.32, 0.58, 0.27, 0.37)
  cylinder(lamp, -0xff451e, -side * 0.25, h - 0.209, 3.32, 0.118, 0.326, 0.145)
  return { leaf, inside, lamp }
}

function pedestal({ box, cylinder, root }, head, turn, pitch, kind) {
  const band = [safety, red, 0x8fa79b][kind]
  // A fixed circular recess, two tracks and steel guide teeth.
  cylinder(root, dark, 0, 0.09, 0, 3.41, 0.19, 3.51, null, 36)
  cylinder(root, black, 0, 0.19, 0, 3.08, 0.058, 3.18, null, 36)
  for (const s of sides) {
    box(root, dark, 0, 0.067, 2.89 * s, 20.5, 0.118, 0.43)
    box(root, silver, 0, 0.125, 2.89 * s, 20.5, 0.073, 0.146)
    for (let i = -8; i <= 8; i++)
      box(root, 0x756d67, i * 1.18, 0.028, 2.89 * s, 0.31, 0.12, 0.92)
  }
  for (let i = 0; i < 40; i++) {
    const a = (i * tau) / 40
    box(
      root,
      i % 2 ? safety : dark,
      3.254 * sin(a),
      0.195,
      3.254 * cos(a),
      0.444,
      0.031,
      0.188,
      [0, a, 0],
    )
  }
  cylinder(head, dark, 0, -0.15, 0, 2.47, 5, 2.47, null, 24)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    box(head, steel, 2.51 * sin(a), 0.81, 2.51 * cos(a), 0.54, 2.6, 0.241, [
      0,
      a,
      0,
    ])
    box(head, silver, 2.51 * sin(a), 1.51, 2.51 * cos(a), 0.23, 1.54, 0.26, [
      0,
      a,
      0,
    ])
  }
  cylinder(head, steel, 0, 2.22, 0, 2.87, 0.46, 2.87, null, 36)
  cylinder(head, silver, 0, 2.48, 0, 2.86, 0.1, 2.86, null, 36)
  cylinder(turn, black, 0, 2.62, 0, 2.32, 0.23, 2.54, null, 32)
  cylinder(turn, steel, 0, 2.82, 0, 2.5, 0.27, 2.5, null, 32)
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    box(
      turn,
      i % 4 === 0 ? band : dark,
      2.47 * sin(a),
      2.82,
      2.47 * cos(a),
      0.36,
      0.174,
      0.16,
      [0, a, 0],
    )
  }
  const mount = pitch.parent
  const width = kind === 2 ? 2.13 : 1.68
  for (const s of sides) {
    const x = width * s
    if (kind === 2) {
      for (const z of [-0.47, 0.47]) {
        cylinder(turn, dark, x, 3.02, z, 0.26, 0.56)
        cylinder(mount, silver, x, 2.57, z, 0.162, 0.83)
      }
    }
    box(mount, dark, x, 3.55, 0, 0.52, 1.44, 2.12)
    box(mount, steel, x, 3.83, 0, 0.61, 1.46, 1.48, [0.38, 0, 0])
    cylinder(mount, silver, x + s * 0.24, 4, 0, 0.59, 0.22, 0.59, lateral, 16)
    cylinder(mount, dark, x + s * 0.36, 4, 0, 0.44, 0.11, 0.44, lateral, 16)
    cylinder(mount, band, x + s * 0.43, 4, 0, 0.28, 0.06, 0.28, lateral, 10)
    box(mount, black, x, 3.45, 0.99, 0.53, 0.78, 0.37, [0.34, 0, 0])
    box(mount, -0xffc262, x, 3.57, 1.114, 0.28, 0.11, 0.1, [0.34, 0, 0])
    box(mount, band, x, 3.18, 1.223, 0.405, 0.106, 0.051)
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      cylinder(
        mount,
        dark,
        x + s * 0.359,
        4 + 0.507 * cos(a),
        0.507 * sin(a),
        0.052,
        0.057,
        0.052,
        lateral,
        6,
      )
    }
    for (let i = 0; i < 5; i++) {
      box(
        mount,
        i % 2 ? silver : dark,
        x,
        3.86 + 0.104 * i,
        0.823 + (i - 2) * 0.042,
        0.49,
        0.058,
        0.124,
        [0.38, 0, 0],
      )
    }
  }
  cylinder(pitch, steel, 0, 0, 0, 0.5, width * 2, 0.5, lateral)
  box(pitch, dark, 0, 0, -1.21, 2.36, 1.48, 1.47)
  for (let i = -4; i <= 4; i++)
    box(pitch, steel, i * 0.239, 0, -1.94, 0.153, 1.31, 0.26)
}

// A separate barrel carriage slides in the trunnions. Positions below are
// given in the fully extended pose; all emitted shots inherit the recoil.
function twins({ box, cylinder }, pitch, slide) {
  const tips = []
  for (const s of sides) {
    const x = s * 0.71
    const carriage = group(slide)
    box(pitch, steel, x, 0, 0.32, 1.36, 1.58, 2.75)
    box(pitch, 0x8a919c, x, 0.62, 1.61, 1.31, 0.63, 0.51, [0.59, 0, 0])
    box(pitch, safety, x, 0.82, 0.52, 1.05, 0.122, 1.48)
    for (let i = 0; i < 5; i++)
      box(pitch, dark, x, 0.898, 0.04 + i * 0.24, 0.94, 0.039, 0.115)
    cylinder(pitch, black, x, 0, 1.67, 0.647, 0.29, 0.647, axial, 16)
    cylinder(pitch, silver, x, 0, 1.81, 0.536, 0.21, 0.6, axial, 16)
    for (const sign of sides) {
      cylinder(
        pitch,
        silver,
        x + sign * 0.419,
        -0.47,
        1.834,
        0.103,
        0.28,
        0.103,
        axial,
        10,
      )
      cylinder(
        pitch,
        dark,
        x + sign * 0.419,
        -0.47,
        1.986,
        0.057,
        0.039,
        0.057,
        axial,
        8,
      )
    }
    cylinder(carriage, dark, x, 0, 2.64, 0.4, 1.72, 0.48, axial, 16)
    cylinder(carriage, steel, x, 0, 4.08, 0.281, 1.57, 0.371, axial, 16)
    for (const z of [2.11, 2.31, 3.18, 3.5, 4.61]) {
      const w = z < 3.4 ? 0.484 : z < 4 ? 0.394 : 0.324
      cylinder(
        carriage,
        z === 2.31 ? safety : silver,
        x,
        0,
        z,
        w,
        0.12,
        w,
        axial,
        16,
      )
    }
    cylinder(carriage, dark, x, 0, 5, 0.39, 0.72, 0.39, axial, 16)
    cylinder(carriage, silver, x, 0, 5.33, 0.4, 0.09, 0.4, axial, 16)
    cylinder(carriage, black, x, 0, 5.38, 0.295, 0.02, 0.295, axial, 16)
    for (let i = 0; i < 3; i++)
      box(carriage, black, x, 0, 4.82 + i * 0.165, 0.81, 0.195, 0.084)
    tips.push(group(carriage, x, 0, 5.4))
  }
  return tips
}

function plasma({ box, cylinder }, pitch, carriage) {
  cylinder(pitch, steel, 0, 0, 0.48, 1.02, 2.59, 1.16, axial, 16)
  cylinder(pitch, dark, 0, 0, 1.53, 1.14, 0.54, 1.14, axial, 16)
  cylinder(carriage, 0x364e62, 0, 0, 3.43, 0.56, 3.13, 0.66, axial, 18)
  for (let j = 0; j < 8; j++) {
    const z = 2 + j * 0.336
    cylinder(carriage, 0xbf6e3b, 0, 0, z, 0.746, 0.159, 0.746, axial, 16)
    cylinder(
      carriage,
      -0x76fbff,
      0,
      0,
      z + 0.118,
      0.722,
      0.076,
      0.722,
      axial,
      16,
    )
  }
  for (const s of sides) {
    box(pitch, red, s * 1.034, 0, 0.48, 0.578, 1.44, 2.78)
    box(pitch, silver, s * 1.027, 0, 1.855, 0.594, 1.38, 0.198)
    for (let j = 0; j < 7; j++)
      box(pitch, dark, s * 1.325, 0, -0.53 + j * 0.313, 0.077, 1.12, 0.16)
    box(carriage, dark, s * 0.778, 0, 3.4, 0.24, 0.57, 3.31)
    box(carriage, red, s * 0.852, 0, 3.45, 0.149, 0.39, 2.8)
  }
  for (const [z, r, c] of [
    [4.66, 0.91, steel],
    [4.84, 0.871, red],
    [4.99, 0.826, silver],
    [5.014, 0.72, dark],
    [5.03, 0.58, -0x4cefff],
    [5.07, 0.39, -0xffffff],
  ]) {
    cylinder(carriage, c, 0, 0, z, r, 0.155, r, axial, 20)
  }
  return [group(carriage, 0, 0, 5.15)]
}

function rockets({ box, cylinder }, pitch, carriage) {
  const tips = []
  for (const s of sides) {
    const x = s * 0.984
    box(pitch, dark, x, 0, 0.26, 1.77, 1.94, 2.89)
    box(carriage, 0x717f78, x, 0, 1.25, 1.76, 1.96, 3.85)
    box(carriage, black, x, 0, 3.176, 1.69, 1.86, 0.081)
    for (const z of [0.82, 1.31, 2.43, 3.04]) {
      box(carriage, steel, x, 0, z, 1.84, 2.045, 0.144)
      box(
        carriage,
        z === 2.43 ? safety : 0x88938e,
        x,
        1.039,
        z,
        1.49,
        0.051,
        0.159,
      )
    }
    for (let i = 0; i < 4; i++)
      box(
        carriage,
        black,
        x + s * 0.884,
        0.06,
        1.62 + i * 0.148,
        0.072,
        0.92,
        0.082,
        [0, 0, -s * 0.23],
      )
  }
  for (const col of [0.64, 1.33])
    for (const y of [0.596, 0, -0.596])
      for (const s of sides) {
        const x = col * s
        cylinder(carriage, silver, x, y, 3.24, 0.298, 0.255, 0.298, axial, 12)
        cylinder(carriage, black, x, y, 3.369, 0.239, 0.102, 0.239, axial, 12)
        tips.push(group(carriage, x, y, 3.46))
      }
  return tips
}

// One draw for twelve retractable nose cones. Index against the same
// timeline as the flight paths, so a delayed frame cannot reload a tube.
function rack(carriage, muzzles, mount, pitch) {
  const rounds = new T.InstancedMesh(
    new T.CylinderGeometry(0.046, 0.19, 0.26, 10).rotateX(PI / 2),
    new T.MeshPhongMaterial({ color: 0x995444, specular: 0x84736d }),
    muzzles.length,
  )
  rounds.frustumCulled = false
  carriage.add(rounds)
  const at = muzzles.map(
    (_, i) =>
      volleys.find(([id, tube]) => id === 2 && tube === i)?.[2] ?? Infinity,
  )
  const start = Math.min(...at)
  const lastShot = Math.max(...at.filter(Number.isFinite))
  const pose = new T.Matrix4()
  let last = -1
  return (time) => {
    // Clear the turntable before elevating the tubes onto the rising
    // part of the rocket arc. Reverse that motion after the last shot.
    const lead = time - start,
      tail = time - lastShot
    mount.position.y =
      0.86 * ease(lead, -1.82, -0.98) * (1 - ease(tail, 1.23, 2.06))
    const elevate = ease(lead, -1.45, -0.17) * (1 - ease(tail, 0.36, 1.66))
    pitch.rotation.x += (-0.61 - pitch.rotation.x) * elevate
    let count = 0
    for (let i = 0; i < at.length; i++) {
      if (time >= at[i]) continue
      const p = muzzles[i].position
      rounds.setMatrixAt(count++, pose.makeTranslation(p.x, p.y, p.z - 0.024))
    }
    if (count !== last) {
      rounds.count = last = count
      rounds.instanceMatrix.needsUpdate = true
    }
  }
}

function battery(scene, site, index) {
  const root = group(scene)
  root.position.set(site.x, site.y, site.z)
  root.rotation.y = site.yaw
  root.name = [
    '源／納屋・二連装砲',
    '清／窯場・プラズマ砲',
    'サヨ／民家・多連装ミサイル',
  ][index]
  const facade = rig(null, '可動家屋')
  const halves = sides.map((s) => house(facade, s, index))
  facade.done()
  facade.root.traverse((o) => {
    if (o.material?.isMeshPhongMaterial) {
      o.material.specular.setHex(0x30282a)
      o.material.shininess = 22
    }
  })
  root.add(facade.root)
  const machine = rig(null, '防衛砲台')
  root.add(machine.root)
  const lift = group(machine.root),
    swivel = group(lift),
    mount = group(swivel),
    pitch = group(mount, 0, 4)
  const carriage = group(pitch)
  pedestal(machine, lift, swivel, pitch, index)
  const muzzles = [twins, plasma, rockets][index](machine, pitch, carriage)
  machine.done()
  const loadRack = index === 2 ? rack(carriage, muzzles, mount, pitch) : null
  const secondRound = volleys.find(([id, tube]) => id === 0 && tube === 1)[2]
  const materials = new Set()
  machine.root.traverse((o) => {
    if (o.material?.isMeshPhongMaterial) materials.add(o.material)
  })
  for (const mat of materials) finish(mat, false, 0.83)
  openSky(machine.root)
  const point = new V()
  function update(open, target, kick = 0, disabled = 0, time = 0) {
    const split = ease(open, 0.028, 0.512)
    halves.forEach(({ leaf, inside, lamp }, i) => {
      leaf.position.x = sides[i] * split * 5.07
      inside.visible = open > 0.01
      lamp.visible =
        open > 0.01 && disabled < 0.5 && sin(time * 13 + i * PI) > 0.02
    })
    machine.root.visible = open > 0
    lift.visible = open > 0.335
    const height = ease(open, 0.335, 0.812)
    lift.position.y = -5.18 * (1 - height)
    const align = ease(open, 0.636, 1)
    point.copy(target)
    root.worldToLocal(point)
    point.y -= 4 + lift.position.y
    swivel.rotation.y =
      (1 - align) * (index === 1 ? -0.464 : 0.51) +
      align * atan2(point.x, point.z)
    pitch.rotation.x =
      -(0.125 * (1 - align) + align * atan2(point.y, hypot(point.x, point.z))) -
      kick * 0.032 +
      disabled * 0.49
    pitch.rotation.z = disabled * 0.13
    carriage.position.z =
      -(1 - align) * [1.98, 1.72, 0.62][index] - kick * [0, 0.224, 0.112][index]
    if (index === 0) {
      const gun = time >= secondRound ? 1 : 0
      for (let i = 0; i < 2; i++) {
        const barrel = muzzles[i].parent
        barrel.position.z =
          (i === gun ? -kick * 0.668 : 0) - disabled * (i ? 0.29 : 1.13)
        barrel.rotation.x = disabled * (i ? 0.038 : 0.131)
      }
    }
    loadRack?.(time)
    root.updateWorldMatrix(false, true)
  }
  update(0, new V(0, 4, 0), 0, 0, 0)
  return { root, muzzles, update }
}

export function buildBatteries(scene, sites) {
  return sites.map((site, i) => battery(scene, site, i))
}
