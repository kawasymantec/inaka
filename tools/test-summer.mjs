import assert from 'node:assert/strict'
import { playTest } from './game-test.mjs'

// Exercise normal rendering with a moving player, weather transitions and
// the same buffer release used when entering the special episode on mobile.
const harness = `
  get ready(){return loading.ready},
  async roofs() {
    const { canopy } = await import('./groundShade.js')
    const { storeRoofs } = await import('./roofShade.js')
    const { blocks } = await import('./collision.js')
    const { counters } = await import('./fair/program.js')
    const { data, width, height } = canopy.value.image
    const all = new Uint8Array(data.length)
    storeRoofs(all, width, height, blocks)
    const at = (x,z) => data[2*(Math.floor((x+800)/2)+width*Math.floor((z+1400)/2))+1]
    return {
      complete: all.every((v,i)=>data[i]>=v),
      awnings: counters.every(({origin:x})=>at(x,-14)>ground(x,-14)+1),
      kiln: at(4.3,232.35)>ground(4.3,232.35)+1,
    }
  },
  // Face the domestic stone walk across the near-map boundary. Keep
  // approximately the same screen footprint while moving closer.
  doorstep(d, minute) {
    const x=-110.45, z=-179.57, y=ground(x,z)
    driving=false
    player.set(x,y,z)
    save.minute=minute
    camera.position.set(x+.83646*d,y+1.17*d,z-.54803*d)
    camera.lookAt(x,y+.22,z)
    camera.fov=2*Math.atan(6.6/(d*Math.hypot(1,1.17)))*180/Math.PI
    camera.updateProjectionMatrix()
    render({focus:player,minute,time:t})
    const ctx=this.ctx, {width:w,height:h}=ctx.canvas
    ctx.drawImage(renderer.domElement,0,0)
    const a=ctx.getImageData(Math.floor(w/2)-9,Math.floor(h/2)-13,18,26).data
    let sum=0
    for(let i=0;i<a.length;i+=4)sum+=a[i]*.213+a[i+1]*.715+a[i+2]*.072
    return Math.round(sum/(a.length/4))
  },
  driveLane() {
    release()
    clearSky()
    driving=true
    hero.g.visible=false
    speed=0
    car.position.set(61.78,ground(61.78,271.2),271.2)
    yaw=car.rotation.y=-.645
    car.rig.ground()
    pitch=.3
    armLength=6.42
    this.origin=car.position.clone()
    const copy=document.createElement('canvas')
    copy.width=renderer.domElement.width
    copy.height=renderer.domElement.height
    this.ctx=copy.getContext('2d',{willReadFrequently:true})
  },
  kerb(minute,dt) {
    keys.add('KeyW')
    testTick(dt)
    keys.delete('KeyW')
    save.minute=minute
    render()
    const ctx=this.ctx, {width:w,height:h}=ctx.canvas
    ctx.drawImage(renderer.domElement,0,0)
    // Track a fixed 35 cm drain cover and the flags beside it. The
    // truck passes from the roof-height fallback into the local shadow.
    const sample=(x,z)=>{
      const p=new T.Vector3(x,ground(x,z)+.014,z).project(camera)
      const px=Math.floor((1+p.x)*w/2), py=Math.floor((1-p.y)*h/2)
      if(px<2 || py<2 || px>=w-2 || py>=h-2) throw Error('Lost sight of the drain')
      const a=ctx.getImageData(px-2,py-2,5,5).data
      let sum=0
      for(let i=0;i<a.length;i+=4)sum+=a[i]*.213+a[i+1]*.715+a[i+2]*.072
      return Math.round(sum/25)
    }
    return {travel:car.position.distanceTo(this.origin),
      drain:sample(74.54,256.61),stone:sample(74.13,256.33)}
  },
  startLane() {
    release()
    clearSky()
    save.minute=765
    player.set(95.37,footLevel(95.37,197.46),197.46)
    hero.g.rotation.y=yaw=Math.PI-.287
    pitch=.078
    hero.motion.reset()
    interact()
    testTick(.1)
    this.start=player.clone()
    renderer.info.autoReset=false
  },
  sample(action) {
    if(action==='walk'){
      keys.add('KeyW')
      testTick(.5)
      keys.delete('KeyW')
    } else if(action==='rain'||action==='after'){
      changeWeather()
      weatherTime(4)
      t+=4
    } else if(action==='return'){
      releaseOutdoors()
      if(sun.shadow.map||scene.environment) throw Error('Stale environment or shadow')
    }
    renderer.info.reset()
    render()
    const gl=renderer.getContext()
    return {
      moved:player.distanceTo(this.start), dpr:renderer.getPixelRatio(),
      sRGB:renderer.outputColorSpace===T.SRGBColorSpace, exposure:renderer.toneMappingExposure,
      shadow:sun.shadow.map.width, span:sun.shadow.camera.right-sun.shadow.camera.left,
      sunny:sun.color.getHex(), sky:ambient.color.getHex(), soil:ambient.groundColor.getHex(),
      light:sun.intensity, fog:scene.fog.density, haze:scene.fog.color.getHex(),
      probe:scene.environment?.uuid, supported:!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')),
      calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
      ...renderer.info.memory,error:gl.getError()
    }
  },`

