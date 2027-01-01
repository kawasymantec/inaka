import * as T from 'three'
import {
  batch,
  part,
  sequence,
  surface,
  tau,
  front,
  clamp,
} from './kilnStudio.js'
import { sections, northWall } from './kilnSpace.js'

const { sin, cos, abs, min } = Math
const rust = 0x6f4930
const white = 0xfff9f0

function gallery(b, from, to) {
  const positions = [],
    uv = [],
    indices = [],
    shade = []
  const floor = [],
    groundUV = [],
    groundI = [],
    mud = []
  const sides = 34,
    n = 36,
    random = b.rng
  let row = 0,
    travel = 0
  const direction = to > from ? 1 : -1
  for (let j = from; j !== to; j += direction) {
    const [za, wa, ha] = sections[j],
      [zb, wb, hb] = sections[j + direction]
    const span = Math.hypot(zb - za, wb - wa)
    const count = Math.ceil(span / 0.67)
    for (let i = 0; i <= (j + direction === to ? count : count - 1); i++) {
      const t = i / count
      const z = za + (zb - za) * t
      const w = wa + (wb - wa) * t,
        h = ha + (hb - ha) * t
      const u = travel + t * span
      const jitter =
        i === count || !i ? sequence(Math.round(791 * z + 1e5)) : random
      for (let k = 0; k <= sides; k++) {
        // Piecewise slopes establish head height even next to the shoring.
        const edge = k < 5 || k > sides - 5
        const a = ((k - 5) / (sides - 10)) * Math.PI
        const taper = clamp((Math.min(k, sides - k) - 4) * 0.42)
        const crack = sin(z * 1.73 + k * 0.42) + 0.79 * cos(z * 3.34 - k * 0.45)
        const noise = jitter()
        let x = -cos(edge ? (k < 5 ? 0 : Math.PI) : a)
        const y = edge
          ? -0.5 + Math.min(k, sides - k) * 0.586
          : 2.43 + (h - 2.43) * Math.pow(sin(a), 0.82)
        const power = (0.18 + 0.32 * taper) * Math.min(1, w * 0.41)
        const extent = w + 0.21 + power * (0.37 * crack + 0.96 * noise)
        x = x * extent + (jitter() - 0.5) * taper * 0.75
        const Y =
          y +
          taper * (noise - 0.54) * 1.13 +
          sin(0.67 * z + 2 * a) * taper * 0.37
        const Z = z + (random() - 0.5) * min(1, i, t * count, count - i) * 0.44
        positions.push(x, Y, Z)
        uv.push(u / 3.47, (k * 0.62 + sin(k * 0.67 + u * 2) * 0.15) / 3.15)
        shade.push(
          (0.3 + 0.69 * clamp(y + 0.1)) *
            (0.62 + 0.33 * noise + 0.24 * crack) *
            (0.74 + 0.3 * random()),
        )
        if (k && row) {
          const q = row * (sides + 1) + k
          indices.push(
            q - sides - 2,
            q - sides - 1,
            q - 1,
            q - sides - 1,
            q,
            q - 1,
          )
        }
      }
      for (let k = 0; k <= n; k++) {
        const x = ((k / n) * 2 - 1) * (w + 1.42)
        floor.push(
          x,
          -0.006 + 0.023 * (jitter() - 0.5) - 0.024 * clamp(abs(x / w) - 0.91),
          z,
        )
        groundUV.push(
          (x + 0.16 * sin(z * 0.93 + x * 0.86)) / 3.72,
          (z + 0.16 * cos(x * 0.62 - z * 0.58)) / 3.72,
        )
        const path = clamp((w - abs(x)) * 0.61)
        let wear = 1
        if (z > 10 && z < 43)
          wear += 0.36 * clamp(1.6 - abs(x + 0.21 * Math.sin(z * 0.84)))
        if (z < northWall - 1.6) wear *= 0.62 + 0.38 * clamp(2 - abs(x))
        mud.push(
          wear *
            (0.39 + 0.43 * random() + 0.16 * sin(z + 3 * x)) *
            (0.32 + 0.68 * path),
        )
        if (k && row) {
          const q = row * (n + 1) + k
          groundI.push(q - n - 2, q - 1, q - n - 1, q - n - 1, q - 1, q)
        }
      }
      row++
    }
    travel += span
  }
  b.add(
    surface(positions, uv, indices, shade),
    'stone',
    0xdee3f9,
    0,
    0,
    0,
    1,
    1,
    1,
    null,
    null,
    1.6,
  )
  b.add(
    surface(floor, groundUV, groundI, mud),
    'stone',
    0xfff8ef,
    0,
    0,
    0,
    1,
    1,
    1,
    null,
    null,
    3.8,
  )
}

