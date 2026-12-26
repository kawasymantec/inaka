import { group, scene } from '../engine.js'
import { kindForLook, person } from '../people.js'
import { shopLocations, shopView } from '../shopLocations.js'
import { yen } from '../fair/program.js'
import { bonuses, collection, purchase } from './catalog.js'
import { plates, reference } from './nabeshima/collection.js'
import { openNote } from './notes.js'
import './stores.css'

const { sin, hypot, cos } = Math
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
const root = () => document.getElementById('panel')

// Keep all 35 positions in the collision world. Build the articulated
// figure only when the shop is approached, using this same transform.
export function openStreet(people) {
  const list = shopLocations()
  return collection
    .map((item) => {
      const site = list.find((a) => a.id === item.id)
      if (!site) return null
      const { x, y, z, yaw } = site
      const g = group(scene, x, y, z, yaw)
      g.visible = false
      const look = {
        face: item.face,
        outfit: item.number % 4 === 0 ? 'artisan' : 'merchant',
        variant: item.number,
      }
      const actor = {
        g,
        kind: kindForLook(look),
        shop: site,
        tend(t, phase, d) {
          tendCounter(actor, t, phase, d)
        },
        prepare() {
          if (!actor.head)
            Object.assign(
              actor,
              person(x, z, undefined, actor.kind, false, look, g),
            )
        },
      }
      people.push(actor)
      return { ...site, actor, item }
    })
    .filter(Boolean)
}

export function counterNear(shops, floor, player) {
  if (floor?.shrine) return
  const stand = shops.find((a) => a.floor === floor)
  if (stand && distance(player, stand) < 3.05) return stand
  if (!floor) {
    return shops.find(
      (a) => !a.counter && a.floor.d <= 3 && distance(player, a) < 2.08,
    )
  }
}

// The shopkeeper bends over a piece on the counter, then looks up when
// Haru comes in. Contact reactions always have priority over this idle.
function tendCounter(actor, t, phase, d) {
  const bend = (1 + sin(0.81 * t + phase)) * 0.5
  const near = Math.max(0, Math.min(1, (3.85 - d) * 0.82))
  actor.trunk.rotation.x -= 0.12 * bend * (1 - near)
  actor.head.rotation.x -= (0.21 + 0.14 * bend) * (1 - near)
  actor.arms[0].rotation.x += 0.47 + sin(1.3 * t + phase) * 0.08
  actor.elbows[0].rotation.x += 0.68
  actor.arms[1].rotation.x += 0.4 + bend * 0.34
  actor.elbows[1].rotation.x += 0.53 + cos(1.21 * t + phase) * 0.18
}

const shapes = [
  'M3 10C5 28 17 24 17 28V30H25V28C25 24 37 28 39 10Q21 5 3 10ZM3 10Q21 17 39 10M5 16Q21 22 37 16',
  'M9 6Q9 31 14 31V34H28V31Q33 31 33 6Q21 3 9 6ZM9 6Q21 10 33 6M10 14Q21 18 32 14M11 25Q21 29 31 25',
  'M15 4C26 17 2 16 13 34H29C40 16 16 17 27 4Q21 2 15 4ZM17 9Q21 11 25 9M12 22Q21 25 30 22M11 26Q21 30 31 26',
]
const sketch = (item) =>
  '<svg viewBox="0 0 42 38" aria-hidden="true"><path d="' +
  shapes[item.form] +
  '"/></svg>'
