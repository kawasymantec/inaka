import * as T from 'three'
import { group, porcelain, random, rig } from './modelParts.js'
import { armourer } from './modelCeramics.js'
import { inspectionLimbs } from './models.js'
import { releaseSet } from './releaseSet.js'
import { withStripLights } from './stripLights.js'

const { sin, PI, exp, max } = Math
const { smoothstep: S, lerp } = T.MathUtils
const steel = 0x475368,
  edge = 0x9199aa,
  blue = 0x182436,
  rubber = 0x090f19,
  brass = 0xc5904a
const amber = -0xff9824,
  white = -0xe1fcff,
  aqua = -0x67ebff
const cross = [PI / 2, 0, 0],
  side = [0, 0, PI / 2]
const both = [-1, 1]

// Local -X is the palm side. Start at the metacarpals, then rotate each
// succeeding segment about the pin shared with its neighbour.
function hand({ block, box, cylinder }, fist) {
  const fingers = []
  function digit(parent, length, width, tip) {
    const bone = group(parent)
    const pin = width * 0.398
    cylinder(bone, rubber, 0, 0, 0, pin, width, pin, cross, 14)
    for (const k of both) {
      cylinder(
        bone,
        edge,
        0,
        0,
        k * width * 0.477,
        pin * 0.83,
        0.019,
        pin * 0.83,
        cross,
        12,
      )
      cylinder(
        bone,
        blue,
        0,
        0,
        k * width * 0.527,
        pin * 0.43,
        0.014,
        pin * 0.43,
        cross,
        6,
      )
    }
    block(
      bone,
      steel,
      0,
      -length * 0.51,
      0,
      0.212,
      length * 0.79,
      width * 0.94,
      0.034,
    )
    block(
      bone,
      rubber,
      -0.104,
      -length * 0.52,
      0,
      0.048,
      length * 0.57,
      width * 0.76,
      0.013,
    )
    for (let j = -1; j <= 1; j++)
      box(
        bone,
        blue,
        -0.13,
        -length * (0.52 + j * 0.145),
        0,
        0.008,
        0.013,
        width * 0.56,
      )
    block(
      bone,
      tip ? edge : brass,
      0.11,
      -length * 0.46,
      0,
      0.021,
      0.074,
      width * 0.74,
      0.006,
    )
    if (tip)
      block(bone, blue, 0, -length * 0.915, 0, 0.172, 0.094, 0.176, 0.028)
    return bone
  }
  for (let j = 0; j < 4; j++) {
    const z = (j - 1.5) * 0.247
    const reach = [0.83, 0.962, 1, 0.941][j]
    block(
      fist,
      0xf4f2ed,
      0.429,
      -0.363,
      z,
      0.12,
      0.346,
      0.223,
      0.029,
      [0, 0, 0.121],
      1,
    )
    block(fist, steel, -0.38, -0.43, z, 0.08, 0.36, 0.217, 0.019)
    box(fist, brass, -0.426, -0.49, z, 0.014, 0.036, 0.149)
    const a = digit(fist, 0.395 * reach, 0.217, false)
    a.position.set(0.313, -0.647, z)
    const b = digit(a, 0.36 * reach, 0.209, false)
    b.position.y = -0.395 * reach
    const c = digit(b, 0.287 * reach, 0.193, true)
    c.position.y = -0.36 * reach
    fingers.push({ a, b, c, j })
  }
  // Segmented load pads bridge the palm heel to the four knuckle hinges.
  for (let j = 0; j < 4; j++) {
    const z = (j - 1.5) * 0.242
    block(
      fist,
      steel,
      -0.108,
      -0.647,
      z,
      0.474,
      0.111,
      0.213,
      0.019,
      [0, 0, -0.224],
    )
    for (let i = 0; i < 3; i++)
      box(
        fist,
        blue,
        -0.187 + 0.067 * i,
        -0.693 - 0.015 * i,
        z,
        0.037,
        0.018,
        0.18,
        [0, 0, -0.224],
      )
  }
  const thumb = group(fist, -0.396, -0.274, 0.327)
  const root = digit(thumb, 0.447, 0.272, false)
  const tip = digit(root, 0.385, 0.246, true)
  tip.position.y = -0.447
  cylinder(fist, steel, -0.35, -0.286, 0.32, 0.169, 0.215, 0.16, side, 16)
  cylinder(fist, brass, -0.458, -0.286, 0.32, 0.125, 0.031, 0.125, side)
  const lamp = group(fist)
  for (let j = -1; j <= 1; j++) {
    const z = j * 0.098
    box(fist, blue, -0.392, -0.19, z, 0.039, 0.09, 0.08)
    box(lamp, aqua, -0.414, -0.19, z, 0.01, 0.052, 0.056)
  }
  return (t) => {
    for (const { a, b, c, j } of fingers) {
      // Release from the index finger, take up the load from the little finger.
      const k = j * 0.046
      const extension =
        S(t, 2.94 - k, 3.74 - k) * (1 - S(t, 4.47 + k, 4.84 + k))
      a.rotation.set(
        (1.5 - j) * 0.134 * extension,
        0,
        -0.215 + 0.316 * extension,
        'XZY',
      )
      b.rotation.z = -1.405 + 1.34 * extension
      c.rotation.z = -1.525 + 1.44 * extension
    }
    const open = S(t, 2.8, 3.38) * (1 - S(t, 4.721, 5.004))
    thumb.rotation.set(
      lerp(0.31, -0.85, open),
      0.05,
      lerp(-0.131, -0.34, open),
      'ZXY',
    )
    root.rotation.z = -0.062 + 0.187 * open
    tip.rotation.x = 0.498 - 0.394 * open
    tip.rotation.z = 0.58 - 0.561 * open
    lamp.visible = t >= 5
  }
}

