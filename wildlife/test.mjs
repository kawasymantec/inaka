// Field-guide pins must look onto actual, independently huntable animals
// on the village map. Use the same maxDistance as the obstacles would.
import { playTest } from '../tools/game-test.mjs'
import assert from 'node:assert/strict'
import { wildSites } from './sites.js'

const harness = `
 async prepare(i){
   const {wildSites}=await import('./wildlife/sites.js')
   const {blocks}=await import('./collision.js')
   const {traceShot}=await import('./hunt/roamingTrace.js')
   const site=wildSites[i]
   const wild=wildlife
   const world={blocks,ground,footLevel,waterAt,crowd,cyclist,car,breakables}
   player.set(site.x,ground(site.x,site.z),site.z)
   hero.motion.reset()
   hero.g.rotation.y=yaw=site.yaw
   pitch=site.pitch
   save.minute=720
   talkShot=cam=>{
     hero.g.visible=false
     cam.position.copy(player)
     cam.position.y+=1.35
     cam.fov=21
     cam.rotation.set(-pitch,yaw,0,'YXZ')
     cam.updateProjectionMatrix()
     cam.updateMatrixWorld()
   }
   frameCamera()
   this.advance=(s)=>{
     while(s>1e-9){
       const dt=Math.min(.025,s)
       t+=dt
       wild.update(dt,t,player)
       s-=dt
     }
   }
   this.advance(.14)
   const {location,severity}=traceShot(camera,world)
   const distance=camera.position.distanceTo(location)
   const dir=camera.getWorldDirection(new T.Vector3())
   const test=d=>wild.hit(camera.position,dir,d)
   const result=test(distance)
   const fired=traceShot(camera,{...world,wildlife})
   this.hit=fired.target
   return {
     id:result?.animal.id,clear:severity===0&&fired.kind==='wildlife'&&fired.target.animal===result?.animal,
     blocked:!test(result?.distance-.1),standing:crowd.canStand(site.x,site.z,.32)
   }
 },
 trial(){
   const target=this.hit.animal
   const initial=wildlife.shot(camera.position,this.hit)
   const duplicate=wildlife.shot(camera.position,this.hit)
   this.advance(1.5)
   const removed=!target.slot&&target.respawn>0
   this.advance(target.respawn+.2)
   const returned=!target.down&&!target.respawn&&!!target.slot
   const x=target.x,z=target.z
   wildlife.shot(camera.position,null)
   this.advance(1.55)
   return {initial,duplicate,removed,returned,travel:Math.hypot(x-target.x,z-target.z)}
 },
`

await playTest({ name: 'wildlife', harness }, async ({ page, shot }) => {
  for (const [i, site] of wildSites.entries()) {
    const found = await page.evaluate((i) => game.prepare(i), i)
    assert.deepEqual(found, {
      id: site.id,
      clear: true,
      blocked: true,
      standing: true,
    })
    await shot(site.id)
    const { initial, duplicate, removed, returned, travel } =
      await page.evaluate(() => game.trial())
    assert.deepEqual(initial, { id: site.id, name: site.animal, yen: site.yen })
    assert.equal(duplicate, undefined)
    assert.ok(removed && returned)
    assert.ok(travel > 1, site.id + ' did not flee')
    console.log(site.name, site.animal, initial.yen, travel.toFixed(2) + ' m')
  }
})
