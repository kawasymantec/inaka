import { maxRatio } from './quality.js'
import { createRidge, summerSky } from './vista.js'
import { ground } from './terrain.js'
export { ground }
import * as T from 'three'
export { T }
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(53.5, 1, 0.05, 470),
  renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  })
// Layer 1 is reserved for close-up details absent from the environment capture.
camera.layers.enable(1)
document.body.prepend(renderer.domElement)
export function resize() {
  renderer.setPixelRatio(maxRatio())
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
resize()
addEventListener('resize', resize)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
// Both the MSAA colour target and the direct mobile path end up in an
// 8-bit buffer. Compress bright diffuse/specular light before either
// clamps it, retaining the grain of sunlit plaster, porcelain and cloth.
T.ShaderChunk.opaque_fragment =
  `
#if defined(LAMBERT) || defined(PHONG) || defined(STANDARD)
  vec3 over = max(outgoingLight - vec3(.59), vec3(0.));
  outgoingLight -= over * over / (.41 + over);
#endif
` + T.ShaderChunk.opaque_fragment
// Fade the last few metres of the moving sunlight map. Low morning light
// otherwise draws a straight moving edge across the cobbles and rooftops.
T.ShaderChunk.shadowmap_pars_fragment =
  T.ShaderChunk.shadowmap_pars_fragment.replace(
    'return mix( 1.0, shadow, shadowIntensity );',
    `vec2 margin=min(shadowCoord.xy,1.0-shadowCoord.xy);
   return mix(1.0,shadow,shadowIntensity*smoothstep(.003,.148,min(margin.x,margin.y)));`,
  )
export const sun = new T.DirectionalLight(0xffedd1, 2.25),
  ambient = new T.HemisphereLight(0xe2f3ff, 0xffdbbc, 1.76)
scene.add(sun, sun.target, ambient)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, {
  left: -31,
  right: 31,
  top: 31,
  bottom: -31,
  near: 1,
  far: 144,
})
sun.shadow.normalBias = 0.032
sun.shadow.bias = -0.00032
scene.fog = new T.FogExp2(0x94b2c8, 0.00213)
export const pi = Math.PI
let seed = 63245
export const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296,
  pick = (a) => a[Math.floor(rand() * a.length)]
export function group(p, x = 0, y = 0, z = 0, rot = 0) {
  let g = new T.Group()
  p.add(g)
  g.position.set(x, y, z)
  g.rotation.y = rot
  return g
}
export const place = (x, z, r = 0) => group(scene, x, ground(x, z), z, r)
const colors = new Map(),
  boxG = new T.BoxGeometry(),
  ballG = new T.DodecahedronGeometry(1, 0),
  smoothG = new T.IcosahedronGeometry(1, 1)
export function mesh(p, geo, c, x, y, z, w = 1, h = 1, d = 1) {
  let mat = c
  if (!c.isMaterial) {
    if (!colors.has(c)) colors.set(c, new T.MeshLambertMaterial({ color: c }))
    mat = colors.get(c)
  }
  let o = new T.Mesh(geo, mat)
  p.add(o)
  o.position.set(x, y, z)
  o.scale.set(w, h, d)
  o.castShadow = o.receiveShadow = true
  return o
}
export const box = (p, c, x, y, z, w, h, d) =>
  mesh(p, boxG, c, x, y, z, w, h, d)
export const ball = (p, c, x, y, z, w, h = w, d = w, s = false) =>
  mesh(p, s ? smoothG : ballG, c, x, y, z, w, h, d)
