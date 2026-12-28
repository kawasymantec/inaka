// Render the actual mobile Web Audio graph without a microphone, browser
// sound device or wall-clock waits. Optional OUTPUT is signed 16-bit stereo.
import { chromium } from 'playwright-core'
import { banks } from '../hakuji/soundBank.js'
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
  const moduleUrl = (contents) =>
    'data:text/javascript;base64,' + Buffer.from(contents).toString('base64')
  const bankUrl = moduleUrl(
    await readFile(new URL('../hakuji/soundBank.js', import.meta.url)),
  )
  const script = moduleUrl(
    (await readFile(source, 'utf-8')).replace('./soundBank.js', bankUrl),
  )
  const { levels, peak, pcm, loaded, title, feet } = await page.evaluate(
    async ({ script, save, banks }) => {
      const { createWeight } = await import(script)
      const rate = 48000,
        seconds = 63
      const ctx = new OfflineAudioContext(2, seconds * rate, rate)
      const output = ctx.createGain()
      output.gain.value = 0.35
      output.connect(ctx.destination)
      const loaded = []
      async function load(key) {
        const bin = atob(await window.clip(key))
        const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
        loaded.push(key)
        const decoded = await ctx.decodeAudioData(bytes.buffer)
        const data = decoded.getChannelData(0)
        let end = 0
        for (const [name, [at, ms]] of Object.entries(
          banks[key.split('/')[1]],
        )) {
          if (at < end || at + ms > decoded.duration * 1000)
            throw Error('Invalid cue boundary: ' + name)
          end = at + ms
          const sample = data.subarray(at * 48, end * 48)
          if (!sample.some((n) => Math.abs(n) > 0.03))
            throw Error('Silent cue: ' + name)
        }
        return decoded
      }
      const fx = createWeight({ ctx, output, load })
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
        [39, 'still'],
        [39.55, 'omen'],
        [40.27, 'beasttitle'],
        [40.54, 'roar'],
        [44.98, 'glint'],
        [45.7, 'herotitle'],
        [49.7, 'stomp', 1, 0.2],
        [51.55, 'step', 1, -0.2],
        [53.11, 'touchdown'],
        [56.93, 'swipe'],
        [57.15, 'armor'],
        [57.9, 'snarl'],
        [58.66, 'wound'],
        [60, 'thunder'],
        [60.11, 'exit'],
        [61, 'engine'],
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
      const take = (at, duration) =>
        buffer
          .getChannelData(0)
          .slice(Math.round(at * rate), Math.round((at + duration) * rate))
      const energy = (data) =>
        Math.sqrt(data.reduce((v, x) => v + x * x, 0) / data.length)
      const title = [40.27, 45.7, 53.11].map((t) => energy(take(t, 0.135)))
      const feet = [49.7, 51.55].map((t) => {
        const x = take(t, 0.64)
        const bass = new Float32Array(x.length)
        // Measure both the body and the onsets that survive a small speaker.
        for (let i = 1; i < x.length; i++)
          bass[i] = bass[i - 1] + 0.021 * (x[i] - bass[i - 1])
        return [energy(bass), energy(x.map((v, i) => v - bass[i]))]
      })
      return {
        title,
        feet,
        levels: levels.map((l) => Math.sqrt(l / rate)),
        peak,
        pcm: btoa(pcm),
        loaded,
      }
    },
    { script, save: !!process.env.OUTPUT, banks },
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
  assert.deepEqual(
    loaded.sort(),
    Object.keys(banks)
      .map((b) => 'hakuji/' + b)
      .sort(),
  )
  console.log(
    'Title and touchdown RMS',
    title,
    'low and mid/high foot energy',
    feet,
  )
  assert.ok(
    title.every((v) => v > 0.055),
    'immediate response to name strikes and landing',
  )
  assert.ok(
    feet.every(([low, detail]) => low > 0.012 && detail > 0.007),
    'phone detail and bass on both footsteps',
  )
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
    levels.slice(121).every((l) => l === 0),
    'nothing leaks after exit',
  )
  await checkScore(page, script)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

