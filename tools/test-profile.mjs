// Use the unmodified animation loop, including the Three shadow and mirror
// passes. Set BROWSER=webkit to exercise Safari's touch and clipboard paths.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readFile, mkdir } from 'node:fs/promises'
import { createServer } from 'vite'
import { chromium, webkit, devices } from 'playwright-core'

const server = process.env.URL
  ? null
  : await createServer({
      cacheDir: 'node_modules/.vite-profile',
      server: { port: 0, host: '127.0.0.1', hmr: false },
    })
const shots = process.env.SHOTS
if (shots) await mkdir(shots, { recursive: true })
const errors = []
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium
let browser
try {
  await server?.listen()
  browser = await engine.launch(
    engine === webkit
      ? { executablePath: process.env.WEBKIT }
      : {
          executablePath:
            process.env.CHROMIUM ||
            (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
          args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
        },
  )
  const page = await browser.newPage({
    ...devices['iPhone 13'],
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    acceptDownloads: true,
  })
  page.setDefaultTimeout(240000)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text().slice(0, 180))
    }
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  const shot = async (name) => {
    if (shots)
      await page.screenshot({ path: shots + '/' + name + '.jpg', quality: 92 })
  }
  const click = async (name) =>
    page.getByRole('button', { name, exact: true }).tap()
  const pause = () => page.locator('#pause').tap()
  const analyze = () =>
    page.locator('#panel button').filter({ hasText: '処理分析' }).tap()
  const fit = async () =>
    assert.ok(
      await page.evaluate(() => {
        const p = document.getElementById('panel')
        return (
          p.scrollWidth <= p.clientWidth + 1 &&
          p.offsetWidth <= innerWidth &&
          p.offsetHeight <= innerHeight
        )
      }),
    )
  const url = process.env.URL || server.resolvedUrls.local[0]
  const auto = !!process.env.AUTO
  await page.goto(
    url + (auto ? '?profile=1' : '') + (process.env.VIEW || '#summer'),
    { waitUntil: 'domcontentloaded' },
  )
  await page.locator('#loading').waitFor({ state: 'hidden' })
  console.log('game loaded', url)
  if (!auto) {
    assert.equal(await page.locator('#perf-live').isVisible(), false)
    await pause()
    await analyze()
    await fit()
    await shot('start')
    await click('計測を開始')
  }
  await page.waitForFunction(() =>
    document.querySelector('#perf-live b')?.textContent.includes('FPS'),
  )
  await page.keyboard.down('w')
  await page.evaluate(async () => {
    for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame)
  })
  await page.keyboard.up('w')
  await shot('live')
  console.log('live', await page.locator('#perf-live').innerText())
  await pause()
  // Exercise manual resolution changes and history across a pause.
  if (auto) {
    for (let i = 0; i < 2; i++)
      await page
        .locator('#panel button')
        .filter({ hasText: '画質' })
        .first()
        .tap()
    await click('続ける')
    await page.waitForFunction(
      () => document.querySelector('body>canvas').width / innerWidth < 0.9,
    )
    await pause()
  }
  await shot('menu')
  await analyze()
  await fit()
  await shot('report')
  const results = await page.locator('.pf-report').innerText()
  console.log(results)
  assert.doesNotMatch(results, /NaN|undefined|Infinity/)
  assert.match(results, /CPU側平均/)
  assert.match(results, /GPU平均/)
  if (auto) assert.match(results, /画質変更/)
  assert.equal(await page.locator('.pf-history svg').count(), 1)
  assert.equal(await page.locator('#panel.profile tbody tr').count(), 14)
  assert.equal(await page.locator('#perf-live').isVisible(), false)
  await page.evaluate(() =>
    document.querySelector('.pf-history').scrollIntoView({ block: 'start' }),
  )
  await shot('peak')
  await page.evaluate(() => (document.getElementById('panel').scrollTop = 0))
  // Clipboard can be denied on a user's phone. The same report must
  // remain selectable and the rest of the menu must still work.
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async writeText(s) {
          window.copied = s
        },
      },
      configurable: true,
    }),
  )
  await click('結果をコピー')
  assert.match(await page.evaluate(() => window.copied), /CPU側が最長/)
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    }),
  )
  await click('コピーしました')
  const text = await page.locator('#panel textarea').inputValue()
  assert.match(text, /CPU側が最長/)
  assert.match(text, /影の描画/)
  console.log('manual copy OK')
  await page.evaluate(() => (document.getElementById('panel').scrollTop = 0))
  const [dl] = await Promise.all([
    page.waitForEvent('download', { timeout: 25000 }),
    click('CSVを保存'),
  ])
  assert.match(dl.suggestedFilename(), /\.csv$/)
  const csv = await readFile(await dl.path(), 'utf8')
  const [header, ...lines] = csv
    .trim()
    .split('\r\n')
    .map((row) => row.split(','))
  assert.ok(lines.length >= 2)
  assert.ok(lines.some((r) => +r[header.indexOf('影の描画_描画回数')] > 0))
  for (const row of lines) {
    assert.equal(row.length, header.length)
    const val = (k) => Number(row[header.indexOf(k)])
    assert.ok(val('本画面の描画_描画回数') > 0)
    assert.equal(val('画面の仕上げ_描画回数'), 1)
    const calls = header
      .filter((k) => k.endsWith('_描画回数'))
      .reduce((a, k) => a + val(k), 0)
    assert.equal(calls, val('描画回数'))
    const time = header
      .filter((k) => k.endsWith('_ms') && !['CPU側_ms', '間隔_ms'].includes(k))
      .reduce((a, k) => a + val(k), 0)
    assert.ok(Math.abs(time - val('CPU側_ms')) < 0.02)
  }
  console.log('CSV', lines.length, 'frames')
  await click('計測を終了')
  assert.equal(await page.locator('.pf-state').innerText(), '計測終了')
  await page.setViewportSize({ width: 844, height: 390 })
  await fit()
  await shot('landscape')
  await page.setViewportSize({ width: 320, height: 620 })
  await fit()
  await shot('compact')
  await click('メニューへ')
  await page.locator('#panel button').filter({ hasText: 'FPS表示' }).tap()
  await click('続ける')
  await page.locator('#fps').waitFor({ state: 'visible' })
  assert.equal(await page.locator('#perf-live').isVisible(), false)
  assert.equal(
    await page.evaluate(() =>
      document.querySelector('body>canvas').getContext('webgl2').getError(),
    ),
    0,
  )
  assert.deepEqual(errors, [])
  console.log('profile passed')
} finally {
  await browser?.close()
  await server?.close()
}
