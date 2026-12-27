import { releaseSet } from './releaseSet.js'
import { createFieldFilm } from './fieldFilm.js'
import { createCrewFilm } from './crewFilm.js'
import { createNewsroom } from './newsroom.js'
import { createVillageFilm } from './villageFilm.js'
import { chamber, lostWorld, lastChime } from './invasion.js'
import { chimeShot } from '../prologue/chime.js'
import { buildPod } from './pod.js'
import { PerspectiveCamera, Scene } from 'three'

// Timed cuts. Only subtitles and the final end card use the DOM.
const frames = {
  1: [4, 'キャスター「今夜、彗星が60年ぶりに地球に最接近します」'],
  2: [4, '記者「こちら伊万里市では、もう肉眼で……」'],
  3: [2.5, 'ハル「……近すぎる」'],
  4: [2, ''],
  5: [2.5, ''],
  6: [2, ''],
  7: [3, '防災無線「皆さん、直ちに避難を……」'],
  8: [2, ''],
  9: [3.5, 'ヨイバミ「聞け、地球人。わが名はヨイバミ」'],
  10: [4.5, 'ヨイバミ「地中の門を開き、数万の兵でこの星を奪う！」'],
  11: [6, 'フミ「昭和41年、あの彗星から落ちた輪が動きよる！」'],
  12: [
    8,
    'フミ「実験で、密閉した箱の磁器玉が隣の部屋に出た。あの転送装置たい！」／ハル「……やっぱり来よったか」',
  ],
  13: [1.5, ''],
  31: [
    5.5,
    'フミ「国の白磁計画が凍結されてからも、みんなで整備してきた甲斐があったね」',
  ],
  32: [
    5.5,
    'フミ「設計主任のハルも乗った。対怪獣特別防衛隊、全員そろっとるね！」',
  ],
  33: [3, '源「足回りは直しとる。無茶すんなよ！」'],
  34: [3, '清「装甲は先月、焼き直したばっかりたい！」'],
  35: [2.5, 'サヨ「第一水田、開放準備完了！」'],
  36: [3, 'ハル「上等、上等。まだまだ現役ばい！」'],
  62: [2, ''],
  63: [3, ''],
  64: [2.5, ''],
  65: [3, ''],
  66: [3, ''],
  67: [4.5, 'テレビ「昨夜の閃光は、局地的な気象現象とみられ……」'],
  68: [3, ''],
  69: [3, 'サヨ「ハルちゃん」'],
  70: [2, 'ハル「なんね？」'],
  71: [5, 'サヨ「来年から、発進口は源さんとこの田んぼにしてくれんね？」'],
  72: [2, ''],
  73: [1.5, ''],
  74: [2, 'ハル「動きんしゃい……！」'],
  75: [4, 'ヨイバミ「もはや邪魔者はいない。門よ、開け！」'],
  76: [1.5, ''],
  77: [2, 'フミ「転送、止められん！」'],
  78: [2.5, ''],
  79: [3, 'ヨイバミ「進め、我が同胞よ！」'],
  80: [3, 'ヨイバミ「この星は、我らのものだ」'],
  81: [2.5, 'フミ「全国に……次のゲートが……」'],
  82: [3, ''],
  83: [2, ''],
}

export const reels = {
  news: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  sit: [13],
  team: [31, 32, 33, 34, 35, 36],
  win: [62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72],
  broken: [73, 74, 75, 79, 80, 81, 82, 83],
  timeout: [76, 77, 78, 79, 80, 81, 82, 83],
}
const labels = {
  news: '夕方のニュース',
  sit: 'ハルの家',
  team: '対怪獣特別防衛隊',
  win: '決着',
  broken: '白磁一号　大破',
  timeout: '転送門　全開',
}
const tracks = {
  1: [[0, 'switch', 0.48]],
  2: [[0.12, 'bell']],
  4: [
    [0.11, 'rumble'],
    [1.19, 'hiss'],
  ],
  3: [[0.26, 'static', 0.31]],
  5: [
    [0.3, 'fall'],
    [1.64, 'rumble'],
  ],
  6: [
    [0.47, 'crack'],
    [0.89, 'shock'],
  ],
  7: [
    [0.24, 'step'],
    [0.96, 'roar'],
  ],
  8: [
    [0.69, 'smash'],
    [1.47, 'hit'],
  ],
  9: [[0.35, 'static']],
  10: [[1, 'rumble']],
  11: [
    [0.11, 'gate'],
    [1.52, 'rattle'],
    [3.06, 'gate'],
    [4.6, 'rumble'],
  ],
  12: [
    [3.3, 'glass', 0.55],
    [4.8, 'glass', 0.65],
    [5.6, 'switch', 0.33],
  ],
  13: [
    [0.82, 'hit', 0.19],
    [1.3, 'lock', 0.42],
  ],
  31: [
    [0.6, 'switch', 0.75, -0.42],
    [1.15, 'lock', 0.64, 0.28],
    [1.8, 'switch', 0.89, 0.57],
    [2.4, 'lock'],
    [2.5, 'rumble', 0.53],
  ],
  32: [
    [1.2, 'click'],
    [1.47, 'switch'],
    [1.73, 'click'],
    [2.07, 'switch'],
  ],
  33: [
    [0.71, 'servo'],
    [1.42, 'hiss'],
  ],
  34: [
    [0.94, 'click'],
    [1.21, 'bell'],
  ],
  35: [[1.36, 'lock']],
  36: [[1.61, 'engine']],
  62: [
    [0.31, 'laser'],
    [0.85, 'crack'],
    [1.49, 'shock'],
  ],
  63: [
    [0.17, 'splinter'],
    [0.58, 'shock'],
  ],
  64: [
    [0, 'rattle'],
    [0.83, 'rumble'],
    [1.66, 'rattle', 0.59],
  ],
  65: [
    [0.15, 'splash'],
    [1.15, 'splash', 0.55],
  ],
  66: [[1.08, 'bell']],
  67: [[1.16, 'glass', 0.34]],
  68: [[0.44, 'splash', 0.38]],
  72: [[0.28, 'bell']],
  73: [[0.5, 'splinter']],
  74: [
    [0.02, 'alarm'],
    [0.57, 'rattle'],
    [1.11, 'lock'],
    [1.62, 'alarm'],
  ],
  75: [[1.43, 'powerdown']],
  76: [[0.52, 'gate']],
  77: [[0.91, 'shock']],
  78: [
    [0.6, 'fall'],
    [1.63, 'rumble'],
  ],
  79: [
    [0.52, 'fall', 0.7, -0.55],
    [1.17, 'fall', 0.79, 0.68],
    [1.88, 'fall'],
  ],
  80: [
    [0.51, 'step'],
    [1.34, 'step'],
    [2.3, 'step'],
  ],
  81: [
    [0.25, 'static', 0.42],
    [0.64, 'static', 0.55],
    [0.99, 'static', 0.63],
    [1.4, 'static', 0.77],
    [1.96, 'static'],
  ],
  83: [
    [0.73, 'glass'],
    [0.85, 'splinter', 0.32],
  ],
}
const beds = {
  4: 'storm',
  11: 'base',
  12: null,
  66: 'morning',
  74: 'cockpit',
  75: 'storm',
  81: 'base',
  82: null,
}

