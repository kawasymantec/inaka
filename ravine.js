// The two rock ledges and the shallow beach occupy a short reach of the
// tributary. Keep both sides within the high-resolution terrain at the pool.
import { T, ground, photo } from './engine.js'
import { cutEscarpment } from './escarpment.js'
import { roadMargin, riverMargin } from './collision.js'
import { adjustGround } from './terrain.js'
import { registerStone, stoneTop } from './bankFooting.js'
import {
  falls,
  fallsPoint,
  fallsDistance,
  fallsAcross,
  fallsWidth,
  fallsLevel,
} from './fallsProfile.js'
import { sedges } from './sedges.js'
import { readStream } from './riverSurface.js'

const { min, max, abs, sin, cos, pow, sign, PI, exp } = Math
const smooth = T.MathUtils.smoothstep
const yaw = Math.atan2(falls.dx, falls.dz)
const cut = (v, h) => exp((-v * v) / (h * h))

export function gradeRavine() {
  cutEscarpment({ ground, adjustGround, roadMargin, riverMargin })
  for (let x = -197; x < -161; x++)
    for (let z = 513; z < 550; z++) {
      const u = fallsAcross(x, z),
        d = fallsDistance(x, z),
        a = abs(u)
      if (d < -13 || d > 9 || a < 2 || a > 12) continue
      const left = u > 0
      // Low outcrops continue under a thin mantle of soil on the upper bank.
      // Keep the near approach on a much gentler grade.
      const ledge = left ? 2.7 * cut(d + 1.8, 4.17) : 3.7 * cut(d - 0.63, 5.27)
      const hill = cut(a - 5.08, 3.77) * smooth(a, 2, 3.68)
      const fringe =
        smooth(12 - a, 0, 3) * smooth(9 - d, 0, 3) * smooth(13 + d, 0, 3)
      let delta =
        fringe *
        hill *
        ledge *
        (1 + 0.103 * sin(x + z * 0.6) + 0.079 * cos(z * 2))
      if (left && d > 4)
        delta -= 0.38 * cut(d - 6.2, 1.17) * cut(u - 2.64, 1.19)
      if (abs(delta) > 0.001) adjustGround(x, z, delta)
    }
}
function rockMaterial() {
  const mat = new T.MeshLambertMaterial({
    map: photo('andesite').map,
    vertexColors: true,
  })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 outcrop;varying vec2 surface;attribute vec2 stratum;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\noutcrop=position;surface=stratum;',
      )
    shader.fragmentShader =
      'varying vec3 outcrop;varying vec2 surface;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec3 face=normalize(cross(dFdx(outcrop),dFdy(outcrop)));
        vec3 w=abs(face);w*=w;w*=w;w/=max(.001,w.x+w.y+w.z);
        vec3 p=outcrop*.551+surface.y*vec3(.61,1.174,.24);
        p+=.049*sin(p.zxy*3.22+sin(p.yzx*2.9));
        vec3 grain=texture2D(map,p.zy).rgb*w.x+texture2D(map,p.xz).rgb*w.y+texture2D(map,p.xy).rgb*w.z;
        vec3 crust=texture2D(map,vec2(p.x+p.y*.54,p.z-p.y*.472)*.493).rgb;
        float layer=.361*sin(dot(p,vec3(8.7,4.931,6.4)))+.559*cos(4.8*p.z-1.597*p.y+1.7*sin(3.4*p.x));
        float luma=dot(grain,vec3(.365,.52,.115));
        float rough=luma-.081;
        float wet=1.-smoothstep(.06,.46,surface.x+rough*.95);
        float moss=smoothstep(.26,.487,crust.g+face.y*.222+.152*surface.y+.08*layer+.124*crust.r+.43*rough-.087*wet);
        vec3 velvet=grain*vec3(1.228,2.095,.798)+vec3(.009,.033,.012);
        float cracks=sin(6.1*p.y+.61*p.x+.52*p.z+1.1*sin(p.z+1.5*p.x)+rough*6.7);
        float joint=1.-.31*smoothstep(.81,.99,cracks);
        vec3 basalt=grain*vec3(1.073,1.175,1.29)+vec3(.003,.007,.011);
        basalt*=joint*mix(vec3(1.),vec3(.469,.554,.566),wet);
        diffuseColor.rgb*=mix(basalt,velvet,moss)*(.93+.087*layer);
        float bump=luma+.087*layer;
        float sheen=(.27+.73*wet)*(1.-moss);
      `,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `
        #include <normal_fragment_begin>
        normal=normalize(mix(normal,mat3(viewMatrix)*face,.23)+vec3(rough,rough*.437,rough*-.66));
        normal=normalize(normal+vec3(-dFdx(bump),-dFdy(bump),0.)*2.62);
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        float glint=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
        outgoingLight+=sheen*(.007+glint*.21)*vec3(.66,.828,.93)*
          min(1.,reflectedLight.directDiffuse.g*6.1+reflectedLight.indirectDiffuse.g*2.9);
        #include <opaque_fragment>
      `,
        )
  }
  return mat
}

const stoneProfile = (x, power) => sign(x) * pow(abs(x), power)

export function rockFace(parent, random) {
  const a = [],
    stone = [],
    grain = []
  const rot = new T.Euler(),
    v = new T.Vector3(),
    c = new T.Color()
  const profiles = [0, 1, 2, 3].map(
    (d) => new T.IcosahedronGeometry(1, d).attributes.position,
  )
  const water = {}
  function rock(d, u, y, width, height, depth, large = false) {
    const { x, z } = fallsPoint(d, u)
    // Local width runs across the stream. Angle the faces into fissures
    // without disturbing the collision footprint of larger stones.
    const round = large ? 0.526 + 0.459 * random() : 0.59 + 0.325 * random()
    const size = max(width, height, depth)
    const angle = yaw + (random() - 0.5) * (large ? 0.72 : 2.7)
    const tilt = (random() - 0.5) * (large ? 0.522 : 0.45)
    const bank = (random() - 0.5) * 0.346
    const key = random()
    rot.set(tilt, angle, bank, 'YXZ')
    const val = 0.801 + 0.506 * random()
    c.setRGB(
      val * (0.89 + 0.24 * random()),
      val,
      val * (0.91 + 0.141 * random()),
    )
    const profile =
      profiles[size > 0.971 ? 3 : size > 0.375 ? 2 : size > 0.156 ? 1 : 0]
    for (let i = 0; i < profile.count; i++) {
      const f = profile.getX(i),
        h = profile.getY(i),
        g = profile.getZ(i)
      const chip =
        0.081 * sin(4.17 * f - 2.21 * g + 1.6 * h + key * 14) +
        0.071 * cos(7 * g + 2 * f - 4.3 * h + key * 11)
      const t = h < -0.4 ? 0.967 : 0.928
      v.set(
        width * (stoneProfile(f, round) * (1 + chip) + 0.077 * h),
        height * (stoneProfile(h, 0.862 * round) * t + 0.76 * chip),
        depth * (stoneProfile(g, round) * (1 + 0.969 * chip) + 0.027 * f),
      ).applyEuler(rot)
      const ax = x + v.x,
        az = z + v.z,
        ay = y + v.y
      a.push(ax, ay, az)
      const shade = 0.53 + 0.47 * smooth(h, -0.711, 0.585)
      stone.push(c.r * shade, c.g * shade, c.b * shade)
      grain.push(ay - fallsLevel(fallsDistance(ax, az)), key)
    }
    if (size > 0.092)
      registerStone(x, y, z, width, height, depth, angle, tilt, bank, round)
  }
  // Jointed walls on either side of two irregularly exposed ledges.
  for (const side of [-1, 1]) {
    for (const [d, offset, w, h, l, rise] of [
      [-6.2, 0.35, 0.74, 0.817, 1.49, 0.56],
      [-4.19, 0.158, 0.89, 1.02, 1.26, 0.91],
      [-2.69, 0.17, 1.07, 1.88, 1.19, 1.4],
      [-1.27, 0.073, 1.06, 1.917, 0.91, 2.2],
      [-0.55, 0.11, 1.21, 1.93, 1.14, 2.06],
      [0.54, 0.24, 0.9, 1.45, 0.791, 1.53],
      [1.77, 0.084, 1.1, 1.693, 1.02, 1.51],
      [3.01, 0.212, 1.081, 2.17, 1.28, 2.317],
      [4.13, 0.179, 1.14, 1.667, 0.976, 2.47],
      [4.97, 0.082, 0.79, 1.49, 0.77, 1.84],
      [5.91, 0.081, 0.587, 0.747, 0.647, 1.07],
      [7.11, 0.102, 0.616, 0.671, 0.789, 0.94],
    ]) {
      if (side > 0 && d > 4.65) continue
      const station = d + 0.395 * (random() - 0.5) + side * 0.114
      const centre = 0.5 * fallsWidth(station)
      const u =
        (centre +
          w +
          offset -
          0.255 * random() +
          (side > 0 ? 0.382 * cut(d - 3.3, 2.06) : 0)) *
        side
      rock(
        station,
        u,
        fallsLevel(station) -
          h +
          rise +
          0.745 * random() -
          (side > 0 ? 1.39 * cut(d - 3.741, 1.54) : 0),
        w,
        h * 1.13,
        l,
        true,
      )
    }
    for (let i = 0; i < 22; i++) {
      const d = random() * 14.26 - 8
      if (side === 1 && d > 3.418) continue
      const offset = 1.85 + random() * 3.71
      const u = side * (0.5 * fallsWidth(d) + offset)
      const { x, z } = fallsPoint(d, u)
      const w = 0.46 + 1.315 * random()
      rock(
        d,
        u,
        ground(x, z) - 0.348 * w,
        w,
        0.653 + 1.151 * w * random(),
        w * (0.74 + 0.62 * random()),
        true,
      )
    }
    for (let i = 0; i < 119; i++) {
      const d = random() * 16.4 - 8
      if (side > 0 && abs(d - 5.86) < 1.258) continue
      const radius = 0.035 + random() ** 3 * 0.438
      const at = fallsWidth(d) * 0.5 + radius * 0.48 - 0.148 + random() * 0.42
      const u = side * at
      const { x, z } = fallsPoint(d, u)
      const wet = readStream(x, z, water),
        level = wet ? water.level : fallsLevel(d)
      // A few centimetres of the stone must remain bedded on the
      // bank, including where the pool is deeper at the waterline.
      const y = min(
        level - 0.058 + random() * 0.24,
        (wet ? water.bed : ground(x, z)) + radius * 0.46,
      )
      rock(d, u, y, radius, 0.8 * radius, radius * (0.724 + 0.79 * random()))
    }
  }
  // Isolated stones interrupt the stream near the lips and the splash.
  for (const [d, u, w, h, l] of [
    [-4.2, 0.51, 0.269, 0.242, 0.239],
    [-3.82, -0.73, 0.38, 0.27, 0.293],
    [-0.691, -0.816, 0.47, 0.224, 0.55],
    [0.178, -0.24, 0.269, 0.092, 0.321],
    [1.278, 0.88, 0.352, 0.353, 0.27],
    [2.35, -0.95, 0.365, 0.194, 0.247],
    [4.69, 1.49, 0.351, 0.273, 0.382],
    [5.871, -0.991, 0.334, 0.234, 0.415],
    [6.21, -0.754, 0.285, 0.2, 0.393],
    [7.66, 0.827, 0.334, 0.313, 0.543],
  ]) {
    rock(d, u, fallsLevel(d) - 0.082, w, h, l)
  }
  // A fan of gravel in the quieter corner of the lower pool. The last
  // flat rock is a step *into* the water, under the foam line.
  for (let i = 0; i < 120; i++) {
    const d = 4.336 + random() * 3.622
    const u = 0.423 + random() * 1.19
    const { x, z } = fallsPoint(d, u)
    if (!readStream(x, z, water) || water.depth < 0.192) continue
    const r = 0.028 + 0.106 * random() ** 2
    rock(d, u, water.bed, r, r * 0.632, r * 0.956)
  }
  // Expose the foot of the rock shelf all the way to the foam.
  // The gravel landing starts beyond d=5, leaving a walkable north bank.
  for (const [d, offset, w, h, l, drop] of [
    [0.76, 0.221, 0.654, 1.254, 0.765, 0.33],
    [1.82, 0.289, 0.668, 1.379, 0.74, 0.04],
    [2.767, 0.16, 0.631, 1.637, 0.917, 0.22],
    [3.632, 0.182, 0.779, 1.725, 0.86, 0.245],
    [4.172, 0.098, 0.518, 0.972, 0.646, 0.38],
  ])
    rock(d, 0.5 * fallsWidth(d) + offset, fallsLevel(d) - drop, w, h, l, true)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(a, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(stone, 3))
  geometry.setAttribute('stratum', new T.Float32BufferAttribute(grain, 2))
  geometry.computeVertexNormals()
  const o = new T.Mesh(geometry, rockMaterial())
  o.castShadow = o.receiveShadow = true
  parent.add(o)
  undergrowth(parent, random)
}

// One spray of divided fronds. Each leaflet has a fold and a drooping
// tip. The stems are rooted on the local upper surface of a crevice.
function fern(random) {
  const p = [],
    col = [],
    idx = []
  const tint = new T.Color()
  function point(x, y, z, tone) {
    p.push(x, y, z)
    col.push(tint.r * tone, tint.g * tone, tint.b * tone)
    return p.length / 3 - 1
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39996 + 0.49 * random(),
      c = cos(a),
      s = sin(a)
    const reach = 0.31 + 0.5 * random(),
      rise = 0.57 + random() * 0.52
    const arch = 0.474 + reach * 0.514
    tint.setHex([0x599037, 0x627e26, 0x7ca63a, 0x6f9129, 0x557425][i % 5])
    const x = (t) => c * reach * t,
      y = (t) => rise * t * (1.631 - arch * 1.338 * t) - 0.05,
      z = (t) => s * reach * t
    let prev
    for (let k = 0; k <= 9; k++) {
      const t = k / 9,
        l = 0.27 + 0.9 * t
      const w = 0.009 * (1 - 0.62 * t)
      const root = point(x(t) - s * w, y(t), z(t) + c * w, l)
      point(x(t) + s * w, y(t), z(t) - c * w, l)
      if (k) idx.push(prev, root, root + 1, prev, root + 1, prev + 1)
      prev = root
      if (!k || k === 9) continue
      for (const side of [-1, 1]) {
        const r = t + 0.024 * side
        const length =
          (0.074 + 0.117 * reach) *
          sin(r * 2.723 + 0.543) *
          (0.86 + 0.271 * random())
        const broad = 0.031 * (1 - 0.59 * r)
        const dark = 0.564 + 0.627 * r
        function tip(u, v, h, i) {
          const m = r + u * 0.133 + v * broad
          const d = side * length * u
          point(x(m) + d * -s, y(m) + h, z(m) + d * c, i * dark)
        }
        const j = p.length / 3
        tip(0, 0, 0, 0.816)
        tip(0.451, -1, 0.018, 0.85)
        tip(0.51, 0, 0.046, 1.238)
        tip(0.41, 1, 0.034, 0.974)
        tip(1, -0.079, -0.018 + 0.05 * random(), 1.396)
        idx.push(
          j,
          j + 1,
          j + 2,
          j,
          j + 2,
          j + 3,
          j + 1,
          j + 4,
          j + 2,
          j + 2,
          j + 4,
          j + 3,
        )
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
function undergrowth(parent, random) {
  const { shape, material } = sedges()
  const banks = new T.InstancedMesh(shape, material, 175)
  const woods = new T.InstancedMesh(fern(random), material, 68)
  banks.count = woods.count = 0
  const q = new T.Object3D(),
    tone = new T.Color(),
    surface = {}
  function tuft(m, d, u, w, h) {
    if (m.count >= m.instanceMatrix.count) return
    const { x, z } = fallsPoint(d, u)
    const y = readStream(x, z, surface) ? surface.bed : ground(x, z)
    const level = stoneTop(x, z)
    q.position.set(x, max(y, level) - 0.052, z)
    q.rotation.set(
      (random() - 0.5) * 0.29,
      random() * PI * 2,
      (random() - 0.5) * 0.26,
    )
    q.scale.set(w, h, w * (0.821 + 0.327 * random()))
    q.updateMatrix()
    m.setMatrixAt(m.count, q.matrix)
    m.setColorAt(
      m.count++,
      tone.setHSL(
        0.18 + 0.131 * random(),
        0.227 + 0.22 * random(),
        0.589 + 0.33 * random(),
      ),
    )
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 52; i++) {
      const d = -8.9 + random() * 18.81
      const u = side * (fallsWidth(d) * 0.5 + 0.328 + random() ** 2.5 * 3.83)
      if (side > 0 && d > 4.65 && abs(u) < 3.2) continue
      const w = 0.386 + random() * 0.655
      if (random() > 0.327) tuft(woods, d, u, w * 0.83, w * 0.936)
      for (let j = 0; j < 1.3 + random() * 1.22; j++) {
        const size = 0.259 + 0.571 * random()
        tuft(
          banks,
          d + 0.526 * (random() - 0.5),
          u + (random() - 0.5) * 0.641,
          size,
          size * (0.533 + 0.478 * random()),
        )
      }
    }
  }
  for (const part of [banks, woods]) {
    part.receiveShadow = true
    part.castShadow = true
    part.computeBoundingSphere()
    parent.add(part)
  }
}
