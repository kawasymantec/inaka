// Follow the same patches of glass in world space as the truck approaches
// and as Haru looks across the fields from her stationary bicycle.
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { playTest } from './game-test.mjs'
const paths = [
  { name: 'bend', x: -81.97, z: -244.24, a: -2.485, tilt: -0.075, m: 1147 },
  { name: 'turn', x: -56.25, z: -214.62, a: -2.387, tilt: -0.058, m: 1147 },
  { name: 'day', x: -78.26, z: -239.45, a: -2.484, tilt: -0.075, m: 770 },
  { name: 'paddy', x: -208, z: -386.18, a: 1.3394, tilt: 0.087, m: 594 },
]
function transform(s, id) {
  if (id.endsWith('/pedal.js'))
    return s.replace(
      '    get riding() {',
      `
    onBridge(x,z,a){
      riding=true;changing=null;speed=0
      bike.position.set(x,ground(x,z),z)
      bike.rotation.y=a
      model.ride(.015,0,0,0,false,false,false)
      locate()
    },
    get riding() {`,
    )
  if (!id.endsWith('/houses.js')) return
  return s.replace(
    'elevation(g, screen, x, y, paneZ, w, h)',
    `
 const pane=elevation(g, screen, x, y, paneZ, w, h)
 pane.updateWorldMatrix(true,false)
 const pos=new T.Vector3().setFromMatrixPosition(pane.matrixWorld)
 // The two street-facing houses before the bridge. Farther rows of
 // windows project behind a roof and probes of those would sample tiles.
 if(pos.x>-43&&pos.x<-14&&pos.z>-183&&pos.z<-174.6){
   (window.roadPanes??=[]).push(pane.matrixWorld.clone())
 }
 // Only the farmhouse facing the east end of the bridge (OSM 1219538167).
 if(pos.x>-324&&pos.x<-301&&pos.z>-426&&pos.z<-406){
   (window.paddyPanes??=[]).push(pane.matrixWorld.clone())
 }`,
  )
}
const harness = `
 launch({name,x,z,a,tilt,m}){
   release()
   clearSky()
   driving=name!=='paddy'
   this.panes=driving?window.roadPanes:window.paddyPanes
   save.minute=m;save.step=6;hero.g.visible=!driving
   yaw=a;pitch=tilt
   if(driving){
     car.position.set(x,ground(x,z),z)
     car.rotation.y=a
     armLength=6.42;speed=8
     car.rig.ground()
     interact();hud();testTick(.025)
   }else{
     speed=0
     bicycle.onBridge(x,z,a)
     lookTime=100;armLength=4.58;bikeView=1
     testTick(.1);interact();hud();frameCamera()
     renderer.setPixelRatio(1.1)
   }
   const copy=document.createElement('canvas')
   copy.width=renderer.domElement.width
   copy.height=renderer.domElement.height
   this.ctx=copy.getContext('2d',{willReadFrequently:true})
   lighting()
   return this.panes.length
 },
 frame(index,shot) {
   // Three still frames, then pan by just over a pixel at a time.
   if(driving)keys.add('KeyW')
   else yaw=bicycle.yaw+Math.max(0,index-2)*.00165
   testTick(index===0?0:driving?.033:.032)
   keys.delete('KeyW')
   render()
   const {ctx}=this,{width:w,height:h}=ctx.canvas
   ctx.drawImage(renderer.domElement,0,0)
   const raw=ctx.getImageData(0,0,w,h).data
   const at=(m,u,v)=>new T.Vector3(u,v,0).applyMatrix4(m).project(camera).applyMatrix4(new T.Matrix4().makeScale(w/2,-h/2,1)).add(new T.Vector3(w/2,h/2,0))
   const values={}
   this.panes.forEach((m,i)=>{
     const n=new T.Vector3(0,0,1).transformDirection(m)
     const q=new T.Vector3().setFromMatrixPosition(m)
     const view=camera.position.clone().sub(q)
     if(view.normalize().dot(n)<.48)return
     const c=at(m,0,0)
     if (c.x<15||c.x>w-15||c.y<15||c.y>h*.5||c.z>=1)return
     const dx=at(m,.5,0).distanceTo(at(m,-.5,0)),dy=at(m,0,.5).distanceTo(at(m,0,-.5))
     if(dx<(driving?9:3)||dy<5)return
     for(const s of [-1,1]){
       let value=0,count=0
       for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
          const p=at(m,s*(.24+j*.034),k*(driving?.064:.066))
          const a=(Math.floor(p.y)*w+Math.floor(p.x))*4
          value+=raw[a]
          count++
       }
       values[i+'_'+s]=[+((value/count).toFixed(2)),+c.x.toFixed(2),+c.y.toFixed(2),q.toArray().map(n=>+n.toFixed(2))]
     }
   })
   return {values,speed:driving?speed:bicycle.speed,riding:bicycle.riding,eye:camera.position.toArray(),jpg:shot?ctx.canvas.toDataURL('image/jpeg',.969):null}
 }
`
const prefix = process.env.SHOTS
const n = Number(process.env.FRAMES || 11)
await playTest(
  {
    name: 'window-' + (process.env.KEY || 'drive'),
    harness,
    transform,
    viewport: { width: 390, height: 701 },
    touch: true,
  },
  async ({ page, shot }) => {
    const results = []
    for (const path of paths) {
      if (process.env.ONLY && !process.env.ONLY.split(',').includes(path.name))
        continue
      const paddy = path.name === 'paddy'
      if (paddy) {
        await page.setViewportSize({ width: 390, height: 695 })
        await page.waitForFunction(
          () => document.querySelector('body>canvas').clientHeight === 695,
        )
      }
      const count = await page.evaluate((p) => game.launch(p), path)
      assert.ok(count >= 10)
      const series = []
      for (let j = 0; j < n; j++) {
        const { jpg, ...f } = await page.evaluate(
          ([index, save]) => game.frame(index, save),
          [j, !!prefix],
        )
        if (prefix) {
          await writeFile(
            prefix +
              '/' +
              path.name +
              '-' +
              String(j).padStart(3, '0') +
              '.jpg',
            Buffer.from(jpg.split(',')[1], 'base64'),
          )
          if (j === 0) await shot(path.name + '-view', false)
        }
        if (paddy) {
          assert.ok(f.riding)
          assert.equal(f.speed, 0)
        } else assert.ok(f.speed > 7.4)
        series.push(f)
        if (j % 5 === 0) console.log(path.name, j, Object.keys(f.values).length)
      }
      if (prefix)
        await writeFile(
          prefix + '/' + path.name + '.json',
          JSON.stringify(series),
        )
      const rows = Object.keys(series[0].values)
        .map((k) => {
          const a = series.map((f) => f.values[k]?.[0])
          const range = Math.max(...a) - Math.min(...a)
          const jumps = a.slice(1).map((v, i) => Math.abs(v - a[i]))
          return { k, range, peak: Math.max(...jumps), a }
        })
        .filter((r) => Number.isFinite(r.peak))
        .sort((a, b) => b.peak - a.peak)
      console.log(
        path.name,
        rows.length,
        'regions',
        JSON.stringify(rows.slice(0, 4)),
      )
      results.push({ name: path.name, rows })
    }
    for (const { name, rows } of results) {
      if (name === 'paddy') {
        // Both halves of all 12 windows, including the 3 shutter edges.
        assert.equal(rows.length, 24)
        assert.ok(rows[0].peak < 9, 'paddy windows flashed')
        continue
      }
      assert.ok(rows.length >= 12, name + ' windows missing')
      assert.ok(rows[0].peak < 17, name + ' windows flashed')
      const steady = rows.filter((r) => r.peak < 5).length / rows.length
      assert.ok(steady > 0.67, name + ' widespread instability')
    }
  },
)
