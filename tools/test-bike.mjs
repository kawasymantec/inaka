import assert from 'node:assert/strict'
import { playTest } from './game-test.mjs'
const harness = `
  get info(){
    const {position,changing,riding,yaw:angle,speed:v}=bicycle
    return {site:[bikeSite.x,bikeSite.z],marked:pin===bikeSite,x:player.x,z:player.z,y:player.y,parked:position.toArray(),changing,riding,v,angle, action:$('action').dataset.label,heat,clear:!carBlocked(bicycle.body),dist:bicycle.distance(),turn:yaw,mode}
  },
  run(n){testTick(n);return this.info},
  look(a,p){yaw=a;pitch=p;lookTime=1.14;return this.info},
  find(){
    clearSky();save.minute=726
    const p=bicycle.position
    yaw=Math.atan2(player.x-p.x-.92,player.z-p.z)
    pitch=.183
    return this.info
  },
  settle(){
    let n=0
    while(bicycle.changing&&++n<265)testTick(.02)
    return this.info
  },
`
await playTest(
  { name: 'bike', harness, touch: true, viewport: { width: 980, height: 571 } },
  async ({ page, shot }) => {
    const input = page.keyboard
    const tick = async (t) => page.evaluate((n) => game.run(n), t)
    const settle = async () => page.evaluate(() => game.settle())
    const choose = async (riding = false) => {
      await input.press('m')
      await page.getByRole('button', { name: '散策先を選ぶ' }).tap()
      assert.equal(await page.locator('[data-sight]').count(), riding ? 11 : 12)
      const button = page.locator('[data-sight][aria-label="古いママチャリ"]')
      assert.equal(await button.count(), riding ? 0 : 1)
      if (riding) await input.press('Escape')
      else {
        await button.tap()
        assert.ok((await tick(0)).marked)
        await shot('map-' + page.viewportSize().width, false)
      }
      await input.press('Escape')
      assert.equal((await tick(0.04)).mode, '')
    }
    await choose()
    const info = await page.evaluate(() => game.find())
    console.log('spawn', info)
    assert.ok(info.clear)
    await shot('place')
    await input.down('w')
    let state = await tick(0.12)
    for (let i = 0; i < 120 && state.dist > 1.19; i++) state = await tick(0.08)
    await input.up('w')
    state = await tick(0.24)
    console.log('approach', state)
    await shot('walk')
    assert.match(state.action, /ママチャリ/)
    await input.press('f')
    state = await tick(1.57)
    console.log('mounting', state)
    await shot('mount')
    state = await settle()
    assert.equal(state.riding, true)
    assert.equal(state.changing, false)
    assert.match(state.action, /降り/)
    assert.ok(!state.marked)
    await choose(true)
    await input.press('q')
    await input.down('w')
    await input.down('Shift')
    state = await tick(1.58)
    console.log('pedal', state)
    await shot('ride')
    assert.ok(state.v > 3.7)
    await input.press('f')
    assert.equal((await tick(0.02)).changing, false, 'stay seated at speed')
    await input.down('a')
    state = await tick(0.19)
    await input.up('a')
    await input.up('Shift')
    await input.up('w')
    await page.evaluate(() => game.look(1.43, 0.072))
    state = await tick(0.31)
    await shot('coast')
    console.log('coast', state)
    assert.ok(state.v > 0 && state.angle > info.angle + 0.04)
    await input.down('Space')
    state = await tick(1.73)
    await input.up('Space')
    assert.equal(state.v, 0)
    assert.ok(
      Math.hypot(info.parked[0] - state.x, info.parked[2] - state.z) > 5,
    )
    await page.setViewportSize({ width: 390, height: 697 })
    await tick(0.6)
    await shot('mobile')
    await page.locator('#use').tap()
    await tick(0.79)
    await shot('change')
    state = await settle()
    await shot('off')
    assert.deepEqual(state.site, [state.parked[0], state.parked[2]])
    await choose()
    console.log('dismount', state)
    assert.ok(!state.changing && !state.riding)
    assert.ok(state.dist > 0.49 && state.dist < 1.12)
    await page.locator('#use').tap()
    state = await settle()
    assert.ok(state.riding)
    await input.press('g')
    assert.equal((await tick(0.11)).mode, '')
    await input.down('s')
    state = await tick(0.87)
    await input.up('s')
    assert.ok(state.v < 0)
    await input.down('Space')
    await tick(0.6)
    await input.up('Space')
    await input.press('f')
    state = await settle()
    assert.ok(!state.riding)
    console.log('PASS control, pedal, dismount, remount, back up')
  },
)
