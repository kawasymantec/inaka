import * as T from 'three'

// Microscopic rolling marks, scratches and oxide patches. One tile in linear
// space, shared by both finishes. It stays fixed to the individual moving parts.
let grain
function rolledSteel() {
  if (grain) return grain
  const w = 512,
    data = new Uint8Array(w * w * 4)
  let seed = 593
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const tile = (n) => Float32Array.from({ length: n * n }, rand)
  const mottles = tile(32),
    cloudy = tile(8)
  function noise(arr, n, x, y) {
    const u = (x * n) / w,
      v = (y * n) / w,
      i = Math.floor(u),
      j = Math.floor(v)
    const next = (i + 1) % n,
      a = ((j + 1) % n) * n,
      b = j * n
    return (
      ((1 - u + i) * arr[b + i] + (u - i) * arr[b + next]) * (1 - v + j) +
      ((1 - u + i) * arr[a + i] + (u - i) * arr[a + next]) * (v - j)
    )
  }
  for (let y = 0; y < w; y++) {
    const brush = rand()
    let stroke = rand()
    for (let x = 0; x < w; x++) {
      if (rand() < 0.025) stroke = rand()
      const i = (x + y * w) * 4
      data[i] =
        255 * (0.55 * noise(mottles, 32, x, y) + 0.45 * noise(cloudy, 8, x, y))
      data[i + 1] = 255 * (0.34 * stroke + 0.42 * brush + 0.24 * rand())
      data[i + 2] = 255 * rand()
      data[i + 3] = 0
    }
  }
  for (let i = 0; i < 2200; i++) {
    const x = rand() * w,
      y = rand() * w,
      a = rand() * Math.PI
    const l = 3 + Math.pow(rand(), 4) * 38
    const value = 41 + rand() * 200
    for (let j = 0; j < l; j++) {
      const pos =
        (Math.floor(x + Math.cos(a) * j) % w) +
        w * (Math.floor(y + Math.sin(a) * j) % w)
      data[pos * 4 + 3] = value * Math.sin((j * Math.PI) / l)
    }
  }
  grain = new T.DataTexture(data, w, w)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.magFilter = T.LinearFilter
  grain.minFilter = T.LinearMipmapLinearFilter
  grain.generateMipmaps = true
  grain.needsUpdate = true
  return grain
}

// Reflections of the two banks of gantry lights, service rails and skylights.
// Direction is evaluated in world space so the reflections track moving panels
// without six additional scene renders for a real-time cube map on phones.
const lightField = `
uniform sampler2D hjSteel;
uniform float hjOutside;
uniform float hjHall;
varying vec2 machining;
varying vec3 roomPoint;
float strip(float distanceToAxis, float size){
  float d=abs(distanceToAxis)/size;
  return 1./(1.+d*d);
}
vec3 workshop(vec3 r, vec3 p, float gloss){
 float e = max(.12, abs(r.y));
 vec2 ceiling=(p.xz+r.xz/e*max(1.,13.6-p.y));
 float rack=strip(abs(ceiling.x)-2.54,.61*gloss);
 float run=strip(mod(ceiling.y+7.25,3.528)-1.764,.139*gloss);
 float roof=smoothstep(.12,.66,r.y);
 float edge=strip(abs(r.x)-.68,.063*gloss);
 float bar=strip(r.y-.56,.024*gloss)*smoothstep(.24,.66,abs(r.x));
 float gold=strip(r.y+.12-.073*abs(r.x),.034*gloss);
 float mullion=strip(abs(r.x)-.345,.047*gloss);
 vec3 arc=vec3(.65,.84,1.)*(.035+.12*max(0.,r.y)+2.7*roof*run*rack+bar*1.3+edge*roof*.45);
 arc+=vec3(1.,.51,.15)*(.076+gold*.91+.94*mullion*strip(r.y-.04,.31));
 arc+=vec3(.65,.8,1.)*1.45*strip(r.y-.87,.036*gloss)*strip(r.x,.34);
 vec3 sky=mix(vec3(.041,.027,.022),mix(vec3(.99,.58,.28),vec3(.26,.48,.83),smoothstep(.09,.51,r.y)),smoothstep(-.14,.11,r.y));
 sky+=vec3(1.,.49,.18)*6.3*pow(max(0.,dot(r,normalize(vec3(-.207,.214,-.97)))),68.);
 return mix(arc*hjHall,sky,hjOutside);
}
`
const lighting = `
 vec4 brushed=texture2D(hjSteel,machining);
 vec3 Vhj=normalize(vViewPosition);
 vec3 roomNormal=inverseTransformDirection(normal,viewMatrix);
 vec3 roomDir=inverseTransformDirection(-Vhj,viewMatrix);
 float rimHJ=1.-max(0.,dot(Vhj,normal));
 vec3 d=reflect(roomDir,roomNormal);
 float oxide=brushed.r-.5;
 float lines=brushed.g-.5;
 float grit=brushed.b-.5;
 float scratch=brushed.a;
#ifdef HJ_GLAZE
 // Transparent, fairly sharp dielectric glaze over a diffuse porcelain body.
 vec3 sky=workshop(normalize(d+(.009*grit+.012*oxide)),roomPoint,1.);
 float rimF=.146+.64*pow(rimHJ,4.);
 outgoingLight=outgoingLight*(.84+.084*oxide+.042*grit-.18*scratch);
 outgoingLight+=sky*rimF+vec3(.091,.082,.078)*pow(rimHJ,3.)+vec3(.075*scratch);
#else
 float albedo=dot(diffuseColor.rgb,vec3(.32,.51,.17));
 float conduct=smoothstep(.007,.115,albedo);
 vec3 gleam=workshop(normalize(d+vec3(.009*grit,.047*lines+.018*oxide,.012*grit)),roomPoint,1.88-1.06*conduct);
 vec3 tint=clamp(sqrt(diffuseColor.rgb)*1.5,vec3(.1),vec3(1.));
 vec3 streaks=vec3(.63*lines+.31*oxide+.25*grit+scratch*.47);
 outgoingLight*=max(vec3(.35),vec3(.705)+streaks);
 outgoingLight+=gleam*(.045+.39*conduct+.24*rimHJ)*(.82+streaks)*tint;
 outgoingLight+=vec3(.11,.094,.075)*scratch*(.17+conduct)+vec3(.037,.048,.068)*pow(rimHJ,3.)*conduct;
#endif
`

export function finish(mat, glaze = false, scale = 1) {
  const outdoor = { value: 0 }
  mat.userData.exterior = outdoor
  mat.userData.hallLight = { value: 1 }
  mat.customProgramCacheKey = () => 'hakuji-machine-' + glaze + '-' + scale
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.hjSteel = { value: rolledSteel() }
    shader.uniforms.hjOutside = outdoor
    shader.uniforms.hjHall = mat.userData.hallLight
    shader.vertexShader =
      'varying vec2 machining; varying vec3 roomPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 roomPoint=(modelMatrix*vec4(position,1.)).xyz;
 vec3 brushAxis=abs(normal);
 vec2 brushUV=brushAxis.y>.65?position.xz:brushAxis.x>.66?position.zy:position.xy;
 machining=brushUV*` +
          scale.toFixed(3) +
          ';',
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\n' +
          (glaze ? '#define HJ_GLAZE\n' : '') +
          lightField,
      )
      .replace(
        '#include <opaque_fragment>',
        lighting + '\n#include <opaque_fragment>',
      )
  }
  return mat
}
export function openSky(root, value = 1) {
  root.traverse((o) => {
    const uniform = o.material?.userData?.exterior
    if (uniform) uniform.value = value
  })
}