// Play each cue past its first repeat, with the same output gain and a
// selection of the loudest effects. Keep the standalone FX checks above.
async function checkScore(page, script) {
  const requests = []
  await page.route('http://score.test/**', (route) => {
    const name = new URL(route.request().url()).pathname.slice(1)
    if (!name)
      return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html>',
      })
    if (!['score.js', 'news.bin', 'sortie.bin'].includes(name))
      return route.abort()
    if (name.endsWith('.bin')) requests.push(name)
    return route.fulfill({
      path: new URL('../hakuji/' + name, import.meta.url).pathname,
      contentType: name.endsWith('.js')
        ? 'text/javascript'
        : 'application/octet-stream',
    })
  })
  await page.goto('http://score.test/')
  const result = await page.evaluate(async (script) => {
    const { createScore } = await import('/score.js')
    const { createWeight } = await import(script)
    const rate = 48000
    const ctx = new OfflineAudioContext(2, 292 * rate, rate)
    const output = ctx.createGain()
    output.gain.value = 0.35
    output.connect(ctx.destination)
    const load = async (key) => {
      const raw = atob(await window.clip(key))
      return ctx.decodeAudioData(
        Uint8Array.from(raw, (c) => c.charCodeAt(0)).buffer,
      )
    }
    const fx = createWeight({ ctx, output, load })
    const score = createScore({ ctx, output })
    await Promise.all([score.preload(), fx.warm()])
    // Seal the network before the TV starts. Even a fast-forward to the
    // second bank must play the locally held music on a cold page.
    window.fetch = () => Promise.reject(new Error('offline'))
    score.play('news')
    await score.prepare('invasion').ready
    const events = [
      [
        25,
        async () => {
          score.play('invasion')
          await score.prepare('launch').ready
        },
      ],
      [25.76, () => fx.play('beasttitle')],
      [26.04, () => fx.play('roar')],
      [29, () => fx.play('smash')],
      [44.5, () => score.duck(true)],
      [46, () => score.duck(false)],
      [84, () => score.play('launch')],
      [94.48, () => fx.play('herotitle')],
      [110, score.pause],
      [111, score.resume],
      [165, () => score.prepare('fight').ready],
      [185, () => fx.play('touchdown')],
      [187, () => score.play('fight')],
      [187.2, () => fx.play('step')],
      [188, () => fx.play('thunder')],
      [191, () => fx.play('smash')],
      [289, () => score.play(null)],
      [290, () => fx.play('gun')],
    ]
    const pending = events.map(([t, action]) =>
      ctx
        .suspend(t)
        .then(action)
        .then(() => ctx.resume()),
    )
    const mix = await ctx.startRendering()
    await Promise.all(pending)
    const rms = (t, dt) => {
      const part = mix
        .getChannelData(0)
        .subarray(Math.round(t * rate), Math.round((t + dt) * rate))
      return Math.sqrt(part.reduce((sum, x) => sum + x * x, 0) / part.length)
    }
    let peak = 0
    for (let ch = 0; ch < 2; ch++)
      for (const x of mix.getChannelData(ch)) peak = Math.max(peak, Math.abs(x))
    return {
      peak,
      // The second bar sample is one complete invasion loop after the first.
      duck: rms(45, 0.8) / rms(82.5, 0.8),
      seams: [23.015, 81.258, 183.466, 286.293].map((t) => rms(t - 0.04, 0.08)),
      paused: rms(110.1, 0.8),
      resumed: rms(111.1, 0.8),
      quiet: rms(289.65, 0.3),
    }
  }, script)
  console.log('Score and effects', result)
  assert.deepEqual(requests.sort(), ['news.bin', 'sortie.bin'])
  assert.ok(result.peak > 0.2 && result.peak < 1, 'no clipping with effects')
  assert.ok(result.duck > 0.32 && result.duck < 0.4, 'radio lowers the score')
  assert.ok(
    result.seams.every((v) => v > 0.001),
    'all four loops audible',
  )
  assert.equal(result.paused, 0, 'music paused')
  assert.ok(result.resumed > 0.001, 'music resumed')
  assert.equal(result.quiet, 0, 'music stops before cannon fire')
}
