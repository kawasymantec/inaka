import { pins } from './hairpinCatalog.js'
import {
  games,
  charges,
  countStamps,
  countFirsts,
  masterTickets,
  choosePin,
  enterRound,
  stampPrize,
  tickets,
  tiers,
  purse,
  yen,
} from './program.js'
import { runBoard } from './round.js'
import * as audio from '../sound.js'
import './fairground.css'

const symbol = {
  back: '<path d="m14 5-7 7 7 7"/>',
  arrow: '<path d="M4 12h16M13 5l7 7-7 7"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  sound: '<path d="M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
  mute: '<path d="M3 9v6h4l5 4V5L7 9zM16 9l6 6M16 15l6-6"/>',
  pause: '<path stroke-width="3" d="M8 5v14M16 5v14"/>',
  pin: '<path d="M12 22s7-7 7-13a7 7 0 0 0-14 0c0 6 7 13 7 13Z"/><circle cx="12" cy="9" r="2.3"/>',
  ticket:
    '<path d="M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6zM15 6v1m0 4v2m0 4v1"/>',
  check: '<path d="m4 13 5 5L20 6"/>',
}
const icon = (name) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24">${symbol[name]}</svg>`
const img = (name, alt = '') =>
  `<img src="./prize/${name}.webp" alt="${alt}" draggable="false">`
const ticket = (n) => `<span class="fg-ticket">${icon('ticket')} ${n}枚</span>`
const button = (id, label, style = '') =>
  `<button type="button" data-go="${id}" class="${style}">${label}</button>`
const best = (value) =>
  value < 0 ? '未挑戦' : '最高 ' + value.toLocaleString('ja-JP') + '点'
function badge(score, item) {
  if (score >= item.threshold[2])
    return '<em class="fg-seal fg-gold" aria-label="一等">極</em>'
  return score >= 0 ? '<em class="fg-seal">済</em>' : ''
}
const money = (value) => (value >= 0 ? '＋' + yen(value) : '−' + yen(-value))
const waves = '<span class="fg-waves" aria-hidden="true"></span>'

