import { T, mesh, ball, group, bake } from './engine.js'
import {
  portraits as locals,
  levels,
  heads as profiles,
  earStudies as ears,
} from './headProfile.js'
import {
  schoolPortrait,
  schoolEar,
  schoolHead,
  summerLight,
} from './schoolPortrait.js'
import schoolRelief from './data/schoolRelief.json'
import { attachPonytail } from './ponytail.js'
import { bobs } from './headResidents.js'
import originalRelief from './data/relief.json'
import residentRelief from './data/residentRelief.json'

const student = locals.length
const portraits = [...locals, schoolPortrait]
const heads = [...profiles, schoolHead]
const earStudies = [...ears, schoolEar]
const relief = originalRelief.concat(residentRelief, [schoolRelief])

const cache = new Map()
const poses = new WeakMap()
const maps = {}
const { cos, sin, PI, abs, min, max } = Math
const tau = 2 * PI

function ease(a, b, x) {
  const d = max(0, min(1, (x - a) / (b - a)))
  return d * d * (3 - 2 * d)
}

// The landmark fit has sub-millimetre ripples that catch the sun across the
// nose and chin. Filter the depth grid, keeping all texture detail intact.
// Mirror at the bridge so the two halves meet with a horizontal tangent.
function smoothRelief(samples) {
  const kernel = [1, 4, 6, 4, 1]
  const horizontal = samples.map((_, k) => {
    const x = k % 21
    let sum = 0
    for (let i = -2; i <= 2; i++)
      sum += kernel[i + 2] * samples[k - x + min(20, abs(x + i))]
    return sum / 16
  })
  return horizontal.map((_, k) => {
    const y = Math.floor(k / 21)
    let sum = 0
    for (let i = -2; i <= 2; i++)
      sum += kernel[i + 2] * horizontal[min(50, max(0, y + i)) * 21 + (k % 21)]
    return sum / 16
  })
}

// The profile stations get closer together at the jaw. Interpolate at their
// measured heights to remove steps between cheek and ear without shifting
// the hairline or the chin.
function smoothCheeks(width) {
  return width.map((w, i) => {
    const t = levels[i]
    if (t <= 0.26 || t >= 0.94) return w
    const chord = (r) => {
      const f = (t - levels[i - r]) / (levels[i + r] - levels[i - r])
      return width[i - r] * (1 - f) + width[i + r] * f
    }
    const offset = (chord(1) - w) * 0.5 + (chord(2) - w) * 0.125
    return w + offset * ease(0.26, 0.53, t) * (1 - ease(0.87, 0.94, t))
  })
}

