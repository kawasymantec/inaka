import { buildCragPlants, cragCrowns } from './cragPlants.js'
import { scarpProgram, scarpColor, scarpNormals } from './escarpment.js'
import { grassPeriod, variedSurfaceShader } from './groundPattern.js'
import { turfTile } from './turfGround.js'
import { bridgeFrames } from './bridgePath.js'
import {
  crossingSections,
  confluenceBridge,
  eastFootpath,
  fieldBridge,
  drainStep,
  drainDepth,
} from './crossingWorks.js'
import { cedarPanels } from './buildingFinishes.js'
import { tracks, trackShader } from './farmLanes.js'
import { streamVertex, recordStream, streamStep } from './riverSurface.js'
import { bindWakes } from './ripples.js'
import { rippleMap, streamMotion } from './stream.js'
import { bedDepth, floodedBlock, paddyRadius, riceCover } from './irrigation.js'
import {
  T,
  pi,
  scene,
  renderer,
  photo,
  group,
  mesh,
  ground,
  texture,
} from './engine.js'
import {
  osm,
  streetSections,
  shopAt,
  graded,
  gradeStep,
  tosoBridge,
} from './terrain.js'
import { blocks, riverMargin } from './collision.js'
import { storeRoofs, roofLighting } from './roofShade.js'
import { riverbanks } from './riverbanks.js'
import { lotAt, treeSite } from './residentialLots.js'
import { flagstoneMap, flagstoneShader } from './flagstones.js'
import { loadSurface, surfaceShader } from './surfaceMasks.js'
import { blendHorizon } from './reflections.js'
import { solar } from './vista.js'
import { fillPaddies } from './riceWater.js'
import layout from './data/layout.json'

// A texture repeat in metres. The cropped granite covers about four blocks across
// and thirteen full courses. Avoid both incomplete rows at the image edges.
export const repeats = {
  stone: [1.76, 3.9],
  asphalt: 2.43,
  grass: grassPeriod,
  rice: 1.12,
  kerb: 1.27,
}
// Broad, soft occlusion beneath the forest canopy. Far trees can be seen
// hundreds of metres beyond the small real-time shadow cascade. Two bytes
// per 2 m cell keep the shade continuous across terrain and LOD boundaries.
function forestShade() {
  const w = 700,
    h = 1000,
    data = new Uint8Array(w * h * 2)
  function shade(x, z, height) {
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
        const k = 2 * (i + j * w),
          t = 1 - ((i - cx) ** 2 + (j - cz) ** 2) * inv
        if (t > 0) data[k] += (255 - data[k]) * 0.73 * t * t
      }
  }
  for (const tree of layout.trees) shade(...treeSite(tree))
  for (const [x, z, r] of cragCrowns) shade(x, z, r * 2.05)
  storeRoofs(data, w, h, blocks)
  const t = new T.DataTexture(data, w, h, T.RGFormat)
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}
let canopy
// The ground and the separate strips laid over it both have world-space
// vertices. Use the same sunlight, roof heights and shadow-map edge fade.
// Only the terrain needs the full set of surface and reflection samplers.
function shadeRoad(shader) {
  shader.uniforms.canopy = { value: canopy }
  shader.vertexShader =
    'varying vec2 xz; varying float altitude;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nxz=position.xz;altitude=position.y;',
    )
  shader.fragmentShader =
    'varying vec2 xz; varying float altitude; uniform sampler2D canopy;\n' +
    shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      '#include <lights_fragment_end>\n' + roofLighting,
    )
}
const treeShade = `
    float shade=texture2D(canopy,(xz+vec2(800.,1400.))/vec2(1400.,2000.)).r;
    vec3 under=mix(vec3(.31,.37,.38),vec3(.52,.49,.36),fine);
    diffuseColor.rgb*=mix(vec3(1.),under,shade);
`

