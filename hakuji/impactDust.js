import * as T from 'three'
import { random } from './modelParts.js'

const { sin, cos, exp, PI } = Math
const { smoothstep } = T.MathUtils

// Sample a small, tileable noise field at different scales. The leading
// edge rolls up into the cloud while the denser mud near the ground stays dark.
function silt(rng) {
  const data = Uint8Array.from({ length: 64 * 64 * 2 }, () => rng() * 256)
  const noise = new T.DataTexture(data, 64, 64, T.RGFormat)
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.minFilter = noise.magFilter = T.LinearFilter
  noise.needsUpdate = true
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { noiseMap: { value: noise }, age: { value: 0 } },
    vertexShader: `
      varying vec2 p, seed;
      varying float height, opacity;
      void main(){
        vec4 eye = modelViewMatrix * instanceMatrix[3];
        vec2 size = vec2(instanceMatrix[0].x, instanceMatrix[1].y);
        vec2 offset = size * position.xy;
        eye.xy += offset;
        p = uv * 2. - 1.;
        seed = instanceColor.xy;
        opacity = instanceMatrix[2].z;
        height = instanceMatrix[3].y + dot(offset, viewMatrix[1].xy);
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      varying vec2 p, seed;
      varying float height, opacity;
      uniform sampler2D noiseMap;
      uniform float age;
      void main(){
        vec2 q = p * 2.3 + seed - vec2(.38,1.5) * age;
        vec2 eddy = texture2D(noiseMap, q / 64.).rg - .5;
        q += eddy.yx + vec2(.46*p.y,-.84*p.x) * age;
        vec2 detail = texture2D(noiseMap, q * .083).rg - .5;
        float grain = texture2D(noiseMap, q * .31).r - .5;
        float n = .76*eddy.x + .38*detail.x + .18*detail.y + .12*grain;
        float r = dot(p,p);
        float density = (1. - smoothstep(.06,.91,r - .57*n))
          * (1. - smoothstep(.75,1.,r)) * (.72 + .46*n);
        float light = smoothstep(-.85,1.,p.y - .28*p.x + .87*n);
        vec3 dust = mix(vec3(.064,.044,.039),vec3(.426,.344,.269),light);
        dust *= .66 + .34*smoothstep(.0,1.,height);
        gl_FragColor = vec4(dust, opacity*density*smoothstep(.0,.21,height));
        #include <colorspace_fragment>
      }`,
  })
}

// Age is measured from the first shoulder strike, including the recovery
// shot. Replaying a frame or jumping ahead gives the same debris positions.
export function impactDust(scene) {
  const root = new T.Group()
  root.name = 'ヨイバミ／落下の土煙'
  root.visible = false
  scene.add(root)
  const rng = random(5184)
  const haze = new T.InstancedMesh(new T.PlaneGeometry(), silt(rng), 78)
  const clods = new T.InstancedMesh(
    new T.IcosahedronGeometry(),
    new T.MeshPhongMaterial({ shininess: 16, specular: 0x292629 }),
    46,
  )
  const batches = [haze, clods]
  for (const mesh of batches) {
    root.add(mesh)
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.setColorAt(0, new T.Color())
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  }
  const pose = new T.Object3D()
  const samples = Array.from({ length: haze.instanceMatrix.count }, (_, i) => {
    // Dust escapes from under the shoulder first and the hip next. Keep
    // the taller plumes on the far side so the sideways fall stays visible.
    const side = i % 2 ? 1 : -1
    const angle = i < 42 ? ((i + 0.5) * PI) / 42 : 0.42 + rng() * 2.71
    const x = side * sin(angle)
    const z = cos(angle)
    // Track the length of the body from the shoulder to the hind legs.
    const fore = smoothstep(z, 0, 0.59)
    return {
      seed: new T.Color(64 * rng(), 64 * rng(), 0),
      mud: new T.Color().setHSL(0.067, 0.28, 0.21 + 0.16 * rng()),
      x,
      z,
      startX: x * (1.92 + 0.96 * fore),
      startZ: z * (3.76 + 0.51 * fore) - 0.78,
      delay:
        (side > 0 ? 0.084 : 0) + 0.126 * smoothstep(-z, 0, 0.9) + 0.052 * rng(),
      width: rng(),
      speed: rng(),
      lift: rng(),
    }
  })
  // Compact only the live instances. Keep their seeds attached when an
  // earlier puff vanishes, or the texture jumps as the dust thins out.
  function emit(mesh, color) {
    pose.updateMatrix()
    mesh.setMatrixAt(mesh.count, pose.matrix)
    mesh.setColorAt(mesh.count++, color)
  }
  return (age, origin, yaw) => {
    root.visible = age >= 0 && age < 2.8
    if (!root.visible) return
    root.position.copy(origin)
    root.rotation.y = yaw
    haze.material.uniforms.age.value = age
    haze.count = clods.count = 0
    pose.rotation.set(0, 0, 0)
    for (let i = 0; i < samples.length; i++) {
      const { x, z, startX, startZ, delay, width, speed, lift } = samples[i]
      const low = i < 42
      const t = age - delay + (low ? 0.076 : -0.05)
      if (t <= 0) continue
      const front = 1 - exp(-t * (low ? 3.56 : 2.54))
      const reach = front * (low ? 5.35 + 2.98 * speed : 2.12 + 2.83 * speed)
      const size = (0.84 + 2.8 * front + 1.16 * t) * (0.74 + 0.59 * width)
      const rise = low
        ? 0.46 + 0.28 * lift
        : (1.19 + 1.31 * lift) * (x > 0 ? 0.56 : 1)
      const opacity =
        (low ? 0.7 : x > 0 ? 0.41 : 0.57) *
        smoothstep(t, 0, 0.09) *
        (1 - smoothstep(t, 0.31, (low ? 1.24 : 2.09) + 0.55 * speed))
      if (!opacity) continue
      pose.position.set(
        startX + x * reach + 0.35 * t * t,
        0.24 + rise * front,
        startZ + z * reach * 0.75,
      )
      pose.scale.set(size * 1.22, size * (low ? 0.42 : 0.86), opacity)
      emit(haze, samples[i].seed)
    }
    for (let i = 0; i < clods.instanceMatrix.count; i++) {
      const { x, z, startX, startZ, delay, width, speed, lift } = samples[i]
      const t = age - delay
      const y = 0.11 + t * (2.64 + 5.68 * lift - 4.905 * t)
      if (t < 0 || y <= 0) continue
      const reach = ((4.1 + speed * 5.17) * t) / (1 + 0.25 * t)
      const size = (0.049 + 0.126 * width ** 2) * smoothstep(y, 0, 0.24)
      pose.position.set(startX + x * reach, y, startZ + z * reach)
      pose.scale.set(size, size * 0.66, size * 1.48)
      pose.rotation.set(i + t * 8, t * 9 * width, t * 11 * lift)
      emit(clods, samples[i].mud)
    }
    for (const mesh of batches) {
      mesh.visible = mesh.count > 0
      if (mesh.visible)
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    }
  }
}
