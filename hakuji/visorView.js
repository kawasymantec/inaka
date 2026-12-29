import * as T from 'three'
import { group, rig, random } from './modelParts.js'
import { inspectionArms } from './models.js'
import { crosshead } from './liftSilo.js'
import { ignition, surfaceTime } from './launchMotion.js'
import { releaseSet } from './releaseSet.js'
import { withStripLights } from './stripLights.js'

const { PI, sin, cos, exp } = Math,
  { smoothstep: S, lerp } = T.MathUtils
const sides = [-1, 1]
const steel = 0x46536a,
  black = 0x0b1324,
  iron = 0x192538,
  silver = 0xa3b2c5,
  brass = 0xd28731
const red = -0xff471a,
  gold = -0xffad39,
  white = -0xc9eeff,
  ice = -0x4ce3ff

// Looking back from the launch pallet, the exhaust duct sits one bay behind
// the raised gallery. The rotor is the only moving batch on this wall.
function exhaust({ root, box, cylinder, emit }) {
  const y = 9.62
  const axis = [PI / 2, 0, 0]
  const rotor = group(root, 0, y, -6.84)
  box(root, iron, 0, 7.2, -7.85, 15.8, 14.6, 0.37)
  box(root, black, 0, y, -7.58, 5.41, 5.54, 0.23)
  cylinder(root, steel, 0, y, -7.32, 2.59, 0.44, 2.68, axis, 36)
  cylinder(root, black, 0, y, -7.14, 2.38, 0.23, 2.36, axis, 36)
  // The moving vanes interrupt the backlight without a per-frame shadow pass.
  const backlight = new T.RingGeometry(1.78, 1.89, 48)
  emit(root, backlight, -0x569ab3, 0, y, -7.014)
  const lip = new T.RingGeometry(2.22, 2.57, 48)
  emit(root, lip, steel, 0, y, -6.47)
  const band = new T.RingGeometry(2.34, 2.39, 48)
  emit(root, band, brass, 0, y, -6.461)
  const rim = new T.CylinderGeometry(2.56, 2.56, 0.66, 48, 1, true)
  emit(root, rim, iron, 0, y, -6.8, 1, 1, 1, axis)
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8
    box(
      rotor,
      i % 2 ? steel : 0x343d54,
      cos(a) * 1.36,
      sin(a) * 1.36,
      0,
      1.76,
      0.45,
      0.069,
      [0.48, 0, a + 0.32, 'ZYX'],
    )
    const x = 2.45 * cos(a),
      h = y + 2.45 * sin(a)
    box(
      root,
      i % 4 ? silver : ice,
      x,
      h,
      -6.445,
      0.075,
      i % 4 ? 0.085 : 0.69,
      0.045,
      [0, 0, a],
    )
    if (!(i % 4))
      box(root, iron, x / 2, (h + y) / 2, -6.38, 2.31, 0.081, 0.15, [0, 0, a])
  }
  cylinder(root, iron, 0, y, -6.57, 0.51, 0.63, 0.67, axis, 18)
  cylinder(root, steel, 0, y, -6.22, 0.38, 0.12, 0.42, axis, 18)
  cylinder(root, black, 0, y, -6.13, 0.25, 0.08, 0.25, axis, 16)
  // Continuous walkway with kick plate, handrails and overhead work lamps.
  box(root, steel, 0, 6.61, -5.4, 11.17, 0.26, 1.8)
  box(root, black, 0, 6.46, -4.53, 10.98, 0.28, 0.21)
  for (const h of [6.79, 7.22, 7.79])
    box(root, brass, 0, h, -4.56, 10.82, h < 7 ? 0.156 : 0.054, 0.052)
  for (let i = -4; i <= 4; i++)
    box(root, steel, i * 1.35, 7.22, -4.56, 0.056, 1.15, 0.072)
  for (const s of sides) {
    box(root, iron, s * 3.58, 9.7, -7.27, 1.65, 6.13, 0.73)
    for (let i = 0; i < 3; i++) {
      const h = 7.76 + i * 1.93
      box(root, steel, s * 3.58, h, -6.88, 1.54, 1.73, 0.261)
      box(root, black, s * 3.58, h, -6.73, 1.37, 1.39, 0.101)
      for (let n = -2; n <= 2; n++)
        box(
          root,
          iron,
          s * 3.58,
          h + n * 0.245,
          -6.61,
          1.28,
          0.162,
          0.18,
          [0.4, 0, 0],
        )
      box(
        root,
        i === 0 ? red : gold,
        s * 3.58,
        h + 0.77,
        -6.729,
        0.54,
        0.053,
        0.038,
      )
    }
    const x = 4.73 * s
    cylinder(root, steel, x, 7, -6.89, 0.29, 14, 0.29, null, 12)
    for (const h of [2.4, 5.59, 8.78, 11.97])
      cylinder(root, brass, x, h, -6.89, 0.33, 0.15, 0.33, null, 12)
    box(root, black, s * 2.61, 12.94, -6.45, 5.18, 0.39, 0.47)
    box(root, white, s * 2.61, 12.91, -6.2, 3.85, 0.077, 0.059)
    box(root, gold, s * 2.78, 6.46, -4.41, 3.61, 0.051, 0.037)
    // The service rails and overhead power lines continue behind the pilot.
    box(root, iron, s * 1.73, 4.68, -3.94, 3.44, 0.14, 7.04)
    for (const rail of [1.94, 3.307]) {
      box(root, steel, s * rail, 4.96, -3.41, 0.212, 0.41, 7.98)
      box(root, brass, s * (rail - 0.216), 5.08, -3.41, 0.05, 0.059, 7.98)
    }
    for (let i = 0; i < 6; i++) {
      const z = -5.8 + i * 3.528
      box(root, steel, s * 2.54, 13.57, z, 0.44, 0.34, 2.41)
      box(root, ice, s * 2.54, 13.39, z, 0.184, 0.053, 2.13)
    }
  }
  return rotor
}

