import { ground } from './terrain.js'
export { ground }
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export { T }
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(57, 1, 0.05, 470),
  renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  })
document.body.prepend(renderer.domElement)
export function resize() {
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      1.6,
      Math.sqrt(2900000 / (innerWidth * innerHeight)),
    ),
  )
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
resize()
addEventListener('resize', resize)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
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
scene.fog = new T.FogExp2(0xa5bfd0, 0.004)
const skyMat = new T.ShaderMaterial({
  side: T.BackSide,
  depthWrite: false,
  uniforms: {
    sky: { value: new T.Color(0x258bee) },
    haze: { value: scene.fog.color },
  },
  vertexShader:
    'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 v; uniform vec3 sky,haze; void main(){gl_FragColor=vec4(mix(haze,sky,smoothstep(-.08,.55,normalize(v).y)),1.);
#include <colorspace_fragment>
}`,
})
export const sky = new T.Mesh(new T.SphereGeometry(400, 32, 24), skyMat)
scene.add(sky)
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
export function bake(g, shadow = true) {
  g.updateWorldMatrix(true, true)
  let inv = g.matrixWorld.clone().invert(),
    data = [],
    remove = []
  g.traverse((o) => {
    if (
      !o.isMesh ||
      o.material.map ||
      o.material.transparent ||
      o.material.vertexColors ||
      o.material.emissive?.getHex()
    )
      return
    let a = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    a.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    let col = new Float32Array(a.attributes.position.count * 3)
    for (let i = 0; i < col.length; i += 3) o.material.color.toArray(col, i)
    a.setAttribute('color', new T.BufferAttribute(col, 3))
    data.push(a)
    remove.push(o)
  })
  if (!data.length) return
  remove.forEach((o) => o.removeFromParent())
  let obj = mesh(g, mergeGeometries(data), mergedMat, 0, 0, 0)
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
      'bold ' + Math.min(88, 430 / str.length) + 'px "Noto Serif CJK JP",serif'
    if (vertical)
      [...str].forEach((ch, i) =>
        a.fillText(ch, W / 2, 40 + ((i + 0.5) * 432) / str.length),
      )
    else a.fillText(str, W / 2, H / 2)
  })
  return mesh(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshLambertMaterial({ map: t, side: T.DoubleSide }),
    x,
    y,
    z,
  )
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
const loader = new T.TextureLoader()
export function photo(name, u = 1, v = 1, color = 0xffffff) {
  let map = loader.load('./' + name + '.webp')
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(u, v)
  map.anisotropy = 8
  return new T.MeshLambertMaterial({ map, color })
}
const back = photo('yama', 2, 1).map
back.wrapS = T.MirroredRepeatWrapping
export const panorama = new T.Mesh(
  new T.CylinderGeometry(282, 282, 278, 112, 1, true),
  new T.MeshBasicMaterial({ map: back, side: T.BackSide, fog: false }),
)
panorama.rotation.y = 1.33
scene.add(panorama)
// Blend the extreme upper edge of the valley into the sky when looking up.
panorama.material.transparent = true
panorama.material.depthWrite = false
panorama.renderOrder = -5
panorama.material.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <map_fragment>',
    `#include <map_fragment>
 diffuseColor.a *= 1.0-smoothstep(0.92,1.0,vMapUv.y);`,
  )
}
