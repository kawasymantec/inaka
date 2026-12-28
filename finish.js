// A colour and depth resolve of the main view. The same depth buffer gives
// small objects a contact shadow, even under eaves beyond the sun's reach.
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
function cloudTexture() {
  let seed = 6841
  const pixels = new Uint8Array(128 * 128)
  for (let i = 0; i < pixels.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    pixels[i] = seed >>> 24
  }
  const tex = new T.DataTexture(pixels, 128, 128, T.RedFormat)
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

const size = new T.Vector2()
const frame = new T.WebGLRenderTarget(1, 1, {
  colorSpace: T.SRGBColorSpace,
  depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  samples: Math.min(4, renderer.capabilities.maxSamples),
})
const shadowing = new T.WebGLRenderTarget(1, 1, {
  minFilter: T.NearestFilter,
  magFilter: T.NearestFilter,
  depthBuffer: false,
})
const inverseFocal = new T.Vector2()
const pixel = new T.Vector2()
const lens = {
  focus: { value: 0 },
  still: { value: frame.texture },
  depth: { value: frame.depthTexture },
  inv: { value: inverseFocal },
  stepUV: { value: pixel },
  nf: { value: new T.Vector2(camera.near, camera.far) },
  twilight: solar.twilight,
  sunRay: solar.sunRay,
  dawn: solar.dawn,
  drift: solar.drift,
  showers: solar.showers,
  lightField: { value: null },
  shadeField: { value: cloudTexture() },
  worldFromView: { value: camera.matrixWorld },
  occlusion: { value: shadowing.texture },
  sampleStep: { value: new T.Vector2() },
}
const horizons = new T.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: lens,
  vertexShader: `
    varying vec2 screenUV;
    void main(){
      screenUV=position.xy*.5+.5;
      gl_Position=vec4(position.xy,0.,1.);
    }`,
  fragmentShader: `
    varying vec2 screenUV;
    uniform sampler2D depth;
    uniform vec2 inv,stepUV,nf;


    // Reconstruct eye-space positions. Select the neighbour nearest the
    // centre depth on each axis to preserve silhouettes and thin mullions.
    vec3 at(vec2 uv){
      float z=nf.x*nf.y/mix(nf.y,nf.x,texture2D(depth,uv).r);
      return vec3((2.*uv-1.)*inv,-1.)*z;
    }
    float skyAccess(vec2 uv,vec3 p){
      if(p.z< -56.)return 1.;
      vec3 a=at(uv+vec2(stepUV.x,0.))-p,b=p-at(uv-vec2(stepUV.x,0.));
      vec3 c=at(uv+vec2(0.,stepUV.y))-p,d=p-at(uv-vec2(0.,stepUV.y));
      vec3 crossP=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d);
      vec3 n=crossP*inversesqrt(max(1.e-20,dot(crossP,crossP)));
      float phi=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      vec2 r=vec2(cos(phi),sin(phi));
      mat2 spin=mat2(-.73737,.67549,-.67549,-.73737);
      vec2 range=min(vec2(.097),vec2(-.422/p.z)/inv);
      float occ=0.;
      for(int i=0;i<16;i++){
        float t=(float(i)+.58)/16.;
        vec2 offset=r*(.047+.953*t*t)*range;
        vec2 coord=clamp(uv+offset,stepUV*.5,1.-stepUV*.5);
        // Quantise the position along with its nearest-filtered depth.
        coord=(floor(coord/stepUV)+.5)*stepUV;
        vec3 v=at(coord)-p;
        float sq=dot(v,v);
        float up=max(0.,dot(n,v)*inversesqrt(.000078+sq)-.083);
        occ+=up*max(0.,1.-sq*1.123);
        r=spin*r;
      }
      return 1.-min(.68,.144*occ)*(1.-smoothstep(23.,56.,-p.z));
    }
    void main(){
      vec2 uv=(floor(screenUV/stepUV)+.5)*stepUV;
      vec3 p=at(uv);
      // Pack distance in the remaining channels. A small bilateral filter
      // can then avoid taking samples from the other side of a silhouette.
      float d=min(1.,-p.z/56.);
      gl_FragColor=vec4(skyAccess(uv,p),floor(255.*d)/255.,fract(255.*d),1.);
    }`,
})
const finish = new T.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: lens,
  vertexShader: horizons.vertexShader,
  fragmentShader: `
    varying vec2 screenUV;
    uniform sampler2D still,depth,occlusion,shadeField,lightField;
    uniform vec2 nf,inv,sampleStep,stepUV;
    uniform float twilight,drift,showers,dawn,focus;
    uniform mat4 worldFromView;
    uniform vec3 sunRay;
    // A very small amount of light scatters in the lens where bright
    // plaster, cloud or a glint borders a dark silhouette. Work in linear
    // colour and scale by view height rather than device resolution.
    vec3 bright(vec2 uv) {
      vec3 c=texture2D(still,uv).rgb;
      return c*smoothstep(.52,.96,dot(c,vec3(.2126,.7152,.0722)));
    }
    float shade(vec2 uv,float z){
      if(z>55.)return 1.;
      vec2 center=floor(uv/sampleStep)+.5;
      float sum=.00001,weight=.00001;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 o=center+vec2(float(i),float(j));
        vec3 h=texture2D(occlusion,o*sampleStep).rgb;
        float delta=(56.*(h.g+h.b/255.)-z)/(.019+z*.018);
        vec2 offset=o-uv/sampleStep;
        float w=1./(.41+dot(offset,offset)+delta*delta);
        sum+=h.r*w;
        weight+=w;
      }
      return sum/weight;
    }
    void main(){
      vec2 uv=screenUV;
      float z=nf.x*nf.y/mix(nf.y,nf.x,texture2D(depth,uv).r);
      vec3 ray=mat3(worldFromView)*vec3((2.*uv-1.)*inv,-1.);
      vec3 world=worldFromView[3].xyz+ray*z;
      vec3 sceneColor=texture2D(still,uv).rgb;
      // Only the portrait camera has a wide aperture. Reject foreground
      // taps at silhouettes to keep the backlight clear of the ponytail.
      if(focus>0. && z>focus+.36) {
        float lens=min(6.1,.0065/stepUV.y)*smoothstep(.36,5.4,z-focus)/focus;
        float wt=1.;
        vec2 ray2=vec2(1.,0.);
        for(int i=0;i<14;i++){
          ray2=mat2(-.73737,.67549,-.67549,-.73737)*ray2;
          vec2 o=uv+stepUV*ray2*lens*sqrt((float(i)+.5)/14.);
          float sd=nf.x*nf.y/mix(nf.y,nf.x,texture2D(depth,o).r);
          float contribution=smoothstep(.28,.67,sd-focus);
          sceneColor+=texture2D(still,o).rgb*contribution;
          wt+=contribution;
        }
        sceneColor/=wt;
      }
      float access=shade(uv,z);
      vec3 color=sceneColor*access;
      float high=(1.-showers)*(1.-twilight)*smoothstep(.38,.89,sunRay.y);
      if (high>.012) {
        vec2 d=stepUV*clamp(.0037/stepUV.y,1.6,6.);
        vec2 a=d*vec2(.86,.36),b=d*vec2(-.36,.86);
        vec3 glow=(bright(uv+a)+bright(uv-a)+bright(uv+b)+bright(uv-b))*.25;
        color+=glow*vec3(.074,.066,.049)*high*(1.-color*.68);
      }
      // A broken cumulus shadow crosses the slope at a little under a
      // metre per second. Sample in world space to keep it fixed to the
      // terrain when the player turns the camera.
      if(z<276.&&showers<.999){
        vec2 plane=world.xz-sunRay.xz*(world.y-98.)/max(.34,sunRay.y);
        vec2 at=(plane+vec2(103.,274.)-vec2(192.,61.)*drift)/5376.;
        float n=.62*texture2D(shadeField,at).r+.263*texture2D(shadeField,at*2.13).r+.117*texture2D(shadeField,at*5.31).r;
        float shade=(1.-smoothstep(.223,.507,n))*(1.-smoothstep(176.,275.,z));
        shade*=(.41+.59*smoothstep(8.,56.,z))*(1.-showers)*(1.-twilight*.84);
        color*=1.-shade*vec3(.31,.26,.167);
      }
      if(twilight>.025&&world.z>10.&&world.z<413.&&world.x> -34.&&world.x<188.){
        vec2 room=texture2D(lightField,(world.xz+vec2(35.,0.))/vec2(224.,424.)).rg;
        float height=world.y-(room.g*255./2.75+80.);
        float fall=(1.-smoothstep(1.27,2.27,abs(height-1.136)))*twilight*twilight;
        color+=(color+.014)*room.r*fall*vec3(3.33,1.482,.466);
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
        glow*=twilight*twilight;
        color+=(color+.016)*glow*vec3(2.9,1.258,.417);
      }
      // Air scatter facing the setting sun. Keep the sky's own gradient.
      float alignment=max(0.,dot(normalize(ray),sunRay));
      float farField=1.-smoothstep(195.,267.,z*length(ray));
      float mist=(1.-showers)*farField;
      color+=vec3(1.,.769,.517)*(.039+twilight*.063+.079*dawn+high*.106)*pow(alignment,17.)*
        smoothstep(3.,73.,z)*mist;
      float air=min(.077,max(0.,z-7.)*.000447)*mist*(1.+high*.66);
      vec3 veil=mix(vec3(.357,.507,.651),vec3(.723,.542,.358),dawn);
      veil=mix(veil,vec3(.286,.17,.21),twilight);
      float morning=dawn*(1.-smoothstep(95.,143.,world.y))*.038*smoothstep(11.,114.,z)*mist;
      color=mix(color,veil,air+morning);
      // Cool sky fill in shadow, warm mids and a restrained highlight rolloff.
      float ev=dot(color,vec3(.2126,.7152,.0722));
      float sun=smoothstep(.115,.76,ev);
      color*=mix(vec3(.935,.97,1.024),vec3(1.076,1.037,.976),sun);
      color=mix(vec3(ev),color,.952);
      color+=vec3(.0013,.0019,.0024)*(1.-sun);
      color=mix(color,color*.893+.104,smoothstep(.53,1.05,ev)*.68);
      // Natural light falloff near the edge of the lens.
      vec2 field=uv*2.-1.;
      color*=1.-.064*dot(field,field);
      gl_FragColor=vec4(max(color,vec3(0.)),1.);
      #include <colorspace_fragment>
    }`,
})
const quad = new T.Mesh(new T.PlaneGeometry(2, 2), finish)
quad.frustumCulled = false
const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)

