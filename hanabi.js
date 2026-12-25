// A summer firework show in a single draw call. The sparks share the launch
// point and burst time of each shell. Drag slows the outward motion while
// gravity pulls the fading willow tips below the burst.
import { T, scene, renderer, camera, ground } from './engine.js'
import { hit } from './sound.js'

const plan = [
  [1.04, -14, 33, 11, 0],
  [1.58, 14, 37, 9, 1],
  [2.97, 3, 29, 9, 2],
  [4.27, 20, 35, 11, 0],
  [4.94, -18, 38, 11, 3],
  [6.38, -6, 34, 12, 2],
  [7.54, 14, 35, 10, 1],
  [9.16, -7, 39, 13, 0],
  [10.27, 24, 30, 8, 3],
  [10.73, -22, 32, 8, 1],
  [11.46, 1, 38, 13, 2],
  [11.94, -14, 37, 10, 0],
  [12.14, 17, 36, 11, 0],
]
const tones = [0xffbe62, 0xf67f86, 0xffefd0, 0x8bbaff].map(
  (c) => new T.Color(c),
)
const clock = { value: 0 },
  pixels = { value: 1 }
let show, cue
function prepare() {
  const geo = new T.BufferGeometry()
  const pos = [],
    vectors = [],
    colors = [],
    details = []
  let seed = 713
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (let j = 0; j < plan.length; j++) {
    const [time, x, y, r, tint] = plan[j]
    const start = [
      52 + x * 1.374,
      ground(52, -2) + y + 10.2,
      -95 - random() * 9,
    ]
    const particle = (vel, color, delay, burn, tail, energy) => {
      pos.push(...start)
      vectors.push(...vel)
      colors.push(...color)
      details.push(time + delay, burn, tail, energy)
    }
    // A faint climbing fuse with a short trail.
    for (let i = 0; i < 34; i++)
      particle([0, y, 0], tones[0], i * 0.009, 1, -i - 1, 2.1 / (1 + i * 0.21))
    const count = tint === 0 ? 157 : 128
    for (let i = 0; i < count; i++) {
      const azimuth = i * 2.39996 + random() * 0.069
      const u = 1 - (2 * (i + 0.5)) / count,
        v = Math.sqrt(1 - u * u)
      const speed = r * (1.812 + 0.23 * random()) * (i % 6 === 1 ? 0.54 : 1)
      const dir = [
        v * Math.cos(azimuth) * speed,
        u * speed,
        v * Math.sin(azimuth) * speed,
      ]
      const color = tones[i % 6 === 1 ? 2 : tint]
      const duration = (tint === 0 ? 1.48 : 1.14) + 0.77 * random()
      const shine = 0.79 + 0.65 * random()
      const trail = tint === 0 ? 14 : 9
      for (let k = 0; k < trail; k++)
        particle(dir, color, k * 0.018, duration, k / trail, shine)
    }
  }
  for (const [k, a, n] of [
    ['position', pos, 3],
    ['velocity', vectors, 3],
    ['tone', colors, 3],
    ['timing', details, 4],
  ])
    geo.setAttribute(k, new T.Float32BufferAttribute(a, n))
  const mat = new T.ShaderMaterial({
    uniforms: { clock, pixels },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
     attribute vec3 velocity,tone;
     attribute vec4 timing;
     uniform float clock,pixels;
     varying vec4 spark;
     void main(){
       vec3 p=position;
       float age=clock-timing.x;
       float tail=timing.z;
       float energy=timing.w;
       if(tail<0.){
         float rise=clamp(1.+age,0.,1.);
         p.y-=velocity.y*(1.-rise)*(.65+.35*(1.-rise));
         p.x+=sin(9.*rise)*.106;
         energy*=step(-1.,age)*(1.-smoothstep(-.07,.02,age));
       }else{
         float elapsed=clamp(age,0.,timing.y);
         float duration=1.-smoothstep(.35,timing.y,elapsed);
         p+=velocity*(1.-exp(-1.46*elapsed))/1.46;
         p.y-=elapsed*elapsed*2.43;
         p.x+=elapsed*elapsed*.65;
         float twinkle=.87+.13*sin(velocity.x*4.+age*28.);
         energy*=step(0.,age)*duration*twinkle*(1.-tail)*(tail<.01?1.:.29);
       }
       vec4 view=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*view;
       gl_PointSize=clamp(pixels*mix(.368,.713,min(1.,energy))/max(.1,-view.z),1.7,12.);
       spark=vec4(tone,energy);
       if(energy<.004)gl_Position=vec4(-2.,-2.,0.,1.);
     }`,
    fragmentShader: `
     varying vec4 spark;
     void main(){
       float r=length(gl_PointCoord-.5);
       float glow=.32*(1.-smoothstep(.03,.5,r))+.85*(1.-smoothstep(.04,.245,r));
       gl_FragColor=vec4(spark.rgb*1.7,glow*spark.a);
       #include <colorspace_fragment>
     }`,
  })
  show = new T.Points(geo, mat)
  show.frustumCulled = false
  show.layers.set(1)
  show.renderOrder = 12
  scene.add(show)
}
export function launch() {
  if (!show) prepare()
  clock.value = 0
  cue = 0
  show.visible = true
}
export function followFireworks(dt, p) {
  if (!show?.visible) return
  const t = (clock.value += dt)
  pixels.value =
    renderer.domElement.height * camera.projectionMatrix.elements[5] * 0.5
  while (cue < plan.length && t > plan[cue][0] + 0.275) {
    const distance = Math.hypot(p.x - 52, p.z + 95)
    const strength = Math.min(1, 107 / Math.max(8, distance))
    hit(168, 0.98, 0.93 * strength)
    hit(856, 0.18, 0.17 * strength)
    cue++
  }
  if (t > 14.7) show.visible = false
}
