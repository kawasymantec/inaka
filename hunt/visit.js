import { hunter, huntSite, tracks } from './site.js'
import { recordHunt } from './record.js'
import './visit.css'

// Leave a clear strip for people walking on the path past Shuichi.
const c = Math.cos(hunter.yaw),
  s = Math.sin(hunter.yaw)
export const hunterPlace = {
  x: hunter.x + c * 1.03,
  z: hunter.z - s * 1.03,
  yaw: hunter.yaw - Math.PI * 0.51,
}
export const huntEntrance = {
  ...hunter,
  x: hunter.x + s * 1.62,
  z: hunter.z + c * 1.62,
  yaw: hunter.yaw - 0.42,
}
const path = [hunter, ...tracks, huntSite]
export const isHuntPin = (p) => path.includes(p)
export const huntGoal = (p) =>
  p === hunter
    ? '修一さんに話しかける'
    : p === huntSite
      ? '見晴台で修一さんと合流する'
      : p.name + 'を調べる　' + (tracks.indexOf(p) + 1) + ' / 3'

const notes = [
  'ぬかるみに、先が二つに割れたひづめ。まだ縁に水がしみ出している。橙の目印をたどって、西へ。',
  '草の根までえぐられ、土の中から出た小石が転がっている。少し先の木にも、同じ色の土がついている。',
  '幹の低いところに乾きかけた泥と硬い毛。修一さんの言った通りだ。この先は見晴台から様子を見よう。',
]
// Cobalt petals painted inside a small white porcelain dish.
const cherry =
  '<span aria-hidden="true"><svg viewBox="-24 -24 48 48" fill="currentColor">' +
  [0, 72, 144, 216, 288]
    .map(
      (turn) =>
        '<path transform="rotate(' +
        turn +
        ')" d="M0 -4 Q-12 -14 -3 -20 L0 -17 L3 -20 Q12 -14 0 -4"/><circle transform="rotate(' +
        turn +
        ')" cx="2.6" cy="-4.5" r="1.3"/>',
    )
    .join('') +
  '<circle r="2.3"/></svg></span>'

const outcomes = {
  hit: '畑を守った',
  miss: '藪へ逃げた',
  timeout: '森に帰った',
  escaped: '気づかれた',
}
const tips = {
  miss: '望遠で姿を確かめたら、動きが止まるまで待とう。集中を長押しすると照準の揺れが収まる。',
  timeout:
    '鳥が飛び立ったほうに注目しよう。見失ったら広角に戻し、林を見渡してみよう。',
  escaped:
    '風が奥へ吹くときは、こちらの気配に敏感になる。急に視点を動かさず、警戒が下がるまで待とう。',
}

