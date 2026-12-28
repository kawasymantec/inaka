// Music by Koichi Morita (Maou Damashii). Cue boundaries live with the
// edited recordings so re-encoding cannot shift one cue into another.
const news = new URL('./news.bin', import.meta.url)
const sortie = new URL('./sortie.bin', import.meta.url)
const cues = {
  news: [news, 0, 0.45, '新たな危険'],
  invasion: [news, 1, 0.37, '進撃'],
  launch: [sortie, 0, 0.44, '裸足の勇者'],
  fight: [sortie, 1, 0.42, 'crisis'],
}

async function readBank(url, signal) {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error('BGM ' + response.status)
  return response.arrayBuffer()
}

export function createScore({ ctx, output }, read = readBank) {
  const token = new AbortController()
  const voices = new Set()
  let bank, bytes, prepared, current, playing
  let paused = false,
    volume = 1,
    position = 0
  const bus = ctx?.createGain()
  bus?.connect(output)

  // Keep just the current cue and one decoded look-ahead. A slow connection
  // must never block the film or bring back music from a skipped scene.
  function prepare(name) {
    if (!ctx || token.signal.aborted) return
    if (prepared?.name === name) return prepared
    const [url, index, level, title] = cues[name]
    if (bank !== url) {
      bank = url
      bytes = read(url, token.signal)
    }
    const cue = { name, level, title }
    prepared = cue
    cue.ready = bytes
      .then(async (data) => {
        if (prepared !== cue && current !== cue) return
        const header = new DataView(data)
        const split = header.getUint32(0, true)
        const from = index ? split : 4
        cue.start = header.getUint32(from, true) / 44100
        cue.end = header.getUint32(from + 4, true) / 44100
        cue.buffer = await ctx.decodeAudioData(
          data.slice(from + 8, index ? data.byteLength : split),
        )
        if (cue.start >= cue.end || cue.end > cue.buffer.duration) {
          cue.buffer = null
          throw new Error('Invalid loop for ' + name)
        }
        if (current === cue) start()
      })
      .catch(() => {
        // Continue with the separate dialogue and effects if audio is unavailable.
        if (prepared === cue) prepared = null
        if (bank === url) bank = bytes = null
      })
    return cue
  }

  function start() {
    if (!current?.buffer || paused || playing) return
    const source = ctx.createBufferSource()
    source.buffer = current.buffer
    source.loop = true
    source.loopStart = current.start
    source.loopEnd = current.end
    const level = ctx.createGain()
    source.connect(level).connect(bus)
    const time = ctx.currentTime
    level.gain.setValueAtTime(0, time)
    level.gain.linearRampToValueAtTime(current.level, time + 0.045)
    voices.add(source)
    source.onended = () => {
      voices.delete(source)
      source.disconnect()
      level.disconnect()
    }
    playing = { source, level, time }
    source.start(time, position)
  }

  function play(name) {
    if (!ctx || token.signal.aborted || (current?.name ?? null) === name) return
    if (playing) {
      const { source, level } = playing
      const time = ctx.currentTime
      level.gain.cancelScheduledValues(time)
      level.gain.setTargetAtTime(0, time, name ? 0.056 : 0.094)
      source.stop(time + (name ? 0.32 : 0.55))
      playing = null
    }
    position = 0
    current = name ? prepare(name) : null
    prepared = null
    if (name === 'invasion' || name === 'fight') bank = bytes = null
    start()
  }

  function duck(speaking, command = false) {
    // Leave a beat of silence under Fumi's order, without losing the
    // current place in the battle music.
    const level = command ? 0 : speaking ? 0.36 : 1
    if (volume === level || !bus) return
    volume = level
    bus.gain.setTargetAtTime(level, ctx.currentTime, level < 1 ? 0.04 : 0.18)
  }
  function pause() {
    if (playing) {
      position += ctx.currentTime - playing.time
      const { start, end } = current
      if (position >= end) position = start + ((position - end) % (end - start))
      playing = null
    }
    paused = true
    for (const source of voices) source.stop()
    voices.clear()
  }
  function resume() {
    paused = false
    start()
  }
  function dispose() {
    if (token.signal.aborted) return
    token.abort()
    pause()
    bus?.disconnect()
    current = prepared = bank = bytes = null
  }
  const opening = prepare('news')
  return {
    ready: opening?.ready,
    prepare,
    play,
    duck,
    pause,
    resume,
    dispose,
    get title() {
      return current?.title
    },
  }
}
