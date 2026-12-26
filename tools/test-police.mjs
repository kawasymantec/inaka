// Bring the officer into range, then let the usual pursuit, fine,
// animation and input handlers take over. SHOTS optionally saves each cut.
import assert from 'node:assert/strict'
import { playTest } from './game-test.mjs'

const harness = `
  encounter({drive=false,cause='damage',stars=1,money=3000,escape=false,passenger=false}){
    clearSky()
    player.set(84.7,footing(84.7,61),61)
    yaw=hero.g.rotation.y=.3
    hero.motion.reset()
    hero.g.visible=!drive
    driving=drive
    speed=0
    save.money=money
    save.minute=drive?976:681
    persist()
    if(cause==='cargo'){
      job=2
      limit=43
      cargo.visible=true
    }
    alertCop(stars,cause)
    const a=pos(),r=drive?1.57:escape?47:1.12
    const angle=drive?car.rotation.y+(passenger?-1:1)*Math.PI/2:1.96
    const x=a.x+r*sin(angle),z=a.z+r*cos(angle)
    police.g.position.set(x,ground(x,z),z)
    return this.after(.63)
  },
  after(seconds){
    testTick(seconds)
    const saved=JSON.parse(localStorage.getItem(saveKey))
    return {...this.state,active:!!stopScene,cop:police.g.visible,hero:hero.g.visible,
      inert:$('hud').inert,cargo:cargo.visible,money:save.money,stored:saved?.money,
      stopped:document.querySelectorAll('#stopped').length,bar:document.body.classList.contains('in-stop'),
      palm:police.hands[1].children[0].morphTargetInfluences[0]}
  },
  composition(){
    frameCamera()
    camera.updateMatrixWorld()
    const face=actor=>actor.head.localToWorld(new T.Vector3(0,actor===hero?61:28,-3)).project(camera).toArray()
    // Measure the fingers after the stop gesture's morph target and rig.
    const hand=police.hands[1].children[0],point=new T.Vector3(),bounds=new T.Box3()
    hand.updateWorldMatrix(true,false)
    for(let i=0;i<hand.geometry.attributes.position.count;i++){
      hand.getVertexPosition(i,point)
      bounds.expandByPoint(point.applyMatrix4(hand.matrixWorld).project(camera))
    }
    const body=crowd.parked()
    const driver=new T.Vector3(body.x+.34*body.c-.84*body.s,car.position.y+1.43,body.z-.34*body.s-.84*body.c)
    return {cop:face(police),haru:hero.g.visible?face(hero):null,driver:driving?driver.project(camera).toArray():null,
      left:bounds.min.x,right:bounds.max.x,top:bounds.max.y,bottom:bounds.min.y}
  },
`
const cargo = { drive: true, cause: 'cargo', stars: 3, money: 457 }
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null
await playTest(
  {
    name: 'police',
    harness,
    touch: true,
    viewport: { width: 990, height: 571 },
  },
  async ({ page, shot }) => {
    const input = page.keyboard
    const call = (method, arg) =>
      page.evaluate(([method, arg]) => game[method](arg), [method, arg])
    const tick = (s) => call('after', s)
    const talk = page.locator('#stopped .stop-line')
    const skip = page.locator('#stopped button')
    const cdp = await page.context().newCDPSession(page)
    const touch = (enabled) =>
      cdp.send('Emulation.setTouchEmulationEnabled', { enabled })
    const screen = async (width, height) => {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => new Promise(requestAnimationFrame))
    }
    async function enter(options = {}) {
      const s = await call('encounter', options)
      const rest = Math.max(
        0,
        (options.money ?? 3000) - (options.stars ?? 1) * 300,
      )
      assert.ok(s.active && s.inert && s.bar && s.cop)
      assert.equal(s.stopped, 1)
      assert.equal(s.money, rest)
      assert.equal(s.stored, rest)
      assert.equal(s.heat, 0)
      assert.equal(s.speed, 0)
      assert.equal(s.job, -1)
      assert.equal(s.cargo, false)
      assert.equal(s.palm, 1)
      assert.match(await talk.textContent(), /^駐在さん/)
      assert.equal(
        await page.locator('.stop-stars').getAttribute('aria-label'),
        '手配度 ' + (options.stars ?? 1),
      )
      return rest
    }
    async function view(name, close = false) {
      const box = await call('composition')
      const visible = ([x, y, z]) =>
        Math.abs(x) < 0.96 && Math.abs(y) < 0.9 && z < 1 && z > -1
      assert.ok(visible(box.cop), name + ' officer ' + box.cop)
      if (close) {
        const line = await talk.boundingBox()
        const bottom = ((1 - box.bottom) * page.viewportSize().height) / 2
        assert.ok(
          box.left > -1 && box.right < 1 && box.top < 1 && bottom < line.y,
          name + ' palm ' + JSON.stringify(box),
        )
      } else
        assert.ok(
          visible(box.haru || box.driver),
          name + ' Haru ' + JSON.stringify(box),
        )
      const clipped = await page.evaluate(() => {
        const panel = document.getElementById('stopped')
        const nodes = panel.querySelectorAll(
          '.stop-bar,.stop-line,.stop-slip,.stop-total',
        )
        return [...nodes]
          .filter((node) => {
            if (getComputedStyle(node).visibility === 'hidden') return false
            const r = node.getBoundingClientRect()
            return (
              r.left < 0 ||
              r.right > innerWidth ||
              r.top < 0 ||
              r.bottom > innerHeight
            )
          })
          .map((node) => node.className)
      })
      assert.deepEqual(clipped, [], name)
      if (!only || only.test(name)) await shot(name)
    }
    async function settled(options = {}) {
      await tick(1.78)
      assert.match(await talk.textContent(), /^ハル/)
      await tick(1.07)
      await page
        .locator('.stop-slip')
        .evaluate((o) => o.getAnimations().forEach((a) => a.finish()))
      assert.equal(await talk.isVisible(), false)
      assert.equal(await page.locator('.stop-slip').isVisible(), true)
      assert.equal(
        await page.locator('.stop-slip p').isVisible(),
        options.cause === 'cargo',
      )
      return page.locator('.stop-total b').allTextContents()
    }
    async function cleared(rest, drive = false) {
      const s = await tick(0.09)
      assert.ok(!s.active && !s.inert && !s.bar && !s.cop)
      assert.equal(s.stopped, 0)
      assert.equal(s.mode, '')
      assert.equal(s.palm, 0)
      assert.equal(s.hero, !drive)
      assert.equal(s.driving, drive)
      assert.equal(s.money, rest)
      assert.equal(s.stored, rest)
      assert.equal(s.heat, 0)
      assert.equal(s.job, -1)
    }
    await touch(false)
    let rest = await enter()
    assert.match(await talk.textContent(), /弁償/)
    await view('foot', true)
    await input.press('g')
    await input.press('q')
    assert.equal((await tick(0)).mode, '')
    assert.deepEqual(await settled(), ['−¥300', '¥2,700'])
    await view('receipt')
    await tick(1.5)
    await cleared(rest)
    for (const [key, cause] of [
      ['e', 'stone'],
      ['Space', 'bump'],
      ['Escape', 'collision'],
    ]) {
      rest = await enter({ cause, stars: 2, money: 600 })
      await input.press(key)
      await cleared(rest)
    }
    rest = await enter(cargo)
    assert.match(await talk.textContent(), /荷物/)
    await view('truck', true)
    assert.deepEqual(await settled(cargo), ['−¥457', '¥0'])
    await input.press('Enter')
    await cleared(rest, true)
    const free = await call('encounter', { escape: true, money: 789 })
    assert.ok(!free.active && !free.cop && !free.heat)
    assert.equal(free.money, 789)
    assert.equal(free.stored, 789)
    console.log(
      'PASS keyboard skips and automatic end, damage and cargo fines, escaping for free',
    )

    await touch(true)
    for (const [width, height] of [
      [740, 356],
      [390, 700],
    ]) {
      await screen(width, height)
      for (const options of [{}, cargo]) {
        const id = width + (options.drive ? '-truck' : '-foot')
        rest = await enter(options)
        await view(id, true)
        await tick(1.78)
        assert.match(await talk.textContent(), /^ハル/)
        await view(id + '-reply')
        if (options.drive) {
          await tick(1.07)
          await page
            .locator('.stop-slip')
            .evaluate((o) => o.getAnimations().forEach((a) => a.finish()))
          await view(id + '-receipt')
        }
        await skip.tap({ timeout: 7000 })
        await cleared(rest, !!options.drive)
      }
      console.log('PASS touch ' + width + ' × ' + height)
    }
    rest = await enter({ ...cargo, passenger: true })
    await view('390-passenger', true)
    await screen(740, 356)
    await view('reframed', true)
    await tick(1.78)
    await view('passenger')
    await screen(390, 700)
    await view('390-passenger-reply')
    await skip.tap({ timeout: 7000 })
    await cleared(rest, true)
    await screen(320, 568)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    rest = await enter({ stars: 3, money: 0, cause: 'stone' })
    assert.deepEqual(await settled(), ['¥0', '¥0'])
    await view('compact')
    await skip.tap({ timeout: 7000 })
    await cleared(rest)
    console.log(
      'PASS officer, fine and delivery, automatic end, keyboard and tap skip',
    )
  },
)