export function openFair({
  save,
  hero,
  index = -1,
  persist,
  equip,
  guide,
  arrive,
  exit,
  sound,
}) {
  const state = save.fair
  const root = document.createElement('div')
  root.className = 'fairground'
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-label', '風鈴まつりの縁日')
  root.setAttribute('aria-modal', 'true')
  document.body.append(root)
  const ctrl = new AbortController()
  const listen = (node, type, fn) =>
    node.addEventListener(type, fn, { signal: ctrl.signal })
  // A #yomise visit opens before there is a gesture to unlock Web Audio.
  // Start the same ambience as a visit from the village on the first input.
  let heard = false
  function startAudio(e) {
    if (heard || (e && audio.soundControl(e))) return
    heard = true
    audio.unlock()
    audio.fairAmbience(0, true)
  }
  listen(root, 'pointerdown', startAudio)
  listen(window, 'keydown', startAudio)
  let active = null,
    preview = null,
    view = '',
    prize = state.pin >= 0 ? state.pin : 0,
    fitting = prize,
    attempt = null,
    loading = false,
    epoch = 0
  const find = (sel) => root.querySelector(sel)
  const num = (n) => state.best[n]
  const page = (name, content) => {
    view = name
    root.dataset.view = name
    root.innerHTML = content
    root.tabIndex = -1
    root.focus({ preventScroll: true })
    root.scrollTop = 0
  }
  function wallet() {
    return `<div class="fg-purse" aria-label="所持金と引換券"><b>${yen(save.money)}</b>${ticket(state.tickets)}</div>`
  }
  function soundBtn() {
    return `<button type="button" class="fg-round" data-go="audio" aria-label="効果音" aria-pressed="${!audio.muted}">${icon(audio.muted ? 'mute' : 'sound')}</button>`
  }
  function topBar(home = false) {
    return `<div class="fg-top">
      ${button(home ? 'close' : 'home', icon('back') + (home ? '里に戻る' : '屋台一覧'), 'fg-back')}
      <div class="fg-tools">${wallet()}${soundBtn()}</div>
    </div>`
  }
  function home(note = '') {
    epoch++
    loading = false
    preview?.dispose()
    preview = null
    const n = countStamps(state)
    const wins = countFirsts(state)
    page(
      'home',
      `
      ${topBar(true)}
      <div class="fg-hub">
        <div class="fg-heading"><div>伊万里　大川内山</div><h2>風鈴まつり<span>縁日</span></h2></div>
        <div class="fg-cards">${games
          .map((item, i) =>
            button(
              'booth-' + i,
              `
          <div class="fg-art">${img(item.id)}${badge(num(i), item)}</div>
          <div class="fg-label"><strong>${item.name}</strong><span>${yen(item.fee)}</span></div>
          <div class="fg-desc">${item.id === 'shooting' && num(i) >= 0 ? '５発' : item.stock}<span>${num(i) >= 0 ? best(num(i)) : icon('arrow')}</span></div>
        `,
              'fg-card',
            ),
          )
          .join('')}</div>
        <div class="fg-stamps">
          <div class="fg-record"><div><b>${n === 4 ? '縁日名人' : '屋台めぐり'}</b><span>${n === 4 ? wins : n} / 4</span></div>
          <small>${wins === 4 ? '全店一等を達成！' : n === 4 ? '全店一等で引換券＋' + masterTickets + '枚' : '４店で遊ぶと初回 ' + yen(stampPrize)}</small></div>
          ${button('prizes', img('pin' + (state.pin >= 0 ? state.pin : 0)) + '景品交換所' + icon('arrow'), 'fg-prizes')}
        </div>
        ${note ? `<p class="fg-note" role="status">${note}</p>` : ''}
      </div>`,
    )
  }
  function intro(i, warning = '') {
    epoch++
    loading = false
    index = i
    const item = games[i]
    const available = save.money >= item.fee
    page(
      'intro',
      `
      ${topBar()}
      <section class="fg-pavilion">
        <div class="fg-poster">${img(item.id)}${badge(num(i), item)}</div>
        <div class="fg-rules">
          <div class="fg-kicker">${item.stock}<i></i>${best(num(i))}</div>
          <h2>${item.name}</h2>
          <p>${item.guide}</p>
          <small>${item.points}</small>
          <small class="fg-keyboard">${item.keys}</small>
          <div class="fg-ranks">
          ${[3, 2, 1, 0]
            .map(
              (level) => `
            <div><b>${tiers[level]}</b><span>${level ? item.threshold[level - 1] + '点〜' : '全員'}</span>
            ${ticket(tickets[level])}<span>${purse(item, level) ? '＋' + yen(purse(item, level)) : ''}</span></div>
          `,
            )
            .join('')}
          </div>
          ${warning ? `<div class="fg-note" role="alert">${warning}</div>` : ''}
          <div class="fg-actions">
          ${available ? button('play', yen(item.fee) + ' で遊ぶ', 'fg-main') : `<span class="fg-deficit">参加料 ${yen(item.fee)}<br>あと ${yen(item.fee - save.money)} 必要です</span>`}
          ${button('trial', '無料で練習', available ? '' : 'fg-main')}
          </div>
          <div class="fg-subtext">練習では記録・景品は付きません</div>
          <div class="fg-directions">${button('mark', icon('pin') + '地図に印を付ける')}${button('visit', '屋台へ移動' + icon('arrow'))}</div>
        </div>
      </section>`,
    )
  }
  function showResult(score) {
    const result = attempt?.finish(score)
    if (!result) return
    active = attempt = null
    const item = games[index]
    const { tier, previous, amount, bonus, master, fee, practice, first } =
      result
    if (!practice) persist()
    audio.fairSound(tier > 1 || bonus ? 'success' : 'paper', 0.7)
    const record = !practice && previous >= 0 && score > previous
    page(
      'result',
      `
      ${topBar()}
      <section class="fg-result">
        ${waves}
        <div class="fg-kicker">${item.name}<i></i>${practice ? '練習の結果' : tiers[tier]}</div>
        <h2>${score.toLocaleString('ja-JP')}<small>点</small></h2>
        <div class="fg-kicker">${record ? '自己ベスト更新！' : best(num(index))}</div>
        ${
          practice
            ? '<p>練習おつかれさま。<br>本番は最後まで遊ぶと引換券がもらえます。</p>'
            : `
        <div class="fg-wins">
          <div>${master ? '縁日名人！ 特典込みの引換券' : '引換券'} ${ticket('＋' + (tickets[tier] + master))}</div>
          <div>賞金 <b>${yen(amount)}</b></div>
          ${bonus ? `<div>四店制覇のお祝い <b>＋${yen(bonus)}</b></div>` : ''}
          <div>参加料を引いた収支 <b>${money(amount + bonus - fee)}</b></div>
        </div>
        <div class="fg-recordline">${first ? '新しい印を獲得　' : ''}${countStamps(state) === 4 ? '全店一等　' + countFirsts(state) : '屋台めぐり　' + countStamps(state)} / 4</div>`
        }
        <div class="fg-actions">${button('home', '屋台一覧', 'fg-main')}${button('again', practice ? '本番の案内' : 'もう一度')}</div>
        ${button('prizes', '景品交換所へ' + icon('arrow'), 'fg-link')}
      </section>`,
    )
  }

  async function start(practice) {
    if (loading || view !== 'intro' || active) return
    const seq = ++epoch
    const item = games[index]
    loading = true
    audio.unlock()
    const parent = find('.fg-actions')
    parent.innerHTML =
      '<div class="fg-loading" role="status">屋台を準備中…</div>'
    try {
      const module = await item.load()
      if (seq !== epoch) return
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = Math.min(
        1216,
        Math.max(
          800,
          Math.round(Math.min(innerHeight, innerWidth) * devicePixelRatio),
        ),
      )
      canvas.tabIndex = 0
      canvas.setAttribute('aria-label', item.name + '。' + item.guide)
      const ctx = canvas.getContext('2d', { alpha: false })
      if (!ctx) throw Error('2D canvas unavailable')
      let message, score, catches
      function status(change) {
        message = change
        if (view !== 'round') return
        find('.fg-stock').textContent = message.stock
        find('.fg-points').textContent =
          message.score.toLocaleString('ja-JP') + '点'
        find('.fg-hint').textContent = message.hint
        if (catches && message.colors !== undefined) {
          for (let i = 0; i < 4; i++)
            catches.children[i].classList.toggle(
              'caught',
              !!(message.colors & (1 << i)),
            )
          const paper = catches.lastElementChild
          paper.style.setProperty('--paper', message.paper + '%')
          paper.classList.toggle('thin', message.paper <= 25)
          paper.setAttribute('aria-valuenow', message.paper)
        }
      }
      const game = module.create({
        practice,
        ctx,
        sound: audio.fairSound,
        status,
        finish: (value) => (score = value),
      })
      const scale = canvas.width / 800
      const play = (dt) => {
        ctx.save()
        ctx.setTransform(scale, 0, 0, scale, 0, 0)
        try {
          game.draw(dt)
        } finally {
          ctx.restore()
        }
        return score
      }
      play(0)
      if (seq !== epoch) return
      attempt = enterRound(save, index, practice)
      if (!attempt) return intro(index)
      loading = false
      page(
        'round',
        `
      <div class="fg-game">
        <div class="fg-gamebar">
          <div class="fg-game-info"><b>${item.name}</b>${practice ? '<em>練習</em>' : ''}</div>
          <div class="fg-tools">${soundBtn()}<button type="button" data-go="pause" class="fg-round" aria-label="一時停止">${icon('pause')}</button></div>
        </div>
        <div class="fg-counts"><div class="fg-stock"></div><strong class="fg-points"></strong></div>
        <div class="fg-board"></div>
        <div class="fg-hint" role="status"></div>
        <div class="fg-keyboard">${item.keys}</div>
      </div>`,
      )
      find('.fg-board').append(canvas)
      if (item.id === 'goldfish') {
        find('.fg-game').classList.add('fg-tank')
        catches = document.createElement('div')
        catches.className = 'fg-catch'
        catches.innerHTML =
          '<i>赤</i><i>更</i><i>黒</i><i>金</i><span role="meter" aria-label="紙の強さ" aria-valuemin="0" aria-valuemax="100"></span>'
        find('.fg-stock').after(catches)
      }
      status(message)
      active = runBoard({
        canvas,
        game: { ...game, id: item.id },
        play,
        finish: showResult,
        error: problem,
      })
      if (!practice) {
        persist()
        audio.fairSound('coin', 0.81)
      }
      if (document.hidden) pause()
      else active.resume()
    } catch (e) {
      // The player may already have left this stall and paid at another.
      if (seq === epoch) problem(e)
    }
  }
  function problem(e) {
    console.error(e)
    attempt?.fail()
    active?.dispose()
    attempt = active = null
    persist()
    intro(index, '準備ができませんでした。参加料はかかっていません。')
  }
  function pause() {
    if (view !== 'round') return
    active.pause()
    view = 'pause'
    const dialog = document.createElement('div')
    dialog.className = 'fg-interrupt'
    dialog.innerHTML = `<div class="fg-result">
      <h2>ひと休み</h2>
      <p>${attempt.fee ? '途中でやめると参加料は戻りません。<br>記録と引換券は最後まで遊んだ時に付きます。' : '無料練習中です。'}</p>
      <div class="fg-actions">${button('resume', '続ける', 'fg-main')}${button('quit', '途中でやめる')}</div>
      </div>`
    find('.fg-game').inert = true
    root.append(dialog)
    dialog.querySelector('button').focus({ preventScroll: true })
  }
  function resume() {
    find('.fg-interrupt').remove()
    find('.fg-game').inert = false
    view = 'round'
    active.resume()
  }
  async function prizes() {
    const check = ++epoch
    page(
      'prizes',
      `
      ${topBar()}
      <section class="fg-pavilion fg-exchange">
        <div class="fg-try" aria-busy="true">${img('pin' + prize)}<canvas tabindex="0" aria-label="ハルの試着。左右にドラッグか矢印キーで回転"></canvas><span>左右にドラッグして回転</span></div>
        <div class="fg-rules">
          <div class="fg-kicker">縁日の景品交換所</div>
          <h2>伊万里の玉かんざし</h2>
          <div class="fg-shelf">${pins.map((pin, i) => button('pin-' + i, img('pin' + i) + `<span>${pin.name}</span><small></small>`)).join('')}</div>
          <div class="fg-selected" aria-live="polite"></div>
          <div class="fg-actions"></div>
        </div>
      </section>`,
    )
    select(prize)
    try {
      const { tryOn } = await import('./fitting.js')
      if (check !== epoch || view !== 'prizes') return
      preview = tryOn(find('.fg-try canvas'), hero, fitting)
      find('.fg-try img').remove()
      find('.fg-try').removeAttribute('aria-busy')
    } catch (e) {
      console.warn(e)
      if (check === epoch) {
        find('.fg-try').innerHTML = img('pin' + prize)
        find('.fg-try').removeAttribute('aria-busy')
        select(prize)
      }
    }
  }
  function select(i, note = '', wear = i) {
    prize = i
    fitting = wear
    preview?.show(wear)
    const fallback = find('.fg-try img')
    if (fallback) fallback.src = './prize/pin' + i + '.webp'
    for (let n = 0; n < pins.length; n++) {
      const slot = find('[data-go="pin-' + n + '"]')
      slot.setAttribute('aria-pressed', i === n)
      slot.querySelector('small').innerHTML =
        state.pin === n
          ? '着用中'
          : state.pins[n]
            ? '交換済'
            : ticket(charges[n])
    }
    const missing = charges[i] - state.tickets
    const owned = state.pins[i]
    const message =
      note ||
      (!owned && missing > 0 ? '引換券があと' + missing + '枚必要です。' : '')
    find('.fg-selected').innerHTML =
      `<b>${pins[i].name}</b><span>${message || pins[i].note}</span>`
    const go = owned
      ? state.pin === i
        ? 'はずす'
        : '髪に挿す'
      : charges[i] + '枚で交換して挿す'
    find('.fg-exchange .fg-actions').innerHTML =
      (missing > 0 && !owned
        ? button('home', '引換券を集める', 'fg-main')
        : button('equip', go, 'fg-main')) + button('close', '里に戻る')
  }
  function decorate() {
    const next = state.pin === prize ? -1 : prize
    if (!choosePin(state, next)) return
    persist()
    equip(next)
    audio.fairSound('bell3', 0.75)
    find('.fg-purse').outerHTML = wallet()
    select(
      prize,
      next < 0
        ? 'かんざしをはずしました。'
        : '髪に挿しました。このまま里を歩けます。',
      next,
    )
  }
  function leave(fn = exit) {
    epoch++
    preview?.dispose()
    ctrl.abort()
    root.remove()
    fn()
  }
  function back() {
    if (view === 'pause') resume()
    else if (view === 'round') pause()
    else if (view === 'home') leave()
    else home()
  }
  listen(root, 'click', (e) => {
    const b = e.target.closest('button[data-go]')
    if (!b) return
    const action = b.dataset.go
    const n = Number(action.split('-')[1])
    if (action.startsWith('booth-')) intro(n)
    else if (action.startsWith('pin-')) select(n)
    else if (action === 'audio') {
      sound()
      startAudio()
      b.outerHTML = soundBtn()
      find('.fg-board canvas')?.focus({ preventScroll: true })
    } else if (action === 'home') home()
    else if (action === 'close') leave()
    else if (action === 'prizes') prizes()
    else if (action === 'equip') decorate()
    else if (action === 'again') intro(index)
    else if (action === 'trial' || action === 'play') start(action === 'trial')
    else if (action === 'mark') leave(() => guide(games[index]))
    else if (action === 'visit') leave(() => arrive(games[index]))
    else if (action === 'pause') pause()
    else if (action === 'resume') resume()
    else if (action === 'quit') {
      active.dispose()
      attempt.cancel()
      active = attempt = null
      home()
    }
  })
  listen(window, 'keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
    if (e.code === 'Escape') {
      e.preventDefault()
      back()
    } else if (view === 'intro' && e.code === 'Enter' && e.target === root) {
      e.preventDefault()
      if (save.money >= games[index].fee) start(false)
    } else if (view === 'home' && /^Digit[1-4]$/.test(e.code))
      intro(+e.code.slice(-1) - 1)
  })
  listen(window, 'blur', pause)
  listen(document, 'visibilitychange', () => {
    if (document.hidden) {
      // The world suspends Web Audio in the background. Keyboard users
      // can resume the board with Escape, without another pointer event.
      heard = false
      pause()
    }
  })
  if (index >= 0) intro(index)
  else home()
}
