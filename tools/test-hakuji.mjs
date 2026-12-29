import { playTest } from './game-test.mjs'
import assert from 'node:assert/strict'
import { support } from '../hakuji/support.js'
import { banks } from '../hakuji/soundBank.js'
import { theft, takedown } from '../hakuji/battleRules.js'
import {
  fieldEnd,
  overhead,
  ignition,
  shutters,
} from '../hakuji/launchMotion.js'

// Advance simulation time only. Inputs go through the same DOM pointers,
// ray tests, keyboard listeners and collision routines as the deployed game.
const harness = `
 world(){
   return { ...renderer.info.memory, lost:renderer.getContext().isContextLost() }
 },
 record(){
  return {
   data:JSON.stringify(save),x:player.x,y:player.y,z:player.z,
   yaw,pitch,room,armLength,heading:hero.g.rotation.y,young:hero.young,
   site:haruHome.near(player),visible:hero.g.visible
  }
 },
 pose(){
  return {phase:episode?.phase,state:mode,hero:hero.young,action:$('action').dataset.label}
 },
 skip(dt){
  const fight=episode?.phase==="fight";
  while(episode&&dt>.000001){
    episode.update(Math.min(.034,dt))
    if(fight&&episode?.phase!=="fight")break;
    dt-=.034
  }
  return this.pose()
 },
 show(){episode?.update(.001)},
 drawFirst(){
   const before=new Set(renderer.info.programs)
   const geometries=renderer.info.memory.geometries
   episode.update(.001)
   return {
     n:Number(document.querySelector('.hj-reel').dataset.cut),
     newShaders:renderer.info.programs.filter(p=>!before.has(p)).length,
     newGeometry:renderer.info.memory.geometries-geometries
   }
 }
`
await playTest(
  {
    name: 'hakuji',
    harness,
    touch: true,
    viewport: { width: 390, height: 780 },
    transform(code, id) {
      if (id.endsWith('/hakuji/preload.js'))
        // Freeze just the first load at the village shot. SwiftShader may
        // otherwise finish the rest before Playwright dispatches the tap.
        return code
          .replace(
            'progress(percent, label)',
            `
          progress(percent, label)
          if (window.holdForAbort && percent >= 50) {
            window.holdForAbort = false
            await new Promise(resolve=>signal.addEventListener('abort',resolve,{once:true}))
          }`,
          )
          .replace(
            'return session',
            'window.sets = () => [session.opening.size, !!session.down, !!session.pod, !!session.crew]; return session',
          )
      if (id.endsWith('/hakuji/episode.js'))
        return code.replace(
          /drawStage\(renderer,\s*stage\)/,
          'dt<=.0011 && drawStage(renderer,stage)',
        )
      if (id.endsWith('/hakuji/shots.js'))
        return code.replace(
          /const key\s*=\s*setFor\(n\)/,
          'if(dt>.0011)return; const key=setFor(n)',
        )
      if (id.endsWith('/hakuji/room.js'))
        return code.replace(
          /if\s*\(dirty\s*\|\|\s*aspect\s*!==\s*camera.aspect\)\s*draw\(\)/,
          'if(!active&&(dirty||aspect!==camera.aspect))draw()',
        )
    },
  },
  async ({ page, shot }) => {
    // Observe actual loop starts, including offsets on pause/resume. The short
    // ambience loops in the effects bank are all less than ten seconds.
    await page.evaluate(() => {
      window.bgm = []
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.loop && this.loopEnd > 20)
          window.bgm.push([Math.round(this.loopEnd), args[1]])
        return start.apply(this, args)
      }
    })
    const playing = async (end) =>
      page.waitForFunction((value) => window.bgm.at(-1)?.[0] === value, end)
    const music = async (title) => {
      await tap('.hj-menu')
      assert.equal(
        await page.locator('.hj-music').textContent(),
        title ? '音楽　魔王魂　「' + title + '」' : '',
      )
      await tap('#hjResume')
    }
    const tap = async (sel) =>
      page.locator(sel).first().tap({ timeout: 155000 })
    const wait = async (stage) =>
      page.waitForSelector('#hakuji[data-phase="' + stage + '"]', {
        timeout: 155000,
      })
    const snap = async (f) => {
      if (process.env.SHOTS) {
        await page.evaluate(() => game.show())
        await shot('hj-' + f, false)
      }
    }
    const phase = async (expected) => {
      const v = await page.evaluate(() => game.pose())
      console.log(v)
      assert.equal(v.phase, expected)
    }
    const at = async (dt) => page.evaluate((dt) => game.skip(dt), dt)
    const step = async (n) =>
      assert.equal(
        await page.locator('.hj-pilot').getAttribute('data-step'),
        String(n),
      )
    const press = async (key, d = 0) => {
      await page.keyboard.down(key)
      if (d) await at(d)
      await page.keyboard.up(key)
    }
    const record = async () => page.evaluate(() => game.record())
    const sets = () => page.evaluate(() => window.sets())
    const start = async () => {
      await tap('#panel .primary')
      await wait('news')
      assert.deepEqual(await sets(), [5, false, false, false])
      assert.equal(await page.locator('#hj-loading').count(), 0)
      await page.locator('.hj-reel[data-cut]').waitFor()
      assert.equal(await page.locator('.hj-reel img').count(), 0)
    }
    const sit = async () => {
      await tap('.hj-skip')
      await phase('seat')
      assert.deepEqual(await sets(), [0, false, false, false])
      await playing(56)
      await at(0.02)
      await snap('room')
      await tap('.hj-seat')
      await at(2.7)
      await snap('sit')
      assert.match(await page.locator('.hj-seat').textContent(), /^座る/)
      await tap('.hj-seat')
      await page.locator('.hj-reel[data-cut]').waitFor()
      assert.equal(await page.locator('.hj-reel img').count(), 0)
      await at(1.61)
      await phase('button')
      assert.deepEqual(await sets(), [0, true, true, false])
      await snap('button')
      await tap('.hj-seat')
      await at(0.27)
      assert.equal(await page.evaluate(() => window.bgm.at(-1)[0]), 56)
      await at(0.066)
      await playing(98)
      await phase('button')
      assert.deepEqual(await sets(), [0, true, true, false])
      await at(0.31)
      await phase('down')
      assert.deepEqual(await sets(), [0, false, true, false])
    }
    // Reproduce the normal menu route with the starting district already
    // uploaded. A fresh #hakuji tab never rendered these streets.
    await page.evaluate(() => game.render())
    await tap('#pause')
    await page.getByRole('button', { name: /特別編.*決戦！/ }).tap()
    const initial = await page.evaluate(() => game.world())
    assert.equal(initial.lost, false)
    const first = await record()
    assert.equal(first.site, 'tv')
    // Aborting after the real village shot was built must restore its
    // camera and player, and never start an abandoned reel on retry.
    await page.evaluate(() => {
      window.holdForAbort = true
    })
    console.log('Test cancellation during the first village shot')
    await tap('#panel .primary')
    await page.waitForFunction(
      () => document.querySelector('#hj-loading progress')?.value >= 50,
    )
    await shot('hj-loading', false)
    await tap('#hj-loading button')
    assert.equal(await page.locator('#hj-loading,#hakuji').count(), 0)
    assert.deepEqual(await record(), first)
    assert.deepEqual(await page.evaluate(() => window.bgm), [])
    await tap('#use')
    const requests = []
    page.on('request', (r) => {
      const file = new URL(r.url()).pathname.split('/').at(-1)
      if (/^(news|sortie)\.bin$|\.mp3$/.test(file)) requests.push(file)
    })
    await start()
    await playing(23)
    const opening = await page.evaluate(() => game.world())
    console.log('village and news GPU allocations', initial, opening)
    assert.equal(opening.lost, false)
    const files = [
      'news.bin',
      'sortie.bin',
      ...Object.keys(banks).map((name) => name + '.mp3'),
    ]
    for (const name of files)
      assert.equal(requests.filter((f) => f === name).length, 1, name)
    const beforeNews = requests.length
    await music('新たな危険')
    await snap('news')
    for (let n = 2; n <= 7; n++) {
      await press('Enter')
      if (n === 6)
        assert.equal(await page.evaluate(() => window.bgm.at(-1)[0]), 23)
      if (n >= 5) {
        const frame = await page.evaluate(() => game.drawFirst())
        console.log('opening', frame)
        assert.equal(frame.n, n)
        assert.equal(frame.newGeometry, 0)
        assert.ok(frame.newShaders <= 2)
      }
    }
    await playing(56)
    await music('進撃')
    await sit()
    await at(10.43)
    const intro = page.locator('.hj-giant[data-giant=guardian]')
    assert.equal(
      (await intro.textContent()).replace(/\s/g, ''),
      '秘窯の守護神白磁一号',
    )
    assert.equal(
      await intro.evaluate((el) => el.style.getPropertyValue('--strike')),
      '1',
    )
    await snap('hangar')
    await at(5.45)
    assert.equal(await intro.isVisible(), false)
    await snap('drop')
    await at(1.55)
    await snap('chair')
    await at(2.62)
    await snap('seal')
    await at(2.12)
    await phase('cockpit')
    await step(0)
    await at(4.91)
    await step(1)
    await snap('power')
    await tap('.hj-menu')
    assert.match(await page.locator('.hj-music').textContent(), /裸足の勇者/)
    await at(5)
    await step(1)
    await tap('#hjResume')
    const resumed = await page.evaluate(() => window.bgm.at(-1))
    assert.equal(resumed[0], 98)
    assert.ok(resumed[1] > 0)
    const visor = async (live) =>
      assert.equal(await page.locator('.hj-visor').isVisible(), live)
    const pilot = page.locator('.hj-pilot')
    const control = (i) => page.locator('.hj-contact[data-key="' + i + '"]')
    const mode = async (name) => {
      assert.equal(await pilot.getAttribute('data-mode'), name)
      await visor(name === 'ready')
    }
    const touch = async (i) => {
      const key = control(i)
      const { x, y, width, height } = await key.boundingBox()
      assert.ok(width >= 44 && height >= 44)
      assert.ok(x > 0 && y > 0 && x + width < 390 && y + height < 780)
      await page.touchscreen.tap(x + width / 2, y + height / 2)
    }
    await mode('power')
    const turn = async (x, y, dx, dy) => {
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + dx, y + dy, { steps: 5 })
      await page.mouse.up()
      await at(0.06)
    }
    // Dragging from a real switch is a pan, never an accidental press.
    const source = await control(0).boundingBox()
    await turn(
      source.x + source.width / 2,
      source.y + source.height / 2,
      -147,
      -81,
    )
    assert.ok(await control(0).isHidden())
    await at(2)
    await mode('power')
    await tap('.hj-reset')
    await at(0.09)
    await touch(0)
    await at(0.86)
    await snap('palm')
    await step(1)
    await at(1.84)
    await mode('auth')
    await snap('authenticated')
    await turn(62, 180, 250, 14)
    await press('r')
    await at(0.05)
    await at(2.19)
    await mode('log')
    await press('1')
    await press('e')
    await at(2.48)
    await mode('boot')
    await snap('online')
    await at(2.34)
    await mode('switches')
    assert.equal(await pilot.getAttribute('data-power'), '0')
    await snap('toggles')
    await touch(4)
    await at(0.72)
    assert.equal(await control(4).getAttribute('aria-checked'), 'true')
    await touch(4)
    await touch(1)
    await at(0.72)
    assert.equal(await pilot.getAttribute('data-power'), '9')
    await press('e')
    await touch(3)
    await touch(2)
    await at(0.39)
    await tap('.hj-menu')
    await at(9)
    assert.equal(await pilot.getAttribute('data-power'), '13')
    await tap('#hjResume')
    await at(1.7)
    await mode('inspect')
    assert.equal(await pilot.getAttribute('data-power'), '15')
    await snap('vent')
    await at(3.19)
    await snap('open')
    await press('e')
    await at(1.23)
    await mode('inspect')
    await snap('clench')
    await at(2.49)
    await mode('ready')
    assert.equal(await control(5).count(), 0)
    await snap('scan')
    await at(2.2)
    await phase('team')
    assert.deepEqual(await sets(), [0, false, true, true])
    const deck = await page.evaluate(() => game.drawFirst())
    console.log('bridge', deck)
    assert.equal(deck.n, 31)
    assert.equal(deck.newGeometry, 0)
    assert.equal(deck.newShaders, 0)
    await tap('.hj-skip')
    await phase('transfer')
    await at(2.71)
    await snap('release')
    await at(1.5)
    await snap('gantry')
    const hold = async (name) =>
      assert.equal(
        await page.locator('.hj-stage').getAttribute('data-interlock'),
        name,
      )
    await at(4.21)
    await hold('manual')
    await snap('advance')
    await press('x')
    await at(4)
    await hold('manual')
    assert.ok(await page.locator('.hj-skip').isHidden())
    const lever = await control('advance').boundingBox()
    assert.ok(lever && lever.width >= 44)
    await turn(lever.x + lever.width / 2, lever.y + lever.height / 2, 0, -73)
    await at(1.62)
    await hold('moving')
    await at(2.77)
    await visor(true)
    await snap('stride')
    await at(6.55)
    await snap('bulkhead')
    await at(2.1)
    await phase('openField')
    await tap('.hj-skip')
    await phase('up')
    assert.equal(await page.evaluate(() => window.bgm.at(-1)[0]), 98)
    await at(shutters[1].open + 0.4)
    await snap('field')
    await press('e')
    await at(fieldEnd - shutters[1].open - 0.58)
    await phase('up')
    await visor(false)
    await snap('shaft-open')
    await at(0.69)
    await hold('clearance')
    await snap('permission')
    await at(6.11)
    await hold('manual')
    await snap('launch')
    await press('ArrowLeft', 1.46)
    assert.ok(await control('launch').isHidden())
    await tap('.hj-menu')
    await at(5)
    await tap('#hjResume')
    await hold('manual')
    await press('r')
    await at(0.05)
    await touch('launch')
    await at(4.73)
    await hold('moving')
    await visor(true)
    await snap('ascent')
    await at(1.46)
    await visor(false)
    await snap('shaft')
    await at(overhead - ignition - 3.4)
    await visor(true)
    await snap('up')
    await at(0.95)
    await visor(false)
    await snap('shaft-sealing')
    await at(3.25)
    await phase('fight')
    await playing(99)
    await music('crisis')
    assert.deepEqual(requests.slice(beforeNews), [])
    await snap('battle')
    await tap('.hk-view')
    await at(0.11)
    await visor(true)
    await snap('in-seat')
    await turn(310, 245, -235, 28)
    assert.ok(await page.locator('.hk-recenter').isVisible())
    await tap('.hk-recenter')
    assert.ok(await page.locator('.hk-recenter').isHidden())
    await press('v')
    await at(0.11)
    await visor(false)
    await at(110)
    await phase('broken')
    await music('')
    await tap('.hj-skip')
    await phase('defeat')
    await snap('bad')
    assert.equal(await page.locator('.hj-end').textContent(), 'BAD END')
    await at(3.2)
    await phase(undefined)
    assert.deepEqual(await record(), first)
    await tap('#use')
    await start()
    await tap('.hj-menu')
    await tap('#hjQuit')
    assert.deepEqual(await record(), first)
    await press('e')
    await start()
    await sit()
    await tap('.hj-skip')
    await phase('cockpit')
    await at(4.91)
    await press('e')
    await at(9.34)
    await mode('switches')
    for (const k of ['2', '2', '4', '3', '1']) await press(k)
    await at(3.16)
    await mode('inspect')
    await at(7.6)
    await mode('ready')
    await at(2)
    await phase('team')
    await tap('.hj-skip')
    await phase('transfer')
    await tap('.hj-skip')
    await hold('manual')
    await at(0.83)
    await press('e')
    await at(1.42)
    await tap('.hj-skip')
    await phase('openField')
    await tap('.hj-skip')
    await phase('up')
    await tap('.hj-skip')
    await hold('clearance')
    await tap('.hj-skip')
    await hold('manual')
    await at(0.91)
    await press('e')
    await at(1.48)
    await tap('.hj-skip')
    await phase('fight')
    await playing(99)
    const special = () => tap('[data-act=special]')
    const duel = () => page.locator('.hk-duel').getAttribute('data-mode')
    await at(0.7)
    await press('w', 0.82)
    for (let i = 0; i < 4; i++) await press(i % 2 ? 'k' : 'j', 0.66)
    await at(0.05)
    await press('e', 0.85)
    assert.equal(await duel(), 'throw')
    await at(takedown.impact + 0.24 - 0.85)
    await snap('throw-impact')
    await at(takedown.unroll - takedown.impact - 0.24)
    assert.equal(await duel(), 'rise')
    await snap('throw-flank')
    await at(takedown.roar + 0.24 - takedown.unroll)
    await snap('throw-roar')
    await at(takedown.end - takedown.roar - 0.24 + 0.07)
    assert.equal(await duel(), 'fight')
    await press('w', 1.89)
    await at(0.05)
    await page.keyboard.down('d')
    await press('Space', 0.51)
    await page.keyboard.up('d')
    await at(0.31)
    for (let i = 0; i < 3; i++) await press('j', 0.65)
    await at(2.22)
    await snap('reach')
    await at(1.96)
    await snap('seize')
    await at(1.93)
    await snap('taken')
    await at(theft.end - 6.11)
    await snap('gate')
    assert.equal(await duel(), 'fight')
    for (let i = 0; i < 9; i++) {
      if (await page.locator('[data-act=special].hk-lit').count()) break
      await press(i % 2 ? 'k' : 'j', 0.66)
    }
    assert.match(
      await page.locator('[data-act=special] b').textContent(),
      /支援要請/,
    )
    assert.ok(await page.locator('[data-act=special].hk-lit').isVisible())
    await special()
    const charge = () => page.locator('[data-ui=charge]').textContent()
    let passed = 0
    for (const [time, name] of [
      [6.91, 'split'],
      [9.12, 'twins'],
      [14.3, 'west'],
      [17.16, 'plasma'],
      [20.61, 'rockets'],
      [23.92, 'brakes'],
      [27.49, 'return'],
      [33.29, 'barrage'],
    ]) {
      await at(time - passed)
      passed = time
      assert.equal(await duel(), 'allies')
      assert.ok(await page.locator('.hj-skip').isVisible())
      await snap(name)
    }
    const beforePause = await charge()
    await tap('.hj-menu')
    await at(3)
    assert.equal(await charge(), beforePause)
    await tap('#hjResume')
    if (process.env.SKIP_SUPPORT) await tap('.hj-skip')
    else await at(support.end - passed + 0.18)
    assert.ok(await page.locator('.hj-skip').isHidden())
    assert.equal(await duel(), 'aim')
    assert.equal(await charge(), '100%')
    await press('e', 0.8)
    assert.equal(await duel(), 'aim')
    await snap('aim')
    await tap('.hk-aim')
    await at(0.37)
    assert.equal(await duel(), 'aim')
    await at(0.36)
    assert.equal(await duel(), 'fire')
    assert.equal(
      await page.locator('[data-ui=lockState]').textContent(),
      'DOUBLE TARGET LOCKED',
    )
    await snap('locked')
    assert.match(
      await page.locator('[data-act=special] b').textContent(),
      /発射/,
    )
    await special()
    await at(1.42)
    await snap('barrel')
    await at(1.69)
    await music('')
    await snap('pilot')
    await at(0.91)
    await snap('cannon')
    await at(2.75)
    await phase('win')
    await at(3.9)
    await snap('struggle')
    await at(2.87)
    await snap('counter')
    await tap('.hj-skip')
    await phase('victory')
    await snap('good')
    await at(4.1)
    const outcome = await record()
    console.log('Returned to', outcome.x, outcome.z)
    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('inaka-summer-v1')),
    )
    assert.deepEqual(saved, {
      ...JSON.parse(first.data),
      minute: 390,
      hakujiCleared: true,
    })
    assert.deepEqual(outcome, { ...first, data: JSON.stringify(saved) })
    assert.equal(outcome.site, 'tv')
    assert.equal(
      (await page.evaluate(() => game.pose())).action,
      'テレビをつける',
    )
    await shot('hj-home')
    await tap('#use')
    assert.equal(
      await page.locator('#panel .primary').textContent(),
      'もう一度始める',
    )
    console.log(
      'PASS TV, cockpit touch and keys, hangar, battle, defeat rollback, abort and victory',
    )
  },
)
