import * as T from 'three'
import { createMecha } from './models.js'

// The same joints and armour as the actual machine, in a single draw. Build
// the scan once per cockpit, folding the bind pose down into two attributes.
// The cast shadow, materials, textures and articulated rig aren't needed here.
function scanGeometry() {
  const { root, update } = createMecha(null)
  update(0, { action: 'standby' })
  root.updateMatrixWorld()
  const points = [],
    indices = [],
    materials = new Set()
  const v = new T.Vector3()
  root.traverseVisible((o) => {
    if (!o.isMesh) return
    const pos = o.geometry.attributes.position
    const offset = points.length / 3
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld)
      points.push(v.x, v.y - 5.07, v.z)
    }
    for (const j of o.geometry.index.array) indices.push(j + offset)
  })
  root.traverse((o) => {
    if (o.isMesh) {
      materials.add(o.material)
      o.geometry.dispose()
    }
  })
  for (const m of materials) m.dispose()
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  return shape
}

// Glass projection that moves in depth as Haru leans over the console.
// The scan travels through the 3D shell from the soles to the visor.
export function diagnostic(face) {
  const { smoothstep } = T.MathUtils
  const display = new T.ShaderMaterial({
    uniforms: { level: { value: 0 }, scan: { value: 0 }, age: { value: 0 } },
    vertexShader: `
 varying vec3 n;
 varying float y;
 void main(){
   n=normalize(normalMatrix*normal);
   y=position.y;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }
 `,
    fragmentShader: `
 varying vec3 n;
 varying float y;
 uniform float scan, age, level;
 void main(){
   vec3 v=normalize(n);
   float edge=pow(1.-max(.0,v.z),2.);
   float shape=clamp(.21+dot(v,normalize(vec3(-.39,.72,.54)))*.19+.57*edge,.07,1.);
   float dy=scan*11.-5.5-y;
   float bar=1.-smoothstep(.01,.19,abs(dy));
   float frost=.86+.14*sin(y*48.-age*6.);
   vec3 ink=mix(vec3(.05,.32,.58),vec3(.32,1.03,.93),smoothstep(-.15,.01,dy));
   vec3 image=ink*(shape*shape+.06)*frost;
   image+=vec3(.82,.91,1.)*bar;
   gl_FragColor=vec4(image*level,1.);
   #include <colorspace_fragment>
 }
 `,
  })
  let shell
  function mount() {
    shell = new T.Mesh(scanGeometry(), display)
    shell.scale.setScalar(0.0307)
    shell.position.set(0, 0.019, 0.223)
    face.add(shell)
  }
  return (stage, t, clock, power = 1) => {
    // Only the full boot sequence needs to build the inspection scene.
    if (!shell && (stage < 2 || stage === 6)) return
    if (!shell) mount()
    shell.visible = stage >= 2 && stage <= 5 && power > 0.007
    if (!shell.visible) return
    const u = display.uniforms
    u.age.value = clock
    u.scan.value = stage === 5 ? 1 : stage === 4 ? Math.min(1, t / 2.3) : 0
    u.level.value = power * (stage < 4 ? 0.65 : 1.13)
    shell.rotation.y =
      stage === 4
        ? -0.74 + Math.PI * 2.74 * smoothstep(t, 0, 2.62)
        : stage === 5
          ? 1.585 - 2.28 * smoothstep(t, 0, 3.07)
          : Math.sin(clock * 0.85) * 0.76
  }
}
