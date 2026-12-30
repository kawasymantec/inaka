// Rough, mossy revetments along the village reach. Outside the village the
// same stones occur in loose groups under grass rather than in courses.
import { T, scene, pi, ground } from './engine.js'
import { plantRoom, reserveGround } from './planting.js'
import { osm } from './terrain.js'
import { riverMargin, roadMargin } from './collision.js'
import { riverGroves } from './bamboo.js'
import { readStream } from './riverSurface.js'
import { creekBanks, creekMouths } from './creekBanks.js'
import { westBrook } from './westBrook.js'
import { sedges } from './sedges.js'
import { shadeGround } from './groundShade.js'
import { registerBankStone, stoneTop } from './bankFooting.js'
import { fallsDistance, fallsAcross } from './fallsProfile.js'

const { min, max, sin, cos, hypot, abs } = Math
// The shore shares the actual channel triangles with splashes and footfalls.
const bed = {}
function surface(x, z) {
  return readStream(x, z, bed) ? bed.bed : ground(x, z)
}

// Shallow sections with clear approaches, in world metres. Each vector
// points from dry land into the river. Keep the gap beside the treads free
// of capstones so the player can step off sideways.
const landings = [
  // Roadside landings by the footbridges and the village.
  [81.71, -83.53, 0.998, 0.068],
  [68.71, 19.66, 0.255, 0.967],
  [145.6, 81.08, 1, 0],
  [58.4, 203.84, -0.96, -0.278],
  // Natural shallows and mill reach.
  [75.84, -112.03, 0.494, -0.869],
  [41.2, 72.55, -0.701, 0.713],
  [53.57, 178.63, 0.989, 0.146],
  [161.78, 110.95, 0.809, -0.588],
]
function opening(x, z, r) {
  if (abs(fallsDistance(x, z)) < 9 + r && abs(fallsAcross(x, z)) < 6 + r)
    return true
  for (const [a, b, dx, dz] of landings) {
    const u = x - a,
      v = z - b
    if (abs(u) > 6 || abs(v) > 6) continue
    const t = u * dx + v * dz
    if (t > -0.49 - r && t < 4.45 + r && abs(u * dz - v * dx) < 0.86 + r)
      return true
  }
  return false
}

