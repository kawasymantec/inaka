// A few recent hoof and rooting marks suffice for a single visible herd.
// The ordinary rice shaders also draw these marks in shadow and reflection.
import { Vector4 } from 'three'

const marks = Array.from({ length: 12 }, () => new Vector4(0, 0, 0, 0))
const area = new Vector4(0, 0, 0, 0)
let last = 0

export function trample(x, z, reach, force) {
  let mark = marks.find(
    (p) => p.w > 0 && (p.x - x) ** 2 + (p.y - z) ** 2 < 0.13,
  )
  if (!mark) {
    mark = marks[last]
    last = (last + 1) % marks.length
  }
  mark.set(x, z, 1 / (reach * reach), force)
}

export function recover(dt, player) {
  let count = 0
  let x0 = Infinity,
    x1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity
  for (const m of marks) {
    m.w = Math.max(0, m.w - dt * 0.156)
    if (!m.w || (m.x - player.x) ** 2 + (m.y - player.z) ** 2 > 55 * 55)
      continue
    count++
    x0 = Math.min(x0, m.x)
    z0 = Math.min(z0, m.y)
    x1 = Math.max(x1, m.x)
    z1 = Math.max(z1, m.y)
  }
  // Most rice lies well outside the small disturbed strip. Reject it
  // before traversing the hoof marks, even with a herd in the same plot.
  if (!count) area.w = 0
  else
    area.set(
      (x0 + x1) * 0.5,
      (z0 + z1) * 0.5,
      (1 + 0.5 * Math.hypot(x1 - x0, z1 - z0)) ** 2,
      count,
    )
}

export function bindBrowse(shader) {
  shader.uniforms.browseArea = { value: area }
  shader.uniforms.browseMarks = { value: marks }
}

export const browseShader = `
uniform vec4 browseArea;
uniform vec4 browseMarks[12];
float browse(vec2 p){
  vec2 rel = p - browseArea.xy;
  if (browseArea.w == 0. || dot(rel,rel)>browseArea.z) return 0.;
  float bend = 0.;
  for (int i=0; i<12; i++) {
    vec4 hoof = browseMarks[i];
    vec2 q = p - hoof.xy;
    bend=max(bend,hoof.w*(1.-dot(q,q)*hoof.z));
  }
  return min(bend, .94);
}
`
