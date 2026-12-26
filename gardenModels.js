// Individual summer stems, sepals and leaves for the near-field garden LOD.
// Each cell of the shared atlas covers a single leaf, floret or grass blade.
import { T, texture } from './engine.js'

const { sin, cos, PI, sqrt, min, max } = Math
const tau = 2 * PI
const V = (x, y, z) => new T.Vector3(x, y, z)
const radial = (a, r, h) => V(r * cos(a), h, r * sin(a))
const mix = (a, b, t) => a.clone().lerp(b, t)
const offset = (p, v, k) => p.clone().addScaledVector(v, k)
const turn = 2.39996323
function sequence(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
let atlas
export function gardenAtlas() {
  if (atlas) return atlas
  const rand = sequence(249)
  atlas = texture(512, 512, (a) => {
    // Saw-edged hydrangea leaf. Its two contoured faces meet on the midrib.
    a.save()
    const half = (t) =>
      112 * Math.pow(max(0, sin(t * PI)), 0.76) * (1.2 - 0.42 * t)
    a.beginPath()
    for (const side of [-1, 1])
      for (let j = 0; j <= 60; j++) {
        const t = side < 0 ? j / 60 : 1 - j / 60
        a.lineTo(128 + side * half(t) * (j % 2 ? 0.946 : 1), 250 - 244 * t)
      }
    a.closePath()
    a.clip()
    const wash = a.createLinearGradient(80, 239, 159, 16)
    wash.addColorStop(0, '#8f907c')
    wash.addColorStop(0.42, '#c3c8bc')
    wash.addColorStop(1, '#f8f7d9')
    a.fillStyle = wash
    a.fillRect(0, 0, 256, 256)
    function stroke(x, y, u, v, X, Y, w, c) {
      a.beginPath()
      a.moveTo(x, y)
      a.quadraticCurveTo(u, v, X, Y)
      a.lineWidth = w
      a.strokeStyle = c
      a.stroke()
    }
    for (const s of [-1, 1])
      for (let j = 0; j < 8; j++) {
        const t = 0.05 + j * 0.109,
          y = 250 - 244 * t,
          x = 128 + s * half(t + 0.07)
        stroke(128, y, x, y - 28, x, y - 65, 6, '#1e271528')
        stroke(128, y - 2, x, y - 30, x, y - 67, 2.4, '#e6f59b84')
        for (let k = 0; k < 6; k++) {
          const X = 128 + 0.167 * k * (x - 128)
          stroke(
            X,
            y - k * 7,
            X + s * 9,
            y - k * 7 - 8,
            X + s * 9,
            y - k * 8 - 24,
            0.87,
            '#f6ffce6f',
          )
        }
      }
    for (let j = 0; j < 6900; j++) {
      a.fillStyle = rand() < 0.63 ? '#39392520' : '#ffffff35'
      a.fillRect(rand() * 256, rand() * 256, rand() * 2.3, rand() * 3)
    }
    stroke(128, 250, 129, 139, 128, 5, 4.5, '#333c2e50')
    stroke(128, 250, 129, 139, 128, 5, 2.4, '#d4e49b')
    a.restore()
    // A floret faces along its own outward normal on a rounded flower head.
    for (const lobes of [4, 5]) {
      a.save()
      a.translate(lobes === 4 ? 384 : 128, lobes === 4 ? 128 : 384)
      for (let i = 0; i < lobes; i++) {
        a.rotate(tau / lobes)
        a.save()
        a.beginPath()
        a.moveTo(0, 5)
        a.bezierCurveTo(-31, -29, -79, -61, -46, -100)
        a.bezierCurveTo(-12, -141, 45, -117, 54, -96)
        a.bezierCurveTo(71, -55, 18, -18, 0, 5)
        const petal = a.createLinearGradient(-40, -13, 22, -104)
        petal.addColorStop(0, '#615978')
        petal.addColorStop(0.42, '#d0cbdf')
        petal.addColorStop(1, '#fffcff')
        a.fillStyle = petal
        a.fill()
        a.clip()
        for (let k = -4; k <= 4; k++)
          stroke(
            0,
            0,
            k * 6,
            -70,
            k * 14,
            -101 - rand() * 22,
            2,
            k ? '#634b782b' : '#634b7854',
          )
        if (lobes === 5)
          for (let k = 0; k < 18; k++) {
            a.fillStyle = '#4606188c'
            a.fillRect(rand() * 61 - 30, -rand() * 45 - 25, 4, 6)
          }
        else
          for (let k = 0; k < 177; k++) {
            a.fillStyle = k % 3 ? '#7b79a425' : '#fffde96a'
            a.fillRect(
              rand() * 121 - 60,
              -rand() * 112,
              1 + rand() * 2,
              1 + rand() * 3,
            )
          }
        a.restore()
      }
      for (let k = 0; k < 7; k++) {
        a.rotate(turn)
        a.beginPath()
        a.arc(4 + k * 1.8, 0, 5.4, 0, tau)
        a.fillStyle = k % 2 ? '#fffeb7' : '#5c4a67'
        a.fill()
      }
      a.restore()
    }
    a.fillStyle = '#ffffff'
    a.fillRect(256, 256, 256, 256)
    const streak = a.createLinearGradient(268, 0, 500, 0)
    for (const [t, c] of [
      [0, '#ffffff'],
      [0.42, '#aaaf99'],
      [0.48, '#ecefd8'],
      [0.51, '#fffbde'],
      [0.54, '#abb19c'],
      [1, '#dbe2d2'],
    ])
      streak.addColorStop(t, c)
    a.fillStyle = streak
    a.fillRect(268, 264, 232, 240)
    // Thin rows of grain behind the fine hairs of a seed head.
    for (let j = 0; j < 600; j++) {
      const x = 276 + 214 * rand(),
        y = 278 + 211 * rand()
      stroke(x, y, x + 3, y - 8, x - 1, y - 12, 4, '#44351d45')
      stroke(x + 2, y, x + 5, y - 8, x + 2, y - 12, 2, '#fffed9a1')
    }
  })
  return atlas
}

// Use light on the outer leaves and a deep, cool shade around the roots.
// One indexed geometry per variety is shared by the whole valley.
export function gardenModel(kind, mobile = false) {
  const rand = sequence(719 + kind * 4082)
  // Keep the shoot layout independent of the tessellation of a flower.
  const petal = sequence(4137 + kind * 617)
  const pos = [],
    uv = [],
    colors = [],
    idx = []
  const color = new T.Color()
  const compact = kind === 4 || mobile
  const heads = []
  function point(p, tint, light, u = 0.51, v = 0.51) {
    // Keep every tip inside the same radius used for window clearance.
    const len = p.x * p.x + p.z * p.z
    const f = len > 0.235225 ? 0.485 / sqrt(len) : 1
    pos.push(p.x * f, p.y, p.z * f)
    uv.push(u, 1 - v)
    color.setHex(tint)
    colors.push(color.r * light, color.g * light, color.b * light)
    return pos.length / 3 - 1
  }
  const quad = (a, b, c, d) => idx.push(a, b, c, b, d, c)
  // Small tapered twigs and culms use a triangular section.
  function stalk(a, b, r, R, tint, n = 3) {
    const t = b.clone().sub(a).normalize()
    const u = V(0, 0, 1).cross(t).normalize(),
      v = t.clone().cross(u)
    const first = pos.length / 3
    for (let i = 0; i < n; i++) {
      const angle = (i * tau) / n
      const e = u
        .clone()
        .multiplyScalar(cos(angle))
        .addScaledVector(v, sin(angle))
      const k = point(offset(a, e, r), tint, 0.67)
      point(offset(b, e, R), tint, 1)
      const j = i + 1 === n ? first : k + 2
      quad(k, j, k + 1, j + 1)
    }
  }
  function leaf(p, a, size, lift, base, tint, narrow) {
    const side = radial(a + PI / 2, 1, 0)
    side.y = rand() * 0.96 - 0.48
    const curl = size * (0.58 + 0.49 * rand())
    const span = size * (narrow ? 0.206 : 0.348)
    const bend = (rand() - 0.5) * 0.29 * size
    const count = narrow ? 2 : compact ? 3 : 4
    for (let j = 0; j <= count; j++) {
      const t = j / count
      const mid = radial(a, size * t, lift * t + curl * t * (1 - t))
        .add(p)
        .addScaledVector(side, bend * t * t)
      for (let k = -1; k <= 1; k++) {
        const q = offset(mid, side, span * k)
        if (k) q.y += span * 0.183
        const i = point(
          q,
          tint,
          base * (0.79 + t * 0.33),
          0.25 + 0.246 * k,
          0.495 - 0.49 * t,
        )
        if (j && k > -1) quad(i - 4, i - 3, i - 1, i)
      }
    }
  }
  function floret(p, normal, r, tint, brightness, red) {
    const tangent = V(1, 0, 0).cross(normal).normalize(),
      bitangent = normal.clone().cross(tangent)
    const x = red ? 0.25 : 0.75,
      y = red ? 0.75 : 0.25
    const k = point(p, tint, brightness * 0.83, x, y)
    const spin = tau * rand()
    // One ridge per sepal, with a crease between adjacent lobes. These
    // heights vary separately so the rim breaks up even in profile.
    const n = red ? 4 : 8
    for (let j = 0; j < n; j++) {
      if (!red) {
        const rotation = spin + (j * PI) / 4
        const crease = j % 2 === 1
        const width = (crease ? Math.SQRT2 : 1) * (0.906 + 0.183 * petal())
        const q = offset(p, tangent, r * width * cos(rotation)).addScaledVector(
          bitangent,
          r * width * sin(rotation),
        )
        q.addScaledVector(
          normal,
          r * (crease ? 0.26 + 0.264 * rand() : 0.062 + 0.152 * petal()),
        )
        const light = crease ? 0.701 + 0.34 * rand() : 0.966 + 0.206 * petal()
        point(
          q,
          tint,
          brightness * light,
          x + 0.245 * Math.round(cos((j * PI) / 4)),
          y + 0.245 * Math.round(sin((j * PI) / 4)),
        )
        idx.push(k, k + 1 + j, k + 1 + ((j + 1) % n))
        continue
      }
      const rot = (tau * (j + 0.5)) / n
      const dx = cos(spin + rot) * Math.SQRT2,
        dz = sin(spin + rot) * Math.SQRT2
      const q = offset(p, tangent, r * dx).addScaledVector(bitangent, r * dz)
      q.addScaledVector(normal, r * (0.57 + rand() * 0.17))
      point(
        q,
        tint,
        brightness * (0.93 + rand() * 0.2),
        x + 0.245 * Math.sign(cos(rot)),
        y + 0.245 * Math.sign(sin(rot)),
      )
      idx.push(k, k + 1 + j, k + 1 + ((j + 1) % n))
    }
    // A small raised flower in the centre of the four coloured sepals.
    // Underneath the head it is mostly obscured, so omit it there.
    if (!red && normal.y > -0.11) {
      const bud = petal() < 0.65 ? 0xd9d6ac : 0xabc5dc
      const top = point(offset(p, normal, r * 0.196), bud, brightness * 1.38)
      for (let j = 0; j < 3; j++) {
        const turn = spin + (tau * j) / 3
        const q = offset(p, tangent, r * 0.117 * cos(turn))
          .addScaledVector(bitangent, r * 0.117 * sin(turn))
          .addScaledVector(normal, 0.028 * r)
        point(q, tint, brightness * 0.84)
        idx.push(top, top + j + 1, top + 1 + ((j + 1) % 3))
      }
    }
  }
  function flowerHead(center, r, i, axis) {
    heads.push({ center, r })
    const tint = [
      0x779bc4, 0xb8aaec, 0x86a5e4, 0x9fb7e9, 0x82b0d7, 0xa48acf, 0xc0cfaa,
    ][i % 7]
    const u = axis
        .clone()
        .cross(V(1, 0, 0))
        .normalize(),
      v = axis.clone().cross(u)
    // Quasi-even points on a spherical cap. Vary the size and depth of each
    // floret so the edge and the underside are visibly scalloped in profile.
    const florets = compact ? 26 : 48
    for (let j = 0; j < florets; j++) {
      const a = turn * j + i,
        b = 1 - (1.34 * (j + 0.44)) / florets
      const rr = sqrt(1 - b * b)
      const normal = axis
        .clone()
        .multiplyScalar(b)
        .addScaledVector(u, rr * cos(a))
        .addScaledVector(v, rr * sin(a))
      const p = offset(center, normal, r * (0.749 + rand() * 0.192))
      // Exposed calyces sit above the cooler, darker lower ring of petals.
      const shade =
        (0.425 + b * 0.431 + rand() * 0.31) * (0.86 + 0.21 * normal.y)
      if (!compact && b < 0.073 && j % 2 === 0)
        stalk(center, p, 0.0015, 0.00092, 0x889263)
      floret(
        p,
        normal,
        r * ((compact ? 0.383 : 0.278) + 0.09 * rand()),
        tint,
        shade,
        false,
      )
    }
  }
  function bush(red) {
    const n = red ? (compact ? 12 : 16) : compact ? 8 : 10
    for (let i = 0; i < n; i++) {
      const a = i * turn
      const outer = i < n * 0.63
      const length = outer ? 0.238 + rand() * 0.071 : 0.047 + rand() * 0.118
      const h = outer ? 0.431 + rand() * 0.213 : 0.656 + rand() * 0.135
      const foot = radial(a + 0.31, 0.093 * rand(), -0.068)
      const joint = radial(a - 0.25, length * 0.682, h * 0.44)
      const end = radial(a, length, h)
      stalk(foot, joint, 0.008, 0.0058, 0x61472a)
      stalk(joint, end, 0.0055, 0.0028, 0x6a7138)
      const count = red ? 6 : compact ? 4 : 5
      for (let j = 0; j < count; j++) {
        // Leave a short flower stalk above the last pair. The heaviest
        // leaves arch away from the crown instead of piercing the petals.
        const top = (j / (count - 1)) ** 2
        const t = (j + 0.4 + rand() * 0.31) / count - 0.13 * top
        const p =
          t < 0.46
            ? mix(foot, joint, t / 0.46)
            : mix(joint, end, (t - 0.46) / 0.54)
        const angle = a + 1.75 * j
        for (const s of [0, 1]) {
          const size = (red ? 0.121 : 0.186) * (0.83 + rand() * 0.42)
          const tint = red ? 0x667a29 : rand() < 0.59 ? 0x63812e : 0x487023
          leaf(
            p,
            angle + PI * s,
            size,
            (t - 0.65 + rand() * 0.46 - 0.2 * top) * size,
            (0.51 + t * 0.55 + rand() * 0.31) * (outer ? 1 : 0.82),
            tint,
            red,
          )
        }
      }
      if (red) {
        heads.push({ center: end, r: 0.098 })
        for (let j = 0; j < 6; j++) {
          const face = radial(
            a + turn * j,
            0.87,
            0.28 + rand() * 1.8,
          ).normalize()
          const q = offset(end, face, 0.062)
          stalk(end, q, 0.0028, 0.0018, 0x728243)
          floret(
            q,
            face,
            0.058 + rand() * 0.025,
            [0xdc3e54, 0xe34363, 0xd83438][i % 3],
            0.61 + rand() * 0.53,
            true,
          )
        }
      } else
        flowerHead(
          end,
          0.074 + rand() * 0.027,
          i,
          radial(a, outer ? 0.76 : 0.24, 1).normalize(),
        )
    }
    // Fan the young shoots out beneath the flower heads. Opposite leaves
    // droop beyond the woody stems, almost to the soil in the lowest tier.
    for (let i = 0; i < (compact ? 5 : 9); i++) {
      const a = turn * i + 0.91
      const root = radial(a, 0.056, -0.06)
      const branch = radial(a, 0.225 + rand() * 0.047, 0.236 + rand() * 0.18)
      stalk(root, branch, 0.005, 0.0023, 0x4d6124)
      for (let j = 0; j < 3; j++) {
        const p = mix(root, branch, 0.41 + 0.29 * j)
        for (const side of [-1, 1])
          leaf(
            p,
            a + side * (1.31 - 0.38 * j),
            (red ? 0.124 : 0.155) + 0.044 * rand(),
            0.024 * j - 0.102 * rand(),
            0.5 + j * 0.19,
            0x547127,
            red || compact,
          )
      }
    }
  }
  // A low, clipped, evergreen hedge. Clusters of glossy leaves form
  // opposite pairs on each shoot, with open forks just above the soil.
  function hedge() {
    const stems = mobile ? 7 : 10
    const tiers = mobile ? 4 : 5
    for (let j = 0; j < stems; j++) {
      const a = turn * j
      const edge = j < stems * 0.68
      const width = (edge ? 0.245 : 0.088) + 0.061 * rand()
      const root = radial(a - 0.71, rand() * 0.079, -0.16)
      const end = radial(a, width, (edge ? 0.463 : 0.582) + 0.116 * rand())
      const joint = radial(a + 0.19, width * 0.78, end.y * 0.42)
      stalk(root, joint, 0.013, 0.007, 0x4a3829)
      stalk(joint, end, 0.007, 0.003, 0x6e6745)
      for (let k = 0; k < tiers; k++) {
        const t = (k + rand() * 0.36) / (tiers - 0.61)
        const p = k ? mix(joint, end, t) : mix(root, joint, 0.73)
        for (let l = 0; l < 4; l++) {
          const b = a + ((l + 0.48 * k) * PI) / 2 + 0.37 * rand()
          const len =
            (mobile ? 0.153 : 0.117) *
            (0.79 + 0.56 * rand()) *
            (1.13 - 0.29 * t)
          const rise = len * (t * 0.574 + rand() * 1.24 - 0.53)
          const side = radial(
            b + PI / 2,
            len * 0.374,
            len * (rand() - 0.5) * 0.613,
          )
          const tint =
            rand() < 0.08 ? 0x879744 : rand() < 0.48 ? 0x587136 : 0x416232
          const light = (edge ? 1 : 0.78) * (0.364 + t * 0.68 + rand() * 0.35)
          for (let i = 0; i <= 2; i++) {
            const f = i * 0.5
            const m = radial(
              b,
              len * f,
              rise * f + len * 0.73 * f * (1 - f),
            ).add(p)
            const ix = point(
              offset(m, side, -1),
              tint,
              light * (0.68 + 0.29 * f),
              0.004,
              0.495 - 0.49 * f,
            )
            point(
              offset(m, side, 1),
              tint,
              light * (0.77 + 0.29 * f),
              0.496,
              0.495 - 0.49 * f,
            )
            if (i) quad(ix - 2, ix - 1, ix, ix + 1)
          }
        }
      }
    }
  }
  function foxtail(small) {
    // In the dense plantings at the ginkgo terrace several clumps share
    // one square metre. Keep one ear and a lighter fan of bent leaves.
    const bank = kind === 5
    const count = bank
      ? mobile
        ? 15
        : 22
      : small
        ? mobile
          ? 33
          : 45
        : mobile
          ? 96
          : 155
    for (let i = 0; i < count; i++) {
      const a = turn * i
      const spread = sqrt(rand())
      const foot = radial(
        a + 0.36 * rand(),
        spread * (bank ? 0.12 : 0.148),
        bank ? -0.089 : -0.037,
      )
      const height =
        (1 - (bank ? 0.37 : 0.49) * spread) * (0.57 + rand() * 0.49)
      const curve = bank
        ? 0.056 + spread * (0.14 + rand() * 0.163)
        : spread * (0.11 + rand() * 0.23)
      const width =
        (bank ? 0.017 : small || mobile ? 0.012 : 0.009) * (0.6 + rand() * 0.66)
      const side = rand() - 0.5
      const tint =
        rand() < 0.074 ? 0xb39d5d : rand() < 0.52 ? 0x7a9329 : 0x5e802b
      const n = small ? 3 : mobile ? 4 : 5
      for (let j = 0; j <= n; j++) {
        const t = j / n
        const tip = radial(
          a + side * t,
          curve * t * (0.41 + 0.59 * t),
          height * t * (1.83 - 0.81 * t) -
            curve * t * t * t * (bank ? 0.882 : 1.29),
        ).add(foot)
        const normal = radial(
          a + PI / 2 + side * t * 2,
          width * (1 - 0.983 * t * t),
          0,
        )
        const shade = (0.32 + 0.81 * t) * (0.74 + 0.42 * rand())
        if (bank && j === n) {
          const end = point(tip, tint, shade, 0.75, 0.522)
          idx.push(end - 2, end - 1, end)
          continue
        }
        const k = point(
          tip.clone().sub(normal),
          tint,
          shade,
          0.524,
          0.981 - 0.459 * t,
        )
        point(tip.add(normal), tint, shade * 1.07, 0.975, 0.981 - 0.459 * t)
        if (j) quad(k - 2, k - 1, k, k + 1)
      }
    }
    for (let i = 0; i < (bank ? 1 : small ? 3 : mobile ? 6 : 9); i++) {
      const a = turn * i
      const length = 0.083 + 0.192 * rand()
      const h = 0.706 + 0.224 * rand()
      const start = radial(a, 0.077 * rand(), -0.032)
      const middle = radial(a - 0.28, length * 0.293, h * 0.61)
      const head = radial(a, length, h - 0.038)
      stalk(start, middle, 0.0029, 0.0021, 0x7f8a2a)
      stalk(middle, head, 0.0021, 0.0017, 0x8e983f)
      const reach = 0.073 + 0.062 * rand(),
        rise = 0.079 + rand() * 0.068
      const curve = (t) =>
        radial(a, reach * t, t * (rise - t * 0.118)).add(head)
      const tint = rand() < 0.32 ? 0xb1a65c : 0x879c43
      const n = small ? 3 : 5,
        rings = small ? 3 : 5
      const axis = (t) => radial(a, reach, rise - t * 0.236).normalize()
      const lateral = radial(a + PI / 2, 1, 0)
      const radius = (t) =>
        (small ? 0.009 : 0.007) * (0.74 + 0.31 * sin(t * PI) - 0.66 * t ** 5)
      function normal(t, angle) {
        return axis(t)
          .cross(lateral)
          .multiplyScalar(sin(angle))
          .addScaledVector(lateral, cos(angle))
      }
      // One continuous, tapering tube. Bristles grow out of its surface,
      // turn with the local tangent and stop just beyond the last spikelet.
      for (let j = 0; j <= n; j++)
        for (let k = 0; k <= rings; k++) {
          const t = j / n
          const q = offset(curve(t), normal(t, (k * tau) / rings), radius(t))
          const l = point(
            q,
            tint,
            0.83 + 0.2 * t,
            0.54 + (0.4 * k) / rings,
            0.94 - 0.36 * t,
          )
          if (j && k) quad(l - rings - 2, l - rings - 1, l - 1, l)
        }
      const awns = small ? (mobile ? 9 : 16) : mobile ? 49 : 126
      for (let j = 0; j < awns; j++) {
        const t = j / awns,
          ray = normal(t, j * turn)
        const p = offset(curve(t), ray, radius(t) * 0.83)
        const side = axis(t)
          .cross(ray)
          .multiplyScalar(small ? 0.00195 : 0.001)
        const tip = offset(
          p,
          ray,
          (0.003 + 0.007 * rand()) * (1 - 0.6 * t ** 4),
        ).addScaledVector(axis(t), 0.005 + 0.01 * rand())
        const k = point(p.clone().sub(side), tint, 0.71)
        point(p.add(side), tint, 0.96)
        point(tip, 0xc3bf6a, 0.7 + 0.56 * rand())
        idx.push(k, k + 1, k + 2)
      }
    }
  }
  if (kind === 6) hedge()
  else if (kind < 2 || kind === 4) bush(kind === 1)
  else foxtail(kind === 3 || kind === 5)
  // Bake soft occlusion under neighbouring heads and along the inner
  // forks once per model. No additional pass or shadow texture per plant.
  if (heads.length)
    for (let j = 0; j < pos.length; j += 3) {
      const x = pos[j],
        y = pos[j + 1],
        z = pos[j + 2]
      let shade = 0.18 * max(0, 1 - 12 * (x * x + z * z)) * max(0, 1 - y)
      for (const { center, r } of heads) {
        const dy = center.y - y
        if (dy < -0.27 * r || dy > 0.47) continue
        const radius = 1.29 * r + 0.19 * dy
        const d = (x - center.x) ** 2 + (z - center.z) ** 2
        if (d < radius * radius)
          shade +=
            0.63 *
            (1 - d / (radius * radius)) *
            min(1, dy / r + 0.27) *
            (1 - dy / 0.47)
      }
      shade = min(0.64, shade)
      colors[j] *= 1 - shade
      colors[j + 1] *= 1 - 0.91 * shade
      colors[j + 2] *= 1 - 0.72 * shade
    }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute(
    'color',
    new T.Uint8BufferAttribute(
      colors.map((c) => min(255, Math.round(255 * c))),
      3,
      true,
    ),
  )
  geometry.setAttribute(
    'uv',
    new T.Uint16BufferAttribute(
      uv.map((x) => Math.round(65535 * x)),
      2,
      true,
    ),
  )
  geometry.setIndex(idx)
  geometry.computeVertexNormals()
  return geometry
}
