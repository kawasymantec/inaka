// Exercise the real boot branch and the complete 3D opening. Supply stable
// timestamps in development so even a software renderer can inspect each cut.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'

const out = process.env.SHOTS
if (out) await mkdir(out, { recursive: true })
const movie = `
  let screening=0
  window.screening={
    tick(seconds=0) {
      screening+=seconds*1000
      frameAt(screening)
      return this.state()
    },
    hide(value) {
      if(value)Object.defineProperty(document,'hidden',{value:true,configurable:true})
      else delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    },
    state(){
      const el=$('prologue')
      const rect=el?.querySelector('.opening-line').getBoundingClientRect()
      return {
        shot:el?.dataset.shot,caption:el?.querySelector('.opening-line').textContent,
        captionFits:!rect||rect.bottom<=innerHeight&&rect.height<innerHeight*.21,
        active:opening.active,mode,hero:hero.g.visible,
        camera:[...camera.position.toArray(),...camera.quaternion.toArray()],
        controls:!$('hud').inert,trigger:$('action').dataset.label,
        saved:localStorage.getItem(saveKey),save:JSON.stringify(save),
        p:player.toArray(),car:car.position.toArray(),weather:{...weather},yaw,pitch,t
      }
    },
    savedVisit(){
      save.minute=1139
      save.money=10400
      save.step=2
      player.set(131.4,footLevel(131.4,75.5),75.5)
      yaw=-2.446; pitch=.317
      hero.g.rotation.y=yaw
      hero.motion.reset()
      car.position.set(62,ground(62,-90),-90)
      car.rig.ground()
      weather.rain=.71
      weather.wet=.44
      persist();hud();interact()
      return this.state()
    }
  }
`
const server = await createServer({
  cacheDir: 'node_modules/.vite-opening',
  server: { port: 0, host: '127.0.0.1', hmr: false },
  plugins: [
    {
      name: 'opening-test',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/main.js')) {
          const i = code.indexOf('renderer.setAnimationLoop(')
          assert.ok(i > 0)
          return (
            code.slice(0, i) +
            'const frameAt=(' +
            code.slice(i + 'renderer.setAnimationLoop('.length) +
            '\n' +
            movie +
            '\nwindow.ready=()=>loading.ready'
          )
        }
        if (id.endsWith('/sound.js'))
          return code
            .replace(
              /export function line\([^)]*\)\s*\{/,
              (m) => m + 'window.lines=(window.lines||[]).concat(name);',
            )
            .replace(
              /export function chime\([^)]*\)\s*\{/,
              (m) => m + 'window.strikes=(window.strikes||0)+1;',
            )
      },
    },
  ],
})
let browser
const errors = []
try {
  await server.listen()
  browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM ||
      (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
  })
  const formats = [
    ['wide', { width: 1024, height: 576 }],
    ['portrait', { width: 390, height: 744 }],
  ]
  const page = await browser.newPage({
    viewport: formats[0][1],
    isMobile: true,
    hasTouch: true,
  })
  page.setDefaultTimeout(315000)
  await page.addInitScript(() => {
    addEventListener('error', () => {
      window.loadFailed = true
    })
  })
  page.on('pageerror', (e) => {
    errors.push(e.stack)
    console.error(e)
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 340))
      console.error(m.text().slice(0, 340))
    }
  })
  const tick = (seconds) => page.evaluate((t) => screening.tick(t), seconds)
  const state = () => page.evaluate(() => screening.state())
  const key = (k) => page.keyboard.press(k)
  const tap = (button) => page.tap('[data-opening="' + button + '"]')
  const play = async () => {
    await key('Escape')
    await page.getByRole('button', { name: '序章を見返す' }).tap()
  }
  const capture = async (name) => {
    if (!out) return
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 94 })
  }
  const unchanged = (a, b) => {
    for (const k of [
      'saved',
      'save',
      'p',
      'car',
      'weather',
      'yaw',
      'pitch',
      't',
    ])
      assert.deepEqual(a[k], b[k], k)
  }
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle' })
  await page.waitForFunction(
    () =>
      window.ready?.() ||
      window.loadFailed ||
      document.querySelector('#loading small').textContent.includes('失敗'),
  )
  assert.deepEqual(errors, [])
  const before = await state()
  assert.ok(!before.active)
  const start = await tick(0)
  assert.equal(start.shot, 'street')
  assert.ok(!start.controls && start.active)
  await key('w')
  await key('q')
  await key('e')
  unchanged(before, await state())
  await key('Tab')
  assert.equal(
    await page.evaluate(() => document.activeElement.dataset.opening),
    'audio',
  )
  await key('Tab')
  assert.equal(
    await page.evaluate(() => document.activeElement.dataset.opening),
    'skip',
  )
  await tap('audio')
  assert.equal(
    await page.getAttribute('[data-opening="audio"]', 'aria-pressed'),
    'true',
  )
  await page.evaluate(() => screening.hide(true))
  await tick(51)
  assert.equal((await state()).shot, 'street')
  await page.evaluate(() => screening.hide(false))
  await tick(56)
  assert.equal((await state()).shot, 'street')
  const cues = [
    [1.97, 'street', ''],
    [5.49, 'bell', '晴れてくんしゃい'],
    [11.51, 'mill', '水車小屋'],
    [16.17, 'paper', '墨'],
    [19.43, 'greeting', 'ハルさん'],
    [22.76, 'greeting', '暑かねえ'],
  ]
  let elapsed = 0
  for (const [time, id, line] of cues) {
    const a = await tick(time - elapsed)
    elapsed = time
    assert.equal(a.shot, id)
    assert.ok(a.caption.includes(line) && a.captionFits)
    unchanged(before, a)
    console.log(id, time, a.camera.slice(0, 3), a.caption)
    // A resize is a real renderer resize, and clears the previous buffer.
    // Repaint even on the first, black frame of a new shot.
    for (const [name, size] of formats) {
      await page.setViewportSize(size)
      await page.waitForFunction(({ width, height }) => {
        const area = document.querySelector('body > canvas')
        return area.clientWidth === width && area.clientHeight === height
      }, size)
      // ResizeObserver and the browser's viewport resize may be batched
      // separately. Draw after those notifications have both been delivered.
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      )
      const after = await tick(0)
      assert.ok(after.captionFits)
      await capture(name + '-' + (id === 'greeting' && time > 21 ? 'haru' : id))
    }
  }
  assert.deepEqual(await page.evaluate(() => window.lines), [
    'haru-wish',
    'gen',
  ])
  assert.equal(await page.evaluate(() => window.strikes), 3)
  const last = await tick(24.762 - elapsed)
  assert.equal(last.shot, 'greeting')
  await capture('handoff')
  const after = await tick(0.025)
  assert.ok(!after.active && after.controls)
  assert.equal(after.mode, '')
  assert.deepEqual(after.p, before.p)
  assert.deepEqual(JSON.parse(after.saved), JSON.parse(before.save))
  const gap = Math.hypot(
    ...last.camera.slice(0, 3).map((v, i) => v - after.camera[i]),
  )
  console.log('handoff', gap, last.camera, after.camera)
  assert.ok(gap < 0.08)
  await capture('playable')
  const existing = await page.evaluate(() => screening.savedVisit())
  await play()
  await tick(0)
  await tap('audio')
  await tick(0)
  await tick(5.9)
  assert.equal(
    await page.getAttribute('[data-opening="audio"]', 'aria-pressed'),
    'false',
  )
  await tap('skip')
  unchanged(existing, await state())
  assert.ok((await state()).controls)
  await play()
  await tick(0)
  await tick(0)
  await tick(20.6)
  assert.equal((await state()).shot, 'greeting')
  await key('Escape')
  unchanged(existing, await state())
  assert.equal((await state()).mode, '')
  await play()
  await tick(0)
  await tick(0)
  await tick(25)
  unchanged(existing, await state())
  assert.deepEqual(errors, [])
  console.log('PASS initial, resize, audio, pause, replay, restoration, skip')
} finally {
  await browser?.close()
  await server.close()
}
