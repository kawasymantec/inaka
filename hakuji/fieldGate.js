import * as T from 'three'
import { gateSeconds } from './battleRules.js'
const { sin, cos, PI } = Math
const { clamp } = T.MathUtils
const V = T.Vector3
const yaxis = new V(0, 1, 0)

export function mesh(parent, geo, color, alpha = 1) {
  const obj = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      color,
      transparent: alpha < 1,
      depthWrite: alpha === 1,
      opacity: alpha,
      blending: alpha < 1 ? T.AdditiveBlending : T.NormalBlending,
      side: T.DoubleSide,
    }),
  )
  parent.add(obj)
  return obj
}
export function novaGate(scene) {
  const root = new T.Group(),
    frames = []
  root.visible = false
  scene.add(root)
  const swirl = { value: 0 }
  const dark = new T.Mesh(
    new T.CircleGeometry(11.7, 8),
    new T.ShaderMaterial({
      uniforms: { swirl },
      side: T.DoubleSide,
      vertexShader:
        'varying vec2 p; void main(){p=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: [
        'varying vec2 p;uniform float swirl;void main(){',
        'float r=length(p);float a=atan(p.y,p.x)+r*4.-swirl*.7;',
        'float d=sin(7.*a+swirl)*.06+sin(a*13.-swirl*.5)*.03;',
        'float w=pow(.5+.5*cos((r+d)*41.-swirl*2.6),6.);',
        'vec3 ink=mix(vec3(.003,.009,.053),vec3(.012,.27,.582),r*r*r*r);',
        'vec3 glow=vec3(.012,.39,1.)*(w*.31+pow(r,12.)+.48*pow(1.-r,5.));',
        'gl_FragColor=vec4(ink+glow,1.);',
        '#include <colorspace_fragment>',
        '}',
      ].join('\n'),
    }),
  )
  root.add(dark)
  dark.rotation.z = PI / 8
  const ring = mesh(
    root,
    new T.RingGeometry(11.3, 13.5, 8, 1, PI / 8),
    0x3ecfff,
    0.28,
  )
  ring.position.z = 0.04
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4
    const edge = mesh(root, new T.BoxGeometry(9.28, 0.49, 0.66), 0x406595)
    edge.position.set(11.32 * sin(a), 11.32 * cos(a), 0.12)
    edge.rotation.z = -a
    frames.push(edge)
    const line = mesh(root, new T.BoxGeometry(8.65, 0.088, 0.16), 0x97eaff)
    line.position.set(10.85 * sin(a), 10.85 * cos(a), 0.16)
    line.rotation.z = -a
    const star = mesh(root, new T.OctahedronGeometry(0.62), 0xb7ffff)
    star.position.set(12.3 * sin(a + PI / 8), 12.3 * cos(a + PI / 8), 0.28)
  }
  const spirals = []
  for (let i = 0; i < 6; i++) {
    const thread = mesh(
      root,
      new T.RingGeometry(
        5 + i * 0.72,
        5.11 + i * 0.72,
        8,
        1,
        PI * i * 0.4,
        PI * 1.4,
      ),
      0x62eeff,
      0.47,
    )
    thread.position.z = 0.2 + i * 0.041
    spirals.push(thread)
  }
  return {
    root,
    frames,
    animate(s) {
      swirl.value = s.time
      const n = Math.floor(((gateSeconds - s.gate) * 8) / gateSeconds)
      frames.forEach((q, i) =>
        q.material.color.setHex(i < n ? 0xd0ffff : 0x4873ab),
      )
      spirals.forEach(
        (q, i) => (q.rotation.z = s.time * (i % 2 === 1 ? 0.34 : -0.26)),
      )
      if (s.mode === 'gate')
        root.scale.setScalar(
          0.012 + 0.988 * clamp((s.elapsed - 1.1) / 1.8, 0, 1),
        )
      else
        root.scale.setScalar(
          (0.69 + (0.31 * (root.position.y - 9.2)) / 8.8) *
            (1 + 0.015 * sin(s.time * 6)),
        )
    },
  }
}

export function beam(scene, tint) {
  const root = new T.Group()
  scene.add(root)
  root.visible = false
  for (let [r, c, a] of [
    [0.58, 0xfffbdb, 1],
    [1, tint, 0.76],
    [1.8, tint, 0.24],
    [2.8, tint, 0.065],
  ]) {
    mesh(root, new T.CylinderGeometry(r, r * 0.72, 1, 12), c, a)
  }
  const dir = new V()
  return (from, to, w) => {
    root.visible = !!w
    if (!w) return
    dir.subVectors(to, from)
    root.scale.set(w, dir.length(), w)
    root.position.copy(from).lerp(to, 0.5)
    root.quaternion.setFromUnitVectors(yaxis, dir.normalize())
  }
}