function depth(table, x, t) {
  const a = min(19.999, x / 0.016),
    b = min(49.999, max(0, (t - 0.3) / 0.014))
  const i = Math.floor(a),
    j = Math.floor(b)
  const c = (a, b, c, d, t) =>
    b +
    0.5 *
      t *
      (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  const row = (v) => {
    const k = min(50, max(0, v)) * 21 + i
    return c(
      table[k + (i ? -1 : 1)],
      table[k],
      table[k + 1],
      table[k + (i < 19 ? 2 : 1)],
      a - i,
    )
  }
  return c(row(j - 1), row(j), row(j + 1), row(j + 2), b - j) / 640 - 0.57
}

function curve(values, i, t) {
  const a = values[max(0, i - 1)],
    b = values[i],
    c = values[i + 1],
    d = values[min(i + 2, values.length - 1)]
  return (
    b +
    (c - a) * 0.5 * t +
    t *
      t *
      (a - 2.5 * b + 2 * c - 0.5 * d + t * (1.5 * (b - c) + 0.5 * (d - a)))
  )
}

// Both levels of detail use the same 478-landmark facial surface.
function build(id, near, table, width) {
  const [, cx, top, bottom, pTop, pBottom, ear, back, w, h, collar = 0.988] =
    portraits[id]
  const fh = bottom - top,
    ph = pBottom - pTop
  const [, front, rear] = heads[id]
  const N = near ? 96 : 24
  const nape = [
    [321, 22, 553],
    [942, 14, 549],
    [314, 648, 522],
    [938, 643, 538],
  ][id - 4]
  const position = [],
    uv = [],
    flank = [],
    surface = [],
    indices = []
  function vertex(x, y, z, u, v, sideX, sideY, k, fx = 0, fy = 0, face = 0) {
    position.push(x, -y, z)
    uv.push(u / w, 1 - v / h)
    flank.push(sideX / w, 1 - sideY / h, k)
    surface.push(fx, fy, face)
  }
  let n = 0
  function ring(i, f) {
    // A rounded apex avoids a pointed crown on the cropped and bald heads.
    const crown = i === 0 && id >= originalRelief.length
    const t = levels[i] + (levels[i + 1] - levels[i]) * (crown ? f * f : f)
    const sample = (v) => (crown ? v[0] + (v[1] - v[0]) * f : curve(v, i, f))
    const rw = max(0.0001, sample(width) / fh)
    const a = (sample(front) - ear) / ph,
      b = (sample(rear) - ear) / ph
    const rearUv = id === 8 ? back + 5 : back
    // Shape the temples and sides of the jaw independently from the tip
    // of the nose. A cross-section continuing the nose around the whole
    // head would make horizontal ridges on the cheeks.
    const rim = (k) => {
      let sum = 0
      for (let q = -3; q <= 3; q++)
        sum += front[max(0, min(levels.length - 1, k + q))] * (4 - abs(q))
      return (sum / 16 - ear) / ph
    }
    const temples =
      a +
      (0.39 * (rim(i) * (1 - f) + rim(i + 1) * f - a) +
        0.61 * (depth(table, 0.135, t) - a)) *
        ease(0.25, 0.46, t) *
        (1 - ease(0.81, 0.99, t))
    for (let j = 0; j < N; j++) {
      const u = (tau * j) / N,
        c = cos(u),
        s = sin(u),
        side = abs(s)
      let x = s * rw,
        z =
          c > 0
            ? (temples + b - (b - temples) * c) * 0.5
            : (a + b - (b - a) * c) * 0.5
      if (c <= 0) z += (temples - a) * 0.5 * (1 - c * c) ** 2
      if (c > 0 && t > 0.27 && t < 0.998) {
        const weight =
          ease(0.274, 0.422, t) *
          (1 - ease(0.888, 0.994, t)) *
          (1 - ease(0.61, 0.988, side)) *
          (1 - ease(0.213, 0.321, abs(x)))
        const ridge = depth(table, abs(x), t)
        z += weight * (ridge - z)
      }
      // Project the two portraits onto the same surface. Switch UV islands
      // exactly under the pure profile sample so no atlas seams are visible.
      let k =
        c >= 0
          ? id === 6
            ? ease(0.655, 0.937, side)
            : ease(0.58, 0.936, side)
          : ease(0.37, 0.887, side)
      // Avoid duplicating the cheek mole where the two projections meet.
      if (id === 17 && c > 0)
        k *=
          1 -
          (1 - ease(0.68, 0.89, side)) *
            (1 - ease(0.037, 0.094, abs(t - 0.697)))
      let d = (z - a) / (b - a || 1)
      const margin =
        0.038 + 0.12 * ease(0.82, 1, t) + 0.14 * (1 - ease(0, 0.13, t))
      d = min(1 - margin, max(margin, d))
      let sideX = ear + ph * (a + (b - a) * d)
      let sideY = pTop + ph * min(0.977, max(t, 0.013))
      const frontX = c < 0 && back ? rearUv + x * fh * 0.93 : cx - x * fh
      let v = top + fh * min(c < 0 ? collar : 0.988, max(t, 0.012)),
        u1 = frontX

      if (id === student && c < 0) {
        // The ponytail in the rear reference hangs across the nape. Use
        // the hair at its sides here and let a separate mesh carry the tail.
        // Continue the swept hair towards the knot without sampling
        // the printed elastic or a second copy of the hanging pony.
        const under = ease(0.27, 0.353, t)
        const q = abs(x)
        if (t < 0.329) {
          k += (1 - k) * ease(0.232, 0.309, t)
          v -=
            ease(0.19, 0.29, t) * max(0, v - 163) * (1 - ease(0.14, 0.205, q))
        } else {
          const lift = ease(0.329, 0.735, t)
          u1 = rearUv + x * fh * (0.72 + 0.22 * lift)
          v = 162 - lift * (127 - min(77, 820 * q * q)) + 76 * x * x
          k = 1 - ease(0.343, 0.405, t) * (1 - ease(0.47, 0.857, side))
        }
        const knot =
          ease(0.202, 0.27, t) *
          (1 - ease(0.381, 0.426, t)) *
          (1 - ease(0.355, 0.847, side))
        sideX += knot * (1312 - 115 * side - sideX)
        sideY += knot * (240 + 81 * side - sideY)
        // Blend into the same patch of skin as the flexible neck.
        const boundary = 0.801 - side * 0.045 + 0.012 * sin(x * 44 + 0.83)
        const taper =
          ease(0.665, boundary, t) * under * (1 - ease(0.801, 0.919, side))
        const skinU = 1190 - 90 * ((Math.asin(min(q / 0.202, 1)) * 2) / PI)
        sideX += taper * (skinU - sideX)
        sideY += taper * (51 + 562 * t - sideY)
        // The pierced edge of the ear is a separate volume. Route the
        // sample behind it down past the lobe before wrapping the nape.
        const pastLobe = ease(0.61, 0.701, t) * (1 - ease(0.808, 0.966, side))
        sideY += pastLobe * max(0, 483 + 21 * (t - 0.7) - sideY)
        k = max(k, ease(boundary - 0.065, boundary + 0.06, t))
        // Round the occipital ridge over the tapering neck.
        if (t > 0.66)
          z +=
            ease(0.66, 0.775, t) *
            (1 - ease(0.79, 0.91, t)) *
            (1 - c * c) *
            0.009
        if (t > 0.9) {
          u1 = cx - x * fh
          v = top + fh * min(0.981, t)
          k = 1 - ease(0.912, 0.963, t)
        }
      }
      if (c < 0 && nape) {
        u1 = ((nape[0] + x * nape[2] * 0.91) * w) / 1254
        v = ((nape[1] + max(0.019, t) * nape[2]) * h) / 1254
      }
      vertex(x, t, z, u1, v, sideX, sideY, k, -x, t, c > 0 ? 1 - k : 0)
      if (n) {
        const r = (n - 1) * N + j,
          q = (n - 1) * N + ((j + 1) % N)
        indices.push(r, q, r + N, q, q + N, r + N)
      }
    }
    n++
  }
  for (let i = 0; i < levels.length - 1; i++) {
    let steps = !near ? 1 : i < 5 ? 3 : i < 21 ? 4 : 2
    if (i === 0 && id >= originalRelief.length) steps *= 2
    for (let j = 0; j < steps; j++) ring(i, j / steps)
  }
  ring(levels.length - 2, 1)
  // A second contour lets the bob hang behind the ears instead of tapering
  // into the jaw. It shares the head material, pose and level of detail.
  const bob = bobs[id]
  if (bob) {
    const segments = near ? 52 : 16
    const start = position.length / 3
    for (const [row, [t, r, leading, trailing]] of bob.rows.entries()) {
      for (let j = 0; j < segments; j++) {
        const u = (tau * j) / segments,
          c = cos(u),
          s = sin(u)
        const x = s * r * (1 + 0.009 * cos(12 * u - 3 * t))
        const lip = leading + 19 + 3 * sin(7 * u - 2 * t)
        const z = lip - c * (c > 0 ? 22 : trailing - lip)
        const wave =
          (0.0033 * sin(11 * u) + 0.0021 * cos(7 * u)) * ease(0.55, 0.94, t)
        const y = t + wave
        const offset =
          bob.u -
          c * 41 +
          0.2 * (z - lip) +
          4 * sin(5 * u) +
          8 * ease(0.52, 0.81, t)
        const sideX = z + (offset - z) * ease(0.37, 0.65, t)
        const sideY = pTop + min(0.945, y) * ph
        const k = ease(-0.76, -0.17, c) * (1 - ease(0.04, 0.84, c))
        vertex(
          x / fh,
          y,
          (z - ear) / ph,
          back + x * (0.94 - 0.08 * c),
          top + min(y, 0.927) * fh,
          sideX,
          sideY,
          k,
        )
        if (row) {
          const a = start + (row - 1) * segments + j
          const b = start + (row - 1) * segments + ((j + 1) % segments)
          indices.push(a, b, a + segments, b, b + segments, a + segments)
        }
      }
    }
  }
  // Pinnae. A rolled helix, shallow bowl, tapered lobe, and thicker root.
  if (earStudies[id]) {
    const [u, v, dx, dy, rootWidth = width[12]] = earStudies[id]
    const earY = (v - pTop) / ph,
      earZ = (u - ear) / ph
    const radius = rootWidth / fh - 0.018
    const segments = near ? 28 : 10
    const folds = near
      ? [0.0002, 0.31, 0.51, 0.675, 0.815, 0.921, 1, 1.025, 0.94, 0.52, 0.0002]
      : [0.0002, 0.77, 1, 0.0002]
    const heights = near
      ? [
          0.027, 0.029, 0.042, 0.035, 0.055, 0.051, 0.036, 0.014, -0.02, -0.049,
          -0.066,
        ]
      : [0.035, 0.054, 0.026, -0.04]
    for (const k of [-1, 1]) {
      const start = position.length / 3
      for (const [row, r] of folds.entries()) {
        for (let i = 0; i < segments; i++) {
          const a = (tau * i) / segments,
            py = r * sin(a),
            pz = r * cos(a) * (0.91 - 0.2 * py)
          const z = (pz - 0.224 * py) * dx * 0.49,
            y = py * dy * 0.45
          const x =
            k *
            (radius +
              heights[row] * 0.86 +
              (id === student ? 0.029 : 0.035) * pz -
              0.012 * py -
              0.019 * py * py)
          const root = max(0, (0.025 - heights[row]) / 0.1)
          const u1 =
              id === student
                ? u +
                  z * (1 - 0.17 * max(0, pz)) * (1 - min(1, root * 2) * 0.39) +
                  root * (0.037 - pz * 0.32) * dx
                : u + z * 0.81 + root * (0.04 - pz * 0.66) * dx,
            v1 = v + y * (id === student ? 0.927 : 0.896)
          vertex(
            x,
            earY + y / ph,
            earZ +
              z / ph +
              (id === student
                ? max(0, heights[row] - 0.018) * 0.087
                : 0.65 * heights[row] - 0.013),
            u1,
            v1,
            u1,
            v1,
            0,
            0,
            id === student ? earY + y / ph : 0,
          )
          if (row) {
            const m = start + (row - 1) * segments + i,
              l = start + (row - 1) * segments + ((i + 1) % segments)
            if (k > 0)
              indices.push(m, m + segments, l, l, m + segments, l + segments)
            else indices.push(m, l, m + segments, l, l + segments, m + segments)
          }
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  for (const [name, data, size] of [
    ['position', position, 3],
    ['uv', uv, 2],
    ['flank', flank, 3],
    ['detail', surface, 3],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(data, size))
  if (id === student) geo.userData.sides = N
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// Use the original iris and lash textures. Move the lids in the portrait's
// own coordinates so blinking is consistent from oblique camera angles.
const fragment = `
  vec2 sampleAt=vMapUv;
  float lashes=0., mouth=0., glint=0.;
  if (vDetail.z > .005) {
    vec2 p=vDetail.xy;
    vec2 eye=p-(p.x<0.? pupils.xy : pupils.zw);
    float wide = 1.-smoothstep(.036,.068,abs(eye.x));
    float mask=wide*(1.-smoothstep(.021,.033,abs(eye.y)));
    float lightSpot = 1.-smoothstep(.001,.0047,length(eye+vec2(.004)));
    glint=lightSpot*vDetail.z*(1.-pose.x);
    if (mask>0. && pose.x>0.) {
      float lid = (.008+.005*cos(eye.x*37.))*pose.x;
      float edge=mix(-.022,lid,pose.x);
      float block=(1.-smoothstep(edge-.003,edge+.003,eye.y))*mask;
      sampleAt.y+=sheet.y*.033*block*pose.x;
      lashes=wide*pose.x*(1.-smoothstep(.0009,.004,abs(eye.y-edge)))*vDetail.z;
    }
    vec2 lips=p-lip.xy;
    float width=1.-smoothstep(.025,lip.z,abs(lips.x));
    float opening=.011*width*pose.y;
    float move=1.-smoothstep(.021,.066,abs(lips.y));
    sampleAt.y+=sheet.y*opening*sign(lips.y)*move;
    mouth=(1.-smoothstep(.0,.004,abs(lips.y)-opening))*width*pose.y*vDetail.z;
  }
  vec4 sideSample=texture2D(map,vFlank.xy);
  vec4 frontSample=texture2D(map,sampleAt);
  if (useNape && vDetail.z<=0. && vDetail.y>0. && vFlank.z<1.)frontSample=texture2D(nape,sampleAt);
  vec4 texel=mix(frontSample,sideSample,vFlank.z);
  texel.rgb *= (1.-.66*lashes)*(1.-.84*mouth);
  texel.rgb += vec3(.42,.44,.43)*glint;
  diffuseColor *= texel;
`
const softSkin = summerLight(
  'smoothstep(.029,.17,texel.r) * smoothstep(.24,.46,vDetail.y)',
)
function makeSkin(id, pose) {
  const [name, , , b, , , , , w, h] = portraits[id]
  const m = new T.MeshPhongMaterial({
    map: maps[name],
    specular: 0x100e0d,
    shininess: 26,
  })
  if (id === student) m.customProgramCacheKey = () => 'school-portrait'
  const measures = relief[id][0].map((x) => x / 1000)
  const height = b - portraits[id][2]
  m.onBeforeCompile = (s) => {
    s.uniforms.pose = { value: pose }
    s.uniforms.useNape = { value: !portraits[id][7] }
    s.uniforms.nape = { value: maps.nape }
    s.uniforms.sheet = { value: new T.Vector2(height / w, height / h) }
    s.uniforms.pupils = { value: new T.Vector4(...measures) }
    s.uniforms.lip = { value: new T.Vector3(...measures.slice(4)) }
    s.vertexShader =
      'attribute vec3 flank, detail; varying vec3 vFlank,vDetail; uniform vec2 pose;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vFlank=flank;
        vDetail=detail;
        float jaw=smoothstep(.785,.874,detail.y)*detail.z*pose.y;
        transformed.y-=.016*jaw;
        transformed.z+=.005*jaw;
      `,
      )
    s.fragmentShader =
      'uniform sampler2D nape; uniform bool useNape; varying vec3 vFlank,vDetail; uniform vec4 pupils; uniform vec3 lip; uniform vec2 pose,sheet;\n' +
      s.fragmentShader.replace('#include <map_fragment>', fragment)
    if (id === student)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <lights_fragment_end>',
        softSkin,
      )
  }
  return m
}

function hair(p, id) {
  const [name, , , , , , , , w, h] = portraits[id]
  const [x, y, rx, ry, z, r, b] =
    id === 8
      ? [1290, 205, 48, 44, 49, 18, 64]
      : id === 2
        ? [1052, 491, 59, 49, 20, 10.5, 49]
        : id === 15
          ? [1046, 268, 54, 43, 21.7, 9.05, 15.1]
          : [850, 1683, 31, 54, 23.2, 7.98, 18]
  const mat = new T.MeshPhongMaterial({
    map: id === 7 ? maps.nape : maps[name],
    shininess: 14,
    specular: 0x151414,
  })
  const geo = new T.SphereGeometry(1, 32, 24)
  const { position: v, uv } = geo.attributes
  for (let i = 0; i < v.count; i++) {
    const a = v.getX(i),
      c = v.getY(i),
      d = v.getZ(i)
    const twist = Math.atan2(c, a) * 7 + 3 * d
    const rumple = 1 + 0.027 * sin(twist) * (1 - d * d)
    v.setXYZ(i, a * rumple, c * rumple, d)
    const into = a * (1 + 0.32 * (1 - a * a)) + 0.068 * d
    if (id === 7)
      uv.setXY(i, (937 + into * 61) / 1254, 1 - (1074 - c * 108) / 1254)
    else uv.setXY(i, (x + into * rx) / w, 1 - (y - c * ry) / h)
  }
  geo.computeVertexNormals()
  const bun = mesh(p, geo, mat, 0, b, z, r, id === 7 ? 14 : r * 0.912, r * 0.81)
  bun.rotation.x = id === 7 ? -0.319 : 0.08
  if (id === 7) ball(p, 0x201f20, 0, b + 6, z - 4, 6.1, 6, 6, true)
}

// Navy summer uniform. The crown, band and lacquered visor follow the
// head rather than being printed over the forehead.
function cap(p) {
  const g = group(p, 0, -0.62, 0)
  g.scale.set(1.058, 1, 1.047)
  function band(rows, color) {
    const geo = new T.LatheGeometry(
      rows.map(([x, y]) => new T.Vector2(x, y)),
      48,
    )
    const { position: q } = geo.attributes
    for (let i = 0; i < q.count; i++) {
      const z = q.getZ(i),
        y = q.getY(i)
      q.setXYZ(
        i,
        q.getX(i),
        y - 0.11 * z - 0.006 * z * abs(z) * ease(46, 58, y),
        1.167 * z - 1.45,
      )
    }
    geo.computeVertexNormals()
    mesh(g, geo, color, 0, 0, 0)
  }
  band(
    [
      [0, 34],
      [20, 34.8],
      [20.6, 42],
      [24.83, 49],
      [25.06, 50],
      [23.9, 52],
      [17.2, 55.7],
      [9.4, 57.7],
      [0, 58.6],
    ],
    0x24334b,
  )
  band(
    [
      [19.96, 34.7],
      [20.53, 34.9],
      [20.94, 41.6],
      [20.6, 42],
    ],
    0x141a26,
  )
  band(
    [
      [20.5, 36.94],
      [20.87, 37.3],
      [20.87, 37.9],
      [20.5, 38.33],
    ],
    0x605d55,
  )
  band(
    [
      [24.78, 49],
      [25.15, 49.52],
      [25.12, 50.18],
      [25, 50.44],
    ],
    0x111e34,
  )
  const visor = new T.SphereGeometry(1, 48, 14)
  const { position: v } = visor.attributes
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      z = v.getZ(i)
    v.setXYZ(
      i,
      20.58 * x,
      38.37 + v.getY(i) * 0.889 - 2.64 * x * x + z * 2.4,
      z * 14.1 - 20.6,
    )
  }
  visor.computeVertexNormals()
  mesh(
    g,
    visor,
    new T.MeshPhongMaterial({
      color: 0x11131a,
      shininess: 73,
      specular: 0x61616a,
    }),
    0,
    0,
    0,
  )
  const badge = group(g, 0, 46.1, -28.65)
  badge.rotation.x = -0.55
  for (let j = 0; j < 12; j++) {
    const theta = (tau * j) / 12
    ball(
      badge,
      0xe9c47b,
      1.86 * sin(theta),
      1.86 * cos(theta),
      0,
      0.55,
      1.47,
      0.71,
      true,
    ).rotation.z = -theta
  }
  ball(badge, 0x9c743c, 0, 0, -0.32, 1.82, 1.82, 0.72, true)
  ball(badge, 0xebc779, 0, 0, -0.9, 1.16, 1.16, 0.66, true)
  for (let s of [-1, 1])
    ball(g, 0xd2ac5d, s * 20.3, 39.5, -6, 0.961, 1.14, 1.14, true)
  bake(g)
}

// All close-ups share the town's portrait atlases. Track the original
// request so the episode can also wait for cast members new to this page.
const portraitsLoading = new Map()
function requestPortrait(name) {
  if (!portraitsLoading.has(name)) {
    const ready = new Promise((resolve) => {
      const map = new T.TextureLoader().load(
        './' + name + '.webp',
        resolve,
        undefined,
        () => resolve(null),
      )
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      maps[name] = map
    })
    portraitsLoading.set(name, ready)
  }
  return portraitsLoading.get(name)
}

export function studentPortrait() {
  return requestPortrait(schoolPortrait[0])
}

export function portraitsReady() {
  return Promise.all(portraitsLoading.values())
}

let serial = 0
export function mountHead(head, id, rider = false) {
  const name = portraits[id][0]
  requestPortrait('nape')
  requestPortrait(name)
  const haru = id === 8 || id === student
  const lod = new T.LOD()
  head.add(lod)
  lod.name = 'portrait'
  lod.position.set(0, haru ? 112 : 57, haru ? -2 : 0)
  lod.scale.setScalar(haru ? 100 : 55)
  const pose = new T.Vector2()
  poses.set(head, { pose, offset: serial++ * 1.137 })
  const mat = makeSkin(id, pose)
  if (!cache.has(id)) {
    const table = smoothRelief(relief[id][1])
    const width = smoothCheeks(heads[id][0])
    cache.set(id, [
      build(id, true, table, width),
      build(id, false, table, width),
    ])
  }
  cache.get(id).forEach((geo, i) => {
    const o = new T.Mesh(geo, mat)
    o.castShadow = o.receiveShadow = true
    lod.addLevel(o, i ? 5 : 0, 0.08)
  })
  if (!rider && [8, 2, 7, 15].includes(id)) hair(head, id)
  if (id === student)
    poses.get(head).hair = attachPonytail(head, maps[name], cache.get(id)[0])
  if (id === 1) cap(head)
  return relief[id][0]
}

// The head pivot belongs to the player. Hand-held props and a chosen
// hairpin remain attached while the portrait and its expression change.
export function fitStudentHead(head) {
  const present = poses.get(head)
  const features = head.children.filter((o) => o.isLOD || o.isMesh)
  const variant = group(head)
  mountHead(variant, student)
  const past = poses.get(variant)
  return (young) => {
    for (const o of features) o.visible = !young
    variant.visible = young
    poses.set(head, young ? past : present)
  }
}

export function express(head, t, talking = false) {
  const state = poses.get(head)
  if (!state) return
  state.hair?.(head, t)
  const u = t + state.offset
  const phase = u % 8.61
  const d = min(abs(phase - 2.716), abs(phase - 6.32), abs(phase - 6.59))
  state.pose.set(
    1 - ease(0.016, 0.102, d),
    talking
      ? (0.5 + 0.5 * sin(18.2 * u + 0.86 * sin(7.2 * u))) *
          (0.69 + 0.3 * cos(8.9 * u)) *
          ease(-0.8, -0.1, sin(3.6 * u))
      : 0,
  )
}

export function openMouth(head, amount) {
  const state = poses.get(head)
  if (state) state.pose.y = max(0, min(1, amount))
}
