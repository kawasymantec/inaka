// Summer weather is opt-in. Keep camera-near drops stationary in world
// coordinates while the camera pans and let them fall behind overhangs.
import { T, camera, scene, ground, renderer } from './engine.js'
import { solar } from './vista.js'
import { rainStop, riverMargin, crossing } from './collision.js'
const states = ['晴れ', '夕立', '雨上がり']
let choice = 0
export function weatherLabel() {
  return '空模様　' + weatherName()
}
export function weatherName() {
  return states[choice]
}
export function changeWeather() {
  choice = (choice + 1) % states.length
  return weatherLabel()
}
export const weather = { rain: 0, wet: 0 }
export function clearSky() {
  choice = 0
  weatherTime(4)
}
const toward = (a, b, s) => (a < b ? Math.min(b, a + s) : Math.max(b, a - s))
export function weatherTime(dt) {
  weather.rain = toward(weather.rain, choice === 1 ? 1 : 0, dt * 0.294)
  weather.wet = toward(weather.wet, choice === 0 ? 0 : 1, dt * 0.343)
  solar.showers.value = weather.rain
}
const span = 40,
  grid = 80,
  count = 2280,
  sprays = 575
const base = new T.Vector2(1e5, 1e5)
let rain, splash, uniforms, heights, disturbed, slopes
let seed = 19780324
const random = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
function layer(capacity, vertex, fragment) {
  const geo = new T.InstancedBufferGeometry()
  const plane = new T.PlaneGeometry()
  geo.setAttribute('position', plane.attributes.position)
  geo.setIndex(plane.index)
  const seeds = new T.InstancedBufferAttribute(
    new Float32Array(capacity * 4),
    4,
  )
  for (let j = 0; j < seeds.count; j++)
    seeds.setXYZW(j, random(), random(), random(), random())
  geo.setAttribute('seeds', seeds)
  geo.instanceCount = capacity
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `
      attribute vec4 seeds;
      uniform float now,degree,px,twilight;
      varying float strength;
      varying vec2 sheet;
      ${vertex}
    `,
    fragmentShader: `
      varying float strength;
      varying vec2 sheet;
      uniform float twilight;
      void main(){
        float op=strength;
        ${fragment}
        vec3 glow=mix(vec3(.786,.87,.95),vec3(.44,.381,.344),twilight);
        gl_FragColor=vec4(glow,op);
        #include <colorspace_fragment>
      }
    `,
  })
  const obj = new T.Mesh(geo, mat)
  obj.frustumCulled = false
  obj.layers.set(1)
  obj.renderOrder = 9
  scene.add(obj)
  return obj
}
function prepare() {
  heights = new Float32Array(grid * grid)
  const level = new T.DataTexture(heights, grid, grid, T.RedFormat, T.FloatType)
  level.magFilter = level.minFilter = T.NearestFilter
  uniforms = {
    floorMap: { value: level },
    base: { value: base },
    twilight: solar.twilight,
    now: { value: 0 },
    degree: solar.showers,
    px: { value: 1 },
  }
  rain = layer(
    count,
    `
    uniform sampler2D floorMap;
    uniform vec2 base;
    void main(){
      vec3 velocity=vec3(1.24+.375*sin(now*1.73),-(6.99+seeds.x*2.37),.374);
      vec3 origin=seeds.xyz*vec3(35.,14.4,35.)+velocity*now;
      vec3 p=mod(origin-cameraPosition+vec3(17.5,5.45,17.5),vec3(35.,14.4,35.))
        +cameraPosition-vec3(17.5,5.45,17.5);
      float stop=texture2D(floorMap,(p.xz-base)/${span}.).r;
      sheet=position.xy;
      float range=length(cameraPosition-p);
      float wet=degree*smoothstep(.47,2.4,range)*(1.-smoothstep(10.,17.48,range));
      strength=(.052+seeds.w*.237)*wet*smoothstep(.0,.13,p.y-stop);
      p+=velocity*(.011+.014*seeds.w)*sheet.y;
      vec4 v=viewMatrix*vec4(p,1.);
      float width=(1.14+seeds.z*.83)*max(.00091,-v.z*px);
      v.x+=sheet.x*width;
      gl_Position=projectionMatrix*v;
    }`,
    `
    op*=(1.-smoothstep(.14,.5,abs(sheet.y)))*(1.-smoothstep(.04,.5,abs(sheet.x)));
  `,
  )
  splash = layer(
    sprays,
    `
    attribute vec3 landing;
    attribute vec2 groundSlope;
    void main(){
      float phase=fract(now*(.7+.63*seeds.z)+seeds.x);
      float spread=.021+phase*.231;
      float age=smoothstep(0.,.034,phase)*(1.-smoothstep(.05,.24,phase));
      float dist=length(landing-cameraPosition);
      strength=.452*degree*age*(1.-smoothstep(5.,11.,dist));
      sheet=position.xy;
      vec2 q=sheet*spread;
      vec3 p=landing+vec3(q.x,.011+dot(q,groundSlope),-q.y);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    `
    float r=length(sheet);
    op*=max(1.-smoothstep(.012,.101,abs(r-.325)),.48*(1.-smoothstep(0.,.15,r)));
  `,
  )
  disturbed = new T.InstancedBufferAttribute(new Float32Array(sprays * 3), 3)
  slopes = new T.InstancedBufferAttribute(new Float32Array(sprays * 2), 2)
  splash.geometry.setAttribute('landing', disturbed)
  splash.geometry.setAttribute('groundSlope', slopes)
}
function refresh(x, z) {
  base.set(Math.floor(x) - span * 0.5, Math.floor(z) - span * 0.5)
  for (let j = 0, k = 0; j < grid; j++)
    for (let i = 0; i < grid; i++) {
      const u = base.x + ((i + 0.5) * span) / grid,
        v = base.y + ((j + 0.5) * span) / grid
      heights[k++] = rainStop(u, v, ground(u, v))
    }
  uniforms.floorMap.value.needsUpdate = true
  const seeds = splash.geometry.attributes.seeds
  for (let i = 0; i < sprays; i++) {
    // Tile the same splashes in fixed 24-metre cells across the valley.
    const u = seeds.getX(i) * 24,
      v = seeds.getY(i) * 24
    const X = u + 24 * Math.round((x - u) / 24),
      Z = v + 24 * Math.round((z - v) / 24)
    const y = ground(X, Z)
    const covered =
      rainStop(X, Z, y) > y + 0.1 || (riverMargin(X, Z) > 0 && !crossing(X, Z))
    disturbed.setXYZ(i, X, covered ? y - 100 : y, Z)
    slopes.setXY(
      i,
      (ground(X + 0.084, Z) - y) / 0.084,
      (ground(X, Z - 0.084) - y) / 0.084,
    )
  }
  disturbed.needsUpdate = slopes.needsUpdate = true
}
export function rainfall(t) {
  const wet = weather.rain > 0.006
  if (!rain && !wet) return
  if (!rain) prepare()
  rain.visible = splash.visible = wet
  if (!wet) return
  const { x, z } = camera.position
  if (
    Math.abs(x - base.x - span * 0.5) > 1.3 ||
    Math.abs(z - base.y - span * 0.5) > 1.3
  )
    refresh(x, z)
  uniforms.now.value = t
  uniforms.px.value =
    1.97 / (camera.projectionMatrix.elements[5] * renderer.domElement.height)
}
