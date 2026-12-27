// Drive a single saved game through every region, three endings, a reload
// while young, and a second unclaimed save. No state shortcuts in the build.
import assert from 'node:assert/strict'
import { playTest } from './game-test.mjs'
import { echoSite, notes, bearing } from '../tale/echoRules.js'
import { futureSites, rings, leaves, look } from '../tale/futureRules.js'
import {
  hauntSites,
  steps,
  lampPositions,
  wrongWay,
  blueBell,
  lane,
  heading,
} from '../tale/hauntRules.js'
import { readTale } from '../tale/chronicle.js'
import { scenes, lookout } from '../scrapbook.js'

const harness = `
  point(site){
    const g=site||goal()
    const near=g===potter.g.position||g===girl.g.position||g===widow.g.position||g===side[1].npc.g.position
    const person=[potter,girl,widow,side[1].npc].some(a=>Math.hypot(a.g.position.x-g.x,a.g.position.z-g.z)<.55)
    const x=g.x,z=g.z+((near||person)?1.46:0)
    release()
    player.set(x,footLevel(x,z),z)
    yaw=hero.g.rotation.y=g.yaw??0
    pitch=g.pitch??.15
    hero.motion.reset()
    armLength=3.61
    testTick(.17)
    interact()
    return this.info()
  },
  view(a){
    yaw=a
    testTick(.04)
  },
  info(){
    const g=goal()
    return {
      ...this.state,young:!!hero.young,minute:save.minute,money:save.money,tale:save.tale,
      site:g&&[g.name,g.x,g.z],here:player.toArray(),visible:hero.g.visible,
      text:$('goal').textContent,body:$('overlay').hidden?'':$('panel').innerText.slice(0,140)
    }
  },
  film(seconds){
    if(!story.movie)throw new Error('no movie')
    t+=seconds
    story.tick(seconds)
    if(story.movie){
      story.beforeCamera(t,pos(),false)
      frameCamera()
    }
    return this.info()
  },
  init(){
    save.step=4
    hud()
    persist()
    return this.point()
  },
  guide(){return [destination()?.name,$('goal').textContent]},
`

