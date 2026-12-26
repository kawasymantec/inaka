// The steep crest to the south is a single stationary relief beyond the
// playable DEM. The distant, rolling hills on other bearings wrap the horizon.
// Coordinates of this scenic reconstruction are approximate.
import * as T from 'three'
const width = 1136,
  height = 430,
  cx = -112,
  cy = 196,
  cz = 844
const relief = new T.PlaneGeometry(width, height, 120, 52)
const points = relief.attributes.position
const bell = (x, w) => Math.exp((-x * x) / (w * w))
for (let i = 0; i < points.count; i++) {
  const x = points.getX(i),
    y = points.getY(i)
  const face = bell(x - 15, 137) + 0.39 * bell(x + 255, 111)
  const rock =
    0.47 * Math.sin(x * 0.077 + y * 0.014) +
    0.26 * Math.cos(0.139 * x - 0.083 * y) +
    0.16 * Math.sin(0.423 * x)
  const rise = 1 - T.MathUtils.smoothstep(y, -44, 159)
  const depth = x * x * 0.00013 - 84 * face - 75 * rise + 16 * rock * face
  const s = 1 + depth / (cz - 143)
  points.setXYZ(i, cx - x * s, 101 + (cy + y - 101) * s, cz + depth)
}
relief.computeVertexNormals()
const ridgeFragment = `
// Only the tree and granite silhouettes belong to this relief. The sky
// behind them is continuous with the valley, including in reflected rays.
float crestEdge(vec2 uv,vec3 raw){
  float span=abs(uv.x-.5)*2.;
  float sky=smoothstep(.329,.684,raw.b)*smoothstep(.11,.348,raw.g)*smoothstep(.421,.603,uv.y);
  return (1.-sky)*(1.-smoothstep(.424,.833,span))*(1.-smoothstep(.835,.944,uv.y))*smoothstep(0.,.11,uv.y);
}
vec3 ridgeLight(vec3 c,vec3 tint,float cameraZ,float uvY,float rain,float sunrise){
  // Keep the nearer granite warm. Humid air in the lower gullies catches
  // the light even when the sheer upper faces stay clear.
  float gully=1.-smoothstep(.42,.795,uvY);
  float gray=dot(c,vec3(.21,.72,.07));
  float exposed=smoothstep(.044,.21,gray)*(1.-smoothstep(.27,.63,gray));
  float green=smoothstep(.009,.09,c.g-.57*c.r-.43*c.b);
  vec3 sunlit=mix(vec3(1.25,1.151,1.025),vec3(1.1,1.127,.965),green);
  c*=mix(vec3(1.),sunlit,exposed*(1.-rain));
  float mist=.047+.28*smoothstep(26.,1400.,103.-cameraZ)+gully*(.043+sunrise*.063);
  c=mix(c,tint*mix(vec3(.46,.619,.747),vec3(.759,.607,.463),sunrise),mist);
  c=mix(c,tint*vec3(.263,.302,.328)+gray*.32,rain);
  return c;
}
`
export function createRidge(texture, panorama) {
  const mat = new T.MeshBasicMaterial({
    map: texture,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    fog: false,
  })
  mat.forceSinglePass = true
  mat.color = panorama.material.color
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.showers = solar.showers
    shader.uniforms.dawn = solar.dawn
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\ngl_Position.z=gl_Position.w*.999985;',
    )
    shader.fragmentShader =
      'uniform float showers,dawn;\n' +
      ridgeFragment +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
    #include <map_fragment>
    diffuseColor.a*=crestEdge(vMapUv,diffuseColor.rgb/max(diffuse,vec3(.04)));
    diffuseColor.rgb=ridgeLight(diffuseColor.rgb,diffuse,cameraPosition.z,vMapUv.y,showers,dawn);
  `,
      )
  }
  const peak = new T.Mesh(relief, mat)
  peak.frustumCulled = false
  peak.renderOrder = -4
  return peak
}
export const reflectCrest =
  ridgeFragment +
  `
