import { chromium, webkit } from 'playwright-core'
import { createServer } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { plates } from '../shops/nabeshima/collection.js'
const shots = process.env.SHOTS,
  wk = process.env.WK
if (shots) await mkdir(shots, { recursive: true })
const server = await createServer({
  cacheDir: 'node_modules/.vite-plates',
  server: { host: '127.0.0.1', port: 0, hmr: false },
  plugins: [
    {
      name: 'test-plates',
      transform(code, id) {
        if (id.endsWith('/main.js'))
          return `
    import {viewPorcelain} from './shops/porcelain.js'
    import {plates} from './shops/nabeshima/collection.js'
    document.getElementById('loading').hidden=true
    window.show=()=>viewPorcelain({item:plates[0],close(){document.body.dataset.done='1'}})
    window.show()`
      },
    },
  ],
})
let browser
try {
  await server.listen()
  browser = wk
    ? await webkit.launch({
        headless: true,
        executablePath: wk,
        env: {
          ...process.env,
          LIBGL_ALWAYS_SOFTWARE: '1',
          EGL_PLATFORM: 'surfaceless',
          LP_NUM_THREADS: '2',
        },
      })
    : await chromium.launch({
        executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
        args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
      })
  const p = await browser.newPage({
    viewport: { width: 390, height: 697 },
    reducedMotion: 'reduce',
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 228))
      errors.push(m.text())
    }
  })
  p.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  await p.goto(server.resolvedUrls.local[0])
  await p.waitForSelector('#porcelain')
  const snap = async (file) => {
    if (shots)
      await p.screenshot({ path: shots + '/' + file + '.jpg', quality: 95 })
  }
  const click = async (sel) => p.locator(sel).first().tap()
  const inspect = () =>
    p.evaluate(() => {
      const box = document.querySelector('#porcelain')
      const miss = [
        ...box.querySelectorAll('button,a[href],h2,.pc-stage,.pc-info'),
      ]
        .filter((el) => el.offsetWidth)
        .filter((el) => {
          const r = el.getBoundingClientRect()
          return (
            r.x < 0 ||
            r.y < 0 ||
            r.right > innerWidth + 1 ||
            r.bottom > innerHeight + 1
          )
        })
        .map((el) => el.outerHTML.substring(0, 54))
      return {
        width: box.scrollWidth - innerWidth,
        height: box.scrollHeight - innerHeight,
        miss,
      }
    })
  const issues = []
  const check = async (...which) => {
    const { width, height, miss } = await inspect()
    if (width > 1 || height > 1 || miss.length)
      issues.push({ which, width, height, miss })
  }
  for (const plate of plates) {
    const idx = plate.number
    assert.equal(await p.locator('#porcelain-title').innerText(), plate.product)
    await check(idx)
    await snap('top-' + idx)
    await click('[data-view=base]')
    if ([0, 1, 2, 5].includes(idx)) await snap('base-' + idx)
    await click('[data-view=reset]')
    if ([0, 1, 2, 3].includes(idx)) await snap('side-' + idx)
    await click('[data-facts]')
    assert.equal(await p.locator('.pc-facts a').getAttribute('href'), plate.url)
    if (idx === 0) await snap('facts')
    await p.keyboard.press('Escape')
    await click('[data-next]')
  }
  for (const [width, height] of [
    [320, 560],
    [568, 320],
    [844, 390],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height })
    await click('[data-next]')
    await check(width, height)
    await snap('dish-' + width)
    await click('[data-view=zoom]')
    await snap('zoom-' + width)
    await click('[data-prev]')
  }
  await click('[data-view=close]')
  assert.equal(await p.locator('#porcelain').count(), 0)
  console.log('12 pieces, 5 viewports', JSON.stringify(issues))
  assert.deepEqual(issues, [])
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server.close()
}
