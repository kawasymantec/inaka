// A local bank of field sounds and procedural effects. Audio starts on the first gesture.
let ctx, gain, engine, motor, noise
let firing,
  idle,
  bell,
  gear = 0,
  lastRev = -1
import { silence, deliver, readAloud, warmVoice } from './voices.js'
export {
  mouth,
  currentSpeaker,
  silence,
  voiceLabel,
  nextVoice,
} from './voices.js'
export let muted = false
export function warmLine(name) {
  if (ctx && !muted) return warmVoice(name, clip)
}
export function line(name, person = 'haru') {
  if (!ctx || muted) return
  return deliver({ ctx, gain, load: clip, name, person })
}
export function whisper() {
  return line('haru-whisper')
}
export function speak(person, text, kind, seed) {
  if (!muted && ctx) readAloud(person, text, kind, seed)
}
// Safari can route Web Audio as ambient audio on the phone's speaker.
// Request media playback while the game is audible and release it on hide.
let previousSession
function playback(on) {
  try {
    const session = navigator.audioSession
    if (!session) return
    if (on && session.type !== 'playback') {
      previousSession = session.type
      session.type = 'playback'
    } else if (!on && previousSession != null) {
      if (session.type === 'playback') session.type = previousSession
      previousSession = undefined
    }
  } catch {
    // Some versions expose the experimental API but reject the setter.
  }
}
function resumeOutput() {
  if (!ctx || muted || document.hidden || ctx.state === 'closed') return
  playback(true)
  if (ctx.state !== 'running') {
    // A page event may be denied or remain pending until a user gesture.
    // Do not let that promise block a synchronous retry inside the gesture.
    ctx.resume().catch(() => {})
  }
}
let clockCheck
function restoreOutput() {
  clearTimeout(clockCheck)
  if (!ctx || muted || document.hidden || ctx.state === 'closed') return
  resumeOutput()
  const start = ctx.currentTime
  // After a phone call or an app switch, WebKit can report 'running'
  // before the device clock actually restarts. Check once after the handoff.
  // Keep the same audio graph, buffer positions and master gain.
  clockCheck = setTimeout(() => {
    if (muted || document.hidden || ctx.state === 'closed') return
    if (ctx.state !== 'running') return resumeOutput()
    if (ctx.currentTime === start)
      ctx.suspend().then(resumeOutput, resumeOutput)
  }, 550)
}
export function soundControl(event) {
  return event.target?.closest?.(
    '#sound, #hjAudio, [data-opening="audio"], [data-go="audio"], [data-act="sound"]',
  )
}
function watchOutput() {
  const retry = (e) => {
    // The toggle must see the state *before* the tap, otherwise a successful
    // resume on pointerup is immediately muted again by the ensuing click.
    if (e.isTrusted && !e.repeat && !soundControl(e) && ctx.state !== 'running')
      resumeOutput()
  }
  for (const event of ['pointerup', 'touchend', 'click', 'keydown'])
    window.addEventListener(event, retry, { capture: true, passive: true })
  document.addEventListener('visibilitychange', restoreOutput)
  window.addEventListener('pageshow', restoreOutput)
  window.addEventListener('focus', restoreOutput)
  ctx.addEventListener('statechange', () => {
    if (document.hidden && ctx.state === 'running') suspend(true)
    else if (ctx.state === 'interrupted') restoreOutput()
  })
}
export function unlock() {
  if (ctx) return resumeOutput()
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return
  if (!muted && !document.hidden) playback(true)
  ctx = new Audio()
  watchOutput()
  resumeOutput()
  loadContact()
  loadSounds()
  gain = ctx.createGain()
  gain.connect(ctx.destination)
  gain.gain.value = muted ? 0 : 0.35
  engine = ctx.createOscillator()
  motor = ctx.createGain()
  motor.gain.value = 0
  engine.type = 'triangle'
  engine.connect(motor).connect(gain)
  engine.start()
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  let a = noise.getChannelData(0)
  for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
}
export function toggle() {
  muted = audible()
  if (muted) {
    clearTimeout(clockCheck)
    silence()
    playback(false)
  } else unlock()
  if (gain) gain.gain.value = muted ? 0 : 0.35
}
export function rev(n) {
  if (!ctx) return
  if (n === lastRev) return
  lastRev = n
  const v = Math.max(0, n)
  const t = ctx.currentTime
  const off = n < 0
  if (off) gear = 0
  // Stagger downshifts to keep the engine note steady at the boundary.
  while (gear < 3 && v > [4.69, 8.5, 13.5][gear]) gear++
  while (gear && v < [0, 3.41, 7.11, 11.96][gear]) gear--
  const revs = 0.89 + v * [0.233, 0.143, 0.096, 0.075][gear]
  motor.gain.setTargetAtTime(off ? 0 : firing ? 0.016 : 0.174, t, 0.076)
  engine.frequency.setTargetAtTime(44 * revs, t, 0.094)
  if (!firing) return
  firing.playbackRate.setTargetAtTime(revs, t, 0.119)
  idle.gain.setTargetAtTime(off ? 0 : 0.466 + 0.178 * revs, t, 0.07)
}
export function tone(hz, d = 0.36, v = 0.19, end = hz) {
  if (!ctx || muted) return
  let t = ctx.currentTime,
    a = ctx.createOscillator(),
    b = ctx.createGain()
  a.frequency.setValueAtTime(hz, t)
  a.frequency.exponentialRampToValueAtTime(end, t + d)
  b.gain.setValueAtTime(v, t)
  b.gain.exponentialRampToValueAtTime(0.0001, t + d)
  a.connect(b).connect(gain)
  a.start()
  a.stop(t + d)
}
export function hit(freq = 380, d = 0.19, v = 0.22) {
  if (!ctx || muted) return
  let n = ctx.createBufferSource(),
    f = ctx.createBiquadFilter(),
    g = ctx.createGain(),
    t = ctx.currentTime
  n.buffer = noise
  f.frequency.value = freq
  g.gain.setValueAtTime(v, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + d)
  n.connect(f).connect(g).connect(gain)
  n.start()
  n.stop(t + d)
}
const strikes = [
  [0.041, 2.48],
  [2.934, 2.86],
  [7.276, 2.07],
  [9.59, 2.84],
  [12.849, 1.12],
]
let previous = -1
export function chime(n = 1, pan = 0) {
  if (!ctx || muted) return
  if (bell) {
    let i
    do {
      i = Math.floor(Math.random() * strikes.length)
    } while (i === previous)
    previous = i
    const [at, d] = strikes[i]
    const source = ctx.createBufferSource(),
      level = ctx.createGain()
    source.buffer = bell
    source.playbackRate.value = 0.92 + 0.217 * Math.random()
    const now = ctx.currentTime
    const end = now + d / source.playbackRate.value
    level.gain.value = 0.697 * n
    level.gain.linearRampToValueAtTime(0.697 * n, end - 0.26)
    level.gain.linearRampToValueAtTime(0, end)
    source.connect(level)
    if (ctx.createStereoPanner) {
      const stereo = ctx.createStereoPanner()
      stereo.pan.value = pan
      level.connect(stereo).connect(gain)
    } else level.connect(gain)
    source.start(now, at, d)
    return
  }
  let f = 1410 + Math.random() * 680
  tone(f, 2.1, 0.102 * n)
  tone(f * 2.36, 0.9, 0.039 * n)
  tone(f * 1.008, 1.78, 0.055 * n)
}
// Separate, crossfaded field ambience and a short foley bank keep movement,
// entry into shops and proximity to the stream audible without a music bed.
let insects,
  brook,
  foley,
  meadow,
  shower,
  rainStarted = false