function rubble(b, z0, z1, x, side, depth, amount = 28) {
  for (let j = 0; j < amount; j++) {
    const size = 0.042 + b.rng() ** 2 * depth * 0.51
    const z = z0 + (z1 - z0) * b.rng()
    b.stone(
      'dust',
      0xc3c4c4,
      x - side * depth * b.rng(),
      0.23 * size,
      z,
      size,
      size * 0.72,
      size * (0.57 + 0.71 * b.rng()),
      [b.rng(), b.rng() * 3, b.rng() * 0.8],
      1.4,
      j % 7 === 0,
    )
  }
}
function braces(b, z, x, h, lean = 0, broken = false) {
  for (const s of [-1, 1]) {
    const top = s * (x - 0.07) + lean
    const xb = s * (x + 0.057)
    b.stone(
      'wet',
      0xbeb9ad,
      xb,
      0.094,
      z,
      0.31,
      0.24,
      0.34,
      [0.06, b.rng(), 0],
      1.46,
      true,
    )
    b.beam('wood', white, [xb, 0.06, z], [top, h + 0.25, z], 0.264, 0.289, 1.43)
    b.beam(
      'wood',
      0xc9bfab,
      [top, h - 0.95, z],
      [top - s * 1.04, h - 0.075, z],
      0.18,
      0.22,
      1.72,
    )
    for (const y of [0.29, h - 0.49, h + 0.08]) {
      const tx = xb + ((top - xb) * y) / h
      b.box('metal', 0x41362d, tx, y, z, 0.295, 0.06, 0.314, [
        0,
        0,
        -lean * 0.28,
      ])
      b.disk('metal', rust, tx, y, z + 0.162, 0.021, 0.026, front, 7)
    }
    for (let j = 0; j < 5; j++) {
      const y = h - 0.265 + j * 0.037
      b.box('plain', 0x9e865a, top, y, z, 0.296, 0.027, 0.315, [0.1, 0, 0.018])
    }
    b.rod(
      'wood',
      white,
      [top - s * 0.32, h - 0.42, z + 0.1],
      [top - s * 0.32, h - 0.42, z + 0.32],
      0.051,
      8,
      1.2,
    )
    if (broken) {
      const dx = top - s * (s < 0 ? 0.33 : 1.06)
      b.beam(
        'wood',
        0xe4c59b,
        [top, h + 0.07, z],
        [dx, h - 0.25, z],
        0.18,
        0.171,
      )
      for (let i = 0; i < 5; i++)
        b.beam(
          'wood',
          0xedcf9a,
          [dx + s * 0.3, h - 0.21, z - 0.11 + i * 0.07],
          [
            dx - s * b.rng() * 0.36,
            h - 0.37 - b.rng() * 0.32,
            z - 0.13 + i * 0.08,
          ],
          0.045,
          0.023,
        )
    }
  }
  if (!broken) {
    b.box(
      'wood',
      white,
      lean,
      h,
      z,
      2 * x + 0.6,
      0.28,
      0.319,
      [0, b.rng() * 0.025 - 0.012, lean * 0.18],
      1.52,
    )
    b.box(
      'wood',
      0xe5ce9b,
      lean,
      h + 0.21,
      z + 0.036,
      2 * x + 0.11,
      0.093,
      0.26,
      [0, 0, 0.027],
      1.39,
    )
  }
}

