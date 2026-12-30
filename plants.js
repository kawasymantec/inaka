import { leafLight } from './leafLight.js'
import { mobileGPU } from './quality.js'
import { variedSurfaceShader } from './groundPattern.js'
import {
  paddyRows,
  paddyLevel,
  rowSpacing,
  hillSpacing,
  rowInset,
  riceMask,
} from './irrigation.js'
import { nearRice, riceBlend } from './riceLeaves.js'
import { bankFans } from './gardenBanks.js'
import { closePlants, groundZoom, plantFocus } from './gardenFlowers.js'
import { tracks, bindTracks, trackShader } from './wheelTracks.js'
import { plantRoom } from './planting.js'
import { T, texture, scene, ground, photo, camera } from './engine.js'
import { osm } from './terrain.js'
import { riverMargin, roadMargin } from './collision.js'
import { solar } from './vista.js'
import { weather } from './shower.js'
const time = { value: 0 }
const dew = { value: 0 }
let refreshHills, refreshRushes, planted
function inFields(p) {
  if (!planted || !p) return false
  for (let x = Math.floor((p.x - 4) / 37); x <= Math.floor((p.x + 4) / 37); x++)
    for (
      let z = Math.floor((p.z - 4) / 37);
      z <= Math.floor((p.z + 4) / 37);
      z++
    )
      if (planted.has(x * 1000 + z)) return true
  return false
}
export function wind(t, player = null, body = null) {
  time.value = t
  tracks.update(t, inFields(body) ? body : null)
  refreshHills?.(player)
  refreshRushes?.()
  const clear = 1 - T.MathUtils.smoothstep(weather.rain, 0.025, 0.39)
  const after = 0.86 * T.MathUtils.smoothstep(weather.wet, 0.15, 0.94)
  dew.value =
    Math.max(solar.dawn.value, after) * clear * (1 - solar.twilight.value)
}
// A bead stays on its blade as it bends. Give each one a slightly different
// orientation so a moving eye or a gust only catches a few at a time.
function dewShader(shader, surface) {
  shader.uniforms.dew = dew
  shader.uniforms.firstLight = solar.dawn
  shader.uniforms.sunRay = solar.sunRay
  shader.fragmentShader =
    `
  uniform float dew,firstLight;
  uniform vec3 sunRay;
  vec3 glint(vec2 grid,float bend,float dist,vec3 view,float light){
    vec2 id=floor(grid);
    vec4 r=fract(id.xyxy*vec4(.1031,.103,.0973,.1099));
    r+=dot(r,r.wzxy+33.33);
    r=fract((r.xxyz+r.yzzw)*r.zywx);
    vec2 p=fract(grid)-.5-.69*(r.xy-.5);
    float radius=.043+.021*r.x+.013*min(dist,5.);
    float bead=1.-smoothstep(.17*radius,radius,length(p));
    vec2 tilt=2.*r.zw-1.+vec2(1.71,.87)*bend;
    vec3 n=normalize(vec3(tilt.x,.314+.58*r.y,tilt.y));
    vec3 eye=normalize((vec4(view,0.)*viewMatrix).xyz);
    float shine=smoothstep(.924,.999,dot(n,normalize(eye+sunRay)));
    float sun=smoothstep(.002,.06,light);
    float power=dew*sun*bead*(1.-smoothstep(1.6,7.8,dist));
    return mix(vec3(.823,.956,1.),vec3(1.,.834,.542),firstLight)
      *power*(.021+.89*shine*shine*shine);
  }
  ` +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
  if(dew>.001 && dot(vViewPosition,vViewPosition)<61.){
    ${surface}
  }
  #include <opaque_fragment>`,
    )
}
// Four variants of a 1.41 m strip. Young green rice with a few emerging
// panicles. Low curved blades overlap the neighbouring hill at ankle height.
function randomSequence(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function leaves() {
  const w = 768,
    h = 512,
    rand = randomSequence(52395)
  const scale = mobileGPU ? 0.75 : 1
  const map = texture(w * 2 * scale, h * 2 * scale, (a) => {
    a.scale(scale, scale)
    function blade(x, y, dx, rise, droop, width, hue, light) {
      const tip = y - rise + droop
      const grad = a.createLinearGradient(0, y, 0, y - rise)
      grad.addColorStop(0, 'hsl(' + (hue + 12) + ',38%,' + light * 0.52 + '%)')
      grad.addColorStop(0.61, 'hsl(' + hue + ',54%,' + light + '%)')
      grad.addColorStop(1, 'hsl(' + (hue - 7) + ',62%,' + (light + 11) + '%)')
      a.fillStyle = grad
      const lean = dx * 0.17,
        crown = dx * 0.48
      a.beginPath()
      a.moveTo(x - width * 0.53, y)
      a.bezierCurveTo(
        x + lean - width * 0.71,
        y - rise * 0.69,
        x + crown - width * 0.52,
        y - rise * 1.09,
        x + dx,
        tip,
      )
      a.bezierCurveTo(
        x + crown + width * 0.54,
        y - rise * 1.07,
        x + lean + width * 0.71,
        y - rise * 0.68,
        x + width * 0.53,
        y,
      )
      a.fill()
      if (width > 4.6) {
        a.strokeStyle = '#d2e28b52'
        a.lineWidth = 0.79
        a.beginPath()
        a.moveTo(x, y)
        a.bezierCurveTo(
          x + lean,
          y - rise * 0.69,
          x + crown,
          y - rise * 1.08,
          x + dx,
          tip,
        )
        a.stroke()
      }
    }
    for (let variant = 0; variant < 4; variant++) {
      a.save()
      a.translate((variant % 2) * w, (variant >> 1) * h)
      a.beginPath()
      a.rect(0, 0, w, h)
      a.clip()
      const roots = Array.from({ length: 5 }, (_, i) => ({
        x: ((i + 0.5) * w) / 5 + (rand() - 0.5) * 6,
        size: 0.872 + rand() * 0.124,
        hue: 85 + rand() * 15 + 1.5 * variant,
      }))
      for (let layer = 0; layer < 3; layer++) {
        for (const p of roots) {
          for (let i = 0; i < 9; i++) {
            const side = rand() < 0.5 ? -1 : 1
            const spread = rand()
            const x = p.x + (rand() - 0.5) * 12 + side * (2 + 5 * spread)
            const dx = (8 + 102 * spread) * side + 3
            const rise =
              h *
              p.size *
              (0.83 + rand() * 0.164 - spread * 0.21 - layer * 0.13)
            const droop = rise * spread * spread * (0.25 + 0.39 * rand())
            const light = 26 + rand() * 14 - layer
            blade(
              x,
              h + 5,
              dx,
              rise,
              droop,
              2.8 + rand() * 3.55,
              p.hue + rand() * 5,
              light,
            )
          }
          if (layer === 1 && rand() < 0.376) {
            // Pale, still-green flower heads on the occasional taller stems.
            for (let n = 0; n < 4; n++) {
              const side = rand() < 0.5 ? -1 : 1
              const x = p.x + (rand() - 0.5) * 45,
                dx = side * (25 + rand() * 61)
              const y = h * (1 - p.size * (0.87 + 0.078 * rand()))
              a.lineWidth = 1.8
              a.strokeStyle = '#8da442'
              a.beginPath()
              a.moveTo(x, h * 0.84)
              a.quadraticCurveTo(x + dx * 0.22, y - 24, x + dx, y + 13)
              a.stroke()
              for (let j = 0; j < 16; j++) {
                a.fillStyle = j % 3 ? '#79a341' : '#98bf55'
                a.beginPath()
                a.ellipse(
                  x + dx + side * (j * 1.38 + rand() * 6),
                  y + 11 + j * 2.58,
                  1.67,
                  4.1,
                  -side * 0.61,
                  0,
                  Math.PI * 2,
                )
                a.fill()
              }
            }
          }
          if (layer === 2) {
            for (let n = 0; n < 3; n++) {
              const dx = (n % 2 ? -1 : 1) * (43 + rand() * 64)
              blade(
                p.x + dx * 0.24,
                h + 3,
                dx,
                h * (0.18 + rand() * 0.29),
                h * (0.05 + rand() * 0.12),
                3.6 + rand() * 4,
                p.hue + 5,
                24 + rand() * 13,
              )
            }
          }
        }
      }
      a.restore()
    }
  })
  map.anisotropy = 2
  return map
}
// Retire the extra cross sections first, then the two outer rows.
// Keep a continuous canopy until the reflected field colour has taken over.
const crossEnd = 32
const outerEnd = 84
const riceTufts = new T.MeshLambertMaterial({
  map: leaves(),
  side: T.DoubleSide,
  alphaTest: 0.32,
  alphaToCoverage: true,
})
riceTufts.onBeforeCompile = (shader) => {
  bindTracks(shader)
  shader.uniforms.time = time
  shader.uniforms.observer = { value: camera.position }
  shader.vertexShader =
    'uniform vec3 observer;uniform float time;attribute vec4 hill;attribute vec2 slope;attribute float row;attribute float planted;flat varying int keep;varying vec4 crop;varying vec4 cell;varying vec4 drill;varying vec2 density;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
  #include <begin_vertex>
  // Each long strip spans five hills. Its three neighbours on each
  // transverse strip are the middle three cells of the same atlas.
  int flags=int(planted);
  int column=max(0,int(row)-3);
  keep=row<3. ? ((flags >> (5*int(row))) & 31) :
       (((flags >> column)&1)<<1 | ((flags >> (column+5))&1)<<2 | ((flags >> (column+10))&1)<<3);
  float c=cos(hill.w),s=sin(hill.w);
  drill=vec4(s,c,dot(hill.xz,vec2(s,c)),hill.y+.046);
  vec3 key=fract(vec3(hill.xzx)*vec3(.1873,.3763,.2187)+row*.3579);
  key+=dot(key,key.yzx+19.19);
  vec3 rnd=fract((key.xxy+key.yzz)*key.zyx);
  mat2 heading=mat2(c,-s,s,c);
  vec2 root=heading*position.xz;
  vec2 p=hill.xz+root;
  // Successive gusts roll diagonally down the field, passing across several
  // rows. Colour and height follow the same bend, while roots stay planted.
  float gust=sin(dot(p,vec2(.538,.284))-time*1.86+.79*sin(p.y*.71-time*.694));
  float ripple=sin(dot(p,vec2(1.41,-.636))-time*3.44+.39*sin(p.x*2.13+time));
  float sway=.39+.45*gust+.21*ripple;
  float leaf=position.y;
  float vigour=sin(p.x*.23+p.y*.16)+.53*sin(p.y*.69-p.x*.38);
  float range=distance(observer.xz,p);
  float distant=smoothstep(77.,126.,range);
  // Take over one leaf at a time, independently of the 37 m batches.
  float extra=row<3. ? 1.-smoothstep(45.,${outerEnd}.,range)
                      : 1.-smoothstep(15.,${crossEnd}.,range);
  float weight=(row==1.||row==5.) ? 1. : extra;
  // On phones only the main camera draws the individual blades. Keep
  // the atlas at full coverage in the near part of a reflected field.
  bool detailed=${mobileGPU ? 'distance(cameraPosition,observer)<.01' : 'true'};
  density=vec2(detailed ? ${riceBlend} : 1.,weight);
  float height=(.854+.045*vigour+.103*(rnd.z-.5)-.04*sway*sway)*(1.-distant);
  vec2 lean=vec2(.137*sway-.036,.059*sway+.032*ripple)+(rnd.xy-.5)*.036;
  transformed=hill.xyz+vec3(root.x+leaf*lean.x,height*leaf+dot(slope,root)-.018,root.y+leaf*lean.y);
  // Never shorten one end of a partly visible row.
  float centre=distance(observer.xz,hill.xz);
  float limit=row==1.||row==5.?126.:(row<3.?${outerEnd}.:${crossEnd}.);
  if((detailed && centre<2.85) || centre>limit+.78)transformed=hill.xyz;
  float sun=.85+.151*gust+.077*ripple+.07*vigour+.149*(rnd.y-.5);
  crop=vec4((.577+.436*leaf)*sun*(1.-.245*distant),.12*vigour+.22*(rnd.z-.5),dot(lean,row<3.?heading[0]:heading[1]),step(.5,rnd.z));
  cell=vec4(step(vec2(.5),rnd.xy),rnd.xy);
`,
    )
  shader.fragmentShader =
    trackShader +
    'flat varying int keep;varying vec4 crop;varying vec4 cell;varying vec4 drill;varying vec2 density;\n' +
    shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
    vec2 q=vMapUv;
    q.x-=q.y*(1.-q.y)*crop.z*.83;
    // Test before mirroring the artwork so that the clipped edge always
    // faces the same bank, independent of the randomly selected variant.
    int clump=int(clamp(q.x*5.,0.,4.));
    if((keep & (1 << clump))==0)discard;
    q.x=mix(q.x,1.-q.x,crop.w);
    vec2 atlas=(clamp(q,.008,.992)+cell.xy)*.5;
    vec4 stem=texture2D(map,atlas,.21);
    // Leave gaps when a distant blade shrinks below a pixel. Widening
    // every mipmapped leaf to compensate would hide all of the water.
    float farField=smoothstep(7.,30.,length(vViewPosition));
    float gaps=smoothstep(31.,79.,length(vViewPosition));
    // A stack of alpha-tested sheets would close every furrow. Compute
    // the fractional open area at the ray's landing point on the flooded
    // bed instead. The same gap is visible through successive plant rows.
    vec3 worldEye=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
    float depth=clamp((cameraPosition.y-drill.w)/max(.038,worldEye.y),0.,210.);
    vec2 bed=cameraPosition.xz-depth*worldEye.xz;
    float track=(dot(bed,drill.xy)-drill.z)/${rowSpacing};
    float pixel=fwidth(track);
    float ruffle=sin(4.46*bed.x+.846*bed.y)+sin(2.73*bed.y-2.29*bed.x);
    float slit=cos(6.2831853*track+.48*ruffle);
    float coverage=(1.-smoothstep(.14,.4,worldEye.y))*.12;
    float open=smoothstep(10.,22.,depth)*smoothstep(.038,.17,worldEye.y);
    open*=(1.-smoothstep(.36,1.38,pixel))*(1.-smoothstep(-.96,-.62+coverage,slit));
    diffuseColor.a*=stem.a*(1.+.37*farField-.067*gaps)*(1.-.79*open);
    // Preserve silhouette height. Start with the dense cores, letting
    // thinner leaf edges appear gradually under alpha-to-coverage.
    diffuseColor.a*=mix(.976,1.12,farField)*sqrt(density.x*density.y);
    // A five-hill strip can span both tracks. Trim the silhouette at the
    // actual fragment instead of pressing only the ends of the strip.
    if((trackArea.w>0. || browseArea.w>0.) && length(vViewPosition)<48.){
      vec2 pt=cameraPosition.xz-worldEye.xz*length(vViewPosition);
      float bent=compression(pt);
      diffuseColor.a*=1.-smoothstep(1.05,1.16,q.y+1.13*bent);
      diffuseColor.rgb*=1.-.28*bent;
    }
    diffuseColor.rgb*=stem.rgb*crop.x*vec3(.91+crop.y,.972,.914-.22*crop.y);
    // A shaded, blue-green base beneath the young sunlit tips. Let the
    // irregular height of neighbouring clumps break up the transition.
    float reach=smoothstep(.136, .92, q.y+.074*sin(crop.z*32.+cell.w*18.));
    diffuseColor.rgb*=mix(vec3(.64,.56,.86),vec3(1.13,.875,1.01),reach);
`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        `
    #include <normal_fragment_begin>
    normal=normalize(mat3(viewMatrix)*vec3(-crop.z*.89,1.,-.034)+.12*normal);
`,
      )
  leafLight(shader, 'reach')
  dewShader(
    shader,
    `
    vec2 grid=q*vec2(25.2,14.8)+cell.zw*58.6;
    float exposed=smoothstep(.34,.74,q.y)*smoothstep(.37,.85,stem.a);
    outgoingLight+=exposed*glint(grid,crop.z,length(vViewPosition),vViewPosition,reflectedLight.directDiffuse.g);`,
  )
}
function tuft() {
  // Put the centre pair first in the index buffer. Each transverse
  // section crosses exactly three roots, even on a partly planted bank.
  const pos = [],
    uv = [],
    index = [],
    row = []
  for (const i of [1, 5, 0, 2, 3, 4, 6, 7]) {
    const k = pos.length / 3
    for (const y of [0, 1])
      for (const u of [0, 1]) {
        if (i < 3) {
          pos.push((u - 0.5) * 5 * hillSpacing, y, (i - 1) * rowSpacing)
          uv.push(u, y)
        } else {
          pos.push((i - 5) * hillSpacing, y, (u - 0.5) * 3 * rowSpacing)
          uv.push(0.2 + 0.6 * u, y)
        }
        row.push(i)
      }
    index.push(k, k + 2, k + 1, k + 2, k + 3, k + 1)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setAttribute('row', new T.Float32BufferAttribute(row, 1))
  shape.setIndex(index)
  shape.computeVertexNormals()
  return shape
}
// A grazed bank, the dark wet furrow inside it, and volunteer grasses use
// opposite halves of a single narrow sheet. Follow the actual field edge.
function bankMaterial() {
  const rand = randomSequence(23158)
  const grass = texture(1024, 512, (a, w, h) => {
    const mid = h / 2
    const soil = a.createLinearGradient(0, mid, 0, h)
    soil.addColorStop(0, '#626340')
    soil.addColorStop(0.18, '#747443')
    soil.addColorStop(0.34, '#656334')
    soil.addColorStop(0.48, '#534833')
    soil.addColorStop(0.62, '#392e21')
    soil.addColorStop(0.78, '#323526')
    soil.addColorStop(1, '#3a4929')
    a.fillStyle = soil
    a.fillRect(0, mid, w, mid)
    for (let i = 0; i < 29000; i++) {
      const x = rand() * w,
        y = rand()
      a.fillStyle = rand() < 0.56 ? '#17210e54' : '#c6b67d4e'
      a.fillRect(x, mid * (1 + y), 0.54 + rand() * 5.2, 0.67 + rand() * 2.8)
      if (y < 0.49 || y > 0.79) {
        a.strokeStyle = rand() < 0.47 ? '#454e16a1' : '#b2b07788'
        a.lineWidth = 1.26
        a.beginPath()
        a.moveTo(x, mid * (1 + y))
        a.lineTo(x + rand() * 17 - 7, mid * (1 + y) + rand() * 10 - 5)
        a.stroke()
      }
    }
    // Fine, cut edge grass interspersed with taller foxtails.
    for (let j = 0; j < 56; j++) {
      const x = (j % 2) * 512 + 87 + rand() * 338
      const rise = 85 + rand() * 114
      for (let i = 0; i < 19; i++) {
        const u = x + rand() * 41 - 21,
          dx = rand() * 100 - 46
        const y = mid - rise * (0.47 + 0.63 * rand())
        const leaf = a.createLinearGradient(0, mid, 0, y)
        leaf.addColorStop(0, '#2c3315')
        leaf.addColorStop(
          1,
          'hsl(' + (67 + rand() * 31) + ',41%,' + (23 + rand() * 26) + '%)',
        )
        a.fillStyle = leaf
        a.beginPath()
        a.moveTo(u, mid)
        a.quadraticCurveTo(u + dx * 0.38, y - 12, u + dx, y + rand() * 13)
        a.quadraticCurveTo(u + dx * 0.38 + 5, y - 7, u + 3.5, mid)
        a.fill()
      }
      if (j % 5 === 0) {
        const y = 36 + rand() * 85,
          dx = rand() * 71 - 31
        a.strokeStyle = '#859446'
        a.lineWidth = 1.9
        a.beginPath()
        a.moveTo(x, mid)
        a.quadraticCurveTo(x + dx * 0.12, y + 37, x + dx, y)
        a.stroke()
        for (let k = 0; k < 18; k++) {
          a.fillStyle = k % 2 ? '#a89f6c' : '#848d38'
          a.fillRect(
            x + dx + (rand() - 0.5) * 7 + k * dx * 0.02,
            y - 1.29 * k,
            2.1,
            4,
          )
        }
      }
    }
  })
  grass.wrapS = T.RepeatWrapping
  const mat = new T.MeshLambertMaterial({
    map: grass,
    alphaTest: 0.34,
    alphaToCoverage: true,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.time = time
    shader.uniforms.turf = { value: photo('land3').map }
    shader.uniforms.groundZoom = groundZoom
    shader.uniforms.plantFocus = plantFocus
    shader.vertexShader =
      'uniform float time;varying vec3 bank;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    bank=vec3(position.xz,0.);
    if(uv.y>.51){
      float gust=sin(dot(position.xz,vec2(.538,.284))-time*1.86+.79*sin(position.z*.71-time*.694));
      bank.z=gust*.103;
      transformed.xz+=vec2(.023,.014)*gust*(uv.y-.51)*2.;
    }`,
      )
    shader.fragmentShader =
      variedSurfaceShader +
      closePlants +
      'uniform sampler2D turf;uniform float groundZoom;varying vec3 bank;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
    #include <map_fragment>
    if(vMapUv.y<.5){
      float fine=patchNoise(bank.xy/.81),macro=patchNoise(bank.xy/5.3);
      vec2 bedUV=turfCoordinates(bank.xy,fine,macro);
      vec3 sod=variedSurface(turf,bedUV,length(vViewPosition),1.)*vec3(.738,.9,.682);
      float edge=smoothstep(.157,.377,vMapUv.y+sod.g*.31);
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.681,.736,.59),sod,edge);
    }else{
      float dBank=distance(bank.xy,cameraPosition.xz);
      diffuseColor.a*=smoothstep(3.76,5.31,dBank/groundZoom)*(1.-atFeet(bank.xy,dBank));
    }`,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `
    #include <normal_fragment_begin>
    if(vMapUv.y>.51)normal=normalize(.28*normal+mat3(viewMatrix)*vec3(0.,1.,0.));
    `,
        )
    leafLight(shader, 'smoothstep(.58,.73,vMapUv.y)')
    dewShader(
      shader,
      `
      if(vMapUv.y>.58){
        vec2 grid=vMapUv*vec2(23.,9.2)+bank.xy*.318;
        float exposed=.72*smoothstep(.58,.73,vMapUv.y);
        outgoingLight+=exposed*glint(grid,bank.z,length(vViewPosition),vViewPosition,reflectedLight.directDiffuse.g);
      }`,
    )
  }
  return mat
}
// The OSM boundary follows the farm, while the small earthen ribs between
// two levels belong to the game terrain. Grow a broken line of short damp
// grass on those lips. Reuse a local buffer instead of storing blades for
// every metre of every bank in the valley.
function wetMargins(mat, fans) {
  const limit = 3200
  const shape = new T.BufferGeometry()
  const attribute = (name, width, Type) => {
    const data = new T.BufferAttribute(
      new Type(limit * 4 * width),
      width,
      Type !== Float32Array,
    )
    data.setUsage(T.DynamicDrawUsage)
    shape.setAttribute(name, data)
    return data
  }
  const pos = attribute('position', 3, Float32Array)
  const normal = attribute('normal', 3, Int8Array)
  const uv = attribute('uv', 2, Uint16Array)
  const faces = []
  for (let i = 0; i < limit * 4; i += 4)
    faces.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
  shape.setIndex(faces)
  const mesh = new T.Mesh(shape, mat)
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  mesh.visible = false
  scene.add(mesh)
  let lastX = Infinity,
    lastZ = Infinity,
    lastZoom = 0,
    count = 0
  // Intersect the soil triangles with the level water. Each mixed
  // triangle has one corner on its own side and two crossing edges.
  function lip(x, z, h, step, a, b, c) {
    if (a > 0 === b > 0 && a > 0 === c > 0) return
    let u = 0,
      v = 0,
      U = 0,
      V = 0
    if (a > 0 !== b > 0) u = a / (a - b)
    if (a > 0 !== c > 0) V = a / (a - c)
    if (b > 0 !== c > 0) {
      const t = b / (b - c)
      if (u) {
        U = 1 - t
        V = t
      } else {
        u = 1 - t
        v = t
      }
    }
    const length = Math.hypot(U - u, V - v)
    const slope = Math.hypot(b - a, c - a)
    const seed = Math.sin(x * 73.164 + z * 15.17 + step * 2.91)
    const rand = randomSequence(Math.floor((seed + 1) * 1467113))
    const lush =
      0.54 +
      0.3 * Math.sin(0.91 * x + 0.37 * z) +
      0.16 * Math.cos(1.91 * z - 0.31 * x)
    const tufts = Math.floor(rand() + length * (1.31 + 3.25 * lush))
    for (let j = 0; j < tufts; j++) {
      const t = (j + rand()) / tufts
      // Scatter outwards onto the damp side of the actual shore.
      const offset = (0.013 + 0.115 * rand()) / slope
      const a0 = x + step * (u + (U - u) * t + offset * (b - a))
      const b0 = z + step * (v + (V - v) * t + offset * (c - a))
      const y = ground(a0, b0)
      if (y < h - 0.001 || y > h + 0.045 || plantRoom(a0, b0) < 0.31) continue
      const width = 0.22 + 0.233 * rand()
      const height =
        (0.052 + 0.092 * lush + 0.068 * rand()) *
        (1 - T.MathUtils.smoothstep(Math.hypot(lastX - a0, lastZ - b0), 12, 16))
      if (height < 0.01) continue
      const angle = rand() * Math.PI
      fans.tuft(a0, b0, width, height, angle, true)
      for (let k = 0; k < 2 && count < limit; k++) {
        const r = angle + 1.46 * k,
          c = Math.cos(r),
          s = Math.sin(r)
        const cell = rand() < 0.5 ? 0.25 : 0.75
        const lean = (rand() - 0.5) * 0.076
        let i = count++ * 4
        for (let side = -1; side <= 1; side += 2) {
          const u = a0 + c * side * width * 0.5
          const v = b0 + s * side * width * 0.5
          const base = ground(u, v)
          pos.setXYZ(i, u, base - 0.014, v)
          pos.setXYZ(i + 1, u + s * lean, base + height, v - c * lean)
          normal.setXYZ(i, s, 0, -c)
          normal.setXYZ(i + 1, s, 0, -c)
          uv.setXY(i, cell + side * 0.245, 0.513)
          uv.setXY(i + 1, cell + side * 0.245, 0.992)
          i += 2
        }
      }
    }
  }
  return () => {
    const { x, z } = camera.position
    if (
      lastZoom === groundZoom.value &&
      (lastX - x) ** 2 + (lastZ - z) ** 2 < 1
    )
      return
    lastZoom = groundZoom.value
    lastX = x
    lastZ = z
    count = 0
    fans.begin(x, z)
    for (let i = Math.floor(x) - 16; i <= x + 16; i++)
      for (let j = Math.floor(z) - 16; j <= z + 16; j++) {
        const h = paddyLevel(i + 0.5, j + 0.5)
        if (h === undefined) continue
        const a = ground(i, j) - h,
          b = ground(i + 1, j) - h
        const c = ground(i, j + 1) - h,
          d = ground(i + 1, j + 1) - h
        lip(i, j, h, 1, a, b, c)
        lip(i + 1, j + 1, h, -1, d, c, b)
      }
    fans.finish()
    mesh.visible = count > 0
    shape.setDrawRange(0, count * 6)
    if (count)
      for (const a of [pos, normal, uv]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, count * 4 * a.itemSize)
        a.needsUpdate = true
      }
  }
}
function fieldBanks() {
  const groups = new Map(),
    fans = bankFans(time, dewShader),
    rand = randomSequence(9112),
    sprout = randomSequence(3611)
  for (const [, p, kind] of osm.fields) {
    if (kind !== 'farmland') continue
    let area = 0
    for (let i = 1; i < p.length; i++)
      area += p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1]
    for (let i = 1; i < p.length; i++) {
      const [x, z] = p[i - 1],
        [X, Z] = p[i],
        length = Math.hypot(X - x, Z - z)
      if (length < 0.63) continue
      const dx = (X - x) / length,
        dz = (Z - z) / length
      const nx = -dz * Math.sign(area),
        nz = dx * Math.sign(area)
      const n = Math.ceil(length / 1.07)
      let last,
        phase = rand() * 3
      for (let j = 0; j <= n; j++) {
        const l = (j * length) / n,
          u = x + dx * l,
          v = z + dz * l
        const margin = roadMargin(u, v)
        // The berm is visible from the lanes, but never extend the grass
        // over the lane itself, into a stream or across the festival ground.
        if (
          margin > -0.58 ||
          margin < -11 ||
          riverMargin(u, v) > -0.57 ||
          plantRoom(u, v) < 1.07 ||
          (u > 32 && u < 72 && v > -21 && v < 4) ||
          u < -790 ||
          u > 590 ||
          v < -1390 ||
          v > 590
        ) {
          last = null
          continue
        }
        const key = Math.floor(u / 53) * 1000 + Math.floor(v / 53)
        if (!groups.has(key)) groups.set(key, { pos: [], uv: [], tri: [] })
        const group = groups.get(key)
        const wobble =
          0.063 * Math.sin(0.9 * u + 0.61 * v) + 0.076 * (rand() - 0.5)
        const height = 0.014 + 0.011 * rand()
        const tuft =
          0.128 + rand() * 0.143 + 0.115 * Math.sin(0.41 * u - 0.74 * v) ** 2
        const point = { u, v, wobble, height, l: l + phase }
        if (last) {
          const { pos, uv, tri } = group
          function cross(q) {
            const k = pos.length / 3
            function vertex(offset, rise, s, t) {
              const a = q.u + nx * offset,
                b = q.v + nz * offset
              pos.push(a, ground(a, b) + rise, b)
              uv.push(s, t)
            }
            // The edge of the earth strip sinks into the terrain at either side.
            const s = q.l * 0.384
            vertex(-0.329 + q.wobble, -0.018, s, 0.49)
            vertex(-0.042 + q.wobble, q.height + 0.012, s, 0.357)
            vertex(0.264 + q.wobble, q.height, s, 0.232)
            vertex(0.798 + q.wobble, -0.031, s, 0.012)
            return k
          }
          const a = last.group === group ? last.start : cross(last)
          const b = cross(point)
          function join(left, right) {
            for (let d = 0; d < 3; d++)
              tri.push(
                left + d,
                right + d,
                left + d + 1,
                left + d + 1,
                right + d,
                right + d + 1,
              )
          }
          // Subdivide only at a sharp bend in the DEM. Otherwise a one-metre
          // span can bridge the crease and leave a gap under the footpath.
          let uneven = false
          for (let d = 1; d <= 2; d++) {
            const j = 3 * (a + d),
              k = 3 * (b + d)
            const y = ground(
              (pos[j] + pos[k]) * 0.5,
              (pos[j + 2] + pos[k + 2]) * 0.5,
            )
            const rise = (height + last.height) * 0.5 + (d === 1 ? 0.012 : 0)
            if (Math.abs((pos[j + 1] + pos[k + 1]) * 0.5 - y - rise) > 0.017)
              uneven = true
          }
          if (uneven) {
            const mid = cross({
              u: (u + last.u) * 0.5,
              v: (v + last.v) * 0.5,
              wobble: (wobble + last.wobble) * 0.5,
              height: (height + last.height) * 0.5,
              l: (last.l + point.l) * 0.5,
            })
            join(a, mid)
            join(mid, b)
          } else join(a, b)
          // Scatter little fans around the crest instead of outlining a plot
          // with two straight rows of weeds. Roots follow both sides of the bank.
          const bunches = 1 + Number(sprout() < 0.43)
          for (let m = 0; m < bunches; m++) {
            const t = sprout(),
              offset = wobble + 0.427 * sprout() - 0.267
            const x0 = u + (last.u - u) * t + nx * offset,
              z0 = v + (last.v - v) * t + nz * offset
            const r0 = sprout() * Math.PI
            const width = 0.379 + sprout() * 0.421
            const h = tuft * (0.52 + sprout() * 0.62)
            fans.sow(x0, z0, width, h, r0)
            for (let arm = 0; arm < 2; arm++) {
              const r = r0 + 1.51 * arm
              const k = pos.length / 3
              const variant = sprout() < 0.5 ? 0 : 0.5
              const lean = (sprout() - 0.5) * 0.084
              for (const side of [-0.5, 0.5]) {
                const x = x0 + side * width * Math.cos(r),
                  z = z0 + side * width * Math.sin(r)
                const y = ground(x, z)
                pos.push(
                  x,
                  y - 0.006,
                  z,
                  x + Math.sin(r) * lean,
                  y + h,
                  z - Math.cos(r) * lean,
                )
                const U = variant + 0.25 + side * 0.49
                uv.push(U, 0.513, U, 0.992)
              }
              tri.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
            }
          }
          point.group = group
          point.start = b
        }
        last = point
      }
    }
  }
  const mat = bankMaterial()
  refreshRushes = wetMargins(mat, fans)
  for (const { pos, uv, tri } of groups.values()) {
    if (!tri.length) continue
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    // Keep world positions at full precision. UVs and unit normals do not
    // require full floats for the little grass blades and the ground strip.
    shape.setAttribute(
      'uv',
      new T.Float16BufferAttribute(uv.map(T.DataUtils.toHalfFloat), 2),
    )
    shape.setIndex(tri)
    shape.computeVertexNormals()
    const normal = Int8Array.from(shape.attributes.normal.array, (v) =>
      Math.round(v * 127),
    )
    shape.setAttribute('normal', new T.Int8BufferAttribute(normal, 3, true))
    shape.computeBoundingSphere()
    const sphere = shape.boundingSphere
    const patch = new T.Mesh(shape, mat)
    patch.receiveShadow = true
    patch.userData.tile = [sphere.center.x, sphere.center.z, 40 + sphere.radius]
    scene.add(patch)
  }
}
export function riceFields() {
  fieldBanks()
  const rows = new Map()
  const template = tuft()
  const base = template.attributes.position
  // OSM records farmland. Individual plots are interpreted as summer rice.
  for (const [, polygon, kind] of osm.fields) {
    if (kind !== 'farmland') continue
    const { bearing, c, s, field, low, high } = paddyRows(polygon)
    for (let v = low + rowInset; v < high - 0.5; v += rowSpacing * 3) {
      const hits = []
      for (let i = 1; i < field.length; i++) {
        const [u, a] = field[i - 1],
          [U, A] = field[i]
        if (a > v !== A > v) hits.push(u + ((v - a) * (U - u)) / (A - a))
      }
      hits.sort((a, b) => a - b)
      for (let j = 0; j < hits.length - 1; j += 2) {
        for (
          let u = hits[j] + 0.77;
          u < hits[j + 1] - 0.689;
          u += 5 * hillSpacing
        ) {
          const x = u * c + v * s,
            z = v * c - u * s
          if (
            x < -790 ||
            x > 590 ||
            z < -1390 ||
            z > 590 ||
            (x > 33 && x < 71 && z > -20 && z < 3)
          )
            continue
          if (roadMargin(x, z) > -0.83 || riverMargin(x, z) > -0.47) continue
          if (plantRoom(x, z) < 1.17) continue
          const k = Math.floor(x / 37) * 1000 + Math.floor(z / 37)
          const mask = riceMask(x, z, c, s)
          if (!mask) continue
          if (!rows.has(k)) rows.set(k, { roots: [], slope: [], masks: [] })
          const row = rows.get(k)
          const turn = bearing
          const y = ground(x, z),
            left = ground(x - 0.5, z),
            right = ground(x + 0.5, z)
          const back = ground(x, z - 0.5),
            front = ground(x, z + 0.5)
          const dx = right - left,
            dz = front - back
          let floor = y
          // A straight strip can overhang a sharp terrace. Check the bottom
          // corners on uneven ground and sink just the affected plant group.
          const bend =
            Math.abs(left + right - 2 * y) + Math.abs(back + front - 2 * y)
          if (Math.abs(dx) + Math.abs(dz) > 0.14 || bend > 0.027) {
            const c = Math.cos(turn),
              s = Math.sin(turn)
            for (let k = 0; k < base.count; k++) {
              if (base.getY(k) > 0) continue
              const a = base.getX(k) * c + base.getZ(k) * s
              const b = base.getZ(k) * c - base.getX(k) * s
              floor = Math.min(
                floor,
                ground(x + a, z + b) - a * dx - b * dz + 0.049,
              )
            }
          }
          row.roots.push(x, floor, z, turn)
          row.slope.push(dx, dz)
          row.masks.push(mask)
        }
      }
    }
  }
  refreshHills = nearRice(rows, time, dewShader)
  planted = rows
  for (const [key, { roots, slope, masks }] of rows) {
    const geo = new T.InstancedBufferGeometry()
    geo.setIndex(template.index)
    for (const [key, value] of Object.entries(template.attributes))
      geo.setAttribute(key, value)
    geo.instanceCount = roots.length / 4
    const hill = new T.InstancedBufferAttribute(new Float32Array(roots), 4)
    geo.setAttribute('hill', hill)
    const planted = new T.InstancedBufferAttribute(new Uint16Array(masks), 1)
    geo.setAttribute('planted', planted)
    // The close blades read these exact same roots and planting masks.
    // Release the three temporary JS arrays as each tile is uploaded.
    rows.set(key, { roots: hill.array, masks: planted.array })
    // Signed normalised slopes resolve a sub-millimetre rise over a strip.
    // Preserve the full range on unusually steep terraces.
    const gentle = slope.every((s) => Math.abs(s) <= 1)
    const tilt = gentle
      ? Int16Array.from(slope, (s) => Math.round(s * 32767))
      : new Float32Array(slope)
    geo.setAttribute('slope', new T.InstancedBufferAttribute(tilt, 2, gentle))
    const sphere = new T.Sphere()
    new T.Box3().setFromBufferAttribute(hill).getBoundingSphere(sphere)
    sphere.radius += 1.34
    geo.boundingSphere = sphere
    const patch = new T.Mesh(geo, riceTufts)
    patch.receiveShadow = true
    // Use the same eye for the main and reflection passes. Drop indices
    // only once the nearest corner has passed the end of its fade.
    patch.onBeforeRender = () => {
      const dx = camera.position.x - sphere.center.x
      const dz = camera.position.z - sphere.center.z
      const nearest = Math.sqrt(dx * dx + dz * dz) - sphere.radius
      geo.setDrawRange(
        0,
        nearest >= outerEnd ? 12 : nearest >= crossEnd ? 24 : 48,
      )
    }
    patch.userData.tile = [
      sphere.center.x,
      sphere.center.z,
      138 + sphere.radius,
    ]
    scene.add(patch)
  }
}