async function clip(name, signal) {
  try {
    const response = await fetch('./' + name + '.mp3', { signal })
    if (!response.ok) return
    return await ctx.decodeAudioData(await response.arrayBuffer())
  } catch {
    return undefined
  }
}
async function bed(name) {
  const buffer = await clip(name)
  if (!buffer) return
  const source = ctx.createBufferSource(),
    level = ctx.createGain()
  source.buffer = buffer
  source.loop = true
  level.gain.value = 0
  source.connect(level).connect(gain)
  source.start()
  return level
}
function loadSounds() {
  prepareBike()
  clip('bell').then((buffer) => {
    bell = buffer
  })
  clip('audio/stalls').then((buffer) => {
    fairClip = buffer
  })
  clip('motor').then((buffer) => {
    if (!buffer) return
    firing = ctx.createBufferSource()
    idle = ctx.createGain()
    idle.gain.value = 0
    firing.buffer = buffer
    firing.loop = true
    firing.connect(idle).connect(gain)
    firing.start()
    const n = lastRev
    lastRev = -2
    rev(n)
  })
  bed('grove').then((level) => {
    insects = level
  })
  bed('brook').then((level) => {
    brook = level
  })
  clip('steps').then((buffer) => {
    meadow = buffer
  })
  clip('foley').then((buffer) => {
    foley = buffer
  })
}
export function environment(
  time,
  distance,
  evening,
  interior = 0,
  driving = false,
  rain = 0,
) {
  if (!ctx) return
  const open = (1 - interior * 0.71) * (driving ? 0.36 : 1)
  const volume =
    0.52 + 0.12 * Math.sin(time * 0.218) + 0.053 * Math.cos(time * 0.492)
  if (rain > 0 && !rainStarted) {
    rainStarted = true
    bed('shower').then((level) => {
      shower = level
    })
  }
  shower?.gain.setTargetAtTime(
    rain * (0.38 + 0.577 * open),
    ctx.currentTime,
    0.16,
  )
  insects?.gain.setTargetAtTime(
    volume * open * (1 - 0.45 * evening) * (1 - 0.78 * rain),
    ctx.currentTime,
    0.48,
  )
  brook?.gain.setTargetAtTime(
    0.88 * open * Math.max(0, 1 - distance / 30) ** 2,
    ctx.currentTime,
    0.245,
  )
}
let steps = 0
function play(offset, d, volume, rate = 1, buffer = foley, side = 0) {
  if (!ctx || muted || !buffer) return
  const source = ctx.createBufferSource(),
    level = ctx.createGain()
  source.buffer = buffer
  source.playbackRate.value = rate
  source.connect(level)
  if (side && ctx.createStereoPanner) {
    const stereo = ctx.createStereoPanner()
    stereo.pan.value = side * 0.096
    level.connect(stereo).connect(gain)
  } else level.connect(gain)
  const start = ctx.currentTime
  level.gain.setValueAtTime(0, start)
  level.gain.linearRampToValueAtTime(volume, start + 0.005)
  level.gain.setTargetAtTime(0.0001, start + (d - 0.063) / rate, 0.019)
  source.start(start, offset, d)
}

