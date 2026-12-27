import * as T from 'three'
import { random, tau } from './modelParts.js'
const { sin, cos, PI, max } = Math
const { smoothstep: S } = T.MathUtils

// Only the final reel owns these materials. Heat travels over the articulated
// meshes from the mouth to the tail, then each hot facet burns through.
export function fracture(monster) {
  const source = { value: new T.Vector3() },
    front = { value: -1 },
    burn = { value: -1 }
  const materials = new Set(),
    crystal = []
  monster.root.traverse((o) => {
    if (
      o.isLineSegments ||
      o.material?.isShaderMaterial ||
      o.isPointLight ||
      o.material?.transparent
    ) {
      crystal.push(o)
    } else if (o.isMesh) materials.add(o.material)
  })
  for (const m of materials) {
    const compile = m.onBeforeCompile
    const key = m.customProgramCacheKey()
    m.customProgramCacheKey = () => key + '-fracture'
    m.onBeforeCompile = (shader, renderer) => {
      compile.call(m, shader, renderer)
      Object.assign(shader.uniforms, { source, front, burn })
      shader.vertexShader =
        'varying vec3 worldHit;varying vec3 facet;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        worldHit=(modelMatrix*vec4(transformed,1.)).xyz;
        facet=position;
        #include <project_vertex>`,
        )
      shader.fragmentShader =
        `
        varying vec3 worldHit,facet;
        uniform vec3 source;
        uniform float front,burn;
      ` +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        if(front>0.){
          vec3 p=facet*vec3(1.31,1.54,1.26);
          p+=.138*sin(3.2*p.yzx+sin(5.41*p.zxy));
          vec3 g=abs(fract(p)-.5);
          float edge=min(g.x,min(g.y,g.z));
          float grain=fract(dot(floor(p+.5),vec3(.443,.731,.373)));
          float r=length(source-worldHit)+.82*grain;
          float heat=1.-smoothstep(front-1.6,front,r);
          float crack=exp(-42.*edge)+.164*exp(-8.*edge);
          float flare=heat*(.18+grain)*crack;
          if(burn>r)discard;
          float ash=1.-smoothstep(burn,burn+1.36,r);
          outgoingLight+=vec3(2.94,.66,.047)*flare+ash*vec3(4.,1.51,.37);
        }
        #include <opaque_fragment>`,
        )
    }
  }
  return (t, point) => {
    source.value.copy(point)
    front.value = 12 * S(t, 1.64, 3.03)
    burn.value = -2 + 20 * S(t, 2.69, 3.81)
    for (const o of crystal) o.visible = t < 2.94
  }
}

// A full turn is in the local XY plane. Tilt the same expanding front to
// pass through the village horizontally, or stand it upright on the beam.
export function wave(scene, restore = false) {
  const alpha = { value: 0 },
    phase = { value: 0 },
    color = { value: new T.Color() }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { alpha, phase, color },
    vertexShader: `
      varying vec2 local;
      void main(){
        local=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 local;
      uniform float alpha,phase;
      uniform vec3 color;
      void main(){
        float r=length(local);
        float a=atan(local.y,local.x);
        float m=sin(7.*a+phase)+.73*sin(17.*a-phase*2.)+.43*sin(a*43.-phase*2.7);
        float d=abs(r-.885+.009*m);
        float band=1.52*exp(-d*168.)+.27*exp(-d*27.)+.36*exp(-abs(d-.041)*207.);
        float streak=pow(.5+.5*cos(a*137.+m*3.),9.);
        band+=streak*.23*smoothstep(.48,.886,r)*(1.-smoothstep(.884,.92,r));
        ${
          restore
            ? `
          // Overlapping arcs of seigaiha in the wake of the blue wave.
          vec2 paper=vec2(a*22.918,r*12.);
          vec2 tile=fract(paper)-.5;
          vec2 next=fract(paper+.5)-.5;
          float arcs=tile.y>0. && length(tile)<.5 ? length(tile):length(next);
          float pattern=pow(max(.0,cos(arcs*37.7)),9.);
          band+=.43*pattern*smoothstep(.625,.814,r)*(1.-smoothstep(.832,.875,r));
        `
            : ''
        }
        gl_FragColor=vec4(color,alpha*band);
        #include <colorspace_fragment>
      }`,
  })
  mat.forceSinglePass = true
  const circle = new T.Mesh(new T.RingGeometry(0.46, 1, 96), mat)
  circle.renderOrder = 25
  circle.visible = false
  scene.add(circle)
  return (p, r, k, tint, angle = 0, tilt = 0) => {
    circle.visible = k > 0.001 && r > 0.001
    if (!circle.visible) return
    circle.position.copy(p)
    circle.rotation.set(angle, tilt, 0)
    circle.scale.setScalar(r)
    color.value.setHex(tint)
    phase.value = r * 0.217
    alpha.value = k
  }
}

