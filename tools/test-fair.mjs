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
  if (id.endsWith('/fair/fairground.js'))
    return code.replace(
      'const game = module.create({',
      'const game = module.create({random:()=>0,',
    )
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
    const cdp = await page.context().newCDPSession(page)
    const touch = (type, x, y) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y }],
      })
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
    const lift = 61 + (34 * 800) / (await board.boundingBox()).width
    await touch('touchStart', ...xy(315, 191 + lift))
    await frames(9)
    await check('touch-poi', '.fg-game')
    await touch('touchEnd')
    assert.equal(await page.locator('.fg-catch i.caught').textContent(), '金')
    assert.ok(
      Number(await get('.fg-catch span').getAttribute('aria-valuenow')) < 80,
    )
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
    await result(200, 2700, 1)
    const splashes = await sounds()
    assert.ok(splashes.includes('splash') && splashes.includes('coin'))
    assert.equal(splashes.filter((s) => s === 'break').length, 3)

    // Listen to the actual strikes, without reading the random answer.
    await page.setViewportSize(wide)
    const bell = await start(1)
    await keyboard.press('1')
    for (const [i, n] of [2, 3, 3, 5, 5].entries()) {
      await sounds()
      await frames(20 + n * 17)
      if (i === 2) await check('reverse-bells', '.fg-game')
      const phrase = (await sounds()).filter((s) => s.startsWith('bell'))
      assert.equal(phrase.length, n)
      if (i === 2 || i === 4) phrase.reverse()
      for (const cue of phrase) {
        const key = cue.slice(-1)
        if (n % 2) await page.touchscreen.tap(...bell(+key * 200 - 100, 330))
        else await keyboard.press(key)
      }
      await frames(40)
    }
    await result(800, 2900, 6)
    await page.setViewportSize(phone)
    const rehearsal = await start(2, true)
    async function drag(at, to) {
      await touch('touchStart', ...at)
      await touch('touchMove', ...to)
      await touch('touchEnd')
    }
    // Practise using the keyboard, then try the same bottle by touch.
    await keyboard.down('Space')
    await keyboard.down('ArrowUp')
    await frames(11)
    await keyboard.up('ArrowUp')
    await keyboard.up('Space')
    await frames(28)
    assert.equal(await get('.fg-points').textContent(), '10点')
    await drag(rehearsal(400, 690), rehearsal(400, 575))
    await frames(28)
    assert.equal(await get('.fg-points').textContent(), '10点')
    await keyboard.press('Escape')
    await press('quit')

    // Throw in order from front to back to collect the 40-point bonus.
    const ring = await start(2)
    for (const [dx, dy] of [
      [0, 115],
      [-88, 212],
      [17, 325],
      [-195, 325],
      [181, 325],
    ]) {
      await touch('touchStart', ...ring(400, 690))
      await touch('touchMove', ...ring(400 + dx, 690 - dy))
      if (dx === 17) await check('aim-ring', '.fg-game')
      await touch('touchEnd')
      await frames(dx === 181 ? 42 : 28)
      if (dx === 17)
        assert.equal(await get('.fg-points').textContent(), '120点')
    }
    await result(180, 3100, 11)
    assert.ok((await sounds()).includes('ceramic'))
    await sounds()
    const target = await start(3)
    await mouse.move(...target(400, 372))
    await mouse.down()
    await mouse.move(...target(-15, 372))
    await mouse.up()
    assert.match(await get('.fg-stock').textContent(), /5発/)
    for (const [x, y, charge] of [
      [103, 359, 8],
      [229, 178, 14],
      [242, 353, 8],
      [482, 163, 14],
      [147, 567, 0],
    ]) {
      await touch('touchStart', ...target(x, y))
      await frames(charge)
      if (x === 229) await check('lead-shot', '.fg-game')
      await touch('touchEnd')
      await frames(10)
    }
    await frames(18)
    assert.match(await get('.fg-wins').textContent(), /四店制覇/)
    await result(2350, 4500, 16)
    const won = await wallet()
    assert.deepEqual(won.best, [200, 800, 180, 2350])
    const foley = await sounds()
    assert.equal(foley.filter((s) => s === 'shot').length, 5)
    assert.equal(foley.filter((v) => v === 'can').length, 5)
    assert.ok(foley.filter((v) => v === 'coin').length >= 5)
    assert.equal(await page.locator('.fg-gold').count(), 3)
    // A dipped hoop stays clear of the thumb in a short, wide viewport.
    await page.setViewportSize(wide)
    const side = await start(0, true)
    const gap = 61 + (34 * 800) / (await board.boundingBox()).width
    await touch('touchStart', ...side(315 + gap, 191))
    await frames(9)
    assert.match(await get('.fg-hint').textContent(), /離して/)
    await check('touch-poi', '.fg-game')
    await touch('touchEnd')
    await frames(22)
    assert.equal(await get('.fg-points').textContent(), '200点')
    await touch('touchStart', ...side(695, 720))
    await touch('touchMove', ...side(732 + gap, 732))
    await frames(8)
    await check('corner-poi', '.fg-game')
    await touch('touchCancel')
    await keyboard.press('Escape')
    await press('quit')
    await page.setViewportSize(phone)
    assert.deepEqual(await wallet(), won)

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
      await result(150, practice ? 4500 : 4100, practice ? 16 : 17)
    }
    await start(1)
    await press('pause')
    await press('quit')
    assert.deepEqual(await wallet(), { ...won, money: 3900, tickets: 17 })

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
    assert.equal((await wallet()).tickets, 17, 'trying a pin on is free')
    for (const size of [small, { width: 568, height: 320 }, wide, phone]) {
      await page.setViewportSize(size)
      await check('prizes', '.fg-exchange')
    }
    await press('equip')
    assert.equal((await wallet()).tickets, 5)
    assert.equal((await wallet()).equipped, 5)
    await press('equip')
    assert.equal((await wallet()).equipped, -1)
    await press('equip')
    assert.equal((await wallet()).tickets, 5)
    await press('pin-4')
    assert.equal(await button('equip').count(), 0)
    await press('pin-2')
    await press('equip')
    const final = await wallet()
    assert.equal(final.equipped, 2)
    assert.equal(final.pin, 2)
    assert.equal(final.tickets, 1)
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
    assert.match(await page.locator('#panel h2').innerText(), /風鈴屋の健吉/)
    await page.getByRole('button', { name: 'コツを聞く' }).click()
    assert.match(await page.locator('#panel p').innerText(), /逆順/)
    await keyboard.press('e')
    await press('mark')
    assert.equal(await page.evaluate(() => game.state.mode), 'map')
    assert.deepEqual(crop, [])
    console.log('PASS stalls, prize exchange, gestures, sound, save and reload')
  },
)
