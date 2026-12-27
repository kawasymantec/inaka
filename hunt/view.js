import {
  T,
  group,
  ball,
  line,
  cyl,
  mesh,
  box,
  bake,
  texture,
  camera,
} from '../engine.js'
import { clamp, ease } from './rules.js'

// The instrument is drawn in the same scene so the light on the polished
// stock changes with the sun, as it does throughout the rest of the valley.
export function rifleBody(parent) {
  const body = group(parent)
  const walnut = new T.MeshLambertMaterial({
    map: texture(128, 256, (c, w, h) => {
      c.fillStyle = '#60371c'
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 540; i++) {
        const x = i * 0.254,
          shift = sin(i * 0.24) * 0.7
        c.strokeStyle = ['#2a180d44', '#b96d3345', '#e69f5e2d'][i % 3]
        c.beginPath()
        c.moveTo(x, 0)
        c.bezierCurveTo(x - 5 + shift, 74, x + 8, 161, x + 2 + shift, h)
        c.stroke()
      }
    }),
  })
  const steel = 0x282d2f,
    brass = 0xbe9757,
    black = 0x15191d,
    edge = 0x444b50
  const tube = (mat, y, z, r, len, end = r) => {
    const o = cyl(body, mat, 0, y, z, r, len, end, 32)
    o.rotation.x = -PI / 2
    return o
  }
  const timber = tube(walnut, -0.064, -0.206, 0.038, 0.728, 0.06)
  timber.scale.x *= 0.76
  tube(black, -0.047, -0.245, 0.018, 0.818)
  for (const [z, r, len] of [
    [-0.612, 0.021, 0.018],
    [-0.496, 0.021, 0.019],
    [-0.354, 0.025, 0.092],
    [-0.102, 0.029, 0.258],
  ])
    tube(steel, -0.047, z, r, len)
  box(body, edge, 0, -0.023, -0.61, 0.006, 0.02, 0.018)
  box(body, steel, 0, -0.025, -0.439, 0.05, 0.02, 0.014)
  for (const z of [-0.198, -0.087]) {
    box(body, edge, 0, -0.011, z, 0.058, 0.04, 0.029)
    tube(black, 0.015, z, 0.04, 0.023)
    for (const s of [-1, 1]) {
      box(body, steel, s * 0.037, 0.006, z, 0.012, 0.029, 0.024)
      ball(body, edge, s * 0.04, 0.01, z, 0.005, 0.004, 0.008, true)
      ball(body, brass, s * 0.042, 0.01, z, 0.0028, 0.002, 0.005, true)
    }
  }
  tube(steel, 0.015, -0.147, 0.035, 0.255)
  tube(black, 0.015, -0.286, 0.049, 0.068, 0.034)
  tube(edge, 0.015, -0.317, 0.051, 0.012)
  tube(black, 0.015, -0.356, 0.052, 0.074)
  tube(edge, 0.015, -0.392, 0.055, 0.012)
  tube(edge, 0.015, -0.023, 0.035, 0.043, 0.052)
  tube(black, 0.015, 0.019, 0.052, 0.052)
  cyl(body, edge, 0, 0.054, -0.152, 0.022, 0.034)
  cyl(body, black, 0, 0.074, -0.152, 0.025, 0.013)
  for (let i = 0; i < 27; i++) {
    const a = (i * PI * 2) / 27
    line(
      body,
      edge,
      [0.052 * cos(a), 0.015 + 0.052 * sin(a), 0.003],
      [0.052 * cos(a), 0.015 + 0.052 * sin(a), 0.029],
      0.0016,
    )
  }
  tube(edge, 0.015, 0.039, 0.053, 0.011)
  tube(black, 0.015, 0.048, 0.054, 0.012)
  tube(brass, 0.015, 0.055, 0.049, 0.002)
  tube(black, 0.015, 0.057, 0.047, 0.004)
  const glass = texture(256, 256, (c) => {
    const g = c.createLinearGradient(54, 0, 202, 256)
    g.addColorStop(0, '#b6bfcb')
    g.addColorStop(0.16, '#67808d')
    g.addColorStop(0.52, '#13222b')
    g.addColorStop(1, '#1e3335')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
    c.lineWidth = 2
    c.strokeStyle = '#000a'
    for (const [x, y] of [
      [256, 0],
      [0, 256],
    ]) {
      c.beginPath()
      c.moveTo(128 - x / 2, 128 - y / 2)
      c.lineTo(128 + x / 2, 128 + y / 2)
      c.stroke()
    }
    c.strokeStyle = '#fff9'
    c.lineWidth = 7
    c.beginPath()
    c.arc(128, 128, 118, 3.31, 4.58)
    c.stroke()
    c.strokeStyle = '#76afbc6a'
    c.lineWidth = 4
    c.beginPath()
    c.arc(159, 144, 111, 0.18, 1.55)
    c.stroke()
    const vignette = c.createRadialGradient(128, 128, 48, 128, 128, 128)
    vignette.addColorStop(0, '#0c141300')
    vignette.addColorStop(1, '#0c1413bb')
    c.fillStyle = vignette
    c.fillRect(0, 0, 256, 256)
  })
  mesh(
    body,
    new T.CircleGeometry(0.043, 48),
    new T.MeshBasicMaterial({ map: glass }),
    0,
    0.015,
    0.0595,
  )
  // The butt and guard are also seen from behind in the village.
  const stock = box(body, walnut, 0, -0.099, 0.216, 0.052, 0.084, 0.276)
  stock.rotation.x = 0.115
  const pad = box(body, black, 0, -0.116, 0.359, 0.055, 0.091, 0.014)
  pad.rotation.x = 0.115
  const grip = box(body, walnut, 0, -0.127, 0.073, 0.041, 0.08, 0.042)
  grip.rotation.x = -0.32
  line(body, steel, [0, -0.09, 0.045], [0, -0.14, 0.024], 0.004)
  line(body, steel, [0, -0.14, 0.024], [0, -0.14, -0.032], 0.004)
  line(body, steel, [0, -0.14, -0.032], [0, -0.097, -0.055], 0.004)
  bake(body)
  return body
}
export function createViewModel(parent) {
  const rig = group(parent),
    mount = group(rig),
    body = rifleBody(mount)
  body.traverse((o) => {
    o.castShadow = o.receiveShadow = false
  })
  return (time, scale, raise, kick, focus) => {
    rig.visible = raise < 0.76
    if (!rig.visible) return
    rig.position.copy(camera.position)
    rig.quaternion.copy(camera.quaternion)
    const lift = ease(raise / 0.76),
      sway = (1 - focus) * 0.003
    mount.scale.setScalar(scale * 2.21)
    const right = 0.125 + 0.032 * clamp(camera.aspect - 1, 0, 1.4)
    body.position.set(
      (1 - lift) * right + sway * cos(time * 2.2),
      -0.165 + 0.155 * lift + sway * sin(time * 2.9) + 0.018 * kick,
      -0.485 + 0.197 * lift + 0.043 * kick,
    )
    body.rotation.set(0.068 + 0.091 * kick, 0.132 * (1 - lift), -0.039)
  }
}
const { sin, cos, PI } = Math
