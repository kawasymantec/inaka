import assert from 'node:assert/strict'
import { playTest } from './game-test.mjs'
import { recorded } from '../voices.js'
import { residentTalk } from '../residents.js'
const harness = `
  greetings(){
    return residents.map((a,i)=>({index:i,p:a.g.position.toArray()}))
  },
  go(i){
    close()
    const a=residents[i],p=a.g.position
    save.step=6
    for(let j=0;j<18;j++){
      const u=j*Math.PI/9,x=p.x+1.54*Math.sin(u),z=p.z+1.54*Math.cos(u)
      if(!crowd.canStand(x,z,.304))continue
      player.set(x,footLevel(x,z),z)
      yaw=hero.g.rotation.y=u;pitch=.09
      hero.motion.reset()
      testTick(.023)
      interact()
      if(chats.check(i))return [player.toArray(),$('action').dataset.label]
    }
  },
  chat(i){ chats.speak(i); testTick(.53); frameCamera(); camera.updateMatrixWorld(); return !!speaking&&camera.matrixWorld.elements.every(Number.isFinite) },
  nearTalk(){return !!chats.check(5)},
  gate(){
    const p=residents[5].g.position
    this.go(5)
    car.position.lerpVectors(p,player,.5)
    car.rotation.y=0
    const blocked=chats.check(5)
    car.position.set(88.4,ground(88.4,64.1),64.1)
    const clear=chats.check(5)
    heat=1
    const hot=chats.offer(null,false)
    heat=0
    return [!!blocked,!!clear,hot]
  },
  line:audio.line,playing:()=>!!audio.currentSpeaker(),silence:audio.silence,mouth:()=>audio.mouth('haru'),
  get stepVoices(){return storyVoices},
  restore(){close();resetCar();save.step=0;hero.motion.reset();hud()}
`
await playTest(
  { name: 'talk', harness, viewport: { width: 390, height: 697 }, touch: true },
  async ({ page, shot }) => {
    const go = async (n) => page.evaluate((i) => game.go(i), n)
    const warnings = []
    const select = async (n) =>
      page.getByRole('button', { name: n, exact: true }).tap()
    const press = (key) => page.keyboard.press(key)
    const sides = await page.evaluate(() => game.greetings())
    assert.ok(sides.length >= 15)
    await page.evaluate(() => game.restore())
    await press('w')
    for (let i = 0; i < sides.length; i++) {
      const q = await go(i)
      if (!q) {
        warnings.push({ n: i, ...sides[i] })
        continue
      }
      const info = residentTalk(i, { step: 6 })
      const open = await page.evaluate((j) => game.chat(j), i)
      assert.ok(open)
      const body = page.locator('#panel')
      assert.match(await body.innerText(), new RegExp(info.name))
      if (i === 2)
        assert.equal(await page.evaluate(() => game.playing()), false)
      for (const topic of info.topics) {
        await select(topic.title)
        assert.ok((await body.innerText()).includes(topic.text))
        await select('ほかの話')
      }
      if ([0, 2, 5, 6, 9, 14].includes(i)) {
        await page.evaluate(() => game.tick(0.18))
        await shot('chat-' + i)
      }
      await select('じゃあ、また')
      assert.equal(await page.evaluate(() => game.playing()), false)
      console.log('town', i, info.name, q[1])
    }
    console.log('not reached', warnings)
    assert.deepEqual(warnings, [])
    const result = await page.evaluate(() => game.gate())
    assert.deepEqual(result, [false, true, ''])
    await go(5)
    await press('t')
    if (await page.locator('#panel.neighbours').isVisible())
      await select(residentTalk(5).name)
    assert.ok(await page.locator('#panel.town-chat').isVisible())
    const hint = residentTalk(5).topics.find((a) => a.place)
    assert.ok(hint)
    await select(hint.title)
    await select('地図で見る')
    assert.ok(await page.locator('#atlas').isVisible())
    await press('Escape')
    await page.evaluate(() => game.restore())
    const clips = await page.evaluate(async (list) => {
      const ok = []
      for (let name of list) {
        if (await game.line(name)) ok.push(name)
        game.silence()
      }
      return ok
    }, recorded)
    assert.deepEqual(clips, recorded)
    await page.evaluate(() => game.line('haru-answer'))
    await page.waitForFunction(() => game.mouth() > 0.07, {}, { timeout: 6000 })
    await page.locator('#sound').tap()
    assert.equal(await page.evaluate(() => game.playing()), false)
    await page.locator('#sound').tap()
    const ends = await page.evaluate(async () => {
      const p = game.line('kiyo-story')
      game.silence()
      await p
      return game.playing()
    })
    assert.equal(ends, false)
    assert.equal((await page.evaluate(() => game.stepVoices))[2], null)
    console.log(
      'PASS',
      sides.length,
      'residents and',
      clips.length,
      'clips, gates, topics, map and mute',
    )
  },
)
