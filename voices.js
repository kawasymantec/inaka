// The five original performances are played by the same unlocked audio
// context as the field recordings. Loading is demand-driven, never on boot.
export const recorded = [
  'gen',
  'gen-last',
  'gen-story',
  'haru-home',
  'haru-wish',
  'haru-story',
  'haru-answer',
  'haru-whisper',
  'kiyo',
  'kiyo-draw',
  'kiyo-story',
  'fumi',
  'fumi-story',
  'fumi-rest',
  'fumi-intro',
  'fumi-power',
  'fumi-pull',
  'fumi-fire',
  'fumi-ready',
  'chinatsu',
  'chinatsu-echo',
  'chinatsu-ring',
  'chinatsu-story',
]
export const storyVoices = [
  'gen-story',
  'fumi-story',
  null,
  'haru-story',
  'kiyo-story',
  'chinatsu-story',
]
const key = 'inaka-voices-v1'
const modes = ['収録した声', '収録と端末の読み上げ', '字幕のみ']
let choice = 0
try {
  const index = Number(localStorage.getItem(key))
  if (modes[index]) choice = index
} catch {}
export const voiceLabel = () => '台詞　' + modes[choice]
export function nextVoice() {
  silence()
  choice = (choice + 1) % modes.length
  try {
    localStorage.setItem(key, String(choice))
  } catch {}
  return voiceLabel()
}
let passage = null
const bank = new Map()
export function warmVoice(name, load) {
  if (!name || !recorded.includes(name) || choice === 2) return
  if (bank.has(name)) {
    const promise = bank.get(name)
    bank.delete(name)
    bank.set(name, promise)
    return promise
  }
  const clip = load('voices/' + name)
    .then((result) => {
      if (!result) bank.delete(name)
      return result
    })
    .catch(() => {
      bank.delete(name)
    })
  bank.set(name, clip)
  if (bank.size > 4) bank.delete(bank.keys().next().value)
  return clip
}

export function silence() {
  const old = passage
  passage = null
  if (!old) return
  if (old.source) {
    old.source.onended = null
    old.source.stop()
    old.source.disconnect()
    old.level.disconnect()
    old.meter.disconnect()
  }
  if (old.utterance) window.speechSynthesis?.cancel()
}
export function mouth(speaker) {
  const item = passage
  if (item?.person !== speaker) return undefined
  if (item.finished) return 0
  if (item.utterance) return item.running ? undefined : 0
  if (!item.meter) return 0
  item.meter.getFloatTimeDomainData(item.signal)
  let sum = 0
  for (const s of item.signal) sum += s * s
  const next = Math.min(
    0.96,
    Math.max(0, Math.sqrt(sum / item.signal.length) * 5.7 - 0.04),
  )
  const now = item.ctx.currentTime
  const dt = Math.min(0.25, Math.max(0, now - item.tick))
  item.tick = now
  item.opening +=
    (next - item.opening) *
    (1 - Math.exp(-dt * (next > item.opening ? 42 : 14)))
  return item.opening
}
export function currentSpeaker() {
  return passage && !passage.finished ? passage.person : null
}
export async function deliver({ ctx, gain, load, name, person }) {
  silence()
  if (!ctx || choice === 2 || !recorded.includes(name)) return false
  const item = { person, ctx, opening: 0 }
  passage = item
  const clip = await warmVoice(name, load)
  if (passage !== item || !clip || document.hidden || ctx.state === 'closed') {
    if (passage === item) passage = null
    return false
  }
  const meter = ctx.createAnalyser(),
    level = ctx.createGain(),
    source = ctx.createBufferSource()
  meter.fftSize = 1024
  Object.assign(item, {
    source,
    level,
    meter,
    signal: new Float32Array(meter.fftSize),
    tick: ctx.currentTime,
  })
  source.buffer = clip
  level.gain.value = name === 'haru-whisper' ? 1.35 : 1.67
  source.connect(meter).connect(level).connect(gain)
  source.onended = () => {
    item.finished = true
    source.disconnect()
    meter.disconnect()
    level.disconnect()
    item.source = null
    source.onended = null
  }
  source.start()
  return true
}

// Optional on-device Japanese narration only for townsfolk without a cast
// recording. No calls to a remote speech service, and no fallback for a role
// deliberately marked as caption-only.
export function readAloud(person, text, kind = 'woman', seed = 0) {
  silence()
  const speech = window.speechSynthesis
  if (
    choice !== 1 ||
    kind === 'caption' ||
    !speech ||
    !window.SpeechSynthesisUtterance ||
    document.hidden
  )
    return
  const local = speech
    .getVoices()
    .filter((v) => v.localService && /^ja(?:[-_]|$)/i.test(v.lang))
  if (!local.length) return
  const female = /woman/i.test(kind)
  const matches = local.filter((v) =>
    female
      ? /kyoko|kyōko|nanami|mei|haruka|sayaka|ayumi|彩|はるか|さやか|あゆみ/i.test(
          v.name,
        )
      : /otoya|ichiro|keita|naoki|takumi|おとや|太郎|いちろう/i.test(v.name),
  )
  const available = matches.length ? matches : local
  const utterance = new window.SpeechSynthesisUtterance(
    text.replace(/<br\s*\/?>/gi, '。').replace(/<[^>]*>/g, ''),
  )
  utterance.lang = 'ja-JP'
  utterance.voice = available[seed % available.length]
  const old = kind.startsWith('older'),
    young = kind.startsWith('young')
  utterance.rate =
    (old ? 0.88 : young ? 1.02 : 0.965) + (((seed * 7) % 5) - 2) * 0.015
  utterance.pitch =
    (female ? 1.015 : 0.94) -
    (old ? 0.055 : 0) +
    (young ? 0.039 : 0) +
    (((seed * 3) % 5) - 2) * 0.017
  utterance.volume = 0.68
  const item = { person, utterance }
  passage = item
  utterance.onstart = () => {
    item.running = true
  }
  utterance.onend = utterance.onerror = () => {
    item.finished = true
    item.utterance = null
  }
  try {
    speech.speak(utterance)
  } catch {
    passage = null
  }
}
