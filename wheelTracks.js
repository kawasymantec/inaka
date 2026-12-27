// A moving, world-aligned patch shared by the full leaves and the cheaper
// strips of rice. R holds the tyre marks. G is the lighter bend underneath
// the chassis. These recover separately when the truck has moved on.
import * as T from 'three'
import { bindBrowse, browseShader } from './wildlife/trample.js'

const size = 256,
  scale = 8
const half = size / 2,
  width = size / scale,
  stride = size * 2
const { abs, max, min, ceil, floor, round, hypot } = Math

export function wheelTracks() {
  const data = new Uint8Array(stride * size)
  const texture = new T.DataTexture(data, size, size, T.RGFormat)
  texture.minFilter = texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  const area = new T.Vector4(0, 0, 1 / width, 0)
  let at = null,
    last = 0,
    until = 0
  let left = 0,
    top = 0

  // Shift by whole texels only. A parked truck and a turning camera
  // neither move the marks nor trigger a texture upload after recovery.
  function move(x, z) {
    const dx = round(x * scale) - half - left,
      dz = round(z * scale) - half - top
    if (abs(dx) < 24 && abs(dz) < 24) return
    left += dx
    top += dz
    if (abs(dx) >= size || abs(dz) >= size) data.fill(0)
    else {
      const offset = max(0, -dz) * stride,
        end = min(size, size - dz) * stride
      data.copyWithin(offset, offset + dz * stride, end + dz * stride)
      data.fill(0, 0, offset)
      data.fill(0, end)
      const a = max(0, -dx) * 2,
        b = min(size, size - dx) * 2
      for (let i = offset; i < end; i += stride) {
        data.copyWithin(i + a, i + a + dx * 2, i + b + dx * 2)
        data.fill(0, i, i + a)
        data.fill(0, i + b, i + stride)
      }
    }
  }

  // Dimensions from the four tyre hubs in truck.js, in metres. A lower
  // pressure between the tyres lets the undercarriage comb the stalks.
  function press(x, z, c, s) {
    const cx = x * scale - left - 0.5,
      cz = z * scale - top - 0.5
    const w = ceil(scale * (abs(c) * 1.08 + abs(s) * 2.01))
    const d = ceil(scale * (abs(s) * 1.08 + abs(c) * 2.01))
    for (let j = ceil(cz - d); j <= cz + d; j++)
      for (let i = ceil(cx - w); i <= cx + w; i++) {
        const dx = (i - cx) / scale,
          dz = (j - cz) / scale
        const u = abs(dx * c - dz * s),
          v = dx * s + dz * c
        const hull = max(u - 0.77, abs(v) - 1.69)
        if (hull > 0.31) continue
        const contact = min(abs(v + 0.905), abs(v - 1.017))
        const tyre = max(
          (abs(u - 0.648) - 0.105) / 0.157,
          (contact - 0.19) / 0.156,
        )
        const k = j * stride + i * 2
        data[k] = max(data[k], round(255 * (1 - max(0, tyre))))
        data[k + 1] = max(data[k + 1], round(205 * (1 - max(0, hull) / 0.31)))
      }
  }

  function update(t, body) {
    const tick = floor(t * 88)
    const elapsed = tick - last
    const distance = at && body ? hypot(body.x - at.x, body.z - at.z) : Infinity
    const parked =
      distance < 0.001 && abs(body.s - at.s) + abs(body.c - at.c) < 0.0002
    if (parked && elapsed >= 0 && (last >= until || !elapsed)) return
    if (!at && !body && !area.w) return
    if (elapsed < 0 || (at && body && distance > 3)) {
      data.fill(0)
      at = null
      until = tick
    }
    if (elapsed > 0) {
      const lift = elapsed * 7
      for (let i = 0; i < data.length; i += 2) {
        data[i] = max(0, data[i] - elapsed)
        data[i + 1] = max(0, data[i + 1] - lift)
      }
    }
    if (!parked && at) until = tick + 255
    if (body) {
      move(body.x, body.z)
      if (at && !parked) {
        // Sweep the whole chassis between renders, also in reverse.
        const turn = Math.atan2(
          body.s * at.c - body.c * at.s,
          body.s * at.s + body.c * at.c,
        )
        const n = ceil((distance + abs(turn) * 1.9) * scale)
        const a = Math.atan2(at.s, at.c)
        for (let i = 1; i < n; i++) {
          const f = i / n,
            r = a + turn * f
          press(
            at.x + f * (body.x - at.x),
            at.z + f * (body.z - at.z),
            Math.cos(r),
            Math.sin(r),
          )
        }
      }
      press(body.x, body.z, body.c, body.s)
    }
    last = tick
    at = body
    area.set(left / scale, top / scale, 1 / width, body || tick < until ? 1 : 0)
    texture.needsUpdate = true
  }
  return { update, texture, area }
}

export const tracks = wheelTracks()
export function bindTracks(shader) {
  bindBrowse(shader)
  shader.uniforms.trackArea = { value: tracks.area }
  shader.uniforms.trackMap = { value: tracks.texture }
}
export const trackShader = `
${browseShader}
uniform sampler2D trackMap;
uniform vec4 trackArea;
float compression(vec2 p) {
  vec2 uv=(p-trackArea.xy)*trackArea.z;
  float edge=max(abs(uv.x-.5),abs(uv.y-.5));
  if(trackArea.w==0.||edge>=.5) return browse(p);
  vec2 pressure=textureLod(trackMap,uv,0.).rg;
  return max(browse(p),max(pressure.x,pressure.y)*(1.-smoothstep(.39,.5,edge)));
}
`
