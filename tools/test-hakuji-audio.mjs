// Render the actual mobile Web Audio graph without a microphone, browser
// sound device or wall-clock waits. Optional OUTPUT is signed 16-bit stereo.
import { chromium } from 'playwright-core'
import { readFile, writeFile, access } from 'node:fs/promises'
import assert from 'node:assert/strict'

const source = new URL('../hakuji/weight.js', import.meta.url)
const file = new URL('../public/', import.meta.url)
const executablePath =
  process.env.CHROMIUM ||
  (await access('/usr/bin/chromium').then(
    () => '/usr/bin/chromium',
    () => undefined,
  ))
const browser = await chromium.launch({ executablePath })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (err) => errors.push(err.stack))
  await page.exposeFunction('clip', async (key) => {
    assert.match(key, /^hakuji\/[a-z]+$/)
    return (await readFile(new URL(key + '.mp3', file))).toString('base64')
  })
  const script =
    'data:text/javascript;base64,' + (await readFile(source)).toString('base64')
  const { levels, peak, pcm, loaded } = await page.evaluate(
    async ({ script, save }) => {
      const { createWeight } = await import(script)
      const rate = 48000,
        seconds = 42
      const ctx = new OfflineAudioContext(2, seconds * rate, rate)
      const noise = ctx.createBuffer(1, rate, rate)
      noise
        .getChannelData(0)
        .set(Float32Array.from({ length: rate }, () => 2 * Math.random() - 1))
      const output = ctx.createGain()
      output.gain.value = 0.35
      output.connect(ctx.destination)
      const loaded = []
      async function load(key) {
        const bin = atob(await window.clip(key))
        const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
        loaded.push(key)
        return ctx.decodeAudioData(bytes.buffer)
      }
      const fx = createWeight({ ctx, output, noise, load })
      await fx.warm()
      const cues = [
        [0, 'bay'],
        [0.1, 'lock'],
        [0.56, 'engine'],
        [1.29, 'hiss', 0.61, 0.46],
        [2.57, 'servo', 0.95, -0.4],
        [3.45, 'lock', 1, -0.23],
        [4.09, 'lock', 1, 0.23],
        [4.98, 'cockpit'],
        [5, 'click'],
        [5.1, 'power', 0.81],
        [5.39, 'sync', 0.87],
        [5.44, 'start'],
        [8.35, 'fight'],
        [8.43, 'step', 1, -0.28],
        [9.15, 'step', 1, 0.24],
        [9.92, 'roar'],
        [11.4, 'step', 0.7, 0.36],
        [12.12, 'hit'],
        [12.74, 'crack'],
        [13.19, 'smash'],
        [14.48, 'gate'],
        [15.8, 'gun'],
        [16.58, 'shock'],
        [17.04, 'fall'],
        [18.05, 'smash'],
        [18.12, 'pause'],
        [18.76, 'gun'],
        [19.22, 'resume'],
        [19.31, 'step'],
        [20.09, 'smash'],
        [23.9, 'thunder'],
        [28.06, 'focus'],
        [28.65, 'still'],
        [29.65, 'gun'],
        [30.29, 'jet'],
        [34.04, 'collapse'],
        [35.15, 'splinter'],
        [35.52, 'shock', 1.22],
        [39, 'thunder'],
        [39.11, 'exit'],
        [40, 'engine'],
      ]
      const later = cues.map(([at, name, level, pan]) =>
        ctx.suspend(at).then(() => {
          switch (name) {
            case 'bay':
            case 'cockpit':
            case 'fight':
              fx.ambience(name)
              break
            case 'still':
              fx.ambience(null)
              break
            case 'pause':
              fx.stop()
              break
            case 'resume':
              fx.resume()
              break
            case 'exit':
              fx.dispose()
              break
            default:
              fx.play(name, level, pan)
          }
          return ctx.resume()
        }),
      )
      const buffer = await ctx.startRendering()
      await Promise.all(later)
      let peak = 0
      const levels = new Array(seconds * 2).fill(0)
      const raw = new Int16Array(buffer.length * 2)
      for (let ch = 0; ch < 2; ch++) {
        const samples = buffer.getChannelData(ch)
        samples.forEach((s, i) => {
          peak = Math.max(peak, Math.abs(s))
          raw[i * 2 + ch] = Math.round(32767 * s)
          levels[Math.floor((i * 2) / rate)] += s * s
        })
      }
      let pcm = ''
      if (save) {
        const data = new Uint8Array(raw.buffer)
        for (let i = 0; i < data.length; i += 16384)
          pcm += String.fromCharCode(...data.subarray(i, i + 16384))
      }
      return {
        levels: levels.map((l) => Math.sqrt(l / rate)),
        peak,
        pcm: btoa(pcm),
        loaded,
      }
    },
    { script, save: !!process.env.OUTPUT },
  )
  console.log(
    'Loaded',
    loaded,
    'peak',
    peak,
    'RMS dBFS/500ms',
    levels.map((l) => Math.round(20 * Math.log10(l))).join(' '),
  )
  if (process.env.OUTPUT)
    await writeFile(process.env.OUTPUT, Buffer.from(pcm, 'base64'))
  assert.deepEqual(errors, [])
  assert.equal(loaded.length, 7)
  assert.ok(peak > 0.1 && peak < 1, 'no clipping on collisions')
  assert.ok(
    levels[17] > 0.01 && levels[21] > 0.02 && levels[26] > 0.02,
    'step, roar and crash',
  )
  assert.ok(
    levels[41] > 0.01 && levels[42] > 0.002,
    'collapsing floor and late debris',
  )
  assert.ok(levels[48] > 0.01 && levels[51] > 0.002, 'thunder and delayed roll')
  assert.equal(levels[37], 0, 'mixer paused during collision')
  assert.ok(levels[39] > 0.001, 'mixer resumed')
  assert.ok(
    levels[57] > levels[58] * 2 && levels[59] > levels[58] * 2,
    'quiet beat between spin-up and ignition',
  )
  assert.ok(
    levels[61] > 0.01 && levels[70] > 0.01 && levels[71] > 0.01,
    'sustained jet and gate collapse',
  )
  assert.ok(
    levels.slice(79).every((l) => l === 0),
    'nothing leaks after exit',
  )
} finally {
  await browser.close()
}
