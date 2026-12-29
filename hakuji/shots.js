import { impact, march } from './houseCrush.js'
import { clash } from './crossfire.js'
import { releaseSet } from './releaseSet.js'
import { createFieldFilm } from './fieldFilm.js'
import { deckPower, commCheck, dispatch } from './bridge.js'
import { crewTitles } from './crewTitles.js'
import { giantTitles } from './giantTitles.js'
import { createCrewFilm } from './crewFilm.js'
import { createNewsroom } from './newsroom.js'
import { createVillageFilm } from './villageFilm.js'
import { chamber, lostWorld, lastChime } from './invasion.js'
import { chimeShot } from '../prologue/chime.js'
import { buildPod } from './pod.js'
import { PerspectiveCamera, Scene } from 'three'

// Timed cuts. Only screen lettering and the final end card use the DOM.
export const frames = {
  1: [5.4, 'キャスター「今夜、彗星が60年ぶりに地球に最接近します」'],
  2: [4, '記者「こちら伊万里市では、もう肉眼で……」'],
  3: [3.55, 'ハル「……近すぎる」'],
  4: [2, ''],
  5: [2.5, ''],
  6: [2.67, ''],
  7: [march.entrance, '防災無線「皆さん、直ちに避難を……」'],
  8: [march.pass, ''],
  9: [4.31, 'ヨイバミ「聞け、地球人。わが名はヨイバミ」'],
  10: [5.58, 'ヨイバミ「地中の門を開き、数万の兵でこの星を奪う！」'],
  11: [7.11, 'フミ「昭和41年、あの彗星から落ちた輪が動きよる！」'],
  12: [
    9.2,
    'フミ「実験で、密閉した箱の磁器玉が隣の部屋に出た。あの転送装置たい！」／ハル「……やっぱり来よったか」',
  ],
  13: [1.5, ''],
  31: [
    6.72,
    'フミ「国の白磁計画が凍結されてからも、みんなで整備してきた甲斐があったね」',
  ],
  32: [6.43, 'フミ「開発主任のハルも乗った。特防隊、全員そろっとるね！」'],
  33: [3.88, '源「足回りは直しとる。無茶すんなよ！」'],
  34: [4.14, '清「装甲の温度、異常なし。いつでもよかぞ！」'],
  35: [3.29, 'サヨ「第一水田、開放準備完了！」'],
  36: [4.08, 'ハル「上等、上等。まだまだ現役ばい！」'],
  38: [4.72, '源「格納庫、ロック解除！　ハル、射出台まで進め！」'],
  39: [4.87, 'フミ「サヨ、第一水田を開けて！」／サヨ「了解、開放！」'],
  40: [4.26, 'フミ「ハル、白磁一号の発進を許可します！」'],
  62: [
    clash.end,
    'ヨイバミ「この星は、我らのものだッ！」／フミ「ハル！　押し返されよる！」／ハル「ここは、うちらの里たいッ！」',
  ],
  63: [5.4, 'フミ「転送門、消滅！　増援は来んよ！」'],
  64: [4.4, 'サヨ「あの光……壊れた家まで、元に戻りよる！」'],
  65: [4.4, ''],
  66: [4.6, ''],
  67: [5.08, 'テレビ「昨夜の閃光は、局地的な気象現象とみられ……」'],
  68: [3, ''],
  69: [3, 'サヨ「ハルちゃん」'],
  70: [2, 'ハル「なんね？」'],
  71: [5, 'サヨ「来年から、発進口は源さんとこの田んぼにしてくれんね？」'],
  72: [3.87, ''],
  73: [2.43, ''],
  74: [3.15, 'ハル「動きんしゃい……！」'],
  75: [4.82, 'ヨイバミ「もはや邪魔者はいない。門よ、開け！」'],
  76: [2.16, ''],
  77: [2.89, 'フミ「転送、止められん！」'],
  78: [3.07, ''],
  79: [3.63, 'ヨイバミ「進め、我が同胞よ！」'],
  80: [4.11, 'ヨイバミ「この星は、我らのものだ」'],
  81: [3.54, 'フミ「全国に……次のゲートが……」'],
  82: [4.7, ''],
  83: [3.63, ''],
}

export const reels = {
  news: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  sit: [13],
  team: [31, 32, 33, 34, 35, 36, 38],
  openField: [39],
  clearance: [40],
  win: [62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72],
  broken: [73, 74, 75, 79, 80, 81, 82, 83],
  timeout: [76, 77, 78, 79, 80, 81, 82, 83],
}
// Leave room for each reaction within the continuous tracking shots.
const lineChanges = { 12: [5.75], 39: [dispatch.reply], 62: [2.78, 5.22] }

