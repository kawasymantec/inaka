// Exercise the actual stalls through touch, mouse and keyboard. Only the
// board clock is stepped manually, so the tests work with software WebGL.
import assert from 'node:assert/strict'
import { playTest } from './game-test.mjs'

const harness = `
  openYomise(){
    if(location.hash==='#yomise')return openBooths()
  },
  get wallet(){
    const pinned=hero.head.children.find(c=>c.name==='haru-hairpin')
    return {money:save.money,...save.fair,equipped:pinned?.userData.hairpin??-1}
  },
`
function transform(code, id) {
  if (id.endsWith('/fair/round.js'))
    return (
      `
    let now=0,next
    const performance={now:()=>now}
    function requestAnimationFrame(callback){ next=callback;return 1 }
    function cancelAnimationFrame(){ next=null }
    window.boardTick=n=>{
      while(next&&n-->0){
        const frame=next
        next=null
        frame(now+=50)
      }
    }
  ` + code
    )
  if (id.endsWith('/sound.js'))
    return (
      code.replace(
        /export function (fairSound|fairAmbience)\([^)]*\)\s*\{/g,
        '$&\nwindow.stallLog.push(["$1",...arguments]);',
      ) +
      `
    window.stallLog=[]
    window.marketPlaying=()=>Boolean(market&&marketLevel>0&&!muted)
  `
    )
}
const small = { width: 320, height: 568 },
  phone = { width: 390, height: 700 },
  wide = { width: 844, height: 390 }