const cyls = {}
export function cyl(p, c, x, y, z, r, h, b = r, n = 12) {
  const k = [r / b, n].join()
  return mesh(
    p,
    (cyls[k] ??= new T.CylinderGeometry(r / b, 1, 1, n)),
    c,
    x,
    y,
    z,
    b,
    h,
    b,
  )
}
export function line(p, c, a, b, r, n = 7) {
  let u = new T.Vector3(...a),
    v = new T.Vector3(...b),
    m = u.clone().lerp(v, 0.5),
    o = cyl(p, c, ...m, r, u.distanceTo(v), r, n)
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.sub(u).normalize())
  return o
}
const mergedMat = new T.MeshLambertMaterial({ vertexColors: true })
// Bake a group in one allocation. Keep the source indices and pack normals,
// colour and UVs. On a tiled street the same corners used to be copied for
// every face of every small box and cylinder before the buffers were joined.
export function bake(g, shadow = true) {
  g.updateWorldMatrix(true, true)
  const inv = g.matrixWorld.clone().invert(),
    items = []
  let size = 0,
    count = 0
  g.traverse((o) => {
    const m = o.material
    if (
      !o.isMesh ||
      m.map ||
      m.userData.reflects ||
      !m.isMeshLambertMaterial ||
      m.transparent ||
      m.vertexColors ||
      m.emissive?.getHex()
    )
      return
    size += o.geometry.attributes.position.count
    count += o.geometry.index?.count ?? o.geometry.attributes.position.count
    items.push(o)
  })
  if (!items.length) return
  const indices = size > 65534 ? new Uint32Array(count) : new Uint16Array(count)
  const geo = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(size * 3), 3)
  const norm = new T.BufferAttribute(new Int16Array(size * 3), 3, true)
  const col = new T.BufferAttribute(new Uint16Array(size * 3), 3, true)
  const uv = new T.BufferAttribute(new Uint16Array(size * 2), 2, true)
  const local = new T.Matrix4(),
    normalMatrix = new T.Matrix3(),
    v = new T.Vector3()
  let i = 0,
    k = 0
  for (const part of items) {
    const { attributes: attr, index } = part.geometry
    const color = part.material.color
    local.multiplyMatrices(inv, part.matrixWorld)
    normalMatrix.getNormalMatrix(local)
    if (index)
      for (let j = 0; j < index.count; j++) indices[k++] = i + index.getX(j)
    for (let j = 0; j < attr.position.count; j++, i++) {
      if (!index) indices[k++] = i
      v.fromBufferAttribute(attr.position, j).applyMatrix4(local)
      pos.setXYZ(i, v.x, v.y, v.z)
      v.fromBufferAttribute(attr.normal, j).applyNormalMatrix(normalMatrix)
      norm.setXYZ(i, v.x, v.y, v.z)
      col.setXYZ(i, color.r, color.g, color.b)
      if (attr.uv) uv.setXY(i, attr.uv.getX(j), attr.uv.getY(j))
    }
    part.removeFromParent()
  }
  geo.setAttribute('position', pos)
  geo.setAttribute('normal', norm)
  geo.setAttribute('color', col)
  geo.setAttribute('uv', uv)
  geo.setIndex(new T.BufferAttribute(indices, 1))
  const obj = mesh(g, geo, mergedMat, 0, 0, 0)
  obj.castShadow = shadow
  return obj
}
export function texture(w, h, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'), w, h)
  let t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
const signs = new Map()
export function sign(
  p,
  str,
  x,
  y,
  z,
  w,
  h,
  bg = '#203558',
  fg = '#fff5db',
  vertical = true,
) {
  const key = [str, bg, fg, vertical].join('|')
  if (!signs.has(key)) {
    let t = texture(vertical ? 128 : 512, vertical ? 512 : 128, (a, W, H) => {
      a.fillStyle = bg
      a.fillRect(0, 0, W, H)
      a.strokeStyle = fg
      a.lineWidth = 3
      a.strokeRect(6, 6, W - 12, H - 12)
      a.fillStyle = fg
      a.textAlign = 'center'
      a.textBaseline = 'middle'
      a.font =
        'bold ' +
        Math.min(88, 430 / str.length) +
        'px "Noto Serif CJK JP",serif'
      if (vertical)
        [...str].forEach((ch, i) =>
          a.fillText(ch, W / 2, 40 + ((i + 0.5) * 432) / str.length),
        )
      else a.fillText(str, W / 2, H / 2)
    })
    const mat = new T.MeshLambertMaterial({ map: t, side: T.DoubleSide })
    // Print a second, forward-reading face on cloth flags and hanging signs.
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor *= texture2D(map,vec2(gl_FrontFacing?vMapUv.x:1.-vMapUv.x,vMapUv.y));',
      )
    }
    signs.set(key, mat)
  }
  return mesh(p, shadowPlane, signs.get(key), x, y, z, w, h, 1)
}
const shadowTex = texture(64, 64, (a) => {
  let grad = a.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(25,18,34,.65)')
  grad.addColorStop(1, 'rgba(22,12,30,0)')
  a.fillStyle = grad
  a.fillRect(0, 0, 64, 64)
})
const shadowPlane = new T.PlaneGeometry()
const shade = new T.MeshBasicMaterial({
  map: shadowTex,
  transparent: true,
  depthWrite: false,
})
export function shadow(p, w, d, x = 0, z = 0) {
  let o = mesh(p, shadowPlane, shade, x, 0.034, z, w, d, 1)
  o.castShadow = false
  o.rotation.x = -pi / 2
  return o
}
// One decoded image / GPU source per asset. Sampler transforms (e.g. the
// brick spacing of a chimney and a garden wall) stay independent.
export const loading = { ready: false }
T.DefaultLoadingManager.onStart = () => {
  loading.ready = false
}
const fill = document.getElementById('loadingTrack')
const progress = document.getElementById('loadingLabel')
// Let the browser paint and handle input between construction batches.
// Texture decoding can finish independently of the work on the streets.
let imageProgress = 0,
  landProgress = 0,
  lastProgress = 0
