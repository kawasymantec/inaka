// The crowd shares a small pose palette. Each actor is a row; a costume,
// its head and the directional-light depth pass all use precisely that row.
import * as T from 'three'
import { mobileGPU } from '../quality.js'
import { JOINTS } from './infectedGeometry.js'
import { portrait } from './infectedPortrait.js'
import { costume, chimeFrame } from './infectedCostume.js'
import { animate, actorScale } from './infectedMotion.js'

const capacity = 96
const skinPars = /*glsl*/ `
  uniform highp sampler2D palette;
  attribute vec4 jointPair;
  attribute vec4 actor;
  mat4 readPose(float joint) {
    ivec2 p = ivec2(int(joint)*3,int(actor.x));
    return transpose(mat4(
      texelFetch(palette,p,0),
      texelFetch(palette,p+ivec2(1,0),0),
      texelFetch(palette,p+ivec2(2,0),0),
      vec4(0.,0.,0.,1.)
    ));
  }
`
const bindPose = /*glsl*/ `
  mat4 pose=readPose(jointPair.x);
  if(jointPair.z>0.) {
    float weight=jointPair.z/255.;
    pose=pose*(1.-weight)+readPose(jointPair.y)*weight;
  }
`

function materials(texture, palette) {
  const skin = new T.MeshPhongMaterial({
    map: texture,
    vertexColors: true,
    side: T.DoubleSide,
    specular: 0x7d8387,
    shininess: 34,
  })
  const depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    side: T.DoubleSide,
  })
  const clock = { value: 0 },
    poses = { value: palette }
  function deform(shader) {
    shader.uniforms.palette = poses
    shader.vertexShader =
      skinPars +
      shader.vertexShader
        .replace('#include <skinbase_vertex>', bindPose)
        .replace(
          '#include <skinnormal_vertex>',
          'objectNormal=mat3(pose)*objectNormal;',
        )
        .replace(
          '#include <skinning_vertex>',
          'transformed=(pose*vec4(transformed,1.)).xyz;',
        )
  }
  depth.onBeforeCompile = deform
  skin.onBeforeCompile = (shader) => {
    deform(shader)
    shader.uniforms.beat = clock
    const varying =
      'varying vec3 vProfile; flat varying vec4 vActor; varying vec3 vDye;\n'
    shader.vertexShader =
      varying +
      'attribute vec2 profile; attribute float projectionMix;\n' +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        /*glsl*/ `
        #include <color_vertex>
        vColor*=1.5;
        vProfile=vec3(profile,projectionMix);
        vActor=vec4(jointPair.w,actor.yzw);
        float dye=abs(actor.w);
        vDye=vec3(.971+.21*sin(dye),.975+.137*cos(dye),.969+.161*cos(dye+2.1));
      `,
      )
    shader.fragmentShader =
      varying +
      'uniform float beat;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          /*glsl*/ `
        float kind=vActor.x;
        float hit=vActor.y;
        float weak=vActor.z;
        float variant=vActor.w;
        vec3 pigment=texture2D(map,vMapUv).rgb;
        if(vProfile.z>.01) pigment=mix(pigment,texture2D(map,vProfile.xy).rgb,vProfile.z);
        float metal=step(2.95,kind)*(1.-step(7.9,kind));
        float eye=1.-step(.13,abs(kind-4.));
        float seal=1.-step(.31,abs(kind-5.));
        float fissure=1.-step(.1,abs(kind-6.));
        float fabric=1.-smoothstep(.2,.8,kind);
        float wet=float(variant<0.);
        pigment*=mix(vec3(1.),vDye,fabric);
        pigment*=mix(vec3(1.),vec3(.49,.765,.835),wet*(1.-metal));
        diffuseColor.rgb*=pigment;
      `,
        )
        .replace(
          '#include <specularmap_fragment>',
          /*glsl*/ `
        float specularStrength=.031+.34*metal+wet*.27+.37*eye;
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          /*glsl*/ `
        float pulse=beat;
        outgoingLight+=vColor.rgb*(.295*eye+fissure*(.86+weak*1.54)*pulse);
        outgoingLight+=diffuseColor.rgb*(.107+seal*(.16+weak*pulse*1.86));
        outgoingLight+=vec3(.112,.531,.96)*weak*pulse*seal*.31;
        outgoingLight+=vec3(.631,.114,.061)*hit*hit*.73;
        #include <opaque_fragment>
      `,
        )
  }
  return { skin, depth, clock }
}

