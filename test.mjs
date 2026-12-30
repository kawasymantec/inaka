import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const prod = process.env.URL
const server = prod
  ? null
  : await createServer({
      cacheDir: 'node_modules/.vite-game-test',
      server: { host: '127.0.0.1', port: 5199, strictPort: true, hmr: false },
      plugins: [
        {
          name: 'test-simulation',
          enforce: 'pre',
          transform(code, id) {
            if (id.endsWith('/ripples.js')) return code + '\nexport {wakes}\n'
            if (id.endsWith('/main.js'))
              return (
                code.split('renderer.setAnimationLoop')[0] +
                `
 import {wakes} from './ripples.js'
 window.testGame={
 wheelWakes(x,z,v){
   const body=vehicleBody(x,z,0)
   tyreWakes(body,v)
   return wakes.filter(w=>w.z===t).map(w=>[w.x,w.y])
 },
 player,walkingSpeed,save,goal,extras,work,car,keys,delivery,roads:osm.roads,ground,collides,breakables,police,path,menu,close,
 get state(){return {driving,heat,chase,speed,mode,t,job,limit}},
 get drops(){return particles.filter(p=>p.kind==='drop').length},
 get smashed(){return breakables.filter(b=>!b.g.visible).map(b=>b.can?'pail':'crate')},
 settle(){for(let i=0;i<440&&transfer;i++)update(.02)},
 tick(seconds){for(let i=0;i<Math.ceil(seconds*50);i++)update(.02)},
 jumpTo(x,z,heading=0){player.set(x,ground(x,z),z);yaw=hero.g.rotation.y=heading;hero.motion.reset();release();interact()},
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
page.setDefaultTimeout(135000)
page.on('console', (m) => {
  if (m.type() === 'error') {
    console.error(m.text())
    errors.push(m.text().slice(0, 250))
  }
})
let errors = []
page.on('pageerror', (e) => {
  console.error(e)
  errors.push(e.stack)
})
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
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 145000 })
  if (prod) {
    // A slow frame can finish the timed film while Playwright waits for
    // the button to settle. Check and skip in one task. The touch test
    // in tools/test-prologue.mjs exercises the actual tap target.
    await page.evaluate(() =>
      document.querySelector('[data-opening=skip]')?.click(),
    )
    await page.locator('#prologue').waitFor({ state: 'detached' })
  }
  await screenshot('start')
  if (prod) console.log('Loaded the game from the distribution')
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
    const splashes = await evaluate(() => {
      const sample = (x, z, v) => {
        testGame.tick(0.26)
        return testGame.wheelWakes(x, z, v)
      }
      return [
        sample(58.87, -48.21, 4),
        sample(58.87, -48.21, -4),
        sample(58.87, -48.21, 0),
        sample(-265.55, -315.18, 4),
      ]
    })
    for (const [i, v] of [1.017, -0.905].entries()) {
      assert.equal(splashes[i].length, 2)
      for (const [j, side] of [-0.648, 0.648].entries()) {
        assert.ok(Math.abs(splashes[i][j][0] - (58.87 + side)) < 1e-5)
        assert.ok(Math.abs(splashes[i][j][1] - (-48.21 + v)) < 1e-5)
      }
    }
    assert.deepEqual(splashes.slice(2), [[], []])
    console.log('Checked forward, reverse, stopped and dry tyre wakes')
  }
  await page.keyboard.press('m')
  assert.equal(await page.locator('#atlas').isVisible(), true)
  for (const selector of ['#mini', '#atlas']) {
    const variety = await page.locator(selector).evaluate((c) => {
      const pixels = c
        .getContext('2d')
        .getImageData(0, 0, c.width, c.height).data
      return new Set(new Uint32Array(pixels.buffer)).size
    })
    assert.ok(variety > 45, selector + ' has visible geography')
  }
  await page.keyboard.press('Escape')
  if (prod) console.log('Checked minimap and valley map')
  if (prod) {
    assert.equal(await evaluate(() => typeof window.testGame), 'undefined')
    await page.keyboard.press('m')
    const choose = (name) =>
      page.getByRole('button', { name, exact: true }).click()
    await choose('散策先を選ぶ')
    assert.equal(await page.locator('.sight-link').count(), 12)
    await choose('清正公堂')
    assert.equal(await page.locator('#goal').textContent(), '清正公堂に向かう')
    await choose('印を消す')
    assert.ok(await page.locator('#atlas').isHidden())
    assert.match(await page.locator('#quest').textContent(), /風鈴まつり/)
    console.log('Selected a landmark from the list and cancelled the route')
    await page.keyboard.press('b')
    await page
      .locator('[data-photo] img')
      .evaluateAll((imgs) => Promise.all(imgs.map((i) => i.decode())))
    await page.locator('[data-photo=field]').click()
    await page.getByRole('button', { name: '高台からの眺め' }).click()
    await page.locator('#snapshot').evaluate((image) => image.decode())
    assert.match(
      await page.locator('.postmark').textContent(),
      /北の林道の高台/,
    )
    await page.getByRole('button', { name: '撮影場所へ案内' }).click()
    assert.match(await page.locator('#goal').textContent(), /北の林道の高台/)
    await page.keyboard.press('m')
    await page.getByRole('button', { name: '案内をやめる' }).click()
    assert.match(await page.locator('#quest').textContent(), /風鈴まつり/)
    console.log('Started and cancelled the lookout route from the photo album')
  }
  if (!prod) {
    await page.keyboard.down('w')
    await evaluate(() => testGame.tick(7.04 / testGame.walkingSpeed))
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
    await evaluate(() => testGame.settle())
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
    await page.keyboard.down('Space')
    await evaluate(() => testGame.tick(0.61))
    await page.keyboard.up('Space')
    await page.keyboard.press('f')
    await evaluate(() => testGame.settle())
    assert.ok(!(await evaluate(() => testGame.state.driving)))
    await evaluate(() => {
      let g = testGame
      g.restore()
      g.jumpTo(67.61, -46.51, Math.PI / 2)
    })
    await page.keyboard.press('q')
    await evaluate(() => testGame.tick(1.02))
    assert.ok(
      await evaluate(() => testGame.drops > 0),
      'stone makes a splash in the rice plot',
    )
    assert.equal(await evaluate(() => testGame.state.heat), 0)
    if (process.env.SHOTS) await screenshot('splash')
    await evaluate(() => {
      const g = testGame
      g.tick(0.78)
      g.jumpTo(75, -44)
    })
    await page.keyboard.press('q')
    await evaluate(() => testGame.tick(0.87))
    assert.ok(await evaluate(() => testGame.state.heat > 0))
    assert.equal(await evaluate(() => testGame.drops), 0)
    assert.ok(await evaluate(() => testGame.smashed.includes('pail')))
    if (process.env.SHOTS) await screenshot('tin')
    await evaluate(() => testGame.tick(9))
    assert.equal(await evaluate(() => testGame.state.heat), 0)
    assert.equal(await evaluate(() => testGame.save.money), 2700)
    await evaluate(() => {
      let g = testGame
      g.jumpTo(72, 43, Math.PI)
    })
    await page.keyboard.press('q')
    await evaluate(() => testGame.tick(0.82))
    assert.ok(await evaluate(() => testGame.smashed.includes('crate')))
    if (process.env.SHOTS) await screenshot('timber')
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
    await evaluate(() => testGame.settle())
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
    await evaluate(() => testGame.settle())
    const checks = await evaluate(() => {
      let g = testGame
      g.restore()
      const result = []
      for (let i = 0; i < 5; i++) {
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
    // A save made before the three new chapters had no tale record. Reload
    // that exact checkpoint so the real loader must migrate it and offer
    // Chinatsu immediately. tools/test-story.mjs covers the new chapters.
    assert.equal(await evaluate(() => testGame.state.mode), 'story-book')
    const storedMoney = await evaluate(() => {
      const key = 'inaka-summer-v1'
      const raw = JSON.parse(localStorage.getItem(key))
      if (raw.step !== 5 || raw.tale.legacy)
        throw Error('Expected a new chapter')
      delete raw.tale
      localStorage.setItem(key, JSON.stringify(raw))
      return raw.money
    })
    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForFunction(() => window.testGame !== undefined)
    assert.equal(await evaluate(() => testGame.save.step), 5)
    assert.equal(await evaluate(() => testGame.save.tale.legacy), true)
    assert.match(await page.locator('#goal').textContent(), /千夏/)
    checks.push(
      await evaluate(() => {
        const g = testGame,
          a = g.goal()
        const result = [
          g.path(g.player, a).length,
          g.collides(a.x, a.z),
          a.x,
          a.z,
          document.querySelector('#goal').textContent,
        ]
        g.jumpTo(a.x, a.z + 1.5)
        g.tick(0.1)
        return result
      }),
    )
    await page.keyboard.press('e')
    assert.match(await page.locator('#panel-title').textContent(), /千夏/)
    await page.keyboard.press('e')
    console.log('Story (legacy festival)', checks)
    assert.ok(checks.every(([length, blocked]) => length > 0 && !blocked))
    assert.equal(await evaluate(() => testGame.save.step), 6)
    assert.deepEqual(
      await evaluate(() => {
        const { step, money, tale } = JSON.parse(
          localStorage.getItem('inaka-summer-v1'),
        )
        return [step, money, tale.hung, tale.legacy, tale.endings]
      }),
      [6, storedMoney + 1500, true, false, []],
    )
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
    for (const item of await evaluate(() =>
      testGame
        .extras()
        .map(({ x, z, title, reward }) => ({ x, z, title, reward })),
    )) {
      const money = await page.evaluate(({ x, z }) => {
        testGame.jumpTo(x, z + 1)
        return testGame.save.money
      }, item)
      await page.keyboard.press('e')
      assert.equal(await evaluate(() => testGame.state.mode), 'dialogue')
      await page.keyboard.press('Tab')
      await page.keyboard.press('Tab')
      await page.keyboard.press('Enter')
      assert.equal(await evaluate(() => testGame.state.mode), '')
      assert.equal(await evaluate(() => testGame.save.errand), '')
      await page.keyboard.press('e')
      await page.keyboard.press('e')
      assert.equal(await evaluate(() => testGame.save.money), money)
      if (item.title === '梨のおすそ分け') {
        const fruit = page.locator('#pears [data-slot]')
        await fruit.first().waitFor({ state: 'visible' })
        assert.equal(await fruit.count(), 9)
        await page.keyboard.press('Escape')
        assert.equal(await evaluate(() => testGame.state.mode), '')
        assert.equal(await evaluate(() => testGame.save.money), money)
        await page.keyboard.press('e')
        await page.keyboard.press('e')
        await page
          .locator('#pears [data-slot][aria-label*="斑点"]')
          .first()
          .click()
        assert.equal(
          await page.locator('#pears [data-slot]:disabled').count(),
          0,
        )
        for (let i = 0; i < 3; i++)
          await page
            .locator('#pears [data-slot][aria-label*="傷"]:enabled')
            .first()
            .click()
        await page.locator('#pear-submit').click()
      } else {
        const cuts = item.title === '夏の草刈り' ? 3 : 1
        for (let i = 0; i < cuts; i++) {
          await evaluate(() => {
            const spot = testGame.work.spot()
            testGame.jumpTo(spot.x, spot.z)
          })
          await page.keyboard.press('e')
          assert.ok(await evaluate(() => testGame.work.busy))
          await evaluate(() => testGame.tick(2.56))
          assert.equal(await evaluate(() => testGame.work.busy), false)
          if (i + 1 < cuts) {
            await page.reload({ waitUntil: 'networkidle' })
            await page.waitForFunction(() => window.testGame !== undefined)
            assert.equal(await evaluate(() => testGame.save.errand), item.title)
            assert.equal(await evaluate(() => testGame.save.cut), i + 1)
          }
        }
      }
      assert.equal(
        await evaluate(() => testGame.save.money),
        money + item.reward,
      )
      assert.equal(await evaluate(() => testGame.state.mode), '')
    }
    assert.equal(
      await evaluate(
        () => JSON.parse(localStorage.getItem('inaka-summer-v1')).extras.length,
      ),
      3,
    )
    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForFunction(() => window.testGame !== undefined)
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
  if (prod) {
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: /特別編.*決戦！大川内山/ }).click()
    await page.getByRole('button', { name: '特別編を始める' }).click()
    await page.locator('#hakuji[data-phase=news] .hj-reel[data-cut]').waitFor()
    assert.equal(await page.locator('.hj-reel img').count(), 0)
    await page.locator('.hj-menu').click()
    await page.locator('#hjQuit').click()
    await page.locator('#hakuji').waitFor({ state: 'detached' })
    assert.equal(
      await page.locator('#action').getAttribute('data-label'),
      'テレビをつける',
    )
    console.log(
      'Opened the TV episode under the Pages subdirectory and returned home',
    )
    await page.goto(new URL('compare/index.html', page.url()).href)
    for (const distance of ['230', '160']) {
      await page.locator('[data-distance="' + distance + '"]').click()
      const sources = await page
        .locator('figure img')
        .evaluateAll(async (imgs) => {
          await Promise.all(imgs.map((img) => img.decode()))
          return imgs.map((img) => [
            img.getAttribute('src'),
            img.naturalWidth,
            img.naturalHeight,
          ])
        })
      assert.deepEqual(sources, [
        ['./' + distance + '.jpg', 1200, 720],
        ['./' + distance + '-control.jpg', 1200, 720],
      ])
      await page.locator('#cut').press('Home')
      assert.equal(await page.locator('#cut').inputValue(), '0')
      await page.locator('[data-cut="100"]').click()
      assert.equal(await page.locator('#cut').inputValue(), '100')
      await page.locator('[data-cut="32"]').click()
      await page.locator('#zoom').click()
      assert.ok(
        await evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      )
      await screenshot('compare-' + distance)
      if (distance === '230')
        await page.setViewportSize({ width: 1280, height: 800 })
    }
    assert.equal(
      await page.locator('#zoom').getAttribute('aria-pressed'),
      'false',
    )
    await page.locator('a[href="#uniform"]').click()
    await page.locator('figure[data-scene="uniform"]').waitFor()
    assert.equal(await page.locator('#cut').inputValue(), '0')
    assert.equal(
      await page.locator('header a').last().getAttribute('href'),
      '../?view=side#haru17',
    )
    assert.equal(
      await page.locator('a[href="../?view=diagonal#haru17"]').count(),
      1,
    )
    const views = await page.locator('figure img').evaluateAll(async (images) =>
      Promise.all(
        images.map(async (image) => {
          await image.decode()
          return [image.naturalWidth, image.naturalHeight]
        }),
      ),
    )
    assert.deepEqual(views, [
      [1680, 1680],
      [1680, 1680],
    ])
    await page.getByRole('button', { name: '比較', exact: true }).click()
    assert.equal(await page.locator('#cut').inputValue(), '50')
    await page.locator('#zoom').click()
    assert.equal(
      await page.locator('#zoom').getAttribute('aria-pressed'),
      'true',
    )
    for (const [scene, label, w, h, initialCut = '50'] of [
      ['stance', '立ち姿', 1620, 1080],
      ['right-hand', '親指', 1044, 696, '29'],
      ['shallows', '浅瀬', 660, 408, '59'],
      ['riverbank', '川の反射', 585, 1042],
      ['wrist', '手首', 560, 800, '34'],
      ['ankles', '足首', 560, 800],
      ['cliff', '岩肌', 390, 697],
      ['summer', '日差し', 704, 428],
      ['minato', '湊くん', 1170, 390],
      ['garden', '草と花', 390, 696],
      ['hydrangea', '花の接写', 1004, 638],
      ['creek', '小川', 390, 697],
      ['bend', '橋の欄干', 390, 697],
      ['shop', '店の床', 848, 492, '70'],
      ['rows', '稲の列', 824, 516],
      ['banks', '畦と水際', 824, 516],
      ['grass', '足元の稲', 588, 1047],
    ]) {
      const url = new URL('#' + scene, page.url()).href
      await page.goto(url)
      for (const size of [
        { width: 375, height: 712 },
        { width: 844, height: 390 },
        { width: 1200, height: 824 },
      ]) {
        await page.setViewportSize(size)
        await page.getByRole('button', { name: label, exact: true }).click()
        const dims = await page
          .locator('figure img')
          .evaluateAll(async (imgs) => {
            await Promise.all(imgs.map((img) => img.decode()))
            return imgs.map((img) => [img.naturalWidth, img.naturalHeight])
          })
        assert.deepEqual(dims, [
          [w, h],
          [w, h],
        ])
        assert.equal(await page.locator('#cut').inputValue(), initialCut)
        if (
          [
            'stance',
            'right-hand',
            'wrist',
            'ankles',
            'shallows',
            'riverbank',
          ].includes(scene)
        )
          assert.equal(
            await page.locator('header a').last().getAttribute('href'),
            scene === 'shallows' || scene === 'riverbank'
              ? '../#' + scene
              : scene === 'right-hand'
                ? '../?view=hand#haru17'
                : scene === 'stance'
                  ? '../?view=full#haru17'
                  : '../#haru17',
          )
        await page.locator('#cut').press('End')
        assert.equal(await page.locator('#cut').inputValue(), '100')
        await page.getByRole('button', { name: '修正後', exact: true }).click()
        assert.equal(await page.locator('#cut').inputValue(), '0')
        await page.getByRole('button', { name: '比較', exact: true }).click()
        const rect = await page.locator('figure').boundingBox()
        assert.ok(Math.abs(rect.width / rect.height - w / h) < 0.002)
        assert.ok(
          await evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        )
        if (size.width === 375) await screenshot('compare-' + scene)
      }
    }
    console.log(
      'Checked Haru, cliff, plant, stream, bridge, shop and field comparisons on mobile and desktop',
    )
  } else {
    // Send touch input through Chromium to exercise native pointer capture,
    // including a second finger on Run while the stick is held forwards.
    const device = await page.context().newCDPSession(page)
    await device.send('Emulation.setTouchEmulationEnabled', {
      enabled: true,
      maxTouchPoints: 2,
    })
    const middle = async (selector, id) => {
      const { x, y, width, height } = await page.locator(selector).boundingBox()
      return { id, x: x + width / 2, y: y + height / 2 }
    }
    const touch = (type, ...touchPoints) =>
      device.send('Input.dispatchTouchEvent', { type, touchPoints })
    const stick = await middle('#stick', 1)
    const run = await middle('#run', 2)
    const forward = { ...stick, y: stick.y - 42 }
    const origin = await evaluate(() => testGame.player.toArray())
    await touch('touchStart', stick)
    await touch('touchMove', forward)
    await touch('touchStart', forward, run)
    assert.ok(await evaluate(() => testGame.keys.has('ShiftLeft')))
    const moved = await evaluate(() => {
      testGame.tick(1)
      return testGame.player.toArray()
    })
    assert.ok(Math.hypot(moved[0] - origin[0], moved[2] - origin[2]) > 1.55)
    await touch('touchEnd')
    assert.equal(await evaluate(() => testGame.keys.has('ShiftLeft')), false)
    assert.equal(
      await page.locator('#stick>div').evaluate((s) => s.style.transform),
      '',
    )
    const map = await middle('#mapButton', 1)
    await touch('touchStart', map)
    await touch('touchEnd')
    await page.locator('#atlas').waitFor({ state: 'visible' })
    await device.detach()
    console.log('Mobile touch: movement, running, release and map')
  }
  assert.deepEqual(errors, [])
  console.log('PASS')
} finally {
  await browser.close()
  await server?.close()
}
