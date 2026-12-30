// Within a few strides the eye can see individual rice hills from above.
// Reuse one fan of tapered, twisted leaves and vary its heading, height,
// colour and wind phase per hill. Roots remain fixed to the real bed.
import { leafLight } from './leafLight.js'
import { mobileGPU } from './quality.js'
import { solar } from './vista.js'
import { riceVisibility } from './riceVisibility.js'
import { T, camera, ground, scene } from './engine.js'
import { hillSpacing, rowSpacing } from './irrigation.js'
import { plantRoom } from './planting.js'
import { bindTracks, trackShader } from './wheelTracks.js'
const { sin, cos, floor, PI } = Math
// Both the mesh and the atlas change density over the same stretch of
// ground. The buffer includes the full stride between camera refreshes.
export const riceBlend = 'smoothstep(3.65,7.0,range)'
const reach = 7.42
const size = 2600
function sheaf() {
  const positions = [],
    tints = [],
    ribbon = [],
    uv = [],
    tri = []
  let seed = 6825
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
  const color = new T.Color()
  // Outer leaves curve back to the water while the young centre stands up.
  for (let j = 0; j < 23; j++) {
    const outer = (j + 0.23) / 23
    const azimuth = j * 2.39996 + random() * 0.48
    const twist = (random() - 0.5) * 2.97
    const height = 0.727 - 0.231 * outer + 0.151 * (random() - 0.5)
    const droop = (0.18 + 0.11 * random()) * outer ** 1.87
    const span = 0.017 + outer * (0.127 + 0.103 * random())
    const stalk = 0.004 + outer * 0.019
    const girth = 0.0088 + 0.0069 * random()
    const hue = (82 + 24 * random()) / 360
    const light = 0.282 + 0.154 * random() - 0.061 * outer
    // Retain all 23 blades, their roots, tips, curl and the shared fade.
    // Only simplify the intermediate bends on small GPUs.
    const grade = mobileGPU ? 3 : j < 9 ? 4 : 5
    for (let k = 0; k <= grade; k++) {
      const t = k / grade,
        travel = stalk + span * (0.114 * t + 0.886 * t * t)
      const y = height * (1 - (1 - t) ** 1.39) - droop * t ** 3.4
      const a = azimuth + 0.239 * t * t * sin(azimuth * 7.39)
      const spin = a + twist * t
      const width = girth * (0.657 + 0.522 * sin(PI * t)) * (1 - t ** 3.2)
      const x = sin(a) * travel,
        z = cos(a) * travel
      const base = positions.length / 3
      for (const s of [-1, 1]) {
        const dx = s * width * 0.5 * cos(spin)
        const dz = -s * width * 0.5 * sin(spin)
        ribbon.push(dx, dz)
        positions.push(x + dx, y, z + dz)
        uv.push(s, t)
        color.setHSL(
          hue + 0.022 * (0.5 - t),
          0.467 + 0.138 * (1 - outer),
          light * (0.571 + 0.628 * t + 0.042 * s),
          T.SRGBColorSpace,
        )
        tints.push(color.r, color.g, color.b)
      }
      if (!k) continue
      tri.push(base - 2, base - 1, base)
      if (k < grade) tri.push(base, base - 1, base + 1)
    }
  }
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  geo.setAttribute('ribbon', new T.Float32BufferAttribute(ribbon, 2))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(tri)
  geo.computeVertexNormals()
  geo.instanceCount = 0
  for (const name of ['rootPoint', 'growth']) {
    geo.setAttribute(
      name,
      new T.InstancedBufferAttribute(new Float32Array(size * 4), 4).setUsage(
        T.DynamicDrawUsage,
      ),
    )
  }
  return geo
}
const attributes = `
uniform float time;
uniform vec3 observer;
attribute vec2 ribbon;
attribute vec4 rootPoint;
attribute vec4 growth;
varying vec4 curl;
`
const blade = `
  vec2 p=rootPoint.xz;
  float range=distance(observer.xz,p);
  // Thin each ribbon around its own centre line. All tips keep their
  // height and wind phase, including those in the depth pass.
  float fade=${riceBlend};
  float gust=sin(dot(p,vec2(.538,.284))-time*1.86+.79*sin(p.y*.71-time*.694));
  float wave=sin(dot(p,vec2(1.41,-.636))-time*3.44+.39*sin(p.x*2.13+time));
  float wind=.39+.45*gust+.21*wave;
  float s=sin(rootPoint.w),c=cos(rootPoint.w);
  vec2 wing=mat2(c,-s,s,c)*((position.xz-ribbon*fade)*growth.x);
  float strength=uv.y*uv.y;
  float y=position.y*growth.x*(1.-.054*wind*wind)-.014;
  vec2 drift=vec2(.137*wind-.036,.059*wind+.032*wave);
  vec2 offset=wing+drift*strength*min(.93,position.y*1.39);
  // Rotate the wind-blown sections around a fixed root. Ramp the angle
  // up the blade so the lower stalks flex less than the free ends.
  if(dot(growth.zw,growth.zw)>0.){
    float flex=uv.y*(2.-uv.y);
    vec2 lean=growth.zw*(.59*flex*(2.-flex));
    float upright=sqrt(1.-dot(lean,lean));
    float along=dot(offset,lean);
    offset+=lean*(y+.014-along/(1.+upright));
    y=(y+.014)*upright-along-.014;
  }
  if(trackArea.w>0. || browseArea.w>0.){
    // Pin each root to the bank. The tips keep the direction of the
    // wind while the wheels fold the stalks nearly level with the bed.
    float bent=max(compression(p),compression(p+offset));
    y=(y+.014)*(1.-.963*bent)-.014;
    offset+=strength*bent*vec2(.102,.037);
  }
  transformed=rootPoint.xyz+vec3(offset.x,y,offset.y);
  curl=vec4(uv,wind,growth.y);
`
function leafProgram(shader, time) {
  bindTracks(shader)
  shader.uniforms.time = time
  shader.uniforms.observer = { value: camera.position }
  shader.vertexShader =
    trackShader +
    attributes +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n' + blade,
    )
}
function foliage(time, dewShader) {
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (shader) => {
    leafProgram(shader, time)
    shader.vertexShader = shader.vertexShader.replace(
      '#include <beginnormal_vertex>',
      `
      #include <beginnormal_vertex>
      float sa=sin(rootPoint.w),ca=cos(rootPoint.w);
      objectNormal.xz=mat2(ca,-sa,sa,ca)*objectNormal.xz;
    `,
    )
    shader.fragmentShader =
      'varying vec4 curl;\n' +
      shader.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          `
      #include <normal_fragment_begin>
      normal=normalize(normal*.39+mat3(viewMatrix)*vec3(-.17*curl.z,1.,-.038));`,
        )
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      float midrib=1.-smoothstep(.02,.184,abs(curl.x));
      float shine=(.837+.184*curl.z+.139*curl.w);
      // Occlusion from neighbouring stalks cools the lower leaves. Carry
      // the same change of hue and value into the more distant strips.
      float tip=smoothstep(.14,.94,curl.y);
      diffuseColor.rgb*=shine*vec3(1.06-.29*curl.w,.971+.092*curl.w,.856+.19*curl.w)
        *mix(vec3(.64,.56,.86),vec3(1.13,.875,1.01),tip);
      diffuseColor.rgb+=vec3(.051,.082,.018)*midrib*(1.-smoothstep(1.,2.62,length(vViewPosition)));
    `,
        )
    dewShader(
      shader,
      `
      vec2 grid=vec2(curl.x*.54+curl.w*151.,curl.y*10.81+curl.w*11.357);
      outgoingLight+=smoothstep(.31,.84,curl.y)*glint(grid,curl.z*.08,length(vViewPosition),vViewPosition,reflectedLight.directDiffuse.g);
    `,
    )
    leafLight(shader, 'tip')
  }
  return mat
}
// Cache a bend only across a rebuild of the moving buffer. Its slot may
// change as rows enter or leave the view, but its bed coordinates do not.
const hillId = (x, z) => Math.round(x * 1000) * 1e7 + Math.round(z * 1000)

function brush(shape, player, dt, refreshed) {
  const { rootPoint, growth } = shape.attributes
  const press = 1 - Math.exp(-dt * 32),
    release = 1 - Math.exp(-dt * 3.9)
  let first = size,
    last = -1
  for (let i = 0; i < shape.instanceCount; i++) {
    const x = rootPoint.getX(i),
      z = rootPoint.getZ(i)
    const dx = player ? x - player.x : Infinity,
      dz = player ? z - player.z : Infinity
    const distanceSq = dx * dx + dz * dz
    const near = distanceSq < 0.32 * 0.32
    const bx = growth.getZ(i),
      bz = growth.getW(i)
    if (!near && !bx && !bz) continue
    const held = Math.sqrt(bx * bx + bz * bz)
    let load = 0
    if (near && Math.abs(player.y - rootPoint.getY(i)) < 0.46) {
      load = 1 - T.MathUtils.smoothstep(Math.sqrt(distanceSq), 0.096, 0.32)
      // Leave the normal wind envelope in place alongside walls and paving.
      load *= T.MathUtils.smoothstep(plantRoom(x, z), 0.39, 0.77)
    }
    if (!held && !load) continue
    // At closest approach the stalk is already leaning. Keep that
    // direction on release instead of flipping as the heel passes.
    const pushing = load > held
    let u = pushing ? dx + bx * 0.12 : bx,
      v = pushing ? dz + bz * 0.12 : bz
    if (!u && !v) {
      u = sin(rootPoint.getW(i))
      v = cos(rootPoint.getW(i))
    }
    const scale = load / Math.sqrt(u * u + v * v)
    const ramp = pushing ? press : release
    u = bx + (scale * u - bx) * ramp
    v = bz + (scale * v - bz) * ramp
    if (!player || u * u + v * v < 0.000004) u = v = 0
    growth.setZ(i, u).setW(i, v)
    first = Math.min(first, i)
    last = i
  }
  if (last >= 0 && !refreshed) {
    growth.clearUpdateRanges()
    growth.addUpdateRange(4 * first, 4 * (last - first + 1))
    growth.needsUpdate = true
  }
  return last >= 0 && !!player
}

export function nearRice(rows, time, dewShader) {
  const shape = sheaf()
  const mesh = new T.Mesh(shape, foliage(time, dewShader))
  mesh.receiveShadow = mesh.castShadow = true
  mesh.customDepthMaterial = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    side: T.DoubleSide,
  })
  mesh.customDepthMaterial.onBeforeCompile = (shader) =>
    leafProgram(shader, time)
  // Mirrors and probe faces use the full atlas instead of a second
  // pass through the moving, main-camera-only buffer on small GPUs.
  const view = mobileGPU ? riceVisibility() : null
  if (view) mesh.layers.set(1)
  mesh.frustumCulled = false
  mesh.visible = false
  scene.add(mesh)
  const { rootPoint, growth } = shape.attributes
  const bends = new Map()
  let active = false,
    previous = time.value
  let prevX = Infinity,
    prevZ = Infinity
  function refresh() {
    const { x, z } = camera.position
    if (view) {
      if (!view.update(camera, solar.sunRay.value)) return
    } else if ((prevX - x) ** 2 + (prevZ - z) ** 2 < 0.37 * 0.37) return
    prevX = x
    prevZ = z
    bends.clear()
    if (active)
      for (let i = 0; i < shape.instanceCount; i++) {
        const u = growth.getZ(i),
          v = growth.getW(i)
        if (u || v)
          bends.set(hillId(rootPoint.getX(i), rootPoint.getZ(i)), [u, v])
      }
    let n = 0
    // A small camera-centred vertex buffer is shared by every field. Only
    // the rows in the adjoining 37 m tiles can contribute to this update.
    for (
      let tx = floor((x - reach - 1) / 37);
      tx <= floor((x + reach + 1) / 37);
      tx++
    )
      for (
        let tz = floor((z - reach - 1) / 37);
        tz <= floor((z + reach + 1) / 37);
        tz++
      ) {
        const strip = rows.get(tx * 1000 + tz)
        if (!strip) continue
        const points = strip.roots
        for (let i = 0; i < points.length; i += 4) {
          const u = points[i],
            v = points[i + 2],
            angle = points[i + 3]
          if ((x - u) ** 2 + (z - v) ** 2 > (reach + 1) ** 2) continue
          const c = cos(angle),
            s = sin(angle)
          const mask = strip.masks[i / 4]
          for (let j = -2; j <= 2; j++)
            for (let k = -1; k <= 1; k++) {
              if (!(mask & (1 << (5 * (k + 1) + j + 2)))) continue
              const key =
                cos(u * 171.19 + v * 71.49 + 31.127 * j + 12.291 * k) *
                11563.138
              const rnd = key - floor(key)
              const l = j * hillSpacing + 0.026 * (rnd - 0.5),
                d = k * rowSpacing + 0.011 * sin(key)
              const a = u + c * l + s * d,
                b = v - s * l + c * d
              if ((x - a) ** 2 + (z - b) ** 2 > reach ** 2 || n >= size)
                continue
              const y = ground(a, b)
              if (view && !view.visible(a, y, b)) continue
              const vigour =
                sin(a * 0.23 + b * 0.16) + 0.53 * sin(b * 0.69 - a * 0.38)
              const gain =
                0.983 +
                0.056 * vigour +
                0.182 * (rnd - 0.5) +
                0.065 * sin(key * 47)
              rootPoint.setXYZW(n, a, y, b, angle + rnd * PI * 2)
              const bend =
                bends.size &&
                bends.get(hillId(rootPoint.getX(n), rootPoint.getZ(n)))
              growth.setXYZW(
                n,
                gain,
                0.5 + 0.499 * cos(key * 26.9),
                bend?.[0] || 0,
                bend?.[1] || 0,
              )
              n++
            }
        }
      }
    mesh.visible = n > 0
    shape.instanceCount = n
    if (n)
      for (const attr of [rootPoint, growth]) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, n * attr.itemSize)
        attr.needsUpdate = true
      }
    return true
  }
  return (player) => {
    const refreshed = refresh()
    const dt = Math.max(0, Math.min(0.1, time.value - previous))
    previous = time.value
    if (player ? dt > 0 : active) active = brush(shape, player, dt, refreshed)
  }
}
