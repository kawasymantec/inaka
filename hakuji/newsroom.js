import { releaseSet } from './releaseSet.js'
import * as T from 'three'
import { renderer } from '../engine.js'
import { atHome } from './crewHome.js'
import { canvas } from './instruments.js'
import { group, random } from './modelParts.js'
import {
  setTools,
  steel,
  brass,
  silver,
  blue,
  hot,
  rubber,
  sides,
} from './crewProps.js'

const { PI, sin, cos } = Math
const { smoothstep } = T.MathUtils
// A second camera in the studio sends the live bulletin to the physical set
// at Haru's house. The same set carries the morning forecast after victory.
function studio(morning) {
  const scene = new T.Scene(),
    lens = new T.PerspectiveCamera(22, 16 / 9, 0.1, 10)
  const k = setTools(false)
  const { root, box, ball, block, plane, character, light, cylinder, rod } = k
  const caster = character('presenter', -0.218)
  const h = caster.eyes
  scene.add(root, new T.HemisphereLight(0xf1faff, 0xe7d9bc, 1.64))
  const softbox = new T.DirectionalLight(0xfff2dc, 1.97)
  softbox.position.set(-1, 2, 3)
  scene.add(softbox)
  light(0x77c3ff, -0.513, h + 0.102, -0.417, 0.89, 1.494)
  const portrait =
    caster.head.getObjectByName('portrait').levels[0].object.material.map
  const desk = h - 0.403
  const handAngle = new T.Quaternion()
  const upright = new T.Vector3(0, 1, 0)
  // Desk, reading copy and two short broadcast microphones.
  block(root, 0x213448, 0, desk - 0.112, 0.503, 1.841, 0.183, 0.273)
  block(root, 0xdbd9d5, 0, desk - 0.019, 0.493, 1.849, 0.038, 0.323)
  for (let j = 0; j < 4; j++)
    box(
      root,
      0xfff6e4,
      -0.218,
      desk + 0.0005 + 0.001 * j,
      0.445,
      0.298,
      0.001,
      0.212,
      [0, 0.033 * (3 - j), 0],
    )
  for (const s of sides) {
    const x = -0.218 + 0.243 * s
    cylinder(root, rubber, x, desk + 0.014, 0.437, 0.032, 0.028)
    rod(
      root,
      steel,
      [x, desk + 0.026, 0.437],
      [x - 0.025 * s, desk + 0.165, 0.387],
      0.005,
    )
    ball(root, rubber, x - 0.025 * s, desk + 0.165, 0.387, 0.014, 0.023, 0.015)
  }
  box(root, 0x316ea2, 0, h - 0.009, -0.86, 3.85, 2.25, 0.12)
  for (let j = 0; j < 24; j++) {
    const x = -1.21 + 0.108 * j
    box(
      root,
      j % 4 ? 0x1f527f : 0x437cb1,
      x,
      h - 0.01,
      -0.699,
      0.087,
      1.621,
      0.174,
      [0, 0.295, 0],
    )
    box(
      root,
      j % 4 ? blue : hot,
      x - 0.021,
      h - 0.01,
      -0.592,
      0.005,
      1.612,
      0.008,
    )
  }
  const events = group(root, 0.379, h - 0.083, -0.336)
  block(events, silver, 0, 0, -0.05, 0.743, 0.494, 0.054)
  box(events, morning ? 0x447eaa : 0x071933, 0, 0, -0.018, 0.707, 0.463, 0.02)
  const icon = group(events)
  const rng = random(899)
  if (morning) {
    ball(icon, -0xffce45, 0, 0, 0, 0.102)
    for (let i = 0; i < 12; i++) {
      const p = group(icon)
      p.rotation.z = (i * PI) / 6
      block(p, hot, 0, 0.143, 0, 0.018, 0.055, 0.018)
    }
    for (let i = 0; i < 12; i++)
      ball(
        events,
        0xeaecf5,
        -0.17 + i * 0.03,
        -0.12,
        0.142,
        0.069,
        0.05 + rng() * 0.04,
        0.058,
      )
  } else {
    for (let j = 0; j < 66; j++)
      ball(
        events,
        -0x9ed9ff,
        0.661 * (rng() - 0.5),
        0.413 * (rng() - 0.5),
        0,
        0.0014 + rng() * 0.0027,
      )
    ball(icon, -0xfffdf2, 0, 0, 0, 0.032)
    for (let j = 0; j < 23; j++) {
      const r = rng() * 0.015
      rod(
        icon,
        j % 4 ? -0x99d5ff : -0xe6f5ff,
        [0, r, -r],
        [0.184 + rng() * 0.094, 0.074 + rng() * 0.067, 0.011 + rng() * 0.027],
        0.006 + rng() * 0.007,
        0.0004,
      )
    }
  }
  // Broadcast graphics are type only. The presenter, desk, sun and comet
  // remain three-dimensional, including the reflected light from the studio.
  const caption = canvas(1120, 106, (g, w, h) => {
    g.fillStyle = '#f6f8fa'
    g.fillRect(0, 0, w, h)
    g.fillStyle = morning ? '#b65816' : '#154877'
    g.fillRect(0, 0, 307, h)
    g.fillStyle = '#fff'
    g.font = 'bold 56px sans-serif'
    g.textAlign = 'center'
    g.fillText(morning ? '朝の佐賀' : '佐賀 NEWS', 153, 72, 277)
    g.fillStyle = '#123454'
    g.fillText(
      morning
        ? '昨夜の閃光　局地的な気象現象か'
        : '今夜、彗星が６０年ぶりに最接近',
      711,
      72,
      763,
    )
  })
  const info = plane(root, caption, 0, h - 0.405, 0.681, 0.764, 0.072)
  k.done()
  return {
    scene,
    lens,
    frame(t, d) {
      // Open on the in-studio chart until the portrait texture has decoded.
      // Even a cold first visit cannot expose an untextured face.
      if (portrait.image?.width) {
        lens.position.set(0, h - 0.185, 1.827)
        lens.lookAt(0, h - 0.177, 0)
      } else {
        lens.position.set(0.379, h - 0.083, 0.55)
        lens.lookAt(0.379, h - 0.083, -0.336)
      }
      const read = 1 - smoothstep(t, 0.11, 0.63)
      caster.pose(t, {
        talk: t > 0.36 && t < d - 0.68,
        nod: -0.083 - 0.275 * read + 0.009 * sin(t * 4),
        yaw: 0.118 - 0.087 * read + 0.018 * sin(1.87 * t),
        lean: 0.038 + 0.023 * read,
      })
      for (const s of sides)
        caster.reach(
          s > 0 ? 'left' : 'right',
          s * 0.091,
          desk + 0.004,
          0.371,
          1,
          'rest',
          undefined,
          handAngle.setFromAxisAngle(upright, -0.316 * s),
        )
      info.position.y = h - 0.377 - 0.096 * (1 - smoothstep(t, 0.18, 0.53))
      if (morning) {
        icon.position.set(0.088, 0.042, 0.034)
        icon.rotation.z = t * 0.37
      } else {
        icon.position.set(
          -0.034 - (0.226 * t) / d,
          0.043 - (0.145 * t) / d,
          0.054,
        )
        icon.rotation.z = 0.068 + 0.017 * sin(4 * t)
        icon.rotation.x = 0.034 * sin(4 * t)
      }
    },
  }
}