// The pilot sees a closed bay and locked service arms throughout startup.
// The full hangar takes over for the bridge-controlled release.
function machinery(p) {
  const { root, rod, box, cylinder } = p
  const head = group(root, 0, 14, 10.36)
  head.rotation.y = PI
  crosshead(p, head)
  const rotor = exhaust(p)
  box(root, iron, 0, 7, 15.419, 16, 14.5, 0.31)
  box(root, black, 0, 14.61, 4, 16, 0.4, 24)
  box(root, black, 0, -0.11, 4, 16, 0.29, 24)
  for (const k of sides) {
    box(root, iron, k * 7.73, 7, 4, 0.4, 15, 24)
    // Long, dark cable trenches. Runways visible beyond the tool rack.
    for (let i = -3; i < 10; i++) {
      const z = i * 1.78 - 1.6
      box(
        root,
        i % 3 === 0 ? iron : steel,
        k * 7.3,
        7.28,
        z,
        0.29,
        14.13,
        0.311,
      )
      box(root, steel, k * 3.64, 14.11, z, 7.76, 0.43, 0.253)
      box(root, black, k * 3.64, 13.808, z, 7.776, 0.14, 0.513)
      box(root, brass, k * 7.112, 9.719, z, 0.15, 0.518, 0.378)
      for (let j = 0; j < 3; j++) {
        const y = 3.16 + j * 3.454
        const x = k * (j === 1 ? 5.43 : 5.88)
        box(root, black, x, y, z, 0.47, 0.37, 0.414)
        box(root, brass, x, y + 0.58, z, 0.047, 1.11, 0.047)
        box(root, silver, x, y + 0.47, z, 0.031, 0.87, 0.093)
        box(root, steel, x + k * 0.63, y - 0.412, z, 0.113, 1.687, 0.117, [
          0,
          0,
          k * 0.81,
        ])
        box(root, ice, x - k * 0.19, y - 0.016, z, 0.146, 0.05, 0.189)
      }
    }
    for (let j = 0; j < 3; j++) {
      const y = 3.16 + j * 3.454
      const x = k * (j === 1 ? 5.43 : 5.88)
      box(root, iron, x + k * 0.98, y, 4.15, 2.18, 0.256, 22.62)
      for (const v of [0.12, 0.56, 1.105])
        box(root, brass, x, y + v, 4.15, 0.06, v > 0.2 ? 0.047 : 0.131, 22.68)
      for (const v of [-0.12, 0.12])
        box(root, steel, x, y + v, 4.15, 0.22, 0.065, 22.69)
      box(root, black, x, y, 4.15, 0.096, 0.21, 22.69)
      for (let i = -2; i < 6; i++) {
        const z = 0.57 + i * 2.712
        box(root, steel, x - k * 0.243, y, z, 0.27, 0.138, 1.78)
        box(root, white, x - k * 0.389, y, z, 0.029, 0.068, 1.62)
        box(root, red, x - k * 0.293, y + 0.16, z + 0.891, 0.064, 0.157, 0.081)
        box(
          root,
          steel,
          k * 6.901,
          y + 1.61,
          z,
          0.109,
          4.161,
          0.15,
          [0.71, 0, 0],
        )
      }
    }
    // Three conduits carry the pilot carriage cable and auxiliary feeds
    // to the launch pallet. The lower tracks stay visible on tall displays.
    for (let j = 0; j < 10; j++) {
      const z = j * 1.574 + 0.36
      box(root, j % 2 ? steel : iron, k * 0.866, 4.688, z, 1.717, 0.136, 1.538)
      box(root, iron, k * 0.058, 4.767, z, 0.101, 0.073, 1.52)
      for (let n = 0; n < 5; n++) {
        box(
          root,
          black,
          k * 1.022,
          4.781,
          z + n * 0.22 - 0.51,
          1.261,
          0.036,
          0.14,
        )
        box(
          root,
          brass,
          k * 0.232,
          4.775,
          z + n * 0.198 - 0.46,
          0.113,
          0.046,
          0.083,
        )
      }
      box(root, steel, k * 2.52, 4.884, z, 1.146, 0.24, 0.328)
      box(root, red, k * 2.59, 5.01, z, 0.543, 0.019, 0.112)
    }
    // Maintenance ladders with protective hoops and a copper pressure feed.
    const x = k * 4.837,
      z = 5.3
    for (const n of sides) {
      box(root, silver, x + n * 0.31, 7.6, z, 0.046, 10.91, 0.068)
      cylinder(root, steel, x + n * 0.481, 6.8, z + 0.38, 0.157, 13.53, 0.165)
      for (let i = 0; i < 8; i++) {
        cylinder(
          root,
          brass,
          x + n * 0.481,
          1.4 + i * 1.617,
          z + 0.38,
          0.179,
          0.088,
          0.188,
        )
      }
    }
    for (let i = 0; i < 36; i++)
      box(
        root,
        i % 4 ? steel : brass,
        x,
        2.33 + i * 0.295,
        z,
        0.61,
        0.042,
        0.07,
      )
    for (let i = 0; i < 7; i++) {
      const y = 3 + i * 1.485
      for (let j = 0; j < 6; j++) {
        const arc = (a) => [x + 0.422 * cos(a), y, z - 0.53 * sin(a)]
        rod(root, steel, arc((j * PI) / 6), arc(((j + 1) * PI) / 6), 0.024)
      }
    }
    // Raised rings make the vanishing point readable behind the HUD.
    for (let i = 0; i < 4; i++) {
      const z = 6.31 + i * 2.213
      box(root, iron, k * 4.38, 7.06, z, 0.425, 14.123, 0.477)
      for (const n of sides)
        box(root, steel, k * 4.38, 7.1, z + n * 0.246, 0.579, 14.19, 0.071)
      box(root, steel, k * 3.598, 11.923, z, 0.274, 2.31, 0.318, [
        0,
        0,
        k * 0.814,
      ])
      box(root, black, k * 2.34, 12.84, z, 4.762, 0.403, 0.428)
      box(root, steel, k * 2.34, 12.64, z, 4.762, 0.071, 0.641)
      box(root, i < 2 ? gold : ice, k * 2.26, 12.579, z, 3.618, 0.074, 0.092)
      for (let j = 0; j < 4; j++)
        box(
          root,
          brass,
          k * 4.38,
          9.204 + j * 0.392,
          z - 0.312,
          0.41,
          0.203,
          0.047,
          [0, 0, k * 0.52],
        )
      box(root, black, k * 3.52, 4.99, z, 1.749, 0.381, 0.47)
      box(root, ice, k * 3.51, 5.102, z - 0.25, 1.54, 0.047, 0.047)
    }
    for (const x of [1.94, 3.307]) {
      box(root, black, k * x, 5.034, 8, 0.34, 0.172, 14.85)
      box(root, steel, k * x, 5.131, 8, 0.213, 0.079, 14.86)
      box(root, gold, k * (x - 0.214), 5.084, 8, 0.051, 0.056, 14.86)
    }
    for (let j = 0; j < 6; j++) {
      const x = k * (0.325 + j * 0.586)
      box(root, j % 2 ? iron : black, x, 8.825, 11.136, 0.568, 7.598, 0.24)
      for (const y of [6.564, 10.807]) {
        box(root, steel, x, y, 10.983, 0.563, 0.118, 0.231)
        box(root, brass, x, y + 0.315, 10.998, 0.258, 0.473, 0.035, [
          0,
          0,
          -k * 0.479,
        ])
      }
    }
    for (const h of [5.534, 12.174]) {
      box(root, steel, k * 1.857, h, 10.959, 3.59, 0.47, 0.151)
      box(root, gold, k * 1.857, h, 10.871, 3.047, 0.086, 0.033)
    }
    box(root, black, k * 3.29, 8.817, 10.947, 0.303, 7.742, 0.239)
    box(root, ice, k * 3.29, 8.817, 10.81, 0.039, 6.42, 0.044)
    // Paired parked hydraulic cranes with inset work lights.
    const jib = group(root, k * 4.49, 10.13, 4.093)
    jib.rotation.y = k * 0.13
    cylinder(jib, iron, 0, 0, 0, 0.347, 1.27, 0.334)
    for (const y of [-0.48, 0.48])
      cylinder(jib, brass, 0, y, 0, 0.381, 0.11, 0.377)
    for (const y of [-0.237, 0.237]) {
      box(jib, iron, -k * 1.376, y, 0, 2.6, 0.18, 0.33)
      box(jib, steel, -k * 1.414, y, -0.191, 2.604, 0.085, 0.081)
    }
    for (let j = 0; j < 7; j++) {
      box(jib, brass, -k * (0.513 + j * 0.331), 0, 0, 0.096, 0.692, 0.232, [
        0,
        0,
        (j % 2 ? 1 : -1) * 0.633,
      ])
    }
    box(jib, black, -k * 2.701, 0.022, 0, 0.511, 0.871, 0.593)
    cylinder(jib, silver, -k * 2.701, -0.63, 0, 0.103, 0.78, 0.118)
    box(jib, brass, -k * 2.7, -1.03, 0, 0.39, 0.369, 0.398)
    box(jib, red, -k * 2.699, -1.01, -0.207, 0.278, 0.164, 0.021)
    box(jib, white, -k * 2.718, 0.113, -0.308, 0.283, 0.098, 0.041)
    box(jib, ice, -k * 1.633, -0.245, -0.221, 1.471, 0.034, 0.051)
    box(root, iron, k * 1.937, 8.532, 6.14, 2.971, 0.271, 0.173)
    box(root, brass, k * 1.937, 8.549, 6.017, 2.968, 0.082, 0.078)
    box(root, red, k * 0.718, 8.529, 5.96, 0.299, 0.084, 0.061)
  }
  return rotor
}

