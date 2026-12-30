// A low mixed sward. Cell boundaries and the camera never set the direction
// of a blade. Roots stay on the same triangle as the material underfoot.
import { leafLight } from './leafLight.js'
import { T, camera, renderer, scene } from './engine.js'
import { collides, roadMargin, riverMargin } from './collision.js'
import { plantRoom } from './planting.js'
import { paddyLevel } from './irrigation.js'
import { pavementAt } from './surfaceMasks.js'
import { trackAt } from './farmLanes.js'
import { turfSample } from './turfGround.js'
import {
  closePlants,
  footRadius,
  footReach,
  groundZoom,
  plantFocus,
} from './gardenFlowers.js'
import { economical } from './quality.js'
import { weather } from './shower.js'

const { floor, abs, min, max, imul, cos, sin } = Math
const tau = 2 * Math.PI
const size = 2,
  density = 51
const cellKey = (i, j) => i * 2000 + j
const lawn = new Map()
const clip = new T.Frustum(),
  matrix = new T.Matrix4()
const eye = new T.Vector3(1e5, 0, 0),
  feetCenter = new T.Vector2(),
  quaternion = new T.Quaternion()
const timer = { value: 0 },
  moisture = { value: 0 },
  reach = { value: 1 }
const left = { value: new T.Vector3() },
  right = { value: new T.Vector3() }
const truck = { value: new T.Vector4() },
  cycle = { value: new T.Vector4() }
let grass, trefoil, fov, aspect

// Value noise varies with the soil at three scales. Re-use the same patches
// for the balance of colours, the density of the undergrowth and its height.
function seed(i, j) {
  let k = imul(i, 0x1b873593) ^ imul(j, 0x7fa7493)
  k = imul(k ^ (k >>> 16), 0x45d9f3b)
  return ((k ^ (k >>> 16)) >>> 0) / 4294967296
}
function soil(x, z) {
  const i = floor(x),
    j = floor(z),
    a = x - i,
    b = z - j
  const u = a * a * (3 - 2 * a),
    v = b * b * (3 - 2 * b)
  return (
    (1 - v) * ((1 - u) * seed(i, j) + u * seed(i + 1, j)) +
    v * ((1 - u) * seed(i, j + 1) + u * seed(i + 1, j + 1))
  )
}
const path = {},
  dirt = {}
function root(x, z) {
  const edge = -roadMargin(x, z)
  let trim = 1
  if (edge < 0.28) {
    if (!trackAt(x, z, path) || abs(path.across) > 0.247 || path.margin < 0.4)
      return 0
    trim = 0.67 - 0.85 * abs(path.across)
  } else {
    if ((pavementAt(x, z) ?? (edge < 0.64 ? 1 : 0)) > 0.171) return 0
    if (edge < 0.93) trim = 0.29 + (edge - 0.28) * 1.09
  }
  if (
    plantRoom(x, z) < 0.116 ||
    paddyLevel(x, z) ||
    riverMargin(x, z) > -0.264 ||
    !turfSample(x, z, dirt) ||
    collides(x, z, 0.08)
  )
    return 0
  // No grass on the paved bridge deck, including its pedestrian shoulders.
  if (
    abs(x - 77.95) < 7 &&
    abs(z - 22.65) < 7 &&
    max(
      abs(0.99827 * (x - 77.95) - 0.05872 * (z - 22.65)),
      abs(0.05872 * (x - 77.95) + 0.99827 * (z - 22.65)),
    ) < 6.7
  )
    return 0
  return trim * (1 - 0.39 * dirt.grade)
}

