// Exercise the village and episode's shared Web Audio output without WebGL.
// Chromium supplies the real audio graph. Only the iOS interruption state,
// session preference and restrictions on which gestures may resume are simulated.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: false,
  cacheDir: 'node_modules/.vite-sound-resume',
  server: { host: '127.0.0.1', port: 0, hmr: false },
})
let browser
try {
  await vite.listen()
  browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM ||
      (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  })
  const page = await browser.newPage({ hasTouch: true, isMobile: true })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.stack))
  await page.route('**/index.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<button id="start">Play</button><button id="sound">Audio</button><button id="stick">Move</button>',
    }),
  )
  await page.goto(vite.resolvedUrls.local[0] + 'index.html')
  await page.evaluate(async () => {
    Object.defineProperty(navigator, 'audioSession', {
      configurable: true,
      value: { type: 'auto' },
    })
    // Emulate iOS granting playback only at touchend, even though the
    // pointerdown handler already created the context. Reject earlier attempts.
    let allowed = ['touchend']
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        this.suspend()
        Object.defineProperty(this, 'state', {
          value: 'suspended',
          configurable: true,
        })
      }
      resume() {
        if (
          allowed &&
          !(window.event?.isTrusted && allowed.includes(window.event.type))
        )
          return Promise.reject(
            new DOMException('Gesture required', 'NotAllowedError'),
          )
        allowed = undefined
        delete this.state
        return super.resume()
      }
    }
    const audio = await import('/sound.js')
    // Match the hidden branch in main.js and controls which cancel native taps.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) audio.suspend()
    })
    const stick = document.getElementById('stick')
    stick.onpointerup = (e) => e.stopPropagation()
    stick.ontouchend = (e) => {
      e.stopPropagation()
      e.preventDefault()
    }
    document.getElementById('sound').onclick = () => audio.toggle()
    document.getElementById('start').onpointerdown = () => {
      audio.unlock()
      const { ctx, output } = audio.machinery((bus) => bus)
      const meter = ctx.createAnalyser()
      meter.fftSize = 1024
      const samples = new Float32Array(meter.fftSize)
      output.connect(meter)
      // Keep a real in-game source playing across all interruptions.
      audio.rev(6)
      window.probe = {
        audio,
        ctx,
        signal() {
          meter.getFloatTimeDomainData(samples)
          return samples.some((v) => Math.abs(v) > 0.0005)
        },
        hidden(value) {
          Object.defineProperty(document, 'hidden', {
            value,
            configurable: true,
          })
          document.dispatchEvent(new Event('visibilitychange'))
        },
        async interrupt(events) {
          allowed = events
          await ctx.suspend()
          Object.defineProperty(ctx, 'state', {
            value: 'interrupted',
            configurable: true,
          })
        },
      }
    }
  })
  const playing = async (cause) => {
    const before = await page.evaluate(() => probe.ctx.currentTime)
    try {
      await page.waitForFunction(
        (start) =>
          probe.audio.audible() &&
          probe.ctx.currentTime > start + 0.06 &&
          probe.signal(),
        before,
      )
    } catch (error) {
      const state = await page.evaluate(() => ({
        state: probe.ctx.state,
        muted: probe.audio.muted,
        time: probe.ctx.currentTime,
      }))
      throw new Error('Silent after ' + cause + ' ' + JSON.stringify(state), {
        cause: error,
      })
    }
  }
  const hide = async () => {
    await page.evaluate(() => probe.hidden(true))
    await page.waitForFunction(() => probe.ctx.state === 'suspended')
  }
  const session = () => page.evaluate(() => navigator.audioSession?.type)

  await page.tap('#start')
  await playing('first touchend')
  assert.equal(await session(), 'playback')
  await hide()
  assert.equal(await page.evaluate(() => probe.audio.audible()), false)
  assert.equal(await session(), 'auto')
  await page.evaluate(() => probe.hidden(false))
  await playing('visibilitychange')
  assert.equal(await session(), 'playback')
  await hide()
  await page.evaluate(() => {
    delete document.hidden
    dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await playing('pageshow')
  await page.evaluate(async () => {
    await probe.interrupt()
    probe.ctx.dispatchEvent(new Event('statechange'))
  })
  await playing('OS interruption')
  // Keep the underlying graph stopped while returning 'running' to the game.
  // Only a new suspend/resume cycle on this graph will make its clock advance.
  await page.evaluate(async () => {
    await probe.ctx.suspend()
    Object.defineProperty(probe.ctx, 'state', {
      value: 'running',
      configurable: true,
    })
    const suspend = probe.ctx.suspend.bind(probe.ctx)
    probe.ctx.suspend = () => {
      delete probe.ctx.state
      delete probe.ctx.suspend
      return suspend()
    }
    dispatchEvent(new Event('focus'))
  })
  await playing('frozen output clock')
  await page.evaluate(() => {
    probe.hidden(true)
    probe.hidden(false)
  })
  await playing('fast app switch')

  // Simulate a denied automatic resume. A subsequent gesture must still work.
  for (const [events, gesture] of [
    [['pointerup', 'touchend'], () => page.tap('#stick')],
    [['keydown'], () => page.keyboard.press('w')],
    [['click'], () => page.click('#stick')],
  ]) {
    await page.evaluate(async (events) => {
      await probe.interrupt(events)
      probe.hidden(false)
    }, events)
    assert.equal(await page.evaluate(() => probe.audio.audible()), false)
    await gesture()
    await playing(events.join('/'))
  }

  // A stalled speaker should recover on the first press. A working one
  // should mute, stay muted through backgrounding, and unmute on request.
  await page.evaluate(() => probe.interrupt(['pointerup', 'touchend', 'click']))
  await page.tap('#sound')
  await playing('speaker recovery')
  await page.tap('#sound')
  await page.waitForFunction(() => probe.audio.muted && !probe.signal())
  assert.equal(await session(), 'auto')
  await hide()
  await page.evaluate(() => probe.hidden(false))
  await page.tap('#stick')
  assert.ok(await page.evaluate(() => probe.audio.muted && !probe.signal()))
  await page.tap('#sound')
  await playing('manual unmute')
  assert.equal(await session(), 'playback')

  // Unavailable or blocked session hints must not prevent normal Web Audio.
  for (const mode of ['absent', 'read-only']) {
    await hide()
    await page.evaluate((mode) => {
      Object.defineProperty(navigator, 'audioSession', {
        value: mode === 'absent' ? undefined : Object.freeze({ type: 'auto' }),
      })
      probe.hidden(false)
    }, mode)
    await playing(mode + ' audioSession')
  }
  assert.deepEqual(errors, [])
  console.log(
    'PASS shared output, first touch, visibility, pageshow, interruption, gesture retry, manual mute and session fallback',
  )
} finally {
  await browser?.close()
  await vite.close()
}