// A twisting sheath around the white-hot ray. Its pitch is in world metres
// so the wavefront remains attached to the beam as the target moves.
export function sheath(scene) {
  const time = { value: 0 },
    length = { value: 0 }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { clock: time, reach: length },
    vertexShader: `
      varying vec2 st;
      uniform float clock,reach;
      void main(){
        float z=uv.y*reach;
        st=vec2(6.2831853*uv.x,z);
        float a=st.x*3.-z*1.43+clock*14.;
        vec3 p=position;
        p.xz*=1.34+.22*cos(a)+.08*sin(4.*z-clock*27.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float clock;
      varying vec2 st;
      void main(){
        float a=st.x*3.-st.y*1.43+clock*14.;
        float b=pow(.5+.5*cos(a),38.);
        float c=pow(.5+.5*cos(a*2.+st.y*.2),43.);
        gl_FragColor=vec4(1.,.58,.143,.52*b+.16*c);
        #include <colorspace_fragment>
      }`,
  })
  mat.forceSinglePass = true
  const hull = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 36, 180, true), mat)
  // One metre along +Y before scaling to the distance from the muzzle.
  const axis = new T.Vector3(0, 1, 0),
    dir = new T.Vector3()
  scene.add(hull)
  return (p, q, width, t) => {
    hull.visible = width > 0.001
    if (!hull.visible) return
    time.value = t
    length.value = dir.subVectors(q, p).length()
    hull.position.copy(p).lerp(q, 0.5)
    hull.scale.set(width, length.value, width)
    hull.quaternion.setFromUnitVectors(axis, dir.normalize())
  }
}

// Reuse a single draw for the ejected amber splinters, the falling blue
// fragments of the gate and their slowly rising echoes during restoration.
export function splinters(scene) {
  const rng = random(459)
  const paths = Array.from({ length: 432 }, () => ({
    angle: tau * rng(),
    speed: rng(),
    size: rng(),
    jet: rng(),
    life: rng(),
    delay: rng(),
  }))
  const pool = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
    paths.length,
  )
  pool.instanceMatrix.setUsage(T.DynamicDrawUsage)
  pool.frustumCulled = false
  pool.renderOrder = 29
  const o = new T.Object3D(),
    tint = new T.Color()
  scene.add(pool)
  return (p, age, kind) => {
    pool.count = 0
    const restore = kind === 'restore',
      gate = kind === 'gate'
    for (const path of paths) {
      const { angle, speed, size, jet, life, delay } = path
      const a = age - delay * (restore ? 1.63 : gate ? 0.59 : 0.26)
      const span = restore
        ? 1.2 + life * 1.23
        : gate
          ? 1.23 + life * 2.81
          : 0.38 + life * 1.17
      if (a <= 0 || a >= span) continue
      const f = a / span
      const fade = 1 - S(f, 0.29, 1)
      const w = (0.012 + 0.074 * size * size) * fade
      if (restore) {
        const b = angle + 0.49 * a,
          r = 2.34 + 5.47 * speed
        o.position.set(
          p.x + cos(b) * r,
          0.16 + a * (2.36 + 1.5 * jet),
          p.z + sin(b) * r,
        )
        o.rotation.set(0, b, -0.16 * sin(b))
        o.scale.set(w * 0.56, w * 2.16, w * 0.56)
      } else {
        const k = gate ? 7.8 : 14.2
        const r = a * (0.16 + speed) * k
        const x = r * cos(angle),
          y = r * sin(angle) + a * (gate ? 6.8 - 4.247 * a : 1.51 - 2.4 * a)
        const z = (jet - 0.43) * a * k
        if (p.y + y < 0.02) continue
        o.position.set(p.x + x, p.y + y, p.z + z)
        o.rotation.set(0, 0, angle - PI / 2)
        o.scale.set(
          w,
          w * (1 + (gate ? 16 : 25) * speed * (1 - S(f, 0.03, 0.71))),
          w,
        )
      }
      o.updateMatrix()
      pool.setMatrixAt(pool.count, o.matrix)
      tint.setHex(
        gate || restore
          ? size > 0.53
            ? 0xb3f8ff
            : 0x438aff
          : jet > 0.31
            ? 0xffb044
            : 0xfff1b9,
      )
      pool.setColorAt(pool.count++, tint.multiplyScalar(fade))
    }
    pool.visible = pool.count > 0
    pool.instanceMatrix.needsUpdate = true
    if (pool.visible) pool.instanceColor.needsUpdate = true
  }
}

// A luminous shell contracts inside the gate and rolls out of it as a
// turbulent fireball. The last wisps give way to the real smoke behind it.
export function plasma(scene) {
  const age = { value: 0 },
    strength = { value: 0 }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { age, strength },
    vertexShader: `
      varying vec3 field;
      varying float rim;
      uniform float age;
      void main(){
        field=position;
        float turn=age*2.;
        vec3 v=position;
        float roll=dot(sin(v.yzx*5.+turn),cos(v.zxy*7.-turn));
        float wisp=dot(sin(v*16.+turn*2.),sin(v.yzx*21.+turn));
        float size=.78+.08*roll+.037*wisp;
        v*=size;
        vec4 eye=modelViewMatrix*vec4(v,1.);
        rim=1.-max(0.,dot(normalize(normalMatrix*normal),normalize(-eye.xyz)));
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      uniform float age,strength;
      varying vec3 field;
      varying float rim;
      void main(){
        vec3 p=field*7.;
        p+=sin(p.zxy-age*2.4)+.53*sin(p.yzx*2.4+age*2.);
        float f=dot(cos(p),sin(p.zxy*1.41+age*4.));
        f+=.52*dot(cos(2.7*p),sin(3.67*p.yzx-age*3.));
        float shell=.42+rim*.38+f*.218;
        float power=max(.0,shell)*strength;
        gl_FragColor=vec4(2.63,.23+.58*power,.057+.31*power,power);
        #include <colorspace_fragment>
      }`,
  })
  const core = new T.Mesh(new T.IcosahedronGeometry(1, 14), mat)
  scene.add(core)
  return (p, r, t, k) => {
    core.visible = r > 0.001 && k > 0.001
    if (!core.visible) return
    core.position.copy(p)
    core.scale.setScalar(r)
    age.value = t
    strength.value = k
  }
}