function grow(i, j) {
  let k = (seed(i, j) * 4294967296) | 0
  const rnd = () => ((k = imul(k, 1664525) + 1013904223) >>> 0) / 4294967296
  const list = []
  let top = -Infinity,
    bottom = Infinity
  for (let n = 0; n < size * size * density; n++) {
    const x = size * (i + rnd()),
      z = size * (j + rnd())
    const shade = soil(x * 0.38, z * 0.38)
    const clump =
      0.42 * shade +
      0.39 * soil(x * 1.92 + 21, z * 1.76 - 18) +
      0.19 * soil(x * 6, z * 6)
    if (clump < 0.172 + rnd() * 0.484) continue
    const trim = root(x, z)
    if (!trim) continue
    const fresh = 0.21 + 0.51 * shade + 0.28 * soil(z * 2.6, x * 2.6)
    const dry = min(1, max(0, 0.54 + 0.635 * rnd() - 1.122 * fresh))
    const fallow = soil(x * 0.213 + 2, z * 0.213 - 31)
    const height =
      trim *
      (0.037 + 0.135 * clump * clump + 0.07 * fallow * fallow) *
      (0.64 + 0.78 * rnd())
    const clover = soil(x * 0.91 - 3, z * 0.91 + 9) > 0.498 + rnd() * 0.624
    const angle = tau * rnd(),
      range = 4.78 + 5.29 * rnd() ** 2
    const width = 0.78 + 0.63 * rnd()
    list.push(
      x,
      dirt.y - 0.006,
      z,
      height,
      cos(angle) * width,
      sin(angle) * width,
      dry,
      clover ? -range : range,
    )
    top = max(dirt.y, top)
    bottom = min(dirt.y, bottom)
  }
  if (!list.length) return { roots: [] }
  const box = new T.Box3(
    new T.Vector3(i * size - 0.28, bottom - 0.08, j * size - 0.28),
    new T.Vector3((i + 1) * size + 0.28, top + 0.41, (j + 1) * size + 0.28),
  )
  return { box, roots: new Float32Array(list) }
}