// In the plaza, fade in the crowd over the existing summer field recording.
// Loading just outside earshot keeps the longer loop off the startup path.
let fairClip,
  market,
  marketRequested = false,
  marketLevel = 0
function fadeMarket() {
  if (!market) return
  const level = market.gain,
    now = ctx.currentTime
  if (level.cancelAndHoldAtTime) level.cancelAndHoldAtTime(now)
  else {
    const current = level.value
    level.cancelScheduledValues(now)
    level.setValueAtTime(current, now)
  }
  level.linearRampToValueAtTime(marketLevel, now + 0.37)
}
export function fairAmbience(distance = Infinity, playing = false) {
  if (!ctx) return
  if (distance < 38 && !marketRequested) {
    marketRequested = true
    bed('audio/market').then((level) => {
      market = level
      fadeMarket()
    })
  }
  const u = Math.max(0, Math.min(1, 1 - distance / 30))
  const level = u * u * (3 - 2 * u) * (playing ? 0.137 : 0.275)
  if (marketLevel === level) return
  marketLevel = level
  fadeMarket()
}

// Offsets in audio/stalls.mp3. A few of the short cues are individual
// taps cut from the longer fall of a ring or the handling of a receipt.
const fairCues = {
  pull: [0, 0.26, 0.66],
  shot: [0.5, 0.22, 0.96],
  can: [1, 0.54, 0.85],
  ceramic: [2, 0.53, 0.88],
  ring: [3, 1.99, 0.85],
  hit: [3, 0.29, 0.92],
  bounce: [3, 0.18, 0.74],
  // This isolated tap in the tail of the ring clip peaks at only -28 dB.
  miss: [4.06, 0.34, 6.3],
  coin: [5, 0.67, 0.8],
  pop: [5.42, 0.205, 0.71],
  success: [6, 1.49, 0.63],
  whistle: [7.5, 0.8, 0.54],
  radio: [8.5, 0.32, 0.95],
  paper: [9, 1.2, 1],
  break: [9.48, 0.38, 0.87],
}
const fairPitches = [0.77, 0.94, 1.14, 1.39]
export function fairSound(name, volume = 1, rate = 1) {
  if (!ctx || muted || !(volume > 0) || !(rate > 0)) return
  if (name === 'splash') {
    if (meadow) play(waterStep(), 0.458, 0.82 * volume, rate, meadow)
    else hit(450 * rate, 0.19, 0.21 * volume)
    return
  }
  if (/^bell[1-4]$/.test(name)) {
    // One clean strike with constant pitch per place. Its tail dies away
    // before the next 840 ms beat, even on the largest, lowest bell.
    const i = Number(name[4]) - 1
    const pitch = fairPitches[i] * rate
    if (bell)
      play(
        12.944,
        Math.min(1.02, 0.76 * pitch),
        volume * 0.91,
        pitch,
        bell,
        i - 1.5,
      )
    else tone(1680 * pitch, 0.69, 0.12 * volume)
    return
  }
  if (!Object.hasOwn(fairCues, name)) return
  const [offset, seconds, scale] = fairCues[name]
  if (fairClip) play(offset, seconds, scale * volume, rate, fairClip)
  else if (name === 'whistle') tone(2410 * rate, 0.6, 0.092 * volume)
  else hit(890 * rate, 0.13, 0.15 * volume)
}

