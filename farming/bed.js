// The mesh and map consume the same 12 cm coverage grid. Nothing is
// painted over the mapped summer rice. Only a nearby training bed is drawn.
import {
  T,
  scene,
  ground,
  group,
  mesh,
  box,
  ball,
  cyl,
  bake,
  photo,
} from '../engine.js'
import { shadeGround } from '../groundShade.js'
import { bindReflection } from '../reflections.js'
import { width, depth, columns, rows, pitch } from './rules.js'
const { sin, cos, PI, floor } = Math
const shading = `
uniform sampler2D workMap;
varying vec2 furrow;
uniform float waterClock,wetBed;
float hasPass(vec2 q){
  return smoothstep(.27,.73,texture2D(workMap,q).r);
}
`
function soilMap(work, clock, wet) {
  const material = photo('land0', 4.9, 6.3)
  material.customProgramCacheKey = () => 'training-ground'
  material.onBeforeCompile = (shader) => {
    bindReflection(shader)
    shader.uniforms.waterClock = clock
    shader.uniforms.workMap = { value: work }
    shader.uniforms.wetBed = wet
    shader.vertexShader =
      shading +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      furrow=vec2(uv.x,1.-uv.y);
      float band=(sin(furrow.x*150.796+.15*sin(furrow.y*32.))*0.5+0.5);
      float clod=sin(furrow.x*973.)*sin(furrow.y*381.);
      transformed.z+=hasPass(furrow)*(1.-wetBed)*(.025*band+.005*clod);
    `,
      )
    shader.fragmentShader =
      shading +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      vec3 dry=texture2D(map,vMapUv).rgb;
      float grain=dot(dry,vec3(.39,.4,.21));
      float pebbles=texture2D(map,vMapUv.yx*2.7).r;
      float fieldNoise=texture2D(map,vMapUv*.472).r;
      float band=sin(furrow.x*150.796+.17*sin(furrow.y*32.)+pebbles*3.);
      float passed=hasPass(furrow+vec2(pebbles,grain)*.004);
      float variation=clamp(grain*2.7+pebbles*1.3+fieldNoise*.94,.14,1.7);
      float ramp=.5-.5*cos(furrow.x*28.3+1.51*fieldNoise+.21*sin(furrow.y*9.3));
      vec3 bare=vec3(.259,.153,.08)*variation*(.90+.1*ramp);
      vec3 turned=vec3(.116,.057,.027)*variation*(.81+.19*band)*(.85+.21*ramp);
      diffuseColor.rgb=mix(bare,turned,passed);
      if(wetBed>.5)diffuseColor.rgb=vec3(.094,.079,.046)*variation*(1.-.29*passed);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      if(wetBed>.5){
        vec3 eye=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
        vec3 at=cameraPosition-eye*length(vViewPosition);
        float phase=dot(at.xz,vec2(12.3,4.8))+waterClock*1.61;
        float drift=sin(dot(at.xz,vec2(3.2,-3.6))-waterClock*.8);
        float a=sin(phase+1.6*drift+sin(at.x*.9));
        float small=dot(at.xz,vec2(3.51,18.1));
        float b=sin(small-waterClock*2.11+.54*a+drift);
        float fade=1.-smoothstep(.74,2.6,max(fwidth(phase),fwidth(small)));
        vec2 rip=(vec2(a+.53*b,b-.39*a)*fade+vec2(.32,-.19)*drift)*.031;
        vec3 n=normalize(vec3(rip.x,1.,rip.y));
        vec3 ray=reflect(-eye,n);
        float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),3.);
        vec3 sky=reflected(at,ray,2.,rip*.102);
        float sun=max(0.,dot(n,normalize(sunRay+eye)));
        float sparkle=.24*pow(sun,76.)+1.71*pow(sun,902.);
        outgoingLight=mix(outgoingLight,sky,.32+.49*fresnel);
        outgoingLight+=sparkle*(1.-showers)*vec3(1.,.96,.83);
      }
      #include <opaque_fragment>
    `,
        )
  }
  return shadeGround(material)
}
// A small cluster of bent blades with a darker collar at water level.
function seedlings(root) {
  const pos = [],
    colors = [],
    index = []
  for (let i = 0; i < 12; i++) {
    const angle = i * 2.398
    const u = cos(angle),
      v = sin(angle)
    const h = 0.145 + (0.111 * (i % 5)) / 4
    const k = pos.length / 3,
      w = 0.0078
    for (const t of [0, 0.55, 1]) {
      const r = 0.01 + 0.091 * t * t
      for (const sign of [-1, 1]) {
        const across = sign * w * (1 - t * t)
        pos.push(u * r + v * across, t * h, v * r - u * across)
        colors.push(0.045 + 0.21 * t, 0.16 + 0.32 * t, 0.013 + 0.033 * t)
      }
    }
    index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  const stems = new T.InstancedMesh(geo, mat, 20 * 40)
  stems.instanceMatrix.setUsage(T.DynamicDrawUsage)
  stems.frustumCulled = false
  stems.castShadow = stems.receiveShadow = true
  root.add(stems)
  const plant = new T.Object3D()
  const slots = []
  for (let j = 0; j < 40; j++)
    for (let i = 0; i < 20; i++) {
      const a = i * 27 + j * 119
      const u = (i + 0.5) * 0.36 - width / 2 + 0.009 * sin(a)
      const v = (j + 0.5) * 0.27 - depth / 2 + 0.008 * cos(a)
      const k =
        floor((u + width / 2) / pitch) +
        floor((v + depth / 2) / pitch) * columns
      plant.position.set(u, 0.013, v)
      plant.rotation.y = sin(a) * PI
      plant.scale.setScalar(0.91 + 0.13 * cos(i * 91 + j * 3.4))
      plant.updateMatrix()
      slots.push([k, plant.matrix.clone()])
    }
  return (field) => {
    stems.visible = field.kind === 'planter'
    if (!stems.visible) return
    let n = 0
    for (const [k, matrix] of slots)
      if (field.grid[k]) stems.setMatrixAt(n++, matrix)
    stems.count = n
    stems.instanceMatrix.needsUpdate = true
  }
}

// The small soil banks blend into the meadow. Keep the centre clear at
// both row ends so the tyres can roll across the shallow, packed headland.
function embankment(root) {
  const pos = [],
    colors = [],
    idx = []
  let n = 0
  for (const [w, d, y] of [
    [0.007, 0.003, 0.027],
    [0.076, 0.068, 0.088],
    [0.171, 0.16, 0.069],
    [0.3, 0.3, -0.013],
  ]) {
    let j = 0
    const old = n
    for (const [X, Z] of [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      const cross = X === Z
      const stride = cross ? 90 : 60
      for (let i = 0; i < stride; i++, j++) {
        const t = 1 - (i * 2) / stride
        const flow =
          0.56 * sin(j * 1.589) + 0.29 * sin(j * 0.297) + 0.15 * sin(j * 2.386)
        const u = X * (cross ? 1 : t) * (width / 2 + w * (1 + 0.18 * flow))
        const v = Z * (cross ? t : 1) * (depth / 2 + d * (1 + 0.18 * flow))
        const ramp = cross ? 1 : 0.41 + 0.59 * Math.pow(Math.abs(t), 8)
        const h = y > 0 ? y * (1 + flow * 0.22) * ramp : y
        pos.push(u, h, v)
        const grass = w > 0.14
        const c = 0.87 + 0.18 * flow + 0.11 * sin(j * 2.32)
        colors.push(
          c * (grass ? 0.111 : 0.15),
          c * (grass ? 0.095 : 0.082),
          c * (grass ? 0.029 : 0.04),
        )
        if (old) {
          const a = old + j,
            b = old + ((j + 1) % 300)
          idx.push(a - 300, a, b, a - 300, b, b - 300)
        }
        n++
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  mesh(root, g, shadeGround(mat), 0, 0, 0)
}
function margins(root) {
  embankment(root)
  const trim = group(root)
  for (const s of [-1, 1]) {
    const w = width / 2 + 0.069,
      d = depth / 2 + 0.069
    // Stones and grass tufting are sparse where the driver crosses the berm.
    for (let i = 0; i < 118; i++) {
      const z = depth * ((i + 0.195 * sin(i * 11)) / 118 - 0.5),
        x = s * (w + 0.11 + 0.053 * cos(i * 14))
      const h = 0.53 + 0.41 * sin(i * 3.11 + s) + 0.2 * cos(i * 0.41)
      if (h < 0.34) continue
      if (i % 4 === 0) {
        const stone = ball(
          trim,
          i % 3 ? 0x5f593e : 0x514535,
          x,
          0.039,
          z,
          0.045,
          0.059 * h,
          0.079,
        )
        stone.rotation.y = i * 0.59
      } else
        for (let j = 0; j < 3; j++) {
          const leaf = box(
            trim,
            j === 2 ? 0x506226 : 0x71822c,
            x,
            0.05 + 0.049 * h,
            z + 0.013 * j,
            0.008,
            0.118 * h,
            0.011,
          )
          leaf.rotation.set(0.51 * cos(i * 3 + j), j, 0.69 * sin(i * 7 - j))
        }
    }
    for (const t of [-1, 1]) {
      const x = s * (w + 0.23),
        z = t * (d + 0.17)
      cyl(trim, 0x60462c, x, 0.25, z, 0.029, 0.51)
      cyl(trim, 0xede2bd, x, 0.51, z, 0.031, 0.14)
      cyl(trim, 0xb0461e, x, 0.6, z, 0.031, 0.065)
    }
  }
  bake(trim)
  // Every outlet has a short irrigation pipe on the bank.
  const drain = group(root, -width / 2 - 0.24, 0, depth / 2 - 0.41)
  cyl(drain, 0x666862, 0, 0.087, 0, 0.087, 0.222)
  cyl(drain, 0x87897e, 0.14, 0.178, 0, 0.08, 0.427).rotation.z = PI / 2
  cyl(drain, 0x31332f, 0.355, 0.178, 0, 0.061, 0.006).rotation.z = PI / 2
  bake(drain)
}
export function bed(plot) {
  const root = group(scene, plot.x, ground(plot.x, plot.z), plot.z, plot.yaw)
  const tex = new T.DataTexture(
    new Uint8Array(columns * rows),
    columns,
    rows,
    T.RedFormat,
  )
  tex.minFilter = tex.magFilter = T.LinearFilter
  const clock = { value: 0 },
    wet = { value: 0 }
  const mat = soilMap(tex, clock, wet)
  const geo = new T.PlaneGeometry(width + 0.041, depth + 0.041, 120, 180)
  const soil = mesh(root, geo, mat, 0, 0.008, 0)
  soil.rotation.x = -PI / 2
  soil.castShadow = false
  soil.layers.set(1)
  margins(root)
  let updatePlants
  let current
  function refresh(field, time) {
    clock.value = time
    if (field === current && !field.dirty) return
    current = field
    field.dirty = false
    const water = field.kind === 'planter'
    wet.value = Number(water)
    soil.position.y = water ? 0.024 : 0.008
    for (let i = 0; i < field.grid.length; i++)
      tex.image.data[i] = field.grid[i] * 255
    tex.needsUpdate = true
    if (water && !updatePlants) updatePlants = seedlings(root)
    updatePlants?.(field)
  }
  return { root, refresh }
}