await playTest(
  {
    name: 'summer',
    harness,
    touch: true,
    viewport: { width: 390, height: 844 },
  },
  async ({ page, shot }) => {
    await page.waitForFunction(() => game.ready)
    const roofs = await page.evaluate(() => game.roofs())
    assert.deepEqual(roofs, { complete: true, awnings: true, kiln: true })
    await page.evaluate(() => game.startLane())
    async function sample(action) {
      const frame = await page.evaluate((action) => game.sample(action), action)
      assert.equal(frame.error, 0)
      assert.equal(frame.shadow, 1024)
      assert.equal(frame.span, 36)
      assert.ok(frame.sRGB && frame.dpr <= 1.5)
      assert.equal(frame.exposure, 1.15)
      assert.equal(!!frame.probe, frame.supported)
      assert.ok(frame.triangles > 1000)
      console.log(
        action,
        frame.calls,
        frame.triangles,
        frame.geometries,
        frame.textures,
      )
      await shot(action, false)
      return frame
    }
    const day = await sample('sun')
    assert.equal(day.sunny, 0xfffaf0)
    assert.equal(day.sky, 0x87ceeb)
    assert.equal(day.soil, 0x807a70)
    assert.equal(day.haze, 0xdce8f2)
    assert.equal(day.fog, 0.0025)
    assert.ok(day.light >= 3.5 && day.light <= 4.5)
    const walk = await sample('walk')
    assert.ok(walk.moved > 0.25)
    assert.equal(walk.probe, day.probe)
    const rain = await sample('rain')
    assert.ok(rain.light < day.light * 0.2 && rain.fog > day.fog)
    if (day.supported) assert.notEqual(rain.probe, day.probe)
    const after = await sample('after')
    assert.ok(day.fog < after.fog && after.fog < rain.fog)
    const first = await sample('return')
    const second = await sample('return')
    if (day.supported) assert.notEqual(first.probe, second.probe)
    assert.ok(
      second.textures <= first.textures + 1 &&
        second.geometries <= first.geometries + 1,
    )
    await page.evaluate(() => game.driveLane())
    const kerb = (m, dt) =>
      page.evaluate(([m, dt]) => game.kerb(m, dt), [m, dt])
    const afternoon = await kerb(974, 0)
    const drive = []
    for (const dt of [0, 0.83, 0.36, 0.26, 0.22]) {
      const frame = await kerb(544, dt)
      console.log('09:04', frame)
      drive.push(frame)
    }
    assert.ok(drive.at(-1).travel > 10)
    assert.ok(
      afternoon.drain > drive[0].drain + 32,
      'Sunlit drain must brighten',
    )
    for (const frame of drive)
      assert.ok(
        frame.drain < frame.stone + 18,
        'Unshaded strip beside shaded paving',
      )
    const step = (d, m) =>
      page.evaluate(([d, m]) => game.doorstep(d, m), [d, m])
    const bright = await step(25, 544)
    const shadow = []
    for (const d of [25, 16, 12, 8]) shadow.push(await step(d, 1005))
    console.log('玄関の敷石', { bright, shadow })
    assert.ok(bright > shadow[0] + 40, 'The entrance should see morning sun')
    assert.ok(
      Math.max(...shadow) - Math.min(...shadow) < 23,
      'The evening roof shadow must stay on the paving through the transition',
    )
  },
)
