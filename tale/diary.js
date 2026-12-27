import { bellInk } from './bellPorcelain.js'
import { patterns, routes, ready, isYoung } from './chronicle.js'
import './diary.css'

export const legends = {
  楓: [
    '東へ',
    '銀杏の下の版木',
    '木陰の版木を和紙に写すと、岳神社の絵馬の並べ方が分かる。',
  ],
  千鳥: [
    '南へ',
    '滝の三つの音',
    '二段滝の浅瀬で、石を投げて白磁を鳴らす。音の順番は毎回違う。',
  ],
  蓮: [
    '北へ',
    '水番のからくり',
    '梨畑で水番の話を聞き、北の納屋で三枚の田に水を分ける。',
  ],
  山桜: [
    '西へ',
    '修一と西の山へ',
    '猟師と足跡を追う。狩猟は任意。ほかの三つの絵でも祭りに進める。',
  ],
}

export const tales = {
  hearth: [
    '人情',
    '手のひらの窯',
    '震える清さんの手に、湊がそっと筆をのせた。三人で一つの風鈴を描く。',
  ],
  night: [
    '怪談',
    'ひと足おくれ',
    '藩窯公園の東屋で、私の名を呼ぶ声がした。振り向くと、足元には濡れた跡。',
  ],
  time: [
    'ＳＦ',
    '十年ぶんの夕涼み',
    '広場の試作風鈴が、ひとりでに鳴る。古い染付の裏に「丙午　ハル」の文字。',
  ],
}

const acquired = {
  楓: '六枚の絵の端に、小さな赤い楓が隠れていた。湊はすぐに気付くやろか。',
  千鳥: '水しぶきが上がるたびに、飛び立つような千鳥。三つの音を覚えて帰ろう。',
  蓮: '泥にまみれた磁片を、水口で洗った。真っ白な肌に、青い蓮が咲いた。',
  山桜: '山の仕事の礼に修一さんがくれた。春の山を覚えとるような、小さな花びら。',
}

// The same artwork is used in the ledger, the workshop and the model at the gate.
function swatch(canvas, name, gold) {
  const strip = document.createElement('canvas')
  strip.width = 1200
  strip.height = 400
  bellInk(strip.getContext('2d'), name, gold)
  const c = canvas.getContext('2d')
  c.drawImage(strip, 226, 42, 348, 348, 0, 0, 200, 200)
}
const tile = (name, small = '') =>
  '<canvas width="200" height="200" data-ink="' +
  name +
  '" aria-hidden="true"></canvas><span><b>' +
  name +
  '</b><small>' +
  small +
  '</small></span>'
const hook = (section, fn) => {
  const parent = document.querySelector('#panel .' + section)
  for (const b of parent.querySelectorAll('button'))
    b.onclick = () => fn(b.dataset.id)
}
const row = (id, content, extra = '') =>
  '<button data-id="' + id + '" class="' + extra + '">' + content + '</button>'
const heading = (top, title) =>
  '<small class="diary-kicker">' +
  top +
  '</small>' +
  title +
  '<i aria-hidden="true">夏<br>印</i>'
const slip = (text) => '<div class="diary-entry">' + text + '</div>'
const recaps = {
  hearth:
    '湊は筆を持ち、清さんが手の下で風鈴を回した。揺れる線が、ちゃんと風に見えた。',
  night:
    '濡れた草履のあとが、私の足の下で消えた。あの人はまだ、東屋で私を待っているのかもしれない。',
  time: '十年先の私の声を聴いた。十七歳の私も、フミも、やっと一緒にあの夏を出られた。',
}

