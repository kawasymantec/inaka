import { banks } from './soundBank.js'

// Levels are relative to the village's shared 0.35 output. Recordings include
// the delayed sound of the material, e.g. the tiles after the timber gives way.
// Only the short room response and the listener perspective are added live.
const levels = {
  switch: 0.62,
  click: 0.59,
  bell: 0.56,
  static: 0.27,
  sync: 0.38,
  glass: 0.62,
  power: 1.04,
  alarm: 0.51,
  lock: 0.89,
  powerdown: 0.98,
  omen: 0.81,
  beasttitle: 2.43,
  glint: 0.96,
  herotitle: 2.36,
  roar: 1.63,
  bark: 1.25,
  snarl: 1.06,
  wound: 1.35,
  fall: 1.51,
  shock: 1.8,
  thunder: 1.36,
  rumble: 0.81,
  crack: 1.21,
  smash: 1.88,
  wreck: 1.78,
  splinter: 1.2,
  splash: 1.16,
  engine: 0.98,
  start: 1.28,
  hiss: 0.54,
  rattle: 0.65,
  servo: 0.63,
  slide: 0.92,
  seal: 1.61,
  strain: 0.66,
  step: 1.31,
  tread: 1.18,
  stomp: 1.41,
  trample: 1.67,
  touchdown: 2.49,
  hit: 1.45,
  armor: 1.5,
  land: 1.73,
  swipe: 1.21,
  gun: 2.6,
  gate: 1.08,
  focus: 1.64,
  jet: 1.43,
  laser: 1.26,
  collapse: 1.97,
  catapult: 1.23,
  rush: 0.93,
}
const other = { step: 'tread', stomp: 'trample', smash: 'wreck', roar: 'bark' }
const intervals = {
  roar: 1.3,
  smash: 0.22,
  step: 0.17,
  stomp: 0.17,
  land: 0.3,
  strain: 0.2,
  snarl: 0.67,
  swipe: 0.19,
  thunder: 0.5,
}
const steady = new Set([
  'herotitle',
  'beasttitle',
  'glint',
  'omen',
  'focus',
  'collapse',
  'catapult',
  'sync',
  'bell',
  'touchdown',
])
// Bed, speed, level and send to reflected sound. The rotor inside the
// unlit cockpit is heard through the sealed bulkhead.
const spaces = {
  storm: ['stormloop', 0.9, 0.23, 0.12],
  fight: ['stormloop', 1, 0.25, 0.125],
  bay: ['bayloop', 0.94, 0.174, 0.42],
  cockpit: ['bayloop', 0.74, 0.085, 0.085],
  base: ['bayloop', 1.25, 0.068, 0.21],
  morning: ['dawn', 0.82, 0.076, 0.055],
}

function roomResponse(ctx) {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(2, Math.ceil(rate * 1.66), rate)
  for (let side = 0; side < 2; side++) {
    const channel = buffer.getChannelData(side)
    let air = 0
    for (let i = Math.floor(rate * 0.079); i < channel.length; i++) {
      air += 0.34 * (Math.random() * 2 - 1 - air)
      channel[i] = air * 0.025 * Math.exp((-4.05 * i) / rate)
    }
    for (const [t, g] of [
      [0.031, 0.44],
      [0.064, -0.32],
      [0.109, 0.24],
      [0.189, -0.169],
      [0.316, 0.103],
    ]) {
      channel[Math.round(t * rate * (side ? 1.109 : 1))] = g
    }
  }
  return buffer
}

