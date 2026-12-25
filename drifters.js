// Floating hints of the current. Foam breaks up in a few metres. A lone
// summer leaf drifts farther, slowly turning in the shear near a bank.
// Everything follows the same triangles and velocities as the ripples.
import { T, scene, camera, texture } from './engine.js'
import { readStream } from './riverSurface.js'

const { sin, cos, min, max, hypot, floor } = Math
const smooth = T.MathUtils.smoothstep
function noise(key) {
  return () => (key = (Math.imul(1664525, key) + 1013904223) >>> 0) / 4294967296
}
function atlas() {
  return texture(512, 256, (c) => {
    const rnd = noise(23984)
    // A string of tiny, glinting eddies. Leave space between clusters.
    for (let i = 0; i < 12; i++) {
      const t = i / 12,
        x = 72 + 90 * rnd(),
        y = 28 + t * 207
      const extent = sin(t * 3.14)
      for (let j = 0; j < 7; j++) {
        c.fillStyle = j === 0 ? '#ffffffed' : j < 3 ? '#fcfffdeb' : '#dcf3f6ae'
        c.beginPath()
        c.ellipse(
          x + (rnd() - 0.5) * 51,
          y + (rnd() - 0.5) * 25,
          1.6 + extent * 12 * rnd(),
          0.87 + extent * 6 * rnd(),
          rnd() - 0.5,
          0,
          6.284,
        )
        c.fill()
      }
    }
    // Serrated edges, a light midrib and a short petiole.
    c.translate(383, 124)
    c.beginPath()
    const width = (k) => Math.pow(sin(k * Math.PI), 1.05) * (0.92 + k * 0.155)
    for (const side of [1, -1]) {
      for (let i = 0; i <= 48; i++) {
        const t = side > 0 ? i / 48 : 1 - i / 48
        const rib = 8 * sin(3.14 * t)
        c.lineTo(
          rib + side * width(t) * (76 + (i % 2) * 4.8 + rnd() * 4),
          -103 + 193 * t,
        )
      }
    }
    c.closePath()
    c.shadowColor = '#151e16aa'
    c.shadowBlur = 6
    c.shadowOffsetY = 9
    const tint = c.createLinearGradient(-75, 0, 81, 0)
    for (const [k, color] of [
      [0, '#68712d'],
      [0.48, '#d9cc60'],
      [0.55, '#a28d37'],
      [1, '#cdcd6d'],
    ])
      tint.addColorStop(k, color)
    c.fillStyle = tint
    c.fill()
    c.shadowBlur = c.shadowOffsetY = 0
    c.strokeStyle = '#e1d683'
    c.lineWidth = 4
    c.beginPath()
    c.moveTo(-4, 115)
    c.quadraticCurveTo(18, 5, 0, -94)
    c.stroke()
    c.lineWidth = 1.7
    for (let i = 0; i < 9; i++) {
      const t = (i + 1) * 0.095,
        y = -86 + 177 * t
      for (const k of [-1, 1]) {
        c.beginPath()
        c.moveTo(sin(3.14 * t) * 9, y)
        c.lineTo(k * 62 * width(t), y - 24)
        c.stroke()
      }
    }
  })
}

const limit = 512
const shape = new T.BufferGeometry()
function attr(key, n) {
  const a = new T.BufferAttribute(new Float32Array(n * 4 * limit), n)
  shape.setAttribute(key, a)
  return a.setUsage(T.DynamicDrawUsage)
}
const points = attr('position', 3),
  uv = attr('uv', 2),
  color = attr('color', 4)
const normals = new Float32Array(limit * 12),
  idx = []
for (let j = 0; j < limit * 4; j += 4) {
  idx.push(j, j + 2, j + 1, j + 1, j + 2, j + 3)
  for (let k = j; k < j + 4; k++) normals[k * 3 + 1] = 1
}
shape.setIndex(idx)
shape.setAttribute('normal', new T.BufferAttribute(normals, 3))
const layer = new T.Mesh(
  shape,
  new T.MeshLambertMaterial({
    map: atlas(),
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -0.4,
    polygonOffsetUnits: -1,
  }),
)
layer.name = 'Stream drift'
layer.layers.set(1)
layer.receiveShadow = true
layer.visible = false
layer.frustumCulled = false
scene.add(layer)
const spacing = 1.48
const particles = new Map()
let lastX, lastZ, lastTime
const surface = {}

