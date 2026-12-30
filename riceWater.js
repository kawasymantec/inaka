// A shallow bed, a horizontal free surface and the reflected scene are
// distinct. The same sun and weather drive the water, plants and village.
import { T } from './engine.js'
import { groundLighting } from './groundShade.js'
import { bindReflection } from './reflections.js'
import {
  irrigate,
  paddyRadius,
  paddyHorizon,
  rowSpacing,
} from './irrigation.js'
import { bindWakes } from './ripples.js'
const flooded = `
uniform float uTime;
uniform sampler2D mudGrain,farRice;
uniform float riceRepeat;
varying vec3 lines;
vec3 paddySurface(vec3 view,float light){
  vec3 eye=normalize((vec4(view,0.)*viewMatrix).xyz);
  vec3 at=cameraPosition-eye*length(view);
  vec2 p=at.xz;
  float t=uTime;
  float range=length(view);
  // At grazing angles a pixel covers many little wave crests. Subdue
  // the fastest ripples and integrate the solar disk across that footprint.
  float cell=max(length(dFdx(p)),length(dFdy(p)));
  float broad=smoothstep(.047,.52,cell);
  vec3 rings=vec3(0.);
  if(showerRate>.001)rings=rainRings(p,t)*showerRate;
  // Several short wind waves, damped by the stems. Ripples catch the
  // disk of the sun as the half-vector sweeps through a wave slope.
  float gust=sin(dot(p,vec2(.538,.284))-t*1.86+.79*sin(p.y*.71-t*.694));
  float a=dot(p,vec2(25.7,7.49))-3.1*t+.81*gust;
  float b=dot(p,vec2(16.3,-18.61))-2.34*t;
  float c=dot(p,vec2(-12.95,37.1))+4.17*t+1.27*sin(b*.37);
  float d=dot(p,vec2(68.32,22.61))-6.17*t+.76*sin(c);
  vec2 slope=vec2(.89,.24)*sin(a)+vec2(.461,-.511)*sin(b)
             +vec2(-.129,.526)*sin(c)+vec2(.412,.124)*sin(d);
  slope*=(.037+.019*gust)*(1.-.63*broad);
  slope+=.11*rings.xy;
  vec3 wake=ripples(p,t,vec2(0.));
  slope+=wake.xy;
  float foam=wake.z;
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 ray=reflect(-eye,n);
  vec3 image=reflected(at,ray,2.,slope*.121);
  float tilt=clamp(dot(eye,n),0.,1.);
  float edge=pow(1.-tilt,3.);
  // Fine alluvium and a film of duckweed remain visible between clumps.
  vec3 grain=texture2D(mudGrain,p*.481-ray.xz*.026).rgb;
  float flecks=texture2D(mudGrain,p.yx*.249).g;
  vec3 silt=(vec3(.021,.022,.012)+grain*vec3(.219,.193,.144))*(.8+.41*light);
  silt=mix(silt,vec3(.139,.182,.026),.46*smoothstep(.174,.34,flecks));
  float reflectivity=.237+.618*edge;
  vec3 color=mix(silt*mix(vec3(.55,.67,.724),vec3(1.),uSkyTint),
                 image*vec3(.852,.929,.942),reflectivity);
  float spec=max(0.,dot(n,normalize(sunRay+eye)));
  float trace=pow(spec,79.)*.374+pow(spec,704.)*1.89+pow(spec,4190.)*6.24;
  trace=mix(trace,.576*pow(spec,48.)+.963*pow(spec,187.),broad);
  vec3 glitter=mix(vec3(1.,.931,.719),vec3(1.,.616,.287),max(twilight,dawn));
  float lateSun=smoothstep(.36,.87,twilight);
  glitter=mix(glitter,vec3(1.,.481,.167),lateSun);
  float solarPower=(1.-showers)*(1.-smoothstep(.844,1.,twilight))*(1.+lateSun*1.49);
  // In low sun the irradiance on horizontal mud is small, but the
  // reflection can still be very bright. Retain attenuation from shadows.
  float sunlit=clamp(light/max(.085,sunRay.y*1.264*(1.-.747*twilight)),0.,1.);
  color+=glitter*trace*solarPower*sunlit;
  color+=vec3(.34,.396,.417)*(rings.z+foam*.46);
  // Distant water shares space with rice leaves narrower than a pixel.
  // Preserve the crop's coverage while letting fragments of sky and sun
  // glimmer between the rows. Analytically filter the row frequency to
  // avoid marching stripes when the camera moves along a far ridge.
  float farBed=smoothstep(38.,96.,range);
  float phase=(dot(p,lines.xy)-lines.z)/${rowSpacing};
  float bandwidth=fwidth(phase);
  float furrow=cos(6.2831853*phase-.43*gust)*(1.-smoothstep(.25,.99,bandwidth));
  float along=1.-abs(dot(normalize(eye.xz+vec2(.0001)),lines.xy));
  float gaps=clamp(.236+.257*tilt+.058*along+.059*gust-.28*furrow,.061,.76);
  vec2 basis=vec2(dot(p,lines.xy),dot(p,vec2(lines.y,-lines.x)));
  vec3 crop=texture2D(farRice,basis/riceRepeat).rgb*vec3(.862,1.14,.86);
  crop*=(.924+.081*gust+.073*furrow)*mix(vec3(.44,.53,.54),vec3(1.),uSkyTint);
  crop*=.636+.425*clamp(light,0.,1.);
  return mix(color,mix(crop,color,gaps),farBed);
}
`
export function fillPaddies(
  parent,
  lots,
  trees,
  grain,
  farRice,
  riceRepeat,
  weatherInputs,
) {
  const { tiles } = irrigate(lots, trees)
  // Blend the last 36 m into the underlying crop. A whole 32 m square
  // must never switch off at once when the viewer drives down the valley.
  const water = new T.MeshLambertMaterial({ transparent: true })
  water.onBeforeCompile = (shader) => {
    bindReflection(shader)
    groundLighting(shader)
    weatherInputs(shader)
    shader.uniforms.mudGrain = { value: grain }
    shader.uniforms.farRice = { value: farRice }
    shader.uniforms.riceRepeat = { value: riceRepeat }
    shader.vertexShader =
      'attribute vec3 axis;varying vec3 lines;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlines=axis;',
      )
    bindWakes(shader)
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', flooded + '\nvoid main() {')
      .replace(
        '#include <opaque_fragment>',
        `
      outgoingLight=paddySurface(vViewPosition,reflectedLight.directDiffuse.g*2.56);
      diffuseColor.a=1.-smoothstep(${paddyHorizon - 36}.,${paddyHorizon}.,length(vViewPosition));
      if(diffuseColor.a<=0.)discard;
      #include <opaque_fragment>`,
      )
  }
  for (const tile of tiles.values()) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(tile.points, 3))
    geo.setAttribute('axis', new T.Float32BufferAttribute(tile.axes, 3))
    const normals = new Int8Array(tile.points.length)
    for (let i = 1; i < tile.points.length; i += 3) normals[i] = 127
    geo.setAttribute('normal', new T.Int8BufferAttribute(normals, 3, true))
    geo.setIndex(tile.faces)
    const sheet = new T.Mesh(geo, water)
    sheet.receiveShadow = true
    sheet.renderOrder = -1
    sheet.userData.tile = [tile.x, tile.z, paddyRadius(32)]
    sheet.userData.paddy = true
    parent.add(sheet)
  }
}
