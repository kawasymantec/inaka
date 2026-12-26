import { T, mesh } from './engine.js'
import { summerLight } from './schoolPortrait.js'
import { fitStudentHead } from './heads.js'
import { makeSkirt, skirtMotion } from './schoolSkirt.js'

const { sin, cos, PI, abs, max, sqrt } = Math
const { lerp, smoothstep } = T.MathUtils
// Keep the hands in the same light as the portrait, also during the ripple.
export const summerTone = 'vec3(.751,.458,.336)'
const cotton = 0xf4f3eb,
  indigo = 0x1e2a44,
  piping = 0xedece3
const serge = new T.MeshPhongMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  shininess: 10,
  specular: 0x08090b,
})
const leather = new T.MeshPhongMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  shininess: 31,
  specular: 0x272625,
})
const complexion = new T.MeshPhongMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  shininess: 21,
  specular: 0x0b0806,
})

complexion.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <lights_fragment_end>',
    summerLight('.36+.61*smoothstep(.09,.31,vMapUv.y)'),
  )
}

// The same small mill pattern follows the blouse, cuffs and moving
// pleats. Mips soften the yarn at normal third-person camera distances.
function twill() {
  const n = 128
  const fibres = new Uint8Array(n * n * 4)
  let seed = 1966
  const value = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const thread = Array.from({ length: n }, () => 8 * value())
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const pick = (x + y) % 4
      const line =
        251 -
        (pick === 0 ? 16 : pick === 1 ? 5 : 0) -
        thread[y] -
        thread[x] -
        13 * value()
      const i = (y * n + x) * 4
      fibres[i] = fibres[i + 1] = fibres[i + 2] = line
      fibres[i + 3] = 255
    }
  const map = new T.DataTexture(fibres, n, n)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.needsUpdate = true
  return map
}

// Sew each rigid section into one mesh, including its edging and piping.
// Panels have open ends. Tubes close around their first station.
function tailor(parent, material = serge) {
  const position = [],
    colors = [],
    uv = [],
    indices = [],
    color = new T.Color()
  function panel(rows, count, draw, closed = false) {
    const base = position.length / 3
    for (const [i, row] of rows.entries()) {
      for (let j = 0; j < count; j++) {
        const u = j / (closed ? count : count - 1)
        const [x, y, z, dye, shade = 1] = draw(row, u)
        position.push(x, y, z)
        uv.push((x + z * 0.74) / 57, (y - z * 0.13) / 57)
        color.set(dye).multiplyScalar(shade)
        colors.push(color.r, color.g, color.b)
        if (!i || (!closed && j === count - 1)) continue
        const a = base + (i - 1) * count + j
        const b = a + 1 - (j === count - 1 ? count : 0)
        indices.push(a, b, a + count, b, b + count, a + count)
      }
    }
  }
  function tube(rows, dye, n = 28, warp) {
    panel(
      rows,
      n,
      ([y, w, d, z = 0, k = 1, x = 0], u) => {
        const a = 2 * PI * u
        const v = [x + w * sin(a), y, z - d * cos(a), dye, k]
        warp?.(v, a)
        return v
      },
      true,
    )
  }
  function stitch(name) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const section = mesh(parent, geo, material, 0, 0, 0)
    section.name = name
    return section
  }
  return { panel, tube, stitch }
}

