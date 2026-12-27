// The dry impact, the response of the frame and reflections in the chamber
// arrive at different times. All times below are in AudioContext seconds.
const samples = {
  // gain, playback rate, start offset, maximum clip length
  click: [1.13, 0.81, 0, 0.57],
  lock: [1.07, 0.84, 0.083, 0.62],
  start: [1.06, 1, 0.106, 5.8],
  step: [0.88, 1.04, 0.098, 1.04],
  smash: [1.33, 0.74, 0.026, 2.57],
  roar: [0.83, 0.95, 0.071, 4.2],
  engine: [0.82, 0.96, 0.095, 4.7],
}

// Band-limited stereo reflections: a floor bounce, two gallery walls and
// the ceiling, followed by a diffuse decay. Shared across every sound.
function reflections(ctx) {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(2, Math.floor(1.48 * rate), rate)
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side)
    let cloud = 0
    for (let i = Math.floor(rate * 0.048); i < data.length; i++) {
      cloud += 0.32 * (Math.random() * 2 - 1 - cloud)
      data[i] = cloud * 0.011 * Math.exp((-4.85 * i) / rate)
    }
    for (const [delay, level] of [
      [0.021, 0.31],
      [0.047, -0.22],
      [0.078, 0.17],
      [0.127, 0.115],
      [0.191, -0.074],
    ]) {
      data[Math.round(rate * delay * (side ? 1.073 : 1))] = level
    }
  }
  return buffer
}

const spaces = {
  // Wind centre, pressure, mechanical hum, reflection mix
  storm: [118, 0.19, 0, 0.32],
  bay: [151, 0.115, 48, 0.72],
  cockpit: [230, 0.062, 61, 0.23],
  base: [440, 0.049, 53, 0.42],
  fight: [92, 0.16, 0, 0.33],
  morning: [1330, 0.032, 0, 0.12],
}

