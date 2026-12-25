// One live mirror pass is shared by the nearest visible stretch of water or
// storefront. A local environment probe fills small panes in other directions.
import { T, scene, camera, renderer, panorama, peak } from './engine.js'
import { riverMargin, collides } from './collision.js'
import { ground } from './terrain.js'
import { paddyLevel } from './irrigation.js'

import { reflectCrest, solar, reflectedValley } from './vista.js'
const glassPlanes = []
export function glassFront(x, y, z, r, width) {
  glassPlanes.push({
    p: new T.Vector3(x, y, z),
    n: new T.Vector3(Math.sin(r), 0, Math.cos(r)),
    width,
  })
}
const colorTarget = new T.WebGLRenderTarget(512, 288)
const mirror = new T.PerspectiveCamera()
let probeTarget = new T.WebGLCubeRenderTarget(128, {
  generateMipmaps: true,
  minFilter: T.LinearMipmapLinearFilter,
})
let spare = probeTarget.clone(),
  face = 0
const probe = new T.CubeCamera(0.16, 460, probeTarget)
probe.coordinateSystem = renderer.coordinateSystem
probe.updateCoordinateSystem()
const capturePoint = new T.Vector3()
const uniforms = {
  ...solar,
  uLocal: { value: null },
  uReady: { value: 0 },
  uMirror: { value: null },
  uPlane: { value: new T.Vector4() },
  uMirrorMatrix: { value: new T.Matrix4() },
  uKind: { value: 0 },
  peakMap: { value: peak },
  uValley: { value: panorama.material.map },
  uSkyTint: { value: panorama.material.color },
}
const bias = new T.Matrix4().set(
  0.5,
  0,
  0,
  0.5,
  0,
  0.5,
  0,
  0.5,
  0,
  0,
  0.5,
  0.5,
  0,
  0,
  0,
  1,
)
const tmp = new T.Vector3(),
  look = new T.Vector3(),
  facing = new T.Vector3(),
  screen = new T.Vector3()
const from = new T.Vector3(1e4, 1e4, 1e4),
  prev = new T.Vector3(),
  prevDir = new T.Vector3()
const clip = new T.Plane(),
  clipV = new T.Vector4(),
  opposite = new T.Vector4()
const river = { p: new T.Vector3(), n: new T.Vector3(0, 1, 0) }
const field = { p: new T.Vector3(), n: river.n }
const reach = {}
let previousPlane,
  lastCapture = -100,
  lastNight = -1,
  lastRain = -1,
  lastProbe = -100,
  cached = false
