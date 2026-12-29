import { panorama } from './panorama.js'
import * as T from 'three'
import { group } from './modelParts.js'
import { canvas } from './instruments.js'

// Glazed cockpit sill, inset annunciators and the two linked throttles.
// Dimensions are measured from the pilot's eye. All changeable
// status lamps share a single atlas so even the alarm uses one texture.
export function canopy({
  root,
  box,
  rod,
  cylinder,
  panel,
  bolts,
  screen,
  steel,
  ink,
  silver,
  rubber,
  copper,
  brass,
  blue,
  gold,
}) {
  const { cos, sin, PI } = Math
  const visor = group(root, 0, -0.125, -0.841)
  const tell = canvas(896, 128)
  const draw = tell.image.getContext('2d')
  const status = screen(visor, tell, 0, 0, 0.036, 0.221, 0.023)
  status.rotation.x = -0.286
  panel(visor, ink, 0, 0, -0.052, 0.281, 0.026, 0.119)
  const dome = panorama(root)
  panel(visor, ink, 0, 0, 0.007, 0.269, 0.036, 0.044, 0.009)
  bolts(visor, 0, 0, 0.029, 0.246, 0.02, 0.004)
  const lightTexture = canvas(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.14, '#ffffff95')
    g.addColorStop(0.44, '#ffffff2c')
    g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })
  function flare(g, x, y, z, w, h, col, opacity) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: lightTexture,
        color: col,
        opacity,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    sprite.position.set(x, y, z)
    sprite.scale.set(w, h, 1)
    g.add(sprite)
    return sprite.material
  }
  const lights = []
  for (const k of [-1, 1]) {
    // The displays are carried by the chair's two folding metal arms.
    // There are no window posts or hull uprights above the tray.
    const a = [k * 0.305, -0.636, -0.097]
    const b = [k * 0.657, -0.606, -0.372]
    const c = [k * 0.621, -0.356, -0.872]
    rod(root, ink, a, b, 0.048)
    rod(root, steel, b, c, 0.04)
    rod(root, steel, c, [0, -0.368, -0.912], 0.037)
    rod(
      root,
      copper,
      [k * 0.32, -0.589, -0.106],
      [k * 0.608, -0.57, -0.365],
      0.012,
    )
    panel(root, ink, k * 0.41, -0.604, -0.536, 0.44, 0.083, 0.391, 0.039)
    panel(root, steel, k * 0.585, -0.586, -0.52, 0.046, 0.074, 0.387)
    panel(root, ink, k * 0.705, -0.54, -0.589, 0.171, 0.096, 0.545, 0.046)
    box(root, blue, k * 0.59, -0.547, -0.523, 0.006, 0.003, 0.25)
    rod(
      root,
      ink,
      [k * 0.317, -0.344, -0.895],
      [k * 0.317, -0.231, -0.912],
      0.028,
    )
    rod(
      root,
      steel,
      [k * 0.683, -0.343, -0.798],
      [k * 0.68, -0.494, -0.649],
      0.025,
    )
    lights.push(
      flare(root, k * 0.534, -0.54, -0.445, 0.207, 0.081, 0x6aceff, 0.184),
    )
    // Indigo trousers on the articulated seat. Seen looking down.
    panel(
      root,
      0x11141e,
      k * 0.087,
      -0.799,
      0.026,
      0.173,
      0.184,
      0.621,
      0.071,
      'skin',
    )
    panel(
      root,
      0x24263a,
      k * 0.096,
      -0.752,
      -0.043,
      0.165,
      0.162,
      0.481,
      0.078,
      'skin',
    )
    panel(
      root,
      0x191b27,
      k * 0.097,
      -0.827,
      -0.325,
      0.156,
      0.288,
      0.196,
      0.07,
      'skin',
    )
    // Dark paint surrounds, silver reveal, annular grip boot clamps and
    // raised padded elbow bolsters, as on the launch seat.
    const x = k * 0.171
    const base = group(root, x, -0.671, -0.343)
    panel(base, ink, 0, -0.097, 0.072, 0.289, 0.166, 0.527, 0.048)
    panel(base, steel, 0, -0.032, 0.027, 0.261, 0.076, 0.361, 0.022)
    panel(base, copper, 0, -0.001, 0.018, 0.246, 0.024, 0.313, 0.011)
    panel(base, rubber, 0, 0.007, 0.018, 0.235, 0.026, 0.304, 0.008)
    for (let j = 0; j < 3; j++)
      cylinder(
        base,
        [steel, brass, ink][j],
        0,
        0.025 + j * 0.008,
        -0.022,
        0.103 - j * 0.009,
        0.019,
        0.106 - j * 0.009,
        null,
        32,
      )
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6
      cylinder(
        base,
        silver,
        0.095 * cos(a),
        0.042,
        0.095 * sin(a) - 0.022,
        0.006,
        0.007,
        0.006,
        null,
        6,
      )
    }
    panel(base, steel, k * 0.136, 0.002, 0.063, 0.048, 0.083, 0.353)
    panel(base, ink, k * 0.146, 0.036, 0.079, 0.062, 0.046, 0.294)
    for (let j = 0; j < 6; j++) {
      box(
        base,
        rubber,
        k * 0.148,
        0.058,
        -0.035 + j * 0.023,
        0.045,
        0.016,
        0.018,
      )
      box(
        base,
        j === 0 ? gold : j === 1 ? blue : silver,
        k * 0.146,
        0.066,
        -0.036 + j * 0.023,
        0.032,
        0.005,
        0.009,
      )
    }
    panel(
      base,
      0x171925,
      k * 0.099,
      -0.11,
      0.271,
      0.156,
      0.121,
      0.286,
      0.046,
      'skin',
    )
    for (let i = 0; i < 5; i++)
      box(
        base,
        steel,
        k * 0.118,
        -0.056,
        0.182 + i * 0.037,
        0.099,
        0.003,
        0.004,
      )
  }
  let previous
  const warn = flare(visor, 0, 0.055, 0.089, 0.454, 0.231, 0xff3619, 0)
  function update(stage, t, power = 1, age = 4) {
    dome(stage, t, power, age)
    status.material.color.setScalar(power)
    const fault = stage === 6
    warn.opacity = fault ? 0.22 + 0.13 * cos(t * 11) : 0
    for (const m of lights) {
      m.color.setHex(fault ? 0xff3419 : 0x68d6ff)
      m.opacity = fault ? 0.26 + 0.16 * cos(11 * t) : 0.18 * power
    }
    if (previous === stage) return
    previous = stage
    draw.fillStyle = '#07131a'
    draw.fillRect(0, 0, 896, 128)
    draw.textAlign = 'center'
    draw.textBaseline = 'middle'
    for (let i = 0; i < 4; i++) {
      const lit = stage >= (i < 2 ? 2 : 4)
      draw.fillStyle = fault ? '#f63d18' : lit ? '#a4e5ff' : '#0a1a2a'
      draw.fillRect(3 + 224 * i, 5, 217, 118)
      draw.fillStyle = fault ? '#fff7dd' : lit ? '#042333' : '#649ab2'
      draw.font = 'bold 52px monospace'
      draw.fillText(
        (fault
          ? ['DRIVE', 'HYD', 'FAULT', 'ALERT']
          : ['PWR', 'CAM', 'LIMBS', 'DRIVE'])[i],
        112 + 224 * i,
        61,
        195,
      )
    }
    tell.needsUpdate = true
  }
  return { flare, update, status }
}
