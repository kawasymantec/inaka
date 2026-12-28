import test from 'node:test'
import assert from 'node:assert/strict'
import { createScore } from './score.js'

const ctx = { createGain: () => ({ connect() {}, disconnect() {} }) }

test('両バンクを先読みし、冒頭と襲来の曲を必要になった時に一度ずつ展開する', async () => {
  const reads = [],
    decoded = []
  const audio = {
    ...ctx,
    async decodeAudioData(bytes) {
      decoded.push(bytes.byteLength)
      return { duration: 1 }
    },
  }
  const score = createScore({ ctx: audio }, async (url) => {
    reads.push(url.pathname.split('/').at(-1))
    // Two one-second cues with distinct payload lengths (1 and 2 bytes).
    const bank = new DataView(new ArrayBuffer(23))
    bank.setUint32(0, 13, true)
    bank.setUint32(8, 44100, true)
    bank.setUint32(17, 44100, true)
    return bank.buffer
  })
  await Promise.all([score.preload(), score.preload()])
  assert.deepEqual(reads.sort(), ['news.bin', 'sortie.bin'])
  assert.deepEqual(decoded, [1])

  // Skip ahead during a pending decode, keeping playback paused.
  score.pause()
  score.play('news')
  const invasion = score.prepare('invasion')
  score.play('invasion')
  assert.equal(score.prepare('invasion'), invasion)
  await invasion.ready
  assert.deepEqual(decoded, [1, 2])
  assert.equal(reads.length, 2)
  score.dispose()
})

test('音声非対応の端末はBGMを取らずに開始できる', async () => {
  let reads = 0
  const score = createScore({}, () => reads++)
  await score.preload()
  score.play('news')
  score.dispose()
  assert.equal(reads, 0)
})

test('取得失敗・破損したBGMを場面転換のたびに取得し直さない', async () => {
  const reads = []
  const score = createScore({ ctx }, async (url) => {
    reads.push(url.pathname.split('/').at(-1))
    if (url.pathname.endsWith('news.bin')) throw new Error('offline')
    return new ArrayBuffer(1)
  })
  await Promise.all([score.preload(), score.preload()])
  for (const name of ['news', 'invasion', 'launch', 'fight']) {
    await score.prepare(name).ready
    score.play(name)
  }
  score.dispose()
  assert.deepEqual(reads.sort(), ['news.bin', 'sortie.bin'])
})

test('先読み中に中断すると両方のBGMの通信を止める', async () => {
  let aborted = 0
  const score = createScore(
    { ctx },
    (_, signal) =>
      new Promise((_, reject) => {
        signal.addEventListener('abort', () => {
          aborted++
          reject(signal.reason)
        })
      }),
  )
  const loading = score.preload()
  await Promise.resolve()
  score.dispose()
  await loading
  assert.equal(aborted, 2)
  assert.equal(score.prepare('invasion'), undefined)
})
