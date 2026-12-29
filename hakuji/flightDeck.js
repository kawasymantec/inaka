// Cockpit dimensions in metres. Extruded panel outlines are drawn in mm.
// Pick points travel with the controls so the fingertip tracks the real key.
import * as T from 'three'
import { group, PI, tau } from './modelParts.js'
import { canvas } from './instruments.js'
import { glassPower } from './consoleParts.js'

const satin = 0x566f88,
  graphite = 0x101927,
  alloy = 0x65849a,
  seal = 0x070b12,
  bronze = 0xd2b089,
  aqua = -0x89daff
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
export const limbNames = ['左腕', '右腕', '左脚', '右脚']
function legend(text) {
  return canvas(256, 112, (g, w, h) => {
    g.fillStyle = '#090f16'
    g.fillRect(0, 0, w, h)
    g.font = 'bold 92px "Noto Sans CJK JP",sans-serif'
    g.fillStyle = '#efffff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(text, w / 2, h / 2, w * 0.94)
  })
}
function label(s) {
  return canvas(640, 104, (g, w, h) => {
    const i = s + 1
    g.fillStyle = '#071319'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#9edfff'
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(106, 0)
    g.lineTo(106, 75)
    g.lineTo(80, 104)
    g.lineTo(0, 104)
    g.fill()
    g.fillStyle = '#07131f'
    if (s === 1) {
      // The camera indicator is automatic. A lens replaces the step number.
      g.strokeStyle = g.fillStyle
      g.lineWidth = 7
      g.beginPath()
      g.arc(53, 52, 31, 0, tau)
      g.stroke()
      g.beginPath()
      g.arc(53, 52, 16, 0, tau)
      g.fill()
    } else {
      g.font = 'bold 66px monospace'
      g.fillText(['01', '02'][i], 12, 77)
    }
    g.font = 'bold 57px "Noto Sans CJK JP",sans-serif'
    g.fillStyle = '#eafffb'
    g.fillText(
      ['主電源', '四肢駆動', '全天周・自動'][i],
      138,
      74,
      s === 1 ? 349 : 297,
    )
    g.fillStyle = '#77caff'
    g.font = 'bold 27px monospace'
    g.textAlign = 'right'
    g.fillText(['POWER', 'ACTUATORS', 'AUTO'][i], 632, 53)
    g.fillRect(508, 71, 124, 3)
    for (let j = 0; j < 3; j++) g.fillRect(508 + 12 * j, 80, 7, 8)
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
    const line = fault ? '#ff5035' : '#87dfff'
    const bg = g.createLinearGradient(0, 0, 256, 368)
    bg.addColorStop(0, '#0a2237')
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
      g.fillStyle = k < 21 * level ? line : '#163147'
      g.fillRect(21 + k * 10, 177, 7, 24)
    }
    g.lineWidth = 1
    g.strokeStyle = '#82cfff4c'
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
export function flightDeck({ root, emit, box, cylinder, panel, ring, screen }) {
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
    emit(p, geo, m, x * 0.001, y * 0.001, z * 0.001, 0.001, 0.001, 0.001)
    geo.dispose()
  }
  function pin(p, x, y, z) {
    cylinder(p, seal, x, y, z, 0.0054, 0.004, 0.0054, Z, 10)
    cylinder(p, alloy, x, y, z + 0.002, 0.0045, 0.002, 0.0045, Z, 6)
    cylinder(p, graphite, x, y, z + 0.003, 0.0023, 0.001, 0.0023, Z, 6)
  }
  const bus = voltage(),
    handles = []
  let scanner, powerKey, switchPanel, center, moving, cameraBase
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
        satin,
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
      // Recessed optical guides trace the stepped corners of each module.
      for (const side of [-1, 1]) {
        const y = side * 0.187
        box(deck, aqua, k * 0.164, y, 0.046, 0.003, 0.068, 0.003, [
          0,
          0,
          k * side * 0.73,
        ])
      }
      for (let i = 0; i < 3; i++) {
        box(
          deck,
          aqua,
          k * 0.184,
          0.114 + 0.009 * i,
          0.056,
          0.006,
          0.004,
          0.002,
        )
        box(
          deck,
          aqua,
          k * (0.114 + 0.009 * i),
          -0.201,
          0.048,
          0.003,
          0.012,
          0.003,
          [0, 0, -k * 0.42],
        )
      }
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
      const rack = group(deck, -0.101, -0.01, 0.034)
      rack.scale.x = 0.79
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
      const key = group(deck, 0.064, -0.01, 0.043)
      tile(key, seal, inset(99, 146, 24), -10, 18, 3)
      tile(key, satin, inset(95, 140, 19), 7, 16, 3)
      tile(key, graphite, inset(91, 135, 17), 25, 8, 2)
      tile(key, seal, inset(86, 123, 12), 33, 8, 2)
      moving = group(key)
      tile(moving, 0x035077, inset(78, 117, 9), 28, 29, 2)
      powerKey = screen(
        moving,
        canvas(320, 480, glassPower),
        0,
        0,
        0.06,
        0.15,
        0.222,
      )
      for (const k of sides) {
        box(key, aqua, 0, k * 0.13, 0.036, 0.061, 0.004, 0.002)
        for (const y of [-0.126, 0.126]) pin(key, k * 0.072, y, 0.036)
      }
      scanner = screen(
        moving,
        canvas(8, 128, (g, w, h) => {
          const pulse = g.createLinearGradient(0, 0, 0, h)
          pulse.addColorStop(0, '#46bfff00')
          pulse.addColorStop(0.36, '#58cfff57')
          pulse.addColorStop(0.48, '#f0ffff')
          pulse.addColorStop(0.52, '#f0ffff')
          pulse.addColorStop(0.64, '#58cfff57')
          pulse.addColorStop(1, '#46bfff00')
          g.fillStyle = pulse
          g.fillRect(0, 0, w, h)
        }),
        0,
        0,
        0.061,
        0.15,
        0.03,
      )
      scanner.material.transparent = true
      scanner.material.depthWrite = false
      scanner.material.blending = T.AdditiveBlending
    } else if (s === 0) {
      // The legend stays on the fixed bezel. Only the handle and its contact
      // point rotate about the transverse pin, independently for each limb.
      center = group(deck, 0, -0.013, 0.098)
      tile(deck, seal, inset(164, 159, 18), 32, 8, 2, 0, -14)
      for (const [i, name] of limbNames.entries()) {
        const x = i % 2 ? 0.082 : -0.082
        const y = i < 2 ? 0.064 : -0.092
        tile(deck, 0x4a607a, inset(76, 74, 12), 40, 4, 1, x * 1000, y * 1000)
        tile(deck, graphite, inset(73, 71, 10), 45, 4, 1, x * 1000, y * 1000)
        tile(deck, seal, inset(68, 20, 4), 49, 28, 1, x * 1000, y * 1000 + 50)
        screen(deck, legend(name), x - 0.018, y + 0.05, 0.079, 0.095, 0.041)
        cylinder(
          deck,
          seal,
          x + 0.048,
          y + 0.05,
          0.079,
          0.019,
          0.006,
          0.019,
          Z,
          16,
        )
        cylinder(
          deck,
          bronze,
          x + 0.048,
          y + 0.05,
          0.084,
          0.016,
          0.007,
          0.016,
          Z,
          12,
        )
        const lamp = new T.Mesh(
          new T.SphereGeometry(0.0135, 16, 8),
          new T.MeshBasicMaterial(),
        )
        lamp.scale.z = 0.58
        lamp.position.set(x + 0.048, y + 0.05, 0.088)
        deck.add(lamp)
        const axis = y - 0.026
        tile(deck, seal, inset(49, 40, 6), 49, 4, 1, x * 1000, axis * 1000)
        tile(deck, 0x313d4a, inset(43, 36, 4), 54, 2, 1, x * 1000, axis * 1000)
        tile(deck, seal, inset(31, 36, 6), 57, 2, 1, x * 1000, axis * 1000)
        for (const side of sides) {
          const edge = x + side * 0.058
          panel(deck, alloy, edge, axis, 0.065, 0.014, 0.083, 0.031, 0.005)
          pin(deck, edge, axis - 0.025, 0.081)
          pin(deck, edge, axis + 0.025, 0.081)
          cylinder(
            deck,
            bronze,
            x + side * 0.03,
            axis,
            0.066,
            0.013,
            0.023,
            0.013,
            X,
            16,
          )
        }
        const hinge = group(deck, x, axis, 0.065)
        cylinder(hinge, alloy, 0, 0, 0, 0.015, 0.05, 0.015, X, 20)
        box(hinge, 0xa7b6c3, 0, 0, 0.023, 0.03, 0.014, 0.046)
        box(hinge, graphite, 0, 0, 0.024, 0.016, 0.016, 0.042)
        cylinder(hinge, 0x94a5bd, 0, 0, 0.048, 0.0165, 0.094, 0.0165, X, 16)
        cylinder(hinge, 0x8997a8, 0, 0, 0.048, 0.015, 0.098, 0.015, X, 24)
        for (const side of sides) {
          cylinder(
            hinge,
            bronze,
            side * 0.041,
            0,
            0.048,
            0.016,
            0.005,
            0.016,
            X,
            16,
          )
          for (let j = 1; j < 6; j++)
            cylinder(
              hinge,
              0x303b45,
              side * (0.012 + j * 0.0045),
              0,
              0.048,
              0.0174,
              0.002,
              0.0174,
              X,
            )
        }
        box(hinge, aqua, 0, 0, 0.064, 0.028, 0.004, 0.003)
        const point = group(hinge, 0, -0.009, 0.062)
        point.name = name
        handles.push({ hinge, point, lamp })
      }
    } else {
      // Automatic panoramic display indicator, illuminated at power-up.
      cameraBase = group(deck, 0, -0.009, 0)
      tile(cameraBase, seal, inset(159, 150, 34), 32, 11, 2)
      tile(cameraBase, 0x324153, inset(149, 141, 36), 44, 4, 2)
      tile(cameraBase, graphite, inset(144, 138, 36), 50, 5, 2)
      for (const k of sides) {
        for (let j = 0; j < 3; j++) {
          box(
            cameraBase,
            alloy,
            k * (0.078 + j * 0.014),
            0.119,
            0.058,
            0.009,
            0.004,
            0.002,
          )
          box(
            cameraBase,
            aqua,
            k * (0.078 + j * 0.014),
            -0.119,
            0.058,
            0.009,
            0.004,
            0.002,
          )
        }
      }
      for (const k of sides) {
        for (const y of [-0.095, 0.095]) pin(cameraBase, k * 0.122, y, 0.058)
        for (let j = -3; j <= 3; j++)
          box(
            cameraBase,
            j === 0 ? aqua : alloy,
            k * 0.132,
            j * 0.019,
            0.057,
            0.012,
            0.003,
            0.003,
          )
      }
      cylinder(cameraBase, seal, 0, 0, 0.061, 0.124, 0.014, 0.125, Z, 24)
      cylinder(cameraBase, alloy, 0, 0, 0.073, 0.115, 0.014, 0.121, Z, 16)
      cylinder(cameraBase, graphite, 0, 0, 0.081, 0.104, 0.016, 0.11, Z, 48)
      ring(cameraBase, bronze, 0, 0, 0.089, 0.102, 0.003)
      ring(cameraBase, aqua, 0, 0, 0.087, 0.108, 0.0016)
      ring(cameraBase, alloy, 0, 0, 0.08, 0.114, 0.002)
      ring(cameraBase, seal, 0, 0, 0.089, 0.091, 0.006)
      for (let i = 0; i < 16; i++) {
        const a = (tau * i) / 16
        box(
          cameraBase,
          alloy,
          0.097 * Math.cos(a),
          0.097 * Math.sin(a),
          0.091,
          0.005,
          0.002,
          0.002,
          [0, 0, a],
        )
      }
    }
  }
  const on = new T.Color(0x71eaff),
    off = new T.Color(0xffc075),
    alarm = new T.Color(0xff2406)
  function update(level, mask, selected, travel, clock, fault = false) {
    bus.update(level, fault)
    switchPanel.material.color.setScalar(fault ? 0.78 : level)
    for (const [i, { hinge, point, lamp }] of handles.entries()) {
      const closed = !!(mask & (1 << i))
      const angle = 0.55 - 0.99 * (i === selected ? travel : Number(closed))
      hinge.rotation.x = angle
      // The pilot lifts from under the handle without twisting the wrist.
      point.rotation.x = -angle
      const pulse = 0.68 + 0.24 * Math.cos(5 * clock)
      lamp.material.color
        .copy(fault ? alarm : closed ? on : off)
        .multiplyScalar(level * (fault ? pulse : closed ? 1 : pulse))
    }
  }
  return {
    scanner,
    center,
    toggles: handles.map((h) => h.point),
    cameraBase,
    moving,
    powerKey,
    update,
  }
}
