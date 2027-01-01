import * as village from '../sound.js'
import { clamp } from './records.js'
// Three mono banks share the village output. The individual knocks are
// scheduled on the audio clock to keep their count independent of frame rate.
const events = {
  walker: ['moans', 0.25, 2.11, 1.43],
  runner: ['moans', 3.29, 2.3, 1.11],
  screamer: ['moans', 6.45, 2.81, 1.2],
  pain: ['moans', 9.71, 0.91, 1.6],
  keeper: ['moans', 12.6, 2.78, 1.54],
  brute: ['moans', 12.7, 1.76, 1.11],
  crawler: ['moans', 3.26, 1.04, 0.94],
  drowned: ['moans', 0.51, 1.63, 1.35],
  knock: ['foley', 0.422, 0.387, 1.8],
  stone: ['foley', 2.406, 0.82, 1.8],
  chip: ['foley', 3.36, 0.86, 1.48],
  swing: ['foley', 4.59, 0.96, 1.4],
  crush: ['foley', 6.56, 1.04, 1.6],
  rifle: ['foley', 8.72, 1.77, 1.37],
  shotgun: ['foley', 11.38, 1.88, 1.5],
  reload: ['foley', 14.079, 1.36, 1.4],
  swarm: ['valley', 13.33, 8.29, 1.74],
  outside: ['valley', 0.83, 11.81, 1.31],
  cave: ['valley', 23.35, 9.42, 1.24],
}
export function createSoundscape() {
  const sources = new Set(),
    banks = {},
    loops = {},
    abort = new AbortController()
  let ctx,
    master,
    noise,
    ready,
    paused = false,
    beat = 0,
    lastMoan = 0
  function start() {
    if (!village.audible()) village.unlock()
    if (ready || abort.signal.aborted) return ready
    village.machinery((bus) => {
      if (!bus.ctx || !bus.output) return
      ctx = bus.ctx
      noise = bus.noise
      master = ctx.createGain()
      master.gain.value = paused ? 0 : 1
      master.connect(bus.output)
      ready = Promise.all(
        ['moans', 'foley', 'valley'].map(async (id) => {
          try {
            const r = await fetch(
              new URL('./night/' + id + '.mp3', document.baseURI),
              { signal: abort.signal },
            )
            if (!r.ok) throw Error(r.status)
            const data = await ctx.decodeAudioData(await r.arrayBuffer())
            if (!abort.signal.aborted) banks[id] = data
          } catch (e) {
            if (!abort.signal.aborted)
              console.warn('夜の効果音を読み込めませんでした', id, e)
          }
        }),
      )
    })
    return ready
  }
  function track(node) {
    sources.add(node)
    node.onended = () => {
      sources.delete(node)
      node.disconnect()
    }
  }
  function output(source, volume, panning) {
    const g = ctx.createGain()
    g.gain.value = volume
    if (panning && ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner()
      pan.pan.value = clamp(panning, -1, 1)
      source.connect(pan).connect(g)
    } else source.connect(g)
    g.connect(master)
    return g
  }
  function pulse(
    f = 90,
    t = 0.48,
    v = 0.49,
    end = 25,
    delay = 0,
    rough = false,
  ) {
    if (!master || paused || village.muted) return
    const when = ctx.currentTime + delay,
      src = rough ? ctx.createBufferSource() : ctx.createOscillator()
    let dest = src
    if (rough) {
      src.buffer = noise
      src.loop = true
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.setValueAtTime(f, when)
      lp.frequency.exponentialRampToValueAtTime(end, when + t)
      src.connect(lp)
      dest = lp
    } else {
      src.frequency.setValueAtTime(f, when)
      src.frequency.exponentialRampToValueAtTime(end, when + t * 0.85)
    }
    const { gain } = output(dest, 0, 0)
    gain.setValueAtTime(0, when)
    gain.linearRampToValueAtTime(v, when + 0.014)
    gain.exponentialRampToValueAtTime(0.0001, when + t)
    track(src)
    src.start(when)
    src.stop(when + t + 0.02)
  }
  function play(id, volume = 1, pan = 0, rate = 1, delay = 0, loop = false) {
    if (!master || ((paused || village.muted) && !loop)) return
    if (id === 'bell') {
      village.chime(2, pan)
      return
    }
    if (id === 'thunder') {
      pulse(1250, 4.1, 2.2, 60, delay, true)
      pulse(87, 3.4, 0.64, 27, delay + 0.12)
      pulse(440, 2.6, 1.93, 36, delay + 0.59, true)
      return
    }
    if (id === 'hurt') {
      pulse(144, 0.36, 0.74)
      pulse(1530, 0.32, 0.58, 80, 0, true)
      return
    }
    if (id === 'creak') {
      pulse(85, 4.4, 1.2)
      pulse(465, 4.4, 1.73, 84, 0, true)
    }
    if (id === 'shotgun' || id === 'rifle' || id === 'crush' || id === 'keeper')
      pulse(
        id === 'keeper' ? 63 : 116,
        id === 'keeper' ? 2 : 0.74,
        0.65,
        25,
        delay,
      )
    if (id === 'knock' || id === 'stone' || id === 'chip')
      pulse(id === 'knock' ? 178 : 280, 0.21, 0.3, 72, delay)
    const clip = events[id]
    if (!clip || !banks[clip[0]]) return
    const [file, at, d, mix] = clip,
      src = ctx.createBufferSource(),
      when = ctx.currentTime + delay
    src.buffer = banks[file]
    src.playbackRate.value = rate
    const g = output(src, 0, pan)
    track(src)
    if (loop) {
      src.loop = true
      src.loopStart = at
      src.loopEnd = at + d
      src.start(when, at)
      return g
    }
    g.gain.setValueAtTime(0, when)
    g.gain.linearRampToValueAtTime(volume * mix, when + 0.006)
    g.gain.setValueAtTime(volume * mix, when + (d - 0.085) / rate)
    g.gain.linearRampToValueAtTime(0, when + d / rate)
    src.start(when, at, d)
  }
  function knocks(reply = false, stone = false, pan = 0) {
    for (let i = 0; i < (reply ? 2 : 3); i++) {
      const at = i * (reply ? 0.42 : 0.59)
      play(stone ? 'stone' : 'knock', 0.96, pan, 0.94 - 0.033 * i, at)
      if (stone) play('stone', 0.18, -pan, 0.76, at + 0.185)
    }
  }
  function update(dt, underground, tension, vital, nearest) {
    if (paused || !ctx) return
    for (const [id, n] of [
      ['outside', underground ? 0 : 1.19],
      ['cave', underground ? 1.49 : 0],
      ['swarm', tension * 0.18],
    ]) {
      if (!loops[id] && banks.valley)
        loops[id] = play(id, 1, 0, id === 'swarm' ? 0.85 : 1, 0, true)
      if (loops[id]) loops[id].gain.setTargetAtTime(n, ctx.currentTime, 0.42)
    }
    if ((beat -= dt) < 0 && (vital < 35 || tension > 0.61)) {
      beat = 0.91 - 0.32 * tension
      const v = vital < 35 ? 0.39 : 0.19
      pulse(84, 0.27, v)
      pulse(64, 0.29, v * 0.94, 28, 0.16)
    }
    if ((lastMoan -= dt) < 0 && nearest && nearest.d < 18) {
      play(
        nearest.type === 'screamer' ? 'walker' : nearest.type,
        0.91 - 0.039 * nearest.d,
        nearest.pan,
        0.8 + Math.random() * 0.42,
      )
      lastMoan = 2.53 + Math.random() * 2.9
    }
  }
  function pause(value) {
    paused = value
    if (master)
      master.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, 0.045)
    if (value) {
      village.rev(-1)
      village.bicycleDrive(0, false)
    }
  }
  function dispose() {
    abort.abort()
    for (const src of sources) {
      src.stop()
      src.disconnect()
    }
    sources.clear()
    master?.disconnect()
    master = null
    for (const key in banks) delete banks[key]
    village.rev(-1)
    village.bicycleDrive(0, false)
  }
  return { start, play, knocks, update, pulse, pause, dispose }
}
