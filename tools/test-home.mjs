import assert from 'node:assert/strict'
import { playTest } from './game-test.mjs'

const harness = `
  approach(){
    close()
    clearSky()
    yaw=hero.g.rotation.y=homeSite.yaw
    pitch=homeSite.pitch
    const x=homeSite.x+1.54*sin(yaw),z=homeSite.z+1.54*cos(yaw)
    player.set(x,footLevel(x,z),z)
    hero.motion.reset()
    this.tick(.38)
    return this.info()
  },
  info(){
    const dx=player.x-homeSite.x,dz=player.z-homeSite.z
    const saved=readProgress(steps.length,[])
    return {u:dx*cos(yaw)-dz*sin(yaw),v:1.32+dx*sin(yaw)+dz*cos(yaw),inside:!!shopAt(player.x,player.z)?.home,
     voices:window.returns??0,pin:pin?.name,action:$('action').dataset.label,display:saved.display,minute:saved.minute,visited:saved.visitedHome,
     current:save.minute,mode,active:stay.active,hero:hero.g.visible}
  },
  async roomView(kind) {
    const {spot,table,ledge,floor}=await import('./haruHome/plot.js')
    const item=kind==='rest'?table:ledge
    const point=spot(item.x,item.z)
    frameCamera()
    camera.updateMatrixWorld()
    const p=new T.Vector3(point.x,floor.y+item.y+(kind==='shelf'?.09:0),point.z).project(camera)
    return {x:.5*(1+p.x),y:.5*(1-p.y)}
  },
  go(axis,sign,target){
    for(let i=0;i<345;i++) {
      if((target-this.info()[axis])*sign<.064)return
      this.tick(.025)
    }
    throw new Error('blocked toward '+axis+' '+target+' at '+JSON.stringify(this.info()))
  },
  gift(){
    const item=shops[2].item
    save.pots=[item.id]
    persist()
    return item
  },
  wait(work){
    save.errand=work?'夏の草刈り':''
    save.minute=1150
    this.tick(.03)
  },`
await playTest(
  {
    name: 'home-walk',
    harness,
    touch: true,
    viewport: { width: 390, height: 744 },
    transform(code, id) {
      if (id.endsWith('/sound.js'))
        return code.replace(
          /export function line\([^)]*\)\s*\{/,
          (m) =>
            m + "if(name==='haru-home')window.returns=(window.returns||0)+1;",
        )
    },
  },
  async ({ page, shot }) => {
    const key = (k) => page.keyboard.press(k)
    const button = (label) =>
      page
        .locator('#panel button')
        .filter({ hasText: label })
        .first()
        .tap({ timeout: 95000 })
    const info = () => page.evaluate(() => game.info())
    const move = async (axis, target) => {
      const sign = Math.sign(target - (await info())[axis])
      const direction =
        axis === 'u' ? (sign > 0 ? 'd' : 'a') : sign > 0 ? 's' : 'w'
      await page.keyboard.down(direction)
      await page.evaluate((args) => game.go(...args), [axis, sign, target])
      await page.keyboard.up(direction)
      await page.evaluate(() => game.tick(0.28))
      const state = await info()
      assert.ok(Math.abs(state[axis] - target) < 0.1, JSON.stringify(state))
      return state
    }
    async function visible(kind) {
      const point = await page.evaluate((k) => game.roomView(k), kind)
      console.log('furniture', kind, point)
      assert.ok(
        point.x > 0.2 && point.x < 0.8 && point.y > 0.2 && point.y < 0.735,
      )
    }
    await key('Escape')
    await button('家に帰る')
    assert.equal((await info()).pin, 'ハルの家')
    await shot('home-map', false)
    await button('散策先を選ぶ')
    await shot('home-sights', false)
    await button('ハルの家')
    await button('里に戻る')
    assert.ok(!(await page.evaluate(() => game.approach())).visited)
    await shot('home-lane')
    await move('v', 1.32)
    await shot('home-threshold')
    await move('v', -0.69)
    const first = await info()
    console.log('arrival', first)
    assert.ok(first.inside && first.visited)
    assert.equal(first.voices, 1)
    assert.doesNotMatch(first.action, /絵付け/)
    await shot('home-entry')
    await move('v', -2.43)
    const table = await move('u', 1.65)
    assert.equal(table.action, '座卓でひと休み')
    await visible('rest')
    await shot('home-table')
    await page.tap('#use')
    assert.ok((await info()).active)
    await shot('home-rest', false)
    await button('12:00')
    assert.equal((await info()).minute, 720)
    await page.evaluate(() => game.wait(true))
    await key('e')
    assert.equal(await page.locator('#panel button').count(), 1)
    await button('立ち上がる')
    assert.equal((await info()).minute, 720)
    await page.evaluate(() => game.wait(false))
    await key('e')
    await shot('home-night', false)
    await button('06:30')
    assert.equal((await info()).minute, 390)
    await move('u', -0.08)
    await move('v', -5.91)
    const shelf = await move('u', 1.65)
    console.log('cabinet', shelf)
    assert.equal(shelf.action, '飾り棚を見る')
    await visible('shelf')
    await shot('home-shelf')
    await key('e')
    assert.equal((await info()).display, 2962)
    await shot('home-plate', false)
    await button('次へ')
    assert.equal((await info()).display, 2962)
    await button('詳しく見る')
    await page.waitForSelector('#porcelain [data-view="close"]', {
      timeout: 95000,
    })
    await shot('home-detail', false)
    await page.tap('#porcelain [data-view="close"]')
    assert.equal(
      await page.locator('#panel .stay-item strong').textContent(),
      '色絵蜘蛛巣紅葉文皿',
    )
    await button('飾る')
    assert.equal((await info()).display, 2965)
    const owned = await page.evaluate(() => game.gift())
    await key('e')
    await key('ArrowLeft')
    await key('ArrowLeft')
    assert.equal(
      await page.locator('#panel .stay-item strong').textContent(),
      owned.product,
    )
    await shot('home-vase', false)
    await button('飾る')
    assert.equal((await info()).display, owned.id)
    await key('e')
    await button('次へ')
    await key('Escape')
    assert.equal((await info()).display, owned.id)
    await move('u', 0.03)
    await move('v', 1.8)
    const back = await move('v', -1.77)
    assert.equal(back.voices, 1)
    assert.equal(back.display, owned.id)
    console.log('PASS', back)
  },
)