const labels = {
  news: '夕方のニュース',
  sit: 'ハルの家',
  team: '対怪獣特別防衛隊　／　K-SDF',
  openField: '指揮所　／　第一水田管制',
  clearance: '指揮所　／　発進許可',
  win: '決着',
  broken: '白磁一号　大破',
  timeout: '転送門　全開',
}
const tracks = {
  1: [[0, 'switch', 0.48]],
  2: [[0.12, 'bell']],
  4: [
    [0.11, 'rumble', 0.89],
    [1.19, 'hiss'],
  ],
  3: [[0.26, 'static', 0.31]],
  5: [
    [0.3, 'fall'],
    [1.64, 'rumble'],
  ],
  6: [
    [0.47, 'land', 0.85],
    [0.89, 'shock'],
    [1.57, 'thunder', 0.51],
  ],
  7: [
    [march.entrance + march.first - 4 * march.step, 'stomp', 0.81, -0.25],
    [1.04, 'roar'],
    [march.entrance + march.first - 3 * march.step, 'stomp', 0.48, 0.03],
    [march.entrance + march.first - 2 * march.step, 'stomp', 0.54, -0.21],
    [march.entrance + march.first - march.step, 'stomp', 0.61, 0.08],
  ],
  8: [
    [march.first, 'stomp', 0.65, -0.17],
    [impact.tile, 'smash', 1.19, 0.16],
    [impact.timber, 'splinter', 0.68, 0.37],
    [march.first + march.step, 'stomp', 0.41, 0.08],
    [impact.ground, 'land', 0.9, 0.13],
    [impact.ground + 0.5, 'rattle', 0.6, 0.32],
    [march.first + 2 * march.step, 'stomp', 0.79, -0.22],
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
    [deckPower[0], 'switch', 0.75, -0.42],
    [deckPower[1], 'lock', 0.64, 0.28],
    [deckPower[2], 'switch', 0.89, 0.57],
    [deckPower[3], 'lock'],
    [2.5, 'rumble', 0.53],
  ],
  32: commCheck.map((time, i) => [time, i % 2 ? 'switch' : 'click']),
  33: [
    [0.71, 'servo'],
    [1.42, 'hiss'],
  ],
  34: [
    [0.94, 'click'],
    [1.21, 'sync'],
  ],
  35: [[1.45, 'click']],
  36: [[1.61, 'engine']],
  38: [
    [dispatch.key, 'switch', 0.95, -0.2],
    [dispatch.key + 0.11, 'servo', 0.7, -0.12],
    [dispatch.unlocked, 'lock'],
    [dispatch.unlocked + 0.32, 'hiss', 0.6, 0.22],
  ],
  39: [
    [dispatch.reply, 'click', 0.57],
    [dispatch.pull, 'slide', 0.73],
    [dispatch.detent, 'lock'],
    [dispatch.detent + 0.15, 'alarm', 0.39, 0.28],
  ],
  40: [
    [0.12, 'static', 0.3, -0.18],
    [dispatch.cleared, 'sync', 0.86],
  ],
  62: [
    [0, 'snarl', 0.63, 0.38],
    [clash.spit, 'laser', 1.06, 0.37],
    [clash.contact, 'shock', 1.1],
    [1.43, 'rumble', 0.83],
    [2.15, 'bark', 0.94, 0.3],
    [2.48, 'laser', 0.86, 0.11],
    [3.14, 'armor', 1.06, -0.32],
    [3.89, 'strain', 1.09, -0.3],
    [4.55, 'focus', 0.87, -0.43],
    [clash.counter, 'gun', 0.81, -0.37],
    [6.16, 'jet', 0.84, -0.14],
    [clash.breach, 'shock', 0.92, 0.33],
    [8.17, 'wound', 1.04, 0.24],
    [9.11, 'crack', 0.8],
    [clash.pierce, 'land', 1.18],
    [clash.gate, 'rumble', 0.82],
  ],
  63: [
    [0.24, 'collapse'],
    [1.35, 'splinter'],
    [1.72, 'shock', 1.22],
  ],
  64: [
    [0.48, 'bell'],
    [1.48, 'rattle', 0.72],
    [2.12, 'rattle', 0.49],
  ],
  65: [
    [0.28, 'splash'],
    [2.85, 'lock', 0.58],
    [2.93, 'splash', 0.64],
    [3.8, 'splash', 0.16],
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
    [0.51, 'stomp', 1, -0.28],
    [1.34, 'stomp', 0.93, 0.37],
    [2.3, 'stomp', 1.09],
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
  63: null,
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
function failing({ session }) {
  const pod = session?.pod ?? buildPod()
  return {
    ...pod,
    dispose() {
      if (!session?.pod) pod.dispose()
    },
    frame(n, t, d) {
      pod.emergency(t, t / d)
    },
  }
}
function setFor(n) {
  if (n === 1 || n === 67) return createNewsroom
  if (n === 2 || n === 4 || (n >= 68 && n <= 72)) return createVillageFilm
  if (n === 11) return chamber
  if (n === 3 || (n >= 12 && n <= 40) || n === 81) return createCrewFilm
  if (n === 66) return windBell
  if (n === 74) return failing
  if (n === 82) return lostWorld
  if (n === 83) return lastChime
  return createFieldFilm
}

function release(sets, key) {
  const set = sets.get(key)
  if (set.dispose) set.dispose()
  else releaseSet(set.scene)
  sets.delete(key)
}

export function releaseOpening(sets) {
  for (const key of sets.keys()) release(sets, key)
}

// Sample only the 3D action. No reel clock, sound, titles, or irreversible
// events (in particular, never collapse the house in cut 8 during preparation).
export function previewNews(props, sets, n, t) {
  const make = setFor(n)
  if (!sets.has(make)) sets.set(make, make({ ...props, name: 'news' }))
  const set = sets.get(make)
  if (set.camera) {
    set.camera.aspect = innerWidth / innerHeight
    set.camera.updateProjectionMatrix()
  }
  set.frame(n, t, frames[n][0], 0)
  return set
}

export function createReel(props) {
  const { host, name, sfx, fx, finish } = props
  const cuts = reels[name],
    sets = name === 'news' && props.session ? props.session.opening : new Map()
  const frame = document.createElement('div')
  frame.className = 'hj-reel'
  frame.innerHTML =
    '<div class="hj-sub"><small></small><p aria-live="polite"></p></div>'
  host.append(frame)
  const titles = name === 'team' ? crewTitles(frame) : null
  const giant = name === 'news' ? giantTitles(frame, false, sfx) : null
  const label = frame.querySelector('small'),
    subtitle = frame.querySelector('p')
  let i = -1,
    n,
    sec = 0,
    end = false,
    duration = 0,
    cue = 0,
    active = null,
    lines
  function next() {
    if (end) return
    titles?.hide()
    giant?.hide()
    i++
    if (i >= cuts.length) {
      end = true
      finish()
      return
    }
    active = null
    for (const key of sets.keys())
      if (!cuts.slice(i).some((id) => setFor(id) === key)) release(sets, key)
    n = cuts[i]
    sec = cue = 0
    // The first full-body shot is the musical entrance, even when the
    // player advances the news report one cut at a time.
    if (n === 5) props.score?.prepare('invasion')
    if (n === 7) props.score?.play('invasion')
    // The impact set has been released. Two full cuts remain before
    // the player can reach the launch switch.
    if (n === 11) props.score?.prepare('launch')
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
            ? ''
            : n >= 66 && n <= 72
              ? '翌朝　／　大川内山'
              : n >= 79
                ? '風鈴の鳴らない夏'
                : labels[name]
    label.hidden = !label.textContent
    lines = lineChanges[n] ? caption.split('／') : [caption]
    subtitle.textContent = lines[0]
    subtitle.hidden = !caption
    frame.firstElementChild.hidden = !caption
    frame.firstElementChild.style.opacity = '0'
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
      // Give the actor a beat before the line and leave their reaction
      // alone in the frame after it. Shots without dialogue stay clear.
      if (!subtitle.hidden) {
        const start = n === 63 ? 2.06 : n === 3 || n === 74 ? 0.54 : 0.21
        const end = n === 69 || n === 70 ? 0.39 : 0.63
        let pause = 1,
          line = 0
        if (lineChanges[n]) {
          for (const at of lineChanges[n]) {
            if (sec >= at) line++
            pause = Math.min(
              pause,
              Math.abs(sec - at) / (n === 62 ? 0.26 : 0.32),
            )
          }
          if (subtitle.textContent !== lines[line])
            subtitle.textContent = lines[line]
        }
        const opacity = Math.max(
          0,
          Math.min(
            1,
            (sec - start) / 0.21,
            ((n === 62 ? 8.91 : duration) - sec - end + 0.24) / 0.24,
            pause,
          ),
        )
        frame.firstElementChild.style.opacity = String(opacity)
      }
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
      const face = active.frame(n, sec, duration, dt)
      titles?.draw(n, sec, duration, active.camera, face)
      if (n === 7) giant?.draw(sec)
    },
    dispose() {
      end = true
      active = null
      releaseOpening(sets)
      frame.remove()
    },
  }
}
