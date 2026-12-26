// Play on the production map with a repeatable boar path. Drive the village and
// lookout clocks in small steps so SwiftShader can also run the full sequence.
import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'

const root = new URL('../', import.meta.url).pathname
const shots = process.argv.includes('--shots')
const wide = process.argv.includes('--wide')
const out = root + (wide ? 'test-runs-wide' : 'test-runs')
if (shots) mkdirSync(out, { recursive: true })
const simulation = `
window.village = {
  draw:render,
  sunsetShower(){
    save.minute=1145
    changeWeather()
    weatherTime(4)
    lighting()
  },
  loaded(){return readProgress(6,[]).tale.hunt},
  state(){
    return {
      mode, x:player.x,z:player.z, yaw, action:$('action').dataset.label,
      pin:pin?.name, hero:hero.g.visible, talk:!!talkShot, hidden:$('hud').inert,
      resident:$('panel').dataset.resident, title:$('panel-title')?.textContent,
      hunt:save.tale.hunt, motifs:save.tale.motifs, money:save.money, step:save.step,
      minute:save.minute, fov:camera.fov, zoom:camera.zoom, active:!!$('hunt'),
      night, muted:audio.muted, exposure:solar.twilight.value,
      pose:[...camera.position.toArray(),...camera.quaternion.toArray()],
      playerBlocked:collides(player.x,player.z,.31), rain:solar.showers.value,
    }
  },
  simulate(seconds){
    while(seconds>1e-6){
      const dt=Math.min(.025,seconds)
      if(!mode)update(dt)
      else if(mode==='dialogue'&&speaking)converse(dt)
      seconds-=dt
    }
  },
  approach(back){
    const target=back ? hunter: pin
    if(!target)throw new Error('No path marker')
    for(let i=0;i<900&&dist(target)>1.76;i++){
      yaw=Math.atan2(player.x-target.x,player.z-target.z)
      update(.025)
    }
    return dist(target)
  }
}
$('loading').hidden=true
window.village.simulate(.07)
`
const lookClock = `
let next=null,now=0
function requestAnimationFrame(fn){next=fn;return 1}
function cancelAnimationFrame(){next=null}
window.tick=n=>{while(next&&n-->0){let f=next;next=null;f(now+=50)}}
`
const inspect = `
window.roundState=()=>({
  time:r.time, outcome:r.outcome, paused, disposed, shot, zoomed, practice,
  point:new T.Vector3(0,.51,0).applyMatrix4(boar.base.matrixWorld).project(camera).toArray()
})
return { dispose }`
const server = await createServer({
  root,
  cacheDir: 'node_modules/.vite-hunt-test',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  plugins: [
    {
      name: 'hunt-test',
      enforce: 'pre',
      transform(source, id) {
        if (id === root + 'hunt/hunt.js')
          return (
            lookClock +
            source
              .replace('random = Math.random', 'random = () => 0')
              .replace(
                '    draw(elapsed)',
                '    window.drawWatch=()=>draw(elapsed)',
              )
              .replace('return { dispose }', inspect)
          )
        if (id === root + 'main.js')
          return source.split('renderer.setAnimationLoop')[0] + simulation
      },
    },
  ],
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
})
const page = await browser.newPage({
  viewport: wide ? { width: 844, height: 390 } : { width: 390, height: 690 },
  hasTouch: true,
  isMobile: true,
})
const errors = []
page.setDefaultTimeout(45000)
page.on('pageerror', (e) => {
  console.error(e.stack.slice(0, 720))
  errors.push(e.message)
})
page.on('console', (e) => {
  if (e.type() === 'error' && !/websocket|favicon/i.test(e.text())) {
    console.error(e.text().slice(0, 400))
    errors.push(e.text())
  }
})
const state = () => page.evaluate(() => village.state())
const saved = () => page.evaluate(() => village.loaded())
const sim = (seconds) => page.evaluate((s) => village.simulate(s), seconds)
const tick = (count) => page.evaluate((n) => tick(n), count)
const round = () => page.evaluate(() => roundState())
const button = (name) =>
  page
    .locator('#panel')
    .getByRole('button', { name, exact: true })
    .tap({ timeout: 10000 })
const act = (name) =>
  page.locator('#hunt [data-act="' + name + '"]').tap({ timeout: 7000 })
const use = () => page.locator('#use').tap({ timeout: 7000 })
const ready = () =>
  page.waitForFunction(() => window.roundState && !roundState().disposed)