// Eight broken corners, a shoulder and a smaller weathered cap. Sharing the
// three rings gives a chipped outline with only 24 vertices per instance.
function boulder() {
  const outline = [
    [-0.923, -0.49],
    [-0.402, -0.966],
    [0.57, -0.948],
    [0.954, -0.616],
    [0.929, 0.472],
    [0.541, 0.92],
    [-0.61, 0.968],
    [-0.954, 0.59],
  ]
  const p = [],
    chips = [],
    faces = []
  for (let ring = 0; ring < 3; ring++) {
    for (let j = 0; j < 8; j++) {
      const [x, z] = outline[j],
        i = j + 8 * ring,
        k = 8 * ring + ((j + 1) % 8)
      const chip = sin(13.74 * i + 7.31)
      const bevel = [0.88, 1, 0.78][ring] + 0.061 * chip
      p.push(
        x * bevel,
        [-0.926, 0.327, 0.936][ring] + (ring === 1 ? 0.19 : 0.043) * chip,
        z * bevel,
      )
      chips.push(chip, cos(4.39 * i + 0.83))
      if (ring) faces.push(i - 8, i, k - 8, k - 8, i, k)
    }
  }
  for (let i = 1; i < 7; i++) faces.push(0, i, i + 1, 16, 17 + i, 16 + i)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('chip', new T.Float32BufferAttribute(chips, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

// Match the bevels in the sun map, especially where a rounded toe
// meets the water. The depth pass needs no texture or colour samples.
function chipStone(shader) {
  shader.vertexShader =
    'attribute vec2 chip; attribute vec3 mineral;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float roll=mineral.z;
      float seed=mineral.y;
      transformed.xz*=1.+.097*chip*seed-abs(position.y)*roll*.246;
      transformed.y+=.071*chip.x*seed+.092*position.x*chip.y;
      transformed.xz+=.063*position.y*vec2(seed,chip.y);`,
    )
}
function riverStone(grit, moss) {
  const m = new T.MeshLambertMaterial({ map: grit })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.lichen = { value: moss }
    chipStone(shader)
    shader.vertexShader =
      'varying vec3 stone,weathering;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      stone=(instanceMatrix*vec4(transformed,1.)).xyz;
      weathering=vec3(stone.y-mineral.x,seed,transformed.y);
      #include <project_vertex>
    `,
      )
    shader.fragmentShader =
      'uniform sampler2D lichen; varying vec3 stone,weathering;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      // Project in metres onto the three principal planes. A single oblique
      // projection produces long diagonal streaks on near-vertical faces.
      vec3 rockFace=normalize(cross(dFdx(stone),dFdy(stone)));
      vec3 n=normalize(vNormal*mat3(viewMatrix));
      vec3 w=abs(mix(rockFace,n,.59));
      w*=w; w*=w; w/=max(.0001,w.x+w.y+w.z);
      vec3 q=stone*1.046+vec3(.34,.81,.57)*weathering.y;
      vec3 grain=texture2D(map,q.zy).rgb*w.x+
                 texture2D(map,q.xz).rgb*w.y+
                 texture2D(map,q.xy).rgb*w.z;
      vec3 l=texture2D(lichen,q.xz*.638).rgb;
      float age=smoothstep(.006,.068,l.g-l.r)*smoothstep(.09,.88,n.y);
      float toe=1.-smoothstep(.011,.233,weathering.x+.51*(grain.r-.116));
      vec3 granite=grain*vec3(1.82,1.83,1.84);
      vec3 coat=mix(granite,l*vec3(.73,.84,.58),age*.79);
      // The tide mark follows the channel level, not the origin of a block.
      coat*=mix(vec3(1.),vec3(.476,.558,.571),toe);
      diffuseColor.rgb *= coat*(.55+.51*smoothstep(-.91,.57,weathering.z));
    `,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `
      #include <normal_fragment_begin>
      normal=normalize(mix(normal,mat3(viewMatrix)*rockFace,.56));
      `,
        )
  }
  return shadeGround(m)
}

// A path sometimes runs inside the nominal OSM width. Scan from the water
// outwards for its inner shoulder. Never build a course across a bridge.
function abutment(x, z, nx, nz, width) {
  if (roadMargin(x, z) < -2.21 && plantRoom(x, z) > 2.22) return 0
  const limit = min(3.67, 0.5 * width - 0.79)
  const steps = Math.ceil(limit / 0.264)
  for (let i = steps; i >= 0; i--) {
    const d = (limit * i) / steps,
      u = x - nx * d,
      v = z - nz * d
    if (roadMargin(u, v) < -0.379 && plantRoom(u, v) > 0.542) continue
    if (i === steps || roadMargin(u, v, true) > -0.742) return -1
    return (limit * (i + 1)) / steps
  }
  return 0
}

export function riverbanks(grit, moss, time) {
  const bankCasters = []
  const rock = boulder(),
    mat = riverStone(grit, moss)
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })
  depth.onBeforeCompile = chipStone
  const gritColors = [
    0xc5c0b5, 0xd1d3cd, 0xe2deca, 0xb4b6b0, 0xd6c3af, 0xc8c2bc, 0xdedbd1,
  ]
  const bank = new Map(),
    greenery = new Map()
  const o = new T.Object3D(),
    color = new T.Color(),
    flow = {}
  let seed = 577395
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const cell = 24
  function add(list, x, y, z, ax, ay, az, w, h, d, v, level, round, course) {
    const k = Math.floor(x / cell) * 1000 + Math.floor(z / cell)
    if (!list.has(k)) list.set(k, [])
    list.get(k).push([x, y, z, ax, ay, az, w, h, d, v, level, round, course])
  }
  function stone(
    x,
    y,
    z,
    w,
    h,
    d,
    angle,
    level,
    round,
    base = false,
    tint,
    course,
  ) {
    if (base) {
      const extension = max(0, (y - 0.905 * h - surface(x, z) + 0.071) / 1.905)
      y -= extension
      h += extension
    }
    const tip = 0.12 + 0.29 * round
    const radius = 1.24 * hypot(w, d) + tip * h
    const room = plantRoom(x, z) - 0.13
    let pavement = -roadMargin(x, z)
    if (pavement < radius) {
      // A long capstone aligned with the pavement can still fit. Check the
      // shoulders and trim only its depth, preserving the length of the face.
      const dx = 1.16 * d * sin(angle),
        dz = 1.16 * d * cos(angle)
      const reach = min(
        pavement,
        -roadMargin(x + dx, z + dz),
        -roadMargin(x - dx, z - dz),
      )
      if (reach > tip * h + 0.184) {
        w = min(w, (reach - tip * h) / 1.16)
        pavement = radius
      }
    }
    const scale = min(1, room / radius, pavement / radius)
    if (scale < 0.43) return
    if (readStream(x, z, flow)) level = flow.level
    add(
      bank,
      x,
      y,
      z,
      (rand() - 0.5) * tip,
      angle,
      (rand() - 0.5) * tip,
      w * scale,
      h,
      d * scale,
      tint ?? gritColors[Math.floor(rand() * gritColors.length)],
      level,
      round,
      course,
    )
  }
  const edge = {}

  function station(s, r, a, side, width, span, village) {
    const ux = sin(a),
      uz = cos(a),
      nx = uz * side,
      nz = -ux * side
    let u = s + nx * width * 0.5,
      v = r + nz * width * 0.5
    if (u < -793 || u > 594 || v < -1394 || v > 594) return
    // The water wheel, trestles and mill have their own masonry.
    if (u > 50.3 && u < 56.8 && v > 182.4 && v < 192.6) return
    if (abs(riverMargin(u, v, null, true)) > 0.19) return
    const shift = abutment(u, v, nx, nz, width)
    if (shift < 0) return
    u -= nx * shift
    v -= nz * shift
    riverMargin(u, v, edge, true)
    const rim =
      shift > 0
        ? max(ground(u, v), ground(u + 0.41 * nx, v + 0.41 * nz) - 0.021)
        : ground(u, v)
    const wet = min(edge.level, rim - 0.26)
    const height = rim - wet
    const loose = rand()
    const laid = shift > 0 || (village && r > 17 && r < 207 && s < 74)
    const n = min(5, max(1, Math.round(height / (laid ? 0.445 : 0.512))))
    const h = height / n
    const reach = min(
      shift > 0 ? 0.516 : 0.703,
      (width * 0.5 - 0.64 - shift) * 0.59,
    )
    // When a wall skirts a house the upper blocks cannot lean back into the
    // foundation. Seat these directly over the wider lower course.
    const backing = min(0.141, max(0, 0.913 - plantRoom(u, v)) * 0.35)
    if (village || loose < 0.72)
      for (let k = 0; k < n; k++) {
        const chip = sin(u * 8.13 + v * 5.61 + 1.9 * k)
        const fit = cos(u * 4.48 - v * 6.23 + 2.9 * k)
        const inset =
          (1 - (k + 0.28) / n) * reach +
          0.08 * rand() +
          0.064 * chip +
          (k ? backing : 0)
        const seam = 0.235 * (k % 2) + 0.071 * fit
        const x = u - nx * inset + ux * seam,
          z = v - nz * inset + uz * seam
        // Break joints between courses and vary the exposed upper edge.
        const half = h * (0.589 + 0.088 * rand() + 0.046 * fit)
        const y = wet + h * (k + 0.44 + 0.058 * chip)
        stone(
          x,
          y,
          z,
          0.363 + 0.155 * rand() + 0.047 * fit,
          half,
          span * (1.051 + 0.117 * rand() - 0.063 * chip),
          a + (rand() - 0.5) * (laid ? 0.175 : 0.421) + 0.112 * fit,
          wet,
          laid ? 0.127 * rand() : 0.29 * rand() + 0.19,
          k === 0,
          undefined,
          village || laid ? k : k === 0 ? 'toe' : 'omit',
        )
      }
    if (loose > 0.49) {
      const count = 1 + Math.floor(rand() * 4)
      for (let j = 0; j < count; j++) {
        const reach =
          width < 4
            ? 0.52 + rand() * 0.55
            : 0.85 + rand() * (0.33 + loose * loose * 1.37)
        if (shift + reach > width * 0.5 - 0.34) continue
        const d = 0.119 + rand() ** 1.57 * 0.344
        const offset = (rand() - 0.5) * 1.39
        const b = u - nx * reach + ux * offset,
          c = v - nz * reach + uz * offset
        if (b > 50.3 && b < 56.8 && c > 182.4 && c < 192.6) continue
        if (riverMargin(b, c, edge, true) < 0.39 || roadMargin(b, c) > -0.1)
          continue
        const depth = d * (0.726 + 0.377 * rand())
        // Small pebbles sit on the bed. Only the larger boulders
        // rise through the water, rather than floating at its surface.
        stone(
          b,
          min(edge.level - 0.516, surface(b, c) - 0.024) + 0.676 * depth,
          c,
          d,
          depth,
          d * (1.09 + 0.531 * rand()),
          rand() * pi,
          edge.level,
          0.63 + 0.36 * rand(),
        )
      }
    }
    const cover =
      0.47 + 0.246 * sin(0.58 * v + 0.68 * u) + 0.135 * cos(u * 0.7 - 0.8 * v)
    if (rand() > cover) return
    const w = 0.34 + rand() * 0.84
    const back = 0.29 + 0.29 * rand()
    const X = u + nx * back,
      Z = v + nz * back
    if (
      plantRoom(u, v) < w * 0.55 ||
      plantRoom(X, Z) < w * 0.59 + 0.136 ||
      roadMargin(X, Z) > -w * 0.57 ||
      riverMargin(X, Z, null, true) > -0.23
    )
      return
    // A clump of curved blades reads from above the bridges as well as
    // along the water. Retain the two old orientation samples downstream.
    const turn = a + rand() * 0.54,
      tint = rand() < 0.5 ? 0xdce5b5 : 0xcad6b5
    const bend = rand() * 0.116 - 0.073
    const depth = w * (0.62 + rand() * 0.32)
    add(
      greenery,
      X,
      surface(X, Z),
      Z,
      -0.08,
      turn,
      bend,
      w,
      w * 0.526,
      depth,
      tint,
    )
  }
  const settled = (x, z) => x > -117 && x < 162 && z > -53 && z < 340
  for (const [, path, width] of osm.water) {
    if (width < 2) continue
    let previous
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [X, Z] = path[i]
      const length = hypot(X - x, Z - z)
      if (length < 0.14) continue
      const ux = (X - x) / length,
        uz = (Z - z) / length,
        a = Math.atan2(ux, uz)
      for (const side of [-1, 1]) {
        let size = 0.31 + 0.347 * rand()
        for (let t = rand() * 0.47; t < length;) {
          const s = x + t * ux,
            r = z + t * uz
          const village = settled(s, r),
            span = size
          size = 0.29 + 0.413 * rand()
          t +=
            (size + span) * 0.86 +
            (!village && rand() < 0.42 ? rand() * 3.73 : 0)
          station(s, r, a, side, width, span, village)
        }
      }
      // A convex bank follows an arc around the OSM node. Two offset
      // straight reaches alone leave a wedge of exposed soil at each bend.
      if (previous !== undefined && settled(x, z)) {
        const turn = Math.atan2(sin(a - previous), cos(a - previous))
        const arc = abs(turn) * width * 0.5,
          count = Math.round(arc / 0.846)
        const saved = seed
        for (let j = 0; j < count; j++) {
          const tangent = previous + (turn * (j + 0.5)) / count
          station(
            x,
            z,
            tangent,
            -Math.sign(turn),
            width,
            arc / (2 * count) + 0.047,
            true,
          )
        }
        seed = saved
      }
      previous = a
    }
  }
  // Broad, shallow treads of local granite. Follow the existing bed and set
  // each successive top from the previous tread, including the submerged
  // toe. Keep variations local so adding another entrance never reseeds the
  // miles of neighbouring masonry.
  for (const [x, z, dx, dz] of landings) {
    const angle = Math.atan2(-dz, dx)
    const steep = surface(x, z) - surface(x + dx * 2.5, z + dz * 2.5) > 1.69
    let last = surface(x, z) + 0.067
    for (let j = 0; j < 12; j++) {
      const fit = sin(x * 0.9 + z * 0.42 + j * 4.23)
      const t = 0.54 + (steep ? 0.311 : 0.36) * j,
        s = 0.051 * fit
      const a = x + dx * t - dz * s,
        b = z + dz * t + dx * s
      const bed = surface(a, b)
      if (
        !readStream(a, b, flow) ||
        plantRoom(a, b) < 1.1 ||
        roadMargin(a, b) > -1
      )
        continue
      const top = max(bed + 0.093, last - (steep ? 0.189 : 0.176))
      const h = max(0.153, (top - bed + 0.162) * 0.54)
      add(
        bank,
        a,
        top - 0.94 * h,
        b,
        0.013 * fit,
        angle + 0.038 * fit,
        -0.088 + 0.025 * fit,
        0.325 + 0.018 * fit,
        h,
        0.723 + 0.057 * fit,
        gritColors[(j + Math.floor(abs(x))) % gritColors.length],
        flow.level,
        0.088,
        'step',
      )
      last = top
      if (top < flow.level - 0.285 && top - bed < 0.161) break
    }
    // Weathered cheeks fade into loose shingle. Their highest edges stay
    // outside the footway, on either side of the usable step.
    for (const side of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        const fit = cos(x + z * 8.57 + side * j * 4.49),
          t = 0.63 + j * 0.354 + 0.036 * fit
        const s = side * (1.032 + 0.046 * fit)
        const a = x + dx * t - dz * s,
          b = z + dz * t + dx * s
        if (
          !readStream(a, b, flow) ||
          plantRoom(a, b) < 0.79 ||
          roadMargin(a, b) > -0.74
        )
          continue
        const bed = surface(a, b)
        const top = bed + 0.105 + 0.046 * fit
        // The downhill end of the block is deeper than its back. Extend it
        // into the next riser; a row resting only at each centre can appear
        // to hang above the exposed hillside when seen from the stream.
        const foot = surface(a + dx * 0.429, b + dz * 0.429)
        const h = max(0.158, (top - foot + 0.156) * 0.554)
        add(
          bank,
          a,
          top - 0.94 * h,
          b,
          0.075 * fit,
          angle + 0.17 * fit,
          -0.127,
          0.31 + 0.042 * fit,
          h,
          0.36 + 0.03 * fit,
          gritColors[(j + 2 + side) % gritColors.length],
          flow.level,
          0.26 + 0.2 * fit,
          'step',
        )
        if (j === 0 && bed > flow.level + 0.058 && fit < 0.78) {
          const w = 0.505 - 0.154 * fit
          const u = a - side * dz * 0.38,
            v = b + side * dx * 0.38
          if (plantRoom(u, v) < 0.65 || roadMargin(u, v) > -0.59) continue
          add(
            greenery,
            u,
            surface(u, v),
            v,
            0.05 * fit,
            t * 6.8,
            0.214 * fit,
            w,
            w * 0.552,
            w * 0.71,
            0xf1eece,
            0,
            0,
            'step',
          )
        }
      }
    }
  }
  const mouth = creekMouths(osm.water)
  function upload(list, shape, material, radius, wide = true) {
    for (const points of list.values()) {
      let g = shape,
        data
      if (material === mat) {
        g = new T.BufferGeometry()
        g.setIndex(shape.index)
        for (const [k, v] of Object.entries(shape.attributes))
          g.setAttribute(k, v)
        data = new T.InstancedBufferAttribute(
          new Float32Array(points.length * 3),
          3,
        )
        g.setAttribute('mineral', data)
      }
      const batch = new T.InstancedMesh(g, material, points.length)
      let i = 0
      for (let [
        x,
        y,
        z,
        ax,
        ay,
        az,
        w,
        h,
        d,
        tint,
        level,
        round,
        course,
      ] of points) {
        // Consume the original weathering sample before opening the gap so
        // a newly uncovered tributary never reshuffles the downstream stone.
        const tread = course === 'step'
        const chip =
          tread || course === 'brook'
            ? sin(x * 3.111 + z * 1.7)
            : data
              ? 2 * rand() - 1
              : 0
        const extent = data ? hypot(w, d) : max(w, d) * 0.56
        if (
          wide &&
          !tread &&
          (course === 'omit' || mouth(x, z, extent) || opening(x, z, extent))
        )
          continue
        if (course === 'toe') {
          // Away from the village avoid isolated towers of dressed stone.
          // A single worn block settles into the slope at the waterline.
          const base = surface(x, z)
          h = min(0.635, max(h, 0.277 + 0.114 * chip), min(w, d) * 1.36)
          y = min(y + 0.092 * chip, base + h * 0.67)
          round = 0.62 + 0.26 * chip
          ax += 0.154 * chip
          az -= 0.092 * chip
        } else if (course > 0) {
          // A bridge or a house can trim away a lower course. Embed the
          // remaining block in soil or masonry instead of leaving it aloft.
          const support = max(surface(x, z), stoneTop(x, z))
          const gap = y - 0.78 * h - support
          if (gap > 0.04) {
            if (gap > h * 1.62) continue
            y -= 0.56 * gap
            h += 0.62 * gap
          }
        }
        o.position.set(x, y, z)
        o.rotation.set(ax, ay, az, 'YXZ')
        o.scale.set(w, h, d)
        o.updateMatrix()
        batch.setMatrixAt(i, o.matrix)
        if (data) {
          data.setXYZ(i, level, chip, round)
          if (w >= 0.111 && d >= 0.111 && h >= 0.067)
            registerBankStone(batch, i)
        }
        batch.setColorAt(i++, color.setHex(tint))
      }
      if (!i) continue
      batch.count = i
      batch.computeBoundingSphere()
      if (data) batch.boundingSphere.radius += 0.33
      const c = batch.boundingSphere.center
      batch.userData.tile = [c.x, c.z, radius + batch.boundingSphere.radius]
      // Only the main 24 m rock sections cast. Small creek gravel,
      // individual sedges and bankside grass remain receivers only.
      if (data && wide) {
        batch.castShadow = true
        batch.customDepthMaterial = depth
        batch.computeBoundingBox()
        batch.boundingBox.expandByScalar(0.4)
        bankCasters.push(batch)
      }
      batch.receiveShadow = true
      scene.add(batch)
    }
  }
  upload(bank, rock, mat, 54)
  const rush = sedges()
  // Reserve just the footway, after placing its edging. The intervening
  // water must still sound wet, so do not override the ground material.
  for (const [x, z, dx, dz] of landings)
    reserveGround(x + 1.52 * dx, z + 1.52 * dz, Math.atan2(dx, dz), 1.52, 4.34)

  // Hanging fronds can root in a stone joint. Where a bend has no capstone,
  // use the actual cut bank rather than leaving the root over open water.
  function joint(x, z) {
    return max(surface(x, z), stoneTop(x, z) - 0.026)
  }
  riverGroves(surface, joint)
  // Reuse the same geometry, photograph, material and batching. Pebbles can
  // cull much nearer than retaining walls and have a separate random stream.
  bank.clear()
  const smallRushes = new Map()
  seed = 412031
  creekBanks(osm.water, surface, stone, (...args) => add(smallRushes, ...args))
  // The western brook adds small groups into existing batches. Do not
  // advance the mineral variation for a single stone outside this reach.
  const before = seed
  westBrook(osm.water, surface, stone, upload, rush.material, mat, time)
  seed = before
  upload(bank, rock, mat, 28, false)
  upload(smallRushes, rush.shape, rush.material, 34, false)

  // The taller riverside reeds are sampled by the world after its roadside
  // planting. Share one instanced batch per reach with the smaller sedges,
  // instead of a pair of crossed billboards per plant.
  return (clumps) => {
    for (const [x, z, a, w, d] of clumps) {
      const spread = max(w, d)
      if (
        plantRoom(x, z) < spread * 0.61 + 0.054 ||
        roadMargin(x, z) > -spread * 0.595
      )
        continue
      const lean = sin(x * 13.2 + z * 6.2)
      add(
        greenery,
        x,
        surface(x, z),
        z,
        0.108 * lean,
        a + 0.76 * lean,
        0.076 * lean,
        w,
        spread * (0.413 + 0.058 * lean),
        d,
        lean > 0.29 ? 0xeaf0b6 : 0xc0d1be,
      )
    }
    upload(greenery, rush.shape, rush.material, 49)
    return bankCasters
  }
}