// One half-second cell per isolated landing. Keep the final brush of
// grass or spray of droplets, including during the next stride. Shuffle
// without replacement, with no repeat across two rounds.
function stepSet(start, count) {
  const pool = Array.from({ length: count }, (_, i) => start + i)
  let left = 0,
    last = -1
  return () => {
    if (!left) left = count
    let i = Math.floor(Math.random() * left)
    if (pool[i] === last) i = (i + 1) % left
    last = pool[i]
    pool[i] = pool[--left]
    pool[left] = last
    return last * 0.5
  }
}
const grassStep = stepSet(0, 7),
  waterStep = stepSet(7, 9)
export function wade(force = 1, side = 0) {
  if (!ctx || muted) return
  if (!meadow) return hit(268, 0.15, 0.119 * force)
  play(
    waterStep(),
    0.458,
    0.684 * Math.min(force, 1.47),
    0.941 + Math.random() * 0.099 + 0.035 * force,
    meadow,
    side,
  )
}
const paving = [0.17, 0.696, 1.34, 1.957, 2.51, 3.164]
export function footfall(fast, soil, interior, side = 0, landing = false) {
  if (!ctx || muted) return
  if (soil && !interior) {
    if (!meadow) return hit(302, 0.115, 0.076)
    const rate = (fast ? 1.07 : 0.965) + 0.087 * (Math.random() - 0.5)
    const gain =
      (landing ? 0.966 : fast ? 0.78 : 0.646) * (0.94 + 0.12 * Math.random())
    play(grassStep(), 0.451, gain, landing ? rate * 0.916 : rate, meadow, side)
    return
  }
  if (landing) return hit(400, 0.168, 0.276)
  if (!foley) return hit(fast ? 760 : 610, 0.092, fast ? 0.21 : 0.14)
  play(
    paving[steps++ % paving.length],
    0.407,
    fast ? 0.676 : 0.485,
    (interior ? 0.826 : fast ? 1.167 : 1) + 0.105 * (Math.random() - 0.5),
    foley,
    side,
  )
}
export function door(close) {
  if (!foley) return hit(close ? 120 : 440, 0.23, 0.26)
  if (close) play(10.945, 0.811, 0.57)
  else play(8.398, 0.882, 0.71)
}
export function audible() {
  return !muted && ctx?.state === 'running'
}
export function suspend(keepVoice = false) {
  clearTimeout(clockCheck)
  if (!keepVoice) silence()
  if (ctx?.state === 'running') {
    const hidden = document.hidden
    ctx.suspend().then(
      () => {
        // A quick switch can finish before the asynchronous suspend.
        if (hidden && !document.hidden) restoreOutput()
      },
      () => {},
    )
  }
  playback(false)
}

