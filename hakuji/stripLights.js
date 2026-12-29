import * as T from 'three'

// The lit boxes still draw their opaque cores. Expand a camera-facing ribbon
// around each core, batching the ribbons by moving part. No colour copy or
// full-screen blur is needed, and the pilot and armour still occlude them.
function haloMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec3 halfAxis;
      attribute vec3 lamp;
      varying vec4 strip;
      varying vec3 energy;
      void main(){
        vec3 end = (modelViewMatrix * vec4(position,1.)).xyz;
        vec3 other = end - uv.x * 2. * (mat3(modelViewMatrix) * halfAxis);
        // Clip the long guide rails in view space before widening them.
        // This also covers a camera moving along a light through the tunnel.
        if(min(end.z,other.z) >= -.04) {
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        if(end.z > -.04) end=mix(end,other,(-.04-end.z)/(other.z-end.z));
        if(other.z > -.04) other=mix(other,end,(-.04-other.z)/(end.z-other.z));
        vec3 axis = (end-other)*.5*uv.x;
        vec3 eye = normalize(-end);
        vec3 side = cross(eye, axis);
        float len = length(side);
        side = len > .00001 ? side / len : vec3(1.,0.,0.);
        vec3 along = cross(side, eye);
        float width = lamp.z;
        float radius = width * 6.5;
        float z = -end.z;
        // Leave a small footprint for distant lights to avoid sparkle.
        float size = max(radius, z * .013);
        float fade = min(1., radius / size) * (1.-smoothstep(32.,87.,z));
        float k = len / size;
        strip = vec4(uv.x*(k+1.),uv.y,k,fade);
        energy = mix(vec3(.08,.67,1.),vec3(1.,.47,.07),lamp.x) * lamp.y;
        end += (along*uv.x + side*uv.y) * size;
        // Pull the fringe off the recessed housing along each view ray.
        // Scaling in eye space preserves its projection and depth testing.
        end *= 1.-min(.21,width*2.55/z);
        gl_Position = projectionMatrix * vec4(end,1.);
      }`,
    fragmentShader: `
      varying vec4 strip;
      varying vec3 energy;
      void main(){
        vec2 offset = vec2(max(abs(strip.x)-strip.z,0.),strip.y);
        float d = dot(offset,offset);
        float falloff = .59 * exp(-d*47.) + .35 * exp(-d*4.7);
        gl_FragColor = vec4(energy,strip.w*falloff*(1.-smoothstep(.68,1.,d)));
      }`,
  })
}

export function withStripLights(parts) {
  const batches = new Map()
  const axis = new T.Vector3()
  const euler = new T.Euler()
  function box(parent, tint, x, y, z, w, h, d, rotation) {
    if (tint >= 0) return parts.box(parent, tint, x, y, z, w, h, d, rotation)
    const red = -tint >> 16,
      green = (-tint >> 8) & 255,
      blue = -tint & 255
    const warm = red > 210 && green >= 122 && blue < 170
    const cold = blue >= 200 && green >= 178 && red < 205 && green <= blue
    // Leave red beacons, white floodlights, green indicators and the
    // unlit brass warning paint on their own circuits.
    if (!warm && !cold)
      return parts.box(parent, tint, x, y, z, w, h, d, rotation)
    const length = Math.max(w, h, d)
    parts.box(parent, warm ? -0xffda80 : -0xa3f7ff, x, y, z, w, h, d, rotation)
    if (!batches.has(parent))
      batches.set(parent, {
        position: [],
        halfAxis: [],
        uv: [],
        lamp: [],
        indices: [],
      })
    const batch = batches.get(parent)
    const first = batch.position.length / 3
    const width =
      w === length
        ? Math.max(h, d)
        : h === length
          ? Math.max(w, d)
          : Math.max(w, h)
    axis
      .set(0, 0, 0)
      .setComponent(w === length ? 0 : h === length ? 1 : 2, length * 0.5)
    if (rotation?.isQuaternion) axis.applyQuaternion(rotation)
    else if (rotation) axis.applyEuler(euler.set(...rotation))
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        batch.position.push(x + axis.x * u, y + axis.y * u, z + axis.z * u)
        batch.halfAxis.push(axis.x, axis.y, axis.z)
        batch.uv.push(u, v)
        batch.lamp.push(
          warm ? 1 : 0,
          length > 8 ? 0.55 : 0.82,
          Math.min(0.22, width),
        )
      }
    batch.indices.push(
      first,
      first + 1,
      first + 2,
      first + 2,
      first + 1,
      first + 3,
    )
  }
  function done() {
    parts.done()
    if (!batches.size) return
    const material = haloMaterial()
    for (const [parent, { indices, ...attrs }] of batches) {
      const geo = new T.BufferGeometry()
      for (const [key, items] of Object.entries(attrs))
        geo.setAttribute(
          key,
          new T.Float32BufferAttribute(items, key === 'uv' ? 2 : 3),
        )
      geo.setIndex(indices)
      const glow = new T.Mesh(geo, material)
      glow.name = '誘導灯／光芒'
      glow.raycast = () => {}
      parent.add(glow)
    }
    batches.clear()
  }
  return { ...parts, box, done }
}