uniform sampler2D peakMap;
vec3 crest(vec3 base,vec3 cam,vec3 ray){
 if(ray.z<.011)return base;
 vec3 hit=cam+ray*((${cz}.-cam.z)/ray.z);
 vec2 uv=vec2(.5)+vec2(${cx}.-hit.x,hit.y-${cy}.)/vec2(${width}.,${height}.);
 // Outside the feathered crest the valley is already the final colour.
 // Avoid sampling a constant, clamped UV there. Some WebKit GPU paths
 // return invalid mip values which survive even a zero-weight mix.
 if(abs(uv.x-.5)>=.4165||uv.y<=0.||uv.y>=.944)return base;
 vec3 c=texture2D(peakMap,uv).rgb*uSkyTint;
 return mix(base,ridgeLight(c,uSkyTint,cam.z,uv.y,showers,dawn),crestEdge(uv,c/max(uSkyTint,vec3(.04))));
}`

// The painted lower valley, high haze and the sun share the same direction
// field. In particular, reflections see the same horizon as the main camera.
export const solar = {
  sunRay: { value: new T.Vector3(0.51, 0.82, 0.21).normalize() },
  twilight: { value: 0 },
  dawn: { value: 0 },
  showers: { value: 0 },
  drift: { value: 0 },
}
const valley = `
uniform float showers;
uniform vec3 sunRay;
uniform float twilight;
uniform float dawn;
vec3 valleySky(sampler2D image,vec3 tint,vec3 ray){
  float up=max(ray.y,0.);
  float u=(atan(ray.x,ray.z)-1.474)*.318309886;
  // Secondary ridges continue behind the crest on both sides of the valley.
  float southern=smoothstep(.46,.92,ray.z);
  float v=(92.-11.*southern+(282.-32.*southern)*ray.y/max(.001,length(ray.xz)))/278.;
  vec2 uv=vec2(u,clamp(v,.002,.998));
  // atan wraps by a whole revolution at due north. Keep the tiny angular
  // derivatives there, instead of sampling the coarsest mip along a meridian.
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  dx.x-=2.*round(dx.x*.5);
  dy.x-=2.*round(dy.x*.5);
  vec3 photograph=textureGrad(image,uv,dx,dy).rgb;
  vec3 high=mix(vec3(.038,.161,.420),vec3(.04,.062,.149),twilight);
  vec3 low=mix(vec3(.414,.679,.944),vec3(.583,.233,.183),twilight);
  vec3 blue=mix(high,low,pow(1.-up,2.14));
  vec3 base=mix(photograph,vec3(.4,.565,.7),.074)*tint;
  // Thin atmospheric haze behind the treeline, lit from the west at dusk.
  float sky=smoothstep(.425,.705,v);
  float cosSun=max(0.,dot(ray,sunRay));
  base+=twilight*sky*(.36+.64*cosSun)*vec3(.255,.075,.022);
  base+=dawn*sky*(.19+.81*cosSun)*vec3(.393,.166,.066);
  base+=dawn*(1.-sky)*tint*vec3(.054,.042,.036)*smoothstep(.096,.47,v);
  // Haze at the bottom of the panorama follows the real valley's
  // illumination. A low eastern sun must not leave the remote treeline
  // brighter and more saturated than the fields in front of it.
  float lowerSlope=1.-smoothstep(-.087,.185,ray.y);
  float humid=1.-smoothstep(.00,.236,ray.y);
  float early=dawn*(.47+.53*cosSun);
  float edgeFog=clamp(.41*lowerSlope+.131*humid+.62*early*humid+.31*twilight*humid,0.,.873);
  vec3 hazeColor=mix(vec3(.171,.254,.308),vec3(.297,.241,.177),dawn);
  hazeColor=mix(hazeColor,vec3(.205,.133,.129),twilight);
  base=mix(base*(1.-.32*lowerSlope),hazeColor,edgeFog*(1.-.45*showers));
  vec3 c=mix(base,blue,smoothstep(.782,1.,v));
  float gray=dot(c,vec3(.2126,.7152,.0722));
  vec3 rainSky=mix(vec3(.19,.226,.251),vec3(.272,.324,.355),sky)*tint;
  return mix(c,rainSky+gray*mix(.49,.256,sky),showers);
}
vec3 sunlight(vec3 c,vec3 ray){
  float mu=clamp(dot(ray,sunRay),0.,1.);
  float halo=.11*pow(mu,7.)+.285*pow(mu,120.)+.62*pow(mu,1240.);
  float disc=smoothstep(.999935,.999972,mu);
  float clear=smoothstep(.195,.36,ray.y)*(1.-showers);
  return c+(halo+disc*1.92)*clear*mix(vec3(1.,.898,.751),vec3(1.,.512,.246),max(twilight,dawn));
}
`
// Only the upper sky needs the high-altitude wisps. Sample a continuous
// plane above the viewer to avoid poles and seams on a cylindrical texture.
const cirrus = `
uniform float drift;
float randomCell(vec2 uv){
  vec3 a=fract(uv.xyx*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float field(vec2 p){
  vec2 cell=floor(p),v=fract(p);
  v=v*v*(3.-2.*v);
  return mix(mix(randomCell(cell),randomCell(cell+vec2(1.,0.)),v.x),
             mix(randomCell(cell+vec2(0.,1.)),randomCell(cell+1.),v.x),v.y);
}
vec3 highCloud(vec3 c,vec3 ray) {
  if(ray.y<.14||ray.y<.38&&showers<.001)return c;
  vec2 p=ray.xz/ray.y*vec2(1.82,4.9)+vec2(6.13+drift,1.417);
  mat2 bend=mat2(1.8,1.3,-1.22,1.74);
  float n=.53*field(p);p=bend*p+n;
  n+=.27*field(p);p=bend*p-n;
  n+=.14*field(p);p=bend*p;
  n+=.06*field(p);
  float clouds=smoothstep(.47,.793,n)*smoothstep(.38,.6,ray.y);
  float thunderhead=smoothstep(.14,.32,ray.y)*showers;
  vec3 light=mix(c,mix(vec3(.89,.933,1.),vec3(.61,.341,.292),twilight),clouds*.39);
  return mix(light,c*mix(1.117,.48,smoothstep(.2,.82,n)),thunderhead);
}
`
export const reflectedValley = valley
export function summerSky(map) {
  const mat = new T.MeshBasicMaterial({
    map,
    side: T.BackSide,
    fog: false,
    depthWrite: false,
  })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, solar)
    shader.vertexShader =
      'varying vec3 atmosphere;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\natmosphere=position;',
      )
    shader.fragmentShader =
      'varying vec3 atmosphere;\n' +
      valley +
      cirrus +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec3 ray=normalize(atmosphere);
      diffuseColor.rgb=sunlight(highCloud(valleySky(map,diffuse,ray),ray),ray);
    `,
      )
  }
  // Opaque depth testing lets buildings and nearby trees mask expensive
  // samples. The distant rock face blends over the sky in the next pass.
  const obj = new T.Mesh(new T.SphereGeometry(400, 36, 24), mat)
  obj.renderOrder = 30000
  return obj
}