async function shot(name, draw = false, required = false) {
  if (!shots && !required) return
  if (draw)
    await page.evaluate(() =>
      village.state().active ? drawWatch() : village.draw(),
    )
  if (shots) await page.screenshot({ path: out + '/' + name + '.png' })
}
function verifyScene(a, b) {
  for (const key of [
    'step',
    'money',
    'minute',
    'fov',
    'zoom',
    'pose',
    'hero',
    'talk',
    'x',
    'z',
    'rain',
    'night',
  ]) {
    assert.deepEqual(b[key], a[key], key + ' was not restored')
  }
  assert.equal(b.active, false)
}
async function hit(capture = false, keyboard = false) {
  await ready()
  await tick(134)
  const point = await page.evaluate(() => {
    const p = roundState().point
    return [
      Math.round(innerWidth * 0.5 * (1 + p[0])),
      Math.round(innerHeight * 0.5 * (1 - p[1])),
    ]
  })
  if (capture) await shot('watch', true)
  await page.touchscreen.tap(...point)
  await tick(7)
  if (keyboard) await page.keyboard.press('KeyZ')
  else await act('zoom')
  await tick(9)
  if (keyboard) await page.keyboard.down('Shift')
  else await act('focus')
  await tick(8)
  if (capture) await shot('scope', true, true)
  if (keyboard) {
    await page.keyboard.press('Space')
    await page.keyboard.up('Shift')
  } else await act('shoot')
  await tick(57)
  assert.equal((await round()).outcome?.score, 300)
  assert.equal((await state()).active, false)
}
try {
  await page.goto(
    'http://127.0.0.1:' + server.httpServer.address().port + '/#hunt',
  )
  await page.waitForFunction(() => window.village !== undefined, null, {
    timeout: 120000,
  })
  await page.waitForLoadState('networkidle')
  const first = await state()
  console.log('Landing', first.action, first.x, first.z)
  assert.equal(first.playerBlocked, false)
  assert.equal(first.action, '修一と山道の見回り')
  await shot('entrance', true, true)
  await page.keyboard.press('KeyM')
  await button('散策先を選ぶ')
  await button('猟師の見張り場')
  assert.equal((await state()).pin, '猟師の見張り場')
  await shot('map')
  await button('里に戻る')
  await use()
  await sim(0.75)
  await shot('meeting', true)
  await button('立ち話')
  assert.equal((await state()).resident, '15')
  await button('じゃあ、また')
  await sim(0.4)
  await use()
  await button('跡を追う')
  for (let i = 1; i <= 4; i++) {
    const { pin, hunt } = await state()
    assert.equal(hunt.stage, i)
    await page.keyboard.down('KeyW')
    const distance = await page.evaluate(() => village.approach())
    await page.keyboard.up('KeyW')
    await sim(0.4)
    const reached = await state()
    console.log(pin, Math.round(distance * 100) / 100, 'm', reached.action)
    assert.ok(distance < 1.78, 'blocked on the path towards ' + pin)
    assert.equal(reached.playerBlocked, false)
    await shot('trail' + i, true)
    Object.assign(reached, await state())
    await use()
    assert.equal((await state()).title, pin)
    await shot('note' + i)
    if (i < 4) {
      await button('いったん戻る')
      verifyScene(reached, await state())
      assert.equal((await saved()).stage, i)
      await page.keyboard.press('KeyE')
      await page.keyboard.press('Enter')
      assert.equal((await saved()).stage, i + 1)
    }
    if (i === 1) {
      await page.keyboard.down('KeyW')
      await page.evaluate(() => village.approach(true))
      await page.keyboard.up('KeyW')
      await sim(0.3)
      await use()
      await button('続きから調べる')
      assert.equal((await state()).pin, '掘り返された土')
    }
  }
  await page.evaluate(() => village.sunsetShower())
  const before = await state()
  assert.equal(before.rain, 1)
  assert.equal(before.night, 1)
  await button('練習する')
  await ready()
  await tick(22)
  assert.equal((await state()).hero, false)
  assert.equal((await state()).night, 0)
  assert.equal((await state()).rain, 0)
  await act('sound')
  await tick(2)
  assert.equal((await state()).muted, !before.muted)
  await page.keyboard.press('Escape')
  const paused = await round()
  assert.ok(paused.paused)
  await tick(490)
  assert.equal((await round()).time, paused.time)
  await shot('pause')
  await act('resume')
  await tick(10)
  await act('close')
  await act('quit')
  const exited = await state()
  verifyScene(before, exited)
  assert.equal(exited.mode, '')
  assert.equal(exited.muted, !before.muted)
  assert.equal(
    await page.locator('#waves').getAttribute('d'),
    'M16 9l6 6m0-6-6 6',
  )
  assert.equal(exited.hidden, false)
  assert.equal(exited.pin, undefined)
  await use()
  await button('練習する')
  await hit(true)
  const practice = await state()
  verifyScene(before, practice)
  assert.deepEqual(practice.hunt, { stage: 4, best: 0, rewarded: false })
  await shot('practice')
  await button('本番に挑む')
  await ready()
  await tick(650)
  const timeout = await state()
  assert.equal(timeout.title, '森に帰った')
  assert.deepEqual(timeout.hunt, practice.hunt)
  await shot('timeout')
  await button('もう一度')
  await hit()
  const success = await state()
  verifyScene(before, success)
  assert.deepEqual(success.hunt, { stage: 4, best: 300, rewarded: true })
  assert.equal(success.motifs.filter((item) => item === '山桜').length, 1)
  assert.ok(await page.locator('.hv-award').isVisible())
  await shot('reward')
  await button('もう一度')
  await hit(false, true)
  assert.deepEqual(await saved(), success.hunt)
  assert.deepEqual((await state()).motifs, success.motifs)
  assert.equal(await page.locator('.hv-award').count(), 0)
  await button('山道に戻る')
  const back = await state()
  verifyScene(before, back)
  assert.equal(back.hidden, false)
  assert.equal(back.mode, '')
  assert.equal(back.step, first.step)
  assert.equal(back.money, first.money)
  await sim(0.2)
  await page.keyboard.press('KeyE')
  assert.equal((await state()).mode, 'hunt-note')
  await page.keyboard.press('Escape')
  assert.equal((await state()).hidden, false)
  await page.keyboard.press('KeyM')
  assert.equal((await state()).mode, 'map')
  assert.deepEqual(errors, [])
  console.log(
    'OK: practice, interruption, timeout, reward, retries, map and controls',
    back.hunt,
  )
} catch (e) {
  if (await page.evaluate(() => !!window.village)) {
    console.log(await state())
    if (shots) await shot('error')
  }
  throw e
} finally {
  await browser.close()
  await server.close()
}
