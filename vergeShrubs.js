// A broad-leaved core, looser lateral sprays and open tips. All three grow
// from the same woody junction. The atlas has no opaque mass or ground plane.
import { T, pi, texture } from './engine.js'
import { solar } from './vista.js'

const { cos, sin, min, max, sqrt, hypot } = Math
let seed = 91325
const random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

function branches(a) {
  a.lineCap = 'round'
  function twig(x, y, X, Y, width, tone) {
    a.lineWidth = width
    a.strokeStyle = tone
    a.beginPath()
    a.moveTo(x, y)
    a.lineTo(X, Y)
    a.stroke()
  }
  function leaf(x, y, theta, len, hue, light) {
    const half = len * (0.144 + random() * 0.15)
    const curl = (random() - 0.5) * 0.95 * half
    const sat = 27 + 18 * random()
    const tint = (change) =>
      'hsl(' + hue + ' ' + sat + '% ' + (light + change) + '%)'
    a.save()
    a.translate(x, y)
    a.rotate(theta)
    const grad = a.createLinearGradient(0, -half, 0, half)
    grad.addColorStop(0, tint(1))
    grad.addColorStop(0.445, tint(6))
    grad.addColorStop(0.506, tint(10))
    grad.addColorStop(0.56, tint(-5))
    grad.addColorStop(1, tint(-2))
    a.fillStyle = grad
    a.beginPath()
    a.moveTo(0, 0)
    a.bezierCurveTo(
      len * 0.22,
      -half * 1.18,
      len * 0.61,
      -half * 1.51,
      len,
      curl,
    )
    a.bezierCurveTo(len * 0.66, half * 0.86, len * 0.26, half * 1.69, 0, 0)
    a.fill()
    twig(0, 0, len * 0.77, curl * 0.67, 0.74, '#eae8a84d')
    a.restore()
  }
  for (let kind = 0; kind < 3; kind++) {
    a.save()
    a.translate(kind * 320, 0)
    const n = [13, 10, 7][kind]
    const cant = 47 * (random() - 0.5)
    let x = 160,
      y = 322
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        X = 160 + cant * t + 7 * sin(6 * t),
        Y = 277 - 218 * t
      twig(x, y, X, Y, 7 - 5 * t, j < 4 ? '#57462e' : '#655634')
      x = X
      y = Y
      if (!j) continue
      for (const side of [-1, 1]) {
        if (kind === 2 && random() < 0.18) continue
        const steps = [8, 4, 3][kind]
        const width = (1 - 0.48 * t * t) * (63 + random() * 68)
        const end = side * min(width, side < 0 ? x - 48 : 272 - x)
        const rise = (0.13 + random() * 0.87) * min(Y - 54, 57)
        const twist = (random() - 0.5) * 1.12
        let u = x,
          v = y
        const hue = 82 + random() * 24 - 7 * t
        for (let k = 1; k <= steps; k++) {
          const f = k / steps
          const U = x + f * end,
            V = y - rise * (f + 0.21 * sin(pi * f)) + sin(pi * f) * twist * 17
          twig(u, v, U, V, 3.3 - f * 2.1, '#655835')
          u = U
          v = V
          const count = k === steps ? 4 : 2
          for (let l = 0; l < count; l++) {
            const turn =
              (l / (count - 1) - 0.5) * 2.22 + random() * 0.72 - 0.58 + twist
            const length = 19 + random() * 24
            const light = 19 + 7 * t + 2 * f + random() * 19
            leaf(
              u,
              v,
              side < 0 ? pi - turn : turn,
              length,
              random() < 0.036 ? 55 + random() * 18 : hue + random() * 9,
              light,
            )
          }
        }
      }
    }
    for (let i = 0; i < 8; i++)
      leaf(
        x,
        y,
        -pi * 0.5 + random() * 2.74 - 1.37,
        29 + 18 * random(),
        77 + 20 * random(),
        38 + 12 * random(),
      )
    a.restore()
  }
}

