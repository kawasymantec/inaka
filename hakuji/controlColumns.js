// The pilot is already holding both columns when the interlocks release.
// Head dimensions and contact travel are in metres in the moving stick frame.
import { MathUtils, Mesh, MeshBasicMaterial, TorusGeometry } from 'three'
import { group, PI } from './modelParts.js'
import { canvas } from './instruments.js'
import { pilotHands } from './pilotHands.js'

const rubber = 0x070c13,
  steel = 0x34485c,
  rim = 0x748da0,
  ink = 0x121e2b,
  copper = 0xab7848
const Z = [PI / 2, 0, 0]
const { smoothstep } = MathUtils

function legend(launch) {
  return canvas(384, 160, (g, w, h) => {
    const tint = launch ? '#ffb648' : '#87e7ff'
    g.fillStyle = '#02121e'
    g.fillRect(0, 0, w, h)
    g.fillStyle = g.strokeStyle = g.shadowColor = tint
    g.shadowBlur = 7
    g.lineWidth = 9
    g.lineJoin = 'bevel'
    for (const y of [29, 66, 103]) {
      g.beginPath()
      g.moveTo(16, y + 24)
      g.lineTo(54, y)
      g.lineTo(92, y + 24)
      g.stroke()
    }
    g.fillRect(111, 23, 4, 114)
    g.font = 'bold 84px monospace'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(launch ? 'LAUNCH' : 'FWD', 246, 84, 229)
    g.fillRect(137, 133, 216, 4)
  })
}