const waypoint = (s) => ({ ...s.visitor, name: s.item.shop })
export function shopBook({
  shops,
  save,
  panel,
  present,
  leave,
  pose,
  paint,
  pin,
  persist,
  sound,
}) {
  let onlyOwned = false
  const gallery = (back = leave, piece = plates[0]) => present(piece, back)
  function book(back, restore = 0) {
    const own = save.pots.length
    if (!own) onlyOwned = false
    const next = [...bonuses].find(([n]) => n > own)
    const rows = shops
      .filter((a) => !onlyOwned || save.pots.includes(a.id))
      .map(({ item: a }) => {
        const owned = save.pots.includes(a.id)
        return `<div class="porcelain-entry ${owned ? 'chosen' : ''}">
        <div class="porcelain-mark">${sketch(a)}<small>${String(a.number + 1).padStart(2, '0')}</small></div>
        <div><strong>${a.product}</strong><small>${a.shop}　${owned ? '収蔵済み' : yen(a.price)}</small></div>
        ${owned ? '<button data-view="' + a.id + '" aria-label="' + a.product + 'を鑑賞">鑑賞</button>' : ''}
        <button data-visit="${a.id}" aria-label="${a.shop}に案内">案内</button>
      </div>`
      })
      .join('')
    panel(
      'porcelain-book',
      '窯元の器手帖',
      `<div class="porcelain-summary"><b>${own} <small>／ ${shops.length} 点</small></b><span>${next ? next[0] + '点集めると縁日の引換券 ' + next[1] + '枚' : '全店の器を集めました'}</span></div>
      <div class="porcelain-filter"><button id="view-plates">鍋島焼の文様　十二選</button><button id="pots-filter" aria-pressed="${onlyOwned}" ${own ? '' : 'disabled'}>収蔵品のみ</button></div>
      <div class="porcelain-list" tabindex="0" aria-label="窯元と器の一覧">${rows}</div>`,
      [['戻る', back]],
    )
    root().querySelector('#view-plates').onclick = () =>
      gallery(() => book(back, scroll.scrollTop))
    const scroll = root().querySelector('.porcelain-list')
    scroll.scrollTop = restore
    root().querySelector('#pots-filter').onclick = () => {
      onlyOwned = !onlyOwned
      book(back)
    }
    for (const b of root().querySelectorAll('[data-visit]')) {
      b.onclick = () =>
        pin(waypoint(shops.find((a) => a.id === Number(b.dataset.visit))))
    }
    for (const b of root().querySelectorAll('[data-view]')) {
      b.onclick = () => {
        const top = scroll.scrollTop
        present(
          collection.find((a) => a.id === Number(b.dataset.view)),
          () => book(back, top),
        )
      }
    }
  }
  function show(store, receipt = null, confirm = false) {
    const { actor, item, floor } = store
    actor.prepare()
    actor.g.visible = true
    pose(actor, (camera) => shopView(camera, store, actor))
    const owned = save.pots.includes(item.id)
    const canBuy = !owned && item.price <= save.money
    const message = receipt
      ? 'ありがとう。割れんように包んどくね。<br>器手帖に収蔵　' +
        receipt.count +
        ' / ' +
        shops.length +
        '点' +
        (receipt.tickets ? '　縁日の引換券 ＋' + receipt.tickets + '枚' : '')
      : confirm
        ? item.product + 'を買いますか？　残り ' + yen(save.money - item.price)
        : item.story
    const offer = owned
      ? '収蔵済み'
      : yen(item.price) + (canBuy ? '' : '　残高不足')
    const title =
      item.name +
      ' <small>' +
      item.shop +
      '</small> <small class="pot-fiction">創作</small>'
    const actions = confirm
      ? [
          [
            '購入する',
            () => {
              const result = purchase(save, item.id)
              if (result) {
                persist()
                sound.fairSound('coin', 0.83)
              }
              show(store, result)
            },
          ],
          ['やめる', () => show(store)],
        ]
      : [
          ['手に取る', () => present(item, () => show(store))],
          ...(canBuy ? [['買う', () => show(store, null, true)]] : []),
          [
            '絵付け',
            () => {
              leave()
              paint(floor)
            },
          ],
          [
            '資料',
            () => {
              leave()
              const note = () =>
                openNote(
                  item,
                  panel,
                  () => show(store),
                  () => gallery(note, reference(item)),
                )
              note()
            },
          ],
          ['戻る', leave],
        ]
    panel(
      'dialogue',
      title,
      '<p>' +
        message +
        '</p><div class="pot-offer">' +
        sketch(item) +
        '<b>' +
        item.product +
        '</b><span>' +
        offer +
        '</span><small>所持 ' +
        yen(save.money) +
        '</small></div>',
      actions,
    )
    if (!confirm)
      sound.speak(
        store.actor.g,
        message,
        store.actor.kind === 'elder'
          ? [6, 10].includes(item.face)
            ? 'olderWoman'
            : 'olderMan'
          : store.actor.kind,
        item.number,
      )
    root().classList.add(
      'shop-chat',
      !store.counter
        ? 'chat-middle'
        : store.floor.side > 0
          ? 'chat-right'
          : 'chat-left',
    )
  }
  return { book, show, gallery }
}