// Each cane curves away from the root before dividing at a different height.
// Sprays overlap in depth instead of closing up into a folded outer shell.
// A single instanced mesh is used at every distance, including reflections.
function thicket() {
  const pos = [],
    uv = [],
    color = [],
    tri = []
  function spray(kind, a, base, radius, tip, start, width) {
    const bend = (random() - 0.5) * 1.24
    const lean = (random() - 0.5) * (kind === 2 ? 0.092 : 0.16)
    const exposure = 0.84 + 0.19 * random()
    const mirror = random() < 0.5
    const rows = kind === 0 ? 2 : 1
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      const r = base + (radius - base) * t + 0.044 * sin(t * pi)
      const b = a + bend * t
      for (const s of [-1, 1]) {
        const u = width * 0.5 * s * (0.85 + 0.15 * t)
        const x = sin(a) * r + cos(b) * u
        const z = cos(a) * r - sin(b) * u
        const y = start + (tip - start) * t + lean * s * t
        // Bound even the high twigs by the same swept radius used by
        // plantRoom. h / width <= .59 and wind adds at most .014 widths.
        const reach =
          sqrt(0.25 - max(0, (y + 0.082) ** 2 - 0.25) * 0.59 * 0.59) - 0.016
        const f = min(1, reach / hypot(x, z * 0.848))
        pos.push(x * f, y, z * f)
        const edge = mirror ? -s : s
        uv.push((kind + (edge > 0 ? 0.987 : 0.013)) / 3, 0.007 + 0.978 * t)
        const brightness = exposure * min(1.15, 0.27 + 1.19 * (y + 0.335))
        color.push(brightness * 0.99, brightness, brightness * 1.04)
      }
      if (j) {
        const k = pos.length / 3
        tri.push(k - 4, k - 3, k - 2, k - 2, k - 3, k - 1)
      }
    }
  }
  for (let i = 0; i < 6; i++)
    spray(
      0,
      (i * pi) / 3,
      -0.015,
      0.12 + 0.163 * random(),
      0.265 + 0.24 * random(),
      -0.48,
      0.434 + 0.145 * random(),
    )
  for (let i = 0; i < 9; i++)
    spray(
      1,
      i * 2.4 + 0.38,
      0.082,
      0.287 + 0.106 * random(),
      0.124 + 0.237 * random(),
      -0.316 + 0.115 * random(),
      0.235 + 0.113 * random(),
    )
  // Lateral twigs bend back towards the ground beneath the new growth.
  for (let i = 0; i < 7; i++)
    spray(
      2,
      i * 2.4 + 0.055,
      0.143 + 0.079 * random(),
      0.402 + 0.083 * random(),
      -0.16 + 0.224 * random(),
      0.127 + 0.124 * random(),
      0.21 + 0.084 * random(),
    )
  for (let i = 0; i < 6; i++)
    spray(
      2,
      i * 2.4 + 0.78,
      0.026,
      0.09 + 0.267 * random(),
      0.376 + 0.186 * random(),
      0.038,
      0.25 + 0.105 * random(),
    )
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.setIndex(tri)
  g.computeVertexNormals()
  return g
}

function wind(shader) {
  shader.uniforms.drift = solar.drift
  shader.uniforms.showers = solar.showers
  shader.vertexShader =
    'uniform float drift,showers;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    float seed=dot(instanceMatrix[3].xz,vec2(.269,.434));
    float phase=drift*372.+seed;
    float shape=sin(9.41*seed+dot(position.xz,vec2(5.61,5.04)));
    transformed.y+=.081*shape*smoothstep(-.19,.305,position.y);
    float breeze=sin(phase+position.z)+.33*sin(phase*2.37+position.x*7.);
    float swing=(.0041+.0048*showers)*smoothstep(-.11,.58,position.y)*breeze;
    transformed.xz+=vec2(swing,.49*swing);
    `,
    )
}

const map = texture(960, 320, branches)
map.anisotropy = 2
export const brush = thicket()
export const vines = new T.MeshLambertMaterial({
  map,
  vertexColors: true,
  alphaTest: 0.344,
  alphaToCoverage: true,
  side: T.DoubleSide,
})
vines.onBeforeCompile = (shader) => {
  wind(shader)
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <normal_fragment_begin>',
    `
   #include <normal_fragment_begin>
   normal=normalize(.49*normal+mat3(viewMatrix)*vec3(0.,1.,0.));
   `,
  )
}
export const vineDepth = new T.MeshDepthMaterial({
  map,
  alphaTest: 0.414,
  side: T.DoubleSide,
  depthPacking: T.RGBADepthPacking,
})
vineDepth.onBeforeCompile = wind