export function createWeight({
  ctx,
  output,
  load,
  noise,
  muted = () => false,
}) {
  if (!ctx) {
    const noop = () => {}
    return {
      warm: noop,
      play: noop,
      ambience: noop,
      stop: noop,
      resume: noop,
      dispose: noop,
    }
  }
  const clips = new Map()
  const sources = new Set()
  const recent = new Map()
  let room = null,
    dead = false,
    paused = false,
    bus,
    wet,
    compressor,
    bed,
    ready,
    ir

  function warm() {
    if (dead || !load) return
    return (ready ??= Promise.all(
      Object.keys(samples).map(async (key) => {
        const buffer = await load('hakuji/' + key)
        if (buffer && !dead) clips.set(key, buffer)
      }),
    ))
  }
  function gain(to, level) {
    const node = ctx.createGain()
    node.gain.value = level
    node.connect(to)
    return node
  }
  function filter(to, type, hz, q = 0.71) {
    const node = ctx.createBiquadFilter()
    node.type = type
    node.frequency.value = hz
    node.Q.value = q
    node.connect(to)
    return node
  }
  function open() {
    if (bus) return
    compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -10
    compressor.knee.value = 9
    compressor.ratio.value = 8
    compressor.attack.value = 0.004
    compressor.release.value = 0.205
    compressor.connect(output)
    // Reject infrasonic movement, leave space for the separately mixed radio.
    const cut = filter(compressor, 'highpass', 28)
    bus = gain(cut, 0.86)
    const hall = ctx.createConvolver()
    hall.normalize = false
    hall.buffer = ir ??= reflections(ctx)
    hall.connect(filter(cut, 'lowpass', 3800))
    wet = gain(hall, spaces[room]?.[3] ?? 0.24)
    bus.connect(wet)
  }
  function track(node) {
    sources.add(node)
    node.onended = () => {
      sources.delete(node)
      node.disconnect()
    }
    return node
  }
  function wind() {
    const n = track(ctx.createBufferSource())
    n.buffer = noise
    n.loop = true
    n.playbackRate.value = 0.86 + 0.23 * Math.random()
    return n
  }
  function ambience(name) {
    if (dead || paused || (room === name && bed)) return
    room = name
    const now = ctx.currentTime
    if (bed) {
      bed.volume.gain.setTargetAtTime(0, now, 0.081)
      for (const src of bed.nodes) src.stop(now + 0.43)
      bed = null
    }
    if (!spaces[name]) return
    open()
    const [hz, pressure, motor, send] = spaces[name]
    wet.gain.setTargetAtTime(send, now, 0.08)
    const volume = gain(bus, 0)
    volume.gain.setTargetAtTime(1, now, 0.21)
    const nodes = [wind(), wind()]
    nodes[0].connect(filter(gain(volume, pressure), 'bandpass', hz, 0.72))
    nodes[1].connect(
      filter(gain(volume, pressure * 0.56), 'bandpass', hz * 3.2, 1.6),
    )
    if (motor) {
      const idle = track(ctx.createOscillator())
      idle.type = 'triangle'
      idle.frequency.value = motor
      idle.connect(gain(volume, 0.038))
      const flutter = track(ctx.createOscillator())
      flutter.frequency.value = 0.32
      flutter.connect(gain(idle.frequency, 0.74))
      nodes.push(idle, flutter)
    }
    for (const node of nodes) node.start(now)
    bed = { nodes, volume }
  }

  function play(name, strength = 1, pan = 0) {
    if (dead || paused || muted() || strength <= 0) return
    const now = ctx.currentTime
    // A single beam may touch dozens of tiles in the same simulation step.
    const gap =
      name === 'smash'
        ? 0.18
        : name === 'step'
          ? 0.105
          : name === 'roar'
            ? 1.05
            : 0.038
    if (now - (recent.get(name) ?? -Infinity) < gap) return
    recent.set(name, now)
    open()
    let target = bus
    if (pan && ctx.createStereoPanner) {
      target = ctx.createStereoPanner()
      target.pan.value = Math.max(-1, Math.min(1, pan))
      target.connect(bus)
    }
    const mix = gain(target, Math.min(1.6, strength))
    const pitch = 0.946 + Math.random() * 0.104
    const buffer = clips.get(name)
    if (buffer) {
      const [level, rate, offset, max] = samples[name]
      const source = track(ctx.createBufferSource())
      source.buffer = buffer
      source.playbackRate.value = rate * pitch
      const d = Math.min(max, buffer.duration - offset) / (rate * pitch)
      const env = gain(mix, 0)
      env.gain.linearRampToValueAtTime(level, now + 0.007)
      env.gain.setValueAtTime(level, now + d * 0.72)
      env.gain.linearRampToValueAtTime(0, now + d)
      source.connect(env)
      source.start(now, offset)
      source.stop(now + d)
    }
    function env(node, delay, duration, level, attack) {
      const t = now + delay
      const volume = gain(mix, 0)
      volume.gain.setValueAtTime(0, t)
      volume.gain.linearRampToValueAtTime(level, t + attack)
      volume.gain.exponentialRampToValueAtTime(0.00015, t + duration)
      node.connect(volume)
    }
    function ring(delay, from, to, d, level, attack = 0.004, type = 'sine') {
      const tone = track(ctx.createOscillator())
      tone.type = type
      tone.frequency.setValueAtTime(from * pitch, now + delay)
      tone.frequency.exponentialRampToValueAtTime(
        to * pitch,
        now + delay + d * 0.69,
      )
      env(tone, delay, d, level, attack)
      tone.start(now + delay)
      tone.stop(now + delay + d)
    }
    function air(delay, hz, d, level, q = 0.75, attack = 0.005) {
      const src = wind()
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = hz * pitch
      filter.Q.value = q
      src.connect(filter)
      env(filter, delay, d, level, attack)
      src.start(now + delay, Math.random() * 0.69)
      src.stop(now + delay + d)
    }
    // Flexure of the frame followed by two inharmonic upper modes that
    // still carry the impact on small speakers without deep bass.
    function mass(hz, d, level, delay = 0) {
      ring(delay, hz * 2.53, hz, 0.121, level * 0.5)
      ring(delay + 0.019, hz * 1.11, hz * 0.87, d, level, 0.019, 'triangle')
      ring(delay + 0.012, hz * 3.41, hz * 2.8, d * 0.64, level * 0.41, 0.009)
      air(delay + 0.027, hz * 5, d * 1.14, level * 2.12, 1.25, 0.021)
    }
    function steel(delay, hz, level) {
      air(delay, 1820, 0.137, level * 1.24)
      ring(delay, hz, hz * 0.87, 0.46, level * 0.39)
      ring(delay + 0.011, hz * 2.73, hz * 2.66, 0.74, level * 0.22)
      ring(delay + 0.037, hz * 1.55, hz * 1.51, 0.27, level * 0.24)
    }
    function debris(hz, count, level) {
      for (let i = 0; i < count; i++) {
        const at = 0.05 + i * (0.036 + 0.077 * Math.random())
        const levelAt = level * (1 - i / (count + 1))
        const f = hz * (0.62 + Math.random())
        air(at, f, 0.15, levelAt)
        ring(at, f, f * 0.986, 0.33, levelAt * 0.22)
      }
    }
    switch (name) {
      case 'power':
        mass(61, 0.76, 0.51)
        ring(0.08, 64, 171, 0.63, 0.29, 0.05, 'triangle')
        air(0.12, 451, 0.54, 0.62)
        steel(0.24, 372, 0.2)
        break
      case 'sync':
        air(0, 1921, 0.18, 0.62)
        ring(0.015, 473, 1034, 0.14, 0.19)
        ring(0.18, 970, 1034, 0.16, 0.13)
        break
      case 'click':
      case 'switch':
        steel(0, 420, 0.24)
        mass(116, 0.27, 0.19, 0.015)
        break
      case 'lock':
        mass(63, 0.84, 0.53)
        steel(0.015, 216, 0.49)
        steel(0.17, 351, 0.33)
        mass(74, 0.48, 0.28, 0.184)
        break
      case 'hit':
        mass(54, 0.94, 0.72)
        steel(0.007, 178, 0.56)
        air(0, 1100, 0.23, 1.8)
        break
      case 'step':
        mass(48, 1.12, 0.51)
        steel(0.034, 247, 0.34)
        air(0.12, 720, 0.52, 0.74)
        break
      case 'smash':
        // Roof impact, buckling beams, then the delayed weight of the
        // upper floor. The higher modes carry through a phone speaker.
        mass(48, 1.78, 0.94)
        air(0.016, 426, 0.81, 2.31, 0.73, 0.013)
        for (const t of [0.076, 0.153, 0.244]) {
          const hz = 246 + Math.random() * 145
          air(t, hz * 3.1, 0.27, 1.23, 0.8)
          ring(t, hz, hz * 0.46, 0.21, 0.19, 0.003, 'triangle')
        }
        mass(61, 1.74, 0.68, 0.368)
        air(0.31, 187, 2.76, 2.9, 0.86, 0.26)
        air(0.44, 550, 2.28, 1.26, 0.68, 0.13)
        debris(925, 11, 0.56)
        break
      case 'thunder':
        // Irregular rolls and a softer return from the opposite ridge.
        // The sky schedules this *after* the flash on the simulation clock.
        air(0, 1530, 0.417, 0.96)
        air(0.016, 428, 1.32, 1.82, 0.58, 0.019)
        air(0.012, 115, 4.4, 4.13, 0.7, 0.043)
        air(0.04, 271, 4.15, 1.53, 0.66, 0.11)
        ring(0.028, 74, 38, 1.58, 0.21, 0.068, 'triangle')
        for (const t of [0.094, 0.31, 0.72, 1.05, 1.36, 1.88, 2.38]) {
          const when = t + Math.random() * 0.11
          air(
            when,
            72 + Math.random() * 36,
            3.53,
            3.68 / (1 + t),
            0.75,
            0.16 + Math.random() * 0.26,
          )
          air(
            when + 0.07,
            205 + Math.random() * 76,
            2.93,
            1.46 / (1 + t),
            0.76,
            0.032 + Math.random() * 0.19,
          )
        }
        break
      case 'engine':
      case 'start':
        mass(51, 1.35, 0.44, 0.11)
        air(0.19, 182, 3.3, 1.19, 0.97, 0.51)
        ring(0.16, 91, 274, 3.61, 0.088, 0.66, 'triangle')
        ring(0.1, 43, 87, 3.33, 0.125, 0.62)
        break
      case 'hiss':
        air(0, 1960, 1.48, 0.87, 0.69, 0.044)
        air(0.028, 510, 1.24, 1.51, 0.72, 0.107)
        steel(0, 287, 0.19)
        break
      case 'roar':
        air(0.012, 468, 2.94, 1.37, 0.95, 0.31)
        ring(0, 87, 46, 2.83, 0.214, 0.296, 'triangle')
        break
      case 'focus':
        // Wind the drive up, then cut it off just before ignition.
        ring(0, 64, 171, 1.17, 0.24, 0.93, 'triangle')
        ring(0.09, 322, 1084, 1.06, 0.076, 0.84)
        air(0.05, 1160, 1.16, 0.89, 0.81, 0.96)
        air(0, 233, 1.2, 1.64, 0.72, 0.98)
        break
      case 'jet':
        air(0, 215, 2.99, 1.66, 0.66, 0.58)
        air(0.009, 880, 2.35, 1.14, 1.1, 0.27)
        ring(0.04, 63, 41, 2.64, 0.27, 0.29, 'triangle')
        air(0.81, 416, 1.87, 1.24, 0.64, 0.52)
        break
      case 'collapse':
        air(0, 272, 1.71, 2.36, 0.66, 1.35)
        air(0.35, 1100, 1.25, 1.31, 0.84, 0.95)
        ring(0.02, 82, 59, 1.62, 0.34, 1.22, 'triangle')
        ring(0.19, 297, 904, 1.37, 0.091, 1.1)
        break
      case 'gun':
      case 'shock':
      case 'fall':
        mass(42, 2.41, 0.91, 0.059)
        air(0.015, 675, 1.45, 1.83, 0.63, 0.039)
        air(0.107, 139, 2.59, 2.19, 0.63, 0.124)
        if (name === 'gun') {
          air(0, 2790, 0.49, 1.3)
          ring(0, 713, 111, 1.15, 0.21, 0.012, 'triangle')
        } else if (name === 'fall') debris(990, 7, 0.53)
        break
      case 'gate':
      case 'laser':
        air(0, 483, 1.88, 1.62, 1.2, 0.067)
        ring(0.057, 61, 43, 2, 0.46, 0.096, 'triangle')
        ring(0.094, 114, 232, 1.88, 0.15, 0.24)
        ring(0.14, 179, 110, 1.46, 0.152, 0.176)
        if (name === 'laser') ring(0, 1460, 326, 0.97, 0.168, 0.028)
        break
      case 'crack':
      case 'splinter':
        air(0, 1070, 0.33, 1.84)
        mass(97, 0.58, 0.26)
        debris(name === 'crack' ? 3320 : 616, 9, 0.68)
        break
      case 'servo':
        air(0, 356, 1.19, 0.91, 1.9, 0.115)
        ring(0.013, 124, 334, 1.17, 0.091, 0.128, 'triangle')
        steel(0.46, 220, 0.29)
        break
      case 'glass':
        debris(3560, 4, 0.283)
        break
      case 'rattle':
        debris(630, 7, 0.46)
        break
      case 'alarm':
        ring(0, 738, 765, 0.85, 0.112, 0.204, 'triangle')
        ring(0.32, 723, 758, 0.75, 0.104, 0.161, 'triangle')
        break
      case 'powerdown':
        steel(0, 187, 0.41)
        ring(0, 328, 34, 2.55, 0.126, 0.21, 'triangle')
        air(0, 276, 2.48, 0.91, 0.88, 0.09)
        break
      case 'rumble':
        air(0, 92, 3.41, 2.27, 0.63, 0.24)
        air(0, 234, 2.62, 0.96, 0.84, 0.29)
        break
      case 'splash':
        air(0, 619, 1.78, 1.24, 0.62, 0.067)
        air(0.12, 1780, 1.72, 0.64, 0.82, 0.261)
        break
      case 'static':
        air(0, 2160, 0.81, 0.68, 0.51)
        air(0.217, 938, 0.54, 0.59, 0.63)
        break
    }
  }
  function stop() {
    paused = true
    // Disconnect the return as well. Stopping sources alone would leave
    // a ringing chamber and queued reflections after leaving the episode.
    compressor?.disconnect()
    for (const node of sources) {
      node.onended = null
      node.stop()
      node.disconnect()
    }
    sources.clear()
    recent.clear()
    bed = bus = compressor = wet = null
  }
  function resume() {
    if (!paused || dead) return
    paused = false
    ambience(room)
  }
  function dispose() {
    stop()
    dead = true
    clips.clear()
    ir = null
  }
  return { warm, play, ambience, stop, resume, dispose }
}
