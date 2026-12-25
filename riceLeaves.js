// Within a few strides the eye can see individual rice hills from above.
// Reuse one fan of tapered, twisted leaves and vary its heading, height,
// colour and wind phase per hill. Roots remain fixed to the real bed.
import { T, camera, ground, scene } from './engine.js'
import { paddyLevel } from './irrigation.js'
const { sin, cos, floor, PI } = Math
const reach = 7.42
const size = 2600
function sheaf() {
  const positions = [],
    tints = [],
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
    const grade = j < 9 ? 4 : 5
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
        positions.push(
          x + s * width * 0.5 * cos(spin),
          y,
          z - s * width * 0.5 * sin(spin),
        )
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
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(tri)
  geo.computeVertexNormals()
  geo.instanceCount = 0
  for (const [name, stride] of [
    ['rootPoint', 4],
    ['growth', 2],
  ]) {
    geo.setAttribute(
      name,
      new T.InstancedBufferAttribute(
        new Float32Array(size * stride),
        stride,
      ).setUsage(T.DynamicDrawUsage),
    )
  }
  return geo
}
const attributes = `
uniform float time;
uniform vec3 observer;
attribute vec4 rootPoint;
attribute vec2 growth;
varying vec4 curl;
`
const blade = `
  vec2 p=rootPoint.xz;
  float range=distance(observer.xz,p);
  float coverage=1.-smoothstep(5.75,6.93,range);
  float gust=sin(dot(p,vec2(.538,.284))-time*1.86+.79*sin(p.y*.71-time*.694));
  float wave=sin(dot(p,vec2(1.41,-.636))-time*3.44+.39*sin(p.x*2.13+time));
  float wind=.39+.45*gust+.21*wave;
  float s=sin(rootPoint.w),c=cos(rootPoint.w);
  vec2 wing=mat2(c,-s,s,c)*(position.xz*growth.x);
  float strength=uv.y*uv.y;
  float y=position.y*growth.x*(1.-.054*wind*wind)-.014;
  vec2 drift=vec2(.137*wind-.036,.059*wind+.032*wave);
  vec2 offset=(wing+drift*strength*min(.93,position.y*1.39))*coverage;
  transformed=rootPoint.xyz+vec3(offset.x,y*coverage,offset.y);
  curl=vec4(uv,wind,growth.y);
`
function leafProgram(shader, time) {
  shader.uniforms.time = time
  shader.uniforms.observer = { value: camera.position }
  shader.vertexShader =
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
      diffuseColor.rgb*=shine*vec3(1.06-.29*curl.w,.971+.092*curl.w,.856+.19*curl.w);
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
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 toEye=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
      float through=pow(max(0.,-dot(toEye,sunRay)),3.)*curl.y;
      outgoingLight+=diffuseColor.rgb*through*vec3(1.46,1.18,.46)*min(1.,reflectedLight.directDiffuse.g*4.);
      #include <opaque_fragment>`,
    )
  }
  return mat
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
  mesh.frustumCulled = false
  mesh.visible = false
  scene.add(mesh)
  const { rootPoint, growth } = shape.attributes
  let prevX = Infinity,
    prevZ = Infinity
  return () => {
    const { x, z } = camera.position
    if ((prevX - x) ** 2 + (prevZ - z) ** 2 < 0.37 * 0.37) return
    prevX = x
    prevZ = z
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
          for (let j = -2; j <= 2; j++)
            for (let k = -1; k <= 1; k++) {
              const key =
                cos(u * 171.19 + v * 71.49 + 31.127 * j + 12.291 * k) *
                11563.138
              const rnd = key - floor(key)
              const l = j * 0.2818 + 0.026 * (rnd - 0.5),
                d = k * 0.332 + 0.011 * sin(key)
              const a = u + c * l + s * d,
                b = v - s * l + c * d
              if ((x - a) ** 2 + (z - b) ** 2 > reach ** 2 || n >= size)
                continue
              const y = ground(a, b)
              const water = paddyLevel(a, b)
              // Avoid planting the face of an embankment. The first row can
              // stand in the muddy shallows within centimetres of the rim.
              if (water !== undefined && y > water + 0.003) continue
              if (water === undefined) {
                if (
                  Math.abs(ground(a + 0.16, b) - ground(a - 0.16, b)) +
                    Math.abs(ground(a, b + 0.16) - ground(a, b - 0.16)) >
                    0.043 ||
                  paddyLevel(a + 0.42, b) !== undefined ||
                  paddyLevel(a - 0.42, b) !== undefined ||
                  paddyLevel(a, b + 0.42) !== undefined ||
                  paddyLevel(a, b - 0.42) !== undefined
                )
                  continue
              }
              const vigour =
                sin(a * 0.23 + b * 0.16) + 0.53 * sin(b * 0.69 - a * 0.38)
              const gain =
                0.983 +
                0.056 * vigour +
                0.182 * (rnd - 0.5) +
                0.065 * sin(key * 47)
              rootPoint.setXYZW(n, a, y, b, angle + rnd * PI * 2)
              growth.setXY(n, gain, 0.5 + 0.499 * cos(key * 26.9))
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
  }
}