await playTest(
  { name: 'fair', harness, transform, touch: true, viewport: small },
  async ({ page, shot }) => {
    const keyboard = page.keyboard,
      mouse = page.mouse
    const get = (sel) => page.locator(sel).first()
    const button = (id) => get('[data-go="' + id + '"]')
    const press = (id) => button(id).tap({ timeout: 15000 })
    const wallet = () => page.evaluate(() => game.wallet)
    const frames = (n) => page.evaluate((n) => boardTick(n), n)
    const sounds = () =>
      page.evaluate(() =>
        stallLog
          .splice(0)
          .filter((a) => a[0] === 'fairSound')
          .map((a) => a[1]),
      )
    const board = get('.fg-board canvas')
    const crop = []
    async function check(label, sel) {
      const layout = await page.evaluate((sel) => {
        const panel = document.querySelector('.fairground')
        const r = panel.querySelector(sel).getBoundingClientRect()
        return {
          width: innerWidth,
          left: r.left,
          top: r.top,
          right: r.right - innerWidth,
          bottom: r.bottom - innerHeight,
          overflow: panel.scrollWidth - innerWidth,
        }
      }, sel)
      if (
        layout.left < -1 ||
        layout.top < -1 ||
        Math.max(layout.bottom, layout.right, layout.overflow) > 1
      )
        crop.push({ label, layout })
      await shot(layout.width + '-' + label, false)
    }
    async function start(id, trial = false) {
      await press('booth-' + id)
      await check('intro' + id, '.fg-actions')
      await press(trial ? 'trial' : 'play')
      await board.waitFor({ timeout: 20000 })
      await check('game' + id, '.fg-game')
      const rect = await board.boundingBox()
      assert.ok(Math.abs(rect.width - rect.height) < 1 && rect.width >= 288)
      return (x, y) => [
        rect.x + (x * rect.width) / 800,
        rect.y + (y * rect.height) / 800,
      ]
    }
    async function result(points, money, tickets) {
      const state = await wallet()
      console.log('result', state.best, state.money, state.tickets)
      assert.equal(state.money, money)
      assert.equal(state.tickets, tickets)
      assert.equal(
        await get('.fg-result h2').textContent(),
        points.toLocaleString('ja-JP') + '点',
      )
      await check('result' + points, '.fg-actions')
      await press('home')
    }
    // playTest supplies the main loop up to the same loading boundary.
    await page.evaluate(() => {
      history.replaceState(null, '', '#yomise')
      return game.openYomise()
    })
    await check('home', '.fg-stamps')
    await page.evaluate(() => (stallLog.length = 0))
    const xy = await start(0)
    assert.equal((await wallet()).money, 2700)
    assert.ok(
      await page.evaluate(() =>
        stallLog.some(
          ([name, d, v]) => name === 'fairAmbience' && d === 0 && v === true,
        ),
      ),
    )
    await page.waitForFunction(() => marketPlaying(), null, { timeout: 15000 })
    await press('audio')
    assert.equal(await page.evaluate(() => marketPlaying()), false)
    await press('audio')
    assert.equal(await page.evaluate(() => marketPlaying()), true)

    // Dip under a gold fish. Dragging quickly across the tank then consumes
    // each of the three nets. A pause midway through a dip must not consume one.
    await mouse.move(...xy(462, 228))
    await mouse.down()
    await frames(4)
    await mouse.up()
    await frames(22)
    assert.equal(await get('.fg-points').textContent(), '200点')
    await mouse.down()
    await keyboard.press('Escape')
    await frames(260)
    await mouse.up()
    await check('pause', '.fg-interrupt .fg-actions')
    await press('resume')
    assert.match(await get('.fg-stock').textContent(), /3枚/)
    for (let i = 0; i < 3; i++) {
      await mouse.move(...xy(84, 84))
      await mouse.down()
      await mouse.move(...xy(716, 716))
      await frames(47)
      await mouse.up()
    }
    await result(200, 2700, 2)
    const splashes = await sounds()
    assert.ok(splashes.includes('splash') && splashes.includes('coin'))
    assert.equal(splashes.filter((s) => s === 'break').length, 3)

    // Listen to the actual strikes, without reading the random answer.
    await page.setViewportSize(wide)
    const bell = await start(1)
    await keyboard.press('1')
    for (let n = 2; n <= 6; n++) {
      await sounds()
      await frames(20 + n * 17)
      const phrase = (await sounds()).filter((s) => s.startsWith('bell'))
      assert.equal(phrase.length, n)
      for (const cue of phrase) {
        const key = cue.slice(-1)
        if (n % 2) await page.touchscreen.tap(...bell(+key * 200 - 100, 330))
        else await keyboard.press(key)
      }
      await frames(40)
    }
    await result(500, 2900, 7)
    await page.setViewportSize(phone)
    const ring = await start(2)
    const cdp = await page.context().newCDPSession(page)
    const touch = (type, x, y) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
      })
    async function drag(at, to) {
      await touch('touchStart', ...at)
      await touch('touchMove', ...to)
      await touch('touchEnd')
    }
    // The red bottle pays only once. Finish on the near centre bottle
    // using the same aim indicator from the keyboard.
    for (const [dx, dy] of [
      [0, 325],
      [0, 325],
      [-88, 212],
      [88, 212],
    ]) {
      await drag(ring(400, 690), ring(400 + dx, 690 - dy))
      await frames(28)
    }
    await keyboard.down('Space')
    await keyboard.down('ArrowUp')
    await frames(11)
    await keyboard.up('ArrowUp')
    await keyboard.up('Space')
    await frames(42)
    await result(100, 3100, 12)

    const target = await start(3)
    await mouse.move(...target(400, 372))
    await mouse.down()
    await mouse.move(...target(-15, 372))
    await mouse.up()
    assert.match(await get('.fg-stock').textContent(), /5発/)
    for (const x of [123, 260, 400, 542, 542]) {
      await page.touchscreen.tap(...target(x, 372))
      await frames(10)
    }
    await frames(18)
    assert.match(await get('.fg-wins').textContent(), /四店制覇/)
    await result(1000, 4300, 15)
    const won = await wallet()
    assert.deepEqual(won.best, [200, 500, 100, 1000])
    const foley = await sounds()
    assert.equal(foley.filter((s) => s === 'shot').length, 5)
    assert.ok(
      foley.includes('ceramic') &&
        foley.includes('can') &&
        foley.includes('miss'),
    )

    // Practise, abandon, and repeat. No extra stamp payout or lost best.
    for (const practice of [true, false]) {
      const pos = await start(3, practice)
      for (let n = 0; n < 5; n++) {
        await page.touchscreen.tap(...pos(147, 567))
        await frames(10)
      }
      await frames(18)
      if (practice) assert.deepEqual(await wallet(), won)
      else assert.doesNotMatch(await get('.fg-wins').textContent(), /四店制覇/)
      await result(150, practice ? 4300 : 3900, practice ? 15 : 16)
    }
    await start(1)
    await press('pause')
    await press('quit')
    assert.deepEqual(await wallet(), { ...won, money: 3700, tickets: 16 })

    await press('prizes')
    const preview = get('.fg-try:not([aria-busy]) canvas')
    await preview.waitFor({ timeout: 15000 })
    const portrait = () =>
      preview.evaluate((c) => {
        const pixels = c
          .getContext('2d')
          .getImageData(0, 0, c.width, c.height).data
        let value = 0
        for (let i = 0; i < pixels.length; i += 17)
          value = Math.imul(value, 31) + pixels[i]
        return value
      })
    const first = await portrait()
    const r = await preview.boundingBox()
    await drag(
      [r.x + r.width * 0.3, r.y + 75],
      [r.x + r.width * 0.73, r.y + 75],
    )
    await page.evaluate(() => new Promise(requestAnimationFrame))
    assert.ok((await portrait()) !== first, 'rotate Haru by touch')
    await preview.focus()
    await keyboard.press('Home')
    await page.evaluate(() => new Promise(requestAnimationFrame))
    const portraits = new Set([first])
    for (let i = 1; i <= 5; i++) {
      await press('pin-' + i)
      assert.equal(
        await button('pin-' + i).getAttribute('aria-pressed'),
        'true',
      )
      portraits.add(await portrait())
    }
    assert.equal(portraits.size, 6, 'each pin should change the ornament')
    assert.equal((await wallet()).tickets, 16, 'trying a pin on is free')
    for (const size of [small, { width: 568, height: 320 }, wide, phone]) {
      await page.setViewportSize(size)
      await check('prizes', '.fg-exchange')
    }
    await press('equip')
    assert.equal((await wallet()).tickets, 4)
    assert.equal((await wallet()).equipped, 5)
    await press('equip')
    assert.equal((await wallet()).equipped, -1)
    await press('equip')
    assert.equal((await wallet()).tickets, 4)
    await press('pin-4')
    assert.equal(await button('equip').count(), 0)
    await press('pin-2')
    await press('equip')
    const final = await wallet()
    assert.equal(final.equipped, 2)
    assert.equal(final.pin, 2)
    assert.equal(final.tickets, 0)
    await press('close')
    assert.equal(await page.evaluate(() => game.state.mode), '')
    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForFunction(() => window.game)
    assert.deepEqual(await wallet(), final)
    await page.evaluate(() => game.openYomise())
    await check('completed', '.fg-stamps')
    await keyboard.press('2')
    await page.waitForFunction(() => marketPlaying(), null, { timeout: 15000 })
    await press('visit')
    assert.match(await page.evaluate(() => game.state.action), /風鈴あわせ/)
    await keyboard.press('e')
    await press('mark')
    assert.equal(await page.evaluate(() => game.state.mode), 'map')
    assert.deepEqual(crop, [])
    console.log('PASS stalls, prize exchange, gestures, sound, save and reload')
  },
)
