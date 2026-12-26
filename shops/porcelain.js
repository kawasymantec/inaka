import { forms, turntable } from './porcelainStudio.js'
import { decorate } from './porcelainPatterns.js'
import { dishForm, plateGeometry } from './nabeshima/dishes.js'
import { paintPlate } from './nabeshima/painter.js'
import { plates } from './nabeshima/collection.js'
import './porcelain.css'

const symbols = {
  reset: '<path d="M3 4v6h6M4 10a9 9 0 1 1 1 8"/>',
  top: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/>',
  base: '<path d="M3 17C3 4 21 4 21 17Z M8 8V5h8v3"/>',
  zoom: '<circle cx="10" cy="10" r="7"/><path d="m16 16 5 5m-14-11h6m-3-3v6"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
}
function button(key, label, title) {
  return `<button type="button" data-view="${key}" title="${title}"><svg viewBox="0 0 24 24" aria-hidden="true">${symbols[key]}</svg><span>${label}</span></button>`
}

function display(item) {
  const root = document.createElement('div')
  root.id = 'porcelain'
  root.tabIndex = -1
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-labelledby', 'porcelain-title')
  root.setAttribute('aria-describedby', 'porcelain-tip')
  root.innerHTML = `
    <div class="pc-label">
      <span class="pc-stamp" aria-hidden="true">伊万<br>里焼</span>
      <div><div class="pc-kiln"></div><h2 id="porcelain-title"></h2></div>
      ${button('close', '戻る', '鑑賞を終える（Esc）')}
    </div>
    <div class="pc-stage" aria-hidden="true"></div>
    <div class="pc-info"></div>
    <div class="pc-tools">
      ${button('reset', '正面', '台に戻す（R）')}
      ${button('top', '内側', '上から見る（1）')}
      ${button('base', '高台', '底を見る（2）')}
      ${button('zoom', '拡大', '拡大・縮小（＋ / −）')}
    </div>
    <div id="porcelain-tip"><span>ドラッグで回転　ホイールで拡大・縮小</span><span>指で回転　２本指で拡大・縮小</span></div>`
  if (item.dish) {
    root.classList.add('pc-heritage')
    root.querySelector('.pc-stamp').innerHTML = '鍋島<br>文様'
    root.querySelector('.pc-info').innerHTML =
      '<div class="pc-plate"><button data-prev aria-label="前の皿">‹</button><div><b></b><small></small></div><button data-next aria-label="次の皿">›</button></div>'
    root.querySelector('#porcelain-tip').innerHTML =
      '<button data-facts>見どころと出典</button>'
    root.insertAdjacentHTML(
      'beforeend',
      '<aside class="pc-facts" hidden><b></b><p></p><a target="_blank" rel="noopener noreferrer"></a><small>伊万里市の資料をもとに形と文様を描き起こしたゲーム用の3D再現です。実物とは細部や色が異なります。</small><button data-dismiss>閉じる</button></aside>',
    )
    return root
  }
  root.querySelector('.pc-kiln').textContent = item.shop + '　｜　創作の器'
  root.querySelector('h2').textContent = item.product
  const f = forms[item.form]
  root.querySelector('.pc-info').textContent =
    `口径 ${f.diameter.toFixed(1)} cm　高さ ${f.height.toFixed(1)} cm　｜　¥${item.price.toLocaleString('ja-JP')}`
  return root
}

export function viewPorcelain({ item, close }) {
  if (document.getElementById('porcelain')) return
  const root = display(item)
  const find = (key) => root.querySelector('[data-view="' + key + '"]')
  const zoom = find('zoom')
  let enlarged = false
  const shape = (p) => ({ ...dishForm(p), make: plateGeometry })
  let form = item.dish ? shape(item) : item.form
  function select(relative) {
    item = plates[(item.number + relative + plates.length) % plates.length]
    form = shape(item)
    const $ = (s) => root.querySelector(s)
    $('.pc-kiln').textContent =
      item.shop +
      '　' +
      String(item.number + 1).padStart(2, '0') +
      ' / ' +
      plates.length
    $('#porcelain-title').textContent = item.product
    $('.pc-plate b').textContent =
      '口径 ' + item.size + ' cm　高さ ' + item.height.toFixed(1) + ' cm'
    $('.pc-plate small').textContent = item.era + '　高台の' + item.foot
    $('.pc-facts b').textContent = item.product
    $('.pc-facts p').textContent = item.detail
    $('.pc-facts a').textContent = '出典　伊万里市「' + item.product + '」↗'
    $('.pc-facts a').href = item.url
    table.set(form, item)
    table.face(form, 1)
  }
  const table = turntable({
    root,
    stage: root.querySelector('.pc-stage'),
    initial: 0,
    gallery: true,
    painter: item.dish ? paintPlate : decorate,
    close,
    change(held, scale) {
      enlarged = scale > 1.04
      zoom.querySelector('span').textContent = enlarged ? '縮小' : '拡大'
      zoom.setAttribute('aria-pressed', enlarged)
    },
    shortcut(code) {
      if (item.dish && (code === 'KeyD' || code === 'KeyA'))
        select(code === 'KeyA' ? -1 : 1)
      if (code === 'Digit1') find('top').click()
      if (code === 'Digit2') find('base').click()
      if (code === 'Space' || code === 'Enter') zoom.click()
    },
  })
  table.on(find('close'), 'click', table.finish)
  table.on(find('reset'), 'click', () => table.inspect(false))
  table.on(find('top'), 'click', () => table.face(form, 1))
  table.on(find('base'), 'click', () => table.face(form, -1))
  table.on(zoom, 'click', () => table.setZoom(enlarged ? 1 : 1.42))
  if (!item.dish) return table.set(form, item)
  const on = (s, fn) => table.on(root.querySelector(s), 'click', fn)
  on('[data-prev]', () => select(-1))
  on('[data-next]', () => select(1))
  const facts = root.querySelector('.pc-facts')
  const toggle = (visible) => {
    facts.hidden = !visible
    root
      .querySelector(visible ? '[data-dismiss]' : '[data-facts]')
      .focus({ preventScroll: true })
  }
  on('[data-facts]', () => toggle(true))
  on('[data-dismiss]', () => toggle(false))
  select(0)
}
