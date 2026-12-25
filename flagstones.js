// The clear strip between the two stone drains is 3.8 m. Use a little
// under 15 cm as the common module for squares, stretchers and uprights.
// Two strips cover the wider approach without a seam down its middle.
import { DataTexture, NearestFilter, RepeatWrapping } from 'three'

const unit = (4.5 - 2 * 0.35) / 26
const columns = 52,
  rows = 256
// Filling across the street leaves narrow gaps that favour uprights.
// Counterweight the wider stones to balance the areas after packing.
const sizes = [
  [2, 2, 10.8],
  [3, 2, 13.4],
  [2, 3, 4.2],
  [2, 4, 1.8],
  [4, 2, 6.2],
  [3, 3, 1.1],
  [1, 3, 0.42],
  [3, 1, 2.7],
  [1, 2, 0.55],
  [2, 1, 3.8],
  [1, 1, 0.04],
]

function layStone() {
  let seed = 2984
  const draw = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const bytes = new Uint8Array(columns * rows * 4)
  const index = (x, y) => 4 * (x + columns * ((y + rows) % rows))
  const empty = (x, y) => x < columns && bytes[index(x, y)] === 0
  function fits(x, y, w, h) {
    if (x + w > columns) return false
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) if (!empty(x + i, y + j)) return false
    return true
  }
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < columns; x++) {
      if (!empty(x, y)) continue
      // A weighted draw among only the shapes that fit. Stagger the ends of
      // neighbouring blocks and avoid leaving isolated single-cell infill.
      let total = 0,
        w = 1,
        h = 1
      for (const [a, b, weight] of sizes) {
        if (!fits(x, y, a, b)) continue
        let chance = weight
        if (x && !empty(x - 1, y + b - 1) && empty(x - 1, y + b)) chance *= 0.53
        if (empty(x + a, y) && !empty(x + a + 1, y)) chance *= 0.41
        total += chance
        if (draw() * total < chance) {
          w = a
          h = b
        }
      }
      // Straddle the repeat so no long transverse joint gives away the atlas.
      const start = y === 0 ? -Math.floor(draw() * h) : y
      const tone = Math.round(255 * (0.6 * draw() + 0.4 * draw()))
      const sample = Math.floor(256 * draw())
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const k = index(x + i, start + j)
          // R/G store extent and the offset of this cell within one stone.
          // B/A are constant across that entire stone, even across the wrap.
          bytes[k] = w * 8 + i
          bytes[k + 1] = h * 8 + j
          bytes[k + 2] = tone
          bytes[k + 3] = sample
        }
    }
  const layout = new DataTexture(bytes, columns, rows)
  layout.magFilter = layout.minFilter = NearestFilter
  layout.wrapS = layout.wrapT = RepeatWrapping
  layout.needsUpdate = true
  return layout
}
export const flagstoneMap = layStone()

// UVs are metres across and along the OSM street. Differentiate the
// continuous coordinates before looking up any of the discontinuous IDs.
export const flagstoneShader = `
    vec2 flagDx=dFdx(pavingUV.xy),flagDy=dFdy(pavingUV.xy);
    float stoneJoint=0.;
    vec3 stone=vec3(.279,.276,.273);
    if(types.r>.001){
      vec2 grid=pavingUV.xy/${unit}+vec2(${columns / 2}.,0.);
      vec4 slab=textureLod(flagGrid,(floor(grid)+.5)/vec2(${columns}.,${rows}.),0.);
      vec2 info=floor(255.*slab.rg+.5);
      vec2 size=floor(info*.125);
      vec2 local=info-size*8.+fract(grid);
      vec2 edge=min(local,size-local)*${unit};
      vec2 pixel=abs(flagDx)+abs(flagDy);

      // Offset the crushed mineral surface independently for each slab.
      // Explicit gradients keep the grain sharp along the cut edges.
      vec2 quarry=pavingUV.xy*.59+slab.ab*vec2(8.37,14.61);
      vec3 chips=textureGrad(layer1,quarry,flagDx*.59,flagDy*.59).rgb;
      float grit=clamp(dot(chips,vec3(.299,.587,.114))-.132,-.103,.262);
      float clear=1.-smoothstep(.046,.197,max(pixel.x,pixel.y));
      stone+=grit*.964+clear*((slab.b-.5)*.164+vec3(.019,0.,-.022)*(slab.a-.5));
      stone*=.941+.141*fine;

      // Coverage of a 4–7 mm joint. Subtract the far edge of the line as
      // well as filtering the near edge, so a distant joint stays hairline.
      float halfGap=.00276+clamp(grit*.0046+.00074*(fine-.5),-.00069,.00072);
      vec2 aa=max(vec2(.00038),pixel*.706);
      vec2 line=smoothstep(-aa,aa,halfGap-edge)-smoothstep(-aa,aa,-halfGap-edge);
      line=mix(line,vec2(.017),smoothstep(vec2(.043),vec2(.153),pixel));
      stoneJoint=line.x+line.y-line.x*line.y;
      if(min(pixel.x,pixel.y)<.018){
        vec2 lip=(1.-smoothstep(vec2(.0023),vec2(.0072),edge))*
                 (1.-smoothstep(vec2(.003),vec2(.018),pixel));
        stone*=1.+dot(lip*sign(size*.5-local),vec2(.12,-.087));
      }
      vec3 mortar=vec3(.047,.045,.041)*(.63+.69*fine);
      // The outermost flags get less foot traffic; a little moss takes
      // in the joints beside the channel, where the stones stay damp.
      if(xz.y>129. && xz.y<243. && abs(pavingUV.x)<3.42 && xz.x>66.){
        float gutter=smoothstep(1.635,2.38,abs(pavingUV.x));
        float moss=gutter*smoothstep(.32,.71,fine+.24*macro);
        mortar=mix(mortar,vec3(.064,.08,.027),moss);
        stone*=1.-gutter*.247-vec3(.098,.023,.157)*moss;
      }
      stone=mix(stone,mortar,stoneJoint);
    }
`