export function makeDiary({
  save,
  panel,
  close,
  target,
  follow,
  startOver,
  change,
  startRoute,
  distance,
  opening,
}) {
  const s = save.tale
  function page(label, title, body, actions) {
    panel('story-book', heading(label, title), body, actions)
    const gold = s.route
      ? s.selectedGold
      : save.step === 6 && s.display
        ? s.gold
        : s.motifs.length === 4
    for (const c of document.querySelectorAll('#panel canvas[data-ink]'))
      swatch(c, c.dataset.ink, gold)
  }
  function notes(message = '') {
    const complete = save.step === 6
    const count = s.motifs.length
    const available = count >= 3
    const onRoute = !!s.route
    const canDesign = save.step === 5 && !onRoute && !s.legacy && available
    const fourth =
      canDesign && count === 3 && s.focus && !s.motifs.includes(s.focus)
    const label = complete
      ? '風鈴まつりの夜'
      : save.step < 5
        ? '黄色い短冊'
        : onRoute
          ? tales[s.route][1]
          : '四つの文様'
    let entry = message
    if (!entry) {
      if (complete)
        entry = s.endings.length
          ? '広場の門に「' +
            s.display +
            '」の風鈴。ほかの夜のことも、ここに書き残しておこう。'
          : '祭りの支度は終わった。清さんのところに戻れば、まだ知らない里の話を聞けそうだ。'
      else if (save.step < 5) entry = opening()
      else if (s.legacy)
        entry =
          '広場の千夏に風鈴を渡せる。清さんの古い見本帳から、別の話をたどることもできる。'
      else if (onRoute)
        entry = ready(s)
          ? '清さんと湊の風鈴ができた。広場の千夏に会いに行こう。'
          : target().note
      else if (fourth)
        entry =
          '四つ目の「' +
          s.focus +
          '」も写せば、清さんが風鈴に金を差してくれる。今の三つで図案を決めてもいい。'
      else
        entry =
          count === 4
            ? '四つ揃った。最後に、清さんが金を差してくれるそうだ。'
            : available
              ? '三つ揃った。登り窯で清さんと図案を決めよう。四つ目もあれば、金を差せる。'
              : '清さんの古い見本帳。里に散った絵を三つ集めて、湊の初めての風鈴に、どれか一つ写そう。'
    }
    const head = slip(entry)
    let list = ''
    if (save.step >= 5) {
      list =
        '<div class="diary-line"><span>文様の見本</span><b>' +
        count +
        ' / 4</b></div><div class="diary-motifs">' +
        patterns
          .map((name) => {
            const has = s.motifs.includes(name)
            return row(
              name,
              tile(
                name,
                has ? '写し済' : name === s.focus ? '案内中' : legends[name][0],
              ),
              has ? 'acquired' : name === s.focus ? 'following' : '',
            )
          })
          .join('') +
        '</div>'
      if (complete || s.endings.length)
        list +=
          '<div class="diary-line"><span>祭りの結末</span><b>' +
          s.endings.length +
          ' / 3</b></div><div class="diary-memory">' +
          routes
            .map((r) =>
              s.endings.includes(r)
                ? row(r, tales[r][1])
                : '<span>' + tales[r][0] + '　未読</span>',
            )
            .join('') +
          '</div>'
    }
    const actions = []
    if (complete) actions.push(['別の夜を始める', replay])
    else if (fourth || !canDesign)
      actions.push([
        fourth || onRoute || s.legacy ? '続きを案内する' : '次の場所を案内',
        () => follow(null),
      ])
    if (canDesign) actions.push(['清さんのもとへ', () => follow('')])
    actions.push(['閉じる', close])
    if (onRoute) actions.push(['分かれ道に戻る', () => confirmChange()])
    if (save.step === 5 && !onRoute && s.legacy)
      actions.push(['見本帳を開く', () => follow('')])
    if (s.route === 'time' && s.stage > 0)
      actions.push(['丙午の記録', () => memory()])
    const showGuide = save.step === 5 && (!s.legacy || onRoute)
    const guide = showGuide
      ? '<div class="diary-marker">◆　' +
        target().name +
        '　' +
        Math.round(distance(target())) +
        ' m</div>'
      : ''
    page('ハルの物語手帳　　令和八年・夏', label, head + list + guide, actions)
    if (save.step >= 5) hook('diary-motifs', detail)
    if (complete || s.endings.length)
      hook('diary-memory', (r) =>
        page('祭りの結末　・　' + tales[r][0], tales[r][1], slip(recaps[r]), [
          ['手帳に戻る', () => notes()],
          ['閉じる', close],
        ]),
      )
  }
  function memory() {
    const later = s.stage >= 4
    page(
      '昭和四十一年　・　令和八年',
      '六十年ぶりの夏',
      slip(
        '十の干と十二の支が、同じ組になって戻るまで六十年。昭和四十一年も、今年も丙午。あの夏、十七歳の私とフミが描いた一対の梅。',
      ) +
        slip(
          later
            ? '二〇三六年の湊が復元したのは、舌が残っていた私の音だけ。フミの舌を外した理由、ちゃんと話せた。あとは左の私、右のフミの順で。'
            : '鏡の中の私は、高校二年の夏服を着ている。どうして私だけやろう。あの子の方の風鈴、最後に鳴らしたのは……。',
        ),
      [
        ['手帳に戻る', () => notes()],
        ['閉じる', close],
      ],
    )
  }
  function detail(name) {
    const [where, title, clue] = legends[name],
      has = s.motifs.includes(name)
    const go = !has && !s.route && save.step === 5
    const site = target(name)
    const info = has ? acquired[name] : clue
    page(
      '文様の見本　・　' + where,
      title,
      '<div class="diary-detail">' +
        tile(name, has ? '写し済' : '未発見') +
        '</div>' +
        slip(info) +
        (go
          ? '<div class="diary-marker">◆　' +
            site.name +
            '　' +
            Math.round(distance(site)) +
            ' m</div>'
          : ''),
      [
        ...(go ? [['ここへ行く', () => follow(name)]] : []),
        ['手帳に戻る', () => notes()],
        ['閉じる', close],
      ],
    )
  }
  function replay() {
    page(
      '祭りの結末　・　読み返し',
      '別の夏の夜へ',
      slip(
        '最後の風鈴を飾る前に戻ります。所持金、器、文様、結末の記録はそのまま。祭りの謝礼は初回だけです。',
      ),
      [
        ['続きを遊ぶ', startOver],
        ['やめる', () => notes()],
      ],
    )
  }
  function confirmChange() {
    page(
      '物語の分かれ道',
      '登り窯へ戻りますか',
      slip(
        '選んだ夜の途中経過を消して、図案を選ぶところからやり直します。文様と見た結末は残ります。' +
          (s.route === 'time' && isYoung(s) !== s.freeYoung
            ? s.freeYoung
              ? 'ハルも十七歳の姿に戻ります。'
              : 'ハルも七十七歳の姿に戻ります。'
            : ''),
      ),
      [
        ['手帳に戻る', () => notes()],
        ['分かれ道に戻る', change],
      ],
    )
  }
  function design() {
    page(
      '登り窯　・　清と湊',
      '最後の風鈴',
      slip(
        '「どれにしよっか。ばあちゃんの好きな絵、選んでよ」' +
          (s.motifs.length === 4
            ? '　清さんが金彩の小瓶を棚から下ろした。'
            : ''),
      ) +
        '<div class="diary-motifs paint-choice">' +
        patterns
          .filter((name) => s.motifs.includes(name))
          .map((name) => row(name, tile(name, 'この絵にする'), 'acquired'))
          .join('') +
        '</div>',
      [['もう少し考える', close]],
    )
    hook('diary-motifs', choose)
  }
  function choose(name) {
    page(
      '「' + name + '」の絵付け　・　物語の分かれ道',
      '夏の夜を選ぶ',
      '<div class="diary-path">' +
        routes
          .map((route) => {
            const [type, title, summary] = tales[route]
            return row(
              route,
              '<small>' +
                type +
                '</small><b>' +
                title +
                (s.endings.includes(route) ? '　✓' : '') +
                '</b><span>' +
                summary +
                '</span>',
            )
          })
          .join('') +
        '</div>',
      [
        ['図案に戻る', design],
        ['あとで', close],
      ],
    )
    hook('diary-path', (r) => startRoute(r, name))
  }
  return { notes, design }
}