function meter() {
  const amount = Math.max(
    lastProgress,
    8 + 67 * landProgress + 20 * imageProgress,
  )
  lastProgress = amount
  if (fill) fill.style.width = amount + '%'
  if (loading.ready && landProgress === 1 && progress)
    progress.textContent = '窯元通りを描画中…'
}
export function checkpoint(fraction, label) {
  landProgress = fraction
  if (progress && label) progress.textContent = label + '…'
  meter()
  if (document.hidden) return
  if (globalThis.scheduler?.yield) return globalThis.scheduler.yield()
  return new Promise((resolve) => setTimeout(resolve, 0))
}
T.DefaultLoadingManager.onProgress = (url, n, total) => {
  imageProgress = n / total
  meter()
}
T.DefaultLoadingManager.onLoad = () => {
  loading.ready = true
  meter()
}
const loader = new T.TextureLoader(),
  images = new Map()

export function cachedPhoto(name) {
  return images.get(name)?.get('1/1')
}

export function photo(name, u = 1, v = 1, color = 0xffffff) {
  let imagesForName = images.get(name)
  if (!imagesForName) {
    imagesForName = new Map()
    images.set(name, imagesForName)
    const src = loader.load('./' + name + '.webp', () => {
      for (const other of imagesForName.values()) other.needsUpdate = true
    })
    src.colorSpace = T.SRGBColorSpace
    src.wrapS = src.wrapT = T.RepeatWrapping
    src.anisotropy = 8
    imagesForName.set('1/1', src)
  }
  const k = u + '/' + v
  if (!imagesForName.has(k)) {
    const clone = imagesForName.get('1/1').clone()
    clone.repeat.set(u, v)
    imagesForName.set(k, clone)
  }
  const map = imagesForName.get(k)
  return new T.MeshLambertMaterial({ map, color })
}
export const peak = photo('peak').map
const back = photo('yama', 2, 1).map
back.wrapS = T.MirroredRepeatWrapping
export const panorama = summerSky(back)
scene.add(panorama, createRidge(peak, panorama))

// Match texel density on a one metre utility box and a twenty metre facade.
// The local scale is stored in instanceMatrix after static props are batched.
export function cladding(name, width, height, color = 0xffffff) {
  const mat = photo(name, 1 / width, 1 / height, color)
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
   #include <uv_vertex>
   #ifdef USE_INSTANCING
     mat3 frame=mat3(instanceMatrix);
   #else
     mat3 frame=mat3(modelMatrix);
   #endif
   vec3 stretch=vec3(length(frame[0]),length(frame[1]),length(frame[2]));
   vMapUv*=vec2(abs(normal.x)>.5?stretch.z:stretch.x,
                abs(normal.y)>.5?stretch.z:stretch.y);`,
    )
  }
  return mat
}
