// Illustrated interludes. Times are in seconds. The last frames include a separate end title.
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
  66: [3, '字幕「翌朝」'],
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
const audio = {
  1: 'click',
  2: 'bell',
  4: 'lock',
  5: 'hiss',
  6: 'smash',
  7: 'step',
  8: 'smash',
  9: 'hiss',
  11: 'engine',
  13: 'click',
  31: 'click',
  33: 'lock',
  34: 'bell',
  35: 'engine',
  36: 'lock',
  62: 'laser',
  63: 'smash',
  64: 'lock',
  65: 'hiss',
  66: 'bell',
  68: 'bell',
  72: 'bell',
  73: 'smash',
  74: 'lock',
  75: 'engine',
  76: 'engine',
  77: 'laser',
  78: 'hiss',
  79: 'smash',
  80: 'step',
  81: 'click',
  83: 'bell',
}
const plate = (n) => String(Math.ceil(n / 6)).padStart(2, '0')
const source = (n) => './hakuji/' + plate(n) + '.jpg'
const labels = {
  news: '夕方のニュース',
  sit: 'ハルの家',
  team: '対怪獣特別防衛隊',
  win: '決着',
  broken: '白磁一号　大破',
  timeout: '転送門　全開',
}
export function createReel({ host, name, sfx, finish }) {
  const cuts = reels[name]
  const frame = document.createElement('div')
  frame.className = 'hj-reel'
  frame.innerHTML =
    '<div class="hj-mat"><img draggable="false" alt=""></div><div class="hj-sub"><small></small><p aria-live="polite"></p></div>'
  host.append(frame)
  const image = frame.querySelector('img'),
    label = frame.querySelector('small'),
    subtitle = frame.querySelector('p')
  const preload = new Image()
  let i = -1,
    n,
    sec = 0,
    end = false,
    duration = 0,
    wait = 0
  function next() {
    if (end) return
    i++
    if (i >= cuts.length) {
      end = true
      finish()
      return
    }
    n = cuts[i]
    sec = wait = 0
    const sheet = plate(n),
      k = (n - 1) % 6
    const y = ({ 1: [7, 378, 765], 2: [10, 385, 768], 12: [7, 387, 773] }[
      Number(sheet)
    ] || [11, 392, 774])[Math.floor(k / 2)]
    if (image.dataset.sheet !== sheet) {
      image.dataset.sheet = sheet
      image.src = source(n)
      if (i + 6 < cuts.length) preload.src = source(cuts[i + 6])
    }
    image.style.left = (-(k % 2 ? 700 : 13) / 660) * 100 + '%'
    image.style.top = (-y / 360) * 100 + '%'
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
    subtitle.textContent = caption
    subtitle.hidden = !caption
    if (audio[n]) sfx(audio[n])
  }
  next()
  return {
    next,
    update(dt) {
      if (!image.complete && (wait += dt) < 1.5) return
      sec += dt
      if (sec >= duration) next()
    },
    dispose: () => frame.remove(),
  }
}