const heads = [
  0, 1, 2, 5, 4, 5, 2, 0, 4, 3, 0, 1, 3, 1, 4, 2, 2, 5, 4, 3, 0, 3, 0, 4,
]
function appearance(a) {
  if (a.type === 'keeper') return [8, 6]
  const v = a.variant ?? 0
  if (a.type === 'brute') return [v % 2 ? 2 : 0, [0, 2, 4][v % 3]]
  if (a.type === 'screamer')
    return [[1, 3, 5][v % 3], [3, 1, 5][((v % 3) + Math.floor(v / 3)) % 3]]
  return [v % 8, heads[v % heads.length]]
}

function footprint() {
  const geo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const mat = new T.ShaderMaterial({
    vertexShader: `varying vec2 radial;
      void main(){
        radial=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 radial;
      void main(){
        float d=dot(radial,radial);
        gl_FragColor=vec4(.005,.004,.003,.54*max(0.,1.-d)*(1.-smoothstep(.03,1.,d)));
      }`,
    depthWrite: false,
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  const mesh = new T.InstancedMesh(geo, mat, capacity)
  mesh.count = 0
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}

export function createInfected(parent, { ground } = {}) {
  const group = new T.Group()
  group.name = 'Dead Wind Chimes — villagers'
  parent.add(group)
  const palette = new T.DataTexture(
    new Float32Array(capacity * JOINTS * 12),
    JOINTS * 3,
    capacity,
    T.RGBAFormat,
    T.FloatType,
  )
  palette.needsUpdate = true
  const atlas = new T.Texture()
  atlas.colorSpace = T.SRGBColorSpace
  let removed = false
  const name = mobileGPU ? 'infected-small.webp' : 'infected.webp'
  const url = './' + name
  const ready =
    typeof document === 'undefined'
      ? Promise.resolve()
      : new T.ImageLoader()
          .loadAsync(url)
          .then((image) => {
            if (!removed) {
              atlas.image = image
              atlas.needsUpdate = true
            }
          })
          .catch(() => {
            // Keep hit reactions visible even on an interrupted connection.
            if (removed) return
            const p = document.createElement('canvas')
            p.width = p.height = 2
            const ctx = p.getContext('2d')
            ctx.fillStyle = '#8f877d'
            ctx.fillRect(0, 0, 2, 2)
            atlas.image = p
            atlas.needsUpdate = true
          })
  const { skin, depth, clock } = materials(atlas, palette)
  const shadow = footprint()
  group.add(shadow)
  const batches = new Map(),
    states = new Map()
  function get(key, create, level) {
    if (batches.has(key)) return batches.get(key)
    const geometry = create()
    const mesh = new T.InstancedMesh(geometry, skin, capacity)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    const info = new T.InstancedBufferAttribute(
      new Float32Array(capacity * 4),
      4,
    )
    info.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('actor', info)
    mesh.name = key
    mesh.frustumCulled = false
    mesh.receiveShadow = level < 2
    mesh.castShadow = level === 0
    mesh.customDepthMaterial = depth
    mesh.count = 0
    group.add(mesh)
    batches.set(key, mesh)
    return mesh
  }
  function upload(attribute, count) {
    attribute.clearUpdateRanges()
    attribute.addUpdateRange(0, attribute.itemSize * count)
    attribute.needsUpdate = true
  }
  const dummy = new T.Object3D()
  function add(mesh, index, a) {
    const state = mesh.geometry.attributes.actor
    const tint =
      (a.type === 'drowned' ? -1 : 1) *
      (0.01 + ((a.variant ?? 0) % 6) * 1.3 + (a.id % 5) * 0.25)
    state.setXYZW(mesh.count, index, a.hit || 0, a.weak ? 1 : 0, tint)
    mesh.setMatrixAt(mesh.count++, dummy.matrix)
  }
  // Frustum test in world space. Keep a margin for the complete lunge and
  // the shadow of a nearby attacker just outside the camera.
  const frustum = new T.Frustum(),
    screen = new T.Matrix4()
  const sphere = new T.Sphere(),
    queue = []
  let frame = 0
  function update(list, camera, time, dt) {
    if (removed) return
    frame++
    const cam = camera.position
    const clip = camera.isPerspectiveCamera
    if (clip) {
      camera.updateMatrixWorld()
      frustum.setFromProjectionMatrix(
        screen.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      )
    }
    clock.value = 0.68 + 0.32 * Math.sin(time * 6.8)
    shadow.count = 0
    for (const mesh of batches.values()) mesh.count = 0
    queue.length = 0
    for (const a of list) {
      const dx = a.x - cam.x,
        dz = a.z - cam.z,
        dy = a.y + 1 - cam.y
      const d2 = dx * dx + dy * dy + dz * dz
      if (d2 > 96 * 96 && a.type !== 'keeper') continue
      sphere.center.set(a.x, a.y + 0.868, a.z)
      sphere.radius =
        a.type === 'keeper' ? 3.25 : a.type === 'brute' ? 2.32 : 1.91
      if (clip && d2 > 14.44 && !frustum.intersectsSphere(sphere)) continue
      let st = states.get(a.id)
      if (!st || st.a.type !== a.type || st.a.variant !== a.variant) {
        st = {
          step: Math.abs(Math.sin(a.id * 4.83) * 4),
          walk: a.speed ? 1 : 0,
          level: 2,
          look: appearance(a),
        }
        states.set(a.id, st)
      }
      st.frame = frame
      st.a = a
      st.d2 = d2
      queue.push(st)
    }
    for (const [k, s] of states) if (s.frame !== frame) states.delete(k)
    queue.sort((a, b) => a.d2 - b.d2)
    let row = 0
    for (const st of queue) {
      if (row === capacity) break
      const a = st.a
      const size = actorScale(a),
        d2 = st.d2 / (size * size)
      const keeper = a.type === 'keeper'
      const reach = mobileGPU ? 5.6 : 6.65
      const near =
        d2 < (st.level === 0 ? (reach + 0.89) ** 2 : reach ** 2) &&
        row < (mobileGPU ? 5 : 9)
      const medium = d2 < (st.level === 1 ? 529 : 424)
      st.level = keeper || near ? 0 : medium ? 1 : 2
      const [role, face] = st.look
      const hat = role === 6 || role === 7 || role === 2 ? role : 0
      const chime = a.type === 'chime'
      const body = get(
        'coat-' + role + '-' + st.level,
        () => costume(role, st.level),
        st.level,
      )
      const frame =
        chime && st.level < 2
          ? get('chimes-' + st.level, () => chimeFrame(st.level), st.level)
          : null
      const head = get(
        'face-' + face + '-' + st.level + '-' + hat,
        () => portrait(face, hat, st.level),
        st.level,
      )
      const scale = keeper
        ? 1.11
        : a.type === 'brute'
          ? 1.19
          : 1 + 0.044 * Math.cos(a.id * 27.11)
      dummy.position.set(a.x, a.y, a.z)
      dummy.scale.set(size * scale, size, size)
      dummy.rotation.set(0, a.yaw || 0, 0)
      dummy.updateMatrix()
      animate(
        a,
        st,
        time,
        dt,
        st.level === 0 ? ground : null,
        palette.image.data,
        row,
      )
      add(body, row, a)
      add(head, row, a)
      if (frame) add(frame, row, a)
      const down =
        a.type === 'crawler' ||
        a.phase === 'dead' ||
        (a.phase === 'fall' && a.progress > 0.67)
      if (st.level < 2) {
        dummy.scale.set(0.99 * size * scale, 1, (down ? 2.21 : 0.88) * size)
        dummy.position.y += 0.024
        dummy.updateMatrix()
        shadow.setMatrixAt(shadow.count++, dummy.matrix)
      }
      row++
    }
    palette.needsUpdate = true
    shadow.visible = shadow.count > 0
    if (shadow.visible) upload(shadow.instanceMatrix, shadow.count)
    for (const mesh of batches.values()) {
      mesh.visible = mesh.count > 0
      if (mesh.visible) {
        // Upload only the populated prefix; dozens of one-off costumes
        // otherwise transfer the full allocation of 96 actors apiece.
        upload(mesh.instanceMatrix, mesh.count)
        upload(mesh.geometry.attributes.actor, mesh.count)
      }
    }
  }
  function dispose() {
    if (removed) return
    removed = true
    group.removeFromParent()
    for (const m of group.children) {
      m.geometry.dispose()
      m.dispose()
    }
    group.clear()
    for (const x of [atlas, palette, skin, depth, shadow.material]) x.dispose()
    atlas.image = null
    batches.clear()
    states.clear()
    queue.length = 0
  }
  return { update, dispose, ready }
}