function seedArea(x, z) {
  const a = Math.round(x / spacing),
    b = Math.round(z / spacing)
  if (Math.abs(a - lastX) < 3 && Math.abs(b - lastZ) < 3) return
  lastX = a
  lastZ = b
  const radius = 21
  for (const [key, p] of particles) {
    if (Math.abs(p.i - a) > radius || Math.abs(p.j - b) > radius)
      particles.delete(key)
  }
  for (let i = a - radius; i <= a + radius; i++)
    for (let j = b - radius; j <= b + radius; j++) {
      const key = i * 5000 + j
      if (
        particles.has(key) ||
        !readStream(i * spacing, j * spacing, surface) ||
        surface.depth < 0.41
      )
        continue
      const rnd = noise(Math.imul(key, 0x7f4a7c15))
      const leaf = rnd() < 0.082
      const life = leaf ? 12 + 8 * rnd() : 4.66 + 4 * rnd()
      particles.set(key, {
        i,
        j,
        key,
        leaf,
        life,
        offset: rnd() * life,
        cycle: -1,
      })
    }
}

function drift(p, t, dt) {
  const cycle = floor((t + p.offset) / p.life)
  const age = t + p.offset - cycle * p.life
  if (p.cycle !== cycle || dt < 0 || dt > 0.7) {
    const rnd = noise(Math.imul(p.key ^ cycle, 0x4f3388fb))
    p.cycle = cycle
    p.x = (p.i + 0.83 * (rnd() - 0.5)) * spacing
    p.z = (p.j + 0.83 * (rnd() - 0.5)) * spacing
    p.angle = 6.284 * rnd()
    p.spin = (rnd() - 0.5) * 0.82
    p.size = 0.79 + 0.6 * rnd()
    dt = age
  }
  // No table cycling or wrapping of a visible particle. On a camera jump,
  // advance in bounded substeps to join the same curve as the older foam.
  while (dt > 0) {
    if (!readStream(p.x, p.z, surface) || surface.depth < 0.21) return
    const d = min(0.25, dt)
    p.x += surface.vx * d
    p.z += surface.vz * d
    dt -= d
  }
  if (!readStream(p.x, p.z, surface) || surface.depth < 0.35) return
  const opacity =
    smooth(age, 0, 0.84) *
    smooth(p.life - age, 0, 1.33) *
    smooth(surface.depth, 0.35, 0.93) *
    (1 -
      smooth(hypot(camera.position.x - p.x, camera.position.z - p.z), 13, 22))
  if (opacity < 0.008) return
  const { vx, vz, level, gradX, gradZ } = surface
  const leaf = p.leaf
  const a = leaf
    ? p.angle + age * p.spin + sin(age) * 0.28
    : Math.atan2(vx, vz) + 0.091 * sin(age * 1.44 + p.angle)
  const c = cos(a),
    s = sin(a)
  const w = p.size * (leaf ? 0.087 : 0.231)
  const l =
    p.size *
    (leaf ? 0.126 : 0.273 + 0.291 * hypot(vx, vz)) *
    (leaf ? 1 : 1 + 0.15 * sin(age * 1.79 + p.angle))
  const strength =
    opacity * (leaf ? 1 : 0.394 + 0.158 * sin(age * 2.81 + p.angle))
  const k = leaf ? 1 : 0
  for (let corner = 0; corner < 4; corner++) {
    const i = 4 * count + corner
    const u = corner & 1,
      v = corner >> 1
    const x = c * (u - 0.5) * w + s * (v - 0.5) * l
    const z = -s * (u - 0.5) * w + c * (v - 0.5) * l
    points.setXYZ(i, p.x + x, level + 0.007 + x * gradX + z * gradZ, p.z + z)
    uv.setXY(i, (k + u * 0.988 + 0.006) * 0.5, v * 0.988 + 0.006)
    color.setXYZW(i, leaf ? 0.92 : 1, 1, leaf ? 0.83 : 1, strength)
  }
  count++
}
let count = 0
export function driftOnStream(t) {
  seedArea(camera.position.x, camera.position.z)
  const dt = t - lastTime || 0
  lastTime = t
  count = 0
  for (const p of particles.values()) {
    if (count === limit) break
    drift(p, t, dt)
  }
  layer.visible = count > 0
  if (!count) return
  shape.setDrawRange(0, count * 6)
  for (const a of [points, uv, color]) {
    a.clearUpdateRanges()
    a.addUpdateRange(0, a.itemSize * 4 * count)
    a.needsUpdate = true
  }
}