function vapor(root) {
  const plume = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 p;varying vec4 paint;
    void main(){
      vec4 v=modelViewMatrix*instanceMatrix[3];
      v.xy+=mat2(instanceMatrix[0].xy,instanceMatrix[1].xy)*position.xy;
      p=2.*uv-1.;paint=vec4(instanceColor,instanceMatrix[2].z);
      gl_Position=projectionMatrix*v;
    }`,
      fragmentShader: `varying vec2 p;varying vec4 paint;
    void main(){
      float r=length(p);
      float a=(.8+.16*cos(18.*p.x+4.*sin(p.y*7.))*.58+.19*sin(p.x*8.+5.*cos(8.*p.y)));
      gl_FragColor=vec4(paint.rgb,paint.w*a*pow(max(0.,1.-r),2.));
    }`,
    }),
    102,
  )
  plume.frustumCulled = false
  root.add(plume)
  const pose = new T.Object3D(),
    tint = new T.Color(),
    rng = random(511)
  const particles = Array.from({ length: 72 }, () => [rng(), rng(), rng()])
  return (t) => {
    plume.count = 0
    const puff = (x, y, z, r, turn, color, strength) => {
      pose.position.set(x, y, z)
      pose.rotation.z = turn
      pose.scale.set(r, r, strength)
      pose.updateMatrix()
      plume.setMatrixAt(plume.count, pose.matrix)
      plume.setColorAt(plume.count++, tint.setHex(color))
    }
    for (const k of sides) {
      puff(2.61 * k, 12.9, -6.06, 4.2, 0, 0x6daaff, 0.46)
      puff(2.78 * k, 6.51, -4.27, 3.04, 0, 0xff671c, 0.32)
      for (let n = 0; n < 4; n++) {
        const z = 6.31 + n * 2.213
        puff(2.32 * k, 12.48, z - 0.21, 5, 0, n < 2 ? 0xffa33d : 0x6dbbff, 0.33)
        puff(
          k * 4.164,
          9.93,
          z - 0.45,
          2.19,
          0,
          0xff6315,
          0.56 + 0.28 * sin(8.59 * t + n),
        )
      }
    }
    for (const [i, [r, s, d]] of particles.entries()) {
      const k = i % 2 ? 1 : -1,
        a = (r + t * (0.29 + 0.23 * s)) % 1
      const h = sin(a * PI),
        power = i % 4 ? 1 : 0.34
      const x = k * (3.784 - 0.521 * a + 0.439 * cos(i))
      const y = 5.51 + d * 2.23 + a * (2.47 + s)
      puff(
        x,
        y,
        3.54 + d * 6.24,
        h * (2.03 + 2.04 * s),
        i + 1.54 * a,
        0xaccbfa,
        0.089 * power * h,
      )
    }
    plume.instanceMatrix.needsUpdate = plume.instanceColor.needsUpdate = true
  }
}

function launchView(camera, mecha, beast) {
  const focus = new T.Vector3()
  return ({ lift: time = 0, lookX = 0, lookY = 0, aspect = 1 }) => {
    const t = surfaceTime(time)
    const rise = S(time - ignition, -0.11, 0.96),
      air = S(t, 6.24, 6.98)
    const shake =
      exp(-Math.abs(time - ignition - 0.047) * 5) * 0.057 +
      sin(S(t, 8.42, 8.83) * PI) * 0.063
    const cameraFov = lerp(73 + rise * 12, 57, air) + 27 * portrait(aspect)
    mecha.anchors.head.localToWorld(camera.position.set(0, 0.028, 1.076))
    camera.position.y += shake * sin(time * 69)
    // Stabilize the distant target on the same HUD line as we arc over
    // the field. Retain a little of the inertial rebound at eye height.
    if (beast) beast.anchors.jaw.getWorldPosition(focus)
    else focus.set(0, 6.5, -2.5)
    const tip = Math.atan2(
      focus.y - camera.position.y,
      camera.position.z - focus.z,
    )
    const margin = Math.atan(
      0.26 * Math.tan(T.MathUtils.degToRad(cameraFov * 0.5)),
    )
    const pitch = lerp(lerp(0.075, 1.23, rise), tip - margin, S(t, 6.24, 6.63))
    camera.rotation.set(
      T.MathUtils.clamp(pitch + lookY, -1.54, 1.54),
      lookX,
      shake * cos(time * 42),
      'YXZ',
    )
    lens(camera, aspect, cameraFov)
  }
}
function portrait(aspect) {
  return S(1.09 - aspect, 0.11, 0.59)
}
function lens(camera, aspect, fov) {
  camera.aspect = aspect
  camera.fov = fov
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
export function createVisorView({
  mode,
  scene = new T.Scene(),
  mecha,
  beast,
  map,
}) {
  const camera = new T.PerspectiveCamera(68, 1, 0.059, 340)
  if (mode === 'up')
    return { scene, camera, frame: launchView(camera, mecha, beast) }
  const frameParts = rig(map, '白磁一号／整備棟')
  const parts = withStripLights(frameParts)
  const { root, flat } = parts
  const rotor = machinery(parts),
    mist = vapor(root),
    arms = inspectionArms(frameParts)
  for (const { s, arm, fore } of arms) {
    arm.rotation.set(-0.84, 0, s * 0.033, 'YXZ')
    fore.rotation.x = -0.553
  }
  parts.done()
  root.traverse((o) => {
    const u = o.material?.userData.hallLight
    if (u) u.value = o.material === flat ? 0.49 : 0.16
  })
  // Armatures and rack use the chassis' +Z convention. Face the entire
  // carriage north, just like the machine in the actual launch shaft.
  const hangar = group(scene)
  hangar.rotation.y = PI
  hangar.add(root)
  scene.background = new T.Color(0x040d19)
  scene.fog = new T.FogExp2(0x132438, 0.057)
  const key = new T.PointLight(0x9bcfff, 37, 15, 1.8),
    back = new T.PointLight(0xf84b1d, 13, 14, 1.76),
    shaft = new T.PointLight(0x7bcaff, 2, 17, 1.63)
  key.position.set(-2.6, 11.5, 2.7)
  back.position.set(3.08, 7.45, 4.12)
  shaft.position.set(0.26, 11.22, 12.14)
  root.add(new T.HemisphereLight(0xa8cbff, 0xa06c5e, 0.733), key, back, shaft)
  const frame = ({
    fov,
    clock: t = 0,
    elapsed = 0,
    lookX = 0,
    lookY = 0,
    aspect = 1,
  }) => {
    const ignition = exp(-5.2 * elapsed)
    const pulse = 0.64 + 0.36 * cos(6.43 * t)
    rotor.rotation.z = -t * 0.93
    mist(t)
    key.intensity = 34 + 4 * sin(t * 1.68)
    back.intensity = 11 + 22 * pulse + 17 * ignition
    const rumble = 0.005 * sin(5.6 * t) + ignition * 0.027 * sin(t * 61)
    camera.position.set(-0.032 * sin(t * 2.88), 9.31 + rumble, -1.253)
    camera.rotation.set(
      T.MathUtils.clamp(-0.141 + lookY, -1.54, 1.54),
      lookX,
      rumble * 0.56,
      'YXZ',
    )
    lens(camera, aspect, fov ?? 65 + 29 * portrait(aspect))
  }
  return {
    scene,
    camera,
    frame,
    dispose() {
      flat.map = null // porcelain texture belongs to the cockpit
      releaseSet(scene)
    },
  }
}
