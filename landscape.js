import { bindWakes } from './ripples.js'
import { floodedBlock, paddyRadius } from './irrigation.js'
import { T, pi, scene, photo, group, mesh, ground, texture } from './engine.js'
import { osm, shopAt, graded } from './terrain.js'
import { riverMargin, roadMargin } from './collision.js'
import { riverbanks } from './riverbanks.js'
import { lotAt, treeSite } from './residentialLots.js'
import { flagstoneMap, flagstoneShader } from './flagstones.js'
import { bindReflection, blendHorizon } from './reflections.js'
import { fillPaddies } from './riceWater.js'
import layout from './data/layout.json'

// A texture repeat in metres. The cropped granite covers about four blocks across
// and thirteen full courses. Avoid both incomplete rows at the image edges.
export const repeats = {
  stone: [1.76, 3.9],
  asphalt: 2.43,
  grass: 1.32,
  rice: 1.12,
  kerb: 1.27,
}
// Broad, soft occlusion beneath the forest canopy. Far trees can be seen
// hundreds of metres beyond the small real-time shadow cascade. One byte
// per 2 m cell keeps the shade continuous across terrain and LOD boundaries.
function forestShade() {
  const w = 700,
    h = 1000,
    data = new Uint8Array(w * h)
  for (const tree of layout.trees) {
    const [x, z, height] = treeSite(tree)
    const cx = (x + 800) * 0.5 - 0.5,
      cz = (z + 1400) * 0.5 - 0.5
    const r = Math.max(1.4, height * 0.247),
      inv = 1 / (r * r)
    const x0 = Math.max(0, Math.ceil(cx - r)),
      x1 = Math.min(w - 1, cx + r)
    const z0 = Math.max(0, Math.ceil(cz - r)),
      z1 = Math.min(h - 1, cz + r)
    for (let j = z0; j <= z1; j++)
      for (let i = x0; i <= x1; i++) {
        const k = i + j * w,
          t = 1 - ((i - cx) ** 2 + (j - cz) ** 2) * inv
        if (t > 0) data[k] += (255 - data[k]) * 0.73 * t * t
      }
  }
  const t = new T.DataTexture(data, w, h, T.RedFormat)
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}
const canopy = forestShade()
const land = new T.MeshLambertMaterial()
const pattern = new T.TextureLoader().load('./surface.png')
pattern.anisotropy = 4
const maps = ['m0', 'land0', 'land1', 'land2', 'land3'].map((n) => photo(n).map)
land.onBeforeCompile = (shader) => {
  shader.uniforms.surf = { value: pattern }
  shader.uniforms.canopy = { value: canopy }
  shader.uniforms.flagGrid = { value: flagstoneMap }
  maps.forEach((m, i) => (shader.uniforms['layer' + i] = { value: m }))
  shader.vertexShader =
    'varying vec2 xz; varying float altitude; attribute vec3 road; varying vec3 pavingUV;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nxz=position.xz;altitude=position.y; pavingUV=road;',
    )
  shader.fragmentShader =
    `
  varying vec2 xz; varying float altitude; varying vec3 pavingUV;
  uniform sampler2D surf,layer0,layer1,layer2,layer3,layer4,canopy,flagGrid;
  float patchNoise(vec2 p){
    vec2 t=fract(p); t=t*t*(3.-2.*t);
    vec2 b=floor(p);
    vec4 dots=vec4(dot(b,vec2(11.3,17.7)))+vec4(0.,11.3,17.7,29.);
    vec4 s=fract(sin(dots)*15371.4355);
    return mix(mix(s.x,s.y,t.x),mix(s.z,s.w,t.x),t.y);
  }
  vec3 mottled(sampler2D tex,vec2 p,float w,float m){
     vec2 cell=p/w;
     vec2 alt=mat2(.603,.797,-.797,.603)*cell*1.13;
     return mix(texture2D(tex,cell).rgb,texture2D(tex,alt).rgb,smoothstep(.24,.73,m));
  }
  ` +
    shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
    vec3 types=texture2D(surf,vec2((xz.x+800.)/1400.,(600.-xz.y)/2000.)).rgb;
    if(xz.x>33.&&xz.x<71.&&xz.y> -20.&&xz.y<3.) types=vec3(1.,0.,0.);
    float macro=patchNoise(xz/5.3);
    float fine=patchNoise(xz/.81);
    float wear=.803+.225*macro+.13*fine;
    vec2 deck=abs(mat2(.99827,.05872,-.05872,.99827)*(xz-vec2(77.95,22.65)));
    vec3 grass=mottled(layer4,xz,${repeats.grass},macro)*vec3(.82,.97,.77);
    vec3 rice=texture2D(layer3,xz/${repeats.rice}).rgb;
    vec3 curb=texture2D(layer2,xz/${repeats.kerb}).rgb*.82;
    vec3 asphalt=mottled(layer1,xz,${repeats.asphalt},macro);
    ${flagstoneShader}
    // Close to the camera the rice is actual foliage over dark silty earth.
    // Only the far hills need a green aerial image for the receding rows.
    vec3 bankSoil=mix(asphalt*vec3(.493,.425,.326),grass*vec3(.77,.88,.56),.39+.34*fine);
    vec3 fieldBed=mix(bankSoil,rice*vec3(.862,1.14,.86)*types.b,
                     smoothstep(13.,63.,length(vViewPosition)));
    vec3 base=mix(grass,fieldBed,smoothstep(.08,.61,types.b));
    float street=types.r+types.g;
    vec3 pavement=mix(asphalt,stone,types.r/max(street,.0001));
    float edging=street+.085*(fine-.5);
    base=mix(base,mix(curb,pavement,smoothstep(.56,.91,edging)),smoothstep(.11,.52,edging));
    // On the main bridge the pale paths flank a central asphalt lane.
    float onBridge=1.-smoothstep(6.16,6.54,max(deck.x,deck.y));
    vec3 plain=vec3(.131,.132,.122)+.76*asphalt+.213*curb;
    vec3 lane=mix(asphalt,plain,smoothstep(3.745,3.781,deck.x));
    base=mix(base,lane,onBridge);
    float bank=clamp(pavingUV.z,0.,1.);
    vec2 bankUv=vec2(dot(xz,vec2(.75,-.71)),altitude*.72+xz.y*.48)*.64;
    vec3 bankStone=texture2D(layer0,pavingUV.z<0.?vec2(xz.x*.52,altitude*.32):bankUv).rgb;
    // Dark, weathered retaining faces where the DEM has been cut for a
    // hillside street. Cross the paving UV with height, never stretch turf.
    vec3 n=normalize(cross(dFdy(vec3(xz.x,altitude,xz.y)),dFdx(vec3(xz.x,altitude,xz.y))));
    float steep=(1.-smoothstep(.76,.92,abs(n.y)))*smoothstep(.16,.48,street);
    // The negative half of the bank attribute denotes a residential bench.
    // The gravel apron and hillside masonry share the actual walkable mesh.
    vec2 wallUv=vec2((pavingUV.z<0.?xz.y:pavingUV.y)*.52,altitude*.32);
    vec3 wall=texture2D(layer0,wallUv).rgb*vec3(.52,.55,.51);
    base=mix(base,mix(wall,grass*.76,.37*fine),steep);
    if(pavingUV.z<0.){
       float lot=smoothstep(.09,.84,-pavingUV.z+.17*(fine-.58));
       // Blend the two vertical projections at the rounded property corners.
       // Interpolated normals avoid switching materials per DEM triangle.
       vec3 facet=abs(normalize(vNormal*mat3(viewMatrix)));
       float batter=1.-smoothstep(.824,.969,facet.y+.047*(fine-.5));
       // Keep the actual face normal for projection. A smooth normal alone
       // can select the end-on texture where two different cuts meet.
       batter*=1.-smoothstep(.913,.991,abs(n.y));
       float angle=abs(n.z)/max(.01,abs(n.x)+abs(n.z));
       vec3 joint=mix(wall,bankStone*vec3(.52,.55,.51),smoothstep(.269,.731,angle));
       vec3 gravel=curb*vec3(.54,.496,.437)+asphalt*.65;
       vec3 facing=joint*mix(vec3(.54,.65,.51),vec3(1.15,1.124,1.03),macro);
       base=mix(base,mix(gravel,facing,batter),lot);
    }
    base=mix(base,vec3(.36,.39,.31)*mix(bankStone,asphalt,fine),bank);
    float shade=texture2D(canopy,(xz+vec2(800.,1400.))/vec2(1400.,2000.)).r;
    // Cool, patchy shade and traces of leaf litter under the oldest trees.
    vec3 under=mix(vec3(.31,.37,.38),vec3(.52,.49,.36),fine);
    base*=mix(vec3(1.),under,shade);
    diffuseColor.rgb*=base*wear;
  `,
    )
  blendHorizon(shader)
}
// Tie the stone courses to both OSM streets, including the bend from the
// bridge approach to the hillside. Fall back to world coordinates off-road.
const points = (id) => osm.roads.find((r) => r[0] === id)[1].slice()
const routes = [
  points(161835508).reverse(),
  [...points(161838076).reverse(), ...points(777419311).slice(1)],
].map((path) => {
  const stations = []
  for (let i = 1, sum = 0; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [X, Z] = path[i],
      l = Math.hypot(X - x, Z - z)
    if (!l) continue
    stations.push({ x, z, dx: (X - x) / l, dz: (Z - z) / l, l, sum })
    sum += l
  }
  return stations
})
function uv(x, z, bank, out) {
  if (z < -2 || z > 425 || x < -77 || x > 143) {
    out.push(x, z, bank)
    return
  }
  let A = x,
    B = z,
    best = Infinity
  for (const route of routes) {
    let a = 0,
      b = 0,
      total = 0,
      dist = Infinity
    for (const s of route) {
      const u = x - s.x,
        v = z - s.z
      const along = u * s.dx + v * s.dz,
        cross = u * s.dz - v * s.dx
      const over = Math.max(0, -along, along - s.l)
      const d = over * over + cross * cross
      if (d > 13 * 13) continue
      dist = Math.min(dist, d)
      const w = 1 / (1 + 0.056 * d) ** 3
      total += w
      a += cross * w
      b += (s.sum + along) * w
    }
    if (total && dist < best) {
      A = a / total
      B = b / total
      best = dist
    }
  }
  out.push(A, B, bank)
}
export const waterLayer = group(scene)
const time = { value: 0 }
const shower = { value: 0 },
  moisture = { value: 0 }
const groundMeshes = []
let wetGround,
  wetStream,
  active = false
// Keep the dry programs unchanged. Compile only the variants actually used,
// then swap the shared materials on a transition, never per tile each frame.
export function current(t, rain = 0, wetness = 0) {
  time.value = t
  shower.value = rain
  moisture.value = wetness
  const wet = rain > 0.001 || wetness > 0.001
  if (wet === active) return
  active = wet
  if (!wetGround) {
    wetGround = land.clone()
    wetGround.onBeforeCompile = wetPavement
    wetStream = water.clone()
    wetStream.onBeforeCompile = (shader) => streamProgram(shader, true)
  }
  for (const mesh of groundMeshes) mesh.material = wet ? wetGround : land
  for (const mesh of waterLayer.children)
    if (!mesh.userData.paddy) mesh.material = wet ? wetStream : water
}

// A new impact position and a new start phase on each cycle. Each ring stays
// inside its cell. Overlaying two rotated scales keeps the rain irregular.
// xy is a surface normal perturbation, z catches light on the expanding rim.
const raindrops = `
uniform float showerRate,groundMoisture;
vec3 dropRing(vec2 place,float clock) {
  vec2 id=floor(place);
  float t=clock+fract(dot(id,vec2(.75487767,.56984029)));
  vec3 h=fract((id.xyx+floor(t)*vec3(5.,11.,7.))*vec3(.1873,.2771,.3147));
  h+=dot(h,h.yzx+19.19);
  h=fract((h.xxy+h.yzz)*h.zyx);
  vec2 p=fract(place)-.5-(h.xy-.5)*.218;
  float radius=length(p),age=fract(t);
  float d=radius-.019-.29*age;
  float pulse=1.-smoothstep(.024,.079,abs(d));
  pulse*=(1.-smoothstep(.19,.98,age))*(.6+.4*h.z);
  float arc=sin(96.*d);
  float pin=(1.-smoothstep(.006,.047,radius))*(1.-smoothstep(0.,.23,age));
  return vec3(p/max(.016,radius)*arc*pulse,pulse*(.48+.52*arc)+pin);
}
vec3 rainRings(vec2 p,float t) {
  mat2 rot=mat2(.6,.8,-.8,.6);
  vec3 a=dropRing(p*1.87,t*1.57);
  vec3 b=dropRing(rot*p*3.21,t*2.18);
  return a+.715*vec3(b.xy*rot,b.z);
}
`
function weatherInputs(shader) {
  shader.uniforms.uTime = time
  shader.uniforms.showerRate = shower
  shader.uniforms.groundMoisture = moisture
  shader.fragmentShader = raindrops + shader.fragmentShader
}
// For the waterline even a subpixel step in the noise becomes a visible
// straight edge. Hash exact integer lattice points before interpolating.
const hollowNoise = `
float hollow(vec2 p) {
  vec2 cell=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 key=vec4(dot(cell,vec2(47.,131.)))+vec4(0.,47.,131.,178.);
  vec4 n=fract(sin(key)*17813.77);
  return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
}
`
function wetPavement(shader) {
  land.onBeforeCompile(shader)
  // Use the existing sky, distant ridge and cached local cube probe. A road
  // must never request a new reflection camera or borrow a shop's plane.
  weatherInputs(shader)
  shader.fragmentShader =
    'uniform float uTime;\n' +
    hollowNoise +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    float wet=max(groundMoisture,.56*showerRate);
    float hard=max(smoothstep(.135,.67,street),onBridge)*(1.-bank);
    float granite=types.r*(1.-onBridge);
    // Absorbed water darkens porous material first. The grass keeps a
    // softer, cooler green in the shower and gradually dries in patches.
    vec3 turfDamp=vec3(.69,.82,.77)+.119*macro;
    vec3 roadDamp=mix(vec3(.422,.477,.533),vec3(.536,.568,.617),granite);
    float soak=wet*(.83+.17*fine);
    outgoingLight*=mix(vec3(1.),mix(turfDamp,roadDamp,hard),soak);
    float viewRange=length(vViewPosition);
    if(hard>.012&&viewRange<56.&&steep<.95){
      vec3 eye=-normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
      vec3 slopeN=inverseTransformDirection(normal,viewMatrix);
      float grade=length(slopeN.xz);
      float levelGround=1.-smoothstep(.065,.197,grade);
      float reach=hard*(1.-smoothstep(24.,56.,viewRange))*(1.-steep);
      // Water gathers in mortar lines, cracks and local hollows. The
      // original textures supply the small pits and the ragged waterline.
      float joints=mix(1.-smoothstep(.038,.085,asphalt.g),stoneJoint,granite);
      vec2 turned=mat2(.864,.503,-.503,.864)*xz;
      float waviness=hollow(turned*1.134+vec2(.39,8.2));
      float worn=hollow(xz.yx*vec2(3.46,2.83)+.84*waviness);
      float low=hollow(turned*vec2(.69,.47)+vec2(.65*worn,.81*waviness));
      float basin=.448*low+.268*waviness+.181*worn+.103*hollow(turned*7.5);
      vec2 grain=clamp(vec2(asphalt.g-.124,curb.g-.093)*5.,-.49,.51);
      float fill=basin+.045*joints-.062*grain.x;
      float level=.827-.228*groundMoisture+.073*(1.-levelGround);
      float pool=smoothstep(level-.032,level+.041,fill)*levelGround*groundMoisture;
      float seam=joints*smoothstep(.33,.64,basin)*wet;
      // The phase runs towards lower elevation along the actual pavement.
      float runoff=.5+.5*sin(altitude*151.+uTime*3.84+fine*3.);
      float trickle=seam*smoothstep(.018,.084,grade)*(.22+.78*showerRate);
      vec3 rings=vec3(0.);
      if(showerRate>.002&&viewRange<16.){
        rings=rainRings(xz,uTime)*showerRate*(1.-smoothstep(6.,16.,viewRange));
      }
      vec2 jitter=grain*mix(.149,.015,pool)+rings.xy*(.024+.044*pool);
      jitter+=trickle*runoff*vec2(.026,.043);
      vec3 filmN=normalize(mix(slopeN,vec3(0.,1.,0.),.19+.74*pool)+vec3(jitter.x,0.,jitter.y));
      vec3 ray=reflect(eye,filmN);
      vec3 mirror=landscape(ray,length(vViewPosition));
      vec3 haze=vec3(dot(mirror,vec3(.2126,.7152,.0722)))*vec3(.934,.983,1.04);
      mirror=mix(mirror,haze,.184+.41*showerRate);
      float facing=clamp(dot(-eye,filmN),0.,1.);
      float edge=pow(1.-facing,3.);
      float glaze=.041+.164*edge+.311*pool+.121*seam;
      glaze*=wet*reach*(1.-.47*shade);
      outgoingLight*=1.-wet*reach*(.192*pool+.136*seam);
      outgoingLight=mix(outgoingLight,mirror*vec3(.882,.925,.974),glaze);
      vec3 spark=vec3(.644,.733,.819)*uSkyTint;
      outgoingLight+=spark*reach*(rings.z*(.041+.28*pool+.084*seam)+.103*runoff*trickle);
    }
    #include <opaque_fragment>`,
    )
}
const pebbles = texture(768, 768, (a, w, h) => {
  let seed = 3046
  function rand() {
    return (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  }
  a.fillStyle = '#374540'
  a.fillRect(0, 0, w, h)
  for (let i = 0; i < 3400; i++) {
    const x = rand() * w,
      y = rand() * h,
      r = 3 + rand() ** 3 * 17
    a.save()
    a.translate(x, y)
    a.rotate(rand() * pi * 2)
    const g = a.createLinearGradient(-r, -r, r, r)
    const l = 32 + rand() * 35
    g.addColorStop(0, 'hsl(45,12%,' + l + '%)')
    g.addColorStop(0.7, 'hsl(50,9%,' + l * 0.62 + '%)')
    g.addColorStop(1, '#1e2928')
    a.fillStyle = g
    a.beginPath()
    a.ellipse(0, 0, r, (0.5 + rand() * 0.46) * r, 0, 0, pi * 2)
    a.fill()
    a.restore()
  }
})
pebbles.wrapS = pebbles.wrapT = T.RepeatWrapping
const water = new T.MeshPhongMaterial({
  color: 0x6a9997,
  side: T.DoubleSide,
  shininess: 112,
})
water.onBeforeCompile = (shader) => streamProgram(shader, false)
function streamProgram(shader, wet) {
  bindReflection(shader)
  bindWakes(shader)
  if (wet) weatherInputs(shader)
  Object.assign(shader.uniforms, {
    uTime: time,
    gravel: { value: pebbles },
    ripple: { value: maps[1] },
  })
  shader.vertexShader =
    'attribute vec3 flow; varying vec3 river;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nriver=flow;',
    )
  shader.fragmentShader =
    `
  varying vec3 river;
  uniform sampler2D gravel,ripple;
  uniform float uTime;
  ` +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 at=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    vec3 eye=normalize(at-cameraPosition);
    vec2 drift=river.xy*uTime;
    vec2 p=at.xz;
    vec2 a=p-vec2(.29,.17)*uTime-.23*drift;
    vec2 b=mat2(.83,.55,-.55,.83)*p+.17*drift;
    // Layer travelling waves in unrelated directions and break up the
    // phases so specular glints do not form a regular chequerboard.
    float eddy=texture2D(ripple,(a+.5*b)*.48).r-.185;
    float f=sin(3.54*a.x+4.23*a.y+.86*uTime)+2.46*eddy;
    vec2 waves=vec2(sin(11.4*a.x-7.8*a.y+1.5*sin(a.y*3.)+f),
       sin(b.x*12.1+b.y*10.6-uTime*2.6-.91*f))*.426+
       vec2(sin(17.7*b.y+5.3*b.x-uTime*4.4+eddy),cos(a.x*5.1+a.y*6.3-uTime*.72+1.7*f))*.317;
    vec2 noise=vec2(texture2D(ripple,a*.23).g,texture2D(ripple,b*.34).g)-.17;
    waves+=clamp(noise*4.5,-.59,.59);
    float nearWave=1.-smoothstep(10.,38.,length(vViewPosition));
    ${
      wet
        ? `
    vec3 impacts=vec3(0.);
    if(showerRate>.002&&nearWave>.001){
      impacts=rainRings(p,uTime)*showerRate*(1.-smoothstep(9.,26.,length(vViewPosition)));
      waves+=impacts.xy*1.34;
    }
    `
        : ''
    }
    vec3 wake=ripples(p,uTime,river.xy*.254);
    waves+=wake.xy*16.;
    vec3 N=normalize(vec3(waves.x*.048*nearWave,1.,waves.y*.051*nearWave));
    vec3 ray=reflect(eye,N);
    vec3 mirror=reflected(at,ray,2.,waves*vec2(.007,.014)*nearWave);
    vec3 bed=texture2D(gravel,p*.42+.051*waves).rgb;
    float edge=1.-smoothstep(.01,1.1,river.z);
    float fresnel=pow(1.-clamp(dot(-eye,N),0.,1.),3.);
    float caustic=.93+.15*sin(3.7*waves.x+2.2*waves.y);
    vec3 base=mix(vec3(.029,.098,.089),bed*vec3(.63,.86,.69),.43+.48*edge);
    base=base*caustic*(.39+outgoingLight*2.7);
    vec3 specularTint=mix(vec3(.69,.91,.96),vec3(1.),fresnel);
    float spec=clamp(dot(N,normalize(sunRay-eye)),0.,1.);
    float glitter=(.26*pow(spec,87.)+.615*pow(spec,521.)+2.73*pow(spec,3710.))
      *(1.-twilight)*(1.-showers)*clamp(reflectedLight.directDiffuse.g*3.,0.,1.);
    // Let the stream bed show through the shallows. Flecks of white water
    // stretch along the direction of flow before breaking around the bank.
    float froth=smoothstep(.46,.583,abs(waves.x*waves.y));
    froth*=smoothstep(.13,.29,noise.y+.17)*smoothstep(.14,.37,river.z)*(1.-smoothstep(.79,1.66,river.z));
    outgoingLight=mix(base,mirror*specularTint,.32+.61*fresnel-.13*edge);
    outgoingLight=mix(outgoingLight,vec3(.54,.59,.54)*(.53+outgoingLight),froth*.51*nearWave);
    ${wet ? 'glitter*=1.-.88*showerRate;' : ''}
    outgoingLight+=glitter*mix(vec3(1.,.92,.71),vec3(1.,.61,.315),max(twilight,dawn));
    outgoingLight+=wake.z*nearWave*vec3(.25,.34,.38)*uSkyTint;
    ${
      wet
        ? `
    outgoingLight=mix(outgoingLight,base,.117*showerRate);
    outgoingLight+=impacts.z*vec3(.177,.218,.235)*uSkyTint;
    `
        : ''
    }
    #include <opaque_fragment>`,
    )
}
function geometry(vertices, tris, extra, attr) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute(attr, new T.Float32BufferAttribute(extra, 3))
  geo.setIndex(tris)
  geo.computeVertexNormals()
  return geo
}