export function shadeStreetDetails(shader) {
  shader.uniforms.sunRay = solar.sunRay
  shader.uniforms.groundMoisture = moisture
  shader.fragmentShader =
    'uniform vec3 sunRay; uniform float groundMoisture;\n' +
    shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      float rangeM=length(vViewPosition);
      // Keep the cover atlas grain. Approximate the terrain's fine noise
      // by its mean without fetching any additional ground textures.
      float fine=.5;
      ${treeShade}
      diffuseColor.rgb*=mix(vec3(1.),vec3(.57,.61,.66),groundMoisture);`,
    )
  shadeRoad(shader)
}

const lanes = tracks(streetSections)
const land = new T.MeshLambertMaterial()
land.defaultAttributeValues = { laneProfile: [0, 0], riceBed: [0, 0] }
const surface = loadSurface(renderer.capabilities?.maxTextureSize)
const outcrop = photo('escarpment').map
const maps = ['m0', 'land0', 'land1', 'land2', 'land3'].map((n) => photo(n).map)
land.onBeforeCompile = (shader) => {
  Object.assign(shader.uniforms, surface)
  shader.uniforms.scarp = { value: outcrop }
  shader.uniforms.flagGrid = { value: flagstoneMap }
  maps.forEach((m, i) => (shader.uniforms['layer' + i] = { value: m }))
  shader.vertexShader =
    'attribute vec3 road; varying vec3 pavingUV; attribute vec2 laneProfile; varying vec2 laneTrace; attribute vec2 riceBed; varying vec2 cropCover;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\npavingUV=road;laneTrace=laneProfile/32.;cropCover=riceBed;',
    )
  shader.fragmentShader =
    `
  varying vec3 pavingUV; varying vec2 laneTrace; varying vec2 cropCover;
  uniform sampler2D surf,stonePatch,distantStone,layer0,layer1,layer2,layer3,layer4,flagGrid;
  uniform bool splitSurface;
  ${variedSurfaceShader}
  ${scarpProgram}
  ` +
    shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
    ${surfaceShader}
    if(xz.x>33.&&xz.x<71.&&xz.y> -20.&&xz.y<3.) types=vec3(1.,0.,0.);
    // Road deck vertices use -2 .. -3, distinct from lot weights -1 .. 0.
    float deckCover=clamp(-pavingUV.z-2.,0.,1.);
    types=mix(types,vec3(0.,1.,0.),deckCover);
    float macro=patchNoise(xz/5.3);
    float fine=patchNoise(xz/.81);
    float wear=.803+.225*macro+.13*fine;
    vec2 deck=abs(mat2(.99827,.05872,-.05872,.99827)*(xz-vec2(77.95,22.65)));
    float sweep=patchNoise(mat2(.842,.54,-.54,.842)*xz*.059+vec2(13.41,24.18));
    vec2 turfUV=turfCoordinates(xz,fine,macro);
    // Only spend extra samples on both materials along their shared edge.
    // The verge and field retain a single quiet gravel sample underneath.
    float rangeM=length(vViewPosition);
    vec3 tufts=variedSurface(layer4,turfUV,rangeM,1.-smoothstep(.74,.94,types.g));
    vec3 rice=texture2D(layer3,xz/${repeats.rice}).rgb;
    vec2 curbUV=xz.y< -2.?pavingUV.xy:xz;
    vec3 curb=texture2D(layer2,curbUV/${repeats.kerb}).rgb*.82;
    float mineral=smoothstep(.28,.616,max(types.g,abs(laneTrace.y)-.94));
    vec2 tarUV=(xz+.037*vec2(macro,fine))/${repeats.asphalt};
    vec3 asphalt=variedSurface(layer1,tarUV,rangeM,mineral);
    // Mown patches dry first. Small soil gaps follow the coarser changes
    // in cover, widening along the worn foot of a roadside verge.
    float soil=patchNoise(xz*vec2(.373,.542)+vec2(10.54,5.31));
    float dry=smoothstep(.19,.81,.55*sweep+.29*soil+.16*macro);
    float edgeTraffic=smoothstep(.015,.33,types.r+types.g);
    float sparse=.41*soil+.281*fine+.169*macro+.14*dry+.18*edgeTraffic;
    float gaps=smoothstep(.624,.838,sparse+.32*(tufts.r-tufts.g));
    vec3 grass=tufts*mix(vec3(.615,.919,.653),vec3(1.137,1.092,.826),dry);
    vec3 earth=asphalt*vec3(.802,.625,.439)+.141*tufts;
    grass=mix(grass,earth,gaps*.745);
    ${flagstoneShader}
    // Close to the camera the rice is actual foliage over dark silty earth.
    // Only the far hills need a green aerial image for the receding rows.
    vec3 bankSoil=mix(asphalt*vec3(.493,.425,.326),grass*vec3(.77,.88,.56),.39+.34*fine);
    float cropZone=smoothstep(.31,.68,cropCover.x);
    vec3 fieldBed=mix(mix(grass*.82,bankSoil,.42+.58*cropZone),rice*vec3(.862,1.14,.86)*types.b,
                     cropZone*smoothstep(13.,63.,length(vViewPosition)));
    // A thin moist strip follows the height of the local free surface,
    // even when an internal terrace cuts across the OSM field boundary.
    float wetLip=smoothstep(.452,.512,cropCover.y+.018*(fine-.5)+.041*(tufts.g-.21));
    fieldBed=mix(fieldBed,bankSoil*vec3(.55,.51,.45),wetLip*(1.-smoothstep(12.,54.,rangeM)));
    vec3 base=mix(grass,fieldBed,smoothstep(.08,.61,types.b));
    float street=types.r+types.g;
    vec3 pavement=mix(asphalt,stone,types.r/max(street,.0001));
    float edging=street+.085*(fine-.5);
    base=mix(base,mix(curb,pavement,smoothstep(.56,.91,edging)),smoothstep(.11,.52,edging));
    ${trackShader}
    // On the main bridge the pale paths flank a central asphalt lane.
    float onBridge=1.-smoothstep(6.16,6.54,max(deck.x,deck.y));
    vec3 plain=vec3(.131,.132,.122)+.76*asphalt+.213*curb;
    vec3 lane=mix(asphalt,plain,smoothstep(3.745,3.781,deck.x));
    base=mix(base,lane,onBridge);
    float bank=clamp(pavingUV.z,0.,1.);
    vec3 n=normalize(cross(dFdy(vec3(xz.x,altitude,xz.y)),dFdx(vec3(xz.x,altitude,xz.y))));
    // Keep the courses level on the steep bank. An oblique texture drags
    // the waterline and upper turf into diagonal stripes on long faces.
    vec2 bankUv=vec2((abs(n.x)>abs(n.z)?xz.y:xz.x)*.57,altitude*.46);
    vec3 bankStone=texture2D(layer0,pavingUV.z<0.?vec2(xz.x*.52,altitude*.32):bankUv).rgb;
    // Dark, weathered retaining faces where the DEM has been cut for a
    // hillside street. Cross the paving UV with height, never stretch turf.
    // A hard slope test per triangle leaves saw teeth along the asphalt.
    // Let the interpolated tilt follow a continuous grass line instead.
    vec3 facet=abs(normalize(vNormal*mat3(viewMatrix)));
    float side=1.-smoothstep(.734,.942,facet.y+.045*(fine-.5));
    float steep=side*max(farm,smoothstep(.16,.48,street));
    // The negative half of the bank attribute denotes a residential bench.
    // The gravel apron and hillside masonry share the actual walkable mesh.
    // At the lip of the farm cut the course returns a little way across
    // the ground. Carry the grain round that bend instead of smearing it.
    vec2 wallUv=vec2((pavingUV.z<0.?xz.y:pavingUV.y)*.52,
                     altitude*.32+.143*max(laneTrace.x,0.)*step(0.,pavingUV.z));
    vec3 wall=texture2D(layer0,wallUv).rgb*vec3(.52,.55,.51);
    base=mix(base,mix(wall,grass*.76,.37*fine),steep);
    if(pavingUV.z<0. && pavingUV.z>=-1.001){
       float lot=smoothstep(.09,.84,-pavingUV.z+.17*(fine-.58));
       // Blend the two vertical projections at the rounded property corners.
       // Interpolated normals avoid switching materials per DEM triangle.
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
    if(bank>.001){
      float slope=1.-smoothstep(.68,.936,abs(n.y));
      // Project gravel down onto the bed. Vertical masonry UVs stretch
      // into long stripes where the floor of a channel levels out.
      vec3 grit=texture2D(layer1,xz*.826).rgb;
      vec3 bed=vec3(.76,.698,.526)*mix(grit,asphalt,.23+.48*fine);
      vec3 blocks=mix(bankStone*vec3(.46,.49,.42),grit*.97,.36+.29*fine);
      vec3 lichen=mix(blocks,grass*vec3(.74,.77,.53),.21+.27*macro);
      float mask=mix(bank,smoothstep(.0,.43,bank),slope);
      base=mix(base,mix(bed,lichen,slope),mask);
    }
    ${scarpColor}
    // Cool, patchy shade and traces of leaf litter under the oldest trees.
    ${treeShade}
    diffuseColor.rgb*=base*wear;
  `,
    )
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <normal_fragment_begin>',
    '#include <normal_fragment_begin>\n' + scarpNormals,
  )
  shadeRoad(shader)
  blendHorizon(shader)
}
// Tie the stone courses to both OSM streets, including the bend from the
// bridge approach to the hillside. Fall back to world coordinates off-road.
const points = (id) => osm.roads.find((r) => r[0] === id)[1].slice()
const [northRoad, ...routes] = [
  // Follow the continuous prefectural road across OSM way boundaries so
  // concrete drains have joints across the shoulder, not a diagonal grid.
  [425640691, 425640692, 420909935, 420909934, 161838074].flatMap((id, i) =>
    points(id).slice(i ? 1 : 0),
  ),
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
const northRows = new Map()
for (const s of northRoad) {
  const endZ = s.z + s.dz * s.l,
    endX = s.x + s.dx * s.l
  const first = Math.floor((Math.min(s.z, endZ) - 13) / 32)
  const last = Math.floor((Math.max(s.z, endZ) + 13) / 32)
  for (let i = first; i <= last; i++) {
    let row = northRows.get(i)
    if (!row) {
      row = { left: Infinity, right: -Infinity, routes: [[]] }
      northRows.set(i, row)
    }
    row.left = Math.min(row.left, s.x - 13, endX - 13)
    row.right = Math.max(row.right, s.x + 13, endX + 13)
    row.routes[0].push(s)
  }
}
function uv(x, z, bank, out) {
  const north = z < -2
  const row = north && northRows.get(Math.floor(z / 32))
  if (
    north
      ? !row || x < row.left || x > row.right
      : z > 425 || x < -77 || x > 143
  ) {
    out.push(x, z, bank)
    return
  }
  let A = x,
    B = z,
    best = Infinity
  for (const route of north ? row.routes : routes) {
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
      A = a / total + (north ? repeats.kerb * 0.5 : 0)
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
  if (moisture.value !== wetness) boards.color.setScalar(1 - 0.34 * wetness)
  moisture.value = wetness
  const wet = rain > 0.001 || wetness > 0.001
  if (wet === active) return
  active = wet
  if (!wetGround) {
    wetGround = land.clone()
    wetGround.defaultAttributeValues = land.defaultAttributeValues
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
  a.fillStyle = '#393937'
  a.fillRect(0, 0, w, h)
  for (let i = 0; i < 3400; i++) {
    const x = rand() * w,
      y = rand() * h,
      r = 3 + rand() ** 3 * 17
    a.save()
    a.translate(x, y)
    a.rotate(rand() * pi * 2)
    const g = a.createLinearGradient(-r, -r, r, r)
    const l = 25 + rand() * 42
    const hue = rand() < 0.55 ? '36,9%,' : '212,6%,'
    g.addColorStop(0, 'hsl(' + hue + l + '%)')
    g.addColorStop(0.7, 'hsl(' + hue + l * 0.62 + '%)')
    g.addColorStop(1, '#212222')
    a.fillStyle = g
    a.beginPath()
    a.ellipse(0, 0, r, (0.5 + rand() * 0.46) * r, 0, 0, pi * 2)
    a.fill()
    a.restore()
  }
})
pebbles.wrapS = pebbles.wrapT = T.RepeatWrapping
export const riffles = rippleMap()
// Shader-bound terrain masks have no material.map. In particular, the
// road and field atlas would otherwise stay resident during the episode.
export function releaseTerrain(resources, final) {
  for (const item of [
    canopy,
    flagstoneMap,
    pebbles,
    riffles,
    surface.surf.value,
    surface.stonePatch.value,
    surface.distantStone.value,
  ])
    if (item?.isTexture) resources.add(item)
  if (final) {
    for (const material of [land, water, wetGround, wetStream])
      if (material) resources.add(material)
  }
}
const water = new T.MeshLambertMaterial({
  side: T.DoubleSide,
  transparent: true,
  // The surface is a single sheet. Keep its depth for spray, wakes and
  // the post-process, but let the bed, stones and wading feet show through.
  forceSinglePass: true,
  depthWrite: true,
})
water.onBeforeCompile = (shader) => streamProgram(shader, false)
function streamProgram(shader, wet) {
  blendHorizon(shader)
  bindWakes(shader)
  if (wet) weatherInputs(shader)
  Object.assign(shader.uniforms, {
    uTime: time,
    gravel: { value: pebbles },
    ripple: { value: riffles },
  })
  shader.vertexShader =
    'attribute vec4 flow; attribute float column; varying vec4 river; varying float waterDepth;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nriver=flow; waterDepth=column;',
    )
  shader.fragmentShader =
    `
  varying vec4 river; varying float waterDepth;
  uniform sampler2D gravel,ripple;
  uniform float uTime;
  ${streamMotion}
  ` +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 at=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    vec3 eye=normalize(at-cameraPosition);
    vec2 p=at.xz;
    vec2 velocity=river.xy;
    // At grazing angles a single phone pixel can span many individual
    // wavelets. Keep the broader current as the finer glints merge.
    float cell=max(length(dFdx(p)),length(dFdy(p)));
    float broad=smoothstep(.012,.085,cell);
    vec4 moving=carry(p,velocity,uTime);
    vec2 waves=moving.xy*(.715+.456*length(velocity))*(1.-.38*broad);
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
    vec3 wake=ripples(p,uTime,velocity);
    waves+=wake.xy*16.;
    vec3 N=normalize(vec3(waves.x*.061*nearWave,1.,waves.y*.064*nearWave));
    vec3 ray=reflect(eye,N);
    vec3 mirror=reflected(at,ray,STREAM_SURFACE,waves*vec2(.007,.014)*nearWave);
    // Follow the refracted ray down to the gravel. At the waterline its
    // path and distortion vanish together. The depth here is vertical,
    // unlike river.z which measures distance from the bank.
    float facing=clamp(dot(-eye,N),0.,1.);
    vec3 below=refract(eye,N,.75);
    float path=max(0.,waterDepth)/max(.5,-below.y);
    vec2 gravelAt=p+below.xz*path;
    // A second, larger scale breaks up the gravel bars without having
    // them drift downstream with the capillary waves.
    vec3 bars=texture2D(ripple,gravelAt/8.13).rgb;
    vec3 bed=texture2D(gravel,gravelAt*.42+.028*bars.xy).rgb;
    bed*=.21+.31*bars.z;
    float caustic=.39*(1.-broad)*sin(3.7*waves.x+2.2*waves.y);
    vec3 base=bed*(outgoingLight+caustic*reflectedLight.directDiffuse);
    // Reflect only 2% at normal incidence. Broaden the transition on
    // broken water so a low camera still reads the sky and banks.
    float fresnel=.021+.966*pow(1.-facing,2.14);
    float transmission=exp(-2.07*path);
    float spec=clamp(dot(N,normalize(sunRay-eye)),0.,1.);
    // Broaden the sun's glint across the unresolved normals. Reduce
    // intensity in proportion to the exponent to retain its energy.
    float variance=.00063*broad;
    vec2 scale=1./(1.+vec2(521.,3710.)*variance);
    float glitter=(.26*pow(spec,87.)+.615*scale.x*pow(spec,521.*scale.x)
      +2.73*scale.y*pow(spec,3710.*scale.y))
      *(1.-twilight)*(1.-showers)*clamp(reflectedLight.directDiffuse.g*3.,0.,1.);
    // Let the stream bed show through the shallows. Flecks of white water
    // stretch along the direction of flow before breaking around the bank.
    float shore=1.-smoothstep(.81,1.97,river.z);
    float froth=clamp(moving.z*(1.1+2.25*shore),0.,1.)*smoothstep(.055,.34,river.z);
    float foam=froth*nearWave*(.22+.29*froth);
    vec3 whitewater=min(vec3(.69),outgoingLight*.37);
    outgoingLight=mix(base*(1.-transmission),mirror,fresnel);
    outgoingLight=mix(outgoingLight,whitewater,foam);
    ${wet ? 'glitter*=1.-.88*showerRate;' : ''}
    outgoingLight+=glitter*mix(vec3(1.,.92,.71),vec3(1.,.61,.315),max(twilight,dawn));
    outgoingLight+=wake.z*nearWave*vec3(.25,.34,.38)*uSkyTint;
    ${
      wet
        ? `
    outgoingLight=mix(outgoingLight,base*(1.-transmission),.117*showerRate);
    outgoingLight+=impacts.z*vec3(.177,.218,.235)*uSkyTint;
    `
        : ''
    }
    // A deck screens both the sky and its reflected light. Keep the
    // darkness even beyond the moving shadow cascade.
    float shade=1.-.79*smoothstep(0.,1.,river.w);
    // Normal blending contributes the rest from the real submerged scene.
    float clear=transmission*(1.-fresnel)*(1.-foam)*(1.-clamp(glitter,0.,1.));
    diffuseColor.a=1.-clear*shade;
    outgoingLight*=shade/diffuseColor.a;
    #include <opaque_fragment>`,
    )
}
function geometry(vertices, tris, extra, attr, size = 3) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute(attr, new T.Float32BufferAttribute(extra, size))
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
  const turf = turfTile(x, z)
  let hasPaddy = false
  const indices = [],
    distant = [],
    pos = [],
    tex = [],
    byKey = new Map()
  const waterIndex = [],
    waterPos = [],
    flow = [],
    column = [],
    wet = new Map()
  const center = {}
  function vertex(u, v) {
    const k = (u - x) * 4 * 512 + (v - z) * 4
    if (byKey.has(k)) return byKey.get(k)
    const index = pos.length / 3
    byKey.set(k, index)
    let y = ground(u, v)
    const f = shopAt(u, v, 0.56)
    if (f) y = Math.min(y, f.y - 0.132)
    const ditch = drainDepth(u, v)
    y -= ditch
    let bank = Math.min(1, ditch * 2.54)
    if (streamVertex(u, v, y, center)) {
      const { level, depth, vx, vz } = center
      y = center.bed
      bank = center.bank
      wet.set(index, waterPos.length / 3)
      waterPos.push(u, level, v)
      flow.push(vx, vz, depth, center.shade)
      column.push(level - y)
      recordStream(u, v, center)
    }
    pos.push(u, y, v)
    uv(u, v, bank || -lotAt(lots, Math.round(u), Math.round(v)), tex)
    return index
  }
  const nFine = 4
  for (let i = 0; i < 100; i += 4)
    for (let j = 0; j < 100; j += 4) {
      const u = x + i,
        v = z + j
      const margin = riverMargin(u + 2, v + 2)
      const step = Math.min(gradeStep(u, v), streamStep(u, v), drainStep(u, v))
      const n =
        step < 1
          ? 4 / step
          : margin > -3.8 ||
              graded(u, v) ||
              lanes.refined(u, v) ||
              shopAt(u + 2, v + 2, 4.1)
            ? nFine
            : 1
      const l = 4 / n,
        first = indices.length
      turf.record(u, v, first, n)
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
      if (n !== nFine || margin > -3.8 || flooded) {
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
  const cover = new Uint8Array((pos.length / 3) * 2)
  for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) {
    const u = pos[i],
      v = pos[i + 2]
    cover[j] = Math.round(255 * riceCover(u, v))
    // Signed depth in a 20 cm band, centred on the waterline.
    if (hasPaddy)
      cover[j + 1] = Math.round(
        255 * T.MathUtils.clamp(0.5 + 5 * bedDepth(u, v, pos[i + 1]), 0, 1),
      )
  }
  detailed.setAttribute('riceBed', new T.BufferAttribute(cover, 2, true))
  turf.attach(detailed)
  const lane = lanes.markers(pos)
  if (lane) detailed.setAttribute('laneProfile', new T.BufferAttribute(lane, 2))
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
    const sheet = geometry(waterPos, waterIndex, flow, 'flow', 4)
    sheet.setAttribute('column', new T.Float32BufferAttribute(column, 1))
    const patch = mesh(waterLayer, sheet, water, 0, 0, 0)
    patch.renderOrder = -2
    patch.castShadow = false
    // The far bank and its water must leave the view together. Otherwise
    // a 100 m section of stream can vanish while the bed is still visible.
    patch.userData.tile = tile.userData.tile
  }
}
// The ground underneath a mapped bridge stays excavated. Lay a separate deck
// on the original elevation model and continue it onto the two abutments.
const abutment = new T.MeshLambertMaterial({
  map: maps[2],
  color: 0x8c887c,
  side: T.DoubleSide,
})
const boards = photo('m2')
boards.onBeforeCompile = cedarPanels
function span(path, width, id) {
  const wood = id === eastFootpath
  const pos = [],
    tex = [],
    tri = []
  const sides = [],
    strips = [],
    sideUV = []
  const frames = bridgeFrames(path)
  if (frames.length < 2) return
  const start = frames[0],
    finish = frames.at(-1)
  // On the wide bridge the two mapped footways extend just outside the
  // parapets. Keep both routes on the same projecting concrete slab.
  const w = width + (width > 12 ? 0.7 : width < 2 ? 0.58 : 0.46)
  const apron = width < 2 ? 2.34 : 1.35
  const channel = {}
  function approach({ x, z, nx, nz }, sign) {
    const dx = -nz,
      dz = nx
    // An oblique cut can extend into the approach by one more triangle.
    // Follow the same excavation test used by the terrain, including the
    // finer sampling at creek mouths and the dry shoulder of a culvert.
    const pad = Math.max(Math.abs(dx), Math.abs(dz), Math.abs(dx - dz)) + 0.08
    const radius = Math.ceil(Math.hypot(w * 0.5 + pad, width * 0.5 + pad))
    const step = streamStep(x, z)
    let extent = apron
    for (let a = Math.ceil(x - radius); a <= x + radius; a += step)
      for (let b = Math.ceil(z - radius); b <= z + radius; b += step) {
        const along = sign * ((a - x) * dx + (b - z) * dz)
        if (along + pad <= extent || along > width * 0.5 + pad) continue
        if (Math.abs((a - x) * dz - (b - z) * dx) > w * 0.5 + pad) continue
        if (streamVertex(a, b, ground(a, b), channel) && channel.bank > 0)
          extent = along + pad
      }
    return extent
  }
  const lead = approach(start, -1),
    tail = approach(finish, 1)
  function extend({ x, z, nx, nz, d }, length) {
    return { x: x - nz * length, z: z + nx * length, nx, nz, d: d + length }
  }
  frames.unshift(extend(start, -lead))
  frames.push(extend(finish, tail))

  // A single indexed strip. The shared miter is sampled only once on both
  // spans, never capped or returned to the ground at an interior node.
  const stations = []
  const m = 2 * Math.ceil(w * 1.25)
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1],
      b = frames[i]
    const n = Math.ceil((b.d - a.d) * 2.5)
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      const t = j / n
      const d = a.d + (b.d - a.d) * t
      const x = a.x + (b.x - a.x) * t,
        z = a.z + (b.z - a.z) * t
      const nx = a.nx + (b.nx - a.nx) * t,
        nz = a.nz + (b.nz - a.nz) * t
      const blend = Math.min(1, (d + lead) / lead, (finish.d + tail - d) / tail)
      const lift = 0.002 + 0.031 * blend
      stations.push(d)
      for (let l = 0; l <= m; l++) {
        const u = (l / m - 0.5) * w
        const X = x + u * nx,
          Z = z + u * nz
        const k = pos.length / 3
        pos.push(X, ground(X, Z) + lift, Z)
        // The raster road mask is half a metre per pixel. It can expose
        // thin strips of turf on bends. Carry the real deck outline instead.
        const paving =
          width >= 2.5 ? -2 - blend * (l === 0 || l === m ? 0.63 : 1) : 0
        if (wood) tex.push((d + 0.5) / 1.255, u / 2.531)
        else uv(X, Z, paving, tex)
        if (stations.length > 1 && l)
          tri.push(k - m - 2, k - 1, k - m - 1, k - m - 1, k - 1, k)
      }
    }
  }
  function fascia(row, col, height, station, first) {
    const offset = 3 * (row * (m + 1) + col)
    const x = pos[offset],
      y = pos[offset + 1],
      z = pos[offset + 2]
    const k = sides.length / 3
    sides.push(x, y, z, x, y - height, z)
    sideUV.push(station, 1, station, 1 - height)
    if (!first) strips.push(k - 2, k, k - 1, k - 1, k, k + 1)
  }
  for (const col of [0, m]) {
    for (let row = 0; row < stations.length; row++) {
      const d = stations[row]
      let depth = Math.min(d, finish.d - d) < 0.62 ? 1.23 : 0.26
      if (id === confluenceBridge && d < frames[2].d + 2.62) {
        // The approach doubles as a low box culvert. Follow the oblique
        // stream at each cheek, leaving its central current unobstructed.
        const k = (row * (m + 1) + col) * 3
        const margin = riverMargin(pos[k], pos[k + 2])
        depth =
          0.302 + 0.928 * Math.max(0, Math.min(1, (0.328 - margin) / 0.361))
      }
      fascia(row, col, depth, d, row === 0)
    }
  }
  for (const row of [0, stations.length - 1])
    for (let l = 0; l <= m; l++)
      fascia(row, l, 1.23, (l / m - 0.5) * w, l === 0)
  // Looking upstream from the bank, close the underside of these short
  // openings with the same wall mesh. Keep the abutments out of the flow.
  if (wood || id === confluenceBridge || id === fieldBridge) {
    for (let row = 0; row < stations.length; row++) {
      const d = stations[row]
      const depth =
        id === confluenceBridge && d < frames[2].d + 2.62 ? 0.302 : 0.26
      const k = sides.length / 3
      for (const col of [0, m]) {
        const a = 3 * (row * (m + 1) + col)
        sides.push(pos[a], pos[a + 1] - depth, pos[a + 2])
        sideUV.push(d, col === 0 ? 0 : w)
      }
      if (row) strips.push(k - 2, k, k - 1, k - 1, k, k + 1)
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
  const surface = wood
    ? geometry(pos, tri, tex, 'uv', 2)
    : geometry(pos, tri, tex, 'road')
  const o = mesh(scene, surface, wood ? boards : land, 0, 0, 0)
  if (!wood) groundMeshes.push(o)
  o.castShadow = false
  o.userData.tile = [...path[0], 170]
}
export function shoreline() {
  return riverbanks(maps[1], maps[4], time)
}
export function landscape(lots) {
  buildCragPlants()
  canopy = forestShade()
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
  span(tosoBridge[1], tosoBridge[3])
  for (const [id, p, , w, , , bridge] of crossingSections)
    if (bridge && id > 0 && id !== 777419306 && id !== 777427602)
      span(p, id === 161838073 ? 12.19 : w, id)
}