// Three separate foley cues in one preloaded clip, decoded after a gesture.
let contactClip
function loadContact() {
  clip('contact').then((buffer) => {
    contactClip = buffer
  })
}
export function contact(kind) {
  if (!ctx || muted) return
  if (!contactClip) return hit(290, 0.29, 0.67)
  function cue(offset, seconds, level, pitch = 1, delay = 0) {
    const source = ctx.createBufferSource(),
      volume = ctx.createGain()
    source.buffer = contactClip
    source.playbackRate.value = pitch
    volume.gain.value = level
    source.connect(volume).connect(gain)
    source.start(ctx.currentTime + delay, offset, seconds)
  }
  if (kind === 'bump') cue(0.235, 1.45, 1.4)
  else if (kind !== 'warn' && kind !== 'horn') cue(2.37, 1.73, 1.35)
  cue(
    4.975,
    1.43,
    kind === 'bump' ? 0.48 : 1.08,
    0.97 + Math.random() * 0.17,
    0.07,
  )
}

// Sampled kickstand, double bell and freewheel. The chain coasts with
// the wheels and is silenced while stationary or looking at the map.
let bikeClip,
  bikeLoop,
  bikeGain,
  chainSpeed = -1
function prepareBike() {
  clip('audio/bike').then((buffer) => {
    if (!buffer) return
    bikeClip = buffer
    bikeLoop = ctx.createBufferSource()
    bikeGain = ctx.createGain()
    bikeGain.gain.value = 0
    bikeLoop.buffer = buffer
    bikeLoop.loop = true
    bikeLoop.loopStart = 5.81
    bikeLoop.loopEnd = 11.86
    bikeLoop.connect(bikeGain).connect(gain)
    bikeLoop.start(0, bikeLoop.loopStart)
  })
}
export function bicycleSound(cue) {
  if (!ctx || muted) return
  if (cue === 'bell') {
    if (bikeClip) play(0, 2.22, 0.68, 0.989, bikeClip)
    else {
      tone(2168, 0.79, 0.115)
      tone(3129, 0.59, 0.052)
    }
  } else if (bikeClip) play(3.02, 1.32, 0.54, 0.922, bikeClip)
  else hit(1220, 0.16, 0.12)
}
export function bicycleDrive(speed, power = false) {
  if (!bikeGain) return
  const rate = Math.min(8, Math.abs(speed))
  const next = Math.round(rate * 9) + (power ? 100 : 0)
  if (next === chainSpeed) return
  chainSpeed = next
  bikeGain.gain.setTargetAtTime(
    Math.min(1, rate * 0.67) * (power ? 0.29 : 0.184),
    ctx.currentTime,
    0.091,
  )
  bikeLoop.playbackRate.setTargetAtTime(
    0.63 + 0.107 * rate,
    ctx.currentTime,
    0.116,
  )
}
let fallsBed,
  fallsRequested = false,
  streamPan
export function cascade(distance, pan, insideCar = false) {
  if (!ctx) return
  if (distance < 59 && !fallsRequested) {
    fallsRequested = true
    clip('audio/falls').then((buffer) => {
      if (!buffer) return
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      fallsBed = ctx.createGain()
      fallsBed.gain.value = 0
      source.connect(fallsBed)
      if (ctx.createStereoPanner) {
        streamPan = ctx.createStereoPanner()
        fallsBed.connect(streamPan).connect(gain)
      } else fallsBed.connect(gain)
      source.start()
    })
  }
  if (!fallsBed) return
  const near = Math.max(0, 1 - distance / 54)
  fallsBed.gain.setTargetAtTime(
    near * near * (insideCar ? 0.334 : 0.934),
    ctx.currentTime,
    0.18,
  )
  if (streamPan)
    streamPan.pan.setTargetAtTime(
      Math.max(-0.74, Math.min(0.74, pan)),
      ctx.currentTime,
      0.17,
    )
}

// The episode supplies its mixer so walking in the village never loads it.
// Keep voice, ambience and effects on the same unlocked device and mute bus.
export function machinery(factory, signal) {
  return factory({
    ctx,
    output: gain,
    load: (name) => clip(name, signal),
    noise,
    muted: () => muted || document.hidden,
  })
}
