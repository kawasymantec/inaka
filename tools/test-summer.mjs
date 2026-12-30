import assert from 'node:assert/strict'
import { playTest } from './game-test.mjs'

// Exercise normal rendering with a moving player, weather transitions and
// the same buffer release used when entering the special episode on mobile.
const harness = `
  get ready(){return loading.ready},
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
  },
)
