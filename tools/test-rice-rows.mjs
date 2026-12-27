// Follow the same planting rows through the change from individual leaves
// to grouped stalks. Leave the simulation clock still to isolate camera travel.
import assert from 'node:assert/strict'
import { playTest } from './game-test.mjs'

const harness = `
 setup(){
   release()
   clearSky()
   save.minute=752
   player.set(60,footLevel(60,-47),-47)
   yaw=hero.g.rotation.y=0
   pitch=.61
   testTick(.35)
   hero.g.visible=false
   renderer.setPixelRatio(1)
   const copy=document.createElement('canvas')
   copy.width=renderer.domElement.width
   copy.height=renderer.domElement.height
   this.ctx=copy.getContext('2d',{willReadFrequently:true})
 },
 scan(z){
   talkShot=cam=>{
     cam.position.set(60,99.44,z)
     cam.rotation.set(-.61,0,0,'YXZ')
   }
   render()
   const ctx=this.ctx,w=ctx.canvas.width,h=ctx.canvas.height
   ctx.drawImage(renderer.domElement,0,0)
   const data=ctx.getImageData(0,0,w,h).data
   // Sample a horizontal section partway up the plants, never the
   // roadside or trees behind the plot. Green leaves and reflected
   // sky have opposite signs in the green-minus-blue channel.
   let total=0, leaves=0, sky=0, sum=0
   const p=new T.Vector3()
   for(let x=57.9;x<62.1;x+=.015)for(let v=-53.2;v< -51.28;v+=.03){
     p.set(x,95.9,v).project(camera)
     const a=Math.floor((.5+p.x*.5)*w), b=Math.floor((.5-p.y*.5)*h)
     if(a<0 || a>=w || b<0 || b>=h)throw Error('rice outside view')
     const k=4*(b*w+a)
     const excess=data[k+1]-data[k+2]
     if(excess>8)leaves++
     if(excess< -1)sky++
     sum+=excess
     total++
   }
   return {z,green:sum/total,leaves:leaves/total,water:sky/total}
 }`
await playTest(
  { name: 'rice-rows', harness, viewport: { width: 516, height: 324 } },
  async ({ page, shot }) => {
    await page.evaluate(() => game.setup())
    const samples = []
    for (const z of [-46, -45, -44, -45, -46]) {
      const s = await page.evaluate((z) => game.scan(z), z)
      console.log('rice rows', s)
      if (samples.length < 3) await shot('rows' + z, false)
      assert.ok(
        s.leaves > 0.5 && s.water > 0.03,
        'missing rice or reflecting water',
      )
      samples.push(s.green)
    }
    assert.ok(
      Math.max(...samples) - Math.min(...samples) < 9,
      'abrupt change in rice coverage',
    )
    assert.ok(
      Math.abs(samples.at(-1) - samples[0]) < 1,
      'different rows on return',
    )
  },
)
