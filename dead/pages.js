import { icon, bellMark, windTitle } from './signs.js'
import {
  gear,
  guns,
  toss,
  titles,
  records,
  clues,
  saved,
  clock,
  itemName,
  dist,
  dawn,
  roundFor,
  nightStory,
  finale,
  villagers,
  solved,
  vehicles,
  purgeSites,
} from './records.js'
import { loadNight, journal, journey, contains } from './ledger.js'
import { barrierAt, peopleAt, displaySites, evidence } from './places.js'
import * as audio from '../sound.js'
import { nextPicture, pictureName } from '../quality.js'
const { ceil, floor, max } = Math
const btn = (act, label, style = '', locked = false) =>
  `<button class="${style}" data-ui="${act}" ${locked ? 'disabled' : ''}>${label}</button>`
const main = (a, label, lock = false) =>
  btn(a, label + icon('next'), 'dn-primary', lock)
const mute = () =>
  btn(
    'mute',
    icon(audio.muted ? 'muted' : 'sound') + (audio.muted ? '消音中' : '音あり'),
    'dn-sound',
  )
const name = (id) => villagers.find((q) => q[0] === id)?.[1]
const checkpoint = (s) =>
  nightStory(s)
    ? clock(s.minute)
    : s.mode === 'purge'
      ? s.cleared.length + ' / 5 地区'
      : '第' + (s.activeWave ? s.wave : s.wave + 1) + '波'
const progress = (s) =>
  titles[s.mode][0] +
  '　' +
  checkpoint(s) +
  (nightStory(s) ? '　救助 ' + s.rescued.length + ' / 7' : '') +
  '　撃退 ' +
  s.kills
