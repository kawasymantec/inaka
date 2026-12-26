// Standalone Canvas test. No world renderer or saved village state required.
import { chromium, webkit } from 'playwright-core'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { paintingPlan } from '../tale/paintRules.js'
const useWK = !!process.env.WEBKIT
const shots = process.env.PAINT_SHOTS
const server = await createServer({
  cacheDir: 'node_modules/.vite-paint-ui',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
})
await server.listen()
const host = 'http://127.0.0.1:' + server.httpServer.address().port
const browser = useWK
  ? await webkit.launch({
      headless: true,
      executablePath: process.env.WEBKIT,
      env: {
        ...process.env,
        LIBGL_ALWAYS_SOFTWARE: '1',
        EGL_PLATFORM: 'surfaceless',
      },
    })
  : await chromium.launch({
      headless: true,
      executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
      args: ['--disable-dev-shm-usage'],
    })
try {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 690 },
  })
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.stack)
    console.error(e.stack.slice(0, 662))
  })
  page.on('console', (e) => {
    if (e.type() === 'error' && !/websocket/i.test(e.text()))
      errors.push(e.text())
  })
  await page.route('**/isolate', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><html lang=ja><meta charset=utf-8><link rel="icon" href="data:,"><meta name=viewport content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><link rel="stylesheet" href="/style.css"><body>',
    }),
  )
  await page.goto(host + '/isolate')
  await page.evaluate(async () => {
    const { openPainting } = await import('/tale/paint.js')
    let active
    window.start = (motif, gold) => {
      active?.dispose()
      window.outcome = []
      const t = performance.now()
      active = openPainting({
        motif,
        gold,
        finish: () => outcome.push('win'),
        close: () => outcome.push('exit'),
        sound: { hit() {} },
      })
      return Math.round(performance.now() - t)
    }
  })
  const root = page.locator('.painting')
  const tap = (id) => root.locator('[data-pt="' + id + '"]').tap()
  const choose = (i) => root.locator('[data-ink="' + i + '"]').tap()
  const wait = async (step) => {
    try {
      await page.waitForFunction(
        (n) => document.querySelector('.painting')?.dataset.step === String(n),
        step,
        { timeout: 5000 },
      )
    } catch (e) {
      console.error(
        await page.evaluate(() => [
          document.querySelector('.painting')?.dataset.step,
          document.getElementById('paint-help')?.textContent,
        ]),
      )
      await shot('err')
      throw e
    }
  }
  const key = (code) => page.keyboard.press(code)
  const shot = async (name) => {
    await page.waitForTimeout(180)
    const bad = await root.evaluate((el) =>
      [
        ...el.querySelectorAll(
          'button,.pt-head,.pt-read,.pt-caption,.pt-action,.pt-scene,#paint-help',
        ),
      ]
        .filter((x) => {
          const q = x.getBoundingClientRect()
          return (
            q.width &&
            q.height &&
            (q.left < -1 ||
              q.right > innerWidth + 1 ||
              q.top < -1 ||
              q.bottom > innerHeight + 1 ||
              x.scrollWidth > x.clientWidth + 2)
          )
        })
        .map((x) => [
          x.className || x.id || x.textContent,
          x.scrollWidth,
          x.clientWidth,
        ]),
    )
    if (shots) await page.screenshot({ path: shots + '/' + name + '.png' })
    assert.deepEqual(bad, [], name + ' overflow ' + JSON.stringify(bad))
  }
  const cdp = useWK ? null : await page.context().newCDPSession(page)
  const finger = async (kind, xy) => {
    if (cdp)
      return cdp.send('Input.dispatchTouchEvent', {
        type: 'touch' + kind,
        touchPoints: xy ? [{ id: 1, x: xy[0], y: xy[1] }] : [],
      })
    if (xy) await page.mouse.move(...xy)
    if (kind === 'Start') await page.mouse.down()
    if (kind === 'End') await page.mouse.up()
  }
  async function onCup() {
    const box = await page.locator('.pt-scene canvas').boundingBox()
    const k = Math.min(box.width / 248, box.height / 257),
      x = box.x + box.width * 0.5,
      y = box.y + box.height * 0.5 - 106 * k
    return ([u, v]) => [x + u * k, y + v * k]
  }
  const ink = async (task, initial = 0, partial = false) => {
    const map = await onCup()
    const p = task.route
    await finger('Start', map(p[initial]))
    for (let i = initial + 2; i < p.length; i += 2) {
      await finger('Move', map(p[i]))
      if (partial && i >= p.length * 0.47) {
        await shot('touch')
        break
      }
    }
    await finger('End')
  }
  const color = async (task, i) => {
    await choose(task.ink)
    const point = (await onCup())(task.point)
    await finger('Start', point)
    await page.waitForFunction(() =>
      document.getElementById('paint-help').textContent.includes('いま、筆'),
    )
    await finger('End')
    await wait(i + 1)
  }
  const result = async (label) => {
    assert.deepEqual(await page.evaluate(() => outcome), [label])
    assert.equal(await root.count(), 0)
  }
  async function chooseOffBoard() {
    const point = (await onCup())([65, 57])
    await finger('Start', point)
    await finger('Move', [point[0], point[1] + 51])
    await finger('End')
    assert.ok(await root.locator('[data-pt="undo"]').isDisabled())
  }
  const sizes = [
    [390, 690],
    [844, 390],
    [320, 480],
    [568, 320],
    [375, 812],
    [1366, 768],
    [820, 1180],
  ]
  for (const [width, height] of sizes) {
    if (process.env.SHORT && width !== 390 && width !== 320) continue
    await page.setViewportSize({ width, height })
    const motif =
      { 844: '楓', 320: '千鳥', 568: '蓮', 375: '楓', 1366: '千鳥', 820: '蓮' }[
        width
      ] || '山桜'
    const gold = width === 390 || width === 568 || width >= 820
    const last = gold ? 5 : 4
    const ms = await page.evaluate((args) => start(...args), [motif, gold])
    const plan = paintingPlan(motif, gold)
    console.log(width, height, 'init', ms)
    await shot(width + '-start')
    if (width === 390) {
      await chooseOffBoard()
      await ink(plan[0], Math.round(plan[0].route.length * 0.16), true)
      await wait(0)
      await tap('close')
      await result('exit')
      await page.evaluate((args) => start(...args), [motif, gold])
      assert.equal(await root.locator('[data-pt="undo"]').isDisabled(), false)
      await tap('undo')
      await wait(0)
    }
    await ink(plan[0], Math.round(plan[0].route.length * 0.16))
    await wait(1)
    await ink(plan[1])
    await wait(2)
    await shot(width + '-wash')
    await color(plan[2], 2)
    await color(plan[3], 3)
    await wait(4)
    if (gold) {
      await shot(width + '-gold')
      await ink(plan[4])
    }
    await wait(last)
    await page.waitForTimeout(1100)
    await shot(width + '-done')
    if (width === 390) {
      await key('ArrowLeft')
      await shot('turned')
      await tap('undo')
      await wait(4)
      await ink(plan[4])
      await wait(5)
    }
    await tap('finish')
    await result('win')
  }
  await page.setViewportSize({ width: 1140, height: 740 })
  // Wait for resize observers before pressing a key. Losing focus or
  // changing orientation during a held stroke intentionally lifts the tip.
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  )
  await page.evaluate(() => start('楓', false))
  for (let i = 1; i <= 2; i++) {
    await page.keyboard.down('Space')
    await page.waitForFunction(
      (n) => document.querySelector('.painting').dataset.step === String(n),
      i,
    )
    await page.keyboard.up('Space')
  }
  await key('Digit2')
  await key('Space')
  await wait(2)
  for (let i = 0; i < 2; i++) {
    await key('Digit' + (i + 1))
    if (!i) {
      await page.keyboard.down('Space')
      await page.waitForTimeout(120)
      await page.keyboard.up('Space')
      await wait(2)
    }
    await page.keyboard.down('Space')
    await page.waitForFunction(() =>
      document.getElementById('paint-help').textContent.includes('いま、筆'),
    )
    await page.keyboard.up('Space')
    await wait(i + 3)
  }
  await page.waitForFunction(
    () => !document.querySelector('[data-pt=finish]').disabled,
  )
  await key('Enter')
  await result('win')
  await page.evaluate(() => start('蓮', false))
  await key('Escape')
  await result('exit')
  assert.deepEqual(errors, [])
  console.log('OK: brushwork, colours, retry, rotation, touch, keys and resume')
} finally {
  await browser.close()
  await server.close()
}
