import {
  T,
  group,
  scene,
  ground,
  mesh,
  cyl,
  line,
  bake,
  texture,
} from '../engine.js'
import { bellInk, wish } from './bellPorcelain.js'

// The eighth hook, counting from the left when looking up at the gate.
// Keep x and z on the paved approach for map pins, walking and photography.
const x = 52.275,
  z = -13
export const bellSite = {
  x,
  z: z + 1.25,
  yaw: 0,
  pitch: -0.735,
  kind: 'lastBell',
  name: '清さんと湊くんの風鈴',
  note: '広場の門で、黄色い短冊の風鈴を見上げる',
}

const { sin, cos, PI, hypot, exp } = Math
const cord = 0xd8c3a1,
  hook = 0x624126
const drop = 0.238
const smooth = (a, b, t) => T.MathUtils.smootherstep(t, a, b)
function curve(g, color, points, r) {
  const spine = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  return mesh(
    g,
    new T.TubeGeometry(spine, points.length * 4, r, 7),
    color,
    0,
    0,
    0,
  )
}

// Turn a hollow ceramic cup from the inside out, rounding the rim. The
// clapper and cord can be seen through the open mouth from the walkway.
function shell() {
  const profile = [
    [0.003, 0.063],
    [0.023, 0.058],
    [0.045, 0.047],
    [0.057, 0.031],
    [0.063, 0.007],
    [0.064, -0.037],
    [0.066, -0.06],
    [0.067, -0.068],
    [0.07, -0.0715],
    [0.073, -0.071],
    [0.075, -0.068],
    [0.074, -0.058],
    [0.072, -0.026],
    [0.0715, 0.006],
    [0.068, 0.025],
    [0.059, 0.042],
    [0.042, 0.057],
    [0.022, 0.067],
    [0.011, 0.069],
    [0.009, 0.073],
    [0.004, 0.074],
    [0.003, 0.063],
  ]
  const shape = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    64,
  )
  const { position, uv } = shape.attributes
  const color = []
  for (let i = 0; i < position.count; i++) {
    const j = i % profile.length
    const h = position.getY(i)
    // Leave the interior unpainted. The motif reaches both sides of the lip.
    uv.setY(i, j < 8 ? 0.97 : (h + 0.074) / 0.148)
    const a = j < 8 ? 0.46 + (0.47 * j) / 8 : 1
    color.push(a, a, a)
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  return shape
}

function glossy(map) {
  const m = new T.MeshPhongMaterial({
    map,
    shininess: 96,
    specular: 0x928777,
    vertexColors: true,
  })
  // Warm light from paper lanterns, with cool glints along the glazed
  // shoulder. The metallic edge catches a stronger highlight than porcelain.
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 eye=normalize(vViewPosition);
      vec3 ray=reflect(-eye,normal);
      float shine=pow(1.-abs(dot(normal,eye)),4.);
      vec3 ink=diffuseColor.rgb;
      float gilded=smoothstep(.34,.66,ink.r)*smoothstep(.22,.38,ink.g)*(1.-smoothstep(.105,.18,ink.b));
      vec3 lantern=vec3(1.,.67,.32);
      float bounce=1.-smoothstep(.16,.38,abs(ray.x-.57));
      float reflection=bounce*(1.-smoothstep(.22,.41,abs(ray.y-.26)))*smoothstep(.03,.5,ray.z);
      outgoingLight+=ink*vec3(.221,.178,.132)+.093*shine;
      outgoingLight+=lantern*reflection*(.19+.55*gilded);
      outgoingLight+=mix(vec3(.071,.139,.207),lantern*.86,gilded)*smoothstep(.63,.91,ray.y);
      #include <opaque_fragment>`,
    )
  }
  return m
}