export function controlColumns({
  root,
  panel,
  cylinder,
  rod,
  box,
  screen,
  emit,
}) {
  function column(s) {
    const launch = s < 0
    const stick = group(root, s * 0.171, -0.794, -0.365)
    stick.name = launch ? '白磁一号／発進グリップ' : '白磁一号／前進レバー'
    const grip = pilotHands({ root: stick, side: s, rod, emit })
    // The annular socket is fixed to the seat in canopy.js.
    for (let j = 0; j < 5; j++)
      cylinder(
        stick,
        j % 2 ? ink : rubber,
        0,
        0.148 + j * 0.009,
        0,
        0.066 - j * 0.006,
        0.013,
        0.069 - j * 0.006,
        null,
        20,
      )
    rod(stick, rim, [0, 0.136, 0], [0, 0.221, 0.032], 0.022)
    cylinder(stick, rubber, 0, 0.215, 0.032, 0.029, 0.031, 0.034, null, 20)
    cylinder(stick, rim, 0, 0.223, 0.032, 0.028, 0.006, 0.031, null, 20)
    panel(stick, ink, 0, 0.286, 0.032, 0.049, 0.161, 0.05, 0.024)
    for (let j = 0; j < 8; j++)
      box(stick, rubber, 0, 0.231 + j * 0.014, 0.057, 0.036, 0.006, 0.005)
    cylinder(stick, rubber, 0, 0.358, 0.031, 0.033, 0.014, 0.029, null, 32)
    cylinder(stick, rim, 0, 0.362, 0.031, 0.035, 0.004, 0.033, null, 32)
    panel(stick, steel, 0, 0.383, 0.031, 0.083, 0.049, 0.077, 0.021)
    panel(stick, ink, 0, 0.394, 0.033, 0.079, 0.046, 0.074, 0.016)
    // Sloped glass, flanked by two titanium rails and a castellated trim wheel.
    const crown = group(stick, 0, 0.413, 0.053)
    crown.rotation.x = -0.79
    panel(crown, rim, 0, 0, 0, 0.093, 0.054, 0.027, 0.007)
    panel(crown, ink, 0, 0, 0.01, 0.089, 0.052, 0.019, 0.005)
    panel(crown, rubber, 0, 0, 0.018, 0.082, 0.042, 0.009, 0.004)
    const label = screen(crown, legend(launch), 0, 0, 0.0227, 0.075, 0.032)
    label.name = launch ? 'LAUNCH' : 'FWD'
    for (const k of [-1, 1]) {
      panel(crown, steel, k * 0.045, 0, 0.012, 0.005, 0.047, 0.026, 0.002)
      for (const y of [-0.018, 0.018])
        cylinder(crown, rim, k * 0.044, y, 0.025, 0.0019, 0.001, 0.002, Z, 6)
    }
    const trim = group(stick, -s * 0.025, 0.38, 0.068)
    panel(trim, rubber, 0, 0, 0, 0.021, 0.032, 0.017, 0.005)
    for (let j = 0; j < 6; j++)
      box(trim, rim, 0, (j - 2.5) * 0.004, 0.009, 0.014, 0.0014, 0.002)
    // The rear switch has 6 mm of spring-loaded travel. The hand and
    // its contact point move together after the pad meets the plunger.
    const key = group(stick, s * 0.014, 0.365, 0.0656)
    cylinder(key, rubber, 0, 0, 0, 0.018, 0.011, 0.018, Z, 20)
    cylinder(
      key,
      launch ? copper : rim,
      0,
      0,
      0.004,
      0.016,
      0.008,
      0.016,
      Z,
      16,
    )
    cylinder(key, rubber, 0, 0, 0.008, 0.0142, 0.002, 0.0142, Z, 24)
    const cap = group(key, 0, 0, 0.0165)
    cap.name = launch ? '白磁一号／発進ボタン' : '白磁一号／前進ロック解除'
    cylinder(
      cap,
      launch ? 0xbc3517 : 0x186087,
      0,
      0,
      -0.007,
      0.013,
      0.012,
      0.013,
      Z,
      24,
    )
    cylinder(
      cap,
      launch ? 0xf06620 : 0x247ca0,
      0,
      0,
      -0.001,
      0.0114,
      0.002,
      0.0129,
      Z,
      24,
    )
    const lamp = new Mesh(
      new TorusGeometry(0.0091, 0.00125, 6, 32),
      new MeshBasicMaterial({ color: launch ? 0xffc350 : 0x55eeff }),
    )
    cap.add(lamp)
    let guard
    if (launch) {
      const axis = [-0.037, 0.367, 0.084]
      cylinder(stick, steel, ...axis, 0.005, 0.045, 0.005, null, 12)
      for (const k of [-1, 1]) {
        const y = axis[1] + k * 0.019
        rod(stick, rim, [-0.037, y, 0.06], [-0.037, y, 0.084], 0.0045)
        cylinder(stick, copper, -0.037, y, 0.084, 0.006, 0.006, 0.006, null, 12)
      }
      guard = group(stick, ...axis)
      guard.name = '白磁一号／発進安全カバー'
      // An open half-ring protects the switch without hiding the ready lamp.
      for (const k of [-1, 1]) {
        panel(
          guard,
          copper,
          0.012,
          k * 0.012,
          0.006,
          0.028,
          0.005,
          0.008,
          0.002,
        )
        rod(
          guard,
          0xe5984b,
          [0.026, k * 0.012, 0.006],
          [0.032, k * 0.005, 0.006],
          0.003,
        )
      }
      panel(guard, -0xffaf48, 0.031, 0, 0.006, 0.007, 0.014, 0.009, 0.002)
      for (const j of [-1, 0, 1])
        box(
          guard,
          ink,
          0.031,
          j * 0.0035,
          0.0106,
          0.0065,
          0.0017,
          0.0008,
          [0, 0, -0.4],
        )
    }
    const color = lamp.material.color.clone()
    function set(action, travel, time, light) {
      const enabled = action === (launch ? 'launch' : 'advance')
      const e = (a, b) => (enabled ? smoothstep(travel, a, b) : 0)
      const lift = launch
        ? e(0.15, 0.33) - e(0.72, 0.9)
        : e(0, 0.07) - e(0.81, 0.98)
      const touch = launch
        ? e(0.34, 0.5) - e(0.7, 0.81)
        : e(0.05, 0.12) - e(0.8, 0.89)
      const press = launch
        ? e(0.5, 0.59) - e(0.66, 0.7)
        : e(0.12, 0.16) - e(0.76, 0.8)
      const push = launch ? 0 : e(0.16, 0.52) - e(0.75, 1)
      if (guard) guard.rotation.y = -1.96 * (e(0, 0.185) - e(0.87, 1))
      cap.position.z = 0.0165 - 0.006 * press
      stick.rotation.set(-0.254 * push, 0, 0)
      grip.pose(lift, touch, press)
      const level = light * (enabled ? 0.94 + 0.32 * Math.sin(time * 6) : 0.34)
      label.material.color.setScalar(0.015 + level + 0.4 * press)
      lamp.material.color.copy(color).multiplyScalar(level + 1.6 * press)
    }
    return { stick, target: launch ? cap : label, set, grip }
  }

  const left = column(-1),
    right = column(1)
  return {
    columns: [left.stick, right.stick],
    advanceTarget: right.target,
    launchTarget: left.target,
    update(action, travel, time, light) {
      left.set(action, travel, time, light)
      right.set(action, travel, time, light)
    },
    brace() {
      left.grip.pose(0, 0, 0)
      right.grip.pose(0, 0, 0)
    },
  }
}
