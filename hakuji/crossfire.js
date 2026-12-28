import * as T from 'three'
import { beam, mesh } from './fieldGate.js'
import { random, tau } from './modelParts.js'
import { wave } from './victoryFX.js'

const { sin, cos, exp, max } = Math
const { smoothstep: S } = T.MathUtils

// Absolute times from the cut to the beast. The existing armour fracture
// and gate destruction follow the instant the orange front reaches the jaw.
export const clash = {
  spit: 0.24,
  contact: 0.62,
  counter: 5.6,
  breach: 7.82,
  pierce: 9.94,
  gate: 10.88,
  end: 11.4,
}

export function pressure(t) {
  return S(t, 1.36, 4.45) * (1 - S(t, clash.counter, 6.89))
}

// Distance as a fraction of the span from the cannon to the moving mouth.
// The first 65% of the incoming approach was filmed over Haru's shoulder.
export function front(t) {
  if (t < clash.contact) return 0.65 + 0.09 * S(t, 0, clash.contact)
  const age = t - clash.contact
  const recoil = S(age, 0, 0.5) - S(age, 0.5, 1.22)
  const sway =
    (0.025 * sin(10 * age) + 0.011 * sin(23 * age)) *
    S(age, 0, 0.44) *
    (1 - S(t, 7, clash.breach))
  return (
    0.74 -
    0.2 * recoil -
    0.15 * S(age, 0.5, 1.24) -
    0.39 * pressure(t) +
    0.41 * S(t, 6.76, clash.breach) +
    sway
  )
}

// A cold, pulsing front travels up the blue ray. Splinters thrown off on
// the plane of impact change direction as the two fronts trade momentum.
export function crossfire(scene) {
  const root = new T.Group()
  root.name = 'ヨイバミ／最後の光線'
  scene.add(root)
  const ray = beam(root, 0x199cff)
  const mouth = mesh(root, new T.IcosahedronGeometry(1, 2), 0x64eeff, 0.91)
  const leading = new T.Vector3()
  mouth.name = 'ヨイバミ／光線の起点'
  const cuffs = Array.from({ length: 6 }, () =>
    mesh(root, new T.RingGeometry(0.88, 1.03, 24), 0x77faff, 0.56),
  )
  const pressureRing = wave(root)
  const rng = random(702)
  const paths = Array.from({ length: 140 }, () => [
    tau * rng(),
    rng(),
    rng(),
    rng(),
    rng(),
  ])
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    paths.length,
  )
  sparks.frustumCulled = false
  sparks.name = '光線の衝突点'
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(sparks)
  const blank = new T.Object3D()
  const tint = new T.Color()
  function draw(t, jaw, meeting) {
    root.visible = t !== undefined && t < clash.breach
    if (!root.visible) return
    const beginning = S(t, clash.spit, clash.contact)
    const age = t - clash.contact
    const winning = pressure(t)
    const fade = 1 - S(t, 7.4, clash.breach)
    const pulse = 1 + 0.055 * sin(41 * t) + 0.038 * sin(27 * t)
    leading.copy(jaw).lerp(meeting, beginning)
    mouth.position.copy(jaw)
    mouth.scale.setScalar((0.25 + 0.47 * S(t, 0, clash.spit)) * pulse * fade)
    const width =
      (0.57 + 0.26 * winning) * pulse * S(t, clash.spit, 0.42) * fade
    ray(jaw, leading, width)
    cuffs.forEach((ring, i) => {
      const q = (t * 1.83 + i / cuffs.length) % 1
      ring.position.copy(jaw).lerp(leading, q)
      ring.scale.setScalar(width * (0.96 + 0.57 * q))
      ring.material.opacity = sin(q * Math.PI) * 0.68
      ring.lookAt(meeting)
    })
    const collision = S(age, 0, 0.06) * fade
    const compression = 1 + 0.37 * winning + 0.69 * exp(-3 * max(0, age))
    pressureRing(
      meeting,
      compression * (1.86 + 0.17 * sin(16 * t)),
      collision,
      t < clash.counter ? 0x6deaff : 0xffcb76,
      0,
      -0.27 + 0.22 * sin(7 * t),
    )
    sparks.visible = collision > 0
    if (!sparks.visible) return
    sparks.position.copy(meeting)
    for (let i = 0; i < paths.length; i++) {
      const [a, seed, speed, w, bias] = paths[i]
      const life = (seed + t * (1.08 + speed * 1.84)) % 1
      const energy = collision * (1 - life) ** 2
      const r = (0.57 + (1.48 + 3.73 * speed) * life) * compression
      const b = a + 0.19 * sin(6 * t)
      const tilt = (bias - 0.5) * 0.83 + 0.29 - 0.58 * S(t, clash.counter, 5.84)
      blank.position.set(r * cos(b), r * sin(b) - life * life, r * tilt * life)
      blank.rotation.set(tilt, 0, b - Math.PI / 2, 'ZXY')
      const size = (0.013 + 0.039 * w) * energy
      blank.scale.set(size, size * (4.8 + 12 * speed), size)
      blank.updateMatrix()
      sparks.setMatrixAt(i, blank.matrix)
      tint.setHex(bias > 0.51 ? 0x79efff : 0xffb647)
      sparks.setColorAt(i, tint.multiplyScalar(0.6 + energy))
    }
    sparks.instanceMatrix.needsUpdate = sparks.instanceColor.needsUpdate = true
  }
  return draw
}