export function createNewsroom({ name }) {
  const morning = name === 'win'
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(31, 1, 0.026, 15)
  const home = atHome(false, true)
  const program = studio(morning)
  const k = setTools(false)
  const { root, box, block, ball, cylinder, plane, light } = k
  // The offscreen scene remains attached for common cutscene cleanup. Never
  // traverse it in the living-room camera pass.
  scene.add(home.root, root, program.scene)
  scene.background = new T.Color(0x442c20)
  scene.add(
    new T.HemisphereLight(
      morning ? 0xceebff : 0xf5cf9e,
      0xa98866,
      morning ? 1.24 : 0.734,
    ),
  )
  const sun = new T.DirectionalLight(
    morning ? 0xfff0c1 : 0xffbf77,
    morning ? 2.91 : 1.88,
  )
  sun.position.set(2.46, 2.118, -0.514)
  sun.target.position.set(0, 0.637, 1.647)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, {
    left: -1.56,
    right: 1.56,
    top: 1.56,
    bottom: -1.56,
    near: 0.1,
    far: 9,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.003
  scene.add(sun, sun.target)
  box(root, 0xc9b997, 0, 1.28, 2.57, 5.08, 2.74, 0.11)
  for (let i = -3; i <= 3; i++)
    box(root, 0x623c29, i * 0.74, 1.28, 2.46, 0.078, 2.74, 0.116)
  for (const y of [0.093, 1.643, 2.153])
    box(root, 0x754932, 0, y, 2.41, 5.08, 0.073, 0.11)
  box(root, 0x3f2115, 0, 0.206, 2.095, 1.91, 0.412, 0.549)
  box(root, 0x76462d, 0, 0.408, 2.092, 1.949, 0.036, 0.561)
  for (let j = -2; j <= 2; j++) {
    box(root, 0x69452c, j * 0.374, 0.21, 1.812, 0.364, 0.309, 0.032)
    ball(root, brass, j * 0.374, 0.287, 1.782, 0.03, 0.017, 0.016)
  }
  const tv = group(root, 0, 0.847, 2.101)
  tv.rotation.y = PI
  block(tv, 0x0c1015, 0, 0, 0, 1.171, 0.677, 0.082)
  box(tv, steel, 0, -0.353, 0, 0.21, 0.108, 0.053)
  block(tv, rubber, 0, -0.408, 0, 0.477, 0.026, 0.249)
  box(tv, -0x87ff75, 0.507, -0.327, 0.043, 0.019, 0.005, 0.002)
  for (const s of sides) {
    for (let i = 0; i < 26; i++)
      box(
        tv,
        0x474343,
        s * (0.302 + i * 0.007),
        -0.327,
        0.04,
        0.003,
        0.009,
        0.005,
      )
    const x = s * 0.78
    cylinder(root, 0xd9ddde, x, 0.537, 2.018, 0.078, 0.232, 0.109, null, 36)
    cylinder(root, 0x324a89, x, 0.551, 2.018, 0.095, 0.044, 0.099, null, 36)
    for (let j = 0; j < 14; j++) {
      const a = (j * PI * 2) / 14 + 1.27 * s
      const y = 0.682 + 0.139 * cos(a - 1.54)
      k.rod(
        root,
        0x5d732b,
        [x, 0.58, 2.017],
        [x + 0.062 * sin(a + 1.57), y, 2.012 + 0.051 * cos(a)],
        0.005,
      )
      ball(
        root,
        j % 2 ? 0x668344 : 0x36451f,
        x + 0.062 * sin(a + 1.57),
        y,
        2.012 + 0.051 * cos(a),
        0.026,
        0.105,
        0.005,
        [0.23 * cos(a), a * 4.59, -0.96 * cos(a)],
      )
    }
  }
  const buffer = new T.WebGLRenderTarget(960, 540, { depthBuffer: true })
  const screen = plane(tv, buffer.texture, 0, 0, 0.044, 1.121, 0.631)
  const glow = light(0x89cdff, 0, 0.816, 1.931, 0.287, 1.41)
  k.done()
  return {
    scene,
    camera,
    frame(n, t, d) {
      const push = smoothstep(t, 0.03, d + 0.08)
      const narrow = Math.min(camera.aspect / (16 / 9), 1)

      camera.position.set(
        0.114 - 0.114 * push,
        0.556 + 0.282 * push,
        -0.329 + 1.096 * push,
      )
      camera.lookAt(0, 0.819 + 0.029 * push, 2.06)
      // Keep the entire television in view until the live cut.
      const distance = 2.057 - camera.position.z
      const width = 2.296 - 0.981 * push
      camera.fov =
        (2 * Math.atan(width / (distance * 2 * (16 / 9) * narrow)) * 180) / PI
      camera.updateProjectionMatrix()
      const old = renderer.getRenderTarget()
      program.scene.visible = true
      try {
        program.frame(t, d)
        renderer.setRenderTarget(buffer)
        renderer.render(program.scene, program.lens)
      } finally {
        program.scene.visible = false
        renderer.setRenderTarget(old)
      }
      home.act(t)
      glow.intensity = 0.248 + 0.022 * sin(17 * t)
    },
    dispose() {
      screen.material.map = null
      buffer.dispose()
      releaseSet(scene)
    },
  }
}
