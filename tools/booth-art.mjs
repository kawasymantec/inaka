// Run node tools/booth-art.mjs to refresh the four 640px booth cards.
// Use the live game modules and their actual inputs, without starting Vite.
import { chromium } from 'playwright-core'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const output = new URL('../public/prize/', import.meta.url)
await mkdir(output, { recursive: true })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--disable-gpu', '--disable-dev-shm-usage'],
})
try {
  const page = await browser.newPage()
  // Fulfil all requests in memory or from the local fair/ directory.
  await page.route('**/*', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><html lang="ja"><meta charset="utf-8">',
      })
    if (!/^\/(bells|goldfish|shooting|rings)\w*\.js$/.test(path))
      return route.abort()
    return route.fulfill({
      contentType: 'application/javascript',
      path: fileURLToPath(new URL('../fair' + path, import.meta.url)),
    })
  })
  await page.goto('http://127.0.0.1/')
  for (const name of ['bells', 'goldfish', 'shooting', 'rings']) {
    const data = await page.evaluate(async (name) => {
      const { create } = await import('./' + name + '.js')
      const board = document.createElement('canvas')
      board.width = board.height = 1280
      const ctx = board.getContext('2d')
      ctx.scale(1.6, 1.6)
      // Start on the blue-green bell each time this picture is taken.
      const random = Math.random
      if (name === 'bells') Math.random = () => 0.5
      const noop = () => {}
      const { draw, down, move, up } = create({
        ctx,
        status: noop,
        sound: noop,
        finish: noop,
      })
      Math.random = random
      const advance = (frames) => {
        for (let i = 0; i < frames; i++) draw(0.05)
      }
      const shot = (x = 0, y = 0, size = 800) => {
        const card = document.createElement('canvas')
        card.width = card.height = 640
        const g = card.getContext('2d')
        g.imageSmoothingQuality = 'high'
        g.drawImage(
          board,
          x * 1.6,
          y * 1.6,
          size * 1.6,
          size * 1.6,
          0,
          0,
          640,
          640,
        )
        return card.toDataURL('image/webp', 0.9).split(',')[1]
      }
      draw(0)
      if (name === 'bells') {
        down(404, 330)
        advance(20)
        return shot(191, 35, 609)
      }
      if (name === 'goldfish') {
        down(406, 397)
        advance(4)
        up(406, 397)
        advance(2)
        return shot(200, 203, 426)
      }
      if (name === 'shooting') {
        down(250, 170)
        advance(7)
        return shot()
      }
      // Three rings around bottlenecks, the next one just leaving the hand.
      const toss = (x, y) => {
        down(400, 700)
        move(x, y)
        up(x, y)
      }
      for (const [x, y] of [
        [400, 375],
        [242, 585],
        [488, 488],
      ]) {
        toss(x, y)
        advance(24)
      }
      toss(400, 585)
      draw(0.0305)
      return shot()
    }, name)
    await writeFile(
      new URL(name + '.webp', output),
      Buffer.from(data, 'base64'),
    )
    console.log('Captured', name)
  }
} finally {
  await browser.close()
}
