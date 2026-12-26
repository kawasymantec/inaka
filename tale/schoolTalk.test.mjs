import assert from 'node:assert/strict'
import test from 'node:test'
import { residentTalk } from '../residents.js'
import { advance, chooseRoute, readTale, resetEvening } from './chronicle.js'
import { futureSites } from './futureRules.js'

const all = (save, weather) =>
  Array.from({ length: 16 }, (_, i) => residentTalk(i, save, weather))
const scene = () => {
  const tale = readTale({ motifs: ['楓', '千鳥', '蓮'] }, 5)
  assert.ok(chooseRoute(tale, 'time', '楓'))
  return { step: 5, minute: 1087, tale }
}

test('everyday conversations keep time, weather, errands and story branches', () => {
  assert.match(residentTalk(0, { step: 1 }).greeting, /手ぇ止めた/)
  assert.match(
    residentTalk(0, { step: 1 }, { rain: 0.8 }).greeting,
    /降りだした/,
  )
  assert.equal(residentTalk(0, { step: 1 }).topics[0].place.name, '水車小屋')
  assert.match(residentTalk(1, { step: 3 }).topics[0].place.name, /公園/)
  assert.match(residentTalk(3, { step: 6 }).greeting, /湊と二人/)
  assert.match(residentTalk(6, { minute: 1100 }).greeting, /日が傾いて/)
  assert.match(
    residentTalk(11, { errand: '回覧板の行方' }).topics[0].place.name,
    /二組/,
  )
  assert.match(
    residentTalk(12, { extras: ['梨のおすそ分け'] }).greeting,
    /取り分け/,
  )
  assert.match(
    residentTalk(13, { errand: '夏の草刈り', cut: 2 }).topics[0].text,
    /あと一か所/,
  )
  assert.equal(residentTalk(16, scene()), undefined)
})
test('only the four school-age checkpoints change speech', () => {
  const save = scene()
  const { tale, ...normal } = save
  for (const record of [
    null,
    {},
    tale,
    { route: 'time', stage: 5 },
    { route: 'time', stage: 2.5 },
    { route: 'time', stage: '3' },
    { route: 'hearth', stage: 1 },
    { route: 'night', stage: 3 },
    readTale({ route: 'time', stage: 2 }, 5),
  ]) {
    for (const weather of [{ rain: 0.9 }, {}]) {
      assert.deepEqual(
        all({ ...normal, tale: record }, weather),
        all(normal, weather),
      )
    }
  }
})
const places = [
  futureSites[1],
  futureSites[2],
  { x: 46.3, z: 192.9 },
  futureSites[3],
]
const hints = [/七宝/, /麻の葉/, /水車小屋/, /風鈴/]
test('16 voices have 3 topics and one usable map pin for each current puzzle', () => {
  const save = scene()
  const before = all(save)
  const greetings = Array.from({ length: 5 }, () => new Set())
  for (let stage = 1; stage <= 4; stage++) {
    assert.ok(advance(save.tale, 'time', stage))
    const checkpoint = structuredClone(save)
    const town = all(save)
    assert.equal(new Set(town.map((r) => r.greeting)).size, 16)
    assert.equal(new Set(town.map((r) => r.topics[0].text)).size, 16)
    for (const [i, r] of town.entries()) {
      assert.equal(r.name, before[i].name)
      assert.equal(r.voice, before[i].voice)
      assert.notEqual(r.greeting, before[i].greeting)
      assert.equal(r.topics.length, 3)
      assert.equal(new Set(r.topics.map((t) => t.title)).size, 3)
      const [guide] = r.topics
      assert.match(guide.title, hints[stage - 1])
      assert.match(guide.text, hints[stage - 1])
      assert.equal(r.topics.filter((t) => t.place).length, 1)
      const anchor = places[stage - 1]
      assert.equal(guide.place.x, anchor.x)
      assert.equal(guide.place.z, anchor.z)
      assert.match(guide.place.name, hints[stage - 1])
      for (const words of [r.greeting, ...r.topics.map((t) => t.text)]) {
        assert.ok(words && words.length <= 68)
        assert.doesNotMatch(
          words,
          /[<>]|undefined|八十七歳|復元した|フミの音が欠け/,
        )
        if (stage < 3)
          assert.doesNotMatch(words, /二〇三六|2036|十年先|十年後|声変わり/)
        if (stage < 4)
          assert.doesNotMatch(
            words,
            /新しい舌|ひび|舌を外|左のハル|右のフミ|金の針/,
          )
      }
      if (i < 5) greetings[i].add(r.greeting)
    }
    if (stage === 3) {
      assert.match(town[1].topics[0].text, /割印/)
      assert.match(town[2].topics[2].text, /十年先/)
    }
    if (stage === 4) assert.match(town[4].topics[0].text, /左のハル.*右のフミ/)
    assert.deepEqual(save, checkpoint)
    const resumed = {
      ...save,
      tale: readTale(JSON.parse(JSON.stringify(save.tale)), save.step),
    }
    assert.deepEqual(all(resumed), town)
    assert.deepEqual(residentTalk(16, resumed), undefined)
  }
  for (const stages of greetings) assert.equal(stages.size, 4)
  assert.ok(advance(save.tale, 'time', 5))
  assert.deepEqual(all(save), before)
})
test('changing routes from the diary leaves no cached hint or prop', () => {
  const save = scene()
  const original = all(save)
  advance(save.tale, 'time', 1)
  const first = all(save)
  const bridgeX = futureSites[1].x
  first[4].topics[0].place.x = -10
  assert.equal(futureSites[1].x, bridgeX)
  assert.equal(residentTalk(4, save).topics[0].place.x, futureSites[1].x)
  advance(save.tale, 'time', 2)
  assert.match(residentTalk(4, save).topics[0].title, /麻の葉/)
  resetEvening(save.tale)
  assert.deepEqual(all(save), original)
  assert.ok(chooseRoute(save.tale, 'night', '千鳥'))
  assert.ok(advance(save.tale, 'night', 1))
  assert.deepEqual(all(save), original)
})