// Shoulder, bust, waist and turned hem, in the same local units as the rig.
// prettier-ignore
const blouse = [
  [201,24,22.6,-12,.84],[197,30,25,-10,.94],[190,41,28,-6,.98],
  [184,52,31,-5],[178,60,33,-4],[168,65,36,-3],
  [158,65.5,39,-3],[149,65.3,42,-4],[140,65,45,-5],[130,64.5,46,-5],
  [121,64,46,-5],[111,63,44,-5],[101,61.4,42.3,-4],[91,59.6,40,-3],
  [81,58,38.6,-2],[74,57.6,38.2,-1],[69,58,38.6,-1],[63,58.6,38.8,-1],
  [59,58.5,38.2,-1,.96],[57,58.8,39.4,-1],[51,59.6,39.3,-1],
  [48,60.3,39.9,-.9,.97],[47,60,39.2,-.8,.77],[48,53,33,-.6,.55],
]
// Under the jaw, follow the head through a bow. The base stays attached
// to the shoulders. A rigid tube would poke through the hair at the nape.
function neckline(trunk, head) {
  // Continue the profile photograph down from the jaw. Both sides wrap
  // toward the wisps at the nape rather than sampling the ponytail itself.
  complexion.map ??= head
    .getObjectsByProperty('name', 'portrait')
    .at(-1).levels[0].object.material.map
  const { tube, stitch } = tailor(trunk, complexion)
  const around = 64
  tube(
    [
      [243, 15.8, 17, -17, 0.84],
      [236, 18, 21.7, -16, 0.85],
      [233, 18.5, 22.8, -16.1, 0.85],
      [231, 18.7, 22.1, -15.95, 0.86],
      [228, 19, 21.6, -15.8, 0.88],
      [224, 19.2, 21.7, -15.65, 0.91],
      [220, 19, 21.95, -15.3, 0.94],
      [216, 18.6, 22.4, -14.5, 0.98],
      [212, 18.45, 21.8, -13.9, 0.999],
      [208, 18.5, 21.5, -13.2, 1],
      [205, 18.96, 21.25, -12.6, 1],
      [203, 19.6, 21.2, -12.1, 0.99],
      [201, 20.8, 21.3, -11.6, 0.96],
      [197, 22.8, 22, -10.6, 0.938],
      [193, 25.8, 22.4, -10.2, 0.934],
      [189, 28.9, 23.4, -9.25, 0.93],
      [184, 32, 24.3, -8.7, 0.916],
      [178, 34.6, 24.9, -8, 0.74],
      [169, 39.1, 24, -6, 0.51],
    ],
    0xfff5f3,
    around,
    (v, a) => {
      // Paired muscles slant from behind the ears towards the sternum.
      const t = smoothstep(v[1], 197, 230)
      const offset = cos(a) - (0.83 - 1.19 * t)
      const relief = Math.exp(-16 * offset * offset)
      // The throat meets the blouse just above the collarbones.
      const front = smoothstep(cos(a), 0.15, 0.87)
      const bone = smoothstep(v[1], 179, 194) * (1 - smoothstep(v[1], 195, 200))
      v[2] += front * bone * (1.3 * Math.exp(-0.055 * v[0] ** 2) - 0.42)
      v[4] *= 1 - 0.104 * bone * front * Math.exp(-0.048 * v[0] ** 2)
      const jaw = smoothstep(v[1], 207, 227) * max(0, cos(a)) ** 2
      const trapezius = smoothstep(-cos(a), 0.15, 0.91) * (1 - t)
      const hollow = Math.exp(-32 * (cos(a) + 0.55) ** 2)
      v[0] += sin(a) * (0.99 * relief + 1.55 * trapezius)
      v[2] -=
        cos(a) * (0.8 * relief + 1.2 * trapezius - 0.52 * hollow) + 8.6 * jaw
      v[4] *=
        (1 + relief * 0.05 - 0.07 * hollow) * (1 - t * 0.11 * max(0, cos(a)))
      v[4] *=
        1 - 0.155 * smoothstep(-cos(a), 0.45, 1) * smoothstep(v[1], 215, 229)
    },
  )
  const skin = stitch('summer-neck')
  const { position, normal, uv } = skin.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const arc = 1 - abs((2 * (i % around)) / around - 1)
    const y = position.getY(i)
    const nape = smoothstep(arc, 0.44, 0.96)
    const ridge = smoothstep(y, 214, 232)
    const theta = (2 * PI * (i % around)) / around
    const u =
      1016 +
      172 * arc +
      nape * (3.4 * sin(0.047 * y + arc * 3) + 3 * ridge) -
      4 * sin(theta) * ridge
    const v =
      681 -
      5.62 * (max(201, y) - 199) +
      nape * (3.7 * sin(theta) - 3 * ridge) +
      1.25 * max(0, 201 - y)
    uv.setXY(i, u / 2172, 1 - v / 724)
  }
  for (const attr of [position, normal]) attr.setUsage(T.DynamicDrawUsage)
  const rest = position.clone()
  const originalZ = head.position.z,
    originalY = head.position.y
  const point = new T.Vector3(),
    turn = new T.Quaternion()
  function bend(pivot = head, instance = skin) {
    const pos = instance.geometry.attributes.position
    for (let row = 0; row < rest.count; row += around) {
      const y = rest.getY(row)
      if (y <= 197) break
      const follow = smoothstep(y, 197, 230)
      const offset = (pivot.position.z - originalZ) * follow
      const drop = (pivot.position.y - originalY) * follow
      turn.identity().slerp(pivot.quaternion, smoothstep(y, 201, 233))
      for (let i = row; i < row + around; i++) {
        point.fromBufferAttribute(rest, i)
        point.z += offset
        point.y += drop
        point.sub(pivot.position).applyQuaternion(turn).add(pivot.position)
        pos.setXYZ(i, point.x, point.y, point.z)
      }
    }
    pos.needsUpdate = true
    instance.geometry.computeVertexNormals()
  }
  // The cab has a cloned skeleton with its own steering and reversing
  // angles. Both poses read the same rest shape, never each other's mesh.
  function driver(pivot) {
    const seated = pivot.parent.getObjectByName(skin.name)
    seated.geometry = skin.geometry.clone()
    return () => bend(pivot, seated)
  }
  return { skin, bend, driver }
}
// Approximate the contact shadow under the resting hand. Sample the
// actual morphed hand once in the fitted pose. Only the few vertices
// beneath it need to change as the arm lifts away.
function contactShadow(cloth, hand) {
  cloth.updateWorldMatrix(true, false)
  const toCloth = cloth.matrixWorld.clone().invert().multiply(hand.matrixWorld)
  const samples = []
  const bounds = new T.Box3()
  for (let i = 0; i < hand.geometry.attributes.position.count; i += 5) {
    const p = hand.getVertexPosition(i, new T.Vector3()).applyMatrix4(toCloth)
    bounds.expandByPoint(p)
    samples.push(p)
  }
  const { position, color } = cloth.geometry.attributes
  const radius = 12
  bounds.expandByScalar(radius)
  const patch = []
  const p = new T.Vector3()
  for (let i = 0; i < position.count; ++i) {
    p.fromBufferAttribute(position, i)
    if (!bounds.containsPoint(p)) continue
    let d2 = radius * radius
    for (const q of samples) d2 = Math.min(d2, p.distanceToSquared(q))
    if (d2 >= radius * radius) continue
    const shade = 0.49 * (1 - Math.sqrt(d2) / radius) ** 1.3
    patch.push([i, color.getX(i), color.getY(i), color.getZ(i), shade])
  }
  return (weight) => {
    for (const [i, r, g, b, shade] of patch) {
      const light = 1 - weight * shade
      color.setXYZ(i, r * light, g * light, b * light)
    }
    color.needsUpdate = true
  }
}