// Some drivers defer shader specialisation and buffer uploads until the
// first draw. Warm the detached costume in small batches between frames.
// A separate light and tiny shadow map keep the village's shadows intact.
export async function prepareCostume(group, portrait, direct, playing) {
  const stage = new T.Scene()
  stage.fog = scene.fog
  const shadows = []
  scene.traverseVisible((o) => {
    if (!o.isLight || !o.layers.test(camera.layers)) return
    const light = o.clone()
    if (light.castShadow) {
      light.shadow.mapSize.set(8, 8)
      shadows.push(light.shadow)
    }
    stage.add(light)
  })
  const lens = new T.PerspectiveCamera(55, 1, 0.05, 470)
  lens.position.z = 1
  lens.layers.mask = camera.layers.mask
  const batch = new T.Group()
  batch.scale.setScalar(0.003)
  stage.add(batch)
  const buffer = direct
    ? null
    : new T.WebGLRenderTarget(4, 4, {
        depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType),
        colorSpace: frame.texture.colorSpace,
        samples: frame.samples,
      })
  // The low-memory path outputs sRGB directly. Compile its exact programs
  // but never draw the preview onto the visible canvas.
  function onTarget(run) {
    const previous = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(buffer)
      return run()
    } finally {
      renderer.setRenderTarget(previous)
    }
  }
  try {
    await onTarget(() => renderer.compileAsync(group, lens, stage))
    if (direct) return
    await portrait
    const meshes = group.children.slice()
    for (let i = 0; i < meshes.length; i += 4) {
      await new Promise(requestAnimationFrame)
      if (playing()) break
      batch.clear().add(...meshes.slice(i, i + 4))
      onTarget(() => renderer.render(stage, lens))
    }
  } finally {
    buffer?.dispose()
    for (const shadow of shadows) shadow.dispose()
  }
}

