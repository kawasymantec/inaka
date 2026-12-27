// The controls have the same three physical pick points as the pilot's hands.
// Build the stamped outer rim and inlaid switch guards in millimetres, then
// batch fixed parts with their carrier. Only the key and lever articulate.
import * as T from 'three'
import { group, PI, tau } from './modelParts.js'
import { canvas } from './instruments.js'
import { glassPower } from './consoleParts.js'

const porcelain = 0xf5f6fc,
  graphite = 0x101927,
  alloy = 0x5c6b81,
  seal = 0x070b12,
  bronze = 0xbb8045,
  aqua = -0x47f6de,
  amber = -0xffc236
const Z = [PI / 2, 0, 0],
  X = [0, 0, PI / 2],
  sides = [-1, 1]
function inset(w, h, c) {
  return [
    [-w + c, h],
    [w - c, h],
    [w, h - c],
    [w, -h + c],
    [w - c, -h],
    [-w + c, -h],
    [-w, -h + c],
    [-w, h - c],
  ]
}
function label(s) {
  return canvas(640, 104, (g, w, h) => {
    const i = s + 1
    g.fillStyle = '#071319'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#86fce4'
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(106, 0)
    g.lineTo(106, 75)
    g.lineTo(80, 104)
    g.lineTo(0, 104)
    g.fill()
    g.fillStyle = '#07131f'
    g.font = 'bold 66px monospace'
    g.fillText(['01', '03', '02'][i], 12, 77)
    g.font = 'bold 57px "Noto Sans CJK JP",sans-serif'
    g.fillStyle = '#eafffb'
    g.fillText(['主電源', '炉点火', '動力接続'][i], 144, 74)
    g.fillStyle = '#86eee3'
    g.font = 'bold 27px monospace'
    g.textAlign = 'right'
    g.fillText(['POWER', 'IGNITION', 'COUPLING'][i], 632, 53)
    g.fillRect(461, 71, 172, 3)
    for (let j = 0; j < 3; j++) g.fillRect(461 + 12 * j, 80, 7, 8)
  })
}
function voltage() {
  const map = canvas(256, 368)
  const g = map.image.getContext('2d')
  let previous
  function update(level, fault) {
    const value = Math.round(level * 96)
    if (previous === value + (fault ? 100 : 0)) return
    previous = value + (fault ? 100 : 0)
    const line = fault ? '#ff5035' : '#58f2d4'
    const bg = g.createLinearGradient(0, 0, 256, 368)
    bg.addColorStop(0, '#06353d')
    bg.addColorStop(1, '#020e1a')
    g.fillStyle = bg
    g.fillRect(0, 0, 256, 368)
    g.fillStyle = line
    g.font = 'bold 22px monospace'
    g.fillText('DC   /   BUS A', 21, 40)
    g.fillRect(20, 53, 214, 2)
    g.font = 'bold 89px monospace'
    g.fillStyle = '#f0fffb'
    g.fillText(String(value), 19, 151)
    g.fillStyle = line
    g.font = 'bold 47px monospace'
    g.fillText('V', 175, 149)
    for (let k = 0; k < 21; k++) {
      g.fillStyle = k < 21 * level ? line : '#1c535e'
      g.fillRect(21 + k * 10, 177, 7, 24)
    }
    g.lineWidth = 1
    g.strokeStyle = '#74ede84c'
    g.beginPath()
    for (let i = 0; i < 6; i++) {
      g.moveTo(21, 232 + i * 16)
      g.lineTo(230, 232 + i * 16)
      g.moveTo(21 + i * 42, 232)
      g.lineTo(21 + i * 42, 312)
    }
    g.stroke()
    g.beginPath()
    for (let i = 0; i < 212; i++)
      g.lineTo(
        21 + i,
        309 - level * (51 + 5 * Math.sin(0.3 * i) + Math.cos(0.61 * i) * 2),
      )
    g.strokeStyle = line
    g.lineWidth = 3
    g.stroke()
    g.fillStyle = line
    g.font = 'bold 18px monospace'
    g.fillText(fault ? 'FAULT' : 'MAIN    CONTACT', 21, 348)
    map.needsUpdate = true
  }
  return { map, update }
}
export function flightDeck({
  root,
  emit,
  box,
  cylinder,
  rod,
  panel,
  ring,
  screen,
}) {
  function tile(p, m, points, z, d, b = 1.8, x = 0, y = 0, k = 1) {
    const shape = new T.Shape()
    points.forEach(([u, v], i) =>
      i ? shape.lineTo(k * u, v) : shape.moveTo(k * u, v),
    )
    shape.closePath()
    const geo = new T.ExtrudeGeometry(shape, {
      depth: d,
      bevelEnabled: b > 0,
      bevelSize: b,
      bevelThickness: b,
      bevelSegments: 1,
    })
    if (m === porcelain) {
      const a = geo.attributes.uv
      for (let i = 0; i < a.count; i++)
        a.setXY(i, 0.5 + a.getX(i) * 0.001, 0.5 + a.getY(i) * 0.0014)
    }
    emit(
      p,
      geo,
      m,
      x * 0.001,
      y * 0.001,
      z * 0.001,
      0.001,
      0.001,
      0.001,
      null,
      m === porcelain ? 1 : 0,
    )
    geo.dispose()
  }
  function pin(p, x, y, z) {
    cylinder(p, seal, x, y, z, 0.0054, 0.004, 0.0054, Z, 10)
    cylinder(p, alloy, x, y, z + 0.002, 0.0045, 0.002, 0.0045, Z, 6)
    cylinder(p, graphite, x, y, z + 0.003, 0.0023, 0.001, 0.0023, Z, 6)
  }
  const bus = voltage(),
    pointers = []
  let powerKey, switchPanel, lever, moving, fire, grip
  for (const s of [-1, 0, 1]) {
    const deck = group(root, s * 0.43, -0.494, s ? -0.61 : -0.728)
    deck.rotation.order = 'YXZ'
    deck.rotation.y = -s * 0.52
    deck.rotation.x = -0.82
    tile(deck, seal, inset(224, 244, 43), -117, 108, 7)
    tile(deck, graphite, inset(221, 240, 46), -10, 18, 4)
    tile(deck, alloy, inset(210, 231, 44), 9, 4)
    tile(deck, seal, inset(206, 227, 44), 13, 11)
    tile(deck, graphite, inset(185, 217, 42), 23, 8, 3)
    // The slim upper hood shelters the illuminated legend from reflections.
    tile(
      deck,
      graphite,
      [
        [-172, 184],
        [-141, 220],
        [141, 220],
        [172, 184],
        [143, 149],
        [-143, 149],
      ],
      28,
      16,
      3,
    )
    screen(deck, label(s), 0, 0.182, 0.048, 0.259, 0.043)
    for (const k of sides) {
      tile(
        deck,
        porcelain,
        [
          [135, 219],
          [165, 219],
          [213, 173],
          [213, -137],
          [171, -200],
          [123, -200],
          [167, -141],
          [167, 143],
          [184, 161],
        ],
        14,
        25,
        4,
        0,
        0,
        k,
      )
      tile(
        deck,
        graphite,
        [
          [174, 128],
          [206, 155],
          [206, -95],
          [174, -139],
        ],
        42,
        5,
        1.5,
        0,
        0,
        k,
      )
      tile(
        deck,
        seal,
        [
          [179, 123],
          [189, 133],
          [189, -76],
          [179, -86],
        ],
        48,
        3,
        1,
        0,
        0,
        k,
      )
      tile(
        deck,
        aqua,
        [
          [181, 96],
          [187, 102],
          [187, -53],
          [181, -59],
        ],
        51,
        2,
        0,
        0,
        0,
        k,
      )
      for (let i = 0; i < 6; i++)
        box(
          deck,
          alloy,
          k * 0.198,
          0.084 - i * 0.024,
          0.049,
          0.008,
          0.003,
          0.003,
        )
      pin(deck, k * 0.194, 0.164, 0.044)
      pin(deck, k * 0.178, -0.158, 0.044)
      tile(
        deck,
        graphite,
        [
          [35, -177],
          [121, -177],
          [149, -188],
          [123, -219],
          [35, -219],
        ],
        32,
        12,
        2,
        0,
        0,
        k,
      )
      for (let i = 0; i < 6; i++)
        box(
          deck,
          seal,
          k * (0.049 + i * 0.012),
          -0.198,
          0.047,
          0.006,
          0.027,
          0.004,
          [0, 0, -k * 0.42],
        )
    }
    tile(deck, alloy, inset(31, 19, 8), 34, 15, 1.5, 0, -199)
    tile(deck, seal, inset(27, 15, 5), 50, 3, 1, 0, -199)
    for (let i = -1; i <= 1; i++)
      box(
        deck,
        i === 0 ? aqua : alloy,
        i * 0.013,
        -0.199,
        0.055,
        0.01,
        0.011,
        0.002,
      )
    if (s < 0) {
      const rack = group(deck, -0.083, 0, 0.034)
      tile(rack, seal, inset(72, 139, 19), 0, 11, 3)
      tile(rack, alloy, inset(66, 133, 13), 11, 6)
      tile(rack, graphite, inset(63, 130, 12), 17, 6)
      switchPanel = screen(rack, bus.map, 0, 0.025, 0.026, 0.112, 0.159)
      for (let i = 0; i < 3; i++) {
        const x = 0.037 * (i - 1)
        panel(rack, seal, x, -0.093, 0.024, 0.033, 0.049, 0.018, 0.004)
        panel(rack, graphite, x, -0.094, 0.032, 0.028, 0.043, 0.01, 0.004)
        box(rack, i === 1 ? aqua : alloy, x, -0.086, 0.038, 0.016, 0.003, 0.002)
        for (let j = 0; j < 3; j++)
          box(rack, alloy, x, -0.102 - j * 0.004, 0.038, 0.019, 0.001, 0.002)
      }
      const key = group(deck, 0.084, 0.004, 0.043)
      tile(key, seal, inset(78, 135, 25), -10, 18, 3)
      tile(
        key,
        porcelain,
        [
          [-72, 89],
          [-72, 107],
          [-50, 131],
          [43, 131],
          [70, 104],
          [70, 76],
          [45, 101],
          [-54, 101],
        ],
        3,
        26,
        2,
      )
      tile(
        key,
        porcelain,
        [
          [-72, -89],
          [-72, -107],
          [-50, -131],
          [43, -131],
          [70, -104],
          [70, -76],
          [45, -101],
          [-54, -101],
        ],
        3,
        26,
        2,
      )
      tile(key, alloy, inset(72, 88, 17), 6, 21, 3)
      tile(key, graphite, inset(69, 85, 15), 28, 9, 2)
      tile(key, seal, inset(63, 77, 10), 36, 6, 1)
      moving = group(key)
      tile(moving, 0x035077, inset(59, 67, 8), 25, 32, 2)
      powerKey = screen(
        moving,
        canvas(256, 256, glassPower),
        0,
        0,
        0.061,
        0.108,
        0.121,
      )
      for (const k of sides)
        box(key, aqua, 0, k * 0.082, 0.041, 0.045, 0.003, 0.002)
    } else if (!s) {
      fire = group(deck, 0, -0.012, 0)
      // The pressure cap and the orange hold arc are protected by two
      // separate ceramic guards. The cut-outs expose the turn-lock teeth.
      tile(fire, seal, inset(153, 147, 64), 31, 10, 3)
      cylinder(fire, alloy, 0, 0, 0.048, 0.125, 0.022, 0.129, Z, 12)
      cylinder(fire, seal, 0, 0, 0.059, 0.116, 0.012, 0.121, Z, 48)
      cylinder(fire, graphite, 0, 0, 0.065, 0.11, 0.01, 0.11, Z, 48)
      for (const k of sides) {
        tile(
          fire,
          porcelain,
          [
            [34, 144],
            [97, 144],
            [154, 82],
            [154, -84],
            [89, -143],
            [31, -143],
            [31, -127],
            [78, -114],
            [126, -62],
            [126, 56],
            [87, 103],
            [34, 124],
          ],
          39,
          28,
          3,
          0,
          0,
          k,
        )
        tile(
          fire,
          graphite,
          [
            [126, 53],
            [156, 70],
            [156, -60],
            [126, -45],
          ],
          59,
          16,
          3,
          0,
          0,
          k,
        )
        tile(
          fire,
          bronze,
          [
            [131, 44],
            [138, 49],
            [138, -37],
            [131, -34],
          ],
          77,
          2,
          1,
          0,
          0,
          k,
        )
        for (let i = -2; i <= 2; i++)
          box(
            fire,
            i === 0 ? amber : alloy,
            k * 0.148,
            i * 0.017,
            0.08,
            0.011,
            0.006,
            0.003,
          )
        pin(fire, k * 0.093, 0.124, 0.071)
        pin(fire, k * 0.091, -0.121, 0.071)
      }
      ring(fire, bronze, 0, 0, 0.07, 0.108, 0.002)
      ring(fire, seal, 0, 0, 0.068, 0.084, 0.009)
      ring(fire, alloy, 0, 0, 0.075, 0.08, 0.003)
      for (let j = 0; j < 12; j++) {
        const a = (tau * j) / 12
        emit(
          fire,
          new T.RingGeometry(0.097, 0.102, 10, 1, a + 0.043, 0.432),
          amber,
          0,
          0,
          0.072,
        )
        for (let i = 0; i < 3; i++)
          emit(
            fire,
            new T.RingGeometry(
              0.104,
              0.106,
              3,
              1,
              a + i * 0.145 + 0.048,
              0.064,
            ),
            -0xffeed2,
            0,
            0,
            0.072,
          )
      }
    } else {
      // Paired selector tracks with a mechanically linked position indicator.
      tile(deck, seal, inset(155, 153, 24), 33, 11, 3)
      tile(deck, graphite, inset(71, 143, 19), 44, 7, 3)
      for (let j = -10; j <= 10; j++)
        box(deck, 0x253348, 0, j * 0.012, 0.055, 0.105, 0.005, 0.007)
      for (const k of sides) {
        tile(
          deck,
          porcelain,
          [
            [74, 145],
            [122, 145],
            [144, 121],
            [119, 121],
            [119, -122],
            [145, -122],
            [121, -149],
            [74, -149],
          ],
          44,
          17,
          3,
          0,
          0,
          k,
        )
        box(deck, seal, k * 0.096, 0, 0.064, 0.029, 0.243, 0.007)
        rod(
          deck,
          alloy,
          [k * 0.096, -0.122, 0.071],
          [k * 0.096, 0.122, 0.071],
          0.006,
        )
        cylinder(deck, alloy, k * 0.056, 0, 0.066, 0.036, 0.04, 0.036, X)
        cylinder(deck, bronze, k * 0.079, 0, 0.066, 0.024, 0.009, 0.024, X)
        for (let j = -8; j <= 8; j++) {
          box(
            deck,
            j % 4 === 0 ? aqua : alloy,
            k * 0.136,
            j * 0.014,
            0.05,
            j % 4 === 0 ? 0.025 : 0.013,
            0.002,
            0.005,
          )
        }
        const runner = group(deck, k * 0.096, 0, 0.076)
        pointers.push(runner)
        panel(runner, graphite, 0, 0, 0, 0.05, 0.028, 0.022, 0.005)
        box(runner, amber, 0, 0, 0.012, 0.037, 0.007, 0.003)
      }
      lever = group(deck, 0, 0, 0.07)
      cylinder(lever, graphite, 0, 0, 0, 0.029, 0.103, 0.03, X, 24)
      for (const k of sides) {
        rod(lever, alloy, [k * 0.017, 0, 0], [k * 0.036, 0, 0.176], 0.013)
        rod(lever, graphite, [k * 0.017, 0, 0], [k * 0.025, 0, 0.078], 0.017)
      }
      grip = group(lever, 0, 0, 0.169)
      tile(grip, graphite, inset(108, 32, 12), -22, 41, 5)
      for (const k of sides) {
        panel(grip, seal, k * 0.073, 0, 0, 0.061, 0.066, 0.058, 0.015, 'skin')
        for (let j = 0; j < 5; j++)
          panel(
            grip,
            graphite,
            k * (0.054 + j * 0.009),
            0,
            0.001,
            0.004,
            0.064,
            0.06,
            0.002,
          )
        tile(grip, porcelain, inset(9, 38, 6), -32, 61, 2, k * 114)
        tile(grip, bronze, inset(3, 32, 2), -28, 53, 1, k * 101)
      }
      tile(grip, alloy, inset(47, 39, 10), -26, 57, 3)
      tile(grip, seal, inset(43, 35, 8), 32, 3, 1.5)
      panel(grip, seal, 0, 0, 0.035, 0.082, 0.066, 0.005, 0.002, 'skin')
      for (const y of [11, -7]) {
        tile(
          grip,
          amber,
          [
            [-29, 10],
            [0, -3],
            [29, 10],
            [29, 0],
            [0, -14],
            [-29, 0],
          ],
          38,
          2,
          0.5,
          0,
          y,
        )
      }
    }
  }
  function update(level, position, fault = false) {
    bus.update(level, fault)
    switchPanel.material.color.setScalar(fault ? 0.78 : level)
    grip.rotation.x = -lever.rotation.x + 0.16
    for (const p of pointers) p.position.y = 0.105 - 0.21 * position
  }
  return { fire, lever, grip, moving, powerKey, update }
}