// Subdivide only the 4 m DEM cells at roads, water and shop thresholds.
// Reusing lattice vertices across bends removes holes between river ribbons.
// Woodlands are built before grading reveals which tiles contain flooded
// ground. Retain one shared culling extent so the tree line and its hill
// always appear together, even when we extend the view over a paddy.
const terrainExtents = new Map()
export function terrainExtent(cx, cz, hasPaddy = false) {
  const key = cx * 10000 + cz
  if (!terrainExtents.has(key)) terrainExtents.set(key, [cx, cz, 304])
  const extent = terrainExtents.get(key)
  if (hasPaddy) extent[2] = paddyRadius(100)
  return extent
}
function terrainTile(x, z, lots) {
  let hasPaddy = false
  const indices = [],
    distant = [],
    pos = [],
    tex = [],
    byKey = new Map()
  const waterIndex = [],
    waterPos = [],
    flow = [],
    wet = new Map()
  const center = {}
  function vertex(u, v) {
    const k = (u - x) * 2 * 256 + (v - z) * 2
    if (byKey.has(k)) return byKey.get(k)
    const index = pos.length / 3
    byKey.set(k, index)
    let y = ground(u, v)
    const f = shopAt(u, v, 0.56)
    if (f) y = Math.min(y, f.y - 0.132)
    const edge = riverMargin(u, v, center)
    let bank = 0
    if (edge > -1.52) {
      const span = roadMargin(u, v, true)
      // Keep a rim beneath the deck. A cut wider than the actual planks
      // becomes a visible sliver of water at a one-metre lattice corner.
      const dry = span > 0.075 ? Infinity : -roadMargin(u, v) - 0.218
      const depth = Math.min(dry, edge)
      const level = Math.min(center.level, y - 0.36 + Math.max(0, depth) * 0.39)
      if (depth > -0.05) {
        const cut = Math.min(1, Math.max(0, (depth + 0.03) / 0.68))
        y += (level - 0.51 - y) * cut
        bank = Math.min(1, cut * 1.7)
      }
      if (depth > -1.46) {
        wet.set(index, waterPos.length / 3)
        waterPos.push(u, level, v)
        flow.push(center.dx, center.dz, depth)
      }
    }
    pos.push(u, y, v)
    uv(u, v, bank || -lotAt(lots, u, v), tex)
    return index
  }
  const nFine = 4
  for (let i = 0; i < 100; i += 4)
    for (let j = 0; j < 100; j += 4) {
      const u = x + i,
        v = z + j
      const margin = riverMargin(u + 2, v + 2)
      const n =
        margin > -3.8 || graded(u, v) || shopAt(u + 2, v + 2, 4.1) ? nFine : 1
      const l = 4 / n,
        first = indices.length
      for (let a = 0; a < n; a++)
        for (let b = 0; b < n; b++) {
          const X = u + a * l,
            Z = v + b * l
          const tl = vertex(X, Z),
            tr = vertex(X + l, Z),
            bl = vertex(X, Z + l),
            br = vertex(X + l, Z + l)
          indices.push(tl, bl, tr, tr, bl, br)
          if (!wet.has(tl) && !wet.has(br)) continue
          const A = wet.get(tl),
            B = wet.get(bl),
            C = wet.get(tr),
            D = wet.get(br)
          if (B === undefined || C === undefined) continue
          if (A !== undefined) waterIndex.push(A, B, C)
          if (D !== undefined) waterIndex.push(C, B, D)
        }
      const flooded = floodedBlock(u, v)
      if (flooded) hasPaddy = true
      if (n === 1 || margin > -3.8 || flooded) {
        for (let k = first; k < indices.length; k++) distant.push(indices[k])
      } else {
        // At distance the centre and edge midpoints are sufficient. Keep the
        // same edge samples beside the river and around every tile boundary,
        // avoiding cracks when adjacent tiles use different resolutions.
        const middle = vertex(u + 2, v + 2)
        const edge = (a, b, dx, dz, border) => {
          const step =
            border || riverMargin(a + dx * 2, b + dz * 2) > -5.81 ? 1 : 2
          for (let t = 0; t < 4; t += step)
            distant.push(
              middle,
              vertex(a + dx * t, b + dz * t),
              vertex(a + dx * (t + step), b + dz * (t + step)),
            )
        }
        edge(u, v, 0, 1, i === 0)
        edge(u, v + 4, 1, 0, j === 96)
        edge(u + 4, v + 4, 0, -1, i === 96)
        edge(u + 4, v, -1, 0, j === 0)
      }
    }
  const detailed = geometry(pos, indices, tex, 'road')
  let tile
  if (distant.length < indices.length * 0.92) {
    const coarse = new T.BufferGeometry()
    for (const [name, attr] of Object.entries(detailed.attributes))
      coarse.setAttribute(name, attr)
    coarse.setIndex(distant)
    const cx = x + 50,
      cz = z + 50,
      cy = ground(cx, cz)
    tile = new T.LOD()
    tile.position.set(cx, cy, cz)
    for (const [profile, distance] of [
      [detailed, 0],
      [coarse, 125],
    ]) {
      const part = new T.Mesh(profile, land)
      groundMeshes.push(part)
      part.position.set(-cx, -cy, -cz)
      part.receiveShadow = true
      part.updateMatrix()
      part.matrixAutoUpdate = false
      tile.addLevel(part, distance, 0.065)
    }
    scene.add(tile)
  } else {
    tile = mesh(scene, detailed, land, 0, 0, 0)
    groundMeshes.push(tile)
    tile.castShadow = false
  }
  tile.userData.tile = terrainExtent(x + 50, z + 50, hasPaddy)
  if (waterIndex.length) {
    const patch = mesh(
      waterLayer,
      geometry(waterPos, waterIndex, flow, 'flow'),
      water,
      0,
      0,
      0,
    )
    patch.castShadow = false
    patch.userData.tile = [x + 50, z + 50, 189]
  }
}
// The ground underneath a mapped bridge stays excavated. Lay a separate deck
// on the original elevation model and continue it onto the two abutments.
const abutment = new T.MeshLambertMaterial({
  map: maps[2],
  color: 0x8c887c,
  side: T.DoubleSide,
})
function span(path, width) {
  const pos = [],
    tex = [],
    tri = []
  const sides = [],
    strips = [],
    sideUV = []
  function fascia(u, v, height, station, start, lift) {
    const y = ground(u, v) + lift
    const k = sides.length / 3
    sides.push(u, y, v, u, y - height, v)
    sideUV.push(station, 1, station, 1 - height)
    if (!start) strips.push(k - 2, k, k - 1, k - 1, k, k + 1)
  }
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [X, Z] = path[i],
      length = Math.hypot(X - x, Z - z)
    if (!length) continue
    const dx = (X - x) / length,
      dz = (Z - z) / length,
      w = width + (width < 2 ? 0.58 : 0.46)
    const apron = width < 2 ? 2.34 : 1.35
    // The river cut is sampled on the one-metre grid of terrainTile.
    // Where a bank meets a road obliquely its last lowered vertex can
    // lie beyond the mapped bridge. Return the deck onto solid ground,
    // including that vertex's neighbouring triangle in the road direction.
    function approach(u, v, sign) {
      const pad = Math.max(Math.abs(dx), Math.abs(dz), Math.abs(dx - dz)) + 0.08
      const radius = Math.ceil(Math.hypot(w * 0.5 + pad, width * 0.5 + pad))
      let extent = apron
      for (let a = Math.ceil(u - radius); a <= u + radius; a++)
        for (let b = Math.ceil(v - radius); b <= v + radius; b++) {
          const along = sign * ((a - u) * dx + (b - v) * dz)
          if (along + pad <= extent || along > width * 0.5 + pad) continue
          if (Math.abs((a - u) * dz - (b - v) * dx) > w * 0.5 + pad) continue
          if (riverMargin(a, b) <= -0.03) continue
          if (roadMargin(a, b, true) > 0.075 || roadMargin(a, b) < -0.188)
            extent = along + pad
        }
      return extent
    }
    const lead = i === 1 ? approach(x, z, -1) : apron
    const tail = i === path.length - 1 ? approach(X, Z, 1) : apron
    const total = length + lead + tail
    const n = Math.ceil(total * 2),
      m = Math.ceil(w * 2)
    const easeIn = lead > apron ? total / lead : 6
    const easeOut = tail > apron ? total / tail : 6
    const lift = (j) =>
      0.002 + 0.029 * Math.min(1, (j / n) * easeIn, ((n - j) / n) * easeOut)
    for (let j = 0; j <= n; j++) {
      const v = (j / n) * total - lead
      for (let l = 0; l <= m; l++) {
        const u = (l / m - 0.5) * w,
          a = x + v * dx + u * dz,
          b = z + v * dz - u * dx
        const k = pos.length / 3
        pos.push(a, ground(a, b) + lift(j), b)
        uv(a, b, 0, tex)
        if (j && l) tri.push(k - m - 2, k - 1, k - m - 1, k - m - 1, k - 1, k)
      }
    }
    // The deck meets excavated banks at an angle. Close both sides and
    // return the abutments downhill so the water never shows through a gap.
    for (const sign of [-1, 1]) {
      for (let j = 0; j <= n; j++) {
        const a = sign * w * 0.5,
          b = (j / n) * total - lead
        const depth = Math.min(b, length - b) < 0.62 ? 1.23 : 0.26
        fascia(
          x + a * dz + b * dx,
          z - a * dx + b * dz,
          depth,
          b,
          j === 0,
          lift(j),
        )
      }
      for (let l = 0; l <= m; l++) {
        const a = (l / m - 0.5) * w,
          b = sign === 1 ? length + tail : -lead
        fascia(
          x + a * dz + b * dx,
          z - a * dx + b * dz,
          1.23,
          a,
          l === 0,
          lift(0),
        )
      }
    }
  }
  const wall = new T.BufferGeometry()
  wall.setAttribute('position', new T.Float32BufferAttribute(sides, 3))
  wall.setAttribute('uv', new T.Float32BufferAttribute(sideUV, 2))
  wall.setIndex(strips)
  wall.computeVertexNormals()
  const foundation = mesh(scene, wall, abutment, 0, 0, 0)
  foundation.castShadow = false
  foundation.userData.tile = [...path[0], 115]
  const o = mesh(scene, geometry(pos, tri, tex, 'road'), land, 0, 0, 0)
  groundMeshes.push(o)
  o.castShadow = false
  o.userData.tile = [...path[0], 170]
}
export function shoreline(leaves) {
  riverbanks(maps[1], maps[4], leaves)
}
export function landscape(lots) {
  fillPaddies(
    waterLayer,
    lots,
    layout.trees,
    maps[1],
    maps[3],
    repeats.rice,
    weatherInputs,
  )
  for (let x = -800; x < 600; x += 100)
    for (let z = -1400; z < 600; z += 100) terrainTile(x, z, lots)
  for (const [id, p, , w, , , bridge] of osm.roads)
    if (bridge && id !== 777419306 && id !== 777427602)
      span(p, id === 161838073 ? 12.19 : w)
}