const lastSun = new T.Vector3()
const glassEnv = `
uniform samplerCube uLocal;
uniform sampler2D uMirror,uValley;
uniform float uReady,uKind;
uniform vec3 uSkyTint;
uniform mat4 uMirrorMatrix;
uniform vec4 uPlane;
${reflectedValley}
${reflectCrest}
vec3 landscape(vec3 ray,float distanceFromProbe){
  vec3 bg=sunlight(valleySky(uValley,uSkyTint,ray),ray);
  bg=crest(bg,cameraPosition,ray);
  bg=mix(bg,vec3(.105,.115,.091)*uSkyTint,1.-smoothstep(-.19,-.02,ray.y));
  float proximity=uReady*(1.-smoothstep(12.,35.,distanceFromProbe));
  if (proximity<.01) return bg;
  return mix(bg,textureCube(uLocal,ray,.65).rgb,proximity);
}
vec3 reflected(vec3 at, vec3 ray, float kind, vec2 offset){
  vec3 c=landscape(ray,distance(at,cameraPosition));
  if(abs(uKind-kind)<.01){
    vec4 tc=uMirrorMatrix*vec4(at,1.);
    vec2 uv=tc.xy/max(.00001,tc.w)+offset;
    float d=abs(dot(uPlane,vec4(at,1.)));
    float m=kind>1.5 ? 1.-smoothstep(.45,2.75,d) : 1.-smoothstep(.05,.19,d);
    vec2 edge=min(uv,1.-uv);
    m*=smoothstep(0.,.025,min(edge.x,edge.y));
    c=mix(c,texture2D(uMirror,clamp(uv,0.,1.)).rgb,m);
  }
  return c;
}`
export function bindReflection(shader) {
  Object.assign(shader.uniforms, uniforms)
  shader.fragmentShader = glassEnv + '\n' + shader.fragmentShader
}
// Woodlands and fields share the same atmospheric transition. At telephoto
// focal lengths a tile edge would otherwise cut a straight line through the
// ridge, or leave the tops of trees hovering over the far bank.
export function blendHorizon(shader) {
  bindReflection(shader)
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <dithering_fragment>',
    `
    float groundRange=length(vViewPosition);
    if(groundRange>195.){
      vec3 towards=-normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
      vec3 valley=valleySky(uValley,uSkyTint,towards);
      valley=crest(valley,cameraPosition,towards);
      vec3 horizon=linearToOutputTexel(vec4(valley,1.)).rgb;
      gl_FragColor.rgb=mix(gl_FragColor.rgb,horizon,smoothstep(195.,267.,groundRange));
    }
    #include <dithering_fragment>
    `,
  )
}
// A photographic base is retained for the opaque truck body and aged siding.
// Only the window islands of those atlases get the view-dependent glass layer.
const masks = [
  [
    [0.336, 0.136, 0.513, 0.338],
    [0.537, 0.136, 0.684, 0.338],
    [0.286, 0.593, 0.454, 0.832],
    [0.476, 0.593, 0.655, 0.832],
  ],
  [
    [0.491, 0.139, 0.646, 0.295],
    [0.674, 0.139, 0.837, 0.295],
    [0.381, 0.603, 0.523, 0.71],
    [0.54, 0.603, 0.676, 0.71],
  ],
  [
    [0.396, 0.17, 0.558, 0.264],
    [0.58, 0.17, 0.748, 0.264],
    [0.23, 0.561, 0.426, 0.816],
    [0.47, 0.561, 0.682, 0.816],
  ],
  [
    [0.233, 0.11, 0.438, 0.35],
    [0.472, 0.11, 0.667, 0.35],
    [0.231, 0.615, 0.438, 0.868],
    [0.469, 0.615, 0.667, 0.868],
  ],
]
export function glaze(mat, type = 'pane', style = 0) {
  mat.userData.reflects = true
  const patch = type === 'side' ? masks[style] : null
  mat.customProgramCacheKey = () => 'imari-' + type
  mat.onBeforeCompile = (shader) => {
    bindReflection(shader)
    let mask = 'float glazing=1.;'
    if (patch) {
      shader.uniforms.uRects = { value: patch.map((r) => new T.Vector4(...r)) }
      shader.fragmentShader =
        'uniform vec4 uRects[4];\n' + shader.fragmentShader
      mask = `float glazing=0.;
    vec2 windowUV=vec2(vMapUv.x,1.-vMapUv.y);
    for(int i=0;i<4;i++){
      vec4 rect=uRects[i];
      vec2 e=min(windowUV-rect.xy,rect.zw-windowUV);
      glazing=max(glazing,smoothstep(0.,.007,min(e.x,e.y)));
    }`
    } else if (type === 'truck')
      mask = `
    vec2 pt=vec2(vMapUv.x,1.-vMapUv.y)*820.;
    float glazing=0.;
    if(pt.y>28. && pt.y<146. && pt.x>83.-(pt.y-28.)*.258 && pt.x<324.+(pt.y-28.)*.248)glazing=1.;
    if(pt.y>39. && pt.y<112. && pt.x>510. && pt.x<719. && abs(pt.x-567.)>3.5 && abs(pt.x-663.)>3.5)glazing=1.;
    if(pt.y>445. && pt.y<557.-.064*(pt.x-99.) && pt.x>178.-(pt.y-445.)*.7 && pt.x<289.)glazing=1.;`
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    ${mask}
    if(glazing>.001){
      vec3 at=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      vec3 eye=normalize(at-cameraPosition);
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      vec3 ray=reflect(eye,N);
      vec3 shine=reflected(at,ray,1.,vec2(0.));
      float facing=clamp(abs(dot(N,eye)),0.,1.);
      float edge=pow(1.-facing,3.);
      shine=shine*vec3(.86,.94,1.03)+vec3(.004,.009,.011);
      #ifdef USE_MAP
      ${
        type === 'smoked' || type === 'side'
          ? `
        // Light just a few rooms behind the curtains as the sun goes down.
        vec2 room=at.xz*vec2(.431,.375);
        float occupied=smoothstep(-.39,.42,sin(room.x+room.y)+.41*cos(room.x-room.y));
        outgoingLight+=occupied*twilight*twilight*texture2D(map,vMapUv).rgb*vec3(1.26,.73,.287)*glazing;
      `
          : ''
      }
      #endif
      ${
        type === 'pane'
          ? 'outgoingLight=shine; diffuseColor.a=.355+.55*edge;'
          : `float amount=${type === 'truck' ? '.53' : '.34'}+.53*edge;
       outgoingLight=mix(outgoingLight,shine,glazing*min(.94,amount));`
      }
    }
    #include <opaque_fragment>`,
    )
  }
  return mat
}
export const glass = glaze(
  new T.MeshLambertMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  }),
)
export const darkGlass = glaze(
  new T.MeshLambertMaterial({ color: 0x293437 }),
  'smoked',
)