function rootVeil(b, z, x, h, count = 9) {
  for (let j = 0; j < count; j++) {
    let X = x + (b.rng() - 0.5) * 2.4,
      Z = z + (b.rng() - 0.5) * 1.5
    let y = h
    const length = 0.21 + b.rng() * 0.43
    for (let k = 0; k < 4; k++) {
      const tx = X + 0.17 * b.rng() - 0.115,
        tz = Z + 0.33 * b.rng() - 0.18
      b.rod(
        'plain',
        0x98775a,
        [X, y, Z],
        [tx, y - length, tz],
        0.034 - k * 0.009,
        5,
      )
      if (k === 2)
        b.rod(
          'plain',
          0x81634b,
          [X, y, Z],
          [X + 0.25 * b.rng(), y - length * 1.13, Z - 0.36],
          0.008,
          4,
        )
      X = tx
      Z = tz
      y -= length
    }
  }
}

function stones(b, lo, hi) {
  for (let j = lo; j < hi; j++) {
    const [z0, x0, h0] = sections[j],
      [z1, x1, h1] = sections[j + 1]
    const steps = Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 1.39)
    for (let k = 0; k < steps; k++)
      for (const s of [-1, 1]) {
        const f = (k + 0.33 + 0.33 * b.rng()) / steps
        const z = z0 + (z1 - z0) * f
        const w = x0 * (1 - f) + x1 * f
        const h = h0 * (1 - f) + h1 * f
        const y = b.rng() ** 2 * (h - 1.2)
        const d = 0.41 + b.rng() * 0.72
        const r = 0.21 + b.rng() * 0.4
        b.stone(
          'stone',
          0xebebea,
          s * (w + 0.79 * r),
          y,
          z,
          r,
          d,
          d * 0.69,
          [b.rng(), b.rng(), b.rng() - 0.5],
          1.27,
          k % 3 === 0,
        )
        const mouth = z >= northWall + 1 || w < 8
        if (mouth) rubble(b, z, z + 0.6, s * (w - 0.11), s, 0.51, 4)
      }
  }
}
export function carve(root, materials, lights) {
  const rooms = []
  for (const [name, lo, hi] of [
    ['納骨の間', 0, 1],
    ['裏窯', 4, 7],
    ['崩落地', 7, 10],
    ['轆轤場', 10, 13],
    ['入坑口', 13, 14],
  ]) {
    const p = part(root, name)
    rooms.push(p)
    const b = batch(p, materials, lights, 1623 + lo)
    gallery(b, lo, hi)
    stones(b, lo, hi)
    if (lo === 0) {
      b.box('stone', 0xd2dae5, 0, 2.36, -19.12, 10, 5.9, 0.96, undefined, 1.3)
      for (let j = 0; j < 44; j++)
        b.stone(
          'stone',
          white,
          b.rng() * 8 - 4,
          b.rng() * 3.66,
          -18.73,
          0.26 + b.rng() * 0.79,
          0.27 + b.rng() * 0.7,
          0.325,
          [b.rng(), b.rng(), b.rng()],
          1.51,
          true,
        )
      b.box('stone', white, 0, -0.145, -10.5, 3.78, 0.28, 1.83, undefined, 1.58)
    }
    if (lo === 4) {
      for (let i = 0; i < 21; i++) {
        const x = 6.38 + 2.3 * b.rng(),
          z = 8.36 + b.rng() * 1.56
        b.stone(
          'dust',
          0xf1f2fb,
          -x,
          0.23 + 2.51 * b.rng(),
          z,
          0.44 + b.rng(),
          0.76 + b.rng(),
          0.42 + b.rng(),
          [b.rng(), b.rng(), b.rng()],
          1.27,
          true,
        )
        b.stone(
          'wet',
          0xf1edec,
          x + 0.5,
          0.13 + 1.6 * b.rng(),
          z,
          0.38 + b.rng(),
          0.78 * b.rng(),
          0.49 + b.rng(),
          [b.rng(), b.rng(), b.rng()],
          1.2,
        )
      }
      rubble(b, 6.55, 8.26, -7.69, -1, 2.61, 49)
      rubble(b, 7.52, 9.13, 8.35, 1, 2.54, 38)
      for (const z of [-6.8, -2.5, 1.8, 6.1]) {
        braces(b, z, 9.12, 6.32)
        rootVeil(b, z, 4.1, 6.5, 4)
        rootVeil(b, z, -4.8, 6.5, 6)
      }
      for (const x of [-8.2, -6, -2.95, 3.92, 7.7])
        b.box(
          'wood',
          0xdfc497,
          x,
          6.65,
          0.44,
          0.33,
          0.31,
          20.5,
          [0.015, 0, 0.07],
          1.4,
        )
      for (const s of [-1, 1]) {
        b.beam(
          'wood',
          white,
          [s * 7.96, 1.1, 9],
          [s * 6.7, 4.3, 7.96],
          0.29,
          0.34,
        )
        b.beam(
          'wood',
          0xe2c69a,
          [s * 7.13, 0.35, 7.79],
          [s * 4.26, 6.44, 6.2],
          0.2,
          0.26,
        )
      }
    }
    if (lo === 7) {
      for (const [z, w, h, lean] of [
        [11.35, 2.52, 3.44, 0.12],
        [14.4, 2.03, 3.22, -0.32],
        [17.62, 2, 3.29, 0.114],
        [21.3, 2.26, 3.55, -0.1],
      ])
        braces(b, z, w, h, lean, z === 14.4)
      for (let i = 0; i < 11; i++) {
        const s = 0.35 + b.rng() * 0.43
        b.stone(
          'dust',
          0xffffff,
          2.13,
          0.19 + i * 0.13,
          14.57 + b.rng() * 0.56,
          s,
          0.7 * s,
          0.87 * s,
          [b.rng(), b.rng(), b.rng()],
          1.2,
          true,
        )
      }
      for (let j = 0; j < 7; j++) {
        const s = j % 2 ? 1 : -1
        b.beam(
          'wood',
          white,
          [2.27, 1.6 + b.rng() * 0.49, 14.71],
          [1.16 + b.rng() * 0.5, 0.06, 14.54 + s * (0.7 + b.rng())],
          0.1 + b.rng() * 0.063,
          0.102,
        )
      }
      rootVeil(b, 16.87, 0.35, 4.73, 7)
    }
    if (lo === 10) {
      for (const z of [24.17, 27.74, 30.94]) braces(b, z, 4.82, 4, 0.1)
      // A fallen lintel, beyond the working edge of the table.
      b.beam(
        'wood',
        0xd3c9b8,
        [4.86, 3.89, 24.22],
        [4.19, 0.12, 27.4],
        0.22,
        0.28,
      )
      for (const x of [-4.22, -2.7, -0.75, 1.33, 3.7])
        b.box(
          'wood',
          white,
          x,
          4.26,
          27.1,
          0.22,
          0.24,
          8.87,
          [0, 0, 0.059],
          1.4,
        )
      rootVeil(b, 25.96, 1.84, 4.36, 8)
    }
    if (lo === 13) {
      for (const [z, w, h, lean] of [
        [33.32, 2.09, 3.26, -0.04],
        [35.81, 2.03, 3.08, 0.32],
        [38.2, 2.05, 3.12, 0.045],
        [41.4, 2.09, 3.34, -0.12],
      ])
        braces(b, z, w, h, lean, z === 35.81)
      b.beam(
        'wood',
        0xc9b690,
        [-2.02, 3.13, 35.63],
        [-1.55, 0.14, 35.14],
        0.32,
        0.34,
      )
      rubble(b, 34.6, 36.12, -2.49, -1, 1.02, 47)
      b.box('stone', white, 0, 2.15, 44.92, 7, 4.87, 0.97, undefined, 1.7)
      for (let i = 0; i < 8; i++) {
        const x = (i - 3.5) * 0.687
        b.stone(
          'wet',
          white,
          x,
          0.06,
          43.63,
          0.31 + b.rng() * 0.48,
          0.18 + b.rng() * 0.62,
          0.44,
          [0, b.rng(), b.rng()],
          1.4,
        )
        b.stone(
          'wet',
          white,
          x,
          3.66,
          43.66,
          0.62,
          0.34 + b.rng() * 0.72,
          0.6,
          [0, b.rng(), b.rng()],
          1.38,
          true,
        )
      }
      rootVeil(b, 42.7, -0.15, 4.93)
    }
    // Mineral seams, small scree and loose roof chips. Preserve a clear
    // walking line in the middle of the passage.
    for (let i = 0; i < 144; i++) {
      const j = lo + Math.floor(b.rng() * (hi - lo))
      const [a, w] = sections[j],
        [d, v] = sections[j + 1]
      const t = b.rng(),
        z = a * (1 - t) + d * t
      const x =
        (i % 2 ? 1 : -1) *
        (w * (1 - t) + v * t) *
        (0.1 + 0.85 * b.rng() ** 0.63)
      const r = 0.006 + 0.096 * b.rng() ** 2
      b.stone(
        'dust',
        i % 3 ? 0xd9d5d1 : 0x969391,
        x,
        0.009,
        z,
        r,
        0.5 * r,
        r * (0.74 + 0.81 * b.rng()),
        [0, b.rng() * tau, b.rng() * 0.48],
        1.82,
      )
    }
    b.finish()
  }
  return rooms
}
// Entrance behind the falls. Vertical filaments bend independently around
// the lip; the pool at the bottom catches detached foam and droplets.
export function waterfall(root) {
  const geo = new T.PlaneGeometry(6.42, 4.74, 26, 6)
  const clock = { value: 0 }
  const curtain = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { clock },
      vertexShader: `
    uniform float clock;
    varying vec2 p;
    varying float wetFog;
    void main(){
      p=uv;
      vec3 q=position;
      q.z+=.083*sin(19.*uv.x+clock*1.3)+.133*cos(29.*uv.x-1.61*clock);
      vec4 eye=modelViewMatrix*vec4(q,1.);
      wetFog=exp(-.004096*eye.z*eye.z);
      gl_Position=projectionMatrix*eye;
    }`,
      fragmentShader: `
      uniform float clock;
      varying vec2 p;
    varying float wetFog;
      float sample1(vec2 q){
        vec3 v=fract(q.xyx*vec3(.223,.313,.195));
        v+=dot(v,v.zyx+27.7);
        return fract((v.x+v.y)*v.z);
      }
      float noise(vec2 x){
        vec2 t=floor(x),s=fract(x);
        s=s*s*(3.-2.*s);
        return mix(mix(sample1(t),sample1(t+vec2(1.,0.)),s.x),
                   mix(sample1(t+vec2(0.,1.)),sample1(t+vec2(1.,1.)),s.x),s.y);
      }
      void main(){
        vec2 q=p;
        q.x+=(.007*sin(q.y*4.+clock*1.47)+.006*cos(q.y*2.-clock*.75))*(1.2-q.y);
        float spread=noise(vec2(q.x*15.,q.y*.8+clock*.55));
        q.x+=(spread-.5)*.037;
        float veil=noise(vec2(q.x*113.,q.y*2.7+clock*3.4));
        float rain=noise(vec2(q.x*365.,q.y*7.3+clock*10.72));
        float power=.46*spread+.36*veil+.18*rain;
        float wet=smoothstep(.29,.721,power);
        float foam=1.-smoothstep(.06,.159+.17*power,q.y);
        float shade=smoothstep(.008,.27,q.x)*(1.-smoothstep(.72,1.,q.x));
        vec3 col=mix(vec3(.009,.028,.041),vec3(.228,.466,.51),wet);
        col+=vec3(.31,.437,.48)*(foam+smoothstep(.66,.86,power));
        col*=.218+.782*shade;
        gl_FragColor=vec4(mix(vec3(.0075,.017,.034),col,wetFog),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  curtain.position.set(0, 1.92, 43.964)
  curtain.rotation.y = Math.PI
  root.add(curtain)
  return (time) => {
    clock.value = time
  }
}
