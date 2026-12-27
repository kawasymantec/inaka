import assert from 'node:assert/strict'
import { playTest } from './game-test.mjs'

// Run the real controls and the actual channel/field geometry. Only advance
// the clock on demand, so a slow GPU cannot change the timing of a bite.
const harness = `
 at(x,z,a,b) {
   release()
   player.set(x,footLevel(x,z),z)
   hero.g.rotation.y=yaw=a
   hero.motion.reset()
   pitch=b
   testTick(.32)
   hud()
   interact()
   frameCamera()
   return {...this.state, use:$('use').textContent}
 },
 rice(x,z) {
   this.at(x,z,0,.6)
   wind(t,player,crowd.parked())
   const mesh=scene.children.find(o=>o.geometry?.attributes?.rootPoint)
   const p=mesh.geometry.attributes.rootPoint
   let bank=0,close=0
   for(let i=0;i<mesh.geometry.instanceCount;i++) {
     const a=p.getX(i),b=p.getZ(i)
     if ((a>57&&a<63&&b> -56&&b< -55)||
         (a>63&&a<64.1&&b> -54&&b< -48)||
         (a> -341&&a< -322&&b> -987&&b< -986)) bank++
     if (Math.hypot(a-x,b-z)<1)close++
   }
   return {bank,close,total:mesh.geometry.instanceCount}
 },
 advance(seconds) {
   while(seconds>1e-8){
     const dt=Math.min(.02,seconds)
     update(dt)
     seconds-=dt
   }
   return fishing?.state
 },
 result(practice) {
   save.tale.hunt.stage=4
   watch.result({practice,success:true,reason:'hit',score:240})
 },
 gear(){
   const cargo=breakables.find(b=>b.x===89&&b.z===79)
   const loaded=readProgress(6,[])
   return {armed,quarry:loaded.quarry,zoom:rifle.zoomed,visible:hero.g.visible,stopped:!!stopScene,broken:cargo?.g.visible===false,
     heat,mode,fish:loaded.fishing,money:loaded.money,unlocked:loaded.tale.hunt.rewarded}
 },
 catchUp(){
   police.g.position.copy(player)
   testTick(.08)
 }
`
await playTest(
  {
    name: 'outdoors',
    harness,
    viewport: { width: 390, height: 756 },
    touch: true,
  },
  async ({ page, shot }) => {
    const at = (...args) => page.evaluate((args) => game.at(...args), args)
    const advance = (n) => page.evaluate((n) => game.advance(n), n)
    const gear = () => page.evaluate(() => game.gear())
    const press = (key) => page.keyboard.press(key)
    const tap = (name) => page.getByRole('button', { name, exact: true }).tap()
    const fish = () => page.tap('#fish-action')
    const ready = () => page.waitForSelector('#fish-action')
    const round = async (practice) => {
      await page.evaluate((practice) => game.result(practice), practice)
      await tap('山道に戻る')
    }
    for (const [x, z] of [
      [60, -52],
      [-325, -986.5],
      [-265.55, -315.18],
    ]) {
      const crop = await page.evaluate(([x, z]) => game.rice(x, z), [x, z])
      console.log('rice', x, z, crop)
      assert.equal(crop.bank, 0)
      assert.ok(crop.total > 200)
      if (z > -900) assert.ok(crop.close >= 17)
    }
    const dry = await at(60, -52, 0, 0.57)
    assert.notEqual(dry.use, '釣る')
    await press('p')
    assert.equal(await page.getByText('ここで釣る').count(), 0)
    await tap('鍋島藩窯橋の浅瀬へ案内')
    assert.equal((await gear()).mode, 'map')
    await press('Escape')
    const near = await at(68.71, 19.66, -2.885, 0.58)
    console.log('river', near)
    assert.equal(near.use, '釣る')
    const start = await page.evaluate(() => game.save.money)
    await page.tap('#use')
    await ready()
    await fish()
    assert.equal((await advance(0.93)).phase, 'wait')
    await fish()
    assert.equal((await advance(0)).reason, 'early')
    await fish()
    const r = await advance(0.92)
    assert.equal((await advance(r.delay)).phase, 'bite')
    await shot('bite')
    await fish()
    let state = await advance(0)
    assert.equal(state.phase, 'fight')
    let held = false
    for (let i = 0; i < 170 && state.phase === 'fight'; i++) {
      if (!held && state.tension < 0.44) {
        await page.keyboard.down('Space')
        held = true
      } else if (held && state.tension > 0.62) {
        await page.keyboard.up('Space')
        held = false
      }
      state = await advance(0.12)
      if (i === 10) await shot('reel')
    }
    await page.keyboard.up('Space')
    assert.equal(state.phase, 'landed')
    await advance(0.87)
    await shot('landed')
    await page.tap('#fish-exit')
    const done = await gear()
    console.log('catch', done)
    assert.equal(done.mode, '')
    assert.equal(done.money, start + state.paid.yen)
    assert.equal(done.fish.count, 1)
    assert.equal(done.fish.best[state.fish.id], state.length)
    await at(-334, 87, -Math.PI / 2, 0.5)
    await press('p')
    await tap('ここで釣る')
    await ready()
    await press('Space')
    assert.equal((await advance(0.92)).phase, 'wait')
    await shot('creek')
    await press('Escape')
    assert.equal((await gear()).mode, '')
    await press('h')
    assert.equal((await gear()).armed, false)
    await round(true)
    await press('h')
    assert.equal((await gear()).armed, false)
    await at(68.71, 19.66, -2.885, 0.15)
    await page.tap('#pause')
    await tap('虫取り（I）')
    await advance(0.23)
    await page.evaluate(() => game.render())
    await shot('dragonfly', false)
    assert.ok(await page.locator('#bug-net.bn-hit').count())
    await tap('振る')
    await advance(0.65)
    await shot('captured')
    await tap('虫図鑑')
    assert.ok(
      (await page.locator('#bug-net dialog').textContent()).includes('1 匹'),
    )
    await tap('戻る')
    await tap('しまう')
    assert.equal((await gear()).money, done.money + 100)
    await round(false)
    assert.equal((await gear()).unlocked, true)
    await at(-334, 87, -Math.PI / 2, 0.5)
    await press('h')
    assert.equal((await gear()).armed, true)
    await page.keyboard.down('w')
    const moved = await page.evaluate(() => {
      const last = game.player.clone()
      game.tick(0.6)
      game.render()
      return game.player.distanceTo(last)
    })
    await page.keyboard.up('w')
    assert.ok(moved > 0.1)
    assert.equal((await gear()).visible, true)
    await press('x')
    await page.evaluate(() => game.render())
    assert.equal((await gear()).visible, false)
    await press('z')
    assert.equal((await gear()).zoom, true)
    await press('Escape')
    assert.equal((await gear()).visible, true)
    await at(33, -65, -0.38051, 0.12079)
    await press('h')
    await page.evaluate(() => {
      game.render()
      game.tick(0.3)
      game.render()
    })
    await shot('boar', false)
    await press('q')
    console.log('Wild boar', await gear())
    assert.equal((await gear()).quarry.boar, 1)
    assert.equal((await gear()).heat, 0)
    await advance(1.32)
    await press('h')
    await at(87, 76, -2.55359005, 0.2726089)
    await page.tap('#pause')
    await tap('猟銃を持つ（H）')
    await tap('構える')
    await advance(0.2)
    await page.evaluate(() => game.render())
    await shot('rifle', false)
    await tap('望遠')
    await advance(0.45)
    assert.equal((await gear()).zoom, true)
    await page.evaluate(() => game.render())
    await shot('scope', false)
    await tap('撃つ')
    const fired = await gear()
    console.log('shot', fired)
    assert.ok(fired.armed && !fired.visible && fired.broken && fired.heat > 0)
    await press('q')
    assert.equal((await gear()).heat, fired.heat)
    await page.evaluate(() => game.catchUp())
    const caught = await gear()
    assert.ok(!caught.armed && caught.stopped)
    assert.equal(await page.locator('#roaming-rifle').count(), 0)
    console.log(
      'Cleared banks, two rivers, timing, records, unlock, movement, scope, impact and police OK',
    )
  },
)