// A single additional camera pass covers the most visible plane. At a
// lookout, search in screen order across the valley when nothing close
// needs the mirror. Avoid rendering through the back wall of a house.
const ranges = [
  16, 21, 26, 32, 39, 47, 56, 65, 74, 84, 95, 107, 120, 135, 150, 166, 182, 199,
  217, 235,
]
const across = [0, 0.212, -0.212, 0.468, -0.468, 0.746, -0.746]
function distantPlot(xAxis, zAxis) {
  if (facing.y > 0.34 || facing.y < -0.91) return null
  const from = camera.position
  const width = 1 / camera.projectionMatrix.elements[0]
  for (const depth of ranges)
    for (const fraction of across) {
      const side = width * depth * fraction
      const dx = depth * xAxis + side * zAxis,
        dz = depth * zAxis - side * xAxis
      const x = from.x + dx,
        z = from.z + dz
      const h = paddyLevel(x, z)
      if (h === undefined || from.y < h + 0.31 || ground(x, z) >= h - 0.01)
        continue
      screen.set(x, h, z).project(camera)
      if (
        screen.z > 1 ||
        screen.z < 0 ||
        Math.abs(screen.x) > 0.97 ||
        Math.abs(screen.y) > 0.95
      )
        continue
      let hidden = false
      for (let d = 1.23; d < depth - 1.2; d += Math.min(4.28, 1.1 + d * 0.12)) {
        const a = d / depth,
          u = from.x + dx * a,
          v = from.z + dz * a,
          y = from.y + (h - from.y) * a
        if (ground(u, v) > y + 0.09 || collides(u, v, 0.06, true, y)) {
          hidden = true
          break
        }
      }
      if (!hidden) {
        field.p.set(x, h, z)
        return field
      }
    }
  return null
}
function choose(p) {
  let best = null,
    score = 0
  // Projects a few points along the view, avoiding a render on dry streets.
  camera.getWorldDirection(facing)
  const h = Math.hypot(facing.x, facing.z) || 1
  for (const s of [0, 3, 6, 10, 15, 21, 28]) {
    const x = camera.position.x + (s * facing.x) / h,
      z = camera.position.z + (s * facing.z) / h
    const edge = riverMargin(x, z, reach)
    if (edge < -4.7 || camera.position.y < reach.level + 0.15) continue
    const v = 1 / (2 + s + Math.max(0, -edge) * 3)
    if (v > score) {
      score = v
      river.p.set(reach.x, reach.level, reach.z)
      best = river
    }
  }
  // Reuse the river's planar capture for the nearest visible rice plot.
  // Search along the gaze first, falling back to the other eye direction
  // when a corner of the water enters the bottom of the frame.
  const alongX = facing.x / h,
    alongZ = facing.z / h
  for (const s of [1.1, 2.3, 3.7, 5.1, 6.75, 9.4, 12.8]) {
    if (facing.y > 0.42) break
    const side = s * 0.376
    for (const cross of [0, side, -side]) {
      const x = camera.position.x + s * alongX + cross * alongZ,
        z = camera.position.z + s * alongZ - cross * alongX
      const level = paddyLevel(x, z)
      const v = 0.986 / (2 + s + Math.abs(cross))
      if (
        level === undefined ||
        camera.position.y < level + 0.085 ||
        v <= score
      )
        continue
      best = field
      score = v
      field.p.set(x, level, z)
    }
    if (best === field) break
  }
  for (const a of glassPlanes) {
    tmp.subVectors(camera.position, a.p)
    const d = tmp.dot(a.n)
    if (d < 0.22 || d > 15) continue
    const slide = tmp.x * a.n.z - tmp.z * a.n.x
    if (Math.abs(slide) > a.width * 0.5 + 12) continue
    let visible = false
    for (const u of [-0.41, 0, 0.41]) {
      screen
        .set(a.p.x + u * a.width * a.n.z, a.p.y, a.p.z - u * a.width * a.n.x)
        .project(camera)
      if (
        screen.z < 1 &&
        Math.abs(screen.x) < 1.13 &&
        Math.abs(screen.y) < 1.45
      ) {
        visible = true
        break
      }
    }
    if (!visible) continue
    const v =
      0.82 / (3 + Math.hypot(d, Math.max(0, Math.abs(slide) - a.width * 0.5)))
    if (v > score) {
      score = v
      best = a
    }
  }
  return best || distantPlot(alongX, alongZ)
}
function centerSky(at) {
  panorama.position.copy(at)
}
function capturePlane(a) {
  const { p, n } = a
  mirror.position.subVectors(camera.position, p).reflect(n).add(p)
  mirror.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(n)
  mirror.lookAt(look.copy(facing).reflect(n).add(mirror.position))
  mirror.updateMatrixWorld()
  mirror.projectionMatrix.copy(camera.projectionMatrix)
  uniforms.uMirrorMatrix.value
    .copy(bias)
    .multiply(mirror.projectionMatrix)
    .multiply(mirror.matrixWorldInverse)
  clip.setFromNormalAndCoplanarPoint(n, p)
  uniforms.uPlane.value.set(n.x, n.y, n.z, clip.constant)
  // Oblique near plane, following Lengyel's method used by Three.js Reflector.
  // Skip the pane and the interior behind it, or the submerged stream bed.
  clip.constant -= 0.025
  clip.applyMatrix4(mirror.matrixWorldInverse)
  clipV.set(clip.normal.x, clip.normal.y, clip.normal.z, clip.constant)
  const m = mirror.projectionMatrix.elements
  opposite.set(
    (Math.sign(clipV.x) + m[8]) / m[0],
    (Math.sign(clipV.y) + m[9]) / m[5],
    -1,
    (1 + m[10]) / m[14],
  )
  clipV.multiplyScalar(2 / clipV.dot(opposite))
  m[2] = clipV.x
  m[6] = clipV.y
  m[10] = clipV.z + 1
  m[14] = clipV.w
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
  centerSky(mirror.position)
  renderer.setRenderTarget(colorTarget)
  renderer.render(scene, mirror)
}
export function reflections(p, t, night, hero, car, water, scenic = false) {
  const a = choose(p)
  const still =
    prev.distanceToSquared(camera.position) < 0.00001 &&
    prevDir.dot(facing) > 0.999999
  // The distant skyline has little parallax. A slower refresh there
  // keeps the village frame budget independent of the number of plots.
  const far =
    a === field && field.p.distanceToSquared(camera.position) > 32 * 32
  const recapture = still ? 0.225 : far ? 0.114 : 0.038
  const capture =
    a &&
    (a !== previousPlane ||
      t - lastCapture > recapture ||
      (a === field && Math.abs(field.p.y + uniforms.uPlane.value.w) > 0.28) ||
      prevDir.dot(facing) < 0.993)
  const nearTruck = Math.hypot(car.position.x - p.x, car.position.z - p.z) < 21
  const changed =
    !cached ||
    from.distanceToSquared(car.position) > 144 ||
    Math.abs(lastNight - night) > 0.23 ||
    Math.abs(lastRain - solar.showers.value) > 0.32 ||
    lastSun.dot(solar.sunRay.value) < 0.956
  const refresh = nearTruck && (face > 0 || (changed && t - lastProbe > 0.55))
  if (!nearTruck) face = 0
  uniforms.uKind.value = a === null ? 0 : a === river || a === field ? 2 : 1
  uniforms.uReady.value = cached
    ? Math.min(1, Math.max(0, (36 - from.distanceTo(p)) / 15))
    : 0
  if (!capture && !refresh) return
  const shadows = renderer.shadowMap.autoUpdate,
    old = renderer.getRenderTarget()
  const seen = hero.visible
  renderer.shadowMap.autoUpdate = false
  uniforms.uMirror.value = null
  uniforms.uKind.value = 0
  water.visible = false
  try {
    if (refresh) {
      // Build one face per frame. Keep sampling the previous complete probe
      // until all six faces belong to the new parked / moving vehicle.
      if (face === 0) {
        capturePoint.copy(car.position)
        probe.position.copy(capturePoint)
        probe.position.y += 1.55
        probe.updateMatrixWorld()
      }
      hero.visible = car.visible = false
      centerSky(probe.position)
      probeTarget.texture.generateMipmaps = face === 5
      renderer.setRenderTarget(probeTarget, face)
      renderer.render(scene, probe.children[face])
      car.visible = true
      hero.visible = seen
      if (++face === 6) {
        lastNight = night
        lastRain = solar.showers.value
        lastProbe = t
        face = 0
        lastSun.copy(solar.sunRay.value)
        from.copy(capturePoint)
        uniforms.uLocal.value = probeTarget.texture
        uniforms.uReady.value = 1
        cached = true
        const oldProbe = probeTarget
        probeTarget = spare
        spare = oldProbe
      }
    }
    if (capture) {
      const w = renderer.getPixelRatio() < 0.85 ? 320 : 512
      colorTarget.setSize(
        w,
        Math.max(175, Math.min(640, Math.round(w / camera.aspect))),
      )
      if (scenic) hero.visible = true
      capturePlane(a)
      lastCapture = t
      previousPlane = a
      prev.copy(camera.position)
      prevDir.copy(facing)
    }
  } finally {
    car.visible = true
    hero.visible = seen
    uniforms.uMirror.value = colorTarget.texture
    uniforms.uKind.value = a === null ? 0 : a === river || a === field ? 2 : 1
    centerSky(camera.position)
    water.visible = true
    renderer.shadowMap.autoUpdate = shadows
    renderer.setRenderTarget(old)
  }
}
