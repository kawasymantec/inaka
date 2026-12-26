// Only in the development server used by these tests, expose a repeatable
// simulation clock. Vehicle physics, collision, rendering and UI are real.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
export async function playTest(
  {
    name,
    harness,
    transform,
    viewport = { width: 880, height: 534 },
    touch = false,
  },
  run,
) {
  const shots = process.env.SHOTS
  if (shots) await mkdir(shots, { recursive: true })
  const server = await createServer({
    cacheDir: 'node_modules/.vite-' + name,
    server: { host: '127.0.0.1', port: 0, hmr: false },
    plugins: [
      {
        name: 'test-' + name,
        enforce: 'pre',
        transform(code, id) {
          if (id.endsWith('/main.js'))
            return (
              code.split('renderer.setAnimationLoop')[0] +
              `
function testTick(seconds) {
  while(seconds>1e-8){
    const dt=Math.min(.02,seconds)
    if (!mode)update(dt)
    else if(speaking)converse(dt)
    seconds-=dt
  }
}
window.game={
  render,tick:testTick,save,player,hero,car,crowd,
  get state(){return {mode,t,yaw,pitch,driving,speed,heat,job,action:$('action').dataset.label,step:save.step}},
  ${harness}
}
update(.012);$('loading').hidden=true`
            )
          return transform?.(code, id)
        },
      },
    ],
  })
  await server.listen()
  const errors = []
  let browser
  try {
    browser = await chromium.launch({
      executablePath:
        process.env.CHROMIUM ||
        (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
      args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
    })
    const page = await browser.newPage({
      viewport,
      hasTouch: touch,
      isMobile: touch,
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
        errors.push(m.text().slice(0, 400))
        console.error(m.text().slice(0, 400))
      }
    })
    page.setDefaultTimeout(125000)
    await page.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle' })
    await page.waitForFunction(
      () =>
        window.game ||
        document.querySelector('#loading small')?.innerText.includes('失敗'),
    )
    assert.deepEqual(errors, [])
    async function shot(file, draw = true) {
      if (!shots) return
      if (draw) await page.evaluate(() => game.render())
      await page.screenshot({ path: shots + '/' + file + '.jpg', quality: 93 })
    }
    await run({ page, shot })
    assert.deepEqual(errors, [])
  } finally {
    await browser?.close()
    await server.close()
  }
}