// One instanced draw. Short jets fan from three vents and then roll into
// a slow rising bank of vapour. All particles follow the reel clock.
function exhaust(parent) {
  const rng = random(896)
  const puffs = Array.from({ length: 152 }, (_, i) => [
    i / 152,
    rng(),
    rng(),
    rng(),
  ])
  const plume = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec2 vUv;
      varying float alpha;
      void main(){
        vec4 q=modelViewMatrix*instanceMatrix[3];
        q.xy+=mat2(instanceMatrix[0].xy,instanceMatrix[1].xy)*position.xy;
        gl_Position=projectionMatrix*q;
        vUv=uv*2.-1.;
        alpha=instanceMatrix[2].z;
      }`,
      fragmentShader: `
      varying vec2 vUv;
      varying float alpha;
      void main(){
        float r=dot(vUv,vUv);
        float a=1.+.19*sin(vUv.x*9.+3.*cos(vUv.y*6.))+.13*cos(vUv.y*13.+2.*sin(vUv.x*18.));
        float density=pow(max(0.,1.-a*r),2.)*alpha;
        vec3 c=mix(vec3(.47,.61,.73),vec3(.91,.95,.98),.47+.41*vUv.y);
        gl_FragColor=vec4(c,density);
      }`,
    }),
    puffs.length,
  )
  plume.frustumCulled = false
  parent.add(plume)
  const pose = new T.Object3D()
  return (t) => {
    plume.count = 0
    for (const [i, [u, v, w, y]] of puffs.entries()) {
      const a = t - 0.48 - u * 0.739
      if (a < 0 || a > 1.41) continue
      const v0 = 6.27 + 6.17 * v
      const distance = (v0 * (1 - exp(-6 * a))) / 6
      const r = (0.209 + 1.71 * a) * (0.65 + 0.74 * y)
      pose.position.set(
        -0.97 - distance,
        ((i % 3) - 1) * 0.111 + a * (w - 0.66) * 0.99 + a * a * 0.83,
        0.133 + (y - 0.49) * (0.39 + a * 1.21),
      )
      pose.rotation.z = 2 * PI * w + a * (y - 0.5) * 7
      const f = (1 - S(a, 0.04, 1.4)) * (1 - S(u, 0.43, 1))
      pose.scale.set(r, r, (0.48 * f) / (1 + 3 * a))
      pose.updateMatrix()
      plume.setMatrixAt(plume.count++, pose.matrix)
    }
    plume.instanceMatrix.needsUpdate = true
    plume.visible = plume.count > 0
  }
}

function vent({ block, box, cylinder }, shin) {
  const port = group(shin, 0, -1.64, 0)
  block(port, rubber, -0.764, 0, 0.133, 0.178, 0.469, 0.636, 0.054)
  block(port, steel, -0.836, 0, 0.133, 0.133, 0.426, 0.574, 0.048)
  const shutters = []
  for (let j = -1; j <= 1; j++) {
    const y = j * 0.112
    box(port, rubber, -0.913, y, 0.133, 0.077, 0.089, 0.479)
    const flap = group(port, -0.953, y + 0.036, 0.133)
    shutters.push(flap)
    box(flap, edge, 0, -0.039, 0, 0.039, 0.08, 0.463)
    box(flap, brass, -0.024, -0.03, 0, 0.011, 0.029, 0.442)
  }
  for (const k of both)
    for (const j of both)
      cylinder(
        port,
        blue,
        -0.901,
        k * 0.178,
        0.133 + j * 0.244,
        0.018,
        0.038,
        0.018,
        side,
        6,
      )
  const mist = exhaust(port)
  return (t) => {
    mist(t)
    for (const flap of shutters)
      flap.rotation.z = -1.47 * S(t, 0.31, 0.478) * (1 - S(t, 1.34, 1.77))
  }
}

function gantry({ root, box, cylinder }) {
  const bay = group(root)
  box(bay, blue, 0, -0.115, 0, 15, 0.2, 15)
  for (let j = -11; j <= 11; j++) {
    box(bay, steel, j * 0.43, -0.009, 0, 0.413, 0.019, 9.93)
    if (j % 3 === 0) box(bay, brass, j * 0.43, 0.005, 0, 0.034, 0.009, 9.84)
  }
  // Match the hoist's amber perimeter and anchor the treads to the deck.
  for (const k of both) {
    box(bay, steel, k * 3.47, -0.111, 0, 0.373, 0.284, 6.3)
    box(bay, amber, k * 3.47, 0.028, 0, 0.091, 0.024, 5.76)
    for (const n of both)
      box(bay, -0xffbb51, k * 1.57, 0.012, n * 2.84, 2.96, 0.027, 0.115)
  }
  for (let i = 0; i < 4; i++) {
    const wall = group(bay)
    wall.rotation.y = (PI * i) / 2
    box(wall, blue, 0, 4, -6.49, 13, 10, 0.33)
    for (let j = -4; j <= 4; j++) {
      const x = j * 1.47
      box(wall, rubber, x, 4, -6.21, 1.38, 8, 0.18)
      cylinder(wall, steel, x - 0.64, 4, -5.975, 0.105, 8, 0.105)
      box(wall, blue, x, 4.94, -5.98, 0.96, 1.65, 0.27)
      for (let n = 0; n < 7; n++)
        box(
          wall,
          steel,
          x,
          4.407 + n * 0.179,
          -5.79,
          0.821,
          0.087,
          0.121,
          [0.48, 0, 0],
        )
      box(
        wall,
        j % 3 ? amber : aqua,
        x + 0.11,
        3.98,
        -5.781,
        0.517,
        0.037,
        0.056,
      )
    }
    for (const y of [0.58, 3.18, 5.9]) {
      box(wall, steel, 0, y, -5.59, 13, 0.396, 0.48)
      for (let n = -4; n <= 4; n += 2)
        box(wall, white, n * 1.17, y + 0.098, -5.34, 0.713, 0.053, 0.041)
      for (let j = -7; j <= 7; j++)
        cylinder(wall, 0x835f2e, j * 0.858, y + 0.717, -5.21, 0.027, 1.039)
      for (const h of [0.59, 1.22])
        box(wall, 0x835f2e, 0, y + h, -5.22, 13, 0.037, 0.042)
    }
  }
  return bay
}

export function createLimbCheck(map) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.052, 32)
  scene.background = new T.Color(0x030911)
  scene.fog = new T.FogExp2(0x081528, 0.113)
  const ctx = rig(map ?? porcelain(), '白磁一号／機体点検')
  const { root, flat } = ctx
  scene.add(root)
  const { left, right } = inspectionLimbs(ctx)
  const parts = { ...ctx, ...armourer(ctx) }
  const fingers = hand(parts, left.fist)
  const nozzles = vent(parts, right.shin)
  const lights = withStripLights(parts)
  const bay = gantry(lights)
  const contact = new T.Mesh(
    new T.PlaneGeometry(3.07, 4.11),
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      vertexShader: `
        varying vec2 xy;
        void main() {
          xy=position.xy;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 xy;
        void main(){
          float d=length(max(abs(xy)-vec2(.51,.95),vec2(0.)));
          gl_FragColor=vec4(.014,.018,.033,.96*(1.-smoothstep(.17,.86,d)));
        }`,
    }),
  )
  contact.rotation.x = -PI / 2
  contact.position.set(0, -0.653, 0.285)
  right.foot.add(contact)
  lights.done()
  bay.traverse((o) => {
    o.castShadow = false
  })
  root.traverse((o) => {
    const hall = o.material?.userData.hallLight
    if (hall) hall.value = 0.51
  })
  const key = new T.DirectionalLight(0xffe3c2, 1.85)
  key.castShadow = true
  key.shadow.mapSize.set(768, 768)
  Object.assign(key.shadow.camera, {
    left: -2.61,
    right: 2.61,
    top: 2.61,
    bottom: -2.61,
    near: 0.12,
    far: 16,
  })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias = -0.00021
  key.shadow.normalBias = 0.0035
  const rim = new T.DirectionalLight(0x78baff, 2.24)
  rim.position.set(-2, 4, -3.72)
  const amberLamp = new T.PointLight(0xff912a, 4.36, 3.93)
  scene.add(
    new T.HemisphereLight(0xb3d9ff, 0x906f49, 0.459),
    key,
    key.target,
    rim,
    amberLamp,
  )
  const focus = new T.Vector3()
  function frame(t, aspect) {
    const leg = t < 2.3
    left.arm.visible = !leg
    right.thigh.visible = leg
    camera.aspect = aspect
    const narrow = S(1.19 - aspect, 0.1, 0.76) + max(0, 0.454 - aspect) * 2.5
    let fov
    if (leg) {
      nozzles(t)
      const u = S(t, -0.2, 2.77)
      const jolt = S(t, 0.48, 0.526) * exp(-5.46 * max(0, t - 0.526))
      camera.position.set(
        -4.17 - u * 0.65,
        0.287 + 0.47 * u + 0.026 * jolt * sin(61 * t),
        3.49 - u * 0.54,
      )
      focus.set(-1.49 - 0.133 * narrow + 0.27 * u, 1.07 - 0.13 * u, 0.19)
      fov = 32 + 31 * narrow
      key.position.set(-5.98, 4.37, 4.6)
      amberLamp.position.set(-2.117, 0.38, -0.41)
      amberLamp.intensity = 4.36 + 1.51 * jolt
    } else {
      fingers(t)
      const u = S(t, 2.23, 5.94)
      const opening = S(t, 2.768, 3.72) * (1 - S(t, 4.44, 5.012))
      const wide = S(t, 2.94, 3.63) * (1 - S(t, 4.61, 5.055))
      const shock = S(t, 4.94, 5.015) * exp(-7 * max(0, t - 5.015))
      left.arm.rotation.z = 0.102
      left.fore.rotation.x = -0.35 - 0.13 * opening
      left.fist.rotation.set(
        0.213 + 0.112 * opening,
        1.17 + 0.21 * opening,
        0.07 * opening + 0.041 * shock * sin(55 * t),
        'YXZ',
      )
      left.fist.localToWorld(
        focus.set(0, -0.55 - 0.33 * wide, 0.056 + 0.109 * wide),
      )
      camera.position.set(
        focus.x - 1.48 + 1.88 * u,
        focus.y - 0.71 + 0.46 * u + 0.058 * shock * sin(t * 56),
        focus.z + 2.98 - 0.36 * u,
      )
      fov = 37 + 36 * narrow + wide * 7.2
      key.position.set(-2, 7, 6)
      amberLamp.position.copy(focus)
      amberLamp.position.x += 1.183
      amberLamp.position.z += 0.91
      amberLamp.intensity = 2.67 + 4.15 * shock
    }
    key.target.position.copy(focus)
    camera.fov = fov
    camera.lookAt(focus)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  frame(0, 1)
  return {
    scene,
    camera,
    frame,
    dispose() {
      if (map) flat.map = null
      releaseSet(scene)
    },
  }
}
