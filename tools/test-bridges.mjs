// Drive both ways across all vehicle bridges within the walkable bounds.
// Place the truck just before one end, then use ordinary joystick input,
// including steering on the bend. Walk both ways across the narrow eastern
// footbridge. Do not reposition the truck or Haru during a crossing.
import { playTest } from './game-test.mjs'
import assert from 'node:assert/strict'
const harness = `
  async crossings() {
    // Use the built spans, including the western culvert that starts
    // one segment before the OSM bridge tag. On foot include both
    // approaches from the original mapped path, well beyond each rail.
    const {crossingSections,eastFootpath,confluenceBridge}=await import('./crossingWorks.js')
    const ways=crossingSections.filter(([id,p,k,,,,b])=>id>0 && b && !['path','footway'].includes(k) && p.every(([x,z])=>x>=-790 && x<=590 && z>=-1390 && z<=590))
    const path=osm.roads.find(([id])=>id===eastFootpath)[1].slice(-2)
    return {ways,eastFootpath,path,confluenceBridge}
  },
  onFoot(a,b) {
    release();clearSky();save.step=6;save.minute=790
    driving=false;speed=0
    hero.g.visible=true
    car.position.set(81,ground(81,113),113)
    const [x,z]=a
    player.set(x,footLevel(x,z),z)
    yaw=hero.g.rotation.y=Math.atan2(x-b[0],z-b[1])
    pitch=.5
    armLength=3.1
    hero.motion.reset()
    testTick(.47);hud()
    const length=hypot(b[0]-x,b[1]-z)
    this.from={x,z,dx:(b[0]-x)/length,dz:(b[1]-z)/length}
    return length
  },
  walkAcross(goal) {
    const {x,z,dx,dz}=this.from
    let travel=0,n=0,off=0,wade=0,step=0,dy=0
    while((travel=(player.x-x)*dx+(player.z-z)*dz)<goal && ++n<1200){
      const before=player.y
      update(.02)
      off=Math.max(off,Math.abs((player.x-x)*dz-(player.z-z)*dx))
      dy=Math.max(dy,Math.abs(footLevel(player.x,player.z)-player.y))
      step=Math.max(step,Math.abs(before-player.y))
      wade=Math.max(wade,fordDepth(player.x,player.z))
    }
    return {travel,off,wade,step,dy}
  },
  prepare(path,id) {
    release()
    clearSky()
    save.step=6;save.minute=735.2;save.money=10400;save.extras=[]
    driving=true
    speed=0
    hero.g.visible=false
    pitch=.432
    armLength=6.42
    // Start along an actual incoming road, especially when the junction
    // is oblique. A straight extension can start *inside* a corner house.
    const length=path.slice(1).reduce((n,[x,z],i)=>n+hypot(x-path[i][0],z-path[i][1]),0)
    const approach=(at,other)=>{
      const [x,z]=at
      const candidates=[]
      for(const [,p,k,,,,b] of osm.roads){
        if(b||['footway','path','steps'].includes(k))continue
        const i=p.findIndex(([a,b])=>a===x&&b===z)
        if(i<0)continue
        for(const side of [p[i-1],p[i+1]])if(side){
          const dx=side[0]-x,dz=side[1]-z,d=hypot(dx,dz)
          candidates.push({x:x+dx/d*Math.min(d,5),z:z+dz/d*Math.min(d,5),rank:((x-other[0])*dx+(z-other[1])*dz)/d})
        }
      }
      if(!candidates.length)throw Error('Disconnected road '+id)
      return candidates.sort((a,b)=>b.rank-a.rank)[0]
    }
    const points=this.points=path.map(([x,z])=>({x,z,d:0}))
    points.unshift(approach(path[0],path[1]))
    points.push(approach(path.at(-1),path.at(-2)))
    points[0].d=-hypot(points[0].x-points[1].x,points[0].z-points[1].z)
    for(let i=2;i<points.length;i++){
      const a=points[i-1],b=points[i]
      b.d=a.d+hypot(b.x-a.x,b.z-a.z)
    }
    const a=points[0],b=points[1]
    car.rotation.y=yaw=Math.atan2(a.x-b.x,a.z-b.z)
    const start=this.at(Math.max(-2.6,a.d))
    car.position.set(start.x,ground(start.x,start.z),start.z)
    car.rig.ground()
    this.travel=Math.max(-2.6,a.d)
    this.maxOffset=0
    // Slow for T junctions. Look to the far side of the apex on the way
    // in and the near side when leaving the bridge. This keeps the rear
    // of the truck clear of the inside post as it sweeps around a turn.
    const bend=(i)=>{
      const a=points[i-1],b=points[i],c=points[i+1]
      return ((b.x-a.x)*(c.x-b.x)+(b.z-a.z)*(c.z-b.z))/((b.d-a.d)*(c.d-b.d))
    }
    const entering=bend(1),leaving=bend(points.length-2)
    this.tight=Math.min(entering,leaving)<.28
    this.look=this.tight?(entering<.28?(path.length===2&&length>16?1.31:1.16):1.06):1.62
    testTick(.54);hud()
    return {length,blocked:carBlocked(crowd.parked())}
  },
  at(d){
    const i=this.points.findIndex(p=>p.d>d)
    const last=i===-1?this.points.length-1:Math.max(1,i)
    const a=this.points[last-1],b=this.points[last]
    const u=(d-a.d)/(b.d-a.d)
    return {x:a.x+u*(b.x-a.x),z:a.z+u*(b.z-a.z)}
  },
  across(goal) {
    const p=car.position
    let i=0
    while(this.travel<goal&&++i<1590){
      const target=this.at(this.travel+this.look)
      const desired=Math.atan2(p.x-target.x,p.z-target.z)
      const x=p.x,z=p.z
      joystick=[clamp(-angle(desired-car.rotation.y)*6.5,-1,1),speed>(this.tight?1.77:3.5)?0:-.77]
      update(.02)
      this.travel+=Math.hypot(p.x-x,p.z-z)
      const point=this.at(this.travel)
      this.maxOffset=Math.max(this.maxOffset,Math.hypot(point.x-p.x,point.z-p.z))
      if(speed<-.01)break
    }
    joystick=[0,0]
    return {travel:+this.travel.toFixed(3),off:+this.maxOffset.toFixed(3),x:+p.x.toFixed(2),z:+p.z.toFixed(2),speed:+speed.toFixed(3),blocked:carBlocked(crowd.parked())}
  }
`
await playTest(
  { name: 'bridges', harness, touch: true },
  async ({ page, shot }) => {
    const { ways, eastFootpath, path, confluenceBridge } = await page.evaluate(
      () => game.crossings(),
    )
    const selected = (id) =>
      !process.env.ONLY || process.env.ONLY.split(',').includes(String(id))
    assert.ok(ways.length >= 17)
    assert.ok(
      ways.some(([id, p]) => id === confluenceBridge && p.length >= 4),
      'southern culvert missing',
    )
    const failed = []
    const roads = ways.filter(([id]) => selected(id))
    for (const [id, path, kind, width] of roads)
      for (const back of [false, true]) {
        const tag = id + (back ? '-back' : '-out')
        const { length, blocked } = await page.evaluate(
          ([p, id]) => game.prepare(p, id),
          [back ? path.slice().reverse() : path, id],
        )
        const middle = await page.evaluate((d) => game.across(d), length * 0.43)
        await shot(tag)
        const end = await page.evaluate((d) => game.across(d), length + 1.24)
        const ok =
          !blocked &&
          !middle.blocked &&
          !end.blocked &&
          end.travel >= length + 1.235 &&
          end.off < Math.min(0.87, width * 0.37)
        console.log(
          ok ? 'PASS' : 'FAIL',
          tag,
          kind,
          width,
          middle.speed + 'm/s',
          end.travel + 'm',
          end.off + 'm off',
        )
        if (!ok) failed.push({ tag, length, blocked, middle, end })
      }
    if (selected(eastFootpath))
      for (const back of [false, true]) {
        const tag = eastFootpath + (back ? '-back' : '-out')
        const length = await page.evaluate(
          ([a, b]) => game.onFoot(a, b),
          back ? path.slice().reverse() : path,
        )
        await page.keyboard.down('w')
        const middle = await page.evaluate(
          (d) => game.walkAcross(d),
          length * 0.47,
        )
        await shot(tag)
        const end = await page.evaluate(
          (d) => game.walkAcross(d),
          length - 0.06,
        )
        await page.keyboard.up('w')
        const ok =
          end.travel >= length - 0.07 &&
          [middle, end].every(
            (p) => p.wade < 0.01 && p.step < 0.1 && p.off < 0.21 && p.dy < 0.15,
          )
        console.log(
          ok ? 'PASS' : 'FAIL',
          tag,
          'on foot',
          end.travel.toFixed(2) + 'm',
          'max step',
          Math.max(middle.step, end.step).toFixed(3) + 'm',
        )
        if (!ok) failed.push({ tag, length, middle, end })
      }
    const total = roads.length + Number(selected(eastFootpath))
    assert.ok(total > 0, 'no matching bridge')
    assert.deepEqual(failed, [])
    console.log('Crossed', total, 'bridges in both directions')
  },
)