function uniform(trunk) {
  const { panel, tube, stitch } = tailor(trunk)
  // Allow just under 7 mm across the front of the cotton. Use the same
  // curve for the folded collar and scarf, fading out at the side seams.
  function frontEase(x, y) {
    return (
      3 *
      smoothstep(y, 68, 124) *
      (1 - smoothstep(y, 128, 172)) *
      (1 - smoothstep(abs(x), 12, 58))
    )
  }
  const hemEase = (y) => 6.8 * (1 - smoothstep(y, 67, 110))
  // The white bib ends below the base of the throat and is sewn into
  // the two blue lapels. Lower the upper body at the front only.
  const scoop = (c) => smoothstep(c, -0.22, 0.59)
  function cutNeck(v, a) {
    const front = scoop(cos(a))
    const edge = clamp01((v[1] - 157) / 44)
    // Recess the blouse underneath the square back, so no white spot
    // breaks through the two piping bands at a glancing angle.
    v[1] -=
      front * edge * (13.2 + 5.29 * cos(a)) +
      (1 - front) * smoothstep(v[1], 181, 197) * 4.21
    v[2] -= front * edge * (2.59 + 6.1 * (1 - cos(a)))
  }
  const clamp01 = (x) => Math.max(0, Math.min(x, 1))
  tube(blouse, cotton, 72, (v, a) => {
    const y = v[1]
    const loose = smoothstep(172 - y, 0, 105)
    const side = abs(sin(a))
    const underarm = smoothstep(side, 0.61, 1) * smoothstep(y, 97, 156)
    const sweep = side * (y - 134) * 0.048
    const tuck =
      sin(9 * a + y * 0.028 + sweep) +
      0.49 * cos(14 * a - y * 0.091) +
      0.38 * sin(7 * a - y * 0.132)
    const crease =
      sin(y * 0.17 + 4 * cos(a) + 3 * sin(a)) * smoothstep(y, 60, 106)
    const fold = (1.92 + 0.36 * side) * tuck * loose + 1.7 * crease * side ** 3
    v[0] += sin(a) * fold
    v[2] -= hemEase(y) * max(0, cos(a))
    v[2] -= cos(a) * fold
    v[1] += loose * (1.8 * sin(3 * a) - 0.9 * cos(5 * a + 0.3))
    cutNeck(v, a)
    const ease = cos(a) > 0 ? frontEase(v[0], v[1]) : 0
    v[2] -= ease
    v[4] *= 1 - 0.18 * underarm + (0.046 - 0.005 * ease) * fold
  })
  // Turn the top edge of the bib back into the bodice. It meets the
  // throat and disappears under the collar on both sides.
  panel(
    [
      [-8, -0.62, 0.58],
      [-4, 0.62, 0.8],
      [-1.2, 0.69, 0.96],
      [0.27, 0.32, 1],
      [0.57, -0.51, 0.91],
      [0.9, -1.28, 0.96],
    ],
    37,
    ([push, lift, shade], u) => {
      const a = (u - 0.5) * 2.63
      const v = [
        (24 + push) * sin(a),
        201,
        -12 - (22.6 + push) * cos(a),
        cotton,
        shade,
      ]
      cutNeck(v, a)
      v[1] += lift
      return v
    },
  )
  // Fit the collar to the convex surface of the blouse, including both
  // narrow white lines. This keeps the back corners clear when bowing.
  function clothZ(x, y, back) {
    const i = blouse.findIndex(([h]) => h <= y)
    const a = blouse[i - 1],
      b = blouse[i],
      f = (a[0] - y) / (a[0] - b[0])
    const w = lerp(a[1], b[1], f),
      d = lerp(a[2], b[2], f)
    const z = lerp(a[3], b[3], f)
    const c = sqrt(max(0, 1 - (x / w) ** 2))
    const surface = d * c + 3 + abs(x) * 0.026
    if (back) return z + surface
    return z - surface - frontEase(x, y) - hemEase(y) * c
  }
  // A sailor collar is a single folded piece from the square back to
  // the knot. The inner edge rounds the neck and turns down at the front.
  const turn = new T.CatmullRomCurve3(
    [
      [0, 181, clothZ(0, 181, true)],
      [1.82, 194.7, 20.8],
      [7.9, 199.6, 13.8],
      [16.7, 202.3, 4.75],
      [20.9, 202.4, -7.8],
      [20.8, 200.1, -18.2],
      [19.4, 196.8, -27.67],
      [18.3, 190.3, -32.9],
      [18.9, 181, clothZ(18.9, 181, false)],
    ].map((p) => new T.Vector3(...p)),
    false,
    'catmullrom',
    0.45,
  )
  const square = 53.5
  const crest = 32
  const stations = Array.from({ length: crest + 21 }, (_, i) => i)
  const rear = [[181], [177], [168], [152], [139], [124], [117], [110], [108]]
  function back(y, width, dye, lift) {
    panel(y, 33, ([h], u) => {
      const x = (u * 2 - 1) * width
      return [x, h, clothZ(x, h, true) + lift, dye, 1 - 0.07 * sin(PI * u) ** 2]
    })
  }
  back(rear, square, indigo, 0)
  for (const d of [4, 8]) {
    const bottom = 108 + d
    back([[bottom + 1.61], [bottom]], square - d, piping, 0.54)
    for (const side of [-1, 1])
      panel(rear, 2, ([h], u) => {
        const x = side * (square - d - 1.61 * u),
          y = max(h, bottom)
        return [x, y, clothZ(x, y, true) + 0.55, piping]
      })
  }
  for (const side of [-1, 1]) {
    const inner = 18.9
    function collar(i, s, dye, lift) {
      const w = square - inner
      let x, y, z
      if (i < crest) {
        const f = i / crest
        const root = turn.getPoint(f)
        const c = cos(PI * f),
          l = sin(PI * f)
        const cap = smoothstep(f, 0.2, 0.89)
        const inside = lerp(0, inner, cap)
        x = lerp(lerp(root.x, inside, smoothstep(s, 0.28, 0.644)), square, s)
        // The line width stays fixed while the inner edge curves inwards.
        x += l * (0.9 + 0.7 * cap) * smoothstep(s, 0.5, 1)
        const sy = 181 + (lerp(20.45, 5.24, s) + 0.47 * sin(PI * s)) * l
        const sz = lerp(
          clothZ(x, 181, false),
          clothZ(x, 181, true),
          0.5 + 0.273 * c + 0.227 * (1 - 2 * f),
        )
        const contact = (1 - smoothstep(s, 0.02, 0.68)) * smoothstep(l, 0, 0.21)
        y = lerp(sy, root.y, contact) + lift * l
        z = lerp(sz, root.z, contact) + lift * c
      } else {
        const f = (i - crest) / 20
        const edge = (1 - s) * w
        x = lerp(square - edge, 3.9, f)
        y = 181 - 68 * f + edge * (1 - f) * f * 0.49
        z = clothZ(x, y, false) - lift
      }
      return [side * x, y, z, dye, 0.91 + 0.09 * sin(PI * s)]
    }
    const fold = Array.from({ length: crest + 1 }, (_, i) => i)
    panel(stations, 33, (i, s) => collar(i, s, indigo, 0))
    // The lining underneath the fold encloses the shoulder seam.
    panel(fold, 4, (i, u) => {
      const hem = collar(i, 1, indigo, 0)
      const f = i / crest
      hem[0] -= side * u * 4.32
      hem[1] -= u * 5.84 * sin(f * PI)
      hem[2] -= u * 3.12 * cos(f * PI)
      hem[4] = 0.89 - 0.37 * u
      return hem
    })
    for (const d of [4, 8])
      panel(stations, 3, (i, s) => {
        const width = square - inner * smoothstep(i / crest, 0.2, 0.89)
        return collar(i, 1 - (d + 1.61 * s) / width, piping, 0.54)
      })
    // A short undercollar lies across the nape below the turn.
    panel([0, 1, 2, 3, 4, 5, 6, 7], 17, (i, s) => {
      const rim = collar(i + 2, 0, indigo, 0)
      rim[0] *= s * 1.19
      rim[1] -= (1 - s) * 0.34
      rim[2] += (1 - s) * ((4.74 * i) / 7)
      rim[4] = 0.78 + 0.08 * s
      return rim
    })
    panel(stations, 3, (i, s) => {
      const top = collar(i, 0, indigo, 0)
      const f = Math.min(1, i / crest)
      top[0] += s * side * 1.6
      top[1] -= s * 4.6 * sin(f * PI)
      top[2] -= s * 4.7 * cos(f * PI)
      top[4] = 1 - 0.44 * s
      return top
    })

    // Let the loose ends settle against the shirt as the knot's folds
    // relax. clothZ includes the flare of the hem underneath them.
    panel([0, 1, 2, 3, 4, 5, 6], 8, (i, u) => {
      const t = i / 6
      const x = side * (3 + 8 * t + (u - 0.5) * (10 + 5 * t) + sin(t * PI) * 2)
      const y = 119 - (49 + side * 1.3) * t + 7 * t * u
      const ripple = 2.3 * sin(2 * PI * t + 0.53 * side)
      const lift =
        3.2 - 1.05 * t + 2.1 * sin(2 * PI * u) + ripple * (1 - t ** 4)
      return [
        x,
        y,
        clothZ(x, y, false) - lift,
        0x243556,
        0.99 - 0.25 * sin(PI * u) - 0.17 * (1 - t),
      ]
    })
  }
  tube(
    [
      [129.5, 0.1, 0.1, -58, 0.85],
      [129, 4, 4, -58, 0.96],
      [126, 10, 6, -58],
      [121, 9, 6, -59],
      [116, 7.5, 6, -59, 0.86],
      [114, 7, 5, -58, 0.69],
      [113, 3, 3, -58, 0.41],
    ],
    0x243556,
    18,
    (v) => {
      v[2] -= frontEase(v[0], v[1])
    },
  )
  return stitch('summer-sailor-blouse')
}
function sleeve(arm, side) {
  const { tube, stitch } = tailor(arm)
  const folds = (v, a) => {
    const y = v[1],
      amount = sin(6 * a + y * 0.033) + 0.4 * sin(11 * a - y * 0.065)
    const t = smoothstep(-y, -18, 35)
    const inner = smoothstep(-side * sin(a), -0.1, 1)
    const wrinkle =
      sin(y * 0.21 + cos(a) * 3.1) * inner * (1 - smoothstep(-y, 40, 66))
    const fold = t * 1.21 * amount + 1.68 * wrinkle
    v[0] += fold * sin(a)
    v[2] -= fold * cos(a)
    v[1] += t * (2.9 * sin(a) * side + cos(3 * a) * 0.72)
    v[4] *= 1 - 0.18 * inner + 0.043 * fold
  }
  tube(
    [
      [23.3, 0.14, 0.16, 0, 0.95, -17 * side],
      [21.9, 10, 13, 0, 1, -13 * side],
      [17.8, 14, 18, 0, 1, -8.6 * side],
      [12, 17.3, 21, 0, 1, -6 * side],
      [4, 20.6, 22.6, 0, 1, -4.3 * side],
      [-6, 21.4, 23.7, 0, 1, -2 * side],
      [-16, 21, 23.7],
      [-26, 20.6, 23.2],
      [-36, 20.4, 22.4],
      [-45, 20.2, 22.1],
      [-56, 20.7, 22.6],
      [-65, 21.3, 23.5],
      [-68, 21.2, 23.4, 0, 0.79],
    ],
    cotton,
    28,
    folds,
  )
  tube(
    [
      [-66, 21.4, 23.6],
      [-67, 22.3, 24.4],
      [-82, 22.6, 24.8],
      [-84, 22.2, 24.6, 0, 0.8],
      [-85, 19, 20, 0, 0.56],
      [-82, 12.1, 13, 0, 0.43],
    ],
    indigo,
    28,
    folds,
  )
  for (const d of [-71, -76])
    tube(
      [
        [d, 23.1, 25.17],
        [d - 1.5, 23.1, 25.17],
      ],
      piping,
      28,
      folds,
    )
  return stitch('summer-sleeve')
}
function lowerLeg(knee, side) {
  const { tube, stitch } = tailor(knee)
  tube(
    [
      [27, 1, 1, 0, 0.39],
      [20, 16, 17, 0, 0.46],
      [3, 20.1, 21.4, 0, 0.64],
      [-13, 18.4, 20.3, 1, 0.76],
      [-27, 19, 21, 2.8, 0.88],
      [-38, 20.1, 22.4, 4, 0.94],
      [-47, 20.3, 22.7, 4],
      [-55, 19.6, 21.8, 4],
      [-65, 17.42, 19.8, 3.2],
      [-73, 15.65, 18.1, 3],
      [-82, 13.55, 15.7, 3],
    ],
    0xd3a686,
  )
  tube(
    [
      [-73, 15.1, 16.8, 3, 0.65],
      [-71, 16.6, 18.9, 3],
      [-72, 17.4, 19.6, 3],
      [-77, 16.8, 18.8, 3],
      [-78, 16.3, 18.4, 3, 0.91],
      [-80, 16.1, 18.1, 3],
      [-85, 15.1, 17.1, 3],
      [-86, 14.4, 16.4, 3, 0.77],
      [-87, 14.41, 16.4, 3],
      [-94, 12.89, 15, 2.7],
      [-100, 11.72, 14, 2.45],
      [-108, 10.47, 13.1, 2.2],
      [-113, 10.05, 12.75, 2.1],
      [-117, 9.86, 12.5, 1.94],
      [-120, 9.94, 12.31, 1.76],
      [-122, 10.35, 12.68, 1.36, 0.93],
      [-124, 10.08, 12.36, 1.04, 0.91],
      [-127, 10.47, 12.66, 1, 0.92],
      [-130, 10.54, 12.94, 0.62, 0.93],
      [-134, 10.86, 13.32, 0.21, 0.76],
      [-139, 11.5, 14.08, 0, 0.71],
      [-146, 11.3, 13.42, 0, 0.52],
    ],
    cotton,
    40,
    (v, a) => {
      const loose = smoothstep(-v[1], 99, 128)
      // The outside ankle bone is lower and sits further back. The
      // fine ribbing follows it under the loose folds above the shoe.
      const outer = side * sin(a)
      const bone = Math.exp(
        -((v[1] + 129 + 3 * outer) ** 2) / 38 -
          5 * (cos(a) + 0.15 * outer) ** 2,
      )
      v[0] += sin(a) * (1.26 * bone + 0.21 * cos(20 * a))
      v[2] -= cos(a) * (0.54 * bone + 0.155 * cos(20 * a))
      v[1] += loose * sin(3 * a + v[1] * 0.1) * 1.17
      v[4] *= (1 - 0.048 * cos(20 * a)) * (1 + loose * 0.05 * sin(5 * a))
    },
  )
  return stitch('white-socks')
}
function shoe(foot, side) {
  const { tube, stitch, panel } = tailor(foot, leather)
  const last = (v, a) => {
    const toe = max(0, cos(a))
    v[0] *= 1 + 0.15 * cos(a) + 0.07 * toe ** 3
    v[0] -= side * 1.7 * toe ** 4
    v[1] += 3.6 * toe ** 4
  }
  tube(
    [
      [10, 10, 14, 0, 0.52],
      [12.3, 14.2, 17.6, 0, 0.88],
      [11.8, 15.5, 18.6, 0],
      [10.5, 15.6, 19.5, -1, 0.76],
      [5, 16.1, 26, -6],
      [0, 17.2, 33, -11],
      [-2, 18.2, 41, -16],
      [-4, 18.7, 45, -18],
      [-7, 19.1, 47.2, -18],
      [-11, 19.3, 48, -18],
      [-14, 19, 47.5, -18, 0.81],
    ],
    0x221f20,
    48,
    last,
  )
  tube(
    [
      [-13, 19.3, 47.8, -18],
      [-14, 20.2, 48.4, -18],
      [-15, 19.8, 48.4, -18, 0.78],
      [-18.5, 20.1, 48.4, -18, 0.89],
      [-19, 19.4, 47.9, -18, 0.8],
      [-19, 0.1, 0.1, -18, 0.68],
    ],
    0x151416,
    48,
    last,
  )
  // Narrow leather saddle and a stitched apron around the toe.
  // Turn both edges under the vamp. At grazing angles a single open
  // ribbon would show daylight between the strap and the instep.
  panel(
    [
      [-23, 6.6],
      [-22.8, 0.86],
      [-23.4, 0.12],
      [-24, 0],
      [-31, 0],
      [-31.7, 0.14],
      [-32.1, 0.95],
      [-31.9, 6.6],
    ],
    33,
    ([z, fold], u) => {
      const a = (u - 0.5) * PI
      const top = 14.53 + 0.5 * (z + 23)
      const edge = smoothstep(abs(sin(a)), 0.92, 1)
      return [
        (18.99 - 2.06 * edge - 0.77 * fold) * sin(a) -
          side * 1.17 * cos(a) ** 3,
        -8.1 + (top + 8.1 - fold) * cos(a) ** 0.71,
        z,
        0x302b29,
        1 - 0.48 * smoothstep(fold, 0.08, 1),
      ]
    },
  )
  // Match the last at y = -2 and -4, then roll the edge out and back in.
  panel(
    [
      [0, -0.5],
      [0.28, 0.48],
      [0.68, 0.71],
      [1, -0.48],
    ],
    23,
    ([t, lift], u) => {
      const a = ((u - 0.5) * PI * 22) / 24
      const welt = lift - 1.12 * smoothstep(abs(a), 1.14, 1.404)
      const seam = [
        (18.2 + 0.5 * t + welt) * sin(a),
        -2 - 2 * t,
        -16 - 2 * t - (41 + 4 * t + welt) * cos(a),
        0x3c332e,
        lift > 0 ? 1 : 0.61,
      ]
      last(seam, a)
      return seam
    },
  )
  return stitch('black-loafer')
}

