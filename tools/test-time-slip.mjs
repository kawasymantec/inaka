import { playTest } from './game-test.mjs'
import assert from 'node:assert/strict'

// The test uses the real player, renderer, dusk lighting, terrain and gate.
// Drive only the cutscene clock to make each frame reproducible.
const harness = `
  async startSlip(young,x,z,angle,minute) {
    close()
    clearSky()
    save.minute=minute
    player.set(x,footLevel(x,z),z)
    hero.g.rotation.y=yaw=angle
    hero.motion.reset()
    hero.motion.update(.03,0)
    hero.g.visible=true
    for(const n of crowd.cast) n.actor.g.visible=false
    $('hud').style.visibility='hidden'
    const {createTimeSlip}=await import('./tale/timeSlip.js')
    const sceneInfo={ended:[],struck:0,start:player.clone(),angle,eye:camera.position.clone(),direction:camera.quaternion.clone()}
    this.info=sceneInfo
    this.slip??=createTimeSlip({hero,car,sound:{chime:()=>this.info.struck++},finish:flag=>this.info.ended.push(flag)})
    this.at=0
    const pending=this.slip.prepare()
    if(pending!==this.slip.prepare())throw new Error('Duplicated time slip preparation')
    await pending
    const before=this.checkSlip()
    if(before.active||before.faces!==1||before.materials||before.particles||before.shirt!==+!young)
      throw new Error('Preparation changed the visible costume')
    const ripples=renderer.info.programs.filter(p=>p.cacheKey.includes('summer-ripple-'))
    if(!ripples.length)throw new Error('Missing precompiled ripple materials')
    this.warm??=ripples
    if(ripples.length!==this.warm.length||ripples.some(p=>!this.warm.includes(p)))
      throw new Error('Time slip programs were discarded or duplicated')
    stopScene={frame:c=>this.slip.frame(c,this.at)}
    return [this.slip.start(young),this.slip.start(!young)]
  },
  seek(at){
    for(let i=this.at+.05;i<at-.001;i+=.05)this.slip.frame(camera,i)
    this.at=at
    t+=.076
    render()
    if(renderer.info.programs.some(p=>p.cacheKey.includes('summer-ripple-')&&!this.warm.includes(p)))
      throw new Error('Compiling a ripple shader during the transition')
    return this.checkSlip()
  },
  checkSlip(){
    const {eye,direction,start,angle,ended,struck}=this.info
    const at=this.at
    let faces=0, shirt=0, skirt=0, materials=0, particles=0, bad=false
    const clips = (part,x,y,z)=>part.localToWorld(new T.Vector3(x,y,z)).project(camera).toArray()
    hero.g.traverseVisible(o=>{
      if(o.name==='portrait')faces++
      if(o.name==='summer-sailor-blouse')shirt++
      if(o.name==='pleated-skirt')skirt++
      if(o.material?.customProgramCacheKey().startsWith('summer-ripple-'))materials++
      if(o.isPoints) particles++
      if(o.matrixWorld.elements.some(q=>!Number.isFinite(q)))bad=true
    })
    return {
      at,faces,shirt,skirt,particles,materials,bad,young:hero.young,
      posture:[hero.head.position.y,hero.head.position.z,hero.head.scale.y,
        ...hero.knees.map(k=>k.position.y),...hero.feet.map(f=>f.position.y)],
      base:player.distanceTo(start),angle:Math.abs(angle-hero.g.rotation.y),
      ended,struck,active:this.slip.active,
      panels:document.querySelectorAll('.time-slip').length,
      date:document.querySelector('.time-slip .summer')?.textContent,
      eye:clips(hero.head,0,60,-38),
      hand:clips(hero.hands[hero.hands[1].rotation.x>0?1:0],0,-30,0),
      moved:camera.position.distanceTo(eye),tilted:camera.quaternion.angleTo(direction),
      resting:hero.hands.every(h=>Math.abs(h.rotation.x)<.23),
      clear:!collides(camera.position.x,camera.position.z,.114,true,camera.position.y)
    }
  },
  skipSlip(){
    this.slip.skip()
    this.slip.skip()
    return this.checkSlip()
  },`
const onScreen = ([x, y, z]) =>
  Math.abs(x) < 0.9 && Math.abs(y) < 0.91 && Math.abs(z) < 1
await playTest(
  {
    name: 'time-slip',
    harness,
    touch: true,
    viewport: { width: 392, height: 716 },
  },
  async ({ page, shot }) => {
    function rest(result, flag) {
      assert.equal(result.active, false)
      assert.deepEqual(result.ended, [flag])
      assert.equal(result.panels, 0)
      assert.equal(result.faces, 1)
      assert.equal(result.young, flag)
      assert.deepEqual(
        result.posture,
        flag
          ? [196.5, -10.5, 0.975, -161, -161, -151, -151]
          : [200, -18, 1, -150, -150, -140, -140],
      )
      assert.equal(result.shirt, +flag)
      assert.equal(result.skirt, +flag)
      assert.equal(result.materials, 0)
      assert.equal(result.particles, 0)
      assert.equal(result.base + result.angle, 0)
      assert.equal(result.resting, true)
      assert.ok(result.tilted + result.moved < 0.00001)
    }
    const start = async (...args) => {
      assert.deepEqual(await page.evaluate((x) => game.startSlip(...x), args), [
        true,
        false,
      ])
      await page.waitForLoadState('networkidle')
    }
    const seek = (t) => page.evaluate((t) => game.seek(t), t)
    for (const young of [true, false]) {
      if (!young) await page.setViewportSize({ width: 834, height: 460 })
      await start(
        ...(young
          ? [true, 51.41, -6.08, -0.114, 1090]
          : [false, 52.44, -6.03, 0.026, 1131]),
      )
      for (const t of [0.88, 2.61, 3.16, 3.34, 4.66, 6.28, 7.64]) {
        const state = await seek(t)
        console.log(
          t,
          state.date,
          state.faces,
          state.eye.map((x) => +x.toFixed(2)),
          state.hand.map((x) => +x.toFixed(2)),
        )
        await shot(
          (young ? 'to-1966-' : 'to-2026-') + Math.round(t * 100),
          false,
        )
        assert.equal(state.active, true)
        assert.equal(state.bad, false)
        assert.equal(state.clear, true)
        assert.equal(state.panels, 1)
        assert.equal(state.faces, t >= 2.63 && t < 4.74 ? 2 : 1)
        assert.ok(onScreen(state.eye))
        if (t >= 2.3 && t <= 5.2) assert.ok(onScreen(state.hand))
        assert.equal(state.base + state.angle, 0)
        assert.equal(state.young, t >= 3.19 ? young : !young)
        if (t === 7.64)
          assert.match(
            state.date,
            young ? /1966.*高校二年生/ : /2026.*七十七歳/,
          )
      }
      const state = await seek(8.5)
      assert.equal(state.struck, 4)
      rest(state, young)
    }
    for (const [at, flag] of [
      [0, true],
      [3.1, false],
      [3.7, true],
      [6, false],
    ]) {
      await start(flag, 50.25, -6.87, -0.7, 1050)
      if (at) await seek(at)
      if (at === 3.1) await page.locator('.time-slip button').tap()
      rest(await page.evaluate(() => game.skipSlip()), flag)
    }
    console.log('time slip ok')
  },
)
