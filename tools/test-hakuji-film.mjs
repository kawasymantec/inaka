// Exercise even the short losing branch that is skipped in the controls test.
// Use a small drawing buffer and real WebGL programs. The village shots use
// the game camera and its two actors without loading the whole OSM map.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { mkdir, writeFile, access } from 'node:fs/promises'
import assert from 'node:assert/strict'
const shots = process.env.SHOTS
if (shots) await mkdir(shots, { recursive: true })
const vite = await createServer({
  cacheDir: 'node_modules/.vite-film',
  server: { host: '127.0.0.1', port: 0, hmr: false },
})
await vite.listen()
const errors = []
let browser
try {
  const executablePath =
    process.env.CHROMIUM ||
    (await access('/usr/bin/chromium').then(
      () => '/usr/bin/chromium',
      () => undefined,
    ))
  browser = await chromium.launch({
    executablePath,
    args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
  })
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } })
  page.on('pageerror', (e) => errors.push(e.stack))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 500))
  })
  await page.route('**/index.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><html lang="ja"><meta charset="UTF-8"></html>',
    }),
  )
  await page.goto(vite.resolvedUrls.local[0] + 'index.html')
  const count = await page.evaluate(async (save) => {
    const { warmValley } = await import('/hakuji/arena.js')
    const valley = warmValley()
    const { createReel, reels, frames } = await import('/hakuji/shots.js')
    const { scene, camera, T, renderer } = await import('/engine.js')
    const host = document.createElement('section')
    document.body.append(host)
    const hero = { g: new T.Group() }
    scene.add(hero.g, new T.AmbientLight(0xffffff, 1.7))
    const before = scene.children.length
    const oldFov = camera.fov
    const fx = { ambience() {} }
    const crew = [
      '千里眼のフミ',
      '鋼の源',
      '紅蓮の清',
      '水門の番人サヨ',
      '白磁の鬼姫ハル',
    ]
    let set, end
    const hits = []
    const render = () => renderer.render(scene, camera)
    window.draw = (name, n) => {
      const portrait = n % 2 === 0
      // Exercise each orientation independently of the physical monitor.
      renderer.setPixelRatio(save ? 0.79 : 0.34)
      renderer.setSize(portrait ? 325 : 640, portrait ? 645 : 360)
      if (!set) {
        end = false
        set = createReel({
          host,
          valley,
          name,
          hero,
          camera,
          render,
          renderer,
          fx,
          sfx(key) {
            if (key === 'omen' || key === 'beasttitle') hits.push(key)
          },
          finish() {
            end = true
          },
        })
      }
      if (
        host.querySelector('img') ||
        Number(host.firstElementChild?.dataset.cut) !== n
      )
        throw Error('Wrong cut ' + n)
      let calls = 0
      let pixels
      for (const dt of [0.19, 0.97, frames[n][0] - 1.23]) {
        set.update(dt)
        const giant = host.querySelector('.hj-giant:not([hidden])')
        if (Boolean(giant) !== (n === 7 && dt <= 0.97))
          throw Error('Premiere timing on ' + n)
        if (
          giant &&
          (giant.textContent.trim().replace(/\s/g, '') !==
            '星喰らいの彗星獣ヨイバミ' ||
            giant.style.getPropertyValue('--strike') !==
              (dt === 0.19 ? '0' : '1'))
        )
          throw Error('Monster introduction')
        if (
          n === 7 &&
          hits.join() !== (dt === 0.19 ? 'omen' : 'omen,beasttitle')
        )
          throw Error('Repeated title or missing cue')
        const title = host.querySelector('.hj-id:not([hidden])')
        const onAir = name === 'team' && n >= 32 && n <= 36 && dt === 0.97
        if (Boolean(title) !== onAir) throw Error('Crew ID timing ' + n)
        if (
          title &&
          (title.querySelector('b').textContent !== crew[n - 32] ||
            !crew[n - 32].endsWith(frames[n][1].split('「')[0]) ||
            !title.querySelector('span + b') ||
            !title.querySelector('span').textContent ||
            /NaN|Infinity/.test(title.querySelector('path').getAttribute('d')))
        )
          throw Error('Crew ID ' + n)
        const lens = set.camera ?? camera
        if (set.scene) renderer.render(set.scene, lens)
        if (
          !lens.matrixWorld.elements.every(Number.isFinite) ||
          !lens.projectionMatrix.elements.every(Number.isFinite)
        )
          throw Error('Camera ' + n)
        calls = renderer.info.render.calls
        if (calls < 1) throw Error('Blank cut ' + n)
        if (dt === 0.97 && save)
          pixels = renderer.domElement
            .toDataURL('image/jpeg', 0.84)
            .split(',')[1]
      }
      if (Number(host.firstElementChild.dataset.cut) !== n)
        throw Error('Premature transition on cut ' + n)
      const sub = host.querySelector('.hj-sub')
      if (!sub.hidden && Number(sub.style.opacity) > 0)
        throw Error('No hold after subtitle ' + n)
      set.next()
      if (host.querySelector('.hj-id:not([hidden])'))
        throw Error('Crew ID after cut ' + n)
      if (end) {
        set.dispose()
        set = null
        if (
          !hero.g.visible ||
          host.childElementCount ||
          scene.children.length !== before ||
          camera.fov !== oldFov
        )
          throw Error('Leaked stage ' + name)
      }
      return { pixels, calls }
    }
    return reels
  }, !!shots)
  const ids = new Set()
  for (const [name, cuts] of Object.entries(count)) {
    for (const n of cuts) {
      ids.add(n)
      await page.setViewportSize(
        n % 2 === 0 ? { width: 325, height: 645 } : { width: 640, height: 360 },
      )
      const { pixels, calls } = await page.evaluate(
        ([name, n]) => window.draw(name, n),
        [name, n],
      )
      if (shots)
        await writeFile(
          shots + '/cut-' + n + '.jpg',
          Buffer.from(pixels, 'base64'),
        )
      console.log(name, n, calls)
      assert.deepEqual(errors, [])
    }
  }
  assert.equal(ids.size, 41)
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await vite.close()
}