export function releasePictureBuffers() {
  frame.setSize(1, 1)
  shadowing.setSize(1, 1)
}

export function develop(focus = 0, preview = false) {
  lens.focus.value = focus
  renderer.getDrawingBufferSize(size)
  if (economical(renderer)) {
    // Resizing disposes the full-resolution multisample and depth targets.
    // Release them even if the person never switches back to high quality.
    releasePictureBuffers()
    renderer.render(scene, camera)
    return
  }
  if (solar.twilight.value > 0.025 && !lens.lightField.value)
    lens.lightField.value = shopLights()
  // The episode preflight only needs the programs and visible geometry.
  // Match its viewport when drawing to the multisampled targets as well.
  if (preview) size.set(8, 8)
  frame.setSize(size.x, size.y)
  const m = camera.projectionMatrix.elements
  inverseFocal.set(1 / m[0], 1 / m[5])
  pixel.set(1 / size.x, 1 / size.y)
  renderer.setRenderTarget(frame)
  renderer.render(scene, camera)
  const autos = renderer.info.autoReset
  renderer.info.autoReset = false
  shadowing.setSize(Math.ceil(size.x / 2), Math.ceil(size.y / 2))
  lens.sampleStep.value.set(1 / shadowing.width, 1 / shadowing.height)
  quad.material = horizons
  renderer.setRenderTarget(shadowing)
  renderer.render(quad, flat)
  renderer.setRenderTarget(null)
  quad.material = finish
  renderer.render(quad, flat)
  renderer.info.autoReset = autos
}