// Meshes are normalized to plant height. Each bent leaf has a wide
// sheath and a narrow outer section ending in a single tip. The broader
// trifoliate leaves have a central fold to catch the sky along one edge.
function leaves(clover) {
  const p = [],
    c = [],
    normals = [],
    tri = [],
    leaf = []
  let k = clover ? 83281372 : 1363486739
  const rand = () => ((k = imul(k, 1664525) + 1013904223) >>> 0) / 4294967296
  const n = clover ? 3 : 9
  for (let i = 0; i < n; i++) {
    const angle = i * 2.39996 + 0.55 * rand()
    const u = cos(angle),
      v = sin(angle)
    const x = (rand() - 0.5) * 0.432,
      z = (rand() - 0.5) * 0.432
    const rise = 0.63 + 0.57 * rand()
    const broad = 0.38 + 0.776 * rand()
    const width = 0.023 + 0.028 * rand()
    const light = 0.72 + 0.421 * rand()
    const tone = clover ? new T.Color(0x70933c) : new T.Color(0x78923c)
    function vert(a, b, h, l, w = 0) {
      p.push(x + u * a + v * b, rise * h, z + v * a - u * b)
      leaf.push(i + 0.1)
      c.push(tone.r * l * light, tone.g * l * light, tone.b * l * light)
      normals.push(u * 0.38 + v * w, 1, v * 0.38 - u * w)
    }
    const first = p.length / 3
    if (!clover) {
      vert(0, -width, -0.126, 0.147)
      vert(0, width, -0.126, 0.173)
      vert(0.254 * broad, -width * 0.691, 0.584, 0.704, -0.31)
      vert(0.254 * broad, width * 0.691, 0.584, 0.813, 0.31)
      vert(broad, 0, 0.946 - 0.28 * broad + 0.15 * rand(), 1.381)
      tri.push(
        first,
        first + 1,
        first + 2,
        first + 1,
        first + 3,
        first + 2,
        first + 2,
        first + 3,
        first + 4,
      )
    } else {
      const stalk = 0.27 + broad * 0.22
      vert(0, -0.021, -0.071, 0.246)
      vert(0, 0.021, -0.071, 0.236)
      vert(stalk, 0, 0.523, 0.59)
      tri.push(first, first + 1, first + 2)
      for (let j = -1; j <= 1; j++) {
        const a = p.length / 3
        const m = 1.924 * j
        for (const [A, B, h, L] of [
          [0, 0, 0, 0.583],
          [0.187, -0.126, 0.016, 0.8],
          [0.19, 0, 0.078, 1.1],
          [0.187, 0.126, 0.021, 0.91],
          [0.319, -0.059, 0.09, 1.16],
          [0.332, 0.056, 0.079, 1.14],
        ])
          vert(
            stalk + A * cos(m) - B * sin(m),
            A * sin(m) + B * cos(m),
            0.512 + h + 0.116 * A,
            L,
            2.6 * B,
          )
        tri.push(
          a,
          a + 1,
          a + 2,
          a + 2,
          a + 3,
          a,
          a + 1,
          a + 4,
          a + 2,
          a + 2,
          a + 5,
          a + 3,
          a + 2,
          a + 4,
          a + 5,
        )
      }
    }
  }
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  g.setAttribute('blade', new T.Float32BufferAttribute(leaf, 1))
  g.setIndex(tri)
  const data = new T.InstancedInterleavedBuffer(
    new Float32Array(8 * (clover ? 4096 : 13948)),
    8,
  )
  data.setUsage(T.DynamicDrawUsage)
  g.setAttribute('root', new T.InterleavedBufferAttribute(data, 4, 0))
  g.setAttribute('species', new T.InterleavedBufferAttribute(data, 4, 4))
  g.instanceCount = 0
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (shader) => {
    leafLight(shader)
    Object.assign(shader.uniforms, {
      meadowTime: timer,
      moisture,
      leftFoot: left,
      rightFoot: right,
      truck,
      cycle,
      reach,
      plantFocus,
    })
    shader.vertexShader =
      `
    ${closePlants}
    uniform float meadowTime,moisture,reach;
    uniform vec3 leftFoot,rightFoot;
    uniform vec4 truck,cycle;
    attribute vec4 root,species;
    attribute float blade;
    ` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
        mat2 turn=mat2(species.xy,vec2(-species.y,species.x));
        vec3 objectNormal=normal;
        objectNormal.xz=turn*normal.xz;
      `,
        )
        .replace(
          '#include <begin_vertex>',
          `
        vec2 xz=root.xz;
        float dist=distance(cameraPosition.xz,xz);
        float end=abs(species.w)*reach;
        float lod=max(atFeet(xz,dist),1.-smoothstep(end*.55,end,dist));
        // Press only under a planted shoe. Leaves can stand between
        // the feet, and flex back when Haru lifts her heel.
        vec2 dl=xz-leftFoot.xy,dr=xz-rightFoot.xy;
        float l=(1.-smoothstep(.062,.207,length(dl)))*leftFoot.z;
        float r=(1.-smoothstep(.062,.207,length(dr)))*rightFoot.z;
        float stomp=max(l,r);
        vec2 foot=dl*l+dr*r;
        vec2 wheel=mat2(truck.w,truck.z,-truck.z,truck.w)*(xz-truck.xy);
        float tire=(1.-smoothstep(.101,.225,abs(abs(wheel.x)-.648)))*
                   (1.-smoothstep(.16,.344,min(abs(wheel.y+.905),abs(wheel.y-1.017))));
        vec2 hub=mat2(cycle.w,cycle.z,-cycle.z,cycle.w)*(xz-cycle.xy);
        float tread=(1.-smoothstep(.032,.119,abs(hub.x)))*
                    (1.-smoothstep(.057,.181,abs(abs(hub.y)-.528)));
        float bend=max(stomp,max(tire,tread));
        float q=position.y;
        float gust=sin(dot(xz,vec2(.538,.284))-meadowTime*1.86+.79*sin(xz.y*.71-meadowTime*.694));
        float wave=sin(dot(xz,vec2(1.41,-.636))-meadowTime*3.44+.39*sin(xz.x*2.13+meadowTime));
        vec3 variation=fract(vec3(species.yxx)*vec3(13.7,7.142,2.18)+vec3(.073,.591,.477)*blade);
        variation+=dot(variation,variation.zxy+26.7);
        variation=fract(variation.xyz*variation.yzx);
        float scatter=variation.y;
        float height=(.643+.596*scatter)*smoothstep(.04,.25,variation.z);
        vec3 transformed=position;
        transformed.xz=turn*position.xz*(.678+.512*variation.x)+q*q*(vec2(.178,.075)*(.31+.58*gust+.23*wave+.24*scatter));
        transformed.xz+=q*foot*4.79;
        transformed.y=q*height*(1.-.858*bend)-.21*(1.-lod);
        transformed=root.xyz+transformed*(root.w*lod);
        vColor.xyz*=mix(vec3(.69,.861,.746),vec3(1.823,1.034,.923),species.z);
        vColor.xyz*=mix(vec3(.789,.844,.6),vec3(1.27,1.17,.912),variation.x);
        vColor.xyz*=(1.-.18*bend)*(1.-.212*moisture)*(.827+.173*height);
      `,
        )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;',
    )
  }
  const o = new T.Mesh(g, mat)
  o.layers.set(1)
  o.frustumCulled = false
  o.receiveShadow = true
  o.name = clover ? 'Wild sorrel' : 'Summer grasses'
  scene.add(o)
  return { data, o, g }
}

function refresh() {
  const pos = camera.position
  eye.copy(pos)
  feetCenter.copy(plantFocus.value)
  quaternion.copy(camera.quaternion)
  fov = camera.fov
  aspect = camera.aspect
  clip.setFromProjectionMatrix(
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  )
  const range = max(footReach, 10.21 * reach.value) + 0.377
  const i = floor(pos.x / size),
    j = floor(pos.z / size)
  const extent = Math.ceil(range / size) + 1
  if (lawn.size > (extent * 2 + 2) ** 2)
    for (const k of lawn.keys()) {
      const a = Math.round(k / 2000),
        b = k - 2000 * a
      if (abs(a - i) > extent || abs(b - j) > extent) lawn.delete(k)
    }
  grass.g.instanceCount = trefoil.g.instanceCount = 0
  for (
    let a = floor((pos.x - range) / size);
    a <= floor((pos.x + range) / size);
    a++
  )
    for (
      let b = floor((pos.z - range) / size);
      b <= floor((pos.z + range) / size);
      b++
    ) {
      const key = cellKey(a, b)
      if (!lawn.has(key)) lawn.set(key, grow(a, b))
      const { box, roots } = lawn.get(key)
      if (!box || !clip.intersectsBox(box)) continue
      for (let m = 0; m < roots.length; m += 8) {
        const dx = pos.x - roots[m],
          dz = pos.z - roots[m + 2],
          range = roots[m + 7]
        const rad = abs(range) * reach.value + 0.375
        const d2 = dx * dx + dz * dz
        if (
          d2 >= rad * rad &&
          (d2 >= (footReach + 0.375) ** 2 ||
            (feetCenter.x - roots[m]) ** 2 +
              (feetCenter.y - roots[m + 2]) ** 2 >=
              (footRadius + 0.375) ** 2)
        )
          continue
        const { data, g } = range < 0 ? trefoil : grass
        if (g.instanceCount >= data.count) continue
        const k = g.instanceCount++ * 8
        for (let n = 0; n < 8; n++) data.array[k + n] = roots[m + n]
      }
    }
  for (const { o, data, g } of [grass, trefoil]) {
    o.visible = g.instanceCount > 0
    if (!o.visible) continue
    data.clearUpdateRanges()
    data.addUpdateRange(0, g.instanceCount * 8)
    data.needsUpdate = true
  }
}

function contact(uniform, f) {
  if (!f) {
    uniform.value.z = 0
    return
  }
  uniform.value.set(
    f.x - 0.042 * sin(f.yaw),
    f.z - 0.042 * cos(f.yaw),
    1 - T.MathUtils.smoothstep(f.up, 0.013, 0.104),
  )
}
export function meadow(t, feet, body, bike) {
  if (!grass) {
    grass = leaves(false)
    trefoil = leaves(true)
  }
  const dt = min(0.14, max(0, t - timer.value))
  timer.value = t
  moisture.value = weather.wet
  contact(left, feet?.[0])
  contact(right, feet?.[1])
  cycle.value.set(bike.x, bike.z, bike.s, bike.c)
  truck.value.set(body.x, body.z, body.s, body.c)
  // Only shorten the outer band when performance changes. A gradual
  // response keeps patches from popping as the auto setting crosses 0.8.
  const target = groundZoom.value * (economical(renderer) ? 0.766 : 1)
  const r =
    eye.x > 1e4 || fov !== camera.fov
      ? target
      : reach.value + min(dt * 0.39, max(-dt * 0.39, target - reach.value))
  if (
    eye.distanceToSquared(camera.position) > 0.065 ||
    feetCenter.distanceToSquared(plantFocus.value) > 0.065 ||
    abs(quaternion.dot(camera.quaternion)) < 0.99983 ||
    fov !== camera.fov ||
    aspect !== camera.aspect ||
    r !== reach.value
  ) {
    reach.value = r
    refresh()
  }
}