export function huntVisit({
  save,
  meet,
  chat,
  guide,
  dialogue,
  panel,
  close,
  start,
  checkpoint,
  examine,
  speak,
}) {
  const log = save.tale.hunt
  const next = () => path[log.stage]
  function intro() {
    const midway = log.stage > 0 && log.stage < 4
    const words =
      log.stage === 4
        ? '山道の先の見晴台は覚えとるね。今日も畑の様子を見に行くばい。'
        : midway
          ? 'こないだの続きたい。まだ橙の目印が残っとるけん、一緒に見に行かんね。'
          : 'ハルさん、下の畑にイノシシが出よると。橙の目印が三つあるけん、跡を見てきてくれんね。おいは先に西の見晴台で待っとるばい。'
    dialogue(words, [
      [
        midway
          ? '続きから調べる'
          : log.stage === 4
            ? '見晴台へ向かう'
            : '跡を追う',
        () => {
          if (!log.stage) {
            log.stage = 1
            checkpoint()
          }
          guide(next())
        },
      ],
      ['立ち話', chat],
      ['またあとで', close],
    ])
  }
  function note(i) {
    const current = log.stage === i + 1
    panel(
      'hunt-note',
      tracks[i].name,
      '<div class="hv-name">西の山道　・　痕跡 ' +
        (i + 1) +
        ' / 3</div><p>' +
        notes[i] +
        '</p>',
      [
        [
          current
            ? i === 2
              ? '見晴台へ向かう'
              : '次の跡を探す'
            : '続きへ向かう',
          () => {
            if (current) {
              log.stage++
              checkpoint()
            }
            guide(next())
          },
        ],
        ['いったん戻る', close],
      ],
    )
    examine(i)
  }
  function redirect() {
    panel(
      'hunt-note',
      '橙の目印',
      '<div class="hv-name">西の山道</div><p>' +
        (log.stage
          ? '手前の跡を見落としたようだ。次の目印は「' + next().name + '」。'
          : '山へ入る前に、道の入口で猟師の修一さんに話を聞こう。') +
        '</p>',
      [
        ['目印をつける', () => guide(next())],
        ['あとで', close],
      ],
    )
  }
  function station() {
    const lesson =
      'ハルさん、こっちこっち。おいが構えるけん、隣で一緒に見とって。鳥が飛んだら、そっちの藪ばよく見るとよ。'
    panel(
      'hunt-note',
      '西の見晴台',
      '<div class="hv-name">猟師の修一の視点　・　28秒　1発</div><p>「' +
        lesson +
        '」</p>' +
        '<div class="hv-method"><b>視点</b><span>なぞる・タップ　／　矢印キー</span><b>望遠</b><span>切り替え　／　Z</span><b>集中</b><span>長押し　／　Shift</span><b>撃つ</b><span>望遠時のみ　／　Space</span></div>' +
        '<small>' +
        (log.rewarded
          ? '最高記録　' + log.best + ' 点'
          : '本番で初めて成功すると「山桜」の文様が手に入り、里で猟銃を使えるようになる。') +
        '</small>',
      [
        ['本番に挑む', () => start(false)],
        ['練習する', () => start(true)],
        ['山道に戻る', () => guide(null)],
      ],
    )
    speak(lesson)
  }
  function breakdown(p) {
    if (!p) return ''
    const part = (name, n) =>
      '<span>' + name + ' <b>' + (n ? '+' + n : '―') + '</b></span>'
    return (
      '<div class="hv-points">' +
      part('命中', p.hit) +
      part('集中', p.focus) +
      part('静止を待つ', p.still) +
      part('低警戒', p.quiet) +
      '</div>'
    )
  }
  function result(round) {
    const fresh = recordHunt(save, round)
    if (round.success && !round.practice) checkpoint()
    const words = fresh
      ? '畑を守ってくれたお礼たい。昔、うちの窯で絵を入れたとよ。春になると、この斜面はこの花でいっぱいになる。'
      : round.success
        ? round.practice
          ? '修一さんの合図で藪を見つめる。次は本番で、二人で畑を守ろう。'
          : '山あいに静けさが戻った。修一さんが、ほっとひと息ついている。'
        : tips[round.reason]
    panel(
      'hunt-note',
      round.success && round.practice ? '練習成功' : outcomes[round.reason],
      '<div class="hv-name">' +
        (round.practice ? '練習' : '本番') +
        '　・　西の見晴台</div>' +
        (fresh
          ? '<div class="hv-award">' +
            cherry +
            '染付の文様　山桜</div><p>猟銃を入手しました。徒歩のときは、メニューの「猟銃」か H キーで持ち替えます。画面の中央に撃てます。「構える」で一人称に切り替わります。人里で発砲すると駐在さんに追われます。</p>'
          : '') +
        '<p>' +
        words +
        '</p>' +
        breakdown(round.points) +
        '<div class="hv-score"><b>' +
        round.score +
        ' <small>/ 300 点</small></b><span>本番の記録　' +
        log.best +
        ' 点</span></div>',
      round.success && !round.practice
        ? [
            ['山道に戻る', () => guide(null, fresh)],
            ['もう一度', () => start(false)],
          ]
        : [
            [round.practice ? '本番に挑む' : 'もう一度', () => start(false)],
            ['練習する', () => start(true)],
            ['山道に戻る', () => guide(null)],
          ],
    )
    if (fresh) speak(words)
  }
  function offer(p) {
    if (Math.abs(p.x - hunter.x) > 47 || Math.abs(p.z - hunter.z) > 19) return
    if (meet()) return ['修一と山道の見回り', intro]
    const which = path.findIndex(
      (q, i) =>
        i > 0 &&
        Math.hypot(p.x - q.x, p.z - q.z) < (q === huntSite ? 2.69 : 2.57),
    )
    if (which < 0) return
    if (log.stage < which) return ['橙の目印を見る', redirect]
    if (which === 4) return ['見晴台に上る', station]
    return [path[which].name + 'を調べる', () => note(which - 1)]
  }
  return { offer, result }
}
