import './hunt.css'
import { entryTime, watchTime, clamp } from './rules.js'

const icons = {
  scope:
    '<circle cx="12" cy="12" r="8"/><path d="M2 12h6m8 0h6M12 2v6m0 8v6"/>',
  leave: '<path d="m5 5 14 14M5 19 19 5"/>',
  arrow: '<path d="M12 22V3m-8 8 8-8 8 8"/>',
  hold: '<path d="M2 12h5l2.5-8L14 20l2-8h6"/>',
  sound: '<path d="M4 9v6h4l6 4V5L8 9H4M17 8q4 4 0 8m2-11q7 7 0 14"/>',
  quiet: '<path d="M4 9v6h4l6 4V5L8 9H4m12 0 6 6m0-6-6 6"/>',
}
function icon(k) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[k] + '</svg>'
}
const controls = [
  ['zoom', '望遠', 'Z', 'scope'],
  ['focus', '集中', 'Shift', 'hold'],
  ['shoot', '撃つ', 'Space', ''],
]
const button = ([id, title, key, glyph]) =>
  '<button data-act="' +
  id +
  '" aria-label="' +
  title +
  '"' +
  (id === 'focus'
    ? ' aria-description="長押しすると、照準の揺れを抑えます"'
    : '') +
  '>' +
  (glyph ? icon(glyph) : '') +
  '<b>' +
  title +
  '</b><kbd>' +
  key +
  '</kbd></button>'

