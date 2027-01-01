import { icon } from './signs.js'
import {
  gear,
  guns,
  toss,
  records,
  clock,
  itemName,
  dist,
  angle,
  heading,
  clamp,
  roundFor,
  vehicles,
} from './records.js'
import { contains } from './ledger.js'
import { currentSite, barrierAt } from './places.js'
import * as audio from '../sound.js'
import { panels } from './pages.js'
const { sin, min, max } = Math
const control = (action, k, label, key = '', className = '') =>
  `<button data-play="${action}" class="dn-${action} ${className}" aria-label="${label}">${icon(k)}<span>${label}</span>${key ? '<kbd>' + key + '</kbd>' : ''}</button>`
const credit = `<div class="dn-credit"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> ・ 国土地理院 標高タイル加工</div>`
const bars = ['体力', '持久', '感染']
  .map(
    (v, i) =>
      `<div class="dn-level"><span>${v}</span><div><i class="dn-fill${i}"></i></div><b></b></div>`,
  )
  .join('')
export function createHUD(g) {
  const { s, p, sites, root } = g
  root.innerHTML = `<div class="dn-play">
  <div class="dn-status"><div class="dn-kicker"><i></i><b>大川内山</b><em></em></div>${bars}</div>
  <div class="dn-quick">
  ${control('lamp', 'lamp', '点灯', 'F')}${control('bag', 'bag', '道具', 'I')}${control('book', 'book', '手帳', 'J')}${control('pause', 'pause', '休止', 'Esc')}
  </div>
  <button data-play="book" class="dn-objective"><b></b><span></span></button>
  <div class="dn-boss"><b>窯 守</b><div><i></i></div><em></em></div>
  <button class="dn-radar" data-play="map" aria-label="地図"><canvas width="252" height="252"></canvas><em></em></button>
  <div class="dn-compass"><i></i><b></b></div>
  <div class="dn-direction"><span></span></div>
  <div class="dn-pointer"><i></i><span></span></div>
  <div class="dn-aimpoint"><b></b><i></i></div>
  <div class="dn-controls">
    <div class="dn-stick" data-play="move"><b></b></div>
    ${control('run', 'run', '走る', 'Shift')}${control('jump', 'jump', '跳ぶ', 'Space')}
    ${control('attack', 'attack', '攻撃', 'Q')}${control('use', 'use', '調べる', 'E')}
    ${control('aim', 'aim', '構え', 'X')}${control('load', 'load', '装填', 'R')}
    ${control('heal', 'heal', '手当', 'H')}
  </div>
  <button class="dn-equip" data-play="cycle"><span></span><b></b><em></em></button>
  <div class="dn-audible"><b>物音</b><i></i></div>
  <div class="dn-hints">WASD 移動　ドラッグ 視点　Q 攻撃　E 調べる　M 地図　I 道具</div>
  <div class="dn-tap"></div>
  <div class="dn-toast" role="status"></div>
  </div>
  <div class="dn-scratch"></div>
  <div class="dn-film"><button data-ui="skip">スキップ ≫</button></div>
  <div class="dn-dialog" aria-live="polite"><b></b><span></span></div>
  <div class="dn-sheet" hidden></div>${credit}`
  const find = (k) => root.querySelector('.dn-' + k)
  const play = find('play'),
    sheet = find('sheet'),
    movie = find('film'),
    caption = find('dialog')
  movie.hidden = caption.hidden = true
  const controller = new AbortController()
  let lastPage = '',
    data = null,
    elapsed = 0,
    update = 0,
    lastWeapon = null,
    lastUse = '',
    lastRiding = null,
    lastAiming = false
  const radar = find('radar'),
    radarLabel = radar.querySelector('em'),
    mini = radar.querySelector('canvas')
  const status = find('status'),
    levels = [...status.querySelectorAll('.dn-level')],
    time = status.querySelector('em')
  const rows = levels.map((n) => [n.querySelector('i'), n.querySelector('b')])
  const goal = find('objective'),
    equip = find('equip'),
    tap = find('tap'),
    toast = find('toast'),
    pointer = find('pointer')
  const meter = find('audible'),
    boss = find('boss'),
    scope = find('aimpoint'),
    hit = find('scratch')
  const lamp = find('lamp'),
    aim = find('aim'),
    load = find('load'),
    run = find('run'),
    jump = find('jump'),
    attack = find('attack'),
    use = find('use'),
    heal = find('heal')
  const cache = new WeakMap()
  function text(node, v) {
    if (!node || cache.get(node) === v) return
    node.textContent = v
    cache.set(node, v)
  }
  function btn(node, k, str) {
    node.querySelector('svg').outerHTML = icon(k)
    node.querySelector('span').textContent = str
    node.setAttribute('aria-label', str)
  }
  function open(kind, args = {}) {
    g.input?.release()
    g.panel = kind
    data = args
    root.classList.toggle('is-title', kind === 'title')
    sheet.hidden = false
    play.hidden = true
    movie.hidden = true
    caption.hidden = true
    hit.hidden = true
    sheet.className = 'dn-sheet dn-page-' + kind
    g.sound.pause(kind !== 'title')
    const { html, after } = view.build(kind, args)
    sheet.innerHTML = html
    if (lastPage !== kind) sheet.scrollTop = 0
    after?.()
    lastPage = kind
    api.dirty = true
  }
  function close() {
    if (g.panel === 'title') return
    g.panel = ''
    sheet.hidden = true
    sheet.innerHTML = ''
    root.classList.remove('is-title')
    play.hidden = false
    hit.hidden = false
    caption.hidden = true
    g.sound.pause(false)
    g.input?.release()
    api.dirty = true
    update = 0
    lastPage = ''
  }
  function back() {
    if (g.panel === 'title') return g.exit()
    if (g.panel === 'end') return g.start('title')
    if (g.panel === 'replace' || g.panel === 'modes' || g.panel === 'scores')
      return open('title')
    if (g.panel === 'custom') return open('modes')
    if (g.panel === 'leave' || g.panel === 'guide')
      return open(data.from || 'pause')
    if (g.panel === 'trap') return g.campaign.chooseTrap(false)
    if (g.panel === 'puzzle' || g.panel === 'crew') return open('book')
    if (g.panel === 'note' && data.from) return open(data.from)
    close()
  }
  function cinema(name) {
    const on = !!name
    g.panel = ''
    g.sound.pause(false)
    root.classList.remove('is-title')
    root.classList.toggle('is-film', on)
    sheet.hidden = true
    play.hidden = on
    hit.hidden = on
    movie.hidden = !on
    caption.hidden = true
    sheet.innerHTML = ''
    movie.dataset.shot = name
    api.dirty = true
  }
  function cycle() {
    if (s.riding) {
      g.show('bag')
      return
    }
    const list = Object.keys(gear).filter((k) => contains(s, k))
    const next = list[(list.indexOf(s.weapon) + 1) % list.length]
    g.combat.equip(next)
  }
  function shortcut(n) {
    const list = Object.keys(gear).filter((k) => contains(s, k))
    if (n && list[n - 1]) g.combat.equip(list[n - 1])
  }
  function draw(dt) {
    if (g.panel) return
    elapsed += dt
    if (g.subtitle && (g.subtitle.t -= dt) > 0 && g.subtitle.text) {
      caption.hidden = false
      text(caption.firstElementChild, g.subtitle.who)
      text(caption.lastElementChild, g.subtitle.text)
    } else caption.hidden = true
    if (g.movieName) {
      const fadeAt = { parcel: 6.14, lost: 2.15, late: 3.41, turned: 3.27 }[
        g.movieName
      ]
      movie.style.backgroundColor =
        fadeAt === undefined
          ? ''
          : 'rgba(0,0,0,' + clamp((g.film.elapsed - fadeAt) * 2) + ')'
      return
    }
    if (g.toast && (g.toast.t -= dt) > 0) {
      toast.hidden = false
      text(toast, g.toast.text)
    } else toast.hidden = true
    if (g.knocks) {
      const k = g.knocks
      k.t += dt
      text(
        tap,
        k.place +
          '　' +
          Array(min(k.n, Math.floor(k.t / 0.59) + 1))
            .fill('コツ')
            .join('・'),
      )
      if (k.t > 3.24) g.knocks = null
    }
    tap.hidden = !g.knocks
    if (g.knocks && !toast.hidden) toast.hidden = true
    tap.classList.toggle('dn-below-caption', g.aim && !caption.hidden)
    hit.style.opacity = String(
      max(g.hit * 0.91, s.hp < 25 ? 0.26 + 0.13 * sin(elapsed * 4) : 0),
    )
    hit.style.setProperty('--dn-rotate', angle(g.yaw - g.from) + 'rad')
    const arm = s.weapon,
      gun = guns.includes(arm),
      thrown = toss.includes(arm),
      vehicle = g.transport.current()
    const marked = g.marker > 0
    scope.hidden = (!gun && !g.aim && !marked) || !!vehicle
    scope.classList.toggle('dn-strike', marked)
    scope.classList.toggle('dn-fatal', g.critical && marked)
    if (lastWeapon !== arm || lastRiding !== s.riding || lastAiming !== g.aim) {
      lastWeapon = arm
      lastRiding = s.riding
      lastAiming = g.aim
      btn(
        attack,
        vehicle ? 'sound' : gun ? 'shoot' : thrown ? 'throw' : 'attack',
        vehicle
          ? s.riding === 'bike'
            ? 'ベル'
            : '警笛'
          : gun
            ? '撃つ'
            : thrown
              ? '投げる'
              : arm === 'hands'
                ? '押す'
                : '攻撃',
      )
      btn(run, 'run', vehicle ? '加速' : '走る')
      btn(jump, 'jump', vehicle ? '制動' : '跳ぶ')
      btn(aim, 'aim', g.aim ? '戻す' : '構え')
      aim.hidden = !!vehicle || !(gun || thrown)
      load.hidden = !!vehicle || !gun
      heal.hidden = !!vehicle
      root.classList.toggle('dn-aiming', g.aim)
      lamp.hidden = !!vehicle
    }
    lamp.classList.toggle('lit', s.torch)
    text(lamp.querySelector('span'), Math.ceil(s.light) + '%')
    text(heal.querySelector('span'), '×' + s.pack.kit)
    text(
      equip.firstElementChild,
      vehicle ? iconWord(s.riding) : gun ? '銃器' : thrown ? '投擲' : '近接',
    )
    text(equip.children[1], vehicle ? vehicles[s.riding][0] : itemName(arm))
    text(
      equip.lastElementChild,
      vehicle
        ? Math.round(Math.abs(g.transport.speed) * 3.6) + ' km/h'
        : gun
          ? g.combat.reload >= 0
            ? '装填中'
            : s.wear[arm] + ' / ' + s.pack[roundFor(arm)]
          : thrown
            ? '×' + s.pack[arm]
            : arm === 'hands'
              ? '∞'
              : arm === 'saw'
                ? Math.floor(s.pack.fuel) + ' L'
                : s.wear[arm] + ' / ' + gear[arm][4],
    )
    const values = [s.hp, s.stamina, s.poison]
    for (const [i, [fill, num]] of rows.entries()) {
      fill.style.transform = 'scaleX(' + clamp(values[i] * 0.01) + ')'
      text(num, String(Math.ceil(values[i])))
    }
    meter.lastElementChild.style.width = 100 * g.loud + '%'
    const m = s.enemies.find((a) => a.type === 'keeper' && a.hp > 0)
    boss.hidden = !m
    if (m) {
      boss.querySelector('i').style.transform =
        'scaleX(' + clamp(m.hp / m.maxHp) + ')'
      text(boss.lastElementChild, m.weak ? '弱点露出' : '')
    }
    const target = sites[s.target],
      d = target ? dist(p, target) : 0
    pointer.hidden =
      d < 4.32 ||
      g.aim ||
      !!m ||
      !target ||
      !!target.below !== (s.zone === 'kiln')
    if (!pointer.hidden) {
      const a = angle(g.yaw - heading(p, target))
      pointer.style.setProperty('--dn-dir', a + 'rad')
      text(pointer.lastElementChild, target.name + '　' + Math.ceil(d) + ' m')
    }
    if ((update -= dt) > 0 && !api.dirty) return
    update = 0.095
    const opts = g.campaign.inspect(),
      current = opts[0]
    const prompt = g.waiting > 0 ? '待機を中断' : current?.text || '地図'
    if (lastUse !== prompt) {
      lastUse = prompt
      btn(use, current ? 'use' : 'map', prompt)
      use.classList.toggle('dn-active', !!current)
    }
    text(time, clock(s.minute))
    const [a, b] =
      g.waiting > 0
        ? [
            '待機中　' + clock(s.minute + g.waiting) + ' まで',
            '右下のボタンか E で中断',
          ]
        : g.campaign.goal()
    text(goal.firstElementChild, a)
    text(goal.lastElementChild, b)
    const inside = g.inside
    const nearby = currentSite(p, sites, s.zone === 'kiln')
    text(
      radarLabel,
      inside?.home
        ? 'ハルの家'
        : s.zone === 'kiln'
          ? '裏窯'
          : nearby.d < 29
            ? nearby.site.name
            : p.z < 0
              ? '大川内の田園'
              : '大川内山',
    )
    g.map.paint(mini)
    const wall = inside && barrierAt(s, inside)
    text(
      status.querySelector('b'),
      vehicle
        ? '耐久 ' +
            Math.ceil(vehicle.hp) +
            (s.riding === 'bike' ? '' : '　燃料 ' + Math.floor(s.pack.fuel))
        : wall
          ? '戸の強度 ' + Math.ceil((100 * wall.hp) / wall.max) + '%'
          : s.zone === 'kiln'
            ? '裏窯'
            : '大川内山',
    )
  }
  const view = panels(g, sheet, open, close, back)
  root.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('[data-ui]')
      if (!b || b.disabled) return
      e.preventDefault()
      const [action, arg] = b.dataset.ui.split(':')
      if (action !== 'exit') g.sound.start()
      if (action === 'skip') {
        g.film.finish()
        return
      }
      if (action === 'back') {
        back()
        return
      }
      view.act(action, arg, g.panel, data)
    },
    { signal: controller.signal },
  )
  window.addEventListener(
    'resize',
    () => {
      api.dirty = true
    },
    { signal: controller.signal },
  )
  const api = {
    open,
    close,
    back,
    cinema,
    draw,
    cycle,
    shortcut,
    dirty: true,
    dispose() {
      controller.abort()
      root.replaceChildren()
      root.className = ''
    },
  }
  return api
}
function iconWord(k) {
  return k === 'bike' ? '自転車' : '運転'
}
