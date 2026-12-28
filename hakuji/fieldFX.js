// Deterministic ballistic fragments and turbulent clouds. Position depends on
// time since impact rather than the number of animation frames rendered.
import * as T from 'three'
import { random } from './modelParts.js'
const { sin, cos, PI, max, min } = Math
const { smoothstep } = T.MathUtils

export function fieldFX(scene, smokeCapacity = 178) {
  const rng = random(896),
    pose = new T.Object3D(),
    tint = new T.Color()
  const table = Array.from({ length: 380 }, () => ({
    r: rng(),
    s: rng(),
    v: rng(),
    a: 2 * PI * rng(),
    w: rng(),
    j: rng(),
  }))
  const pool = (g, m, n) => {
    const o = new T.InstancedMesh(g, m, n)
    o.frustumCulled = false
    o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    o.count = 0
    o.visible = false
    scene.add(o)
    return o
  }
  const embers = pool(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial(),
    420,
  )
  const rubble = pool(
    new T.BoxGeometry(),
    new T.MeshPhongMaterial({ shininess: 59 }),
    320,
  )
  rubble.castShadow = true
  const smoke = pool(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
    varying vec2 st;
    varying vec3 paint;
    varying float density;
    void main(){
      vec4 view=modelViewMatrix*instanceMatrix[3];
      view.xy+=mat2(instanceMatrix[0].xy,instanceMatrix[1].xy)*position.xy;
      gl_Position=projectionMatrix*view;
      st=uv*2.-1.;paint=instanceColor;density=instanceMatrix[2].z;
    }`,
      fragmentShader: `
    varying vec2 st;
    varying vec3 paint;
    varying float density;
    float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1731,.1247,.1407));q+=dot(q,q.zxy+17.17);return fract((q.x+q.z)*q.y);}
    float mist(vec2 p){
      vec2 c=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(c),hash(c+vec2(1,0)),f.x),mix(hash(c+vec2(0,1)),hash(c+1.),f.x),f.y);
    }
    void main(){
      vec2 p=st*3.+vec2(1.17,4.08);
      float v=mist(p)*.51+mist(2.11*p)*.29+mist(4.32*p)*.14+mist(9.27*p)*.06;
      float mask=1.-smoothstep(.04,1.,length(st));
      gl_FragColor=vec4(paint*(.36+1.14*v),density*smoothstep(.14,.68,v)*mask);
      #include <colorspace_fragment>
    }`,
    }),
    smokeCapacity,
  )
  const emit = (batch, c) => {
    if (batch.count >= batch.instanceMatrix.count) return
    pose.updateMatrix()
    batch.setMatrixAt(batch.count, pose.matrix)
    batch.setColorAt(batch.count++, c)
  }
  function clear() {
    for (const o of [embers, rubble, smoke]) o.count = 0
  }
  function flush() {
    for (const o of [embers, rubble, smoke]) {
      o.visible = o.count > 0
      if (!o.visible) continue
      o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true
    }
  }
  function burst(age, x, y, z, size, palette, hot = 0xffbf57) {
    if (age < 0 || age > 2.24) return
    for (let i = 0; i < 190; i++) {
      const { r, s, v, a, w, j } = table[i]
      const d = age - r * 0.18
      if (d < 0) continue
      const fire = i >= 78
      const length = (0.14 + v) * size * d * (fire ? 14 : 8)
      const h = y + d * ((w + 0.35) * size * 7 - 6.7 * d)
      if (h < 0) continue
      const width =
        (0.25 + r) *
        size *
        (fire ? 0.041 : 0.163) *
        (1 - smoothstep(d, 0.94, 2))
      pose.position.set(x + length * cos(a), h, z + length * sin(a))
      pose.rotation.set(6 * s * d, i - d * 7 * v, 4 * w * d)
      pose.scale.set(
        width,
        width * (fire ? 4 : 1 + 3 * j),
        width * (fire ? 1 : 0.35),
      )
      emit(
        fire ? embers : rubble,
        tint.setHex(
          fire ? (w > 0.33 ? hot : 0xfff4ca) : palette[i % palette.length],
        ),
      )
    }
  }
  function plume(age, x, y, z, size, hot = false, flat = false) {
    if (age < 0 || age > 4.6) return
    for (let i = 0; i < 53; i++) {
      const { r, s, v, a, w, j } = table[i]
      const t = age - v * (hot ? 0.81 : 0.34)
      if (t <= 0) continue
      const rad = (0.73 + t * 1.58) * size * (r + 0.37)
      const h = t * (0.23 + w) * size * (flat ? 0.58 : 4.03)
      const d = size * (0.76 + 1.92 * t) * (s + 0.29)
      const energy = hot ? 1 - smoothstep(t, 0.075, 1.41 - w * 0.64) : 0
      pose.position.set(
        x + rad * cos(a) + t * t * 0.52,
        y + h,
        z + rad * sin(a),
      )
      pose.rotation.set(0, 0, w * 8 + t * (s - 0.62))
      pose.scale.set(
        d * 2.11,
        d * 2.44,
        (1 - smoothstep(t, 0.73, 3.58)) *
          smoothstep(t, 0, 0.19) *
          (hot ? 1 : 0.66),
      )
      tint.setRGB(0.087 + 0.092 * r, 0.072 + 0.107 * r, 0.082 + 0.143 * r)
      tint.multiplyScalar(hot ? 0.38 : 1)
      tint.r += energy * 6
      tint.g += energy * (0.11 + 1.48 * j) * energy
      tint.b += energy ** 4 * 0.67
      emit(smoke, tint)
    }
  }
  // A fast-moving, incandescent pressure front with several competing
  // whirlpools. Its mirrored streak breaks apart on the rice-field water.
  function meteor(t, x, y, z) {
    for (let i = 0; i < 124; i++) {
      const { r, s, v, a, w, j } = table[i]
      const time = 0.32 * ((t * 2 + r) % 1) ** 2
      const radius = (0.68 + 14 * time) * (s + 0.23)
      const height = y + time * 46 + sin(a) * radius
      const X = x - time * 177 + cos(a) * radius
      pose.position.set(X, height, z + time * 23 + w)
      pose.rotation.set(0, 0, j * PI + t * (v - 0.5) * 8)
      pose.scale.set(radius * 4, radius * 4, 0.84)
      let lum = 1 - smoothstep(time, 0.001, 0.23)
      emit(
        smoke,
        tint.setRGB(0.079 + lum * 6, 0.04 + 1.13 * lum ** 2, 0.038 + lum ** 4),
      )
      pose.position.set(x + (r - 0.5) * 14, 0.019, 27 - s * 35)
      pose.rotation.set(0, 0, 0.04 * sin(41 * t + v * 93))
      pose.scale.set(0.19 + w * 0.5, 0.017, 0.039)
      emit(embers, tint.setRGB(2 * j, 0.73 * j, j * 0.23))
    }
  }
  function exhaust(point, distance, tube) {
    const r = 1.23 + distance * 0.043
    const spin = tube * 13 + distance * 1.77
    pose.position.copy(point)
    pose.position.y += r * 0.084 * sin(spin)
    pose.position.x += r * 0.076 * cos(spin)
    pose.rotation.set(0, 0, spin)
    const alpha = 0.56 * (1 - smoothstep(distance, 20, 64))
    pose.scale.set(r, r * 1.15, alpha)
    emit(
      smoke,
      tint.setHex(distance < 5 ? 0xffba71 : distance < 8 ? 0xd09468 : 0xaab7bf),
    )
  }
  return { clear, flush, burst, plume, meteor, exhaust }
}

export function lightBloom(scene) {
  const ring = new T.Mesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { radiance: { value: new T.Color() } },
      vertexShader: `varying vec2 p;void main(){
      vec4 view=modelViewMatrix[3];
      p=position.xy*2.;
      view.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
      gl_Position=projectionMatrix*view;
    }`,
      fragmentShader: `varying vec2 p;uniform vec3 radiance;
      void main(){
        float d=length(p);
        float veil=pow(max(0.,1.-d),3.);
        float streak=(1.-smoothstep(.0,1.,abs(p.x)))*exp(-abs(p.y)*130.);
        gl_FragColor=vec4(radiance,veil+.52*streak);
      }`,
    }),
  )
  ring.frustumCulled = false
  ring.renderOrder = 42
  scene.add(ring)
  const light = new T.PointLight(0xff8a2f, 0, 72, 1.58)
  scene.add(light)
  return (pos, size, color = 0xff8633, power = 0, strength = 1) => {
    ring.visible = size > 0
    light.intensity = power
    if (!ring.visible) return
    ring.position.copy(pos)
    ring.scale.set(size, size * 0.89, 1)
    ring.material.uniforms.radiance.value.setHex(color).multiplyScalar(strength)
    light.position.copy(pos)
    light.color.setHex(color)
  }
}
