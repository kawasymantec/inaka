// Track the actual pixels, including the mirror pass, lighting and finish.
// Sample only the channel interior so a moving bank never counts as a flash.
import assert from 'node:assert/strict'
import { playTest } from './game-test.mjs'

const walks = [
  {
    name: 'stone wall',
    eye: [39.309, 115.837, 259.924],
    yaw: 2.930498,
    pitch: 0.47,
    regions: [
      [29, 102, 32, 24],
      [81, 75, 40, 19],
      [144, 46, 33, 16],
      [15, 126, 28, 27],
    ],
  },
  {
    name: 'bend',
    eye: [30.47, 117.87, 271.78],
    yaw: -1.083203,
    pitch: 0.41,
    regions: [
      [285, 161, 32, 17],
      [224, 117, 57, 13],
      [331, 175, 49, 20],
      [263, 143, 44, 17],
    ],
  },
]
function transform(code, id) {
  if (!id.endsWith('/reflections.js')) return
  return (
    code +
    `
    window.reflectionInfo = () => ({
      river: previousPlane === river && uniforms.uKind.value === 2,
      level: -uniforms.uPlane.value.w,
      weight: uniforms.uStreamWeight.value,
      captured: lastCapture
    })`
  )
}
const harness = `
  setup() {
    release()
    clearSky()
    save.minute=733.2
    renderer.setPixelRatio(.79)
    const copy=document.createElement('canvas')
    copy.width=renderer.domElement.width
    copy.height=renderer.domElement.height
    this.ctx=copy.getContext('2d',{willReadFrequently:true})
    const tiles=waterLayer.children.filter(o=>o.geometry?.attributes.flow)
    const paired=tiles.filter(o=>scene.children.some(g=>g.userData.tile===o.userData.tile))
    return {width:copy.width,height:copy.height,tiles:tiles.length,paired:paired.length}
  },
  view({eye:[x,y,z],yaw:a,pitch:b},d) {
    const X=x-d*Math.sin(a), Z=z-d*Math.cos(a)
    player.set(X,ground(X,Z),Z)
    hero.g.visible=false
    camera.position.set(X,y,Z)
    camera.rotation.set(-b,a,0,'YXZ')
    camera.updateMatrixWorld()
  },
  sample(path,d,dt) {
    t+=dt
    talkShot=()=>this.view(path,d)
    render()
    this.ctx.drawImage(renderer.domElement,0,0)
    const rgb=[0,0,0]
    let n=0
    for(const rect of path.regions) {
      const {data}=this.ctx.getImageData(...rect)
      for(let i=0;i<data.length;i+=4) {
        for(let k=0;k<3;k++)rgb[k]+=data[i+k]
        n++
      }
    }
    return {...reflectionInfo(),rgb:rgb.map(v=>v/n)}
  },
  sweep(path,distances,resize=false) {
    // Exercise capture scheduling at 60 Hz without redrawing the whole
    // village hundreds of times. The same camera and map queries are used.
    const draw=renderer.render, fov=camera.fov, aspect=camera.aspect
    renderer.render=()=>{}
    try {
      return distances.map((d,i)=>{
        if(resize){
          if(i===2)camera.aspect=1/aspect
          if(i===3)camera.fov=fov*.5
          camera.updateProjectionMatrix()
        }
        this.view(path,d)
        t+=i===0?1:1/60
        reflections(player,t,night,hero.g,car,waterLayer,resize && i===4)
        return reflectionInfo()
      })
    } finally {
      renderer.render=draw
      camera.fov=fov
      camera.aspect=aspect
      camera.updateProjectionMatrix()
    }
  },
`
const jump = (values) =>
  Math.max(...values.slice(1).map((v, i) => Math.abs(v - values[i])))
await playTest(
  {
    name: 'reflections',
    harness,
    transform,
    touch: true,
    viewport: { width: 506, height: 328 },
  },
  async ({ page }) => {
    const { width, height, paired, tiles } = await page.evaluate(() =>
      game.setup(),
    )
    assert.deepEqual([width, height], [399, 259])
    assert.ok(
      tiles > 0 && paired === tiles,
      'water must disappear with its banks',
    )
    for (const path of walks) {
      const frames = []
      for (const d of [-0.16, -0.09, -0.02, 0.05, 0.12]) {
        frames.push(
          await page.evaluate(
            ([path, d, dt]) => game.sample(path, d, dt),
            [path, d, frames.length ? 0.05 : 1],
          ),
        )
      }
      assert.ok(
        frames.every((f) => f.river && f.weight > 0.95 && f.rgb[1] > 40),
      )
      const delta = Math.max(
        ...[0, 1, 2].map((k) => jump(frames.map((f) => f.rgb[k]))),
      )
      const level = jump(frames.map((f) => f.level))
      console.log(
        path.name,
        'peak change',
        level.toFixed(3),
        'm,',
        delta.toFixed(2),
        '/ 255',
      )
      assert.ok(
        delta < 5 && level < 0.05,
        'water switched abruptly on ' + path.name,
      )
    }
    const sweep = (path, distances, resize = false) =>
      page.evaluate((args) => game.sweep(...args), [path, distances, resize])
    // Cross a channel boundary, then stop while still looking at the water.
    const curve = await sweep(walks[0], [
      ...Array.from({ length: 81 }, (_, i) => i * 0.025),
      ...Array(30).fill(2),
    ])
    assert.ok(curve.every((f) => f.river))
    assert.ok(
      jump(curve.map((f) => f.level)) < 0.06,
      'abrupt mirror movement at a bend',
    )
    const entry = {
      eye: [11.475, 126.993, 237.009],
      yaw: -1.910089,
      pitch: 0.344,
    }
    const steps = Array.from({ length: 121 }, (_, i) => -3 + i * 0.05)
    const weights = (await sweep(entry, [...steps, ...steps.reverse()])).map(
      (f) => f.weight,
    )
    assert.equal(weights[0], 0)
    assert.ok(Math.max(...weights) > 0.95)
    assert.equal(weights.at(-1), 0)
    assert.ok(jump(weights) < 0.09, 'mirror should fade at both ends')
    const lens = await sweep(walks[0], [0, 0, 0, 0, 0], true)
    assert.equal(
      lens[0].captured,
      lens[1].captured,
      'stationary camera reuses the mirror',
    )
    for (const i of [2, 3, 4])
      assert.ok(
        lens[i].captured > lens[i - 1].captured,
        'stale reflection after changing the view',
      )
    console.log(tiles, 'stream tiles, 60 Hz bend and mirror transitions passed')
  },
)
