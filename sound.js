// Procedural sound effects. Audio starts on the first gesture.
let ctx, gain, engine, motor, noise
export let muted = false
export function unlock() {
  if (!window.AudioContext) return
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume()
    return
  }
  ctx = new AudioContext()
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
  motor.gain.setTargetAtTime(n < 0 ? 0 : 0.21, ctx.currentTime, 0.08)
  engine.frequency.setTargetAtTime(58 + Math.abs(n) * 6, ctx.currentTime, 0.08)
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
export function chime(n = 1) {
  let f = 1410 + Math.random() * 680
  tone(f, 2.1, 0.102 * n)
  tone(f * 2.36, 0.9, 0.039 * n)
  tone(f * 1.008, 1.78, 0.055 * n)
}
// A gated band of filtered noise gives the pulsing sound of cicadas.
let insects, brook
function ambience() {
  const bed = (freq, q) => {
    let source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      level = ctx.createGain()
    source.buffer = noise
    source.loop = true
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = q
    source.connect(filter).connect(level).connect(gain)
    level.gain.value = 0
    source.start()
    return level
  }
  insects = bed(4880, 16)
  brook = bed(1130, 0.52)
}
export function environment(time, distance, evening) {
  if (!ctx) return
  if (!insects) ambience()
  let pulse = 0.6 + 0.4 * Math.sin(time * 16 + Math.sin(time * 0.8) * 1.3)
  let cycle = 0.4 + 0.36 * Math.sin(time * 1.68) + 0.24 * Math.cos(time * 0.7)
  insects.gain.setTargetAtTime(
    0.066 * pulse * cycle * (1 - 0.74 * evening),
    ctx.currentTime,
    0.045,
  )
  brook.gain.setTargetAtTime(
    0.114 * Math.max(0, 1 - distance / 25),
    ctx.currentTime,
    0.2,
  )
}
export function suspend() {
  if (ctx?.state === 'running') ctx.suspend()
}