function slip(g) {
  const map = texture(256, 832, wish)
  const mat = new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    emissiveMap: map,
    emissive: 0xffe4a4,
    emissiveIntensity: 0.39,
  })
  // The two faces of the washi carry the same words. Keep them legible
  // from either side of the festival gate as the slip twists in a gust.
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      `uniform float air; uniform float flutter;\n` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float u=1.-uv.y;
      float a=u*(.38*sin(air*3.1+.8*u)+.28*flutter);
      transformed.x=position.x*cos(a)+.008*u*u*flutter;
      transformed.z=position.x*sin(a)+u*u*(.012*sin(air*5.39-u*1.4)+.023*flutter);
      transformed.y+=u*u*.0019;
      `,
      )
    s.uniforms.air = air
    s.uniforms.flutter = flutter
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      'diffuseColor*=texture2D(map,vec2(gl_FrontFacing?vMapUv.x:1.-vMapUv.x,vMapUv.y));',
    )
  }
  const air = { value: 0 },
    flutter = { value: 0 }
  const shape = new T.PlaneGeometry(0.08, 0.26, 3, 16)
  shape.translate(0, -0.12, 0)
  const tag = mesh(g, shape, mat, 0, -0.237, 0)
  return (t, gust, still) => {
    air.value = t
    flutter.value = gust
    tag.rotation.set(
      0.092 * sin(t * 2.5),
      (0.46 * gust + 0.18 * cos(t * 2.27)) * still,
      0.024 * sin(2.63 * t),
    )
  }
}

function pole(g) {
  const shaft = group(g)
  const bamboo = group(shaft, 0.022, -0.041, 0.019)
  bamboo.rotation.set(-0.246, 0, 0.427)
  cyl(bamboo, 0xb98647, 0, -0.795, 0, 0.011, 1.59, 0.016)
  for (let i = 0; i < 5; i++) {
    const y = -0.19 - i * 0.327
    cyl(bamboo, 0x7f552b, 0, y, 0, 0.0125 + i * 0.001, 0.014)
    cyl(bamboo, 0xdeaf62, 0, y + 0.009, 0, 0.012 + i * 0.001, 0.003)
  }
  cyl(bamboo, 0x624323, 0, -0.026, 0, 0.012, 0.054)
  curve(
    shaft,
    hook,
    [
      [0.022, -0.045, 0.019],
      [0.013, -0.021, 0.02],
      [-0.002, -0.006, 0.018],
      [-0.011, 0.002, 0.018],
    ],
    0.0033,
  )
  bake(shaft, false)
  return shaft
}

function build(root) {
  const map = texture(1200, 400, () => {})
  const hanger = group(root)
  const moving = group(hanger)
  curve(
    moving,
    cord,
    [
      [-0.003, -0.049, 0],
      [-0.016, -0.019, 0],
      [-0.012, 0.005, 0],
      [0, 0.011, 0],
      [0.012, 0.005, 0],
      [0.015, -0.019, 0],
      [0.003, -0.049, 0],
    ],
    0.00178,
  )
  cyl(moving, 0x84291c, 0, -0.047, 0, 0.0042, 0.014)
  cyl(moving, cord, 0, -0.107, 0, 0.00121, 0.119)
  cyl(moving, 0x21374b, 0, -0.16, 0, 0.005, 0.008)
  bake(moving, false)
  const pivot = group(moving, 0, -drop, 0)
  const bell = mesh(pivot, shell(), glossy(map), 0, 0, 0)
  const clapper = group(pivot, 0, 0.032, 0)
  cyl(clapper, cord, 0, -0.118, 0, 0.0012, 0.237)
  // A short, carved wooden tongue. The thicker lower end strikes the rim.
  const tongue = new T.LatheGeometry(
    [
      [0, -0.151],
      [0.008, -0.15],
      [0.012, -0.143],
      [0.014, -0.134],
      [0.014, -0.121],
      [0.012, -0.119],
      [0.012, -0.107],
      [0.009, -0.102],
      [0.008, -0.09],
      [0.006, -0.086],
      [0, -0.086],
    ].map(([r, y]) => new T.Vector2(r, y)),
    18,
  )
  mesh(clapper, tongue, 0x95603b, 0, 0, 0)
  cyl(clapper, 0x623c23, 0, -0.123, 0, 0.0146, 0.004, 0.0146, 18)
  line(clapper, cord, [0, -0.23, 0], [0, -0.238, 0.002], 0.00175)
  cyl(clapper, 0x893a2b, 0, -0.238, 0, 0.0027, 0.006)
  bake(clapper, false)
  const flutter = slip(clapper)
  const lift = pole(root)
  root.traverse((o) => {
    if (o.isMesh) {
      o.layers.set(1)
      o.castShadow = false
      o.receiveShadow = false
    }
  })
  let pattern, trim
  function update(t, motif, gold, elapsed) {
    if (pattern !== motif || trim !== gold) {
      pattern = motif
      trim = gold
      bellInk(map.image.getContext('2d'), motif, gold)
      map.needsUpdate = true
    }
    const up = 1 - smooth(0.14, 2.14, elapsed)
    const hook = 1 - smooth(1.5, 2.25, elapsed)
    const over =
      0.038 * smooth(1.44, 2.06, elapsed) * (1 - smooth(2.04, 2.27, elapsed))
    hanger.position.set(
      0.18 * up,
      -1.065 * up + over,
      0.139 * up + 0.045 * hook,
    )
    lift.visible = elapsed < 3.51
    if (lift.visible) {
      const away = smooth(2.16, 3.49, elapsed)
      lift.position.copy(hanger.position)
      lift.position.x += away * 0.34
      lift.position.y -= away * 1.34
      lift.position.z += away * 0.25
    }
    const gust =
      0.55 * sin(t * 1.47 + 0.719) +
      0.29 * sin(t * 2.96 + 1.34) +
      0.13 * sin(5.173 * t)
    const still =
      1 - 0.63 * smooth(2.24, 3.86, elapsed) * (1 - smooth(5.95, 7.29, elapsed))
    const swing = Number.isFinite(elapsed)
      ? exp(-((elapsed - 3.05) ** 2) / 0.061) -
        exp(-((elapsed - 6.4) ** 2) / 0.071)
      : 0
    moving.rotation.x = -0.039 - 0.071 * gust
    moving.rotation.z = (0.052 * gust + 0.034 * cos(2.77 * t)) * still
    bell.rotation.y =
      (0.245 * gust + 0.074 * sin(t * 1.73)) * still + 0.235 * swing
    clapper.rotation.set(
      -0.098 - 0.178 * gust,
      0.1 * gust,
      0.317 * gust * still * (1 - Math.abs(swing)) + 0.481 * swing,
    )
    flutter(t, gust, still)
  }
  return { update, hanger, pivot, clapper, lift }
}

export function createFinalBell() {
  const root = group(scene, x, ground(52, z) + 3.032, z + 0.005)
  // A single empty hook indicates which of the fourteen places is missing.
  const peg = curve(
    root,
    hook,
    [
      [0, 0.062, -0.011],
      [0, 0.018, -0.011],
      [0, 0, 0],
      [0, 0.002, 0.014],
      [0, 0.018, 0.018],
    ],
    0.0037,
  )
  peg.layers.set(1)
  peg.castShadow = false
  let bell
  function update(t, player, motif, gold = false, elapsed = Infinity) {
    root.visible =
      Number.isFinite(elapsed) || hypot(player.x - x, player.z - z) < 33
    if (!root.visible) return
    if (!motif) {
      if (bell) bell.hanger.visible = bell.lift.visible = false
      return
    }
    bell ??= build(root)
    bell.hanger.visible = true
    bell.update(t, motif, gold, elapsed)
  }
  const target = new T.Vector3(),
    paper = new T.Vector3()
  function frame(camera, elapsed, player) {
    if (!bell || !bell.hanger.visible) return
    const reading =
      smooth(3.68, 4.92, elapsed) * (1 - smooth(5.72, 6.89, elapsed))
    const close = smooth(0.11, 3.45, elapsed),
      wide = smooth(5.95, 8, elapsed)
    const scenic = !Number.isFinite(elapsed)
    const fov = Math.tan((camera.fov * PI) / 360) * 2
    const crop = Math.max(1, 0.65 / camera.aspect)
    bell.pivot.getWorldPosition(target)
    paper.set(0, -0.356, 0)
    bell.clapper.localToWorld(paper)
    target.lerp(paper, scenic ? 0.46 : reading)
    if (!scenic) target.y += 0.104 * (1 - close) + 0.57 * wide
    let radius = scenic
      ? 0.77
      : 1.72 - 1.37 * close - 0.01 * reading + 3.17 * wide
    radius *= crop / fov
    const side = player.x >= x ? 1 : -1
    const a = scenic
      ? 0.02
      : side * (0.31 * (1 - close) + 0.16 * (1 - reading) - 0.27 * wide)
    camera.position.set(
      target.x + radius * sin(a),
      target.y - 0.27 * radius,
      target.z + radius * cos(a),
    )
    camera.lookAt(target)
  }
  return { update, frame }
}
