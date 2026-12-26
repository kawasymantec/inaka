// Let the browser zoom despite the viewport meta tag, as iOS Safari can.
// Use real touch input for movement, taps and scrolling. Chromium does
// not emit WebKit GestureEvents, so also exercise their cancellation.
import assert from 'node:assert/strict'
import { playTest } from './game-test.mjs'

await playTest(
  {
    name: 'touch',
    touch: true,
    viewport: { width: 390, height: 697 },
    harness: 'get steer(){return joystick},keys',
  },
  async ({ page }) => {
    const device = await page.context().newCDPSession(page)
    const touch = (type, ...touchPoints) =>
      device.send('Input.dispatchTouchEvent', { type, touchPoints })
    async function middle(selector, id) {
      const b = await page.locator(selector).boundingBox()
      return { x: b.x + b.width / 2, y: b.y + b.height / 2, id }
    }
    const tap = async (selector) => {
      const { x, y } = await middle(selector, 1)
      await page.touchscreen.tap(x, y)
    }
    await page.evaluate(() => {
      document.querySelector('meta[name=viewport]').content =
        'width=device-width,initial-scale=1,viewport-fit=cover'
      window.scales = [visualViewport.scale]
      visualViewport.onresize = () => scales.push(visualViewport.scale)
    })
    const fixed = async () => {
      const scales = await page.evaluate(() => [
        ...window.scales,
        visualViewport.scale,
      ])
      assert.ok(
        scales.every((s) => Math.abs(s - 1) < 0.001),
        scales.join(','),
      )
    }
    const canceled = (selector, type, fingers = 1) =>
      page.locator(selector).evaluate(
        (el, [name, count]) => {
          const event = new Event(name, { bubbles: true, cancelable: true })
          Object.defineProperty(event, 'touches', { value: Array(count) })
          return !el.dispatchEvent(event)
        },
        [type, fingers],
      )
    const canvas = 'body > canvas'
    for (const type of [
      'gesturestart',
      'gesturechange',
      'gestureend',
      'dblclick',
    ])
      assert.ok(await canceled(canvas, type), type)
    assert.ok(await canceled('#stick', 'touchmove', 2))
    assert.ok(!(await canceled('#stick', 'touchmove')))
    assert.ok(!(await canceled('#mapButton', 'touchend')))
    for (const selector of [canvas, '#stick', '#jump', '#run', '#attack']) {
      assert.ok(await canceled(selector, 'touchend'), selector)
      assert.equal(
        await page
          .locator(selector)
          .evaluate((el) => getComputedStyle(el).touchAction),
        'none',
        selector,
      )
    }

    const stick = await middle('#stick', 1)
    const forward = { ...stick, y: stick.y - 40 }
    const camera = { x: 219, y: 298, id: 2 }
    const yaw = () => page.evaluate(() => game.state.yaw)
    const steer = () => page.evaluate(() => game.steer)
    const first = await yaw()
    await touch('touchStart', stick)
    await touch('touchStart', stick, camera)
    await touch('touchMove', forward, { ...camera, x: camera.x + 60 })
    assert.deepEqual(await steer(), [0, -1])
    assert.ok(Math.abs((await yaw()) - first + 0.3) < 0.001)
    await touch('touchEnd')
    assert.deepEqual(await steer(), [0, 0])

    // Spread both fingers over the scene. Only the first one should look
    // around, so the camera moves left by the first finger's distance.
    const before = await yaw()
    const left = { x: 160, y: 308, id: 1 }
    await touch('touchStart', left)
    await touch('touchStart', left, camera)
    for (let i = 1; i <= 6; ++i)
      await touch(
        'touchMove',
        { ...left, x: left.x - i * 20 },
        { ...camera, x: camera.x + i * 20 },
      )
    await touch('touchEnd')
    assert.ok(Math.abs((await yaw()) - before - 0.6) < 0.001)
    await fixed()

    // A stray second touch must not reverse or interrupt the held stick.
    await touch('touchStart', forward)
    await touch('touchStart', forward, { ...stick, id: 2, y: stick.y + 32 })
    assert.deepEqual(await steer(), [0, -1])
    await touch('touchCancel')
    assert.deepEqual(await steer(), [0, 0])
    for (let i = 0; i < 4; i++) await tap('#run')
    assert.equal(await page.evaluate(() => game.keys.has('ShiftLeft')), false)

    // Repeated native clicks still adjust the lens, never the whole page.
    await page.keyboard.press('v')
    await tap('#closer')
    await tap('#closer')
    assert.equal(await page.textContent('#focal'), '2.2×')
    await tap('#return')
    await fixed()

    await tap('#mapButton')
    await page.locator('#atlas').waitFor()
    assert.ok(!(await canceled('#atlas', 'touchmove')))
    const at = await middle('#atlas', 1)
    await touch('touchStart', at)
    for (let dy = 25; dy <= 125; dy += 25)
      await touch('touchMove', { ...at, y: at.y - dy })
    await touch('touchEnd')
    await page.waitForFunction(
      () => document.getElementById('panel').scrollTop > 5,
      null,
      { timeout: 4000 },
    )
    await fixed()
    await device.detach()
    console.log(
      'PASS: two thumbs, pinch, cancel, rapid taps, finder zoom, map scroll',
    )
  },
)
