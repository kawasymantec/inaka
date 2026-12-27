import * as T from 'three'
import { group } from './modelParts.js'

const { smoothstep, lerp } = T.MathUtils
const up = new T.Vector3(0, 1, 0)

// The same moving yoke directs the actual spot, lens and illuminated mist.
// Keep both spots in the scene even while unpowered, so closing the contactors
// doesn't trigger a new shader variant in the middle of the camera move.
export function deckLights({ scene, root, cylinder, box, lamp, mecha }) {
  const mounts = [-1, 1].map((k) => {
    const color = k < 0 ? 0xffe4c3 : 0xc7e5ff
    const x = k * 3.08,
      z = k < 0 ? 3.64 : 4.05
    const spot = new T.SpotLight(color, 0, 14, 0.4, 0.78, 1.4)
    spot.position.set(x, 0.42, z)
    scene.add(spot, spot.target)
    const casing = group(root, x, 0.42, z)
    const head = group(casing)
    cylinder(casing, 0x1c2533, 0, -0.356, 0, 0.34, 0.15, 0.38)
    cylinder(casing, 0x967343, 0, -0.261, 0, 0.27, 0.05, 0.32)
    for (const s of [-1, 1])
      box(casing, 0x434956, s * 0.268, -0.114, 0, 0.061, 0.341, 0.106)
    cylinder(head, 0x1c2431, 0, 0, 0, 0.22, 0.314, 0.163)
    for (const y of [-0.12, -0.06, 0, 0.13])
      cylinder(head, 0x576574, 0, y, 0, 0.23 + y * 0.14, 0.024, 0.23 + y * 0.14)
    const lens = new T.Mesh(
      new T.CircleGeometry(0.19, 20),
      new T.MeshBasicMaterial({ color }),
    )
    lens.rotation.x = -Math.PI / 2
    lens.position.y = 0.16
    head.add(lens)
    const glow = lamp(head, 0, 0.233, 0, 1, 1, color, 0.94)
    const mist = new T.Mesh(
      new T.CylinderGeometry(1, 0.075, 1, 36, 1, true),
      new T.ShaderMaterial({
        uniforms: { energy: { value: 0 }, tint: { value: new T.Color(color) } },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
        varying vec2 haze;
        void main(){
          vec4 v=modelViewMatrix*vec4(position,1.);
          haze=vec2(uv.y,abs(dot(normalize(normalMatrix*normal),normalize(-v.xyz))));
          gl_Position=projectionMatrix*v;
        }`,
        fragmentShader: `
        varying vec2 haze;
        uniform float energy;
        uniform vec3 tint;
        void main(){
          float density=(1.-haze.x)*(1.-haze.x)*smoothstep(0.,.65,haze.y);
          gl_FragColor=vec4(tint,energy*density);
        }`,
      }),
    )
    head.add(mist)
    const direction = new T.Vector3()
    return (t) => {
      casing.visible = t >= 7 && t < 21.48
      if (!casing.visible) {
        spot.intensity = 0
        return
      }
      const start = k < 0 ? 8.09 : 8.73
      const power = smoothstep(t, start, start + 0.14)
      const tilt = smoothstep(t, start + 0.12, k < 0 ? 10.73 : 11.11)
      spot.target.position.set(
        k * lerp(1.41, 0.43, tilt),
        lerp(2.02, k < 0 ? 7.65 : 9.26, tilt),
        0.72,
      )
      direction.subVectors(spot.target.position, spot.position)
      const throwLength = direction.length()
      spot.angle = lerp(0.48, 0.279, tilt)
      spot.intensity = power * lerp(17, k < 0 ? 93 : 139, tilt)
      head.quaternion.setFromUnitVectors(up, direction.normalize())
      lens.material.color.setHex(color).multiplyScalar(0.008 + power)
      glow.scale.setScalar(1.83 * power)
      mist.visible = power > 0
      mist.material.uniforms.energy.value = 0.28 * power
      const radius = Math.tan(spot.angle) * throwLength * 0.92
      mist.scale.set(radius, throwLength, radius)
      mist.position.y = throwLength * 0.5 + 0.158
    }
  })
  // Batch materials are installed by rig.done() before the first frame.
  const hall = new Set(),
    suit = new Set()
  function collect(o, levels) {
    const value = o.material?.userData?.hallLight
    if (value) levels.add(value)
  }
  return (t) => {
    if (!hall.size) {
      root.traverse((o) => collect(o, hall))
      mecha.root.traverse((o) => collect(o, suit))
    }
    for (const light of mounts) light(t)
    const rise = smoothstep(t, 8.1, 11)
    const inside = t >= 7 && t < 21.48
    for (const u of hall) u.value = inside ? 0.05 + 0.083 * rise : 1
    for (const u of suit) u.value = inside ? 0.1 + 0.44 * rise : 1
  }
}
