import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { fieldFX, lightBloom } from './fieldFX.js'
import { group, random } from './modelParts.js'
import { canvas } from './instruments.js'
import { setTools, sides, silver, brass, blue, rubber } from './crewProps.js'

const { sin, cos, PI, max } = Math
const { lerp, smoothstep } = T.MathUtils
// The same table and indigo cushion as in the descent, with a finely woven
// rush mat and a hanging shoji screen behind the performer.
export function atHome(sitting, broadcast = false, skyWatch = false) {
  const kit = setTools(false)
  const { root, box, block, cylinder, rod, character, ball, plane, light } = kit
  const haru = broadcast ? null : character('haru')
  const pad = group(root)
  box(root, 0x714831, 0, 2.77, 0, 5, 0.052, 6)
  box(root, 0x917049, 0, -0.083, 0, 7, 0.14, 6)
  for (let i = -3; i <= 3; i++) {
    box(root, 0xc6ab74, i, -0.012, 0, 0.997, 0.021, 5.6)
    box(root, 0x373d32, i + 0.48, -0.001, 0, 0.054, 0.004, 5.6)
    for (let j = 0; j < 160; j++)
      box(root, 0xbca474, i, 0.001, -1.48 + j * 0.018, 0.94, 0.002, 0.005)
  }
  for (const s of sides) {
    box(root, 0x553926, s * 2.16, 1.39, -2.423, 0.57, 2.84, 0.117)
    box(root, 0x573222, s * 2.5, 1.38, -0.5, 0.084, 2.78, 4)
    box(root, 0x3a241d, 0, 1.38, -2.51, 5, 2.78, 0.073)
    for (let i = 0; i < 15; i++) {
      const x = 2.427 * s,
        z = i * 0.27 - 2.41
      box(root, 0x935f39, x, 0.24, z, 0.051, 0.48, 0.26)
      box(root, s > 0 ? -0xffd5a0 : -0x807362, x, 1.47, z, 0.051, 1.96, 0.269)
      box(root, 0x54301d, 2.375 * s, 1.44, z + 0.12, 0.05, 2.01, 0.028)
      box(root, 0x70482c, x, 2.56, z, 0.051, 0.36, 0.26)
      box(root, 0x895c3b, s * 0.792, 1.41, -2.421, 0.03, 2.8, 0.045)
    }
    for (let j = 0; j < 12; j++)
      box(
        root,
        0x6f4128,
        s * 2.352,
        0.513 + j * 0.171,
        -0.46,
        0.028,
        0.023,
        4.02,
      )
  }
  box(root, 0xd4b88c, 0, 1.46, -2.42, 3.89, 2.72, 0.05)
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 0.95
    box(root, 0x572e21, x, 1.38, -2.315, 0.109, 2.84, 0.151)
  }
  for (const y of [0.09, 0.85, 2.26])
    box(root, 0x562d1d, 0, y, -2.297, 4.86, 0.145, 0.207)
  box(root, 0x4b3022, -0.2, 0.52, -1.97, 2.16, 1.044, 0.55)
  for (let j = 0; j < 6; j++) {
    const x = -1.09 + 0.36 * j
    box(root, 0x70402c, x, 0.529, -1.69, 0.344, 0.84, 0.031)
    box(root, brass, x, 0.879, -1.635, 0.102, 0.021, 0.021)
    cylinder(root, 0xb9b4a9, x, 1.112, -1.932, 0.089, 0.137, 0.067, null, 32)
    cylinder(root, 0x202f5d, x, 1.155, -1.932, 0.089, 0.019, 0.089, null, 32)
    cylinder(root, 0x403637, x, 1.181, -1.932, 0.076, 0.004, 0.076, null, 32)
  }
  const paper = canvas(148, 384, (g, w, h) => {
    g.fillStyle = '#75503a'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#ded1b4'
    g.fillRect(15, 30, w - 30, h - 60)
    g.fillStyle = '#191311'
    g.font = 'bold 67px serif'
    g.textAlign = 'center'
    for (const [i, c] of Array.from('風林火山').entries())
      g.fillText(c, w * 0.5, 108 + i * 72)
    g.fillStyle = '#983e37'
    g.fillRect(25, h - 75, 17, 17)
  })
  plane(root, paper, 0.47, 1.649, -2.249, 0.374, 1.005, false)
  block(root, 0x472418, 0, 0.317, 0.91, 1.45, 0.076, 0.785)
  block(root, 0x81513a, 0, 0.356, 0.91, 1.42, 0.016, 0.771)
  for (const s of sides)
    for (const k of sides)
      box(root, 0x502a18, s * 0.63, 0.15, 0.91 + k * 0.291, 0.081, 0.31, 0.072)
  box(root, 0x1e252b, -0.003, 0.254, 0.56, 0.143, 0.082, 0.079)
  cylinder(root, blue, 0, 0.246, 0.511, 0.034, 0.026, 0.034, [PI / 2, 0, 0])
  cylinder(root, 0x312021, -0.238, 0.373, 0.672, 0.12, 0.017, 0.12, null, 28)
  block(pad, 0x1c2d4e, 0, 0.057, 0.047, 0.717, 0.11, 0.707)
  block(pad, 0x34456b, 0, 0.079, 0.047, 0.694, 0.068, 0.691)
  block(pad, rubber, 0, 0.008, 0.047, 0.749, 0.016, 0.745)
  for (const s of sides) {
    box(pad, silver, s * 0.375, 0.012, 0.047, 0.031, 0.018, 0.691)
    for (let i = -8; i <= 8; i++)
      box(pad, 0x556180, s * 0.355, 0.08, 0.047 + i * 0.036, 0.008, 0.012, 0.01)
    for (const k of sides) {
      ball(pad, 0x21395b, 0.34 * s, 0.085, 0.047 + k * 0.34, 0.025)
      for (let i = -2; i <= 2; i++)
        rod(
          pad,
          0x2a4360,
          [s * 0.34, 0.082, 0.047 + k * 0.34],
          [s * 0.394 + 0.006 * i, 0.036, 0.047 + k * 0.391],
          0.004,
        )
    }
  }
  const relay = light(0x3cd5ff, -0.29, 0.121, 0.203, 0.01, 0.82)
  const glass = group(root)
  const skin = new T.MeshPhongMaterial({
    color: 0xdaf8ff,
    transparent: true,
    opacity: 0.28,
    side: T.DoubleSide,
    depthWrite: false,
    shininess: 76,
    specular: 0xffffff,
  })
  const vessel = new T.Mesh(
    new T.CylinderGeometry(0.041, 0.032, 0.132, 30, 1, true),
    skin,
  )
  glass.add(vessel)
  const rim = new T.Mesh(new T.TorusGeometry(0.041, 0.0021, 6, 32), skin)
  rim.rotation.x = PI / 2
  rim.position.y = 0.066
  glass.add(rim)
  const liquid = group(glass)
  cylinder(liquid, 0xa45113, 0, 0, 0, 0.037, 0.084, 0.031, null, 30)
  const cubes = []
  for (let i = 0; i < 3; i++) {
    const cube = new T.Mesh(
      new RoundedBoxGeometry(0.024, 0.026, 0.026, 1, 0.004),
      new T.MeshPhongMaterial({
        color: 0xcae4e2,
        transparent: true,
        opacity: 0.57,
        shininess: 71,
      }),
    )
    glass.add(cube)
    cubes.push(cube)
  }
  light(0xffb265, -0.82, 1.92, 1.39, 1.12, 3.2)
  light(0xff9f49, 0.21, 1.48, -1.68, 0.37, 2.1)
  // One separate cloth buffer per scene. The fabric settles over the knees
  // instead of cutting through the thighs as Haru lowers her weight.
  if (broadcast || skyWatch) {
    const reaction = skyWatch ? windowReaction(kit, haru) : null
    kit.done()
    glass.position.set(-0.238, 0.454, 0.672)
    liquid.position.y = -0.02
    return {
      root,
      act(t, d, frame) {
        reaction?.(t, d, frame)
        for (const [i, c] of cubes.entries()) {
          c.position.set(
            0.013 * cos(i * 2.1),
            0.024 + 0.005 * i + 0.002 * sin(9 * t + i),
            0.016 * sin(i * 2.1),
          )
          c.rotation.set(
            i + 0.14 * sin(6 * t + i),
            4.3 * i,
            0.75 * i + 0.17 * sin(t + 2.33 * i),
          )
        }
      },
    }
  }
  const { apron, legs, knees, feet, hands } = haru.parts
  apron.geometry = apron.geometry.clone()
  apron.userData.crewCast = false
  apron.material = apron.material.clone()
  apron.material.map = apron.material.map.clone()
  apron.material.map.needsUpdate = true
  const vertices = apron.geometry.attributes.position
  const rest = vertices.clone()
  function drape(amount) {
    for (let i = 0; i < vertices.count; i++) {
      const y = rest.getY(i),
        z = rest.getZ(i),
        u = max(0, -y - 9)
      vertices.setY(i, y + amount * (0.77 * u + sin(u * 0.021) * 18))
      vertices.setZ(i, z - amount * (u * 0.793 + sin(u * 0.025) * 7.8))
    }
    vertices.needsUpdate = true
    apron.geometry.computeVertexNormals()
  }
  const grip = new T.Vector3()
  kit.done()
  function act(t, d, frame) {
    const lower = sitting ? smoothstep(t, 0.03, 1.2) : 0
    const knee = smoothstep(t, 0.22, 0.92)
    const weight = smoothstep(t, 0.79, 1.24)
    const sip = sitting
      ? 0
      : smoothstep(t, 0.33, 2.01) * (1 - smoothstep(t, 3.29, 4.89))
    const tilt = sitting
      ? 0
      : smoothstep(t, 1.86, 2.86) * (1 - smoothstep(t, 3.29, 3.94))
    const turn = sitting ? 0 : smoothstep(t, 5, 6.85)
    haru.pose(t, {
      talk: !sitting && t > d - 1.83,
      nod: sitting
        ? -0.35 * sin(lower * PI) - 0.12
        : 0.21 * tilt - 0.192 * (1 - sip) + 0.27 * turn,
      yaw: sitting ? -0.07 : -0.13 + 0.38 * turn,
      lean: sitting
        ? 0.33 * sin(lower * PI)
        : 0.023 + 0.046 * sip - 0.054 * turn,
    })
    if (sitting) {
      const a = 0.12 + 1.13 * lower + 0.05 * sin(PI * lower)
      const b = -0.13 - (1.45 * knee + 1.28 * lower)
      const shin = a + b
      const y = 0.086 + 0.345 * cos(a) + 0.322 * max(0, cos(shin))
      const z = -0.345 * sin(a) - 0.322 * sin(shin)
      haru.pivot.position.y = y - 0.743
      haru.pivot.position.z = z + 0.013
      haru.pivot.rotation.z = -0.051 * sin(PI * lower)
      for (let i = 0; i < 2; i++) {
        legs[i].rotation.x = a
        knees[i].rotation.x = b
        feet[i].rotation.x = 0.048 * lower
      }
      drape(lower)
      haru.reach(
        'left',
        0.213,
        0.45,
        0.517,
        0.93 * smoothstep(t, 0, 0.58) * (1 - smoothstep(t, 0.84, 1.34)),
      )
      for (const side of sides)
        haru.reach(
          side > 0 ? 'left' : 'right',
          side * 0.107,
          0.303,
          0.229,
          0.98 * weight,
        )
      pad.scale.y = 1 - 0.23 * weight
      relay.intensity = smoothstep(t, 1.15, 1.37) * 0.064
      glass.position.set(-0.238, 0.454, 0.672)
      frame(
        [1.61 - 0.38 * lower, 1.126 - 0.644 * lower, 1.414 - 0.395 * lower],
        [0, 0.84 - 0.28 * lower, 0.097],
        47 - 5 * lower,
      )
    } else {
      haru.reach('left', 0.17, 1.02, 0.284)
      hands[1].rotation.x = 0.097 + 0.13 * sip
      const target = haru.face.localToWorld(grip.set(-0.008, -0.063, 0.116))
      target.z += 0.049 * tilt
      const x = lerp(-0.233, target.x - 0.029, sip)
      const y = lerp(1.058, target.y - 0.062 + 0.055 * tilt, sip)
      const z = lerp(0.338, target.z + 0.035, sip) + 0.083 * sin(PI * sip)
      haru.reach('right', x, y, z)
      haru.hand('right').getWorldPosition(grip)
      glass.position.copy(grip)
      glass.position.x += 0.029
      glass.rotation.x = -tilt * 1.02
      glass.rotation.z = 0.068 * tilt
      const push = smoothstep(t, 0.48, 6.42)
      frame(
        [-1.134 + 0.38 * push, 1.297 + 0.074 * push, 1.192 - 0.561 * push],
        [0.017, 1.307 + 0.054 * push, 0.12],
        28 - 2 * push,
      )
    }
    const fill = sitting ? 0 : 1 - smoothstep(t, 2.2, 3.46)
    liquid.scale.y = 0.048 + 0.94 * fill
    liquid.position.y = -0.063 + 0.043 * liquid.scale.y
    for (const [i, c] of cubes.entries()) {
      c.position.set(
        0.013 * cos(i * 2.1),
        liquid.position.y + 0.04 * liquid.scale.y + 0.006 + 0.007 * i,
        0.017 * sin(i * 2.1) + 0.005 * tilt,
      )
      c.rotation.set(
        i + 0.41 * tilt,
        4.3 * i,
        0.75 * i + 0.21 * sin(t + 2.33 * i),
      )
    }
  }
  return { root, act }
}

