// Follow the same patches of glass, in world space, throughout a kei truck
// approach. A screen-space region would include the moving mullions and walls.
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { playTest } from './game-test.mjs'
const paths = [
  { name: 'bend', x: -81.97, z: -244.24, a: -2.485, tilt: -0.075, m: 1147 },
  { name: 'turn', x: -56.25, z: -214.62, a: -2.387, tilt: -0.058, m: 1147 },
  { name: 'day', x: -78.26, z: -239.45, a: -2.484, tilt: -0.075, m: 770 },
]
function transform(s, id) {
  if (!id.endsWith('/houses.js')) return
  return s.replace(
    'elevation(g, screen, x, y, 0.134, w, h)',
    `
 const pane=elevation(g, screen, x, y, 0.134, w, h)
 pane.updateWorldMatrix(true,false)
 const pos=new T.Vector3().setFromMatrixPosition(pane.matrixWorld)
 // The two street-facing houses before the bridge. Farther rows of
 // windows project behind a roof and probes of those would sample tiles.
 if(pos.x>-43&&pos.x<-14&&pos.z>-183&&pos.z<-174.6){
   (window.framesToCheck??=[]).push(pane.matrixWorld.clone())
 }`,
  )
}
const harness = `
 launch({x,z,a,tilt,m}){
   release()
   clearSky()
   driving=true
   save.minute=m;save.step=6;hero.g.visible=false
   car.position.set(x,ground(x,z),z)
   yaw=car.rotation.y=a
   pitch=tilt;armLength=6.42
   speed=8
   car.rig.ground()
   interact();hud();testTick(.025)
   const copy=document.createElement('canvas')
   copy.width=renderer.domElement.width
   copy.height=renderer.domElement.height
   this.ctx=copy.getContext('2d',{willReadFrequently:true})
   lighting()
   return framesToCheck.length
 },
 frame(dt,shot) {
   keys.add('KeyW')
   testTick(dt)
   keys.delete('KeyW')
   render()
   const {ctx}=this,{width:w,height:h}=ctx.canvas
   ctx.drawImage(renderer.domElement,0,0)
   const raw=ctx.getImageData(0,0,w,h).data
   const at=(m,u,v)=>new T.Vector3(u,v,0).applyMatrix4(m).project(camera).applyMatrix4(new T.Matrix4().makeScale(w/2,-h/2,1)).add(new T.Vector3(w/2,h/2,0))
   const values={}
   framesToCheck.forEach((m,i)=>{
     const n=new T.Vector3(0,0,1).transformDirection(m)
     const q=new T.Vector3().setFromMatrixPosition(m)
     const view=camera.position.clone().sub(q)
     if(view.normalize().dot(n)<.48)return
     const c=at(m,0,0)
     if (c.x<15||c.x>w-15||c.y<15||c.y>h*.5||c.z>=1)return
     const dx=at(m,.5,0).distanceTo(at(m,-.5,0)),dy=at(m,0,.5).distanceTo(at(m,0,-.5))
     if(dx<9||dy<5)return
     for(const s of [-1,1]){
       let value=0,count=0
       for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
          const p=at(m,s*(.24+j*.034),k*.064)
          const a=(Math.floor(p.y)*w+Math.floor(p.x))*4
          value+=raw[a]
          count++
       }
       values[i+'_'+s]=[+((value/count).toFixed(2)),+c.x.toFixed(2),+c.y.toFixed(2),q.toArray().map(n=>+n.toFixed(2))]
     }
   })
   return {values,speed,eye:camera.position.toArray(),jpg:shot?ctx.canvas.toDataURL('image/jpeg',.969):null}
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
      const count = await page.evaluate((p) => game.launch(p), path)
      assert.ok(count >= 10)
      const series = []
      for (let j = 0; j < n; j++) {
        const { jpg, ...f } = await page.evaluate(
          ([t, save]) => game.frame(t, save),
          [j ? 0.033 : 0, !!prefix],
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
        assert.ok(f.speed > 7.4)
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
      assert.ok(rows.length >= 12, name + ' windows missing')
      assert.ok(rows[0].peak < 17, name + ' windows flashed')
      const steady = rows.filter((r) => r.peak < 5).length / rows.length
      assert.ok(steady > 0.67, name + ' widespread instability')
    }
  },
)
