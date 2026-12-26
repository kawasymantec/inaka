import { T, group, bake, ground, ball, line, mesh, shadow } from '../engine.js'
import { clearing, huntSite } from './site.js'
import { entryTime, ease } from './rules.js'

const { sin, cos, PI } = Math

// Seed only the undergrowth on this slope. Never consume the town's
// random stream when the player visits the lookout for the first time.
export function undergrowth(p) {
  let seed = 579
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pos = [],
    tint = [],
    index = [],
    sway = []
  function add(x, y, z, color, value, height = 0) {
    const k = pos.length / 3
    pos.push(x, y, z)
    sway.push(height)
    tint.push(color.r * value, color.g * value, color.b * value)
    return k
  }
  function clump(side, depth, h, radius, count) {
    const root = clearing(side, depth)
    const color = new T.Color(
      [0x768337, 0x9b9d46, 0x616d33, 0x779147, 0xb1a653][Math.floor(rnd() * 5)],
    )
    for (let i = 0; i < count; i++) {
      const a = rnd() * 2 * PI,
        c = cos(a),
        s = sin(a)
      const x = root.x + (rnd() - 0.5) * radius,
        z = root.z + (rnd() - 0.5) * radius,
        y = ground(x, z)
      const tall = h * (0.48 + 0.67 * rnd()),
        lean = tall * (0.21 + 0.74 * rnd())
      const w = Math.min(0.032, 0.015 * tall + 0.008) * (1 + rnd()),
        shade = 0.6 + 0.64 * rnd()
      const b = add(x, y - 0.028, z, color, 0.35 * shade)
      const k = add(
        x + c * lean * 0.37 + s * w,
        y + tall * 0.6,
        z + s * lean * 0.37 - c * w,
        color,
        shade,
        tall * 0.34,
      )
      const m = add(
        x + c * lean * 0.37 - s * w,
        y + tall * 0.6,
        z + s * lean * 0.37 + c * w,
        color,
        shade * 0.87,
        tall * 0.34,
      )
      const t = add(
        x + c * lean,
        y + tall,
        z + s * lean,
        color,
        shade * 1.38,
        tall,
      )
      index.push(b, k, m, k, t, m)
    }
  }
  for (let i = 0; i < 240; i++) {
    const side = rnd() * 23 - 11.5,
      depth = 17 + rnd() * 14
    const short = Math.abs(side) < 8 && depth < 27
    if (short && depth > 21 && depth < 25) continue
    clump(
      side,
      depth,
      short ? 0.075 + rnd() * 0.21 : 0.35 + rnd() * 0.61,
      0.28 + rnd() * 0.58,
      22,
    )
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 29; j++) {
      clump(
        side * (8.21 + 1.43 * rnd()),
        21 + 5 * rnd(),
        0.76 + 0.61 * rnd(),
        0.36,
        46,
      )
      clump(
        side * (1.4 + 4.43 * rnd()),
        4 + 3.1 * rnd(),
        0.5 + 0.64 * rnd(),
        0.42,
        26,
      )
    }
  }
  for (let j = 0; j < 130; j++)
    clump((rnd() - 0.5) * 22, 27.5 + rnd() * 8, 0.5 + rnd() * 0.55, 0.56, 33)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.setAttribute('tip', new T.Float32BufferAttribute(sway, 1))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const cover = mesh(
    p,
    geo,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    0,
    0,
    0,
  )
  cover.castShadow = false
  const breeze = { value: new T.Vector3() },
    rustle = { value: new T.Vector2() }
  cover.material.onBeforeCompile = (shader) => {
    shader.uniforms.hillWind = breeze
    shader.uniforms.hillRustle = rustle
    shader.vertexShader =
      'attribute float tip; uniform vec3 hillWind; uniform vec2 hillRustle;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec2 d = position.xz - hillRustle;
        float r = length(d);
        float phase = dot(position.xz,vec2(1.26,.63)) + hillWind.z*2.9;
        transformed.xz += tip*(
          hillWind.xy*(.116+.064*sin(phase)+.045*sin(.7*phase+.4*hillWind.z))
          + (d/max(.08,r))*(1.-smoothstep(.1,1.,r))*(.5+.1*cos(phase*3.))
        );`,
      )
  }
  const rocks = group(p)
  for (let i = 0; i < 97; i++) {
    const z = i < 75 ? 28.4 + rnd() * 8.5 : 16 + rnd() * 2
    const q = clearing((rnd() - 0.5) * 23, z)
    const r = 0.046 + rnd() ** 3 * (i < 75 ? 0.72 : 0.3)
    const stone = ball(
      rocks,
      [0x666356, 0x615f55, 0x90897a, 0x6b6957, 0x7e7b5c][i % 5],
      q.x,
      ground(q.x, q.z) - r * 0.16,
      q.z,
      r,
      0.84 * r,
      0.75 * r,
      true,
    )
    stone.rotation.set(rnd(), rnd() * PI, rnd())
  }
  bake(rocks)
  return (time, wind, animal) => {
    const yaw = huntSite.yaw,
      c = cos(yaw),
      s = sin(yaw)
    breeze.value.set(
      c * wind.side - s * wind.out,
      -s * wind.side - c * wind.out,
      time,
    )
    const spot = clearing(animal.side, animal.depth)
    rustle.value.set(spot.x, spot.z)
  }
}

// A pair of copper pheasants flushes from the same clump as the boar.
// Keep the wings and long barred tail articulated, even in the wide view.
function bird(p) {
  const root = group(p)
  ball(root, 0x6f4127, 0, 0, 0, 0.183, 0.086, 0.079, true)
  ball(root, 0x42261a, 0.121, 0.035, 0, 0.084, 0.076, 0.056, true)
  ball(root, 0x7b3a21, 0.174, 0.074, 0, 0.055, 0.053, 0.043, true)
  ball(root, 0xdebea0, 0.224, 0.076, 0, 0.036, 0.017, 0.014)
  for (const s of [-1, 1]) {
    ball(root, 0xa42f17, 0.193, 0.077, s * 0.034, 0.023, 0.022, 0.013)
    ball(root, 0x1a1918, 0.197, 0.082, s * 0.044, 0.009)
  }
  const tail = group(root, -0.117)
  for (let j = 0; j < 11; j++)
    ball(
      tail,
      j % 2 === 0 ? 0x975638 : 0x3d2c24,
      -j * 0.044,
      0.006 - j * 0.001,
      0,
      0.031,
      0.019,
      0.048 - j * 0.002,
    )
  bake(root)
  const wings = [-1, 1].map((s) => {
    const wing = group(root, 0.031, 0.009, s * 0.061)
    for (let k = 0; k < 9; k++) {
      const tip = -0.107 + 0.028 * k,
        l = 0.242 + 0.085 * sin(k * 0.35)
      line(
        wing,
        k % 2 ? 0x835333 : 0x72432c,
        [tip, 0, 0],
        [tip - 0.081, 0, s * l],
        0.021,
      )
      line(
        wing,
        0xd7c8a5,
        [tip - 0.071, 0, s * l * 0.7],
        [tip - 0.081, 0, s * l * 0.77],
        0.021,
      )
      line(
        wing,
        0x372a22,
        [tip - 0.084, 0, s * l * 0.79],
        [tip - 0.111, 0, s * l],
        0.019,
      )
    }
    bake(wing)
    return wing
  })
  return { root, wings, shade: shadow(p, 0.59, 0.25) }
}
export function createBirds(p) {
  const birds = [bird(p), bird(p)]
  return (time, direction, depth) => {
    for (let i = 0; i < 2; i++) {
      const { root, wings, shade } = birds[i]
      const u = time - entryTime + 1.68 - 0.29 * i
      shade.visible = u >= 0 && u < 0.33
      root.visible = u >= 0 && u < 3.83
      if (!root.visible) continue
      const side = direction * (-7.52 + 6.62 * u - 0.31 * i)
      const spot = clearing(side, depth - 4.25 - 2.1 * i + u * (i + 1) * 1.64)
      const height = ground(spot.x, spot.z)
      root.position.set(
        spot.x,
        height + 0.34 + 2.3 * u + 0.114 * sin(9 * u),
        spot.z,
      )
      shade.position.set(spot.x, height + 0.034, spot.z)
      root.rotation.y =
        huntSite.yaw + (direction < 0 ? PI : 0) + direction * 0.35
      root.rotation.z = 0.34 + 0.25 * (1 - ease(u))
      wings[0].rotation.x = sin(u * 24) * 1.3
      wings[1].rotation.x = -wings[0].rotation.x
    }
  }
}
