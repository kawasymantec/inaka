// A seamless 4.9 m patch of capillary ripples. R/G store signed slopes,
// B a coarser pocket of bubbles and A the occasional bright fleck. All
// samples are linear data, independent of road and land textures.
import { T } from './engine.js'
export function rippleMap() {
  const n = 256,
    pixels = new Uint8Array(n * n * 4)
  const grid = new Float32Array(n * n)
  const { sin, cos, PI, floor } = Math
  let seed = 8491
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const index = (i, j) => (i & 255) + ((j & 255) << 8)
  const ease = (t) => t * t * (3 - 2 * t)
  function add(period, scale) {
    const data = Float32Array.from(
      { length: period * period },
      () => rnd() * 2 - 1,
    )
    const at = (x, y) => data[(x % period) + period * (y % period)]
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i * period) / n,
          y = (j * period) / n
        const a = floor(x),
          b = floor(y),
          u = ease(x - a),
          v = ease(y - b)
        const front = at(a, b) * (1 - u) + at(a + 1, b) * u
        const back = at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u
        grid[index(i, j)] += scale * (front * (1 - v) + back * v)
      }
  }
  add(7, 0.82)
  add(15, 0.56)
  add(31, 0.273)
  add(56, 0.16)
  add(101, 0.078)
  const wave = new Float32Array(n * n)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x = (i * 2 * PI) / n,
        z = (j * 2 * PI) / n,
        k = index(i, j)
      wave[k] =
        grid[k] * 0.85 +
        0.065 * sin(17 * x - 12 * z + grid[k] * 4.9) +
        0.042 * cos(11 * x + 18 * z + grid[k] * 3.81)
    }
  const byte = (n) => Math.min(255, Math.max(0, Math.round(n)))
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const k = index(i, j)
      pixels[k * 4] = byte(
        127.5 + 528 * (wave[index(i + 1, j)] - wave[index(i - 1, j)]),
      )
      pixels[k * 4 + 1] = byte(
        127.5 + 528 * (wave[index(i, j + 1)] - wave[index(i, j - 1)]),
      )
      pixels[k * 4 + 2] = byte(127.5 + 123 * grid[k])
      pixels[k * 4 + 3] = byte(255 * rnd())
    }
  const t = new T.DataTexture(pixels, n, n)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = t.needsUpdate = true
  return t
}

// Two overlapping ages advect the same features down the local channel.
// The older sample expires at zero weight. This bounds UV distortion at
// bends even after a long session. Both phases have downstream velocity.
export const streamMotion = `
vec4 waterDetail(vec2 p){
  // Normals and flecks drive nonlinear highlights. Filter their smallest
  // features before shading, even when the source texture just fits a pixel.
  vec4 broad=texture2D(ripple,p/4.9,.3);
  mat2 rotate=mat2(.8,.6,-.6,.8);
  vec4 small=texture2D(ripple,rotate*p/2.17,.55);
  vec2 slope=(broad.xy-.5)*1.69+((small.xy-.5)*rotate)*.87;
  float grains=smoothstep(.58,.84,small.a);
  float foam=smoothstep(.61,.85,broad.z)*(.23+.77*grains)*
    (.21+.79*smoothstep(.42,.71,small.z));
  return vec4(slope,foam,broad.z);
}
vec4 carry(vec2 p,vec2 velocity,float seconds){
  const float cycle=3.86;
  vec2 age=fract(seconds/cycle+vec2(.0,.5));
  float weight=smoothstep(.0,1.,1.-abs(2.*age.x-1.));
  vec4 a=waterDetail(p-velocity*((age.x-.5)*cycle));
  vec4 b=waterDetail(p-velocity*((age.y-.5)*cycle)+vec2(1.712,.937));
  vec4 frame=mix(b,a,weight);
  frame.xy*=inversesqrt(weight*weight+(1.-weight)*(1.-weight));
  return frame;
}
`
