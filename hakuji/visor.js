import { lookAround } from './pilotLook.js'
import * as T from 'three'
import { buildPod } from './pod.js'
import { shaftDepth } from './launchMotion.js'

const { sin, PI, round, max, min } = Math
const { smoothstep, clamp, radToDeg } = T.MathUtils
const mint = '#97f8e6',
  amber = '#ffc376',
  frost = '#d9fffa',
  hot = '#ff7952'
const pad = (v) => String(v).padStart(3, '0')

// The external camera renders first. Clear only the depth attachment before
// drawing the physical instrument tray in the pilot's local reference frame.
export function drawStage(renderer, stage) {
  renderer.render(stage.scene, stage.camera)
  const deck = stage.overlay
  if (!deck) return
  const clear = renderer.autoClear
  try {
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(deck.scene, deck.camera)
  } finally {
    renderer.autoClear = clear
  }
}

function symbology(host, mode) {
  const canvas = document.createElement('canvas')
  canvas.className = 'hj-visor'
  canvas.setAttribute('aria-hidden', 'true')
  const g = canvas.getContext('2d')
  host.append(canvas)
  const vec = new T.Vector3()
  const forward = new T.Vector3()
  const fight = mode === 'fight',
    boot = mode === 'cockpit'
  function line(a, b, c, d, color = mint, w = 1) {
    g.strokeStyle = color
    g.lineWidth = w
    g.beginPath()
    g.moveTo(a, b)
    g.lineTo(c, d)
    g.stroke()
  }
  function arc(cx, cy, r, begin, end, col = mint, w = 1) {
    g.lineWidth = w
    g.strokeStyle = col
    g.beginPath()
    g.arc(cx, cy, r, begin, end)
    g.stroke()
  }
  function type(text, x, y, size = 12, color = frost, align = 'center') {
    g.fillStyle = color
    g.font = 'bold ' + size + 'px ui-monospace, Menlo, Consolas, monospace'
    g.textAlign = align
    g.textBaseline = 'middle'
    g.fillText(text, x, y)
  }
  function tracks({
    camera,
    clock = 0,
    stage = 5,
    elapsed = 4,
    active = true,
    speed = 0,
    depth = 0,
    hp = 100,
    distance,
    alert,
    target,
    top = 0.6,
    load = 1,
    lookX = 0,
  }) {
    if (canvas.hidden !== !active) canvas.hidden = !active
    if (!active) return
    const w = innerWidth,
      h = innerHeight
    const ratio = min(1.75, window.devicePixelRatio || 1)
    if (
      canvas.width !== round(w * ratio) ||
      canvas.height !== round(h * ratio)
    ) {
      canvas.width = round(w * ratio)
      canvas.height = round(h * ratio)
    }
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    g.clearRect(0, 0, w, h)
    const phone = w / h < 0.92,
      small = h < 515
    const half = w * 0.5
    const scale = clamp(min(w / 911, h / 590), 0.87, 1.28)
    const r = (phone ? 28 : small ? 22 : 36) * scale
    const band = phone
      ? max(fight ? 126 : 94, h * 0.138)
      : small
        ? fight
          ? 70
          : 52
        : clamp(h * (fight ? 0.147 : 0.118), fight ? 81 : 63, 108)
    const sill = h * top
    const cy = clamp(sill * 0.57, band + 28, h * 0.408)
    const link = boot && stage === 4 ? smoothstep(elapsed, 0.03, 0.52) : 1
    const ink = alert ? hot : mint
    camera.getWorldDirection(forward)
    const heading = (radToDeg(Math.atan2(forward.x, -forward.z)) + 360) % 360
    const pitch = radToDeg(Math.asin(clamp(forward.y, -1, 1)))
    g.save()
    g.shadowColor = '#031a22'
    g.shadowBlur = 3
    g.globalAlpha = 0.93 * link
    // Azimuth tape. Ticks slide with the actual camera, including free look.
    const step = phone ? 15 : 24 * scale
    const len = min(w * 0.29, 223 * scale)
    const drift = heading % 5
    const compass = ['N', 'E', 'S', 'W']
    for (let j = -13; j <= 13; j++) {
      const theta = (360 + round(heading - drift) + 5 * j) % 360
      const x = half + (j - drift / 5) * step
      if (Math.abs(x - half) > len || Math.abs(x - half) < 24) continue
      const big = theta % 15 === 0
      line(
        x,
        band,
        x,
        band + (big ? 8 : 4),
        big ? mint : '#acf7ed9e',
        big ? 1.5 : 1,
      )
      if (big)
        type(
          theta % 90 === 0 ? compass[theta / 90] : pad(theta),
          x,
          band - 8,
          10 * scale,
        )
    }
    type(pad(round(heading) % 360) + '°', half, band - 4, 14 * scale)
    line(half - 5, band + 7, half, band + 3)
    line(half, band + 3, half + 5, band + 7)
    // Gyro reticle, roll index and boresight. Thin discontinuous arcs
    // leave the enemy and the opening shutters readable through the glass.
    if (!fight && !boot) {
      for (const s of [-1, 1]) {
        arc(
          half,
          cy,
          r,
          -0.65 + (s < 0 ? PI : 0),
          0.65 + (s < 0 ? PI : 0),
          ink,
          1.28,
        )
        line(half + s * (r + 4), cy, half + s * (r + 16), cy)
        line(half + s * r * 0.16, cy, half + s * r * 0.52, cy)
      }
      line(half, cy - 4, half, cy + 4)
      const turn = clock * 0.38
      for (let j = 0; j < 4; j++) {
        const theta = j * PI * 0.5 + turn
        arc(half, cy, r + 4, theta - 0.12, theta + 0.12, '#b8fff392', 1.7)
      }
    }
    const gaugeY = cy
    const edge = w * (phone ? 0.065 : 0.097)
    const width = phone ? 54 : 78 * scale
    const power = load
    const travel = mode === 'up' || fight
    const underground = mode === 'up' && depth > 0
    for (const k of [-1, 1]) {
      const x = k < 0 ? edge : w - edge
      const align = k < 0 ? 'left' : 'right'
      const label =
        k < 0
          ? travel
            ? 'SPD   KM/H'
            : 'REACTOR'
          : fight
            ? 'ARMOR'
            : underground
              ? 'DEPTH   M'
              : 'PITCH'
      const reading =
        k < 0
          ? travel
            ? pad(round(Math.abs(speed) * 3.6))
            : pad(round(100 * power)) + '%'
          : fight
            ? pad(round(hp)) + '%'
            : underground
              ? pad(Math.ceil(depth))
              : (pitch < 0 ? '−' : '+') + Math.abs(pitch).toFixed(1) + '°'
      type(label, x, gaugeY - 24 * scale, 10 * scale, ink, align)
      type(reading, x, gaugeY - 4, 17 * scale, frost, align)
      for (let j = 0; j < 12; j++) {
        const a = x - (k * width * j) / 12
        const f =
          k < 0
            ? travel
              ? Math.abs(speed) / (mode === 'up' ? 40 : 22)
              : power
            : fight
              ? hp / 100
              : underground
                ? depth / shaftDepth
                : (pitch + 90) / 180
        line(
          a,
          gaugeY + 11,
          a - k * width * 0.054,
          gaugeY + 11,
          j < 12 * f ? ink : '#adcaca66',
          4,
        )
      }
      for (let j = -5; j <= 5; j++) {
        const x1 = k < 0 ? x - 8 : x + 8
        line(
          x1,
          gaugeY + j * 9,
          x1 + k * (j % 5 === 0 ? 9 : 4),
          gaugeY + j * 9,
          j === 0 ? frost : '#91e5dc93',
        )
      }
    }
    if (boot) {
      // Three alignment marks on a segmented bore. All type remains
      // upright as the independently damped outer register drifts.
      const inner = r * 1.04
      const outer = inner + 9 * scale
      g.save()
      g.translate(half, cy)
      g.shadowColor = '#427fed'
      g.shadowBlur = 5
      for (let j = 0; j < 24; j++) {
        const a = (j * PI) / 12 + sin(clock * 0.53) * 0.18
        arc(
          0,
          0,
          outer,
          a + 0.012,
          a + PI / 12 - 0.026,
          j % 4 ? '#73cfff87' : '#cebeffdf',
          j % 4 ? 2 : 3,
        )
      }
      for (let j = 0; j < 3; j++) {
        g.rotate((2 * PI) / 3)
        arc(0, 0, inner, -1.39, -0.724, '#a1daffbc', 1.3)
        arc(0, 0, inner, -2.42, -1.75, '#88bbff94', 1.3)
        const d = inner + 2
        for (const dy of [0, 4]) {
          line(-4, -d + dy, 0, -d - 5 + dy, '#92eaff', 1.9)
          line(0, -d - 5 + dy, 4, -d + dy, '#92eaff', 1.9)
        }
        line(-1.5, -inner * 0.25, 1.5, -inner * 0.25, frost, 2.8)
      }
      g.restore()
      type('PANORAMA  /  ONLINE', half, cy + r + 32, 12 * scale, frost)
    }
    if (target) {
      vec.copy(target).project(camera)
      if (
        vec.z > 1 ||
        vec.z < 0 ||
        Math.abs(vec.x) > 0.96 ||
        Math.abs(vec.y) > 0.99
      ) {
        const dir = vec.z > 1 ? Math.sign(lookX) || 1 : Math.sign(vec.x) || 1
        const x = half + dir * w * 0.34
        const label = vec.z > 1 ? 'REAR' : 'TGT'
        type(
          label + '  ' + distance.toFixed(0) + ' m',
          x,
          cy + 51,
          11 * scale,
          amber,
        )
        for (const y of [-1, 1])
          line(x - dir * 6, cy + 31 + y * 6, x + dir * 3, cy + 31, amber, 2)
        g.restore()
        return
      }
      const a = clamp((1 + vec.x) * half, w * 0.16, w * 0.84)
      const b = clamp((1 - vec.y) * h * 0.5, band + 43, h * 0.456)
      const size = clamp(350 / Math.max(1, distance), 21, 46) * scale
      const warning = alert ? hot : amber
      for (const k of [-1, 1])
        for (const l of [-1, 1]) {
          line(
            a + k * size,
            b + l * size,
            a + k * (size - 9),
            b + l * size,
            warning,
            2,
          )
          line(
            a + k * size,
            b + l * size,
            a + k * size,
            b + l * (size - 9),
            warning,
            2,
          )
        }
      type(
        'TGT   ' + distance.toFixed(1) + ' m',
        a,
        b + size + 13,
        12 * scale,
        warning,
      )
    }
    g.restore()
  }
  return { tracks, dispose: () => canvas.remove() }
}

// A second camera provides real parallax for the physical dash. The visual
// horizon belongs to the exterior camera and the range cue projects through it.
export function createFlightDeck(host, mode, sharedPod) {
  const pod = sharedPod ?? buildPod()
  const hud = symbology(host, mode)
  const { camera, scene } = pod
  return {
    scene,
    camera,
    frame(state) {
      if (mode !== 'cockpit' && state.active !== false) {
        const mobile = state.camera.aspect < 0.95
        camera.aspect = state.camera.aspect
        camera.fov = mobile ? 91 : 64
        const drop = mode === 'fight' ? 0.21 : 0.08
        camera.position.set(0, 0.07, 0.43)
        camera.lookAt(0, drop + (mobile ? 0.109 : 0), -1)
        lookAround(camera, state.lookX ?? 0, state.lookY ?? 0)
        camera.rotateZ(0.004 * sin(state.clock * 5.6))
        camera.updateProjectionMatrix()
        pod.drive(5, 4, 1, state.clock, false)
      }
      hud.tracks(state)
    },
    dispose() {
      hud.dispose()
      if (!sharedPod) pod.dispose()
    },
  }
}
