import { BufferGeometry, Float32BufferAttribute } from 'three'
import { group, PI, tau } from './modelParts.js'

// Metres in the torso frame. The seat at (0,5.57,.05) slides through a
// narrower opening than the sphere itself. The exterior doors retain
// their original porcelain profiles and hinge lines.
export const cabin = {
  y: 5.86,
  radius: 1.02,
  width: 0.516,
  height: 0.89,
  power: 2.65,
}
const cy = cabin.y - 4.41,
  { radius, width, height, power } = cabin
const graphite = 0x101925,
  alloy = 0x364457,
  nickel = 0x808c99,
  bronze = 0xb58a53
const ice = -0x90e0ff,
  blue = -0x3b87ad
const { sin, cos, sqrt, abs, pow, asin } = Math
const signed = (v, n) => Math.sign(v) * pow(abs(v), n)
const section = (a, n, rx, ry) => [
  rx * signed(cos(a), 2 / n),
  ry * signed(sin(a), 2 / n),
]
// Indexed strips, all merged into the existing per-joint material batches.
// x/y are Cartesian on the breast so the porcelain design crosses both doors.
function surface(
  emit,
  parent,
  color,
  cols,
  rows,
  point,
  reverse = false,
  atlas = 0,
) {
  const pos = [],
    uv = [],
    index = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const [x, y, z] = point(i / cols, j / rows, j)
      pos.push(x, cy + y, z)
      if (atlas) uv.push(0.5 + x / 2.736, 0.5 + y / 2)
      if (!i || !j) continue
      const d = j * (cols + 1) + i,
        c = d - 1,
        b = d - cols - 1,
        a = b - 1
      if (reverse) index.push(a, c, b, b, c, d)
      else index.push(a, b, c, b, d, c)
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  if (atlas) g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  emit(parent, g, color, 0, 0, 0, 1, 1, 1, null, atlas)
}

export function sphericalBay({ chest, emit, cylinder, box }) {
  const bay = group(chest)
  bay.name = '白磁一号／搭乗口'
  const backdrop = group(bay)
  backdrop.name = '白磁一号／球面モニター'
  const lamps = [group(bay), group(bay), group(bay)]
  const aperture = (a) => section(a, power, width, height)
  // Sweep the bowl from the back pole to the exact intersection between
  // the seat's travel envelope and the sphere. Normals face the occupant.
  surface(
    emit,
    backdrop,
    -0x070e1c,
    64,
    25,
    (u, v) => {
      const [x, y] = aperture(u * tau)
      const r = Math.hypot(x, y)
      const a = PI + (asin(r / radius) - PI) * v
      const k = (radius * sin(a)) / r
      return [x * k, y * k, radius * cos(a)]
    },
    true,
  )
  // Dark panel seams, recessed scan rings and independent docking lights
  // follow the curved screen. No flat end wall behind the pilot.
  function arc(
    parent,
    tint,
    angle,
    width,
    start = 0,
    length = tau,
    segments = 64,
  ) {
    surface(
      emit,
      parent,
      tint,
      segments,
      Math.ceil(width / 0.12),
      (u, v) => {
        const a = start + length * u,
          b = angle + v * width,
          r = radius - 0.008
        return [cos(a) * sin(b) * r, sin(a) * sin(b) * r, -cos(b) * r]
      },
      true,
    )
  }
  for (const a of [0.293, 0.706, 1.121, 1.616]) arc(bay, -0x162d41, a, 0.009)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    arc(bay, -0x172b3a, 0.31, 1.63, a, 0.006, 1)
    arc(bay, -0x2a4d65, 0.654, 0.018, a + 0.038, 0.41, 7)
    arc(lamps[i % 3], i % 4 ? blue : ice, 0.73, 0.015, a + 0.06, 0.094, 3)
    arc(bay, -0x24445c, 1.107, 0.018, a + 0.052, 0.296, 5)
  }
  // A stepped return connects the shell's circular throat to the exterior
  // seal. The inner pressure door runs behind the lip, ahead of the chair.
  function rim(parent, color, profile, start = 0, sweep = tau, segments = 64) {
    surface(
      emit,
      parent,
      color,
      segments,
      profile.length - 1,
      (u, v, j) => {
        const [x, y] = aperture(start + u * sweep)
        const [pad, depth] = profile[j]
        return [
          x * (1 + pad / width),
          y * (1 + pad / height),
          depth ?? sqrt(radius ** 2 - x * x - y * y),
        ]
      },
      true,
    )
  }
  rim(bay, -0x101b2d, [
    [0, null],
    [0, 0.884],
    [0.023, 0.896],
  ])
  rim(bay, alloy, [
    [0.005, 0.945],
    [0.005, 0.984],
    [0.025, 0.995],
    [0.04, 0.995],
    [0.06, 0.982],
  ])
  rim(bay, graphite, [
    [0.06, 0.982],
    [0.089, 0.978],
    [0.117, 0.921],
  ])
  rim(bay, nickel, [
    [0.042, 0.989],
    [0.048, 0.996],
    [0.054, 0.992],
  ])
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    rim(
      bay,
      i % 3 ? blue : ice,
      [
        [0.013, 0.995],
        [0.022, 1],
      ],
      a + 0.018,
      0.212,
      6,
    )
    rim(
      lamps[i % 3],
      i % 8 ? ice : -0xff9862,
      [
        [0, 0.803],
        [0, 0.837],
      ],
      a + 0.061,
      0.083,
      4,
    )
  }
  const shutter = group(bay)
  shutter.name = '白磁一号／内隔壁'
  // Upper edge disappears under the chest. Only the bottom is rounded,
  // so the single blade covers the whole aperture throughout its descent.
  surface(emit, shutter, alloy, 32, 3, (u, v) => {
    const x = (2 * u - 1) * 0.532
    const low = -0.906 * pow(1 - pow(abs(2 * u - 1), power), 1 / power)
    return [x, low + (0.915 - low) * v, 0.922 - 0.018 * (2 * u - 1) ** 2]
  })
  const axis = [PI / 2, 0, 0]
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const y = s * (0.473 + 0.098 * j)
      box(shutter, graphite, 0, cy + y, 0.924, 0.55 - 0.065 * j, 0.015, 0.011)
    }
    box(shutter, ice, s * 0.426, cy, 0.918, 0.013, 0.296, 0.012)
  }
  for (const [r, z, c] of [
    [0.395, 0.928, graphite],
    [0.366, 0.938, nickel],
    [0.348, 0.945, graphite],
    [0.299, 0.95, alloy],
    [0.163, 0.955, graphite],
    [0.145, 0.96, bronze],
    [0.122, 0.967, graphite],
  ])
    cylinder(shutter, c, 0, cy, z, r, 0.012, r, axis, 40)
  for (let j = 0; j < 18; j++)
    surface(
      emit,
      shutter,
      j % 3 ? blue : ice,
      5,
      1,
      (u, v) => {
        const a = (tau * j) / 18 + 0.017 + 0.312 * u,
          r = 0.308 + v * 0.021
        return [cos(a) * r, sin(a) * r, 0.954]
      },
      true,
    )
  function boardingBay(hatch, time) {
    bay.visible = hatch > 0
    const lift = Math.max(0, (hatch - 0.6) / 0.4)
    shutter.position.y = 1.807 * lift * lift * (3 - 2 * lift)
    shutter.visible = lift < 1
    lamps[0].visible = sin(time * 4.8) > 0.16
    lamps[1].visible = sin(time * 6.7 + 1.62) > -0.49
    lamps[2].visible = sin(time * 3.42 + 3.51) > -0.02
  }
  return { boardingBay, backdrop }
}
