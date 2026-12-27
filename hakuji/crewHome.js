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
  const plate = group(root, -0.213, 0.249, 0.54)
  block(plate, 0x1e252b, 0, 0, 0.016, 0.143, 0.09, 0.079)
  cylinder(plate, brass, 0, 0, -0.026, 0.041, 0.012, 0.041, [PI / 2, 0, 0], 40)
  cylinder(plate, rubber, 0, 0, -0.032, 0.034, 0.006, 0.034, [PI / 2, 0, 0], 40)
  const button = group(root, -0.213, 0.249, 0.497)
  cylinder(button, blue, 0, 0, 0.006, 0.028, 0.012, 0.028, [PI / 2, 0, 0], 40)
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
  glass.position.set(-0.238, 0.4475, 0.672)
  liquid.position.y = -0.02
  cubes.forEach((c, i) =>
    c.position.set(0.013 * cos(2.1 * i), 0.011, 0.016 * sin(2.1 * i)),
  )
  if (sitting) {
    liquid.scale.y = 0.85
    liquid.position.y = -0.0265
  }
  if (broadcast || skyWatch) {
    const reaction = skyWatch ? windowReaction(kit, haru) : null
    kit.done()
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
  const contact = new T.Vector3()
  const rimPoint = new T.Vector3()
  const hold = new T.Quaternion()
  const handAxis = new T.Euler()
  const seated = sitting && kneel(haru, pad, relay, button)
  kit.done()
  function act(t, d, frame) {
    if (sitting) {
      seated(t, d, frame)
      return
    }

    // Keep the near edge of the rim on the lower lip throughout the sip.
    // The wrist holds the barrel, not the rim. Roll the whole grip with the
    // glass so the fingers do not slide through it as the base comes up.
    const sip = smoothstep(t, 0.33, 2.01) * (1 - smoothstep(t, 3.34, 4.89))
    const tilt = smoothstep(t, 1.94, 2.97) * (1 - smoothstep(t, 3.16, 3.65))
    const turn = smoothstep(t, 4.91, 6.54)
    const lower = smoothstep(t, 4.12, 5.32)
    haru.pose(t, {
      talk: t > 6.17 && t < d - 0.72,
      nod: 0.175 * tilt - 0.115 * (1 - sip) + 0.24 * turn,
      yaw: -0.103 + 0.38 * turn,
      lean: 0.023 + 0.047 * sip - 0.054 * turn,
    })
    haru.trunk.rotation.y = 0.106 * turn
    glass.rotation.set(-0.74 * tilt, -0.103, 0, 'YXZ')
    haru.face.localToWorld(contact.set(-0.002, -0.067, 0.118))
    contact.sub(
      rimPoint.set(0, 0.066, -0.041).applyQuaternion(glass.quaternion),
    )
    glass.position.set(
      lerp(-0.218, contact.x, sip),
      lerp(1.034, contact.y, sip) - 0.145 * lower,
      lerp(0.344, contact.z, sip) + 0.052 * sin(PI * sip),
    )
    // Rotate the wrist around the axis of the tumbler as the elbow folds.
    hold.setFromEuler(handAxis.set(0, 0.168 + 1.41 * sip - 0.541 * tilt, 0))
    hold.premultiply(glass.quaternion)
    haru.reach('right', ...glass.position, 1, 'grip', 0.039, hold)
    haru.hand('right').getWorldPosition(glass.position)
    const push = smoothstep(t, 0.48, 6.42)
    frame(
      [-1.134 + 0.38 * push, 1.297 + 0.074 * push, 1.192 - 0.561 * push],
      [0.017, 1.307 + 0.054 * push, 0.12],
      28 - 2 * push,
    )
    const fill = 1 - smoothstep(t, 2.72, 3.64)
    liquid.scale.y = 0.85 + 0.36 * fill
    liquid.position.y = -0.063 + 0.043 * liquid.scale.y
    for (const [i, c] of cubes.entries()) {
      c.position.set(
        0.013 * cos(i * 2.1),
        liquid.position.y + 0.04 * liquid.scale.y + 0.002 + 0.003 * i,
        0.017 * sin(i * 2.1) - 0.005 * tilt,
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

// Sole, toe, knee, then heels. The planted foot is the height reference
// until the shins take the load. All contact points are in metres.
function kneel(haru, pad, relay, button) {
  const { apron, legs, knees, feet } = haru.parts
  const scale = haru.pivot.scale.y
  const thigh = -knees[0].position.y * scale
  const shin = -feet[0].position.y * scale
  const hip = legs[0].position.y * scale
  const turn = new T.Quaternion()
  const angle = new T.Euler()
  // Only the film copy may fold over the knees, not the walkable model.
  apron.geometry = apron.geometry.clone()
  apron.userData.crewCast = false
  apron.material = apron.material.clone()
  apron.material.map = apron.material.map.clone()
  apron.material.map.needsUpdate = true
  const vertices = apron.geometry.attributes.position
  const rest = vertices.clone()
  const cloth = new T.Vector3()
  const unbend = new T.Quaternion()
  function drape(amount, a) {
    // Shape a continuous lap over both thighs in hip space, then undo
    // the torso lean. Leaving the vertices in chest space would drive the
    // hem backwards through the legs as she reaches for the switch.
    unbend.copy(haru.trunk.quaternion).invert()
    for (let i = 0; i < vertices.count; i++) {
      const x = rest.getX(i)
      const y = rest.getY(i)
      const z = rest.getZ(i)
      const blend = amount * (1 - smoothstep(y, 12, 57))
      const drop = smoothstep(Math.abs(x), 67, 98)
      const u = 64 - y * 0.59 - 24 * drop
      const r = 57 - 89 * drop - 2.3 * cos(x * 0.078)
      cloth
        .set(x, r * sin(a) - u * cos(a) - 38, -u * sin(a) - r * cos(a))
        .applyQuaternion(unbend)
      vertices.setXYZ(
        i,
        lerp(x, cloth.x, blend),
        lerp(y, cloth.y, blend),
        lerp(z, cloth.z, blend),
      )
    }
    vertices.needsUpdate = true
    apron.geometry.computeVertexNormals()
  }

  return (seconds, d, frame) => {
    const t = Math.min(seconds, d)
    const closeup = seconds >= d
    const press = max(0, seconds - d)
    const squat = smoothstep(t, 0, 0.68)
    const roll = smoothstep(t, 0.35, 0.9)
    const lower = smoothstep(t, 0.6, 1.29)
    const fold = smoothstep(t, 0.65, 1.13)
    const touch =
      smoothstep(press, 0, 0.235) * (1 - smoothstep(press, 0.39, 0.58))
    const push =
      smoothstep(press, 0.235, 0.31) * (1 - smoothstep(press, 0.36, 0.43))
    const bow = 0.55 * squat + 0.175 * roll - 0.085 * lower + 0.047 * touch
    haru.pose(t + press, {
      nod: -0.196 - 0.37 * squat - 0.17 * lower,
      yaw: -0.256 * lower,
      lean: bow,
      roll: -0.039 * sin(PI * squat) - 0.042 * lower,
    })

    pad.scale.y = 0.955 - 0.128 * lower
    const top = 0.113 * pad.scale.y
    const a = 0.065 + 0.835 * squat - 0.16 * roll + 0.33 * lower
    const c = -1.48 * roll - 1.14 * fold
    const f = -0.065 - 0.606 * squat - 0.996 * roll + 0.096 * fold
    // Heel lift rolls the sole onto its toe. In the last part of the
    // movement the instep lies down and the toes extend behind the ankles.
    const sole =
      scale *
      max(
        19 * cos(c),
        13 * cos(c) - 63 * sin(c),
        -3 * cos(c) - 59 * sin(c),
        -20 * cos(c) - 25 * sin(c),
      )
    const kneeY = max(0.085, sole + shin * cos(f))
    const hipY = top + kneeY + thigh * cos(a)
    const heel = -0.078 + 0.08 * roll
    const z = heel - thigh * sin(a) - shin * sin(f)
    haru.pivot.position.set(
      0.046 * sin(PI * lower) - 0.018 * sin(PI * squat),
      hipY - hip,
      z,
    )
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1
      legs[i].rotation.set(a, 0, side * 0.021)
      knees[i].rotation.x = f - a
      feet[i].rotation.set(c - f, -side * 0.046, 0)
    }
    drape(smoothstep(squat, 0.03, 0.68), a)

    const support = smoothstep(t, 0.06, 0.93)
    turn.setFromEuler(angle.set(0.268 * (1 - support), -0.083, 0))
    haru.reach(
      'left',
      0.235,
      0.365 + 0.41 * (1 - support),
      0.553,
      support,
      'rest',
      undefined,
      turn,
    )
    const ready = smoothstep(t, 0.72, 1.44)
    turn.setFromEuler(
      angle.set(0.32 + 0.04 * touch, 0.16 + 0.28 * touch, -0.5, 'YXZ'),
    )
    haru.reach(
      'right',
      -0.213 - 0.072 * (1 - touch),
      0.249 + 0.048 * (1 - touch),
      0.496 + 0.007 * push - 0.103 * (1 - touch),
      ready,
      'point',
      undefined,
      turn,
    )
    button.position.z = 0.497 + 0.007 * push
    relay.intensity = smoothstep(t, 1.15, 1.37) * 0.064 + 0.172 * push
    if (closeup) {
      frame([-0.037, 0.244, 0.382], [-0.213, 0.249, 0.497], 42)
    } else {
      const follow = smoothstep(t, 0.11, 1.25)
      frame(
        [1.61 - 0.405 * follow, 1.125 - 0.465 * follow, 1.27 - 0.533 * follow],
        [0, 0.951 - 0.431 * follow, 0.096 + 0.08 * follow],
        51 - 7 * follow,
      )
    }
  }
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
