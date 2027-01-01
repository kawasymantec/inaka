import { T, renderer, scene, camera } from './engine.js'
import { solar } from './vista.js'
import { economical } from './quality.js'
import { galleries } from './gallery.js'

// Precompute lamp falloff in half-metre cells around the shopfronts. World
// positions reconstructed from depth let a passer-by pick up the same
// light as the paving, without a separate light draw for each lantern.
function shopLights() {
  const w = 448,
    h = 848,
    pixels = new Uint8Array(w * h * 2)
  for (const { x, z, y, c, s, w: half, d, id } of galleries) {
    const reach = Math.ceil(half + d + 5)
    const strength = id % 4 === 0 ? 0.16 : id % 4 === 3 ? 0.65 : 1
    for (
      let j = Math.max(0, Math.floor((z - reach) * 2));
      j < Math.min(h, 2 * (z + reach));
      j++
    ) {
      for (
        let i = Math.max(0, Math.floor((x + 35 - reach) * 2));
        i < Math.min(w, 2 * (x + 35 + reach));
        i++
      ) {
        const u = (i + 0.5) * 0.5 - 35 - x,
          v = (j + 0.5) * 0.5 - z
        const side = Math.abs(u * c - v * s),
          front = u * s + v * c
        if (side > half + 0.4 || front < -d || front > 4.5) continue
        const door = Math.exp(-0.382 * side * side)
        const display = 0.6 + 0.23 * Math.cos(side * 3)
        const inside = Math.max(0, 1 - (side / (half + 0.38)) ** 8)
        const depth = Math.exp(-0.235 * (front + 0.45) ** 2)
        let glow = Math.max(
          0.52 * Math.exp(-0.54 * (front + 1.91) ** 2),
          (door + 0.69 * display) * depth,
        )
        const k = (i + w * j) * 2
        glow = Math.min(255, Math.floor(strength * inside * glow * 181))
        if (glow > pixels[k]) {
          pixels[k] = glow
          pixels[k + 1] = Math.max(
            0,
            Math.min(255, Math.round((y - 80) * 2.75)),
          )
        }
      }
    }
  }
  const map = new T.DataTexture(pixels, w, h, T.RGFormat)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
// Keep one shader set for the mirror, the screen and every time of day.
// Resolve edge coverage, portrait focus, and
// lantern spill together with the display transform. No multisampled target,
// bloom pyramid, or second screen pass.
// (night grade, light level, festival power, vignette). Zero is the
// original village transform, including the ordinary lantern field.
export const nightLens = new T.Vector4(0, 0, 1, 0)
export const torchOrigin = new T.Vector3(),
  torchRay = new T.Vector3()
const size = new T.Vector2()
let frame, quad
const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
function softEdges() {
  frame = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  })
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      focus: { value: 0 },
      still: { value: frame.texture },
      depth: { value: frame.depthTexture },
      inv: { value: new T.Vector2() },
      stepUV: { value: new T.Vector2() },
      nf: { value: new T.Vector2() },
      twilight: solar.twilight,
      nightLens: { value: nightLens },
      torchOrigin: { value: torchOrigin },
      torchRay: { value: torchRay },
      lightField: { value: null },
      worldFromView: { value: camera.matrixWorld },
    },
    vertexShader: `
      varying vec2 screenUV;
      void main() {
        screenUV=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      varying vec2 screenUV;
      uniform sampler2D still,depth,lightField;
      uniform vec2 nf,inv,stepUV;
      uniform float twilight,focus;
      uniform vec4 nightLens;
      uniform vec3 torchOrigin,torchRay;
      uniform mat4 worldFromView;
      float distanceAt(vec2 u){
        return nf.x*nf.y/mix(nf.y,nf.x,texture2D(depth,u).r);
      }
      vec3 filterEdge(vec2 uv, vec3 src){
        // Four half-texel bilinear taps. At a high contrast discontinuity
        // filter along its tangent, never smear a thin line across its width.
        vec2 a=stepUV*.5;
        vec3 luma=vec3(.2126,.7152,.0722);
        float nw=dot(luma,texture2D(still,uv-a).rgb);
        float ne=dot(luma,texture2D(still,uv+vec2(a.x,-a.y)).rgb);
        float se=dot(luma,texture2D(still,uv+a).rgb);
        float sw=dot(luma,texture2D(still,uv+vec2(-a.x,a.y)).rgb);
        vec2 axis=vec2(nw+ne-sw-se,nw+sw-ne-se);
        float edge=max(abs(axis.x),abs(axis.y));
        if(edge<.034) return src;
        vec2 delta=stepUV*vec2(1.,-1.)*axis*(.72/edge);
        vec3 avg=.5*(texture2D(still,uv+delta).rgb+texture2D(still,uv-delta).rgb);
        return mix(src,avg,.61*smoothstep(.034,.19,edge));
      }
      void main(){
        vec2 uv=screenUV;
        vec3 color=filterEdge(uv,texture2D(still,uv).rgb);
        if(focus>0.){
          float z=distanceAt(uv);
          if(z>focus+.36){
            float lens=min(5.,.005/stepUV.y)*smoothstep(.36,5.4,z-focus)/focus;
            vec2 ray2=vec2(1.,0.);
            float wt=1.;
            for(int i=0;i<6;i++){
              ray2=mat2(-.73737,.67549,-.67549,-.73737)*ray2;
              vec2 o=uv+stepUV*ray2*lens*sqrt((float(i)+.5)/6.);
              float contribution=smoothstep(.28,.67,distanceAt(o)-focus);
              color+=texture2D(still,o).rgb*contribution;
              wt+=contribution;
            }
            color/=wt;
          }
        }
        if(twilight>.025 && nightLens.z>.001){
          vec3 ray=mat3(worldFromView)*vec3((2.*uv-1.)*inv,-1.);
          vec3 world=worldFromView[3].xyz+ray*distanceAt(uv);
          if(world.z>10.&&world.z<413.&&world.x> -34.&&world.x<188.){
            vec2 room=texture2D(lightField,(world.xz+vec2(35.,0.))/vec2(224.,424.)).rg;
            float height=world.y-(room.g*255./2.75+80.);
            float fall=(1.-smoothstep(1.27,2.27,abs(height-1.136)))*twilight*twilight;
            color+=(color+.014)*room.r*fall*nightLens.z*vec3(3.33,1.482,.466);
          }
          // Warm bounce from both rows of paper lanterns, the central arch
          // and the six stalls. World-space attenuation also lights passers-by.
          if(twilight>.03&&abs(world.z+11.)<16.&&abs(world.x-52.)<26.){
            vec3 q=world-vec3(52.,100.,-12.);
            float booth=abs(q.x)-7.;
            vec3 s=vec3(booth-4.4*clamp(round(booth/4.4),0.,2.),q.y+.41,q.z+.635);
            float glow=.89/(1.+dot(s,s)*.28);
            vec3 gate=vec3(max(0.,abs(q.x)-3.),q.y-1.,q.z+.7);
            glow+=.65/(1.+dot(gate,gate)*.24);
            vec3 cable=vec3(max(0.,abs(q.x)-15.),q.y-2.6,q.z-2.1);
            glow+=.47/(1.+dot(cable,cable)*.13);
            glow*=twilight*twilight*nightLens.z;
            color+=(color+.016)*glow*vec3(2.9,1.258,.417);
          }
        }
        // A little bounced daylight in dense timber, below the range of
        // bright stone. Reduce the saturation of sunlit summer foliage.
        float y=dot(color,vec3(.2126,.7152,.0722));
        color=mix(vec3(y),color,.89);
        color+=vec3(.005,.0056,.0063)*(1.-smoothstep(.012,.15,y));
        // The lens shares the existing colour/depth pass. Reconstruct a
        // world-space beam so its footprint follows steps and close walls.
        if(nightLens.w>.001){
          float z=distanceAt(uv);
          vec3 ray=mat3(worldFromView)*vec3((2.*uv-1.)*inv,-1.);
          vec3 world=worldFromView[3].xyz+ray*z;
          float dark=nightLens.x;
          float sky=smoothstep(61.,162.,z);
          vec3 moon=mix(color,vec3(y),.29)*vec3(.76,1.02,1.14);
          moon=mix(moon,vec3(.018,.043,.061)+vec3(.037,.047,.056)*y,.81*sky);
          color=mix(color,moon,dark);
          if(nightLens.y>.01){
            vec3 beam=world-torchOrigin;
            float reach=max(.001,length(beam));
            float cone=dot(beam,torchRay)/reach;
            float power=smoothstep(.827,.956,cone)*.42+smoothstep(.932,.997,cone)*.91;
            float gain=power*nightLens.y/(1.+.023*reach*reach);
            color+=(vec3(.049)+color*2.74)*vec3(1.18,1.1,.91)*gain;
            color+=.008*power*nightLens.y*vec3(.71,.89,1.);
          }
          float edge=dot(uv-.5,uv-.5);
          color*=1.-.54*nightLens.w*smoothstep(.06,.54,edge);
        }
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  quad = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
}

function outdoorTone(draw) {
  const previous = renderer.toneMapping
  renderer.toneMapping = T.ACESFilmicToneMapping
  try {
    return draw()
  } finally {
    renderer.toneMapping = previous
  }
}

// Precompile the same programs as the next ordinary view, without drawing
// anything to the player's screen. Use the existing lighting and shadows.
export async function prepareCostume(group) {
  const old = renderer.getRenderTarget()
  try {
    if (!frame) softEdges()
    renderer.setRenderTarget(frame)
    return renderer.compileAsync(group, camera, scene)
  } finally {
    renderer.setRenderTarget(old)
  }
}

export function releasePictureBuffers() {
  if (!frame) return
  frame.dispose()
  quad.material.uniforms.lightField.value?.dispose()
  quad.geometry.dispose()
  quad.material.dispose()
  frame = quad = null
}

export function develop(focus = 0, preview = false, trace) {
  if (!frame) softEdges()
  const lens = quad.material.uniforms
  const previous = renderer.getRenderTarget()
  const autos = renderer.info.autoReset
  if (solar.twilight.value > 0.025 && !lens.lightField.value)
    lens.lightField.value = shopLights()
  renderer.getDrawingBufferSize(size)
  if (preview) size.set(8, 8)
  frame.setSize(size.x, size.y)
  const m = camera.projectionMatrix.elements
  lens.inv.value.set(1 / m[0], 1 / m[5])
  lens.nf.value.set(camera.near, camera.far)
  lens.stepUV.value.set(1 / size.x, 1 / size.y)
  lens.focus.value = economical(renderer) ? 0 : focus
  try {
    renderer.setRenderTarget(frame)
    renderer.render(scene, camera)
    trace?.part('finish')
    renderer.setRenderTarget(previous)
    renderer.info.autoReset = false
    outdoorTone(() => renderer.render(quad, flat))
  } finally {
    renderer.info.autoReset = autos
    renderer.setRenderTarget(previous)
  }
}