export function instruments(practice) {
  const root = document.createElement('section')
  root.id = 'hunt'
  root.tabIndex = -1
  root.setAttribute('aria-label', practice ? '見晴台で練習' : '西の見晴台')
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.innerHTML = `
    <div class="ht-optics" aria-hidden="true">
      <div class="ht-glass">
        <i></i><i></i><i></i><i></i>
      </div>
    </div>
    <span class="ht-wheel" aria-hidden="true"></span>
    <div class="ht-flare" aria-hidden="true"></div>
    <div class="ht-fade" aria-hidden="true"></div>
    <div class="ht-header">
      <div class="ht-headline"><small>${practice ? '練習　・　' : ''}西の見晴台</small><div><b class="ht-time"></b> <span>秒</span><em></em> <b class="ht-stock">１</b><span> 発</span></div></div>
      <div class="ht-actions">
        <button data-act="sound" aria-label="音を切り替える">${icon('sound')}</button>
        <button data-act="close" aria-label="中断する">${icon('leave')}<kbd>Esc</kbd></button>
      </div>
    </div>
    <div class="ht-weather">
      <span class="ht-wind">${icon('arrow')}</span>
      <div><span class="ht-direction">横風</span><span class="ht-alert">警戒</span>
      <span class="ht-level"><i></i></span></div>
    </div>
    <div class="ht-card" aria-live="polite"><span></span></div>
    <div class="ht-controls">${controls.map(button).join('')}</div>
    <p class="ht-help">画面をなぞって視点を動かす</p>
    <div class="ht-pause" hidden><h2>ひと休み</h2><button data-act="resume">見晴台に戻る</button><button data-act="quit">中断する</button></div>`
  document.body.append(root)
  root.focus({ preventScroll: true })
  const el = (sel) => root.querySelector(sel),
    action = (name) => el('[data-act="' + name + '"]')
  const clock = el('.ht-time'),
    stock = el('.ht-stock'),
    wind = el('.ht-wind'),
    label = el('.ht-direction'),
    meter = el('.ht-level i'),
    hint = el('.ht-card span'),
    flash = el('.ht-flare'),
    fade = el('.ht-fade'),
    scope = el('.ht-optics'),
    wheel = el('.ht-wheel'),
    help = el('.ht-help'),
    shoot = action('shoot'),
    zoom = action('zoom'),
    focus = action('focus'),
    sound = action('sound'),
    zoomTitle = zoom.querySelector('b'),
    pause = el('.ht-pause')
  let muted,
    tip = '',
    until = 0
  const text = (el, value) => {
    if (el.textContent !== value) el.textContent = value
  }
  const cue = (str, time) => {
    tip = str
    until = time + 1.25
  }
  function message(r, view, zoomed, steady) {
    if (r.outcome)
      return {
        hit: practice ? '練習成功。いい間合いたい' : 'よし、畑は守れた',
        miss: '外れた。藪に逃げたぞ',
        escaped: '気づかれた。逃げるぞ',
        timeout: '林の奥に戻ったようだ',
      }[r.outcome.reason]
    if (r.time < until) return tip
    if (r.time < entryTime + 0.75)
      return r.time < 0.85
        ? '修一の視点　・　息をひそめる…'
        : practice
          ? r.direction > 0
            ? '左の藪から鳥が飛んだ'
            : '右の藪から鳥が飛んだ'
          : '鳥が飛んだ…'
    if (r.alert > 0.72) return '警戒している。動きを止めよう'
    if (r.exhausted) return '集中を離して息を整える'
    if (r.wind.out > 0.62 && !zoomed && r.time > 5 && r.time < watchTime - 4)
      return '奥へ吹く風。視点はゆっくり動かす'
    if (!zoomed)
      return r.time > watchTime - 4
        ? 'まもなく林に戻る'
        : 'イノシシを望遠で確かめる'
    if (!view) return '視野の外だ。望遠を戻して探そう'
    if (steady) return r.animal.stop > 0.75 ? '足を止めた…' : '集中している'
    if (practice) return '集中を長押しして、足が止まるのを待つ'
    return r.wind.out > 0.62 ? '奥への風。ゆっくり動こう' : ''
  }
  return {
    root,
    cue,
    pause(on) {
      pause.hidden = !on
      if (on) action('resume').focus({ preventScroll: true })
      else root.focus({ preventScroll: true })
    },
    update(r, { raise, zoomed, elapsed, ending, shot, view, quiet, settled }) {
      if (muted !== quiet) {
        muted = quiet
        sound.innerHTML = icon(muted ? 'quiet' : 'sound')
        sound.setAttribute('aria-label', muted ? '音を出す' : '音を消す')
      }
      const out = r.wind.out,
        danger = out > 0.56
      wind.style.transform = 'rotate(' + Math.atan2(r.wind.side, out) + 'rad)'
      text(label, danger ? '奥へ' : out < -0.56 ? '手前へ' : '横風')
      root.classList.toggle('ht-gust', danger)
      meter.style.transform = 'scaleX(' + r.alert + ')'
      root.classList.toggle('ht-risk', r.alert > 0.65)
      text(clock, String(Math.ceil(watchTime - r.time)))
      text(stock, shot ? '０' : '１')
      text(zoomTitle, zoomed ? '広角' : '望遠')
      zoom.setAttribute('aria-label', zoomed ? '広角に戻す' : '望遠')
      zoom.setAttribute('aria-pressed', String(zoomed))
      const steady = r.focus >= 0.9,
        ready = view && settled && r.emerged && !r.outcome
      focus.setAttribute('aria-pressed', String(steady))
      focus.style.setProperty('--breath', (r.energy * 360).toFixed(1) + 'deg')
      shoot.setAttribute('aria-disabled', String(!ready))
      scope.style.opacity = clamp((raise - 0.56) / 0.43)
      wheel.style.opacity = r.outcome ? 0 : clamp(1 - raise * 1.8)
      root.classList.toggle('ht-ending', !!r.outcome)
      root.classList.toggle('ht-steady', steady)
      flash.style.opacity = shot ? clamp(1 - ending * 6) : 0
      fade.style.opacity = Math.max(
        clamp(1 - elapsed * 2.3),
        clamp((ending - 1.94) * 2.18),
      )
      text(hint, message(r, view, zoomed, steady))
      help.style.opacity = r.time < 4.8 ? 1 : 0
    },
  }
}