const touch = !!process.env.PHONE
await playTest(
  {
    name: 'tale',
    harness,
    touch,
    viewport: touch ? { width: 393, height: 738 } : { width: 984, height: 586 },
    transform(code, id) {
      if (id.endsWith('/tale/echo.js'))
        return code.replace('random = Math.random', 'random = () => 0')
    },
  },
  async ({ page, shot }) => {
    const state = () => page.evaluate(() => game.info())
    const tick = (n) => page.evaluate((n) => game.tick(n), n)
    const arrive = (site) => page.evaluate((q) => game.point(q), site)
    const lookAt = (y) => page.evaluate((a) => game.view(a), y)
    const film = (n) => page.evaluate((s) => game.film(s), n)
    const keys = async (...seq) => {
      for (const key of seq) await page.keyboard.press(key)
    }
    const click = async (sel) => {
      await page.locator(sel).first().click({ timeout: 16000 })
    }
    const enter = () => click('#panel > button.primary')
    const use = async (expect) => {
      const s = await state()
      if (s.mode || !s.action || !s.action.includes(expect)) {
        throw new Error('Wanted ' + expect + ' at ' + JSON.stringify(s))
      }
      console.log('use', s.action)
      await click(touch ? '#use' : '#action')
    }
    const diary = () => keys('j')
    const select = async (id) => {
      await click('#panel .diary-motifs [data-id="' + id + '"]')
      await enter()
    }
    const pause = async () => {
      await keys('Escape')
      await tick(0.1)
    }
    const ageMenu = async (age) => {
      const before = await state()
      if (touch) await page.locator('#pause').tap()
      else await keys('Escape')
      const button = page.getByRole('button', { name: /^(17|77)歳の姿に/ })
      if (!age) {
        assert.equal(await button.count(), 0)
        return pause()
      }
      assert.equal(
        await button.textContent(),
        age === 17 ? '17歳の姿にする' : '77歳の姿に戻す',
      )
      if (touch) await button.tap()
      else await button.click()
      const after = await state()
      assert.equal(after.mode, '')
      assert.equal(after.young, age === 17)
      assert.equal(after.money, before.money)
      assert.deepEqual(after.here, before.here)
      assert.deepEqual(after.tale, { ...before.tale, freeYoung: age === 17 })
      await tick(0.18)
      assert.equal(
        await page.evaluate(() => game.hero.school.skirt.visible),
        age === 17,
      )
    }
    const reload = async () => {
      const prev = await state()
      await page.reload({ waitUntil: 'networkidle' })
      await page.waitForFunction(() => window.game)
      const now = await state()
      assert.equal(now.step, prev.step)
      assert.equal(now.money, prev.money)
      assert.deepEqual(now.tale, readTale(prev.tale, prev.step))
      assert.equal(now.young, prev.young)
      console.log('restored', now.tale.stage, now.tale.route, now.young)
    }
    const route = async (name, pattern) => {
      await arrive()
      await use('図案')
      await click('#panel .diary-motifs [data-id="' + pattern + '"]')
      await shot('choices-' + name, false)
      await click('#panel .diary-path [data-id="' + name + '"]')
      assert.equal((await state()).tale.route, name)
      await enter()
    }
    const checkAlbum = async (locked, high = false) => {
      await arrive(high ? lookout : scenes.find((s) => s.id === 'field'))
      const before = await state()
      await keys('b')
      await click('[data-photo="field"]')
      if (high)
        await page.getByRole('button', { name: '高台からの眺め' }).click()
      const choices = await page.locator('#panel > button').allTextContents()
      assert.ok(choices.includes('ここで撮影する'))
      assert.equal(choices.includes('晴れた朝に撮る'), !locked)
      await keys('Escape')
      assert.equal((await state()).minute, before.minute)
    }
    const finish = async (name, first) => {
      console.log('last act', name)
      await arrive()
      await use('千夏')
      const money = (await state()).money
      await enter()
      const s = await state()
      assert.equal(s.step, 6)
      assert.equal(s.money, money + (first ? 1500 : 0))
      assert.equal(s.mode, 'story-movie')
      assert.ok(s.tale.endings.includes(name))
      await film(3.54)
      await shot('bell-' + name)
      if (first) {
        await film(1.73)
        await shot('wish')
        await film(3.1)
      } else await keys('Escape')
      assert.equal((await state()).mode, '')
      await tick(0.5)
      assert.ok((await state()).visible)
      await shot('fireworks-' + name)
    }
    const replay = async () => {
      await diary()
      assert.equal((await state()).mode, 'story-book')
      await enter()
      await enter()
      await pause()
      assert.equal((await state()).step, 5)
      await tick(0.33)
    }
    try {
      await ageMenu(null)
      await checkAlbum(false)
      await page.evaluate(() => game.init())
      await use('清さん')
      await enter()
      assert.equal((await state()).mode, 'story-book')
      await shot('diary-start', false)
      await select('楓')
      await arrive()
      await use('版木')
      await shot('ink', false)
      await keys('Space', 'Space', 'Space', 'Space', 'Space', 'Enter')
      assert.equal((await state()).tale.east, 1)
      await arrive()
      await use('絵馬')
      await keys(
        '1',
        '3',
        '2',
        '6',
        '3',
        '6',
        '4',
        '5',
        '5',
        '6',
        'Enter',
        'Enter',
      )
      assert.deepEqual((await state()).tale.motifs, ['楓'])
      await select('蓮')
      await arrive()
      await use('水番')
      await enter()
      await tick(0.31)
      assert.equal((await state()).tale.north, 1)
      assert.ok((await state()).action.includes('梨'))
      await arrive()
      await use('水路')
      await page
        .locator('.wk-stage')
        .waitFor({ state: 'attached', timeout: 10000 })
      await keys(
        '1',
        '1',
        '2',
        '2',
        '3',
        'Enter',
        '1',
        '1',
        '2',
        '3',
        '3',
        '4',
        '5',
        'Enter',
        'Enter',
      )
      assert.deepEqual((await state()).tale.motifs, ['楓', '蓮'])
      await select('千鳥')
      await arrive()
      await use('滝の音')
      await tick(3.95)
      for (const i of [1, 0, 2]) {
        await lookAt(bearing(echoSite, notes[i]))
        await tick(0.25)
        await keys('q')
        await tick(1.94)
        if (i === 0) await shot('south')
      }
      await tick(1.66)
      assert.deepEqual((await state()).tale.motifs, ['楓', '蓮', '千鳥'])
      await enter()
      await route('time', '千鳥')
      await arrive()
      await use('試作')
      await tick(4.02)
      assert.equal((await state()).mode, 'story-movie')
      await film(1.2)
      await film(2.6)
      await shot('time-change')
      await film(3.32)
      await shot('seventeen')
      await film(1.83)
      assert.ok((await state()).young)
      await enter()
      if (!process.env.FAST) await reload()
      await checkAlbum(true)
      await arrive(futureSites[1])
      await page.keyboard.down('d')
      await tick(1.2)
      await page.keyboard.up('d')
      await tick(0.93)
      if (!(await state()).action.includes('音を拾う')) {
        console.log('adjusting bridge')
        await arrive({ ...futureSites[1], z: rings.z })
        await tick(0.65)
      }
      await shot('bridge')
      await use('音を拾う')
      await tick(3.6)
      await arrive()
      await lookAt(look(futureSites[2], leaves))
      await tick(0.9)
      await shot('paddy')
      await use('音を拾う')
      await tick(3.7)
      await enter()
      await arrive()
      await use('割印')
      await enter()
      await page
        .locator('#pair-title')
        .waitFor({ state: 'visible', timeout: 10000 })
      await keys(
        'd',
        'd',
        'd',
        ...Array(4).fill('ArrowLeft'),
        'a',
        'a',
        'a',
        ...Array(4).fill('ArrowRight'),
        '1',
        '2',
        '3',
        '4',
        '5',
      )
      await shot('pair', false)
      await keys('Enter')
      assert.equal((await state()).tale.stage, 4)
      await enter()
      await enter()
      await arrive()
      await tick(0.5)
      for (let i = 0; i < 2; i++) {
        const found = await page.evaluate(() => {
          for (let j = 0; j < 40; j++) {
            game.tick(0.108)
            if (document.body.innerText.includes('いま、音を合わせて。'))
              return true
          }
          return false
        })
        assert.ok(found)
        await tick(0.125)
        await use('音を合わせる')
        await tick(0.74)
      }
      await tick(8.58)
      await film(7)
      await shot('seventy-seven')
      await keys('Escape')
      assert.equal((await state()).young, false)
      await enter()
      await enter()
      await finish('time', true)
      await ageMenu(17)
      if (!process.env.FAST) await reload()
      await ageMenu(77)
      await ageMenu(17)
      await replay()
      await route('time', '千鳥')
      assert.equal((await state()).young, false)
      await ageMenu(null)
      await diary()
      for (let i = 0; i < 2; i++)
        await page.getByRole('button', { name: '分かれ道に戻る' }).click()
      await pause()
      assert.equal((await state()).young, true)
      await ageMenu(77)
      await route('night', '蓮')
      await checkAlbum(true, true)
      await arrive()
      await use('耳を澄ます')
      for (const p of steps.slice(0, 11)) {
        await arrive({ ...p, yaw: 0.71, pitch: 0.27 })
        await tick(0.28)
      }
      await arrive()
      await tick(1.69)
      await shot('steps')
      await use('足跡')
      await arrive({ ...lampPositions[wrongWay], yaw: 0.15, pitch: 0.31 })
      await use('提灯')
      await arrive()
      await lookAt(heading(hauntSites[3], blueBell))
      await tick(5.92)
      await lookAt(heading(hauntSites[3], lane))
      await tick(3.14)
      await shot('shade')
      await use('声をかける')
      await tick(3.5)
      await enter()
      await finish('night', false)
      await replay()
      await route('hearth', '楓')
      await page
        .locator('#paint-title')
        .waitFor({ state: 'visible', timeout: 10000 })
      const hold = async (cond) => {
        await page.keyboard.down('Space')
        await page.waitForFunction(cond, null, { timeout: 12000 })
        await page.keyboard.up('Space')
      }
      await hold(
        () => document.querySelector('[data-paint]').dataset.step === '1',
      )
      await hold(
        () => document.querySelector('[data-paint]').dataset.paint === 'wash',
      )
      await shot('drawing', false)
      for (const n of ['1', '2']) {
        await keys(n)
        await hold(() =>
          document
            .querySelector('#paint-help')
            .textContent.includes('筆を離そう'),
        )
      }
      await click('[data-pt=finish]')
      await enter()
      await finish('hearth', false)
      const result = await state()
      assert.deepEqual(result.tale.endings, ['time', 'night', 'hearth'])
      await diary()
      await shot('book-end', false)
      console.log(
        'PASS three routes, payouts, all motifs without hunting',
        result.money,
      )
    } catch (error) {
      console.error(JSON.stringify(await state()))
      console.error((await page.locator('body').innerText()).slice(-510))
      await shot('story-error', false)
      throw error
    }
  },
)
