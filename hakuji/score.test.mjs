import test from 'node:test'
import assert from 'node:assert/strict'
import { createScore } from './score.js'

const ctx = { createGain: () => ({ connect() {}, disconnect() {} }) }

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
