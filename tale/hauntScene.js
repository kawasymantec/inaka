import {
  T,
  scene,
  ground,
  group,
  texture,
  mesh,
  line,
  cyl,
  ball,
} from '../engine.js'
import { person } from '../people.js'
import {
  hauntSites,
  steps,
  wrongWay,
  lampPositions,
  blueBell,
  stranger,
  heading,
  distance,
} from './hauntRules.js'

const { PI, sin, cos, min, max } = Math
const ease = T.MathUtils.smoothstep
const mist = (map, color = 0xffffff, add = false) =>
  new T.MeshBasicMaterial({
    map,
    color,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: add ? T.AdditiveBlending : T.NormalBlending,
  })
function radial() {
  return texture(256, 256, (c) => {
    const r = c.createRadialGradient(128, 128, 0, 128, 128, 128)
    for (const [t, a] of [
      [0, 1],
      [0.17, 0.85],
      [0.38, 0.5],
      [0.79, 0.12],
      [1, 0],
    ])
      r.addColorStop(t, 'rgba(255,255,255,' + a + ')')
    c.fillStyle = r
    c.fillRect(0, 0, 256, 256)
  })
}
function halo(holder, map, color, y, w) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  sprite.position.y = y
  sprite.scale.set(w, w, 1)
  holder.add(sprite)
  return sprite
}
// The approach rises sharply. Project each small patch onto the same ground
// triangles to prevent suspended footprints and silhouettes on the slope.
function patch(root, p, yaw, w, h, mat, rank = 0) {
  const n = new T.PlaneGeometry(w, h, Math.ceil(w * 6), Math.ceil(h * 6))
  const pos = n.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const a = pos.getX(i),
      b = pos.getY(i)
    const x = p.x + cos(yaw) * a - sin(yaw) * b,
      z = p.z - sin(yaw) * a - cos(yaw) * b
    pos.setXYZ(i, x, ground(x, z) + 0.049 + rank * 0.002, z)
  }
  const face = mesh(root, n, mat, 0, 0, 0)
  face.castShadow = face.receiveShadow = false
  face.renderOrder = rank
  return face
}
function trace(root) {
  const map = texture(144, 256, (c) => {
    c.beginPath()
    c.moveTo(30, 74)
    c.quadraticCurveTo(32, 21, 77, 19)
    c.quadraticCurveTo(134, 31, 107, 113)
    c.bezierCurveTo(99, 146, 114, 154, 107, 212)
    c.bezierCurveTo(103, 247, 44, 244, 43, 216)
    c.bezierCurveTo(45, 149, 33, 133, 30, 74)
    c.closePath()
    c.clip()
    c.fillStyle = '#cee2df'
    c.fill()
    c.fillStyle = '#cee2df'
    c.shadowColor = '#417682'
    c.shadowBlur = 9
    for (let i = 0; i < 22; i++) {
      const y = 25 + i * 10
      c.beginPath()
      c.moveTo(11, y)
      c.lineTo(73, y + 5)
      c.lineTo(130, y)
      c.lineTo(130, y + 2)
      c.lineTo(73, y + 8)
      c.lineTo(11, y + 2)
      c.fill()
    }
  })
  const marks = steps.map((p) =>
    patch(root, p, p.yaw, 0.181, 0.309, mist(map, 0xa1ebf1, true), 2),
  )
  return (game, stage) => {
    for (const [i, mark] of marks.entries()) {
      const diff = game.trail - i
      mark.visible = (stage === 1 || stage === 2) && diff >= 0
      if (mark.visible)
        mark.material.opacity =
          0.153 +
          0.515 * Math.exp(-0.24 * diff) +
          0.099 * sin(5 * game.time + i * 0.7)
    }
  }
}
function shadeMap() {
  return texture(224, 540, (c) => {
    const line = (r, ...pts) => {
      c.beginPath()
      c.moveTo(...pts[0])
      for (const p of pts.slice(1)) c.lineTo(...p)
      c.lineWidth = r
      c.stroke()
    }
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.fillStyle = c.strokeStyle = '#070e17'
    c.shadowColor = '#070e17'
    c.shadowBlur = 11
    c.beginPath()
    c.ellipse(109, 62, 32, 43, 0, 0, PI * 2)
    c.fill()
    c.beginPath()
    c.arc(91, 28, 16, 0, PI * 2)
    c.fill()
    line(29, [108, 95], [107, 150])
    line(94, [108, 154], [113, 254], [111, 274])
    line(27, [69, 138], [42, 226], [54, 303])
    line(27, [152, 144], [173, 228], [170, 286])
    line(45, [87, 297], [83, 401], [82, 486])
    line(29, [79, 497], [72, 510])
    line(45, [136, 291], [138, 407], [138, 486])
    line(29, [139, 492], [136, 512])
  })
}
function lampPaper(mark) {
  const map = texture(512, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    for (const [v, color] of [
      [0, '#6b2b20'],
      [0.17, '#ff9e53'],
      [0.47, '#fff8b1'],
      [0.69, '#ffe595'],
      [1, '#842f18'],
    ])
      g.addColorStop(v, color)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 16) {
      c.fillStyle = '#6d220c70'
      c.fillRect(0, y, w, 2)
      c.fillStyle = '#fff8be48'
      c.fillRect(0, y + 2, w, 2)
    }
    c.fillStyle = '#592920'
    c.font = '900 108px "Noto Serif CJK JP",serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.scale(0.53, 1)
    for (let i = 0; i < 3; i++)
      c.fillText(mark, ((i + 0.5) * w) / (0.53 * 3), 252)
    for (let i = 0; i < 2100; i++) {
      c.fillStyle = i % 2 ? '#fff8' : '#4112'
      c.fillRect(963 * ((i * 0.742) % 1), 512 * ((i * i * 0.411) % 1), 1, 1.8)
    }
  })
  return new T.MeshBasicMaterial({ map })
}
function paperLamp(root, p, map, shadow, i) {
  const reversed = i === wrongWay
  const holder = group(root, p.x, ground(p.x, p.z), p.z)
  const origin = group(holder)
  const geometry = new T.LatheGeometry(
    [
      [0, 0.272],
      [0.108, 0.253],
      [0.14, 0.211],
      [0.178, 0.132],
      [0.191, 0.043],
      [0.188, -0.084],
      [0.169, -0.147],
      [0.126, -0.225],
      [0.1, -0.241],
      [0, -0.242],
    ]
      .reverse()
      .map((a) => new T.Vector2(...a)),
    40,
  )
  const lantern = mesh(origin, geometry, lampPaper(p.mark), 0, 0, 0)
  lantern.rotation.y = 1.05
  for (const s of [-1, 1]) {
    cyl(origin, 0x311919, 0, s * 0.245, 0, 0.115, 0.056, 0.115, 28)
    cyl(origin, 0xbc8750, 0, s * 0.226, 0, 0.128, 0.011, 0.128, 28)
  }
  const loop = new T.TorusGeometry(0.088, 0.007, 6, 24, PI)
  mesh(origin, loop, 0x54271a, 0, 0.267, 0)
  for (let s = -1; s <= 1; s += 0.25)
    line(
      origin,
      0x972d21,
      [0.01 * s, -0.245, 0],
      [0.022 * s, -0.411, 0.008 * s],
      0.005,
    )
  const glow = halo(origin, map, 0xff9644, 0, 1.54)
  const pool = patch(
    root,
    { x: p.x, z: p.z + 0.79 },
    0,
    3.71,
    4.78,
    mist(map, 0xffb16a, true),
  )
  const shadowFace = patch(
    root,
    { x: p.x, z: p.z + 1.074 },
    reversed ? 0 : PI,
    0.882,
    2.08,
    mist(shadow, 0x25161a),
    1,
  )
  return (t, mode) => {
    holder.visible = pool.visible = shadowFace.visible = mode
    if (!mode) return
    const f = t + i * 2.971
    origin.position.y = 1.422 + 0.055 * sin(f * 1.95)
    origin.rotation.z = 0.041 * sin(f * 1.721)
    origin.rotation.y = 0.096 * sin(f * 0.81)
    const a = 0.72 + 0.04 * cos(f * 6) + 0.035 * sin(f * 2.37)
    glow.material.opacity = a * 0.62
    pool.material.opacity = a * 0.468
    shadowFace.material.opacity = 0.858 + 0.03 * sin(f * 2.1)
  }
}
function bell(root, map) {
  const p = group(root, blueBell.x, ground(blueBell.x, blueBell.z), blueBell.z)
  const pivot = group(p, 0, 1.742, 0)
  const paper = texture(384, 256, (c, w, h) => {
    c.fillStyle = '#4880a8'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#b1f6ff'
    c.fillRect(0, 194, w, 6)
    c.fillRect(0, 213, w, 14)
    c.strokeStyle = '#e8f4df'
    c.lineWidth = 3.8
    for (let i = 0; i < 2; i++)
      for (let j = -1; j <= 4; j++)
        for (let k = 0; k < 4; k++) {
          c.beginPath()
          c.arc(j * 96 + i * 48, 100 + i * 48, 32 - 7 * k, PI, PI * 2)
          c.stroke()
        }
  })
  const mat = new T.MeshPhongMaterial({
    map: paper,
    emissive: 0x4385a0,
    shininess: 52,
    side: T.DoubleSide,
  })
  const dome = new T.LatheGeometry(
    [
      [0.189, -0.32],
      [0.191, -0.295],
      [0.184, -0.22],
      [0.156, -0.116],
      [0.112, -0.076],
      [0.04, -0.043],
      [0.027, -0.016],
      [0, -0.008],
    ].map((a) => new T.Vector2(...a)),
    42,
  )
  mesh(pivot, dome, mat, 0, 0, 0)
  const dark = new T.MeshBasicMaterial({ color: 0xc3c1a7 })
  line(pivot, dark, [0, 0.003, 0], [0, -0.521, 0], 0.006)
  ball(pivot, dark, 0, -0.314, 0, 0.028, 0.044, 0.028, true)
  const card = group(pivot, 0, -0.51, 0)
  const slip = new T.MeshBasicMaterial({ color: 0x83dbef, side: T.DoubleSide })
  mesh(card, new T.PlaneGeometry(0.127, 0.43), slip, 0, -0.214, 0)
  const ring = mesh(
    pivot,
    new T.TorusGeometry(0.24, 0.008, 6, 64),
    mist(null, 0x99eaff, true),
    0,
    -0.27,
    0,
  )
  ring.castShadow = false
  const glow = halo(p, map, 0x8de6ff, 1.52, 1.568)
  const pool = patch(root, blueBell, 0, 2.86, 2.86, mist(map, 0x88ccee, true))
  const pulse = new T.Vector3()
  return (game, player, stage) => {
    const t = game.time
    p.visible = pool.visible =
      stage === 3 &&
      (game.phase < 2 || (game.phase === 2 && game.elapsed < 1.6))
    if (!p.visible) return
    pivot.scale.setScalar(
      game.phase === 2 ? 1 - ease(game.elapsed, 0.98, 1.61) : 1,
    )
    const strike = game.phase === 1 || game.phase === 2 ? game.elapsed : 12
    const power = max(0, 1 - strike / 1.38)
    card.rotation.x = 0.16 * sin(3.2 * t) + 0.43 * sin(6 * strike) * power
    card.rotation.y = 0.66 + 0.42 * sin(t * 1.378)
    card.rotation.z = 0.26 * sin(t * 3.26) + 0.52 * cos(strike * 7.4) * power
    pivot.rotation.z = 0.165 * power * cos(strike * 8.2) + 0.061 * sin(t * 2.37)
    pulse.copy(player)
    pulse.y = p.position.y + 1.8
    ring.lookAt(pulse)
    ring.scale.setScalar(1 + (1 - power) * 2.17)
    ring.material.opacity = 0.376 * power
    glow.material.opacity = pivot.scale.x * (0.195 + power * 0.33)
    mat.emissiveIntensity = 0.497 + power * 1.11
    pool.material.opacity = pivot.scale.x * (0.24 + power * 0.17)
  }
}
// Same articulated hands, bun, twisted apron and planted feet as Haru.
// A cool unlit silhouette picks up her texture along the edges. The rim
// is calculated per vertex from the moving character, not a billboard.
function apparition(root, map) {
  const body = person(
    stranger.x,
    stranger.z,
    undefined,
    'haru',
    false,
    undefined,
    group(root, stranger.x, ground(stranger.x, stranger.z), stranger.z),
  )
  const model = body.g
  model.rotation.y = heading(stranger, hauntSites[3])
  body.motion.reset()
  const alpha = { value: 1 }
  const shaders = new Map()
  body.pivot.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = o.receiveShadow = false
    const key = o.material.map
    if (!shaders.has(key)) {
      const mat = new T.MeshBasicMaterial({
        color: 0xacc7c8,
        map: key || null,
        transparent: true,
      })
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.veil = alpha
        shader.vertexShader =
          'varying float outline;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            `#include <project_vertex>
          outline = 1. - abs(dot(normalize(normalMatrix * normal),normalize(-mvPosition.xyz)));`,
          )
        shader.fragmentShader =
          'uniform float veil; varying float outline;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
          float rim=pow(clamp(outline,0.,1.),3.);
          outgoingLight = outgoingLight * .372 + vec3(.058,.124,.145) + rim*vec3(.16,.416,.49);
          diffuseColor.a *= veil;
          #include <opaque_fragment>`,
          )
      }
      shaders.set(key, mat)
    }
    o.material = shaders.get(key)
  })
  const pool = patch(root, stranger, 0, 4.2, 3.8, mist(map, 0x9ed7e7, true))
  const glow = halo(model, map, 0xade7f9, 1.014, 3.72)
  let prev = 0
  return (game) => {
    const d = game.elapsed
    const fading = game.phase === 4
    model.visible = pool.visible = game.phase >= 3
    if (!model.visible) return
    const e = fading ? 1 - ease(d, 0.45, 2.64) : ease(d, 0, 1.2)
    body.motion.update(min(0.067, max(0.001, game.time - prev)), 0)
    prev = game.time
    const wave = fading ? 1 - ease(d, 0.32, 1.65) : ease(d, 0.72, 1.78)
    body.arms[1].rotation.z += wave * 0.83
    body.arms[1].rotation.x += wave * 0.71
    body.elbows[1].rotation.x += 1.638 * wave
    body.elbows[1].rotation.z += wave * (0.27 + 0.35 * sin(game.time * 4.94))
    body.hands[1].rotation.y += 1.12 * wave
    alpha.value = e * 0.804
    model.visible = e > 0.013
    glow.material.opacity = e * 0.299
    pool.material.opacity = e * 0.284
  }
}

export function createScene() {
  const root = group(scene)
  const map = radial(),
    shadow = shadeMap()
  const path = trace(root)
  const lamps = lampPositions.map((p, i) => paperLamp(root, p, map, shadow, i))
  const porch = paperLamp(
    root,
    { x: 13.06, z: 251.78, mark: '夏' },
    map,
    shadow,
    0,
  )
  const chime = bell(root, map)
  let figure
  return {
    hide() {
      root.visible = false
    },
    update(game, player, stage) {
      root.visible = true
      path(game, stage)
      porch(game.time, stage === 0)
      lamps.forEach((l) => l(game.time, stage === 2))
      chime(game, player, stage)
      if (stage === 3 && game.phase >= 2) figure ??= apparition(root, map)
      figure?.(game)
    },
  }
}
