// The stream and the flooded beds share a handful of expanding wave
// trains. Neither walking through one plot nor throwing a pebble allocates
// more uniforms. Surface height is independent of the hidden river bed.
import { T } from './engine.js'
import { ground } from './terrain.js'
import { paddyLevel } from './irrigation.js'
import { readStream } from './riverSurface.js'
import { crossing } from './collision.js'
import { stoneTop } from './bankFooting.js'

const reach = {}
export function waterAt(x, z) {
  const paddy = paddyLevel(x, z)
  if (paddy !== undefined && paddy > ground(x, z) + 0.003) return paddy
  if (
    readStream(x, z, reach) &&
    !crossing(x, z) &&
    reach.level > Math.max(reach.bed, stoneTop(x, z)) + 0.003
  )
    return reach.level
}
const wakes = Array.from({ length: 6 }, () => new T.Vector4(0, 0, -100, 0))
let next = 0
export function wetStep(at, t, force = 1) {
  if (waterAt(at.x, at.z) === undefined) return false
  wakes[next++ % wakes.length].set(at.x, at.z, t, force)
  return true
}
const spreading = `
uniform vec4 wakes[6];
vec3 ripples(vec2 p,float t,vec2 current){
  vec3 wave=vec3(0.);
  for(int j=0;j<6;j++){
    vec4 wake=wakes[j];
    float age=t-wake.z;
    if(age>1.67||age<0.)continue;
    vec2 delta=p-wake.xy-current*age;
    float r=length(delta);
    float band=r-.063-.606*age;
    float weight=exp(-55.*band*band-1.65*age)*wake.w;
    wave.xy+=delta/max(.012,r)*(.25*weight*sin(72.*band));
    wave.z+=weight*max(0.,cos(79.*band));
  }
  return wave;
}
`
export function bindWakes(shader) {
  shader.uniforms.wakes = { value: wakes }
  shader.fragmentShader = spreading + shader.fragmentShader
}
