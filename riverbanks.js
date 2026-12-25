// Rough, mossy revetments along the village reach. Outside the village the
// same stones occur in loose groups under grass rather than in courses.
import { T, scene, pi, ground } from './engine.js'
import { plantRoom } from './planting.js'
import { osm } from './terrain.js'
import { riverMargin, roadMargin } from './collision.js'
import { riverGroves } from './bamboo.js'
import { readStream } from './riverSurface.js'

const { min, max, sin, cos, hypot, abs } = Math
// ground() retains the uncut elevation for navigation. Read only the lowered
// vertices of the already-built river mesh, keeping its one-metre diagonal.
// This temporary lookup is released when the last bank has been planted.
function bankSurface() {
  const lowered = new Map()
  const key = (x, z) => x * 4096 + z
  for (const tile of scene.children) {
    const g = tile.isLOD ? tile.levels[0]?.object.geometry : tile.geometry
    const road = g?.attributes.road
    if (!road) continue
    const p = g.attributes.position
    for (let i = 0; i < road.count; i++) {
      if (road.getZ(i) <= 0) continue
      const x = p.getX(i),
        z = p.getZ(i)
      if (Number.isInteger(x) && Number.isInteger(z))
        lowered.set(key(x, z), p.getY(i))
    }
  }
  const height = (x, z) => lowered.get(key(x, z)) ?? ground(x, z)
  function surface(x, z) {
    const u = Math.floor(x),
      v = Math.floor(z),
      a = x - u,
      b = z - v
    const X = height(u + 1, v),
      Z = height(u, v + 1)
    return a + b <= 1
      ? height(u, v) * (1 - a - b) + X * a + Z * b
      : height(u + 1, v + 1) * (a + b - 1) + X * (1 - b) + Z * (1 - a)
  }
  return { surface, release: () => lowered.clear() }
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

function riverStone(grit, moss) {
  const m = new T.MeshLambertMaterial({ map: grit })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.lichen = { value: moss }
    shader.vertexShader =
      'attribute vec2 chip; attribute vec3 mineral; varying vec3 stone,weathering;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      // Squarer hand-cut courses, softer cobbles at the foot of the wall.
      float roll=mineral.z;
      float seed=mineral.y;
      transformed.xz*=1.+.097*chip*seed-abs(position.y)*roll*.246;
      transformed.y+=.071*chip.x*seed+.092*position.x*chip.y;
      transformed.xz+=.063*position.y*vec2(seed,chip.y);
      stone=(instanceMatrix*vec4(transformed,1.)).xyz;
      weathering=vec3(stone.y-mineral.x,seed,transformed.y);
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
  return m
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

export function riverbanks(grit, moss, leaves) {
  const { surface, release } = bankSurface()
  const rock = boulder(),
    mat = riverStone(grit, moss)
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
  function add(list, x, y, z, ax, ay, az, w, h, d, v, level, round) {
    const k = Math.floor(x / cell) * 1000 + Math.floor(z / cell)
    if (!list.has(k)) list.set(k, [])
    list.get(k).push([x, y, z, ax, ay, az, w, h, d, v, level, round])
  }
  function stone(x, y, z, w, h, d, angle, level, round, base = false) {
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
      gritColors[Math.floor(rand() * gritColors.length)],
      level,
      round,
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
    if (abs(riverMargin(u, v)) > 0.19) return
    const shift = abutment(u, v, nx, nz, width)
    if (shift < 0) return
    u -= nx * shift
    v -= nz * shift
    riverMargin(u, v, edge)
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
        if (riverMargin(b, c, edge) < 0.39 || roadMargin(b, c) > -0.1) continue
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
      riverMargin(X, Z) > -0.23
    )
      return
    const y = surface(X, Z) + 0.116 * w
    for (let j = 0; j < 2; j++)
      add(
        greenery,
        X,
        y,
        Z,
        -0.08,
        a + j * 1.62 + rand() * 0.54,
        0.025,
        w,
        w * 0.583,
        1,
        rand() < 0.5 ? 0xc2c482 : 0xabb379,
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
  function upload(list, shape, material, radius) {
    for (const points of list.values()) {
      let g = shape,
        data
      if (list === bank) {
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
      for (const [x, y, z, ax, ay, az, w, h, d, tint, level, round] of points) {
        o.position.set(x, y, z)
        o.rotation.set(ax, ay, az, 'YXZ')
        o.scale.set(w, h, d)
        o.updateMatrix()
        batch.setMatrixAt(i, o.matrix)
        if (data) data.setXYZ(i, level, 2 * rand() - 1, round)
        batch.setColorAt(i++, color.setHex(tint))
      }
      batch.computeBoundingSphere()
      if (data) batch.boundingSphere.radius += 0.33
      const c = batch.boundingSphere.center
      batch.userData.tile = [c.x, c.z, radius + batch.boundingSphere.radius]
      batch.receiveShadow = true
      scene.add(batch)
    }
  }
  upload(bank, rock, mat, 54)
  upload(greenery, new T.PlaneGeometry(), leaves, 62)
  // Hanging fronds can root in a stone joint. Where a bend has no capstone,
  // use the actual cut bank rather than leaving the root over open water.
  function joint(x, z) {
    let y = surface(x, z)
    for (
      let i = Math.floor((x - 0.9) / cell);
      i <= Math.floor((x + 0.9) / cell);
      i++
    )
      for (
        let j = Math.floor((z - 0.9) / cell);
        j <= Math.floor((z + 0.9) / cell);
        j++
      ) {
        const stones = bank.get(i * 1000 + j)
        if (!stones) continue
        for (const [a, b, c, , r, , w, h, d] of stones) {
          const dx = x - a,
            dz = z - c
          if (abs(dx) > 0.9 || abs(dz) > 0.9 || b + h < y) continue
          const u = dx * cos(r) - dz * sin(r),
            v = dx * sin(r) + dz * cos(r)
          if (abs(u) < w * 0.62 && abs(v) < d * 0.62) y = max(y, b + 0.746 * h)
        }
      }
    return y
  }
  riverGroves(surface, joint)
  release()
}