// From behind Haru, the comet is visible through the open panel beside
// the television. Reverse to her eyeline as the broadcast drops out.
function windowReaction(kit, haru) {
  const { root, box, block, light, plane, ball } = kit
  const rng = random(63)
  for (const x of [-2.36, -0.791, 0.823, 2.42])
    box(root, 0x633a23, x, 1.365, 2.369, 0.104, 2.72, 0.141)
  for (const h of [0.311, 2.36])
    box(root, 0x5b321d, 0, h, 2.369, 4.926, 0.105, 0.141)
  for (const [x, w] of [
    [0.812, 3.126],
    [-2.25, 0.322],
  ]) {
    box(root, 0xd5c098, x, 1.364, 2.456, w, 2.74, 0.073)
    for (let j = 0; j < 13; j++)
      box(root, 0x633822, x, 0.358 + j * 0.165, 2.382, w, 0.021, 0.03)
    for (let i = 0; i < w / 0.227; i++)
      box(
        root,
        0x6a4127,
        x - w / 2 + i * 0.227,
        1.366,
        2.38,
        0.029,
        2.01,
        0.041,
      )
  }
  box(root, 0x76462d, 0, 0.209, 2.092, 1.949, 0.432, 0.561)
  block(root, 0x111724, 0, 0.847, 2.101, 1.171, 0.677, 0.082)
  box(root, rubber, 0, 0.48, 2.101, 0.21, 0.108, 0.053)
  box(root, -0x444f7c, 0, 0.847, 2.052, 1.119, 0.631, 0.004)
  box(root, 0x58301f, -2.437, 1.36, 1.972, 0.114, 2.762, 0.884)
  box(root, 0x503125, -1.482, 2.577, 2.408, 1.756, 0.381, 0.123)
  box(root, 0x6a4127, -1.482, 0.146, 2.408, 1.756, 0.304, 0.123)
  const bands = []
  for (let i = 0; i < 19; i++) {
    const band = group(root, 0, 0.847, 2.046)
    box(
      band,
      i % 4 ? -0x8cb5dc : -0xdffaff,
      0,
      0,
      0,
      1.118,
      0.002 + rng() * 0.026,
      0.002,
    )
    bands.push(band)
  }
  const sky = canvas(8, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#173160')
    grad.addColorStop(0.41, '#537299')
    grad.addColorStop(0.61, '#fdb58a')
    grad.addColorStop(1, '#ffc892')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
  })
  const horizon = plane(root, sky, -3, 3, 18, 36, 21)
  horizon.rotation.y = PI
  horizon.material.fog = false
  // A broken line of crags and tree crowns at different depths.
  const ridge = group(root)
  const crown = new T.IcosahedronGeometry(1, 0)
  for (let i = 0; i < 57; i++) {
    const x = -14 + i * 0.26,
      z = 11 + 0.362 * sin(i * 0.35)
    const y =
      1.316 +
      0.27 * sin(i * 0.24) +
      0.23 * rng() +
      1.269 * Math.exp(-((x + 6.26) ** 2) * 2.31)
    const c = i % 4 === 1 ? -0x313245 : -0x222637
    ball(ridge, c, x, y - 1.77, z, 0.64, 1.8, 0.732)
    for (let j = 0; j < 6; j++)
      kit.emit(
        ridge,
        crown,
        -0x27343a,
        x + 0.281 * cos(j),
        y + rng() * 0.12,
        z - 0.251,
        0.151,
        0.177,
        0.183,
      )
  }
  const comet = group(root)
  const fx = fieldFX(comet),
    glow = lightBloom(root)
  // The world-space meteor shader sizes dust in camera space. This set's
  // distant valley and tumbling plume are a 1:12 miniature.
  const smoke = comet.children.find((o) => o.material.isShaderMaterial)
  smoke.material.vertexShader = smoke.material.vertexShader.replace(
    'view.xy+=mat2',
    'view.xy+=length(modelMatrix[0].xyz)*mat2',
  )
  ball(comet, -0xfff5da, 0, 0, 0, 1)
  const cool = light(0x52aeff, 0, 1.26, 0.471, 0, 1.75)
  const gold = light(0xffb351, -0.429, 1.83, 0.344, 0, 2.22)
  return (t, d, frame) => {
    const u = t / d,
      turn = smoothstep(t, 0.121, 1.204),
      rush = smoothstep(t, 0.793, 2.281)
    const pulse = 0.5 + 0.5 * sin(t * 47)
    bands.forEach(
      (b, i) =>
        (b.position.y =
          0.545 + 0.602 * ((i * 0.137 + t * (0.67 + i * 0.017)) % 1)),
    )
    comet.position.set(-6.701 + 1.887 * u, 3.792 - 0.597 * u, 9.38 - 1.142 * u)
    comet.scale.setScalar(0.071 + 0.055 * u)
    fx.clear()
    fx.meteor(t + 4, 0, 0, 0)
    fx.flush()
    glow(comet.position, 1.16 + 1.13 * u, 0xffb95e, 0, 1.38)
    cool.position.x = 0.295 - 0.648 * turn
    cool.intensity = 0.279 + 0.303 * turn + 0.041 * pulse
    gold.position.x = -0.714 + 0.609 * rush
    gold.intensity = (0.215 + 1.281 * sin(PI * rush)) * (1 + 0.04 * pulse)
    haru.pose(t, {
      talk: t > 1.37 && t < 2.275,
      nod: -0.217 + 0.522 * turn - 0.084 * rush,
      yaw: -0.574 * turn + 0.058 * rush,
      lean: 0.035 - 0.146 * turn + 0.068 * rush,
      roll: 0.029 * turn,
    })
    haru.trunk.rotation.y = -0.187 * turn
    if (t < 1.173) {
      frame(
        [0.516 - 0.146 * turn, 1.52 - 0.145 * turn, -0.814 + 0.119 * turn],
        [-0.724 - 0.347 * turn, 1.346 + 0.294 * turn, 1.56],
        46 - 6 * turn,
      )
    } else {
      frame(
        [-0.399 - 0.188 * rush, 1.378 - 0.121 * rush, 1.142 - 0.521 * rush],
        [0, 1.365 + 0.052 * rush, 0.057],
        28 - 3 * rush,
      )
    }
  }
}