export function schoolUniform(actor) {
  const { head, trunk, legs, knees, feet, arms, pivot } = actor
  serge.map ??= twill()
  const portrait = fitStudentHead(head)
  // The school pose shifts the ear just under two centimetres back over
  // the shoulder. The base of the neck stays inside the sailor collar.
  const rest = head.position.clone()
  const headScale = head.scale.clone()
  const anchors = arms.map((a) => a.position.clone())
  // Joint positions drive both the soles on the road and the pedals.
  // Change lengths in the local rest frame without scaling a joint and
  // every child down to the shoes. The time slip blends this same pose.
  const lengths = legs.map((_, i) => ({
    thigh: -knees[i].position.y,
    shin: -feet[i].position.y,
  }))
  const extension = 11
  function posture(amount) {
    head.position.z = rest.z + 7.5 * amount
    head.position.y = rest.y - 3.5 * amount
    head.scale.copy(headScale).multiplyScalar(1 - 0.025 * amount)
    const taper = 1 - 0.129 * amount
    const palmLength = 1 - 0.04 * amount
    for (let i = 0; i < armsAndHands.length; i++) {
      const scale = armScale[i]
      const part = armsAndHands[i]
      const forearm = i < actor.elbows.length
      if (forearm) part.fitWrist(taper, palmLength)
      part.scale.set(
        scale.x * taper,
        scale.y * (forearm ? 1 : palmLength),
        scale.z * taper,
      )
    }
    for (let i = 0; i < legs.length; i++) {
      knees[i].position.y = -lengths[i].thigh - extension * amount
      feet[i].position.y = -lengths[i].shin - extension * amount
    }
    for (let i = 0; i < arms.length; i++) {
      const rest = anchors[i]
      arms[i].position.set(
        rest.x - (i ? 4.8 : -4.8) * amount,
        rest.y - 3.8 * amount,
        rest.z + 1.3 * amount,
      )
    }
  }
  const original = [actor.jacket, actor.apron, actor.knot]
  // Leave the dynamic elbow and finger geometry untouched. Retain a
  // little of the original skin detail beneath a more even summer tone.
  const armsAndHands = [...actor.elbows, ...actor.hands].map((joint) =>
    joint.children.find((o) => o.isMesh),
  )
  const saved = armsAndHands.map((o) => o.material)
  const armScale = armsAndHands.map((o) => o.scale.clone())
  const skin = saved[0].clone()
  skin.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, ${summerTone}, .68);`,
    )
  }
  const neck = neckline(trunk, head)
  const blouse = uniform(trunk)
  const garments = [blouse, neck.skin]
  for (let i = 0; i < 2; i++) {
    for (const joint of [arms[i], legs[i], knees[i], feet[i]])
      original.push(...joint.children.filter((o) => o.isMesh))
    const shorts = tailor(legs[i])
    shorts.tube(
      [
        [33, 11, 13],
        [17, 23, 27],
        [1, 30, 34],
        [-54, 30, 33],
        [-102, 29, 32],
        [-137, 29, 31],
        [-152, 28, 30],
        [-154, 19, 21, 0, 0.7],
      ],
      0x172138,
    )
    const top = shorts.stitch('navy-shorts')
    // Leave room for the pressed front of the skirt over the leading knee.
    top.geometry.scale(1, 1, 0.72).translate(0, 0, 6)
    const sock = lowerLeg(knees[i], i ? 1 : -1)
    top.scale.y = 1 + extension / lengths[i].thigh
    sock.scale.y = 1 + extension / lengths[i].shin
    garments.push(
      top,
      sleeve(arms[i], i ? 1 : -1),
      sock,
      shoe(feet[i], i ? 1 : -1),
    )
  }
  const hip = tailor(pivot)
  hip.tube(
    [
      [366, 49, 30],
      [356, 60, 34, 4],
      [322, 66, 39, 6],
      [298, 65, 37, 4],
      [286, 59, 33],
      [284, 0.1, 0.1],
    ],
    0x172138,
  )
  const skirt = makeSkirt(pivot, serge)
  garments.push(hip.stitch('shorts-waist'), skirt)
  const pleats = skirtMotion(skirt, actor)
  const palm = armsAndHands[3]
  let shadows,
    previous = 0
  function contact(amount) {
    if (amount === previous) return
    if (!shadows) {
      if (amount < 1) return
      palm.updateWorldMatrix(true, false)
      shadows = [blouse, skirt].map((o) => contactShadow(o, palm))
    }
    for (const shade of shadows) shade(amount)
    previous = amount
  }
  function drape(riding, clock, restingHand = 0) {
    neck.bend()
    pleats(riding, clock)
    contact(smoothstep(restingHand, 0.91, 1))
  }
  return {
    skirt,
    drape,
    driverNeck: neck.driver,
    addedReach: 2 * extension * pivot.scale.y,
    posture,
    show(young) {
      posture(+young)
      portrait(young)
      armsAndHands.forEach((o, i) => {
        o.material = young ? skin : saved[i]
      })
      for (const o of original) o.visible = !young
      for (const o of garments) o.visible = young
      if (young) drape()
      else contact(0)
    },
  }
}
