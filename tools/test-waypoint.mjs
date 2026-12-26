// Exercise the real HUD in isolation. Moving the target must not force
// a read of computed style or require rendering the entire 3D scene.
import { chromium } from 'playwright-core'
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const load = (name) => readFile(new URL('../' + name, import.meta.url), 'utf8')
const html = (await load('index.html'))
  .replace(/<script.*?<\/script>/gs, '')
  .replace(/<link[^>]*>/g, '')
const css = (await load('style.css')).replace(/url\(.*?\)/g, 'none')
const js = (await load('waypoint.js')).replace(
  'export function waypoint',
  'function waypoint',
)
const b = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
const errors = []
let total = 0
try {
  const p = await b.newPage({ isMobile: true, hasTouch: true })
  p.on('pageerror', (e) => errors.push(e.message))
  await p.setContent(html)
  await p.addStyleTag({ content: css })
  await p.addScriptTag({ content: js })
  await p.evaluate(() => {
    const marker = document.querySelector('#marker')
    window.place = waypoint(marker)
    document.getElementById('loading').hidden = true
    document.getElementById('quest').textContent = '自由散策'
    document.getElementById('goal').textContent = '木立の二段滝に向かう'
    document.getElementById('district').textContent = '西の沢の小橋'
    document.getElementById('money').textContent = '103,100'
  })
  for (const [width, height] of [
    [390, 697],
    [320, 568],
    [360, 648],
    [375, 570],
    [414, 828],
    [320, 480],
    [491, 575],
    [480, 320],
    [640, 360],
    [926, 428],
    [568, 320],
    [740, 356],
    [844, 390],
    [1024, 768],
  ]) {
    await p.setViewportSize({ width, height })
    for (const mode of [
      'walking',
      'truck',
      'riding',
      'chase',
      'near',
      'stop',
      'boost',
    ]) {
      const result = await p.evaluate(async (mode) => {
        const el = (id) => document.getElementById(id)
        const m = el('marker')
        el('hud').classList.toggle('cycling', mode === 'riding')
        el('action').textContent = mode === 'near' ? '小川を撮る' : ''
        el('hint').textContent =
          mode === 'stop' ? 'ここからは歩いて行こう　・　降りる' : ''
        el('remount').hidden = mode !== 'near'
        el('speed').textContent = [
          'truck',
          'chase',
          'riding',
          'stop',
          'boost',
        ].includes(mode)
          ? '24 km/h'
          : ''
        el('runJob').hidden = !['truck', 'stop', 'boost'].includes(mode)
        el('timer').textContent =
          mode === 'chase'
            ? '残り 85 秒'
            : mode === 'boost'
              ? 'かき氷 130 秒'
              : ''
        el('wanted').textContent = mode === 'chase' ? '★★☆' : ''
        m.lastElementChild.textContent = mode === 'chase' ? '2,018 m' : '418 m'
        await new Promise((ok) =>
          requestAnimationFrame(() => requestAnimationFrame(ok)),
        )
        const obstacles = [
          ...document.querySelectorAll(
            '#hud header,#status,#task,#mapButton,#wanted,#action,#hint,#speed,#stick,#mobile button,#runJob,#timer',
          ),
        ]
          .map((el) => [el.id, el.getBoundingClientRect()])
          .filter(([, r]) => r.width && r.height)
        const hits = new Map()
        // Short portrait phones have little room above the thumb buttons.
        // Check the controls themselves, even when the destination is clear.
        for (const [name, r] of obstacles) {
          if (!['action', 'speed', 'hint', 'runJob', 'timer'].includes(name))
            continue
          if (
            r.left < 0 ||
            r.right > innerWidth ||
            r.bottom > innerHeight ||
            r.top < 0
          )
            hits.set(name, 'outside viewport')
          for (const [other, b] of obstacles) {
            if (name === other) continue
            if (
              r.left < b.right &&
              r.right > b.left &&
              r.top < b.bottom &&
              r.bottom > b.top
            )
              hits.set(name, other)
          }
        }
        let n = 0
        for (const x of [-1, -0.87, -0.46, 0, 0.28, 0.88, 1]) {
          for (const y of [
            -1, -0.66, -0.57, -0.43, -0.21, 0, 0.21, 0.433, 0.68, 1,
          ]) {
            window.place(x, y)
            const r = m.getBoundingClientRect()
            if (
              r.left < 0 ||
              r.right > innerWidth ||
              r.top < 6 ||
              r.bottom > innerHeight
            )
              hits.set('edge', [x, y, r.left, r.top])
            for (const [id, b] of obstacles) {
              if (
                r.right > b.left &&
                r.left < b.right &&
                r.bottom > b.top &&
                r.top - 6 < b.bottom
              )
                hits.set(id, [x, y, r.left, r.top])
            }
            n++
          }
        }
        return { hits: Array.from(hits), n }
      }, mode)
      total += result.n
      if (result.hits.length)
        errors.push({ width, height, mode, hits: result.hits })
    }
  }
  console.log('Checked', total, 'projections and touch control layouts')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
