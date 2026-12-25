// A local bank of field sounds and procedural effects. Audio starts on the first gesture.
let ctx, gain, engine, motor, noise
let firing,
  idle,
  bell,
  gear = 0,
  lastRev = -1
export let muted = false
export function unlock() {
  if (!window.AudioContext) return
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume()
    return
  }
  ctx = new AudioContext()
  loadContact()
  loadSounds()
  gain = ctx.createGain()
  gain.connect(ctx.destination)
  gain.gain.value = 0.35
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
  unlock()
  muted = !muted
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
async function clip(name) {
  try {
    const response = await fetch('./' + name + '.mp3')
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
  clip('bell').then((buffer) => {
    bell = buffer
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
export function suspend() {
  if (ctx?.state === 'running') ctx.suspend()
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