function windBell() {
  const scene = new Scene(),
    camera = new PerspectiveCamera()
  const shot = chimeShot({ scene, camera })
  return {
    scene,
    camera,
    frame(n, t) {
      shot.frame(t, innerWidth, innerHeight)
    },
    dispose: shot.dispose,
  }
}
function failing() {
  const pod = buildPod()
  return {
    ...pod,
    frame(n, t, d) {
      pod.emergency(t, t / d)
    },
  }
}
function setFor(n) {
  if (n === 1 || n === 67) return createNewsroom
  if (n === 2 || n === 4 || (n >= 68 && n <= 72)) return createVillageFilm
  if (n === 11) return chamber
  if (n === 3 || (n >= 12 && n <= 36) || n === 81) return createCrewFilm
  if (n === 66) return windBell
  if (n === 74) return failing
  if (n === 82) return lostWorld
  if (n === 83) return lastChime
  return createFieldFilm
}

export function createReel(props) {
  const { host, name, sfx, fx, finish } = props
  const cuts = reels[name],
    sets = new Map()
  const frame = document.createElement('div')
  frame.className = 'hj-reel'
  frame.innerHTML =
    '<div class="hj-sub"><small></small><p aria-live="polite"></p></div>'
  host.append(frame)
  const label = frame.querySelector('small'),
    subtitle = frame.querySelector('p')
  let i = -1,
    n,
    sec = 0,
    end = false,
    duration = 0,
    cue = 0,
    active = null
  function release(key) {
    const set = sets.get(key)
    if (set.dispose) set.dispose()
    else releaseSet(set.scene)
    sets.delete(key)
  }
  function next() {
    if (end) return
    i++
    if (i >= cuts.length) {
      end = true
      finish()
      return
    }
    active = null
    for (const key of sets.keys())
      if (!cuts.slice(i).some((id) => setFor(id) === key)) release(key)
    n = cuts[i]
    sec = cue = 0
    if (Object.hasOwn(beds, n)) fx.ambience(beds[n])
    frame.dataset.cut = n
    const [length, caption] = frames[n]
    duration = length
    label.textContent =
      n === 2
        ? '中継　伊万里市 大川内山'
        : n > 2 && n <= 6
          ? '風鈴まつり　／　夕刻'
          : n > 6 && n <= 12
            ? '彗星獣　ヨイバミ'
            : n >= 66 && n <= 72
              ? '翌朝　／　大川内山'
              : n >= 79
                ? '風鈴の鳴らない夏'
                : labels[name]
    subtitle.textContent = n === 12 ? caption.split('／')[0] : caption
    subtitle.hidden = !caption
  }
  next()
  return {
    get scene() {
      return active?.scene
    },
    get camera() {
      return active?.camera
    },
    next,
    update(dt) {
      if (end) return
      sec += dt
      if (sec >= duration) {
        next()
        if (end) return
      }
      if (n === 12 && sec >= 5.6)
        subtitle.textContent = frames[12][1].split('／')[1]
      const track = tracks[n]
      while (track && cue < track.length && sec >= track[cue][0]) {
        const [, sound, weight, pan] = track[cue++]
        sfx(sound, weight, pan)
      }
      const key = setFor(n)
      if (!sets.has(key)) sets.set(key, key(props))
      active = sets.get(key)
      if (active.camera) {
        active.camera.aspect = innerWidth / innerHeight
        active.camera.updateProjectionMatrix()
      }
      active.frame(n, sec, duration, dt)
    },
    dispose() {
      end = true
      active = null
      for (const key of sets.keys()) release(key)
      frame.remove()
    },
  }
}