const stamp = (t) => `<span class="dn-stamp">${t}</span>`
const item = (n, v) => `<span>${n}</span><b>${v}</b>`
const help = `<div class="dn-guide">
<p>左のスティックで移動。画面をスワイプして見回します。光る箱や救助者に近づくと、右下の操作が変わります。</p>
<h3>生き延びる</h3>
<p>朝５時半から６時の間に関所跡で救援車に乗車。地図で移動先を選ぶと、時間を使って近道もできます。追われている時は敵から離れてください。</p>
<p>噛まれて感染すると、時間とともに症状が進みます。道具袋で血清を使ってください。救助した人は手帳から避難させたり、同行させたりできます。</p>
<h3>音を使う</h3>
<p>走る、撃つ、警笛を鳴らすと敵が寄ってきます。石や風鈴を遠くへ投げて、群れを誘導。戸口に板を打ち付けると、中で待機できます。戸口の板に設けた隙間から銃で応戦できます。板が破れると外の者が飛び込んできます。</p>
<h3>戦う</h3>
<p>攻撃の長押しで連続攻撃。画面下の装備をタップして持ち替えます。銃や投げ道具は「構え」で一人称。撃つときは画面中央、近接では正面の敵を狙います。</p>
<h3>地図の見方</h3><p>赤い点は敵、緑は仲間、青い四角は乗り物、黄は物資。窯元通りに軽トラと自転車、東の納屋にトラクター、関所跡の納屋にコンバインがあります。</p><div class="dn-data">
${[
  ['移動・視点', 'WASD ・ 矢印／ドラッグ'],
  ['走る・跳ぶ', 'Shift ・ Space'],
  ['調べる・乗降', 'E'],
  ['攻撃・警笛', 'Q 長押し'],
  ['構える・装填', 'X ／右クリック ・ R'],
  ['持ち替え・道具', 'C ／数字 ・ I'],
  ['点灯・手当・花火', 'F ・ H ・ G'],
  ['地図・手帳・戸口', 'M ・ J ・ B'],
  ['一時停止・戻る', 'Esc'],
]
  .map(([n, k]) => item(n, k))
  .join('')}
</div><small>フィクションです。土地の歴史や実在の人・窯元とは関係ありません。</small></div>`
const trajectories = [
  'M0 51 19 48 53 41 78 15 103 37 126 29 143 34 162 16 176 14 203 31 224 49 253 35 286 32 320 42',
  'M0 50 26 33 52 40 71 29 83 32 100 19 129 44 147 29 171 38 200 33 228 6 241 14 266 39 290 35 320 46',
  'M0 46 34 40 53 31 80 38 115 17 143 38 160 31 188 21 209 36 229 24 251 33 269 14 289 28 320 40',
]
function drawing(k) {
  return `<svg viewBox="0 0 320 71" class="dn-ridge"><path d="${trajectories[k]}"/><path d="M0 61h320M0 66h320"/></svg>`
}
export function panels(g, sheet, open, close, back) {
  const { s, p, sites } = g
  let options = { pressure: 1, rate: 0.5, infection: true },
    pageScroll = 0
  function build(kind, data) {
    let title,
      tag,
      body = '',
      bar = '',
      after,
      leave = true
    const current = loadNight(),
      j = journal(),
      under = s.zone === 'kiln'
    const field = nightStory(s)
    const page = (name, kicker, contents, buttons = '') => {
      title = name
      tag = kicker
      body = contents
      bar = buttons
    }
    if (kind === 'title') {
      return {
        html: `<div class="dn-entry"><div class="dn-trace"></div>${bellMark}${windTitle}
      <div class="dn-title-actions">
      ${current ? main('continue', '続きから　' + (nightStory(current) ? '' : titles[current.mode][0] + '　') + checkpoint(current)) : ''}
      ${current ? btn('new:story', 'はじめから') : main('new:story', '夜を始める')}
      <div class="dn-two">${btn('open:modes', '遊び方を選ぶ')}${btn('open:guide', '操作説明')}</div>
      <div class="dn-minor">${mute()}${btn('open:scores', '記録')}${btn('exit', '本編に戻る')}</div>
      </div></div>`,
      }
    }
    if (kind === 'modes') {
      page(
        '遊び方を選ぶ',
        '大川内山　／　特別篇',
        Object.entries(titles)
          .map(([k, [title, desc]], i) => {
            const locked = i > 0 && !j.unlocked
            return btn(
              'new:' + k,
              `<b>${title}</b><span>${desc}</span>${locked ? '<small>一度生還すると解放</small>' : icon('next')}`,
              'dn-row',
              locked,
            )
          })
          .join(''),
      )
    }
    if (kind === 'scores') {
      page(
        '生還記録',
        '記録した結末　' + j.ends.length + ' / ' + Object.keys(finale).length,
        (Object.entries(j.best)
          .map(
            ([k, v]) =>
              `<h3>${titles[k][0]}</h3><p>撃退 ${v.kills}　${nightStory({ mode: k }) ? '救助 ' + v.rescued : k === 'purge' ? '地区 ' + v.wave : '第' + v.wave + '波'}　生存 ${floor(v.time / 60)}分 ${v.time % 60}秒</p>`,
          )
          .join('') || '<p>記録はまだありません。</p>') +
          '<h3>これまでの結末</h3>' +
          Object.entries(finale)
            .map(
              ([id, v]) =>
                `<span class="dn-tag">${j.ends.includes(id) ? v[0] : '未発見'}</span>`,
            )
            .join(''),
      )
    }
    if (kind === 'custom') {
      const button = (label, key, v) =>
        btn(
          'option:' + key,
          `<b>${label}</b><span>${v}</span>${icon('next')}`,
          'dn-row',
        )
      page(
        'もうひとつの夜',
        '条件を選択',
        button(
          '敵の数',
          'pressure',
          options.pressure === 1
            ? '標準'
            : options.pressure > 1
              ? '多い'
              : '少ない',
        ) +
          button(
            '夜明けまで',
            'rate',
            options.rate === 0.5
              ? '22分'
              : options.rate === 1
                ? '11分'
                : '44分',
          ) +
          button('感染', 'infection', options.infection ? 'あり' : 'なし'),
        main('begin:custom', 'この条件で始める'),
      )
    }
    if (kind === 'guide')
      page(
        '操作と生存の手引き',
        '動き方　／　装備　／　救出',
        help,
        main('back', '戻る'),
      )
    if (kind === 'replace')
      page(
        '新しい夜を始める',
        '現在の記録',
        `<p>${current ? progress(current) : ''}</p><p>進行中の特別篇を新しい記録で上書きします。本編の記録は変わりません。</p>`,
        main('begin:' + data.mode, 'はじめから') + btn('back', '取り消す'),
      )
    if (kind === 'brief') {
      leave = false
      page(
        titles[s.mode][0],
        field ? '八月　／　午後六時三十分' : '特別ルール',
        `<p>${titles[s.mode][1]}</p>${field ? '<p>朝５時半、関所跡に救援車が来る。誰を救うかはハル次第。６時までに乗り込もう。地図の近道と、屋内での待機で時間を進められる。</p><p>まずは目の前の箱を調べよう。後ろにあるハルの家の玄関を入ると、散弾銃が見つかる。</p>' : ''}<div class="dn-data">${item('移動', '左スティック ／ WASD')}${item('攻撃', '長押し ／ Q')}${item('調べる', '右下 ／ E')}${item('地図を開く', '左の地図 ／ M')}</div><small>特別篇の進行はこの端末に自動保存されます。</small>`,
        main('close', '行動開始'),
      )
    }
    if (kind === 'pause') {
      const goal = g.campaign.goal()
      page(
        '一時停止',
        titles[s.mode][0] + '　／　' + checkpoint(s),
        `<p>${goal.join('　')}</p>
        <div class="dn-two">${btn('open:map', icon('map') + '地図')}${btn('open:bag', icon('bag') + '道具袋')}${btn('open:book', icon('book') + '手帳')}${btn('open:guide', '操作説明')}${mute()}${btn('quality', '画質　' + pictureName())}${btn('fps', g.fps.label())}</div>`,
        main('close', '続ける') +
          btn('save', '保存してタイトルへ') +
          btn('return', '保存して本編へ'),
      )
    }
    if (kind === 'leave')
      page(
        '保存できませんでした',
        '端末の保存容量を確認してください',
        '<p>このまま戻ると、前回の保存以降の記録が失われます。</p>',
        btn('back', '続ける') + btn('exit', '保存せず本編へ'),
      )
    if (kind === 'meet') {
      const [id, n, site, help, words, reward] = data.def
      const line =
        id === 'cop' && s.minute >= dawn
          ? '救援車はこっちです。早く乗って！'
          : words
      page(
        n + 'を救助',
        site + '　／　' + s.rescued.length + ' 人目',
        `<blockquote>「${line}」</blockquote><h3>${help}</h3><p>${reward}</p><small>救助後の仲間は手帳で指示を変えられます。</small>`,
        main('order:' + id + '-follow', '一緒に行く') +
          btn('order:' + id + '-evacuate', '関所跡へ避難させる'),
      )
    }
    if (kind === 'note') {
      const [label, from, text] = records[data.id]
      page(
        label,
        from +
          '　／　記録 ' +
          String(Object.keys(records).indexOf(data.id) + 1).padStart(2, '0'),
        `<div class="dn-letter">${data.id === 'map' ? drawing(1) : ''}${text}${stamp('秘窯')}</div>`,
        (solved(s) && !s.flags.map ? main('open:puzzle', '下絵を重ねる') : '') +
          btn('back', data.from ? '手帳に戻る' : '閉じる'),
      )
    }
    if (kind === 'puzzle') {
      page(
        '風鈴の下絵',
        '三本の線と、山のかたち',
        `<p>絵付けのときに写した山の線。どの景色と重なるだろう。</p><div class="dn-stencil">${drawing(1)}</div>${data.miss ? '<p class="dn-warning">峰の位置が違う。いちばん高い岩を目印に。</p>' : ''}${[0, 2, 1].map((i) => btn('match:' + i, ['北の林道', '木立の二段滝', '関所跡'][i] + drawing(i), 'dn-match')).join('')}`,
      )
    }
    if (kind === 'book') {
      const list = Object.entries(records).filter(
        ([id]) => s.flags[id] || clues.includes(id),
      )
      page(
        'ハルの手帳',
        checkpoint(s) +
          '　／　撃退 ' +
          s.kills +
          (field ? '　救助 ' + s.rescued.length + ' 人' : ''),
        `<p>${g.campaign.goal().join('　')}</p>
        ${solved(s) && !s.flags.map ? main('open:puzzle', '下絵を重ねる') : ''}
        ${
          field
            ? '<h3>里に残った人たち</h3>' +
              villagers
                .map(([id, n, place, help], i) => {
                  const partner = s.crew.find((a) => a.id === id),
                    ok = saved(s, id)
                  const order = {
                    help: '未救助',
                    evacuate: '避難中',
                    safe: '避難済み',
                    follow: '同行',
                    stay: '待機',
                  }[partner?.order || 'help']
                  return btn(
                    ok ? 'crew:' + id : 'map:' + peopleAt[i],
                    `<b>${n}　<small>${ok ? help : place}</small></b><i>${order}</i>${icon('next')}`,
                    'dn-crew',
                    under && !ok,
                  )
                })
                .join('') +
              '<h3>秘窯の記録</h3>' +
              list
                .map(([id, [title, town]]) =>
                  btn(
                    s.flags[id]
                      ? 'note:' + id
                      : 'map:' + (evidence[id] || 'steps'),
                    `<b>${s.flags[id] ? title : '未調査'}</b><i>${town}</i>${icon('next')}`,
                    'dn-crew',
                    !s.flags[id] && under,
                  ),
                )
                .join('')
            : ''
        }
        <h3>生存の手引き</h3>${btn('open:guide', '操作説明')}`,
        main('close', '戻る'),
      )
    }
    if (kind === 'crew') {
      const [id, n, , help, , effect] = villagers.find((a) => a[0] === data.id)
      page(
        n,
        help,
        `<p>${effect}</p><p>同行中は一緒に歩きます。避難先へ送った人も、救助人数に含まれます。</p>`,
        main('order:' + id + '-follow', '同行を頼む') +
          btn('order:' + id + '-stay', 'ここで待機') +
          btn('order:' + id + '-evacuate', '関所跡へ送る'),
      )
    }
    if (kind === 'trap') {
      leave = false
      page(
        '戸を叩く音',
        '戸の外　／　三度',
        '<blockquote>トン。　トン。　トン。</blockquote><p>人影が揺れる。声はしない。こちらから、合図を返すか。</p>',
        main('trap:reply', '二つ叩き返す') + btn('trap:hide', '息を潜める'),
      )
    }
    if (kind === 'answer')
      page(
        '石壁の向こう',
        '窯の奥　／　三度',
        '<p>石の奥から、もう一度だけ音がした。陶板の文字を思い出せ。</p>',
        main('reply:1', '一つ打つ') +
          btn('reply:2', '二つ打つ') +
          btn('reply:3', '三つ打つ'),
      )
    if (kind === 'kiln')
      page(
        '裏窯の入口',
        '木立の二段滝',
        '<p>水音の向こうに、細い通路がある。仲間には地上で待ってもらおう。中にも物資がある。</p><small>ここからも夜は進みます。窯守との戦闘中は地上に戻れません。</small>',
        main('enter', '滝の裏へ入る') + btn('back', 'まだ入らない'),
      )
    if (kind === 'shelter') {
      const b = barrierAt(s, g.inside)
      const rest = b && field && s.minute < dawn && !s.flags.broken
      page(
        '戸口を守る',
        clock(s.minute) + '　／　板材 ' + s.pack.wood + ' 枚',
        `<p>${b ? '残り強度 ' + ceil((100 * b.hp) / b.max) + '%。外の音を聞きながら待つ。板が破れると待機は中断される。' : '１枚で戸を塞げる。板を外すまで人も出入りできない。'}</p>${s.poison > 0 ? '<p class="dn-warning">待機中も感染は進みます。</p>' : ''}`,
        (rest
          ? main('rest:60', '１時間 待機') +
            btn(
              'rest:660',
              s.minute < dawn - 30 ? '05:00 まで待機' : '05:30 まで待機',
            )
          : '') +
          btn(
            'board',
            b ? '板を外して回収' : '戸に板を打つ',
            !rest ? 'dn-primary' : '',
            !b && !s.pack.wood,
          ) +
          btn('back', '戻る'),
      )
    }
    if (kind === 'map') {
      const list = displaySites(s, sites)
      const dest = list.find((v) => v.id === (data.id || s.target)) || list[0]
      const cost = journey(s, p, dest)
      const reason =
        cost.reason ||
        (barrierAt(s, g.inside)
          ? '戸口の板を外してから出発してください'
          : s.time < s.cooldowns.leave
            ? '足音が遠ざかるまで待とう　あと ' +
              Math.ceil(s.cooldowns.leave - s.time) +
              '秒'
            : !g.canTravel()
              ? '近くの敵を倒すか、群れから離れよう'
              : '')
      const person = s.crew.find(
        (a) => a.site === dest.id && a.order === 'help',
      )
      const values =
        (field ? cost.minutes + '分' : '') +
        (cost.fuel ? ' ・ 燃料 ' + cost.fuel : '')
      const transit =
        (field && !under) || s.mode === 'purge' || s.mode === 'endless'
      const selected = dest.id
      const moveLabel = transit
        ? btn(
            'travel:' + selected,
            '近道を使う　' + values,
            'dn-primary',
            !!reason,
          )
        : ''
      const seen = (k) => s.visited.includes(k) || s.flags[k]
      const target = (v) =>
        s.crew.find((a) => a.site === v.id && a.order === 'help')
      page(
        '里の地図',
        clock(s.minute) +
          '　／　' +
          (under ? '裏窯' : g.region === 'valley' ? '全域' : '集落'),
        `
      <div class="dn-chart"><div class="dn-map-left"><canvas width="620" height="614" aria-label="探索地図"></canvas>
      ${under ? '' : btn('region:' + selected, g.region === 'valley' ? '集落を拡大' : '全域を表示', 'dn-scale')}</div>
      <div class="dn-map-rows">${list.map((v) => btn('pin:' + v.id, `<b>${v.name}</b><em>${target(v) ? name(target(v).id) : s.cleared.includes(v.id) ? '制圧' : s.mode === 'purge' && purgeSites.includes(v.id) ? '標的' : seen(v.id) ? '済' : ''}</em><small>${ceil(dist(v, p))} m</small>`, v === dest ? 'selected' : '')).join('')}</div></div>
      <div class="dn-map-caption"><b>${dest.name}　${ceil(dist(p, dest))} m</b> ${person ? '救助　' + name(person.id) : ''}<p>${s.mode === 'purge' && purgeSites.includes(dest.id) ? (s.cleared.includes(dest.id) ? '制圧済み' : '制圧対象　近づくと群れが襲ってくる。') : field ? dest.hint || '窯の中は歩いて探索する。' : '黄色い印の物資を探そう。'}</p>
      ${reason && transit ? '<small>' + reason + '</small>' : ''}</div>`,
        btn('mark:' + selected, '目標にする') + moveLabel,
      )
      after = () => {
        const c = sheet.querySelector('canvas')
        g.map.paint(c, true, selected)
        const rows = c.parentElement.nextElementSibling,
          chosen = rows.querySelector('.selected')
        rows.scrollTop = pageScroll
        if (
          chosen &&
          (chosen.offsetTop - rows.offsetTop < pageScroll ||
            chosen.offsetTop - rows.offsetTop >
              pageScroll + rows.clientHeight - 29)
        )
          rows.scrollTop = chosen.offsetTop - rows.offsetTop - 23
        c.addEventListener('click', (e) => {
          const id = g.map.pick(e, c)
          if (id) {
            pageScroll = rows.scrollTop
            open('map', { id })
          }
        })
      }
    }
    if (kind === 'bag') {
      const list = Object.keys(gear).filter((k) => k in s.wear || s.pack[k] > 0)
      const seats = s.cars.filter(
        (v) => !under && dist(p, v) < 4 && v.hp < vehicles[v.id][3],
      )
      const repairable = list.filter(
        (k) => !guns.includes(k) && !toss.includes(k) && gear[k][4] > s.wear[k],
      )
      const currentK = data.id || s.weapon
      const use = (k, t, lock = false) =>
        btn(
          'use:' + k,
          itemName(k) + '　 ' + s.pack[k] + '<small>' + t + '</small>',
          '',
          lock || !s.pack[k],
        )
      const materialKeys = ['rounds', 'shells', 'wood', 'fuel']
      page(
        '道具袋',
        '体力 ' + ceil(s.hp) + '　／　感染 ' + ceil(s.poison) + ' %',
        `
        <div class="dn-two dn-meds">${use('kit', '手当', s.hp >= 100)}${use('serum', '感染を治療', !s.poison)}${use('torch', '電池交換', s.light > 99)}${use('cracker', '群れを誘う', !!g.inside || under)}</div>
        <h3>持ち替え　<span>${itemName(s.weapon)}</span></h3>
        <div class="dn-equipment">${list.map((k) => btn('select:' + k, `<b>${itemName(k)}</b><em>${toss.includes(k) ? '×' + s.pack[k] : guns.includes(k) ? s.wear[k] + ' / ' + s.pack[roundFor(k)] : k === 'hands' ? '∞' : k === 'saw' ? floor(s.pack.fuel) + ' L' : s.wear[k] + ' / ' + gear[k][4]}</em>`, k === currentK ? 'selected' : '')).join('')}</div>
        <p><b>${itemName(currentK)}</b>　${gear[currentK][6]}</p>
        <div class="dn-data dn-inventory">${materialKeys.map((k) => item(itemName(k), floor(s.pack[k]))).join('')}</div>
        ${seats.map((v) => btn('fix:' + v.id, vehicles[v.id][0] + 'を修理　板材２枚', '', s.pack.wood < 2)).join('')}
        ${repairable.includes(currentK) ? btn('fix:' + currentK, '道具を修理　板材１枚', '', !s.pack.wood) : ''}
        ${g.inside && g.canBoard(g.inside) ? btn('open:shelter', '戸口を調べる') : ''}`,
        main(
          'equip:' + currentK,
          '装備して戻る',
          !!s.riding || !contains(s, currentK),
        ) + btn('close', '戻る'),
      )
    }
    if (kind === 'end') {
      leave = false
      const [h, desc] = finale[data.outcome]
      page(
        h,
        '結末　／　' + titles[s.mode][0],
        `<p>${desc}</p><div class="dn-data">${field ? item('時刻', clock(s.minute)) : s.mode === 'purge' ? item('制圧', s.cleared.length + ' / 5 地区') : item('到達', s.wave + ' 波')}${item('生存', floor(s.time / 60) + '分 ' + floor(s.time % 60) + '秒')}${item(field ? '味方を含む撃退' : '撃退', s.kills + ' 体')}${item('頭部へのとどめ', s.headshots + ' 体')}${field ? item('救助', s.rescued.length + ' 人') + item('記録', s.read.length + ' 件') : ''}</div>
        ${j.unlocked ? '<small>タイトルの「遊び方を選ぶ」から追加ルールで遊べます。</small>' : ''}`,
        main('again', 'もう一度遊ぶ') +
          btn('title', 'タイトルへ') +
          btn('exit', '本編に戻る'),
      )
    }
    const html = `<section role="dialog" aria-modal="true" aria-label="${title}"><header><div><small>${tag}</small><h2>${title}</h2></div>${leave ? btn('back', icon('close') + '<span>閉じる</span>', 'dn-x') : ''}</header>
      <article>${body}</article>${bar ? '<footer>' + bar + '</footer>' : ''}</section>`
    return { html, after }
  }
  function act(k, arg, view, data) {
    switch (k) {
      case 'exit':
        return g.exit()
      case 'close':
        return close()
      case 'open':
        return open(arg, { from: view })
      case 'mute':
        audio.toggle()
        return open(view, data)
      case 'fps':
        g.fps.toggle()
        return open(view, data)
      case 'quality':
        nextPicture()
        return open(view, data)
      case 'save':
      case 'return':
        if (!g.save()) return open('leave', { from: view })
        return k === 'save' ? g.start('title') : g.exit()
      case 'title':
        return g.start('title')
      case 'continue':
        return g.start('continue')
      case 'new':
        if (arg === 'custom') return open('custom')
        if (loadNight()) return open('replace', { mode: arg })
        return g.start(arg)
      case 'begin':
        if (view === 'custom' && loadNight())
          return open('replace', { mode: 'custom' })
        return g.start(arg, options)
      case 'again':
        return g.start(
          s.mode,
          { pressure: s.pressure, rate: s.rate, infection: s.infection },
          true,
        )
      case 'option': {
        const list = {
          infection: [true, false],
          rate: [0.5, 1, 0.25],
          pressure: [1, 1.65, 0.55],
        }[arg]
        options[arg] = list[(list.indexOf(options[arg]) + 1) % list.length]
        return open('custom')
      }
      case 'use': {
        const ok = arg === 'cracker' ? g.divert() : g.campaign.useKit(arg)
        if (ok) close()
        return
      }
      case 'map':
      case 'pin': {
        pageScroll = sheet.querySelector('.dn-map-rows')?.scrollTop || 0
        const q = sites[arg]
        if (
          q &&
          !q.below &&
          (Math.abs(q.x - 83) > 210 || Math.abs(q.z - 81) > 213)
        )
          g.region = 'valley'
        return open('map', { id: arg })
      }
      case 'region':
        g.region = g.region === 'local' ? 'valley' : 'local'
        return open('map', { id: arg })
      case 'mark':
        s.target = arg
        close()
        g.notice(sites[arg].name + 'を目標にした')
        return
      case 'travel':
        return g.campaign.travel(arg)
      case 'select':
        return open('bag', { id: arg })
      case 'equip':
        if (g.combat.equip(arg)) close()
        return
      case 'fix': {
        if (vehicles[arg]) {
          if (s.pack.wood < 2) return
          s.cars.find((v) => v.id === arg).hp = vehicles[arg][3]
          s.pack.wood -= 2
        } else {
          if (!s.pack.wood) return
          s.wear[arg] = gear[arg][4]
          s.pack.wood--
        }
        g.sound.play('stone')
        return open('bag', { id: vehicles[arg] ? s.weapon : arg })
      }
      case 'enter':
        return g.campaign.goBelow()
      case 'trap':
        return g.campaign.chooseTrap(arg === 'reply')
      case 'reply': {
        close()
        if (arg === '2') return g.campaign.answer()
        for (let i = 0; i < +arg; i++) g.sound.play('stone', 1, 0, 1, i * 0.51)
        g.notice('返事がない　陶板の文字を確認しよう', 3.6)
        return
      }
      case 'rest':
        return g.campaign.rest(+arg)
      case 'board':
        close()
        return g.campaign.formWall()
      case 'note':
        return open('note', { id: arg, from: 'book' })
      case 'crew':
        return open('crew', { id: arg })
      case 'order': {
        const [id, order] = arg.split('-')
        g.allies.send(
          s.crew.find((a) => a.id === id),
          order,
        )
        close()
        if (view === 'meet' && id === 'kiyo') open('note', { id })
        g.save()
        return
      }
      case 'match': {
        if (arg !== '1') return open('puzzle', { miss: true })
        g.sound.play('bell')
        return g.campaign.read('map')
      }
    }
  }
  return { build, act }
}
