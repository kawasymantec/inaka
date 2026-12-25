import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const prod = process.env.URL
const server = prod
  ? null
  : await createServer({
      server: { host: '127.0.0.1', port: 5199, strictPort: true, hmr: false },
      plugins: [
        {
          name: 'test-simulation',
          enforce: 'pre',
          transform(code, id) {
            if (id.endsWith('/main.js'))
              return (
                code.split('renderer.setAnimationLoop')[0] +
                `
 window.testGame={
 player,save,goal,extras,car,keys,delivery,roads:osm.roads,ground,collides,breakables,police,path,menu,close,
 get state(){return {driving,heat,chase,speed,mode,t,job,limit}},
 tick(seconds){for(let i=0;i<Math.ceil(seconds*50);i++)update(.02)},
 jumpTo(x,z,heading=0){player.set(x,ground(x,z),z);yaw=heading;release();interact()},
 render(){render();$('loading').hidden=true;return renderer.info.render},
 restore(){close();resetCar();clearHeat(false);save.step=0;hud()}
 };update(.015);render();$('loading').hidden=true`
              )
          },
        },
      ],
    })
await server?.listen()
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
})
const page = await browser.newPage({ viewport: { width: 1280, height: 768 } })
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 250))
})
let errors = []
page.on('pageerror', (e) => errors.push(e.stack))
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url() + ' ' + r.status())
})
try {
  await page.goto(prod || 'http://127.0.0.1:5199/', {
    waitUntil: 'networkidle',
  })
  const evaluate = (fn) => page.evaluate(fn)
  const screenshot = async (name) => {
    if (!prod) console.log(name, await evaluate(() => window.testGame.render()))
    if (process.env.SHOTS)
      await page.screenshot({
        path: process.env.SHOTS + '/' + name + '.jpg',
        quality: 94,
      })
  }
  assert.deepEqual(errors, [])
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 60000 })
  await screenshot('start')
  if (!prod) {
    const diagnostic = await evaluate(() => {
      const g = testGame,
        intersections = []
      for (let [id, path, kind] of g.roads)
        if (kind === 'secondary') {
          for (let n = 1; n < path.length; n++) {
            let [x, z] = path[n - 1],
              [X, Z] = path[n]
            for (let t = 0; t <= 1; t += 0.04) {
              let u = x + (X - x) * t,
                v = z + (Z - z) * t
              if (v < -1200 || v > 410) continue
              if (g.collides(u, v, 1.06)) {
                intersections.push([id, u | 0, v | 0])
                break
              }
            }
          }
        }
      return [
        g.extras().map((e) => [e.title, g.collides(e.x, e.z)]),
        intersections,
        g.delivery.map((e) => g.collides(e.x, e.z, 1.06)),
      ]
    })
    console.log('Collision checks', diagnostic)
    assert.ok(diagnostic[0].every(([, blocked]) => !blocked))
    assert.deepEqual(diagnostic[1], [])
    assert.ok(!diagnostic[2].includes(true))
  }
  await page.keyboard.press('m')
  assert.equal(await page.locator('#atlas').isVisible(), true)
  await page.keyboard.press('Escape')
  if (!prod) {
    await page.keyboard.down('w')
    await evaluate(() => testGame.tick(2.23))
    await page.keyboard.up('w')
    assert.match(await page.locator('#action').innerText(), /源さん/)
    await page.keyboard.press('e')
    assert.equal(await evaluate(() => testGame.state.mode), 'dialogue')
    await page.keyboard.press('e')
    assert.equal(await evaluate(() => testGame.save.step), 1)
    await evaluate(() => {
      let g = testGame
      g.jumpTo(87, 64)
    })
    await page.keyboard.press('f')
    assert.ok(await evaluate(() => testGame.state.driving))
    await page.keyboard.down('w')
    await evaluate(() => testGame.tick(2.52))
    await page.keyboard.up('w')
    console.log(
      'truck',
      await evaluate(() => [testGame.car.position.toArray(), testGame.state]),
    )
    assert.ok(
      await evaluate(
        () => testGame.car.position.z > 78 && testGame.state.heat === 0,
      ),
    )
    await screenshot('truck')
    await page.keyboard.press('f')
    assert.ok(!(await evaluate(() => testGame.state.driving)))
    await evaluate(() => {
      let g = testGame
      g.restore()
      g.jumpTo(75, -44)
    })
    await page.keyboard.press('q')
    await evaluate(() => testGame.tick(0.6))
    assert.ok(await evaluate(() => testGame.state.heat > 0))
    await evaluate(() => testGame.tick(9))
    assert.equal(await evaluate(() => testGame.state.heat), 0)
    assert.equal(await evaluate(() => testGame.save.money), 2700)
    await evaluate(() => {
      let g = testGame
      g.jumpTo(72, 53)
    })
    await page.keyboard.press('q')
    await evaluate(() => testGame.tick(0.5))
    assert.ok(await evaluate(() => testGame.state.heat > 0))
    await evaluate(() => {
      let g = testGame
      g.jumpTo(0, 38)
      g.tick(0.1)
    })
    assert.equal(await evaluate(() => testGame.state.heat), 0)
    await evaluate(() => {
      const g = testGame
      g.restore()
      g.car.position.set(73, g.ground(73, 8), 8)
      g.car.rotation.y = 0
      g.jumpTo(74.5, 8)
    })
    await page.keyboard.press('f')
    await page.keyboard.press('r')
    await page.keyboard.press('e')
    assert.equal(await evaluate(() => testGame.state.job), 1)
    const jobOutcome = await evaluate(() => {
      let g = testGame
      const trace = []
      const points = g.roads
        .find(([id]) => id === 425640691)[1]
        .slice(2)
        .concat(g.roads.find(([id]) => id === 420909935)[1])
      g.keys.add('KeyW')
      for (let [x, z] of points) {
        let last = Infinity
        for (let i = 0; i < 675; i++) {
          let p = g.car.position,
            d = Math.hypot(p.x - x, p.z - z)
          if (d < 0.35 || d > last + 0.1) break
          g.car.rotation.y = Math.atan2(p.x - x, p.z - z)
          last = d
          g.tick(0.02)
        }
        trace.push([
          x,
          z,
          ...g.car.position.toArray().map(Math.round),
          g.state.job,
          Math.round(g.state.limit),
        ])
        if (g.state.job < 0) break
      }
      g.keys.clear()
      return [
        g.state.job,
        g.save.runs,
        g.save.money,
        g.save.runs ? null : trace,
      ]
    })
    console.log('Delivery', jobOutcome)
    assert.deepEqual(jobOutcome, [-1, 1, 5200, null])
    await page.keyboard.press('f')
    const checks = await evaluate(() => {
      let g = testGame
      g.restore()
      const result = []
      for (let i = 0; i < 6; i++) {
        let a = g.goal(),
          path = g.path(g.player, a)
        result.push([
          path.length,
          g.collides(a.x, a.z),
          a.x,
          a.z,
          document.querySelector('#goal').textContent,
        ])
        g.jumpTo(a.x, a.z + 1.5)
        g.tick(0.1)
        document.querySelector('#action').click()
        document.querySelector('#panel .primary').click()
      }
      return result
    })
    console.log('Story', checks)
    assert.ok(checks.every(([length, blocked]) => length > 0 && !blocked))
    assert.equal(await evaluate(() => testGame.save.step), 6)
    await evaluate(() => {
      testGame.tick(2)
      document.querySelector('#toast').textContent = ''
    })
    await screenshot('festival')
    await page.evaluate(() => {
      testGame.jumpTo(-292, -725, 1.32)
      testGame.save.minute = 612
      testGame.tick(0.04)
    })
    await screenshot('fields')
    await evaluate(() => {
      for (let e of testGame.extras()) {
        testGame.jumpTo(e.x, e.z + 1)
        document.querySelector('#action').click()
        document.querySelector('#panel .primary').click()
      }
    })
    assert.equal(
      await evaluate(
        () => JSON.parse(localStorage.getItem('inaka-summer-v1')).extras.length,
      ),
      3,
    )
    await page.reload({ waitUntil: 'networkidle' })
    assert.equal(await evaluate(() => testGame.save.step), 6)
    await evaluate(() => {
      testGame.restore()
      testGame.save.minute = 570
      testGame.tick(0.1)
      document.querySelector('#toast').textContent = ''
    })
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(
    () => document.querySelector('body>canvas').clientWidth === 390,
  )
  await page.waitForTimeout(350)
  await screenshot('mobile')
  assert.ok(await page.isVisible('#stick'))
  assert.deepEqual(errors, [])
  console.log('PASS')
} finally {
  await browser.close()
  await server?.close()
}
