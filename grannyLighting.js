// Soft contact underneath the tyres, the frame and a planted shoe. A single
// sheet uses the same small radial texture as Haru's walking contact patches.
import { T, mesh, shadow } from './engine.js'
import { solar } from './vista.js'

const { sin, cos, abs, PI } = Math
const { smoothstep } = T.MathUtils
function patches(parent, height) {
  const sheet = shadow(parent, 1, 1)
  sheet.rotation.x = 0
  sheet.position.y = 0
  sheet.material = sheet.material.clone()
  sheet.material.vertexColors = true
  sheet.layers.set(1)
  const geo = (sheet.geometry = new T.BufferGeometry())
  const p = new T.BufferAttribute(new Float32Array(45 * 3), 3)
  const color = new T.BufferAttribute(new Uint8Array(45 * 4), 4, true)
  const uv = [],
    faces = []
  for (let i = 0; i < 45; i++) {
    const x = i % 3,
      z = Math.floor(i / 3) % 3
    uv.push(x / 2, z / 2)
    if (x && z) faces.push(i - 4, i - 1, i - 3, i - 3, i - 1, i)
  }
  geo.setIndex(faces)
  geo.setAttribute('position', p.setUsage(T.DynamicDrawUsage))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', color.setUsage(T.DynamicDrawUsage))
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 1.55)
  let size = 0
  function add(x, z, width, length, a, alpha) {
    if (alpha < 0.01) return
    const c = cos(a),
      s = sin(a)
    for (let j = -1; j <= 1; j++)
      for (let k = -1; k <= 1; k++) {
        const u = x + c * width * k + s * length * j,
          v = z + c * length * j - s * width * k
        p.setXYZ(size, u, height(u, v) - parent.position.y + 0.038, v)
        color.setXYZW(size++, 1, 1, 1, alpha)
      }
  }
  return ({ contacts, soles }, ridden, steer) => {
    size = 0
    add(0, 0.026, ridden ? 0.443 : 0.282, 0.73, 0, ridden ? 0.392 : 0.221)
    for (let i = 0; i < 2; i++) {
      const tyre = contacts[i]
      add(tyre.x, tyre.z, 0.122, 0.223, i ? steer : 0, 0.95)
      if (ridden) {
        const shoe = soles[i]
        const gap = parent.position.y + shoe.y - height(shoe.x, shoe.z)
        add(
          shoe.x,
          shoe.z - 0.032,
          0.125,
          0.184,
          i ? -0.097 : 0.097,
          1 - smoothstep(gap, 0.053, 0.144),
        )
      }
    }
    p.needsUpdate = color.needsUpdate = true
    geo.setDrawRange(0, (size * 8) / 3)
  }
}

// A hub dynamo only powers the little lamp in motion. Project a low patch
// onto the local grade, rather than adding a light to every scene material.
function dynamo(g, height) {
  const geo = new T.PlaneGeometry(1, 1, 4, 7)
  const p = geo.attributes.position.setUsage(T.DynamicDrawUsage)
  const tint = new T.BufferAttribute(new Uint8Array(p.count * 4), 4, true)
  for (let i = 0; i < p.count; i++) {
    const r = ((i % 5) - 2) / 2,
      d = Math.floor(i / 5) / 7
    const power = Math.max(0, 1 - r * r) ** 2 * sin(PI * d) ** 1.5
    tint.setXYZW(i, 1, 0.806, 0.54, power)
  }
  geo.setAttribute('color', tint)
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 0, -2), 4)
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    vertexColors: true,
    depthWrite: false,
  })
  const glow = mesh(g, geo, mat, 0, 0, 0)
  glow.castShadow = glow.receiveShadow = glow.visible = false
  glow.layers.set(1)
  return (power, steer) => {
    glow.visible = power > 0.01
    if (!glow.visible) return
    mat.opacity = 0.107 * power
    const c = cos(steer),
      s = sin(steer)
    for (let i = 0; i < p.count; i++) {
      const d = 1 - Math.floor(i / 5) / 7
      const u = ((i % 5) - 2) * (0.178 + d * 0.303) - 0.068,
        v = -0.365 - 3.025 * d
      const x = c * u + s * v,
        z = c * v - s * u - 0.39
      p.setXYZ(i, x, height(x, z) - g.position.y + 0.043, z)
    }
    p.needsUpdate = true
  }
}
export function grannyLighting(g, frame, height) {
  const contact = patches(g, height),
    beam = dynamo(g, height)
  return (ridden, steer, speed) => {
    contact(frame, ridden, steer)
    const dusk = smoothstep(solar.twilight.value, 0.41, 0.88)
    const power = dusk * smoothstep(abs(speed), 0.32, 2.67)
    frame.lens.emissiveIntensity = power * 1.26
    beam(power, steer)
  }
}