export function createWeight({ ctx, output, load, muted = () => false }) {
  const clips = new Map(),
    recent = new Map(),
    alternate = new Set(),
    active = new Set()
  let room = null,
    bed = null,
    ready,
    dead = false,
    paused = false,
    bus,
    wet,
    out,
    response,
    startupClick
  function warm() {
    if (dead || !ctx || !load) return
    return (ready ??= Promise.all(
      Object.entries(banks).map(async ([bank, map]) => {
        const buffer = await load('hakuji/' + bank)
        if (dead || !buffer) return
        for (const [key, [at, length]] of Object.entries(map)) {
          clips.set(key, {
            buffer,
            offset: at / 1000,
            duration: length / 1000,
          })
        }
        if (bank === 'rooms' && room && !paused) ambience(room)
        // The TV switch can precede the first fetch/decode on a cold page.
        // Never replay a stale click in the next scene.
        if (bank === 'panel' && startupClick) {
          const { at, strength, pan } = startupClick
          startupClick = null
          if (ctx.currentTime - at < 0.45) play('switch', strength, pan)
        }
      }),
    ))
  }
  function gain(to, value) {
    const g = ctx.createGain()
    g.gain.value = value
    g.connect(to)
    return g
  }
  function open() {
    if (bus) return
    // Let the leading edge through. The soft knee on the return catches
    // coincident impacts without flattening a lone footfall or the radio.
    const knee = ctx.createWaveShaper()
    knee.curve = Float32Array.from({ length: 2049 }, (_, i) => {
      const x = i / 1024 - 1,
        a = Math.abs(x)
      return a <= 0.47
        ? x
        : Math.sign(x) * (0.47 + 0.4 * Math.tanh((a - 0.47) / 0.4))
    })
    out = gain(output, 2.48)
    knee.connect(out)
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -10
    comp.knee.value = 6
    comp.ratio.value = 4
    comp.attack.value = 0.023
    comp.release.value = 0.21
    comp.connect(knee)
    bus = gain(comp, 1 / 2.48)
    const hall = ctx.createConvolver()
    hall.normalize = false
    hall.buffer = response ??= roomResponse(ctx)
    const damp = ctx.createBiquadFilter()
    damp.type = 'lowpass'
    damp.frequency.value = 3200
    hall.connect(damp).connect(bus)
    wet = gain(hall, spaces[room]?.[3] ?? 0.1)
  }
  function source(clip, rate, pan = 0, roomSend = true) {
    const src = ctx.createBufferSource()
    src.buffer = clip.buffer
    src.playbackRate.value = rate
    const volume = gain(bus, 0)
    if (roomSend) volume.connect(wet)
    if (pan && ctx.createStereoPanner) {
      const stereo = ctx.createStereoPanner()
      stereo.pan.value = Math.max(-1, Math.min(1, pan))
      src.connect(stereo).connect(volume)
    } else src.connect(volume)
    active.add(src)
    src.onended = () => {
      active.delete(src)
      src.disconnect()
      volume.disconnect()
    }
    return { src, gain: volume.gain }
  }
  function ambience(name) {
    if (!ctx || dead || paused || (name === room && bed)) return
    room = name
    const now = ctx.currentTime
    if (bed) {
      bed.gain.cancelScheduledValues(now)
      bed.gain.setTargetAtTime(0, now, 0.072)
      bed.src.stop(now + 0.41)
      bed = null
    }
    if (!spaces[name]) return
    const [id, rate, level, send] = spaces[name]
    if (wet) wet.gain.setTargetAtTime(send, now, 0.07)
    const clip = clips.get(id)
    if (!clip) return
    open()
    bed = source(clip, rate, 0, false)
    bed.gain.setTargetAtTime(level, now, 0.19)
    bed.level = level
    const { src } = bed
    src.loop = true
    src.loopStart = clip.offset
    src.loopEnd = clip.offset + clip.duration
    src.start(now, clip.offset)
  }
  function play(name, strength = 1, pan = 0) {
    if (!ctx || dead || paused || muted() || strength <= 0) return
    const now = ctx.currentTime
    if (now - (recent.get(name) ?? -Infinity) < (intervals[name] ?? 0.04))
      return
    const key = alternate.has(name) ? other[name] : name
    const clip = clips.get(key)
    if (!clip) {
      if (name === 'switch') startupClick = { at: now, strength, pan }
      return
    }
    recent.set(name, now)
    if (other[name]) {
      if (alternate.has(name)) alternate.delete(name)
      else alternate.add(name)
    }
    open()
    const rate = steady.has(key) ? 1 : 0.932 + Math.random() * 0.098
    const shot = source(clip, rate, pan)
    const duration = clip.duration / rate
    const level = levels[key] * Math.min(1.6, strength)
    shot.gain.setValueAtTime(0, now)
    shot.gain.linearRampToValueAtTime(level, now + 0.003)
    shot.gain.setValueAtTime(level, now + duration - 0.024)
    shot.gain.linearRampToValueAtTime(0, now + duration)
    // stop() uses the context clock. start()'s duration is expressed in buffer
    // seconds, independent of playback rate, so no following cue leaks in.
    shot.src.start(now, clip.offset, clip.duration)
    shot.src.stop(now + duration)
    if (bed && level >= 1.6) {
      bed.gain.cancelScheduledValues(now)
      bed.gain.setTargetAtTime(bed.level * 0.32, now, 0.027)
      bed.gain.setTargetAtTime(bed.level, now + 0.26, 0.4)
    }
  }
  function stop() {
    paused = true
    out?.disconnect()
    for (const src of active) {
      src.onended = null
      src.stop()
      src.disconnect()
    }
    active.clear()
    recent.clear()
    startupClick = bed = bus = out = wet = null
  }
  function resume(nextRoom = room) {
    if (!paused || dead) return
    paused = false
    ambience(nextRoom)
  }
  function dispose() {
    stop()
    dead = true
    clips.clear()
    response = null
  }
  return { warm, play, ambience, stop, resume, dispose }
}
